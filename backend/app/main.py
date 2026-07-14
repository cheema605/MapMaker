import os
import uuid
import json
import shutil
import logging
from typing import List, Optional
from fastapi import FastAPI, Depends, HTTPException, status, UploadFile, File, Form, Response, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
import stripe

from .db.database import engine, get_db, Base
from .db import models
from .core.auth import (
    get_password_hash,
    verify_password,
    create_access_token,
    get_current_user,
    get_current_admin_user,
    get_current_client_user
)
from .services import render_service, map_generator
from .services.email_service import send_verification_email

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("mapmaker-api")

# Initialize database
Base.metadata.create_all(bind=engine)

# Ensure directories exist
DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")
MOCKUPS_DIR = os.path.join(DATA_DIR, "mockups")
PSDS_DIR = os.path.join(MOCKUPS_DIR, "psds")
THUMBNAILS_DIR = os.path.join(MOCKUPS_DIR, "thumbnails")
ORDERS_DIR = os.path.join(DATA_DIR, "orders")

for path in [DATA_DIR, MOCKUPS_DIR, PSDS_DIR, THUMBNAILS_DIR, ORDERS_DIR]:
    os.makedirs(path, exist_ok=True)

# Seed default admin user and test frames if empty
db = next(get_db())
try:
    # Admin User
    admin_user = db.query(models.User).filter(models.User.email == "admin@mapmaker.com").first()
    if not admin_user:
        hashed_pw = get_password_hash("adminpassword")
        admin = models.User(
            email="admin@mapmaker.com",
            hashed_password=hashed_pw,
            is_admin=True,
            is_verified=True
        )
        db.add(admin)
        logger.info("Seeded default admin user: admin@mapmaker.com / adminpassword")

    # Default Frames
    existing_frames = db.query(models.Frame).all()
    if not existing_frames:
        frames = [
            models.Frame(name="Poster Only", description="High quality matte finish paper poster", price_usd=0.0),
            models.Frame(name="Sleek Black Frame", description="Modern aluminum frame in matte black", price_usd=15.0),
            models.Frame(name="Natural Oak Frame", description="Warm oak wood frame with protective acrylic", price_usd=20.0),
            models.Frame(name="Canvas Wrap", description="Gallery-wrapped canvas on robust wooden stretchers", price_usd=25.0),
        ]
        db.add_all(frames)
        logger.info("Seeded default frames")

    db.commit()
except Exception as e:
    logger.error(f"Error seeding database: {e}")
    db.rollback()


# Stripe setup
STRIPE_SECRET_KEY = os.getenv("STRIPE_SECRET_KEY", "")
STRIPE_WEBHOOK_SECRET = os.getenv("STRIPE_WEBHOOK_SECRET", "")
stripe.api_key = STRIPE_SECRET_KEY

app = FastAPI(title="MapMaker API", version="1.0.0")

from app.services import map_generator

@app.on_event("startup")
async def startup_event():
    await map_generator.init_browser()

@app.on_event("shutdown")
async def shutdown_event():
    await map_generator.close_browser()

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict this to your frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve static data files
app.mount("/data", StaticFiles(directory=DATA_DIR), name="data")

# ==================== AUTH ROUTERS ====================

@app.post("/api/auth/register", response_model=dict)
def register_user(payload: dict, db: Session = Depends(get_db)):
    import secrets
    email = payload.get("email")
    password = payload.get("password")
    if not email or not password:
        raise HTTPException(status_code=400, detail="Email and password are required")

    existing = db.query(models.User).filter(models.User.email == email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    verification_token = secrets.token_urlsafe(32)
    user = models.User(
        email=email,
        hashed_password=get_password_hash(password),
        is_admin=False,
        is_verified=False,
        verification_token=verification_token
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    send_verification_email(email, verification_token)

    return {"message": "Registration successful. Please check your email to verify your account.", "email": user.email}


@app.get("/api/auth/verify", response_model=dict)
def verify_email(token: str, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.verification_token == token).first()
    if not user:
        raise HTTPException(status_code=400, detail="Invalid or expired verification token")
    if user.is_verified:
        return {"message": "Email already verified"}
    user.is_verified = True
    user.verification_token = None
    db.commit()
    return {"message": "Email verified successfully"}


@app.post("/api/auth/token", response_model=dict)
def login_for_access_token(payload: dict, db: Session = Depends(get_db)):
    email = payload.get("email")
    password = payload.get("password")
    if not email or not password:
        raise HTTPException(status_code=400, detail="Email and password are required")

    user = db.query(models.User).filter(models.User.email == email).first()
    if not user or not verify_password(password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Incorrect email or password")

    if not user.is_verified:
        raise HTTPException(status_code=403, detail="Please verify your email before logging in. Check your inbox.")

    access_token = create_access_token(data={"sub": user.email})
    return {"access_token": access_token, "token_type": "bearer", "email": user.email, "is_admin": user.is_admin}

@app.get("/api/auth/me")
def read_users_me(current_user: models.User = Depends(get_current_user)):
    return {"email": current_user.email, "is_admin": current_user.is_admin}

# ==================== CLIENT ROUTERS ====================

@app.get("/api/client/frames")
def list_frames(db: Session = Depends(get_db)):
    # Fetch active frames and their mockups
    frames = db.query(models.Frame).filter(models.Frame.is_active == True).all()
    res = []
    for f in frames:
        mockups = db.query(models.Mockup).filter(
            models.Mockup.frame_id == f.id,
            models.Mockup.is_active == True
        ).all()
        res.append({
            "id": f.id,
            "name": f.name,
            "description": f.description,
            "price_usd": f.price_usd,
            "mockups": [
                {
                    "id": m.id,
                    "name": m.name,
                    "thumbnail_url": f"/data/mockups/thumbnails/{os.path.basename(m.thumbnail_path)}" if m.thumbnail_path else None
                } for m in mockups
            ]
        })
    return res

@app.post("/api/client/preview")
async def preview_mockup(
    mockup_id: int = Form(...),
    poster_image: UploadFile = File(None),
    map_config: str = Form(None),
    db: Session = Depends(get_db)
):
    mockup = db.query(models.Mockup).filter(models.Mockup.id == mockup_id).first()
    if not mockup:
        raise HTTPException(status_code=404, detail="Mockup template not found")
    
    if not os.path.exists(mockup.psd_path):
        raise HTTPException(status_code=500, detail="Mockup PSD template file missing on server")

    try:
        psd_bytes = open(mockup.psd_path, "rb").read()
        
        if map_config:
            config_dict = json.loads(map_config)
            # Render high-resolution map poster on the server at preview resolution (1000x1333 px)
            poster_img = await map_generator.render_map_poster_server(config_dict, width=1000, height=1333)
            import io
            img_byte_arr = io.BytesIO()
            poster_img.save(img_byte_arr, format="PNG")
            poster_bytes = img_byte_arr.getvalue()
        elif poster_image:
            poster_bytes = poster_image.file.read()
        else:
            raise HTTPException(status_code=400, detail="Either poster_image or map_config must be provided")
        
        # Call the user's render service
        rendered_image = render_service.process_psd_mockup(
            psd_bytes=psd_bytes,
            asset_bytes=poster_bytes,
            quality="med",
            mockup_name=mockup.name
        )
        
        # Save to buffer and return
        import io
        img_byte_arr = io.BytesIO()
        rendered_image.save(img_byte_arr, format="PNG")
        img_byte_arr.seek(0)
        
        return StreamingResponse(img_byte_arr, media_type="image/png")
    except Exception as e:
        logger.error(f"Mockup rendering failed: {e}")
        raise HTTPException(status_code=500, detail=f"Rendering failed: {str(e)}")

@app.post("/api/client/checkout")
def create_checkout(payload: dict, request: Request, db: Session = Depends(get_db)):
    frame_id = payload.get("frame_id")
    mockup_id = payload.get("mockup_id")
    map_config = payload.get("map_config")
    customer_email = payload.get("customer_email")
    bypass_payment = payload.get("bypass_payment", False)

    if not frame_id or not map_config or not customer_email:
        raise HTTPException(status_code=400, detail="Missing required checkout details")

    # Guard: check if the customer email belongs to an admin
    target_user = db.query(models.User).filter(models.User.email == customer_email).first()
    if target_user and target_user.is_admin:
        raise HTTPException(status_code=403, detail="Admins cannot place customer orders")

    # Guard: check Authorization header if logged in
    auth_user = None
    auth_header = request.headers.get("Authorization")
    if auth_header and auth_header.startswith("Bearer "):
        token = auth_header.split(" ")[1]
        try:
            from jose import jwt
            from .core.auth import SECRET_KEY, ALGORITHM
            payload_data = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
            email = payload_data.get("sub")
            if email:
                auth_user = db.query(models.User).filter(models.User.email == email).first()
        except Exception:
            pass

    if auth_user:
        if auth_user.is_admin:
            raise HTTPException(status_code=403, detail="Admins cannot place customer orders")

    frame = db.query(models.Frame).filter(models.Frame.id == frame_id).first()
    if not frame:
        raise HTTPException(status_code=404, detail="Frame style not found")

    order_id = str(uuid.uuid4())
    base_price = 30.00
    total_price = base_price + frame.price_usd

    # Create the pending order record
    order = models.Order(
        id=order_id,
        user_id=auth_user.id if auth_user else None,
        customer_email=customer_email,
        frame_id=frame.id,
        mockup_id=mockup_id,
        map_config=json.dumps(map_config),
        amount_total=int(total_price * 100),
        payment_status="pending"
    )
    db.add(order)
    db.commit()

    # If Stripe is not configured or user requests bypass (for testing/debug)
    if not STRIPE_SECRET_KEY or bypass_payment:
        # Simulate payment success immediately for testing/demo
        logger.info(f"Payment bypass triggered for Order: {order_id}")
        order.payment_status = "paid"
        order.stripe_session_id = f"mock_session_{uuid.uuid4().hex}"
        db.commit()
        return {
            "checkout_url": f"http://localhost:3000/success?order_id={order_id}&bypass=true",
            "order_id": order_id
        }

    try:
        # Create Stripe Checkout Session
        checkout_session = stripe.checkout.Session.create(
            payment_method_types=['card'],
            line_items=[{
                'price_data': {
                    'currency': 'usd',
                    'product_data': {
                        'name': f"Custom Map Poster ({frame.name})",
                        'description': f"Map poster design of: {map_config.get('title', 'Custom Location')}",
                    },
                    'unit_amount': int(total_price * 100),
                },
                'quantity': 1,
            }],
            mode='payment',
            success_url=f"http://localhost:3000/success?session_id={{CHECKOUT_SESSION_ID}}",
            cancel_url=f"http://localhost:3000/checkout/cancel",
            customer_email=customer_email,
            metadata={
                "order_id": order_id
            }
        )
        
        order.stripe_session_id = checkout_session.id
        db.commit()
        
        return {"checkout_url": checkout_session.url, "order_id": order_id}
    except Exception as e:
        logger.error(f"Stripe session creation failed: {e}")
        raise HTTPException(status_code=500, detail=f"Checkout failed: {str(e)}")

# ==================== STRIPE WEBHOOK ====================

@app.post("/api/webhook/stripe")
async def stripe_webhook(request: Response, db: Session = Depends(get_db)):
    # For fast-api, request body is async
    import fastapi
    from fastapi import Request
    
    # We redefine parameter as Request to extract body
    req = Request(request.scope, request.receive)
    payload = await req.body()
    sig_header = req.headers.get("stripe-signature")

    event = None
    try:
        if STRIPE_WEBHOOK_SECRET and sig_header:
            event = stripe.Webhook.construct_event(
                payload, sig_header, STRIPE_WEBHOOK_SECRET
            )
        else:
            # Fallback for testing without webhook validation
            data = json.loads(payload)
            event = stripe.Event.construct_from(data, stripe.api_key)
    except Exception as e:
        logger.error(f"Webhook parse error: {e}")
        raise HTTPException(status_code=400, detail="Invalid payload")

    if event["type"] == "checkout.session.completed":
        session = event["data"]["object"]
        order_id = session.get("metadata", {}).get("order_id")
        session_id = session.get("id")

        order = None
        if order_id:
            order = db.query(models.Order).filter(models.Order.id == order_id).first()
        elif session_id:
            order = db.query(models.Order).filter(models.Order.stripe_session_id == session_id).first()

        if order:
            logger.info(f"Stripe payment success for Order {order.id}")
            order.payment_status = "paid"
            if session.get("shipping_details"):
                ship = session["shipping_details"]
                addr = ship.get("address", {})
                order.shipping_address = f"{ship.get('name')}\n{addr.get('line1')} {addr.get('line2', '')}\n{addr.get('city')}, {addr.get('state')} {addr.get('postal_code')}\n{addr.get('country')}"
            
            db.commit()
            
            # Draw and fulfill in a background or async thread in production. 
            # In this demo, we mark it paid. The download/render can happen on the success page
            # dynamically or instantly here if mockup is selected.
    
    return {"status": "success"}

@app.get("/api/orders/{order_id}")
def get_order(order_id: str, db: Session = Depends(get_db)):
    order = db.query(models.Order).filter(models.Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
        
    frame = db.query(models.Frame).filter(models.Frame.id == order.frame_id).first()
    mockup = db.query(models.Mockup).filter(models.Mockup.id == order.mockup_id).first() if order.mockup_id else None
    
    return {
        "id": order.id,
        "customer_email": order.customer_email,
        "shipping_address": order.shipping_address,
        "payment_status": order.payment_status,
        "amount_total": order.amount_total / 100.0,
        "map_config": json.loads(order.map_config),
        "frame_name": frame.name if frame else None,
        "mockup_name": mockup.name if mockup else None,
        "created_at": order.created_at,
        "final_rendered_image_url": f"/data/orders/{os.path.basename(order.final_rendered_image_path)}" if order.final_rendered_image_path else None
    }

@app.post("/api/orders/{order_id}/render-final")
async def render_final_order(
    order_id: str, 
    db: Session = Depends(get_db)
):
    import io
    # Fulfill the order by rendering the high-res poster and overlaying it onto the chosen mockup scene
    order = db.query(models.Order).filter(models.Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
        
    if order.payment_status != "paid":
        raise HTTPException(status_code=400, detail="Order has not been paid yet")
        
    try:
        # Load and parse map config
        map_config = json.loads(order.map_config)
        
        # Render high-res map poster on the server (1500x2000 px)
        poster_img = await map_generator.render_map_poster_server(map_config, width=1500, height=2000)
        
        # Convert PIL image to bytes
        img_byte_arr = io.BytesIO()
        poster_img.save(img_byte_arr, format="PNG")
        poster_bytes = img_byte_arr.getvalue()
        
    except Exception as e:
        logger.error(f"Server-side map rendering failed: {e}")
        raise HTTPException(status_code=500, detail=f"Map rendering failed: {str(e)}")
        
    if not order.mockup_id:
        # User chose poster only (no mockup background needed). 
        # Simply save the poster image directly as final artifact.
        try:
            final_path = os.path.join(ORDERS_DIR, f"{order.id}_poster.png")
            with open(final_path, "wb") as f:
                f.write(poster_bytes)
            order.final_rendered_image_path = final_path
            db.commit()
            return {"status": "success", "url": f"/data/orders/{order.id}_poster.png"}
        except Exception as e:
            logger.error(f"Fulfillment failed: {e}")
            raise HTTPException(status_code=500, detail=str(e))
            
    mockup = db.query(models.Mockup).filter(models.Mockup.id == order.mockup_id).first()
    if not mockup or not os.path.exists(mockup.psd_path):
        raise HTTPException(status_code=500, detail="Mockup PSD template file missing on server")
        
    try:
        psd_bytes = open(mockup.psd_path, "rb").read()
        
        # Render high quality final image using server-rendered poster bytes
        rendered_image = render_service.process_psd_mockup(
            psd_bytes=psd_bytes,
            asset_bytes=poster_bytes,
            quality="high",
            mockup_name=mockup.name
        )
        
        final_path = os.path.join(ORDERS_DIR, f"{order.id}_rendered.png")
        rendered_image.save(final_path, format="PNG")
        
        order.final_rendered_image_path = final_path
        db.commit()
        
        return {"status": "success", "url": f"/data/orders/{order.id}_rendered.png"}
    except Exception as e:
        logger.error(f"Fulfillment failed: {e}")
        raise HTTPException(status_code=500, detail=f"Fulfillment rendering failed: {str(e)}")

# ==================== CLIENT ORDERS & STATS ====================

@app.get("/api/client/orders")
def list_client_orders(
    current_user: models.User = Depends(get_current_client_user),
    db: Session = Depends(get_db)
):
    import datetime
    
    # Fetch all orders belonging to this user
    orders = db.query(models.Order).filter(
        (models.Order.user_id == current_user.id) | 
        (models.Order.customer_email == current_user.email)
    ).order_by(models.Order.created_at.desc()).all()
    
    res = []
    for o in orders:
        try:
            m_config = json.loads(o.map_config)
        except Exception:
            m_config = {}
            
        frame_name = "Poster Only"
        if o.frame:
            frame_name = o.frame.name
            
        # Determine status and ETA dynamically based on creation time
        now = datetime.datetime.utcnow()
        diff = now - o.created_at
        
        if o.payment_status == "pending":
            status_val = "Processing"
            eta_val = "Awaiting Payment"
        elif o.payment_status == "failed":
            status_val = "Cancelled"
            eta_val = "Payment Failed"
        elif o.payment_status == "paid":
            if diff.total_seconds() < 300: # < 5 mins
                status_val = "Processing"
                eta_val = "Estimated 5 days"
            elif diff.total_seconds() < 900: # 5 to 15 mins
                status_val = "Printing"
                eta_val = "Estimated 4 days"
            elif diff.total_seconds() < 1800: # 15 to 30 mins
                status_val = "Shipped"
                eta_val = "Estimated 2 days"
            else:
                status_val = "Delivered"
                eta_val = "Delivered"
        else:
            status_val = "Processing"
            eta_val = "Pending Update"
            
        res.append({
            "id": o.id[:8].upper() if len(o.id) > 8 else o.id.upper(),
            "city": m_config.get("title", "Custom Location").capitalize(),
            "style": m_config.get("theme", "CustomTheme").capitalize(),
            "size": m_config.get("size", "50×70 cm"),
            "frame": frame_name,
            "status": status_val,
            "date": o.created_at.strftime("%b %d, %Y"),
            "total": o.amount_total / 100.0,
            "eta": eta_val,
            "thumb": o.final_rendered_image_path or "/posters/poster-cream.png"
        })
    return res

@app.get("/api/client/stats")
def get_client_stats(
    current_user: models.User = Depends(get_current_client_user),
    db: Session = Depends(get_db)
):
    import datetime
    
    # 1. Total designs
    saved_count = db.query(models.SavedDesign).filter(models.SavedDesign.user_id == current_user.id).count()
    
    # 2. Orders queries
    user_orders = db.query(models.Order).filter(
        (models.Order.user_id == current_user.id) | 
        (models.Order.customer_email == current_user.email)
    ).all()
    
    total_orders = 0
    in_transit = 0
    total_spent_cents = 0
    
    now = datetime.datetime.utcnow()
    
    for o in user_orders:
        if o.payment_status == "paid":
            total_orders += 1
            total_spent_cents += o.amount_total
            
            # Determine dynamic status
            diff = now - o.created_at
            if diff.total_seconds() < 1800: # not yet delivered (less than 30 mins for demo)
                in_transit += 1
                
    return {
        "total_orders": str(total_orders),
        "in_transit": str(in_transit),
        "saved_designs": str(saved_count),
        "total_spent": f"${total_spent_cents / 100.0:.2f}".replace(".00", "")
    }

# ==================== SAVED DESIGNS (USER ACCOUNTS) ====================

@app.post("/api/client/designs")
def save_design(payload: dict, current_user: models.User = Depends(get_current_client_user), db: Session = Depends(get_db)):
    name = payload.get("name", "My Map Design")
    map_config = payload.get("map_config")
    if not map_config:
        raise HTTPException(status_code=400, detail="Map configuration required")
        
    design = models.SavedDesign(
        user_id=current_user.id,
        name=name,
        map_config=json.dumps(map_config)
    )
    db.add(design)
    db.commit()
    db.refresh(design)
    
    return {"id": design.id, "name": design.name, "created_at": design.created_at}

@app.get("/api/client/designs")
def get_user_designs(current_user: models.User = Depends(get_current_client_user), db: Session = Depends(get_db)):
    designs = db.query(models.SavedDesign).filter(models.SavedDesign.user_id == current_user.id).all()
    return [{
        "id": d.id,
        "name": d.name,
        "map_config": json.loads(d.map_config),
        "created_at": d.created_at
    } for d in designs]

@app.delete("/api/client/designs/{design_id}")
def delete_design(design_id: int, current_user: models.User = Depends(get_current_client_user), db: Session = Depends(get_db)):
    design = db.query(models.SavedDesign).filter(
        models.SavedDesign.id == design_id,
        models.SavedDesign.user_id == current_user.id
    ).first()
    if not design:
        raise HTTPException(status_code=404, detail="Design not found")
        
    db.delete(design)
    db.commit()
    return {"status": "success"}

# ==================== ADMIN ROUTERS ====================

@app.post("/api/admin/frames")
def create_frame(
    name: str = Form(...),
    description: str = Form(None),
    price_usd: float = Form(0.0),
    db: Session = Depends(get_db),
    admin_user: models.User = Depends(get_current_admin_user)
):
    frame = models.Frame(
        name=name,
        description=description,
        price_usd=price_usd
    )
    db.add(frame)
    db.commit()
    db.refresh(frame)
    return {"id": frame.id, "name": frame.name, "price_usd": frame.price_usd}

@app.delete("/api/admin/frames/{frame_id}")
def delete_frame(
    frame_id: int,
    db: Session = Depends(get_db),
    admin_user: models.User = Depends(get_current_admin_user)
):
    frame = db.query(models.Frame).filter(models.Frame.id == frame_id).first()
    if not frame:
        raise HTTPException(status_code=404, detail="Frame not found")
    
    db.delete(frame)
    db.commit()
    return {"status": "success"}

@app.post("/api/admin/mockups")
def upload_mockup(
    name: str = Form(...),
    frame_id: int = Form(...),
    psd_file: UploadFile = File(...),
    db: Session = Depends(get_db),
    admin_user: models.User = Depends(get_current_admin_user)
):
    frame = db.query(models.Frame).filter(models.Frame.id == frame_id).first()
    if not frame:
        raise HTTPException(status_code=404, detail="Selected frame type not found")

    mockup_id = uuid.uuid4().hex
    psd_filename = f"{mockup_id}_{psd_file.filename}"
    psd_save_path = os.path.join(PSDS_DIR, psd_filename)

    # Save PSD file locally
    try:
        with open(psd_save_path, "wb") as buffer:
            shutil.copyfileobj(psd_file.file, buffer)
    except Exception as e:
        logger.error(f"Failed to save PSD file: {e}")
        raise HTTPException(status_code=500, detail="Failed to save uploaded file")

    # Read and prepare the PSD (Caching/Validating layers)
    try:
        psd_bytes = open(psd_save_path, "rb").read()
        
        # Test mockup preparation (caches layers and outputs background template)
        prepared = render_service.prepare_mockup_for_batch(
            psd_bytes=psd_bytes,
            rotation_direction="left",
            quality="med",
            mockup_name=name,
            enable_local_cache=True
        )
        
        # Save background template as mockup thumbnail for selection page
        thumbnail_filename = f"{mockup_id}_thumbnail.png"
        thumbnail_save_path = os.path.join(THUMBNAILS_DIR, thumbnail_filename)
        prepared.base_template.save(thumbnail_save_path, format="PNG")
        
        # Add entry to DB
        mockup = models.Mockup(
            name=name,
            frame_id=frame_id,
            psd_path=psd_save_path,
            thumbnail_path=thumbnail_save_path
        )
        db.add(mockup)
        db.commit()
        db.refresh(mockup)
        
        return {
            "id": mockup.id,
            "name": mockup.name,
            "frame_id": mockup.frame_id,
            "thumbnail_url": f"/data/mockups/thumbnails/{thumbnail_filename}"
        }
    except Exception as e:
        # Cleanup saved PSD on error
        if os.path.exists(psd_save_path):
            os.remove(psd_save_path)
        logger.error(f"PSD parsing failed: {e}")
        raise HTTPException(status_code=400, detail=f"Failed to parse PSD mockup file. Ensure it contains a '@design' or '@mockup' layer. Error: {str(e)}")

@app.delete("/api/admin/mockups/{mockup_id}")
def delete_mockup(
    mockup_id: int,
    db: Session = Depends(get_db),
    admin_user: models.User = Depends(get_current_admin_user)
):
    mockup = db.query(models.Mockup).filter(models.Mockup.id == mockup_id).first()
    if not mockup:
        raise HTTPException(status_code=404, detail="Mockup not found")

    try:
        if os.path.exists(mockup.psd_path):
            os.remove(mockup.psd_path)
        if mockup.thumbnail_path and os.path.exists(mockup.thumbnail_path):
            os.remove(mockup.thumbnail_path)
    except Exception as e:
        logger.warning(f"Error deleting files from disk: {e}")

    db.delete(mockup)
    db.commit()
    return {"status": "success"}

# ==================== MAP THEMES ENDPOINTS ====================

@app.get("/api/client/themes")
def list_client_themes(db: Session = Depends(get_db)):
    themes = db.query(models.CustomMapTheme).all()
    return [{
        "id": t.id,
        "label": t.label,
        "desc": t.description,
        "group": t.theme_group,
        "tileUrl": t.tile_url,
        "isDark": t.is_dark,
        "swatchColors": t.swatch_colors.split(","),
        "enabled": t.is_enabled,
        "config": json.loads(t.config) if t.config else None
    } for t in themes]

@app.post("/api/admin/themes")
def create_theme(
    theme_id: str = Form(...),
    label: str = Form(...),
    description: str = Form(None),
    theme_group: str = Form("Custom"),
    tile_url: str = Form(None),
    is_dark: bool = Form(False),
    swatch_colors: str = Form("#ffffff,#cccccc,#999999"),
    config_json: str = Form(None),
    db: Session = Depends(get_db),
    admin_user: models.User = Depends(get_current_admin_user)
):
    # Check duplicate
    existing = db.query(models.CustomMapTheme).filter(models.CustomMapTheme.id == theme_id).first()
    if existing:
        raise HTTPException(status_code=400, detail="Theme ID already exists")
    
    theme = models.CustomMapTheme(
        id=theme_id,
        label=label,
        description=description,
        theme_group=theme_group,
        tile_url=tile_url,
        is_dark=is_dark,
        swatch_colors=swatch_colors,
        is_enabled=True,
        config=config_json
    )
    db.add(theme)
    db.commit()
    db.refresh(theme)
    return {"status": "success", "id": theme.id}

@app.patch("/api/admin/themes/{theme_id}")
def update_theme_status(
    theme_id: str,
    is_enabled: bool = Form(...),
    db: Session = Depends(get_db),
    admin_user: models.User = Depends(get_current_admin_user)
):
    theme = db.query(models.CustomMapTheme).filter(models.CustomMapTheme.id == theme_id).first()
    if not theme:
        raise HTTPException(status_code=404, detail="Theme not found")
    
    theme.is_enabled = is_enabled
    db.commit()
    return {"status": "success"}

@app.delete("/api/admin/themes/{theme_id}")
def delete_theme(
    theme_id: str,
    db: Session = Depends(get_db),
    admin_user: models.User = Depends(get_current_admin_user)
):
    theme = db.query(models.CustomMapTheme).filter(models.CustomMapTheme.id == theme_id).first()
    if not theme:
        raise HTTPException(status_code=404, detail="Theme not found")
    
    db.delete(theme)
    db.commit()
    return {"status": "success"}

@app.put("/api/admin/themes/{theme_id}")
def update_theme(
    theme_id: str,
    label: str = Form(...),
    description: str = Form(None),
    theme_group: str = Form("Custom"),
    tile_url: str = Form(None),
    is_dark: bool = Form(False),
    swatch_colors: str = Form("#ffffff,#cccccc,#999999"),
    config_json: str = Form(None),
    db: Session = Depends(get_db),
    admin_user: models.User = Depends(get_current_admin_user)
):
    theme = db.query(models.CustomMapTheme).filter(models.CustomMapTheme.id == theme_id).first()
    if not theme:
        raise HTTPException(status_code=404, detail="Theme not found")
    
    theme.label = label
    theme.description = description
    theme.theme_group = theme_group
    theme.tile_url = tile_url
    theme.is_dark = is_dark
    theme.swatch_colors = swatch_colors
    theme.config = config_json
    
    db.commit()
    db.refresh(theme)
    return {"status": "success", "id": theme.id}
