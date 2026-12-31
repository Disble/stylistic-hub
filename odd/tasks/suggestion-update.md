# Suggestion update — Hub (T5)
This branch adds the optional feedback `proposal { text, origin }` stored with the decision and the inquiry follow-up `currentText`, announces `proposalText: true` in availability, and makes every reader of the accepted or rejected text use the final proposal while the initial suggestion stays as it was.
S5: "The Hub learns the text the author accepted. Today feedback sends only id, action and comment, so accepting «turquesa» would teach the profile that «celeste» was right. — `GET /inquiries/availability` adds `proposalText: true`. Only then a client sends the new optional fields; a Hub that does not announce it receives today's bytes, and today's clients keep working. — Feedback: optional `proposal: { text, origin }`, `origin` is `alternative` (came from the inquiry, also if edited later) or `author`; sent only when the final proposal is not the initial one, on accept and on reject. The Hub stores it with the decision and every reader that says what was accepted or rejected (profile update, feedback step, metrics text) uses it. The initial suggestion is never overwritten. — Inquiry follow-up: optional `currentText`, sent when the proposal is not the one of the first question, so the investigator knows it. The stored first card does not change."
Storage: SQLite migration 15 is an additive expand (`feedback.proposal_text`, `feedback.proposal_origin`, nullable); old databases load and the observability record adds the same nullable columns to `decision` when opening an old file.
The full specification is `odd/tasks/suggestion-update.md` of stylistic-modules.

## Hub delivery 2 — C1–C5

- [x] C1 — `GET /inquiries/progress/{progressId}` returns optional `partial` while the final answer is written (in memory only, withdrawn with an early submit).
- [x] C2 — `DELETE /inquiries/progress/{progressId}` stops the question through its `AbortSignal`, stores no turn, answers `204` even for unknown or finished ids.
- [x] C3 — failed `POST /inquiries` answers problem `quota` (`429`) or `connection` (`502`); other failures stay generic.
- [x] C4 — `GET /inquiries/availability` models carry optional `provider` (provider display name).
- [x] C5 — `POST /feedback` accepts optional `consulted: true`, stored beside `proposal` for metrics (SQLite and the DuckDB `decision_proposal` side table), announced by `proposalText`.
