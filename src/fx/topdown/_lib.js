// Shared bits for top-down effects (seen from straight above, as in a twin-stick shooter).
// Nothing falls "down the screen": things spread out from where they start, and height is shown by a
// shadow left on the floor and by size. Debris and drops fly with a height z (px) that gravity pulls back to 0.

import { Rng, TAU, clamp, mix, scale, hex, rand, noise2, WHITE } from "../../core/index.js";

export const SHADOW = hex("#07060a");
const G = 520; // px/s² on height

/** A ramp lookup: k 0 = first entry, 1 = last. */
export const rampAt = (r, k) => r[clamp(Math.floor(clamp(k) * (r.length - 1) + 0.0001), 0, r.length - 1)];

/**
 * Top-down particles. kinds:
 *  "fire"   a ball of flame that cools down `ramp` (hot first) and shrinks, then (flag smoke) leaves a puff
 *  "smoke"  a soft disc that swells, thins and drifts with the wind
 *  "spark"  a speed-stretched streak with drag and a glow
 *  "flyer"  something thrown up: arcs in z over its shadow and calls onLand(x, y, p) when it lands
 *  "ember"  a glowing speck that wanders and blinks out
 */
export class TopParticles {
  constructor({ seed = 1, wind = [0, 0], onLand = null, smoke = null, sparks = null, bound = Infinity } = {}) {
    this.bound = bound; // particles that leave the canvas (|x| or |y| past this) are dropped
    this.R = new Rng(seed);
    this.list = [];
    this.t = 0;
    this.wind = wind;
    this.onLand = onLand;
    this.smokeRamp = smoke ?? ["#8a7f86", "#625a66", "#433d4a", "#2a2530", "#17141b"].map(hex);
    this.sparkRamp = sparks ?? ["#ffffff", "#fff3a6", "#ffc23d", "#f2561d"].map(hex);
  }
  add(p) {
    this.list.push({ vx: 0, vy: 0, z: 0, vz: 0, size: 2, delay: 0, drag: 2, seed: this.R.next() * 100, ...p, max: p.life });
  }
  get count() {
    return this.list.length;
  }
  update(dt) {
    this.t += dt;
    const [wx, wy] = this.wind;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      if (p.delay > 0) {
        p.delay -= dt;
        continue;
      }
      if (Math.abs(p.x) > this.bound || Math.abs(p.y) > this.bound) p.life = 0;
      if ((p.life -= dt) <= 0) {
        if (p.kind === "fire" && p.smoke)
          this.add({ kind: "smoke", x: p.x, y: p.y, vx: p.vx * 0.5, vy: p.vy * 0.5, life: this.R.range(0.9, 1.6) * p.smoke, size: p.size * 1.1, col: p.smokeCol });
        if (p.kind === "flyer") this.onLand?.(p.x, p.y, p);
        this.list.splice(i, 1);
        continue;
      }
      const d = p.drag;
      p.vx -= p.vx * d * dt;
      p.vy -= p.vy * d * dt;
      if (p.kind === "smoke" || p.kind === "fire") (p.vx += wx * dt), (p.vy += wy * dt);
      if (p.kind === "ember") (p.vx += Math.cos(this.t * 2.3 + p.seed) * 30 * dt), (p.vy += Math.sin(this.t * 2.9 + p.seed) * 30 * dt);
      if (p.kind === "flyer") {
        p.vz -= G * (p.g ?? 1) * dt;
        p.z += p.vz * dt;
        if (p.z <= 0 && p.vz < 0) {
          p.z = 0;
          if (p.bounce && Math.abs(p.vz) > 60) (p.vz = -p.vz * p.bounce), (p.vx *= 0.55), (p.vy *= 0.55), this.onBounce?.(p.x, p.y, p);
          else {
            this.onLand?.(p.x, p.y, p);
            this.list.splice(i, 1);
            continue;
          }
        }
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }
  /** layer "floor": shadows and smoke (under things); "air": the rest. */
  draw(p, layer) {
    for (const q of this.list) {
      if (q.delay > 0) continue;
      const k = q.life / q.max, age = 1 - k, x = q.x, y = q.y;
      if (layer === "floor") {
        if (q.kind === "flyer") {
          const s = Math.max(0.6, q.size * (1 - q.z / 90));
          p.disc(x + q.z * 0.25, y + q.z * 0.35, s, SHADOW, 0.35 * clamp(1 - q.z / 70));
        } else if (q.kind === "smoke") {
          const r = q.size * (0.7 + age * 1.1), a = Math.min(1, age * 10) * Math.pow(k, 1.2) * (q.alpha ?? 0.55);
          const c = q.col ?? rampAt(this.smokeRamp, age * 0.9);
          p.disc(x, y, r, c, a * 0.5);
          p.disc(x - r * 0.12, y - r * 0.15, r * 0.7, q.col ? mix(q.col, WHITE, 0.08) : rampAt(this.smokeRamp, age * 0.6), a * 0.45);
        }
        continue;
      }
      switch (q.kind) {
        case "fire": {
          // cools down the ramp but never past its last third; it shrinks away instead of dithering out
          const R = q.ramp, heat = Math.min(0.999, Math.pow(age, 0.75) * 0.72 + (q.seed % 1) * 0.06);
          const r = q.size * (0.6 + 0.4 * Math.min(1, age * 8)) * (1 - Math.pow(age, 1.6) * 0.85), c = rampAt(R, heat);
          p.circle(x, y, r + 0.8, rampAt(R, Math.min(1, heat + 0.25)));
          p.circle(x - r * 0.18, y - r * 0.18, r * 0.75, c);
          if (heat < 0.35 && r > 2) p.circle(x - r * 0.3, y - r * 0.3, r * 0.35, rampAt(R, Math.max(0, heat - 0.25)));
          if (heat < 0.7) p.glow(x, y, r * 2.2 + 2, c, 0.22 * k);
          break;
        }
        case "spark": {
          const sp = Math.hypot(q.vx, q.vy) || 1, ux = q.vx / sp, uy = q.vy / sp, S = q.ramp ?? this.sparkRamp;
          const head = rampAt(S, age * 0.8), len = Math.min(10, 1 + sp * 0.03);
          p.line(x - ux * len, y - uy * len, x - ux * len * 0.4, y - uy * len * 0.4, S[S.length - 1], Math.min(1, k * 2));
          p.line(x - ux * len * 0.45, y - uy * len * 0.45, x, y, head);
          p.glow(x, y, 3, head, 0.4 * k);
          break;
        }
        case "ember": {
          if (k < 0.3 && Math.sin(this.t * 37 + q.seed) < 0) break;
          const c = rampAt(q.ramp ?? this.sparkRamp, age);
          p.px(x, y, c);
          p.glow(x, y, 3, c, 0.35 * k);
          break;
        }
        case "flyer": {
          const s = q.size * (1 + q.z / 60), yy = y - q.z * 0.15;
          if (q.draw) q.draw(p, x, yy, s, q, k);
          else p.circle(x, yy, s, q.col);
          break;
        }
      }
    }
  }
}

/**
 * An irregular blob on the floor (a puddle, a splat, a scorch): radius r at angle a wobbles by noise.
 * fn(d, x, y) is called for each pixel inside with d = 0 center .. 1 rim, and returns a color or sets out.
 */
export function blob(p, cx, cy, r, wobble, seed, fn, stretch = [1, 0]) {
  if (r <= 0.3) return;
  const [sx, ang] = stretch, ca = Math.cos(ang), sa = Math.sin(ang), R = r * (1 + wobble) * Math.max(1, sx) + 1;
  p.shade(cx - R, cy - R, cx + R, cy + R, (x, y, out) => {
    let dx = x - cx, dy = y - cy;
    const u = (dx * ca + dy * sa) / sx, v = -dx * sa + dy * ca, a = Math.atan2(v, u);
    const edge = r * (1 + wobble * (0.65 * noise2(Math.cos(a) * 1.6 + seed, Math.sin(a) * 1.6 - seed, seed) + 0.35 * noise2(Math.cos(a) * 4 - seed, Math.sin(a) * 4 + seed, seed + 1)));
    const d = Math.hypot(u, v) / Math.max(0.5, edge);
    if (d > 1) return;
    return fn(d, x, y, out);
  });
}

/** A crisp expanding ring on the floor seen from above: a bright leading edge, a dim trailing band. */
export function shock(p, r, w, a, front, back) {
  if (a <= 0 || r <= 0) return;
  p.ring(0, 0, r, Math.max(1, w), (v) => (v > 0.6 ? front : back), (v) => a * (0.35 + 0.65 * v));
  p.glowRing(0, 0, r, Math.max(2, w * 1.5), front, 0.22 * a);
}

export { rand, TAU };
