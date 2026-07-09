import io
import logging
import hashlib
import time
import os
import pickle
import numpy as np
import cv2
from PIL import Image, ImageChops
from psd_tools import PSDImage
from functools import lru_cache

# Configure logging
logger = logging.getLogger("mockup-api.render")

# ===================== CONFIG =====================
MAX_OUTPUT_SIZE = 1600
# UPDATE VERSION TO INVALIDATE OLD BROKEN CACHES
# v13: Mask Support - extracts and applies @design layer mask
CACHE_VERSION = "v15_orientation_fix"

QUALITY_PRESETS = {
    "ultra": (3840, cv2.INTER_LANCZOS4),
    "very_high": (2400, cv2.INTER_LANCZOS4),
    "high": (2000, cv2.INTER_LANCZOS4),
    "med": (1600, cv2.INTER_LINEAR),
    "low": (1200, cv2.INTER_LINEAR),
}

def get_quality_settings(quality: str = "med"):
    return QUALITY_PRESETS.get(quality, QUALITY_PRESETS["med"])

# ==================== HELPERS ====================

def finalize_image(img: Image.Image) -> Image.Image:
    if img.mode == "RGBA":
        alpha_min, alpha_max = img.getchannel("A").getextrema()
        if alpha_min == 255:
            img = img.convert("RGB")
    return img

def get_accumulated_opacity(layer) -> int:
    """
    Calculate effective opacity by traversing up the layer tree.
    Returns 0-255.
    """
    opacity = 255.0
    current = layer
    while current and hasattr(current, 'parent') and current.parent:
        if hasattr(current, 'visible') and not current.visible:
            return 0
        if hasattr(current, 'opacity'):
            opacity = opacity * (current.opacity / 255.0)
        current = current.parent
    return int(opacity)

def get_smart_object_points(layer, scale=1.0):
    pts = None
    if hasattr(layer, "smart_object") and layer.smart_object:
        so = layer.smart_object
        if hasattr(so, "transform_box") and so.transform_box:
            tb = so.transform_box
            if hasattr(tb, "__iter__") and len(tb) >= 8:
                pts = [(float(tb[0]), float(tb[1])), (float(tb[2]), float(tb[3])),
                       (float(tb[4]), float(tb[5])), (float(tb[6]), float(tb[7]))]
    if not pts and hasattr(layer, "transform") and layer.transform:
        t = layer.transform
        pts = [(t.x0, t.y0), (t.x1, t.y1), (t.x2, t.y2), (t.x3, t.y3)]
    if not pts:
        b = layer.bbox
        pts = [(b[0], b[1]), (b[2], b[1]), (b[2], b[3]), (b[0], b[3])]
    
    return [(float(p[0] * scale), float(p[1] * scale)) for p in pts]

# ==================== CORE CLASSES ====================

def merge_images(mockup_bytes: bytes, asset_bytes: bytes, coordinates: dict = None):
    """
    Simple merge for non-PSD mockups (legacy compatibility).
    For basic image overlays without perspective transformation.
    """
    from PIL import Image
    mockup = Image.open(io.BytesIO(mockup_bytes)).convert("RGBA")
    asset = Image.open(io.BytesIO(asset_bytes)).convert("RGBA")
    
    if coordinates and "x" in coordinates and "y" in coordinates:
        x, y = coordinates["x"], coordinates["y"]
        if "width" in coordinates and "height" in coordinates:
            asset = asset.resize((coordinates["width"], coordinates["height"]), Image.Resampling.LANCZOS)
        mockup.paste(asset, (x, y), asset)
    else:
        # Default: center at 50% size
        asset = asset.resize((mockup.width // 2, mockup.height // 2), Image.Resampling.LANCZOS)
        x = (mockup.width - asset.width) // 2
        y = (mockup.height - asset.height) // 2
        mockup.paste(asset, (x, y), asset)
    
    return finalize_image(mockup)

class PreparedMockup:
    def __init__(self, base_template, foreground_layers_data, points_scaled, canvas_size, rotation_direction="left", mask_image=None, mask_offset=(0,0)):
        self.base_template = base_template
        self.foreground_layers_data = foreground_layers_data  # List of dicts
        self.points_scaled = points_scaled
        self.canvas_size = canvas_size
        self.rotation_direction = rotation_direction
        self.blend_mode = "NORMAL"
        self.mask_image = mask_image # PIL Image of the mask
        self.mask_offset = mask_offset # (left, top) of the mask in PSD coordinates
        self.is_portrait = False
        self.is_landscape = False

# ==================== CACHING ====================
_SERVICE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CACHE_DIR = os.path.join(_SERVICE_DIR, "data", "cache")
MAX_CACHED_MOCKUPS = 200

def _get_cache_path(cache_key):
    os.makedirs(CACHE_DIR, exist_ok=True)
    return os.path.join(CACHE_DIR, f"{cache_key}.pkl")

def _cache_exists(cache_key):
    """Check if a cache file exists for the given key"""
    return os.path.exists(_get_cache_path(cache_key))

def _save_to_cache(cache_key, prepared):
    try:
        with open(_get_cache_path(cache_key), "wb") as f:
            pickle.dump(prepared, f, protocol=pickle.HIGHEST_PROTOCOL)
    except Exception as e:
        logger.warning(f"Cache save failed: {e}")

def _load_from_cache(cache_key):
    path = _get_cache_path(cache_key)
    if os.path.exists(path):
        os.utime(path, None)  # Touch
        with open(path, "rb") as f:
            return pickle.load(f)
    return None

def _evict_old_cache():
    """Evict oldest cache files if over limit"""
    import glob
    cache_files = glob.glob(os.path.join(CACHE_DIR, "*.pkl"))
    if len(cache_files) > MAX_CACHED_MOCKUPS:
        cache_files.sort(key=lambda x: os.path.getmtime(x))
        for cache_file in cache_files[:len(cache_files) - MAX_CACHED_MOCKUPS]:
            try:
                os.remove(cache_file)
            except:
                pass

# ==================== PREPARATION LOGIC ====================

def prepare_mockup_for_batch(psd_bytes: bytes, rotation_direction="left", quality="med", mockup_name=None, enable_local_cache=True, hide_design_layer=False) -> PreparedMockup:
    max_output_size, interpolation = get_quality_settings(quality)
    psd_hash = hashlib.md5(psd_bytes).hexdigest()

    cache_key = None
    if mockup_name:
        clean_name = os.path.splitext(os.path.basename(mockup_name))[0]
        cache_key = f"{clean_name}_{quality}_{CACHE_VERSION}"
    
    if not cache_key or not _load_from_cache(cache_key):
        cache_key = f"{psd_hash}_{rotation_direction}_{quality}_{CACHE_VERSION}"
    
    if enable_local_cache:
        cached = _load_from_cache(cache_key)
        if cached:
            logger.info(f"Using cached mockup: {cache_key}")
            return cached

    logger.info(f"Preparing new mockup: {mockup_name or 'unnamed'}")
    
    # 1. Load PSD
    psd = PSDImage.open(io.BytesIO(psd_bytes))
    w, h = psd.width, psd.height
    scale = min(max_output_size / w, max_output_size / h, 1.0)
    final_size = (int(w * scale), int(h * scale))

    # 2. Find Design Layer
    all_layers = []
    def walk(layers):
        res = []
        for l in layers:
            if l.is_group():
                res.extend(walk(l))
            else:
                res.append(l)
        return res
    all_layers = walk(psd)

    panel_layer = None
    panel_index = -1
    for i, layer in enumerate(all_layers):
        if layer.name and layer.name.strip().lower() in ["@mockup", "@design"]:
            panel_layer = layer
            panel_index = i
            break
            
    if not panel_layer:
        raise ValueError("@design layer not found")

    # 3. Design Layer Properties
    blend_mode = "NORMAL"
    if hasattr(panel_layer, "blend_mode"):
        blend_mode = str(panel_layer.blend_mode).replace("BlendMode.", "").upper()
        if blend_mode != "NORMAL":
            logger.info(f"@design blend mode: {blend_mode}")
    
        if blend_mode != "NORMAL":
            logger.info(f"@design blend mode: {blend_mode}")
    
    points_scaled = get_smart_object_points(panel_layer, scale)

    # --- Extract Mask if present ---
    mask_image = None
    mask_offset = (0, 0)
    
    if hasattr(panel_layer, 'mask') and panel_layer.mask:
        try:
            # Direct extraction from layer.mask
            # psd-tools mask object has topil() method
            logger.info("Found Mask attribute on @design layer. Extracting...")
            m_img = panel_layer.mask.topil()
            
            if m_img:
                mask_image = m_img
                # Mask offset
                # bbox is (left, top, right, bottom) available on mask object directly
                # Or .left, .top attributes
                data = panel_layer.mask
                mask_offset = (data.left * scale, data.top * scale)
                logger.info(f"Mask extracted: size={mask_image.size}, offset={mask_offset}")
                
                # DEBUG: Save extracted mask
                mask_image.save("debug_mask_extracted.png")
                
                # Resize mask if scale != 1.0 (though scale usually 1.0 here unless quality changed)
                if scale != 1.0:
                        new_size = (int(mask_image.width * scale), int(mask_image.height * scale))
                        mask_image = mask_image.resize(new_size, Image.Resampling.LANCZOS)
            else:
                logger.warning("Mask attribute present, but topil() returned None")
                        
        except Exception as e:
            logger.error(f"Failed to extract mask: {e}")

    # 4. Extract Foreground Layers (layers AFTER @design in the list)
    foreground_layers = all_layers[panel_index + 1:]

    # 5. Process Foreground Layers INDIVIDUALLY
    foreground_layers_data = []
    for layer in foreground_layers:
        if not layer.visible:
            continue
        
        # Calculate Opacity considering groups
        true_opacity = get_accumulated_opacity(layer)
        if true_opacity == 0:
            continue

        # Render layer
        l_img = layer.composite()
        if not l_img:
            continue

        # Resize
        if scale != 1.0:
            lw = int(l_img.width * scale)
            lh = int(l_img.height * scale)
            if lw > 0 and lh > 0:
                l_img = l_img.resize((lw, lh), Image.Resampling.LANCZOS)
        
        # Position
        lx, ly = 0, 0
        if layer.bbox:
            lx = int(layer.bbox[0] * scale)
            ly = int(layer.bbox[1] * scale)

        # Mode
        l_mode = "NORMAL"
        if hasattr(layer, "blend_mode"):
            l_mode = str(layer.blend_mode).replace("BlendMode.", "").upper()

        foreground_layers_data.append({
            "image": l_img,
            "mode": l_mode,
            "offset": (lx, ly),
            "opacity": true_opacity,
            "name": layer.name
        })

    logger.info(f"Extracted {len(foreground_layers_data)} foreground layers")

    # 6. Render Background
    # Toggle controls whether to hide @design during composite
    # - hide_design_layer=False (default): Preserves effects (shadows, glows) but includes @design
    # - hide_design_layer=True: Clean background but may break psd-tools effect rendering
    
    if hide_design_layer:
        logger.info("Compositing background with @design HIDDEN (may break effects)")
        was_visible = panel_layer.visible
        panel_layer.visible = False
        base = psd.composite()
        panel_layer.visible = was_visible
    else:
        original_opacity = panel_layer.opacity
    panel_layer.opacity = 0

    base = psd.composite()

    panel_layer.opacity = original_opacity
    
    logger.info(f"Background composite: size={base.size}, mode={base.mode}")
    
    base = base.resize(final_size, interpolation)

    # 7. Package
    # 7. Package
    prepared = PreparedMockup(base, foreground_layers_data, points_scaled, (w, h), rotation_direction, mask_image, mask_offset)
    if mockup_name:
        lower_name = mockup_name.lower()
        if "portrait" in lower_name:
            prepared.is_portrait = True
            logger.info(f"Mockup detected as PORTRAIT based on filename: {mockup_name}")
        elif "landscape" in lower_name:
            prepared.is_landscape = True
            logger.info(f"Mockup detected as LANDSCAPE based on filename: {mockup_name}")
    
    prepared.blend_mode = blend_mode
    
    if enable_local_cache:
        _save_to_cache(cache_key, prepared)
        _evict_old_cache()
    
    logger.info(f"Mockup prepared successfully")
    return prepared

# ==================== APPLICATION LOGIC ====================

def _apply_blend_mode(base, overlay, mode, offset, opacity=255):
    try:
        # Create canvas for overlay
        overlay_canvas = Image.new("RGBA", base.size, (0, 0, 0, 0))
        overlay_canvas.paste(overlay, offset, overlay)
        
        # Handle Opacity
        if opacity < 255:
            r, g, b, a = overlay_canvas.split()
            a = a.point(lambda p: int(p * (opacity / 255.0)))
            overlay_canvas = Image.merge("RGBA", (r, g, b, a))

        overlay_alpha = overlay_canvas.split()[3]
        
        # Convert to RGB for math
        img_base = base.convert("RGB")
        img_overlay = overlay_canvas.convert("RGB")
        
        blended = None
        mode = mode.upper()
        
        if mode == "MULTIPLY":
            logger.info(f"Applying Manual MULTIPLY blend mode for asset")
            blended = ImageChops.multiply(img_base, img_overlay)
        elif mode in ["SCREEN", "LINEAR_DODGE"]:
            blended = ImageChops.screen(img_base, img_overlay)
        elif mode in ["OVERLAY", "SOFT_LIGHT", "HARD_LIGHT"]:
            blended = ImageChops.overlay(img_base, img_overlay)
        elif mode == "LINEAR_BURN":
            blended = ImageChops.multiply(img_base, img_overlay)
        else:
            base.paste(overlay_canvas, (0, 0), overlay_alpha)
            return

        base.paste(blended, (0, 0), overlay_alpha)
    except Exception as e:
        logger.warning(f"Blend mode {mode} failed: {e}")
        base.paste(overlay, offset, overlay)  # Fallback

def _apply_perspective_transform(asset, points, rotation_direction="left", force_portrait=False, force_landscape=False):
    MAX_ASSET_DIM = 3000
    if max(asset.width, asset.height) > MAX_ASSET_DIM:
        scale_factor = MAX_ASSET_DIM / max(asset.width, asset.height)
        asset = asset.resize((int(asset.width*scale_factor), int(asset.height*scale_factor)), Image.Resampling.LANCZOS)

    if rotation_direction == "none":
        pass
    else:
        # Auto-rotate logic using Edge Lengths (Intrinsic Aspect Ratio)
        # points: [TL, TR, BR, BL]
        
        # Top Edge (Width)
        p0, p1 = points[0], points[1]
        width_edge = np.hypot(p1[0] - p0[0], p1[1] - p0[1])

        # Left Edge (Height)
        p3 = points[3]
        height_edge = np.hypot(p3[0] - p0[0], p3[1] - p0[1])

        if force_portrait:
            frame_is_landscape = False
        elif force_landscape:
            frame_is_landscape = True
        else:
            frame_is_landscape = width_edge > height_edge
        
        asset_is_landscape = asset.width > asset.height

        if frame_is_landscape != asset_is_landscape:
            logger.info(f"Asset orientation mismatch: Frame is {'Landscape' if frame_is_landscape else 'Portrait'}, Asset is {'Landscape' if asset_is_landscape else 'Portrait'}. Rotating asset.")
            angle = 90 if rotation_direction == "left" else -90
            asset = asset.rotate(angle, expand=True)

    asset_np = np.array(asset.convert("RGBA"))
    asset_cv = cv2.cvtColor(asset_np, cv2.COLOR_RGBA2BGRA)
    h, w = asset_cv.shape[:2]
    
    src = np.array([[0, 0], [w, 0], [w, h], [0, h]], dtype=np.float32)
    dst = np.array(points, dtype=np.float32)
    
    min_x, min_y = dst.min(axis=0)
    max_x, max_y = dst.max(axis=0)
    
    off_x, off_y = int(np.floor(min_x)), int(np.floor(min_y))
    bw, bh = int(np.ceil(max_x)) - off_x + 1, int(np.ceil(max_y)) - off_y + 1
    
    dst -= np.array([off_x, off_y], dtype=np.float32)
    M = cv2.getPerspectiveTransform(src, dst)
    
    warped = cv2.warpPerspective(asset_cv, M, (bw, bh), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(0,0,0,0))
    return Image.fromarray(cv2.cvtColor(warped, cv2.COLOR_BGRA2RGBA)), (off_x, off_y)

def apply_asset_to_prepared_mockup(prepared: PreparedMockup, asset_bytes: bytes) -> Image.Image:
    base = prepared.base_template.copy()
    asset = Image.open(io.BytesIO(asset_bytes)).convert("RGBA")
    
    # 1. Warp Asset
    warped, offset = _apply_perspective_transform(
        asset, 
        prepared.points_scaled, 
        prepared.rotation_direction, 
        getattr(prepared, 'is_portrait', False),
        getattr(prepared, 'is_landscape', False)
    )
    
    # --- Apply @design Layer Mask if present ---
    if prepared.mask_image:
        try:
            logger.info("Applying @design layer mask to asset")
            mx, my = prepared.mask_offset
            ox, oy = offset

            # Relative position of mask to warped asset
            rel_x = int(mx - ox)
            rel_y = int(my - oy)

            # Default outside mask = hidden
            final_mask = Image.new("L", warped.size, 0)

            final_mask.paste(
                prepared.mask_image,
                (rel_x, rel_y)
            )
            
            # DEBUG: Save final mask
            final_mask.save("debug_mask_final.png")
            logger.info(f"Saved debug_mask_final.png. Rel offset: ({rel_x}, {rel_y})")

            # Apply mask to alpha
            r, g, b, a = warped.split()
            a = ImageChops.multiply(a, final_mask)

            warped = Image.merge("RGBA", (r, g, b, a))
            logger.info("Applied @design layer mask to asset")

        except Exception as e:
            logger.warning(f"Mask application failed: {e}")

    # 2. Place Asset (with @design blend mode)
    if prepared.blend_mode != "NORMAL":
        _apply_blend_mode(base, warped, prepared.blend_mode, offset)
    else:
        base.paste(warped, offset, warped)
    
    # 3. Apply Foregrounds (Layer by Layer)
    for l_data in prepared.foreground_layers_data:
        _apply_blend_mode(base, l_data["image"], l_data["mode"], l_data["offset"], l_data["opacity"])
        
    return finalize_image(base)

def process_psd_mockup(psd_bytes: bytes, asset_bytes: bytes, rotation_direction="left", quality="med", mockup_name=None, hide_design_layer=False) -> Image.Image:
    prepared = prepare_mockup_for_batch(psd_bytes, rotation_direction, quality, mockup_name, hide_design_layer=hide_design_layer)
    return apply_asset_to_prepared_mockup(prepared, asset_bytes)