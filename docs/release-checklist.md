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
