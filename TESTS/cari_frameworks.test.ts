import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openDb } from '../DATA/cari_db.ts'
import { createDeals } from '../DATA/cari_deals.ts'
import { FRAMEWORKS, frameworkById, criteriaOf } from '../COMPUTE/cari_frameworks.ts'
import { systemPrompt } from '../COMPUTE/cari_prompt.ts'
import { findGaps } from '../COMPUTE/cari_gaps.ts'
import { scoreDeal } from '../COMPUTE/cari_score.ts'
import { nextQuestion } from '../COMPUTE/cari_interview.ts'
import { helpContent } from '../COMPUTE/cari_help.ts'

test('four frameworks with the expected elements', () => {
  const names = Object.fromEntries(FRAMEWORKS.map(f => [f.id, f.elements.map(e => e.name)]))
  assert.deepEqual(Object.keys(names), ['meddicc', 'bant', 'champ', 'spiced'])
  assert.deepEqual(names.bant, ['Budget', 'Authority', 'Need', 'Timeline'])
  assert.deepEqual(names.champ, ['Challenges', 'Authority', 'Money', 'Prioritization'])
  assert.deepEqual(names.spiced, ['Situation', 'Pain', 'Impact', 'Critical Event', 'Decision'])
  assert.throws(() => frameworkById('nope'), /Unknown framework/)
})

test('element and criterion ids are unique across frameworks', () => {
  for (const key of ['elements', 'criteria'] as const) {
    const ids = FRAMEWORKS.flatMap(f => f[key].map(item => item.id))
    assert.equal(new Set(ids).size, ids.length, key)
  }
  for (const f of FRAMEWORKS) {
    for (const e of f.elements) assert.ok(criteriaOf(e.id).every(c => c.id.startsWith(`${e.id}.`)))
  }
})

test('every criterion has gap advice and a usable script', () => {
  for (const f of FRAMEWORKS) {
    const ids = f.criteria.map(c => c.id)
    assert.deepEqual(Object.keys(f.playbook).sort(), [...ids].sort(), f.id)
    assert.deepEqual(Object.keys(f.scenarios).sort(), [...ids].sort(), f.id)
    for (const c of f.criteria) {
      const { ask, action } = f.playbook[c.id]
      const { situation, listenFor, dodge } = f.scenarios[c.id]
      assert.ok(c.question.endsWith('?') && ask.endsWith('?') && dodge.endsWith('?'), c.id)
      assert.ok(action && situation && listenFor, c.id)
      assert.notEqual(dodge, ask, c.id)
      assert.doesNotMatch(dodge, /sponsor/i, c.id)
    }
    for (const id of [...f.required, ...f.doneOnly]) assert.ok(ids.includes(id), id)
    assert.ok(f.required.length >= 2 && f.doneOnly.length >= 1, f.id)
  }
  const texts = FRAMEWORKS.flatMap(f => Object.values(f.scenarios).map(s => s.situation))
  assert.equal(new Set(texts).size, texts.length, 'copied situation')
})

test('scoring, gaps, interview, prompt and help stay inside one framework', () => {
  for (const f of FRAMEWORKS) {
    const ids = f.criteria.map(c => c.id)
    const all = Object.fromEntries(ids.map(id => [id, 2 as const]))
    assert.equal(scoreDeal(all, f).total, 100)
    assert.deepEqual(findGaps({}, {}, f).map(g => g.criterionId).sort(), [...ids].sort())
    assert.equal(nextQuestion({ grades: {}, attempts: {}, followUps: {} }, f)?.criterionId, ids[0])
    assert.equal(nextQuestion({ grades: all, attempts: {}, followUps: {} }, f), null)
    const prompt = systemPrompt(f)
    assert.ok(prompt.includes(f.name))
    for (const other of FRAMEWORKS) {
      for (const c of other.criteria) assert.equal(prompt.includes(`- ${c.id}:`), other === f, `${f.id} ${c.id}`)
    }
    assert.deepEqual(helpContent(f).groups.map(g => g.name), f.elements.map(e => e.name))
  }
})

test('the page offers every framework', () => {
  const page = readFileSync(new URL('../UX/index.html', import.meta.url), 'utf8')
  const block = page.match(/id="cari-framework"[\s\S]*?<\/select>/)![0]
  const options = [...block.matchAll(/<option value="([a-z]+)">/g)].map(m => m[1])
  assert.deepEqual(options, FRAMEWORKS.map(f => f.id))
  assert.match(page, /id="cari-mode"/)
  assert.match(page, /Cold call practice/)
})

test('an old database gains the framework column once and keeps its deals', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cari-'))
  try {
    const path = join(dir, 'old.db')
    const old = new DatabaseSync(path)
    old.exec('CREATE TABLE cari_deals (id INTEGER PRIMARY KEY, name TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)')
    old.prepare('INSERT INTO cari_deals (name) VALUES (?)').run('Old deal')
    old.close()
    openDb(path).close()
    const db = openDb(path)
    const deals = createDeals(db)
    assert.deepEqual(deals.get(1), { id: 1, name: 'Old deal', framework: 'meddicc' })
    assert.equal(deals.create('New', 'bant').framework, 'bant')
    assert.equal(deals.get(2)!.framework, 'bant')
    db.close()
  } finally {
    rmSync(dir, { recursive: true })
  }
})
