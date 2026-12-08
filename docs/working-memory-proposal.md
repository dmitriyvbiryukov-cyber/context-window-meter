# Deferred proposal: local working memory

Not implemented; outside the first public release.

Store a user-approved compact CONTEXT.md per project in extension-origin IndexedDB, with revision history, explicit import/export and deletion. The model cannot directly access this database. The extension would insert a selected revision into the composer and extract proposed updates from assistant replies, requiring user approval before persistence. Avoid automatic submission, hidden prompt injection, overwriting drafts, cross-project data mixing and unbounded reinjection of the full journal.

Start with manual save/restore/export. Evaluate reliability and privacy before automation. Update the privacy policy and store disclosures before shipping persistent conversation-derived content.
