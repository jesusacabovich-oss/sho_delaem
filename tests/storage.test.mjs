import { test } from 'node:test'
import assert from 'node:assert/strict'
import { storageKeys, readDevice, saveRevision, validateSnapshot } from '../planner/storage.js'
import { clockText, reminderChange, sameReminder } from '../planner/task-time.js'

test('a task keeps a single start-based reminder when only its end changes', () => {
  const old = {
    id: 7,
    title: 'Meeting',
    note: '',
    date: '2026-03-04',
    time: '17:00',
    done: false,
    remind: 15,
  }
  const task = { ...old, endTime: '20:00' }
  const check = (task) =>
    validateSnapshot({ tasks: [task], book: { rows: [], limits: {} }, lang: 'ru', cur: 'EUR' })
  for (const item of [old, task, { ...task, endTime: '00:30' }]) check(item)
  assert.throws(() => check({ ...task, time: '' }))
  assert.throws(() => check({ ...task, endTime: '24:00' }))
  assert.throws(() => check({ ...task, endTime: old.time }))
  assert.equal(clockText(old.time), '17:00')
  assert.equal(clockText(task.time, task.endTime), '17:00–20:00')
  assert.equal(clockText('23:30', '00:00'), '23:30–00:00 (+1)')
  assert.deepEqual(reminderChange(task), old)
  assert.equal(task.endTime, '20:00')
  assert.ok(sameReminder(old, task))
  assert.ok(sameReminder(task, old))
  for (const patch of [
    { date: '2026-03-05' },
    { time: '16:00' },
    { title: 'other' },
    { remind: 0 },
    { done: true },
  ])
    assert.ok(!sameReminder(old, { ...task, ...patch }))
})

test('existing settings and queues stay separated by Telegram user', () => {
  const store = new Map([
    ['planner.prefs.v3.tg.7', JSON.stringify({ lang: 'uk', cur: 'PLN', light: true, month: '2026-03' })],
    [
      'planner.offline.v2.tg.7',
      JSON.stringify({ pending: [{ id: 2, remove: true }], pendingZone: 'Europe/Kyiv' }),
    ],
    [
      'planner.accounts.v3.tg.7',
      JSON.stringify({ rows: [{ id: 4, date: '2026-03-05', cur: 'USD', amount: -600 }], limits: {} }),
    ],
  ])
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null }
  try {
    const data = readDevice(storageKeys('.tg.7'))
    validateSnapshot(data)
    assert.deepEqual([data.lang, data.cur, data.light, data.month], ['uk', 'PLN', true, '2026-03'])
    assert.equal(data.pending[0].id, 2)
    assert.equal(data.pendingZone, 'Europe/Kyiv')
    assert.equal(data.book.rows.length, 1)
    for (const keys of [storageKeys(), storageKeys('.tg.8')]) {
      const other = readDevice(keys)
      assert.equal(other.pending.length, 0)
      assert.equal(other.book.rows.length, 0)
    }
  } finally {
    delete globalThis.localStorage
  }
})

test('retries are idempotent and stale revisions cannot overwrite a planner', async () => {
  const writes = []
  const firestore = {
    runTransaction(_, run) {
      return run({
        get: () => ({ data: () => writes.at(-1) }),
        set: (_, doc) => writes.push(doc),
      })
    },
  }
  const save = (rev, data) => saveRevision(firestore, null, 'planner', rev, data)
  await save(0, 'first')
  await save(0, 'first')
  await assert.rejects(save(0, 'stale'), /conflict/)
  await assert.rejects(save(1, 'я'.repeat(475001)), /size/)
  await save(1, 'second')
  assert.deepEqual(writes, [
    { rev: 1, payload: 'first' },
    { rev: 2, payload: 'second' },
  ])
})
