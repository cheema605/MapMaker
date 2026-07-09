"use client";

import { useEffect, useState, useRef, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { CheckCircle2, Download, Loader2, Mail, MapPin, ExternalLink, ArrowRight } from "lucide-react";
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
      
      // If paid but not rendered, automatically trigger rendering process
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
      // Small delay to ensure Canvas is ready in DOM
      await new Promise((resolve) => setTimeout(resolve, 500));

      if (!hiddenCanvasRef.current) {
        throw new Error("Rendering canvas not found");
      }

      // Draw high resolution map poster (1500 x 2000 px for print preview)
      await drawMapPoster(hiddenCanvasRef.current, orderData.map_config, 1500, 2000);

      // Convert canvas to Blob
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

      const finalRes = await response.json();
      
      // Reload order details to refresh state and load image URL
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
      <div className="min-h-screen bg-neutral-950 text-white flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
        <span className="text-sm text-neutral-400">Loading Order Details...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-950 text-white flex flex-col items-center justify-center p-4 selection:bg-indigo-500 selection:text-white">
      {/* Hidden Canvas for High-Res Drawing */}
      <canvas ref={hiddenCanvasRef} className="hidden" />

      {/* Background gradients */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-indigo-900/10 rounded-full blur-3xl -z-10" />
      <div className="absolute bottom-10 right-1/4 w-96 h-96 bg-fuchsia-900/10 rounded-full blur-3xl -z-10" />

      <Card className="w-full max-w-xl bg-neutral-900 border-neutral-800 text-white shadow-2xl overflow-hidden">
        <CardHeader className="text-center pt-8 pb-4 border-b border-neutral-800/40">
          <div className="mx-auto w-12 h-12 bg-green-500/10 border border-green-500/20 text-green-400 rounded-full flex items-center justify-center mb-4">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <CardTitle className="text-2xl font-bold">Order Confirmed!</CardTitle>
          <CardDescription className="text-neutral-400 text-xs mt-1">
            Order Reference: <strong className="text-neutral-300 font-mono text-[11px]">{orderId}</strong>
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6 pt-6 pb-6">
          {error && (
            <div className="p-3.5 bg-red-950/40 border border-red-500/20 rounded-lg text-red-400 text-xs font-medium text-center">
              {error}
            </div>
          )}

          {/* Rendering Progress */}
          {rendering && (
            <div className="p-4 bg-indigo-950/30 border border-indigo-500/20 rounded-lg flex items-center gap-3">
              <Loader2 className="w-5 h-5 animate-spin text-indigo-400 shrink-0" />
              <div className="flex-1">
                <h4 className="text-xs font-semibold text-neutral-200">Fulfilling order...</h4>
                <p className="text-[10px] text-neutral-400 mt-0.5">Generating high-resolution poster tiles and compositing your mockup.</p>
              </div>
            </div>
          )}

          {/* Details Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-3 bg-neutral-950 rounded-lg border border-neutral-850 space-y-1.5">
              <span className="font-semibold text-neutral-500 uppercase tracking-wider text-[10px]">Contact Info</span>
              <div className="flex items-center gap-2 text-neutral-200">
                <Mail className="w-3.5 h-3.5 text-neutral-400" />
                <span>{order?.customer_email}</span>
              </div>
            </div>
            
            <div className="p-3 bg-neutral-950 rounded-lg border border-neutral-850 space-y-1.5">
              <span className="font-semibold text-neutral-500 uppercase tracking-wider text-[10px]">Delivery Method</span>
              <div className="text-neutral-200">
                <span>{order?.frame_name || "Digital Print Poster Only"}</span>
              </div>
            </div>

            {order?.shipping_address && (
              <div className="col-span-1 sm:col-span-2 p-3 bg-neutral-950 rounded-lg border border-neutral-850 space-y-1.5">
                <span className="font-semibold text-neutral-500 uppercase tracking-wider text-[10px]">Shipping Address</span>
                <div className="flex items-start gap-2 text-neutral-300">
                  <MapPin className="w-4 h-4 text-neutral-400 mt-0.5 shrink-0" />
                  <span className="whitespace-pre-line">{order?.shipping_address}</span>
                </div>
              </div>
            )}
          </div>

          {/* Final Render Mockup Output */}
          {order?.final_rendered_image_url && (
            <div className="p-4 bg-neutral-950 border border-neutral-850 rounded-lg space-y-4">
              <span className="text-[10px] font-semibold text-neutral-500 uppercase tracking-wider block">Your Rendered Product</span>
              <div className="relative aspect-video max-h-48 rounded bg-neutral-900 border border-neutral-800 overflow-hidden flex items-center justify-center">
                <img
                  src={`http://localhost:8000${order.final_rendered_image_url}`}
                  alt="Final rendered mockup"
                  className="w-full h-full object-contain"
                />
              </div>
              <Button
                render={
                  <a
                    href={`http://localhost:8000${order.final_rendered_image_url}`}
                    download={`order_${orderId}.png`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Download className="w-4 h-4" />
                    Download Rendered Image
                    <ExternalLink className="w-3 h-3 opacity-60 ml-0.5" />
                  </a>
                }
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white gap-2 py-4"
              />
            </div>
          )}
        </CardContent>

        <CardFooter className="bg-neutral-950 p-4 border-t border-neutral-800/40 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <span className="text-neutral-500 font-medium">Thank you for ordering with TerraInk.</span>
          <Button
            render={
              <Link href="/">
                Create another design
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            }
            variant="link"
            className="text-indigo-400 hover:text-indigo-300 font-semibold p-0 gap-1 h-auto"
          />
        </CardFooter>
      </Card>
    </div>
  );
}

export default function SuccessPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-neutral-950 text-white flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
        <span className="text-sm text-neutral-400">Loading checkout session...</span>
      </div>
    }>
      <SuccessPageContent />
    </Suspense>
  );
}
