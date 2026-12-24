import { plannedShifts, previewDays, validRotation } from './rotations.js'
import { today } from './finance.js'

const cycles = ['5/2', '2/2', '3/3', '1/3', '4/2']
const hours = (r) => r.from + '–' + r.to + (r.from >= r.to ? ' (+1)' : '')

export function rotationPanel({ book, month, cur, t, fmt, btn, esc, duration }) {
  const rules = (book.rotations || []).filter((r) => r.cur === cur && !r.stop && validRotation(r))
  const planned = plannedShifts(book, month, cur)
  const date = (d) => fmt(d, { day: 'numeric', month: 'short', year: 'numeric' })
  const rows = rules
    .map((r) => {
      const shifts = planned.filter((p) => p.rotationId === r.id)
      const mins = shifts.reduce((sum, p) => sum + p.minutes, 0)
      const next = shifts.find((p) => p.date >= today()) || shifts[0]
      return `<div class="rotation-row">
      <div class="flex"><b class="grow">${esc(r.name)}</b><b class="cycle-badge">${r.work}/${r.rest}</b></div>
      <small>${hours(r)} · ${date(r.date)}${r.until ? ' – ' + date(r.until) : ''}</small>
      ${mins ? '<small>' + t('scheduledHours') + ' · ' + duration(mins, true) + '</small>' : ''}
      <div class="flex wrap">${next ? btn('rotation-day:' + next.date, t('cal')) : ''}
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
    <label>${t('rate')} · ${r.cur}<input name="rate" type="number" min="0" max="999999999" step="0.01" inputmode="decimal" placeholder="0" value="${r.rate ? r.rate / 100 : ''}"></label>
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
  })
  const buttons = form.querySelectorAll('[data-cycle]')
  const refresh = () => {
    const draft = read()
    f.until.min = draft.date
    for (const b of buttons)
      b.setAttribute('aria-pressed', String(b.dataset.cycle === draft.work + '/' + draft.rest))
    const preview = form.querySelector('.rotation-preview')
    const days = previewDays(draft)
    const night = draft.to && draft.from >= draft.to
    preview.innerHTML = days.length
      ? `
     <div class="rotation-key"><span>${t('workDays')}</span><span>${t('restDays')}</span>${night ? '<span>+1 · ' + t('night') + '</span>' : ''}</div>
     <div class="rotation-grid">${days
       .map(
         ({
           date,
           type,
         }) => `<time datetime="${date}" class="${type || 'outside'}" aria-label="${fmt(date)} ${type ? t(type === 'work' ? 'workDays' : 'restDays') : ''}">
       <small>${fmt(date, { weekday: 'short' })}</small>${Number(date.slice(8))}</time>`,
       )
       .join('')}</div>`
      : ''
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
  refresh()
  dialog.showModal()
  dialog.scrollTop = 0
  backButton?.onClick(close)
  backButton?.show()
}
