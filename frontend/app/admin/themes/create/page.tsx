"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Loader2, ArrowLeft, Save, Sliders, Palette, Compass, Eye, MapPin, Check, Info, FileText, CheckCircle
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import dynamic from "next/dynamic";

const InteractiveMap = dynamic(() => import("@/components/InteractiveMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-[#0d0d0f] flex items-center justify-center">
      <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
    </div>
  ),
});

interface ColorPickerProps {
  label: string;
  value: string;
  onChange: (val: string) => void;
  disabled?: boolean;
}

function ColorPickerInput({ label, value, onChange, disabled }: ColorPickerProps) {
  const displayVal = value.startsWith('#') ? value : `#${value}`;

  const handleTextChange = (txt: string) => {
    let formatted = txt.trim();
    if (formatted.length === 0) {
      onChange('');
      return;
    }
    if (!formatted.startsWith('#')) {
      formatted = `#${formatted}`;
    }
    if (/^#[0-9A-F]{0,6}$/i.test(formatted)) {
      onChange(formatted);
    }
  };

  return (
    <div className="flex flex-col gap-1 w-full bg-[#141416] border border-zinc-800 p-2 rounded-xl items-center">
      <span className="text-[10px] text-zinc-500 font-semibold text-center">{label}</span>
      <div className="flex items-center gap-1.5 justify-center mt-0.5">
        <div className="relative w-8 h-8 rounded-lg overflow-hidden border border-zinc-800 shrink-0">
          <input
            type="color"
            value={displayVal.length === 7 ? displayVal : '#ffffff'}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            className="absolute inset-0 w-[200%] h-[200%] -translate-x-1/4 -translate-y-1/4 cursor-pointer"
          />
        </div>
        <input
          type="text"
          value={value}
          onChange={(e) => handleTextChange(e.target.value)}
          disabled={disabled}
          placeholder="#ffffff"
          className="w-16 h-8 text-[11px] bg-black border border-zinc-800 rounded-lg text-center font-mono focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-50 text-white"
        />
      </div>
    </div>
  );
}

function ThemeCreatorForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editingThemeId = searchParams.get("id");
  const { user, token, loading: authLoading } = useAuth();

  // Basic Info Form States
  const [themeId, setThemeId] = useState("");
  const [themeLabel, setThemeLabel] = useState("");
  const [themeDesc, setThemeDesc] = useState("");
  const [themeGroup, setThemeGroup] = useState("Custom");
  const [themeIsDark, setThemeIsDark] = useState(false);

  // Custom Colors & Style Configurations
  const [customBgColor, setCustomBgColor] = useState("#f4eee1");
  const [customWaterColor, setCustomWaterColor] = useState("#c0784a");
  const [customParkColor, setCustomParkColor] = useState("#d4e8c8");
  const [customRoadMinorColor, setCustomRoadMinorColor] = useState("#282828");
  const [customRoadMinorWidth, setCustomRoadMinorWidth] = useState(10);
  const [customRoadMajorColor, setCustomRoadMajorColor] = useState("#282828");
  const [customRoadMajorWidth, setCustomRoadMajorWidth] = useState(10);
  const [customLabelColor, setCustomLabelColor] = useState("#1a1a1a");
  const [customLabelHaloColor, setCustomLabelHaloColor] = useState("#f4eee1");
  const [customAdvancedJs, setCustomAdvancedJs] = useState("");

  // Labels & Toggles
  const [customShowLabels, setCustomShowLabels] = useState(false);
  const [customLabelFont, setCustomLabelFont] = useState("sans-serif");
  const [customShowParks, setCustomShowParks] = useState(true);
  const [customShowBuildings, setCustomShowBuildings] = useState(false);
  const [customBuildingColor, setCustomBuildingColor] = useState("#cccccc");
  const [customBuildingOpacity, setCustomBuildingOpacity] = useState(0.6);
  const [customExtrudeBuildings, setCustomExtrudeBuildings] = useState(false);
  const [customRoadCap, setCustomRoadCap] = useState("round");

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Auth Guard & Edit Preload
  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push("/sign-in");
      } else if (!user.isAdmin) {
        router.push("/dashboard");
      } else if (editingThemeId) {
        loadThemeForEditing();
      }
    }
  }, [user, authLoading, editingThemeId]);

  const loadThemeForEditing = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("http://localhost:8000/api/client/themes");
      if (res.ok) {
        const themesList = await res.json();
        const target = themesList.find((t: any) => t.id === editingThemeId);
        if (target) {
          setThemeId(target.id);
          setThemeLabel(target.label);
          setThemeDesc(target.desc || "");
          setThemeGroup(target.group || "Custom");
          setThemeIsDark(target.isDark);

          const cfg = target.config || {};
          setCustomBgColor(cfg.backgroundColor || "#f2ece0");
          setCustomWaterColor(cfg.waterColor || "#c0784a");
          setCustomParkColor(cfg.parkColor || "#2a2a2a");
          setCustomRoadMinorColor(cfg.roadMinorColor || "#555555");
          setCustomRoadMinorWidth(cfg.roadMinorWidth ?? 10);
          setCustomRoadMajorColor(cfg.roadMajorColor || "#1a1a1a");
          setCustomRoadMajorWidth(cfg.roadMajorWidth ?? 10);
          setCustomLabelColor(cfg.labelColor || "#1a1a1a");
          setCustomLabelHaloColor(cfg.labelHaloColor || "#f2ece0");
          setCustomAdvancedJs(cfg.advancedCustomJs || "");

          setCustomShowLabels(cfg.showLabels !== false);
          setCustomLabelFont(cfg.labelFont || "sans-serif");
          setCustomShowParks(cfg.showParks !== false);
          setCustomShowBuildings(cfg.showBuildings !== false);
          setCustomBuildingColor(cfg.buildingColor || "#cccccc");
          setCustomBuildingOpacity(cfg.buildingOpacity ?? 0.6);
          setCustomExtrudeBuildings(!!cfg.extrudeBuildings);
          setCustomRoadCap(cfg.roadCap || "round");
        } else {
          setError("Theme not found in system database.");
        }
      }
    } catch (err) {
      console.error(err);
      setError("Failed to preload target theme settings.");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveTheme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!themeId || !themeLabel) {
      setError("Please fill out all required basic information.");
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(false);

    try {
      const configObj = {
        useCustomStyles: true,
        backgroundColor: customBgColor,
        waterColor: customWaterColor,
        parkColor: customParkColor,
        roadMinorColor: customRoadMinorColor,
        roadMinorWidth: customRoadMinorWidth,
        roadMajorColor: customRoadMajorColor,
        roadMajorWidth: customRoadMajorWidth,
        labelColor: customLabelColor,
        labelHaloColor: customLabelHaloColor,
        advancedCustomJs: customAdvancedJs,
        showLabels: customShowLabels,
        labelFont: customLabelFont,
        showParks: customShowParks,
        showBuildings: customShowBuildings,
        buildingColor: customBuildingColor,
        buildingOpacity: customBuildingOpacity,
        extrudeBuildings: customExtrudeBuildings,
        roadCap: customRoadCap,
      };

      const swatchColorsString = `${customBgColor},${customWaterColor},${customRoadMajorColor}`;

      const formData = new FormData();
      formData.append("theme_id", themeId.toLowerCase().trim().replace(/\s+/g, "-"));
      formData.append("label", themeLabel);
      formData.append("description", themeDesc);
      formData.append("theme_group", themeGroup);
      formData.append("is_dark", themeIsDark.toString());
      formData.append("swatch_colors", swatchColorsString);
      formData.append("config_json", JSON.stringify(configObj));
      formData.append("tile_url", "https://tiles.openfreemap.org/styles/liberty");

      const url = editingThemeId
        ? `http://localhost:8000/api/admin/themes/${editingThemeId}`
        : "http://localhost:8000/api/admin/themes";
      const method = editingThemeId ? "PUT" : "POST";

      const res = await fetch(url, {
        method: method,
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Failed to persist style settings.");
      }

      setSuccess(true);
      setTimeout(() => {
        router.push("/admin");
      }, 1500);
    } catch (err: any) {
      setError(err.message || "Failed to save theme settings.");
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-[#09090b] text-[#f4f4f5] flex flex-col items-center justify-center gap-3">
        <Loader2 className="size-8 animate-spin text-primary" />
        <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">Loading Customizer Workspace...</span>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#09090b] text-[#e4e4e7] overflow-hidden flex-col lg:flex-row">
      
      {/* ── Left: Full-Screen Large Poster Canvas ──────────────── */}
      <div className="flex-1 relative flex items-center justify-center p-6 sm:p-10 lg:p-16 bg-[#030303] overflow-hidden">
        
        {/* Blurry Bleed Map Background */}
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none select-none">
          <div className="absolute inset-0 scale-115 opacity-25 blur-[75px] saturate-[1.5] transform-gpu">
            <InteractiveMap
              lat={38.7223} // Lisbon Center
              lng={-9.1393}
              zoom={13}
              theme="custom"
              onMapChange={() => {}}
              useCustomStyles={true}
              backgroundColor={customBgColor}
              waterColor={customWaterColor}
              parkColor={customParkColor}
              roadMinorColor={customRoadMinorColor}
              roadMinorWidth={customRoadMinorWidth}
              roadMajorColor={customRoadMajorColor}
              roadMajorWidth={customRoadMajorWidth}
              labelColor={customLabelColor}
              labelHaloColor={customLabelHaloColor}
              showLabels={false}
              showParks={customShowParks}
              showBuildings={false}
            />
          </div>
          {/* Soft vignette overlay */}
          <div className="absolute inset-0 bg-[#09090b]/40 backdrop-blur-[1px]" />
        </div>

        {/* Poster Canvas Frame */}
        <div className="w-full max-w-[620px] bg-[#fdfaf2] p-5 sm:p-7 shadow-2xl shadow-black/70 rounded border border-white/5 relative z-10 aspect-[4/5] flex flex-col transition-all duration-300">
          <div className="flex-1 relative border border-zinc-800/10 overflow-hidden bg-muted">
            <InteractiveMap
              lat={38.7223} // Lisbon
              lng={-9.1393}
              zoom={13}
              theme="custom"
              onMapChange={() => {}}
              useCustomStyles={true}
              backgroundColor={customBgColor}
              waterColor={customWaterColor}
              parkColor={customParkColor}
              roadMinorColor={customRoadMinorColor}
              roadMinorWidth={customRoadMinorWidth}
              roadMajorColor={customRoadMajorColor}
              roadMajorWidth={customRoadMajorWidth}
              labelColor={customLabelColor}
              labelHaloColor={customLabelHaloColor}
              showLabels={customShowLabels}
              labelFont={customLabelFont === 'sans-serif' ? 'sans-serif' : customLabelFont === 'serif' ? 'serif' : 'monospace'}
              showParks={customShowParks}
              showBuildings={customShowBuildings}
              buildingColor={customBuildingColor}
              buildingOpacity={customBuildingOpacity}
              extrudeBuildings={customExtrudeBuildings}
              roadCap={customRoadCap as any}
            />
          </div>

          {/* Typography Label Base Emulation */}
          <div 
            className="flex flex-col items-center pt-5 pb-2 text-center select-none"
            style={{ color: customLabelColor }}
          >
            <h3 className={cn(
              "text-3xl leading-none tracking-tight font-bold uppercase",
              customLabelFont === 'serif' ? 'font-serif italic font-bold' : customLabelFont === 'monospace' ? 'font-mono' : 'font-sans'
            )}>
              LONDON
            </h3>
            <p className={cn(
              "mt-1.5 text-[0.65rem] font-medium tracking-[0.25em] uppercase opacity-70",
              customLabelFont === 'serif' ? 'font-serif italic' : customLabelFont === 'monospace' ? 'font-mono' : 'font-sans'
            )}>
              UNITED KINGDOM
            </p>
            <p className={cn(
              "mt-1 text-[0.6rem] tracking-[0.15em] opacity-55",
              customLabelFont === 'serif' ? 'font-serif' : customLabelFont === 'monospace' ? 'font-mono' : 'font-sans'
            )}>
              51° 30' 26" N / 0° 7' 39" W
            </p>
          </div>
        </div>

        {/* Back Link Header */}
        <div className="absolute top-4 left-4 z-20">
          <Link
            href="/admin"
            className="flex items-center gap-1.5 text-xs font-bold text-[#e4e4e7] hover:text-[#ffffff] bg-[#18181b]/80 border border-[#27272a] backdrop-blur px-3 py-2 rounded-xl transition-all"
          >
            <ArrowLeft className="size-3.5" />
            Admin Panel
          </Link>
        </div>

        <div className="absolute bottom-4 left-4 z-20 pointer-events-none bg-[#09090b]/80 border border-zinc-800 px-3 py-1.5 rounded-lg text-[10px] text-zinc-400 font-bold uppercase tracking-widest">
          London Live Sandbox
        </div>
      </div>

      {/* ── Right: Customizer Editor Sidebar Panel ────────────── */}
      <aside className="w-full lg:w-[420px] bg-[#09090b] border-t lg:border-t-0 lg:border-l border-zinc-800 flex flex-col h-screen shrink-0 relative z-20 shadow-2xl">
        <header className="px-6 py-5 border-b border-zinc-800 flex items-center justify-between shrink-0">
          <div>
            <span className="text-[9px] border border-primary/40 text-primary bg-primary/10 font-bold px-1.5 py-0.5 rounded tracking-widest uppercase">Theme Studio</span>
            <h1 className="text-lg font-bold tracking-tight mt-1">
              {editingThemeId ? "Modify Style" : "Create Map Theme"}
            </h1>
          </div>
        </header>

        <form onSubmit={handleSaveTheme} className="flex-1 overflow-y-auto flex flex-col justify-between">
          <div className="p-6 space-y-6 text-xs font-bold text-zinc-400">
            
            {error && (
              <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-500 text-center font-semibold leading-relaxed">
                {error}
              </div>
            )}

            {success && (
              <div className="p-3.5 rounded-xl bg-green-500/10 border border-green-500/25 text-green-500 text-center font-semibold flex items-center justify-center gap-2">
                <CheckCircle className="size-4" /> Theme configuration saved! Redirecting...
              </div>
            )}

            {/* SECTION 1: METADATA */}
            <div className="space-y-4">
              <h2 className="text-[10px] uppercase text-zinc-500 tracking-widest border-b border-zinc-800/60 pb-1 flex items-center gap-1.5">
                <Compass className="size-3.5 text-primary" /> Basic Information
              </h2>
              
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-zinc-500">Theme ID (url slug)</Label>
                  <Input 
                    value={themeId} 
                    onChange={(e) => setThemeId(e.target.value)} 
                    placeholder="e.g. emerald-coast" 
                    required 
                    disabled={!!editingThemeId} 
                    className="bg-[#141416] border-zinc-800 text-[#e4e4e7] h-9 focus-visible:ring-primary/20"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-zinc-500">Display Label</Label>
                  <Input 
                    value={themeLabel} 
                    onChange={(e) => setThemeLabel(e.target.value)} 
                    placeholder="e.g. Emerald Coast" 
                    required 
                    className="bg-[#141416] border-zinc-800 text-[#e4e4e7] h-9 focus-visible:ring-primary/20"
                  />
                </div>
              </div>
              
              <div className="space-y-1.5">
                <Label className="text-zinc-500">Description</Label>
                <Input 
                  value={themeDesc} 
                  onChange={(e) => setThemeDesc(e.target.value)} 
                  placeholder="e.g. Mint background with crystal waters and dark roads" 
                  className="bg-[#141416] border-zinc-800 text-[#e4e4e7] h-9 focus-visible:ring-primary/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-zinc-500">Category Group</Label>
                  <Select value={themeGroup} onValueChange={(v) => setThemeGroup(v || "Custom")}>
                    <SelectTrigger className="bg-[#141416] border-zinc-800 text-[#e4e4e7] h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-[#141416] border-[#27272a] text-[#e4e4e7]">
                      <SelectItem value="CartoDB">CartoDB</SelectItem>
                      <SelectItem value="Stadia / Stamen">Stadia / Stamen</SelectItem>
                      <SelectItem value="ESRI / ArcGIS">ESRI / ArcGIS</SelectItem>
                      <SelectItem value="Specialty">Specialty</SelectItem>
                      <SelectItem value="Custom">Custom</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-zinc-500">Theme Mode</Label>
                  <Select value={themeIsDark ? "dark" : "light"} onValueChange={(v) => setThemeIsDark(v === "dark")}>
                    <SelectTrigger className="bg-[#141416] border-zinc-800 text-[#e4e4e7] h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-[#141416] border-[#27272a] text-[#e4e4e7]">
                      <SelectItem value="light">Light Palette</SelectItem>
                      <SelectItem value="dark">Dark Palette</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* SECTION 2: MAP GEOGRAPHY */}
            <div className="space-y-4 pt-4 border-t border-zinc-800">
              <h2 className="text-[10px] uppercase text-zinc-500 tracking-widest border-b border-zinc-800/60 pb-1 flex items-center gap-1.5">
                <Palette className="size-3.5 text-primary" /> Map Colors & Swatches
              </h2>

              <div className="grid grid-cols-3 gap-3">
                <ColorPickerInput
                  label="Land Fill"
                  value={customBgColor}
                  onChange={setCustomBgColor}
                />
                <ColorPickerInput
                  label="Water Fill"
                  value={customWaterColor}
                  onChange={setCustomWaterColor}
                />
                <ColorPickerInput
                  label="Parks Fill"
                  value={customParkColor}
                  onChange={setCustomParkColor}
                  disabled={!customShowParks}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-zinc-500">Show Parks</Label>
                  <Select value={customShowParks ? "yes" : "no"} onValueChange={(v) => setCustomShowParks(v === "yes")}>
                    <SelectTrigger className="bg-[#141416] border-zinc-800 text-[#e4e4e7] h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-[#141416] border-[#27272a] text-[#e4e4e7]">
                      <SelectItem value="yes">Visible</SelectItem>
                      <SelectItem value="no">Hidden</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* SECTION 3: STREET WORK */}
            <div className="space-y-4 pt-4 border-t border-zinc-800">
              <h2 className="text-[10px] uppercase text-zinc-500 tracking-widest border-b border-zinc-800/60 pb-1 flex items-center gap-1.5">
                <Sliders className="size-3.5 text-primary" /> Infrastructure & Roads
              </h2>

              <div className="grid grid-cols-2 gap-4 bg-[#141416] border border-zinc-800 p-3.5 rounded-xl">
                <div className="space-y-3">
                  <ColorPickerInput
                    label="Minor Roads Color"
                    value={customRoadMinorColor}
                    onChange={setCustomRoadMinorColor}
                  />
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-[10px] text-zinc-500">
                      <span>Width</span>
                      <span>{customRoadMinorWidth}px</span>
                    </div>
                    <input type="range" min="0.1" max="20.0" step="0.1" value={customRoadMinorWidth} onChange={(e) => setCustomRoadMinorWidth(parseFloat(e.target.value))} className="w-full accent-primary bg-zinc-800 h-1 rounded outline-none cursor-pointer" />
                  </div>
                </div>

                <div className="space-y-3">
                  <ColorPickerInput
                    label="Highways Color"
                    value={customRoadMajorColor}
                    onChange={setCustomRoadMajorColor}
                  />
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-[10px] text-zinc-500">
                      <span>Width</span>
                      <span>{customRoadMajorWidth}px</span>
                    </div>
                    <input type="range" min="0.5" max="20.0" step="0.1" value={customRoadMajorWidth} onChange={(e) => setCustomRoadMajorWidth(parseFloat(e.target.value))} className="w-full accent-primary bg-zinc-800 h-1 rounded outline-none cursor-pointer" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-zinc-500">Road Ends Cap</Label>
                  <Select value={customRoadCap} onValueChange={(v) => setCustomRoadCap(v || "round")}>
                    <SelectTrigger className="bg-[#141416] border-zinc-800 text-[#e4e4e7] h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-[#141416] border-[#27272a] text-[#e4e4e7]">
                      <SelectItem value="round">Rounded Cap</SelectItem>
                      <SelectItem value="square">Square Cap</SelectItem>
                      <SelectItem value="butt">Flat Butt</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* SECTION 4: BUILDINGS */}
            <div className="space-y-4 pt-4 border-t border-zinc-800">
              <h2 className="text-[10px] uppercase text-zinc-500 tracking-widest border-b border-zinc-800/60 pb-1 flex items-center gap-1.5">
                <MapPin className="size-3.5 text-primary" /> Buildings & Structures
              </h2>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-zinc-500">Show Buildings</Label>
                  <Select value={customShowBuildings ? "yes" : "no"} onValueChange={(v) => setCustomShowBuildings(v === "yes")}>
                    <SelectTrigger className="bg-[#141416] border-zinc-800 text-[#e4e4e7] h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-[#141416] border-[#27272a] text-[#e4e4e7]">
                      <SelectItem value="yes">Visible</SelectItem>
                      <SelectItem value="no">Hidden</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {customShowBuildings && (
                  <div className="space-y-1.5">
                    <Label className="text-zinc-500">3D Extrusion</Label>
                    <Select value={customExtrudeBuildings ? "yes" : "no"} onValueChange={(v) => setCustomExtrudeBuildings(v === "yes")}>
                      <SelectTrigger className="bg-[#141416] border-zinc-800 text-[#e4e4e7] h-9">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-[#141416] border-[#27272a] text-[#e4e4e7]">
                        <SelectItem value="yes">3D Extruded</SelectItem>
                        <SelectItem value="no">Flat vector outlines</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              {customShowBuildings && (
                <div className="grid grid-cols-2 gap-3 bg-[#141416] border border-zinc-800 p-3.5 rounded-xl">
                  <ColorPickerInput
                    label="Building Color"
                    value={customBuildingColor}
                    onChange={setCustomBuildingColor}
                  />
                  <div className="space-y-2">
                    <span className="text-[10px] text-zinc-500 font-semibold text-center block w-full">Building Opacity</span>
                    <input type="range" min="0.1" max="1.0" step="0.1" value={customBuildingOpacity} onChange={(e) => setCustomBuildingOpacity(parseFloat(e.target.value))} className="w-full accent-primary bg-zinc-800 h-1 rounded outline-none cursor-pointer mt-2" />
                    <div className="text-[9px] text-zinc-600 text-right">{customBuildingOpacity * 100}%</div>
                  </div>
                </div>
              )}
            </div>

            {/* SECTION 5: LABELS */}
            <div className="space-y-4 pt-4 border-t border-zinc-800">
              <h2 className="text-[10px] uppercase text-zinc-500 tracking-widest border-b border-zinc-800/60 pb-1 flex items-center gap-1.5">
                <Eye className="size-3.5 text-primary" /> Map Labels & Typography
              </h2>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-zinc-500">Show Labels</Label>
                  <Select value={customShowLabels ? "yes" : "no"} onValueChange={(v) => setCustomShowLabels(v === "yes")}>
                    <SelectTrigger className="bg-[#141416] border-zinc-800 text-[#e4e4e7] h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-[#141416] border-[#27272a] text-[#e4e4e7]">
                      <SelectItem value="yes">Visible</SelectItem>
                      <SelectItem value="no">Hidden</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {customShowLabels && (
                  <div className="space-y-1.5">
                    <Label className="text-zinc-500">Label Font</Label>
                    <Select value={customLabelFont} onValueChange={(v) => setCustomLabelFont(v || "sans-serif")}>
                      <SelectTrigger className="bg-[#141416] border-zinc-800 text-[#e4e4e7] h-9">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-[#141416] border-[#27272a] text-[#e4e4e7]">
                        <SelectItem value="sans-serif">Sans-Serif (Noto Sans)</SelectItem>
                        <SelectItem value="serif">Serif (Noto Serif)</SelectItem>
                        <SelectItem value="monospace">Monospace (Fira Code)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              {customShowLabels && (
                <div className="grid grid-cols-2 gap-3">
                  <ColorPickerInput
                    label="Label Text Color"
                    value={customLabelColor}
                    onChange={setCustomLabelColor}
                  />
                  <ColorPickerInput
                    label="Label Halo Background"
                    value={customLabelHaloColor}
                    onChange={setCustomLabelHaloColor}
                  />
                </div>
              )}
            </div>

            {/* SECTION 6: ADVANCED OVERRIDES */}
            <div className="space-y-4 pt-4 border-t border-zinc-800">
              <h2 className="text-[10px] uppercase text-zinc-500 tracking-widest border-b border-zinc-800/60 pb-1 flex items-center gap-1.5">
                <FileText className="size-3.5 text-primary" /> Advanced Custom JS Overrides
              </h2>
              <div className="space-y-1.5">
                <Label className="text-zinc-500">JS Code Hook (runs in maplibre-gl lifecycle)</Label>
                <textarea
                  value={customAdvancedJs}
                  onChange={(e) => setCustomAdvancedJs(e.target.value)}
                  placeholder="// e.g. map.setPaintProperty('road_minor', 'line-dasharray', [2, 2]);"
                  className="w-full bg-[#141416] border border-zinc-800 rounded-lg p-3 text-[11px] font-mono text-zinc-300 h-24 outline-none focus-visible:border-primary/50 transition-colors"
                />
              </div>
            </div>

          </div>

          {/* Action Footer */}
          <footer className="p-6 border-t border-zinc-800 shrink-0 bg-[#09090b]/80 backdrop-blur">
            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-xl bg-primary hover:bg-primary/95 text-primary-foreground text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-primary/20"
            >
              {submitting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <>
                  <Save className="size-4" />
                  {editingThemeId ? "Update Style Parameters" : "Publish Theme Style"}
                </>
              )}
            </button>
          </footer>
        </form>
      </aside>

    </div>
  );
}

export default function ThemeCreatorPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#09090b] text-[#f4f4f5] flex flex-col items-center justify-center gap-3">
        <Loader2 className="size-8 animate-spin text-primary" />
        <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">Initializing Workspace...</span>
      </div>
    }>
      <ThemeCreatorForm />
    </Suspense>
  );
}
