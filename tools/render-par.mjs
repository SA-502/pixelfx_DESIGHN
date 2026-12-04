#!/usr/bin/env node
// Render on every core of this machine at once: the same split as the GitHub workflow (tools/shard.mjs),
// one render.mjs per core.
//
//   node tools/render-par.mjs "*" --sheet --gif            the whole library, all cores
//   node tools/render-par.mjs topdown --sheet --jobs 4     4 processes
//
// Everything after the pattern goes to render.mjs as is. --jobs N picks the process count (default: all cores).

import { spawn, execFileSync } from "node:child_process";
import { cpus } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
let jobs = cpus().length, target = "*";
const pass = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--jobs") jobs = Math.max(1, +args[++i]);
  else if (!args[i].startsWith("--") && i === 0) target = args[i];
  else pass.push(args[i]);
}

const shard = (k) =>
  execFileSync(process.execPath, [join(here, "shard.mjs"), target, "--of", String(jobs), "--shard", String(k)], { encoding: "utf8" })
    .split(/\r?\n/)
    .filter(Boolean);

const t0 = Date.now();
let total = 0, failed = 0;
const runs = [];
for (let k = 0; k < jobs; k++) {
  const ids = shard(k);
  if (!ids.length) continue;
  total += ids.length;
  runs.push(
    new Promise((done) => {
      const s = Date.now();
      const ch = spawn(process.execPath, [join(here, "render.mjs"), ...ids, ...pass], { stdio: ["ignore", "ignore", "inherit"] });
      ch.on("close", (code) => {
        if (code) failed++;
        console.log(`piece ${k}: ${ids.length} effects: ${((Date.now() - s) / 1000).toFixed(1)}s`);
        done();
      });
    }),
  );
}
console.log(`${total} effects on ${runs.length} processes (${cpus().length} cores here)`);
await Promise.all(runs);
console.log(`done in ${((Date.now() - t0) / 1000).toFixed(1)}s${failed ? `, ${failed} pieces failed` : ""}`);
process.exit(failed ? 1 : 0);
