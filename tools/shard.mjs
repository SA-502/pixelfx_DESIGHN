#!/usr/bin/env node
// Split effects across machines so each one gets about the same amount of work.
//
//   node tools/shard.mjs "*" --of 19 --shard 3        ids for machine 3 of 19, one per line
//   node tools/shard.mjs "explosions,fire" --of 4 --plan   prints the whole plan
//
// Patterns are comma or space separated, the same ones tools/render.mjs takes.
// Work per effect ~ duration x frame area (bigger, longer effects cost more), and the
// heaviest go first to the lightest machine (greedy longest-first), so no machine lags far behind.

import { resolveIds, loadEffect } from "./lib/fxlib.mjs";

const args = process.argv.slice(2), flags = {}, pats = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--plan") flags.plan = true;
  else if (args[i].startsWith("--")) flags[args[i].slice(2)] = args[++i];
  else pats.push(...args[i].split(/[,\s]+/).filter(Boolean));
}
const n = Math.max(1, +(flags.of ?? 1));
const ids = resolveIds(pats.length ? pats : ["*"]);
const jobs = [];
for (const id of ids) {
  const { meta } = await loadEffect(id);
  const [w, h] = meta.size ?? [160, 120];
  const area = w * h;
  jobs.push({ id, cost: (meta.duration ?? 1) * (meta.fps ?? 30) * area });
}
jobs.sort((a, b) => b.cost - a.cost);
const bins = Array.from({ length: n }, () => ({ cost: 0, ids: [] }));
for (const j of jobs) {
  const b = bins.reduce((m, x) => (x.cost < m.cost ? x : m));
  b.cost += j.cost; b.ids.push(j.id);
}
if (flags.plan) {
  bins.forEach((b, i) => console.log(`machine ${i}: ${b.ids.length} effects, cost ${(b.cost / 1e6).toFixed(1)}`));
} else {
  const k = +(flags.shard ?? 0);
  console.log((bins[k]?.ids ?? []).join("\n"));
}
