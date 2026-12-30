import { elapsed, legacy, splitShift, validDate } from './finance.js'
import { validTime } from './task-time.js'
import { datesFor } from './recurrence.js?v=work2'

// The anchor is day one of a working block. Compare dates in UTC so weekends,
// daylight saving changes and month boundaries never reset the cycle.
const dayMs = 86400000
const dayIndex = (date) => Date.parse(date + 'T00:00:00Z') / dayMs
const dayText = (index) => new Date(index * dayMs).toISOString().slice(0, 10)
const count = (n) => Number.isInteger(n) && n > 0 && n <= 365
export const payKinds = ['salary', 'advance']
const absenceType = (type) => type === 'off' || type === 'sick'

// Old clients understand 'off'. Preserve every date and the original snapshot
// while omitting the historical reason from the next save or personal copy.
export function neutralBook(book) {
  if (!Array.isArray(book?.rotations)) return book
  const rotations = book.rotations.map((rule) => {
    if (!Object.values(rule?.absences || {}).includes('sick')) return rule
    const absences = { ...rule.absences }
    for (const date of Object.keys(absences)) if (absences[date] === 'sick') absences[date] = 'off'
    return { ...rule, absences }
  })
  return { ...book, rotations }
}

function validExtras(r) {
  if (r.absences != null) {
    if (typeof r.absences !== 'object' || Array.isArray(r.absences)) return false
    for (const [date, type] of Object.entries(r.absences))
      if (!validDate(date) || !absenceType(type)) return false
  }
  return payKinds.every((key) => {
    const pay = r[key]
    return pay == null || (validDate(pay.date) && ['once', 'monthly'].includes(pay.frequency))
  })
}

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
    r.rate >= 0 &&
    validExtras(r)
  )
}

function cycleDay(r, date) {
  if (date < r.date || (r.until && date > r.until) || (r.stop && date >= r.stop)) return null
  return (dayIndex(date) - dayIndex(r.date)) % (r.work + r.rest) < r.work ? 'work' : 'rest'
}

export function dayType(r, date) {
  const day = cycleDay(r, date)
  return day === 'work' && absenceType(r.absences?.[date]) ? 'off' : day
}

// These are calendar dates only. They never create transactions or credit shifts.
export function paydaysFor(r, month) {
  const dates = []
  for (const kind of payKinds) {
    const pay = r[kind]
    if (!pay) continue
    const [due] = datesFor(pay, month + '-01', month + '-32', 1)
    if (!due || (r.stop && due >= r.stop)) continue
    // Keep an explicitly dated final payout even if it follows the last shift.
    if (r.until && due > r.until && due !== pay.date) continue
    dates.push({ kind, due, name: r.name, rotationId: r.id })
  }
  return dates.sort((a, b) => a.due.localeCompare(b.due))
}

export function previewDays(r) {
  if (!validDate(r.date) || !count(r.work) || !count(r.rest)) return []
  const start = dayIndex(r.date)
  return Array.from({ length: 14 }, (_, i) => {
    const date = dayText(start + i)
    return { date, type: dayType(r, date) }
  })
}

function recorded(r, date, rows) {
  const { id, cur, name, from, to } = r
  const minutes = elapsed(from, to)
  return rows.some(
    (row) =>
      row.minutes &&
      row.cur === cur &&
      row.date === date &&
      (row.rotationId === id ||
        (row.name === name && (row.from ? row.from === from && row.to === to : row.minutes === minutes))),
  )
}

export function editableDay(r, date, rows) {
  if (!validDate(date)) return null
  const day = dayType(r, date)
  if (!day || day === 'rest') return null
  if (recorded(r, date, rows)) return 'recorded'
  return day
}

export function changeAbsence(r, date, type, rows) {
  const status = editableDay(r, date, rows)
  if (!status || status === 'recorded' || (type !== 'off' && type !== 'work')) return null
  const absences = { ...r.absences }
  if (type === 'work') delete absences[date]
  else absences[date] = type
  return { ...r, absences }
}

export function shiftFor(r, date, rows) {
  if (editableDay(r, date, rows) !== 'work') return null
  const { id, cur, name, from, to, rate } = r
  return { rotationId: id, cur, name, date, from, to, minutes: elapsed(from, to), rate }
}

// These are just calendar projections. Only a saved shift goes into the ledger.
export function monthSchedule(book, month, currency) {
  const rules = (book.rotations || []).filter((r) => r.cur === currency && validRotation(r))
  const shifts = [],
    absences = [],
    paydays = rules.flatMap((r) => paydaysFor(r, month))
  if (!rules.length) return { shifts, absences, paydays }
  const first = dayIndex(month + '-01')
  const rows = new Map()
  for (const row of book.rows) {
    if (!row.minutes || row.cur !== currency) continue
    if (!rows.has(row.date)) rows.set(row.date, [])
    rows.get(row.date).push(row)
  }
  // Also look at yesterday: an overnight shift may have started last month.
  for (let i = -1; i < 31; i++) {
    const date = dayText(first + i)
    if (i >= 0 && !date.startsWith(month)) break
    for (const rule of rules) {
      const entries = rows.get(date) || []
      if (rule.absences?.[date]) {
        const type = editableDay(rule, date, entries)
        if (i >= 0 && absenceType(type)) absences.push({ date, type, name: rule.name, rotationId: rule.id })
        continue
      }
      const shift = shiftFor(rule, date, entries)
      if (!shift) continue
      for (const part of splitShift(shift)) {
        if (part.date.startsWith(month)) shifts.push({ ...part, planned: true, startDate: date })
      }
    }
  }
  return { shifts, absences, paydays }
}

export function plannedShifts(book, month, currency) {
  return monthSchedule(book, month, currency).shifts
}
