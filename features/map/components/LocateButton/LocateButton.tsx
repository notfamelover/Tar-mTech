"use client";

import { useState } from "react";
import { Button } from "@/shared/components/ui/Button";
import type { LatLng } from "@/shared/types/geo";
import {
  GeolocationRequestError,
  getCurrentPosition,
} from "../../lib/geolocation";

type LocateButtonProps = {
  onLocate: (point: LatLng) => void;
  onError?: (message: string) => void;
};

export function LocateButton({ onLocate, onError }: LocateButtonProps) {
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    setLoading(true);
    try {
      const point = await getCurrentPosition();
      onLocate(point);
    } catch (err) {
      const message =
        err instanceof GeolocationRequestError
          ? err.message
          : "Konum alınamadı.";
      onError?.(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      className="h-10 shrink-0 shadow-sm"
      disabled={loading}
      onClick={handleClick}
      title="Konumuma git"
    >
      {loading ? "…" : "Konumum"}
    </Button>
  );
}
