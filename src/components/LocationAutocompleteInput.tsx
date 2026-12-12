"use client";

import React, { useEffect, useRef, useState } from "react";
import { Loader2, MapPin, X } from "lucide-react";

export interface PlaceSuggestion {
  id: string;
  primaryText: string;
  secondaryText: string;
  fullAddress: string;
}

interface LocationAutocompleteInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  compact?: boolean;
}

interface PhotonFeature {
  properties?: {
    osm_id?: number;
    name?: string;
    housenumber?: string;
    street?: string;
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    postcode?: string;
    country?: string;
  };
}

function formatPhotonFeature(f: PhotonFeature, idx: number): PlaceSuggestion | null {
  const p = f.properties;
  if (!p) return null;

  const streetLine = [p.housenumber, p.street].filter(Boolean).join(" ").trim();
  const locality = p.city || p.town || p.village || "";
  const region = [p.state, p.postcode].filter(Boolean).join(" ").trim();

  const primaryText = p.name || streetLine || locality;
  if (!primaryText) return null;

  const secondaryParts = [
    p.name && streetLine ? streetLine : "",
    locality && locality !== primaryText ? locality : "",
    region,
  ].filter(Boolean);

  const secondaryText = secondaryParts.join(", ");
  const fullAddress = secondaryText ? `${primaryText}, ${secondaryText}` : primaryText;

  return {
    id: `${p.osm_id || idx}-${fullAddress}`,
    primaryText,
    secondaryText,
    fullAddress,
  };
}

export function LocationAutocompleteInput({
  value,
  onChange,
  placeholder = "Start typing a school, field, or address...",
  className = "",
  inputClassName = "",
  compact = false,
}: LocationAutocompleteInputProps) {
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const skipNextFetchRef = useRef(false);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Debounced place lookup
  useEffect(() => {
    if (skipNextFetchRef.current) {
      skipNextFetchRef.current = false;
      return;
    }

    const q = value.trim();
    if (q.length < 3) {
      setSuggestions([]);
      setOpen(false);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        // Live typeahead search via Photon (OpenStreetMap places & addresses)
        const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=6&lang=en`;
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) throw new Error("Lookup failed");
        const data = (await res.json()) as { features?: PhotonFeature[] };

        const seen = new Set<string>();
        const mapped: PlaceSuggestion[] = [];
        for (let i = 0; i < (data.features || []).length; i++) {
          const item = formatPhotonFeature(data.features![i], i);
          if (item && !seen.has(item.fullAddress.toLowerCase())) {
            seen.add(item.fullAddress.toLowerCase());
            mapped.push(item);
          }
        }

        setSuggestions(mapped);
        setActiveIndex(-1);
        setOpen(true);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setSuggestions([]);
        }
      } finally {
        setLoading(false);
      }
    }, 280);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value]);

  const handleSelect = (item: PlaceSuggestion) => {
    skipNextFetchRef.current = true;
    onChange(item.fullAddress);
    setSuggestions([]);
    setOpen(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || suggestions.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      handleSelect(suggestions[activeIndex]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="relative flex items-center">
        <MapPin
          className={`pointer-events-none absolute left-2.5 text-[#8B2331] dark:text-rose-300 ${
            compact ? "h-3.5 w-3.5" : "h-4 w-4"
          }`}
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => {
            if (suggestions.length > 0) setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          className={
            inputClassName ||
            `w-full rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-900 outline-none focus:border-[#8B2331] focus:ring-2 focus:ring-[#8B2331]/15 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 ${
              compact ? "py-1 pl-8 pr-7 text-xs" : "py-2 pl-9 pr-8 text-sm"
            }`
          }
        />
        {loading ? (
          <Loader2
            className={`absolute right-2.5 animate-spin text-zinc-400 ${
              compact ? "h-3.5 w-3.5" : "h-4 w-4"
            }`}
          />
        ) : value ? (
          <button
            type="button"
            onClick={() => {
              onChange("");
              setSuggestions([]);
              setOpen(false);
            }}
            aria-label="Clear location"
            className="absolute right-2 rounded p-0.5 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>

      {/* Live Location Suggestions Pop-Up */}
      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xl dark:border-zinc-700 dark:bg-zinc-900">
          {suggestions.length === 0 ? (
            <div className="px-3.5 py-3 text-xs text-zinc-500 dark:text-zinc-400">
              No matching addresses found — try adding a city or street name.
            </div>
          ) : (
            <ul role="listbox" className="max-h-64 divide-y divide-zinc-100 overflow-y-auto dark:divide-zinc-800">
              {suggestions.map((item, index) => (
                <li key={item.id} role="option" aria-selected={index === activeIndex}>
                  <button
                    type="button"
                    onClick={() => handleSelect(item)}
                    className={`flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left transition-colors ${
                      index === activeIndex
                        ? "bg-[#8B2331]/10 dark:bg-[#8B2331]/25"
                        : "hover:bg-zinc-50 dark:hover:bg-zinc-800/80"
                    }`}
                  >
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#8B2331] dark:text-rose-300" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-zinc-900 dark:text-white sm:text-sm">
                        {item.primaryText}
                      </p>
                      {item.secondaryText && (
                        <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                          {item.secondaryText}
                        </p>
                      )}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="border-t border-zinc-100 bg-zinc-50 px-3 py-1.5 text-[10px] text-zinc-400 dark:border-zinc-800 dark:bg-zinc-950">
            Select a location to auto-fill the exact address for Google Maps directions
          </div>
        </div>
      )}
    </div>
  );
}
