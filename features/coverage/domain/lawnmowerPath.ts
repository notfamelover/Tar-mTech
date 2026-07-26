import type { LatLng } from "@/shared/types/geo";
import type { LawnmowerOrientation, Parcel } from "../types";

/**
 * Boustrophedon (lawnmower) path through parcel centers.
 * `row` = east-west swaths; `col` = north-south swaths.
 */
export function lawnmowerPath(
  parcels: Parcel[],
  orientation: LawnmowerOrientation = "row",
): LatLng[] {
  if (parcels.length === 0) return [];

  if (orientation === "row") {
    return pathByPrimary(parcels, "row", "col");
  }

  return pathByPrimary(parcels, "col", "row");
}

function pathByPrimary(
  parcels: Parcel[],
  primary: "row" | "col",
  secondary: "row" | "col",
): LatLng[] {
  const groups = new Map<number, Parcel[]>();

  for (const parcel of parcels) {
    const key = parcel[primary];
    const list = groups.get(key) ?? [];
    list.push(parcel);
    groups.set(key, list);
  }

  const keys = [...groups.keys()].sort((a, b) => a - b);
  const path: LatLng[] = [];

  keys.forEach((key, index) => {
    const group = groups.get(key);
    if (!group) return;

    const sorted = [...group].sort(
      (a, b) => a[secondary] - b[secondary],
    );
    const ordered = index % 2 === 0 ? sorted : sorted.reverse();

    for (const parcel of ordered) {
      path.push(parcel.center);
    }
  });

  return path;
}
