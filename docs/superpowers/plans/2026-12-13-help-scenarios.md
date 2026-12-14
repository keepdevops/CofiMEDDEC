# Help Scripts and Startup Examples Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a Help section with 32 call scripts to the page, and `--help` with usage scenarios to the startup script.

**Architecture:** Scripts are hand-written data in `COMPUTE/`, joined with the rubric and playbook and served by `GET /api/help`. The page fetches them the first time Help is opened. The shell help is a text file printed before any startup work.

**Tech Stack:** Node 24 (runs `.ts` directly), `node:test`, plain browser JavaScript, Bash. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-13-help-scenarios-design.md`

## Global Constraints

- Files stay under 300 lines.
- Prefix new files `cari_`.
- CSS uses the tokens in `UX/cari_tokens.css`; no hex or spacing literals.
- Build DOM with `element()` from `UX/cari_scorecard.js`; no `innerHTML`.
- Every `catch` logs (`console.error` in the page).
- Do not generate scripts with the model.
- Do not commit. The user has not asked, and most of the repo is untracked.
- `README.md` has uncommitted changes: edit it, do not rewrite it.

## Review Focus

- Help opened after the server has stopped: an error shows, and closing and reopening tries again (Task 2, browser check).
- Help opened before any deal exists: it works (Task 2, browser check).
- Help toggled repeatedly while loading: one fetch, no duplicate scripts (Task 2, browser check).
- `cari_start.sh local --help`: prints help and starts nothing (Task 3).
- `--help` run from another directory: still finds its text (Task 3).

---

### Task 1: Scripts and `GET /api/help`

**Files:**
- Create: `COMPUTE/cari_scenarios.ts`, `TESTS/cari_scenarios.test.ts`
- Modify: `COMPUTE/cari_routes.ts`, `TESTS/cari_routes.test.ts`

**Interfaces:**
- Consumes: `ELEMENTS`, `CRITERIA`, `DONE_ONLY`, `criteriaOf` from `cari_rubric.ts`; `PLAYBOOK` from `cari_playbook.ts`.
- Produces:

```ts
export type Scenario = { situation: string; listenFor: string; dodge: string }
export const SCENARIOS: Record<string, Scenario> // keyed by criterion id
export function helpContent(): {
  groups: { name: string; scripts: (Scenario & { id: string; label: string; say: string; doneOnly: boolean })[] }[]
}
```

- [ ] **Step 1: Write the failing tests**

```ts
// TESTS/cari_scenarios.test.ts
test('every criterion has a complete script and there are no extras', () => {
  assert.deepEqual(Object.keys(SCENARIOS).sort(), CRITERIA.map(c => c.id).sort())
  for (const s of Object.values(SCENARIOS)) {
    assert.ok(s.situation.trim() && s.listenFor.trim())
    assert.ok(s.dodge.endsWith('?'))
  }
})

test('help content follows the rubric and reuses the playbook question', () => {
  const { groups } = helpContent()
  assert.deepEqual(groups.map(g => g.name), ELEMENTS.map(e => e.name))
  const scripts = groups.flatMap(g => g.scripts)
  assert.equal(scripts.length, 32)
  for (const s of scripts) {
    assert.equal(s.say, PLAYBOOK[s.id].ask)
    assert.notEqual(s.dodge, s.say)
    assert.equal(s.doneOnly, DONE_ONLY.includes(s.id))
  }
})

// TESTS/cari_routes.test.ts
test('help over HTTP needs no deal and no model', async () => {
  const used = calls
  const help = await call('GET', '/api/help')
  assert.equal(help.status, 200)
  assert.equal(help.data.groups.length, 8)
  assert.equal(calls, used)
})
```

- [ ] **Step 2:** Run `npm test`. Expected: FAIL, `cari_scenarios.ts` not found and `/api/help` returns 404.
- [ ] **Step 3: Write `COMPUTE/cari_scenarios.ts`.** Rules for the 32 entries, so no script teaches a low-scoring answer:
  - `situation`: one sentence about what the rep does not yet know.
  - `listenFor`: customer evidence (a named person saying it, a document, or an observed action), never the rep's opinion.
  - For `DONE_ONLY` ids, `listenFor` describes something that has already happened, not a promise.
  - `dodge`: a different, easier question to the customer.
- [ ] **Step 4:** In `route()`, add `GET /api/help` returning `send(res, 200, helpContent())`, before the deals path match.
- [ ] **Step 5:** Run `npm test && npm run typecheck`. Expected: all pass.

### Task 2: Help section on the page

**Files:**
- Create: `UX/cari_help.js`
- Modify: `UX/index.html`, `UX/cari_app.js`, `UX/cari_api.js`, `UX/cari_styles.css`, `COMPUTE/cari_http.ts`, `TESTS/cari_routes.test.ts`

**Interfaces:**
- Consumes: `GET /api/help` (Task 1); `element(tag, text, className)`.
- Produces: `api.help()`; `initHelp(): void`.

- [ ] **Step 1: Write the failing test**

```ts
test('the help module is served', async () => {
  const file = await call('GET', '/cari_help.js')
  assert.equal(file.status, 200)
  assert.match(file.data, /export function initHelp/)
})
```

- [ ] **Step 2:** Run `npm test`. Expected: FAIL with 404.
- [ ] **Step 3:** Add `/cari_help.js` to `FILES` in `cari_http.ts`, and `help: () => request('/api/help')` to `api`.
- [ ] **Step 4:** In `index.html`, add `<details id="cari-help" class="card">` as the last child of `<main>`, with `<summary>Help: scoring and call scripts</summary>`, this copy, and an empty `<div id="cari-help-body" aria-live="polite">`:
  - "Each criterion scores 0 (unknown), 1 (your belief) or 2 (customer evidence)."
  - "Where something must already have happened, such as a meeting or paperwork, your plan earns nothing."
  - "Funnel: divide the quarter quota by the deal size and round up, then divide by the win rate and round up."
- [ ] **Step 5: Write `UX/cari_help.js`.** On the first `toggle` to open: show "Loading scripts…", call `api.help()`, render one `<details>` per group. Each script shows its label, `Situation:`, `You say:`, `Listen for:`, `If they dodge:` and "Then record: who told you, and their words." When `doneOnly`, add "Record it only after it has happened." A flag blocks a second fetch while one is pending or done. On failure: `console.error`, show "Could not load the scripts: <message>. Close and reopen Help to try again.", and clear the flag. Do not use `run()`, which disables the whole page.
- [ ] **Step 6:** Call `initHelp()` in `cari_app.js`. Add only the styles the scripts need, using tokens.
- [ ] **Step 7:** Run `npm test && npm run typecheck`. Expected: all pass.
- [ ] **Step 8:** Use the `verify` skill to drive the page: open Help with no deal, confirm 8 groups and 32 scripts, toggle it repeatedly. Then reload the page, stop the server you started, open Help for the first time and confirm the error text.

### Task 3: `--help` for the startup script, and README

**Files:**
- Create: `scripts/cari_help.txt`, `TESTS/cari_start.test.ts`
- Modify: `scripts/cari_start.sh`, `README.md`

**Interfaces:**
- Consumes: the messages `cari_start.sh` already prints.
- Produces: `-h`, `--help`, `help` in any position exit 0; another `-` flag exits 2.

- [ ] **Step 1: Write the failing tests**

```ts
const script = fileURLToPath(new URL('../scripts/cari_start.sh', import.meta.url))
// PATH has no node, so passing proves help runs before the Node check and npm install.
const run = (...args: string[]) =>
  spawnSync('/bin/bash', [script, ...args], { cwd: '/', env: { PATH: '/usr/bin:/bin' }, encoding: 'utf8', timeout: 5000 })

test('help prints and exits 0 in any position', () => {
  for (const args of [['-h'], ['--help'], ['help'], ['local', '--help']]) {
    const out = run(...args)
    assert.equal(out.status, 0)
    assert.match(out.stdout, /Usage: scripts\/cari_start\.sh \[claude\|local\]/)
    assert.equal(out.stderr, '')
  }
})

test('an unknown flag fails with usage', () => {
  const out = run('--nope')
  assert.equal(out.status, 2)
  assert.match(out.stderr, /Unknown option '--nope'/)
  assert.match(out.stderr, /Usage:/)
})

test('quoted messages match the script', () => {
  const help = run('--help').stdout
  const source = readFileSync(script, 'utf8')
  for (const message of [
    'Set ANTHROPIC_API_KEY, or run: scripts/cari_start.sh local',
    'Using the model server already running at',
    'llama-server not found at',
    'Model not found at',
    'and only a local one can be started here',
    'Model server did not become ready after'
  ]) {
    assert.ok(help.includes(message), message)
    assert.ok(source.includes(message), message)
  }
})
```

- [ ] **Step 2:** Run `npm test`. Expected: the new tests FAIL.
- [ ] **Step 3:** Write `scripts/cari_help.txt`: the usage line, one block per spec scenario (command, then what to do), and the `CARI_*` variables the script reads.
- [ ] **Step 4:** In `cari_start.sh`, after `fail()` and before `cd`, loop over `"$@"`: a help word prints the text file (`fail` if unreadable) and exits 0; any other `-*` prints `[cari] Unknown option '<arg>'` and the text to stderr and exits 2.
- [ ] **Step 5:** Run `npm test && bash -n scripts/cari_start.sh`. Expected: all pass, no syntax errors.
- [ ] **Step 6:** In `README.md`, add one sentence under "Run" about `scripts/cari_start.sh --help`, and one short "Help" section about the panel.
