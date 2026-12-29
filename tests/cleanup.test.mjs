import test from 'node:test'
import assert from 'node:assert/strict'
import { clearBalance, clearWork, clearTasks, restoreTasks } from '../planner/cleanup.js'
import { monthlyLedger, monthlyPlans } from '../planner/finance.js'

const night = {
  id: 20,
  cur: 'EUR',
  name: 'Shift',
  date: '2026-12-31',
  from: '23:30',
  to: '00:30',
  rate: 1001,
  minutes: 60,
  credited: true,
}
const book = {
  rows: [
    { id: 1, name: 'Rent', amount: -4000, cur: 'EUR', date: '2026-12-10', plan: 9 },
    { id: 2, name: 'Salary', amount: 30000, cur: 'EUR', date: '2026-12-02' },
    { id: 3, name: 'Other', amount: 4500, cur: 'USD', date: '2026-12-24' },
    { id: 4, name: 'Later', amount: 1000, cur: 'EUR', date: '2027-01-05' },
    night,
    { id: 21, cur: 'EUR', name: 'Unpaid', date: '2026-12-01', minutes: 60, rate: 1000 },
  ],
  plans: [
    { id: 9, kind: 'bill', cur: 'EUR', name: 'Rent', amount: 4000, date: '2026-12-10', frequency: 'monthly' },
  ],
  limits: { 'EUR2026-12': 100000 },
  rotations: [{ id: 100 }],
}
const original = structuredClone(book)
const ledger = (data, month = '2026-12', cur = 'EUR') => monthlyLedger(data, month, cur, 'budget')

test('balance clears only the selected currency and month, preserving plans, work and the next day', () => {
  const { count, book: next } = clearBalance(book, '2026-12', 'EUR')
  assert.equal(count, 3)
  assert.equal(ledger(next).income, 0)
  assert.equal(ledger(next).spent, 0)
  assert.equal(ledger(next).potential, 1501)
  assert.equal(ledger(next).mins, 90)
  assert.equal(ledger(next, '2027-01').income, 1500)
  assert.equal(ledger(next, '2026-12', 'USD').income, 4500)
  assert.equal(monthlyPlans(next, '2026-12', 'EUR', false)[0].paid, false)
  for (const key of ['plans', 'rotations', 'limits']) assert.deepEqual(next[key], book[key])
  assert.equal(clearBalance(next, '2026-12', 'EUR').count, 0)
  const january = clearBalance(book, '2027-01', 'EUR').book
  assert.equal(ledger(january).income, 30501)
  assert.equal(ledger(january, '2027-01').income, 0)
  assert.deepEqual(book, original)
})

test('work clears schedules and shifts without changing credited income or rounding', () => {
  for (const credited of [true, false])
    for (const nextCredited of [true, false]) {
      const data = {
        ...book,
        rows: book.rows.map((row) => (row === night ? { ...row, credited, nextCredited } : row)),
      }
      const { book: next, shifts, schedules } = clearWork(data, 21)
      assert.equal(shifts, 2)
      assert.equal(schedules, 1)
      assert.deepEqual(next.rotations, [])
      assert.equal(next.rows.filter((row) => row.minutes || row.credited).length, 0)
      assert.equal(new Set(next.rows.map((row) => row.id)).size, next.rows.length)
      for (const period of ['2026-12', '2027-01']) {
        assert.equal(ledger(next, period).income, ledger(data, period).income)
        assert.equal(ledger(next, period).spent, ledger(data, period).spent)
        assert.equal(ledger(next, period).potential, 0)
      }
      assert.equal(clearWork(next, 80).count, 0)
    }
  assert.deepEqual(book, original)
})

test('clearing tasks replaces queued reminders and retries, undo restores without lost unrelated cancellations', () => {
  const before = {
    tasks: [
      { id: 1, title: 'Meeting', time: '09:00', endTime: '10:00' },
      { id: 2, title: 'Done', done: true },
    ],
    pending: [
      { id: 1, title: 'Before' },
      { id: 7, remove: true },
    ],
    lastBatch: [
      { id: 1, title: 'Old' },
      { id: 8, remove: true },
    ],
  }
  const cleared = clearTasks(before)
  assert.deepEqual(cleared, {
    tasks: [],
    pending: [1, 2, 7, 8].map((id) => ({ id, remove: true })),
    lastBatch: [],
  })
  const restored = restoreTasks(before, cleared)
  assert.deepEqual(restored.tasks, before.tasks)
  assert.deepEqual(restored.pending, [
    { id: 7, remove: true },
    { id: 8, remove: true },
    { id: 1, title: 'Meeting', time: '09:00' },
    before.tasks[1],
  ])
  assert.equal(restoreTasks(before, { pending: [] }).pending.length, 2)
})
