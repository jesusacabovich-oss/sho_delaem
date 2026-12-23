import { test } from 'node:test'
import assert from 'node:assert/strict'
import { deflateSync } from 'node:zlib'
import { period, projectPlans, readPlanLink, planLink, validPeriod } from '../planner/plan-link.js'

const base = 'https://planner.test/sho_delaem/planner.html?tgWebAppData=secret#uid=42'
const from = '2028-02-29'
const to = '2028-03-06'
const entry = [from, '08:30', 'Кофе ☕️ & café <script>']
const encode = (data) => '#1u.' + Buffer.from(JSON.stringify(data)).toString('base64url')
test('date presets handle leap day, year boundaries and invalid ranges', () => {
  assert.deepEqual(period(from, 'month'), ['2028-02-01', from])
  assert.deepEqual(period(from, 'planDay'), [from, from])
  assert.deepEqual(period(from, 'planWeek'), [from, to])
  assert.deepEqual(period('2026-12-30', 'planWeek'), ['2026-12-30', '2027-01-05'])
  assert.equal(validPeriod(to, from), false)
  assert.equal(validPeriod('2026-02-29', to), false)
})
test('only allowlisted columns travel; the link has no launch parameters or user credentials', async () => {
  const entries = projectPlans([
    { date: to, time: '', title: 'Lunch', id: 111, remind: 15 },
    { date: from, time: entry[1], title: entry[2], id: 777, note: 'secret', uid: 'abc', done: false },
    { date: to, title: 'done', done: true },
    { date: '', title: 'private' },
  ])
  assert.deepEqual(entries, [entry, [to, '09:00', 'Lunch']])
  const url = new URL(await planLink(base, 'uk', from, to, entries))
  assert.equal(url.pathname, '/sho_delaem/plans.html')
  assert.equal(url.search, '')
  assert.match(url.hash, /^#1u\.[A-Za-z0-9_-]+$/)
  assert.deepEqual(await readPlanLink(url.hash), { lang: 'uk', from, to, entries })
})
test('compressed links round-trip Unicode; oversized links fail without truncation', async () => {
  const entries = Array.from({ length: 50 }, (_, i) => [from, '10:00', 'Зустріч №' + i])
  const link = await planLink(base, 'fr', from, to, entries)
  assert.match(link, /#1z\./)
  assert.deepEqual((await readPlanLink(new URL(link).hash)).entries, entries)
  const long = Array.from({ length: 200 }, () => [from, '12:10', crypto.randomUUID()])
  await assert.rejects(planLink(base, 'en', from, to, long), /too-large/)
  await assert.rejects(
    readPlanLink('#1z.' + deflateSync('a'.repeat(60000)).toString('base64url')),
    /too-large/,
  )
})
test('reader rejects modified, invalid, empty and out-of-period payloads', async () => {
  for (const bad of [
    '',
    '#1u.A',
    '#1z.AA',
    '#1z.' + 'a'.repeat(1900),
    encode(['__proto__', from, to, [entry]]),
    encode(['ru', to, from, [entry]]),
    encode(['en', from, to, []]),
    encode(['en', to, to, [entry]]),
    encode(['ru', from, to, [[from, '25:00', 'x']]]),
    encode(['ru', from, to, [[...entry, 'extra']]]),
  ])
    await assert.rejects(readPlanLink(bad))
})
