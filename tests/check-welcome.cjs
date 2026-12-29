const assert = require('node:assert/strict')
const path = require('node:path')
const root = path.join(__dirname, '..')
const languages = {
  ru: ['С чего начать', 'Написать разработчику', 'Подключить Google', 'Выбрать аккаунт Google'],
  uk: ['З чого почати', 'Написати розробнику', 'Підключити Google', 'Вибрати обліковий запис Google'],
  en: ['Getting started', 'Email the developer', 'Connect Google', 'Choose a Google account'],
  fr: ['Premiers pas', 'Contacter le développeur', 'Associer Google', 'Choisir un compte Google'],
}
const preview = (page, name) =>
  process.env.PREVIEW_DIR && page.screenshot({ path: path.join(process.env.PREVIEW_DIR, name + '.png') })
async function fits(page, selector) {
  const fits = await page
    .locator(selector)
    .evaluate(
      (el) => el.scrollWidth <= el.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1,
    )
  assert.ok(fits, selector + ' has horizontal overflow')
}

async function firstLaunch(page, telegram) {
  await page.waitForSelector('#welcome[open]')
  assert.equal(await page.textContent('#welcome-title'), languages[telegram ? 'uk' : 'ru'][0])
  assert.equal(await page.locator('#welcome li').count(), 3)
  await preview(page, telegram ? 'welcome-uk' : 'welcome-ru')
  if (telegram) {
    await page.click('#welcome .primary')
    await page.waitForSelector('#entry')
    assert.equal(await page.inputValue('#entry [name=name]'), '')
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => window.testLinked && window.testDocument)
    const data = await page.evaluate(() => JSON.parse(window.testDocument.payload))
    assert.equal(data.lang, 'uk')
    assert.deepEqual(data.tasks, [])
    assert.ok(!('welcome' in data))
    await page.click('#open-settings')
    await page.click('#open-intro')
    await page.evaluate(() => window.back())
    await page.waitForSelector('#welcome', { state: 'hidden' })
    assert.ok(await page.isVisible('#settings'))
    await page.waitForFunction(() => document.activeElement?.id === 'open-intro')
    await page.click('#theme-light')
    await page.selectOption('#lang', 'fr')
    await page.click('[data-a=cloud-google]')
    await page.waitForFunction(() => window.testLink)
    assert.match(await page.evaluate(() => window.testLink), /google\.html\?lang=fr&theme=light#[\da-f]{64}$/)
    await page.evaluate(() => window.back())
    await page.waitForSelector('#settings', { state: 'hidden' })
    assert.equal(await page.evaluate(() => localStorage.getItem('planner.welcome.v1.tg.99')), 'true')
  } else {
    await page.click('#welcome .link')
    await page.reload()
    await page.click('#open-settings')
    assert.ok(await page.isHidden('#welcome'))
    assert.equal(await page.evaluate(() => localStorage.getItem('planner.offline.v2')), null)
    for (const [lang, [title, contact]] of Object.entries(languages)) {
      await page.selectOption('#lang', lang)
      const link = page.locator('#help a')
      assert.equal(await link.getAttribute('href'), 'mailto:Artem.liubchenko.fr@gmail.com')
      assert.ok((await link.innerText()).includes(contact))
      for (const theme of ['light', 'dark']) {
        await page.click('#theme-' + theme)
        for (const width of [320, 390, 1280]) {
          await page.setViewportSize({ width, height: width === 320 ? 568 : 810 })
          await fits(page, '#settings')
          await page.click('#open-intro')
          await fits(page, '#welcome')
          assert.equal(await page.textContent('#welcome-title'), title)
          assert.doesNotMatch(await page.innerText('#welcome'), /undefined/)
          assert.equal(await page.locator('#welcome button').count(), 1)
          if (width === 390 && theme === 'light' && lang === 'ru') await preview(page, 'intro-light')
          if (width === 320) await page.keyboard.press('Escape')
          else await page.click('#welcome .primary')
          await page.waitForSelector('#welcome', { state: 'hidden' })
          assert.ok(await page.isVisible('#settings'))
          if (width === 390 && theme === 'dark' && lang === 'ru') {
            await page.locator('#help').evaluate((el) => el.scrollIntoView({ block: 'center' }))
            await preview(page, 'help-ru')
          }
        }
      }
    }
  }
}

async function googleLink(browser) {
  const page = await browser.newPage({ locale: 'fr-FR' })
  page.setDefaultTimeout(4000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const code = 'a'.repeat(64)
  const url = 'https://planner.test/google.html'
  const firebase = {
    app: 'export const initializeApp=()=>({})',
    auth: `export const initializeAuth=()=>({}),signOut=async()=>window.signedOut=true
      export class GoogleAuthProvider {setCustomParameters(params){window.params=params}}
      export async function signInWithPopup(auth) {
        window.authLang=auth.languageCode
        if(window.fail) throw new Error('cancel')
        return {user:{uid:'fake',email:'test@example.org'}}
      }`,
    firestore: `export const getFirestore=()=>({}),doc=(_,collection,id)=>collection+'/'+id
      export async function updateDoc(path,data){
        if(window.expired)throw {code:'permission-denied'}
        window.saved={path,data}
      }`,
  }
  let offline = false
  await page.route('**/*', (route) => {
    const req = new URL(route.request().url())
    const js = (body) =>
      route.fulfill({ contentType: 'text/javascript', body, headers: { 'access-control-allow-origin': '*' } })
    if (req.hostname === 'www.gstatic.com')
      return offline ? route.abort() : js(firebase[req.pathname.match(/firebase-(\w+)\.js/)[1]])
    if (req.hostname !== 'planner.test') return route.abort()
    if (req.pathname.endsWith('-config.js')) return js('')
    return route.fulfill({ path: path.join(root, req.pathname) })
  })
  for (const [lang, [, , heading, choose]] of Object.entries(languages)) {
    for (const theme of ['light', 'dark']) {
      await page.goto(url + '?lang=' + lang + '&theme=' + theme + '#' + code)
      await page.waitForSelector('button:enabled')
      assert.equal(page.url(), url)
      assert.equal(await page.title(), heading)
      assert.equal(await page.innerText('button'), choose)
      assert.equal(await page.getAttribute('html', 'lang'), lang)
      assert.equal(await page.evaluate(() => document.body.classList.contains('light')), theme === 'light')
      for (const width of [320, 390, 1280]) {
        await page.setViewportSize({ width, height: 780 })
        await fits(page, 'section')
        if (lang === 'uk' && theme === 'light' && width === 390) await preview(page, 'google-uk')
      }
      const hint = await page.innerText('#info')
      assert.match(hint, /Telegram/)
      await page.evaluate(() => (window.fail = true))
      await page.click('button')
      await page.waitForSelector('button:enabled')
      assert.notEqual(await page.innerText('#info'), hint)
      await page.evaluate(() => (window.fail = false))
      await page.click('button')
      await page.waitForSelector('button', { state: 'hidden' })
      assert.match(await page.innerText('#info'), /test@example.org/)
      assert.deepEqual(
        await page.evaluate(() => [window.params, window.authLang, window.saved, window.signedOut]),
        [
          { prompt: 'select_account', hl: lang },
          lang,
          { path: 'linkRequests/' + code, data: { google: 'fake', email: 'test@example.org' } },
          true,
        ],
      )
    }
  }
  // Open the legacy link in a fresh document. A hash-only navigation wouldn't reload the module.
  await page.goto('about:blank')
  await page.goto(url + '#' + code)
  await page.waitForSelector('button:enabled')
  assert.equal(await page.title(), languages.fr[2])
  await page.evaluate(() => (window.expired = true))
  await page.click('button')
  await page.waitForSelector('button', { state: 'hidden' })
  assert.match(await page.innerText('#info'), /expiré/)
  await page.goto(url + '?lang=uk#short')
  assert.match(await page.innerText('#info'), /недійсне/)
  assert.ok(await page.isHidden('button'))
  offline = true
  await page.goto(url + '?lang=en#' + code)
  await page.getByText('Check your connection', { exact: false }).waitFor()
  assert.deepEqual(errors, [])
  await page.close()
}

module.exports = async function checkWelcome(browser, run) {
  for (const telegram of [true, false]) {
    await run(browser, telegram, { newDevice: true, newAccount: true, locale: 'ru-RU', check: firstLaunch })
    await run(browser, telegram, {
      newDevice: telegram,
      check: async (page) => {
        if (telegram) await page.waitForFunction(() => window.testLinked)
        await page.click('#open-settings')
        assert.ok(await page.isHidden('#welcome'))
        assert.equal(
          await page.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith('planner.welcome.'))),
          false,
        )
      },
    })
  }
  await googleLink(browser)
}
