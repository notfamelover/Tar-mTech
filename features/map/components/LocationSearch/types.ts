import type { LatLng } from "@/shared/types/geo";

export type LocationSearchProps = {
  onSelect: (point: LatLng) => void;
};
