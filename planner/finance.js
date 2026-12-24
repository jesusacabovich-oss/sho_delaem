import { occurrences, schedule } from './recurrence.js'

export const curr = ['UAH', 'EUR', 'USD', 'PLN']
export const legacy = 'EUR UAH USD GBP PLN CHF RUB CAD AUD CZK RON SEK NOK DKK TRY GEL KZT MDL'.split(' ')
export const iso = (d) =>
  [d.getFullYear(), ...[d.getMonth() + 1, d.getDate()].map((x) => String(x).padStart(2, '0'))].join('-')
export const today = () => iso(new Date())
export function validDate(d) {
  return typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && iso(new Date(d + 'T12:00')) === d
}
export function elapsed(a, b) {
  if (!a || !b) return 0
  const mins = (v) => Number(v.slice(0, 2)) * 60 + Number(v.slice(3))
  return (mins(b) - mins(a) + 1440) % 1440 || 1440
}
export function wage(x) {
  return x.partPay ?? Math.round((x.minutes * x.rate) / 60)
}
// Keep one source shift for presets and deletion. Allocate any rounding remainder to day two.
export function splitShift(x) {
  if (
    !x.minutes ||
    !x.from ||
    !x.to ||
    x.from < x.to ||
    x.to === '00:00' ||
    elapsed(x.from, x.to) !== x.minutes
  )
    return [x]
  const first = elapsed(x.from, '00:00'),
    next = new Date(x.date + 'T12:00')
  next.setDate(next.getDate() + 1)
  const left = { ...x, to: '00:00', minutes: first, source: x }
  const right = {
    ...x,
    date: iso(next),
    from: '00:00',
    minutes: x.minutes - first,
    partPay: wage(x) - wage(left),
    source: x,
    credited: x.nextCredited ?? x.credited,
    second: true,
  }
  return [left, right]
}
export function setCredit(x, value) {
  const row = x.source || x
  if (x.second) row.nextCredited = value
  else {
    if (x.source && row.nextCredited == null) row.nextCredited = !!row.credited
    row.credited = value
  }
}

// A ledger is scoped to one render. Rows keep their source references so crediting
// a day of an overnight shift still updates the original record.
export function monthlyLedger(book, month, currency, page) {
  const rows = []
  const periods = new Set()
  const balances = new Map()
  const work = page === 'work'
  const budget = page === 'budget'
  let mins = 0,
    pay = 0,
    potential = 0,
    income = 0,
    spent = 0

  for (const row of book.rows) {
    if (!budget && !work && row.cur !== currency) continue
    for (const entry of splitShift(row)) {
      const period = entry.date.slice(0, 7)
      if (period !== month || entry.cur !== currency) {
        if (
          (work || budget) &&
          curr.includes(entry.cur) &&
          (work ? entry.minutes : !entry.minutes || entry.credited)
        )
          periods.add(period + ' ' + entry.cur)
        if (!budget || period !== month) continue
      }
      const earned = entry.minutes ? wage(entry) : 0
      const amount = entry.minutes ? (entry.credited ? earned : 0) : entry.amount || 0
      if (budget) balances.set(entry.cur, (balances.get(entry.cur) || 0) + amount)
      if (entry.cur !== currency) continue
      rows.push(entry)
      mins += entry.minutes || 0
      pay += earned
      if (!entry.credited) potential += earned
      income += Math.max(0, amount)
      spent += Math.max(0, -amount)
    }
  }
  if (work || budget) rows.sort((a, b) => b.date.localeCompare(a.date))
  const amounts = budget
    ? legacy.filter((code) => balances.get(code)).map((code) => ({ code, value: balances.get(code) }))
    : []
  return {
    rows,
    mins,
    pay,
    potential,
    income,
    spent,
    limit: book.limits[currency + month],
    amounts,
    periods: [...periods].sort().reverse(),
  }
}

export function monthlyPlans(book, month, currency, incoming) {
  const payments = new Map()
  for (const row of book.rows) {
    if (row.plan == null || row.cur !== currency || !row.date.startsWith(month)) continue
    if (!payments.has(row.plan)) payments.set(row.plan, new Map())
    payments.get(row.plan).set(row.date, row)
  }
  const items = []
  for (const plan of book.plans || []) {
    if ((plan.kind === 'regular') !== incoming || plan.cur !== currency) continue
    const rows = payments.get(plan.id)
    for (const { due, rule, next } of occurrences(plan, month)) {
      const config = schedule(rule)
      // Older plans had a single payment per month, even if its date differed.
      const legacy = !rule.frequency
      const payment = rows?.get(due) || (legacy ? rows?.values().next().value : null)
      items.push({
        ...plan,
        ...config,
        repeat: config.frequency !== 'once',
        due,
        next,
        paid: !!payment,
        payment,
      })
    }
  }
  return items.sort((a, b) => a.due.localeCompare(b.due))
}

// Currency amounts are integer minor units. Round only after combining them.
export function combinedBalance(amounts, currency, rates) {
  const quote = (code) => (code === 'EUR' ? 1 : rates.get(code)?.rate)
  const total = amounts.reduce((sum, x) => sum + x.value / quote(x.code), 0) * quote(currency)
  return Number.isFinite(total) ? Math.round(total) : null
}
