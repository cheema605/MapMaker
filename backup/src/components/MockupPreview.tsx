"use client";

import { useState, useEffect, useRef } from "react";
import { Loader2, RefreshCw, Image, Compass } from "lucide-react";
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
    return () => { 
      if (renderedUrl) URL.revokeObjectURL(renderedUrl); 
    };
  }, [renderedUrl]);

  if (!mockupId) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-4 p-8 text-center bg-[#09090b]">
        <div className="w-16 h-16 rounded-3xl bg-white/[0.02] border border-white/[0.06] flex items-center justify-center shadow-lg shadow-black/5 animate-pulse">
          <Compass className="w-6 h-6 text-zinc-500" />
        </div>
        <div className="max-w-[200px]">
          <p className="text-xs font-semibold text-zinc-400">No Showcase Room Selected</p>
          <p className="text-[10px] text-zinc-500 leading-relaxed mt-1">
            Choose a frame and room layout in the sidebar to see your map poster in a beautiful live environment.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col bg-[#09090b] relative">
      <canvas ref={hiddenCanvasRef} className="hidden" />

      <div className="flex-1 relative overflow-hidden flex items-center justify-center min-h-[300px]">
        {loading && (
          <div className="absolute inset-0 bg-[#09090b]/80 backdrop-blur-sm z-10 flex flex-col items-center justify-center gap-3">
            <div className="relative flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
              <div className="absolute inset-0 w-8 h-8 bg-indigo-500/10 rounded-full blur" />
            </div>
            <span className="text-[9px] text-zinc-400 font-bold uppercase tracking-widest">
              Rendering Room Canvas...
            </span>
          </div>
        )}

        {error && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center p-6 gap-4 bg-[#09090b]">
            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl max-w-xs">
              <p className="text-[11px] text-red-400 text-center font-medium leading-relaxed">{error}</p>
            </div>
            <button
              onClick={generatePreview}
              className="text-[10px] text-zinc-300 hover:text-white font-semibold px-4 py-2 rounded-xl bg-white/[0.03] border border-white/[0.08] hover:border-white/[0.16] active:scale-[0.98] transition-all flex items-center gap-1.5 shadow-sm"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry Rendering
            </button>
          </div>
        )}

        {renderedUrl ? (
          <div className="w-full h-full relative group">
            <img
              src={renderedUrl}
              alt="Room mockup preview"
              className="w-full h-full object-cover transition-transform duration-700"
            />
            {/* Ambient vignette shading for premium visual focus */}
            <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/20 via-transparent to-black/10" />
          </div>
        ) : !loading && (
          <div className="w-full h-full flex items-center justify-center bg-[#09090b]">
            <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">Waiting for display stream...</p>
          </div>
        )}
      </div>

      {renderedUrl && (
        <div className="shrink-0 border-t border-white/[0.06] bg-[#0c0c0e] px-4 py-3 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <Image className="w-3.5 h-3.5 text-indigo-400" />
            <span className="text-[11px] text-zinc-400 font-medium">{mockupName}</span>
          </div>
          <button
            onClick={generatePreview}
            disabled={loading}
            className="flex items-center gap-1.5 text-[10px] text-zinc-400 hover:text-zinc-200 transition-colors disabled:opacity-40 font-semibold uppercase tracking-wider"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      )}
    </div>
  );
}
