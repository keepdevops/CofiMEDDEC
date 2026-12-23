import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// @ts-expect-error UX scripts are plain JavaScript.
const { transcriptOf, withDictation } = await import('../UX/cari_dictate.js')

test('dictation appends speech and stays within the answer limit', () => {
  assert.equal(withDictation('', '  Pat said churn fell  '), 'Pat said churn fell')
  assert.equal(withDictation('I think they care', 'Pat said churn fell'), 'I think they care Pat said churn fell')
  assert.equal(withDictation('Keep this', '   '), 'Keep this')
  assert.equal(withDictation('abcd', 'efgh', 6), 'abcd e')
})

test('dictation joins final and interim speech results', () => {
  const results = [
    { 0: { transcript: 'Pat said ' } },
    { 0: { transcript: 'churn fell' } }
  ]
  assert.equal(transcriptOf(results), 'Pat said churn fell')
})

test('the answer form offers a speak button', () => {
  const page = readFileSync(new URL('../UX/index.html', import.meta.url), 'utf8')
  assert.match(page, /id="cari-dictate"/)
  assert.match(page, /aria-pressed="false"/)
})
