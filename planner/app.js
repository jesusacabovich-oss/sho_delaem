import { changeSchedule, schedule, upcomingSeries } from './recurrence.js?v=work2'
import { openSeries, seriesButton } from './series.js?v=budget6'
import { changeAbsence, dayType, shiftFor, validRotation, neutralBook } from './rotations.js?v=rights11'
import {
  downloadCopy,
  saveFile,
  reminderPermission,
  reminderDecision,
  cancellationsOnly,
  erasureRequest,
  validErasure,
} from './rights.js?v=rights11'
import {
  enableHistory,
  disableHistory,
  history as deviceHistory,
  readHistory,
} from './device-copy.js?v=rights11'
import { calendarDays, calendarMonth, moveCalendar } from './calendar.js?v=rights11'
import { openAbsence, openRotation, rotationPanel } from './rotation-form.js?v=rights11'
import { frequencyLabel, scheduleFields, wireSchedule } from './schedule-form.js'
import { calendarShareButton, openPlanShare } from './share.js?v=agenda5'
import { clockText, reminderChange, sameReminder } from './task-time.js'
import {
  read,
  storageKeys,
  readDevice,
  countData,
  validateSnapshot,
  saveRevision,
} from './storage.js?v=rights11'
import { currencySymbol, formatMoney, langs, supportedLanguage, translate } from './i18n.js?v=rights11'
import { clearBalance, clearTasks, clearWork, restoreTasks } from './cleanup.js'
import {
  curr,
  today,
  validDate,
  elapsed,
  wage,
  splitShift,
  setCredit,
  monthlyLedger,
  monthlyPlans,
  combinedBalance,
} from './finance.js'
import { createRateStore } from './rates.js'
import { settingsButton, settingsView, ratesView, welcomeView, privacyView } from './settings.js?v=rights11'
const $ = (i) => document.getElementById(i),
  esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';'),
  tg = window.Telegram?.WebApp
const telegramMode = !!(window.telegramLoginUrl && tg?.initData && tg.initDataUnsafe?.user?.id)
const deviceSuffix = telegramMode ? '.tg.' + tg.initDataUnsafe.user.id : ''
const localKeys = storageKeys(deviceSuffix)
const welcomeKey = 'planner.welcome.v1' + deviceSuffix
const weekKey = 'planner.week.v1' + deviceSuffix
let weekly = read(weekKey, false) === true
function hasLocalPlanner(keys) {
  try {
    return Object.values(keys).some((key) => localStorage.getItem(key) !== null)
  } catch {
    // When storage is unavailable, we cannot reliably identify a first visit.
    return true
  }
}
const guest = (old = false) => {
  const keys = old ? storageKeys() : localKeys
  const data = readDevice(keys)
  data.book = neutralBook(data.book)
  if (!old && !hasLocalPlanner(keys)) {
    data.lang = supportedLanguage(
      read('planner.terms.v1' + deviceSuffix, {})?.lang,
      tg?.initDataUnsafe?.user?.language_code,
      navigator.language,
    )
  }
  return data
}
let { lang, cur, light, month, tasks, pending, lastBatch, pendingZone, book } = guest()
let botConsent, erasure
let page = 'cal',
  taskFilter = '',
  sel = today()
const t = (k) => translate(lang, k)
const taskClock = (x) => esc(clockText(x.time || (x.date ? '09:00' : ''), x.endTime))
const money = (amount, currency = cur) => formatMoney(amount, currency, lang)
function duration(minutes, compact = false) {
  const parts = []
  if (!compact || minutes >= 60) parts.push(Math.floor(minutes / 60) + ' ' + t('h'))
  if (!compact || minutes % 60) parts.push((minutes % 60) + ' ' + t('m'))
  return parts.join(' ')
}
const fmt = (d, opt = { day: 'numeric', month: 'short' }) =>
  d ? new Date(d + 'T12:00').toLocaleDateString(lang, opt) : t('nodate')
function put(k, v) {
  if (active) {
    changeCloud()
    return true
  }
  try {
    localStorage.setItem(k, JSON.stringify(v))
    return true
  } catch {
    alert(t('fail'))
    return false
  }
}
const currentZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
function persist() {
  return put(localKeys.tasks, { tasks, pending, lastBatch, pendingZone })
}
function save(id) {
  pendingZone = currentZone()
  if (botState === 'botFail') botState = ''
  pending = pending.filter((x) => x.id !== id)
  const task = tasks.find((x) => x.id === id)
  if (!botAccount() || botConsent?.enabled || !task)
    pending.push(task ? reminderChange(task) : { id, remove: true })
  lastBatch = lastBatch.filter((x) => x.id !== id)
  persist()
}
const paths = {
  cal: 'M4 5h16v16H4z M8 3v4 M16 3v4 M4 10h16 M8 14h1 M12 14h1 M16 14h1 M8 17h1 M12 17h1',
  tasks: 'M3 6l2 2 4-5M12 6h9M3 15l2 2 4-5M12 15h9',
  work: 'M12 3a9 9 0 1 1-.01 0M12 7v5l4 2',
  budget: 'M3 6h18v14H3zM3 6l14-4v4M21 11h-6v4h6',
  pencil: 'M4 16 16 4a3 3 0 0 1 4 4L8 20l-5 1zM14 6l4 4',
  plus: 'M5 12h14M12 5v14',
}
const icon = (k) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`
const btn = (a, s, cl = 'link') => `<button type="button" class="${cl}" data-a="${a}">${s}</button>`,
  opts = (arr, v, fn = (x) => x) =>
    arr.map((x) => `<option value="${x}" ${x === v ? 'selected' : ''}>${fn(x)}</option>`).join('')
function stat(key, amount) {
  const action = `<button type="button" class="add-tx" data-a="tx:${key}" aria-haspopup="dialog"
    aria-label="${t(key === 'income' ? 'addIncome' : 'addExpense')}">${icon('plus')}</button>`
  return `<section class="stat ${key}"><div class="flex dim">${t(key)}${action}</div><div class="value">${money(amount)}</div></section>`
}
function calendar() {
  // Opening the planner on today must not overwrite the saved accounting period.
  const month = sel.slice(0, 7)
  const now = today()
  const { dates, padding } = calendarDays(sel, weekly)
  const first = dates[0],
    last = dates.at(-1)
  const months = [...new Set([first.slice(0, 7), last.slice(0, 7)])]
  const visible = months.map((key) => calendarMonth(book, key, cur))
  const { ledger, bills, planned, recorded, absences, paydays, receipts, payments } =
    visible[months.indexOf(month)]
  const title =
    months.length === 1
      ? fmt(sel, { month: 'long', year: 'numeric' })
      : fmt(first, { month: 'short', year: first.slice(0, 4) === last.slice(0, 4) ? undefined : 'numeric' }) +
        ' – ' +
        fmt(last, { month: 'short', year: 'numeric' })
  const restDay = book.rotations?.some((r) => r.cur === cur && dayType(r, sel) === 'rest')
  const dayShifts = recorded
    .concat(planned)
    .filter((x) => x.date === sel)
    .sort((a, b) => (a.from || '99:99').localeCompare(b.from || '99:99'))
  const dayAbsences = absences.filter((x) => x.date === sel)
  const dayPaydays = paydays.filter((x) => x.due === sel)
  const dayIncome = receipts.filter((x) => x.due === sel)
  const dayTasks = tasks
    .filter((x) => x.date === sel)
    .sort((a, b) => (a.time || '09:00').localeCompare(b.time || '09:00'))
  const dayBills = payments.filter((x) => x.due === sel)
  const pins = (key, field = 'date') => new Set(visible.flatMap((m) => m[key].map((x) => x[field])))
  const away = pins('absences')
  const categories = [
    ['blue', 'tasks', new Set(tasks.map((x) => x.date))],
    // Both shift states can occur on one date, but share a single legend entry.
    ['shift-pin planned-pin', 'plannedShift', pins('planned'), null],
    ['shift-pin', 'recordedShift', pins('recorded'), 'shifts'],
    ['outflow', 'payments', pins('payments', 'due')],
    ['inflow', 'income', new Set([...pins('receipts', 'due'), ...pins('paydays', 'due')])],
  ]
  if (dates.some((day) => away.has(day))) categories.push(['absence-pin', 'absences', away])
  const marker = (k) => '<i class="pin ' + k + '"></i>'
  const legend = categories
    .map(([color, key, , caption = key]) => (caption ? `<small>${marker(color)}${t(caption)}</small>` : ''))
    .join('')
  let cells =
    Array.from(
      { length: 7 },
      (_, i) =>
        '<small>' + new Date(2024, 0, i + 1).toLocaleDateString(lang, { weekday: 'short' }) + '</small>',
    ).join('') + '<i></i>'.repeat(padding)
  for (const dt of dates) {
    const j = Number(dt.slice(-2))
    const events = categories.filter(([, , dates]) => dates.has(dt))
    const label = [fmt(dt), ...events.map(([, key]) => t(key))].join(', ')
    cells += `<button data-a="day:${dt}" class="${dt === sel ? 'pick' : ''} ${dt === now ? 'now' : ''}" aria-pressed="${dt === sel}" aria-label="${label}">${j}<span class="pins">${events.map(([color]) => marker(color)).join('')}</span></button>`
  }
  const toggle = taskFilter ? icon('cal') + t('backToDay') : icon('tasks') + t('allTasks')
  const content = taskFilter
    ? taskView()
    : selectedDay({ dayTasks, dayShifts, dayAbsences, dayPaydays, dayIncome, dayBills, restDay })
  return `${monthSummary(ledger, bills, month)}
 <div class="cols agenda"><section>
 <div class="flex calendar-period">
   <button aria-label="${t(weekly ? 'prevWeek' : 'prev')}" data-a="prev">‹</button>
   <h2><button class="calendar-mode" type="button" data-a="calendar-mode" aria-controls="calendar-days" aria-expanded="${!weekly}">
     ${title}<span>${t(weekly ? 'expandMonth' : 'collapseWeek')}<svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m4 6 4 4 4-4"/></svg></span>
   </button></h2>
   <button aria-label="${t(weekly ? 'nextWeek' : 'next')}" data-a="next">›</button>
 </div>
 <div id="calendar-days" class="grid">${cells}</div>
 <div class="flex wrap legend">${legend}</div>
 <div class="calendar-actions">
   <button type="button" class="calendar-share" data-a="task-list" aria-controls="calendar-content">${toggle}</button>
   ${calendarShareButton(t)}
 </div></section>
 <section id="calendar-content" class="${taskFilter ? 'task-list' : 'day-agenda'}">${content}</section></div>`
}

function selectedDay({ dayTasks, dayShifts, dayAbsences, dayPaydays, dayIncome, dayBills, restDay }) {
  const taskRows = dayTasks.map(
    (x) =>
      `<div class="row"><button aria-label="${t('done')}" aria-pressed="${x.done}" class="check ${x.done ? 'yes' : ''}" data-a="toggle:${x.id}">${x.done ? '✓' : ''}</button><button class="grow" data-a="edit:${x.id}">${x.done ? '<s>' + esc(x.title) + '</s>' : esc(x.title)}<small>${esc(x.note)}</small></button><b class="task-clock">${taskClock(x)}</b></div>`,
  )
  const shiftRows = dayShifts.map((x) => {
    const hours = x.from && x.to ? esc(x.from) + '–' + esc(x.to) + ' · ' : ''
    if (x.planned)
      return `<div class="row calendar-shift planned-shift"><div class="grow">${esc(x.name)}<small>${hours}${duration(x.minutes, true)}</small><small>${t('byRotation')}</small></div><div class="shift-actions">${btn('record-shift:' + x.rotationId + ':' + x.startDate, t('recordShift'))}${btn('absence:' + x.rotationId + ':' + x.startDate, t('absenceTitle'))}</div></div>`
    return `<div class="row calendar-shift"><div class="grow">${esc(x.name)}<small>${hours}${duration(x.minutes, true)}</small></div><b>${x.credited ? '✓ ' + t('credited') : money(wage(x))}</b></div>`
  })
  const absenceRows = dayAbsences.map(
    (x) =>
      `<div class="row calendar-absence"><div class="grow">${t(x.type)}<small>${esc(x.name)}</small></div>${btn('absence:' + x.rotationId + ':' + x.date, t('editRotation'))}</div>`,
  )
  const paydayRows = dayPaydays.map(
    (x) =>
      `<div class="row calendar-payday"><div class="grow">${t(x.kind)}<small>${esc(x.name)} · ${t('byRotation')}</small></div></div>`,
  )
  const incomeRows = dayIncome.map(
    (x) =>
      `<div class="row wrap"><div class="grow">${esc(x.name)}<small>${t(x.paid ? 'received' : 'expected')}${x.repeat ? ' · ' + frequencyLabel(x, t) : ''}</small></div><b style="color:var(--green)">+ ${money(x.amount)}</b>${x.paid ? '' : btn('receive:' + x.id + ':' + x.due, t('receive'))}</div>`,
  )
  const billRows = dayBills.map(
    (x) =>
      `<div class="row wrap"><div class="grow" style="min-width:100px">${esc(x.name)}<small>${x.paid ? '✓ ' + t('paid') : t('reserve')}${x.repeat ? ' · ' + frequencyLabel(x, t) : ''}</small></div><b style="color:var(--red)">− ${money(x.amount)}</b>${x.paid ? '' : btn('settle:' + x.id + ':' + x.due, t('mark'))}</div>`,
  )
  const groups = [
    { key: 'tasks', actions: ['new'], rows: taskRows, progress: taskProgress(dayTasks) },
    { key: 'shifts', actions: ['rotation', 'shift'], rows: [...shiftRows, ...absenceRows] },
    { key: 'income', actions: ['regular'], rows: [...paydayRows, ...incomeRows] },
    { key: 'payments', actions: ['bill'], rows: billRows },
  ]
  const dayOff = restDay && !dayShifts.length && !dayAbsences.length
  return dayAgenda(groups, dayOff)
}

function taskProgress(day) {
  if (!day.length) return ''
  const done = day.filter((x) => x.done).length
  const toggle =
    day.length > 1
      ? `<button type="button" class="link" data-a="fold" aria-expanded="${!folded}">${t(folded ? 'expand' : 'collapse')} ${folded ? '▾' : '▴'}</button>`
      : ''
  return `<div class="flex day-progress"><small>${t('done')} · ${done} / ${day.length}</small>${toggle}</div>
    <div class="track"><div style="width:${(100 * done) / day.length}%"></div></div>`
}

function dayAgenda(groups, dayOff) {
  const title = `<h2>${fmt(sel, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>`
  const sections = []
  const options = []
  for (const { key, actions, rows, progress = '' } of groups) {
    // When the header is hidden its actions move to the date menu.
    if (!rows.length) {
      for (const action of actions) {
        options.push(btn(action, t(action === 'rotation' ? 'createRotation' : action)))
      }
      continue
    }
    const shortcuts = actions.map((action) =>
      btn(action, action === 'rotation' ? t('cycle') : '＋ ' + t(action)),
    )
    sections.push(
      `<div class="flex group" data-group="${key}"><b>${t(key)}</b>${shortcuts.join('')}</div>`,
      progress,
    )
    if (key !== 'tasks' || !folded || rows.length === 1) sections.push(rows.join(''))
  }
  const header = options.length
    ? `<details class="day-add">
         <summary class="flex">${title}<span aria-label="${t('addEntry')}" role="img">${icon('plus')}</span></summary>
         <div class="day-options">${options.join('')}</div>
       </details>`
    : title
  return header + (dayOff ? `<small class="day-off">${t('dayOff')}</small>` : '') + sections.join('')
}
let folded = false
let summaryOpen = false
function taskView() {
  const now = today()
  const list = tasks
    .filter((x) => (taskFilter === 'today' ? x.date === now : taskFilter === 'done' ? x.done : true))
    .sort(
      (a, b) =>
        Number(a.done) - Number(b.done) ||
        ((a.date || 'z') + (a.time || '09:00')).localeCompare((b.date || 'z') + (b.time || '09:00')),
    )
  return `<div class="flex wrap"><h2>${t('tasks')}</h2>${btn('new', '＋ ' + t('new'))}</div>
 <div class="tabs">${['all', 'today', 'done'].map((k) => btn('filter:' + k, t(k), taskFilter === k ? 'active' : '')).join('')}</div>
 ${
   list
     .map(
       (x) => `<div class="row">
   <button aria-label="${t('done')}" aria-pressed="${x.done}" class="check ${x.done ? 'yes' : ''}" data-a="toggle:${x.id}">${x.done ? '✓' : ''}</button>
   <button class="grow" data-a="edit:${x.id}">${x.done ? '<s class="dim">' + esc(x.title) + '</s>' : esc(x.title)}<small>${esc(x.note)}</small><small class="task-clock">${fmt(x.date)} ${taskClock(x)}</small></button>
   <button type="button" class="remove" aria-label="${t('deleteTask')} · ${esc(x.title)}" data-a="delete:${x.id}">×</button>
 </div>`,
     )
     .join('') || '<div class="empty">' + t('empty') + '</div>'
 }
 ${!window.telegramLoginUrl && lastBatch.length ? btn('retry', t('retry')) : ''}`
}
function nextId() {
  let n = Date.now()
  const ids = new Set(
    [...tasks, ...pending, ...lastBatch, ...book.rows, ...(book.plans || []), ...(book.rotations || [])].map(
      (x) => x.id,
    ),
  )
  while (ids.has(n)) n++
  return n
}
function plans(incoming = false) {
  return monthlyPlans(book, page === 'cal' ? sel.slice(0, 7) : month, cur, incoming)
}
function planRows(items, incoming) {
  function row(x) {
    const key = x.id + ':' + x.due
    const action = x.paid
      ? '<span>✓ ' + t(incoming ? 'received' : 'paid') + '</span>'
      : btn((incoming ? 'receive:' : 'settle:') + key, t(incoming ? 'receive' : 'mark'))
    return `<div class="row wrap plan-row">
      <div class="grow">${esc(x.name)}<small>${fmt(x.due)}</small></div>
      <b style="color:var(--${incoming ? 'green' : 'red'})">${incoming ? '+' : '−'} ${money(x.amount)}</b>
      <button type="button" class="plan-period" aria-haspopup="dialog" data-a="frequency:${key}" aria-label="${t('editFrequency')} · ${esc(x.name)} · ${fmt(x.due)}">${frequencyLabel(x, t)} ${icon('pencil')}</button>
      <div class="flex wrap plan-actions">${action}${btn('stop:' + key, t(x.repeat ? 'stop' : 'erase'), 'dim')}</div>
    </div>`
  }
  const visible = items.slice(0, 5).map(row).join('')
  if (items.length <= 5) return visible
  const id = 'more-' + (incoming ? 'income' : 'bills') + '-' + month + cur
  return (
    visible +
    `<details id="${id}" ${$(id)?.open ? 'open' : ''}><summary>${t('moreDates')} · ${items.length - 5}</summary>${items.slice(5).map(row).join('')}</details>`
  )
}
function outstanding(items) {
  return items.reduce((n, x) => n + (x.paid ? 0 : x.amount), 0)
}

function planView({ kind, items, due }) {
  const incoming = kind === 'regular'
  const label = t(incoming ? 'planIncome' : 'planBill')
  const repeats = seriesButton(t, kind)
  if (!items.length) {
    return `<div class="flex plan-shortcut">
      ${btn(kind, icon('plus') + label, 'link plan-add')}${repeats}
    </div>`
  }
  return `<section class="planned-group" data-plan="${kind}">
    <div class="flex"><h2>${t(incoming ? 'plannedIncome' : 'planned')}</h2>
      <button class="add-tx" type="button" data-a="${kind}" aria-label="${label}" aria-haspopup="dialog">${icon('plus')}</button>
    </div>
    <div class="flex wrap"><small>${t(incoming ? 'expected' : 'reserve')} · ${money(due)}</small>${repeats}</div>
    ${planRows(items, incoming)}
  </section>`
}
function editFrequency(id, date) {
  const plan = book.plans?.find((p) => p.id === id && p.cur === cur)
  if (!plan) return
  const item = plans(plan.kind === 'regular').find((p) => p.id === id && p.due === date)
  if (!item) return
  const current = schedule(item)
  const longDate = (d) => fmt(d, { day: 'numeric', month: 'long', year: 'numeric' })
  const stop = item.next?.length === 7 ? item.next + '-01' : item.next
  $('modal').innerHTML = `<form id="entry">
    <h2>${t('editFrequency')}</h2>
    <p class="schedule-name">${esc(plan.name)} · ${money(plan.amount)}</p>
    <small>${t('applyFrom')} ${longDate(date)}</small>
    ${stop ? '<small>' + t('applyUntil') + ' · ' + longDate(stop) + '</small>' : ''}
    <input type="hidden" name="date" value="${date}">
    ${scheduleFields(current, t)}
    <small class="schedule-hint">${t('changeHint')}</small>
    <div class="flex">${btn('close', t('cancel'))}<button class="primary">${t('save')}</button></div></form>`
  const editor = $('entry')
  wireSchedule(editor, t, fmt, stop)
  editor.onsubmit = (e) => {
    e.preventDefault()
    const config = schedule(Object.fromEntries(new FormData(editor)))
    if (!config) return alert(t('error'))
    if (JSON.stringify(config) !== JSON.stringify(current)) {
      changeSchedule(plan, date, config)
      put(localKeys.book, book)
    }
    $('modal').close()
    render()
  }
  $('modal').showModal()
}
// Commit a new book and the selected date in one cloud revision. In local
// mode keep the current view intact if the browser cannot store the record.
function saveBook(next, anchor) {
  if (!active && !put(localKeys.book, next)) return false
  book = next
  if (anchor) {
    sel = anchor
    month = sel.slice(0, 7)
  }
  if (active) changeCloud()
  else if (anchor) savePreferences()
  return true
}
function stopPlan(plan, date) {
  if (!plan || !validDate(date) || (plan.stop && plan.stop <= date)) return false
  return saveBook({ ...book, plans: book.plans.map((p) => (p === plan ? { ...p, stop: date } : p)) })
}
function manageSeries(kind) {
  const dialog = $('modal')
  const list = () => upcomingSeries(book, today())
  function stop({ plan, due }) {
    // Do not approve a different cutoff after midnight or a remote change.
    if (state === 'conflict' || delayed?.rev > rev || !list().some((x) => x.plan === plan && x.due === due)) {
      dialog.close()
      alert(t('seriesRefresh'))
      return false
    }
    if (!stopPlan(plan, due)) return false
    render()
    return true
  }
  openSeries({ dialog, t, esc, money, fmt, list, stop, backButton, kind })
}
function actions(a, id, vDate) {
  if (a === 'credit')
    for (const x of monthlyLedger(book, month, cur, page).rows)
      if (x.minutes && !x.credited && wage(x) > 0) setCredit(x, true)
  if (a === 'settle' || a === 'receive') {
    const x = plans(a === 'receive').find((z) => z.id === id && z.due === vDate)
    if (x && !x.paid)
      book.rows.unshift({
        cur,
        name: x.name,
        id: nextId(),
        date: x.due,
        plan: id,
        amount: a === 'receive' ? x.amount : -x.amount,
      })
  }
  if (a === 'stop') {
    const x = book.plans?.find((z) => z.id === id && z.cur === cur)
    if (!x || !validDate(vDate) || (x.stop && x.stop <= vDate)) return
    const from = fmt(vDate, { day: 'numeric', month: 'long', year: 'numeric' })
    if (!confirm(t('stopQ').replace('{0}', from))) return
    return stopPlan(x, vDate)
  }
  if (a === 'undo' && confirm(t('undo')))
    setCredit(
      monthlyLedger(book, month, cur, page).rows.find((z) => z.id === id && z.date === vDate),
      false,
    )
  if (a === 'remove') {
    const row = book.rows.find((z) => z.id === id)
    const prompt = splitShift(row).length > 1 ? 'removeBoth' : row.credited ? 'removePaid' : 'del'
    if (confirm(t(prompt))) book.rows = book.rows.filter((z) => z.id !== id)
  }
  put(localKeys.book, book)
}
// Native month pickers use the device locale even when the planner language changes.
function monthButton(period) {
  const label = fmt(period + '-01', { month: 'long', year: 'numeric' })
  return `<button type="button" id="month" data-a="month" value="${period}" aria-haspopup="dialog"
    aria-label="${t('month')} · ${label}"><span>${label}</span>${icon('cal')}</button>`
}

function openMonth(period) {
  const dialog = $('modal')
  const [year, selected] = period.split('-')
  const months = Array.from({ length: 12 }, (_, i) => {
    const number = String(i + 1).padStart(2, '0')
    return `<button type="button" data-month="${number}" aria-pressed="${number === selected}"
      ${number === selected ? 'autofocus' : ''}>${fmt(year + '-' + number + '-01', { month: 'long' })}</button>`
  })
  dialog.setAttribute('aria-label', t('month'))
  dialog.innerHTML = `<div class="month-picker">
    <div class="flex">
      <button type="button" aria-label="${t('prevYear')}" data-step="-1">‹</button>
      <input id="month-year" type="number" inputmode="numeric" min="1000" max="9999" required aria-label="${t('year')}" value="${year}">
      <button type="button" aria-label="${t('nextYear')}" data-step="1">›</button>
    </div>
    <div class="month-options">${months.join('')}</div>
    <div class="flex wrap">${btn('close', t('cancel'))}<button type="button" class="link" data-month="now">${t('currentMonth')}</button></div>
  </div>`
  const field = $('month-year')
  const picker = dialog.firstElementChild
  const close = () => dialog.close()
  function updateYear() {
    for (const button of picker.querySelectorAll('[aria-pressed]'))
      button.setAttribute('aria-pressed', String(field.value === year && button.dataset.month === selected))
  }
  field.oninput = updateYear
  picker.onclick = (event) => {
    const button = event.target.closest('button')
    if (!button) return
    const { step, month: choice } = button.dataset
    if (step) {
      field.stepUp(Number(step))
      return updateYear()
    }
    if (!choice || (choice !== 'now' && !field.reportValidity())) return
    const next = choice === 'now' ? today().slice(0, 7) : String(field.valueAsNumber) + '-' + choice
    close()
    if (next !== period) selectMonth(next)
  }
  dialog.addEventListener(
    'close',
    () => {
      backButton?.offClick(close)
      backButton?.hide()
      dialog.removeAttribute('aria-label')
      picker.remove()
      $('month')?.focus({ preventScroll: true })
    },
    { once: true },
  )
  dialog.showModal()
  backButton?.onClick(close)
  backButton?.show()
}

function monthSummary({ mins, potential, income, spent }, bills, period) {
  if (!summaryOpen) return '<section id="month-summary" hidden></section>'
  const remaining = income - spent - outstanding(bills)
  const metric = (key, value, dest) =>
    `<button class="metric" data-a="report:${dest}"><small>${t(key)}</small><b>${value}</b></button>`
  return `<section id="month-summary">
    <div class="flex wrap"><h2>${t('monthSummary')}</h2>${monthButton(period)}</div>
    ${metric('workedHours', duration(mins), 'work')}
    ${metric('potential', money(potential), 'work')}
    ${metric('available', money(remaining), 'budget')}
  </section>`
}
function financeView(ledger) {
  const { rows, mins, pay, periods } = ledger
  const work = page === 'work'
  const history =
    (rows
      .filter((x) => (work ? x.minutes : !x.minutes || x.credited))
      .map(
        (x) =>
          `<div class="row"><div class="grow">${esc(x.name)}<small>${fmt(x.date)} ${work ? '· ' + money(x.rate) + ' / ' + t('h') + (x.from ? ' · ' + esc(x.from) + '–' + esc(x.to) + (x.from >= x.to ? ' (+1)' : '') : '') : ''} ${x.credited ? ' · ' + t('credited') : ''}</small></div><b style="color:${work ? 'inherit' : x.credited || x.amount > 0 ? 'var(--green)' : 'var(--red)'}">${work ? duration(x.minutes) : money(x.credited ? wage(x) : x.amount)}${work ? '<small>' + money(wage(x)) + '</small>' : ''}</b>${btn((!work && x.credited ? 'undo:' : 'remove:') + x.id + ':' + x.date, '×', 'remove')}</div>`,
      )
      .join('') || '<div class="empty">' + t('empty') + '</div>') + jumpView(periods)
  if (work) {
    const hours = `<section><div class="flex"><h2>${t('workedHours')}</h2>${icon('work')}</div><div class="value">${duration(mins)}</div><small>${t('pay')} · ${money(pay)}</small>${btn('shift', '＋ ' + t('shift'), 'primary full')}</section>`
    const rotations = rotationPanel({ book, month, cur, t, fmt, btn, esc, duration })
    return `<div class="cols work-layout"><div class="stack">${hours}${rotations}</div>
       <section class="work-history"><h2>${t('history')}</h2>${history}</section></div>`
  }
  return budgetView(ledger, history)
}

function budgetDisclosure(id, title, content) {
  // Restore the open state only within this month and currency, without storing preferences.
  const current = $(id)
  const period = month + cur
  const open = current?.open && current.dataset.period === period
  return `<details class="budget-fold" id="${id}" data-period="${period}" ${open ? 'open' : ''}>
    <summary>${t(title)}</summary>${content}
  </details>`
}

function budgetView({ income, spent, potential, limit, amounts }, history) {
  const balance = money(income - spent)
  const incoming = plans(true)
  const bills = plans()
  const reserve = outstanding(bills)
  const groups = [
    { kind: 'regular', items: incoming, due: outstanding(incoming) },
    { kind: 'bill', items: bills, due: reserve },
  ]
  const shortcuts = groups
    .filter((group) => !group.items.length)
    .map(planView)
    .join('')
  const sections = groups
    .filter((group) => group.items.length)
    .map(planView)
    .join('')
  const limitRow =
    limit == null
      ? ''
      : `<div class="budget-limit">
    <div class="flex wrap"><div><small>${t('limit')}</small><b>${money(limit)}</b></div>
      ${btn('limit', t('editLimit'))}
    </div>
    <div class="track"><div style="width:${Math.min(100, (spent / (limit || 1)) * 100)}%;background:${spent > limit ? '#ff756a' : 'var(--green)'}"></div></div>
  </div>`
  const credit =
    potential > 0
      ? `<div class="flex wrap budget-credit">
    <div><small>${t('potential')}</small><b>${money(potential)}</b></div>
    ${btn('credit', '＋ ' + t('credit'), '')}
  </div>`
      : ''
  const currencies = amounts.some((x) => x.code !== cur)
    ? budgetDisclosure('budget-currencies', 'allBalance', '<div id="combined" aria-live="polite"></div>')
    : ''
  return `<div class="stack budget-view">
    <section class="budget-summary">
      <div class="stat balance">
        <div class="flex wrap dim"><span>${t('balance')} · ${currencySymbol(cur)}</span>${limit == null ? btn('limit', t('set')) : ''}</div>
        <div class="value" style="--chars:${balance.length}">${balance}</div>
      </div>
      <div class="stats">${stat('income', income)}${stat('expense', spent)}</div>
      <div class="flex wrap budget-available"><span>${t('available')}</span><b>${money(income - spent - reserve)}</b></div>
      ${limitRow}${credit}
    </section>
    ${shortcuts ? '<section class="plan-shortcuts">' + shortcuts + '</section>' : ''}
    ${sections ? '<div class="budget-plans">' + sections + '</div>' : ''}
    <section class="budget-details">${currencies}${budgetDisclosure('budget-history', 'history', history)}</section>
  </div>`
}

const rates = createRateStore(refreshRateViews)
let balances = []
function refreshRateViews() {
  const el = $('combined')
  if (el && !el.hidden) {
    const total = combinedBalance(balances, cur, rates.quotes)
    const missing = rates.status || total === null
    const details = balances.map((x) => money(x.value, x.code)).join(' · ')
    el.innerHTML = `<h2>${missing ? '—' : '≈ ' + money(total)}</h2><small>${details}</small>
   ${missing ? '<small>' + t(rates.status || 'ratesMissing') + '</small>' : ''}`
  }
  if ($('settings').open) {
    $('quotes').innerHTML = ratesView(rates, lang, t, new Set(book.rows.map((x) => x.cur)))
    $('settings').querySelector('[data-a="rates"]').disabled = rates.status === 'ratesWait'
  }
}

function pageView() {
  if (page === 'cal') return calendar()
  const ledger = monthlyLedger(book, month, cur, page)
  balances = ledger.amounts
  return financeView(ledger)
}

function render() {
  document.documentElement.lang = lang
  document.title = t('planner')
  document.body.classList.toggle('light', light)
  $('side').innerHTML =
    '<h2>' +
    t('planner') +
    '.</h2><nav>' +
    ['cal', 'work', 'budget']
      .map((k) => btn('nav:' + k, icon(k) + t(k), page === k ? 'active' : ''))
      .join('') +
    '</nav>'
  let period = ''
  if (page === 'cal')
    period = `<button type="button" class="summary-toggle" data-a="summary" aria-controls="month-summary" aria-expanded="${summaryOpen}">${t('summary')}<svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m4 6 4 4 4-4"/></svg></button>`
  if (page === 'work' || page === 'budget') period = monthButton(month)
  $('app').innerHTML = `<header><h1>${t(page)}</h1>
   <div class="flex tools">${period}${settingsButton(t)}</div>
  </header>
  <div id="sync-warning" role="status"></div>
  ${pageView()}`
  if ($('settings').open) renderSettings()
  drawStatus()
  if (page === 'budget' && $('combined')) {
    rates.load()
    refreshRateViews()
  }
}

function renderSettings() {
  const dialog = $('settings')
  const focused = dialog.contains(document.activeElement) ? document.activeElement.id : ''
  dialog.innerHTML = settingsView({ lang, cur, light, t })
  if (focused) $(focused)?.focus({ preventScroll: true })
  if (dialog.open) refreshRateViews()
}

const backButton = tg?.isVersionAtLeast?.('6.1') ? tg.BackButton : null
function openHelp(dialog, html, returnTo) {
  dialog.innerHTML = html
  dialog.returnValue = ''
  dialog.showModal()
  dialog.scrollTop = 0
  const dismiss = () => dialog.close()
  if (returnTo) backButton?.offClick(closeSettings)
  backButton?.onClick(dismiss)
  backButton?.show()
  dialog.addEventListener(
    'close',
    () => {
      backButton?.offClick(dismiss)
      if ($('settings').open) {
        backButton?.onClick(closeSettings)
        $(returnTo)?.focus({ preventScroll: true })
      } else backButton?.hide()
      if (!returnTo && dialog.returnValue === 'task') form('new')
      dialog.replaceChildren()
    },
    { once: true },
  )
}
function openWelcome(replay) {
  openHelp($('welcome'), welcomeView(t, icon, replay), replay ? 'open-intro' : null)
  // Keep the tour out of synced planner data, even when a cloud account is active.
  try {
    localStorage.setItem(welcomeKey, 'true')
  } catch {}
}
function offerWelcome() {
  if (read(welcomeKey, false) || hasLocalPlanner(localKeys) || countData(snapshot())) return
  if (telegramMode && hasLocalPlanner(storageKeys())) return
  if (page === 'cal' && !document.querySelector('dialog[open]')) openWelcome(false)
}

let clearing = false
function closeSettings() {
  if (!clearing) $('settings').close()
}
$('settings').addEventListener('cancel', (event) => {
  if (clearing) event.preventDefault()
})
function openSettings() {
  renderSettings()
  $('settings').showModal()
  backButton?.onClick(closeSettings)
  backButton?.show()
  $('settings').scrollTop = 0
  drawStatus()
  rates.load()
  refreshRateViews()
}
$('settings').addEventListener('close', () => {
  backButton?.offClick(closeSettings)
  backButton?.hide()
  $('settings').replaceChildren()
  $('open-settings')?.focus({ preventScroll: true })
})

$('settings').addEventListener('click', (event) => {
  if (event.target.matches('input[readonly]')) event.target.select()
  const action = event.target.closest('[data-clear]')
  if (action) previewCleanup(action)
})

function previewCleanup(action) {
  const kind = action.dataset.clear
  const period = page === 'cal' ? sel.slice(0, 7) : month
  const before = snapshot()
  const session = ticket
  const cloud = active
  const panel = $('cleanup')
  const menu = Array.from(panel.childNodes)
  let count, summary, info, change
  if (kind === 'balance') {
    const result = clearBalance(book, period, cur)
    count = result.count
    change = { book: result.book }
    summary =
      fmt(period + '-01', { month: 'long', year: 'numeric' }) +
      ' · ' +
      currencySymbol(cur) +
      ' / ' +
      t('clearEntries') +
      ' · ' +
      count
    info = t('clearBalanceInfo')
  } else if (kind === 'tasks') {
    count = tasks.length
    change = clearTasks(before)
    summary = t('tasks') + ' · ' + count
    info = t('clearTasksInfo')
  } else if (kind === 'work') {
    const result = clearWork(book, nextId())
    count = result.count
    change = { book: result.book }
    summary = t('shifts') + ' · ' + result.shifts + ' / ' + t('clearSchedules') + ' · ' + result.schedules
    info = t('clearWorkInfo')
  } else return
  $('cleanup-status').hidden = true
  panel.innerHTML = `<h2>${t('clear_' + kind)}?</h2>
    <p class="cleanup-scope">${summary}</p>
    <p>${count ? info : t('empty')}</p>
    ${count ? '<small>' + t(cloud ? 'clearCloud' : 'clearLocal') + '</small>' : ''}
    <div class="flex wrap series-controls">
      <button type="button" id="cleanup-cancel">${t(count ? 'cancel' : 'seriesBack')}</button>
      ${count ? '<button type="button" id="cleanup-confirm">' + t('clearConfirm') + '</button>' : ''}
    </div><small role="alert"></small>`
  const cancel = $('cleanup-cancel')
  cancel.onclick = () => {
    panel.replaceChildren(...menu)
    $('cleanup-status').hidden = false
    action.focus({ preventScroll: true })
  }
  cancel.focus({ preventScroll: true })
  panel.scrollIntoView({ block: 'nearest' })
  if (!count) return

  // The undo button and its snapshot live only in this settings view.
  async function apply(undo) {
    const button = $(undo ? 'cleanup-undo' : 'cleanup-confirm')
    const error = button.closest(undo ? '#cleanup-status' : '#cleanup').querySelector('[role=alert]')
    if (session !== ticket || active !== cloud) {
      error.textContent = t('seriesRefresh')
      return
    }
    if (
      busy ||
      dirty ||
      clearing ||
      delayed?.rev > rev ||
      (cloud && state !== 'online') ||
      botState === 'botBusy'
    ) {
      error.textContent = t('clearWait')
      return
    }
    const patch = !undo ? change : kind === 'tasks' ? restoreTasks(before, snapshot()) : { book: before.book }
    if (kind === 'tasks') patch.pendingZone = before.pendingZone || currentZone()
    clearing = true
    $('settings').inert = true
    button.textContent = t('saving')
    try {
      await commitCleanup(patch)
      if (session !== ticket || !button.isConnected) return
      render()
      const status = $('cleanup-status')
      status.innerHTML = `<div class="flex wrap"><span>${t(undo ? 'restored' : 'cleared')}</span>
        ${undo ? '' : '<button type="button" class="link" id="cleanup-undo">' + t('clearUndo') + '</button>'}
        </div>${undo ? '' : '<small>' + t('clearUndoHint') + '</small>'}<small role="alert"></small>`
      if (!undo) $('cleanup-undo').onclick = () => apply(true)
      status.scrollIntoView({ block: 'nearest' })
    } catch (e) {
      button.textContent = t(undo ? 'clearUndo' : 'clearConfirm')
      error.textContent = t(e.message === 'conflict' ? 'seriesRefresh' : 'fail')
      error.scrollIntoView({ block: 'nearest' })
    } finally {
      clearing = false
      $('settings').inert = false
    }
  }
  $('cleanup-confirm').onclick = () => apply(false)
}

// Commit a cleanup before replacing any live data. A stale revision must never
// erase new entries made on another device while the confirmation was open.
async function commitCleanup(patch) {
  const next = { ...snapshot(), ...patch }
  if (botAccount() && !next.botConsent?.enabled && patch.pending) {
    next.pending = cancellationsOnly(next.pending)
  }
  validateSnapshot(next)
  if (!active) {
    const local = guest()
    const keys = patch.book ? ['book'] : ['tasks', 'pending', 'lastBatch']
    if (keys.some((key) => JSON.stringify(local[key]) !== JSON.stringify(snapshot()[key])))
      throw Error('conflict')
    const key = patch.book ? localKeys.book : localKeys.tasks
    localStorage.setItem(key, JSON.stringify(patch.book || patch))
    loadView(next)
    return
  }
  const session = ticket
  busy = true
  syncState('saving')
  try {
    await saveRevision(F, db, ref, rev, JSON.stringify(next))
    if (session !== ticket) return
    rev++
    loadView(next)
    state = 'online'
  } catch (e) {
    if (session === ticket) state = e.message === 'conflict' ? 'conflict' : 'issue'
    throw e
  } finally {
    if (session === ticket) {
      busy = false
      if (delayed) {
        const d = delayed
        delayed = null
        accept(d)
      }
      drawStatus()
    }
  }
}

function savePreferences() {
  put(localKeys.preferences, { lang, cur, light, month })
}

function shiftPresets(rows, currency) {
  const seen = new Set()
  return rows
    .filter((r) => r.cur === currency && r.minutes > 0 && typeof r.name === 'string' && r.name.trim())
    .slice()
    .sort((a, b) => b.id - a.id)
    .filter((r) => {
      const key = r.name.trim().toLowerCase()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
}
function fillShift(f, r) {
  f.project.value = r.name
  f.rate.value = r.rate / 100
  const timed = !!(r.from && r.to)
  f.mode.value = timed ? 'interval' : 'manual'
  f.from.value = timed ? r.from : ''
  f.to.value = timed ? r.to : ''
  f.hours.value = Math.floor(r.minutes / 60)
  f.min.value = r.minutes % 60
}
function rotationReady() {
  if (state !== 'conflict' && !(delayed?.rev > rev)) return true
  $('modal').close()
  alert(t('seriesRefresh'))
  return false
}
function rotationAction(action, id, date) {
  const rotations = book.rotations || []
  const current = rotations.find((r) => r.id === id && r.cur === cur)
  if (Number.isSafeInteger(id) && !current) return
  if (action === 'absence') {
    if (!current || !validDate(date)) return
    return openAbsence({
      dialog: $('modal'),
      rule: current,
      date,
      rows: book.rows,
      t,
      esc,
      backButton,
      save(day, type) {
        if (!rotationReady()) return false
        const change = changeAbsence(current, day, type, book.rows)
        if (!change) return false
        const updated = rotations.map((r) => (r === current ? change : r))
        if (!saveBook({ ...book, rotations: updated }, day)) return false
        render()
        return true
      },
    })
  }
  if (action === 'record-shift') {
    if (!current) return
    const planned = shiftFor(current, date, book.rows)
    if (planned) form('shift', undefined, undefined, planned)
    return
  }
  if (action === 'stop-rotation') {
    if (!current || !rotationReady() || !confirm(t('stopRotationQ').replace('{0}', current.name))) return
    const updated = rotations.map((r) => (r === current ? { ...r, stop: today() } : r))
    if (saveBook({ ...book, rotations: updated })) render()
    return
  }
  const rule = current || {
    id: nextId(),
    cur,
    name: '',
    date: page === 'cal' ? sel : month === today().slice(0, 7) ? today() : month + '-01',
    work: 5,
    rest: 2,
    from: '09:00',
    to: '17:00',
    rate: 0,
  }
  if (!validRotation({ ...rule, name: rule.name || t('defaultShift') })) return
  openRotation({
    dialog: $('modal'),
    rule,
    t,
    fmt,
    esc,
    backButton,
    save(draft) {
      if (!rotationReady()) return false
      if (
        rotations.some(
          (r) =>
            r !== current &&
            !r.stop &&
            r.cur === cur &&
            r.name === draft.name &&
            r.date === draft.date &&
            r.from === draft.from &&
            r.to === draft.to,
        )
      ) {
        alert(t('duplicateRotation'))
        return false
      }
      const updated = current ? rotations.map((r) => (r === current ? draft : r)) : [...rotations, draft]
      const anchor = draft.date !== current?.date ? draft.date : null
      if (!saveBook({ ...book, rotations: updated }, anchor)) return false
      render()
      return true
    },
  })
}
function form(k, id, transactionType = 'expense', planned = null) {
  const x = tasks.find((z) => z.id === id) || {},
    task = k === 'new',
    plan = k === 'bill' || k === 'regular',
    shift = k === 'shift',
    limit = k === 'limit',
    date = task
      ? (x.date ?? (taskFilter ? today() : sel))
      : page === 'cal'
        ? sel
        : month === today().slice(0, 7)
          ? today()
          : month + '-01'
  const input = (key, type = 'text', v = '', a = '') =>
    `<label>${t(k === 'regular' && key === 'date' ? 'first' : key)}<input name="${key}" type="${type}" value="${esc(v)}" ${a}></label>`
  const presets = shift ? shiftPresets(book.rows, cur) : []
  const presetPicker = presets.length
    ? '<label>' +
      t('shiftPreset') +
      '<select id="shiftPreset"><option value="">' +
      t('newPreset') +
      '</option>' +
      presets
        .map(
          (r, i) =>
            '<option value="' +
            i +
            '">' +
            esc(r.name) +
            ' · ' +
            esc(r.from && r.to ? r.from + '–' + r.to : duration(r.minutes)) +
            ' · ' +
            esc(money(r.rate)) +
            '/' +
            t('h') +
            '</option>',
        )
        .join('') +
      '</select></label>'
    : ''
  const num = (key, v = '', min = '0') =>
    input(key, 'number', v, 'required step="0.01" min="' + min + '" max="999999999"')
  $('modal').innerHTML =
    `<form id="entry"><h2>${t(task && x.id ? 'editTask' : k)} ${task ? '' : '· ' + currencySymbol(cur)}</h2>
 ${
   limit
     ? month + num('limit', book.limits[cur + month] == null ? '' : book.limits[cur + month] / 100)
     : (shift
         ? input('date', 'date', date, 'required') +
           presetPicker +
           input('project', 'text', '', 'required maxlength="120"')
         : input(task ? 'name' : 'category', 'text', x.title, 'required maxlength="120"') +
           input('date', 'date', date, task && taskFilter ? '' : 'required')) +
       (task
         ? `<div class="flex task-times">
             ${input('time', 'time', x.time, 'aria-describedby="taskDuration"')}
             ${input('endTime', 'time', x.endTime, 'aria-describedby="taskDuration"')}
           </div>
           <div class="flex task-length" hidden>
             <small id="taskDuration" aria-live="polite"></small>
             <button id="clearEnd" class="link" type="button">${t('clearEnd')}</button>
           </div>
           <label>${t('note')}<textarea name="note" maxlength="500">${esc(x.note)}</textarea></label>
           <label>${t('rem')}<select name="rem">${opts([0, 15, 60, 1440], x.remind || 0, (n) => (n ? t('before').replace('{0}', n) : t('start')))}</select></label><small id="reminderTime" aria-live="polite"></small>
           ${botAccount() && !botConsent?.enabled ? '<small>' + t('botDisabled') + '</small>' : ''}`
         : shift
           ? '<label>' +
             t('type') +
             '<select id="mode" name="mode">' +
             opts(['interval', 'manual'], 'interval', t) +
             '</select></label><div id="clock"><div class="flex">' +
             input('from', 'time', '', 'required') +
             input('to', 'time', '', 'required') +
             '</div></div><div id="manual" hidden><div class="flex">' +
             input('hours', 'number', 0, 'required min="0" max="24"') +
             input('min', 'number', 0, 'required min="0" max="59"') +
             '</div></div>' +
             num('rate', '') +
             '<div class="shift-preview" id="result" aria-live="polite"></div>'
           : plan
             ? num('sum', '', '0.01') + scheduleFields({ frequency: k === 'regular' ? 'monthly' : 'once' }, t)
             : '<label>' +
               t('type') +
               '<select name="type">' +
               opts(['expense', 'income'], transactionType, t) +
               '</select></label>' +
               num('sum', '', '0.01'))
 }
 <div class="flex">${btn('close', t('cancel'))}<button class="primary">${t('save')}</button></div></form>`
  if (plan) wireSchedule($('entry'), t, fmt)
  if (task) {
    const f = $('entry').elements
    const refresh = () => {
      const date = f.date.value,
        time = f.time.value,
        end = f.endTime.value
      const error = !end ? '' : !time ? t('needStart') : time === end ? t('sameTime') : ''
      f.time.setCustomValidity(!time ? error : '')
      f.endTime.setCustomValidity(time ? error : '')
      const info = $('taskDuration')
      info.parentElement.hidden = !end
      info.classList.toggle('invalid', !!error)
      info.textContent = !end
        ? ''
        : error || duration(elapsed(time, end), true) + (end < time ? ' · ' + t('night') : '')
      f.rem.disabled = !date
      f.rem.options[0].textContent = !date ? t('noReminder') : time ? t('start') : '09:00'
      const due = new Date(date + 'T' + (time || '09:00'))
      due.setTime(due.getTime() - Number(f.rem.value) * 60000)
      $('reminderTime').textContent = !date
        ? ''
        : (time ? '' : t('defaultTime') + ' · ') +
          t('rem') +
          ' · ' +
          due.toLocaleString(lang, {
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
            hourCycle: 'h23',
          })
    }
    $('clearEnd').onclick = () => {
      f.endTime.value = ''
      refresh()
      f.endTime.focus()
    }
    $('entry').oninput = refresh
    $('entry').onchange = refresh
    refresh()
  }
  if (shift) {
    const refresh = () => {
      const f = $('entry').elements,
        clock = $('mode').value === 'interval'
      $('clock').hidden = !clock
      $('manual').hidden = clock
      for (const n of ['from', 'to']) f[n].disabled = !clock
      for (const n of ['hours', 'min']) f[n].disabled = clock
      const a = f.from.value,
        b = f.to.value
      const minutes = clock ? elapsed(a, b) : Number(f.hours.value) * 60 + Number(f.min.value)
      $('result').textContent =
        minutes > 0 && minutes <= 1440
          ? duration(minutes) +
            (clock && b <= a ? ' · ' + t('night') : '') +
            (f.rate.value !== '' && Number(f.rate.value) >= 0
              ? ' · ' + money(Math.round((minutes * Math.round(Number(f.rate.value) * 100)) / 60))
              : '')
          : ''
    }
    $('entry').oninput = refresh
    if (presets.length)
      $('shiftPreset').onchange = () => {
        const f = $('entry').elements,
          v = $('shiftPreset').value
        if (v !== '') fillShift(f, presets[Number(v)])
        else {
          f.project.value = ''
          f.rate.value = ''
          f.mode.value = 'interval'
          f.from.value = ''
          f.to.value = ''
          f.hours.value = 0
          f.min.value = 0
        }
        refresh()
      }
    if (planned) {
      const fields = $('entry').elements
      fields.date.value = planned.date
      fields.date.readOnly = true
      fillShift(fields, planned)
    }
    refresh()
  }
  $('entry').onsubmit = (e) => {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.target)),
      name = (f.name || f.project || f.category || '').trim(),
      minutes = f.mode === 'interval' ? elapsed(f.from, f.to) : +f.hours * 60 + +f.min
    if ((!limit && !name) || (shift && (!minutes || minutes > 1440))) return alert(t('error'))
    if (task) {
      const item = {
        id: x.id || nextId(),
        date: f.date,
        time: f.time,
        ...(f.endTime ? { endTime: f.endTime } : {}),
        title: name,
        note: f.note,
        remind: Number(f.rem || 0),
        done: x.done || false,
      }
      folded = false
      tasks = tasks.filter((y) => y.id !== item.id).concat(item)
      if (sameReminder(x, item)) persist()
      else save(item.id)
      if (!taskFilter && item.date) {
        sel = item.date
        month = sel.slice(0, 7)
      } else if ((taskFilter === 'done' && !item.done) || (taskFilter === 'today' && item.date !== today()))
        taskFilter = 'all'
    } else {
      if (limit) book.limits[cur + month] = Math.round(f.limit * 100)
      else if (plan) {
        const config = schedule(f)
        if (!config) return alert(t('error'))
        if (page === 'cal') sel = f.date
        month = f.date.slice(0, 7)
        ;(book.plans ??= []).push({
          id: nextId(),
          cur,
          date: f.date,
          name,
          amount: Math.round(f.sum * 100),
          kind: k,
          repeat: config.frequency !== 'once',
          ...config,
        })
      } else {
        if (
          planned &&
          (!rotationReady() ||
            f.date !== planned.date ||
            book.rows.some((r) => r.rotationId === planned.rotationId && r.date === f.date))
        )
          return
        const row = {
          cur,
          name,
          id: nextId(),
          date: f.date,
          ...(planned ? { rotationId: planned.rotationId } : {}),
          ...(shift
            ? { minutes, from: f.from, to: f.to, rate: Math.round(f.rate * 100) }
            : { amount: Math.round(f.sum * 100) * (f.type === 'expense' ? -1 : 1) }),
        }
        if (shift) {
          if (!saveBook({ ...book, rows: [row, ...book.rows] }, f.date)) return
        } else {
          month = f.date.slice(0, 7)
          book.rows.unshift(row)
        }
      }
      if (!shift) {
        put(localKeys.book, book)
        if (!active) savePreferences()
      }
    }
    $('modal').close()
    render()
  }
  $('modal').showModal()
}
let botSession = -1,
  botState = '',
  retryTimer,
  attempts = 0
const botAccount = () => active && window.telegramLoginUrl && /^tg-\d+-\d+$/.test(owner)
const autoBot = () => botAccount() && !!botConsent && (!erasure || !botConsent.enabled)
const ownAccount = () => active && user?.uid === owner && !user?.isAnonymous
const canChangeRights = () =>
  ownAccount() && state === 'online' && !dirty && !busy && botState !== 'botBusy' && !delayed && !clearing
async function changeRights(patch) {
  if (!canChangeRights()) return alert(t('clearWait'))
  const session = ticket
  clearing = true
  $('settings').inert = true
  $('privacy').inert = true
  try {
    botState = ''
    await commitCleanup(patch)
    if (session !== ticket) return
    render()
    return true
  } catch (e) {
    if (session === ticket) {
      report(e)
      alert(t(e.message === 'conflict' ? 'seriesRefresh' : 'fail'))
    }
  } finally {
    clearing = false
    $('settings').inert = false
    $('privacy').inert = false
  }
}
async function setReminders(enable) {
  if (!botAccount() || !canChangeRights() || erasure) return alert(t('clearWait'))
  if (!confirm(t(enable ? 'botChoice' : 'botStop'))) return
  const patch = reminderDecision(snapshot(), enable)
  await changeRights({ ...patch, pendingZone: currentZone() })
}
function eraseView() {
  const dialog = $('privacy')
  dialog.dataset.session = String(ticket)
  dialog.dataset.request = erasure?.id || ''
  return privacyView(lang, t, 'erase', ownAccount(), ownAccount() ? erasure : null)
}
async function changeErasure() {
  const dialog = $('privacy')
  if (
    !dialog.open ||
    dialog.dataset.session !== String(ticket) ||
    dialog.dataset.request !== (erasure?.id || '') ||
    !canChangeRights()
  )
    return alert(t('clearWait'))
  if (!confirm(t(erasure ? 'eraseCancel' : 'eraseConfirm'))) return
  const patch =
    !erasure && botAccount() ? { ...reminderDecision(snapshot(), false), pendingZone: currentZone() } : {}
  patch.erasure = erasure ? undefined : erasureRequest()
  if ((await changeRights(patch)) && dialog.open) {
    dialog.innerHTML = eraseView()
    dialog.scrollTop = 0
  }
}
function updateReminderSync() {
  if (telegramMode && tg.isVersionAtLeast?.('6.2')) {
    const guard = !!(active && (dirty || (autoBot() && pending.length)))
    if (guard !== tg.isClosingConfirmationEnabled) {
      if (guard) tg.enableClosingConfirmation?.()
      else tg.disableClosingConfirmation?.()
    }
  }
  if (botSession !== ticket) {
    clearTimeout(retryTimer)
    botSession = ticket
    botState = ''
    attempts = 0
  }
  if (!pending.length || !autoBot()) return
  if (botState === 'botOK') botState = ''
  if (!dirty && !busy && state === 'online' && !botState) queueMicrotask(syncBot)
}
function reminderStatus() {
  if (botAccount() && !botConsent) return ''
  if (!pending.length) return botState === 'botOK' ? '<small role="status">✓ ' + t('botOK') + '</small>' : ''
  if (!window.telegramLoginUrl && inTG) return btn('send', t('send') + ' · ' + pending.length)
  if (!autoBot()) return '<small>' + t(telegramMode ? 'botWait' : 'botLocal') + '</small>'
  return (
    '<div class="flex wrap"><small role="status">' +
    t(botState || 'botWait') +
    ' · ' +
    pending.length +
    '</small>' +
    (botState === 'botFail' ? btn('send', t('retry')) : '') +
    '</div>'
  )
}
async function syncBot() {
  if (!autoBot() || !pending.length || dirty || busy || state !== 'online' || botState === 'botBusy') return
  clearTimeout(retryTimer)
  const session = ticket,
    revision = rev
  botState = 'botBusy'
  drawStatus()
  try {
    const rand = crypto.getRandomValues(new Uint32Array(2))
    const batch = {
      revision,
      changes: botConsent.enabled ? pending : cancellationsOnly(pending),
      lang,
      tz: pendingZone || currentZone(),
      requestId: (rand[0] & 0xfffff) * 4294967296 + rand[1] + 1,
    }
    const target = owner,
      idToken = await user.getIdToken()
    if (session !== ticket || revision !== rev || dirty || !autoBot()) return
    const body = JSON.stringify({ idToken, owner: target, batch })
    const response = await fetch(window.telegramLoginUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: new TextEncoder().encode(body).length < 60000,
      redirect: 'error',
      signal: AbortSignal.timeout(20000),
    })
    if (!response.ok || !(await response.json()).saved) throw Error()
    if (session !== ticket || revision !== rev || dirty || state === 'conflict') return
    attempts = 0
    botState = 'botOK'
    lastBatch = []
    pending = []
    persist()
  } catch {
    if (session !== ticket || revision !== rev || dirty) return
    botState = 'botFail'
    retryTimer = setTimeout(
      () => {
        if (session === ticket && botState === 'botFail') {
          botState = ''
          drawStatus()
        }
      },
      Math.min(60000, 3000 * 2 ** attempts++),
    )
  } finally {
    if (session === ticket) {
      if (botState === 'botBusy') botState = ''
      drawStatus()
    }
  }
}
async function transmit(retry) {
  if (window.telegramLoginUrl) return syncBot()
  if (!confirm(t('botChoice'))) return
  if (active && dirty) return alert(t(state))
  if (!telegramMode && (!tg?.sendData || !tg.platform || tg.platform === 'unknown')) return alert(t('bot'))
  const queue = retry ? [...lastBatch, ...pending] : pending,
    pack = { tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', lang, changes: [] }
  for (const x of queue) {
    pack.changes.push(x)
    if (new TextEncoder().encode(JSON.stringify(pack)).length > 4096) {
      pack.changes.pop()
      break
    }
  }
  if (!pack.changes.length) return alert(t('error'))
  if (queue.length > pack.changes.length && !confirm(t('more'))) return
  let old = pending,
    prev = lastBatch
  lastBatch = pack.changes
  pending = queue.slice(lastBatch.length)
  try {
    if (!persist()) throw Error()
    if (active) {
      const token = ticket
      while (busy && token === ticket) await new Promise((r) => setTimeout(r, 50))
      if (token !== ticket) return
      if (dirty) throw Error()
    }
    tg.sendData(JSON.stringify(pack))
  } catch {
    pending = old
    lastBatch = prev
    persist()
    alert(t('bot'))
  }
  render()
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]')
  if (!b) return
  const menu = b.closest('.day-add')
  if (menu) menu.open = false
  const [a, v] = b.dataset.a.split(':'),
    id = Number(v)

  if (a.startsWith('cloud-')) return accountAction(a.slice(6))
  if (a === 'series') return manageSeries(b.dataset.kind)
  if (a === 'month') return openMonth(b.value)
  if (a === 'rotation-day') {
    page = 'cal'
    folded = false
    sel = v
    month = sel.slice(0, 7)
    window.scrollTo(0, 0)
    return render()
  }
  if (['rotation', 'stop-rotation', 'record-shift', 'absence'].includes(a))
    return rotationAction(a, id, b.dataset.a.split(':')[2])
  if (a === 'share-plans')
    return openPlanShare({ dialog: $('modal'), tasks, anchor: sel, lang, t, tg, backButton })
  if (a === 'settings') return openSettings()
  if (a === 'intro') return openWelcome(true)
  if (a === 'erase') return openHelp($('privacy'), eraseView(), 'open-erase')
  if (a === 'erase-action') return changeErasure()
  if (['privacy', 'terms'].includes(a)) return openHelp($('privacy'), privacyView(lang, t, a), 'open-' + a)
  if (a === 'copies') return copyAction(v)
  if (a === 'download') return downloadCopy(snapshot()).catch(() => alert(t('fail')))
  if (a === 'reminders') return setReminders(v === 'allow')
  if (a === 'close-privacy') return $('privacy').close()
  if (a === 'close-settings') return closeSettings()
  if (a === 'rates') return rates.load(true)
  if (a === 'jump') {
    month = v.slice(0, 7)
    cur = v.slice(8)
    sel = month + '-01'
    savePreferences()
  }
  if (a === 'summary') {
    summaryOpen = !summaryOpen
    render()
    document.querySelector('.summary-toggle').focus({ preventScroll: true })
    return
  }
  if (a === 'nav' || a === 'report') {
    if (a === 'report') month = sel.slice(0, 7)
    if (v === 'cal' && page === 'cal') sel = today()
    else if (v === 'cal' && sel.slice(0, 7) !== month)
      sel = month === today().slice(0, 7) ? today() : month + '-01'
    summaryOpen = false
    taskFilter = ''
    folded = false
    page = v
    window.scrollTo(0, 0)
  }
  if (a === 'theme') {
    if (light === (v === 'light')) return
    light = v === 'light'
    savePreferences()
    document.body.classList.toggle('light', light)
    for (const button of $('settings').querySelectorAll('.themes button'))
      button.setAttribute('aria-pressed', String(button === b))
    return
  }
  if (a === 'task-list') {
    taskFilter = taskFilter ? '' : 'all'
    render()
    document.querySelector('[data-a="task-list"]').focus({ preventScroll: true })
    return
  }
  if (a === 'filter') taskFilter = v
  if (a === 'calendar-mode') {
    weekly = !weekly
    try {
      localStorage.setItem(weekKey, JSON.stringify(weekly))
    } catch {}
    render()
    document.querySelector('.calendar-mode').focus({ preventScroll: true })
    return
  }
  if (a === 'day') {
    taskFilter = ''
    sel = v
    month = sel.slice(0, 7)
    folded = false
  }
  if (['prev', 'next'].includes(a)) {
    taskFilter = ''
    folded = false
    sel = moveCalendar(sel, weekly, a === 'prev' ? -1 : 1)
    month = sel.slice(0, 7)
  }
  if (a === 'frequency') return editFrequency(id, b.dataset.a.split(':')[2])
  if (a === 'tx') return form('tx', undefined, v)
  if (['new', 'shift', 'limit', 'edit', 'bill', 'regular'].includes(a))
    return form(a === 'edit' ? 'new' : a, id)
  if (a === 'close') return $('modal').close()
  if (a === 'toggle') {
    const x = tasks.find((z) => z.id === id)
    x.done = !x.done
    save(id)
  }
  if (a === 'delete' && confirm(t('del'))) {
    tasks = tasks.filter((z) => z.id !== id)
    save(id)
  }
  if (a === 'fold') folded = !folded
  if (['credit', 'undo', 'receive', 'settle', 'stop', 'remove'].includes(a))
    actions(a, id, b.dataset.a.split(':')[2])
  if (a === 'send' || a === 'retry') return transmit(a === 'retry')
  render()
})
function selectMonth(value) {
  month = validDate(value + '-01') ? value : today().slice(0, 7)
  if (page === 'cal' && !sel.startsWith(month)) {
    taskFilter = ''
    sel = today().startsWith(month) ? today() : month + '-01'
    folded = false
  }
  savePreferences()
  render()
}
document.addEventListener('change', (e) => {
  const { id, value } = e.target
  if (id === 'lang' && Object.hasOwn(langs, value)) lang = value
  else if (id === 'cur' && curr.includes(value)) cur = value
  else return
  savePreferences()
  render()
})
try {
  tg?.ready()
  tg?.expand()
} catch {}
const inTG = !!(tg?.platform && tg.platform !== 'unknown'),
  config = window.firebaseConfig
const enabled = !!(config?.apiKey && config.authDomain && config.projectId && config.appId)
let F,
  A,
  auth,
  db,
  user,
  owner = '',
  email = '',
  ref,
  rev = 0,
  dirty = false,
  busy = false,
  state = 'offline',
  ready = false,
  stopWatch,
  stopDevice,
  pairCode = '',
  ticket = 0,
  sequence = 0,
  delayed = null,
  active = false
const draftStore = telegramMode ? localStorage : sessionStorage
const draftKey = () => 'planner.draft.' + owner
function snapshot() {
  return {
    tasks,
    pending,
    lastBatch,
    book,
    lang,
    cur,
    light,
    month,
    ...(botConsent ? { botConsent } : {}),
    ...(erasure ? { erasure } : {}),
    ...(pending.length && pendingZone ? { pendingZone } : {}),
  }
}
function loadView(x) {
  validateSnapshot(x)
  ;({ tasks, pending = [], lastBatch = [], book, lang, cur, light } = x)
  book = neutralBook(book)
  botConsent = reminderPermission(x.botConsent)
  erasure = validErasure(x.erasure)
  pendingZone = x.pendingZone || ''
  if (/^\d{4}-\d{2}$/.test(x.month)) month = x.month
  if (page !== 'cal' && !sel.startsWith(month)) sel = month + '-01'
}
let lastHistory = '',
  historyRun = 0
async function updateHistory(force = false) {
  if (!ownAccount() || state !== 'online' || dirty || !rev) return
  const panel = $('copy-actions')
  const mark = [ticket, rev, Math.floor(Date.now() / 86400000)].join('/')
  if (!force && mark === lastHistory && (!panel || panel.dataset.loaded === mark)) return
  lastHistory = mark
  const run = ++historyRun,
    session = ticket
  if (panel) panel.dataset.loaded = mark
  try {
    const list = await deviceHistory(owner, rev, erasure ? null : snapshot())
    if (run !== historyRun || session !== ticket || !panel?.isConnected) return
    panel.innerHTML = list
      ? list
          .map((row) => btn('copies:' + row.time, '↓ ' + new Date(row.time).toLocaleString(lang)))
          .join('') + btn('copies:off', t('historyOff'))
      : btn('copies:on', t('historyOn'))
  } catch {
    if (session === ticket && run === historyRun && panel?.isConnected) panel.textContent = t('historyError')
  }
}
async function copyAction(value) {
  if (!ownAccount() || state !== 'online' || dirty) return alert(t('clearWait'))
  const session = ticket
  try {
    if (value === 'on') await enableHistory(owner)
    else if (value === 'off') {
      if (!confirm(t('historyOff') + '?')) return
      await disableHistory(owner)
    } else {
      const copy = await readHistory(owner, Number(value))
      if (session === ticket && ownAccount()) await saveFile(copy)
      return
    }
    if (session === ticket) await updateHistory(true)
  } catch {
    alert(t('historyError'))
  }
}
function drawStatus() {
  // Reminder delivery and the Telegram close guard must also run with settings closed.
  updateReminderSync()
  updateHistory()
  const warning = state === 'issue' || state === 'conflict' ? state : botState === 'botFail' ? 'botFail' : ''
  $('sync-warning').innerHTML = warning ? btn('settings', t(warning) + ' ›', 'link') : ''
  if (!$('settings').open) return
  const action = (a, k) => btn('cloud-' + a, t(k))
  const identity = $('account-status')
  identity.dataset.state = state
  identity.innerHTML = (email ? '<b>' + esc(email) + '</b>' : '') + '<small>' + t(state) + '</small>'
  const actions = []
  if (telegramMode) {
    if (active)
      actions.push(action(linked ? 'disconnect' : 'google', linked ? 'disconnectGoogle' : 'connectGoogle'))
  } else if (user) {
    actions.push(action('out', 'logout'))
  } else if (!enabled) {
    actions.push('<small>' + t('noSetup') + '</small>')
  } else if (ready) {
    actions.push(action('in', inTG ? 'linkDevice' : 'login'))
  }
  if (pairCode) {
    actions.push(
      `<small>${t('guide')}</small><input readonly aria-label="${t('linkDevice')}" value="${esc(pairCode)}">`,
      action('browser', 'browser'),
    )
  }
  if (active) {
    if (countData(guest())) actions.push(action('migrate', 'migrate'))
    if (telegramMode) {
      if (countData(guest(true))) actions.push(action('legacy', 'legacyLocal'))
    } else if (!user.isAnonymous && owner === user.uid) {
      if (!window.telegramLoginUrl) actions.push(action('pair', 'linkDevice'))
      actions.push(action('devices', 'devices'))
    }
  }
  if (state === 'issue') actions.push(action('retry', 'retry'))
  if (active && (state === 'issue' || state === 'conflict')) actions.push(action('reload', 'reloadCloud'))
  const markup = actions.join('')
  if ($('account').innerHTML !== markup) $('account').innerHTML = markup
  $('reminders').innerHTML = reminderStatus()
  $('device-history').hidden = !ownAccount()
  $('open-erase').firstChild.textContent = ownAccount() && erasure ? t('erasePending') : t('requestErase')
  const choice =
    botAccount() && ownAccount() && !erasure
      ? botConsent?.enabled
        ? btn('reminders:stop', t('botOptOut'))
        : '<small>' +
          t('botChoice') +
          '</small>' +
          btn('reminders:allow', t('botOptIn')) +
          (!botConsent && (tasks.length || pending.length || lastBatch.length)
            ? '<br>' + btn('reminders:stop', t('stopOld'))
            : '')
      : ''
  if ($('bot-choice').innerHTML !== choice) $('bot-choice').innerHTML = choice
}
function syncState(s) {
  state = s
  drawStatus()
}
function report(e) {
  console.warn('Planner', e?.code || 'sync')
  syncState(e?.message === 'conflict' ? 'conflict' : 'issue')
}
function changeCloud() {
  if (!active) return
  dirty = true
  sequence++
  try {
    draftStore.setItem(draftKey(), JSON.stringify({ rev, data: snapshot() }))
  } catch {
    alert(t('fail'))
  }
  if (state !== 'conflict') flush()
}
async function flush() {
  if (!active || !dirty || busy || state === 'conflict') return
  busy = true
  syncState('saving')
  const token = ticket,
    n = sequence,
    base = rev,
    r = ref,
    payload = JSON.stringify(snapshot())
  try {
    await saveRevision(F, db, r, base, payload)
    if (token !== ticket) return
    rev = base + 1
    dirty = n !== sequence
    if (!dirty) draftStore.removeItem(draftKey())
    else draftStore.setItem(draftKey(), JSON.stringify({ rev, data: snapshot() }))
    syncState(dirty ? 'saving' : 'online')
  } catch (e) {
    if (token === ticket) report(e)
  } finally {
    if (token === ticket) {
      busy = false
      if (delayed && !$('modal').open) {
        const d = delayed
        delayed = null
        accept(d)
      }
      if (dirty && state === 'saving') flush()
      else drawStatus()
    }
  }
}
function accept(d) {
  if (!d || d.rev <= rev) return
  if (busy || $('modal').open) {
    delayed = d
    return
  }
  if (dirty) {
    // Two devices can confirm the same reminder concurrently. Only the exact
    // next revision with the full draft payload is an acknowledgement.
    if (d.rev !== rev + 1 || d.payload !== JSON.stringify(snapshot())) return syncState('conflict')
    rev = d.rev
    dirty = false
    draftStore.removeItem(draftKey())
    return syncState('online')
  }
  try {
    loadView(JSON.parse(d.payload))
    rev = d.rev
    state = 'online'
    render()
  } catch (e) {
    report(e)
  }
}
function suspend() {
  $('privacy').close()
  ticket++
  stopWatch?.()
  stopDevice?.()
  stopWatch = stopDevice = null
  owner = email = pairCode = ''
  active = busy = dirty = false
  delayed = null
  rev = 0
  $('welcome').close()
  $('modal').close()
  loadView(guest())
  page = 'cal'
  sel = today()
  taskFilter = ''
  summaryOpen = false
  folded = false
  state = 'offline'
  render()
}
async function connectCloud(id, address) {
  const token = ++ticket
  syncState('saving')
  const r = F.doc(db, 'planners', id),
    s = await F.getDocFromServer(r)
  if (token !== ticket) return
  $('modal').close()
  const d = s.data(),
    storageKey = 'planner.draft.' + id
  let draft = JSON.parse(draftStore.getItem(storageKey) || 'null')
  if (draft && d && draft.rev + 1 === d.rev && JSON.stringify(draft.data) === d.payload) {
    draftStore.removeItem(storageKey)
    draft = null
  }
  const local = !draft && !d ? guest() : null
  const empty = {
    tasks: [],
    pending: [],
    lastBatch: [],
    book: { rows: [], limits: {} },
    lang,
    cur,
    light,
    month,
  }
  const take = local && (telegramMode || (countData(local) && confirm(address + '\n' + t('migrateAsk'))))
  loadView(draft?.data || (d ? JSON.parse(d.payload) : take ? local : empty))
  owner = id
  email = address
  ref = r
  rev = draft?.rev ?? d?.rev ?? 0
  active = true
  dirty = !!draft
  state = dirty && rev !== (d?.rev || 0) ? 'conflict' : 'online'
  stopWatch?.()
  stopWatch = F.onSnapshot(
    r,
    { includeMetadataChanges: true },
    (snap) => {
      if (token !== ticket || snap.metadata.hasPendingWrites) return
      if (snap.metadata.fromCache) {
        if (state === 'online') syncState('issue')
        return
      }
      accept(snap.data())
      if (!dirty && state === 'issue' && snap.data()?.rev === rev) syncState('online')
    },
    (e) => {
      if (token === ticket) {
        suspend()
        report(e)
      }
    },
  )
  render()
  // Do not interrupt a returning user while their cloud document or draft loads.
  if (!d && !draft) offerWelcome()
  if (!d && !dirty) changeCloud()
  else if (dirty) flush()
}
let linked = null,
  stopLink,
  stopRequest
const requestKey = () => 'planner.request.' + user.uid
async function startGoogle() {
  const code = Array.from(crypto.getRandomValues(new Uint8Array(32)), (v) =>
    v.toString(16).padStart(2, '0'),
  ).join('')
  const r = F.doc(db, 'linkRequests', code)
  await F.setDoc(r, { telegram: user.uid, started: F.serverTimestamp() })
  localStorage.setItem(requestKey(), code)
  watchRequest(code)
  const url = new URL('google.html', location.href)
  url.searchParams.set('lang', lang)
  url.searchParams.set('theme', light ? 'light' : 'dark')
  url.hash = code
  tg.openLink(url.href)
}
function watchRequest(code) {
  stopRequest?.()
  const r = F.doc(db, 'linkRequests', code),
    uid = user.uid,
    k = requestKey()
  let answering = false
  stopRequest = F.onSnapshot(
    r,
    { includeMetadataChanges: true },
    async (snap) => {
      if (answering || snap.metadata.fromCache || snap.metadata.hasPendingWrites || user?.uid !== uid) return
      const d = snap.data()
      if (!d?.google) return
      answering = true
      try {
        const batch = F.writeBatch(db)
        if (confirm(t('connectGoogle') + '? ' + d.email + '\n' + t('grantGoogle')))
          batch.set(F.doc(db, 'linkedGoogle', uid), { code, google: d.google, email: d.email })
        batch.delete(r)
        stopRequest?.()
        localStorage.removeItem(k)
        await batch.commit()
      } catch (e) {
        report(e)
      }
    },
    (e) => {
      if (e.code === 'permission-denied') localStorage.removeItem(k)
      else report(e)
    },
  )
}
async function telegramAttach(u) {
  await connectCloud(u.uid, 'Telegram')
  if (user !== u) return
  stopLink?.()
  stopLink = F.onSnapshot(
    F.doc(db, 'linkedGoogle', u.uid),
    (snap) => {
      linked = snap.data() || null
      email = linked?.email || 'Telegram'
      drawStatus()
    },
    report,
  )
  const code = localStorage.getItem(requestKey())
  if (code && !linked) watchRequest(code)
}
async function telegramLogin() {
  const response = await fetch(window.telegramLoginUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ initData: tg.initData }),
    signal: AbortSignal.timeout(15000),
    redirect: 'error',
  })
  if (!response.ok) throw Error('login')
  const { token, uid } = await response.json()
  if (uid?.split('-').at(-1) !== String(tg.initDataUnsafe.user.id)) throw Error('identity')
  await A.signInWithCustomToken(auth, token)
}
async function attach(u) {
  if (telegramMode) return telegramAttach(u)
  if (!u.isAnonymous) {
    if (!window.telegramLoginUrl) return connectCloud(u.uid, u.email)
    const links = await F.getDocs(F.query(F.collection(db, 'linkedGoogle'), F.where('google', '==', u.uid)))
    if (user !== u) return
    for (const link of links.docs)
      if (confirm(t('approve') + ' Telegram ' + link.id.split('-').at(-1) + '?'))
        return connectCloud(link.id, u.email)
    return connectCloud(u.uid, u.email)
  }
  const r = F.doc(db, 'devices', u.uid)
  let s = await F.getDocFromServer(r)
  if (user !== u) return
  if (!s.exists()) {
    if (!creating) return logout()
    await F.setDoc(r, { started: F.serverTimestamp() })
  }
  pairCode = s.data()?.owner ? '' : u.uid
  syncState('offline')
  stopDevice?.()
  let connecting = false
  stopDevice = F.onSnapshot(
    r,
    { includeMetadataChanges: true },
    async (snap) => {
      if (user !== u || snap.metadata.fromCache || snap.metadata.hasPendingWrites) return
      const d = snap.data()
      if (!d) return A.signOut(auth)
      if (!d.owner || owner || connecting) return
      pairCode = ''
      const accepted = 'planner.link.' + u.uid
      if (read(accepted, '') !== d.owner) {
        if (!confirm(d.email + '\n' + t('approve'))) return logout()
        try {
          localStorage.setItem(accepted, JSON.stringify(d.owner))
        } catch {}
      }
      connecting = true
      try {
        await connectCloud(d.owner, d.email)
      } catch (e) {
        report(e)
      } finally {
        connecting = false
      }
    },
    report,
  )
}
let creating = false
async function logout() {
  if (user?.isAnonymous) {
    stopDevice?.()
    await F.deleteDoc(F.doc(db, 'devices', user.uid)).catch(() => {})
  }
  await A.signOut(auth)
}
async function initCloud() {
  if (!enabled) return offerWelcome()
  try {
    const path = 'https://www.gstatic.com/firebasejs/13.5.1/firebase-'
    const [app, a, f] = await Promise.all(['app', 'auth', 'firestore'].map((k) => import(path + k + '.js')))
    A = a
    F = f
    const instance = app.initializeApp(
      config,
      telegramMode
        ? 'telegram-v2-' + tg.initDataUnsafe.user.id
        : inTG
          ? 'mini-' + (tg.initDataUnsafe?.user?.id || 'shared')
          : 'browser',
    )
    auth = A.getAuth(instance)
    db = F.getFirestore(instance)
    if (telegramMode) {
      await A.setPersistence(auth, A.inMemoryPersistence)
      await telegramLogin()
    }
    if (inTG && !tg.initDataUnsafe?.user?.id) await A.setPersistence(auth, A.browserSessionPersistence)
    A.onAuthStateChanged(auth, async (u) => {
      const initial = user === undefined
      if (user !== undefined || u) {
        stopLink?.()
        stopRequest?.()
        suspend()
      }
      user = u
      ready = true
      drawStatus()
      if (initial && !u && !telegramMode) offerWelcome()
      if (u)
        try {
          await attach(u)
        } catch (e) {
          report(e)
        } finally {
          creating = false
        }
    })
  } catch (e) {
    report(e)
  }
}
async function accountAction(a) {
  try {
    if (a === 'google' && telegramMode && active && !linked) return await startGoogle()
    if (
      a === 'disconnect' &&
      telegramMode &&
      linked &&
      confirm(t('disconnectGoogle') + '? ' + linked.email)
    ) {
      await F.deleteDoc(F.doc(db, 'linkedGoogle', user.uid))
      return
    }
    if (a === 'setup') return alert(t('noSetup'))
    if (a === 'in') {
      if (inTG) {
        creating = true
        await A.signInAnonymously(auth)
      } else {
        auth.languageCode = lang
        await A.signInWithPopup(auth, new A.GoogleAuthProvider())
      }
    }
    if (a === 'browser') tg.openLink(location.origin + location.pathname)
    if (a === 'out') {
      if ((dirty || busy) && !confirm(t('discardDraft'))) return
      if (owner) draftStore.removeItem(draftKey())
      await logout()
    }
    if (a === 'pair' && !telegramMode) {
      const code = prompt(t('authorize'))?.trim()
      if (!code) return
      if (!/^[a-zA-Z0-9_-]{20,128}$/.test(code)) return alert(t('error'))
      await F.updateDoc(F.doc(db, 'devices', code), { owner, email })
      alert('✓ ' + t('linkDevice'))
    }
    if (a === 'devices') {
      const list = await F.getDocs(F.query(F.collection(db, 'devices'), F.where('owner', '==', owner)))
      if (list.empty) return alert(t('empty'))
      for (const s of list.docs)
        if (
          confirm(
            t('unlink') + '? …' + s.id.slice(-6) + ' · ' + s.data().started.toDate().toLocaleString(lang),
          )
        )
          await F.deleteDoc(s.ref)
    }
    if ((a === 'migrate' || a === 'legacy') && active && confirm(email + '\n' + t('migrateAsk'))) {
      const g = guest(a === 'legacy'),
        merge = (x = [], y = []) => Array.from(new Map([...x, ...y].map((v) => [v.id, v])).values())
      const existing = new Set([...tasks, ...pending].map((x) => x.id))
      tasks = merge(g.tasks, tasks)
      pending = merge(
        (g.pending || []).filter((x) => !existing.has(x.id)),
        pending,
      )
      lastBatch = merge(g.lastBatch, lastBatch)
      if (botAccount() && botConsent?.enabled) {
        pendingZone = currentZone()
        pending = merge(pending, g.tasks.filter((x) => !existing.has(x.id)).map(reminderChange))
      }
      book = {
        ...g.book,
        ...book,
        rows: merge(g.book.rows, book.rows),
        plans: merge(g.book.plans, book.plans),
        rotations: merge(g.book.rotations, book.rotations),
        limits: { ...g.book.limits, ...book.limits },
      }
      changeCloud()
      render()
    }
    if (a === 'retry') {
      if (active && !dirty) stopWatch?.()
      if (!auth || (telegramMode && !user)) return location.reload()
      if (dirty) return flush()
      if (active) await connectCloud(owner, email)
      else if (user) await attach(user)
      else syncState('offline')
    }
    if (a === 'reload' && !busy && confirm(t('discardDraft'))) {
      const data = await F.getDocFromServer(ref)
      if (!data.exists()) return alert(t('empty'))
      loadView(JSON.parse(data.data().payload))
      rev = data.data().rev
      dirty = false
      delayed = null
      draftStore.removeItem(draftKey())
      state = 'online'
      render()
    }
  } catch (e) {
    if (['pair', 'devices', 'in'].includes(a)) alert(t('error') + ' ' + (e.code || ''))
    else report(e)
  }
}
$('modal').addEventListener('close', () => {
  if (delayed && !busy) {
    const d = delayed
    delayed = null
    accept(d)
  }
})
window.addEventListener('online', () => {
  if (rates.status === 'ratesMissing' && ($('settings').open || $('combined')?.hidden === false))
    rates.load(true)
  if (dirty) flush()
  else if (autoBot()) syncBot()
  else if (telegramMode && !active && !$('modal').open) location.reload()
})
window.addEventListener('beforeunload', (e) => {
  if (dirty || (autoBot() && pending.length)) {
    e.preventDefault()
    e.returnValue = ''
  }
})
function jumpView(periods) {
  return periods.length
    ? '<details><summary>' +
        t('jump') +
        ' · ' +
        periods.length +
        '</summary><div class="flex wrap">' +
        periods.map((x) => btn('jump:' + esc(x), esc(x.replace(/[A-Z]{3}$/, currencySymbol)))).join('') +
        '</div></details>'
    : ''
}

render()
initCloud()
