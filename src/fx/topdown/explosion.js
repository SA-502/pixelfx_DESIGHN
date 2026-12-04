// A ground blast seen from straight above. The fireball recipe (puffs that cool down a ramp into smoke, sparks,
// embers, burning brands) follows Sprite Fusion's open-source explosion (https://www.spritefusion.com/pixel-art-vfx/explosion),
// MIT License, Copyright (c) 2026 Hugo Duprez; laid out flat for a top-down camera.
import { Lights, Rng, fit, clamp, smooth, ease, TAU, WHITE, hex, mix, scale, rgb, rand, noise2 } from "../../core/index.js";
import { TopParticles, blob, shock, rampAt, SHADOW } from "./_lib.js";

export const meta = {
  name: "Top-down explosion",
  desc: "A blast seen from above: a white flash, a shock ring across the floor, a fireball cooling into smoke, a rolling ring of dust, rocks and brands thrown clear, a scorch that cools.",
  tags: ["topdown", "explosion", "fire", "smoke", "debris", "grenade", "one-shot"],
  size: [224, 224],
  origin: [112, 112],
  duration: 3.4,
  loop: false,
  fps: 30,
  bg: "floor",
  options: {
    palette: ["#4a1712", "#8a1f17", "#c9281f", "#f2561d", "#ff8a2a", "#ffc23d", "#ffe26b", "#fff3a6", "#ffffff"],
    dust: "#5b5560",
    size: 1,
    seed: 7,
  },
};

const SMK = ["#4e4752", "#3a343f", "#2b2630", "#1d1a21", "#131117"].map(hex);
const ROCK = ["#2a2433", "#4a3f55", "#6e6478"].map(hex), SOOT = hex("#0c0a10"), SOOT2 = hex("#16131b");

export function create(o) {
  const F = fit(o.palette, 9), HOT = [...F].reverse(), S = o.size, Rn = new Rng(o.seed), dust = hex(o.dust);
  const lights = new Lights();
  const blazes = [];
  // floor: dust ring, landing puffs; air: fire, sparks, flyers; top: the smoke column rising at the camera
  const floor = new TopParticles({ seed: o.seed + 1, bound: 100, wind: [5, -3] });
  const air = new TopParticles({
    seed: o.seed + 2, bound: 100,
    sparks: [WHITE, F[7], F[5], F[3]],
    onLand: (x, y, p) => {
      for (let i = 0; i < 3; i++) floor.add({ kind: "smoke", x, y, vx: Rn.range(-25, 25), vy: Rn.range(-25, 25), life: Rn.range(0.4, 0.8), size: Rn.range(1.5, 3), col: dust, alpha: 0.5, drag: 4 });
      if (p.brand) blazes.push({ x, y, life: Rn.range(0.8, 1.4), max: 1.4, acc: 0 });
    },
  });
  air.onBounce = (x, y) => floor.add({ kind: "smoke", x, y, life: 0.4, size: 2, col: dust, alpha: 0.45 });
  const top = new TopParticles({ seed: o.seed + 3, bound: 100, wind: [6, -4], smoke: SMK });
  air.smokeRamp = SMK;
  const RAD = 16 * S;
  let t = 0;

  lights.add(0, 0, RAD * 4.5, rgb(255, 170, 90), 0.75, 0.9);
  lights.add(0, 0, RAD * 2, WHITE, 0.7, 0.1);

  // fireball: a hot core and puffs bursting out in every direction, slowed hard by drag
  for (let i = 0; i < 6; i++) air.add({ kind: "fire", x: Rn.range(-3, 3), y: Rn.range(-3, 3), vx: Rn.range(-15, 15), vy: Rn.range(-15, 15), life: Rn.range(0.25, 0.4), size: RAD * Rn.range(0.55, 0.7), ramp: HOT, drag: 4 });
  for (let i = 0; i < Math.round(34 * S); i++) {
    const a = (i / 34) * TAU + Rn.range(-0.25, 0.25), sp = Rn.range(25, 125) * Math.sqrt(S);
    air.add({ kind: "fire", x: Math.cos(a) * 4, y: Math.sin(a) * 4, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: Rn.range(0.5, 1.05), size: RAD * Rn.range(0.38, 0.62), ramp: HOT, drag: 4, smoke: 1.2, smokeCol: SMK[Rn.int(1, 3)], delay: Rn.range(0, 0.06) });
  }
  for (let i = 0; i < 8; i++) {
    const a = Rn.range(0, TAU), d = Rn.range(0, RAD * 0.5);
    air.add({ kind: "fire", x: Math.cos(a) * d, y: Math.sin(a) * d, vx: Math.cos(a) * 20, vy: Math.sin(a) * 20, life: Rn.range(0.7, 1.1), size: RAD * Rn.range(0.4, 0.55), ramp: HOT.slice(2), drag: 3, smoke: 1.4, smokeCol: SMK[2], delay: Rn.range(0.08, 0.2) });
  }
  // sparks and embers
  for (let i = 0; i < Math.round(60 * S); i++) {
    const a = Rn.range(0, TAU), sp = Rn.range(160, 420) * Math.sqrt(S);
    air.add({ kind: "spark", x: 0, y: 0, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: Rn.range(0.2, 0.6), drag: 3 });
  }
  for (let i = 0; i < Math.round(26 * S); i++) {
    const a = Rn.range(0, TAU), sp = Rn.range(20, 110);
    air.add({ kind: "ember", x: Math.cos(a) * RAD * 0.5, y: Math.sin(a) * RAD * 0.5, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: Rn.range(1, 2.4), drag: 1.4, ramp: [F[7], F[5], F[4], F[2]], delay: Rn.range(0.05, 0.3) });
  }
  // rocks and burning brands thrown clear: they arc over their own shadow and land
  const rock = (p, x, y, s, q, k) => {
    const r = Math.max(0.8, s * 0.9), a = q.seed + air.t * q.spin;
    p.circle(x, y, r + 0.7, SOOT, Math.min(1, k * 4));
    p.circle(x, y, r, ROCK[1], Math.min(1, k * 4));
    p.px(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, ROCK[2]);
  };
  const brand = (p, x, y, s, q) => {
    p.circle(x, y, 1.4, F[3]);
    p.px(x, y, Math.sin(air.t * 40 + q.seed) > 0 ? F[8] : F[6]);
    p.glow(x, y, 6, F[5], 0.5);
  };
  for (let i = 0; i < Math.round(16 * S); i++) {
    const a = Rn.range(0, TAU), sp = Rn.range(50, 150) * S;
    air.add({ kind: "flyer", x: Math.cos(a) * 4, y: Math.sin(a) * 4, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: Rn.range(110, 230), life: 3, size: Rn.range(1, 2.4), drag: 0.35, bounce: 0.3, spin: Rn.range(-12, 12), draw: rock });
  }
  for (let i = 0; i < Math.round(6 * S); i++) {
    const a = Rn.range(0, TAU), sp = Rn.range(70, 160) * S;
    air.add({ kind: "flyer", x: 0, y: 0, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: Rn.range(150, 260), life: 3, size: 1.4, drag: 0.4, brand: true, draw: brand });
  }
  // the doughnut of dust that rolls out along the floor
  for (let i = 0; i < Math.round(46 * S); i++) {
    const a = Rn.range(0, TAU), sp = Rn.range(120, 260) * Math.sqrt(S);
    floor.add({ kind: "smoke", x: Math.cos(a) * RAD * Rn.range(0.3, 0.8), y: Math.sin(a) * RAD * Rn.range(0.3, 0.8), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: Rn.range(1.1, 2.2), size: Rn.range(4, 10) * S, col: mix(dust, Rn.chance(0.5) ? WHITE : SOOT, Rn.range(0, 0.25)), alpha: 0.6, drag: Rn.range(3, 4.4), delay: Rn.range(0.02, 0.12) });
  }
  // the smoke column, rising at the camera: big dark puffs over the middle that swell and drift off
  for (let i = 0; i < Math.round(12 * S); i++) {
    const a = Rn.range(0, TAU), d = Rn.range(0, RAD * 0.8), sp = Rn.range(6, 28);
    top.add({ kind: "smoke", x: Math.cos(a) * d, y: Math.sin(a) * d, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: Rn.range(1.6, 2.6), size: RAD * Rn.range(0.5, 0.85), alpha: 0.78, drag: 0.8, delay: Rn.range(0.25, 0.55) });
  }

  // the scorch: a blackened blot with hot cracks that cool from white to nothing
  function scorch(p, fade) {
    if (fade <= 0) return;
    const heat = Math.pow(clamp(1 - t / 1.6), 1.5);
    blob(p, 0, 0, RAD * 1.7 * Math.min(1, t / 0.08), 0.3, o.seed, (d, x, y, out) => {
      const k = rand(Math.floor(x), Math.floor(y), 3), n = (noise2(x * 0.22 + o.seed, y * 0.22, 11) + 1) / 2;
      const T = heat * (1.15 - d * 1.1) + (n - 0.5) * 0.7 * heat - k * 0.12;
      if (T > 0.08) {
        out.c = HOT[Math.min(HOT.length - 1, Math.floor((1 - Math.min(1, T)) * (HOT.length - 1)) + 1)];
        out.a = fade;
        out.l = out.c;
        out.k = 0.25 * T * fade;
      } else {
        out.c = d < 0.55 || n < 0.4 ? SOOT : SOOT2;
        out.a = (d < 0.8 - k * 0.15 ? 1 : (1 - d) * 4) * fade;
      }
    });
  }

  return {
    update(dt) {
      t += dt;
      for (let i = blazes.length - 1; i >= 0; i--) {
        const b = blazes[i];
        if ((b.life -= dt) <= 0) {
          blazes.splice(i, 1);
          continue;
        }
        b.acc += dt;
        while (b.acc > 0.06) {
          b.acc -= 0.06;
          air.add({ kind: "fire", x: b.x + Rn.range(-1.5, 1.5), y: b.y + Rn.range(-1.5, 1.5), vx: Rn.range(-6, 6) + 4, vy: Rn.range(-6, 6) - 3, life: Rn.range(0.2, 0.4), size: 1.6 * (b.life / b.max) + 0.8, ramp: HOT.slice(1), drag: 2, smoke: Rn.chance(0.3) ? 0.6 : 0, smokeCol: hex("#3a343f") });
        }
      }
      for (const q of air.list) if (q.brand && q.z > 0 && Rn.chance(0.7)) air.add({ kind: "fire", x: q.x, y: q.y - q.z * 0.15, life: Rn.range(0.12, 0.25), size: 1.3, ramp: HOT.slice(1), drag: 3 });
      floor.update(dt);
      air.update(dt);
      top.update(dt);
      lights.update(dt);
    },
    drawBack(p) {
      scorch(p, 1 - smooth(meta.duration - 1.1, meta.duration - 0.15, t));
      for (const b of blazes) p.glow(b.x, b.y, 7, F[5], 0.35 * (b.life / b.max));
      floor.draw(p, "floor");
      air.draw(p, "floor");
    },
    draw(p) {
      // shock ring: fast out, thinning
      const k = t / 0.45;
      if (k < 1) shock(p, RAD * 0.8 + RAD * 4.2 * ease.outCubic(k), 3.5 * (1 - k) + 0.6, Math.min(1, 1.25 - k), F[7], F[4]);
      const k2 = (t - 0.04) / 0.6;
      if (k2 > 0 && k2 < 1) shock(p, RAD * 0.5 + RAD * 2.6 * ease.outQuart(k2), 1.5 * (1 - k2) + 0.4, (1 - k2) * 0.7, mix(dust, WHITE, 0.4), dust);
      // the fireball's body under the puffs, so they read as one boiling mass
      const fb = 1 - t / 0.55;
      if (fb > 0) {
        p.disc(0, 0, RAD * (1.2 + 0.9 * (1 - fb)), F[3], 0.55 * fb);
        p.glow(0, 0, RAD * 2.4, F[5], 0.3 * fb);
      }
      air.draw(p, "air");
      // the white hero frames
      if (t < 0.1) {
        const f = 1 - t / 0.1, r = RAD * (1.1 - 0.3 * f);
        p.circle(0, 0, r + 2, F[4]);
        p.circle(0, 0, r, f > 0.4 ? WHITE : F[7]);
        p.circle(0, 0, r * 0.55, WHITE);
      }
      top.draw(p, "floor");
      lights.draw(p);
    },
  };
}
