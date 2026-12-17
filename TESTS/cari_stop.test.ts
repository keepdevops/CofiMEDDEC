import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, existsSync, chmodSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'

const stop = fileURLToPath(new URL('../scripts/cari_stop.sh', import.meta.url))
const start = fileURLToPath(new URL('../scripts/cari_start.sh', import.meta.url))
const pids = fileURLToPath(new URL('../scripts/cari_pids.sh', import.meta.url))

const runStop = (env: Record<string, string>, ...args: string[]) =>
  spawnSync('/bin/bash', [stop, ...args], {
    encoding: 'utf8',
    timeout: 10000,
    env: { PATH: process.env.PATH, ...env }
  })

test('stop help prints and exits 0', () => {
  for (const args of [['-h'], ['--help'], ['help']]) {
    const out = runStop({}, ...args)
    assert.equal(out.status, 0, out.stderr)
    assert.match(out.stdout, /Usage: scripts\/cari_stop\.sh/)
    assert.match(out.stdout, /PID files/)
  }
})

test('stop unknown option fails with usage', () => {
  const out = runStop({}, '--nope')
  assert.equal(out.status, 2)
  assert.match(out.stderr, /Unknown option '--nope'/)
  assert.match(out.stderr, /Usage:/)
})

test('start help mentions cari_stop.sh', () => {
  const out = spawnSync('/bin/bash', [start, '--help'], {
    encoding: 'utf8',
    timeout: 5000,
    env: { PATH: '/usr/bin:/bin' },
    cwd: '/'
  })
  assert.equal(out.status, 0)
  assert.match(out.stdout, /cari_stop\.sh/)
  assert.match(out.stdout, /CARI_PID_DIR/)
})

test('clears a stale PID file and stops a matching live process', async () => {
  const staleDir = mkdtempSync(join(tmpdir(), 'cari-pids-'))
  const staleApp = join(staleDir, 'app.pid')
  writeFileSync(staleApp, '999999\n')
  const stale = runStop({ CARI_PID_DIR: staleDir })
  assert.equal(stale.status, 0, stale.stderr + stale.stdout)
  assert.match(stale.stdout, /Cleared stale deal coach PID file/)
  assert.equal(existsSync(staleApp), false)

  const liveDir = mkdtempSync(join(tmpdir(), 'cari-pids-'))
  const binDir = mkdtempSync(join(tmpdir(), 'cari-bin-'))
  const liveApp = join(liveDir, 'app.pid')
  const liveLlama = join(liveDir, 'llama.pid')
  // Symlink sleep so `ps` args include cari_server / llama-server (real binaries, not wrappers).
  const bin = join(binDir, 'cari_server')
  const llamaBin = join(binDir, 'llama-server')
  spawnSync('ln', ['-s', '/bin/sleep', bin])
  spawnSync('ln', ['-s', '/bin/sleep', llamaBin])
  const child = spawn(bin, ['60'], { stdio: 'ignore', detached: true })
  assert.ok(child.pid)
  child.unref()
  writeFileSync(liveApp, `${child.pid}\n`)
  const llama = spawn(llamaBin, ['60'], { stdio: 'ignore', detached: true })
  assert.ok(llama.pid)
  llama.unref()
  writeFileSync(liveLlama, `${llama.pid}\n`)

  await delay(200)
  const stopped = runStop({ CARI_PID_DIR: liveDir })
  assert.equal(stopped.status, 0, stopped.stderr + stopped.stdout)
  assert.match(stopped.stdout, /Stopping deal coach/)
  assert.match(stopped.stdout, /Stopping llama-server/)
  assert.match(stopped.stdout, /Shutdown complete/)
  assert.equal(existsSync(liveApp), false)
  assert.equal(existsSync(liveLlama), false)
  assert.equal(existsSync(liveDir), false)

  // kill -0 is true for zombies; require a non-zombie running process.
  const running = (pid: number) => {
    const state = spawnSync('ps', ['-p', String(pid), '-o', 'state='], { encoding: 'utf8' }).stdout.trim()
    return state.length > 0 && !state.startsWith('Z')
  }
  assert.equal(running(child.pid!), false)
  assert.equal(running(llama.pid!), false)
})

test('leaves a PID alone when the command line does not match', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'cari-pids-'))
  const appPid = join(dir, 'app.pid')
  const child = spawn('sleep', ['60'], { stdio: 'ignore', detached: true })
  assert.ok(child.pid)
  child.unref()
  writeFileSync(appPid, `${child.pid}\n`)
  await delay(100)

  const out = runStop({ CARI_PID_DIR: dir })
  assert.equal(out.status, 0, out.stderr + out.stdout)
  assert.match(out.stderr, /is not deal coach/)
  assert.equal(existsSync(appPid), false)

  // sleep should still be running
  assert.equal(spawnSync('kill', ['-0', String(child.pid)]).status, 0)
  spawnSync('kill', ['-9', String(child.pid)])
})

test('pid helpers are sourceable', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cari-src-'))
  const script = `
    set -euo pipefail
    source "${pids}"
    export CARI_PID_DIR="${dir}"
    cari_write_pid "$(cari_app_pid_file)" "$$"
    test -f "$(cari_app_pid_file)"
    cari_stop_pid_file "$(cari_app_pid_file)" "self-test" || true
  `
  // Stopping $$ would kill the shell mid-script; only test write + stale path.
  const writeOnly = `
    set -euo pipefail
    source "${pids}"
    export CARI_PID_DIR="${dir}"
    cari_write_pid "$(cari_app_pid_file)" "12345"
    test "$(cat "$(cari_app_pid_file)")" = "12345"
    cari_stop_pid_file "$(cari_app_pid_file)" "deal coach" "cari_server"
    test ! -f "$(cari_app_pid_file)"
  `
  const out = spawnSync('/bin/bash', ['-c', writeOnly], { encoding: 'utf8', timeout: 5000 })
  assert.equal(out.status, 0, out.stderr + out.stdout)
  assert.match(out.stdout, /Cleared stale deal coach PID file/)
  void script
})
