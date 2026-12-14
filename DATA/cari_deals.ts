import type { DatabaseSync } from 'node:sqlite'
import { z } from 'zod'

const DealRow = z.object({ id: z.number(), name: z.string(), framework: z.string() })
export type Deal = z.infer<typeof DealRow>
const GradeRow = z.object({ criterion_id: z.string(), level: z.literal([0, 1, 2]), quote: z.string() })
const AnswerRow = z.object({
  criterion_id: z.string(),
  follow_up: z.string().nullable(),
  customer_questions: z.string(),
  cleared: z.number()
})
const Questions = z.array(z.string())
const ClosedRow = z.object({ deal_id: z.number(), amount: z.number(), closed_at: z.string() })
const toClosed = (raw: unknown) => {
  const row = ClosedRow.parse(raw)
  return { dealId: row.deal_id, amount: row.amount, closedAt: row.closed_at }
}

export type Turn = {
  criterionId: string
  answer: string
  skipped: boolean
  followUp: string | null
  customerQuestions: string[]
  grades: Record<string, 0 | 1 | 2>
  quotes: Record<string, string>
}

export function createDeals(db: DatabaseSync) {
  const get = (id: number) => {
    const row = db.prepare('SELECT id, name, framework FROM cari_deals WHERE id = ?').get(id)
    return row === undefined ? undefined : DealRow.parse(row)
  }

  return {
    get,
    create(name: string, framework = 'meddicc') {
      const { lastInsertRowid } = db.prepare('INSERT INTO cari_deals (name, framework) VALUES (?, ?)').run(name, framework)
      return { id: Number(lastInsertRowid), name, framework }
    },
    list() {
      return db.prepare('SELECT id, name, framework FROM cari_deals ORDER BY id DESC').all().map(r => DealRow.parse(r))
    },
    state(dealId: number) {
      const grades: Record<string, 0 | 1 | 2> = {}
      const quotes: Record<string, string> = {}
      const attempts: Record<string, number> = {}
      const followUps: Record<string, string> = {}
      const tailored: Record<string, string[]> = {}
      for (const raw of db.prepare('SELECT criterion_id, level, quote FROM cari_grades WHERE deal_id = ?').all(dealId)) {
        const row = GradeRow.parse(raw)
        grades[row.criterion_id] = row.level
        quotes[row.criterion_id] = row.quote
      }
      for (const raw of db.prepare('SELECT * FROM cari_answers WHERE deal_id = ? ORDER BY id').all(dealId)) {
        const row = AnswerRow.parse(raw)
        const questions = Questions.parse(JSON.parse(row.customer_questions))
        if (questions.length) tailored[row.criterion_id.split('.')[0]] = questions
        if (row.cleared) continue
        attempts[row.criterion_id] = (attempts[row.criterion_id] ?? 0) + 1
        if (row.follow_up) followUps[row.criterion_id] = row.follow_up
        else delete followUps[row.criterion_id]
      }
      return { grades, quotes, attempts, followUps, tailored }
    },
    saveTurn(dealId: number, turn: Turn) {
      db.exec('BEGIN')
      try {
        db.prepare(
          'INSERT INTO cari_answers (deal_id, criterion_id, answer, skipped, follow_up, customer_questions) VALUES (?, ?, ?, ?, ?, ?)'
        ).run(dealId, turn.criterionId, turn.answer, turn.skipped ? 1 : 0, turn.followUp, JSON.stringify(turn.customerQuestions))
        const upsert = db.prepare(
          'INSERT INTO cari_grades (deal_id, criterion_id, level, quote) VALUES (?, ?, ?, ?) ON CONFLICT (deal_id, criterion_id) DO UPDATE SET level = excluded.level, quote = excluded.quote'
        )
        for (const [criterionId, level] of Object.entries(turn.grades)) {
          upsert.run(dealId, criterionId, level, turn.quotes[criterionId] ?? '')
        }
        db.exec('COMMIT')
      } catch (error) {
        db.exec('ROLLBACK')
        console.error('[cari] Failed to save a turn', error)
        throw error
      }
    },
    closed() {
      return db.prepare('SELECT * FROM cari_closed').all().map(toClosed)
    },
    close(dealId: number, amount: number, closedAt: string) {
      db.prepare(
        'INSERT INTO cari_closed (deal_id, amount, closed_at) VALUES (?, ?, ?) ON CONFLICT (deal_id) DO UPDATE SET amount = excluded.amount, closed_at = excluded.closed_at'
      ).run(dealId, amount, closedAt)
    },
    reopen(dealId: number) {
      db.prepare('DELETE FROM cari_closed WHERE deal_id = ?').run(dealId)
    },
    reask(dealId: number, criterionId: string) {
      db.prepare('UPDATE cari_answers SET cleared = 1 WHERE deal_id = ? AND criterion_id = ?').run(dealId, criterionId)
    }
  }
}

export type Deals = ReturnType<typeof createDeals>
