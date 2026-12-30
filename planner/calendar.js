import { iso, monthlyLedger, monthlyPlans, wage } from './finance.js'
import { monthSchedule } from './rotations.js?v=rights11'

// Local noon and calendar-day arithmetic keep week boundaries stable across clock changes.
export function calendarDays(selected, weekly) {
  const date = new Date(selected + 'T12:00')
  if (!weekly) date.setDate(1)
  const offset = (date.getDay() + 6) % 7
  const month = date.getMonth()
  if (weekly) date.setDate(date.getDate() - offset)
  const dates = []
  while (weekly ? dates.length < 7 : date.getMonth() === month) {
    dates.push(iso(date))
    date.setDate(date.getDate() + 1)
  }
  return { dates, padding: weekly ? 0 : offset }
}

export function moveCalendar(selected, weekly, direction) {
  const date = new Date(selected + 'T12:00')
  if (weekly) date.setDate(date.getDate() + 7 * direction)
  else date.setMonth(date.getMonth() + direction, 1)
  return iso(date)
}

// Project each visible month separately so recurring payments and overnight shifts
// keep the same rules in both views. The monthly summary always uses the selected month.
export function calendarMonth(book, month, cur) {
  const ledger = monthlyLedger(book, month, cur, 'cal')
  const incoming = monthlyPlans(book, month, cur, true)
  const received = new Set(incoming.map((x) => x.payment))
  const { shifts: planned, absences, paydays } = monthSchedule(book, month, cur)
  const recorded = ledger.rows.filter((x) => x.minutes > 0)
  const credited = recorded
    .filter((x) => x.credited)
    .map((x) => ({ ...x, due: x.date, amount: wage(x), paid: true }))
  const receipts = incoming.concat(
    credited,
    book.rows
      .filter((r) => r.amount > 0 && r.cur === cur && r.date.startsWith(month) && !received.has(r))
      .map((r) => ({ ...r, due: r.date, paid: true })),
  )
  const bills = monthlyPlans(book, month, cur, false)
  const settled = new Set(bills.map((x) => x.payment))
  const payments = bills.concat(
    book.rows
      .filter((r) => r.amount < 0 && r.cur === cur && r.date.startsWith(month) && !settled.has(r))
      .map((r) => ({ ...r, amount: -r.amount, due: r.date, paid: true })),
  )
  return { ledger, bills, receipts, payments, planned, recorded, absences, paydays }
}
