import test from "node:test";
import assert from "node:assert/strict";
import { inspectGif89a, evaluatePlatformBudgets } from "../src/index.mjs";

function makeSyntheticGif({ width = 128, height = 128, frames = 4, delayCs = 8, transparent = true, disposal = 2, padBytes = 0 } = {}) {
  const out = [
    0x47, 0x49, 0x46, 0x38, 0x39, 0x61, // GIF89a
    width & 0xff, width >> 8, height & 0xff, height >> 8,
    0x80, 0x00, 0x00, // 2-color GCT
    0x00, 0x00, 0x00, 0xff, 0xff, 0xff
  ];
  // NETSCAPE2.0 infinite loop
  out.push(0x21, 0xff, 0x0b, ...Array.from("NETSCAPE2.0").map(c => c.charCodeAt(0)), 0x03, 0x01, 0x00, 0x00, 0x00);
  for (let i = 0; i < frames; i++) {
    const gcePacked = ((disposal & 7) << 2) | (transparent ? 1 : 0);
    out.push(0x21, 0xf9, 0x04, gcePacked, delayCs & 0xff, delayCs >> 8, 0x00, 0x00);
    out.push(0x2c, 0, 0, 0, 0, 1, 0, 1, 0, 0);
    out.push(0x02, 0x02, 0x44, 0x01, 0x00);
  }
  if (padBytes > 0) {
    // Comment extension padding
    out.push(0x21, 0xfe);
    let left = padBytes;
    while (left > 0) {
      const n = Math.min(255, left);
      out.push(n);
      for (let j = 0; j < n; j++) out.push(0x20);
      left -= n;
    }
    out.push(0x00);
  }
  out.push(0x3b);
  return new Uint8Array(out);
}

test("1. Parses GIF89a dimensions, loop count, frames, duration, and disposal=2 alpha safety", () => {
  const gif = makeSyntheticGif({ width: 128, height: 128, frames: 10, delayCs: 8, transparent: true, disposal: 2 });
  const info = inspectGif89a(gif);
  assert.equal(info.header, "GIF89a");
  assert.equal(info.width, 128);
  assert.equal(info.height, 128);
  assert.equal(info.frameCount, 10);
  assert.equal(info.durationSec, 0.8);
  assert.equal(info.loopCount, 0);
  assert.equal(info.hasTransparency, true);
  assert.equal(info.alphaDisposalSafe, true);
  assert.deepEqual(info.disposalTypes, [2]);
});

test("2. Flags transparent GIF using disposal=1 as alpha ghosting risk", () => {
  const gif = makeSyntheticGif({ frames: 5, transparent: true, disposal: 1 });
  const info = inspectGif89a(gif);
  assert.equal(info.hasTransparency, true);
  assert.equal(info.alphaDisposalSafe, false);
  assert.equal(info.alphaGhostRiskFrames, 5);
});

test("3. Enforces exact Slack 128 KiB (131,072 B) and 50-frame ceilings", () => {
  const okGif = makeSyntheticGif({ width: 128, height: 128, frames: 50 });
  const okSlack = evaluatePlatformBudgets(inspectGif89a(okGif)).find(c => c.id === "slack-emoji");
  assert.equal(okSlack.pass, true);

  const tooManyFrames = makeSyntheticGif({ width: 128, height: 128, frames: 51 });
  const failFrames = evaluatePlatformBudgets(inspectGif89a(tooManyFrames)).find(c => c.id === "slack-emoji");
  assert.equal(failFrames.pass, false);
  assert.match(failFrames.reasons.join(" "), /frames 51 > 50/);

  const tooHeavy = makeSyntheticGif({ width: 128, height: 128, frames: 4, padBytes: 132_000 });
  const failBytes = evaluatePlatformBudgets(inspectGif89a(tooHeavy)).find(c => c.id === "slack-emoji");
  assert.equal(failBytes.pass, false);
  assert.match(failBytes.reasons.join(" "), /> 131072/);
});

test("4. Enforces Discord 256 KB emoji and 320x320 <= 5s sticker rules", () => {
  const stickerOk = inspectGif89a(makeSyntheticGif({ width: 320, height: 320, frames: 25, delayCs: 10 }));
  const resOk = evaluatePlatformBudgets(stickerOk).find(c => c.id === "discord-sticker");
  assert.equal(resOk.pass, true);

  const stickerLong = inspectGif89a(makeSyntheticGif({ width: 320, height: 320, frames: 60, delayCs: 10 }));
  const resLong = evaluatePlatformBudgets(stickerLong).find(c => c.id === "discord-sticker");
  assert.equal(resLong.pass, false);
  assert.match(resLong.reasons.join(" "), /duration 6s > 5s/);
});

test("5. Enforces Twitch 112px and 60-frame animated emote limits", () => {
  const okTwitch = evaluatePlatformBudgets(inspectGif89a(makeSyntheticGif({ width: 112, height: 112, frames: 60 }))).find(c => c.id === "twitch-emote");
  assert.equal(okTwitch.pass, true);
  const badTwitch = evaluatePlatformBudgets(inspectGif89a(makeSyntheticGif({ width: 128, height: 128, frames: 61 }))).find(c => c.id === "twitch-emote");
  assert.equal(badTwitch.pass, false);
  assert.equal(badTwitch.reasons.length, 2);
});

test("6. Normalizes sub-20ms browser GIF delays to 100ms per WHATWG behavior", () => {
  const info = inspectGif89a(makeSyntheticGif({ frames: 4, delayCs: 1 }));
  assert.equal(info.totalDurationMs, 400);
});

test("7. Opaque GIFs pass alpha safety regardless of disposal=1", () => {
  const info = inspectGif89a(makeSyntheticGif({ frames: 4, transparent: false, disposal: 1 }));
  assert.equal(info.hasTransparency, false);
  assert.equal(info.alphaDisposalSafe, true);
});

test("8. Rejects invalid non-GIF headers cleanly", () => {
  assert.throws(() => inspectGif89a(new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0, 0, 0])), /Invalid GIF header/);
});
