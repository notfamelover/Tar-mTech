export const BRAND_COLORS = {
  950: "#1A312C",
  700: "#428475",
  300: "#89D7B7",
  50: "#FFF4E1",
} as const;

export const MAP_OVERLAY = {
  polygonFill: BRAND_COLORS[700],
  polygonStroke: BRAND_COLORS[950],
  parcelFill: BRAND_COLORS[300],
  parcelStroke: BRAND_COLORS[700],
  pathStroke: BRAND_COLORS[950],
  startFill: BRAND_COLORS[50],
  startStroke: BRAND_COLORS[950],
  endFill: "#F4C95F",
  endStroke: BRAND_COLORS[950],
} as const;

/** Distinct stroke colors for multiple farm regions on satellite imagery. */
export const REGION_PALETTE = [
  "#89D7B7",
  "#F4C95F",
  "#7EB6FF",
  "#F28B82",
  "#C9A0DC",
  "#80CBC4",
] as const;

export function regionColorAt(index: number): string {
  return REGION_PALETTE[index % REGION_PALETTE.length]!;
}
