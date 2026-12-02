#!/usr/bin/env node
import fs from "node:fs/promises";
import { inspectGif89a, evaluatePlatformBudgets } from "../src/index.mjs";

const args = process.argv.slice(2);
const asJson = args.includes("--json");
const file = args.find((a) => !a.startsWith("-"));

if (!file) {
  console.error("Usage: gif89a-check <file.gif> [--json]");
  process.exit(1);
}

const bytes = new Uint8Array(await fs.readFile(file));
const info = inspectGif89a(bytes);
const checks = evaluatePlatformBudgets(info);

if (asJson) {
  console.log(JSON.stringify({ file, info, checks }, null, 2));
} else {
  console.log(`${file} — ${info.header} ${info.width}x${info.height} · ${info.frameCount}f · ${info.durationSec}s · ${info.bytes} B`);
  console.log(`Alpha: ${info.hasTransparency ? (info.alphaDisposalSafe ? "disposal=2 SAFE" : `WARNING (${info.alphaGhostRiskFrames} frame(s) missing disposal=2)`) : "Opaque"}`);
  for (const c of checks) {
    console.log(`  [${c.pass ? "PASS" : "FAIL"}] ${c.name}${c.pass ? "" : " — " + c.reasons.join(", ")}`);
  }
}
