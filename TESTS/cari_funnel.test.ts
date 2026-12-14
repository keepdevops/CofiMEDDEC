import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { sendFile } from '../COMPUTE/cari_http.ts'
import { FunnelSchema, planFunnel } from '../COMPUTE/cari_funnel.ts'

const plan = (monthlyQuota: number, dealSize: number, winRate: number) =>
  planFunnel({ monthlyQuota, dealSize, winRate })

test('exact division', () => {
  assert.deepEqual(plan(50_000, 25_000, 20), { quarterQuota: 150_000, wins: 6, funnel: 30 })
})

test('rounds up wins before working out the funnel', () => {
  // 2.4 deals to close is 3, and 3 wins at 30% needs 10 deals (rounding once would give 8).
  assert.deepEqual(plan(40_000, 50_000, 30), { quarterQuota: 120_000, wins: 3, funnel: 10 })
})

test('win rate edges', () => {
  assert.equal(plan(10_000, 10_000, 100).funnel, 3)
  assert.equal(plan(10_000, 10_000, 1).funnel, 300)
  assert.equal(plan(7_000, 3_000, 7).funnel, 100)
})

test('rejects bad input with a readable message', () => {
  const good = { monthlyQuota: 1000, dealSize: 100, winRate: 25 }
  const message = (change: object) => FunnelSchema.safeParse({ ...good, ...change }).error?.issues[0].message
  for (const winRate of [0, 101, -5, 2.5, null, '25']) assert.match(message({ winRate })!, /^Win rate/, String(winRate))
  for (const value of [0, -1, null, 1e10]) {
    assert.match(message({ monthlyQuota: value })!, /^Monthly quota/, String(value))
    assert.match(message({ dealSize: value })!, /^Average deal size/, String(value))
  }
  assert.ok(message({ extra: 1 }))
})

test('every page file is served', async () => {
  const sent: string[] = []
  const res: any = { writeHead: (status: number) => sent.push(String(status)), end: () => {} }
  for (const name of readdirSync(new URL('../UX/', import.meta.url))) {
    if (name !== 'index.html') await assert.doesNotReject(sendFile(res, `/${name}`), name)
  }
  assert.ok(sent.length > 0)
})
