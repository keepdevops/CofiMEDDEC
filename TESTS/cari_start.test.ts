import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('../scripts/cari_start.sh', import.meta.url))
// PATH has no node, so passing proves help runs before the Node check and npm install.
const run = (...args: string[]) =>
  spawnSync('/bin/bash', [script, ...args], { cwd: '/', env: { PATH: '/usr/bin:/bin' }, encoding: 'utf8', timeout: 5000 })

test('help prints and exits 0 in any position', () => {
  for (const args of [['-h'], ['--help'], ['help'], ['local', '--help']]) {
    const out = run(...args)
    assert.equal(out.status, 0)
    assert.match(out.stdout, /Usage: scripts\/cari_start\.sh \[claude\|grok\|local\]/)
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
    'Set XAI_API_KEY, or run: scripts/cari_start.sh local',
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

test('help does not promise the default port to someone who changed it', () => {
  assert.match(run('--help').stdout, /4317, or the port in CARI_PORT/)
})
