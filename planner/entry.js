import { langs, supportedLanguage, translate } from './i18n.js?v=rights11'
import {
  operator,
  locationLabel,
  privacyText,
  termsText,
  supportEmail,
  version,
} from './privacy.js?v=rights11'

const tg = window.Telegram?.WebApp
const user = tg?.initDataUnsafe?.user
const suffix = window.telegramLoginUrl && tg?.initData && user?.id ? '.tg.' + user.id : ''
const key = 'planner.terms.v1' + suffix
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}

const prefs = read('planner.prefs.v3' + suffix)
const accepted = read(key)
let lang = supportedLanguage(prefs?.lang, accepted?.lang, user?.language_code, navigator.language)
const t = (id) => translate(lang, id)
const app = document.getElementById('app')
const side = document.getElementById('side')

async function start() {
  try {
    await import('./app.js?v=rights11')
  } catch (error) {
    side.hidden = true
    app.innerHTML = `<section class="privacy-page"><p role="alert">${t('fail')}</p><button class="primary full">${t('retry')}</button></section>`
    app.querySelector('button').onclick = () => location.reload()
    throw error
  }
}

function notice() {
  document.documentElement.lang = lang
  document.title = t('planner')
  document.body.classList.toggle('light', prefs?.light ?? tg?.colorScheme === 'light')
  side.hidden = true
  app.className = 'first-use'
  app.innerHTML = `<section>
    <div class="flex wrap"><h2>${t('beforeStart')}</h2>
      <select aria-label="${t('lang')}" id="notice-lang"></select></div>
    <small>${operator} · ${locationLabel[lang]}</small>
    <p>${t('entryNote')}</p><p>${t('entryChoice')}</p>
    <details><summary>${t('privacyPolicy')}</summary>${privacyText(lang)}</details>
    <details><summary>${t('terms')}</summary>${termsText(lang)}</details>
    <form id="consent"><label><input type="checkbox" required id="accept-terms">${t('acceptTerms')}</label>
      <button class="primary full" disabled>${t('openPlanner')}</button></form>
    <small>${t('noEntry')} <a href="mailto:${supportEmail}">${supportEmail}</a></small>
  </section>`
  const picker = document.getElementById('notice-lang')
  for (const [code, label] of Object.entries(langs)) picker.add(new Option(label, code, false, lang === code))
  picker.onchange = () => {
    lang = picker.value
    notice()
  }
  const form = document.getElementById('consent')
  const box = document.getElementById('accept-terms')
  box.onchange = () => {
    form.querySelector('button').disabled = !box.checked
  }
  form.onsubmit = (event) => {
    event.preventDefault()
    if (!box.checked) return
    try {
      localStorage.setItem(key, JSON.stringify({ version, lang, at: new Date().toISOString() }))
    } catch {}
    app.replaceChildren()
    app.className = ''
    side.hidden = false
    window.scrollTo(0, 0)
    start()
  }
}

if (accepted?.version === version) start()
else {
  notice()
  tg?.ready?.()
  tg?.expand?.()
}
