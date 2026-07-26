export type MapInteractionMode = "pan" | "draw" | "start" | "end";

export const MAP_DEFAULTS = {
  center: { lat: 39.92, lng: 32.85 } as const,
  zoom: 13,
  minZoom: 3,
  /** Leaflet practical upper band; tiles overscale past native zoom. */
  maxZoom: 22,
  /** Esri World Imagery typically has imagery through ~18. */
  maxNativeZoom: 18,
  tileUrl:
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
  tileAttribution:
    'Tiles &copy; <a href="https://www.esri.com/">Esri</a> — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community',
} as const;

/** Minimum meters between consecutive direction arrows on a path. */
export const PATH_ARROW_SPACING_METERS = 40;

/** Skip arrow placement on connectors shorter than this. */
export const PATH_ARROW_MIN_SEGMENT_METERS = 3;

/** Max arrows to render on a single path (performance). */
export const PATH_ARROW_MAX_COUNT = 48;
