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

  // Determine colors based on theme
  const isDark = ["dark_matter", "dark_matter_nl", "alidade_smooth_dark", "dark_gray", "obsidian", "urban_dark"].includes(config.theme);
  const bgColor = isDark ? "#080808" : "#ffffff";
  const textColor = isDark ? "#ffffff" : "#111111";
  const borderColor = isDark ? "#2a2a2a" : "#e5e7eb";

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
    innerBorderWidth = 2;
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
    innerBorderWidth = 4;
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
    // Boot MapLibre with preserveDrawingBuffer enabled for canvas extraction
    const m = new maplibregl.Map({
      container: mapContainer,
      style: "https://tiles.openfreemap.org/styles/liberty",
      center: [config.lng, config.lat],
      zoom: config.zoom,
      preserveDrawingBuffer: true,
      attributionControl: false,
    } as any);

    m.once("style.load", () => {
      try {
        const layers = m.getStyle().layers || [];

        const setPaint = (layerId: string, prop: string, val: any) => {
          if (layers.some((l: any) => l.id === layerId)) {
            m.setPaintProperty(layerId, prop, val);
          }
        };

        const setLayout = (layerId: string, prop: string, val: any) => {
          if (layers.some((l: any) => l.id === layerId)) {
            m.setLayoutProperty(layerId, prop, val);
          }
        };

        if (config.useCustomStyles) {
          // 1. Background (Land)
          setPaint("background", "background-color", config.backgroundColor || "#ffffff");

          // 2. Water
          setPaint("water", "fill-color", config.waterColor || "#cbdbe5");
          setPaint("waterway_river", "line-color", config.waterColor || "#cbdbe5");
          setPaint("waterway_other", "line-color", config.waterColor || "#cbdbe5");

          // 3. Parks / Forests
          const showParks = config.showParks !== false;
          const parkLayers = ["park", "landcover_wood", "landcover_grass", "landuse_residential"];
          parkLayers.forEach((l) => {
            setLayout(l, "visibility", showParks ? "visible" : "none");
            if (showParks) {
              if (l === "landuse_residential") {
                setPaint(l, "fill-color", config.backgroundColor || "#ffffff");
              } else {
                setPaint(l, "fill-color", config.parkColor || "#d8ecd0");
              }
            }
          });

          // 4. Minor Roads
          setPaint("road_minor", "line-color", config.roadMinorColor || "#ffffff");
          setPaint("road_minor", "line-width", config.roadMinorWidth || 1.0);
          setPaint("road_minor_casing", "line-opacity", 0);

          // 5. Major Roads
          setPaint("road_trunk_primary", "line-color", config.roadMajorColor || "#e9ac63");
          setPaint("road_motorway", "line-color", config.roadMajorColor || "#e9ac63");
          setPaint("road_trunk_primary", "line-width", config.roadMajorWidth || 2.5);
          setPaint("road_motorway", "line-width", (config.roadMajorWidth || 2.5) * 1.3);
          setPaint("road_trunk_primary_casing", "line-opacity", 0);
          setPaint("road_motorway_casing", "line-opacity", 0);

          // Road cap & joins styling
          const roadLayers = ["road_minor", "road_trunk_primary", "road_motorway"];
          const roadCap = config.roadCap || "round";
          roadLayers.forEach((l) => {
            setLayout(l, "line-cap", roadCap);
            setLayout(l, "line-join", roadCap === "square" ? "miter" : "round");
          });

          // 6. Buildings styling & extrusion
          const showBuildings = config.showBuildings !== false;
          const extrudeBuildings = !!config.extrudeBuildings;
          const buildingColor = config.buildingColor || "#aaaaaa";
          const buildingOpacity = config.buildingOpacity ?? 0.6;

          if (layers.some((l: any) => l.id === "building")) {
            setLayout("building", "visibility", (showBuildings && !extrudeBuildings) ? "visible" : "none");
            if (showBuildings && !extrudeBuildings) {
              setPaint("building", "fill-color", buildingColor);
              setPaint("building", "fill-opacity", buildingOpacity);
            }
          }

          if (extrudeBuildings && showBuildings) {
            if (m.getLayer("building-3d")) {
              m.setLayoutProperty("building-3d", "visibility", "visible");
              m.setPaintProperty("building-3d", "fill-extrusion-color", buildingColor);
              m.setPaintProperty("building-3d", "fill-extrusion-opacity", buildingOpacity);
            } else if (m.getSource("openmaptiles")) {
              m.addLayer({
                id: "building-3d",
                source: "openmaptiles",
                "source-layer": "building",
                type: "fill-extrusion",
                paint: {
                  "fill-extrusion-color": buildingColor,
                  "fill-extrusion-opacity": buildingOpacity,
                  "fill-extrusion-height": ["get", "render_height"],
                  "fill-extrusion-base": ["get", "render_min_height"],
                }
              });
            }
          } else {
            if (m.getLayer("building-3d")) {
              m.setLayoutProperty("building-3d", "visibility", "none");
            }
          }

          // 7. Labels
          const showLabels = config.showLabels !== false;
          layers.forEach((layer: any) => {
            if (layer.type === "symbol") {
              setLayout(layer.id, "visibility", showLabels ? "visible" : "none");
            }
          });

          if (showLabels) {
            const labelLayers = ["label_city", "label_town", "label_state", "label_country_1", "label_country_2", "label_country_3"];
            labelLayers.forEach((l) => {
              setPaint(l, "text-color", config.labelColor || "#333333");
              setPaint(l, "text-halo-color", config.labelHaloColor || "#ffffff");
              setPaint(l, "text-halo-width", 1.5);
            });
          }

          if (config.advancedCustomJs) {
            try {
              const runCustom = new Function("map", config.advancedCustomJs);
              runCustom(m);
            } catch (err) {
              console.error("Export Map custom override error:", err);
            }
          }
        } else {
          // Preset styles matching defaults
          const isDarkTheme = ["dark_matter", "dark_matter_nl", "alidade_smooth_dark", "dark_gray", "obsidian", "urban_dark"].includes(config.theme);
          setPaint("background", "background-color", isDarkTheme ? "#0f172a" : "#f8fafc");
          setPaint("water", "fill-color", isDarkTheme ? "#1e293b" : "#cbdbe5");
          setPaint("park", "fill-color", isDarkTheme ? "#0f2f1d" : "#d8ecd0");
          setPaint("road_minor", "line-color", isDarkTheme ? "#334155" : "#ffffff");
          setPaint("road_trunk_primary", "line-color", isDarkTheme ? "#475569" : "#ffffff");
          setPaint("road_motorway", "line-color", isDarkTheme ? "#64748b" : "#f1f5f9");

          const labelLayers = ["label_city", "label_town", "label_state", "label_country_1", "label_country_2", "label_country_3"];
          labelLayers.forEach((l) => {
            setPaint(l, "text-color", isDarkTheme ? "#cbd5e1" : "#334155");
            setPaint(l, "text-halo-color", isDarkTheme ? "#0f172a" : "#ffffff");
          });
        }
      } catch (err) {
        console.error("Export style configuration error:", err);
      }
    });

    // Resolve when map finishes rendering all tiles
    m.once("idle", () => {
      resolve(m);
    });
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
    ctx.strokeStyle = textColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.drawImage(mapCanvas, 0, 0, mapWidth, mapHeight, mapX, mapY, mapWidth, mapHeight);
    ctx.restore();

    if (innerBorderWidth > 0) {
      ctx.strokeStyle = textColor;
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

  // Select Fonts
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
  }

  const cleanTitle = config.title.toUpperCase();
  const cleanSubtitle = config.subtitle.toUpperCase();

  if (config.layout === "classic") {
    // Text is inside the bottom white border block
    const textY = height - (height * 0.05) - 130;
    
    ctx.font = titleFont;
    ctx.fillText(cleanTitle, width / 2, textY);

    ctx.font = subtitleFont;
    ctx.fillStyle = isDark ? "#a3a3a3" : "#4b5563";
    ctx.fillText(cleanSubtitle, width / 2, textY + 65);

    if (config.showCoordinates) {
      ctx.font = coordFont;
      ctx.fillStyle = isDark ? "#737373" : "#9ca3af";
      ctx.fillText(latLngToDMS(config.lat, config.lng), width / 2, textY + 115);
    }
  } else if (config.layout === "circle") {
    // Text is underneath the circle
    const textY = mapY + mapHeight + 70;

    ctx.font = titleFont;
    ctx.fillText(cleanTitle, width / 2, textY);

    ctx.font = subtitleFont;
    ctx.fillStyle = isDark ? "#a3a3a3" : "#4b5563";
    ctx.fillText(cleanSubtitle, width / 2, textY + 60);

    if (config.showCoordinates) {
      ctx.font = coordFont;
      ctx.fillStyle = isDark ? "#737373" : "#9ca3af";
      ctx.fillText(latLngToDMS(config.lat, config.lng), width / 2, textY + 105);
    }
  } else if (config.layout === "minimal") {
    // Text overlays on top of the bottom of the map directly
    const textY = height - 180;

    // Semi-transparent overlay block for text legibility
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
    ctx.fillText(cleanSubtitle, width / 2, textY + 60);

    if (config.showCoordinates) {
      ctx.font = coordFont;
      ctx.fillText(latLngToDMS(config.lat, config.lng), width / 2, textY + 105);
    }
  } else if (config.layout === "bordered") {
    // Text overlays near bottom, inside the inner margin border
    const textY = height - (width * 0.03) - 150;

    ctx.font = titleFont;
    ctx.fillText(cleanTitle, width / 2, textY);

    ctx.font = subtitleFont;
    ctx.fillStyle = isDark ? "#a3a3a3" : "#4b5563";
    ctx.fillText(cleanSubtitle, width / 2, textY + 60);

    if (config.showCoordinates) {
      ctx.font = coordFont;
      ctx.fillStyle = isDark ? "#737373" : "#9ca3af";
      ctx.fillText(latLngToDMS(config.lat, config.lng), width / 2, textY + 105);
    }
  }

  ctx.restore();
}
