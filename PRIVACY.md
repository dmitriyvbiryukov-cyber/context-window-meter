# Privacy Policy — Context Window Meter

Last updated: December 8, 2026. Applies to release candidate v1.4.2.

## Purpose

The extension estimates the size of accessible conversation history and helps users prepare checkpoints and handoffs in ChatGPT Web.

## Data processing

The extension operates on https://chatgpt.com/. It observes conversation responses already requested by the website, reads accessible message text and metadata, and computes estimated counts locally. It uses conversation/message identifiers temporarily to associate and deduplicate history, and model identifiers to select a working budget.

Conversation contents and per-message counts are processed in browser memory. The extension does not intentionally persist conversation text or message identifiers to disk. Aggregate counts are communicated between extension components to display the popup and toolbar badge.

The extension stores user preferences (including manually selected subscription plan), model budget overrides, observed model identifiers, and editable Summary/Handoff templates in chrome.storage.local. These remain on the device until cleared, replaced or the extension is removed. Do not put credentials or sensitive personal information in reusable templates.

When requested, the extension attempts to insert a selected template into the ChatGPT composer. It does not automatically submit it. If the user subsequently sends the message, ChatGPT processes it under its own policies.

## Network and third parties

This version passively observes ChatGPT's existing history requests. Its manual Load history feature requests earlier pages from the same ChatGPT conversation endpoint, using the original request's headers and credentials mode in page memory. A best-effort automatic refresh after generation, or a user-requested Refresh data action, requests recent history from the same conversation endpoint. Detection uses the generation control and an in-memory signature of the rendered assistant response; no response text or signature is sent across extension contexts. It does not expose authorization headers to the popup or persist them. The page-world command bridge is not a security boundary against scripts already running on ChatGPT. It has no developer-operated backend, analytics, advertising, remote code or telemetry, and does not send conversation content to the developer or third parties. Normal ChatGPT network activity is unaffected.

## Permissions

- Access to https://chatgpt.com/*: required for history observation and user-requested composer insertion.
- storage: required to persist local preferences, templates and model identifiers.

## User control

Edit or restore preferences in Settings. Remove the extension to remove its local extension storage. The extension does not delete conversation data stored by ChatGPT.

The extension limits its use of user data to its disclosed single purpose. Its use of user data adheres to the Chrome Web Store User Data Policy, including the Limited Use requirements. It does not sell user data, use it for advertising or creditworthiness, or transfer it to the developer. The user controls whether a template is subsequently submitted to ChatGPT.

## Contact

Report privacy concerns through [GitHub Issues](https://github.com/dmitriyvbiryukov-cyber/context-window-meter/issues). Do not attach private conversation captures or secrets.

Independent project; not affiliated with OpenAI.
