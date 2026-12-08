# Release checklist

Status: development; publication is not yet approved.

## Functional acceptance

- Full Node test suite passes on a clean checkout.
- Browser tests cover initial history, pagination, duplicate pages, chat switches, model switches and stale responses.
- Manual loading is opt-in, sequential, bounded, cancellable, and stops on HTTP 429; validate authorized request handling without exposing headers.
- Verify automatic refresh after a completed response, or clearly disclose its absence.
- Verify the lightweight estimator handles supported languages and large inputs; label estimates honestly. BPE precision is not a release requirement.
- Verify Summary and Handoff with empty/nonempty drafts, attachments, missing/ambiguous composer, duplicate insertion and copy fallback. Never auto-submit.
- Verify compact popup, Russian/English, light/dark themes, persisted settings and synchronized badge.
- Verify model reference sources and distinguish product window, input budget and empirical effective length.

## Security and privacy

- Audit the inherited fixture and git history for private information before public distribution.
- Review MAIN-world message trust boundaries and authenticated network replay; no arbitrary request bridge.
- Verify only necessary host permissions and storage.
- Audit dependencies and licenses; retain original MIT notice and any applicable third-party notices.
- Inspect built ZIP and network traces; no remote code, developer telemetry or unintended data destinations.
- Align README, privacy policy, manifest, store disclosure and actual release behavior.

## Distribution

- Use existing developer account at https://chrome.google.com/webstore/devconsole and enable two-step verification.
- Review https://developer.chrome.com/docs/webstore/program-policies/ and publishing requirements.
- Prepare icons, real screenshots using synthetic conversations, English/Russian listing and support link.
- Verify final product name and trademark considerations.
- Build ZIP, test the packaged artifact, tag the release, attach checksums.
- Submit as limited/unlisted beta if appropriate; collect feedback before public listing.
- Do not claim exact server context occupancy, guaranteed retention, or verified model-specific thresholds without evidence.

## Evidence recorded 2026-12-08

- PASS: user ran all 27 Node tests at eb54414 (v1.4.2).
- PASS: primary browser scenarios across v1.4.0–1.4.2, including automatic refresh within 20 seconds and explicit refresh within 3–5 seconds. Full accumulated-history preservation in a real browser is not separately confirmed.
- Static review: host access limited to chatgpt.com; storage permission only; runtime has no third-party package dependencies; same-origin requests restricted to the current conversation history paths, bounded response sizes and timing; no automatic prompt submission. The MAIN-world postMessage bridge is not a trusted boundary: page scripts can spoof commands or counts. No arbitrary URL or response-text bridge was identified in reviewed code. This is not a penetration test.
- Packaging: explicit allowlist of runtime files, MIT license and three PNG icons. No fixture, test, source SVG or Git metadata included.
- Removed unused inherited fixture and obsolete stylesheet from the current branch; historical Git objects remain. Historical fixture content and complete repository history have NOT been audited. Do not claim history sanitization.
- Pending: build and inspect actual ZIP; verify installed package; confirm publicly accessible privacy URL; complete dashboard disclosures and actual screenshots. No submission yet.
