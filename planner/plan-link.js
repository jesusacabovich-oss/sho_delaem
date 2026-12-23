import { langs } from './i18n.js'
import { validTime, validInterval } from './task-time.js'

// Date-only values and wall-clock times are kept exactly as displayed by the sender.
const day = (value) => new Date(value + 'T12:00:00Z')
const iso = (date) => date.toISOString().slice(0, 10)
const validDay = (value) =>
  typeof value === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(+day(value)) &&
  iso(day(value)) === value
export const validPeriod = (from, to) => validDay(from) && validDay(to) && from <= to
const maxBytes = 48 * 1024
const maxLink = 1900
const maxEntries = 300

export function period(anchor, preset) {
  const end = day(anchor)
  if (preset === 'month') {
    end.setUTCMonth(end.getUTCMonth() + 1, 0)
    return [anchor.slice(0, 7) + '-01', iso(end)]
  }
  if (preset === 'planWeek') end.setUTCDate(end.getUTCDate() + 6)
  return [anchor, iso(end)]
}

export function projectPlans(tasks) {
  return tasks
    .filter((x) => !x.done && validDay(x.date))
    .map(({ date, time, title, endTime }) =>
      validInterval(time, endTime)
        ? [date, time, title, endTime]
        : [date, validTime(time) ? time : '09:00', title],
    )
    .sort(([a, x], [b, y]) => a.localeCompare(b) || x.localeCompare(y))
}

export function dateText(date, lang) {
  return day(date).toLocaleDateString(lang, {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  })
}
export function rangeText(from, to, lang) {
  const fmt = new Intl.DateTimeFormat(lang, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
  return fmt.formatRange
    ? fmt.formatRange(day(from), day(to))
    : [...new Set([from, to])].map((d) => fmt.format(day(d))).join(' – ')
}

function validate(data, version) {
  if (!Array.isArray(data) || data.length !== 4) throw Error('invalid')
  const [lang, from, to, entries] = data
  if (
    typeof lang !== 'string' ||
    !Object.hasOwn(langs, lang) ||
    !validPeriod(from, to) ||
    !Array.isArray(entries) ||
    !entries.length ||
    entries.length > maxEntries
  )
    throw Error('invalid')
  for (const entry of entries) {
    if (!Array.isArray(entry) || (entry.length !== 3 && !(version === '2' && entry.length === 4)))
      throw Error('invalid')
    const [date, time, title, endTime] = entry
    if (
      !validDay(date) ||
      date < from ||
      date > to ||
      !validTime(time) ||
      (entry.length === 4 && !validInterval(time, endTime)) ||
      typeof title !== 'string' ||
      !title.trim() ||
      title.length > 120
    )
      throw Error('invalid')
  }
  return { lang, from, to, entries }
}

// Limit expanded data before parsing any untrusted, possibly compressed fragment.
async function transform(bytes, stream) {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader()
  const chunks = []
  let size = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.length
    if (size > maxBytes) {
      await reader.cancel()
      throw Error('too-large')
    }
    chunks.push(value)
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer())
}

// The URL is built from a fixed relative path. No Mini App launch parameters,
// user identifiers, notes, account details or database keys are copied.
export async function planLink(base, lang, from, to, entries) {
  if (entries.length > maxEntries) throw Error('too-large')
  const data = [lang, from, to, entries]
  const version = entries.some((entry) => entry.length === 4) ? '2' : '1'
  validate(data, version)
  let bytes = new TextEncoder().encode(JSON.stringify(data))
  if (bytes.length > maxBytes) throw Error('too-large')
  let format = 'u'
  if (
    bytes.length > 200 &&
    typeof CompressionStream !== 'undefined' &&
    typeof DecompressionStream !== 'undefined'
  ) {
    const compressed = await transform(bytes, new CompressionStream('deflate'))
    if (compressed.length < bytes.length) {
      bytes = compressed
      format = 'z'
    }
  }
  if (bytes.length > maxLink) throw Error('too-large')
  const payload = btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
  const url = new URL('plans.html', base)
  url.hash = version + format + '.' + payload
  if (url.href.length > maxLink) throw Error('too-large')
  return url.href
}

export async function readPlanLink(hash) {
  if (hash.length > maxLink || !/^#[12][uz]\.[A-Za-z0-9_-]+$/.test(hash)) throw Error('invalid')
  const binary = atob(hash.slice(4).replaceAll('-', '+').replaceAll('_', '/'))
  let bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
  if (hash[2] === 'z') {
    if (typeof DecompressionStream === 'undefined') throw Error('unsupported')
    bytes = await transform(bytes, new DecompressionStream('deflate'))
  }
  return validate(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)), hash[1])
}
