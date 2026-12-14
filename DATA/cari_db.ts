import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'

// Databases made before frameworks existed lack the column; their deals are MEDDICC.
function addFrameworkColumn(db: DatabaseSync) {
  const columns = db.prepare('PRAGMA table_info(cari_deals)').all()
  if (columns.some(c => c.name === 'framework')) return
  try {
    db.exec("ALTER TABLE cari_deals ADD COLUMN framework TEXT NOT NULL DEFAULT 'meddicc'")
  } catch (error) {
    console.error('[cari] Could not add the framework column', error)
    throw error
  }
}

export function openDb(path: string) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
  const db = new DatabaseSync(path)
  db.exec('PRAGMA foreign_keys = ON')
  db.exec(readFileSync(new URL('./cari_schema.sql', import.meta.url), 'utf8'))
  addFrameworkColumn(db)
  return db
}
