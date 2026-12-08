# Context Window Meter for ChatGPT

**Monitor. Preserve. Continue.**

A practical reminder to create a checkpoint or prepare a handoff during long ChatGPT sessions — not a precision context-window measuring instrument.

An independent, local-first Chrome extension for ChatGPT Web.

> Visual release candidate (v1.4.3; v1.4.2 functional baseline: 27 automated tests passed; visual acceptance pending). Not yet published in the Chrome Web Store. Not affiliated with OpenAI.

## Why use it?

Long AI conversations accumulate messages, search results and other tool output. Their saved history can become much larger than the context available to a model for a particular response. Context Window Meter helps you observe this growth and prepare a checkpoint or a handoff before continuing work.

The exact active context and server-side selection of history are not exposed to this extension. A more precise tokenizer would not resolve that uncertainty. We intentionally use a lightweight approximate counter as a reminder against a user-defined working budget. It does **not** measure the model's actual server-side context window, detect compaction reliably, predict forgetting, or guarantee that a model will retain earlier facts.

## Current features

- Native toolbar badge and popup; no floating overlay on the chat.
- Two estimated token counts: conversation (user and assistant messages, including available assistant tool calls) and extended history (including available tool results and service text).
- Configurable working budget, individual model overrides, summary and handoff thresholds.
- Passive collection and bounded, user-requested loading of earlier history pages; message-ID deduplication and partial-history indicator.
- Editable Summary and Handoff prompts. Summary requests numbered checkpoints; Handoff requests a self-contained transfer package. Insertion is best effort, preserves drafts by design, and never submits a message automatically. If insertion fails, use the copy fallback. Factory prompts follow the UI language; customized prompts remain unchanged.
- Russian and English UI, browser-language detection, manual language selection, light/dark/system appearance.
- Local settings persistence. No developer backend, analytics, advertising or third-party telemetry.

## Install from source

```bash
git clone https://github.com/dmitriyvbiryukov-cyber/context-window-meter.git
cd context-window-meter
git switch context-monitor-v1.1
npm test
```

Open `chrome://extensions/`, enable Developer mode, select Load unpacked, and choose the repository root. Pin the extension and reload ChatGPT.

After updating the source, reload the extension in Chrome and refresh the ChatGPT page.

## How to interpret the meter

The percentage is estimated text tokens divided by your configured working budget, not the percentage of an actual context window. The fallback 128,000-token budget is illustrative. Select your ChatGPT plan in Settings to see published product-level total windows and use conservative suggested working budgets for recognized model identifiers. Individual overrides take precedence. Suggested budgets are heuristics, not empirically calibrated limits. Values can exceed 100%.

A tilde (~) indicates incomplete history. Use Load history to request earlier pages sequentially (up to 20 pages or 60 seconds per run), or scroll upward manually. You can stop and resume. Refresh data requests a bounded recent-history snapshot without reloading the page. A best-effort refresh after generation requests the recent history, not every older page. Reload the page to obtain a new baseline if the display is stale.

The conversation metric excludes tool results but can include assistant service messages. Extended history includes available tool output. Neither metric accounts precisely for server-side selection, summarization, hidden context, images, files or output reserves.

Default warning thresholds are 50% for a summary and 70% for a handoff. These are configurable operational heuristics, not validated degradation thresholds.

A Summary is a semantic checkpoint, not a server-side compaction command. A Handoff is a portable working-state document; files and tools may need to be reconnected in the next session.

## Architecture and technology

Manifest V3, plain JavaScript, HTML and CSS, Node.js built-in test runner. No runtime package dependencies.

| File | Responsibility |
| --- | --- |
| page_script.js | Observe same-origin conversation JSON responses, normalize legacy mapping and flat messages, count loaded pages |
| history-loader.js | Bounded sequential history loading |
| composer.js | Primary editor selection and template insertion |
| estimate.js | Local Unicode-aware token heuristic, not BPE |
| content.js | Validate metric messages and insert user-selected templates into the composer |
| background.js | Per-tab toolbar badge |
| config.js | Working budgets, thresholds, default templates and local preferences |
| popup.html / popup.js / popup.css / brand.css | Native popup, settings and shared brand presentation |
| options.html / options.js | Settings |
| i18n.js | Russian/English translations |

The internal ChatGPT Web API is undocumented and subject to change. Compatibility is best effort.

## Development

```bash
npm test
npm run package
```

The packaging command writes `dist/extension.zip`. Run tests and browser acceptance checks before publishing. See [release checklist](docs/release-checklist.md).

Never commit raw conversation captures, credentials or account metadata. Use synthetic fixtures. The unused inherited fixture was removed from the working tree; this does not remove its earlier Git history. Do not redistribute history until it has been reviewed.

## Release status

Post-response refresh is implemented on a best-effort basis using the native generation control or a settled change in the rendered assistant response, followed by a bounded request for the recent history. The primary automatic and manual refresh scenarios were confirmed in Chrome; behavior depends on the website and may be delayed. Exact BPE tokenization and persistent working memory are outside the first release. No commitment to implement them is made.

## Privacy and license

See [Privacy Policy](PRIVACY.md), [CHANGELOG](CHANGELOG.md) and [MIT License](LICENSE). Original copyright and attribution are retained. This is an independently developed derivative, not an official OpenAI product.

## Visual identity

Gauge icon and shared graphite/mint brand palette. See [Brand & UI Design System v1.0](docs/brand-ui-design-system.md). The design-only update preserves thresholds, metric calculation, settings, permissions and network behavior. Updated store screenshots must be captured from the actual installed extension.
