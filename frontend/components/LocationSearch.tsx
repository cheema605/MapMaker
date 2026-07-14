"use client";

import { useState } from "react";
import { Search, Loader2, MapPin, X } from "lucide-react";

interface LocationSearchProps {
  onSelectLocation: (lat: number, lng: number, name: string) => void;
}

export default function LocationSearch({ onSelectLocation }: LocationSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState(false);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5`
      );
      if (res.ok) {
        setResults(await res.json());
        setFocused(true);
      }
    } catch (err) { 
      console.error(err); 
    } finally { 
      setLoading(false); 
    }
  };

  const handleSelect = (item: any) => {
    const parts = item.display_name.split(",");
    onSelectLocation(
      parseFloat(item.lat), 
      parseFloat(item.lon), 
      `${parts[0]?.trim()}, ${parts[parts.length - 1]?.trim()}`
    );
    setQuery(parts[0]?.trim() || item.display_name);
    setResults([]);
    setFocused(false);
  };

  const clearQuery = () => {
    setQuery("");
    setResults([]);
  };

  return (
    <div className="relative w-full">
      <form onSubmit={handleSearch} className="relative flex items-center">
        <div className="absolute left-3.5 pointer-events-none flex items-center justify-center">
          {loading ? (
            <Loader2 className="w-4 h-4 text-indigo-400 animate-spin" />
          ) : (
            <Search className="w-4 h-4 text-zinc-500" />
          )}
        </div>
        
        <input
          type="text"
          placeholder="Search location (e.g., Paris, Manhattan)..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => { if (results.length > 0) setFocused(true); }}
          className="w-full bg-[#121215] border border-white/[0.06] rounded-xl pl-10 pr-20 py-3 text-xs text-zinc-100 placeholder-zinc-500 outline-none focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/10 transition-all duration-300 font-medium"
        />

        <div className="absolute right-2 flex items-center gap-1">
          {query && (
            <button
              type="button"
              onClick={clearQuery}
              className="p-1 rounded-md text-zinc-500 hover:text-zinc-300 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="submit"
            disabled={Boolean(loading) || !query.trim()}
            suppressHydrationWarning
            className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 disabled:hover:bg-zinc-800 text-zinc-300 hover:text-white text-[10px] font-semibold transition-all duration-300"
          >
            Search
          </button>
        </div>
      </form>

      {focused && results.length > 0 && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setFocused(false)} />
          <ul className="absolute top-full left-0 right-0 mt-2 bg-[#121215]/95 border border-white/[0.08] rounded-xl shadow-2xl overflow-hidden z-40 backdrop-blur-xl max-h-60 overflow-y-auto anim-in">
            {results.map((item, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => handleSelect(item)}
                  className="w-full text-left px-4 py-3 text-[11px] text-zinc-400 hover:text-white hover:bg-white/[0.04] transition-colors border-b border-white/[0.03] last:border-0 flex items-start gap-2.5"
                >
                  <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-indigo-400/70" />
                  <span className="leading-relaxed font-medium">{item.display_name}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
