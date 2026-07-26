"use client";

import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/shared/lib/cn";
import { LOCATION_DEFAULTS } from "../../constants/location";
import {
  searchPlaces,
  type GeocodeResult,
} from "../../lib/geocode";
import { LOCATION_SEARCH_COPY } from "./constants";
import type { LocationSearchProps } from "./types";

export function LocationSearch({ onSelect }: LocationSearchProps) {
  const listId = useId();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeocodeResult[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < LOCATION_DEFAULTS.searchMinChars) {
      setResults([]);
      setError(null);
      setLoading(false);
      return;
    }

    const timer = window.setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);
      setError(null);

      try {
        const next = await searchPlaces(trimmed, controller.signal);
        setResults(next);
        setOpen(true);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setResults([]);
        setError(LOCATION_SEARCH_COPY.error);
        setOpen(true);
      } finally {
        setLoading(false);
      }
    }, LOCATION_DEFAULTS.searchDebounceMs);

    return () => {
      window.clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [query]);

  return (
    <div className="relative w-64 max-w-[min(16rem,calc(100vw-7rem))]">
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onFocus={() => {
          if (results.length > 0 || error) setOpen(true);
        }}
        onBlur={() => {
          window.setTimeout(() => setOpen(false), 150);
        }}
        placeholder={LOCATION_SEARCH_COPY.placeholder}
        aria-autocomplete="list"
        aria-controls={listId}
        aria-expanded={open}
        className={cn(
          "h-10 w-full rounded-md border border-brand-300/60 bg-brand-50 px-3 text-sm text-brand-950",
          "placeholder:text-brand-700/50 shadow-sm outline-none",
          "focus:border-brand-700 focus:ring-2 focus:ring-brand-300",
        )}
      />

      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute top-full z-[1000] mt-1 max-h-56 w-full overflow-auto rounded-md border border-brand-300/50 bg-brand-50 py-1 shadow-md"
        >
          {loading && (
            <li className="px-3 py-2 text-xs text-brand-700">Aranıyor…</li>
          )}
          {!loading && error && (
            <li className="px-3 py-2 text-xs text-red-700">{error}</li>
          )}
          {!loading && !error && results.length === 0 && (
            <li className="px-3 py-2 text-xs text-brand-700">
              {LOCATION_SEARCH_COPY.empty}
            </li>
          )}
          {!loading &&
            results.map((result) => (
              <li key={result.id} role="option">
                <button
                  type="button"
                  className="w-full px-3 py-2 text-left text-xs text-brand-950 hover:bg-brand-300/40"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    onSelect(result.point);
                    setQuery(result.label);
                    setOpen(false);
                  }}
                >
                  {result.label}
                </button>
              </li>
            ))}
        </ul>
      )}
    </div>
  );
}
