"use client";

import { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { useAuth } from "@/lib/auth-context";
import LocationSearch from "@/components/LocationSearch";
import MockupPreview from "@/components/MockupPreview";
import { MapConfig, latLngToDMS, BASEMAP_URLS } from "@/lib/map-utils";
import { Loader2, LogIn, LogOut, Settings2, ChevronRight, Map, Palette, Type, ShoppingBag, Bookmark, LayoutGrid, Star, Check, Info, X } from "lucide-react";
import Link from "next/link";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const InteractiveMap = dynamic(() => import("@/components/InteractiveMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-[#0d0d0d] flex items-center justify-center">
      <Loader2 className="w-7 h-7 animate-spin text-white/20" />
    </div>
  ),
});

const CITY_PRESETS = [
  { name: "Paris", lat: 48.8566, lng: 2.3522, zoom: 12, country: "France" },
  { name: "New York", lat: 40.7128, lng: -74.0060, zoom: 11, country: "USA" },
  { name: "Tokyo", lat: 35.6762, lng: 139.6503, zoom: 11, country: "Japan" },
  { name: "London", lat: 51.5074, lng: -0.1278, zoom: 12, country: "UK" },
  { name: "Dubai", lat: 25.2048, lng: 55.2708, zoom: 11, country: "UAE" },
  { name: "Santorini", lat: 36.3932, lng: 25.4615, zoom: 13, country: "Greece" },
];

// We now load all map styles dynamically from the SQLite database seeded in the backend!

const LAYOUTS = [
  { id: "classic", label: "Classic", desc: "Title below map" },
  { id: "minimal", label: "Minimal", desc: "Fade overlay" },
  { id: "circle", label: "Circle", desc: "Circular crop" },
  { id: "bordered", label: "Bordered", desc: "Inner frame" },
];

const FONTS = [
  { id: "sans", label: "Modern", sample: "Aa" },
  { id: "serif", label: "Editorial", sample: "Aa" },
  { id: "mono", label: "Mono", sample: "Aa" },
];

type Tab = "location" | "style" | "text" | "frame" | "order";

export default function Home() {
  const { user, token, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>("location");
  const [themes, setThemes] = useState<any[]>([]);
  const [loadingThemes, setLoadingThemes] = useState(true);

  // Reconstruct theme groups dynamically from database
  const ACTIVE_THEME_GROUPS = Array.from(new Set(themes.filter((t) => t.enabled).map((t) => t.group))).map((groupName) => {
    const groupThemes = themes.filter((t) => t.enabled && t.group === groupName);
    return {
      group: groupName,
      desc: groupName === "CartoDB" ? "Clean & minimal" : groupName === "Stadia / Stamen" ? "Artistic & textured" : groupName === "ESRI / ArcGIS" ? "Rich & authoritative" : "Custom styles",
      themes: groupThemes.map((t) => ({
        id: t.id,
        label: t.label,
        desc: t.desc,
        config: t.config,
      })),
    };
  }).filter((g) => g.themes.length > 0);

  const MAP_THEMES = themes.filter((t) => t.enabled);

  const [config, setConfig] = useState<MapConfig>({
    lat: 48.8566,
    lng: 2.3522,
    zoom: 12,
    theme: "positron_nl",
    layout: "classic",
    title: "PARIS",
    subtitle: "FRANCE",
    showCoordinates: true,
    font: "sans",
    useCustomStyles: false,
    backgroundColor: "#f8fafc",
    waterColor: "#cbdbe5",
    parkColor: "#d8ecd0",
    roadMinorColor: "#ffffff",
    roadMinorWidth: 1.0,
    roadMajorColor: "#e9ac63",
    roadMajorWidth: 2.5,
    labelColor: "#333333",
    labelHaloColor: "#ffffff",
    advancedCustomJs: "",
    showLabels: true,
    labelFont: "sans-serif",
    showParks: true,
    showBuildings: true,
    buildingColor: "#cccccc",
    buildingOpacity: 0.6,
    extrudeBuildings: false,
    roadCap: "round",
  });

  const [frames, setFrames] = useState<any[]>([]);
  const [loadingFrames, setLoadingFrames] = useState(true);
  const [selectedFrameId, setSelectedFrameId] = useState<number | null>(null);
  const [selectedMockupId, setSelectedMockupId] = useState<number | null>(null);

  const [customerEmail, setCustomerEmail] = useState("");
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutDialogOpen, setCheckoutDialogOpen] = useState(false);
  const [saveDesignName, setSaveDesignName] = useState("");
  const [saveLoading, setSaveLoading] = useState(false);
  const [savedDesigns, setSavedDesigns] = useState<any[]>([]);

  useEffect(() => { fetchFrames(); fetchThemes(); }, []);
  useEffect(() => {
    if (token) { fetchSavedDesigns(); if (user) setCustomerEmail(user.email); }
    else setSavedDesigns([]);
  }, [token, user]);

  const fetchThemes = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/client/themes");
      if (res.ok) {
        const data = await res.json();
        setThemes(data);
        // Register all database-driven themes into the shared BASEMAP_URLS map
        data.forEach((t: any) => {
          BASEMAP_URLS[t.id] = t.tileUrl;
        });
      }
    } catch (err) {
      console.error("Failed to load map themes:", err);
    } finally {
      setLoadingThemes(false);
    }
  };

  const fetchFrames = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/client/frames");
      if (res.ok) {
        const data = await res.json();
        setFrames(data);
        if (data.length > 0) setSelectedFrameId(data[0].id);
      }
    } catch (err) { console.error(err); }
    finally { setLoadingFrames(false); }
  };

  const fetchSavedDesigns = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/client/designs", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setSavedDesigns(await res.json());
    } catch (err) { console.error(err); }
  };

  const handleSaveDesign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !saveDesignName) return;
    setSaveLoading(true);
    try {
      const res = await fetch("http://localhost:8000/api/client/designs", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: saveDesignName, map_config: config }),
      });
      if (res.ok) { setSaveDesignName(""); fetchSavedDesigns(); }
    } catch (err) { console.error(err); }
    finally { setSaveLoading(false); }
  };

  const handleCheckout = async (bypass = false) => {
    if (!selectedFrameId || !customerEmail) return;
    setCheckoutLoading(true);
    try {
      const res = await fetch("http://localhost:8000/api/client/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          frame_id: selectedFrameId,
          mockup_id: selectedMockupId,
          map_config: config,
          customer_email: customerEmail,
          bypass_payment: bypass,
        }),
      });
      if (!res.ok) throw new Error("Checkout failed");
      const data = await res.json();
      if (data.checkout_url) window.location.href = data.checkout_url;
    } catch (err) { console.error(err); alert("Checkout failed. Check server console."); }
    finally { setCheckoutLoading(false); }
  };

  const handleMapChange = (lat: number, lng: number, zoom: number) => {
    setConfig((p) => ({ ...p, lat, lng, zoom }));
  };

  const handleSelectLocation = (lat: number, lng: number, name: string) => {
    const parts = name.split(",");
    setConfig((p) => ({
      ...p, lat, lng,
      title: parts[0]?.trim().toUpperCase() || p.title,
      subtitle: parts[1]?.trim().toUpperCase() || p.subtitle,
    }));
  };

  const activeFrame = frames.find((f) => f.id === selectedFrameId);
  const activeMockup = activeFrame?.mockups.find((m: any) => m.id === selectedMockupId);

  const isDark = ["dark_matter", "dark_matter_nl", "alidade_smooth_dark", "dark_gray", "obsidian", "urban_dark"].includes(config.theme);
  const posterBg = isDark ? "#080808" : "#ffffff";
  const posterTextColor = isDark ? "#ffffff" : "#111111";
  const posterSubColor = isDark ? "#888888" : "#555555";

  let fontFamily = "'Inter', sans-serif";
  if (config.font === "serif") fontFamily = "'Cormorant Garamond', Georgia, serif";
  if (config.font === "mono") fontFamily = "'JetBrains Mono', monospace";

  // Frame preview CSS
  let frameStyle: React.CSSProperties = { border: "12px solid #141414" };
  if (activeFrame) {
    const n = activeFrame.name.toLowerCase();
    if (n.includes("oak")) frameStyle = { border: "16px solid #a97c50", boxShadow: "inset 0 0 0 2px rgba(0,0,0,0.15)" };
    else if (n.includes("black")) frameStyle = { border: "16px solid #101010", boxShadow: "inset 0 0 0 2px rgba(255,255,255,0.04)" };
    else if (n.includes("canvas")) frameStyle = { border: "4px solid #333" };
    else frameStyle = { border: "1px solid rgba(255,255,255,0.06)" };
  }

  const TABS: { id: Tab; icon: any; label: string }[] = [
    { id: "location", icon: Map, label: "Location" },
    { id: "style", icon: Palette, label: "Style" },
    { id: "text", icon: Type, label: "Text" },
    { id: "frame", icon: LayoutGrid, label: "Frame" },
    { id: "order", icon: ShoppingBag, label: "Order" },
  ];

  return (
    <div className="h-screen bg-[#080808] text-white flex flex-col overflow-hidden">
      {/* ── Navbar ────────────────────────────────────────── */}
      <header className="shrink-0 h-14 flex items-center justify-between px-5 glass border-b border-white/[0.06] z-30">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center">
            <Star className="w-3.5 h-3.5 text-indigo-400 fill-indigo-400/40" />
          </div>
          <span className="font-semibold text-sm tracking-tight text-white">TerraInk</span>
          <span className="text-white/25 text-xs">/</span>
          <span className="text-white/50 text-xs">Map Studio</span>
        </div>

        <div className="flex items-center gap-2">
          {user?.isAdmin && (
            <Link href="/admin" className="text-xs text-white/50 hover:text-white transition-colors flex items-center gap-1 px-3 py-1.5 rounded-md hover:bg-white/[0.06]">
              <Settings2 className="w-3.5 h-3.5" />
              Admin
            </Link>
          )}
          {user ? (
            <div className="flex items-center gap-3">
              <span className="text-xs text-white/40 hidden sm:block">{user.email}</span>
              <button
                onClick={logout}
                className="flex items-center gap-1.5 text-xs text-white/40 hover:text-white px-2.5 py-1.5 rounded-md hover:bg-white/[0.06] transition-all"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            </div>
          ) : (
            <Link
              href="/auth"
              className="flex items-center gap-1.5 text-xs font-medium bg-white text-black px-3 py-1.5 rounded-md hover:bg-white/90 transition-all"
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign in
            </Link>
          )}
        </div>
      </header>

      {/* ── Main workspace ─────────────────────────────────── */}
      <div className="flex-1 flex overflow-hidden">

        {/* ── Left sidebar ─ Controls ───────────────────────── */}
        <aside className="w-[340px] shrink-0 flex flex-col border-r border-white/[0.06] bg-[#0c0c0c] overflow-hidden">
          {/* Tab nav */}
          <div className="flex border-b border-white/[0.06] px-2 pt-2 gap-0.5">
            {TABS.map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex-1 flex flex-col items-center gap-1 py-2 px-1 rounded-t-md text-[10px] font-medium transition-all ${
                  activeTab === id
                    ? "bg-white/[0.07] text-white border-b-2 border-indigo-500 -mb-px"
                    : "text-white/30 hover:text-white/60 hover:bg-white/[0.03]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="flex-1 overflow-y-auto p-4 space-y-5">

            {/* LOCATION TAB */}
            {activeTab === "location" && (
              <div className="space-y-4 anim-up">
                <div>
                  <p className="text-[10px] font-semibold text-white/35 uppercase tracking-widest mb-2">Search</p>
                  <LocationSearch onSelectLocation={handleSelectLocation} />
                </div>

                <div>
                  <p className="text-[10px] font-semibold text-white/35 uppercase tracking-widest mb-2">Quick picks</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {CITY_PRESETS.map((city) => (
                      <button
                        key={city.name}
                        onClick={() => setConfig((p) => ({
                          ...p,
                          lat: city.lat, lng: city.lng, zoom: city.zoom,
                          title: city.name.toUpperCase(),
                          subtitle: city.country.toUpperCase(),
                        }))}
                        className={`text-left p-2.5 rounded-lg border transition-all ${
                          config.title === city.name.toUpperCase()
                            ? "bg-indigo-500/10 border-indigo-500/40 text-white"
                            : "bg-white/[0.02] border-white/[0.06] text-white/50 hover:text-white hover:bg-white/[0.05] hover:border-white/[0.1]"
                        }`}
                      >
                        <p className="text-[11px] font-semibold leading-none">{city.name}</p>
                        <p className="text-[9px] mt-0.5 opacity-60">{city.country}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="glass rounded-lg p-3">
                  <p className="text-[10px] font-semibold text-white/35 uppercase tracking-widest mb-2">Coordinates</p>
                  <div className="font-mono text-[11px] text-white/60 space-y-1">
                    <div className="flex justify-between">
                      <span className="text-white/35">Lat</span>
                      <span>{config.lat.toFixed(5)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-white/35">Lng</span>
                      <span>{config.lng.toFixed(5)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-white/35">Zoom</span>
                      <span>{config.zoom}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STYLE TAB */}
            {activeTab === "style" && (
              <div className="space-y-5 anim-up">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-[10px] font-semibold text-white/35 uppercase tracking-widest">Custom Map Colors & Settings</p>
                    <button
                      onClick={() => setConfig((p) => ({ ...p, useCustomStyles: !p.useCustomStyles }))}
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded transition-all ${
                        config.useCustomStyles
                          ? "bg-indigo-500/20 text-indigo-400 border border-indigo-500/30"
                          : "bg-white/[0.05] text-white/40 border border-white/[0.08] hover:text-white"
                      }`}
                    >
                      {config.useCustomStyles ? "Custom Mode: ON" : "Turn ON Custom"}
                    </button>
                  </div>

                  {config.useCustomStyles ? (
                    <div className="p-3.5 rounded-xl bg-white/[0.015] border border-white/[0.05] space-y-4">
                      {/* Land & Water */}
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-[9px] text-white/40 uppercase font-semibold">Land / Background</Label>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={config.backgroundColor || "#ffffff"}
                              onChange={(e) => setConfig((p) => ({ ...p, backgroundColor: e.target.value }))}
                              className="w-8 h-8 rounded border border-white/10 bg-transparent cursor-pointer"
                            />
                            <span className="text-[10px] font-mono text-white/50">{config.backgroundColor}</span>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-[9px] text-white/40 uppercase font-semibold">Water</Label>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={config.waterColor || "#cbdbe5"}
                              onChange={(e) => setConfig((p) => ({ ...p, waterColor: e.target.value }))}
                              className="w-8 h-8 rounded border border-white/10 bg-transparent cursor-pointer"
                            />
                            <span className="text-[10px] font-mono text-white/50">{config.waterColor}</span>
                          </div>
                        </div>
                      </div>

                      {/* Parks / Forest Settings */}
                      <div className="space-y-2 pt-2 border-t border-white/[0.03]">
                        <button
                          onClick={() => setConfig((p) => ({ ...p, showParks: p.showParks !== false ? false : true }))}
                          className="w-full flex items-center justify-between py-1"
                        >
                          <span className="text-[10px] font-semibold text-white/50 uppercase tracking-wider">Show Parks</span>
                          <div className={`w-8 h-4 rounded-full transition-all relative ${config.showParks !== false ? "bg-indigo-500" : "bg-white/10"}`}>
                            <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all shadow ${config.showParks !== false ? "left-4.5" : "left-0.5"}`} />
                          </div>
                        </button>
                        {config.showParks !== false && (
                          <div className="space-y-1.5 pl-1.5 border-l border-white/10">
                            <Label className="text-[9px] text-white/40 uppercase font-semibold">Parks Color</Label>
                            <div className="flex items-center gap-2">
                              <input
                                type="color"
                                value={config.parkColor || "#d8ecd0"}
                                onChange={(e) => setConfig((p) => ({ ...p, parkColor: e.target.value }))}
                                className="w-7 h-7 rounded border border-white/10 bg-transparent cursor-pointer"
                              />
                              <span className="text-[10px] font-mono text-white/50">{config.parkColor}</span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Labels / Text Settings */}
                      <div className="space-y-2 pt-2 border-t border-white/[0.03]">
                        <button
                          onClick={() => setConfig((p) => ({ ...p, showLabels: p.showLabels !== false ? false : true }))}
                          className="w-full flex items-center justify-between py-1"
                        >
                          <span className="text-[10px] font-semibold text-white/50 uppercase tracking-wider">Show Map Labels</span>
                          <div className={`w-8 h-4 rounded-full transition-all relative ${config.showLabels !== false ? "bg-indigo-500" : "bg-white/10"}`}>
                            <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all shadow ${config.showLabels !== false ? "left-4.5" : "left-0.5"}`} />
                          </div>
                        </button>
                        {config.showLabels !== false && (
                          <div className="space-y-3 pl-1.5 border-l border-white/10">
                            <div className="grid grid-cols-2 gap-3">
                              <div className="space-y-1.5">
                                <Label className="text-[9px] text-white/40 uppercase font-semibold">Label Font</Label>
                                <select
                                  value={config.labelFont || "sans-serif"}
                                  onChange={(e) => setConfig((p) => ({ ...p, labelFont: e.target.value as any }))}
                                  className="w-full bg-[#161616] border border-white/[0.08] text-white rounded p-1.5 text-[11px] outline-none"
                                >
                                  <option value="sans-serif">Sans-Serif</option>
                                  <option value="serif">Serif</option>
                                  <option value="monospace">Monospace</option>
                                </select>
                              </div>
                              <div className="space-y-1.5">
                                <Label className="text-[9px] text-white/40 uppercase font-semibold">Text Color</Label>
                                <div className="flex items-center gap-2">
                                  <input
                                    type="color"
                                    value={config.labelColor || "#333333"}
                                    onChange={(e) => setConfig((p) => ({ ...p, labelColor: e.target.value }))}
                                    className="w-7 h-7 rounded border border-white/10 bg-transparent cursor-pointer"
                                  />
                                  <span className="text-[10px] font-mono text-white/50">{config.labelColor}</span>
                                </div>
                              </div>
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-[9px] text-white/40 uppercase font-semibold">Text Halo Color</Label>
                              <div className="flex items-center gap-2">
                                <input
                                  type="color"
                                  value={config.labelHaloColor || "#ffffff"}
                                  onChange={(e) => setConfig((p) => ({ ...p, labelHaloColor: e.target.value }))}
                                  className="w-7 h-7 rounded border border-white/10 bg-transparent cursor-pointer"
                                />
                                <span className="text-[10px] font-mono text-white/50">{config.labelHaloColor}</span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Road Minor Settings */}
                      <div className="space-y-2 pt-2 border-t border-white/[0.03]">
                        <div className="flex justify-between items-center">
                          <Label className="text-[9px] text-white/40 uppercase font-semibold">Minor / Local Roads</Label>
                          <input
                            type="color"
                            value={config.roadMinorColor || "#ffffff"}
                            onChange={(e) => setConfig((p) => ({ ...p, roadMinorColor: e.target.value }))}
                            className="w-6 h-6 rounded bg-transparent cursor-pointer"
                          />
                        </div>
                        <div className="flex items-center gap-3">
                          <input
                            type="range"
                            min="0.3"
                            max="4"
                            step="0.1"
                            value={config.roadMinorWidth || 1.0}
                            onChange={(e) => setConfig((p) => ({ ...p, roadMinorWidth: parseFloat(e.target.value) }))}
                            className="flex-1 accent-indigo-500 bg-white/10 h-1 rounded-lg cursor-pointer"
                          />
                          <span className="text-[10px] font-mono text-white/40 w-8 text-right">{config.roadMinorWidth}px</span>
                        </div>
                      </div>

                      {/* Road Major Settings */}
                      <div className="space-y-2 pt-2 border-t border-white/[0.03]">
                        <div className="flex justify-between items-center">
                          <Label className="text-[9px] text-white/40 uppercase font-semibold">Major Roads / Highways</Label>
                          <input
                            type="color"
                            value={config.roadMajorColor || "#e9ac63"}
                            onChange={(e) => setConfig((p) => ({ ...p, roadMajorColor: e.target.value }))}
                            className="w-6 h-6 rounded bg-transparent cursor-pointer"
                          />
                        </div>
                        <div className="flex items-center gap-3">
                          <input
                            type="range"
                            min="0.8"
                            max="8"
                            step="0.2"
                            value={config.roadMajorWidth || 2.5}
                            onChange={(e) => setConfig((p) => ({ ...p, roadMajorWidth: parseFloat(e.target.value) }))}
                            className="flex-1 accent-indigo-500 bg-white/10 h-1 rounded-lg cursor-pointer"
                          />
                          <span className="text-[10px] font-mono text-white/40 w-8 text-right">{config.roadMajorWidth}px</span>
                        </div>
                      </div>

                      {/* Road Cap Settings */}
                      <div className="space-y-1.5 pt-2 border-t border-white/[0.03]">
                        <Label className="text-[9px] text-white/40 uppercase font-semibold">Road Cap style</Label>
                        <select
                          value={config.roadCap || "round"}
                          onChange={(e) => setConfig((p) => ({ ...p, roadCap: e.target.value as any }))}
                          className="w-full bg-[#161616] border border-white/[0.08] text-white rounded p-1.5 text-[11px] outline-none"
                        >
                          <option value="round">Round Caps (Organic)</option>
                          <option value="square">Square Caps (Schematic)</option>
                        </select>
                      </div>

                      {/* Buildings Settings */}
                      <div className="space-y-2 pt-2 border-t border-white/[0.03]">
                        <button
                          onClick={() => setConfig((p) => ({ ...p, showBuildings: p.showBuildings !== false ? false : true }))}
                          className="w-full flex items-center justify-between py-1"
                        >
                          <span className="text-[10px] font-semibold text-white/50 uppercase tracking-wider">Show Buildings</span>
                          <div className={`w-8 h-4 rounded-full transition-all relative ${config.showBuildings !== false ? "bg-indigo-500" : "bg-white/10"}`}>
                            <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all shadow ${config.showBuildings !== false ? "left-4.5" : "left-0.5"}`} />
                          </div>
                        </button>
                        {config.showBuildings !== false && (
                          <div className="space-y-3 pl-1.5 border-l border-white/10">
                            <button
                              onClick={() => setConfig((p) => ({ ...p, extrudeBuildings: !p.extrudeBuildings }))}
                              className="w-full flex items-center justify-between py-1"
                            >
                              <span className="text-[9px] font-semibold text-white/40 uppercase tracking-wider">Extrude 3D Buildings</span>
                              <div className={`w-8 h-4 rounded-full transition-all relative ${config.extrudeBuildings ? "bg-indigo-500" : "bg-white/10"}`}>
                                <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all shadow ${config.extrudeBuildings ? "left-4.5" : "left-0.5"}`} />
                              </div>
                            </button>

                            <div className="grid grid-cols-2 gap-3">
                              <div className="space-y-1.5">
                                <Label className="text-[9px] text-white/40 uppercase font-semibold">Building Color</Label>
                                <input
                                  type="color"
                                  value={config.buildingColor || "#cccccc"}
                                  onChange={(e) => setConfig((p) => ({ ...p, buildingColor: e.target.value }))}
                                  className="w-7 h-7 rounded border border-white/10 bg-transparent cursor-pointer"
                                />
                              </div>
                              <div className="space-y-1.5">
                                <Label className="text-[9px] text-white/40 uppercase font-semibold">Opacity</Label>
                                <div className="flex items-center gap-2">
                                  <input
                                    type="range"
                                    min="0.1"
                                    max="1"
                                    step="0.1"
                                    value={config.buildingOpacity ?? 0.6}
                                    onChange={(e) => setConfig((p) => ({ ...p, buildingOpacity: parseFloat(e.target.value) }))}
                                    className="flex-1 accent-indigo-500 bg-white/10 h-1 rounded-lg cursor-pointer"
                                  />
                                  <span className="text-[9px] font-mono text-white/30">{config.buildingOpacity ?? 0.6}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Advanced Settings Collapsible */}
                      <details className="group pt-2 border-t border-white/[0.03]">
                        <summary className="flex items-center justify-between text-[10px] text-white/40 font-semibold cursor-pointer uppercase tracking-widest hover:text-white/60 select-none py-1">
                          Advanced Overrides (CSS / JS)
                          <ChevronRight className="w-3.5 h-3.5 group-open:rotate-90 transition-transform" />
                        </summary>
                        <div className="pt-2.5 space-y-2">
                          <Label className="text-[8px] text-white/30 uppercase font-bold tracking-wider block">Custom JavaScript Code</Label>
                          <textarea
                            value={config.advancedCustomJs || ""}
                            onChange={(e) => setConfig((p) => ({ ...p, advancedCustomJs: e.target.value }))}
                            placeholder="// custom logic with map context e.g.&#13;map.setPaintProperty('building', 'fill-color', '#ff0000');"
                            className="w-full h-24 bg-black/40 border border-white/[0.08] rounded-lg p-2.5 text-[10px] font-mono text-indigo-200 placeholder-white/20 outline-none focus:border-indigo-500/30 transition-all resize-y"
                          />
                        </div>
                      </details>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {ACTIVE_THEME_GROUPS.map((group) => (
                        <div key={group.group}>
                          <div className="flex items-center gap-2 mb-1.5">
                            <span className="text-[10px] font-bold text-white/50">{group.group}</span>
                            <span className="text-[9px] text-white/25">— {group.desc}</span>
                          </div>
                          <div className="space-y-1">
                            {group.themes.map((t) => (
                              <button
                                key={t.id}
                                onClick={() => {
                                  if (t.config) {
                                    setConfig((p) => ({
                                      ...p,
                                      theme: t.id,
                                      ...t.config,
                                    }));
                                  } else {
                                    setConfig((p) => ({
                                      ...p,
                                      theme: t.id,
                                      useCustomStyles: false,
                                    }));
                                  }
                                }}
                                className={`w-full flex items-center justify-between p-2 rounded-lg border transition-all text-left ${
                                  config.theme === t.id
                                    ? "bg-indigo-500/10 border-indigo-500/40"
                                    : "bg-white/[0.015] border-white/[0.05] hover:bg-white/[0.04] hover:border-white/[0.09]"
                                }`}
                              >
                                <div>
                                  <p className={`text-[11px] font-medium ${config.theme === t.id ? "text-white" : "text-white/65"}`}>{t.label}</p>
                                  <p className="text-[9px] text-white/30 leading-tight">{t.desc}</p>
                                </div>
                                {config.theme === t.id && <Check className="w-3 h-3 text-indigo-400 shrink-0" />}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <p className="text-[10px] font-semibold text-white/35 uppercase tracking-widest mb-2">Layout</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {LAYOUTS.map((l) => (
                      <button
                        key={l.id}
                        onClick={() => setConfig((p) => ({ ...p, layout: l.id }))}
                        className={`p-2.5 rounded-lg border text-left transition-all ${
                          config.layout === l.id
                            ? "bg-indigo-500/10 border-indigo-500/40"
                            : "bg-white/[0.02] border-white/[0.06] hover:bg-white/[0.04] hover:border-white/[0.1]"
                        }`}
                      >
                        <p className={`text-[11px] font-medium ${config.layout === l.id ? "text-white" : "text-white/60"}`}>{l.label}</p>
                        <p className="text-[9px] text-white/30">{l.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TEXT TAB */}
            {activeTab === "text" && (
              <div className="space-y-5 anim-up">
                <div className="space-y-3">
                  <div>
                    <Label className="text-[10px] font-semibold text-white/35 uppercase tracking-widest block mb-1.5">City / Title</Label>
                    <Input
                      value={config.title}
                      onChange={(e) => setConfig((p) => ({ ...p, title: e.target.value.toUpperCase() }))}
                      className="bg-white/[0.04] border-white/[0.08] text-white placeholder-white/25 uppercase tracking-widest"
                    />
                  </div>
                  <div>
                    <Label className="text-[10px] font-semibold text-white/35 uppercase tracking-widest block mb-1.5">Country / Subtitle</Label>
                    <Input
                      value={config.subtitle}
                      onChange={(e) => setConfig((p) => ({ ...p, subtitle: e.target.value.toUpperCase() }))}
                      className="bg-white/[0.04] border-white/[0.08] text-white placeholder-white/25 uppercase tracking-widest"
                    />
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-semibold text-white/35 uppercase tracking-widest mb-2">Font family</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {FONTS.map((f) => (
                      <button
                        key={f.id}
                        onClick={() => setConfig((p) => ({ ...p, font: f.id }))}
                        className={`py-3 rounded-lg border transition-all flex flex-col items-center gap-1 ${
                          config.font === f.id
                            ? "bg-indigo-500/10 border-indigo-500/40"
                            : "bg-white/[0.02] border-white/[0.06] hover:bg-white/[0.04]"
                        }`}
                      >
                        <span
                          className={`text-lg leading-none ${config.font === f.id ? "text-white" : "text-white/50"}`}
                          style={{
                            fontFamily: f.id === "serif" ? "'Cormorant Garamond', serif" : f.id === "mono" ? "'JetBrains Mono', monospace" : "Inter, sans-serif",
                            fontStyle: f.id === "serif" ? "italic" : "normal",
                          }}
                        >
                          {f.sample}
                        </span>
                        <span className="text-[9px] text-white/40">{f.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-semibold text-white/35 uppercase tracking-widest mb-2">Options</p>
                  <button
                    onClick={() => setConfig((p) => ({ ...p, showCoordinates: !p.showCoordinates }))}
                    className={`w-full flex items-center justify-between p-2.5 rounded-lg border transition-all ${
                      config.showCoordinates
                        ? "bg-indigo-500/10 border-indigo-500/40"
                        : "bg-white/[0.02] border-white/[0.06] hover:bg-white/[0.04]"
                    }`}
                  >
                    <span className="text-[12px] text-white/70">Show coordinates</span>
                    <div className={`w-8 h-4 rounded-full transition-all relative ${config.showCoordinates ? "bg-indigo-500" : "bg-white/10"}`}>
                      <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all shadow ${config.showCoordinates ? "left-4.5" : "left-0.5"}`} />
                    </div>
                  </button>
                </div>

                {/* Save design */}
                {token && (
                  <div>
                    <p className="text-[10px] font-semibold text-white/35 uppercase tracking-widest mb-2">Save design</p>
                    <form onSubmit={handleSaveDesign} className="flex gap-2">
                      <Input
                        value={saveDesignName}
                        onChange={(e) => setSaveDesignName(e.target.value)}
                        placeholder="Design name..."
                        className="bg-white/[0.04] border-white/[0.08] text-white placeholder-white/25"
                      />
                      <button
                        type="submit"
                        disabled={saveLoading || !saveDesignName}
                        className="px-3 py-2 rounded-lg bg-white/[0.07] border border-white/[0.1] text-xs text-white/70 hover:text-white hover:bg-white/[0.1] transition-all disabled:opacity-40 shrink-0"
                      >
                        {saveLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Bookmark className="w-3.5 h-3.5" />}
                      </button>
                    </form>

                    {savedDesigns.length > 0 && (
                      <div className="mt-3 space-y-1 max-h-36 overflow-y-auto">
                        {savedDesigns.map((d) => (
                          <div key={d.id} className="flex items-center justify-between px-2.5 py-1.5 rounded-md bg-white/[0.03] border border-white/[0.05] text-xs">
                            <button onClick={() => setConfig(d.map_config)} className="text-white/60 hover:text-white transition-colors truncate flex-1 text-left">
                              {d.name}
                            </button>
                            <button
                              onClick={async () => {
                                await fetch(`http://localhost:8000/api/client/designs/${d.id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
                                fetchSavedDesigns();
                              }}
                              className="ml-2 text-white/20 hover:text-red-400 transition-colors"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* FRAME TAB */}
            {activeTab === "frame" && (
              <div className="space-y-4 anim-up">
                {loadingFrames ? (
                  <div className="flex items-center justify-center py-10">
                    <Loader2 className="w-5 h-5 animate-spin text-white/30" />
                  </div>
                ) : frames.length === 0 ? (
                  <p className="text-xs text-white/30 text-center py-8">No frames configured yet.<br/>Ask an admin to add frame styles.</p>
                ) : (
                  frames.map((frame) => (
                    <div key={frame.id} className="space-y-2">
                      <button
                        onClick={() => { setSelectedFrameId(frame.id); setSelectedMockupId(null); }}
                        className={`w-full flex items-center justify-between p-3 rounded-xl border transition-all ${
                          selectedFrameId === frame.id
                            ? "bg-indigo-500/10 border-indigo-500/40"
                            : "bg-white/[0.02] border-white/[0.06] hover:bg-white/[0.04] hover:border-white/[0.1]"
                        }`}
                      >
                        <div className="text-left">
                          <p className={`text-sm font-medium ${selectedFrameId === frame.id ? "text-white" : "text-white/70"}`}>{frame.name}</p>
                          {frame.price_usd > 0 && <p className="text-[10px] text-white/35">+${frame.price_usd.toFixed(2)}</p>}
                        </div>
                        {selectedFrameId === frame.id && <Check className="w-4 h-4 text-indigo-400 shrink-0" />}
                      </button>

                      {selectedFrameId === frame.id && frame.mockups?.length > 0 && (
                        <div className="pl-2 space-y-1">
                          <p className="text-[10px] font-semibold text-white/35 uppercase tracking-widest">Room scene</p>
                          {frame.mockups.map((m: any) => (
                            <button
                              key={m.id}
                              onClick={() => setSelectedMockupId(m.id)}
                              className={`w-full flex items-center gap-2 p-2 rounded-lg border text-left transition-all text-xs ${
                                selectedMockupId === m.id
                                  ? "bg-indigo-500/10 border-indigo-500/40 text-white"
                                  : "bg-white/[0.02] border-white/[0.05] text-white/50 hover:text-white hover:bg-white/[0.04]"
                              }`}
                            >
                              <ChevronRight className={`w-3 h-3 shrink-0 transition-transform ${selectedMockupId === m.id ? "rotate-90 text-indigo-400" : ""}`} />
                              {m.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {/* ORDER TAB */}
            {activeTab === "order" && (
              <div className="space-y-4 anim-up">
                {/* Order summary */}
                <div className="glass rounded-xl p-4 space-y-3">
                  <p className="text-[10px] font-semibold text-white/35 uppercase tracking-widest">Order summary</p>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-white/50">Map poster (A2)</span>
                      <span className="text-white/80 font-medium">$30.00</span>
                    </div>
                    {activeFrame && (
                      <div className="flex justify-between">
                        <span className="text-white/50">Frame: {activeFrame.name}</span>
                        <span className="text-white/80 font-medium">+${activeFrame.price_usd.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="border-t border-white/[0.07] pt-2 flex justify-between font-semibold">
                      <span className="text-white/70">Total</span>
                      <span className="text-white">${activeFrame ? (30 + activeFrame.price_usd).toFixed(2) : "30.00"}</span>
                    </div>
                  </div>
                </div>

                {!selectedFrameId && (
                  <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-500/8 border border-amber-500/15 text-amber-400 text-xs">
                    <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>Select a frame style from the Frame tab to continue.</span>
                  </div>
                )}

                <div>
                  <Label className="text-[10px] font-semibold text-white/35 uppercase tracking-widest block mb-1.5">Your email</Label>
                  <Input
                    type="email"
                    placeholder="name@example.com"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="bg-white/[0.04] border-white/[0.08] text-white placeholder-white/25"
                  />
                </div>

                <div className="space-y-2">
                  <button
                    onClick={() => handleCheckout(false)}
                    disabled={!selectedFrameId || !customerEmail || checkoutLoading}
                    className="w-full h-11 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-all disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center gap-2 glow"
                  >
                    {checkoutLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <>
                      <ShoppingBag className="w-4 h-4" />
                      Pay with Stripe
                    </>}
                  </button>
                  <button
                    onClick={() => handleCheckout(true)}
                    disabled={!selectedFrameId || !customerEmail || checkoutLoading}
                    className="w-full h-9 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white/50 hover:text-white hover:bg-white/[0.07] text-xs font-medium transition-all disabled:opacity-40 disabled:pointer-events-none"
                  >
                    Bypass Stripe (test mode)
                  </button>
                </div>

                <p className="text-[10px] text-white/25 text-center">Secured checkout via Stripe. Physical print shipped in 5–7 business days.</p>
              </div>
            )}
          </div>
        </aside>

        {/* ── Center: Poster preview ─────────────────────────── */}
        <main className="flex-1 bg-[#0a0a0a] relative overflow-hidden flex flex-col items-center justify-center">
          {/* Subtle gradient blobs */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-1/4 left-1/3 w-96 h-96 bg-indigo-600/[0.04] rounded-full blur-[80px]" />
            <div className="absolute bottom-1/4 right-1/3 w-64 h-64 bg-violet-600/[0.04] rounded-full blur-[60px]" />
          </div>

          <div className="relative flex flex-col items-center justify-center w-full h-full p-8">
            {/* Poster wrapper */}
            <div
              className="relative hover:scale-[1.015] transition-transform duration-500 poster-shadow anim-in"
              style={{
                ...frameStyle,
                background: posterBg,
                display: "flex",
                flexDirection: "column",
                width: "min(360px, 72vw)",
                aspectRatio: "3/4",
                borderRadius: "2px",
              }}
            >
              {/* Map area */}
              <div className={`relative flex-1 overflow-hidden ${
                config.layout === "circle" ? "rounded-full aspect-square mt-[7%] mx-[7%]" : ""
              } ${config.layout === "bordered" ? "m-[6%]" : ""}`}
              style={{ borderRadius: config.layout === "circle" ? "50%" : config.layout === "bordered" ? "0" : "0" }}
              >
                <InteractiveMap
                  lat={config.lat}
                  lng={config.lng}
                  zoom={config.zoom}
                  theme={config.theme}
                  onMapChange={handleMapChange}
                  useCustomStyles={config.useCustomStyles}
                  backgroundColor={config.backgroundColor}
                  waterColor={config.waterColor}
                  parkColor={config.parkColor}
                  roadMinorColor={config.roadMinorColor}
                  roadMinorWidth={config.roadMinorWidth}
                  roadMajorColor={config.roadMajorColor}
                  roadMajorWidth={config.roadMajorWidth}
                  labelColor={config.labelColor}
                  labelHaloColor={config.labelHaloColor}
                  advancedCustomJs={config.advancedCustomJs}
                />

                {config.layout === "bordered" && (
                  <div style={{
                    position: "absolute", inset: "-6%",
                    border: `2px solid ${isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.12)"}`,
                    pointerEvents: "none",
                  }} />
                )}

                {config.layout === "minimal" && (
                  <div style={{
                    position: "absolute", bottom: 0, left: 0, right: 0,
                    background: `linear-gradient(to top, ${isDark ? "rgba(0,0,0,0.92)" : "rgba(255,255,255,0.92)"} 0%, transparent 100%)`,
                    padding: "20px 16px 14px",
                    textAlign: "center",
                    pointerEvents: "none",
                  }}>
                    <p style={{ fontFamily, fontSize: "18px", fontWeight: 700, letterSpacing: "0.18em", color: posterTextColor, textTransform: "uppercase", lineHeight: 1 }}>{config.title}</p>
                    <p style={{ fontFamily, fontSize: "9px", letterSpacing: "0.2em", color: posterSubColor, marginTop: "6px", textTransform: "uppercase" }}>{config.subtitle}</p>
                  </div>
                )}
              </div>

              {/* Bottom text block (classic / circle / bordered) */}
              {(config.layout === "classic" || config.layout === "circle" || config.layout === "bordered") && (
                <div style={{
                  paddingTop: config.layout === "circle" ? "20px" : "16px",
                  paddingBottom: "12px",
                  textAlign: "center",
                  fontFamily,
                  flexShrink: 0,
                }}>
                  <p style={{
                    fontSize: "22px",
                    fontWeight: 800,
                    letterSpacing: "0.22em",
                    color: posterTextColor,
                    textTransform: "uppercase",
                    lineHeight: 1,
                    fontStyle: config.font === "serif" ? "italic" : "normal",
                  }}>
                    {config.title}
                  </p>
                  <p style={{
                    fontSize: "9px",
                    fontWeight: 600,
                    letterSpacing: "0.28em",
                    color: posterSubColor,
                    marginTop: "8px",
                    textTransform: "uppercase",
                  }}>
                    {config.subtitle}
                  </p>
                  {config.showCoordinates && (
                    <p style={{
                      fontSize: "7px",
                      fontFamily: "'JetBrains Mono', monospace",
                      letterSpacing: "0.08em",
                      color: posterSubColor,
                      opacity: 0.65,
                      marginTop: "6px",
                    }}>
                      {latLngToDMS(config.lat, config.lng)}
                    </p>
                  )}
                </div>
              )}
            </div>

            <p className="mt-4 text-[10px] text-white/25 font-medium">Drag to pan · Scroll to zoom</p>
          </div>
        </main>

        {/* ── Right: Mockup room preview ──────────────────────── */}
        <aside className="w-[320px] shrink-0 flex flex-col border-l border-white/[0.06] bg-[#0c0c0c] overflow-hidden">
          <div className="px-4 py-3 border-b border-white/[0.06] flex items-center justify-between">
            <p className="text-[11px] font-semibold text-white/50">Room preview</p>
            {activeMockup && <span className="text-[10px] text-white/30">{activeMockup.name}</span>}
          </div>
          <div className="flex-1 overflow-hidden">
            <MockupPreview config={config} mockupId={selectedMockupId} mockupName={activeMockup?.name || null} />
          </div>
        </aside>
      </div>
    </div>
  );
}
