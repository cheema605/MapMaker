"use client";

import { useState } from "react";
import { Search, Loader2, MapPin } from "lucide-react";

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
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleSelect = (item: any) => {
    const parts = item.display_name.split(",");
    onSelectLocation(parseFloat(item.lat), parseFloat(item.lon), `${parts[0]?.trim()}, ${parts[parts.length - 1]?.trim()}`);
    setQuery(parts[0]?.trim() || item.display_name);
    setResults([]);
    setFocused(false);
  };

  return (
    <div className="relative w-full">
      <form onSubmit={handleSearch} className="relative flex">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 text-white/30 animate-spin" />
          ) : (
            <Search className="w-3.5 h-3.5 text-white/30" />
          )}
        </div>
        <input
          type="text"
          placeholder="Search any city..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => { if (results.length > 0) setFocused(true); }}
          className="w-full bg-white/[0.04] border border-white/[0.08] rounded-lg pl-9 pr-16 py-2.5 text-xs text-white placeholder-white/25 outline-none focus:border-indigo-500/40 focus:bg-indigo-500/[0.03] transition-all"
        />
        <button
          type="submit"
          disabled={loading}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2.5 py-1.5 rounded-md bg-white/[0.07] hover:bg-white/[0.1] text-white/50 hover:text-white text-[10px] font-medium transition-all disabled:opacity-40"
        >
          Search
        </button>
      </form>

      {focused && results.length > 0 && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setFocused(false)} />
          <ul className="absolute top-full left-0 right-0 mt-1.5 bg-[#141414] border border-white/[0.08] rounded-xl shadow-2xl overflow-hidden z-20 max-h-56 overflow-y-auto">
            {results.map((item, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => handleSelect(item)}
                  className="w-full text-left px-3 py-2.5 text-[11px] text-white/60 hover:text-white hover:bg-white/[0.05] transition-colors border-b border-white/[0.04] last:border-0 flex items-start gap-2"
                >
                  <MapPin className="w-3 h-3 shrink-0 mt-0.5 text-white/25" />
                  <span className="leading-snug">{item.display_name}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
