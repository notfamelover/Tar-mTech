"use client";

import dynamic from "next/dynamic";
import type { MapCanvasProps } from "../../types";

export const MapCanvasDynamic = dynamic(
  () => import("./MapCanvas").then((mod) => mod.MapCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-brand-50 text-sm text-brand-700">
        Harita yükleniyor…
      </div>
    ),
  },
);

export type { MapCanvasProps };
