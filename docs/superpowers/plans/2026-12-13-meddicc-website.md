# MEDDICC Interview Website Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** A local website whose AI agent interviews one user about a deal, scores MEDDICC, and lists gaps with fixes.

**Architecture:** `COMPUTE/` holds pure scoring logic, the agent turn and the HTTP server. `DATA/` is the only SQLite code. `UX/` is static HTML/JS with no logic.

**Tech Stack:** Node 26 (native TypeScript), `node:sqlite`, `node:test`, `zod`, `@anthropic-ai/sdk`.

**Spec:** `/Users/caribou/.claude/plans/create-a-website-with-jolly-clover-of-4a938f56-adca-4de5-acc2-c62ab77b5e06.md`

## Global Constraints
- `cari_` prefix; no comments in code; files of 300 lines or fewer.
- Every `catch` logs; zod at every boundary; hex colours only in `UX/cari_tokens.css`.
- Runtime dependencies: `zod`, `@anthropic-ai/sdk` only. No build step. No commits unless asked.

## Review Focus
- Model quotes that differ only in case or spacing still count; invented or empty quotes drop to 0.
- Blank or over-long answers are rejected with a message, and nothing is saved.
- Answering a criterion that was re-asked, or an unknown criterion id, never corrupts grades.
- Cross-site requests (foreign `Origin` or `Host`, non-JSON body) are refused before any model call.
- Model output with unknown criterion ids or ids from another element is ignored.

## Interfaces

```ts
type Level = 0 | 1 | 2
type Status = 'red' | 'amber' | 'green'
type Criterion = { id: string; element: string; label: string; question: string }
type Grades = Record<string, Level>
type Attempts = Record<string, number>
type Grade = { id: string; level: Level; quote: string }
type TurnResult = { grades: Grade[]; followUp: string | null; customerQuestions: string[] }
type TurnInput = { dealName: string; elementId: string; criterionId: string; question: string; answer: string; grades: Grades }
type Provider = { name: 'claude' | 'local'; grade(input: TurnInput): Promise<TurnResult> }
type Next = { criterionId: string; elementId: string; question: string; isFollowUp: boolean }
```

| File | Exports |
|---|---|
| `cari_rubric.ts` | `ELEMENTS`, `CRITERIA`, `criterionById(id)`, `criteriaOf(elementId)` |
| `cari_score.ts` | `scoreDeal(grades): { total, status, elements[] }`, `statusOf(score)` |
| `cari_gaps.ts` | `findGaps(grades, tailored): Gap[]` |
| `cari_interview.ts` | `nextQuestion(state): Next \| null` |
| `cari_agent.ts` | `applyTurn(current, targetId, answer, result): Grades`, `runTurn(provider, input)` |
| `DATA/cari_db.ts` | `openDb(path)` |
| `DATA/cari_deals.ts` | `createDeals(db)`: `create`, `list`, `get`, `state`, `saveTurn`, `reask` |
| `cari_routes.ts` | `createHandler(deals, provider)` |

Question order: rubric order, skipping level 2. A criterion is asked if it has no attempt, or has one attempt and a pending follow-up. `reask` clears its attempts.

## Tasks
- [x] 1. Scaffold, rubric, playbook. Test: 7 elements, 28 unique ids, a playbook entry for each.
- [x] 2. Score, gaps, interview. Test: 0 / 50 / 100 scores, status edges 39/40/74/75, gap order, skip and follow-up rules.
- [x] 3. Schemas and agent. Test: quote rejection, target may fall, siblings only rise, foreign ids ignored.
- [x] 4. `DATA`. Test: create/list/state round trip, saveTurn, reask.
- [x] 5. Providers. Test: local provider against a fake HTTP server; bad JSON throws.
- [x] 6. Routes and server. Test: happy path, skip, blank answer, foreign origin, provider failure saves nothing.
- [x] 7. `UX` and `README.md`. Verify in a browser.
- [x] 8. Final checks: `npm test`, `npm run typecheck`, comment/hex/catch/line greps.
