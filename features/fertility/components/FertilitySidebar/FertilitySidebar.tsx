"use client";

import { Button } from "@/shared/components/ui/Button";
import { FERTILITY_COPY } from "../../constants";
import type { FertilityMap } from "../../types";

type FertilitySidebarProps = {
  maps: FertilityMap[];
  selectedMapId: string | null;
  onSelectMap: (mapId: string) => void;
  onToggleVisible: (mapId: string) => void;
  onDeleteMap: (mapId: string) => void;
};

function EyeIcon({ open }: { open: boolean }) {
  if (open) {
    return (
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden
      >
        <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    );
  }
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden
    >
      <path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7a21.8 21.8 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A10.94 10.94 0 0 1 12 5c7 0 11 7 11 7a21.9 21.9 0 0 1-2.16 3.19" />
      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden
    >
      <path d="M3 6h18" strokeLinecap="round" />
      <path d="M8 6V4h8v2" strokeLinecap="round" strokeLinejoin="round" />
      <path
        d="M19 6l-1 14H6L5 6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M10 11v6M14 11v6" strokeLinecap="round" />
    </svg>
  );
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString("tr-TR", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function FertilitySidebar({
  maps,
  selectedMapId,
  onSelectMap,
  onToggleVisible,
  onDeleteMap,
}: FertilitySidebarProps) {
  return (
    <section className="space-y-3">
      <p className="text-xs font-medium uppercase tracking-wide text-brand-300">
        {FERTILITY_COPY.title}
      </p>

      {maps.length === 0 ? (
        <div className="rounded-md border border-brand-700/40 bg-brand-700/10 px-3 py-3 space-y-1">
          <p className="text-sm text-brand-50">{FERTILITY_COPY.empty}</p>
          <p className="text-xs text-brand-300">{FERTILITY_COPY.hint}</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {maps.map((map) => {
            const isSelected = map.id === selectedMapId;
            return (
              <li
                key={map.id}
                className={`rounded-md border p-2 transition-colors ${
                  isSelected
                    ? "border-brand-300/60 bg-brand-700/30"
                    : "border-brand-700/40 bg-brand-700/10"
                } ${map.visible ? "" : "opacity-60"}`}
              >
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectMap(map.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate text-sm text-brand-50">
                      {map.regionName}
                    </p>
                    <p className="text-[11px] text-brand-300/80">
                      {formatDate(map.createdAt)} · {map.cells.length} parsel
                    </p>
                  </button>
                  <button
                    type="button"
                    aria-label={
                      map.visible ? FERTILITY_COPY.hide : FERTILITY_COPY.show
                    }
                    title={
                      map.visible ? FERTILITY_COPY.hide : FERTILITY_COPY.show
                    }
                    onClick={() => onToggleVisible(map.id)}
                    className="shrink-0 rounded p-1 text-brand-300 transition-colors hover:bg-brand-700/40 hover:text-brand-50"
                  >
                    <EyeIcon open={map.visible} />
                  </button>
                  <button
                    type="button"
                    aria-label={FERTILITY_COPY.delete}
                    title={FERTILITY_COPY.delete}
                    onClick={() => onDeleteMap(map.id)}
                    className="shrink-0 rounded p-1 text-red-500 transition-colors hover:bg-red-500/15 hover:text-red-400"
                  >
                    <TrashIcon />
                  </button>
                </div>
                {isSelected && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="mt-2 w-full"
                    onClick={() => onSelectMap(map.id)}
                  >
                    Haritada odakla
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
