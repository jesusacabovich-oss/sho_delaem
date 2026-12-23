import test from 'node:test'
import assert from 'node:assert/strict'
import {
  monthlyLedger,
  monthlyPlans,
  splitShift,
  setCredit,
  wage,
  combinedBalance,
} from '../planner/finance.js'
import { createRateStore } from '../planner/rates.js'

test('overnight pay across a month boundary preserves cents and separate credits', () => {
  const shift = { id: 1, cur: 'EUR', date: '2026-03-31', minutes: 90, from: '23:30', to: '01:00', rate: 1001 }
  const book = { rows: [shift], limits: {} }
  const march = () => monthlyLedger(book, '2026-03', 'EUR', 'work')
  const april = () => monthlyLedger(book, '2026-04', 'EUR', 'budget')
  assert.equal(march().mins, 30)
  assert.equal(april().mins, 60)
  assert.equal(march().potential + april().potential, wage(shift))
  setCredit(april().rows[0], true)
  assert.equal(april().income, 1001)
  assert.equal(march().income, 0)
  assert.deepEqual(march().periods, ['2026-04 EUR'])
  assert.equal(splitShift({ ...shift, minutes: 30, to: '00:00' }).length, 1)
})

test('balance includes credited shifts and other currencies, without mixing months', () => {
  const book = {
    limits: { 'EUR2026-02': 800 },
    rows: [
      { date: '2026-02-10', cur: 'EUR', amount: 1500 },
      { date: '2026-02-02', cur: 'EUR', amount: -500 },
      { date: '2026-02-07', cur: 'EUR', minutes: 60, rate: 250 },
      { date: '2026-02-08', cur: 'USD', minutes: 60, rate: 1200, credited: true },
      { date: '2026-01-31', cur: 'EUR', amount: 9999 },
    ],
  }
  const data = monthlyLedger(book, '2026-02', 'EUR', 'budget')
  assert.deepEqual([data.income, data.spent, data.limit, data.potential], [1500, 500, 800, 250])
  assert.deepEqual(data.periods, ['2026-02 USD', '2026-01 EUR'])
  assert.deepEqual(data.amounts, [
    { code: 'EUR', value: 1000 },
    { code: 'USD', value: 1200 },
  ])
  const quotes = new Map([['USD', { rate: 1.2 }]])
  assert.equal(combinedBalance(data.amounts, 'EUR', quotes), 2000)
  assert.equal(combinedBalance(data.amounts, 'USD', quotes), 2400)
  assert.equal(combinedBalance(data.amounts, 'PLN', quotes), null)
  assert.equal(combinedBalance(data.amounts, 'EUR', new Map()), null)
})

test('recurring bills stop at the right month and payment matches the currency', () => {
  const book = {
    plans: [{ kind: 'bill', id: 10, date: '2026-01-31', repeat: true, cur: 'EUR', stop: '2026-03' }],
    rows: [
      { plan: 10, cur: 'USD', date: '2026-02-28' },
      { plan: 10, cur: 'EUR', date: '2026-01-31' },
    ],
  }
  const [bill] = monthlyPlans(book, '2026-02', 'EUR', false)
  assert.equal(bill.due, '2026-02-28')
  assert.equal(bill.paid, false)
  assert.equal(monthlyPlans(book, '2026-01', 'EUR', false)[0].paid, true)
  assert.equal(monthlyPlans(book, '2026-03', 'EUR', false).length, 0)
})

test('rate loading merges concurrent requests and validates quotes', async (t) => {
  const valid = { base: 'EUR', quote: 'USD', rate: 1.2, date: '2026-03-02' }
  const mock = t.mock.method(globalThis, 'fetch', async () => ({
    ok: true,
    json: async () => [
      valid,
      { ...valid, quote: 'PLN', rate: -1 },
      { ...valid, quote: 'UAH', date: '2026-02-31' },
    ],
  }))
  const store = createRateStore(() => {})
  await Promise.all([store.load(), store.load(true)])
  await store.load()
  assert.equal(mock.mock.callCount(), 1)
  assert.deepEqual([...store.quotes.keys()], ['USD'])
  await store.load(true)
  assert.equal(mock.mock.callCount(), 2)
})
