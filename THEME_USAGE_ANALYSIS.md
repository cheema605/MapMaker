# Theme System Analysis - MapMaker Codebase

## Overview
The MapMaker application has a comprehensive theme system for map poster customization. Themes control visual styling of map posters and are used throughout the editor/design creation feature.

---

## 1. THEMES.MD CONTENT

**File:** [themes.md](themes.md)

The `themes.md` file documents **4 pre-designed poster themes** with detailed styling guides:

### Theme Descriptions:

1. **The Terminal** (Cyberpunk/Developer Vibe)
   - Vibe: Neon, high-contrast, technical, nocturnal
   - Colors: Deep black background (#0D1117), terminal green (#00FF00), cyan (#00FFFF)
   - Strategy: Strips the map to only glowing road networks

2. **The Ashen Path** (Dark Fantasy/Gritty)
   - Vibe: Grim, heavy, cinematic, metallic
   - Colors: Very dark grey (#1C1C1C), true black water (#0F0F0F), crimson red roads (#8B0000), muted gold accents (#D4AF37)
   - Strategy: Heavy serif fonts, 3D building extrusion for jagged texture

3. **The Schematic** (Blueprint)
   - Vibe: Precise, architectural, retro-technical
   - Colors: Classic blueprint blue (#004DA3), dark blue (#003B7E), white lines (#FFFFFF)
   - Strategy: Squared line caps, grid patterns, technical fonts

4. **The Monolith** (High-Contrast Minimalist)
   - Vibe: Modern, clean, stark, gallery-ready
   - Colors: Off-white background (#F9F9F9), pure white water (#FFFFFF), pure black roads (#000000)
   - Strategy: Magic is in line-width expressions - highways thick (6-8px), residential thin (1px or less)

---

## 2. FRONTEND FILES HANDLING THEMES

### [frontend/lib/editor-data.ts](frontend/lib/editor-data.ts)
Defines the **PosterStyle** type and preset styles for the editor:

```typescript
export type PosterStyle = {
  id: string
  name: string
  src: string
  swatch: string           // Color swatch OKLCh format
  panel: string            // Caption background color
  text: string             // Text color on panel
  muted: string            // Muted secondary color
  basemapTheme: string     // Maps to a tile provider theme ID
}

// 4 Preset Styles:
export const posterStyles: PosterStyle[] = [
  {
    id: 'cream',
    name: 'Cream Terracotta',
    basemapTheme: 'positron_nl',    // Light, no labels
    panel: 'oklch(0.96 0.02 70)',
    text: 'oklch(0.25 0.03 50)',
    muted: 'oklch(0.5 0.05 45)',
  },
  {
    id: 'navy',
    name: 'Midnight Navy',
    basemapTheme: 'dark_gray',      // Dark ESRI canvas
    panel: 'oklch(0.28 0.07 250)',
    text: 'oklch(0.97 0.01 250)',
    muted: 'oklch(0.75 0.04 250)',
  },
  {
    id: 'sage',
    name: 'Sage Garden',
    basemapTheme: 'alidade_smooth', // Ultra-smooth vector light
    panel: 'oklch(0.93 0.03 150)',
    text: 'oklch(0.3 0.05 150)',
    muted: 'oklch(0.5 0.05 150)',
  },
  {
    id: 'mono',
    name: 'Mono Black',
    basemapTheme: 'dark_matter_nl',  // Pure black, no labels
    panel: 'oklch(0.16 0 0)',
    text: 'oklch(0.98 0 0)',
    muted: 'oklch(0.7 0 0)',
  },
]
```

**Key Point:** Each poster style links to a `basemapTheme` (tile provider ID), connecting the design UI to the underlying map rendering.

### [frontend/lib/map-utils.ts](frontend/lib/map-utils.ts)
Contains the **MapConfig interface** and **theme rendering logic**:

```typescript
export interface MapConfig {
  lat: number
  lng: number
  zoom: number
  theme: string                    // Theme ID (e.g., "positron_nl")
  layout: string
  title: string
  subtitle: string
  showCoordinates: boolean
  font: string

  // Custom styling settings
  useCustomStyles?: boolean
  backgroundColor?: string
  waterColor?: string
  parkColor?: string
  roadMinorColor?: string
  roadMinorWidth?: number
  roadMajorColor?: string
  roadMajorWidth?: number
  labelColor?: string
  labelHaloColor?: string
  
  // Advanced custom theme features
  showLabels?: boolean
  labelFont?: "sans-serif" | "serif" | "monospace"
  showParks?: boolean
  showBuildings?: boolean
  buildingColor?: string
  buildingOpacity?: number
  extrudeBuildings?: boolean
  roadCap?: "round" | "square" | "butt"
}
```

#### Theme-Based Paint Palette Logic (lines 235-390):

The code determines colors based on the `config.theme` value:

**Dark Themes Detected:** 
```typescript
const isDarkTheme = [
  "dark_matter", "dark_matter_nl", "alidade_smooth_dark",
  "dark_gray", "obsidian", "urban_dark"
].includes(config.theme);
```

**Tile Provider URLs:**
```typescript
export const BASEMAP_URLS: Record<string, string> = {
  // CartoDB
  positron_nl: "https://a.basemaps.cartocdn.com/rastertiles/light_nolabels/{z}/{x}/{y}{r}.png",
  dark_matter: "https://a.basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}{r}.png",
  dark_matter_nl: "https://a.basemaps.cartocdn.com/rastertiles/dark_nolabels/{z}/{x}/{y}{r}.png",
  
  // Stadia / Stamen
  alidade_smooth: "https://tiles.stadiamaps.com/tiles/alidade_smooth/{z}/{x}/{y}{r}.png",
  alidade_smooth_dark: "https://tiles.stadiamaps.com/tiles/alidade_smooth_dark/{z}/{x}/{y}{r}.png",
  toner: "https://tiles.stadiamaps.com/tiles/stamen_toner/{z}/{x}/{y}{r}.png",
  watercolor: "https://tiles.stadiamaps.com/tiles/stamen_watercolor/{z}/{x}/{y}.jpg",
  
  // ESRI / ArcGIS
  dark_gray: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
  street: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
  
  // And many more...
}
```

**Color Mapping by Theme (Switch Statement):**
```typescript
switch (config.theme) {
  case "positron":
  case "positron_nl":
  case "cream":
  case "nordic":
  case "urban_light":
    bg     = "#f2ece0"
    water  = "#c0784a"   // Terracotta
    road0  = "#1a1a1a"
    road1  = "#1a1a1a"
    road2  = "#3a3a3a"
    road3  = "#555555"
    road0w = 5;  road1w = 3.5;  road2w = 2.2;  road3w = 1.0
    labelColor = "#1a1a1a"
    // ... more assignments
    break

  case "dark_gray":
  case "obsidian":
  case "urban_dark":
  case "dark_matter":
  case "dark_matter_nl":
  case "navy":
    bg     = "#0d1b2a"
    water  = "#2a5f8f"   // Vibrant blue
    road0  = "#ffffff"
    road1  = "#d0dce8"
    // ... and so on for other themes
}
```

### [frontend/components/editor/poster-editor.tsx](frontend/components/editor/poster-editor.tsx)

**Theme Usage in the Editor:**

1. **State Management:**
   ```typescript
   const [style, setStyle] = useState(posterStyles[0])  // Cream Terracotta default
   ```

2. **Style Selection (UI):**
   - User selects from `posterStyles` array
   - When selected, both visual panel colors AND map theme are updated

3. **LocalStorage Integration:**
   ```typescript
   // Restores saved config from localStorage, including theme
   if (config.theme) {
     const matchStyle = posterStyles.find(s => s.basemapTheme === config.theme)
     if (matchStyle) setStyle(matchStyle)
   }
   ```

4. **Checkout Integration:**
   ```typescript
   body: JSON.stringify({
     frame_id: targetFrameId,
     map_config: {
       lat, lng, zoom,
       theme: style.basemapTheme,  // ← THEME PASSED TO BACKEND
       layout: "classic",
       title, subtitle,
       showCoordinates: showCoords,
       font: "sans",
     },
     customer_email: user?.email,
     bypass_payment: bypass,
   })
   ```

### [frontend/components/editor/poster-preview.tsx](frontend/components/editor/poster-preview.tsx)

**How Theme Renders:**

```typescript
<InteractiveMap
  lat={lat}
  lng={lng}
  zoom={zoom}
  theme={style.basemapTheme}        // ← THEME PASSED TO MAP COMPONENT
  onMapChange={onMapChange}
  useCustomStyles={false}
/>
```

The `InteractiveMap` component receives the theme and renders the map accordingly.

---

## 3. BACKEND DATABASE MODEL

### [backend/app/db/models.py](backend/app/db/models.py)

```python
class CustomMapTheme(Base):
    __tablename__ = "custom_map_themes"

    id = Column(String, primary_key=True, index=True)
    label = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    theme_group = Column(String, default="Custom")
    tile_url = Column(String, nullable=True)
    is_dark = Column(Boolean, default=False)
    swatch_colors = Column(String, default="#ffffff,#cccccc,#999999")  # CSV
    is_enabled = Column(Boolean, default=True)
    config = Column(Text, nullable=True)  # JSON for advanced styling
```

**Key Fields:**
- `id`: Theme identifier (e.g., "positron_nl", "terminal")
- `label`: Human-readable name
- `tile_url`: Tile server URL with {z}/{x}/{y} placeholders
- `is_dark`: Boolean flag for dark theme detection
- `swatch_colors`: Comma-separated color hex codes
- `config`: JSON string with `MapConfig` styling overrides for advanced themes

---

## 4. BACKEND THEME SEEDING

### [backend/app/main.py](backend/app/main.py) (Lines 71-220)

#### Initial Themes (19 Seeded):

**CartoDB:**
- `positron_nl` - Minimal light, no labels
- `dark_matter_nl` - Pure black, no labels
- `voyager` - Colorful street map with labels
- `voyager_nl` - Voyager clean, no labels

**Stadia / Stamen:**
- `alidade_smooth` - Ultra-smooth vector light
- `alidade_smooth_dark` - Ultra-smooth vector dark
- `toner` - High-contrast B&W editorial
- `toner_lite` - Soft grayscale
- `watercolor` - Hand-painted look
- `terrain` - Topographic
- `outdoors` - Hiking/trails focus

**ESRI / ArcGIS:**
- `natgeo` - National Geographic style
- `street` - Detailed streets
- `topo` - Topographic
- `gray` - Light gray canvas
- `dark_gray` - Dark muted gray

**Specialty:**
- `topo_open` - OpenTopoMap
- `osm` - OpenStreetMap

#### Advanced Vector Themes (4 Custom):

1. **terminal** - Cyberpunk neon theme
   ```python
   config = {
     "useCustomStyles": True,
     "backgroundColor": "#0d1117",
     "roadMajorColor": "#00ff00",  # Neon green
     "labelFont": "monospace",
     "showBuildings": False,
   }
   ```

2. **ashen-path** - Dark fantasy theme
   ```python
   config = {
     "useCustomStyles": True,
     "backgroundColor": "#1c1c1c",
     "roadMajorColor": "#8b0000",  # Crimson
     "labelFont": "serif",
     "extrudeBuildings": True,
   }
   ```

3. **schematic** - Blueprint technical theme
   ```python
   config = {
     "useCustomStyles": True,
     "backgroundColor": "#004da3",  # Blueprint blue
     "roadCap": "square",
     "labelFont": "sans-serif",
   }
   ```

4. **monolith** - High-contrast minimalist
   ```python
   config = {
     "useCustomStyles": True,
     "backgroundColor": "#f9f9f9",
     "roadMajorWidth": 6.0,
     "roadMinorWidth": 0.6,
     "showLabels": False,
     "roadCap": "round"
   }
   ```

---

## 5. BACKEND API ENDPOINTS FOR THEMES

### [backend/app/main.py](backend/app/main.py) (Lines 761-850)

#### 1. **List Themes (Client View)**
```
GET /api/client/themes
```
Returns all enabled themes with public-facing data:
```json
{
  "id": "positron_nl",
  "label": "Positron",
  "desc": "Minimal light, no labels",
  "group": "CartoDB",
  "tileUrl": "https://a.basemaps.cartocdn.com/rastertiles/light_nolabels/{z}/{x}/{y}{r}.png",
  "isDark": false,
  "swatchColors": ["#f5f5f5", "#d4e8f5", "#cccccc"],
  "enabled": true,
  "config": { /* MapConfig overrides if set */ }
}
```

#### 2. **Create Theme (Admin)**
```
POST /api/admin/themes
Headers: Authorization: Bearer {admin_token}
Body (FormData):
  - theme_id: "my_custom_theme"
  - label: "My Custom Theme"
  - description: "Optional description"
  - theme_group: "Custom"
  - tile_url: "https://..."
  - is_dark: false
  - swatch_colors: "#ffffff,#cccccc,#999999"
  - config_json: '{ "useCustomStyles": true, ... }'
```

#### 3. **Update Theme Status (Admin)**
```
PATCH /api/admin/themes/{theme_id}
Headers: Authorization: Bearer {admin_token}
Body (FormData):
  - is_enabled: true|false
```

#### 4. **Delete Theme (Admin)**
```
DELETE /api/admin/themes/{theme_id}
Headers: Authorization: Bearer {admin_token}
```

#### 5. **Full Theme Update (Admin)**
```
PUT /api/admin/themes/{theme_id}
Headers: Authorization: Bearer {admin_token}
Body (FormData): Same as POST /api/admin/themes
```

---

## 6. THEME FLOW IN DESIGN CREATION

### User Journey:

1. **Editor Loads** → Default style set to `posterStyles[0]` (Cream Terracotta)

2. **User Selects Style**
   - Clicks style pill in sidebar
   - `setStyle()` updates React state
   - UI colors update (panel, text, swatches)
   - Map re-renders with new `style.basemapTheme`

3. **Map Renders**
   - `PosterPreview` passes `style.basemapTheme` to `InteractiveMap`
   - Frontend fetches tiles from `BASEMAP_URLS[theme]`
   - Canvas renders with theme-specific paint colors

4. **User Saves Design**
   ```
   POST /api/client/designs
   Body: {
     name: "Lisbon Map",
     map_config: {
       theme: "positron_nl",  // ← THEME PERSISTED
       lat, lng, zoom, layout, ...
     }
   }
   ```

5. **User Checks Out**
   ```
   POST /api/client/checkout
   Body: {
     map_config: {
       theme: "positron_nl"  // ← THEME SENT TO BACKEND
     }
   }
   ```

6. **Backend Processes Order**
   - Stores `map_config` as JSON in `Order.map_config`
   - Theme used during final poster rendering

---

## 7. SERVICES THAT USE THEMES

### [backend/app/services/render_service.py](backend/app/services/render_service.py)

The render service handles PSD mockup compositing but doesn't directly apply themes. Themes are applied at the map rendering stage (canvas or MapLibre-GL) before being composited into mockups.

### [backend/app/services/email_service.py](backend/app/services/email_service.py)

Email service is theme-agnostic; no theme logic here.

---

## 8. SUMMARY OF THEME IMPLEMENTATION

### Theme ID Pattern:
```
[group]_[style]_[variant]
Examples:
  - positron_nl (CartoDB Positron, no labels)
  - alidade_smooth_dark (Stadia Alidade, dark)
  - terminal (Custom vector-based cyberpunk)
```

### Data Flow:

```
Frontend Editor
  ↓
posterStyles[] (4 presets + more from API)
  ↓
User selects style → setStyle() → style.basemapTheme
  ↓
PosterPreview → InteractiveMap(theme=basemapTheme)
  ↓
map-utils.ts → MapConfig.theme
  ↓
drawMapPoster() → Color palette lookup by theme
  ↓
Canvas/Map Rendering with theme colors
  ↓
On Checkout:
  map_config.theme → Backend
    ↓
  Stored in Order.map_config
    ↓
  Used during final poster render
```

### Key Connections:

| Component | Stores/Uses | Theme Property |
|-----------|-------------|-----------------|
| Frontend Editor | `posterStyles[]` | `basemapTheme` |
| PosterPreview | `InteractiveMap` prop | `theme` |
| MapConfig | Config object | `theme` |
| map-utils.ts | Palette lookup | `config.theme` |
| Backend Model | `CustomMapTheme` table | `id`, `config` |
| Order Model | Persisted config | `map_config` JSON |
| Backend API | GET/POST/PUT/DELETE | `/api/client/themes`, `/api/admin/themes` |

---

## 9. EXPANSION POINTS

### To Add New Themes:

1. **Simple Tile-based Theme:**
   - Add to `BASEMAP_URLS` in [map-utils.ts](frontend/lib/map-utils.ts)
   - Add switch case in `drawMapPoster()` for color palette
   - Seed in backend via SQL or POST endpoint

2. **Advanced Custom Theme (with config):**
   - Create config JSON matching `MapConfig` properties
   - POST to `/api/admin/themes` with `config_json` parameter
   - Frontend will automatically include in theme list

3. **New Poster Style (UI shortcut):**
   - Add to `posterStyles[]` in [editor-data.ts](frontend/lib/editor-data.ts)
   - Must map `basemapTheme` to an existing theme ID
   - Optionally link to saved design reference image

---

## Files Summary

| File | Purpose | Theme-Related Content |
|------|---------|----------------------|
| [themes.md](themes.md) | Documentation | 4 theme design guides |
| [frontend/lib/editor-data.ts](frontend/lib/editor-data.ts) | Type definitions | `PosterStyle`, 4 presets |
| [frontend/lib/map-utils.ts](frontend/lib/map-utils.ts) | Core logic | `MapConfig`, tile URLs, color palettes, rendering |
| [frontend/components/editor/poster-editor.tsx](frontend/components/editor/poster-editor.tsx) | UI component | Style selection, state management |
| [frontend/components/editor/poster-preview.tsx](frontend/components/editor/poster-preview.tsx) | Preview component | Passes theme to map |
| [backend/app/db/models.py](backend/app/db/models.py) | Database | `CustomMapTheme` model |
| [backend/app/main.py](backend/app/main.py) | API & Seeding | Theme endpoints, 23 seeded themes |
| [backend/app/services/render_service.py](backend/app/services/render_service.py) | Services | PSD rendering (no direct theme logic) |
