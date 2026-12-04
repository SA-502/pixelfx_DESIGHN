// Preview backdrops: what the tools and the gallery draw behind an effect. Sprite sheets stay transparent.

import { hex, mix } from "./color.js";
import { rand } from "./math.js";

const SKY = hex("#15131d"), SKY_TOP = hex("#0d0b14"), SKY_LOW = hex("#221d33");
const FLOOR_EDGE = hex("#4a4263"), FLOOR = hex("#2b2639"), FLOOR_DARK = hex("#211d2d"), MORTAR = hex("#1a1724");
const TOP_FLOOR = hex("#26242e"), TOP_FLOOR2 = hex("#2e2b37"), TOP_SEAM = hex("#17151c");
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export const BACKDROPS = ["dark", "ground", "sky", "light", "black", "floor"];

/**
 * A backdrop as a Uint32Array of w x h colors. kind: "dark" | "ground" (a stone floor from groundY down)
 * | "sky" (night gradient with stars) | "light" | "black" | "floor" (a top-down tiled floor, for topdown/ effects).
 */
export function backdrop(kind, w, h, groundY = h) {
  const out = new Uint32Array(w * h);
  if (kind === "light") return out.fill(hex("#ebe8f0"));
  if (kind === "black") return out.fill(hex("#000000"));
  if (kind === "floor") {
    // seen from above: 24 px slabs with dark seams and a little grit
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const tx = Math.floor(x / 24), ty = Math.floor(y / 24), seam = x % 24 === 0 || y % 24 === 0;
        const base = mix(TOP_FLOOR, TOP_FLOOR2, rand(tx, ty, 5) * 0.8), g = rand(x, y, 9);
        out[y * w + x] = seam ? TOP_SEAM : g > 0.93 ? mix(base, TOP_SEAM, 0.5) : g < 0.04 ? mix(base, hex("#4a4658"), 0.4) : base;
      }
    return out;
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let c = SKY;
      if (kind === "sky") {
        const t = y / Math.max(1, h - 1), step = (t * 5 + BAYER[((y & 3) << 2) | (x & 3)] / 16) | 0;
        c = mix(SKY_TOP, SKY_LOW, Math.min(1, step / 4));
        const r = rand(x, y, 77);
        if (r > 0.994) c = mix(c, hex("#cfc8ff"), 0.35 + (r - 0.994) * 90);
      }
      if (kind === "ground" && y >= groundY) {
        const gy = y - groundY;
        if (gy === 0) c = FLOOR_EDGE;
        else {
          const row = Math.floor((gy - 1) / 5), off = row % 2 ? 6 : 0;
          const mortar = (gy - 1) % 5 === 4 || (x + off) % 12 === 0;
          c = mortar ? MORTAR : gy < 3 ? FLOOR : FLOOR_DARK;
        }
      }
      out[y * w + x] = c;
    }
  return out;
}
