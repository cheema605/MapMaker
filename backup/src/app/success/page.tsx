"use client";

import { useEffect, useState, useRef, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { CheckCircle2, Download, Loader2, Mail, MapPin, ExternalLink, ArrowRight, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { drawMapPoster } from "@/lib/map-utils";
import Link from "next/link";

function SuccessPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  
  const orderId = searchParams.get("order_id");
  const bypass = searchParams.get("bypass") === "true";
  
  const [loading, setLoading] = useState(true);
  const [rendering, setRendering] = useState(false);
  const [order, setOrder] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const hiddenCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (orderId) {
      fetchOrderDetails();
    } else {
      setError("No Order ID provided in request URL");
      setLoading(false);
    }
  }, [orderId]);

  const fetchOrderDetails = async () => {
    try {
      const res = await fetch(`http://localhost:8000/api/orders/${orderId}`);
      if (!res.ok) {
        throw new Error("Failed to load order details");
      }
      const data = await res.json();
      setOrder(data);
      
      if (data.payment_status === "paid" && !data.final_rendered_image_url) {
        triggerFulfillment(data);
      }
    } catch (err: any) {
      setError(err.message || "Could not retrieve purchase information");
    } finally {
      setLoading(false);
    }
  };

  const triggerFulfillment = async (orderData: any) => {
    if (rendering) return;
    setRendering(true);

    try {
      await new Promise((resolve) => setTimeout(resolve, 800));

      if (!hiddenCanvasRef.current) {
        throw new Error("Rendering canvas not found");
      }

      await drawMapPoster(hiddenCanvasRef.current, orderData.map_config, 1500, 2000);

      const blob = await new Promise<Blob | null>((resolve) => {
        hiddenCanvasRef.current?.toBlob((b) => resolve(b), "image/png");
      });

      if (!blob) {
        throw new Error("Failed to compile print-ready map poster");
      }

      const formData = new FormData();
      formData.append("poster_image", blob, "final_poster.png");

      const response = await fetch(`http://localhost:8000/api/orders/${orderId}/render-final`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Failed to generate and warp physical mockup on backend");
      }

      await fetchOrderDetails();
    } catch (err: any) {
      console.error(err);
      setError(`Fulfillment rendering failed: ${err.message}`);
    } finally {
      setRendering(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#09090b] text-white flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-9 h-9 animate-spin text-indigo-500" />
        <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold">Retrieving Order Details...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <canvas ref={hiddenCanvasRef} className="hidden" />

      {/* Ambient background blur circles */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-900/10 rounded-full blur-[120px] -z-10" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-violet-900/5 rounded-full blur-[120px] -z-10" />

      <Card className="w-full max-w-xl bg-transparent border-0 text-white overflow-hidden space-y-6">
        {/* Main Glass Receipt Container */}
        <div className="glass-panel rounded-3xl border border-white/[0.05] p-8 space-y-6">
          <CardHeader className="p-0 text-center space-y-4">
            <div className="mx-auto w-14 h-14 bg-green-500/10 border border-green-500/25 text-green-400 rounded-full flex items-center justify-center relative shadow-lg shadow-green-500/5">
              <CheckCircle2 className="w-7 h-7" />
              <span className="absolute inset-0 rounded-full border border-green-500/20 animate-ping opacity-30" />
            </div>
            
            <div className="space-y-1.5">
              <CardTitle className="text-2xl font-extrabold uppercase tracking-wide font-display text-white">Order Confirmed</CardTitle>
              <CardDescription className="text-zinc-500 text-xs font-semibold uppercase tracking-wider">
                Receipt Reference: <span className="text-zinc-300 font-mono select-all">{orderId}</span>
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="p-0 space-y-6">
            {error && (
              <div className="p-4 bg-red-500/5 border border-red-500/15 rounded-xl text-red-400 text-xs font-semibold text-center anim-in">
                {error}
              </div>
            )}

            {/* Live warped rendering engine progress */}
            {rendering && (
              <div className="p-4 bg-indigo-950/20 border border-indigo-500/15 rounded-2xl flex items-center gap-3.5 anim-in">
                <Loader2 className="w-5 h-5 animate-spin text-indigo-400 shrink-0" />
                <div className="flex-1">
                  <h4 className="text-xs font-bold text-indigo-300 uppercase tracking-wider">Fulfilling custom cartography...</h4>
                  <p className="text-[10px] text-zinc-500 font-semibold leading-relaxed mt-0.5">Generating high-definition vector tiles and rendering physical mockups.</p>
                </div>
              </div>
            )}

            {/* Delivery address details grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-4 bg-[#121215] border border-white/[0.04] rounded-2xl space-y-2">
                <span className="font-bold text-zinc-500 uppercase tracking-widest text-[9px] font-display block">Customer email</span>
                <div className="flex items-center gap-2 text-zinc-200">
                  <Mail className="w-4 h-4 text-zinc-500" />
                  <span className="font-semibold">{order?.customer_email}</span>
                </div>
              </div>
              
              <div className="p-4 bg-[#121215] border border-white/[0.04] rounded-2xl space-y-2">
                <span className="font-bold text-zinc-500 uppercase tracking-widest text-[9px] font-display block">Delivery Frame Selection</span>
                <div className="text-zinc-200 font-semibold flex items-center gap-2">
                  <Star className="w-4 h-4 text-indigo-400 fill-indigo-400/10" />
                  <span>{order?.frame_name || "Digital High-Res Poster Only"}</span>
                </div>
              </div>

              {order?.shipping_address && (
                <div className="col-span-1 sm:col-span-2 p-4 bg-[#121215] border border-white/[0.04] rounded-2xl space-y-2">
                  <span className="font-bold text-zinc-500 uppercase tracking-widest text-[9px] font-display block">Delivery Destination</span>
                  <div className="flex items-start gap-2 text-zinc-300 font-semibold">
                    <MapPin className="w-4 h-4 text-zinc-500 mt-0.5 shrink-0" />
                    <span className="whitespace-pre-line leading-relaxed">{order?.shipping_address}</span>
                  </div>
                </div>
              )}
            </div>

            {/* High Definition final rendered artwork display */}
            {order?.final_rendered_image_url && (
              <div className="p-4.5 bg-[#121215] border border-white/[0.04] rounded-2xl space-y-4">
                <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest font-display block">Generated physical print canvas</span>
                <div className="relative aspect-video max-h-56 rounded-xl bg-black/40 border border-white/[0.06] overflow-hidden flex items-center justify-center">
                  <img
                    src={`http://localhost:8000${order.final_rendered_image_url}`}
                    alt="Final physical render mockup"
                    className="w-full h-full object-contain"
                  />
                </div>
                
                <a
                  href={`http://localhost:8000${order.final_rendered_image_url}`}
                  download={`order_${orderId}.png`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full h-11 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-white/[0.04] text-white hover:text-white flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider transition-all duration-300"
                >
                  <Download className="w-4 h-4 text-indigo-400" />
                  Download artwork render
                  <ExternalLink className="w-3.5 h-3.5 opacity-50 ml-0.5" />
                </a>
              </div>
            )}
          </CardContent>
        </div>

        {/* Footer actions card */}
        <div className="glass-panel rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs border border-white/[0.04]">
          <span className="text-zinc-500 font-bold uppercase tracking-wider text-[10px]">Thank you for supporting TerraInk.</span>
          <Link 
            href="/editor"
            className="flex items-center gap-1 text-indigo-400 hover:text-indigo-300 font-bold uppercase tracking-widest text-[10px]"
          >
            Create New Design
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </Card>
    </div>
  );
}

export default function SuccessPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#09090b] text-white flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-9 h-9 animate-spin text-indigo-500" />
        <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold">Verifying stripe transaction...</span>
      </div>
    }>
      <SuccessPageContent />
    </Suspense>
  );
}
