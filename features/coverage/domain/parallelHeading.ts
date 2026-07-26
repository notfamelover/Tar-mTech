/** Normalize degrees into [0, 360). */
export function normalizeHeadingDeg(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

/** Smallest absolute angle between two headings (0–180). */
export function angularDistanceDeg(a: number, b: number): number {
  const d = Math.abs(normalizeHeadingDeg(a) - normalizeHeadingDeg(b));
  return Math.min(d, 360 - d);
}

/**
 * Snap `heading` onto the axis of `axisHeading` (same direction or +180°).
 * Keeps start/end headings always parallel for swath travel.
 */
export function snapToParallelAxis(
  heading: number,
  axisHeading: number,
): number {
  const same = normalizeHeadingDeg(axisHeading);
  const opposite = normalizeHeadingDeg(axisHeading + 180);
  return angularDistanceDeg(heading, same) <= angularDistanceDeg(heading, opposite)
    ? same
    : opposite;
}

/** True when headings share the same axis (0° or 180° apart). */
export function areParallelHeadings(a: number, b: number): boolean {
  const d = angularDistanceDeg(a, b);
  return d < 1e-6 || Math.abs(d - 180) < 1e-6;
}

export function travelHeadingForDirection(
  scanHeadingDeg: number,
  forward: boolean,
): number {
  const h = normalizeHeadingDeg(scanHeadingDeg);
  return forward ? h : normalizeHeadingDeg(h + 180);
}
