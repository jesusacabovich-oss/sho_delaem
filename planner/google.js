import { supportedLanguage, translate } from './i18n.js?v=rights11'

const code = location.hash.slice(1)
const params = new URLSearchParams(location.search)
history.replaceState(null, '', location.pathname)
const lang = supportedLanguage(params.get('lang'), navigator.language)
const t = (key) => translate(lang, key)
const button = document.querySelector('button')
const info = document.getElementById('info')
document.documentElement.lang = lang
document.body.classList.toggle('light', params.get('theme') === 'light')
document.title = document.getElementById('heading').textContent = t('connectGoogle')
const policy = document.querySelector('.policy-link')
policy.textContent = t('privacyPolicy')
policy.href = `./privacy.html?lang=${lang}&theme=${document.body.classList.contains('light') ? 'light' : 'dark'}`

async function prepareLink() {
  info.textContent = t('googleHint')
  button.textContent = t('googleWait')
  button.hidden = false
  const path = 'https://www.gstatic.com/firebasejs/13.5.1/firebase-'
  const [app, A, F] = await Promise.all(['app', 'auth', 'firestore'].map((k) => import(path + k + '.js')))
  const instance = app.initializeApp(window.firebaseConfig, 'google-link')
  const auth = A.initializeAuth(instance, {
    persistence: A.inMemoryPersistence,
    popupRedirectResolver: A.browserPopupRedirectResolver,
  })
  auth.languageCode = lang
  const provider = new A.GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account', hl: lang })
  button.textContent = t('googleChoose')
  button.disabled = false
  button.onclick = async () => {
    button.disabled = true
    button.textContent = t('googleWait')
    info.textContent = t('googleHint')
    try {
      const { user } = await A.signInWithPopup(auth, provider)
      await F.updateDoc(F.doc(F.getFirestore(instance), 'linkRequests', code), {
        google: user.uid,
        email: user.email,
      })
      info.textContent = t('googleConfirm').replace('{email}', () => user.email)
      button.hidden = true
      if (window.telegramReturnUrl?.startsWith('https://t.me/')) location.replace(window.telegramReturnUrl)
    } catch (error) {
      button.hidden = ['permission-denied', 'not-found'].includes(error.code)
      info.textContent = t(button.hidden ? 'googleInvalid' : 'googleFailed')
    } finally {
      await A.signOut(auth).catch(() => {})
      button.textContent = t('googleChoose')
      button.disabled = false
    }
  }
}

if (/^[a-f0-9]{64}$/.test(code)) {
  prepareLink().catch(() => {
    info.textContent = t('googleOffline')
    button.hidden = true
  })
} else info.textContent = t('googleInvalid')
