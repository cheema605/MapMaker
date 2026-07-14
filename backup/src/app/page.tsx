"use client";

import { useState } from "react";
import Link from "next/link";
import { 
  Star, Map, Palette, Shield, ArrowRight, Layers, Sliders, 
  Check, Quote, ChevronRight, CornerDownRight, Landmark
} from "lucide-react";

export default function LandingPage() {
  const [activeThemeIndex, setActiveThemeIndex] = useState(0);

  const THEMES_SHOWCASE = [
    {
      name: "The Monolith",
      desc: "Ruthlessly clean B&W minimalism focusing on raw organic street grids.",
      bg: "bg-[#f9f9fb] text-zinc-900 border-zinc-200",
      accent: "bg-black",
      mapThumb: "https://tiles.openfreemap.org/styles/liberty",
      swatch: ["#f9f9fb", "#ffffff", "#000000"]
    },
    {
      name: "The Terminal",
      desc: "Cyberpunk neon green roads floating over deep terminal charcoal.",
      bg: "bg-[#0d1117] text-green-400 border-green-900/30",
      accent: "bg-[#00ff00]",
      swatch: ["#0d1117", "#30363d", "#00ff00"]
    },
    {
      name: "The Ashen Path",
      desc: "Dark cinematic fantasy style featuring gold text overlays on slate gray.",
      bg: "bg-[#1a1a1f] text-amber-400 border-amber-900/30",
      accent: "bg-amber-500",
      swatch: ["#1c1c1c", "#0f0f0f", "#8b0000"]
    },
    {
      name: "The Schematic",
      desc: "Precise drafting blueprint blue with crisp white structural lines.",
      bg: "bg-[#004da3] text-white border-blue-800",
      accent: "bg-white",
      swatch: ["#004da3", "#003b7e", "#ffffff"]
    }
  ];

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col font-sans antialiased overflow-x-hidden selection:bg-indigo-500/30 selection:text-white">
      {/* ── Navbar ────────────────────────────────────────── */}
      <header className="shrink-0 h-16 max-w-7xl w-full mx-auto flex items-center justify-between px-6 z-30">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center">
            <Star className="w-4 h-4 text-indigo-400 fill-indigo-400/10" />
          </div>
          <span className="font-display font-extrabold text-sm tracking-wide text-white uppercase">TerraInk</span>
        </div>

        <nav className="hidden md:flex items-center gap-8 text-xs font-bold uppercase tracking-wider text-zinc-400">
          <a href="#features" className="hover:text-white transition-colors">Features</a>
          <a href="#gallery" className="hover:text-white transition-colors">Map styles</a>
          <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
        </nav>

        <Link
          href="/editor"
          className="flex items-center gap-1.5 text-xs font-bold bg-zinc-100 hover:bg-white text-black px-4 py-2 rounded-xl active:scale-[0.98] transition-all shadow-md shadow-white/5"
        >
          <span>Start Designing</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </header>

      {/* ── Hero Section (Strict Viewport & Stack Rules) ──── */}
      <section className="relative max-w-7xl w-full mx-auto px-6 pt-16 md:pt-24 pb-16 flex flex-col md:flex-row items-center gap-12 min-h-[calc(100vh-4rem)]">
        {/* Ambient glow backgrounds */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-600/[0.02] rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-violet-600/[0.02] rounded-full blur-[120px] pointer-events-none" />

        {/* Copy Column (Max 4 Text Elements) */}
        <div className="flex-1 space-y-6 text-left max-w-xl">
          {/* 1. Eyebrow */}
          <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest block font-display">
            Premium Custom Cartography
          </span>
          
          {/* 2. Headline */}
          <h1 className="text-4xl md:text-6xl font-extrabold text-white tracking-tighter leading-none font-display">
            Archival map prints of places you love.
          </h1>
          
          {/* 3. Subtext (Max 20 words, strictly) */}
          <p className="text-zinc-400 text-sm font-medium leading-relaxed max-w-[65ch]">
            Design a museum-grade custom map poster of any city in the world. Framed in solid oak, shipped directly to you.
          </p>
          
          {/* 4. CTAs */}
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/editor"
              className="px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:scale-[0.98] text-white text-xs font-bold uppercase tracking-wider transition-all shadow-lg shadow-indigo-600/15 glow-btn"
            >
              Start Designing
            </Link>
            <a
              href="#gallery"
              className="px-5 py-3 rounded-xl bg-white/[0.02] border border-white/[0.06] hover:bg-white/[0.05] hover:border-white/[0.12] active:scale-[0.98] text-zinc-300 hover:text-white text-xs font-bold uppercase tracking-wider transition-all"
            >
              Explore Styles
            </a>
          </div>
        </div>

        {/* Visual Column */}
        <div className="flex-1 w-full max-w-lg md:max-w-none flex items-center justify-center">
          <div className="relative group p-1.5 bg-white/[0.01] border border-white/[0.05] rounded-3xl overflow-hidden shadow-2xl transition-all duration-500 hover:border-white/[0.1]">
            <img 
              src="/hero_mockup.png" 
              alt="Premium Tokyo oak-framed poster showcase" 
              className="w-full aspect-square md:aspect-auto md:h-[450px] object-cover rounded-2xl grayscale-[20%] group-hover:scale-[1.01] transition-transform duration-700"
            />
            {/* Vignette styling overlay */}
            <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/10 via-transparent to-black/10 rounded-2xl" />
          </div>
        </div>
      </section>

      {/* ── Credibility Wall (Trusted By / Logos) ────────── */}
      <section className="border-y border-white/[0.03] bg-[#0c0c0e]/30 py-8 shrink-0">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <span className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest font-mono">Powered by technology leaders</span>
          
          <div className="flex flex-wrap items-center gap-10 opacity-30 grayscale contrast-150">
            {/* Stripe */}
            <svg className="h-5 text-white fill-current" viewBox="0 0 80 34" xmlns="http://www.w3.org/2000/svg">
              <path d="M4.2 16.3c0-3.3 2.5-5.8 5.7-5.8 3 0 5.4 2 5.4 5.3v9h4.3v-9c0-5-3.8-8-8.7-8-3.4 0-6.1 1.5-7.4 3.7V8.3H0V34h4.2V16.3zm19.6-4.5c.3-1.6 1.7-2.6 3.5-2.6 2 0 3.2 1 3.2 2.6V34h4.2V21.7c0-4.3-3.1-7.2-7.4-7.2-2.7 0-4.7 1.2-5.7 3.3V3.7h-4.3V34h4.3l.3-22.2zM48 24.3c0 2.5 1.5 3.8 3.8 3.8 2.3 0 3.8-1.3 3.8-3.8V8.3h-4.3v15.7c0 .5-.3.8-.8.8s-.8-.3-.8-.8V8.3H41v16c0 5 3.4 8.2 8 8.2s8-3.2 8-8.2V8.3H53V24.3zm18-12c0-2.3 1.8-4.2 4.2-4.2s4.2 1.9 4.2 4.2S72.6 16.5 70.2 16.5s-4.2-1.9-4.2-4.2zM70.2 0c-3 0-5.5 2.5-5.5 5.5S67.2 11 70.2 11s5.5-2.5 5.5-5.5S73.2 0 70.2 0z"/>
            </svg>
            {/* MapLibre */}
            <span className="font-display font-black text-sm tracking-tighter text-white">MAPLIBRE</span>
            {/* OpenStreetMap */}
            <span className="font-display font-extrabold text-sm tracking-wider text-white">OSM DATA</span>
            {/* Next.js */}
            <span className="font-sans font-bold text-sm tracking-tight text-white">NEXT.JS</span>
          </div>
        </div>
      </section>

      {/* ── Features Bento Grid (2+3 Split structure) ────── */}
      <section id="features" className="max-w-7xl w-full mx-auto px-6 py-24 space-y-12">
        <div className="max-w-xl text-left">
          <h2 className="text-3xl font-extrabold text-white tracking-tighter font-display uppercase">Structural Engineering details</h2>
          <p className="text-zinc-500 text-xs font-semibold uppercase tracking-wider mt-1">Immaculate quality prints crafted for designers</p>
        </div>

        {/* 5 Cells, 2+3 Split layout */}
        <div className="grid grid-cols-1 md:grid-cols-6 gap-4.5">
          {/* Cell 1: 3-column wide (Featured, gradient bg) */}
          <div className="md:col-span-3 glass-panel rounded-3xl p-8 flex flex-col justify-between min-h-[220px] bg-gradient-to-br from-indigo-950/20 to-transparent">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center">
              <Layers className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="space-y-2">
              <h4 className="text-sm font-bold text-white uppercase tracking-wider">Crisp Vector Detailing</h4>
              <p className="text-xs text-zinc-400 leading-relaxed font-semibold">
                Printed on 240g heavy matte archival museum paper at 300 DPI. Pure pigment inks guarantee lifetime lightfastness and grid line sharpness.
              </p>
            </div>
          </div>

          {/* Cell 2: 3-column wide */}
          <div className="md:col-span-3 glass-panel rounded-3xl p-8 flex flex-col justify-between min-h-[220px]">
            <div className="w-10 h-10 rounded-xl bg-white/[0.02] border border-white/[0.06] flex items-center justify-center">
              <Sliders className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="space-y-2">
              <h4 className="text-sm font-bold text-white uppercase tracking-wider">Dynamic custom coloring</h4>
              <p className="text-xs text-zinc-400 leading-relaxed font-semibold">
                Adjust ground, water bodies, highways, minor paths, and structural layouts on the fly using SQLite-integrated customization color properties.
              </p>
            </div>
          </div>

          {/* Cell 3: 2-column wide */}
          <div className="md:col-span-2 glass-panel rounded-3xl p-8 flex flex-col justify-between min-h-[200px]">
            <span className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest font-mono">01 / Extrusions</span>
            <div className="space-y-2">
              <h4 className="text-sm font-bold text-white uppercase tracking-wider">3D Building Footprints</h4>
              <p className="text-xs text-zinc-400 leading-relaxed font-semibold">
                Toggle isometric 3D extrusions to render city skylines with volumetric height shading.
              </p>
            </div>
          </div>

          {/* Cell 4: 2-column wide */}
          <div className="md:col-span-2 glass-panel rounded-3xl p-8 flex flex-col justify-between min-h-[200px]">
            <span className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest font-mono">02 / Materials</span>
            <div className="space-y-2">
              <h4 className="text-sm font-bold text-white uppercase tracking-wider">Premium Solid Oak Trims</h4>
              <p className="text-xs text-zinc-400 leading-relaxed font-semibold">
                Framed in real wood: choose light natural oak, stained black ash, or clean raw canvas textures.
              </p>
            </div>
          </div>

          {/* Cell 5: 2-column wide */}
          <div className="md:col-span-2 glass-panel rounded-3xl p-8 flex flex-col justify-between min-h-[200px]">
            <span className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest font-mono">03 / Warp Engine</span>
            <div className="space-y-2">
              <h4 className="text-sm font-bold text-white uppercase tracking-wider">Live Warp Mockup Views</h4>
              <p className="text-xs text-zinc-400 leading-relaxed font-semibold">
                Instantly project map prints into photographic living rooms and bedroom showcase layouts.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Theme Showcase Carousel ──────────────────────── */}
      <section id="gallery" className="max-w-7xl w-full mx-auto px-6 py-24 border-t border-white/[0.03]">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 items-center">
          
          {/* Controls list */}
          <div className="space-y-6 text-left">
            <div className="space-y-1">
              <h2 className="text-3xl font-extrabold text-white tracking-tighter font-display uppercase">Map Styles Gallery</h2>
              <p className="text-zinc-500 text-xs font-semibold uppercase tracking-wider">Curated aesthetic foundations</p>
            </div>

            <div className="flex flex-col gap-2">
              {THEMES_SHOWCASE.map((theme, i) => (
                <button
                  key={theme.name}
                  onClick={() => setActiveThemeIndex(i)}
                  className={`w-full flex items-center justify-between p-4 rounded-2xl border text-left transition-all ${
                    activeThemeIndex === i
                      ? "bg-indigo-600/10 border-indigo-500/30 text-white"
                      : "bg-[#111114] border-white/[0.04] hover:bg-white/[0.02]"
                  }`}
                >
                  <span className="text-xs font-bold uppercase tracking-wider">{theme.name}</span>
                  <div className="flex items-center gap-1.5">
                    {theme.swatch.map((color, idx) => (
                      <span key={idx} className="w-2 h-2 rounded-full border border-black/20" style={{ backgroundColor: color }} />
                    ))}
                    <ChevronRight className={`w-3.5 h-3.5 ml-2 transition-transform ${activeThemeIndex === i ? "translate-x-0.5 text-indigo-400" : "text-zinc-650"}`} />
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Visual Showcase Card */}
          <div className="lg:col-span-2 flex flex-col items-center justify-center p-8 bg-[#0c0c0e]/60 border border-white/[0.04] rounded-3xl min-h-[280px]">
            <div className={`p-6 rounded-2xl border max-w-md w-full transition-all duration-500 anim-in ${THEMES_SHOWCASE[activeThemeIndex].bg}`}>
              <div className="flex items-center gap-2 mb-4">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: THEMES_SHOWCASE[activeThemeIndex].swatch[2] }} />
                <span className="text-[10px] font-bold uppercase tracking-widest font-mono">Active style profile</span>
              </div>
              <h3 className="text-lg font-bold uppercase tracking-wider font-display">{THEMES_SHOWCASE[activeThemeIndex].name}</h3>
              <p className="text-xs font-semibold leading-relaxed mt-2 opacity-70">
                {THEMES_SHOWCASE[activeThemeIndex].desc}
              </p>
              
              <div className="mt-6 flex items-center gap-1.5">
                <CornerDownRight className="w-4 h-4 text-indigo-400 shrink-0" />
                <Link href="/editor" className="text-[10px] font-bold uppercase tracking-widest text-indigo-400 hover:text-indigo-300 transition-colors">
                  Open design studio with theme
                </Link>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ── Testimonial Quote (Restrained display) ────────── */}
      <section className="max-w-3xl mx-auto px-6 py-20 text-center border-t border-white/[0.03] space-y-6">
        <Quote className="w-8 h-8 text-indigo-500/20 mx-auto" />
        <blockquote className="text-xl md:text-2xl font-semibold text-white tracking-tight leading-snug font-serif italic">
          "The print resolution is immaculate. The oak frame has a heavy, satisfying premium build."
        </blockquote>
        <div className="space-y-0.5 text-xs">
          <cite className="font-bold text-zinc-300 not-italic uppercase tracking-wider">Marcus Vance</cite>
          <p className="text-zinc-500 font-semibold uppercase tracking-widest text-[9px] mt-0.5">Principal Designer, Studio Mono</p>
        </div>
      </section>

      {/* ── Pricing Tiers ─────────────────────────────────── */}
      <section id="pricing" className="max-w-7xl w-full mx-auto px-6 py-24 border-t border-white/[0.03] space-y-12">
        <div className="text-center space-y-1">
          <h2 className="text-3xl font-extrabold text-white tracking-tighter font-display uppercase">Honest Pricing</h2>
          <p className="text-zinc-500 text-xs font-semibold uppercase tracking-wider">Museum-quality prints, zero markup additions</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
          {/* Tier 1 */}
          <div className="glass-panel rounded-3xl p-8 flex flex-col justify-between border border-white/[0.04]">
            <div className="space-y-4">
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Standard print</span>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-extrabold text-white font-display">$30</span>
                <span className="text-zinc-500 text-xs font-semibold uppercase tracking-wider">USD</span>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed font-semibold">
                An A2 size museum-quality print on 240g heavy matte archival paper. Packaged and shipped in solid cardboard safety tubes.
              </p>
            </div>
            
            <ul className="space-y-2 text-xs font-semibold text-zinc-400 pt-6">
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>300 DPI high-definition vector tiles</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>240g heavy matte museum paper</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>Global tracked packaging delivery</span>
              </li>
            </ul>

            <Link
              href="/editor"
              className="w-full h-11 rounded-xl bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.06] text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center mt-8 transition-colors"
            >
              Start designing print
            </Link>
          </div>

          {/* Tier 2 */}
          <div className="glass-panel rounded-3xl p-8 flex flex-col justify-between border border-indigo-500/25 bg-gradient-to-b from-indigo-950/10 to-transparent relative overflow-hidden">
            <div className="absolute top-0 right-0 bg-indigo-500/10 border-b border-l border-indigo-500/20 px-3 py-1 rounded-bl-xl text-[9px] font-bold uppercase tracking-wider text-indigo-400">
              Most Popular
            </div>

            <div className="space-y-4">
              <span className="text-[10px] font-bold text-indigo-450 uppercase tracking-widest font-mono">Bespoke oak framed</span>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-extrabold text-white font-display">$48</span>
                <span className="text-zinc-500 text-xs font-semibold uppercase tracking-wider">USD</span>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed font-semibold">
                An A2 size museum-quality print pre-mounted in a handcrafted solid natural oak frame. Safely packed in heavy wooden box armor.
              </p>
            </div>
            
            <ul className="space-y-2 text-xs font-semibold text-zinc-400 pt-6">
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>Real solid light natural oak framing</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>Heavy safety glass display visor</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>Rigid pre-mounting frame hangers</span>
              </li>
            </ul>

            <Link
              href="/editor"
              className="w-full h-11 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center mt-8 transition-all shadow-md shadow-indigo-600/10 glow-btn"
            >
              Start designing frame
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ────────────────────────────────────────── */}
      <footer className="shrink-0 border-t border-white/[0.04] bg-[#0c0c0e] py-12 text-zinc-500 text-xs font-semibold">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <Star className="w-4 h-4 text-zinc-650" />
            <span className="uppercase tracking-widest text-[10px] font-bold text-zinc-400 font-display">TerraInk</span>
          </div>

          <div className="flex flex-wrap gap-6 text-[10px] uppercase tracking-wider font-bold">
            <Link href="/auth" className="hover:text-zinc-350 transition-colors">Sign In</Link>
            <span className="text-zinc-800">|</span>
            <a href="https://carto.com/attributions" target="_blank" rel="noopener noreferrer" className="hover:text-zinc-350 transition-colors flex items-center gap-1">
              Tile attributions
            </a>
            <span className="text-zinc-800">|</span>
            <span>© 2026 TerraInk Custom Cartography. All rights reserved.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
