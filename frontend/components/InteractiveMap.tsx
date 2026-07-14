"use client";

import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { buildPosterStyle } from "@/lib/buildPosterStyle";

interface InteractiveMapProps {
  lat: number;
  lng: number;
  zoom: number;
  theme: string;
  styleUrl?: string;
  onMapChange: (lat: number, lng: number, zoom: number) => void;

  // Custom styling settings
  useCustomStyles?: boolean;
  isDarkTheme?: boolean;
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

export default function InteractiveMap({
  lat,
  lng,
  zoom,
  theme,
  styleUrl,
  onMapChange,
  useCustomStyles = false,
  isDarkTheme,
  backgroundColor = "#ffffff",
  waterColor = "#cbdbe5",
  parkColor = "#d8ecd0",
  roadMinorColor = "#ffffff",
  roadMinorWidth = 10,
  roadMajorColor = "#e9ac63",
  roadMajorWidth = 10,
  labelColor = "#333333",
  labelHaloColor = "#ffffff",
  advancedCustomJs = "",
  showLabels = true,
  labelFont = "sans-serif",
  showParks = true,
  showBuildings = true,
  buildingColor = "#cccccc",
  buildingOpacity = 0.6,
  extrudeBuildings = false,
  roadCap = "round",
}: InteractiveMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  // 6x scale container means we boost zoom by log2(6) ≈ 2.585 to preserve bounds
  const scaleZoomBoost = Math.log2(6);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const mapStyleUrl = styleUrl || "https://tiles.openfreemap.org/styles/liberty";
    const controller = new AbortController();
    let localMap: maplibregl.Map | null = null;

    const initMap = () => {
      const isRaster = mapStyleUrl.includes("{x}") || mapStyleUrl.includes("{y}") || mapStyleUrl.includes("{z}");

      const mapStyle = isRaster ? {
        version: 8 as const,
        sources: {
          "raster-tiles": {
            type: "raster" as const,
            tiles: [mapStyleUrl],
            tileSize: 256,
            attribution: "© OpenStreetMap contributors"
          }
        },
        layers: [
          {
            id: "raster-tiles",
            type: "raster" as const,
            source: "raster-tiles",
            minzoom: 0,
            maxzoom: 20
          }
        ]
      } : mapStyleUrl;

      const renderZoomBoost = zoom < 13 ? 2.5 : 0;
      const effectiveZoom = zoom + renderZoomBoost + scaleZoomBoost;
      const forcedPixelRatio = (typeof window !== 'undefined' ? window.devicePixelRatio : 1);

      try {
        localMap = new maplibregl.Map({
          container: mapContainerRef.current!,
          style: mapStyle,
          center: [lng, lat],
          zoom: effectiveZoom,
          attributionControl: false,
          pixelRatio: forcedPixelRatio,
        });

        if (controller.signal.aborted) {
          localMap.remove();
          localMap = null;
          return;
        }

        mapRef.current = localMap;

        setMapLoaded(true);

        // Force initial resize to ensure MapLibre calculates the bounds correctly
        localMap.resize();

        // Listen to movement
        localMap.on("moveend", () => {
          if (controller.signal.aborted || !localMap) return;
          const center = localMap.getCenter();
          const z = localMap.getZoom();
          const renderZoomBoost = z < 15.5 ? 2.5 : 0;
          onMapChange(center.lat, center.lng, z - renderZoomBoost - scaleZoomBoost);
        });
      } catch (err) {
        console.error("Failed to initialize MapLibre map:", err);
      }
    };

    initMap();

    // Clean up
    return () => {
      controller.abort();
      if (localMap) {
        localMap.remove();
        localMap = null;
      }
      mapRef.current = null;
      setMapLoaded(false);
    };
  }, [styleUrl]);


  // Sync Center and Zoom
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const center = map.getCenter();
    const currZoom = map.getZoom();

    const latDiff = Math.abs(center.lat - lat);
    const lngDiff = Math.abs(center.lng - lng);

    const renderZoomBoost = zoom < 13 ? 2.5 : 0;
    const targetZoom = zoom + renderZoomBoost + scaleZoomBoost;
    const zoomDiff = Math.abs(currZoom - targetZoom);

    if (latDiff > 0.0001 || lngDiff > 0.0001 || zoomDiff > 0.1) {
      map.setCenter([lng, lat]);
      map.setZoom(targetZoom);
    }
  }, [lat, lng, zoom, mapLoaded]);

  // Sync Custom Styles / Themes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const applyStyles = () => {
      try {
        const rawStyle = map.getStyle();
        if (!rawStyle || !rawStyle.layers) return;

        // Deep-clone the style object because map.getStyle() returns a frozen, read-only copy in modern MapLibre
        const style = JSON.parse(JSON.stringify(rawStyle));

        // Check if style needs sanitization by inspecting layer paint properties.
        // We only check for line-dasharray and line-pattern to determine needsSanitization.
        // We ignore our sanitized placeholders ([9999, 1] and "none") to prevent infinite loops.
        const hasDashesOrPatterns = style.layers.some((l: any) => {
          if (l.type !== "line" || !l.paint) return false;
          const dash = l.paint["line-dasharray"];
          const pattern = l.paint["line-pattern"];
          
          const isDashed = dash && (!Array.isArray(dash) || dash[0] !== 9999);
          const hasPattern = pattern && pattern !== "none";
          return isDashed || hasPattern;
        });

        if (hasDashesOrPatterns) {
          if (Array.isArray(style.layers)) {
            style.layers.forEach((layer: any) => {
              if (layer.type === "line" && layer.paint) {
                // Only override if the layer originally had a dash array
                if (layer.paint["line-dasharray"]) {
                  layer.paint["line-dasharray"] = [9999, 1];
                }
                // Only override if the layer originally had a pattern sprite
                if (layer.paint["line-pattern"]) {
                  layer.paint["line-pattern"] = "none";
                }
              }
              // Strip building outlines at stylesheet level by setting outline color to transparent (valid color string)
              if (layer.type === "fill" && layer.id.includes("building") && layer.paint) {
                layer.paint["fill-outline-color"] = "rgba(0,0,0,0)";
              }
            });
          }
          map.setStyle(style);
          return;
        }

        const layers = style.layers;

        const setPaint = (layerId: string, prop: string, val: any) => {
          if (layers.some((l) => l.id === layerId)) {
            map.setPaintProperty(layerId, prop, val);
          }
        };

        const setLayout = (layerId: string, prop: string, val: any) => {
          if (layers.some((l) => l.id === layerId)) {
            map.setLayoutProperty(layerId, prop, val);
          }
        };

        // Force-apply solid line styling overrides at WebGL level to bypass MapLibre's setStyle diffing bug
        layers.forEach((layer: any) => {
          if (layer.type === "line" && layer.paint) {
            if (layer.paint["line-dasharray"]) {
              setPaint(layer.id, "line-dasharray", [9999, 1]);
            }
            if (layer.paint["line-pattern"]) {
              setPaint(layer.id, "line-pattern", undefined); // Falls back to stylesheet "none" (solid fallback)
            }
          }
        });

        // ── Apply Fonts to Landmarks & Road Names ──────────────────────────
        const mapFont = labelFont === "serif"
          ? "Noto Serif Regular"
          : labelFont === "monospace"
            ? "Fira Code Regular"
            : "Noto Sans Regular";

        layers.forEach((layer) => {
          if (layer.type === "symbol" && layer.layout && layer.layout["text-field"]) {
            setLayout(layer.id, "text-font", [mapFont]);
          }
        });

        // ── Apply Label Visibility ──────────────────────────────────────────
        layers.forEach((layer) => {
          if (layer.type === "symbol") {
            setLayout(layer.id, "visibility", showLabels ? "visible" : "none");
          }
        });

        // ── Resolve Style Colors & Widths ──────────────────────────────────
        let bg = backgroundColor || "#ffffff";
        let water = waterColor || "#cbdbe5";
        let park = parkColor || "#d8ecd0";
        let roadMinor = roadMinorColor || "#ffffff";
        let roadMinorW = roadMinorWidth ?? 10;
        let roadMajor = roadMajorColor || "#e9ac63";
        let roadMajorW = roadMajorWidth ?? 10;
        let labelCol = labelColor || "#333333";
        let labelHaloCol = labelHaloColor || "#ffffff";

        if (!useCustomStyles) {
          // Emulate preset theme options on vector map
          const shouldBeDark = isDarkTheme !== undefined
            ? isDarkTheme
            : ["dark_matter", "dark_matter_nl", "alidade_smooth_dark", "dark_gray", "obsidian", "urban_dark", "navy", "mono", "toner"].includes(theme);

          bg = shouldBeDark ? "#0f172a" : "#f8fafc";
          water = shouldBeDark ? "#1e293b" : "#cbdbe5";
          park = shouldBeDark ? "#0f2f1d" : "#d8ecd0";
          roadMinor = shouldBeDark ? "#334155" : "#ffffff";
          roadMinorW = 10;
          roadMajor = shouldBeDark ? "#475569" : "#ffffff";
          roadMajorW = 10;
          labelCol = shouldBeDark ? "#cbd5e1" : "#334155";
          labelHaloCol = shouldBeDark ? "#0f172a" : "#ffffff";

          // Theme Color Matches
          if (theme.includes("cream") || theme.includes("positron")) {
            bg = "#f2ece0";
            water = "#c0784a";
            park = "#2a2a2a";
            roadMinor = "#555555";
            roadMinorW = 10;
            roadMajor = "#1a1a1a";
            roadMajorW = 10;
            labelCol = "#1a1a1a";
            labelHaloCol = "rgba(242,236,224,0.85)";
          } else if (theme.includes("navy") || theme.includes("dark_gray") || theme.includes("obsidian") || theme.includes("dark_matter")) {
            bg = "#0d1b2a";
            water = "#2a5f8f";
            park = "#122038";
            roadMinor = "#4a7090";
            roadMinorW = 10;
            roadMajor = "#d0dce8";
            roadMajorW = 10;
            labelCol = "#c0d8f0";
            labelHaloCol = "rgba(13,27,42,0.9)";
          } else if (theme.includes("sage") || theme.includes("alidade_smooth") || theme.includes("outdoors")) {
            bg = "#5a7a5a";
            water = "#6aace0";
            park = "#4a6a4a";
            roadMinor = "#a8c0a8";
            roadMinorW = 10;
            roadMajor = "#e8f0e8";
            roadMajorW = 10;
            labelCol = "#ffffff";
            labelHaloCol = "rgba(60,90,60,0.8)";
          } else if (theme.includes("mono") || theme.includes("toner") || theme.includes("alidade_smooth_dark")) {
            bg = "#111111";
            water = "#2a2a2a";
            park = "#1e1e1e";
            roadMinor = "#555555";
            roadMinorW = 10;
            roadMajor = "#e0e0e0";
            roadMajorW = 10;
            labelCol = "#cccccc";
            labelHaloCol = "rgba(10,10,10,0.9)";
          }
        }

        // 1. Background (Land)
        setPaint("background", "background-color", bg);

        // 2. Water
        setPaint("water", "fill-color", water);
        setPaint("waterway_river", "line-color", water);
        setPaint("waterway_other", "line-color", water);

        // 3. Fills / Landuse & Parks (Fixing "skin patches" completely)
        layers.forEach((layer) => {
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
              setLayout(layer.id, "visibility", showParks ? "visible" : "none");
              if (showParks) {
                setPaint(layer.id, "fill-color", park);
                setPaint(layer.id, "fill-opacity", 1);
              }
            } else {
              setPaint(layer.id, "fill-color", bg);
              setPaint(layer.id, "fill-opacity", 1);
            }
          }
        });

        // 4. Roads Styling (Fixing "white roads" dynamically on ALL line layers)
        layers.forEach((layer) => {
          if (layer.type === "line") {
            const id = layer.id.toLowerCase();

            // Identify road type first so we don't zero-out major road casings
            const isMajor = id.includes("motorway") || id.includes("trunk") || id.includes("primary") || id.includes("secondary") || id.includes("tertiary") || id.includes("highway");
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
              const majorW = id.includes("motorway") ? roadMajorW * 1.5 : roadMajorW;
              setPaint(layer.id, "line-color", roadMajor);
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
              setLayout(layer.id, "line-join", roadCap === "square" ? "miter" : "round");
              map.setLayerZoomRange(layer.id, 1, 24);
            } else if (isMinor) {
              setPaint(layer.id, "line-color", roadMinor);
              const isPath = id.includes("path") || id.includes("footway") || id.includes("pedestrian") || id.includes("cycleway") || id.includes("track");
              setPaint(layer.id, "line-width",
                ["interpolate", ["exponential", 1.4], ["zoom"],
                  1, 1,
                  12, 1,
                  15, roadMinorW,
                  24, roadMinorW
                ]
              );
              setPaint(layer.id, "line-opacity", isPath ? 0.35 : 1.0);
              setLayout(layer.id, "line-cap", roadCap);
              setLayout(layer.id, "line-join", roadCap === "square" ? "miter" : "round");
              map.setLayerZoomRange(layer.id, 1, 24);
            }
          }
        });

        // 5. Buildings styling & 3D extrusion
        const bColor = buildingColor || "#cccccc";
        const bOpacity = buildingOpacity ?? 0.6;

        if (layers.some((l) => l.id === "building")) {
          setLayout("building", "visibility", (showBuildings && !extrudeBuildings) ? "visible" : "none");
          if (showBuildings && !extrudeBuildings) {
            setPaint("building", "fill-color", bColor);
            setPaint("building", "fill-opacity", bOpacity);
            setPaint("building", "fill-outline-color", bColor); // Make building outlines invisible by matching fill color
          }
        }

        if (extrudeBuildings && showBuildings) {
          if (map.getLayer("building-3d")) {
            map.setLayoutProperty("building-3d", "visibility", "visible");
            map.setPaintProperty("building-3d", "fill-extrusion-color", bColor);
            map.setPaintProperty("building-3d", "fill-extrusion-opacity", bOpacity);
          } else if (map.getSource("openmaptiles")) {
            map.addLayer({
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
        } else {
          if (map.getLayer("building-3d")) {
            map.setLayoutProperty("building-3d", "visibility", "none");
          }
        }

        // 6. Labels
        if (showLabels) {
          const labelLayers = ["label_city", "label_town", "label_state", "label_country_1", "label_country_2", "label_country_3"];
          labelLayers.forEach((l) => {
            setPaint(l, "text-color", labelCol);
            setPaint(l, "text-halo-color", labelHaloCol);
            setPaint(l, "text-halo-width", 1.5);
          });
        }

        // 7. Custom JavaScript Execution block (advanced overrides)
        if (advancedCustomJs) {
          try {
            const runCustom = new Function("map", advancedCustomJs);
            runCustom(map);
          } catch (err) {
            console.error("Custom Map CSS/JS Override logic error:", err);
          }
        }
      } catch (err) {
        console.error("Failed to apply dynamic styling properties:", err);
      }
    };

    // Always defer applyStyles by one animation frame — even when isStyleLoaded()
    // returns true, MapLibre's internal this.light object may not be initialized yet,
    // causing "can't access property updateTransitions, this.light is null".
    const safeApply = () => {
      requestAnimationFrame(() => {
        if (!map.getContainer()) return;
        applyStyles();
      });
    };

    map.on("styledata", safeApply);

    const style = map.getStyle();
    if (style && style.layers) {
      safeApply();
    }

    return () => {
      map.off("styledata", safeApply);
    };
  }, [
    theme, isDarkTheme, useCustomStyles, backgroundColor, waterColor, parkColor,
    roadMinorColor, roadMinorWidth, roadMajorColor, roadMajorWidth,
    labelColor, labelHaloColor, advancedCustomJs,
    showLabels, labelFont, showParks, showBuildings,
    buildingColor, buildingOpacity, extrudeBuildings, roadCap,
    mapLoaded
  ]);

  return (
    <div className="w-full h-full relative overflow-hidden bg-[#080808]">
      <div
        ref={mapContainerRef}
        className="absolute top-0 left-0 z-0 origin-top-left"
        style={{
          width: "600%",
          height: "600%",
          transform: "scale(0.166667)",
        }} />
    </div>
  );
}
