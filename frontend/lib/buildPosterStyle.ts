import type { StyleSpecification } from "maplibre-gl";
import { MapConfig } from "./map-utils";

export function buildPosterStyle(baseStyle: StyleSpecification, config: Partial<MapConfig> & { isDarkTheme?: boolean }): StyleSpecification {
  const style = structuredClone(baseStyle);
  


  const layers = style.layers || [];

  // Helper functions that mimic map.setPaintProperty and map.setLayoutProperty
  const setPaint = (layerId: string, prop: string, val: any) => {
    const layer = layers.find((l) => l.id === layerId);
    if (layer) {
      layer.paint = layer.paint || {};
      (layer.paint as any)[prop] = val;
    }
  };

  const setLayout = (layerId: string, prop: string, val: any) => {
    const layer = layers.find((l) => l.id === layerId);
    if (layer) {
      layer.layout = layer.layout || {};
      (layer.layout as any)[prop] = val;
    }
  };

  const useCustomStyles = config.useCustomStyles ?? false;
  const theme = config.theme || "liberty";

  let bg = config.backgroundColor || "#ffffff";
  let water = config.waterColor || "#cbdbe5";
  let park = config.parkColor || "#d8ecd0";
  let roadMinor = config.roadMinorColor || "#ffffff";
  let roadMinorW = config.roadMinorWidth ?? 10;
  let roadMajor = config.roadMajorColor || "#e9ac63";
  let roadMajorW = config.roadMajorWidth ?? 10;
  let labelCol = config.labelColor || "#333333";
  let labelHaloCol = config.labelHaloColor || "#ffffff";
  const showLabels = config.showLabels ?? true;
  const labelFont = config.labelFont || "sans-serif";
  const showParks = config.showParks ?? true;
  const roadCap = config.roadCap || "round";

  if (!useCustomStyles) {
    const isDarkTheme = config.isDarkTheme;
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

  // 1. Symbol Fonts & Visibility
  const mapFont = labelFont === "serif"
    ? "Noto Serif Regular"
    : labelFont === "monospace"
      ? "Fira Code Regular"
      : "Noto Sans Regular";

  layers.forEach((layer) => {
    if (layer.type === "symbol") {
      layer.layout = layer.layout || {};
      if (layer.layout["text-field"]) {
        layer.layout["text-font"] = [mapFont];
      }
      layer.layout["visibility"] = showLabels ? "visible" : "none";
    }
  });

  // 2. Background
  setPaint("background", "background-color", bg);

  // 3. Water
  setPaint("water", "fill-color", water);
  setPaint("waterway_river", "line-color", water);
  setPaint("waterway_other", "line-color", water);

  // 4. Parks and Fills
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
        layer.layout = layer.layout || {};
        layer.layout["visibility"] = showParks ? "visible" : "none";
        delete layer.minzoom;
        delete layer.maxzoom;
        if (showParks) {
          layer.paint = layer.paint || {};
          (layer.paint as any)["fill-color"] = park;
          (layer.paint as any)["fill-opacity"] = 1;
        }
      } else {
        layer.paint = layer.paint || {};
        (layer.paint as any)["fill-color"] = bg;
        (layer.paint as any)["fill-opacity"] = 1;
      }
    }
  });

  // 5. Roads
  layers.forEach((layer) => {
    if (layer.type === "line") {
      const id = layer.id.toLowerCase();

      const isMajor = id.includes("motorway") || id.includes("trunk") || id.includes("primary") || id.includes("secondary") || id.includes("tertiary") || id.includes("highway");
      const isMinor = (id.includes("road") || id.includes("path") || id.includes("footway") || id.includes("pedestrian") || id.includes("cycleway") || id.includes("track") || id.includes("service") || id.includes("link") || id.includes("bridge") || id.includes("tunnel"))
        && !id.includes("railway") && !id.includes("transit") && !id.includes("pier");

      if ((id.includes("casing") || id.includes("outline")) && !isMajor) {
        layer.paint = layer.paint || {};
        (layer.paint as any)["line-opacity"] = 0;
        return;
      }

      if (id.includes("water") || id.includes("river") || id.includes("canal") || id.includes("stream")) {
        return;
      }

      if (isMajor) {
        const majorW = id.includes("motorway") ? roadMajorW * 1.5 : roadMajorW;
        layer.paint = layer.paint || {};
        (layer.paint as any)["line-color"] = roadMajor;
        (layer.paint as any)["line-width"] = [
          "interpolate", ["exponential", 1.4], ["zoom"],
          1, 1.5,
          6, 1.5,
          13, majorW,
          24, majorW
        ];
        (layer.paint as any)["line-opacity"] = 1;
        layer.layout = layer.layout || {};
        (layer.layout as any)["line-cap"] = roadCap;
        (layer.layout as any)["line-join"] = roadCap === "square" ? "miter" : "round";
        layer.minzoom = 1;
        layer.maxzoom = 24;
      } else if (isMinor) {
        layer.paint = layer.paint || {};
        (layer.paint as any)["line-color"] = roadMinor;
        const isPath = id.includes("path") || id.includes("footway") || id.includes("pedestrian") || id.includes("cycleway") || id.includes("track");
        (layer.paint as any)["line-width"] = [
          "interpolate", ["exponential", 1.4], ["zoom"],
          1, 1,
          12, 1,
          15, roadMinorW,
          24, roadMinorW
        ];
        (layer.paint as any)["line-opacity"] = isPath ? 0.35 : 1.0;
        layer.layout = layer.layout || {};
        (layer.layout as any)["line-cap"] = roadCap;
        (layer.layout as any)["line-join"] = roadCap === "square" ? "miter" : "round";
        layer.minzoom = 1;
        layer.maxzoom = 24;
      }
    }
  });

  // 6. Buildings & 3D extrusion
  const showBuildings = config.showBuildings ?? true;
  const extrudeBuildings = config.extrudeBuildings ?? false;
  const buildingColor = config.buildingColor || "#cccccc";
  const buildingOpacity = config.buildingOpacity ?? 0.6;

  const buildingLayer = layers.find((l) => l.id === "building");
  if (buildingLayer) {
    buildingLayer.layout = buildingLayer.layout || {};
    buildingLayer.layout["visibility"] = (showBuildings && !extrudeBuildings) ? "visible" : "none";
    delete buildingLayer.minzoom;
    delete buildingLayer.maxzoom;
    if (showBuildings && !extrudeBuildings) {
      buildingLayer.paint = buildingLayer.paint || {};
      (buildingLayer.paint as any)["fill-color"] = buildingColor;
      (buildingLayer.paint as any)["fill-opacity"] = buildingOpacity;
    }
  }

  // Handle building-3d layer
  const building3dLayerIndex = layers.findIndex((l) => l.id === "building-3d");
  if (extrudeBuildings && showBuildings) {
    if (building3dLayerIndex !== -1) {
      const b3d = layers[building3dLayerIndex];
      b3d.layout = b3d.layout || {};
      b3d.layout["visibility"] = "visible";
      b3d.paint = b3d.paint || {};
      (b3d.paint as any)["fill-extrusion-color"] = buildingColor;
      (b3d.paint as any)["fill-extrusion-opacity"] = buildingOpacity;
    } else {
      layers.push({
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
      } as any);
    }
  } else {
    if (building3dLayerIndex !== -1) {
      const b3d = layers[building3dLayerIndex];
      b3d.layout = b3d.layout || {};
      b3d.layout["visibility"] = "none";
    }
  }

  // 7. Labels
  if (showLabels) {
    const labelLayers = ["label_city", "label_town", "label_state", "label_country_1", "label_country_2", "label_country_3"];
    labelLayers.forEach((l) => {
      setPaint(l, "text-color", labelCol);
      setPaint(l, "text-halo-color", labelHaloCol);
      setPaint(l, "text-halo-width", 1.5);
    });
  }

  // 8. Custom JSON Overrides (fixing injection risk instead of advancedCustomJs eval)
  if (config.advancedCustomJs) {
    try {
      const parsed = JSON.parse(config.advancedCustomJs);
      if (parsed && typeof parsed === "object") {
        if (parsed.paint) {
          Object.keys(parsed.paint).forEach((layerId) => {
            const props = parsed.paint[layerId];
            Object.keys(props).forEach((p) => {
              setPaint(layerId, p, props[p]);
            });
          });
        }
        if (parsed.layout) {
          Object.keys(parsed.layout).forEach((layerId) => {
            const props = parsed.layout[layerId];
            Object.keys(props).forEach((p) => {
              setLayout(layerId, p, props[p]);
            });
          });
        }
      }
    } catch {
      // Ignored for invalid JSON (legacy JS code string)
    }
  }

  return style;
}
