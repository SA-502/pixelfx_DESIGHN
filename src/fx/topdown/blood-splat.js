// A hit that draws blood, seen from straight above. Faces right: the shot travels to +x, so the spray goes that way.
import { Rng, fit, clamp, smooth, ease, TAU, WHITE, hex, mix, scale, rand, noise2 } from "../../core/index.js";
import { TopParticles, blob } from "./_lib.js";

export const meta = {
  name: "Top-down blood splat",
  desc: "Seen from above: a hit throws a red mist and a cone of drops the way the shot was going; they spatter in streaks round a glossy splat that darkens as it sets, then fades.",
  tags: ["topdown", "blood", "hit", "splat", "gore", "decal", "one-shot"],
  size: [144, 104],
  origin: [36, 52],
  duration: 2.2,
  loop: false,
  fps: 30,
  bg: "floor",
  options: { palette: ["#14040a", "#3a0a14", "#6a101c", "#a01824", "#d42a30", "#ff5a50", "#ff9a8a"], spread: 0.55, size: 1, seed: 3 },
};

export function create(o) {
  const B = fit(o.palette, 7), S = o.size, Rn = new Rng(o.seed), END = meta.duration;
  const splats = [];
  const drop = (p, x, y, s) => {
    p.circle(x, y, s, B[3]);
    if (s > 1.1) p.px(x - 0.5, y - 0.5, B[5]);
  };
  const air = new TopParticles({
    seed: o.seed + 1,
    bound: 66,
    onLand: (x, y, q) => {
      const sp = Math.hypot(q.vx, q.vy);
      splats.push({ x, y, r: q.size * Rn.range(1.2, 1.9), born: t, seed: Rn.range(0, 50), ang: Math.atan2(q.vy, q.vx), stretch: 1 + clamp(sp / 90, 0, 1.8) });
    },
  });
  const mist = new TopParticles({ seed: o.seed + 2, wind: [10, 0], bound: 66 });
  let t = 0;

  // the main splat just ahead of the hit point, and drops thrown in a cone the way the shot went
  splats.push({ x: 8 * S, y: 0, r: 9.5 * S, born: 0.02, seed: o.seed, ang: 0, stretch: 1.5, main: true });
  for (let i = 0; i < 4; i++) splats.push({ x: Rn.range(2, 16) * S, y: Rn.range(-9, 9) * S, r: Rn.range(1.5, 3.2) * S, born: Rn.range(0.03, 0.08), seed: Rn.range(0, 50), ang: Rn.range(-0.4, 0.4), stretch: 1.2 });
  for (let i = 0; i < Math.round(44 * S); i++) {
    const a = Rn.range(-1, 1) * o.spread * (Rn.chance(0.2) ? 1.8 : 1), sp = Rn.range(50, 240) * Math.sqrt(S);
    air.add({ kind: "flyer", x: 2, y: Rn.range(-1, 1), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: Rn.range(15, 70), life: 3, size: Rn.range(0.7, 2) * S, drag: 0.6, draw: drop, delay: Rn.range(0, 0.04) });
  }
  // a few drops kick back towards the shooter
  for (let i = 0; i < 4; i++) {
    const a = Math.PI + Rn.range(-0.6, 0.6), sp = Rn.range(30, 70);
    air.add({ kind: "flyer", x: 0, y: 0, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: Rn.range(20, 50), life: 3, size: Rn.range(0.6, 1), drag: 0.6, draw: drop });
  }
  for (let i = 0; i < 10; i++) {
    const a = Rn.range(-0.7, 0.7), sp = Rn.range(30, 110);
    mist.add({ kind: "smoke", x: 2, y: 0, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: Rn.range(0.35, 0.7), size: Rn.range(2.5, 5) * S, col: B[4], alpha: 0.45, drag: 3.5 });
  }

  // wet blood is bright and glossy; it sets darker over about a second
  function splat(p, s, fade) {
    const age = t - s.born;
    if (age < 0) return;
    const grow = ease.outQuart(clamp(age / (s.main ? 0.18 : 0.08))), r = s.r * grow;
    const dry = smooth(0.2, 1.4, age);
    blob(p, s.x, s.y, r, s.main ? 0.26 : 0.2, s.seed, (d, x, y, out) => {
      const n = (noise2(x * 0.35 + s.seed, y * 0.35, 7) + 1) / 2;
      const body = d > 0.82 ? B[1] : n > 0.6 ? mix(B[4], B[3], dry) : mix(B[3], B[2], dry);
      out.c = d < 0.45 && n > 0.86 && dry < 0.7 ? B[5] : body;
      out.a = fade;
    }, [s.stretch, s.ang]);
    // a glint of wet light while fresh
    if (dry < 0.8 && r > 3) p.px(s.x - r * 0.3, s.y - r * 0.35, mix(B[6], WHITE, 0.3)), p.px(s.x - r * 0.3 + 1, s.y - r * 0.35, B[5]);
  }

  return {
    update(dt) {
      t += dt;
      air.update(dt);
      mist.update(dt);
    },
    drawBack(p) {
      const fade = 1 - smooth(END - 0.7, END - 0.1, t);
      for (const s of splats) splat(p, s, fade);
      air.draw(p, "floor");
    },
    draw(p) {
      // the hit itself: a hot white-red flash at the wound for two frames
      if (t < 0.07) {
        p.circle(0, 0, 4.5, B[4]);
        p.circle(0, 0, 2.5, t < 0.035 ? WHITE : B[6]);
      }
      air.draw(p, "air");
      mist.draw(p, "floor");
    },
  };
}
