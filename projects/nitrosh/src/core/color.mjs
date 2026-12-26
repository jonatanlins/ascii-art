/**
 * Math and RGB color interpolation helpers for pseudo-3D rendering.
 */
export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function lerpRgb(c1, c2, t, out = [0, 0, 0]) {
  const k = clamp(t, 0, 1);
  out[0] = Math.round(c1[0] + (c2[0] - c1[0]) * k);
  out[1] = Math.round(c1[1] + (c2[1] - c1[1]) * k);
  out[2] = Math.round(c1[2] + (c2[2] - c1[2]) * k);
  return out;
}

export function scaleRgb(c, f, out = [0, 0, 0]) {
  out[0] = clamp(Math.round(c[0] * f), 0, 255);
  out[1] = clamp(Math.round(c[1] * f), 0, 255);
  out[2] = clamp(Math.round(c[2] * f), 0, 255);
  return out;
}

export function exponentialFog(distance, density) {
  const d = Math.max(0, distance) * density;
  return 1 / Math.pow(Math.E, d * d);
}
