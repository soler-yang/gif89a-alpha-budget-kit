# gif89a-alpha-budget-kit

Zero-dependency JavaScript/ESM binary inspector for **CompuServe GIF89a `disposal=2` alpha safety** and **2026 platform byte-budget compliance** (Slack `128 KiB`, Discord `256 KB` emoji & `512 KiB` sticker, Twitch `112 px` / `60 frames`, Email `1 MB`).

Built as the open-source companion toolkit for **[Offline GIF Editor](https://offlinegifeditor.com/)** — a 100% client-side, zero-upload browser GIF workbench.

- **Interactive Browser Playground (0 uploads):** https://soler-yang.github.io/gif89a-alpha-budget-kit/
- **Full Browser Editor:** https://offlinegifeditor.com/

## Why?

1. **Transparent GIF ghosting & black frames:** Many naive GIF tools crop or re-encode transparent frames without preserving `disposal=2` in the Graphic Control Extension (GCE), causing smeared trails or black squares. `inspectGif89a()` flags every transparent frame missing `disposal=2`/`3`.
2. **Exact binary kibibyte rejections:** Slack enforces `131,072 bytes` (`128 KiB`) and `<= 50` frames; Discord enforces `256 KB` for server emojis and `320×320 px · <= 512 KiB · <= 5.0 s` for stickers; Twitch enforces `<= 112 px` and `<= 60` frames.

## Quick Usage

```js
import fs from "node:fs/promises";
import { inspectGif89a, evaluatePlatformBudgets } from "./src/index.mjs";

const bytes = new Uint8Array(await fs.readFile("emote.gif"));
const info = inspectGif89a(bytes);
const checks = evaluatePlatformBudgets(info);

console.log(info.alphaDisposalSafe, checks);
```

### CLI

```bash
node ./bin/cli.mjs path/to/emote.gif
node ./bin/cli.mjs path/to/emote.gif --json
```

## Platform Rules Verified

| Platform Slot | Max Bytes | Dimensions | Frames / Duration | Zero-Upload Browser Fixer |
| --- | ---: | --- | --- | --- |
| **Slack Custom Emoji** | `131,072 B` (`128 KiB`) | `<= 128 × 128 px` | `<= 50` frames | [Slack Emoji Maker](https://offlinegifeditor.com/slack-emoji-maker) |
| **Discord Server Emoji** | `262,144 B` (`256 KB`) | `<= 128 × 128 px` | — | [Discord GIF Compressor](https://offlinegifeditor.com/discord-gif-compressor) |
| **Discord Server Sticker** | `524,288 B` (`512 KiB`) | `320 × 320 px` exact | `<= 5.0 s` (APNG rec.) | [Discord Sticker Maker](https://offlinegifeditor.com/discord-sticker-maker) |
| **Twitch Animated Emote** | `1,048,576 B` (`1 MB`) | `<= 112 × 112 px` | `<= 60` frames | [Twitch Emote Resizer](https://offlinegifeditor.com/twitch-emote-resizer) |
| **Email Newsletter GIF** | `1,048,576 B` (`1 MB`) | `<= 600 px` wide | Outlook Frame #1 safe | [GIF Compressor](https://offlinegifeditor.com/gif-compressor) |

## Tests

```bash
npm test
```

## License

MIT © `rockyyang`
