import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { Server } from 'node:http'
import { once } from 'node:events'
import { openDb } from '../DATA/cari_db.ts'
import { createDeals } from '../DATA/cari_deals.ts'
import { createHandler } from '../COMPUTE/cari_routes.ts'
import { signedInQuarter } from '../COMPUTE/cari_close.ts'
import { planFunnel } from '../COMPUTE/cari_funnel.ts'

const deals = createDeals(openDb(':memory:'))
let server: Server
let base = ''
before(async () => {
  const provider = {
    name: 'local' as const,
    grade: async () => { throw new Error('not used') },
    complete: async () => { throw new Error('not used') }
  }
  server = createServer(createHandler(deals, provider, () => new Date(2026, 11, 13)))
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  base = `http://127.0.0.1:${(server.address() as { port: number }).port}`
})
after(() => server.close())

async function post(path: string, body: unknown) {
  const res = await fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  return { status: res.status, data: (await res.json()) as any }
}

test('signed money comes off the quota before rounding', () => {
  assert.equal(planFunnel({ monthlyQuota: 50_000, dealSize: 25_000, winRate: 20 }, 50_000).funnel, 20)
  // 90,000 left / 50,000 = 1.8, so 2 wins; 2 / 30% = 6.67, so 7. Rounding once would say 6.
  assert.deepEqual(planFunnel({ monthlyQuota: 40_000, dealSize: 50_000, winRate: 30 }, 30_000), { quarterQuota: 120_000, wins: 2, funnel: 7 })
  assert.equal(planFunnel({ monthlyQuota: 1_000, dealSize: 500, winRate: 50 }, 9_000).funnel, 0)
})

test('only this calendar quarter counts', () => {
  const rows = ['2026-09-30', '2026-10-01', '2026-12-31', '2027-01-01'].map((closedAt, i) => ({ dealId: i, amount: 10 ** i, closedAt }))
  assert.equal(signedInQuarter(rows, new Date(2026, 11, 13)), 110)
  assert.equal(signedInQuarter(rows, new Date(2027, 0, 1)), 1000)
})

test('close, update, funnel and reopen', async () => {
  const id = deals.create('Acme').id
  deals.create('Other')
  const funnel = () => post('/api/funnel', { monthlyQuota: 50_000, dealSize: 25_000, winRate: 20 })
  assert.equal((await post(`/api/deals/${id}/close`, { amount: 30_000 })).status, 200)
  const again = await post(`/api/deals/${id}/close`, { amount: 50_000 })
  assert.deepEqual(again.data.closed, { amount: 50_000, closedAt: '2026-12-13' })
  const closed = (await funnel()).data
  assert.deepEqual([closed.signed, closed.remaining, closed.funnel, closed.total], [50_000, 100_000, 20, 1])
  const reopened = await post(`/api/deals/${id}/reopen`, {})
  assert.equal(reopened.data.closed, null)
  const open = (await funnel()).data
  assert.deepEqual([open.signed, open.funnel, open.total], [0, 30, 2])
})

test('bad amounts and missing deals are refused', async () => {
  const id = deals.create('Bad').id
  for (const amount of [0, null, '5', 1e10, 1.5]) {
    const res = await post(`/api/deals/${id}/close`, { amount })
    assert.equal(res.status, 400, String(amount))
    assert.match(res.data.error, /^Deal value/)
  }
  assert.equal((await post('/api/deals/999/close', { amount: 5 })).status, 404)
})
