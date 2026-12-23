import { readFile } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'

export class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

const FILES: Record<string, [string, string]> = {
  '/': ['index.html', 'text/html'],
  '/cari_tokens.css': ['cari_tokens.css', 'text/css'],
  '/cari_styles.css': ['cari_styles.css', 'text/css'],
  '/cari_app.js': ['cari_app.js', 'text/javascript'],
  '/cari_api.js': ['cari_api.js', 'text/javascript'],
  '/cari_interview.js': ['cari_interview.js', 'text/javascript'],
  '/cari_funnel.js': ['cari_funnel.js', 'text/javascript'],
  '/cari_quiz.js': ['cari_quiz.js', 'text/javascript'],
  '/cari_close.js': ['cari_close.js', 'text/javascript'],
  '/cari_scorecard.js': ['cari_scorecard.js', 'text/javascript'],
  '/cari_help.js': ['cari_help.js', 'text/javascript'],
  '/cari_evidence.js': ['cari_evidence.js', 'text/javascript'],
  '/cari_coldcall.js': ['cari_coldcall.js', 'text/javascript'],
  '/cari_dictate.js': ['cari_dictate.js', 'text/javascript']
}

export function send(res: ServerResponse, status: number, data: unknown) {
  res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' })
  res.end(JSON.stringify(data))
}

export async function sendFile(res: ServerResponse, path: string) {
  const file = Object.hasOwn(FILES, path) ? FILES[path] : undefined
  if (!file) throw new HttpError(404, 'Not found')
  const body = await readFile(new URL(`../UX/${file[0]}`, import.meta.url))
  res.writeHead(200, {
    'content-type': `${file[1]}; charset=utf-8`,
    'content-security-policy': "default-src 'self'; img-src 'self' data:",
    'x-content-type-options': 'nosniff'
  })
  res.end(body)
}

export function assertLocal(req: IncomingMessage) {
  const host = req.headers.host ?? ''
  if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host)) throw new HttpError(403, 'Forbidden host')
  const origin = req.headers.origin
  if (origin !== undefined && origin !== `http://${host}`) throw new HttpError(403, 'Forbidden origin')
}

export async function readJson(req: IncomingMessage): Promise<unknown> {
  if (!req.headers['content-type']?.startsWith('application/json')) throw new HttpError(415, 'Send JSON')
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size <= 32_768) chunks.push(chunk)
  }
  if (size > 32_768) throw new HttpError(413, 'Request is too large')
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch (error) {
    console.error('[cari] Invalid JSON body', error)
    throw new HttpError(400, 'Invalid JSON')
  }
}
