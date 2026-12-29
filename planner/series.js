import { frequencyLabel } from './schedule-form.js'

const icon = (path) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`

export function seriesButton(t, kind) {
  const label = t(kind === 'regular' ? 'seriesIncome' : 'payments')
  return `<button type="button" class="series-open link" data-a="series" data-kind="${kind}"
    aria-label="${t('repeats')} · ${label}" title="${t('seriesManage')}" aria-haspopup="dialog" aria-controls="modal">
    ${icon('M16 3l4 4-4 4M20 7H8a5 5 0 0 0-5 5M8 21l-4-4 4-4M4 17h12a5 5 0 0 0 5-5')}${t('repeats')}
  </button>`
}

export function openSeries({ dialog, t, esc, money, fmt, list, stop, backButton, kind }) {
  const incomeFirst = kind === 'regular'
  let selected = null
  let scroll = 0
  const close = () => dialog.close()
  const formatDate = (date) => fmt(date, { day: 'numeric', month: 'short', year: 'numeric' })
  dialog.classList.add('series-dialog')
  dialog.setAttribute('aria-labelledby', 'series-heading')
  dialog.innerHTML = `<div class="settings-head flex">
    <h2 id="series-heading"></h2>
    <button type="button" id="series-close" aria-label="${t('close')}" autofocus>${icon('M6 6l12 12M6 18 18 6')}</button>
  </div>
  <div class="series-body"></div>`
  const heading = dialog.querySelector('h2')
  const body = dialog.querySelector('.series-body')
  const closeButton = dialog.querySelector('#series-close')
  closeButton.onclick = close

  function summary({ plan, config }) {
    const incoming = plan.kind === 'regular'
    return `<div class="flex series-summary">
      <b class="grow">${esc(plan.name)}</b>
      <b class="${incoming ? 'series-in' : 'series-out'}">${incoming ? '+' : '−'} ${money(plan.amount, plan.cur)}</b>
    </div><small>${frequencyLabel(config, t)}</small>`
  }

  function showList(message = '') {
    const previous = selected
    selected = null
    const entries = list()
    heading.textContent = t('seriesHeading')
    body.innerHTML = '<div role="status" class="series-status"></div>'
    const status = body.firstElementChild
    status.textContent = message
    if (!entries.length) {
      body.insertAdjacentHTML('beforeend', `<p class="empty">${t('seriesEmpty')}</p>`)
    }
    for (const incoming of [incomeFirst, !incomeFirst]) {
      const group = entries.filter(({ plan }) => (plan.kind === 'regular') === incoming)
      if (!group.length) continue
      const section = document.createElement('section')
      section.innerHTML = `<h3>${t(incoming ? 'seriesIncome' : 'payments')} · ${group.length}</h3>`
      for (const entry of group) {
        const row = document.createElement('div')
        row.className = 'series-row'
        row.innerHTML = `${summary(entry)}
          <div class="flex"><small>${t('seriesNext')} · ${formatDate(entry.due)}</small>
          <button type="button" class="series-cancel" aria-label="${t('cancelSeries')} · ${esc(entry.plan.name)}">${t('cancelAction')}</button></div>`
        const button = row.querySelector('button')
        button.onclick = () => confirmStop(entry)
        if (previous?.plan === entry.plan) button.dataset.returnFocus = 'true'
        section.append(row)
      }
      body.append(section)
    }
    dialog.scrollTop = message ? 0 : scroll
    if (dialog.open) (body.querySelector('[data-return-focus]') || closeButton).focus({ preventScroll: true })
  }

  function confirmStop(entry) {
    scroll = dialog.scrollTop
    selected = entry
    heading.textContent = t('cancelSeriesQ')
    body.innerHTML = `<section class="series-confirm">
      ${summary(entry)}
      <p>${t('seriesCutoff').replace('{0}', formatDate(entry.due))}</p>
      <small>${t('changeHint')}</small>
    </section>
    <div class="flex series-controls">
      <button type="button" id="series-back">${t('seriesBack')}</button>
      <button type="button" id="series-confirm">${t('cancelSeries')}</button>
    </div>`
    const back = body.querySelector('#series-back')
    back.onclick = () => showList()
    body.querySelector('#series-confirm').onclick = () => {
      if (!dialog.open || entry !== selected) return
      if (stop(entry)) showList(t('seriesStopped') + ' · ' + entry.plan.name)
    }
    dialog.scrollTop = 0
    back.focus({ preventScroll: true })
  }

  const back = () => (selected ? showList() : close())
  const onCancel = (event) => {
    event.preventDefault()
    back()
  }
  dialog.addEventListener('cancel', onCancel)
  dialog.addEventListener(
    'close',
    () => {
      dialog.removeEventListener('cancel', onCancel)
      backButton?.offClick(back)
      backButton?.hide()
      dialog.classList.remove('series-dialog')
      dialog.removeAttribute('aria-labelledby')
      dialog.replaceChildren()
      document.querySelector(`[data-a="series"][data-kind="${kind}"]`)?.focus({ preventScroll: true })
    },
    { once: true },
  )
  showList()
  dialog.showModal()
  backButton?.onClick(back)
  backButton?.show()
}
