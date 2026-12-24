// All calculations are on calendar dates, unaffected by local daylight-saving time.
const dayMs = 86400000
const utc = (date) => new Date(date + 'T00:00:00Z')
const stamp = (date) => date.toISOString().slice(0, 10)
const steps = {
  daily: [1, 'day'],
  weekly: [1, 'week'],
  biweekly: [2, 'week'],
  monthly: [1, 'month'],
  quarterly: [3, 'month'],
  yearly: [1, 'year'],
}
export const frequencies = ['once', ...Object.keys(steps), 'custom']
export const units = ['day', 'week', 'month', 'year']

export function schedule({ frequency, every, unit, repeat }) {
  // Existing records used only a boolean flag.
  if (frequency == null) frequency = repeat ? 'monthly' : 'once'
  if (!frequencies.includes(frequency)) return null
  if (frequency !== 'custom') return { frequency }
  every = Number(every)
  if (!Number.isInteger(every) || every < 1 || every > 365 || !units.includes(unit)) return null
  return { frequency, every, unit }
}

// Jump directly to the requested month. Month-based repeats always use the
// original day, so Jan 31 -> Feb 28 -> Mar 31 never drifts to the 28th.
export function datesFor(rule, from, until, limit = 31) {
  const config = schedule(rule)
  if (!config || !/^\d{4}-\d{2}-\d{2}$/.test(rule.date) || (until && rule.date >= until)) return []
  if (config.frequency === 'once') return rule.date >= from ? [rule.date] : []
  const [step, unit] = steps[config.frequency] || [config.every, config.unit]
  const monthly = unit === 'month' || unit === 'year'
  const stride = step * (unit === 'year' ? 12 : unit === 'week' ? 7 : 1)
  const start = utc(rule.date)
  const first = utc(from)
  const distance = monthly
    ? (first.getUTCFullYear() - start.getUTCFullYear()) * 12 + first.getUTCMonth() - start.getUTCMonth()
    : (first - start) / dayMs
  const dates = []
  for (let i = Math.max(0, Math.ceil(distance / stride)); dates.length < limit; i++) {
    const date = new Date(start)
    if (monthly) {
      date.setUTCMonth(start.getUTCMonth() + i * stride + 1, 0)
      date.setUTCDate(Math.min(start.getUTCDate(), date.getUTCDate()))
    } else date.setUTCDate(start.getUTCDate() + i * stride)
    if (!Number.isFinite(+date) || date.getUTCFullYear() > 9999) break
    const due = stamp(date)
    if (until && due >= until) break
    if (due >= from) dates.push(due)
  }
  return dates
}

function* segments(plan) {
  const rules = [plan, ...(plan.changes || [])]
  for (const [index, rule] of rules.entries()) {
    const next = [rules[index + 1]?.date, plan.stop].filter(Boolean).sort()[0]
    yield { rule, next }
  }
}

export function occurrences(plan, month) {
  const result = []
  for (const { rule, next } of segments(plan)) {
    // Old stop values are YYYY-MM, newer ones YYYY-MM-DD. Both are exclusive.
    // The string "-32" is an exclusive upper bound for any month, never a parsed date.
    const until = next && next <= month + '-31' ? next : month + '-32'
    if (until <= month + '-01' || rule.date >= until) continue
    for (const due of datesFor(rule, month + '-01', until)) result.push({ due, rule, next })
  }
  return result
}

// One entry per series, independent of the month and currency shown in Budget.
// The first unconfirmed repeat is also the inclusive cutoff for cancellation.
export function upcomingSeries(book, from) {
  const confirmed = new Map()
  for (const row of book.rows) {
    if (row.plan == null || row.date < from.slice(0, 7)) continue
    const key = row.plan + ':' + row.cur
    if (!confirmed.has(key)) confirmed.set(key, [])
    confirmed.get(key).push(row.date)
  }
  const entries = []
  for (const plan of book.plans || []) {
    const paid = confirmed.get(plan.id + ':' + plan.cur) || []
    for (const { rule, next } of segments(plan)) {
      if (next && next <= from) continue
      const config = schedule(rule)
      if (!config || config.frequency === 'once') continue
      // Older plans matched a confirmation anywhere in the same month.
      const key = rule.frequency ? (date) => date : (date) => date.slice(0, 7)
      const taken = new Set(paid.map(key))
      // At most taken.size consecutive dates can already have been paid.
      const due = datesFor(rule, from, next, taken.size + 1).find((date) => !taken.has(key(date)))
      if (!due) continue
      entries.push({ plan, due, config })
      break
    }
  }
  return entries.sort((a, b) => a.due.localeCompare(b.due))
}

// Apply edits from a selected occurrence, keeping the original series ID,
// earlier dates, later scheduled changes, and all confirmed ledger rows.
export function changeSchedule(plan, date, config) {
  const changes = (plan.changes || []).filter((change) => change.date !== date)
  changes.push({ date, ...config })
  plan.changes = changes.sort((a, b) => a.date.localeCompare(b.date))
}
