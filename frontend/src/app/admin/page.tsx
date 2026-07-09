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
  Check, X, Edit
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

  // ── Dynamic DB-driven theme handlers ───────────────────────────────────────
  const handleToggleTheme = async (id: string, currentStatus: boolean) => {
    const updatedStatus = !currentStatus;
    // optimistic update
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
      // revert on failure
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
      // Package styling configuration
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

      // Swatches are computed automatically from selected Ground, Water and Major Road colors
      const swatchColorsString = `${customBgColor},${customWaterColor},${customRoadMajorColor}`;

      const formData = new FormData();
      formData.append("theme_id", newThemeId.toLowerCase().trim().replace(/\s+/g, "-"));
      formData.append("label", newThemeLabel);
      formData.append("description", newThemeDesc);
      formData.append("theme_group", newThemeGroup);
      formData.append("is_dark", newThemeIsDark.toString());
      formData.append("swatch_colors", swatchColorsString);
      formData.append("config_json", JSON.stringify(configObj));

      // Uses standard OpenFreeMap Liberty as the base rendering vector tiles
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
    // Optimistic
    setThemes((prev) => prev.map((t) => ({ ...t, enabled: targetStatus })));
    
    // Send sequential updates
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

  // ── Frame handlers ─────────────────────────────────────────────────────────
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
    } catch (err: any) { alert(err.message); }
    finally { setFrameSubmitting(false); }
  };

  const handleDeleteFrame = async (id: number) => {
    if (!confirm("Delete this frame and all associated mockups?")) return;
    try {
      const res = await fetch(`http://localhost:8000/api/admin/frames/${id}`, {
        method: "DELETE", headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to delete frame");
      fetchData();
    } catch (err: any) { alert(err.message); }
  };

  const handleUploadMockup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mockupName || !mockupFrameId || !mockupFile) {
      setMockupError("Please fill out all fields and select a PSD file"); return;
    }
    setMockupSubmitting(true); setMockupError(null); setMockupSuccess(false);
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
      setTimeout(() => { setMockupDialogOpen(false); setMockupSuccess(false); fetchData(); }, 1500);
    } catch (err: any) { setMockupError(err.message); }
    finally { setMockupSubmitting(false); }
  };

  const handleDeleteMockup = async (id: number) => {
    if (!confirm("Delete this mockup template?")) return;
    try {
      const res = await fetch(`http://localhost:8000/api/admin/mockups/${id}`, {
        method: "DELETE", headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to delete mockup");
      fetchData();
    } catch (err: any) { alert(err.message); }
  };

  // Group list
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
      <div className="min-h-screen bg-[#080808] text-white flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
        <span className="text-sm text-white/40 tracking-wider">Loading Admin Dashboard...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080808] text-white pb-20">
      {/* Navbar */}
      <header className="h-14 flex items-center justify-between px-6 glass border-b border-white/[0.06] sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-1.5 text-xs text-white/40 hover:text-white transition-colors group">
            <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
            Exit Admin
          </Link>
          <span className="text-white/20">|</span>
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-indigo-400" />
            <span className="text-sm font-semibold text-white">TerraInk Admin</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[11px] text-white/30 hidden sm:block">{user?.email}</span>
          <button
            onClick={() => { logout(); router.push("/auth"); }}
            className="flex items-center gap-1.5 text-xs text-white/30 hover:text-red-400 px-2.5 py-1.5 rounded-md hover:bg-red-500/10 transition-all"
          >
            <LogOut className="w-3.5 h-3.5" />
            Log Out
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 mt-8">
        {error && (
          <div className="mb-5 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-medium">
            {error}
          </div>
        )}

        {/* Tab navigation */}
        <div className="flex items-center gap-1 mb-8 p-1 rounded-xl glass border border-white/[0.06] w-fit">
          <button
            onClick={() => setActiveTab("frames")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === "frames" ? "bg-white/[0.09] text-white" : "text-white/40 hover:text-white/70"
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            Frames & Mockups
          </button>
          <button
            onClick={() => setActiveTab("themes")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === "themes" ? "bg-white/[0.09] text-white" : "text-white/40 hover:text-white/70"
            }`}
          >
            <Palette className="w-4 h-4" />
            Map Themes
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${
              activeTab === "themes" ? "bg-indigo-500/20 text-indigo-400" : "bg-white/[0.06] text-white/30"
            }`}>
              {enabledCount} on
            </span>
          </button>
        </div>

        {/* ── FRAMES TAB ──────────────────────────────────────────────── */}
        {activeTab === "frames" && (
          <div className="anim-up">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-2xl font-bold tracking-tight">Frames & Mockups</h1>
                <p className="text-sm text-white/40 mt-0.5">Configure frame products and upload PSD room scene templates.</p>
              </div>
              <div className="flex gap-2">
                <Dialog open={frameDialogOpen} onOpenChange={setFrameDialogOpen}>
                  <DialogTrigger
                    render={
                      <button className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.06] border border-white/[0.08] hover:bg-white/[0.09] text-sm font-medium text-white/70 hover:text-white transition-all">
                        <Plus className="w-4 h-4" />
                        Add Frame
                      </button>
                    }
                  />
                  <DialogContent className="bg-[#111111] border-white/[0.08] text-white">
                    <form onSubmit={handleCreateFrame}>
                      <DialogHeader>
                        <DialogTitle>Add Frame Style</DialogTitle>
                        <DialogDescription className="text-white/40">
                          Create a new frame product category (e.g. Oak Wood Frame).
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                        <div className="space-y-1.5">
                          <Label className="text-[10px] font-semibold text-white/35 uppercase tracking-widest">Frame Name</Label>
                          <Input value={frameName} onChange={(e) => setFrameName(e.target.value)} placeholder="e.g., Oak Wood Frame" className="bg-white/[0.04] border-white/[0.08] text-white" required />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-[10px] font-semibold text-white/35 uppercase tracking-widest">Description</Label>
                          <Input value={frameDesc} onChange={(e) => setFrameDesc(e.target.value)} placeholder="Fine-grained oak with plexiglass" className="bg-white/[0.04] border-white/[0.08] text-white" />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-[10px] font-semibold text-white/35 uppercase tracking-widest">Price Modifier (USD)</Label>
                          <Input type="number" step="0.01" value={framePrice} onChange={(e) => setFramePrice(e.target.value)} placeholder="0.00" className="bg-white/[0.04] border-white/[0.08] text-white" />
                        </div>
                      </div>
                      <DialogFooter>
                        <button type="submit" disabled={frameSubmitting} className="w-full h-10 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-all disabled:opacity-50 flex items-center justify-center">
                          {frameSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save Frame Style"}
                        </button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>

                <Dialog open={mockupDialogOpen} onOpenChange={setMockupDialogOpen}>
                  <DialogTrigger
                    render={
                      <button className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white transition-all">
                        <UploadCloud className="w-4 h-4" />
                        Upload PSD
                      </button>
                    }
                  />
                  <DialogContent className="bg-[#111111] border-white/[0.08] text-white max-w-lg">
                    <form onSubmit={handleUploadMockup}>
                      <DialogHeader>
                        <DialogTitle>Upload PSD Mockup</DialogTitle>
                        <DialogDescription className="text-white/40">
                          Upload a .psd with a <strong className="text-white/60">@design</strong> smart object layer.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                        {mockupError && (
                          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs">{mockupError}</div>
                        )}
                        {mockupSuccess && (
                          <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20 text-green-400 text-xs flex items-center gap-2">
                            <CheckCircle className="w-4 h-4" /> PSD processed successfully!
                          </div>
                        )}
                        <div className="space-y-1.5">
                          <Label className="text-[10px] font-semibold text-white/35 uppercase tracking-widest">Scene Name</Label>
                          <Input value={mockupName} onChange={(e) => setMockupName(e.target.value)} placeholder="e.g., Cozy Living Room" className="bg-white/[0.04] border-white/[0.08] text-white" required disabled={mockupSubmitting} />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-[10px] font-semibold text-white/35 uppercase tracking-widest">Frame Style</Label>
                          <Select value={mockupFrameId} onValueChange={(v) => setMockupFrameId(v || "")} disabled={mockupSubmitting}>
                            <SelectTrigger className="bg-white/[0.04] border-white/[0.08] text-white">
                              <SelectValue placeholder="Select frame category" />
                            </SelectTrigger>
                            <SelectContent className="bg-[#1a1a1a] border-white/[0.08] text-white">
                              {frames.map((f) => (
                                <SelectItem key={f.id} value={f.id.toString()}>{f.name} (+${f.price_usd})</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-[10px] font-semibold text-white/35 uppercase tracking-widest">PSD File</Label>
                          <div className="relative border border-dashed border-white/[0.1] rounded-xl p-8 bg-white/[0.02] hover:bg-white/[0.04] hover:border-white/[0.2] transition-all text-center cursor-pointer">
                            <input type="file" accept=".psd" onChange={(e) => setMockupFile(e.target.files?.[0] || null)} className="absolute inset-0 opacity-0 cursor-pointer" disabled={mockupSubmitting} />
                            <UploadCloud className="w-7 h-7 text-white/20 mx-auto mb-2" />
                            {mockupFile ? (
                              <span className="text-xs text-indigo-400 font-semibold">{mockupFile.name} ({(mockupFile.size / (1024 * 1024)).toFixed(1)} MB)</span>
                            ) : (
                              <span className="text-xs text-white/30">Drop .psd here or click to browse</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <DialogFooter>
                        <button type="submit" disabled={mockupSubmitting} className="w-full h-10 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                          {mockupSubmitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Parsing Smart Layers...</> : "Upload & Parse PSD"}
                        </button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            </div>

            {/* Frames list */}
            <div className="space-y-4">
              {frames.length === 0 ? (
                <div className="text-center py-16 glass rounded-2xl border border-white/[0.06] text-white/30 text-sm">
                  No frames configured yet. Click <strong className="text-white/50">Add Frame</strong> to create your first frame product.
                </div>
              ) : (
                frames.map((frame) => (
                  <div key={frame.id} className="glass rounded-2xl border border-white/[0.06] overflow-hidden">
                    <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.06]">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <h3 className="font-semibold text-white">{frame.name}</h3>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-400 border border-indigo-500/25 font-semibold">
                            +${frame.price_usd.toFixed(2)}
                          </span>
                        </div>
                        <p className="text-xs text-white/40 mt-0.5">{frame.description || "No description"}</p>
                      </div>
                      <button
                        onClick={() => handleDeleteFrame(frame.id)}
                        className="p-2 rounded-lg text-white/20 hover:text-red-400 hover:bg-red-500/10 transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="px-5 py-4">
                      <p className="text-[10px] font-semibold text-white/30 uppercase tracking-widest mb-3">
                        Room Scenes ({frame.mockups.length})
                      </p>
                      {frame.mockups.length === 0 ? (
                        <div className="text-xs text-white/25 border border-dashed border-white/[0.06] p-5 rounded-xl text-center">
                          No room scenes yet. Upload a PSD and assign it to this frame.
                        </div>
                      ) : (
                        <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-9 gap-2">
                          {frame.mockups.map((m) => (
                            <div key={m.id} className="group relative rounded-xl overflow-hidden bg-white/[0.03] border border-white/[0.06] aspect-[4/3]">
                              {m.thumbnail_url ? (
                                <img src={`http://localhost:8000${m.thumbnail_url}`} alt={m.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-[9px] text-white/20">No thumb</div>
                              )}
                              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-1.5">
                                <span className="text-[9px] text-white/80 font-medium leading-none truncate">{m.name}</span>
                                <button onClick={() => handleDeleteMockup(m.id)} className="text-red-400 hover:text-red-300 shrink-0">
                                  <Trash2 className="w-3 h-3" />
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
          <div className="anim-up">
            {/* Header */}
            <div className="flex items-start justify-between mb-6">
              <div>
                <h1 className="text-2xl font-bold tracking-tight">Map Theme Manager</h1>
                <p className="text-sm text-white/40 mt-0.5">
                  Control which tile styles are available to customers in the designer.
                  <span className="ml-2 text-indigo-400 font-medium">{enabledCount} of {themes.length} enabled</span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => handleBulkToggle(false)} className="text-xs text-white/40 hover:text-white px-3 py-1.5 rounded-lg hover:bg-white/[0.05] transition-all">
                  Disable all
                </button>
                <button onClick={() => handleBulkToggle(true)} className="text-xs text-white/40 hover:text-white px-3 py-1.5 rounded-lg hover:bg-white/[0.05] transition-all">
                  Enable all
                </button>

                <button
                  onClick={handleCreateThemeClick}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white transition-all"
                >
                  <Plus className="w-4 h-4" />
                  Create Map Theme
                </button>

                <Dialog open={themeDialogOpen} onOpenChange={setThemeDialogOpen}>
                  <DialogContent className="bg-[#111111] border-white/[0.08] text-white max-w-lg max-h-[85vh] overflow-y-auto">
                    <form onSubmit={handleCreateTheme}>
                      <DialogHeader>
                        <DialogTitle>{editingThemeId ? "Edit Map Theme" : "Create Custom Map Theme"}</DialogTitle>
                        <DialogDescription className="text-white/40">
                          {editingThemeId ? "Update settings for this map style configuration." : "Register a new custom tile source to serve as a map style."}
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                        {themeError && (
                          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs">{themeError}</div>
                        )}
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <Label className="text-[10px] font-semibold text-white/35 uppercase tracking-widest">Theme ID (Unique)</Label>
                            <Input value={newThemeId} onChange={(e) => setNewThemeId(e.target.value)} placeholder="e.g. midnight-gold" className="bg-white/[0.04] border-white/[0.08] text-white disabled:opacity-50" required disabled={!!editingThemeId} />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-[10px] font-semibold text-white/35 uppercase tracking-widest">Display Label</Label>
                            <Input value={newThemeLabel} onChange={(e) => setNewThemeLabel(e.target.value)} placeholder="e.g. Midnight Gold" className="bg-white/[0.04] border-white/[0.08] text-white" required />
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-[10px] font-semibold text-white/35 uppercase tracking-widest">Description</Label>
                          <Input value={newThemeDesc} onChange={(e) => setNewThemeDesc(e.target.value)} placeholder="Dark mode styling with clean labels" className="bg-white/[0.04] border-white/[0.08] text-white" />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <Label className="text-[10px] font-semibold text-white/35 uppercase tracking-widest">Category / Group</Label>
                            <Select value={newThemeGroup} onValueChange={(val) => setNewThemeGroup(val || "Custom")}>
                              <SelectTrigger className="bg-white/[0.04] border-white/[0.08] text-white">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="bg-[#1a1a1a] border-white/[0.08] text-white">
                                <SelectItem value="CartoDB">CartoDB</SelectItem>
                                <SelectItem value="Stadia / Stamen">Stadia / Stamen</SelectItem>
                                <SelectItem value="ESRI / ArcGIS">ESRI / ArcGIS</SelectItem>
                                <SelectItem value="Specialty">Specialty</SelectItem>
                                <SelectItem value="Custom">Custom</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-[10px] font-semibold text-white/35 uppercase tracking-widest">Mode</Label>
                            <Select value={newThemeIsDark ? "dark" : "light"} onValueChange={(v) => setNewThemeIsDark(v === "dark")}>
                              <SelectTrigger className="bg-white/[0.04] border-white/[0.08] text-white">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="bg-[#1a1a1a] border-white/[0.08] text-white">
                                <SelectItem value="light">Light Mode</SelectItem>
                                <SelectItem value="dark">Dark Mode</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 border-t border-white/[0.04] pt-3.5">
                          <div className="space-y-1">
                            <Label className="text-[9px] font-semibold text-white/40 uppercase tracking-wider block">Land / Ground</Label>
                            <input
                              type="color"
                              value={customBgColor}
                              onChange={(e) => setCustomBgColor(e.target.value)}
                              className="w-10 h-8 rounded border border-white/10 bg-transparent cursor-pointer"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[9px] font-semibold text-white/40 uppercase tracking-wider block">Water</Label>
                            <input
                              type="color"
                              value={customWaterColor}
                              onChange={(e) => setCustomWaterColor(e.target.value)}
                              className="w-10 h-8 rounded border border-white/10 bg-transparent cursor-pointer"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[9px] font-semibold text-white/40 uppercase tracking-wider block">Parks / Forests</Label>
                            <input
                              type="color"
                              value={customParkColor}
                              disabled={!customShowParks}
                              onChange={(e) => setCustomParkColor(e.target.value)}
                              className="w-10 h-8 rounded border border-white/10 bg-transparent cursor-pointer disabled:opacity-40"
                            />
                          </div>
                        </div>

                        {/* Toggles for layers visibility */}
                        <div className="grid grid-cols-2 gap-3 border-t border-white/[0.04] pt-3">
                          <div className="space-y-1.5">
                            <Label className="text-[10px] font-semibold text-white/35 uppercase tracking-widest">Show Parks</Label>
                            <Select value={customShowParks ? "yes" : "no"} onValueChange={(v) => setCustomShowParks(v === "yes")}>
                              <SelectTrigger className="bg-white/[0.04] border-white/[0.08] text-white">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="bg-[#1a1a1a] border-white/[0.08] text-white">
                                <SelectItem value="yes">Visible</SelectItem>
                                <SelectItem value="no">Hidden</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-[10px] font-semibold text-white/35 uppercase tracking-widest">Show Labels</Label>
                            <Select value={customShowLabels ? "yes" : "no"} onValueChange={(v) => setCustomShowLabels(v === "yes")}>
                              <SelectTrigger className="bg-white/[0.04] border-white/[0.08] text-white">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="bg-[#1a1a1a] border-white/[0.08] text-white">
                                <SelectItem value="yes">Visible</SelectItem>
                                <SelectItem value="no">Hidden</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        {customShowLabels && (
                          <div className="grid grid-cols-2 gap-3 border-t border-white/[0.04] pt-3">
                            <div className="space-y-1.5">
                              <Label className="text-[10px] font-semibold text-white/35 uppercase tracking-widest">Label Font</Label>
                              <Select value={customLabelFont} onValueChange={(v) => setCustomLabelFont(v || "sans-serif")}>
                                <SelectTrigger className="bg-white/[0.04] border-white/[0.08] text-white">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="bg-[#1a1a1a] border-white/[0.08] text-white">
                                  <SelectItem value="sans-serif">Sans-Serif</SelectItem>
                                  <SelectItem value="serif">Serif</SelectItem>
                                  <SelectItem value="monospace">Monospace</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div className="space-y-1">
                                <Label className="text-[9px] font-semibold text-white/40 uppercase tracking-wider block">Text Color</Label>
                                <input
                                  type="color"
                                  value={customLabelColor}
                                  onChange={(e) => setCustomLabelColor(e.target.value)}
                                  className="w-10 h-8 rounded border border-white/10 bg-transparent cursor-pointer"
                                />
                              </div>
                              <div className="space-y-1">
                                <Label className="text-[9px] font-semibold text-white/40 uppercase tracking-wider block">Halo Color</Label>
                                <input
                                  type="color"
                                  value={customLabelHaloColor}
                                  onChange={(e) => setCustomLabelHaloColor(e.target.value)}
                                  className="w-10 h-8 rounded border border-white/10 bg-transparent cursor-pointer"
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-3 border-t border-white/[0.04] pt-3">
                          <div className="space-y-1">
                            <div className="flex justify-between items-center mb-1">
                              <Label className="text-[9px] font-semibold text-white/40 uppercase tracking-wider">Minor Roads</Label>
                              <input
                                type="color"
                                value={customRoadMinorColor}
                                onChange={(e) => setCustomRoadMinorColor(e.target.value)}
                                className="w-5 h-5 rounded bg-transparent cursor-pointer"
                              />
                            </div>
                            <div className="flex items-center gap-2">
                              <input
                                type="range"
                                min="0.3"
                                max="4"
                                step="0.1"
                                value={customRoadMinorWidth}
                                onChange={(e) => setCustomRoadMinorWidth(parseFloat(e.target.value))}
                                className="flex-1 accent-indigo-500 bg-white/10 h-1 rounded-lg"
                              />
                              <span className="text-[9px] font-mono text-white/30">{customRoadMinorWidth}px</span>
                            </div>
                          </div>

                          <div className="space-y-1">
                            <div className="flex justify-between items-center mb-1">
                              <Label className="text-[9px] font-semibold text-white/40 uppercase tracking-wider">Major Roads</Label>
                              <input
                                type="color"
                                value={customRoadMajorColor}
                                onChange={(e) => setCustomRoadMajorColor(e.target.value)}
                                className="w-5 h-5 rounded bg-transparent cursor-pointer"
                              />
                            </div>
                            <div className="flex items-center gap-2">
                              <input
                                type="range"
                                min="0.8"
                                max="8"
                                step="0.2"
                                value={customRoadMajorWidth}
                                onChange={(e) => setCustomRoadMajorWidth(parseFloat(e.target.value))}
                                className="flex-1 accent-indigo-500 bg-white/10 h-1 rounded-lg"
                              />
                              <span className="text-[9px] font-mono text-white/30">{customRoadMajorWidth}px</span>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 border-t border-white/[0.04] pt-3">
                          <div className="space-y-1.5">
                            <Label className="text-[10px] font-semibold text-white/35 uppercase tracking-widest">Road Cap style</Label>
                            <Select value={customRoadCap} onValueChange={(v) => setCustomRoadCap(v || "round")}>
                              <SelectTrigger className="bg-white/[0.04] border-white/[0.08] text-white">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="bg-[#1a1a1a] border-white/[0.08] text-white">
                                <SelectItem value="round">Round Ends (Organic)</SelectItem>
                                <SelectItem value="square">Square Ends (Architectural)</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 border-t border-white/[0.04] pt-3">
                          <div className="space-y-1.5">
                            <Label className="text-[10px] font-semibold text-white/35 uppercase tracking-widest">Show Buildings</Label>
                            <Select value={customShowBuildings ? "yes" : "no"} onValueChange={(v) => setCustomShowBuildings(v === "yes")}>
                              <SelectTrigger className="bg-white/[0.04] border-white/[0.08] text-white">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="bg-[#1a1a1a] border-white/[0.08] text-white">
                                <SelectItem value="yes">Visible</SelectItem>
                                <SelectItem value="no">Hidden</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          {customShowBuildings && (
                            <div className="space-y-1.5">
                              <Label className="text-[10px] font-semibold text-white/35 uppercase tracking-widest">3D Buildings (Extrude)</Label>
                              <Select value={customExtrudeBuildings ? "yes" : "no"} onValueChange={(v) => setCustomExtrudeBuildings(v === "yes")}>
                                <SelectTrigger className="bg-white/[0.04] border-white/[0.08] text-white">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="bg-[#1a1a1a] border-white/[0.08] text-white">
                                  <SelectItem value="yes">3D Extruded</SelectItem>
                                  <SelectItem value="no">Flat 2D Footprints</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          )}
                        </div>

                        {customShowBuildings && (
                          <div className="grid grid-cols-2 gap-3 border-t border-white/[0.04] pt-3">
                            <div className="space-y-1">
                              <Label className="text-[9px] font-semibold text-white/40 uppercase tracking-wider block mb-1">Building Color</Label>
                              <div className="flex items-center gap-2">
                                <input
                                  type="color"
                                  value={customBuildingColor}
                                  onChange={(e) => setCustomBuildingColor(e.target.value)}
                                  className="w-8 h-8 rounded border border-white/10 bg-transparent cursor-pointer"
                                />
                                <span className="text-[10px] font-mono text-white/30">{customBuildingColor}</span>
                              </div>
                            </div>
                            <div className="space-y-1">
                              <Label className="text-[9px] font-semibold text-white/40 uppercase tracking-wider block mb-1">Building Opacity</Label>
                              <div className="flex items-center gap-2">
                                <input
                                  type="range"
                                  min="0.1"
                                  max="1"
                                  step="0.1"
                                  value={customBuildingOpacity}
                                  onChange={(e) => setCustomBuildingOpacity(parseFloat(e.target.value))}
                                  className="flex-1 accent-indigo-500 bg-white/10 h-1 rounded-lg"
                                />
                                <span className="text-[9px] font-mono text-white/30">{customBuildingOpacity}</span>
                              </div>
                            </div>
                          </div>
                        )}

                        <details className="group border-t border-white/[0.04] pt-2">
                          <summary className="flex items-center justify-between text-[10px] text-white/40 font-semibold cursor-pointer uppercase tracking-widest hover:text-white/60 select-none py-1">
                            Advanced Code Overrides (JS)
                            <Plus className="w-3.5 h-3.5 group-open:hidden" />
                            <X className="w-3.5 h-3.5 hidden group-open:block" />
                          </summary>
                          <div className="pt-2 space-y-1.5">
                            <Label className="text-[8px] text-white/30 uppercase font-bold tracking-wider block">Custom JavaScript overrides (with `map` context)</Label>
                            <textarea
                              value={customAdvancedJs}
                              onChange={(e) => setCustomAdvancedJs(e.target.value)}
                              placeholder="// custom logic: e.g.&#13;map.setPaintProperty('building', 'fill-color', '#ff0000');"
                              className="w-full h-24 bg-black/40 border border-white/[0.08] rounded-lg p-2 text-[10px] font-mono text-indigo-200 outline-none resize-y"
                            />
                          </div>
                        </details>
                      </div>
                      <DialogFooter>
                        <button type="submit" disabled={themeSubmitting} className="w-full h-10 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                          {themeSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : (editingThemeId ? "Update Style" : "Save New Style")}
                        </button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            </div>

            {/* Info banner */}
            <div className="flex items-start gap-3 p-4 rounded-xl bg-indigo-500/8 border border-indigo-500/15 text-indigo-300/80 text-xs mb-6">
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-indigo-400" />
              <div>
                <p className="font-semibold text-indigo-300 mb-0.5">Creating custom tile styles</p>
                <p>You can use standard OpenStreetMap tile servers, MapTiler endpoints, custom server maps, or specialized raster providers. Once saved, custom themes are stored in the SQLite database and served globally to all clients instantly.</p>
              </div>
            </div>

            {/* Search */}
            <div className="relative mb-6">
              <input
                type="text"
                placeholder="Filter themes..."
                value={themeSearch}
                onChange={(e) => setThemeSearch(e.target.value)}
                className="w-full bg-white/[0.03] border border-white/[0.07] rounded-xl pl-4 pr-10 py-2.5 text-sm text-white placeholder-white/25 outline-none focus:border-indigo-500/40 transition-all"
              />
              {themeSearch && (
                <button onClick={() => setThemeSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Theme groups list */}
            {loadingThemes ? (
              <div className="flex justify-center items-center py-20">
                <Loader2 className="w-6 h-6 animate-spin text-white/20" />
              </div>
            ) : (
              <div className="space-y-6">
                {themeGroups.map((group) => {
                  const groupThemes = filteredThemes.filter((t) => t.group === group);
                  if (groupThemes.length === 0) return null;
                  const groupEnabled = groupThemes.filter((t) => t.enabled).length;

                  return (
                    <div key={group}>
                      {/* Group header */}
                      <div className="flex items-center justify-between mb-2 px-1">
                        <div className="flex items-center gap-2.5">
                          <span className="text-xs font-bold text-white/70">{group}</span>
                          <span className="text-[9px] text-white/30 font-medium">{groupEnabled}/{groupThemes.length} enabled</span>
                        </div>
                      </div>

                      {/* Theme cards list */}
                      <div className="grid grid-cols-1 gap-2">
                        {groupThemes.map((theme) => {
                          return (
                            <div
                              key={theme.id}
                              className={`flex items-center gap-4 p-3 rounded-xl border transition-all ${
                                theme.enabled
                                  ? "bg-white/[0.035] border-white/[0.08]"
                                  : "bg-white/[0.01] border-white/[0.04] opacity-50"
                              }`}
                            >
                              {/* Swatches */}
                              <div className="flex gap-1 shrink-0">
                                {theme.swatchColors.map((c, i) => (
                                  <div key={i} className="w-5 h-8 rounded" style={{ background: c }} />
                                ))}
                              </div>

                              {/* Info */}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className={`text-sm font-medium ${theme.enabled ? "text-white" : "text-white/40"}`}>
                                    {theme.label}
                                  </span>
                                  {theme.isDark && (
                                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-neutral-700/40 text-white/40 font-medium">dark</span>
                                  )}
                                </div>
                                <p className="text-[10px] text-white/30 leading-tight mt-0.5">{theme.desc}</p>
                              </div>

                              {/* Tile URL */}
                              <div className="hidden lg:flex items-center gap-1.5 max-w-[240px] truncate">
                                <code className="text-[9px] text-white/20 font-mono truncate">{theme.tileUrl.replace("https://", "").split("/")[0]}</code>
                              </div>

                              {/* Actions: edit/delete buttons for Custom themes only */}
                              {theme.group === "Custom" && (
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    onClick={() => handleEditThemeClick(theme)}
                                    className="p-2 rounded-lg text-white/25 hover:text-indigo-400 hover:bg-indigo-500/10 transition-all shrink-0"
                                    title="Edit Style Settings"
                                  >
                                    <Edit className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteTheme(theme.id)}
                                    className="p-2 rounded-lg text-white/25 hover:text-red-400 hover:bg-red-500/10 transition-all shrink-0"
                                    title="Delete Theme"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              )}

                              {/* Toggle Switch */}
                              <button
                                onClick={() => handleToggleTheme(theme.id, theme.enabled)}
                                className={`shrink-0 w-10 h-5 rounded-full transition-all relative ${theme.enabled ? "bg-indigo-500" : "bg-white/[0.1]"}`}
                              >
                                <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${theme.enabled ? "left-5" : "left-0.5"}`} />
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

            {/* Attribution footer links */}
            <div className="mt-10 pt-6 border-t border-white/[0.06]">
              <p className="text-[10px] font-semibold text-white/25 uppercase tracking-widest mb-3">Attributions & Terms</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {[
                  { name: "CartoDB Maps", url: "https://carto.com/attributions", note: "Raster base tiles" },
                  { name: "Stadia / Stamen", url: "https://stadiamaps.com", note: "Artistic styles" },
                  { name: "ESRI Maps", url: "https://www.esri.com", note: "Authoritative maps" },
                  { name: "OpenTopoMap", url: "https://opentopomap.org", note: "Elevation details" },
                ].map((p) => (
                  <a key={p.name} href={p.url} target="_blank" rel="noopener noreferrer"
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-white/[0.02] border border-white/[0.05] hover:bg-white/[0.04] transition-all"
                  >
                    <div>
                      <p className="text-[11px] font-medium text-white/60">{p.name}</p>
                      <p className="text-[9px] text-white/25">{p.note}</p>
                    </div>
                    <ExternalLink className="w-3 h-3 text-white/20 shrink-0" />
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
