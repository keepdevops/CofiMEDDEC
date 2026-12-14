---
name: verify
description: Run the deal coach and drive it in a browser to check a change.
---

Start in the background with a throwaway database (never the default one):

    CARI_DB=<scratch>/verify.db scripts/cari_start.sh local

The page is http://127.0.0.1:4317. It comes up after the model loads, so retry. Stop the background task when done.

Drive it with Playwright:

- `#cari-name` then submit `#cari-new` adds a deal.
- `#cari-answer` then submit `#cari-answer-form` grades an answer; `#cari-skip` moves on without the model.
- `#cari-topic`, `#cari-question`, `#cari-status`, `#cari-scorecard`, `#cari-gaps` show the result.
- While a request runs, the controls are disabled.

Worth checking: a guess-only answer against one with named customer evidence, an empty answer, a reload, "Re-ask me".
