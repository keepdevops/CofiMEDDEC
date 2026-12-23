# MEDDEC: MEDDICC deal coach

A local website where an AI agent interviews you about a deal, scores it with the framework you pick (MEDDICC plus Paper Process, BANT, CHAMP or SPICED), and lists each gap with a fix and a question to ask the customer.

## Requirements

- Node 24 or newer
- One of: an Anthropic API key, a Grok API key, or [llama.cpp](https://github.com/ggml-org/llama.cpp) with a GGUF model

## Run

```bash
git clone https://github.com/keepdevops/MEDDEC.git
cd MEDDEC
```

One command installs what is missing and starts the site: `scripts/cari_start.sh` (Claude), `scripts/cari_start.sh grok`, or `scripts/cari_start.sh local` (also starts the model server). Ctrl-C stops a foreground start; from another terminal use `scripts/cari_stop.sh` to shut down and clear PID files (`--all` also frees the app and model ports). `scripts/cari_start.sh --help` walks through each setup and startup error. Or by hand:

```bash
npm install
```

With Claude (answers are sent to Anthropic):

```bash
export ANTHROPIC_API_KEY=your-key
npm start
```

With Grok (answers are sent to Grok):

```bash
export XAI_API_KEY=your-key
CARI_PROVIDER=grok npm start
```

With a local model (answers stay on this Mac), in two terminals:

```bash
~/llama.cpp/build/bin/llama-server -m ~/agent-smith/models/phi-4-Q5_K_M.gguf --host 127.0.0.1 --port 8080 -c 8192
```

```bash
CARI_PROVIDER=local npm start
```

Then open http://127.0.0.1:4317.

## Frameworks

Pick one when you add a deal. It cannot be changed later, and deals saved before this choice existed are MEDDICC. The score, gaps and interview follow the deal's framework. Each framework besides MEDDICC is one file in `COMPUTE/frameworks/`, holding its questions, gap advice and scripts.

| Framework | Elements | A deal counts in the funnel when the customer has confirmed |
|---|---|---|
| MEDDICC | Metrics, Economic Buyer, Decision Criteria, Decision Process, Paper Process, Pain, Champion, Competition | the Economic Buyer and the Champion |
| BANT | Budget, Authority, Need, Timeline | that money is set aside, and the decision maker |
| CHAMP | Challenges, Authority, Money, Prioritization | the challenge and the decision maker |
| SPICED | Situation, Pain, Impact, Critical Event, Decision | the pain and who decides |

## Settings

| Variable | Default |
|---|---|
| `CARI_PROVIDER` | `claude` (or `grok`, or `local`) |
| `CARI_CLAUDE_MODEL` | `claude-opus-5-5` (`claude-haiku-5-5` costs far less) |
| `CARI_GROK_MODEL` | `grok-4.7` |
| `CARI_GROK_URL` | `https://api.grok.com/v1` |
| `CARI_LOCAL_URL` | `http://127.0.0.1:8080` |
| `CARI_PORT` | `4317` |
| `CARI_DB` | `DATA/store/cari_meddic.db` |
| `CARI_PID_DIR` | `${TMPDIR:-/tmp}/cari` (PID files for `cari_start` / `cari_stop`) |

## Scoring

MEDDICC has four criteria in each element; the others have two. A criterion is 0 (unknown), 1 (your belief) or 2 (customer evidence). Element score is the share of its possible points earned, and the deal score is the average of the elements. Below 40 is red, 40 to 74 amber, 75 and up green.

Some criteria need something to have happened, such as a meeting held or paperwork sent. There, a quote of your own plan ("I will…", "we plan to…") earns nothing.

A grade counts only when the model quotes words that appear in your answer. The page says when a grade was dropped for this reason. Each deal lists its grades with those quotes. The app checks that a quote is in your answer, not that it supports the grade, so read them.

Local model quality matters. In a single trial on this Mac, Phi-4 14B graded a sample answer correctly, while Llama 3.1 8B missed most of it.

Edit questions in `COMPUTE/cari_rubric.ts` and fixes in `COMPUTE/cari_playbook.ts`.

## Cold call practice

In the header, switch **Mode** to **Cold call practice**. Pick a scenario, whom to call (front desk, user/champion, evaluator, or economic buyer), and a mood (busy/skeptical by default, friendly, or hostile). Start the call, type each line you would say, and End call when you are done — the prospect may also hang up. After the call you get a score out of 10, what went well, specific fixes with better lines, people reached mapped to MEDDIC roles, and MEDDIC notes. **Save into coach** creates a MEDDICC deal pre-filled from those notes; **Retry same scenario** redials with the same cast and mood.

Scenarios live in `COMPUTE/coldcall/cari_cold_scenarios.ts` (add a cast of characters and shared facts there). The first full scenario is Swoogo calling Northstar Media Events; the others are lighter stubs. Prompts stay short for local phi-4 on llama-server (`CARI_PROVIDER=local`). Claude and Grok use the same prompts.

## Help

Open **Help** at the bottom of the page for the scoring rules and a call script for every criterion of every framework: what to ask, what counts as evidence, and what to try if the customer dodges. MEDDICC scripts are in `COMPUTE/cari_scenarios.ts`.

## Funnel maths

At the bottom of the page, enter your monthly quota, average deal size and win rate. The quarter quota is three months. Deals to close is that quota divided by the deal size, rounded up. Deals needed in the funnel is that number divided by the win rate, rounded up again.

Under the result, the page counts your saved deals that qualify under their own framework (see Frameworks). The funnel quiz gives you a problem and checks your answer.

When the paperwork is signed, enter the deal value and press Mark closed. Money closed in the current calendar quarter comes off the quota before the funnel is worked out, and closed deals leave the qualified count. Reopen undoes it.

## Layout

| Folder | Holds |
|---|---|
| `UX/` | The page |
| `COMPUTE/` | Scoring, the agent, the server |
| `COMPUTE/coldcall/` | Cold call scenarios, prompts and sessions |
| `COMPUTE/frameworks/` | One file each for BANT, CHAMP and SPICED |
| `DATA/` | SQLite |
| `scripts/` | Startup script and its help text |
| `TESTS/` | Tests (`node --test`) |
| `docs/` | Design notes and plans |

## Check

```bash
npm test
npm run typecheck
```
# MEDDEC
