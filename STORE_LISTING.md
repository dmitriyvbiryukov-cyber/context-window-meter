# Chrome Web Store listing draft

Not submitted. Validate the packaged release before submission.

## Name
Context Window Meter for ChatGPT

## English

### Short description
Know when to pause and preserve your ChatGPT working context with approximate history estimates, summaries and handoffs.

### Description
Monitor. Preserve. Continue.

Long ChatGPT conversations can accumulate more history than a model can actively use. Context Window Meter helps you decide when to create a checkpoint or prepare a handoff to a new conversation.

Set your own working budget and warning thresholds. View estimated conversation and extended-history sizes, collect older history when needed, and insert editable Summary or Handoff prompts without automatically sending them.

The counter is intentionally approximate: the actual active server context is not exposed to the extension. The thresholds are reminders, not predictions of when ChatGPT will forget information.

Local processing, no developer backend, no analytics. English and Russian interfaces. Independent project, not affiliated with OpenAI.

## Русский

### Краткое описание
Следите за ростом истории ChatGPT и вовремя сохраняйте рабочее состояние с помощью Summary и Handoff.

### Описание
Контролируйте рост истории, сохраняйте рабочее состояние, продолжайте работу в новой сессии.

Расширение приблизительно оценивает объём доступной истории и напоминает о достижении выбранного рабочего бюджета. Настраивайте пороги, просматривайте статистику, загружайте ранние страницы по необходимости и вставляйте редактируемые промпты Summary и Handoff без автоматической отправки.

Активный серверный контекст недоступен расширению. Показатели приблизительны, а предупреждения не предсказывают момент потери контекста.

Локальная обработка, без серверов разработчика и аналитики. Русский и английский интерфейсы. Независимый проект, не связанный с OpenAI.

## Single purpose
Help users preserve working context during long ChatGPT sessions through approximate history estimates and user-controlled checkpoints and handoffs.

## Permission explanations
- chatgpt.com access: observe history, request bounded same-conversation history updates, and insert templates at the user's request.
- storage: save preferences, model budget overrides, observed model identifiers and reusable templates.

## Assets and disclosures
Pending browser acceptance, privacy review and actual screenshots. See docs/release-checklist.md.

## Review disclosure notes

The extension processes accessible ChatGPT conversation content and identifiers in memory, and uses the existing authenticated request context to retrieve only history for the same conversation. It stores preferences and templates locally. Disclose website content and other applicable user-data categories in the dashboard according to the actual processing, even without developer-side collection. No remote code, developer server or automatic message submission. Privacy policy: PRIVACY.md (verify the public URL before submission).
