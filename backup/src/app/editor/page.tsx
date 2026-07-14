"use client";

import { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { useAuth } from "@/lib/auth-context";
import LocationSearch from "@/components/LocationSearch";
import MockupPreview from "@/components/MockupPreview";
import { MapConfig, latLngToDMS, BASEMAP_URLS } from "@/lib/map-utils";
import { 
  Loader2, LogIn, LogOut, Settings2, ChevronRight, Map, Palette, 
  Type, ShoppingBag, Bookmark, LayoutGrid, Star, Check, Info, X, 
  Eye, EyeOff, Layout, Layers, Sliders, ChevronDown
} from "lucide-react";
import Link from "next/link";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const InteractiveMap = dynamic(() => import("@/components/InteractiveMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-[#0d0d0f] flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
        <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold">Booting Map Engine...</span>
      </div>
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

const LAYOUTS = [
  { id: "classic", label: "Classic Portrait", desc: "Traditional bottom title frame" },
  { id: "minimal", label: "Modern Minimal", desc: "Title overlaid on bottom edge" },
  { id: "circle", label: "Circular crop", desc: "Map cropped to center circle" },
  { id: "bordered", label: "Inner Bordered", desc: "Detailed inner structural margin" },
];

const FONTS = [
  { id: "sans", label: "Modern Sans", sample: "Aa" },
  { id: "serif", label: "Editorial Serif", sample: "Aa" },
  { id: "mono", label: "Precision Mono", sample: "Aa" },
];

type Tab = "location" | "style" | "text" | "frame" | "order";
type PreviewMode = "poster" | "mockup";

export default function Home() {
  const { user, token, logout } = useAuth();
  
  const [activeTab, setActiveTab] = useState<Tab>("location");
  const [previewMode, setPreviewMode] = useState<PreviewMode>("poster");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [customStyleExpanded, setCustomStyleExpanded] = useState(false);

  const [themes, setThemes] = useState<any[]>([]);
  const [loadingThemes, setLoadingThemes] = useState(true);

  // Group themes by database 'group'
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
        swatchColors: t.swatchColors || (t.swatch_colors ? t.swatch_colors.split(",") : []),
      })),
    };
  }).filter((g) => g.themes.length > 0);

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
  const [saveDesignName, setSaveDesignName] = useState("");
  const [saveLoading, setSaveLoading] = useState(false);
  const [savedDesigns, setSavedDesigns] = useState<any[]>([]);

  useEffect(() => { 
    fetchFrames(); 
    fetchThemes(); 
  }, []);

  useEffect(() => {
    if (token) { 
      fetchSavedDesigns(); 
      if (user) setCustomerEmail(user.email); 
    } else {
      setSavedDesigns([]); 
    }
  }, [token, user]);

  const fetchThemes = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/client/themes");
      if (res.ok) {
        const data = await res.json();
        setThemes(data);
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
    } catch (err) { 
      console.error(err); 
    } finally { 
      setLoadingFrames(false); 
    }
  };

  const fetchSavedDesigns = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/client/designs", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setSavedDesigns(await res.json());
    } catch (err) { 
      console.error(err); 
    }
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
      if (res.ok) { 
        setSaveDesignName(""); 
        fetchSavedDesigns(); 
      }
    } catch (err) { 
      console.error(err); 
    } finally { 
      setSaveLoading(false); 
    }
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
    } catch (err) { 
      console.error(err); 
      alert("Checkout failed. Check server console."); 
    } finally { 
      setCheckoutLoading(false); 
    }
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

  const isDark = ["dark_matter", "dark_matter_nl", "alidade_smooth_dark", "dark_gray", "obsidian", "urban_dark", "terminal", "ashen-path", "monolith"].includes(config.theme);
  const posterBg = isDark ? "#080808" : "#ffffff";
  const posterTextColor = isDark ? "#ffffff" : "#111111";
  const posterSubColor = isDark ? "#888888" : "#555555";

  let fontFamily = "'Inter', sans-serif";
  if (config.font === "serif") fontFamily = "'Cormorant Garamond', Georgia, serif";
  if (config.font === "mono") fontFamily = "'JetBrains Mono', monospace";

  // Frame preview border CSS
  let frameStyle: React.CSSProperties = { border: "10px solid #1c1c1f" };
  if (activeFrame) {
    const n = activeFrame.name.toLowerCase();
    if (n.includes("oak")) frameStyle = { border: "14px solid #b48559", boxShadow: "inset 0 0 10px rgba(0,0,0,0.3)" };
    else if (n.includes("black")) frameStyle = { border: "14px solid #141416", boxShadow: "inset 0 0 10px rgba(255,255,255,0.02)" };
    else if (n.includes("canvas")) frameStyle = { border: "4px solid #2e2e30" };
    else frameStyle = { border: "1px solid rgba(255,255,255,0.08)" };
  }

  const TABS: { id: Tab; icon: any; label: string }[] = [
    { id: "location", icon: Map, label: "Location" },
    { id: "style", icon: Palette, label: "Aesthetics" },
    { id: "text", icon: Type, label: "Text" },
    { id: "frame", icon: LayoutGrid, label: "Framing" },
    { id: "order", icon: ShoppingBag, label: "Checkout" },
  ];

  return (
    <div className="h-screen bg-[#09090b] text-zinc-100 flex flex-col overflow-hidden font-sans antialiased">
      {/* ── Navbar ────────────────────────────────────────── */}
      <header className="shrink-0 h-16 flex items-center justify-between px-6 bg-[#0c0c0e]/80 border-b border-white/[0.04] z-30 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <Link href="/" className="w-9 h-9 rounded-xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center shadow-lg shadow-indigo-500/5 hover:scale-[1.03] transition-transform">
            <Star className="w-4 h-4 text-indigo-400 fill-indigo-400/15" />
          </Link>
          <div className="flex flex-col">
            <Link href="/" className="font-display font-extrabold text-sm tracking-wide text-white uppercase hover:text-indigo-400 transition-colors">TerraInk</Link>
            <span className="text-zinc-500 text-[9px] uppercase tracking-widest font-semibold">Custom Cartography</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Zen Toggle Button */}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 rounded-xl bg-white/[0.02] border border-white/[0.05] hover:bg-white/[0.06] text-zinc-400 hover:text-white transition-all text-xs flex items-center gap-1.5 font-medium shrink-0"
            title="Toggle Zen Mode"
          >
            {sidebarOpen ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{sidebarOpen ? "Hide Controls" : "Show Controls"}</span>
          </button>

          {user?.isAdmin && (
            <Link href="/admin" className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold transition-all flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-500/5 border border-indigo-500/10 hover:bg-indigo-500/10">
              <Settings2 className="w-3.5 h-3.5 text-indigo-400" />
              Admin
            </Link>
          )}

          {user ? (
            <div className="flex items-center gap-2.5 bg-white/[0.02] border border-white/[0.05] pl-3 pr-1.5 py-1.5 rounded-xl">
              <span className="text-xs text-zinc-400 font-medium hidden sm:block">{user.email}</span>
              <button
                onClick={logout}
                className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-red-400 px-2.5 py-1 rounded-lg hover:bg-red-500/10 transition-all font-semibold"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            </div>
          ) : (
            <Link
              href="/auth"
              className="flex items-center gap-1.5 text-xs font-bold bg-zinc-100 hover:bg-white text-black px-4.5 py-2 rounded-xl active:scale-[0.98] transition-all shadow-md shadow-white/5"
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign in
            </Link>
          )}
        </div>
      </header>

      {/* ── Main Workspace ─────────────────────────────────── */}
      <div className="flex-1 flex overflow-hidden relative">

        {/* ── Left Sidebar (Controls) ───────────────────────── */}
        <aside 
          className={`glass-panel w-[380px] shrink-0 flex flex-col overflow-hidden z-20 absolute md:relative top-0 bottom-0 left-0 transition-transform duration-500 ease-out border-r border-white/[0.05] ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full md:-ml-[380px]"
          }`}
        >
          {/* Custom sliding tab bar */}
          <div className="flex border-b border-white/[0.05] p-2 gap-1.5 bg-[#0b0b0d]/50">
            {TABS.map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex-1 flex flex-col items-center gap-1 py-2.5 rounded-xl text-[10px] uppercase tracking-wider font-bold transition-all relative ${
                  activeTab === id
                    ? "bg-indigo-600/10 text-indigo-400 border border-indigo-500/25 shadow-inner"
                    : "text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.02]"
                }`}
              >
                <Icon className={`w-4 h-4 ${activeTab === id ? "text-indigo-400" : "text-zinc-500"}`} />
                <span>{label}</span>
                {activeTab === id && (
                  <span className="absolute bottom-1 w-1.5 h-1.5 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.8)]" />
                )}
              </button>
            ))}
          </div>

          {/* Tab content panel */}
          <div className="flex-1 overflow-y-auto p-5 space-y-6 scrollbar-thin">

            {/* LOCATION TAB */}
            {activeTab === "location" && (
              <div className="space-y-6 anim-up">
                <div className="space-y-2">
                  <h3 className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest font-display">Search Location</h3>
                  <LocationSearch onSelectLocation={handleSelectLocation} />
                </div>

                <div className="space-y-2.5">
                  <h3 className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest font-display">Quick Picks</h3>
                  <div className="grid grid-cols-2 gap-2">
                    {CITY_PRESETS.map((city) => {
                      const isActive = config.title === city.name.toUpperCase();
                      return (
                        <button
                          key={city.name}
                          onClick={() => setConfig((p) => ({
                            ...p,
                            lat: city.lat, lng: city.lng, zoom: city.zoom,
                            title: city.name.toUpperCase(),
                            subtitle: city.country.toUpperCase(),
                          }))}
                          className={`text-left p-3.5 rounded-2xl border transition-all active:scale-[0.97] group overflow-hidden ${
                            isActive
                              ? "bg-indigo-600/10 border-indigo-500/30 text-indigo-400 shadow-md"
                              : "bg-[#111114] border-white/[0.04] hover:bg-white/[0.02] hover:border-white/[0.12] text-zinc-400"
                          }`}
                        >
                          <p className={`text-xs font-bold transition-colors ${isActive ? "text-indigo-400" : "text-zinc-300 group-hover:text-white"}`}>{city.name}</p>
                          <p className="text-[9px] font-medium opacity-45 mt-0.5 uppercase tracking-wider">{city.country}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-[#111114] border border-white/[0.04] rounded-2xl p-4.5">
                  <h3 className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest font-display mb-3">Coordinates</h3>
                  <div className="font-mono text-[11px] text-zinc-400 space-y-2.5">
                    <div className="flex justify-between border-b border-white/[0.02] pb-2">
                      <span className="text-zinc-500">Latitude</span>
                      <span className="font-semibold text-zinc-300">{config.lat.toFixed(5)}</span>
                    </div>
                    <div className="flex justify-between border-b border-white/[0.02] pb-2">
                      <span className="text-zinc-500">Longitude</span>
                      <span className="font-semibold text-zinc-300">{config.lng.toFixed(5)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Zoom Depth</span>
                      <span className="font-semibold text-zinc-300">{config.zoom}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STYLE TAB */}
            {activeTab === "style" && (
              <div className="space-y-6 anim-up">
                <div>
                  <h3 className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest font-display mb-3">Map Themes</h3>
                  <div className="space-y-4">
                    {ACTIVE_THEME_GROUPS.map((group) => (
                      <div key={group.group} className="space-y-2">
                        <div className="flex items-center justify-between border-b border-white/[0.02] pb-1.5">
                          <span className="text-[9px] font-bold text-zinc-500 tracking-wider uppercase font-display">{group.group}</span>
                          <span className="text-[9px] text-zinc-600 font-medium">{group.desc}</span>
                        </div>
                        <div className="grid grid-cols-1 gap-1.5">
                          {group.themes.map((t) => {
                            const isActive = config.theme === t.id && !config.useCustomStyles;
                            const colors = t.swatchColors || ["#f8fafc", "#cbdbe5", "#e9ac63"];
                            return (
                              <button
                                key={t.id}
                                onClick={() => {
                                  if (t.config) {
                                    setConfig((p) => ({
                                      ...p,
                                      theme: t.id,
                                      useCustomStyles: false,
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
                                className={`w-full flex items-center justify-between p-3.5 rounded-2xl border transition-all text-left relative active:scale-[0.98] group overflow-hidden ${
                                  isActive
                                    ? "bg-indigo-600/10 border-indigo-500/30 shadow-md"
                                    : "bg-[#111114] border-white/[0.04] hover:bg-white/[0.02] hover:border-white/[0.1]"
                                }`}
                              >
                                <div>
                                  <p className={`text-xs font-bold transition-colors ${isActive ? "text-white" : "text-zinc-300 group-hover:text-white"}`}>{t.label}</p>
                                  <p className="text-[9px] text-zinc-500 leading-normal mt-0.5">{t.desc}</p>
                                  
                                  {/* Swatch indicators */}
                                  <div className="flex items-center gap-1.5 mt-2">
                                    {colors.slice(0, 3).map((color: string, idx: number) => (
                                      <span
                                        key={idx}
                                        className="w-2.5 h-2.5 rounded-full border border-black/20 shrink-0"
                                        style={{ backgroundColor: color }}
                                      />
                                    ))}
                                  </div>
                                </div>
                                {isActive && <Check className="w-4 h-4 text-indigo-400 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Custom Palette Toggle Accordion */}
                <div className="border border-white/[0.05] rounded-2xl overflow-hidden bg-[#111114]">
                  <button
                    onClick={() => {
                      setCustomStyleExpanded(!customStyleExpanded);
                      setConfig((p) => ({ ...p, useCustomStyles: true }));
                    }}
                    className="w-full flex items-center justify-between px-4 py-3 text-left transition-colors hover:bg-white/[0.02]"
                  >
                    <div className="flex items-center gap-2">
                      <Sliders className="w-3.5 h-3.5 text-indigo-400" />
                      <span className="text-xs font-bold text-zinc-200">Custom Color Palette</span>
                    </div>
                    <ChevronDown className={`w-4 h-4 text-zinc-400 transition-transform ${customStyleExpanded ? "rotate-180" : ""}`} />
                  </button>

                  {customStyleExpanded && (
                    <div className="px-4 pb-4.5 pt-2 border-t border-white/[0.03] space-y-4 text-xs font-medium text-zinc-400 anim-in">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label className="text-[10px] text-zinc-500 block mb-1">Land / Background</Label>
                          <div className="flex items-center gap-2">
                            <input 
                              type="color" 
                              value={config.backgroundColor}
                              onChange={(e) => setConfig((p) => ({ ...p, backgroundColor: e.target.value, useCustomStyles: true }))}
                              className="w-8 h-8 rounded-lg overflow-hidden border-0 cursor-pointer bg-transparent"
                            />
                            <span className="text-[11px] font-mono font-semibold uppercase">{config.backgroundColor}</span>
                          </div>
                        </div>
                        <div>
                          <Label className="text-[10px] text-zinc-500 block mb-1">Water Body</Label>
                          <div className="flex items-center gap-2">
                            <input 
                              type="color" 
                              value={config.waterColor}
                              onChange={(e) => setConfig((p) => ({ ...p, waterColor: e.target.value, useCustomStyles: true }))}
                              className="w-8 h-8 rounded-lg overflow-hidden border-0 cursor-pointer bg-transparent"
                            />
                            <span className="text-[11px] font-mono font-semibold uppercase">{config.waterColor}</span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label className="text-[10px] text-zinc-500 block mb-1">Parks / Greenery</Label>
                          <div className="flex items-center gap-2">
                            <input 
                              type="color" 
                              value={config.parkColor}
                              onChange={(e) => setConfig((p) => ({ ...p, parkColor: e.target.value, useCustomStyles: true }))}
                              className="w-8 h-8 rounded-lg overflow-hidden border-0 cursor-pointer bg-transparent"
                            />
                            <span className="text-[11px] font-mono font-semibold uppercase">{config.parkColor}</span>
                          </div>
                        </div>
                        <div>
                          <Label className="text-[10px] text-zinc-500 block mb-1">Building Fill</Label>
                          <div className="flex items-center gap-2">
                            <input 
                              type="color" 
                              value={config.buildingColor}
                              onChange={(e) => setConfig((p) => ({ ...p, buildingColor: e.target.value, useCustomStyles: true }))}
                              className="w-8 h-8 rounded-lg overflow-hidden border-0 cursor-pointer bg-transparent"
                            />
                            <span className="text-[11px] font-mono font-semibold uppercase">{config.buildingColor}</span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label className="text-[10px] text-zinc-500 block mb-1">Major Roads</Label>
                          <div className="flex items-center gap-2">
                            <input 
                              type="color" 
                              value={config.roadMajorColor}
                              onChange={(e) => setConfig((p) => ({ ...p, roadMajorColor: e.target.value, useCustomStyles: true }))}
                              className="w-8 h-8 rounded-lg overflow-hidden border-0 cursor-pointer bg-transparent"
                            />
                            <span className="text-[11px] font-mono font-semibold uppercase">{config.roadMajorColor}</span>
                          </div>
                        </div>
                        <div>
                          <Label className="text-[10px] text-zinc-500 block mb-1">Minor Roads</Label>
                          <div className="flex items-center gap-2">
                            <input 
                              type="color" 
                              value={config.roadMinorColor}
                              onChange={(e) => setConfig((p) => ({ ...p, roadMinorColor: e.target.value, useCustomStyles: true }))}
                              className="w-8 h-8 rounded-lg overflow-hidden border-0 cursor-pointer bg-transparent"
                            />
                            <span className="text-[11px] font-mono font-semibold uppercase">{config.roadMinorColor}</span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label className="text-[10px] text-zinc-500 block mb-1">Labels Color</Label>
                          <div className="flex items-center gap-2">
                            <input 
                              type="color" 
                              value={config.labelColor}
                              onChange={(e) => setConfig((p) => ({ ...p, labelColor: e.target.value, useCustomStyles: true }))}
                              className="w-8 h-8 rounded-lg overflow-hidden border-0 cursor-pointer bg-transparent"
                            />
                            <span className="text-[11px] font-mono font-semibold uppercase">{config.labelColor}</span>
                          </div>
                        </div>
                        <div>
                          <Label className="text-[10px] text-zinc-500 block mb-1">Labels Halo</Label>
                          <div className="flex items-center gap-2">
                            <input 
                              type="color" 
                              value={config.labelHaloColor}
                              onChange={(e) => setConfig((p) => ({ ...p, labelHaloColor: e.target.value, useCustomStyles: true }))}
                              className="w-8 h-8 rounded-lg overflow-hidden border-0 cursor-pointer bg-transparent"
                            />
                            <span className="text-[11px] font-mono font-semibold uppercase">{config.labelHaloColor}</span>
                          </div>
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-white/[0.03] space-y-2">
                        <div className="flex items-center justify-between">
                          <span>Extrude 3D Buildings</span>
                          <button
                            type="button"
                            onClick={() => setConfig((p) => ({ ...p, extrudeBuildings: !p.extrudeBuildings, useCustomStyles: true }))}
                            className={`w-8 h-4 rounded-full transition-all relative ${config.extrudeBuildings ? "bg-indigo-500" : "bg-white/10"}`}
                          >
                            <span className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all ${config.extrudeBuildings ? "left-4.5" : "left-0.5"}`} />
                          </button>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Show Roads Cap</span>
                          <select 
                            value={config.roadCap}
                            onChange={(e) => setConfig((p) => ({ ...p, roadCap: e.target.value as any, useCustomStyles: true }))}
                            className="bg-zinc-800 border-0 outline-none text-zinc-300 rounded px-1.5 py-0.5"
                          >
                            <option value="round">Round</option>
                            <option value="square">Square</option>
                            <option value="butt">Butt</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Layout Type Block */}
                <div>
                  <h3 className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest font-display mb-3">Layout Presets</h3>
                  <div className="grid grid-cols-2 gap-2.5">
                    {LAYOUTS.map((l) => {
                      const isActive = config.layout === l.id;
                      return (
                        <button
                          key={l.id}
                          onClick={() => setConfig((p) => ({ ...p, layout: l.id }))}
                          className={`p-3 rounded-2xl border text-left transition-all relative group overflow-hidden active:scale-[0.98] ${
                            isActive
                              ? "bg-indigo-600/10 border-indigo-500/30 text-white shadow-md"
                              : "bg-[#111114] border-white/[0.04] hover:bg-white/[0.02] hover:border-white/[0.1]"
                          }`}
                        >
                          <div className="w-full h-14 bg-black/30 border border-white/[0.05] rounded-xl mb-2 flex items-center justify-center relative overflow-hidden transition-colors">
                            {l.id === "classic" && (
                              <div className="w-7 h-9 border border-white/20 flex flex-col justify-between p-1 bg-[#1a1a1f]">
                                <div className="w-full h-5.5 bg-white/10 rounded-sm" />
                                <div className="w-2/3 h-1 bg-white/25 rounded-sm" />
                              </div>
                            )}
                            {l.id === "minimal" && (
                              <div className="w-7 h-9 border border-white/20 relative bg-[#1a1a1f]">
                                <div className="absolute inset-x-0 bottom-0 h-3 bg-gradient-to-t from-black/90 to-transparent p-0.5 flex flex-col justify-end">
                                  <div className="w-1/2 h-0.5 bg-white/30 rounded-sm" />
                                </div>
                              </div>
                            )}
                            {l.id === "circle" && (
                              <div className="w-7 h-9 border border-white/20 flex flex-col items-center justify-center bg-[#1a1a1f]">
                                <div className="w-5.5 h-5.5 rounded-full border border-white/20 bg-white/15" />
                                <div className="w-1/2 h-0.5 bg-white/25 rounded-sm mt-1" />
                              </div>
                            )}
                            {l.id === "bordered" && (
                              <div className="w-7 h-9 border border-white/20 flex items-center justify-center p-1 bg-[#1a1a1f]">
                                <div className="w-full h-full border border-dashed border-white/20 bg-white/15" />
                              </div>
                            )}
                          </div>
                          <p className={`text-[11px] font-bold ${isActive ? "text-white" : "text-zinc-300"}`}>{l.label}</p>
                          <p className="text-[9px] text-zinc-500 font-semibold leading-snug mt-0.5">{l.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TEXT TAB */}
            {activeTab === "text" && (
              <div className="space-y-6 anim-up">
                <div className="space-y-4">
                  <div>
                    <Label className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest block mb-2 font-display">City / Title</Label>
                    <Input
                      value={config.title}
                      onChange={(e) => setConfig((p) => ({ ...p, title: e.target.value.toUpperCase() }))}
                      className="bg-[#111114] border-white/[0.06] text-white placeholder-zinc-650 uppercase tracking-widest focus:border-indigo-500/50 rounded-2xl h-11 text-xs transition-all font-semibold"
                    />
                  </div>
                  <div>
                    <Label className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest block mb-2 font-display">Country / Subtitle</Label>
                    <Input
                      value={config.subtitle}
                      onChange={(e) => setConfig((p) => ({ ...p, subtitle: e.target.value.toUpperCase() }))}
                      className="bg-[#111114] border-white/[0.06] text-white placeholder-zinc-650 uppercase tracking-widest focus:border-indigo-500/50 rounded-2xl h-11 text-xs transition-all font-semibold"
                    />
                  </div>
                </div>

                <div>
                  <h3 className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest font-display mb-3">Typography Style</h3>
                  <div className="grid grid-cols-3 gap-2">
                    {FONTS.map((f) => {
                      const isActive = config.font === f.id;
                      return (
                        <button
                          key={f.id}
                          onClick={() => setConfig((p) => ({ ...p, font: f.id }))}
                          className={`py-4 rounded-2xl border transition-all flex flex-col items-center gap-1.5 relative overflow-hidden active:scale-[0.98] ${
                            isActive
                              ? "bg-indigo-600/10 border-indigo-500/30 shadow-md text-indigo-400"
                              : "bg-[#111114] border-white/[0.04] hover:bg-white/[0.02] hover:border-white/[0.1] text-zinc-500"
                          }`}
                        >
                          <span
                            className={`text-xl font-bold leading-none ${isActive ? "text-white" : "text-zinc-400"}`}
                            style={{
                              fontFamily: f.id === "serif" ? "'Cormorant Garamond', serif" : f.id === "mono" ? "'JetBrains Mono', monospace" : "Inter, sans-serif",
                              fontStyle: f.id === "serif" ? "italic" : "normal",
                            }}
                          >
                            {f.sample}
                          </span>
                          <span className="text-[9px] font-bold uppercase tracking-wider">{f.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest font-display">Metadata Displays</h3>
                  <button
                    onClick={() => setConfig((p) => ({ ...p, showCoordinates: !p.showCoordinates }))}
                    className={`w-full flex items-center justify-between p-4 rounded-2xl border transition-all active:scale-[0.98] ${
                      config.showCoordinates
                        ? "bg-indigo-600/10 border-indigo-500/30"
                        : "bg-[#111114] border-white/[0.04]"
                    }`}
                  >
                    <span className="text-xs text-zinc-300 font-semibold">Render GPS Coordinates</span>
                    <div className={`w-8 h-4 rounded-full transition-all relative ${config.showCoordinates ? "bg-indigo-500" : "bg-white/10"}`}>
                      <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all shadow ${config.showCoordinates ? "left-4.5" : "left-0.5"}`} />
                    </div>
                  </button>
                </div>

                {/* Save design to profile */}
                {token && (
                  <div className="pt-4 border-t border-white/[0.03]">
                    <h3 className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest font-display mb-3">Save Design to Cloud</h3>
                    <form onSubmit={handleSaveDesign} className="flex gap-2">
                      <Input
                        value={saveDesignName}
                        onChange={(e) => setSaveDesignName(e.target.value)}
                        placeholder="Name, e.g., Kyoto Map"
                        className="bg-[#111114] border-white/[0.06] text-white placeholder-zinc-650 rounded-2xl h-11 text-xs focus:border-indigo-500/50"
                      />
                      <button
                        type="submit"
                        disabled={saveLoading || !saveDesignName}
                        className="w-11 h-11 rounded-2xl bg-zinc-800 border border-white/[0.04] text-white hover:bg-zinc-750 transition-all disabled:opacity-40 shrink-0 flex items-center justify-center"
                      >
                        {saveLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bookmark className="w-4 h-4 text-indigo-400" />}
                      </button>
                    </form>

                    {savedDesigns.length > 0 && (
                      <div className="mt-3.5 space-y-1.5 max-h-36 overflow-y-auto pr-1">
                        {savedDesigns.map((d) => (
                          <div key={d.id} className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-[#111114] border border-white/[0.03] text-xs">
                            <button onClick={() => setConfig(d.map_config)} className="text-zinc-400 hover:text-white transition-colors truncate flex-1 text-left font-semibold">
                              {d.name}
                            </button>
                            <button
                              onClick={async () => {
                                await fetch(`http://localhost:8000/api/client/designs/${d.id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
                                fetchSavedDesigns();
                              }}
                              className="ml-2 text-zinc-600 hover:text-red-400 transition-colors shrink-0"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* FRAMING TAB */}
            {activeTab === "frame" && (
              <div className="space-y-6 anim-up">
                <div>
                  <h3 className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest font-display mb-3">Frame Materials</h3>
                  {loadingFrames ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="w-6 h-6 animate-spin text-zinc-500" />
                    </div>
                  ) : frames.length === 0 ? (
                    <p className="text-xs text-zinc-500 text-center py-4">No frames configured yet.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {frames.map((frame) => {
                        const isSelected = selectedFrameId === frame.id;
                        const frameNameLower = frame.name.toLowerCase();
                        let swatchColor = "bg-zinc-800";
                        if (frameNameLower.includes("oak")) swatchColor = "bg-[#b48559]";
                        else if (frameNameLower.includes("black")) swatchColor = "bg-[#141416]";
                        else if (frameNameLower.includes("canvas")) swatchColor = "bg-amber-50";

                        return (
                          <div key={frame.id} className="space-y-2">
                            <button
                              onClick={() => { setSelectedFrameId(frame.id); setSelectedMockupId(null); }}
                              className={`w-full flex items-center justify-between p-3.5 rounded-2xl border transition-all active:scale-[0.98] group relative ${
                                isSelected
                                  ? "bg-indigo-600/10 border-indigo-500/30 text-white shadow-md"
                                  : "bg-[#111114] border-white/[0.04] hover:bg-white/[0.02] hover:border-white/[0.1]"
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                <span className={`w-5 h-5 rounded-full border border-black/20 shrink-0 shadow-inner ${swatchColor}`} />
                                <div className="text-left">
                                  <p className={`text-xs font-bold transition-colors ${isSelected ? "text-white" : "text-zinc-350 group-hover:text-white"}`}>{frame.name}</p>
                                  {frame.price_usd > 0 && <p className="text-[9px] text-zinc-500 font-semibold mt-0.5">+${frame.price_usd.toFixed(2)} USD</p>}
                                </div>
                              </div>
                              {isSelected && <Check className="w-4 h-4 text-indigo-400 shrink-0" />}
                            </button>

                            {isSelected && frame.mockups?.length > 0 && (
                              <div className="pl-4 py-2 border-l border-white/[0.04] space-y-2.5 ml-2.5">
                                <p className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest font-display">Mockup Showcase Scene</p>
                                <div className="grid grid-cols-1 gap-1.5">
                                  {frame.mockups.map((m: any) => (
                                    <button
                                      key={m.id}
                                      onClick={() => {
                                        setSelectedMockupId(m.id);
                                        setPreviewMode("mockup");
                                      }}
                                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-left transition-all text-xs font-semibold ${
                                        selectedMockupId === m.id
                                          ? "bg-indigo-600/15 border-indigo-500/30 text-indigo-400"
                                          : "bg-white/[0.01] border-white/[0.03] text-zinc-500 hover:text-zinc-300"
                                      }`}
                                    >
                                      <span className="flex items-center gap-2">
                                        <ChevronRight className={`w-3.5 h-3.5 shrink-0 transition-transform ${selectedMockupId === m.id ? "rotate-90 text-indigo-400" : "text-zinc-600"}`} />
                                        {m.name}
                                      </span>
                                      {selectedMockupId === m.id && <Check className="w-3.5 h-3.5 text-indigo-400 shrink-0" />}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* CHECKOUT TAB */}
            {activeTab === "order" && (
              <div className="space-y-6 anim-up">
                <div className="bg-[#111114] border border-white/[0.04] rounded-2xl p-4.5 space-y-3.5">
                  <h3 className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest font-display">Order details</h3>
                  <div className="space-y-2.5 text-xs font-semibold text-zinc-400">
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Museum Art Poster (A2 size)</span>
                      <span className="text-zinc-300">$30.00</span>
                    </div>
                    {activeFrame && (
                      <div className="flex justify-between">
                        <span className="text-zinc-500">Premium Frame: {activeFrame.name}</span>
                        <span className="text-zinc-300">+${activeFrame.price_usd.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="border-t border-dashed border-white/[0.08] pt-3 flex justify-between font-extrabold text-sm">
                      <span className="text-zinc-350">Total USD</span>
                      <span className="text-indigo-400">${activeFrame ? (30 + activeFrame.price_usd).toFixed(2) : "30.00"}</span>
                    </div>
                  </div>
                </div>

                {!selectedFrameId && (
                  <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-500/5 border border-amber-500/10 text-amber-400 text-xs font-medium">
                    <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                    <span>Choose a frame design in the Framing tab to complete order billing.</span>
                  </div>
                )}

                <div className="space-y-2">
                  <Label className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest block font-display">Delivery Address Email</Label>
                  <Input
                    type="email"
                    placeholder="e.g., name@example.com"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="bg-[#111114] border-white/[0.06] text-white placeholder-zinc-650 rounded-2xl h-11 text-xs focus:border-indigo-500/50"
                  />
                </div>

                <div className="space-y-3 pt-2">
                  <button
                    onClick={() => handleCheckout(false)}
                    disabled={!selectedFrameId || !customerEmail || checkoutLoading}
                    className="w-full h-12 rounded-2xl bg-indigo-600 hover:bg-indigo-500 active:scale-[0.98] text-white text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/10 glow-btn"
                  >
                    {checkoutLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <>
                      <ShoppingBag className="w-4 h-4" />
                      Pay Securely with Stripe
                    </>}
                  </button>
                  
                  <button
                    onClick={() => handleCheckout(true)}
                    disabled={!selectedFrameId || !customerEmail || checkoutLoading}
                    className="w-full text-center text-[10px] text-zinc-500 hover:text-zinc-300 transition-colors uppercase tracking-wider font-semibold py-1 hover:underline"
                  >
                    Bypass Card Payment (Stripe test mode)
                  </button>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* ── Center/Right Preview Space ────────────────────── */}
        <main className="flex-1 bg-[#060608] relative overflow-hidden flex flex-col">
          {/* Header Switch Controls */}
          <div className="shrink-0 h-16 border-b border-white/[0.03] bg-[#0c0c0e]/40 px-6 flex items-center justify-between z-10">
            <div className="flex gap-1.5 p-1 rounded-xl bg-white/[0.02] border border-white/[0.05]">
              <button
                onClick={() => setPreviewMode("poster")}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                  previewMode === "poster"
                    ? "bg-white/[0.06] text-white shadow-sm"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                Poster view
              </button>
              <button
                onClick={() => setPreviewMode("mockup")}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 ${
                  previewMode === "mockup"
                    ? "bg-white/[0.06] text-white shadow-sm"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                Room Showcase
              </button>
            </div>
            
            <p className="text-[10px] text-zinc-500 font-semibold tracking-widest uppercase font-mono hidden sm:block">
              {previewMode === "poster" ? "Direct Canvas Editor" : "Mockup Room warp environment"}
            </p>
          </div>

          <div className="flex-1 relative flex items-center justify-center p-8 overflow-y-auto">
            {/* Background design elements */}
            <div className="absolute inset-0 pointer-events-none opacity-30 bg-[linear-gradient(to_right,#111_1px,transparent_1px),linear-gradient(to_bottom,#111_1px,transparent_1px)] bg-[size:32px_32px]" />
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-indigo-600/[0.02] rounded-full blur-[120px]" />
              <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-violet-600/[0.02] rounded-full blur-[120px]" />
            </div>

            {previewMode === "poster" ? (
              <div className="flex flex-col items-center justify-center w-full h-full anim-in">
                {/* Visual poster structure */}
                <div
                  className="relative hover:scale-[1.005] transition-transform duration-500 poster-shadow rounded bg-[#fcfcfb]"
                  style={{
                    ...frameStyle,
                    background: posterBg,
                    display: "flex",
                    flexDirection: "column",
                    width: "min(400px, 80vw)",
                    aspectRatio: "3/4",
                  }}
                >
                  {/* Map container window */}
                  <div className={`relative flex-1 overflow-hidden ${
                    config.layout === "circle" ? "rounded-full aspect-square mt-[8%] mx-[8%]" : ""
                  } ${config.layout === "bordered" ? "m-[6%]" : ""}`}
                  style={{ borderRadius: config.layout === "circle" ? "50%" : "0" }}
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
                      showLabels={config.showLabels}
                      labelFont={config.labelFont}
                      showParks={config.showParks}
                      showBuildings={config.showBuildings}
                      buildingColor={config.buildingColor}
                      buildingOpacity={config.buildingOpacity}
                      extrudeBuildings={config.extrudeBuildings}
                      roadCap={config.roadCap}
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
                        padding: "24px 20px 18px",
                        textAlign: "center",
                        pointerEvents: "none",
                      }}>
                        <p style={{ fontFamily, fontSize: "19px", fontWeight: 700, letterSpacing: "0.18em", color: posterTextColor, textTransform: "uppercase", lineHeight: 1 }}>{config.title}</p>
                        <p style={{ fontFamily, fontSize: "9px", letterSpacing: "0.2em", color: posterSubColor, marginTop: "8px", textTransform: "uppercase" }}>{config.subtitle}</p>
                      </div>
                    )}
                  </div>

                  {/* Bottom title elements block */}
                  {(config.layout === "classic" || config.layout === "circle" || config.layout === "bordered") && (
                    <div style={{
                      paddingTop: config.layout === "circle" ? "24px" : "18px",
                      paddingBottom: "14px",
                      textAlign: "center",
                      fontFamily,
                      flexShrink: 0,
                    }}>
                      <p style={{
                        fontSize: "23px",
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
                        fontSize: "9.5px",
                        fontWeight: 600,
                        letterSpacing: "0.28em",
                        color: posterSubColor,
                        marginTop: "9px",
                        textTransform: "uppercase",
                      }}>
                        {config.subtitle}
                      </p>
                      {config.showCoordinates && (
                        <p style={{
                          fontSize: "7.5px",
                          fontFamily: "'JetBrains Mono', monospace",
                          letterSpacing: "0.08em",
                          color: posterSubColor,
                          opacity: 0.6,
                          marginTop: "7px",
                        }}>
                          {latLngToDMS(config.lat, config.lng)}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <p className="mt-5 text-[9px] text-zinc-500 font-bold tracking-widest uppercase font-mono">Drag map to pan · Scroll to zoom</p>
              </div>
            ) : (
              <div className="w-full h-full max-w-2xl max-h-[500px] border border-white/[0.05] rounded-3xl overflow-hidden shadow-2xl bg-[#09090b] anim-in">
                <MockupPreview config={config} mockupId={selectedMockupId} mockupName={activeMockup?.name || null} />
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
