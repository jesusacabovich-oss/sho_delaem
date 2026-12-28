import { dateText, period, planLink, rangeText, projectPlans, validPeriod } from './plan-link.js'
import { clockText } from './task-time.js'

const icon = (path) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`
const shareIcon = icon('M12 15V3m-5 5 5-5 5 5M6 11H4v10h16V11h-2')
const copyIcon = icon('M9 8h11v13H9zM15 5V3H4v13h2')
const closeIcon = icon('M6 6l12 12M6 18 18 6')

export function calendarShareButton(t) {
  return `<button type="button" class="calendar-share" data-a="share-plans" aria-label="${t('sharePlans')}" aria-haspopup="dialog">${shareIcon}${t('planShare')}</button>`
}

// Keep only the selected snapshot in memory. All messaging actions require a
// separate click, so preparing the preview never contacts a messenger.
export function openPlanShare({ dialog, tasks, anchor, lang, t, tg, backButton }) {
  const presets = ['planDay', 'planWeek', 'month']
  dialog.classList.add('share-dialog')
  dialog.setAttribute('aria-labelledby', 'share-heading')
  dialog.innerHTML = `
 <div class="share-head flex">
  <h2 id="share-heading">${t('sharePlans')}</h2>
  <button type="button" id="share-close" aria-label="${t('close')}" autofocus>${closeIcon}</button>
 </div>
 <div class="share-content">
  <div class="tabs">${presets.map((p) => `<button type="button" data-period="${p}">${t(p)}</button>`).join('')}</div>
  <div class="share-dates">
   <label>${t('from')}<input type="date" id="share-from" required></label>
   <label>${t('planThrough')}<input type="date" id="share-to" required></label>
  </div>
  <div class="flex share-count"><b id="share-count" aria-live="polite"></b><button type="button" class="link" id="share-all"></button></div>
  <div id="share-preview"></div>
 </div>
 <div class="share-foot">
  <small>${t('planPrivacy')}</small>
  <div role="status" id="share-status"></div>
  <div id="share-targets" hidden>
   <b>${t('planChoose')}</b>
   <div class="share-options">
    <button id="share-telegram" type="button">${icon('M21 3 3 10l7 3 8-7-6 8 6 5z')}Telegram</button>
    <button id="share-whatsapp" type="button">${icon('M4 17a9 9 0 1 1 4 3l-5 1zM9 8q0 6 7 8')}WhatsApp</button>
   </div>
  </div>
  <button type="button" class="primary" id="share-send">${shareIcon}${t('planShare')}</button>
  <button type="button" class="link" id="share-copy">${copyIcon}${t('planCopy')}</button>
  <input id="share-manual" aria-label="${t('planCopy')}" readonly hidden>
 </div>`

  const el = (name) => dialog.querySelector('#share-' + name)
  const from = el('from'),
    to = el('to'),
    preview = el('preview'),
    all = el('all')
  const send = el('send'),
    copy = el('copy'),
    status = el('status'),
    targets = el('targets'),
    manual = el('manual')
  const excluded = new Set()
  const candidates = projectPlans(tasks)
  let entries = [],
    link = '',
    revision = 0
  const close = () => dialog.close()
  el('close').onclick = close
  const back = () => {
    if (targets.hidden) close()
    else {
      targets.hidden = true
      send.hidden = false
      send.focus()
    }
  }
  dialog.addEventListener(
    'close',
    () => {
      revision++
      backButton?.offClick(back)
      backButton?.hide()
      dialog.classList.remove('share-dialog')
      dialog.removeAttribute('aria-labelledby')
      dialog.replaceChildren()
    },
    { once: true },
  )

  function onRange() {
    for (const button of dialog.querySelectorAll('[data-period]')) {
      const [start, end] = period(anchor, button.dataset.period)
      button.setAttribute('aria-pressed', String(start === from.value && end === to.value))
    }
    entries = validPeriod(from.value, to.value)
      ? candidates.filter(([date]) => date >= from.value && date <= to.value)
      : []
    preview.replaceChildren()
    preview.classList.toggle(
      'has-interval',
      entries.some((entry) => entry[3]),
    )
    let previous
    const rows = document.createDocumentFragment()
    for (const entry of entries) {
      const [date, time, title, endTime] = entry
      if (date !== previous) {
        const header = document.createElement('h3')
        header.textContent = dateText(date, lang)
        rows.append(header)
        previous = date
      }
      const row = document.createElement('label')
      row.className = 'share-entry'
      row.innerHTML = '<input type="checkbox"><time></time><span dir="auto"></span>'
      const check = row.firstElementChild
      check.checked = !excluded.has(entry)
      const clock = row.querySelector('time')
      clock.dateTime = date + 'T' + time
      clock.textContent = clockText(time, endTime)
      row.lastElementChild.textContent = title
      check.onchange = () => {
        if (check.checked) excluded.delete(entry)
        else excluded.add(entry)
        prepare()
      }
      rows.append(row)
    }
    preview.append(rows)
    preview.scrollTop = 0
    prepare()
  }
  function preset(key) {
    const [start, end] = period(anchor, key)
    from.value = start
    to.value = end
    onRange()
  }
  async function prepare() {
    const rev = ++revision
    link = ''
    send.disabled = copy.disabled = true
    targets.hidden = manual.hidden = true
    manual.value = ''
    send.hidden = false
    status.textContent = ''
    const selected = entries.filter((item) => !excluded.has(item))
    el('count').textContent = t('planSelected') + ' · ' + selected.length + ' / ' + entries.length
    all.hidden = !entries.length
    all.textContent = t(selected.length === entries.length ? 'planNone' : 'planAll')
    if (!validPeriod(from.value, to.value)) {
      status.textContent = t('planInvalid')
      return
    }
    if (!selected.length) {
      status.textContent = t(entries.length ? 'planPick' : 'planEmpty')
      return
    }
    try {
      const url = await planLink(location.href, lang, from.value, to.value, selected)
      if (rev !== revision) return
      link = url
      send.disabled = copy.disabled = false
    } catch (e) {
      if (rev === revision) status.textContent = t(e.message === 'too-large' ? 'planLarge' : 'error')
    }
  }
  all.onclick = () => {
    const select = entries.some((entry) => excluded.has(entry))
    for (const entry of entries) {
      if (select) excluded.delete(entry)
      else excluded.add(entry)
    }
    for (const check of preview.querySelectorAll('input')) check.checked = select
    prepare()
  }
  for (const button of dialog.querySelectorAll('[data-period]'))
    button.onclick = () => preset(button.dataset.period)
  from.oninput = to.oninput = onRange
  const message = () => t('plansTitle') + ' · ' + rangeText(from.value, to.value, lang)
  const showTargets = () => {
    status.textContent = ''
    send.hidden = true
    targets.hidden = false
    el('telegram').focus()
  }
  send.onclick = async () => {
    if (!link) return
    const rev = revision
    const data = { title: message(), url: link }
    try {
      if (navigator.share && (!navigator.canShare || navigator.canShare(data))) {
        await navigator.share(data)
        return
      }
    } catch (e) {
      if (e.name === 'AbortError' || rev !== revision) return
    }
    showTargets()
  }
  function messenger(telegram) {
    if (!link) return
    const url = telegram
      ? 'https://t.me/share/url?url=' + encodeURIComponent(link) + '&text=' + encodeURIComponent(message())
      : 'https://wa.me/?text=' + encodeURIComponent(message() + '\n' + link)
    try {
      if (tg?.initData && telegram && tg.openTelegramLink) return tg.openTelegramLink(url)
      if (tg?.initData && tg.openLink) return tg.openLink(url)
    } catch {}
    window.open(url, '_blank', 'noopener,noreferrer')
  }
  el('telegram').onclick = () => messenger(true)
  el('whatsapp').onclick = () => messenger(false)
  copy.onclick = async () => {
    if (!link) return
    const rev = revision
    try {
      await navigator.clipboard.writeText(link)
    } catch {
      if (rev !== revision) return
      manual.value = link
      manual.hidden = false
      manual.focus()
      manual.select()
      try {
        if (!document.execCommand('copy')) throw Error()
      } catch {
        status.textContent = t('planManual')
        return
      }
      manual.hidden = true
      copy.focus()
    }
    if (rev === revision) status.textContent = t('planCopied')
  }
  manual.onclick = () => manual.select()
  preset('planWeek')
  dialog.showModal()
  backButton?.onClick(back)
  backButton?.show()
}
