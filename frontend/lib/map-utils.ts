export interface MapConfig {
  lat: number;
  lng: number;
  zoom: number;
  theme: string;
  layout: string;
  title: string;
  subtitle: string;
  showCoordinates: boolean;
  font: string;

  // Custom styling settings
  useCustomStyles?: boolean;
  backgroundColor?: string;
  waterColor?: string;
  parkColor?: string;
  roadMinorColor?: string;
  roadMinorWidth?: number;
  roadMajorColor?: string;
  roadMajorWidth?: number;
  labelColor?: string;
  labelHaloColor?: string;
  advancedCustomJs?: string;

  // Expanded custom theme features
  showLabels?: boolean;
  labelFont?: "sans-serif" | "serif" | "monospace";
  showParks?: boolean;
  showBuildings?: boolean;
  buildingColor?: string;
  buildingOpacity?: number;
  extrudeBuildings?: boolean;
  roadCap?: "round" | "square" | "butt";
  // Custom colors for non-map and text elements
  customPanelColor?: string;
  customTextColor?: string;
  customMutedColor?: string;
  // Inner Border customizations
  showInnerBorder?: boolean;
  innerBorderColor?: string;
  innerBorderWidth?: number;
}

// ─── Basemap Tile Providers ───────────────────────────────────────────────────
// Sources: CartoDB, Stadia/Stamen, ESRI ArcGIS, OpenTopoMap, CyclOSM (all free)
export const BASEMAP_URLS: Record<string, string> = {
  // ── CartoDB ────────────────────────────────────────────────────────────────
  // Minimal clean styles, great for typography-focused posters
  positron:    "https://a.basemaps.cartocdn.com/rastertiles/light_all/{z}/{x}/{y}{r}.png",
  positron_nl: "https://a.basemaps.cartocdn.com/rastertiles/light_nolabels/{z}/{x}/{y}{r}.png",
  dark_matter: "https://a.basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}{r}.png",
  dark_matter_nl: "https://a.basemaps.cartocdn.com/rastertiles/dark_nolabels/{z}/{x}/{y}{r}.png",
  voyager:     "https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
  voyager_nl:  "https://a.basemaps.cartocdn.com/rastertiles/voyager_nolabels/{z}/{x}/{y}{r}.png",

  // ── Stadia / Stamen ────────────────────────────────────────────────────────
  // Artistic styles — must be credited. Free tier; labels via Stamen.
  // Stamen Toner: high-contrast B&W editorial look, excellent for retro prints
  toner:       "https://tiles.stadiamaps.com/tiles/stamen_toner/{z}/{x}/{y}{r}.png",
  toner_lite:  "https://tiles.stadiamaps.com/tiles/stamen_toner_lite/{z}/{x}/{y}{r}.png",
  // Stamen Watercolor: hand-painted look with canvas textures — unique and beautiful
  watercolor:  "https://tiles.stadiamaps.com/tiles/stamen_watercolor/{z}/{x}/{y}.jpg",
  // Stamen Terrain: topographic with vegetation, elevation, and natural labels
  terrain:     "https://tiles.stadiamaps.com/tiles/stamen_terrain/{z}/{x}/{y}{r}.png",
  // Stadia Alidade: ultra-smooth clean vector-rendered
  alidade_smooth:      "https://tiles.stadiamaps.com/tiles/alidade_smooth/{z}/{x}/{y}{r}.png",
  alidade_smooth_dark: "https://tiles.stadiamaps.com/tiles/alidade_smooth_dark/{z}/{x}/{y}{r}.png",
  // Stadia Outdoors: hiking/outdoors focus with trail markings
  outdoors:    "https://tiles.stadiamaps.com/tiles/outdoors/{z}/{x}/{y}{r}.png",

  // ── ESRI / ArcGIS ─────────────────────────────────────────────────────────
  // High-quality authoritative maps from ESRI — beautifully detailed
  // NatGeo: National Geographic editorial style — rich, warm, paper-like
  natgeo:      "https://server.arcgisonline.com/ArcGIS/rest/services/NatGeo_World_Map/MapServer/tile/{z}/{y}/{x}",
  // World Street: detailed streets with landmark labels and POIs
  street:      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
  // World Topo: topographic map with contour lines and terrain shading
  topo:        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}",
  // Light Gray Canvas: ultra-minimal muted gray, great for high-contrast overlays
  gray:        "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
  // Dark Gray Canvas: dark muted canvas for premium dark posters
  dark_gray:   "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",

  // ── OpenTopoMap ───────────────────────────────────────────────────────────
  // Open-source topographic map with elevation contours — beautiful hiking-style
  topo_open:   "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",

  // ── OSM Standard ─────────────────────────────────────────────────────────
  osm:         "https://tile.openstreetmap.org/{z}/{x}/{y}.png",

  // Legacy aliases
  nordic:      "https://a.basemaps.cartocdn.com/rastertiles/light_nolabels/{z}/{x}/{y}{r}.png",
  obsidian:    "https://a.basemaps.cartocdn.com/rastertiles/dark_nolabels/{z}/{x}/{y}{r}.png",
  retro:       "https://a.basemaps.cartocdn.com/rastertiles/voyager_nolabels/{z}/{x}/{y}{r}.png",
  urban_light: "https://a.basemaps.cartocdn.com/rastertiles/light_all/{z}/{x}/{y}{r}.png",
  urban_dark:  "https://a.basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}{r}.png",
};

// Convert Lat/Lng to Mercator Tile coordinates
export function lon2tile(lon: number, zoom: number): number {
  return ((lon + 180) / 360) * Math.pow(2, zoom);
}

export function lat2tile(lat: number, zoom: number): number {
  return (
    ((1 -
      Math.log(
        Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180)
      ) /
        Math.PI) /
      2) *
    Math.pow(2, zoom)
  );
}

// Convert coordinates to DMS format (Degrees, Minutes, Seconds)
export function latLngToDMS(lat: number, lng: number): string {
  const formatDMS = (val: number, posChar: string, negChar: string): string => {
    const isPos = val >= 0;
    const absVal = Math.abs(val);
    const deg = Math.floor(absVal);
    const minFloat = (absVal - deg) * 60;
    const min = Math.floor(minFloat);
    const sec = Math.round((minFloat - min) * 60);
    const suffix = isPos ? posChar : negChar;
    return `${deg}° ${min}' ${sec}" ${suffix}`;
  };

  const latStr = formatDMS(lat, "N", "S");
  const lngStr = formatDMS(lng, "E", "W");
  return `${latStr}  /  ${lngStr}`;
}

// Helper to pre-load an image with CORS anonymous flag
function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load tile: ${url}`));
    img.src = url;
  });
}

// Main Canvas Drawing function
export async function drawMapPoster(
  canvas: HTMLCanvasElement,
  config: MapConfig,
  width: number = 1200,
  height: number = 1600
): Promise<void> {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Set canvas size
  canvas.width = width;
  canvas.height = height;

  // Determine colors based on theme and customization overrides
  const isDark = ["dark_matter", "dark_matter_nl", "alidade_smooth_dark", "dark_gray", "obsidian", "urban_dark"].includes(config.theme);
  const bgColor = config.customPanelColor || (isDark ? "#080808" : "#ffffff");
  const textColor = config.customTextColor || (isDark ? "#ffffff" : "#111111");
  const borderColor = config.customPanelColor || (isDark ? "#2a2a2a" : "#e5e7eb");

  // Fill Canvas Background
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);

  // Define clipping regions and sizing based on layout
  let mapX = 0;
  let mapY = 0;
  let mapWidth = width;
  let mapHeight = height;
  let innerBorderWidth = 0;

  if (config.layout === "classic") {
    // Frame with thick white bottom border for text
    const padding = width * 0.05;
    mapX = padding;
    mapY = padding;
    mapWidth = width - padding * 2;
    mapHeight = height - padding * 3.2; // leave bottom space
    innerBorderWidth = config.showInnerBorder !== false ? (config.innerBorderWidth ?? 2) : 0;
  } else if (config.layout === "circle") {
    // Crop map to circle in the upper/center area
    const padding = width * 0.05;
    mapWidth = width - padding * 2;
    mapHeight = mapWidth; // Square map area
    mapX = padding;
    mapY = padding * 1.5;
  } else if (config.layout === "bordered") {
    // Standard full map with border margin
    const margin = width * 0.03;
    mapX = margin;
    mapY = margin;
    mapWidth = width - margin * 2;
    mapHeight = height - margin * 2;
    innerBorderWidth = config.showInnerBorder !== false ? (config.innerBorderWidth ?? 4) : 0;
  }

  // Draw Vector Map onto Map Area using off-screen MapLibre GL instance
  const mapContainer = document.createElement("div");
  mapContainer.style.width = `${mapWidth}px`;
  mapContainer.style.height = `${mapHeight}px`;
  mapContainer.style.position = "absolute";
  mapContainer.style.left = "-9999px";
  mapContainer.style.top = "-9999px";
  document.body.appendChild(mapContainer);

  const maplibregl = (await import("maplibre-gl")).default;

  const map = await new Promise<any>((resolve) => {
    const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";

    const m = new maplibregl.Map({
      container: mapContainer,
      style: STYLE_URL,
      center: [config.lng, config.lat],
      zoom: config.zoom,
      preserveDrawingBuffer: true,
      attributionControl: false,
    } as any);

    m.once("style.load", () => {
      try {
        const layers: any[] = m.getStyle().layers || [];

        const hasLayer = (id: string) => layers.some((l: any) => l.id === id);

        const setPaint = (layerId: string, prop: string, val: any) => {
          if (hasLayer(layerId)) m.setPaintProperty(layerId, prop, val);
        };
        const setLayout = (layerId: string, prop: string, val: any) => {
          if (hasLayer(layerId)) m.setLayoutProperty(layerId, prop, val);
        };
        const hideLayer = (layerId: string) => {
          if (hasLayer(layerId)) m.setLayoutProperty(layerId, "visibility", "none");
        };
        const showLayer = (layerId: string) => {
          if (hasLayer(layerId)) m.setLayoutProperty(layerId, "visibility", "visible");
        };

        // ── Build a resolved theme palette ──────────────────────────────────
        let bg      = "#f5f0e8"; // land/background
        let water   = "#a8c8e0"; // water
        let park    = "#d4e8c8"; // parks
        let road0   = "#ffffff"; // motorway
        let road1   = "#ffffff"; // trunk/primary
        let road2   = "#e0d8cc"; // secondary
        let road3   = "#d8d0c4"; // tertiary/residential (minor)
        let road0w  = 15;       // motorway width
        let road1w  = 10;       // primary width
        let road2w  = 10;       // secondary
        let road3w  = 10;       // minor
        let labelColor  = "#2c2416";
        let labelHalo   = "rgba(245,240,232,0.9)";
        let building     = "#e4ddd4";
        let buildingOp   = 0.7;

        const isDarkTheme = [
          "dark_matter", "dark_matter_nl", "alidade_smooth_dark",
          "dark_gray", "obsidian", "urban_dark"
        ].includes(config.theme);

        if (config.useCustomStyles) {
          // Fully custom palette from user sliders
          bg      = config.backgroundColor || bg;
          water   = config.waterColor    || water;
          park    = config.parkColor     || park;
          road3   = config.roadMinorColor || road3;
          road3w  = config.roadMinorWidth || road3w;
          road1   = config.roadMajorColor || road1;
          road0   = road1;
          road1w  = config.roadMajorWidth || road1w;
          road0w  = road1w * 1.5;
          labelColor  = config.labelColor || labelColor;
          labelHalo   = config.labelHaloColor || labelHalo;
        } else {
          // Preset palettes — each matched to the example poster reference images
          switch (config.theme) {
            // ── Cream / Terracotta (light warm) ──────────────────────────────
            case "positron":
            case "positron_nl":
            case "cream":
            case "nordic":
            case "urban_light":
              bg     = "#f2ece0";
              water  = "#c0784a";  // terracotta river — matches poster-cream.png
              park   = "#2a2a2a";  // dark landcover blocks
              road0  = "#1a1a1a";
              road1  = "#1a1a1a";
              road2  = "#3a3a3a";
              road3  = "#555555";
              road0w = 15;  road1w = 10;  road2w = 10;  road3w = 10;
              labelColor = "#1a1a1a";
              labelHalo  = "rgba(242,236,224,0.85)";
              building   = "#2a2a2a";
              buildingOp = 0.75;
              break;

            // ── Navy / Midnight (dark blue) ───────────────────────────────
            case "dark_gray":
            case "obsidian":
            case "urban_dark":
            case "dark_matter":
            case "dark_matter_nl":
            case "navy":
              bg     = "#0d1b2a";
              water  = "#2a5f8f";  // vibrant blue river
              park   = "#122038";
              road0  = "#ffffff";
              road1  = "#d0dce8";
              road2  = "#8aabcc";
              road3  = "#4a7090";
              road0w = 15;  road1w = 10;  road2w = 10;  road3w = 10;
              labelColor = "#c0d8f0";
              labelHalo  = "rgba(13,27,42,0.9)";
              building   = "#1a3050";
              buildingOp = 0.8;
              break;

            // ── Sage / Green ──────────────────────────────────────────────
            case "alidade_smooth":
            case "outdoors":
            case "sage":
              bg     = "#5a7a5a";
              water  = "#6aace0";  // blue water — matches poster-sage.png
              park   = "#4a6a4a";
              road0  = "#ffffff";
              road1  = "#e8f0e8";
              road2  = "#c8d8c8";
              road3  = "#a8c0a8";
              road0w = 15;  road1w = 10;  road2w = 10;  road3w = 10;
              labelColor = "#ffffff";
              labelHalo  = "rgba(60,90,60,0.8)";
              building   = "#4a6a4a";
              buildingOp = 0.5;
              break;

            // ── Mono / Black & White ──────────────────────────────────────
            case "toner":
            case "toner_lite":
            case "mono":
            case "alidade_smooth_dark":
              bg     = "#111111";
              water  = "#2a2a2a";
              park   = "#1e1e1e";
              road0  = "#ffffff";
              road1  = "#e0e0e0";
              road2  = "#aaaaaa";
              road3  = "#555555";
              road0w = 15;  road1w = 10;  road2w = 10;  road3w = 10;
              labelColor = "#cccccc";
              labelHalo  = "rgba(10,10,10,0.9)";
              building   = "#222222";
              buildingOp = 0.9;
              break;

            // ── Voyager (warm default) ────────────────────────────────────
            case "voyager":
            case "voyager_nl":
            case "retro":
              bg     = "#f8f5f0";
              water  = "#aaccdd";
              park   = "#d8ead8";
              road0  = "#e88830";
              road1  = "#dda060";
              road2  = "#ccbbaa";
              road3  = "#cccccc";
              road0w = 15;  road1w = 10;  road2w = 10;  road3w = 10;
              labelColor = "#333333";
              labelHalo  = "rgba(248,245,240,0.85)";
              building   = "#e0d8cc";
              buildingOp = 0.6;
              break;

            // ── Watercolor ────────────────────────────────────────────────
            case "watercolor":
              bg     = "#f5efde";
              water  = "#9ec4d4";
              park   = "#c8dcc0";
              road0  = "#c05020";
              road1  = "#c8704a";
              road2  = "#b8a090";
              road3  = "#ccbbaa";
              road0w = 15;  road1w = 10;  road2w = 10;  road3w = 10;
              labelColor = "#3a2a1a";
              labelHalo  = "rgba(245,239,222,0.85)";
              building   = "#e0d4c0";
              buildingOp = 0.55;
              break;

            default:
              // Sensible defaults
              if (isDarkTheme) {
                bg     = "#0f172a"; water = "#1e3a5a"; park = "#0f2f1d";
                road0 = "#ffffff"; road1 = "#d0dce8"; road2 = "#7090b0"; road3 = "#405070";
                road0w = 15; road1w = 10; road2w = 10; road3w = 10;
                labelColor = "#c0d8f0"; labelHalo = "rgba(15,23,42,0.9)";
                building = "#1a3050"; buildingOp = 0.8;
              } else {
                bg     = "#f8f5f0"; water = "#aaccdd"; park = "#d8e8d0";
                road0 = "#ffffff"; road1 = "#ffffff"; road2 = "#dddddd"; road3 = "#cccccc";
                road0w = 15; road1w = 10; road2w = 10; road3w = 10;
                labelColor = "#333333"; labelHalo = "rgba(248,245,240,0.85)";
                building = "#e0d8cc"; buildingOp = 0.6;
              }
          }
        }

        // ── Apply Land / Background ─────────────────────────────────────────
        setPaint("background", "background-color", bg);

        // ── Apply Water ─────────────────────────────────────────────────────
        [
          "water", "water_intermittent",
          "waterway_river", "waterway_canal", "waterway_other",
          "water-river", "water-lake", "water-sea",
        ].forEach((l) => setPaint(l, "fill-color", water));

        [
          "waterway", "waterway_river", "waterway_canal", "waterway-river",
          "waterway_other",
        ].forEach((l) => setPaint(l, "line-color", water));

        const parkVisible = config.showParks !== false;

        // ── Fills / Landuse & Parks (Fixing "skin patches" completely in PDF/PNG exports) ─────
        layers.forEach((layer: any) => {
          if (layer.type === "fill") {
            const id = layer.id.toLowerCase();
            if (id.includes("water") || id.includes("river") || id.includes("canal") || id.includes("lake") || id.includes("ocean")) {
              return;
            }
            if (id.includes("building")) {
              return;
            }

            const isPark = id.includes("park") || id.includes("wood") || id.includes("grass") || id.includes("forest") || id.includes("garden") || id.includes("cemetery") || id.includes("nature") || id.includes("greenery") || id.includes("national-park");

            if (isPark) {
              if (parkVisible) {
                showLayer(layer.id);
                setPaint(layer.id, "fill-color", park);
                setPaint(layer.id, "fill-opacity", 1);
              } else {
                hideLayer(layer.id);
              }
            } else {
              setPaint(layer.id, "fill-color", bg);
              setPaint(layer.id, "fill-opacity", 1);
            }
          }
        });

        const roadCap   = (config.roadCap as any) || "round";
        const roadJoin  = roadCap === "square" ? "miter" : "round";

        // ── Road network — full dynamic hierarchy (Fixing "white roads" completely in PDF/PNG exports) ──
        layers.forEach((layer: any) => {
          if (layer.type === "line") {
            const id = layer.id.toLowerCase();

            // Identify road type first so we don't zero-out major road casings
            const isMajor = id.includes("motorway") || id.includes("trunk") || id.includes("primary") || id.includes("secondary") || id.includes("tertiary") || id.includes("highway");
            // Only genuine road types — exclude railway, transit, pier (non-road line features)
            const isMinor = (id.includes("road") || id.includes("path") || id.includes("footway") || id.includes("pedestrian") || id.includes("cycleway") || id.includes("track") || id.includes("service") || id.includes("link") || id.includes("bridge") || id.includes("tunnel"))
              && !id.includes("railway") && !id.includes("transit") && !id.includes("pier");

            // Hide casings/outlines — but NOT for major road layers (we need them always visible)
            if ((id.includes("casing") || id.includes("outline")) && !isMajor) {
              setPaint(layer.id, "line-opacity", 0);
              return;
            }

            if (id.includes("water") || id.includes("river") || id.includes("canal") || id.includes("stream")) {
              return;
            }

            if (isMajor) {
              const majorW = id.includes("motorway") ? road1w * 1.5 : road1w;
              setPaint(layer.id, "line-color", road1);
              // Stay at 1.5px from zoom 1 → 6 (natural major-road tile floor),
              // then ramp up to user width.
              setPaint(layer.id, "line-width",
                ["interpolate", ["exponential", 1.4], ["zoom"],
                  1, 1.5,
                  6, 1.5,
                  13, majorW,
                  24, majorW
                ]
              );
              setPaint(layer.id, "line-opacity", 1);
              setLayout(layer.id, "line-cap", roadCap);
              setLayout(layer.id, "line-join", roadJoin);
              showLayer(layer.id);
              m.setLayerZoomRange(layer.id, 1, 24);
            } else if (isMinor) {
              setPaint(layer.id, "line-color", road3);
              const isPath = id.includes("path") || id.includes("footway") || id.includes("pedestrian") || id.includes("cycleway") || id.includes("track");
              // Stay at 1px from zoom 1 → 12 (natural minor-road tile floor),
              // then ramp up to user width.
              setPaint(layer.id, "line-width",
                ["interpolate", ["exponential", 1.4], ["zoom"],
                  1, 1,
                  12, 1,
                  15, road3w,
                  24, road3w
                ]
              );
              setPaint(layer.id, "line-opacity", isPath ? 0.35 : 1.0);
              setLayout(layer.id, "line-cap", roadCap);
              setLayout(layer.id, "line-join", roadJoin);
              showLayer(layer.id);
              m.setLayerZoomRange(layer.id, 1, 24);
            }
          }
        });


        // ── Buildings ───────────────────────────────────────────────────────
        const showBuildings = config.showBuildings !== false;
        const bColor = config.buildingColor || building;
        const bOpacity = config.buildingOpacity ?? buildingOp;
        const doExtrude = !!config.extrudeBuildings;

        if (hasLayer("building")) {
          setLayout("building", "visibility", (showBuildings && !doExtrude) ? "visible" : "none");
          if (showBuildings && !doExtrude) {
            setPaint("building", "fill-color", bColor);
            setPaint("building", "fill-opacity", bOpacity);
          }
        }

        if (doExtrude && showBuildings) {
          if (m.getLayer("building-3d")) {
            m.setLayoutProperty("building-3d", "visibility", "visible");
            m.setPaintProperty("building-3d", "fill-extrusion-color", bColor);
            m.setPaintProperty("building-3d", "fill-extrusion-opacity", bOpacity);
          } else if (m.getSource("openmaptiles")) {
            m.addLayer({
              id: "building-3d",
              source: "openmaptiles",
              "source-layer": "building",
              type: "fill-extrusion",
              paint: {
                "fill-extrusion-color": bColor,
                "fill-extrusion-opacity": bOpacity,
                "fill-extrusion-height": ["get", "render_height"],
                "fill-extrusion-base": ["get", "render_min_height"],
              }
            });
          }
        } else if (m.getLayer("building-3d")) {
          m.setLayoutProperty("building-3d", "visibility", "none");
        }

        // ── Labels ───────────────────────────────────────────────────────────
        const showLabels = config.showLabels !== false;
        layers.forEach((layer: any) => {
          if (layer.type === "symbol") {
            setLayout(layer.id, "visibility", showLabels ? "visible" : "none");
          }
        });

        if (showLabels) {
          [
            "label_city", "label_town", "label_suburb", "label_village",
            "label_state", "label_country_1", "label_country_2", "label_country_3",
            "place_city", "place_town", "place_village", "place_suburb",
            "road_label", "road-label", "waterway_label", "water_label",
          ].forEach((l) => {
            setPaint(l, "text-color", config.labelColor || labelColor);
            setPaint(l, "text-halo-color", config.labelHaloColor || labelHalo);
            setPaint(l, "text-halo-width", 1.8);
          });
        }

        // Advanced JS override
        if (config.advancedCustomJs) {
          try {
            const runCustom = new Function("map", config.advancedCustomJs);
            runCustom(m);
          } catch (err) {
            console.error("Map custom override error:", err);
          }
        }

      } catch (err) {
        console.error("Map style configuration error:", err);
      }
    });

    m.once("idle", () => resolve(m));
  });

  const mapCanvas = map.getCanvas();

  // Draw rendered map onto target canvas
  ctx.save();
  if (config.layout === "circle") {
    ctx.beginPath();
    const cx = mapX + mapWidth / 2;
    const cy = mapY + mapHeight / 2;
    const r = mapWidth / 2;
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(mapCanvas, 0, 0, mapWidth, mapHeight, mapX, mapY, mapWidth, mapHeight);
    
    ctx.restore();
    if (config.showInnerBorder !== false) {
      ctx.strokeStyle = config.innerBorderColor || textColor;
      ctx.lineWidth = config.innerBorderWidth ?? 4;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    ctx.drawImage(mapCanvas, 0, 0, mapWidth, mapHeight, mapX, mapY, mapWidth, mapHeight);
    ctx.restore();

    if (innerBorderWidth > 0) {
      ctx.strokeStyle = config.innerBorderColor || textColor;
      ctx.lineWidth = innerBorderWidth;
      ctx.strokeRect(mapX, mapY, mapWidth, mapHeight);
    }
  }

  // Cleanup MapLibre memory
  map.remove();
  document.body.removeChild(mapContainer);

  // --- DRAW POSTER TEXT LABELS ---
  ctx.save();
  ctx.fillStyle = textColor;
  ctx.textAlign = "center";

  // Select Fonts & Sizing
  let titleFont = '60px "Inter", sans-serif';
  let subtitleFont = '24px "Inter", sans-serif';
  let coordFont = '18px "Courier New", monospace';

  if (config.font === "serif") {
    titleFont = 'italic bold 64px "Playfair Display", "Georgia", serif';
    subtitleFont = 'italic 26px "Playfair Display", "Georgia", serif';
    coordFont = 'italic 18px "Georgia", serif';
  } else if (config.font === "mono") {
    titleFont = '56px "Fira Code", monospace';
    subtitleFont = '22px "Fira Code", monospace';
    coordFont = '18px "Courier New", monospace';
  } else if (config.font === "pinyon") {
    titleFont = '400 96px "Pinyon Script", cursive';
    subtitleFont = '400 24px "Pinyon Script", cursive';
    coordFont = '400 20px "Pinyon Script", cursive';
  } else if (config.font === "greatvibes") {
    titleFont = '400 96px "Great Vibes", cursive';
    subtitleFont = '400 24px "Great Vibes", cursive';
    coordFont = '400 20px "Great Vibes", cursive';
  } else if (config.font === "cinzel") {
    titleFont = 'bold 64px "Cinzel Decorative", serif';
    subtitleFont = '24px "Cinzel Decorative", serif';
    coordFont = '18px "Cinzel Decorative", serif';
  } else if (config.font === "playfair") {
    titleFont = 'bold 64px "Playfair Display", serif';
    subtitleFont = '24px "Playfair Display", serif';
    coordFont = '18px "Playfair Display", serif';
  }

  const isCursive = config.font === "pinyon" || config.font === "greatvibes";
  const cleanTitle = isCursive ? config.title : config.title.toUpperCase();
  const cleanSubtitle = isCursive ? config.subtitle : config.subtitle.toUpperCase();

  const subtitleColor = config.customMutedColor || (isDark ? "#a3a3a3" : "#4b5563");
  const coordColor = config.customMutedColor || (isDark ? "#737373" : "#9ca3af");

  if (config.layout === "classic") {
    const textY = height - (height * 0.05) - 130;
    
    ctx.font = titleFont;
    ctx.fillStyle = textColor;
    ctx.fillText(cleanTitle, width / 2, textY);

    ctx.font = subtitleFont;
    ctx.fillStyle = subtitleColor;
    ctx.fillText(cleanSubtitle, width / 2, textY + 65);

    if (config.showCoordinates) {
      ctx.font = coordFont;
      ctx.fillStyle = coordColor;
      ctx.fillText(latLngToDMS(config.lat, config.lng), width / 2, textY + 115);
    }
  } else if (config.layout === "circle") {
    const textY = mapY + mapHeight + 70;

    ctx.font = titleFont;
    ctx.fillStyle = textColor;
    ctx.fillText(cleanTitle, width / 2, textY);

    ctx.font = subtitleFont;
    ctx.fillStyle = subtitleColor;
    ctx.fillText(cleanSubtitle, width / 2, textY + 60);

    if (config.showCoordinates) {
      ctx.font = coordFont;
      ctx.fillStyle = coordColor;
      ctx.fillText(latLngToDMS(config.lat, config.lng), width / 2, textY + 105);
    }
  } else if (config.layout === "minimal") {
    const textY = height - 180;

    const grad = ctx.createLinearGradient(0, textY - 100, 0, height);
    grad.addColorStop(0, "transparent");
    grad.addColorStop(0.5, isDark ? "rgba(18,18,18,0.7)" : "rgba(255,255,255,0.7)");
    grad.addColorStop(1, isDark ? "rgba(18,18,18,0.95)" : "rgba(255,255,255,0.95)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, textY - 80, width, height - (textY - 80));

    ctx.fillStyle = textColor;
    ctx.font = titleFont;
    ctx.fillText(cleanTitle, width / 2, textY);

    ctx.font = subtitleFont;
    ctx.fillStyle = subtitleColor;
    ctx.fillText(cleanSubtitle, width / 2, textY + 60);

    if (config.showCoordinates) {
      ctx.font = coordFont;
      ctx.fillStyle = coordColor;
      ctx.fillText(latLngToDMS(config.lat, config.lng), width / 2, textY + 105);
    }
  } else if (config.layout === "bordered") {
    const textY = height - (width * 0.03) - 150;

    ctx.font = titleFont;
    ctx.fillStyle = textColor;
    ctx.fillText(cleanTitle, width / 2, textY);

    ctx.font = subtitleFont;
    ctx.fillStyle = subtitleColor;
    ctx.fillText(cleanSubtitle, width / 2, textY + 60);

    if (config.showCoordinates) {
      ctx.font = coordFont;
      ctx.fillStyle = coordColor;
      ctx.fillText(latLngToDMS(config.lat, config.lng), width / 2, textY + 105);
    }
  }

  ctx.restore();
}
