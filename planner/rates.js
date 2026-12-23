import { legacy, today, validDate } from './finance.js'

// Both views use the same public quotes. Never include a user's holdings in the request.
const endpoint =
  'https://api.frankfurter.dev/v2/rates?base=EUR&quotes=' + legacy.filter((c) => c !== 'EUR').join(',')

export function createRateStore(onChange) {
  let day = ''
  const store = { quotes: new Map(), status: '', load }
  async function load(force = false) {
    if (store.status === 'ratesWait' || (!force && day === today())) return
    day = today()
    store.status = 'ratesWait'
    onChange()
    try {
      const response = await fetch(endpoint, {
        signal: AbortSignal.timeout(10000),
        referrerPolicy: 'no-referrer',
      })
      if (!response.ok) throw Error('Rate request failed')
      const quotes = new Map()
      for (const r of await response.json()) {
        if (
          r?.base === 'EUR' &&
          legacy.includes(r.quote) &&
          r.quote !== 'EUR' &&
          Number.isFinite(r.rate) &&
          r.rate > 0 &&
          validDate(r.date)
        )
          quotes.set(r.quote, { rate: r.rate, date: r.date })
      }
      if (!quotes.size) throw Error('No valid quotes')
      store.quotes = quotes
      store.status = ''
    } catch {
      store.status = 'ratesMissing'
    }
    onChange()
  }
  return store
}
