// A gob of acid hitting the floor, seen from straight above (a spitter's shot landing).
import { Lights, Rng, fit, clamp, smooth, ease, TAU, WHITE, hex, mix, scale, rand, noise2 } from "../../core/index.js";
import { TopParticles, blob, shock } from "./_lib.js";

export const meta = {
  name: "Top-down acid splash",
  desc: "Seen from above: a gob of acid bursts on the floor, beads spray and spatter, a glowing puddle spreads, boils and etches the floor, steam drifts off, then it eats itself away.",
  tags: ["topdown", "acid", "poison", "splash", "puddle", "spitter", "one-shot"],
  size: [176, 176],
  origin: [88, 88],
  duration: 3.6,
  loop: false,
  fps: 30,
  bg: "floor",
  options: { palette: ["#0d1a0c", "#173a14", "#265e18", "#3f8a1e", "#6cb82a", "#a8e04a", "#e0ff8a"], size: 1, seed: 4 },
};

const ETCH = hex("#121710"), ETCH2 = hex("#1b2016");

export function create(o) {
  const A = fit(o.palette, 7), S = o.size, Rn = new Rng(o.seed), RAD = 20 * S, END = meta.duration;
  const lights = new Lights(), spats = [], bubbles = [];
  const steam = new TopParticles({ seed: o.seed + 1, wind: [7, -5], bound: 84 });
  const bead = (p, x, y, s, q) => {
    p.circle(x, y, s + 0.6, A[2]);
    p.circle(x, y, s, A[4]);
    p.px(x - s * 0.4, y - s * 0.4, A[6]);
    p.glow(x, y, 4, A[5], 0.35);
  };
  const air = new TopParticles({
    seed: o.seed + 2,
    bound: 84,
    onLand: (x, y, q) => {
      spats.push({ x, y, r: q.size * Rn.range(1.4, 2.4), born: t, seed: Rn.range(0, 50), ang: Math.atan2(q.vy, q.vx) });
      steam.add({ kind: "smoke", x, y, life: Rn.range(0.5, 0.9), size: 2.5, col: mix(A[5], WHITE, 0.5), alpha: 0.35 });
    },
  });
  let t = 0;

  lights.add(0, 0, RAD * 3, A[5], 0.7, 0.35);
  for (let i = 0; i < Math.round(26 * S); i++) {
    const a = Rn.range(0, TAU), sp = Rn.range(40, 150) * S;
    air.add({ kind: "flyer", x: Math.cos(a) * 3, y: Math.sin(a) * 3, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: Rn.range(50, 150), life: 3, size: Rn.range(0.8, 2), drag: 0.5, draw: bead });
  }
  for (let i = 0; i < 14; i++) {
    const a = Rn.range(0, TAU), sp = Rn.range(120, 260);
    air.add({ kind: "spark", x: 0, y: 0, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: Rn.range(0.15, 0.35), drag: 4, ramp: [WHITE, A[6], A[5], A[3]] });
  }
  // bubbles boil up all over the puddle, then die down
  for (let i = 0; i < 40; i++) {
    const a = Rn.range(0, TAU), d = Math.sqrt(Rn.next()) * RAD * 0.85;
    bubbles.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, t0: Rn.range(0.25, 2.4) * (i < 14 ? 0.5 : 1), life: Rn.range(0.35, 0.7), r: Rn.range(1, 2.6) });
  }

  // the puddle's size over time: spreads fast, holds, eats itself away
  const puddleR = () => RAD * ease.outCubic(clamp(t / 0.3)) * (1 - 0.85 * smooth(2.2, END - 0.25, t)) * (1 - smooth(END - 0.7, END - 0.15, t)) * (1 + 0.04 * Math.sin(t * 5));

  function puddle(p, cx, cy, r, seed, ang, gloss) {
    blob(p, cx, cy, r, 0.22, seed, (d, x, y, out) => {
      const n = (noise2(x * 0.3 + seed, y * 0.3 - t * 0.8, 5) + 1) / 2;
      out.c = d > 0.86 ? A[5] : d > 0.72 ? A[3] : n > 0.62 ? A[4] : d < 0.45 && n < 0.35 ? A[1] : A[2];
      if (gloss && d < 0.6 && rand(Math.floor(x), Math.floor(y), Math.floor(t * 6)) > 0.985) out.c = A[6];
      out.l = A[4];
      out.k = d > 0.86 ? 0.2 : 0.07;
    }, [1.15, ang]);
  }

  return {
    update(dt) {
      t += dt;
      const r = puddleR();
      // steam off the puddle while it boils
      if (r > 4 && Rn.chance(Math.min(1, dt * 34) * (1 - smooth(1.8, END - 1.5, t)))) {
        const a = Rn.range(0, TAU), d = Math.sqrt(Rn.next()) * r * 0.8;
        steam.add({ kind: "smoke", x: Math.cos(a) * d, y: Math.sin(a) * d, vx: Rn.range(-8, 8), vy: Rn.range(-8, 8), life: Rn.range(0.8, 1.4), size: Rn.range(4, 8), col: mix(A[5], WHITE, Rn.range(0.35, 0.6)), alpha: 0.55, drag: 1 });
      }
      air.update(dt);
      steam.update(dt);
      lights.update(dt);
    },
    drawBack(p) {
      const r = puddleR(), fade = 1 - smooth(END - 0.6, END - 0.1, t);
      // the floor it has etched: a dark ring that grows behind the puddle edge
      if (r > 1) blob(p, 0, 0, r * 1.18 + 2.5 * smooth(0.2, 1.4, t), 0.3, o.seed + 9, (d, x, y, out) => {
        out.c = d > 0.8 ? ETCH2 : ETCH;
        out.a = fade * (d > 0.9 ? 0.6 : 0.9);
      });
      // spatters where beads landed: hiss, shrink, leave a faint mark
      for (const s of spats) {
        const age = t - s.born, rr = s.r * ease.outCubic(clamp(age / 0.12)) * (1 - smooth(0.7, 2, age) * 0.75) * fade;
        if (rr > 0.5) puddle(p, s.x, s.y, rr, s.seed, s.ang, false);
        if (age < 0.5) p.glow(s.x, s.y, 5, A[5], 0.3 * (1 - age / 0.5));
      }
      if (r > 1) {
        puddle(p, 0, 0, r, o.seed, 0.6, true);
        p.glow(0, 0, r * 1.6, A[4], (0.18 + 0.05 * Math.sin(t * 9)) * fade);
      }
      for (const b of bubbles) {
        const age = (t - b.t0) / b.life;
        if (age < 0 || age > 1 || Math.hypot(b.x, b.y) > r * 0.85) continue;
        const br = b.r * (0.5 + age * 0.6);
        if (age < 0.82) p.circle(b.x, b.y, br + 0.6, A[3]), p.circle(b.x, b.y, br, A[4]), p.px(b.x - br * 0.45, b.y - br * 0.45, A[6]);
        else p.ring(b.x, b.y, b.r * 1.4, 1, A[6], 0.8), p.glow(b.x, b.y, 4, A[6], 0.45);
      }
      steam.draw(p, "floor");
      air.draw(p, "floor");
    },
    draw(p) {
      // the gob hits: a flash and a crown of acid thrown out across the floor
      const k = t / 0.35;
      if (k < 1) shock(p, RAD * 0.4 + RAD * 1.6 * ease.outCubic(k), 2.5 * (1 - k) + 0.6, 1.1 - k, A[6], A[4]);
      if (t < 0.12) {
        const f = 1 - t / 0.12;
        p.circle(0, 0, RAD * 0.55 * (0.7 + 0.3 * f), A[5]);
        p.circle(0, 0, RAD * 0.35 * (0.7 + 0.3 * f), f > 0.5 ? WHITE : A[6]);
      }
      air.draw(p, "air");
      lights.draw(p);
    },
  };
}
