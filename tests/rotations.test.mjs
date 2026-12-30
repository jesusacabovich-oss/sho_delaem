import { test } from 'node:test'
import assert from 'node:assert/strict'
import { monthlyLedger } from '../planner/finance.js'
import { countData, validateSnapshot } from '../planner/storage.js'
import {
  dayType,
  neutralBook,
  previewDays,
  validRotation,
  plannedShifts,
  shiftFor,
  changeAbsence,
  monthSchedule,
  paydaysFor,
} from '../planner/rotations.js'

const rule = {
  id: 82,
  cur: 'EUR',
  name: 'Кафе',
  work: 5,
  rest: 2,
  date: '2026-03-30',
  from: '09:00',
  to: '17:00',
  rate: 1100,
}
const createBook = (rotation = rule) => ({ rotations: [rotation], limits: {}, rows: [] })

test('5/2 is anchored to the first shift, not Monday; arbitrary cycles keep phase across years', () => {
  const r = { ...rule, date: '2026-12-30' }
  assert.equal(dayType(r, '2026-12-29'), null)
  assert.equal(dayType(r, '2027-01-03'), 'work')
  assert.equal(dayType(r, '2027-01-04'), 'rest')
  assert.equal(dayType(r, '2027-01-06'), 'work')
  assert.equal(previewDays(r).filter((d) => d.type === 'work').length, 10)
  const three = { ...r, work: 3, rest: 3 }
  assert.equal(dayType(three, '2027-01-02'), 'rest')
  assert.equal(dayType(three, '2027-01-05'), 'work')
  const long = { ...r, date: '2028-02-22', work: 7, rest: 4 }
  assert.equal(dayType(long, '2028-02-29'), 'rest')
  assert.equal(dayType(long, '2028-03-04'), 'work')
  assert.equal(dayType({ ...r, until: '2027-01-02' }, '2027-01-03'), null)
  assert.equal(dayType({ ...r, stop: '2027-01-02' }, '2027-01-02'), null)
})
test('night shift carries over after an inclusive end; pending hours never enter the ledger', () => {
  const night = { ...rule, date: '2026-03-31', from: '22:00', to: '06:00', until: '2026-03-31' }
  const book = createBook(night)
  const before = structuredClone(book)
  assert.deepEqual(
    plannedShifts(book, '2026-03', 'EUR').map((p) => p.minutes),
    [120],
  )
  const april = plannedShifts(book, '2026-04', 'EUR')
  assert.deepEqual(
    april.map((p) => [p.startDate, p.date, p.minutes]),
    [['2026-03-31', '2026-04-01', 360]],
  )
  assert.deepEqual(plannedShifts(book, '2026-04', 'USD'), [])
  assert.deepEqual(before, book)
  assert.equal(monthlyLedger(book, '2026-03', 'EUR', 'work').mins, 0)
  assert.equal(monthlyLedger(book, '2026-04', 'EUR', 'budget').potential, 0)
  book.rows.push({ ...shiftFor(night, night.date, []), id: 5 })
  for (const period of ['2026-03', '2026-04']) assert.equal(plannedShifts(book, period, 'EUR').length, 0)
  assert.equal(monthlyLedger(book, '2026-03', 'EUR', 'work').pay, 2200)
  assert.equal(monthlyLedger(book, '2026-04', 'EUR', 'work').pay, 6600)
  assert.equal(shiftFor(night, night.date, book.rows), null)
})
test('manual records are kept, and a matching shift is never suggested twice', () => {
  const row = { ...rule, id: 93, minutes: 480 }
  assert.equal(shiftFor(rule, rule.date, [row]), null)
  assert.equal(shiftFor(rule, rule.date, [{ ...row, from: undefined, to: undefined }]), null)
  assert.equal(shiftFor(rule, rule.date, [{ ...row, rotationId: 82, to: '16:00' }]), null)
  assert.ok(shiftFor(rule, rule.date, [{ ...row, cur: 'USD' }]))
  assert.equal(shiftFor(rule, '2026-04-04', []), null)
})
test('sync accepts old books, counts schedules and rejects invalid definitions', () => {
  const data = { book: createBook(), tasks: [], cur: 'EUR', lang: 'ru' }
  assert.equal(countData(data), 1)
  validateSnapshot(data)
  for (const patch of [
    { work: 0 },
    { rest: 1.5 },
    { work: 366 },
    { until: '2026-03-28' },
    { from: '25:00' },
    { rate: -1 },
  ]) {
    const bad = { ...rule, ...patch }
    assert.ok(!validRotation(bad))
    assert.throws(() => validateSnapshot({ ...data, book: createBook(bad) }))
  }
  delete data.book.rotations
  validateSnapshot(data)
})

test('one-off time off and legacy entries preserve the cycle and can be reverted per schedule', () => {
  const off = changeAbsence(rule, rule.date, 'off', [])
  assert.equal(changeAbsence(off, '2026-03-31', 'sick', []), null)
  const sick = { ...off, absences: { ...off.absences, '2026-03-31': 'sick' } }
  assert.ok(validRotation(sick))
  const existing = createBook(sick)
  const clean = neutralBook(existing)
  assert.equal(existing.rotations[0].absences['2026-03-31'], 'sick')
  assert.deepEqual(clean, createBook(changeAbsence(off, '2026-03-31', 'off', [])))
  assert.deepEqual(monthSchedule(clean, '2026-03', 'EUR'), monthSchedule(existing, '2026-03', 'EUR'))
  assert.equal(dayType(rule, rule.date), 'work')
  assert.equal(dayType(sick, rule.date), 'off')
  assert.equal(dayType(sick, '2026-03-31'), 'off')
  assert.deepEqual(previewDays(sick).slice(2), previewDays(rule).slice(2))
  const book = createBook(sick)
  book.rotations.push({ ...rule, id: 83, name: 'Другая работа' })
  const result = monthSchedule(book, '2026-03', 'EUR')
  assert.deepEqual(
    result.shifts.map((x) => x.rotationId),
    [83, 83],
  )
  assert.deepEqual(
    result.absences.map((x) => x.type),
    ['off', 'off'],
  )
  assert.deepEqual(monthSchedule(book, '2026-03', 'USD').absences, [])
  const restored = changeAbsence(sick, rule.date, 'work', [])
  assert.equal(dayType(restored, rule.date), 'work')
  assert.equal(dayType(restored, '2026-03-31'), 'off')
  assert.equal(changeAbsence(rule, '2026-04-04', 'off', []), null)
  assert.equal(changeAbsence(rule, '2026-03-29', 'sick', []), null)
  assert.equal(changeAbsence(rule, rule.date, 'invalid', []), null)
})
test('a sick overnight shift disappears on both sides of midnight, with no ledger changes', () => {
  const night = { ...rule, date: '2026-03-31', from: '22:00', to: '06:00', until: '2026-03-31' }
  const shift = { ...shiftFor(night, night.date, []), id: 5 }
  const book = createBook({ ...night, absences: { [night.date]: 'sick' } })
  for (const period of ['2026-03', '2026-04']) assert.equal(plannedShifts(book, period, 'EUR').length, 0)
  assert.equal(monthSchedule(book, '2026-04', 'EUR').absences.length, 0)
  const rows = [{ ...shift, credited: true }]
  assert.equal(changeAbsence(night, night.date, 'off', rows), null)
  assert.equal(changeAbsence(night, night.date, 'off', [{ ...shift, rotationId: undefined }]), null)
  book.rows = rows
  assert.deepEqual(monthSchedule(book, '2026-03', 'EUR').absences, [])
  assert.equal(monthlyLedger(book, '2026-03', 'EUR', 'work').mins, 120)
  assert.equal(monthlyLedger(book, '2026-04', 'EUR', 'budget').income, 6600)
})
test('salary and advance are independent, optional, and never recorded as income', () => {
  const r = {
    ...rule,
    date: '2027-01-01',
    salary: { date: '2027-01-31', frequency: 'monthly' },
    advance: { date: '2027-02-15', frequency: 'once' },
  }
  const book = createBook(r)
  assert.deepEqual(paydaysFor(rule, '2027-01'), [])
  assert.deepEqual(paydaysFor(r, '2026-12'), [])
  assert.deepEqual(
    paydaysFor(r, '2027-02').map((x) => [x.kind, x.due]),
    [
      ['advance', '2027-02-15'],
      ['salary', '2027-02-28'],
    ],
  )
  assert.equal(paydaysFor(r, '2027-03')[0].due, '2027-03-31')
  assert.equal(paydaysFor(r, '2028-02')[0].due, '2028-02-29')
  assert.deepEqual(paydaysFor({ ...r, stop: '2027-02-15' }, '2027-02'), [])
  assert.equal(paydaysFor({ ...r, until: '2027-01-31' }, '2027-02')[0].kind, 'advance')
  assert.equal(monthSchedule(book, '2027-02', 'USD').paydays.length, 0)
  assert.equal(monthlyLedger(book, '2027-02', 'EUR', 'budget').income, 0)
  assert.deepEqual(book.rows, [])
})
test('invalid optional dates, frequencies and absence keys are rejected by sync validation', () => {
  const config = {
    ...rule,
    advance: { date: '2026-04-10', frequency: 'once' },
    absences: { [rule.date]: 'sick' },
  }
  const snapshot = { book: createBook(config), tasks: [], cur: 'EUR', lang: 'ru' }
  validateSnapshot(JSON.parse(JSON.stringify(snapshot)))
  for (const bad of [
    { advance: { date: '2026-02-31', frequency: 'once' } },
    { salary: { date: rule.date, frequency: 'weekly' } },
    { absences: { [rule.date]: 'unknown' } },
    { absences: { '2026-15-01': 'off' } },
    { absences: [] },
  ]) {
    assert.throws(() => validateSnapshot({ ...snapshot, book: createBook({ ...config, ...bad }) }))
  }
})
