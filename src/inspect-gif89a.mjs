/**
 * Zero-dependency GIF87a/GIF89a Binary Inspector
 * Parses Logical Screen Descriptor, Graphic Control Extensions (GCE), frame count,
 * browser-normalized duration (clamping <20ms delays to 100ms per WHATWG/browser behavior),
 * transparency index presence, and disposal=2 alpha-safety warnings.
 */

export function inspectGif89a(input) {
  const b = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (b.length < 14) throw new Error("Buffer too short to be a valid GIF");
  const header = String.fromCharCode(b[0], b[1], b[2], b[3], b[4], b[5]);
  if (header !== "GIF87a" && header !== "GIF89a") {
    throw new Error(`Invalid GIF header: ${header}`);
  }
  const width = b[6] | (b[7] << 8);
  const height = b[8] | (b[9] << 8);
  const packed = b[10];
  const hasGlobalColorTable = Boolean(packed & 0x80);
  const globalColors = hasGlobalColorTable ? 1 << ((packed & 0x07) + 1) : 0;

  let p = 13;
  if (hasGlobalColorTable) p += globalColors * 3;

  let frameCount = 0;
  let totalDurationMs = 0;
  let hasTransparency = false;
  let transparentFrames = 0;
  let alphaGhostRiskFrames = 0;
  const disposalTypes = new Set();
  let loopCount = null;
  let pendingGce = null;

  while (p < b.length) {
    const sig = b[p++];
    if (sig === 0x3b) break; // Trailer
    if (sig === 0x21) {
      if (p >= b.length) break;
      const label = b[p++];
      if (label === 0xf9 && p + 5 < b.length && b[p] === 4) {
        const gcePacked = b[p + 1];
        const disposal = (gcePacked >> 2) & 0x07;
        const transparent = Boolean(gcePacked & 0x01);
        const rawDelayMs = (b[p + 2] | (b[p + 3] << 8)) * 10;
        pendingGce = { disposal, transparent, delayMs: rawDelayMs < 20 ? 100 : rawDelayMs };
      } else if (label === 0xff && p + 12 < b.length && b[p] === 11) {
        const appId = String.fromCharCode(...b.slice(p + 1, p + 12));
        if ((appId === "NETSCAPE2.0" || appId === "ANIMEXTS1.0") && p + 16 < b.length) {
          const subLen = b[p + 12];
          if (subLen === 3 && b[p + 13] === 1) {
            loopCount = b[p + 14] | (b[p + 15] << 8);
          }
        }
      }
      while (p < b.length && b[p] > 0) p += b[p] + 1;
      p++;
    } else if (sig === 0x2c) {
      if (p + 9 > b.length) break;
      frameCount++;
      if (pendingGce) {
        disposalTypes.add(pendingGce.disposal);
        totalDurationMs += pendingGce.delayMs;
        if (pendingGce.transparent) {
          hasTransparency = true;
          transparentFrames++;
          if (pendingGce.disposal !== 2 && pendingGce.disposal !== 3) {
            alphaGhostRiskFrames++;
          }
        }
        pendingGce = null;
      } else {
        totalDurationMs += 100;
      }
      const imgPacked = b[p + 8];
      p += 9;
      if (imgPacked & 0x80) p += 3 * (1 << ((imgPacked & 0x07) + 1));
      p++; // LZW min code size
      while (p < b.length && b[p] > 0) p += b[p] + 1;
      p++;
    } else {
      break;
    }
  }

  return {
    header,
    width,
    height,
    bytes: b.length,
    frameCount,
    totalDurationMs,
    durationSec: Number((totalDurationMs / 1000).toFixed(2)),
    globalColors,
    loopCount,
    hasTransparency,
    transparentFrames,
    disposalTypes: [...disposalTypes].sort((a, b) => a - b),
    alphaDisposalSafe: !hasTransparency || alphaGhostRiskFrames === 0,
    alphaGhostRiskFrames
  };
}
