# MEDDICC deal coach

A local website where an AI agent interviews you about a deal, scores the seven MEDDICC elements, and lists each gap with a fix and a question to ask the customer.

## Run

```bash
npm install
```

With Claude (answers are sent to Anthropic):

```bash
export ANTHROPIC_API_KEY=your-key
npm start
```

With a local model (answers stay on this Mac), in two terminals:

```bash
~/llama.cpp/build/bin/llama-server -m ~/agent-smith/models/phi-4-Q5_K_M.gguf --host 127.0.0.1 --port 8080 -c 8192
```

```bash
CARI_PROVIDER=local npm start
```

Then open http://127.0.0.1:4317.

## Settings

| Variable | Default |
|---|---|
| `CARI_PROVIDER` | `claude` (or `local`) |
| `CARI_CLAUDE_MODEL` | `claude-opus-5-5` (`claude-haiku-5-5` costs far less) |
| `CARI_LOCAL_URL` | `http://127.0.0.1:8080` |
| `CARI_PORT` | `4317` |
| `CARI_DB` | `DATA/store/cari_meddic.db` |

## Scoring

Each element has four criteria. A criterion is 0 (unknown), 1 (your belief) or 2 (customer evidence). Element score is the share of 8 points earned, and the deal score is the average of the seven. Below 40 is red, 40 to 74 amber, 75 and up green.

A grade counts only when the model quotes words that appear in your answer. The page says when a grade was dropped for this reason.

Local model quality matters. In a single trial on this Mac, Phi-4 14B graded a sample answer correctly, while Llama 3.1 8B missed most of it.

Edit questions in `COMPUTE/cari_rubric.ts` and fixes in `COMPUTE/cari_playbook.ts`.

## Layout

| Folder | Holds |
|---|---|
| `UX/` | The page |
| `COMPUTE/` | Scoring, the agent, the server |
| `DATA/` | SQLite |

## Check

```bash
npm test
npm run typecheck
```
# MEDDEC
