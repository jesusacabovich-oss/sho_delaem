import test from 'node:test'
import assert from 'node:assert/strict'
import { changeSchedule, datesFor, schedule } from '../planner/recurrence.js'
import { monthlyLedger, monthlyPlans } from '../planner/finance.js'
import { validateSnapshot } from '../planner/storage.js'

const plan = {
  id: 9,
  date: '2026-03-02',
  amount: 1000,
  name: 'Rent',
  cur: 'EUR',
  kind: 'bill',
  frequency: 'weekly',
  repeat: true,
}
const bookFor = (values = {}) => ({ plans: [{ ...plan, ...values }], rows: [], limits: {} })
const dues = (book, month, incoming = false) => monthlyPlans(book, month, 'EUR', incoming).map((x) => x.due)
const snapshot = (book) => ({ tasks: [], book, cur: 'EUR', lang: 'ru' })
const day = (n) => '2026-03-' + String(n).padStart(2, '0')

test('each weekly payment has an independent status, including a fifth week', () => {
  const book = bookFor()
  book.rows.push(
    { id: 11, plan: 9, amount: -1000, date: day(9), cur: 'EUR' },
    { id: 12, plan: 9, amount: -1000, date: day(16), cur: 'USD' },
  )
  const rows = monthlyPlans(book, '2026-03', 'EUR', false)
  assert.deepEqual(
    rows.map((x) => x.due),
    [2, 9, 16, 23, 30].map(day),
  )
  assert.deepEqual(
    rows.map((x) => x.paid),
    [false, true, false, false, false],
  )
  assert.equal(
    rows.filter((x) => !x.paid).reduce((sum, x) => sum + x.amount, 0),
    4000,
  )
  assert.equal(monthlyLedger(book, '2026-03', 'EUR', 'budget').spent, 1000)
  assert.deepEqual(dues(book, '2026-04'), ['2026-04-06', '2026-04-13', '2026-04-20', '2026-04-27'])
  assert.deepEqual(dues(book, '2026-03', true), [])
})

test('one-off, daily, biweekly and custom schedules span month, DST and year boundaries', () => {
  const once = bookFor({ frequency: 'once', kind: 'regular' })
  assert.deepEqual(dues(once, '2026-03', true), [day(2)])
  assert.deepEqual(dues(once, '2026-04', true), [])
  const daily = bookFor({ frequency: 'daily', date: '1999-12-31' })
  assert.equal(dues(daily, '2028-02').length, 29)
  assert.equal(dues(daily, '2026-03').length, 31)
  const bi = bookFor({ frequency: 'biweekly', date: '2025-12-29' })
  assert.deepEqual(dues(bi, '2026-01'), ['2026-01-12', '2026-01-26'])
  const custom = bookFor({ frequency: 'custom', unit: 'day', every: 10 })
  assert.deepEqual(dues(custom, '2026-03'), [day(2), day(12), day(22)])
  assert.deepEqual(dues(custom, '2026-04'), ['2026-04-01', '2026-04-11', '2026-04-21'])
  assert.deepEqual(dues(bookFor({ frequency: 'custom', unit: 'week', every: 3 }), '2026-03'), [
    day(2),
    day(23),
  ])
})

test('end-of-month rule uses the original date and leap years resume on Feb 29', () => {
  const dates = (frequency, date, options = {}) =>
    datesFor({ frequency, date, ...options }, date, '2100-01-01', 4)
  assert.deepEqual(dates('monthly', '2028-01-31'), ['2028-01-31', '2028-02-29', '2028-03-31', '2028-04-30'])
  assert.deepEqual(dates('quarterly', '2026-01-31'), ['2026-01-31', '2026-04-30', '2026-07-31', '2026-10-31'])
  assert.deepEqual(dates('custom', '2026-01-31', { unit: 'month', every: 2 }), [
    '2026-01-31',
    '2026-03-31',
    '2026-05-31',
    '2026-07-31',
  ])
  const yearly = bookFor({ date: '2024-02-29', frequency: 'yearly' })
  assert.deepEqual(dues(yearly, '2025-02'), ['2025-02-28'])
  assert.deepEqual(dues(yearly, '2028-02'), ['2028-02-29'])
  assert.deepEqual(dues(yearly, '2028-03'), [])
})

test('edits and stop dates preserve previous occurrences, later edits and confirmed rows', () => {
  const book = bookFor()
  const original = book.plans[0]
  book.rows.push({ id: 55, plan: 9, cur: 'EUR', amount: -1000, date: day(9) })
  const copy = structuredClone(book.rows)
  changeSchedule(original, day(16), { frequency: 'biweekly' })
  assert.deepEqual(dues(book, '2026-03'), [2, 9, 16, 30].map(day))
  changeSchedule(original, day(9), { frequency: 'daily' })
  assert.deepEqual(dues(book, '2026-03'), [2, 9, 10, 11, 12, 13, 14, 15, 16, 30].map(day))
  changeSchedule(original, day(9), { frequency: 'weekly' })
  assert.deepEqual(dues(book, '2026-03'), [2, 9, 16, 30].map(day))
  original.stop = day(16)
  assert.deepEqual(dues(book, '2026-03'), [day(2), day(9)])
  assert.equal(monthlyPlans(book, '2026-03', 'EUR', false)[1].paid, true)
  assert.deepEqual(dues(book, '2026-04'), [])
  assert.deepEqual(book.rows, copy)
  validateSnapshot(snapshot(book))
})

test('old monthly plans and one-offs work without rewriting their data', () => {
  const old = bookFor({ frequency: undefined, repeat: true, date: '2026-01-31', stop: '2026-04' })
  old.rows.push({ id: 11, plan: 9, cur: 'EUR', date: '2026-02-26', amount: -1000 })
  const copy = structuredClone(old)
  assert.ok(monthlyPlans(old, '2026-02', 'EUR', false)[0].paid)
  assert.deepEqual(dues(old, '2026-03'), ['2026-03-31'])
  assert.deepEqual(dues(old, '2026-04'), [])
  assert.deepEqual(old, copy)
  changeSchedule(old.plans[0], day(31), { frequency: 'weekly' })
  assert.ok(monthlyPlans(old, '2026-02', 'EUR', false)[0].paid)
  const once = bookFor({ frequency: undefined, repeat: false })
  assert.deepEqual(dues(once, '2026-04'), [])
  assert.deepEqual(dues(once, '2026-03'), [day(2)])
})

test('invalid intervals are rejected before use', () => {
  for (const every of [0, -5, 1.3, 366, NaN, Infinity, '']) {
    const rule = { frequency: 'custom', every, unit: 'day' }
    assert.equal(schedule(rule), null)
    assert.throws(() => validateSnapshot(snapshot(bookFor(rule))))
  }
  assert.equal(schedule({ frequency: 'other' }), null)
  assert.equal(schedule({ frequency: 'custom', every: 2, unit: 'invalid' }), null)
  assert.throws(() =>
    validateSnapshot(snapshot(bookFor({ changes: [{ date: '2026-02-01', frequency: 'weekly' }] }))),
  )
})
