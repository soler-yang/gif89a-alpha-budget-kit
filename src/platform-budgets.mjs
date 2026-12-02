/**
 * Verified 2026 Platform Byte-Budget & Dimension Rules
 * Sources: Slack Help Center, Discord Developer Docs & Help Center, Twitch Creator Camp,
 * Mailchimp & Klaviyo Email/MMS Guidelines.
 */

export const PLATFORM_BUDGETS = [
  {
    id: "slack-emoji",
    name: "Slack Custom Emoji",
    maxBytes: 131_072, // 128 KiB exact binary limit
    maxDim: 128,
    squarePreferred: true,
    maxFrames: 50,
    maxDurationSec: null,
    toolUrl: "https://offlinegifeditor.com/slack-emoji-maker"
  },
  {
    id: "discord-emoji",
    name: "Discord Server Emoji",
    maxBytes: 262_144, // 256 KB
    maxDim: 128,
    squarePreferred: true,
    maxFrames: null,
    maxDurationSec: null,
    toolUrl: "https://offlinegifeditor.com/discord-gif-compressor"
  },
  {
    id: "discord-sticker",
    name: "Discord Server Sticker",
    maxBytes: 524_288, // 512 KiB
    maxDim: 320,
    exactDim: 320,
    maxFrames: null,
    maxDurationSec: 5.0,
    recommendedFormat: "APNG",
    toolUrl: "https://offlinegifeditor.com/discord-sticker-maker"
  },
  {
    id: "twitch-emote",
    name: "Twitch Animated Emote",
    maxBytes: 1_048_576, // 1 MB
    maxDim: 112,
    squarePreferred: true,
    maxFrames: 60,
    maxDurationSec: null,
    toolUrl: "https://offlinegifeditor.com/twitch-emote-resizer"
  },
  {
    id: "email-newsletter",
    name: "Email Newsletter (Mailchimp / Klaviyo)",
    maxBytes: 1_048_576, // 1 MB recommended
    maxDim: 600,
    squarePreferred: false,
    maxFrames: null,
    maxDurationSec: null,
    toolUrl: "https://offlinegifeditor.com/gif-compressor"
  },
  {
    id: "discord-chat-free",
    name: "Discord Free Chat Upload",
    maxBytes: 10_485_760, // 10 MB
    maxDim: 1920,
    squarePreferred: false,
    maxFrames: null,
    maxDurationSec: null,
    toolUrl: "https://offlinegifeditor.com/gif-compressor"
  }
];

export function evaluatePlatformBudgets(info) {
  return PLATFORM_BUDGETS.map((slot) => {
    const reasons = [];
    if (info.bytes > slot.maxBytes) {
      reasons.push(`bytes ${info.bytes} > ${slot.maxBytes}`);
    }
    if (slot.exactDim && (info.width !== slot.exactDim || info.height !== slot.exactDim)) {
      reasons.push(`dimensions ${info.width}x${info.height} != ${slot.exactDim}x${slot.exactDim}`);
    } else if (Math.max(info.width, info.height) > slot.maxDim) {
      reasons.push(`dimensions ${info.width}x${info.height} > ${slot.maxDim}px`);
    }
    if (slot.maxFrames && info.frameCount > slot.maxFrames) {
      reasons.push(`frames ${info.frameCount} > ${slot.maxFrames}`);
    }
    if (slot.maxDurationSec && info.durationSec > slot.maxDurationSec) {
      reasons.push(`duration ${info.durationSec}s > ${slot.maxDurationSec}s`);
    }
    return {
      id: slot.id,
      name: slot.name,
      pass: reasons.length === 0,
      reasons,
      toolUrl: slot.toolUrl
    };
  });
}
