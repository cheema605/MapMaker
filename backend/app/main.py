import os
import uuid
import json
import shutil
import logging
from typing import List, Optional
from fastapi import FastAPI, Depends, HTTPException, status, UploadFile, File, Form, Response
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
    get_current_admin_user
)
from .services import render_service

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
            is_admin=True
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

    # Default Themes
    existing_themes = db.query(models.CustomMapTheme).all()
    if not existing_themes:
        themes = [
            # CartoDB
            models.CustomMapTheme(id="positron_nl", label="Positron", description="Minimal light, no labels", theme_group="CartoDB", tile_url="https://a.basemaps.cartocdn.com/rastertiles/light_nolabels/{z}/{x}/{y}{r}.png", is_dark=False, swatch_colors="#f5f5f5,#d4e8f5,#cccccc"),
            models.CustomMapTheme(id="dark_matter_nl", label="Dark Matter", description="Pure black, no labels", theme_group="CartoDB", tile_url="https://a.basemaps.cartocdn.com/rastertiles/dark_nolabels/{z}/{x}/{y}{r}.png", is_dark=True, swatch_colors="#1a1a2e,#0d1117,#2a2a4a"),
            models.CustomMapTheme(id="voyager", label="Voyager", description="Colorful street map with labels", theme_group="CartoDB", tile_url="https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", is_dark=False, swatch_colors="#f0ece4,#c8d8f0,#e8d8a8"),
            models.CustomMapTheme(id="voyager_nl", label="Voyager Clean", description="Voyager, no labels", theme_group="CartoDB", tile_url="https://a.basemaps.cartocdn.com/rastertiles/voyager_nolabels/{z}/{x}/{y}{r}.png", is_dark=False, swatch_colors="#f0ece4,#c8d8f0,#e8d8b8"),
            # Stadia / Stamen
            models.CustomMapTheme(id="alidade_smooth", label="Alidade Light", description="Ultra-smooth vector light style", theme_group="Stadia / Stamen", tile_url="https://tiles.stadiamaps.com/tiles/alidade_smooth/{z}/{x}/{y}{r}.png", is_dark=False, swatch_colors="#f4f4f0,#cce0f0,#e8e8e0"),
            models.CustomMapTheme(id="alidade_smooth_dark", label="Alidade Dark", description="Ultra-smooth vector dark style", theme_group="Stadia / Stamen", tile_url="https://tiles.stadiamaps.com/tiles/alidade_smooth_dark/{z}/{x}/{y}{r}.png", is_dark=True, swatch_colors="#1e2030,#162035,#2a2a40"),
            models.CustomMapTheme(id="toner", label="Toner B&W", description="High-contrast black & white editorial", theme_group="Stadia / Stamen", tile_url="https://tiles.stadiamaps.com/tiles/stamen_toner/{z}/{x}/{y}{r}.png", is_dark=True, swatch_colors="#ffffff,#000000,#888888"),
            models.CustomMapTheme(id="toner_lite", label="Toner Lite", description="Soft grayscale editorial look", theme_group="Stadia / Stamen", tile_url="https://tiles.stadiamaps.com/tiles/stamen_toner_lite/{z}/{x}/{y}{r}.png", is_dark=False, swatch_colors="#f5f5f5,#cccccc,#888888"),
            models.CustomMapTheme(id="watercolor", label="Watercolor", description="Hand-painted painterly look", theme_group="Stadia / Stamen", tile_url="https://tiles.stadiamaps.com/tiles/stamen_watercolor/{z}/{x}/{y}.jpg", is_dark=False, swatch_colors="#f0e8d0,#a8c8e8,#c8d8b0"),
            models.CustomMapTheme(id="terrain", label="Terrain", description="Topographic with vegetation & labels", theme_group="Stadia / Stamen", tile_url="https://tiles.stadiamaps.com/tiles/stamen_terrain/{z}/{x}/{y}{r}.png", is_dark=False, swatch_colors="#e8f0d8,#b0c8e8,#c8a870"),
            models.CustomMapTheme(id="outdoors", label="Outdoors", description="Trails, hiking paths & contours", theme_group="Stadia / Stamen", tile_url="https://tiles.stadiamaps.com/tiles/outdoors/{z}/{x}/{y}{r}.png", is_dark=False, swatch_colors="#f0ece8,#c8d8e8,#d0c8a8"),
            # ESRI / ArcGIS
            models.CustomMapTheme(id="natgeo", label="NatGeo", description="National Geographic editorial style", theme_group="ESRI / ArcGIS", tile_url="https://server.arcgisonline.com/ArcGIS/rest/services/NatGeo_World_Map/MapServer/tile/{z}/{y}/{x}", is_dark=False, swatch_colors="#e8d8b8,#a8c8d8,#c8a870"),
            models.CustomMapTheme(id="street", label="World Street", description="Detailed POIs & landmark labels", theme_group="ESRI / ArcGIS", tile_url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", is_dark=False, swatch_colors="#f8f0e8,#c8d8f0,#e8c880"),
            models.CustomMapTheme(id="topo", label="World Topo", description="Contour lines & terrain shading", theme_group="ESRI / ArcGIS", tile_url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}", is_dark=False, swatch_colors="#f0ece0,#b0d0e8,#c8e0b0"),
            models.CustomMapTheme(id="gray", label="Gray Canvas", description="Ultra-minimal muted gray base", theme_group="ESRI / ArcGIS", tile_url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}", is_dark=False, swatch_colors="#f0f0f0,#d8d8d8,#c0c0c0"),
            models.CustomMapTheme(id="dark_gray", label="Dark Canvas", description="Dark muted gray base for dark posters", theme_group="ESRI / ArcGIS", tile_url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}", is_dark=True, swatch_colors="#2a2a2a,#1a1a1a,#383838"),
            # Specialty
            models.CustomMapTheme(id="topo_open", label="OpenTopoMap", description="Open-source topographic with elevation contours", theme_group="Specialty", tile_url="https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", is_dark=False, swatch_colors="#eee8d8,#b8d0e8,#c8e0c0"),
            models.CustomMapTheme(id="osm", label="OpenStreetMap", description="Classic community-rendered map", theme_group="Specialty", tile_url="https://tile.openstreetmap.org/{z}/{x}/{y}.png", is_dark=False, swatch_colors="#f8f4f0,#aad3df,#c8e8a8"),
        ]
        db.add_all(themes)
        logger.info("Seeded default custom_map_themes")

    # Seed vector-styled advanced custom themes individually if they don't exist
    for t_data in [
        {
            "id": "terminal",
            "label": "The Terminal",
            "description": "Neon, high-contrast, technical, cyberpunk web of roads.",
            "theme_group": "Custom",
            "tile_url": "https://tiles.openfreemap.org/styles/liberty",
            "is_dark": True,
            "swatch_colors": "#0d1117,#00ff00,#30363d",
            "config": {
                "useCustomStyles": True,
                "backgroundColor": "#0d1117",
                "waterColor": "#0d1117",
                "parkColor": "#0d1117",
                "showParks": False,
                "roadMinorColor": "#30363d",
                "roadMinorWidth": 1.0,
                "roadMajorColor": "#00ff00",
                "roadMajorWidth": 2.5,
                "showLabels": True,
                "labelColor": "#ffffff",
                "labelHaloColor": "#00ff00",
                "labelFont": "monospace",
                "showBuildings": False,
                "buildingColor": "#0d1117",
                "buildingOpacity": 0.0,
                "extrudeBuildings": False,
                "roadCap": "round"
            }
        },
        {
            "id": "ashen-path",
            "label": "The Ashen Path",
            "description": "Grim, heavy, cinematic fantasy capital with crimson arteries.",
            "theme_group": "Custom",
            "tile_url": "https://tiles.openfreemap.org/styles/liberty",
            "is_dark": True,
            "swatch_colors": "#1c1c1c,#0f0f0f,#8b0000",
            "config": {
                "useCustomStyles": True,
                "backgroundColor": "#1c1c1c",
                "waterColor": "#0f0f0f",
                "parkColor": "#1c1c1c",
                "showParks": False,
                "roadMinorColor": "#3a3a3a",
                "roadMinorWidth": 1.0,
                "roadMajorColor": "#8b0000",
                "roadMajorWidth": 2.5,
                "showLabels": True,
                "labelColor": "#d4af37",
                "labelHaloColor": "#1c1c1c",
                "labelFont": "serif",
                "showBuildings": True,
                "buildingColor": "#2a2a2a",
                "buildingOpacity": 0.7,
                "extrudeBuildings": True,
                "roadCap": "round"
            }
        },
        {
            "id": "schematic",
            "label": "The Schematic",
            "description": "Precise blueprint retro-technical document style map.",
            "theme_group": "Custom",
            "tile_url": "https://tiles.openfreemap.org/styles/liberty",
            "is_dark": True,
            "swatch_colors": "#004da3,#003b7e,#ffffff",
            "config": {
                "useCustomStyles": True,
                "backgroundColor": "#004da3",
                "waterColor": "#003b7e",
                "parkColor": "#004da3",
                "showParks": False,
                "roadMinorColor": "#ffffff",
                "roadMinorWidth": 1.0,
                "roadMajorColor": "#ffffff",
                "roadMajorWidth": 2.5,
                "showLabels": True,
                "labelColor": "#ffffff",
                "labelHaloColor": "#004da3",
                "labelFont": "sans-serif",
                "showBuildings": True,
                "buildingColor": "#ffffff",
                "buildingOpacity": 0.2,
                "extrudeBuildings": False,
                "roadCap": "square"
            }
        },
        {
            "id": "monolith",
            "label": "The Monolith",
            "description": "Ruthlessly clean and stark high-contrast minimalist flow of streets.",
            "theme_group": "Custom",
            "tile_url": "https://tiles.openfreemap.org/styles/liberty",
            "is_dark": False,
            "swatch_colors": "#f9f9f9,#ffffff,#000000",
            "config": {
                "useCustomStyles": True,
                "backgroundColor": "#f9f9f9",
                "waterColor": "#ffffff",
                "parkColor": "#f9f9f9",
                "showParks": False,
                "roadMinorColor": "#000000",
                "roadMinorWidth": 0.6,
                "roadMajorColor": "#000000",
                "roadMajorWidth": 6.0,
                "showLabels": False,
                "labelColor": "#000000",
                "labelHaloColor": "#ffffff",
                "labelFont": "sans-serif",
                "showBuildings": False,
                "buildingColor": "#f9f9f9",
                "buildingOpacity": 0.0,
                "extrudeBuildings": False,
                "roadCap": "round"
            }
        }
    ]:
        exists = db.query(models.CustomMapTheme).filter(models.CustomMapTheme.id == t_data["id"]).first()
        if not exists:
            new_t = models.CustomMapTheme(
                id=t_data["id"],
                label=t_data["label"],
                description=t_data["description"],
                theme_group=t_data["theme_group"],
                tile_url=t_data["tile_url"],
                is_dark=t_data["is_dark"],
                swatch_colors=t_data["swatch_colors"],
                is_enabled=True,
                config=json.dumps(t_data["config"])
            )
            db.add(new_t)
            logger.info(f"Seeded default vector theme: {t_data['id']}")
    
    db.commit()
except Exception as e:
    logger.error(f"Error seeding database: {e}")
    db.rollback()

# Stripe setup
STRIPE_SECRET_KEY = os.getenv("STRIPE_SECRET_KEY", "")
STRIPE_WEBHOOK_SECRET = os.getenv("STRIPE_WEBHOOK_SECRET", "")
stripe.api_key = STRIPE_SECRET_KEY

app = FastAPI(title="MapMaker API", version="1.0.0")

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
    email = payload.get("email")
    password = payload.get("password")
    if not email or not password:
        raise HTTPException(status_code=400, detail="Email and password are required")
    
    existing = db.query(models.User).filter(models.User.email == email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user = models.User(
        email=email,
        hashed_password=get_password_hash(password),
        is_admin=False
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    
    access_token = create_access_token(data={"sub": user.email})
    return {"access_token": access_token, "token_type": "bearer", "email": user.email, "is_admin": user.is_admin}

@app.post("/api/auth/token", response_model=dict)
def login_for_access_token(payload: dict, db: Session = Depends(get_db)):
    email = payload.get("email")
    password = payload.get("password")
    if not email or not password:
        raise HTTPException(status_code=400, detail="Email and password are required")
        
    user = db.query(models.User).filter(models.User.email == email).first()
    if not user or not verify_password(password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
        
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
def preview_mockup(
    mockup_id: int = Form(...),
    poster_image: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    mockup = db.query(models.Mockup).filter(models.Mockup.id == mockup_id).first()
    if not mockup:
        raise HTTPException(status_code=404, detail="Mockup template not found")
    
    if not os.path.exists(mockup.psd_path):
        raise HTTPException(status_code=500, detail="Mockup PSD template file missing on server")

    try:
        psd_bytes = open(mockup.psd_path, "rb").read()
        poster_bytes = poster_image.file.read()
        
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
def create_checkout(payload: dict, db: Session = Depends(get_db)):
    frame_id = payload.get("frame_id")
    mockup_id = payload.get("mockup_id")
    map_config = payload.get("map_config")
    customer_email = payload.get("customer_email")
    bypass_payment = payload.get("bypass_payment", False)

    if not frame_id or not map_config or not customer_email:
        raise HTTPException(status_code=400, detail="Missing required checkout details")

    frame = db.query(models.Frame).filter(models.Frame.id == frame_id).first()
    if not frame:
        raise HTTPException(status_code=404, detail="Frame style not found")

    order_id = str(uuid.uuid4())
    base_price = 30.00
    total_price = base_price + frame.price_usd

    # Create the pending order record
    order = models.Order(
        id=order_id,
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
def render_final_order(
    order_id: str, 
    poster_image: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    # Fulfill the order by overlaying the high-res poster onto the chosen mockup scene
    order = db.query(models.Order).filter(models.Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
        
    if order.payment_status != "paid":
        raise HTTPException(status_code=400, detail="Order has not been paid yet")
        
    if not order.mockup_id:
        # User chose poster only (no mockup background needed). 
        # Simply save the poster image directly as final artifact.
        try:
            poster_bytes = poster_image.file.read()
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
        poster_bytes = poster_image.file.read()
        
        # Render high quality final image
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

# ==================== SAVED DESIGNS (USER ACCOUNTS) ====================

@app.post("/api/client/designs")
def save_design(payload: dict, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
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
def get_user_designs(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    designs = db.query(models.SavedDesign).filter(models.SavedDesign.user_id == current_user.id).all()
    return [{
        "id": d.id,
        "name": d.name,
        "map_config": json.loads(d.map_config),
        "created_at": d.created_at
    } for d in designs]

@app.delete("/api/client/designs/{design_id}")
def delete_design(design_id: int, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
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
