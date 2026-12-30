import { currencySymbol, langs } from './i18n.js?v=rights11'
import { curr, legacy } from './finance.js'

import { supportEmail, privacyText, termsText } from './privacy.js?v=rights11'
const icons = {
  settings:
    'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 1 0 0-7M10 2h4l.5 2.5 1.7.7L18.3 4 21 6.7l-1.3 2.1.8 1.7 2.5.5v3l-2.5.5-.8 1.7 1.3 2.1-2.7 2.7-2.1-1.3-1.7.8L14 23h-4l-.5-2.5-1.7-.8L5.7 21 3 18.3l1.3-2.1-.8-1.7L1 14v-3l2.5-.5.8-1.7L3 6.7 5.7 4l2.1 1.2 1.7-.7Z',
  close: 'M6 6l12 12M6 18 18 6',
  chevron: 'M9 6l6 6-6 6',
  mail: 'M3 5h18v14H3z M3 6l9 7 9-7',
  light:
    'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  dark: 'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z',
  refresh: 'M20 11a8 8 0 0 0-14-4L3 10m0-6v6h6m-5 3a8 8 0 0 0 14 4l3-3m0 6v-6h-6',
  account: 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2',
}
const icon = (name) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`

export function settingsButton(t) {
  return `<button id="open-settings" type="button" aria-haspopup="dialog" aria-controls="settings" aria-label="${t('settings')}" data-a="settings">${icon('settings')}<span>${t('settings')}</span></button>`
}

export function settingsView({ lang, cur, light, t }) {
  const options = (values, current, label = (x) => x) =>
    values.map((x) => `<option value="${x}" ${x === current ? 'selected' : ''}>${label(x)}</option>`).join('')
  const theme = (key, selected) =>
    `<button type="button" id="theme-${key}" aria-pressed="${selected}" data-a="theme:${key}">${icon(key)}${t(key)}</button>`
  return `<div class="settings-head flex"><h2 id="settings-title">${t('settings')}</h2>
  <button id="settings-close" type="button" autofocus data-a="close-settings" aria-label="${t('close')}">${icon('close')}</button></div>
 <div class="settings-content">
  <h3>${t('account')}</h3>
  <section class="account-card">
   <div class="account-identity"><span class="avatar">${icon('account')}</span><div id="account-status" role="status"></div></div>
   <div id="account"></div>
   <div id="reminders"></div>
   <div id="bot-choice"></div>
  </section>
  <h3>${t('appearance')}</h3>
  <section>
   <div role="group" aria-labelledby="theme-label"><div id="theme-label">${t('theme')}</div>
    <div class="themes">${theme('light', light)}${theme('dark', !light)}</div></div>
   <div class="preference"><label for="lang">${t('lang')}</label>
    <select id="lang">${options(Object.keys(langs), lang, (x) => langs[x])}</select></div>
   <div class="preference"><label for="cur">${t('currency')}</label>
    <select id="cur">${options(curr, cur, currencySymbol)}</select></div>
  </section>
  <h3 id="help-title">${t('help')}</h3>
  <section id="help" aria-labelledby="help-title">
    <button type="button" class="settings-item flex" id="open-intro" data-a="intro" aria-haspopup="dialog" aria-controls="welcome">${t('intro')}${icon('chevron')}</button>
    <a class="settings-item flex" href="mailto:${supportEmail}">
      <span>${t('contactDeveloper')}<small>${supportEmail}</small></span>${icon('mail')}
    </a>
    <button type="button" class="settings-item flex" id="open-privacy" data-a="privacy" aria-haspopup="dialog" aria-controls="privacy">${t('privacyPolicy')}${icon('chevron')}</button>
    <button type="button" class="settings-item flex" id="open-terms" data-a="terms" aria-haspopup="dialog" aria-controls="privacy">${t('terms')}${icon('chevron')}</button>
  </section>
  <h3 id="rights-title">${t('dataRights')}</h3>
  <section id="rights" aria-labelledby="rights-title">
    <button type="button" class="settings-item flex" data-a="download"><span>${t('downloadData')}<small>${t('downloadHint')}</small></span>${icon('chevron')}</button>
    <details id="device-history" hidden><summary>${t('deviceHistory')}</summary><small>${t('historyHint')}</small><div id="copy-actions"></div></details>
    <button type="button" class="settings-item flex" id="open-erase" data-a="erase" aria-haspopup="dialog" aria-controls="privacy">${t('requestErase')}${icon('chevron')}</button>
  </section>
  <div class="flex quotes-head"><h3>${t('ratesLast')}</h3>
   <button type="button" data-a="rates" aria-label="${t('refresh')}" title="${t('refresh')}">${icon('refresh')}</button></div>
  <section id="quotes" aria-live="polite"></section>
  <h3 id="cleanup-title">${t('cleanup')}</h3>
  <section id="cleanup" aria-labelledby="cleanup-title">
    ${['balance', 'tasks', 'work']
      .map(
        (kind) => `<button type="button" class="settings-item flex" data-clear="${kind}">
      ${t('clear_' + kind)}${icon('chevron')}</button>`,
      )
      .join('')}
  </section>
  <div id="cleanup-status" role="status"></div>
 </div>`
}

export function privacyView(lang, t, action, canRequest, request) {
  const mail =
    'mailto:' +
    supportEmail +
    '?subject=' +
    encodeURIComponent(t('requestErase')) +
    '&body=' +
    encodeURIComponent(t('eraseBody') + (request ? '\n' + t('eraseRef') + ' ' + request.id : ''))
  const title = { privacy: 'privacyPolicy', terms: 'terms', erase: 'requestErase' }[action]
  const content =
    action === 'erase'
      ? `<article class="privacy-text erase-request"><p>${t('eraseHint')}</p>
        ${canRequest ? '<p>' + t('eraseExplain') + '</p>' : ''}
        ${request ? '<strong>' + t('eraseRef') + '</strong><code>' + request.id + '</code>' : ''}
        ${!canRequest || request ? '<a href="' + mail + '">' + t('openMail') + '</a>' : ''}
        <small>${supportEmail}</small>
        ${canRequest ? '<button class="full" data-a="erase-action">' + t(request ? 'eraseCancel' : 'eraseRegister') + '</button>' : ''}</article>`
      : action === 'terms'
        ? termsText(lang)
        : privacyText(lang)
  return `<div class="settings-head flex"><h2 id="privacy-title">${t(title)}</h2>
    <button type="button" autofocus data-a="close-privacy" aria-label="${t('close')}">${icon('close')}</button></div>
    ${content}`
}

export function welcomeView(t, icon, replay) {
  const sections = ['cal', 'work', 'budget'].map(
    (key) => `<li><span aria-hidden="true">${icon(key)}</span>
      <div><strong>${t(key)}</strong><p>${t('intro_' + key)}</p></div></li>`,
  )
  return `<h2 id="welcome-title">${t('welcome')}</h2>
    <ul>${sections.join('')}</ul>
    <form method="dialog">
      <button class="primary" value="${replay ? 'back' : 'task'}">${t(replay ? 'backToSettings' : 'introTask')}</button>
      ${replay ? '' : `<button class="link" value="skip">${t('skipIntro')}</button>`}
    </form>`
}

export function ratesView({ quotes, status }, lang, t, codes) {
  if (status) return `<small>${t(status)}</small>`
  const number = new Intl.NumberFormat(lang, { minimumFractionDigits: 2, maximumFractionDigits: 6 })
  const date = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short', year: 'numeric' })
  const rows = legacy
    .filter((c) => c !== 'EUR' && (curr.includes(c) || codes.has(c)))
    .map((code) => {
      const q = quotes.get(code)
      return `<div class="quote"><b>${currencySymbol(code)}</b><small>${q ? date.format(new Date(q.date + 'T12:00')) : t('ratesMissing')}</small><strong>${q ? number.format(q.rate) : '—'}</strong></div>`
    })
  return `<div class="flex"><b>1 ${currencySymbol('EUR')}</b><small>Frankfurter</small></div>${rows.join('')}`
}
