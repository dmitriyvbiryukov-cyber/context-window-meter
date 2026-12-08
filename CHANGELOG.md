# 1.1.0 — experimental

- Local Unicode-aware heuristic (not BPE; exact tokenizer deferred).
- Configurable working budget; no unverified model-specific capacity claims.
- Experimental SSE delta counting when a baseline exists; may double-count or become stale if the server stream changes.
- Validate page messages, constrain origins and remove conversation URL logging.
- No new runtime permissions or dependencies. Budget resets on reload.
- Browser integration testing pending; do not rely on percentage as actual server context occupancy.
