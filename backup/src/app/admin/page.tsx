"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  Loader2, Plus, Trash2, ArrowLeft, UploadCloud, Shield, LogOut,
  CheckCircle, LayoutGrid, Palette, Eye, EyeOff, Info, ExternalLink,
  Check, X, Edit, Sliders
} from "lucide-react";
import Link from "next/link";

interface Frame {
  id: number;
  name: string;
  description: string;
  price_usd: number;
  mockups: { id: number; name: string; thumbnail_url: string | null }[];
}

interface MapTheme {
  id: string;
  label: string;
  desc: string;
  group: string;
  enabled: boolean;
  tileUrl: string;
  isDark: boolean;
  swatchColors: string[];
  config?: any;
}

type AdminTab = "frames" | "themes";

export default function AdminPage() {
  const router = useRouter();
  const { user, token, logout, loading: authLoading } = useAuth();

  const [activeTab, setActiveTab] = useState<AdminTab>("frames");

  // Frames state
  const [frames, setFrames] = useState<Frame[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [frameName, setFrameName] = useState("");
  const [frameDesc, setFrameDesc] = useState("");
  const [framePrice, setFramePrice] = useState("0.0");
  const [frameSubmitting, setFrameSubmitting] = useState(false);
  const [frameDialogOpen, setFrameDialogOpen] = useState(false);
  const [mockupName, setMockupName] = useState("");
  const [mockupFrameId, setMockupFrameId] = useState("");
  const [mockupFile, setMockupFile] = useState<File | null>(null);
  const [mockupSubmitting, setMockupSubmitting] = useState(false);
  const [mockupDialogOpen, setMockupDialogOpen] = useState(false);
  const [mockupError, setMockupError] = useState<string | null>(null);
  const [mockupSuccess, setMockupSuccess] = useState(false);

  // Map themes state
  const [themes, setThemes] = useState<MapTheme[]>([]);
  const [loadingThemes, setLoadingThemes] = useState(true);
  const [themeSearch, setThemeSearch] = useState("");

  // Create theme form state
  const [newThemeId, setNewThemeId] = useState("");
  const [newThemeLabel, setNewThemeLabel] = useState("");
  const [newThemeDesc, setNewThemeDesc] = useState("");
  const [newThemeGroup, setNewThemeGroup] = useState("Custom");
  const [newThemeIsDark, setNewThemeIsDark] = useState(false);
  const [themeDialogOpen, setThemeDialogOpen] = useState(false);
  const [themeSubmitting, setThemeSubmitting] = useState(false);
  const [themeError, setThemeError] = useState<string | null>(null);

  // Theme design custom colors states
  const [customBgColor, setCustomBgColor] = useState("#ffffff");
  const [customWaterColor, setCustomWaterColor] = useState("#cbdbe5");
  const [customParkColor, setCustomParkColor] = useState("#d8ecd0");
  const [customRoadMinorColor, setCustomRoadMinorColor] = useState("#ffffff");
  const [customRoadMinorWidth, setCustomRoadMinorWidth] = useState(1.0);
  const [customRoadMajorColor, setCustomRoadMajorColor] = useState("#e9ac63");
  const [customRoadMajorWidth, setCustomRoadMajorWidth] = useState(2.5);
  const [customLabelColor, setCustomLabelColor] = useState("#333333");
  const [customLabelHaloColor, setCustomLabelHaloColor] = useState("#ffffff");
  const [customAdvancedJs, setCustomAdvancedJs] = useState("");

  // New customization features
  const [customShowLabels, setCustomShowLabels] = useState(true);
  const [customLabelFont, setCustomLabelFont] = useState("sans-serif");
  const [customShowParks, setCustomShowParks] = useState(true);
  const [customShowBuildings, setCustomShowBuildings] = useState(true);
  const [customBuildingColor, setCustomBuildingColor] = useState("#cccccc");
  const [customBuildingOpacity, setCustomBuildingOpacity] = useState(0.6);
  const [customExtrudeBuildings, setCustomExtrudeBuildings] = useState(false);
  const [customRoadCap, setCustomRoadCap] = useState("round");

  const [editingThemeId, setEditingThemeId] = useState<string | null>(null);

  const handleEditThemeClick = (theme: MapTheme) => {
    setEditingThemeId(theme.id);
    setNewThemeId(theme.id);
    setNewThemeLabel(theme.label);
    setNewThemeDesc(theme.desc || "");
    setNewThemeGroup(theme.group || "Custom");
    setNewThemeIsDark(theme.isDark);
    
    const cfg = theme.config || {};
    setCustomBgColor(cfg.backgroundColor || "#ffffff");
    setCustomWaterColor(cfg.waterColor || "#cbdbe5");
    setCustomParkColor(cfg.parkColor || "#d8ecd0");
    setCustomRoadMinorColor(cfg.roadMinorColor || "#ffffff");
    setCustomRoadMinorWidth(cfg.roadMinorWidth ?? 1.0);
    setCustomRoadMajorColor(cfg.roadMajorColor || "#e9ac63");
    setCustomRoadMajorWidth(cfg.roadMajorWidth ?? 2.5);
    setCustomLabelColor(cfg.labelColor || "#333333");
    setCustomLabelHaloColor(cfg.labelHaloColor || "#ffffff");
    setCustomAdvancedJs(cfg.advancedCustomJs || "");
    
    setCustomShowLabels(cfg.showLabels !== false);
    setCustomLabelFont(cfg.labelFont || "sans-serif");
    setCustomShowParks(cfg.showParks !== false);
    setCustomShowBuildings(cfg.showBuildings !== false);
    setCustomBuildingColor(cfg.buildingColor || "#cccccc");
    setCustomBuildingOpacity(cfg.buildingOpacity ?? 0.6);
    setCustomExtrudeBuildings(!!cfg.extrudeBuildings);
    setCustomRoadCap(cfg.roadCap || "round");

    setThemeDialogOpen(true);
  };

  const handleCreateThemeClick = () => {
    setEditingThemeId(null);
    setNewThemeId("");
    setNewThemeLabel("");
    setNewThemeDesc("");
    setNewThemeGroup("Custom");
    setNewThemeIsDark(false);
    
    setCustomBgColor("#ffffff");
    setCustomWaterColor("#cbdbe5");
    setCustomParkColor("#d8ecd0");
    setCustomRoadMinorColor("#ffffff");
    setCustomRoadMinorWidth(1.0);
    setCustomRoadMajorColor("#e9ac63");
    setCustomRoadMajorWidth(2.5);
    setCustomLabelColor("#333333");
    setCustomLabelHaloColor("#ffffff");
    setCustomAdvancedJs("");
    
    setCustomShowLabels(true);
    setCustomLabelFont("sans-serif");
    setCustomShowParks(true);
    setCustomShowBuildings(true);
    setCustomBuildingColor("#cccccc");
    setCustomBuildingOpacity(0.6);
    setCustomExtrudeBuildings(false);
    setCustomRoadCap("round");

    setThemeDialogOpen(true);
  };

  useEffect(() => {
    if (!authLoading) {
      if (!user || !user.isAdmin) {
        router.push("/auth");
      } else {
        fetchData();
        fetchThemes();
      }
    }
  }, [user, authLoading]);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("http://localhost:8000/api/client/frames");
      if (res.ok) {
        setFrames(await res.json());
      } else {
        throw new Error("Failed to fetch frames configuration");
      }
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  const fetchThemes = async () => {
    setLoadingThemes(true);
    try {
      const res = await fetch("http://localhost:8000/api/client/themes");
      if (res.ok) {
        setThemes(await res.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingThemes(false);
    }
  };

  const handleToggleTheme = async (id: string, currentStatus: boolean) => {
    const updatedStatus = !currentStatus;
    setThemes((prev) => prev.map((t) => (t.id === id ? { ...t, enabled: updatedStatus } : t)));
    
    try {
      const formData = new FormData();
      formData.append("is_enabled", updatedStatus.toString());

      const res = await fetch(`http://localhost:8000/api/admin/themes/${id}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (!res.ok) {
        throw new Error("Failed to update status");
      }
    } catch (err) {
      console.error(err);
      setThemes((prev) => prev.map((t) => (t.id === id ? { ...t, enabled: currentStatus } : t)));
    }
  };

  const handleCreateTheme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newThemeId || !newThemeLabel) {
      setThemeError("Please fill out all required fields.");
      return;
    }

    setThemeSubmitting(true);
    setThemeError(null);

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
      formData.append("theme_id", newThemeId.toLowerCase().trim().replace(/\s+/g, "-"));
      formData.append("label", newThemeLabel);
      formData.append("description", newThemeDesc);
      formData.append("theme_group", newThemeGroup);
      formData.append("is_dark", newThemeIsDark.toString());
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
        throw new Error(errData.detail || `Failed to ${editingThemeId ? "update" : "create"} theme`);
      }

      setNewThemeId("");
      setNewThemeLabel("");
      setNewThemeDesc("");
      setNewThemeGroup("Custom");
      setNewThemeIsDark(false);
      setCustomBgColor("#ffffff");
      setCustomWaterColor("#cbdbe5");
      setCustomParkColor("#d8ecd0");
      setCustomRoadMinorColor("#ffffff");
      setCustomRoadMinorWidth(1.0);
      setCustomRoadMajorColor("#e9ac63");
      setCustomRoadMajorWidth(2.5);
      setCustomLabelColor("#333333");
      setCustomLabelHaloColor("#ffffff");
      setCustomAdvancedJs("");
      setCustomShowLabels(true);
      setCustomLabelFont("sans-serif");
      setCustomShowParks(true);
      setCustomShowBuildings(true);
      setCustomBuildingColor("#cccccc");
      setCustomBuildingOpacity(0.6);
      setCustomExtrudeBuildings(false);
      setCustomRoadCap("round");
      setEditingThemeId(null);
      setThemeDialogOpen(false);
      fetchThemes();
    } catch (err: any) {
      setThemeError(err.message || "Failed to save theme");
    } finally {
      setThemeSubmitting(false);
    }
  };

  const handleDeleteTheme = async (id: string) => {
    if (!confirm("Are you sure you want to permanently delete this map theme?")) return;
    try {
      const res = await fetch(`http://localhost:8000/api/admin/themes/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to delete theme");
      fetchThemes();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleBulkToggle = async (targetStatus: boolean) => {
    setThemes((prev) => prev.map((t) => ({ ...t, enabled: targetStatus })));
    for (const t of themes) {
      if (t.enabled !== targetStatus) {
        try {
          const formData = new FormData();
          formData.append("is_enabled", targetStatus.toString());
          await fetch(`http://localhost:8000/api/admin/themes/${t.id}`, {
            method: "PATCH",
            headers: { Authorization: `Bearer ${token}` },
            body: formData,
          });
        } catch (e) {
          console.error(e);
        }
      }
    }
    fetchThemes();
  };

  const handleCreateFrame = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!frameName) return;
    setFrameSubmitting(true);
    const formData = new FormData();
    formData.append("name", frameName);
    formData.append("description", frameDesc);
    formData.append("price_usd", parseFloat(framePrice).toString());
    try {
      const res = await fetch("http://localhost:8000/api/admin/frames", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      if (!res.ok) throw new Error("Failed to create frame style");
      setFrameName(""); setFrameDesc(""); setFramePrice("0.0");
      setFrameDialogOpen(false);
      fetchData();
    } catch (err: any) { 
      alert(err.message); 
    } finally { 
      setFrameSubmitting(false); 
    }
  };

  const handleDeleteFrame = async (id: number) => {
    if (!confirm("Delete this frame and all associated mockups?")) return;
    try {
      const res = await fetch(`http://localhost:8000/api/admin/frames/${id}`, {
        method: "DELETE", headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to delete frame");
      fetchData();
    } catch (err: any) { 
      alert(err.message); 
    }
  };

  const handleUploadMockup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mockupName || !mockupFrameId || !mockupFile) {
      setMockupError("Please fill out all fields and select a PSD file"); 
      return;
    }
    setMockupSubmitting(true); 
    setMockupError(null); 
    setMockupSuccess(false);
    
    const formData = new FormData();
    formData.append("name", mockupName);
    formData.append("frame_id", mockupFrameId);
    formData.append("psd_file", mockupFile);
    try {
      const res = await fetch("http://localhost:8000/api/admin/mockups", {
        method: "POST", headers: { Authorization: `Bearer ${token}` }, body: formData,
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "PSD upload failed.");
      }
      setMockupSuccess(true); setMockupName(""); setMockupFile(null);
      setTimeout(() => { 
        setMockupDialogOpen(false); 
        setMockupSuccess(false); 
        fetchData(); 
      }, 1500);
    } catch (err: any) { 
      setMockupError(err.message); 
    } finally { 
      setMockupSubmitting(false); 
    }
  };

  const handleDeleteMockup = async (id: number) => {
    if (!confirm("Delete this mockup template?")) return;
    try {
      const res = await fetch(`http://localhost:8000/api/admin/mockups/${id}`, {
        method: "DELETE", headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to delete mockup");
      fetchData();
    } catch (err: any) { 
      alert(err.message); 
    }
  };

  const themeGroups = Array.from(new Set(themes.map((t) => t.group)));
  const enabledCount = themes.filter((t) => t.enabled).length;
  const filteredThemes = themeSearch
    ? themes.filter((t) =>
        t.label.toLowerCase().includes(themeSearch.toLowerCase()) ||
        t.desc.toLowerCase().includes(themeSearch.toLowerCase()) ||
        t.group.toLowerCase().includes(themeSearch.toLowerCase())
      )
    : themes;

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-[#09090b] text-white flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
        <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold">Loading Admin Console...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 pb-20">
      {/* Navbar header */}
      <header className="h-16 flex items-center justify-between px-6 bg-[#0c0c0e]/85 border-b border-white/[0.04] sticky top-0 z-20 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <Link href="/editor" className="flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-300 font-bold uppercase tracking-wider transition-colors group">
            <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
            Exit Admin
          </Link>
          <span className="text-white/10">|</span>
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-indigo-400" />
            <span className="text-sm font-bold text-white uppercase tracking-wider font-display">TerraInk Control Panel</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[11px] text-zinc-500 font-semibold hidden sm:block">{user?.email}</span>
          <button
            onClick={() => { logout(); router.push("/auth"); }}
            className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-red-400 px-3 py-1.5 rounded-xl hover:bg-red-500/10 transition-all font-semibold"
          >
            <LogOut className="w-3.5 h-3.5" />
            Log Out
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 mt-10">
        {error && (
          <div className="mb-6 p-4 rounded-2xl bg-red-500/5 border border-red-500/15 text-red-400 text-xs font-semibold text-center">
            {error}
          </div>
        )}

        {/* Tab navigation bar */}
        <div className="flex items-center gap-1.5 mb-8 p-1.5 rounded-xl bg-white/[0.02] border border-white/[0.05] w-fit">
          <button
            onClick={() => setActiveTab("frames")}
            className={`flex items-center gap-2 px-4.5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
              activeTab === "frames" ? "bg-white/[0.06] text-white" : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            Frames & Room Scenes
          </button>
          <button
            onClick={() => setActiveTab("themes")}
            className={`flex items-center gap-2 px-4.5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
              activeTab === "themes" ? "bg-white/[0.06] text-white" : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            <Palette className="w-4 h-4" />
            Map Canvas Themes
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ml-1.5 ${
              activeTab === "themes" ? "bg-indigo-600/20 text-indigo-400 border border-indigo-500/10" : "bg-white/[0.04] text-zinc-500"
            }`}>
              {enabledCount} active
            </span>
          </button>
        </div>

        {/* ── FRAMES TAB ──────────────────────────────────────────────── */}
        {activeTab === "frames" && (
          <div className="anim-up space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-white/[0.04]">
              <div>
                <h1 className="text-xl font-extrabold text-white uppercase tracking-wider font-display">Frames & Mockups</h1>
                <p className="text-xs text-zinc-500 font-medium mt-0.5">Manage physical frame dimensions, prices, and upload PSD templates.</p>
              </div>
              <div className="flex gap-2.5">
                <Dialog open={frameDialogOpen} onOpenChange={setFrameDialogOpen}>
                  <DialogTrigger
                    render={
                      <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.05] text-xs font-bold uppercase tracking-wider text-zinc-300 hover:text-white transition-all">
                        <Plus className="w-3.5 h-3.5" />
                        Create Frame
                      </button>
                    }
                  />
                  <DialogContent className="bg-[#111114] border-white/[0.08] text-white rounded-3xl">
                    <form onSubmit={handleCreateFrame}>
                      <DialogHeader>
                        <DialogTitle className="font-display font-bold uppercase tracking-wider text-sm">Add Frame Style</DialogTitle>
                        <DialogDescription className="text-zinc-500 text-xs mt-0.5">
                          Create a new frame category for physical delivery pricing.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-4 text-xs">
                        <div className="space-y-1.5">
                          <Label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block font-display">Frame Name</Label>
                          <Input value={frameName} onChange={(e) => setFrameName(e.target.value)} placeholder="e.g., Oak Wood Frame" className="bg-[#18181c] border-white/[0.06] text-white" required />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block font-display">Description</Label>
                          <Input value={frameDesc} onChange={(e) => setFrameDesc(e.target.value)} placeholder="e.g., Premium solid wood with safety glass" className="bg-[#18181c] border-white/[0.06] text-white" />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block font-display">Price Modifier (USD)</Label>
                          <Input type="number" step="0.01" value={framePrice} onChange={(e) => setFramePrice(e.target.value)} placeholder="0.00" className="bg-[#18181c] border-white/[0.06] text-white" />
                        </div>
                      </div>
                      <DialogFooter>
                        <button type="submit" disabled={frameSubmitting} className="w-full h-11 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-50 flex items-center justify-center">
                          {frameSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save Frame Style"}
                        </button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>

                <Dialog open={mockupDialogOpen} onOpenChange={setMockupDialogOpen}>
                  <DialogTrigger
                    render={
                      <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold uppercase tracking-wider text-white transition-all shadow-lg shadow-indigo-600/10 glow-btn">
                        <UploadCloud className="w-3.5 h-3.5" />
                        Upload PSD
                      </button>
                    }
                  />
                  <DialogContent className="bg-[#111114] border-white/[0.08] text-white max-w-lg rounded-3xl">
                    <form onSubmit={handleUploadMockup}>
                      <DialogHeader>
                        <DialogTitle className="font-display font-bold uppercase tracking-wider text-sm">Upload Room Mockup PSD</DialogTitle>
                        <DialogDescription className="text-zinc-500 text-xs mt-0.5">
                          Upload a Photoshop document containing a smart object layer named <code className="text-indigo-400">@design</code>.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-4 text-xs">
                        {mockupError && (
                          <div className="p-3 rounded-xl bg-red-500/5 border border-red-500/15 text-red-400 text-xs font-medium text-center">{mockupError}</div>
                        )}
                        {mockupSuccess && (
                          <div className="p-3 rounded-xl bg-green-500/5 border border-green-500/15 text-green-400 text-xs font-semibold flex items-center justify-center gap-2">
                            <CheckCircle className="w-4 h-4" /> Smart layer warping configurations parsed!
                          </div>
                        )}
                        <div className="space-y-1.5">
                          <Label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block font-display">Showcase Scene Name</Label>
                          <Input value={mockupName} onChange={(e) => setMockupName(e.target.value)} placeholder="e.g., Cozy Scandinavian Bedroom" className="bg-[#18181c] border-white/[0.06] text-white" required disabled={mockupSubmitting} />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block font-display">Target Frame Category</Label>
                          <Select value={mockupFrameId} onValueChange={(v) => setMockupFrameId(v || "")} disabled={mockupSubmitting}>
                            <SelectTrigger className="bg-[#18181c] border-white/[0.06] text-white">
                              <SelectValue placeholder="Link mockup to frame" />
                            </SelectTrigger>
                            <SelectContent className="bg-[#18181c] border-white/[0.08] text-white rounded-xl">
                              {frames.map((f) => (
                                <SelectItem key={f.id} value={f.id.toString()}>{f.name} (+${f.price_usd})</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block font-display">PSD Source File</Label>
                          <div className="relative border border-dashed border-white/[0.1] rounded-2xl p-8 bg-white/[0.01] hover:bg-white/[0.03] hover:border-indigo-500/30 transition-all text-center cursor-pointer">
                            <input type="file" accept=".psd" onChange={(e) => setMockupFile(e.target.files?.[0] || null)} className="absolute inset-0 opacity-0 cursor-pointer" disabled={mockupSubmitting} />
                            <UploadCloud className="w-8 h-8 text-zinc-600 mx-auto mb-2" />
                            {mockupFile ? (
                              <span className="text-xs text-indigo-400 font-bold">{mockupFile.name} ({(mockupFile.size / (1024 * 1024)).toFixed(1)} MB)</span>
                            ) : (
                              <span className="text-xs text-zinc-500 font-semibold">Drag smart PSD file here or browse files</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <DialogFooter>
                        <button type="submit" disabled={mockupSubmitting} className="w-full h-11 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                          {mockupSubmitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Warping Smart Vectors...</> : "Upload & Parse PSD"}
                        </button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            </div>

            {/* Frames lists */}
            <div className="space-y-4">
              {frames.length === 0 ? (
                <div className="text-center py-16 bg-white/[0.01] border border-white/[0.04] rounded-2xl text-zinc-500 text-xs font-semibold">
                  No frames setup yet. Propose one using the "Create Frame" action.
                </div>
              ) : (
                frames.map((frame) => (
                  <div key={frame.id} className="bg-white/[0.01] border border-white/[0.04] rounded-2xl overflow-hidden shadow-sm">
                    <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.04] bg-[#0c0c0e]/30">
                      <div>
                        <div className="flex items-center gap-3">
                          <h3 className="font-bold text-white text-sm">{frame.name}</h3>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-600/10 text-indigo-400 border border-indigo-500/15 font-bold">
                            +${frame.price_usd.toFixed(2)} USD
                          </span>
                        </div>
                        <p className="text-xs text-zinc-500 font-semibold mt-0.5">{frame.description || "No description provided."}</p>
                      </div>
                      <button
                        onClick={() => handleDeleteFrame(frame.id)}
                        className="p-2 rounded-xl text-zinc-650 hover:text-red-400 hover:bg-red-500/5 transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="px-5 py-4.5 bg-transparent">
                      <p className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest font-display mb-3">
                        Linked Showcase Rooms ({frame.mockups.length})
                      </p>
                      {frame.mockups.length === 0 ? (
                        <div className="text-xs text-zinc-600 border border-dashed border-white/[0.04] p-5 rounded-2xl text-center font-semibold">
                          No room scenes registered. Upload a mockup PSD and select this frame.
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
                          {frame.mockups.map((m) => (
                            <div key={m.id} className="group relative rounded-xl overflow-hidden bg-[#121215] border border-white/[0.05] aspect-[4/3] shadow-sm">
                              {m.thumbnail_url ? (
                                <img src={`http://localhost:8000${m.thumbnail_url}`} alt={m.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-[10px] text-zinc-500 font-bold">Mockup</div>
                              )}
                              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-2">
                                <span className="text-[10px] text-white font-bold leading-none truncate max-w-[80%]">{m.name}</span>
                                <button onClick={() => handleDeleteMockup(m.id)} className="text-red-400 hover:text-red-300 shrink-0">
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ── MAP THEMES TAB ──────────────────────────────────────────── */}
        {activeTab === "themes" && (
          <div className="anim-up space-y-6">
            {/* Control panel header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-white/[0.04]">
              <div>
                <h1 className="text-xl font-extrabold text-white uppercase tracking-wider font-display">Map Style Themes</h1>
                <p className="text-xs text-zinc-500 font-medium mt-0.5">
                  Enable/disable theme configurations shown to designer workspace. &nbsp;·&nbsp;
                  <span className="text-indigo-400 font-bold">{enabledCount} themes active</span>
                </p>
              </div>
              <div className="flex gap-2.5 shrink-0">
                <button onClick={() => handleBulkToggle(false)} className="text-[10px] text-zinc-500 hover:text-zinc-300 font-bold uppercase tracking-wider px-3 py-2.5 rounded-xl border border-white/[0.04] hover:bg-white/[0.02] transition-all">
                  Disable all
                </button>
                <button onClick={() => handleBulkToggle(true)} className="text-[10px] text-zinc-500 hover:text-zinc-300 font-bold uppercase tracking-wider px-3 py-2.5 rounded-xl border border-white/[0.04] hover:bg-white/[0.02] transition-all">
                  Enable all
                </button>

                <button
                  onClick={handleCreateThemeClick}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold uppercase tracking-wider text-white transition-all shadow-lg shadow-indigo-600/10 glow-btn"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Create Theme
                </button>

                <Dialog open={themeDialogOpen} onOpenChange={setThemeDialogOpen}>
                  <DialogContent className="bg-[#111114] border-white/[0.08] text-white max-w-lg max-h-[85vh] overflow-y-auto rounded-3xl">
                    <form onSubmit={handleCreateTheme}>
                      <DialogHeader>
                        <DialogTitle className="font-display font-bold uppercase tracking-wider text-sm">{editingThemeId ? "Edit Style Parameters" : "Register Custom Theme"}</DialogTitle>
                        <DialogDescription className="text-zinc-500 text-xs mt-0.5">
                          Create custom geographic vector theme options with specified elements colors.
                        </DialogDescription>
                      </DialogHeader>
                      
                      <div className="space-y-4.5 py-4 text-xs font-medium text-zinc-400">
                        {themeError && (
                          <div className="p-3.5 rounded-xl bg-red-500/5 border border-red-500/15 text-red-400 text-xs font-semibold text-center">{themeError}</div>
                        )}
                        
                        <div className="grid grid-cols-2 gap-3.5">
                          <div className="space-y-1.5">
                            <Label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block font-display">Theme ID (URL slug)</Label>
                            <Input value={newThemeId} onChange={(e) => setNewThemeId(e.target.value)} placeholder="e.g. cobalt-dream" className="bg-[#18181c] border-white/[0.06] text-white disabled:opacity-40" required disabled={!!editingThemeId} />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block font-display">Display Label</Label>
                            <Input value={newThemeLabel} onChange={(e) => setNewThemeLabel(e.target.value)} placeholder="e.g. Cobalt Dream" className="bg-[#18181c] border-white/[0.06] text-white" required />
                          </div>
                        </div>
                        
                        <div className="space-y-1.5">
                          <Label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block font-display">Description</Label>
                          <Input value={newThemeDesc} onChange={(e) => setNewThemeDesc(e.target.value)} placeholder="e.g., Warm slate canvas with rich gold highways" className="bg-[#18181c] border-white/[0.06] text-white" />
                        </div>
                        
                        <div className="grid grid-cols-2 gap-3.5">
                          <div className="space-y-1.5">
                            <Label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block font-display">Style group category</Label>
                            <Select value={newThemeGroup} onValueChange={(val) => setNewThemeGroup(val || "Custom")}>
                              <SelectTrigger className="bg-[#18181c] border-white/[0.06] text-white">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="bg-[#18181c] border-white/[0.08] text-white rounded-xl">
                                <SelectItem value="CartoDB">CartoDB (Clean)</SelectItem>
                                <SelectItem value="Stadia / Stamen">Stadia / Stamen (Artistic)</SelectItem>
                                <SelectItem value="ESRI / ArcGIS">ESRI / ArcGIS (SaaS)</SelectItem>
                                <SelectItem value="Specialty">Specialty (Unique)</SelectItem>
                                <SelectItem value="Custom">Custom Presets</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block font-display">Theme brightness mode</Label>
                            <Select value={newThemeIsDark ? "dark" : "light"} onValueChange={(v) => setNewThemeIsDark(v === "dark")}>
                              <SelectTrigger className="bg-[#18181c] border-white/[0.06] text-white">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="bg-[#18181c] border-white/[0.08] text-white rounded-xl">
                                <SelectItem value="light">Light Mode</SelectItem>
                                <SelectItem value="dark">Dark Mode</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        {/* Color configurations inside Dialog */}
                        <div className="grid grid-cols-3 gap-3 pt-3.5 border-t border-white/[0.03]">
                          <div>
                            <Label className="text-[9px] text-zinc-500 block mb-1">Land background</Label>
                            <input type="color" value={customBgColor} onChange={(e) => setCustomBgColor(e.target.value)} className="w-10 h-8 rounded border border-white/10 bg-transparent cursor-pointer" />
                          </div>
                          <div>
                            <Label className="text-[9px] text-zinc-500 block mb-1">Water Color</Label>
                            <input type="color" value={customWaterColor} onChange={(e) => setCustomWaterColor(e.target.value)} className="w-10 h-8 rounded border border-white/10 bg-transparent cursor-pointer" />
                          </div>
                          <div>
                            <Label className="text-[9px] text-zinc-500 block mb-1">Parks Color</Label>
                            <input type="color" value={customParkColor} disabled={!customShowParks} onChange={(e) => setCustomParkColor(e.target.value)} className="w-10 h-8 rounded border border-white/10 bg-transparent cursor-pointer disabled:opacity-40" />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3.5 pt-3 border-t border-white/[0.03]">
                          <div className="space-y-1">
                            <span className="text-[10px]">Show Parks layer</span>
                            <Select value={customShowParks ? "yes" : "no"} onValueChange={(v) => setCustomShowParks(v === "yes")}>
                              <SelectTrigger className="bg-[#18181c] border-white/[0.06] text-white">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="bg-[#18181c] border-white/[0.08] text-white rounded-xl">
                                <SelectItem value="yes">Visible</SelectItem>
                                <SelectItem value="no">Hidden</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1">
                            <span className="text-[10px]">Show Labels layer</span>
                            <Select value={customShowLabels ? "yes" : "no"} onValueChange={(v) => setCustomShowLabels(v === "yes")}>
                              <SelectTrigger className="bg-[#18181c] border-white/[0.06] text-white">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="bg-[#18181c] border-white/[0.08] text-white rounded-xl">
                                <SelectItem value="yes">Visible</SelectItem>
                                <SelectItem value="no">Hidden</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        {customShowLabels && (
                          <div className="grid grid-cols-2 gap-3.5 pt-3 border-t border-white/[0.03]">
                            <div className="space-y-1">
                              <span className="text-[10px]">Labels typography</span>
                              <Select value={customLabelFont} onValueChange={(v) => setCustomLabelFont(v || "sans-serif")}>
                                <SelectTrigger className="bg-[#18181c] border-white/[0.06] text-white">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="bg-[#18181c] border-white/[0.08] text-white rounded-xl">
                                  <SelectItem value="sans-serif">Sans-Serif</SelectItem>
                                  <SelectItem value="serif">Serif</SelectItem>
                                  <SelectItem value="monospace">Monospace</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="flex gap-3">
                              <div>
                                <Label className="text-[9px] text-zinc-500 block mb-1">Text color</Label>
                                <input type="color" value={customLabelColor} onChange={(e) => setCustomLabelColor(e.target.value)} className="w-10 h-8 rounded border border-white/10 bg-transparent cursor-pointer" />
                              </div>
                              <div>
                                <Label className="text-[9px] text-zinc-500 block mb-1">Halo color</Label>
                                <input type="color" value={customLabelHaloColor} onChange={(e) => setCustomLabelHaloColor(e.target.value)} className="w-10 h-8 rounded border border-white/10 bg-transparent cursor-pointer" />
                              </div>
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-3.5 pt-3 border-t border-white/[0.03]">
                          <div className="space-y-1">
                            <div className="flex justify-between items-center mb-1">
                              <span className="text-[10px]">Minor Roads</span>
                              <input type="color" value={customRoadMinorColor} onChange={(e) => setCustomRoadMinorColor(e.target.value)} className="w-4.5 h-4.5 rounded bg-transparent cursor-pointer" />
                            </div>
                            <div className="flex items-center gap-2">
                              <input type="range" min="0.3" max="4" step="0.1" value={customRoadMinorWidth} onChange={(e) => setCustomRoadMinorWidth(parseFloat(e.target.value))} className="flex-1 accent-indigo-500 bg-white/10 h-1 rounded-lg" />
                              <span className="text-[10px] font-mono text-zinc-500">{customRoadMinorWidth}px</span>
                            </div>
                          </div>
                          
                          <div className="space-y-1">
                            <div className="flex justify-between items-center mb-1">
                              <span className="text-[10px]">Major Highways</span>
                              <input type="color" value={customRoadMajorColor} onChange={(e) => setCustomRoadMajorColor(e.target.value)} className="w-4.5 h-4.5 rounded bg-transparent cursor-pointer" />
                            </div>
                            <div className="flex items-center gap-2">
                              <input type="range" min="0.8" max="8" step="0.2" value={customRoadMajorWidth} onChange={(e) => setCustomRoadMajorWidth(parseFloat(e.target.value))} className="flex-1 accent-indigo-500 bg-white/10 h-1 rounded-lg" />
                              <span className="text-[10px] font-mono text-zinc-500">{customRoadMajorWidth}px</span>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3.5 pt-3 border-t border-white/[0.03]">
                          <div className="space-y-1">
                            <span className="text-[10px]">Show Buildings layout</span>
                            <Select value={customShowBuildings ? "yes" : "no"} onValueChange={(v) => setCustomShowBuildings(v === "yes")}>
                              <SelectTrigger className="bg-[#18181c] border-white/[0.06] text-white">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="bg-[#18181c] border-white/[0.08] text-white rounded-xl">
                                <SelectItem value="yes">Visible</SelectItem>
                                <SelectItem value="no">Hidden</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          {customShowBuildings && (
                            <div className="space-y-1">
                              <span className="text-[10px]">3D Extrude heights</span>
                              <Select value={customExtrudeBuildings ? "yes" : "no"} onValueChange={(v) => setCustomExtrudeBuildings(v === "yes")}>
                                <SelectTrigger className="bg-[#18181c] border-white/[0.06] text-white">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="bg-[#18181c] border-white/[0.08] text-white rounded-xl">
                                  <SelectItem value="yes">3D Extruded</SelectItem>
                                  <SelectItem value="no">Flat outlines</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          )}
                        </div>

                        {customShowBuildings && (
                          <div className="grid grid-cols-2 gap-3.5 pt-3 border-t border-white/[0.03]">
                            <div>
                              <Label className="text-[9px] text-zinc-500 block mb-1">Building Fill color</Label>
                              <div className="flex items-center gap-2">
                                <input type="color" value={customBuildingColor} onChange={(e) => setCustomBuildingColor(e.target.value)} className="w-8 h-8 rounded border border-white/10 bg-transparent cursor-pointer" />
                                <span className="text-[10px] font-mono text-zinc-500">{customBuildingColor}</span>
                              </div>
                            </div>
                            <div>
                              <Label className="text-[9px] text-zinc-500 block mb-1">Building Opacity</Label>
                              <div className="flex items-center gap-2">
                                <input type="range" min="0.1" max="1" step="0.1" value={customBuildingOpacity} onChange={(e) => setCustomBuildingOpacity(parseFloat(e.target.value))} className="flex-1 accent-indigo-500 bg-white/10 h-1 rounded-lg" />
                                <span className="text-[10px] font-mono text-zinc-500">{customBuildingOpacity}</span>
                              </div>
                            </div>
                          </div>
                        )}

                        <details className="group border-t border-white/[0.03] pt-3">
                          <summary className="flex items-center justify-between text-[10px] text-zinc-500 font-bold cursor-pointer uppercase tracking-widest hover:text-zinc-300 select-none py-1">
                            Advanced script override overrides
                            <Plus className="w-3.5 h-3.5 group-open:hidden" />
                            <X className="w-3.5 h-3.5 hidden group-open:block" />
                          </summary>
                          <div className="pt-2.5 space-y-1.5">
                            <span className="text-[9px] text-zinc-500 font-bold block">Custom JS injected directly in map object lifecycle</span>
                            <textarea
                              value={customAdvancedJs}
                              onChange={(e) => setCustomAdvancedJs(e.target.value)}
                              placeholder="// custom logic: e.g.&#13;map.setPaintProperty('building', 'fill-color', '#ff0000');"
                              className="w-full h-24 bg-[#18181c] border border-white/[0.06] rounded-xl p-3 text-[10px] font-mono text-indigo-300 outline-none resize-none"
                            />
                          </div>
                        </details>
                      </div>
                      
                      <DialogFooter>
                        <button type="submit" disabled={themeSubmitting} className="w-full h-11 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-50 flex items-center justify-center gap-2 glow-btn">
                          {themeSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : (editingThemeId ? "Update theme style" : "Save theme style")}
                        </button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            </div>

            {/* Explanatory banner */}
            <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-indigo-600/5 border border-indigo-500/15 text-indigo-300/80 text-xs">
              <Info className="w-4.5 h-4.5 shrink-0 text-indigo-400 mt-0.5" />
              <div>
                <p className="font-bold text-indigo-300 mb-0.5">Creating custom tile styles</p>
                <p className="leading-relaxed text-zinc-400">TerraInk registers custom map tiles directly into the global SQLite schema. Clients load vector styles dynamically on the fly, rendering with local custom parameters.</p>
              </div>
            </div>

            {/* Search filter input */}
            <div className="relative">
              <input
                type="text"
                placeholder="Search database styles..."
                value={themeSearch}
                onChange={(e) => setThemeSearch(e.target.value)}
                className="w-full bg-white/[0.01] border border-white/[0.06] rounded-2xl pl-4 pr-10 py-3 text-xs text-white placeholder-zinc-650 outline-none focus:border-indigo-500/50 transition-all font-semibold"
              />
              {themeSearch && (
                <button onClick={() => setThemeSearch("")} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* List theme cards */}
            {loadingThemes ? (
              <div className="flex justify-center items-center py-20">
                <Loader2 className="w-6 h-6 animate-spin text-zinc-500" />
              </div>
            ) : (
              <div className="space-y-6">
                {themeGroups.map((group) => {
                  const groupThemes = filteredThemes.filter((t) => t.group === group);
                  if (groupThemes.length === 0) return null;
                  const groupEnabled = groupThemes.filter((t) => t.enabled).length;

                  return (
                    <div key={group} className="space-y-2.5">
                      <div className="flex items-center justify-between px-1 border-b border-white/[0.02] pb-1.5">
                        <span className="text-xs font-bold text-zinc-400 font-display">{group}</span>
                        <span className="text-[10px] text-zinc-600 font-bold uppercase tracking-wider">{groupEnabled} / {groupThemes.length} active</span>
                      </div>

                      <div className="grid grid-cols-1 gap-2">
                        {groupThemes.map((theme) => {
                          return (
                            <div
                              key={theme.id}
                              className={`flex items-center gap-4 p-3.5 rounded-2xl border transition-all ${
                                theme.enabled
                                  ? "bg-white/[0.02] border-white/[0.06]"
                                  : "bg-white/[0.005] border-white/[0.02] opacity-45"
                              }`}
                            >
                              {/* Swatches previews */}
                              <div className="flex gap-1 shrink-0 bg-black/10 p-0.5 rounded-lg border border-white/5">
                                {theme.swatchColors.map((c, i) => (
                                  <div key={i} className="w-4 h-7 rounded-md shadow-sm" style={{ background: c }} />
                                ))}
                              </div>

                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className={`text-xs font-bold leading-none ${theme.enabled ? "text-white" : "text-zinc-500"}`}>
                                    {theme.label}
                                  </span>
                                  {theme.isDark && (
                                    <span className="text-[9px] px-2 py-0.5 rounded bg-zinc-800/40 border border-white/5 text-zinc-500 font-bold uppercase tracking-wider">dark</span>
                                  )}
                                </div>
                                <p className="text-[10px] text-zinc-500 font-semibold mt-1">{theme.desc || "No description provided."}</p>
                              </div>

                              <div className="hidden md:flex items-center gap-1.5 max-w-[200px] truncate">
                                <code className="text-[9px] text-zinc-600 font-mono truncate">{theme.tileUrl.replace("https://", "").split("/")[0]}</code>
                              </div>

                              {/* Actions for custom themes */}
                              {theme.group === "Custom" && (
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    onClick={() => handleEditThemeClick(theme)}
                                    className="p-2 rounded-xl text-zinc-650 hover:text-indigo-400 hover:bg-indigo-500/10 transition-all shrink-0"
                                    title="Edit Style Settings"
                                  >
                                    <Edit className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteTheme(theme.id)}
                                    className="p-2 rounded-xl text-zinc-650 hover:text-red-400 hover:bg-red-500/10 transition-all shrink-0"
                                    title="Delete Theme"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              )}

                              {/* Toggle checkbox custom button */}
                              <button
                                onClick={() => handleToggleTheme(theme.id, theme.enabled)}
                                className={`shrink-0 w-9 h-5 rounded-full transition-all relative ${theme.enabled ? "bg-indigo-500" : "bg-white/[0.08]"}`}
                              >
                                <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${theme.enabled ? "left-4.5" : "left-0.5"}`} />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Attribution guidelines footer grid */}
            <div className="mt-12 pt-6 border-t border-white/[0.04]">
              <p className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest mb-3 font-display">Attributions & Terms</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { name: "CartoDB Maps", url: "https://carto.com/attributions", note: "Raster base tiles" },
                  { name: "Stadia / Stamen", url: "https://stadiamaps.com", note: "Artistic styles" },
                  { name: "ESRI Maps", url: "https://www.esri.com", note: "Authoritative maps" },
                  { name: "OpenTopoMap", url: "https://opentopomap.org", note: "Elevation details" },
                ].map((p) => (
                  <a key={p.name} href={p.url} target="_blank" rel="noopener noreferrer"
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-white/[0.01] border border-white/[0.04] hover:bg-white/[0.03] hover:border-white/[0.1] transition-all"
                  >
                    <div>
                      <p className="text-xs font-bold text-zinc-400">{p.name}</p>
                      <p className="text-[9px] text-zinc-600 font-semibold">{p.note}</p>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-zinc-650 shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
