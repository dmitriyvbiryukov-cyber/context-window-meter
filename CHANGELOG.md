# Changelog

## 1.4.3 — visual release candidate
- Adopt the approved Gauge icon and shared light/dark brand palette.
- Improve focus indication, control contrast and compact typography.
- Preserve metric calculations, thresholds, toolbar badge colors, localization and network behavior.
- Visual and functional acceptance of this revision pending.

## 1.4.2 — release candidate
- Recognize the observed Russian generation stop button and English Stop label without confusing dictation.
- Preserve accumulated history on ordered overlapping refresh tails, including responses without current_node; disjoint tails remain partial.
- Browser verification pending.

## 1.4.1 — release candidate
- Add settled-response observation as a fallback for changed native stop controls.
- Retry an unchanged recent-history snapshot once after a short delay.
- Refresh data requests the recent history without F5.
- Browser verification pending.

## 1.4.0 — release candidate
- Best-effort bounded post-response refresh, with stale-data warning on failure.
- Product focus: practical checkpoint and handoff reminders, not precision token measurement.
- BPE and persistent working memory excluded from release requirements.
- Browser acceptance and final security checks pending.

## 1.3.6 — development preview
- Distinguish published plan-level total context windows from suggested working budgets.
- Add explicit subscription selection, optional reference budgets and preserve per-model overrides.
- Source: OpenAI pricing, checked 2026-12-08. Suggested budgets are heuristics, not measured effective context lengths.

## 1.3.5 — development preview
- Integrate bounded manual history loader and compact overview/details popup.
- Prioritize composer selection; add visible error and copy fallback.
- English/Russian factory prompts follow locale; preserve custom prompts.
- Align product name and documentation; include MIT license in ZIP.
- Browser validation, security review, BPE and automatic refresh remain pending.

## 1.3.3 — development preview
- Show conversation and extended-history estimates together.
- Add category explanations, appearance options and consistent warning colors.
- Keep partial-history markers separate from warning colors.

## 1.3.2
- Russian/English interface, local language preference, progress bars, readable model settings.
- Expanded numbered Summary and Handoff templates.

## 1.3.1
- Fix initial history response invalidation on chat navigation.

## 1.3.0
- Passive flat messages and legacy mapping support, page aggregation and deduplication.
- Local settings and composer template insertion (best effort).

## 1.2.0–1.2.1
- Native popup and toolbar badge replace floating overlay.
- History-schema diagnostics.

## 1.1.0
- Unicode-aware heuristic, configurable working budget.
- Experimental SSE exploration; subsequently disabled.

All versions are development builds. Exact server context occupancy is not measured.
