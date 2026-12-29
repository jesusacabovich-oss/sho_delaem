import { editableDay, monthSchedule, payKinds, previewDays, validRotation } from './rotations.js?v=work2'
import { today } from './finance.js'
import { currencySymbol } from './i18n.js?v=locale7'

const cycles = ['5/2', '2/2', '3/3', '1/3', '4/2']
const hours = (r) => r.from + '–' + r.to + (r.from >= r.to ? ' (+1)' : '')

export function rotationPanel({ book, month, cur, t, fmt, btn, esc, duration }) {
  const rules = (book.rotations || []).filter((r) => r.cur === cur && !r.stop && validRotation(r))
  const { shifts: planned, paydays, absences } = monthSchedule(book, month, cur)
  const date = (d) => fmt(d, { day: 'numeric', month: 'short', year: 'numeric' })
  const rows = rules
    .map((r) => {
      const shifts = planned.filter((p) => p.rotationId === r.id)
      const mins = shifts.reduce((sum, p) => sum + p.minutes, 0)
      const next = shifts.find((p) => p.date >= today()) || shifts[0]
      const missed = absences.filter((x) => x.rotationId === r.id)
      const selected = next?.startDate || missed[0]?.date || r.date
      const payments = paydays.filter((x) => x.rotationId === r.id)
      return `<div class="rotation-row">
      <div class="flex"><b class="grow">${esc(r.name)}</b><b class="cycle-badge">${r.work}/${r.rest}</b></div>
      <small>${hours(r)} · ${date(r.date)}${r.until ? ' – ' + date(r.until) : ''}</small>
      ${mins || missed.length ? '<small>' + t('scheduledHours') + ' · ' + duration(mins, mins > 0) + '</small>' : ''}
      ${payments.length ? '<div class="payday-list">' + payments.map((x) => btn('rotation-day:' + x.due, t(x.kind) + ' · ' + fmt(x.due))).join('') + '</div>' : ''}
      ${missed.length ? '<small>' + t('absences') + ' · ' + missed.length + '</small>' : ''}
      ${btn('absence:' + r.id + ':' + selected, t('absenceTitle'), 'absence-open')}
      <div class="flex wrap">${btn('rotation-day:' + (next?.date || selected), t('cal'))}
        ${btn('rotation:' + r.id, t('editRotation'))}
        ${btn('stop-rotation:' + r.id, t('stopRotation'), 'dim')}
      </div>
    </div>`
    })
    .join('')
  return `<section class="rotation-panel">
    <div class="flex wrap"><h2>${t('rotationTitle')}</h2>${btn('rotation', '＋ ' + t('createRotation'))}</div>
    ${rows || '<small>' + t('cycleHint') + '</small>'}
  </section>`
}

function payFields(r, t) {
  return `<details class="pay-fields" ${payKinds.some((key) => r[key]) ? 'open' : ''}>
    <summary>${t('payDates')}</summary>
    <small>${t('payDatesHint')}</small>
    <div class="flex">${payKinds
      .map(
        (key) => `<div class="pay-field">
      <label>${t(key)}<input type="date" name="${key}" value="${r[key]?.date || ''}"></label>
      <label class="pay-repeat"><input type="checkbox" name="${key}Monthly" ${r[key]?.frequency === 'monthly' ? 'checked' : ''}>${t('monthly')}</label>
      <button type="button" class="link" data-clear-pay="${key}" aria-label="${t('clearPayday')} · ${t(key)}">${t('clearPayday')}</button>
    </div>`,
      )
      .join('')}</div>
  </details>`
}

export function openRotation({ dialog, rule, t, fmt, esc, save, backButton }) {
  const r = rule
  dialog.classList.add('rotation-dialog')
  dialog.setAttribute('aria-labelledby', 'rotation-title')
  dialog.innerHTML = `<form id="rotation-form">
    <h2 id="rotation-title">${t('rotationTitle')}</h2>
    <label>${t('project')}<input name="project" maxlength="120" value="${esc(r.name)}" placeholder="${t('defaultShift')}"></label>
    <div class="tabs rotation-cycles">${cycles.map((c) => `<button type="button" data-cycle="${c}">${c}</button>`).join('')}</div>
    <div class="flex">
      <label>${t('workDays')}<input name="work" type="number" inputmode="numeric" min="1" max="365" required value="${r.work}"></label>
      <label>${t('restDays')}<input name="rest" type="number" inputmode="numeric" min="1" max="365" required value="${r.rest}"></label>
    </div>
    <div class="flex">
      <label>${t('rotationStart')}<input name="date" type="date" required value="${r.date}"></label>
      <label>${t('rotationEnd')}<input name="until" type="date" value="${r.until || ''}"></label>
    </div>
    <div class="flex">
      <label>${t('from')}<input name="from" type="time" required value="${r.from}"></label>
      <label>${t('to')}<input name="to" type="time" required value="${r.to}"></label>
    </div>
    <label>${t('rate')} · ${currencySymbol(r.cur)}<input name="rate" type="number" min="0" max="999999999" step="0.01" inputmode="decimal" placeholder="0" value="${r.rate ? r.rate / 100 : ''}"></label>
    ${payFields(r, t)}
    <div class="rotation-preview" aria-live="polite"></div>
    <small class="rotation-hint">${t('plannedHint')}</small>
    <div class="flex"><button type="button" class="link" data-a="close">${t('cancel')}</button><button class="primary">${t('save')}</button></div>
  </form>`
  const form = dialog.querySelector('form'),
    f = form.elements
  const read = () => ({
    id: r.id,
    cur: r.cur,
    name: f.project.value.trim() || t('defaultShift'),
    work: Number(f.work.value),
    rest: Number(f.rest.value),
    date: f.date.value,
    until: f.until.value,
    from: f.from.value,
    to: f.to.value,
    rate: Math.round(Number(f.rate.value) * 100),
    ...(r.absences ? { absences: r.absences } : {}),
    ...Object.fromEntries(
      payKinds
        .filter((key) => f[key].value)
        .map((key) => [
          key,
          { date: f[key].value, frequency: f[key + 'Monthly'].checked ? 'monthly' : 'once' },
        ]),
    ),
  })
  const buttons = form.querySelectorAll('[data-cycle]')
  const refresh = () => {
    const draft = read()
    for (const key of payKinds) {
      f[key + 'Monthly'].disabled = !f[key].value
      form.querySelector('[data-clear-pay="' + key + '"]').hidden = !f[key].value
    }
    f.until.min = draft.date
    for (const b of buttons)
      b.setAttribute('aria-pressed', String(b.dataset.cycle === draft.work + '/' + draft.rest))
    const preview = form.querySelector('.rotation-preview')
    const days = previewDays(draft)
    const night = draft.to && draft.from >= draft.to
    preview.innerHTML = days.length
      ? `
     <div class="rotation-key"><span>${t('workDays')}</span><span>${t('restDays')}</span>${days.some((d) => d.type === 'off' || d.type === 'sick') ? '<span class="absence-key">' + t('absences') + '</span>' : ''}${night ? '<span>+1 · ' + t('night') + '</span>' : ''}</div>
     <div class="rotation-grid">${days
       .map(
         ({
           date,
           type,
         }) => `<time datetime="${date}" class="${type || 'outside'}" aria-label="${fmt(date)} ${type ? t(type === 'work' ? 'workDays' : type === 'rest' ? 'restDays' : type) : ''}">
       <small>${fmt(date, { weekday: 'short' })}</small>${Number(date.slice(8))}</time>`,
       )
       .join('')}</div>`
      : ''
  }
  for (const button of form.querySelectorAll('[data-clear-pay]'))
    button.onclick = () => {
      const key = button.dataset.clearPay
      f[key].value = ''
      f[key + 'Monthly'].checked = false
      refresh()
    }
  for (const button of buttons)
    button.onclick = () => {
      const [work, rest] = button.dataset.cycle.split('/')
      f.work.value = work
      f.rest.value = rest
      refresh()
    }
  form.oninput = refresh
  form.onchange = refresh
  form.onsubmit = (e) => {
    e.preventDefault()
    const draft = read()
    if (!validRotation(draft)) return alert(t('error'))
    if (save(draft)) dialog.close()
  }
  refresh()
  showDialog(dialog, backButton)
}

export function openAbsence({ dialog, rule, date, rows, t, esc, save, backButton }) {
  dialog.classList.add('rotation-dialog')
  dialog.setAttribute('aria-labelledby', 'rotation-title')
  dialog.innerHTML = `<form id="absence-form">
    <h2 id="rotation-title">${t('absenceTitle')}</h2>
    <small class="schedule-name">${esc(rule.name)} · ${hours(rule)}</small>
    <label>${t('date')}<input type="date" name="date" required min="${rule.date}" value="${date}"></label>
    <div class="tabs rotation-cycles">
      <button type="button" data-kind="off">${t('off')}</button>
      <button type="button" data-kind="sick">${t('sick')}</button>
    </div>
    <small class="rotation-hint" role="status"></small>
    <button class="link" type="button" id="restore-shift">${t('restoreShift')}</button>
    <div class="flex"><button type="button" class="link" data-a="close">${t('cancel')}</button><button class="primary">${t('save')}</button></div>
  </form>`
  const form = dialog.querySelector('form')
  const field = form.elements.date
  const restore = form.querySelector('#restore-shift')
  const buttons = form.querySelectorAll('[data-kind]')
  let choice
  function choose(kind) {
    choice = kind
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.kind === choice))
  }
  function refresh() {
    const type = editableDay(rule, field.value, rows)
    const locked = !type || type === 'recorded'
    form.querySelector('.primary').disabled = locked
    for (const button of buttons) button.disabled = locked
    restore.hidden = locked || type === 'work'
    choose(type === 'sick' ? 'sick' : 'off')
    form.querySelector('[role=status]').textContent = t(
      !type ? 'notScheduled' : locked ? 'alreadyWorked' : 'absenceHint',
    )
  }
  for (const button of buttons) button.onclick = () => choose(button.dataset.kind)
  field.oninput = field.onchange = refresh
  restore.onclick = () => {
    if (save(field.value, 'work')) dialog.close()
  }
  form.onsubmit = (e) => {
    e.preventDefault()
    if (save(field.value, choice)) dialog.close()
  }
  refresh()
  showDialog(dialog, backButton)
}

function showDialog(dialog, backButton) {
  const close = () => dialog.close()
  dialog.addEventListener(
    'close',
    () => {
      backButton?.offClick(close)
      backButton?.hide()
      dialog.classList.remove('rotation-dialog')
      dialog.removeAttribute('aria-labelledby')
      dialog.replaceChildren()
    },
    { once: true },
  )
  dialog.showModal()
  dialog.scrollTop = 0
  backButton?.onClick(close)
  backButton?.show()
}
