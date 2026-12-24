import { elapsed, legacy, splitShift, validDate } from './finance.js'
import { validTime } from './task-time.js'

// The anchor is day one of a working block. Compare dates in UTC so weekends,
// daylight saving changes and month boundaries never reset the cycle.
const dayMs = 86400000
const dayIndex = (date) => Date.parse(date + 'T00:00:00Z') / dayMs
const dayText = (index) => new Date(index * dayMs).toISOString().slice(0, 10)
const count = (n) => Number.isInteger(n) && n > 0 && n <= 365

export function validRotation(r) {
  return (
    !!r &&
    Number.isSafeInteger(r.id) &&
    legacy.includes(r.cur) &&
    typeof r.name === 'string' &&
    !!r.name.trim() &&
    r.name.length <= 120 &&
    validDate(r.date) &&
    (!r.until || (validDate(r.until) && r.until >= r.date)) &&
    (!r.stop || validDate(r.stop)) &&
    count(r.work) &&
    count(r.rest) &&
    validTime(r.from) &&
    validTime(r.to) &&
    Number.isSafeInteger(r.rate) &&
    r.rate >= 0
  )
}

export function dayType(r, date) {
  if (date < r.date || (r.until && date > r.until) || (r.stop && date >= r.stop)) return null
  return (dayIndex(date) - dayIndex(r.date)) % (r.work + r.rest) < r.work ? 'work' : 'rest'
}

export function previewDays(r) {
  if (!validDate(r.date) || !count(r.work) || !count(r.rest)) return []
  const start = dayIndex(r.date)
  return Array.from({ length: 14 }, (_, i) => {
    const date = dayText(start + i)
    return { date, type: dayType(r, date) }
  })
}

export function shiftFor(r, date, rows) {
  if (!validDate(date) || dayType(r, date) !== 'work') return null
  const { id, cur, name, from, to, rate } = r
  const minutes = elapsed(from, to)
  if (
    rows.some(
      (row) =>
        row.minutes &&
        row.cur === cur &&
        row.date === date &&
        (row.rotationId === id ||
          (row.name === name && (row.from ? row.from === from && row.to === to : row.minutes === minutes))),
    )
  )
    return null
  return { rotationId: id, cur, name, date, from, to, minutes, rate }
}

// These are just calendar projections. Only a saved shift goes into the ledger.
export function plannedShifts(book, month, currency) {
  const rules = (book.rotations || []).filter((r) => r.cur === currency && validRotation(r))
  if (!rules.length) return []
  const first = dayIndex(month + '-01')
  const rows = new Map()
  for (const row of book.rows) {
    if (!row.minutes || row.cur !== currency) continue
    if (!rows.has(row.date)) rows.set(row.date, [])
    rows.get(row.date).push(row)
  }
  const parts = []
  // Also look at yesterday: an overnight shift may have started last month.
  for (let i = -1; i < 31; i++) {
    const date = dayText(first + i)
    if (i >= 0 && !date.startsWith(month)) break
    for (const rule of rules) {
      const shift = shiftFor(rule, date, rows.get(date) || [])
      if (!shift) continue
      for (const part of splitShift(shift)) {
        if (part.date.startsWith(month)) parts.push({ ...part, planned: true, startDate: date })
      }
    }
  }
  return parts
}
