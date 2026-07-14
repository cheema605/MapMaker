"use client";

import { useEffect, useRef, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { buildPosterStyle } from "@/lib/buildPosterStyle";
import { posterStyles } from "@/lib/editor-data";
import { latLngToDMS } from "@/lib/map-utils";
import { cn } from "@/lib/utils";

function RenderMapContent() {
  const searchParams = useSearchParams();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [isReady, setIsReady] = useState(false);

  const configStr = searchParams.get("config");
  if (!configStr) {
    return <div className="text-red-500 p-8">Error: No configuration provided.</div>;
  }

  let config: any;
  try {
    config = JSON.parse(configStr);
  } catch (err) {
    return <div className="text-red-500 p-8">Error: Failed to parse configuration.</div>;
  }

  // Resolve layout dimensions & margins dynamically based on viewports
  const layout = config.layout || "classic";
  const theme = config.theme || "cream";
  
  // Resolve layout theme colors
  let panelColor = "#ffffff";
  let textColor = "#1a1a1a";
  let mutedColor = "#555555";

  if (config.useCustomStyles) {
    panelColor = config.customPanelColor || "#ffffff";
    textColor = config.customTextColor || "#333333";
    mutedColor = config.customMutedColor || "#666666";
  } else {
    const matched = posterStyles.find((s) => s.id === theme || s.basemapTheme === theme);
    if (matched) {
      panelColor = matched.panel;
      textColor = matched.text;
      mutedColor = matched.muted;
    }
  }

  // Font class resolver
  const getFontClass = (fontFamily: string) => {
    switch (fontFamily) {
      case "serif": return "font-serif italic font-bold";
      case "mono": return "font-mono uppercase";
      case "pinyon": return "font-pinyon normal-case font-normal";
      case "greatvibes": return "font-greatvibes normal-case font-normal";
      case "cinzel": return "font-cinzel font-bold uppercase";
      case "playfair": return "font-playfair font-semibold uppercase";
      default: return "font-sans font-bold uppercase";
    }
  };

  useEffect(() => {
    if (!mapContainerRef.current) return;

    let active = true;
    let map: maplibregl.Map | null = null;
    const baseStyleUrl = "https://tiles.openfreemap.org/styles/liberty";

    const init = async () => {
      try {
        const res = await fetch(baseStyleUrl);
        if (!res.ok) throw new Error("Failed to fetch base style");
        const baseStyle = await res.json();
        
        if (!active) return;

        // Custom style with dynamically applied settings
        const customStyle = buildPosterStyle(baseStyle, config);

        map = new maplibregl.Map({
          container: mapContainerRef.current!,
          style: customStyle,
          center: [config.lng, config.lat],
          zoom: config.zoom,
          interactive: false,
          attributionControl: false,
          fadeDuration: 0,
          preserveDrawingBuffer: true,
        } as any);

        mapRef.current = map;

        const checkReady = () => {
          if (!active || !map) return;
          if (map.isStyleLoaded()) {
            document.fonts.ready.then(() => {
              if (active) {
                (window as any).__RENDER_READY__ = true;
                setIsReady(true);
              }
            });
          }
        };

        map.on("idle", checkReady);
      } catch (err) {
        console.error("Headless style loader error:", err);
      }
    };

    init();

    return () => {
      active = false;
      if (map) {
        map.remove();
      }
      mapRef.current = null;
      if (typeof window !== "undefined") {
        (window as any).__RENDER_READY__ = false;
      }
    };
  }, [configStr]);

  // CSS mappings for different layouts
  let containerStyle: React.CSSProperties = {
    backgroundColor: panelColor,
    position: "relative",
    width: "100vw",
    height: "100vh",
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
  };

  let mapContainerStyle: React.CSSProperties = {};
  let borderStyle: React.CSSProperties = {};

  const showInnerBorder = config.showInnerBorder ?? true;
  const innerBorderWidth = config.innerBorderWidth ?? 2;
  const innerBorderColor = config.innerBorderColor || textColor;

  if (layout === "classic") {
    mapContainerStyle = {
      position: "relative",
      flex: 1,
      margin: "5vw 5vw 0 5vw",
      overflow: "hidden",
    };
    borderStyle = {
      borderColor: innerBorderColor,
      borderWidth: `${innerBorderWidth}px`,
      borderStyle: "solid",
      position: "absolute",
      inset: 0,
      pointerEvents: "none",
      zIndex: 10,
    };
  } else if (layout === "bordered") {
    mapContainerStyle = {
      position: "relative",
      flex: 1,
      margin: "3vw",
      overflow: "hidden",
    };
    borderStyle = {
      borderColor: innerBorderColor,
      borderWidth: `${innerBorderWidth}px`,
      borderStyle: "solid",
      position: "absolute",
      inset: 0,
      pointerEvents: "none",
      zIndex: 10,
    };
  } else if (layout === "circle") {
    mapContainerStyle = {
      position: "relative",
      width: "90vw",
      height: "90vw",
      margin: "7vw auto 0 auto",
      borderRadius: "50%",
      overflow: "hidden",
      border: showInnerBorder ? `${innerBorderWidth}px solid ${innerBorderColor}` : "none",
    };
  } else if (layout === "minimal") {
    mapContainerStyle = {
      position: "absolute",
      inset: 0,
      zIndex: 1,
    };
    borderStyle = {
      borderColor: innerBorderColor,
      borderWidth: `${innerBorderWidth}px`,
      borderStyle: "solid",
      position: "absolute",
      inset: 0,
      pointerEvents: "none",
      zIndex: 10,
    };
  }

  // Formatting coordinates
  const formattedCoords = latLngToDMS(config.lat, config.lng);

  return (
    <div style={containerStyle} className="select-none">
      {/* Map Element */}
      <div style={mapContainerStyle} ref={mapContainerRef}>
        {showInnerBorder && (layout === "classic" || layout === "bordered" || layout === "minimal") && (
          <div style={borderStyle} />
        )}
      </div>

      {/* Overlay Text Panels depending on Layout */}
      {layout === "classic" && (
        <div 
          className="flex flex-col items-center justify-center text-center py-[4vh] px-[5vw] shrink-0"
          style={{ color: textColor }}
        >
          <h1 className={cn("text-[5.5vh] leading-tight tracking-tight text-balance", getFontClass(config.font))}>
            {config.title || "Your City"}
          </h1>
          {config.subtitle && (
            <p 
              className={cn("text-[1.8vh] tracking-[0.25em] mt-[1vh]", getFontClass(config.subtitleFont || "sans"))}
              style={{ color: mutedColor }}
            >
              {config.subtitle}
            </p>
          )}
          {config.showCoordinates && (
            <p 
              className={cn("text-[1.4vh] tracking-[0.15em] mt-[0.5vh]", getFontClass(config.coordsFont || "sans"))}
              style={{ color: mutedColor }}
            >
              {formattedCoords}
            </p>
          )}
        </div>
      )}

      {layout === "bordered" && (
        <div 
          className="absolute bottom-[6vw] left-0 right-0 flex flex-col items-center text-center z-20 pointer-events-none"
          style={{ color: textColor }}
        >
          <h1 className={cn("text-[5.5vh] leading-tight tracking-tight text-balance drop-shadow-sm", getFontClass(config.font))}>
            {config.title || "Your City"}
          </h1>
          {config.subtitle && (
            <p 
              className={cn("text-[1.8vh] tracking-[0.25em] mt-[0.8vh]", getFontClass(config.subtitleFont || "sans"))}
              style={{ color: mutedColor }}
            >
              {config.subtitle}
            </p>
          )}
          {config.showCoordinates && (
            <p 
              className={cn("text-[1.4vh] tracking-[0.15em] mt-[0.4vh]", getFontClass(config.coordsFont || "sans"))}
              style={{ color: mutedColor }}
            >
              {formattedCoords}
            </p>
          )}
        </div>
      )}

      {layout === "circle" && (
        <div 
          className="flex-1 flex flex-col items-center justify-center text-center py-[2vh] px-[5vw]"
          style={{ color: textColor }}
        >
          <h1 className={cn("text-[5vh] leading-tight tracking-tight text-balance", getFontClass(config.font))}>
            {config.title || "Your City"}
          </h1>
          {config.subtitle && (
            <p 
              className={cn("text-[1.7vh] tracking-[0.25em] mt-[0.8vh]", getFontClass(config.subtitleFont || "sans"))}
              style={{ color: mutedColor }}
            >
              {config.subtitle}
            </p>
          )}
          {config.showCoordinates && (
            <p 
              className={cn("text-[1.3vh] tracking-[0.15em] mt-[0.4vh]", getFontClass(config.coordsFont || "sans"))}
              style={{ color: mutedColor }}
            >
              {formattedCoords}
            </p>
          )}
        </div>
      )}

      {layout === "minimal" && (
        <div 
          className="absolute bottom-0 left-0 right-0 py-[6vh] px-[5vw] flex flex-col items-center text-center z-20 pointer-events-none"
          style={{ 
            color: textColor,
            background: `linear-gradient(to top, ${panelColor} 0%, ${panelColor} 60%, transparent 100%)`
          }}
        >
          <h1 className={cn("text-[5.5vh] leading-tight tracking-tight text-balance", getFontClass(config.font))}>
            {config.title || "Your City"}
          </h1>
          {config.subtitle && (
            <p 
              className={cn("text-[1.8vh] tracking-[0.25em] mt-[1vh]", getFontClass(config.subtitleFont || "sans"))}
              style={{ color: mutedColor }}
            >
              {config.subtitle}
            </p>
          )}
          {config.showCoordinates && (
            <p 
              className={cn("text-[1.4vh] tracking-[0.15em] mt-[0.5vh]", getFontClass(config.coordsFont || "sans"))}
              style={{ color: mutedColor }}
            >
              {formattedCoords}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default function RenderPage() {
  return (
    <Suspense fallback={<div className="bg-[#080808] w-screen h-screen flex items-center justify-center text-white">Loading Map Renderer...</div>}>
      <RenderMapContent />
    </Suspense>
  );
}
