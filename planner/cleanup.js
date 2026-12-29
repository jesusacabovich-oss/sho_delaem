import { setCredit, splitShift, wage } from './finance.js'
import { reminderChange } from './task-time.js'

// Work and budget share the original shift. Only uncredit the part in this month.
export function clearBalance(book, month, currency) {
  let count = 0
  const rows = []
  for (const original of book.rows) {
    if (original.cur !== currency) {
      rows.push(original)
      continue
    }
    if (!original.minutes) {
      if (original.date.startsWith(month)) count++
      else rows.push(original)
      continue
    }
    const shift = { ...original }
    for (const part of splitShift(shift)) {
      if (part.credited && part.date.startsWith(month)) {
        setCredit(part, false)
        count++
      }
    }
    rows.push(shift)
  }
  return { count, book: { ...book, rows } }
}

// Convert credited shift parts into ordinary income on their original dates.
// The two pieces of an overnight shift may have different credit states.
export function clearWork(book, firstId) {
  const used = new Set(book.rows.map((row) => row.id))
  const rows = []
  let shifts = 0
  for (const row of book.rows) {
    if (!row.minutes) {
      rows.push(row)
      continue
    }
    shifts++
    let id = row.id
    for (const part of splitShift(row)) {
      if (!part.credited) continue
      if (id == null) {
        while (used.has(firstId)) firstId++
        id = firstId++
      }
      rows.push({ id, name: row.name, cur: row.cur, date: part.date, amount: wage(part) })
      id = null
    }
  }
  const schedules = book.rotations?.length || 0
  return { count: shifts + schedules, shifts, schedules, book: { ...book, rows, rotations: [] } }
}

export function clearTasks({ tasks, pending, lastBatch }) {
  // Supersede queued edits and retries, including reminders for previously deleted tasks.
  const ids = new Set([...tasks, ...pending, ...lastBatch].map((item) => item.id))
  return { tasks: [], pending: Array.from(ids, (id) => ({ id, remove: true })), lastBatch: [] }
}

export function restoreTasks(before, current) {
  const ids = new Set(before.tasks.map((task) => task.id))
  return {
    tasks: before.tasks,
    pending: [
      ...current.pending.filter((change) => !ids.has(change.id)),
      ...before.tasks.map(reminderChange),
    ],
    lastBatch: [],
  }
}
