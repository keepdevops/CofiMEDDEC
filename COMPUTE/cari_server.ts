import { createServer } from 'node:http'
import { openDb } from '../DATA/cari_db.ts'
import { createDeals } from '../DATA/cari_deals.ts'
import { createHandler } from './cari_routes.ts'
import { createClaude } from './providers/cari_claude.ts'
import { createGrok } from './providers/cari_grok.ts'
import { createLocal } from './providers/cari_local.ts'
import { ConfigSchema } from './cari_schema.ts'
import { logger } from './cari_log.ts'

const config = ConfigSchema.parse(process.env)
const provider =
  config.CARI_PROVIDER === 'claude'
    ? createClaude(config.CARI_CLAUDE_MODEL)
    : config.CARI_PROVIDER === 'grok'
      ? createGrok(config.CARI_GROK_MODEL, config.CARI_GROK_URL)
      : createLocal(config.CARI_LOCAL_URL)
const server = createServer(createHandler(createDeals(openDb(config.CARI_DB)), provider))

server.listen(config.CARI_PORT, '127.0.0.1', () => {
  logger.info(`Open http://127.0.0.1:${config.CARI_PORT} (AI: ${provider.name})`)
})
