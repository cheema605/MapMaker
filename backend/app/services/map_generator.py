import os
import time
import glob
import urllib.parse
import hashlib
import asyncio
import json
import io
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
from playwright.async_api import async_playwright

# Directory Configs
DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data")
CACHE_DIR = os.path.join(DATA_DIR, "location_cache")
os.makedirs(CACHE_DIR, exist_ok=True)

# Cache expiry setting: 10 minutes (600 seconds) of inactivity
CACHE_EXPIRY_SECONDS = 600

def cleanup_expired_cache():
    """Removes cached location images that haven't been accessed recently."""
    now = time.time()
    pattern = os.path.join(CACHE_DIR, "*.png")
    for filepath in glob.glob(pattern):
        try:
            last_access = os.path.getatime(filepath)
            if now - last_access > CACHE_EXPIRY_SECONDS:
                os.remove(filepath)
        except Exception as e:
            print(f"Error during cache cleanup of {filepath}: {e}")

# Concurrency limit: Prevents GPU OOM crashes in multi-worker production setups.
render_semaphore = asyncio.Semaphore(1)

_browser_instance = None
_playwright_instance = None

async def init_browser():
    """Call this on FastAPI startup"""
    global _playwright_instance, _browser_instance
    if not _browser_instance:
        print("Starting Playwright Chromium instance...")
        _playwright_instance = await async_playwright().start()
        _browser_instance = await _playwright_instance.chromium.launch(
            args=[
                "--disable-dev-shm-usage", # Prevents crashes in Docker
                "--no-sandbox",
                "--disable-setuid-sandbox"
            ]
        )

async def close_browser():
    """Call this on FastAPI shutdown"""
    global _playwright_instance, _browser_instance
    if _browser_instance:
        await _browser_instance.close()
        _browser_instance = None
    if _playwright_instance:
        await _playwright_instance.stop()
        _playwright_instance = None

async def render_map_poster_server(config_dict: dict, width: int = 1500, height: int = 2000) -> Image.Image:
    """
    Renders a complete, high-resolution cartographic poster on the server.
    Uses headless Playwright targeting the /internal/render Next.js page.
    """
    cleanup_expired_cache()

    # Generate cache key based on settings
    lat = float(config_dict.get("lat", 0.0))
    lng = float(config_dict.get("lng", 0.0))
    zoom = float(config_dict.get("zoom", 12.0))
    theme = config_dict.get("theme", "cream")
    layout = config_dict.get("layout", "classic")
    
    # We use a hash of the full dictionary to ensure any custom style change busts the cache
    config_hash_str = json.dumps(config_dict, sort_keys=True)
    cache_str = f"v8_playwright_{width}_{height}_{config_hash_str}"
    cache_hash = hashlib.md5(cache_str.encode("utf-8")).hexdigest()
    cache_path = os.path.join(CACHE_DIR, f"{cache_hash}.png")

    if os.path.exists(cache_path):
        os.utime(cache_path, None)
        try:
            return Image.open(cache_path).convert("RGBA")
        except Exception:
            pass

    async with render_semaphore:
        if not _browser_instance:
            await init_browser()

        # Design viewport scaling math:
        base_width = 1000
        aspect_ratio = width / height
        base_height = int(base_width / aspect_ratio)
        dpr = width / base_width

        context = await _browser_instance.new_context(
            viewport={"width": base_width, "height": base_height},
            device_scale_factor=dpr
        )
        page = await context.new_page()

        try:
            frontend_url = os.getenv("FRONTEND_INTERNAL_URL", "http://localhost:3000")
            config_str = urllib.parse.quote(json.dumps(config_dict))

            await page.goto(f"{frontend_url}/internal/render?config={config_str}")

            # Increased timeout to 30s to allow heavy vector tiles to load on 300 DPI exports
            await page.wait_for_function("window.__RENDER_READY__ === true", timeout=30000)

            screenshot_bytes = await page.screenshot(type="png")
            image = Image.open(io.BytesIO(screenshot_bytes)).convert("RGBA")
            image.save(cache_path, "PNG")

            return image
        finally:
            await context.close()