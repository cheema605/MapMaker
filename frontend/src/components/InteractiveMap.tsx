"use client";

import { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

interface InteractiveMapProps {
  lat: number;
  lng: number;
  zoom: number;
  theme: string;
  onMapChange: (lat: number, lng: number, zoom: number) => void;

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

export default function InteractiveMap({
  lat,
  lng,
  zoom,
  theme,
  onMapChange,
  useCustomStyles = false,
  backgroundColor = "#ffffff",
  waterColor = "#cbdbe5",
  parkColor = "#d8ecd0",
  roadMinorColor = "#ffffff",
  roadMinorWidth = 1.0,
  roadMajorColor = "#e9ac63",
  roadMajorWidth = 2.5,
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

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Use OpenFreeMap Liberty style as base
    // This style is completely free, no API key needed
    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: "https://tiles.openfreemap.org/styles/liberty",
      center: [lng, lat],
      zoom: zoom,
      attributionControl: false,
    });

    mapRef.current = map;

    // Listen to movement
    map.on("moveend", () => {
      const center = map.getCenter();
      const z = map.getZoom();
      onMapChange(center.lat, center.lng, z);
    });

    // Clean up
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Sync Center and Zoom
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const center = map.getCenter();
    const currZoom = map.getZoom();

    const latDiff = Math.abs(center.lat - lat);
    const lngDiff = Math.abs(center.lng - lng);
    const zoomDiff = Math.abs(currZoom - zoom);

    if (latDiff > 0.0001 || lngDiff > 0.0001 || zoomDiff > 0.1) {
      map.setCenter([lng, lat]);
      map.setZoom(zoom);
    }
  }, [lat, lng, zoom]);

  // Sync Custom Styles / Themes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const applyStyles = () => {
      try {
        const layers = map.getStyle().layers || [];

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

        if (useCustomStyles) {
          // 1. Background (Land)
          setPaint("background", "background-color", backgroundColor);

          // 2. Water
          setPaint("water", "fill-color", waterColor);
          setPaint("waterway_river", "line-color", waterColor);
          setPaint("waterway_other", "line-color", waterColor);

          // 3. Parks / Forests
          const parkLayers = ["park", "landcover_wood", "landcover_grass", "landuse_residential"];
          parkLayers.forEach((l) => {
            setLayout(l, "visibility", showParks ? "visible" : "none");
            if (showParks) {
              if (l === "landuse_residential") {
                setPaint(l, "fill-color", backgroundColor);
              } else {
                setPaint(l, "fill-color", parkColor);
              }
            }
          });

          // 4. Minor Roads
          setPaint("road_minor", "line-color", roadMinorColor);
          setPaint("road_minor", "line-width", roadMinorWidth);
          setPaint("road_minor_casing", "line-opacity", 0); // Hide borders for clean look

          // 5. Major Roads
          setPaint("road_trunk_primary", "line-color", roadMajorColor);
          setPaint("road_motorway", "line-color", roadMajorColor);
          setPaint("road_trunk_primary", "line-width", roadMajorWidth);
          setPaint("road_motorway", "line-width", roadMajorWidth * 1.3);
          setPaint("road_trunk_primary_casing", "line-opacity", 0);
          setPaint("road_motorway_casing", "line-opacity", 0);

          // Road cap & joins styling
          const roadLayers = ["road_minor", "road_trunk_primary", "road_motorway"];
          roadLayers.forEach((l) => {
            setLayout(l, "line-cap", roadCap);
            setLayout(l, "line-join", roadCap === "square" ? "miter" : "round");
          });

          // 6. Buildings styling & 3D extrusion
          if (layers.some((l) => l.id === "building")) {
            setLayout("building", "visibility", (showBuildings && !extrudeBuildings) ? "visible" : "none");
            if (showBuildings && !extrudeBuildings) {
              setPaint("building", "fill-color", buildingColor);
              setPaint("building", "fill-opacity", buildingOpacity);
            }
          }

          if (extrudeBuildings && showBuildings) {
            if (map.getLayer("building-3d")) {
              map.setLayoutProperty("building-3d", "visibility", "visible");
              map.setPaintProperty("building-3d", "fill-extrusion-color", buildingColor);
              map.setPaintProperty("building-3d", "fill-extrusion-opacity", buildingOpacity);
            } else if (map.getSource("openmaptiles")) {
              map.addLayer({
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
            if (map.getLayer("building-3d")) {
              map.setLayoutProperty("building-3d", "visibility", "none");
            }
          }

          // 7. Labels
          layers.forEach((layer) => {
            if (layer.type === "symbol") {
              setLayout(layer.id, "visibility", showLabels ? "visible" : "none");
            }
          });

          if (showLabels) {
            const labelLayers = ["label_city", "label_town", "label_state", "label_country_1", "label_country_2", "label_country_3"];
            labelLayers.forEach((l) => {
              setPaint(l, "text-color", labelColor);
              setPaint(l, "text-halo-color", labelHaloColor);
              setPaint(l, "text-halo-width", 1.5);
            });
          }

          // 8. Custom JavaScript Execution block (advanced overrides)
          if (advancedCustomJs) {
            try {
              const runCustom = new Function("map", advancedCustomJs);
              runCustom(map);
            } catch (err) {
              console.error("Custom Map CSS/JS Override logic error:", err);
            }
          }
        } else {
          // If custom styles are off, default to CartoDB dark/light raster emulation or raw Liberty style
          // For now, reload standard Liberty style or configure presets
          const isDarkTheme = ["dark_matter", "dark_matter_nl", "alidade_smooth_dark", "dark_gray", "obsidian", "urban_dark"].includes(theme);

          // Default Liberty presets configuration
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
        console.error("Failed to apply dynamic styling properties:", err);
      }
    };

    // Apply styles once style is loaded
    if (map.isStyleLoaded()) {
      applyStyles();
    } else {
      map.once("style.load", applyStyles);
    }
  }, [
    theme, useCustomStyles, backgroundColor, waterColor, parkColor,
    roadMinorColor, roadMinorWidth, roadMajorColor, roadMajorWidth,
    labelColor, labelHaloColor, advancedCustomJs,
    showLabels, labelFont, showParks, showBuildings,
    buildingColor, buildingOpacity, extrudeBuildings, roadCap
  ]);

  return (
    <div className="w-full h-full relative overflow-hidden bg-[#080808]">
      <div ref={mapContainerRef} className="w-full h-full z-0" />
    </div>
  );
}
