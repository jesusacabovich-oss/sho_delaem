import { curr, legacy, validDate, today } from './finance.js'
import { langs } from './i18n.js?v=rights11'
import { validInterval } from './task-time.js'
import { schedule } from './recurrence.js?v=work2'
import { validRotation } from './rotations.js?v=rights11'

export function storageKeys(suffix = '') {
  return {
    tasks: 'planner.offline.v2' + suffix,
    book: 'planner.accounts.v3' + suffix,
    preferences: 'planner.prefs.v3' + suffix,
  }
}

export function read(k, d) {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? d
  } catch {
    return d
  }
}

export function readDevice(keys) {
  const prefs = read(keys.preferences, {})
  return {
    tasks: [],
    pending: [],
    lastBatch: [],
    pendingZone: '',
    ...read(keys.tasks, {}),
    book: read(keys.book, { rows: [], limits: {} }),
    lang: Object.hasOwn(langs, prefs.lang) ? prefs.lang : 'ru',
    cur: curr.includes(prefs.cur) ? prefs.cur : 'EUR',
    light: !!prefs.light,
    month: validDate(prefs.month + '-01') ? prefs.month : today().slice(0, 7),
  }
}

export function countData(x) {
  return (
    x.tasks.length +
    x.book.rows.length +
    (x.book.plans?.length || 0) +
    (x.book.rotations?.length || 0) +
    Object.keys(x.book.limits).length +
    (x.pending?.length || 0)
  )
}

export function validateSnapshot(x) {
  if (
    !Array.isArray(x.tasks) ||
    !Array.isArray(x.book?.rows) ||
    !x.book.limits ||
    !Object.hasOwn(langs, x.lang) ||
    !curr.includes(x.cur)
  )
    throw Error('format')
  if (
    ![
      ...x.tasks,
      ...(x.pending || []),
      ...(x.lastBatch || []),
      ...x.book.rows,
      ...(x.book.plans || []),
    ].every((v) => Number.isSafeInteger(v.id))
  )
    throw Error('id')
  if (
    (x.book.rotations != null &&
      (!Array.isArray(x.book.rotations) || !x.book.rotations.every(validRotation))) ||
    x.tasks.some(
      (v) =>
        typeof v.title !== 'string' ||
        (v.date && !validDate(v.date)) ||
        (v.time && !/^\d\d:\d\d$/.test(v.time)) ||
        (v.endTime != null && v.endTime !== '' && !validInterval(v.time, v.endTime)),
    ) ||
    [...x.book.rows, ...(x.book.plans || [])].some((v) => !validDate(v.date) || !legacy.includes(v.cur)) ||
    (x.book.plans || []).some(
      (plan) =>
        !schedule(plan) ||
        (plan.changes != null &&
          (!Array.isArray(plan.changes) ||
            plan.changes.some(
              (rule, index, rules) =>
                !rule ||
                !validDate(rule.date) ||
                !schedule(rule) ||
                rule.date < plan.date ||
                (index > 0 && rule.date <= rules[index - 1].date),
            ))),
    )
  )
    throw Error('item')
}

export async function saveRevision(firestore, db, ref, base, payload) {
  if (new TextEncoder().encode(payload).length > 950000) throw Error('size')
  await firestore.runTransaction(db, async (tx) => {
    const current = (await tx.get(ref)).data()
    // Two open clients may acknowledge the same bot update.
    if (current?.rev === base + 1 && current.payload === payload) return
    if ((current?.rev || 0) !== base) throw Error('conflict')
    tx.set(ref, { rev: base + 1, payload })
  })
}
