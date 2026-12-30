// A current, readable user copy. No sign-in state, pending requests, other
// accounts' drafts or localStorage dump. Amounts in the book are in cents.
import { neutralBook } from './rotations.js?v=rights11'
import { version } from './privacy.js?v=rights11'
import { reminderChange } from './task-time.js'

export function personalCopy({ tasks, book, lang, cur, light, month, botConsent }) {
  return {
    format: 'planner.v1',
    exportedAt: new Date().toISOString(),
    amountsInMinorUnits: true,
    tasks,
    book: neutralBook(book),
    preferences: { lang, cur, light, month },
    botConsent,
  }
}
export async function downloadCopy(data) {
  return saveFile(personalCopy(data))
}
export async function saveFile(copy) {
  const file = new File([JSON.stringify(copy, null, 2)], 'planner.json', { type: 'application/json' })
  if (navigator.share && navigator.canShare?.({ files: [file] })) {
    try {
      return await navigator.share({ files: [file] })
    } catch (error) {
      if (error.name === 'AbortError') return
    }
  }
  const link = document.createElement('a')
  link.download = file.name
  link.href = URL.createObjectURL(file)
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 60000)
}

export function reminderPermission(value) {
  if (
    value?.version !== version ||
    typeof value.enabled !== 'boolean' ||
    !Number.isFinite(Date.parse(value.at))
  )
    return undefined
  return { version, enabled: value.enabled, at: value.at }
}

// Revocation uses the existing cancellation protocol. Keep retry IDs, never
// send the text of previously queued tasks as part of cancellation.
export function reminderDecision({ tasks, pending, lastBatch }, enabled) {
  const changes = new Map()
  for (const { id } of [...pending, ...lastBatch, ...tasks]) changes.set(id, { id, remove: true })
  if (enabled) for (const task of tasks) changes.set(task.id, reminderChange(task))
  return {
    botConsent: { version, enabled, at: new Date().toISOString() },
    pending: [...changes.values()],
    lastBatch: [],
  }
}
export function cancellationsOnly(pending) {
  return pending.map(({ id }) => ({ id, remove: true }))
}

export function validErasure(value) {
  if (
    typeof value?.id !== 'string' ||
    !/^[a-f0-9]{32}$/.test(value.id) ||
    typeof value.at !== 'string' ||
    !Number.isFinite(Date.parse(value.at))
  )
    return undefined
  return { id: value.id, at: value.at }
}
export function erasureRequest() {
  return {
    id: [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join(''),
    at: new Date().toISOString(),
  }
}
