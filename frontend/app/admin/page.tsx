"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ThemePreview } from "@/components/admin/ThemePreview";
import {
  Loader2, Plus, Trash2, ArrowLeft, UploadCloud, Shield, LogOut,
  CheckCircle, LayoutGrid, Palette, Eye, EyeOff, Info, ExternalLink,
  Check, X, Edit, Sliders, LayoutDashboard, Settings, Package, Compass
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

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

type AdminTab = "overview" | "themes" | "frames";

export default function AdminPage() {
  const router = useRouter();
  const { user, token, logout, loading: authLoading } = useAuth();

  const [activeTab, setActiveTab] = useState<AdminTab>("overview");

  // Frames state
  const [frames, setFrames] = useState<Frame[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [frameName, setFrameName] = useState("");
  const [frameDesc, setFrameDesc] = useState("");
  const [framePrice, setFramePrice] = useState("0.0");
  const [frameSubmitting, setFrameSubmitting] = useState(false);
  const [frameDialogOpen, setFrameDialogOpen] = useState(false);
  
  // Mockups state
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



  // AUTH GUARD IMPLEMENTATION
  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push("/sign-in");
      } else if (!user.isAdmin) {
        router.push("/dashboard");
      } else {
        fetchData();
        fetchThemes();
      }
    }
  }, [user, authLoading, router]);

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

  const handleEditThemeClick = (theme: MapTheme) => {
    router.push(`/admin/themes/create?id=${theme.id}`);
  };

  const handleCreateThemeClick = () => {
    router.push("/admin/themes/create");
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

  const totalMockupsCount = frames.reduce((acc, f) => acc + f.mockups.length, 0);

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center gap-3">
        <Loader2 className="size-8 animate-spin text-primary" />
        <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">Verifying admin rights...</span>
      </div>
    );
  }

  const initials = user?.email ? user.email.slice(0, 2).toUpperCase() : 'AD';

  return (
    <div className="flex min-h-dvh flex-col bg-secondary/30 md:flex-row">
      {/* ── Admin Sidebar ──────────────────────────────── */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-sidebar p-4 md:flex h-svh">
        <Link href="/" className="mb-6 flex items-center gap-2 px-2">
          <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Compass className="size-5" />
          </span>
          <span className="text-lg font-semibold tracking-tight">Meridian</span>
          <span className="text-[8px] border border-primary/30 text-primary bg-primary/10 font-bold rounded px-1 tracking-widest uppercase">Admin</span>
        </Link>

        <nav className="flex flex-col gap-1">
          <button
            onClick={() => setActiveTab("overview")}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors cursor-pointer",
              activeTab === "overview"
                ? "bg-accent font-medium text-accent-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <LayoutDashboard className="size-4" />
            Overview
          </button>
          <button
            onClick={() => setActiveTab("themes")}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors cursor-pointer",
              activeTab === "themes"
                ? "bg-accent font-medium text-accent-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <Palette className="size-4" />
            Map Themes
          </button>
          <button
            onClick={() => setActiveTab("frames")}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors cursor-pointer",
              activeTab === "frames"
                ? "bg-accent font-medium text-accent-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <LayoutGrid className="size-4" />
            Frames & Mockups
          </button>
        </nav>

        <Link
          href="/dashboard"
          className="mt-6 flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-primary font-semibold hover:bg-muted transition-colors"
        >
          <ArrowLeft className="size-4" />
          Back to Dashboard
        </Link>

        <div className="mt-auto flex flex-col gap-2 rounded-lg border border-border bg-card p-3">
          <div className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-medium text-primary">
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">Administrator</p>
              <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 text-xs font-bold text-red-500 border border-transparent hover:border-red-200/20 hover:bg-red-50/50 dark:hover:bg-red-950/20 py-2 rounded-lg transition-all cursor-pointer mt-1"
          >
            <LogOut className="size-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-3 md:hidden bg-sidebar w-full">
        <div className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Compass className="size-4" />
          </span>
          <span className="font-semibold tracking-tight">Meridian Admin</span>
        </div>
        <button
          onClick={logout}
          className="flex items-center gap-1.5 text-xs text-red-500 font-semibold px-2.5 py-1 rounded hover:bg-muted"
        >
          <LogOut className="size-4" />
        </button>
      </div>

      {/* Mobile Navigation Bar */}
      <div className="flex md:hidden border-b border-border bg-card p-2 gap-1.5 justify-around w-full">
        {["overview", "themes", "frames"].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab as AdminTab)}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-bold capitalize",
              activeTab === tab ? "bg-accent text-accent-foreground" : "text-muted-foreground"
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* ── Main Panel ─────────────────────────────────── */}
      <main className="flex-1 overflow-x-hidden">
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
          
          {/* TAB 1: OVERVIEW */}
          {activeTab === "overview" && (
            <div className="space-y-8 anim-up">
              <div>
                <h1 className="font-serif text-3xl tracking-tight sm:text-4xl">Admin Dashboard</h1>
                <p className="mt-1 text-muted-foreground text-sm font-medium">System overview metrics and logs.</p>
              </div>

              {/* Stats Card Grid */}
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Map themes</span>
                    <Palette className="size-4 text-primary" />
                  </div>
                  <p className="font-serif text-3xl tracking-tight">{themes.length}</p>
                  <p className="text-xs text-muted-foreground">{enabledCount} themes active</p>
                </div>

                <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Frames</span>
                    <LayoutGrid className="size-4 text-primary" />
                  </div>
                  <p className="font-serif text-3xl tracking-tight">{frames.length}</p>
                  <p className="text-xs text-muted-foreground">Framing options</p>
                </div>

                <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Mockup scenes</span>
                    <UploadCloud className="size-4 text-primary" />
                  </div>
                  <p className="font-serif text-3xl tracking-tight">{totalMockupsCount}</p>
                  <p className="text-xs text-muted-foreground">PSD Smart Mockups</p>
                </div>

                <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Database engine</span>
                    <Shield className="size-4 text-primary" />
                  </div>
                  <p className="font-serif text-3xl tracking-tight">PG</p>
                  <p className="text-xs text-muted-foreground">PostgreSQL Active</p>
                </div>
              </div>

              {/* General System Information Banner */}
              <div className="flex items-start gap-4 p-5 rounded-xl bg-accent/30 border border-border text-sm leading-relaxed text-muted-foreground">
                <Info className="size-5 shrink-0 text-primary mt-0.5" />
                <div>
                  <p className="font-semibold text-foreground mb-1">PostgreSQL Database Connection</p>
                  <p>TerraInk is now connected to PostgreSQL. The schema has been successfully migrated, and all 6 tables ('custom_map_themes', 'frames', 'mockups', 'users', 'saved_designs', 'orders') are active. Changes made in this panel sync to the database instantly.</p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: MAP THEMES */}
          {activeTab === "themes" && (
            <div className="space-y-6 anim-up">
              <div className="flex items-center justify-between border-b border-border pb-4">
                <div>
                  <h1 className="font-serif text-3xl tracking-tight">Map Styles</h1>
                  <p className="mt-1 text-muted-foreground text-sm font-medium">Activate/deactivate vector themes or create custom overlays.</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleBulkToggle(false)} className="text-xs font-semibold px-3 py-2 rounded-lg border border-border hover:bg-muted transition-colors cursor-pointer">
                    Disable all
                  </button>
                  <button onClick={() => handleBulkToggle(true)} className="text-xs font-semibold px-3 py-2 rounded-lg border border-border hover:bg-muted transition-colors cursor-pointer">
                    Enable all
                  </button>
                  <button
                    onClick={handleCreateThemeClick}
                    className="flex items-center gap-1.5 text-xs font-bold bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2.5 rounded-xl cursor-pointer"
                  >
                    <Plus className="size-4" />
                    New theme
                  </button>
                </div>
              </div>



              {/* Theme search filter */}
              <div className="relative">
                <input
                  type="text"
                  placeholder="Filter themes..."
                  value={themeSearch}
                  onChange={(e) => setThemeSearch(e.target.value)}
                  className="w-full bg-card border border-border rounded-xl pl-4 pr-10 py-2.5 text-sm placeholder-muted-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 font-medium"
                />
                {themeSearch && (
                  <button onClick={() => setThemeSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                    <X className="size-4" />
                  </button>
                )}
              </div>

              {/* Themes list */}
              {loadingThemes ? (
                <div className="flex justify-center items-center py-20">
                  <Loader2 className="size-6 animate-spin text-muted-foreground" />
                </div>
              ) : (
                <div className="space-y-6">
                  {themeGroups.map((group) => {
                    const groupThemes = filteredThemes.filter((t) => t.group === group);
                    if (groupThemes.length === 0) return null;
                    const groupEnabled = groupThemes.filter((t) => t.enabled).length;

                    return (
                      <div key={group} className="space-y-2">
                        <div className="flex items-center justify-between border-b border-border pb-1.5 px-1">
                          <span className="text-xs font-bold text-muted-foreground">{group}</span>
                          <span className="text-[10px] text-muted-foreground/60 font-semibold">{groupEnabled}/{groupThemes.length} active</span>
                        </div>

                        <div className="grid gap-2">
                          {groupThemes.map((theme) => (
                            <div
                              key={theme.id}
                              className={cn(
                                "flex items-center gap-4 p-3.5 rounded-xl border bg-card transition-all",
                                theme.enabled ? "border-border" : "border-border/40 opacity-55"
                              )}
                            >
                              <div className="flex gap-1 shrink-0 bg-secondary/50 p-0.5 rounded-lg border border-border">
                                {theme.swatchColors.map((c, i) => (
                                  <div key={i} className="size-4.5 rounded-md border border-black/15 shadow-sm" style={{ background: c }} />
                                ))}
                              </div>

                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-semibold">{theme.label}</span>
                                  {theme.isDark && (
                                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-bold uppercase tracking-wider border border-border">dark</span>
                                  )}
                                </div>
                                <p className="text-xs text-muted-foreground mt-0.5">{theme.desc || "No description provided."}</p>
                              </div>

                              {theme.group === "Custom" && (
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button onClick={() => handleEditThemeClick(theme)} className="p-2 rounded-lg text-muted-foreground hover:text-primary hover:bg-accent transition-colors cursor-pointer">
                                    <Edit className="size-4" />
                                  </button>
                                  <button onClick={() => handleDeleteTheme(theme.id)} className="p-2 rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-50/50 transition-colors cursor-pointer">
                                    <Trash2 className="size-4" />
                                  </button>
                                </div>
                              )}

                              {/* Toggle switch */}
                              <button
                                onClick={() => handleToggleTheme(theme.id, theme.enabled)}
                                className={cn(
                                  "shrink-0 w-9 h-5 rounded-full relative transition-colors cursor-pointer",
                                  theme.enabled ? "bg-primary" : "bg-muted"
                                )}
                              >
                                <span className={cn("absolute top-0.5 size-4 bg-background rounded-full shadow transition-all", theme.enabled ? "left-4.5" : "left-0.5")} />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: FRAMES & MOCKUPS */}
          {activeTab === "frames" && (
            <div className="space-y-6 anim-up">
              <div className="flex items-center justify-between border-b border-border pb-4">
                <div>
                  <h1 className="font-serif text-3xl tracking-tight">Frames & Mockups</h1>
                  <p className="mt-1 text-muted-foreground text-sm font-medium">Manage pricing options or upload PSD smart overlays.</p>
                </div>
                <div className="flex gap-2">
                  <Dialog open={frameDialogOpen} onOpenChange={setFrameDialogOpen}>
                    <DialogTrigger
                      render={
                        <button className="flex items-center gap-1.5 text-xs font-bold border border-border hover:bg-muted px-4 py-2.5 rounded-xl cursor-pointer">
                          <Plus className="size-4" />
                          New frame
                        </button>
                      }
                    />
                    <DialogContent className="max-w-md rounded-2xl bg-card border-border">
                      <form onSubmit={handleCreateFrame}>
                        <DialogHeader>
                          <DialogTitle className="font-serif text-xl">Create Frame Category</DialogTitle>
                          <DialogDescription className="text-muted-foreground text-xs mt-0.5">
                            Set up frame options for physical orders.
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4 text-xs font-semibold text-muted-foreground">
                          <div className="space-y-1.5">
                            <Label>Frame name</Label>
                            <Input value={frameName} onChange={(e) => setFrameName(e.target.value)} placeholder="e.g. Mahogany Wood Frame" required />
                          </div>
                          <div className="space-y-1.5">
                            <Label>Description</Label>
                            <Input value={frameDesc} onChange={(e) => setFrameDesc(e.target.value)} placeholder="e.g. Solid mahogany with real framing borders" />
                          </div>
                          <div className="space-y-1.5">
                            <Label>Price Modifier (USD)</Label>
                            <Input type="number" step="0.01" value={framePrice} onChange={(e) => setFramePrice(e.target.value)} />
                          </div>
                        </div>
                        <DialogFooter>
                          <button type="submit" disabled={frameSubmitting} className="w-full h-10 rounded-xl bg-primary text-primary-foreground text-xs font-bold uppercase tracking-wider flex items-center justify-center cursor-pointer">
                            {frameSubmitting ? <Loader2 className="size-4 animate-spin" /> : "Save Frame Option"}
                          </button>
                        </DialogFooter>
                      </form>
                    </DialogContent>
                  </Dialog>

                  <Dialog open={mockupDialogOpen} onOpenChange={setMockupDialogOpen}>
                    <DialogTrigger
                      render={
                        <button className="flex items-center gap-1.5 text-xs font-bold bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2.5 rounded-xl cursor-pointer">
                          <UploadCloud className="size-4" />
                          Upload PSD
                        </button>
                      }
                    />
                    <DialogContent className="max-w-md rounded-2xl bg-card border-border">
                      <form onSubmit={handleUploadMockup}>
                        <DialogHeader>
                          <DialogTitle className="font-serif text-xl">Upload Mockup PSD</DialogTitle>
                          <DialogDescription className="text-muted-foreground text-xs mt-0.5">
                            Upload a Photoshop document containing a smart object layer named <code className="text-primary font-bold">@design</code>.
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4 text-xs font-semibold text-muted-foreground">
                          {mockupError && (
                            <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-center">{mockupError}</div>
                          )}
                          {mockupSuccess && (
                            <div className="p-3 rounded-xl bg-green-500/10 border border-green-500/20 text-green-600 text-center flex items-center justify-center gap-2">
                              <CheckCircle className="size-4" /> Mockup parsed successfully!
                            </div>
                          )}
                          <div className="space-y-1.5">
                            <Label>Mockup Scene Name</Label>
                            <Input value={mockupName} onChange={(e) => setMockupName(e.target.value)} placeholder="e.g. Elegant Living Room" required disabled={mockupSubmitting} />
                          </div>
                          <div className="space-y-1.5">
                            <Label>Link to Frame</Label>
                            <Select value={mockupFrameId} onValueChange={(v) => setMockupFrameId(v || "")} disabled={mockupSubmitting}>
                              <SelectTrigger>
                                <SelectValue placeholder="Select target frame" />
                              </SelectTrigger>
                              <SelectContent className="bg-popover border-border">
                                {frames.map((f) => (
                                  <SelectItem key={f.id} value={f.id.toString()}>{f.name} (+${f.price_usd})</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1.5">
                            <Label>PSD File</Label>
                            <div className="relative border border-dashed border-border rounded-xl p-8 bg-muted/20 hover:bg-muted/40 transition-colors text-center cursor-pointer">
                              <input type="file" accept=".psd" onChange={(e) => setMockupFile(e.target.files?.[0] || null)} className="absolute inset-0 opacity-0 cursor-pointer" disabled={mockupSubmitting} />
                              <UploadCloud className="size-8 text-muted-foreground mx-auto mb-2" />
                              {mockupFile ? (
                                <span className="text-xs text-primary font-bold">{mockupFile.name} ({(mockupFile.size / (1024 * 1024)).toFixed(1)} MB)</span>
                              ) : (
                                <span className="text-xs text-muted-foreground">Select Smart PSD File</span>
                              )}
                            </div>
                          </div>
                        </div>
                        <DialogFooter>
                          <button type="submit" disabled={mockupSubmitting} className="w-full h-10 rounded-xl bg-primary text-primary-foreground text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer">
                            {mockupSubmitting ? <><Loader2 className="size-4 animate-spin" /> Processing Smart PSD...</> : "Upload and parse"}
                          </button>
                        </DialogFooter>
                      </form>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>

              {/* Frames lists */}
              <div className="space-y-4">
                {frames.map((frame) => (
                  <div key={frame.id} className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
                    <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-muted/10">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <h3 className="font-semibold text-sm">{frame.name}</h3>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-primary/10 border border-primary/20 text-primary font-bold">
                            +${frame.price_usd.toFixed(2)} USD
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">{frame.description || "No description provided."}</p>
                      </div>
                      <button onClick={() => handleDeleteFrame(frame.id)} className="p-2 rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-50/55 transition-colors cursor-pointer">
                        <Trash2 className="size-4" />
                      </button>
                    </div>

                    <div className="px-5 py-4">
                      <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest mb-3">Linked Mockup Scenes ({frame.mockups.length})</p>
                      {frame.mockups.length === 0 ? (
                        <p className="text-xs text-muted-foreground/60 text-center py-4 border border-dashed border-border rounded-lg bg-secondary/10">No mockup scenes linked to this frame option.</p>
                      ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
                          {frame.mockups.map((m) => (
                            <div key={m.id} className="group relative rounded-lg overflow-hidden border border-border aspect-[4/3] bg-muted/40">
                              {m.thumbnail_url ? (
                                <img src={`http://localhost:8000${m.thumbnail_url}`} alt={m.name} className="size-full object-cover group-hover:scale-103 transition-transform" />
                              ) : (
                                <div className="size-full flex items-center justify-center text-[10px] text-muted-foreground font-semibold">Mockup</div>
                              )}
                              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-2">
                                <span className="text-[9px] text-white font-medium truncate max-w-[80%]">{m.name}</span>
                                <button onClick={() => handleDeleteMockup(m.id)} className="text-red-400 hover:text-red-300 transition-colors shrink-0">
                                  <Trash2 className="size-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
