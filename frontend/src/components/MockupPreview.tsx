"use client";

import { useState, useEffect, useRef } from "react";
import { Loader2, RefreshCw, ImageOff } from "lucide-react";
import { drawMapPoster, MapConfig } from "@/lib/map-utils";

interface MockupPreviewProps {
  config: MapConfig;
  mockupId: number | null;
  mockupName: string | null;
}

export default function MockupPreview({ config, mockupId, mockupName }: MockupPreviewProps) {
  const [renderedUrl, setRenderedUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hiddenCanvasRef = useRef<HTMLCanvasElement>(null);

  const generatePreview = async () => {
    if (!mockupId || !hiddenCanvasRef.current) return;
    setLoading(true);
    setError(null);
    try {
      await drawMapPoster(hiddenCanvasRef.current, config, 1000, 1333);
      const blob = await new Promise<Blob | null>((resolve) => {
        hiddenCanvasRef.current?.toBlob((b) => resolve(b), "image/png");
      });
      if (!blob) throw new Error("Failed to compile poster image");

      const formData = new FormData();
      formData.append("mockup_id", mockupId.toString());
      formData.append("poster_image", blob, "poster.png");

      const response = await fetch("http://localhost:8000/api/client/preview", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail || "Preview rendering failed");
      }
      const responseBlob = await response.blob();
      if (renderedUrl) URL.revokeObjectURL(renderedUrl);
      setRenderedUrl(URL.createObjectURL(responseBlob));
    } catch (err: any) {
      setError(err.message || "Render failed");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (mockupId) {
      const t = setTimeout(generatePreview, 800);
      return () => clearTimeout(t);
    } else {
      setRenderedUrl(null);
    }
  }, [mockupId, config]);

  useEffect(() => {
    return () => { if (renderedUrl) URL.revokeObjectURL(renderedUrl); };
  }, [renderedUrl]);

  if (!mockupId) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-center">
        <div className="w-12 h-12 rounded-2xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-center">
          <ImageOff className="w-5 h-5 text-white/20" />
        </div>
        <div>
          <p className="text-xs font-medium text-white/30">No scene selected</p>
          <p className="text-[10px] text-white/20 mt-0.5">Choose a frame & room scene<br/>to preview your poster</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col">
      <canvas ref={hiddenCanvasRef} className="hidden" />

      <div className="flex-1 relative overflow-hidden">
        {loading && (
          <div className="absolute inset-0 bg-[#0c0c0c]/80 backdrop-blur-sm z-10 flex flex-col items-center justify-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-indigo-400" />
            <span className="text-[10px] text-white/40 tracking-widest uppercase">Rendering...</span>
          </div>
        )}

        {error && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center p-6 gap-3">
            <p className="text-xs text-red-400/80 text-center">{error}</p>
            <button
              onClick={generatePreview}
              className="text-[10px] text-white/40 hover:text-white px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.08] transition-all flex items-center gap-1.5"
            >
              <RefreshCw className="w-3 h-3" />
              Try again
            </button>
          </div>
        )}

        {renderedUrl ? (
          <img
            src={renderedUrl}
            alt="Room mockup preview"
            className="w-full h-full object-cover transition-all duration-500"
          />
        ) : !loading && (
          <div className="w-full h-full flex items-center justify-center">
            <p className="text-[10px] text-white/25">Waiting for render...</p>
          </div>
        )}
      </div>

      {renderedUrl && (
        <div className="shrink-0 border-t border-white/[0.06] px-3 py-2 flex items-center justify-between">
          <span className="text-[10px] text-white/30">{mockupName}</span>
          <button
            onClick={generatePreview}
            disabled={loading}
            className="flex items-center gap-1 text-[10px] text-white/30 hover:text-white/60 transition-colors disabled:opacity-40"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      )}
    </div>
  );
}
