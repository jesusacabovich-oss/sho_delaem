import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calendarDays, calendarMonth, moveCalendar } from '../planner/calendar.js'
import { privacyText, supportEmail } from '../planner/privacy.js'
import { langs, translate } from '../planner/i18n.js'

test('a week starts on Monday and keeps the selected weekday at month and year boundaries', () => {
  const expected = [
    '2026-12-28',
    '2026-12-29',
    '2026-12-30',
    '2026-12-31',
    '2027-01-01',
    '2027-01-02',
    '2027-01-03',
  ]
  for (const date of expected) {
    assert.deepEqual(calendarDays(date, true), { dates: expected, padding: 0 })
    assert.equal(moveCalendar(moveCalendar(date, true, 1), true, -1), date)
  }
  assert.equal(moveCalendar('2026-12-31', true, 1), '2027-01-07')
  assert.equal(moveCalendar('2026-12-31', false, 1), '2027-01-01')
  assert.equal(moveCalendar('2026-03-26', true, 1), '2026-04-02')
  assert.equal(moveCalendar('2026-10-28', true, -1), '2026-10-21')
  assert.equal(calendarDays('2024-02-29', false).dates.length, 29)
  assert.equal(calendarDays('2026-02-14', false).padding, 6)
})

test('monthly projections preserve split shifts, paid entries, currencies and repeat markers', () => {
  const book = {
    rows: [
      {
        id: 1,
        cur: 'EUR',
        date: '2026-12-31',
        minutes: 120,
        rate: 1300,
        from: '23:00',
        to: '01:00',
        credited: true,
      },
      { id: 2, cur: 'EUR', date: '2027-01-01', plan: 4, amount: -500 },
      { id: 3, cur: 'USD', date: '2027-01-01', amount: 10400 },
    ],
    limits: {},
    plans: [{ id: 4, cur: 'EUR', kind: 'bill', frequency: 'monthly', date: '2026-12-01', amount: 500 }],
  }
  const old = structuredClone(book)
  const december = calendarMonth(book, '2026-12', 'EUR')
  const january = calendarMonth(book, '2027-01', 'EUR')
  for (const period of [december, january]) {
    assert.equal(period.ledger.mins, 60)
    assert.equal(period.receipts.length, 1)
    assert.equal(period.receipts[0].amount, 1300)
    assert.equal(period.payments.length, 1)
  }
  assert.equal(january.payments[0].paid, true)
  assert.equal(december.payments[0].paid, false)
  assert.deepEqual(book, old)
})

test('privacy and calendar actions have translations for each supported language', () => {
  for (const lang of Object.keys(langs)) {
    for (const key of ['prevWeek', 'nextWeek', 'expandMonth', 'collapseWeek', 'privacyPolicy'])
      assert.ok(translate(lang, key))
    const text = privacyText(lang)
    assert.equal(text.match(/<h3>/g).length, 14)
    for (const word of [
      'Telegram',
      'Firestore',
      'Railway',
      'GitHub Pages',
      'Frankfurter',
      'mailto:' + supportEmail,
    ])
      assert.ok(text.includes(word))
  }
})
