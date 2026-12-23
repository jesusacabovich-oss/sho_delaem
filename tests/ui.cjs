// Run with Node and Playwright installed. All HTTP requests are intercepted.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const path = require('node:path')
const root = path.join(__dirname, '..')
const origin = 'https://planner.test/'
const fixture = {
  rows: [
    { date: '2026-03-04', cur: 'EUR', amount: 20000, name: 'Salary', id: 10 },
    { date: '2026-03-05', cur: 'USD', amount: -6000, name: 'Travel', id: 11 },
  ],
  limits: {},
  plans: [],
}
const snapshot = {
  tasks: [],
  pending: [],
  lastBatch: [],
  book: fixture,
  lang: 'ru',
  cur: 'EUR',
  light: false,
  month: '2026-03',
}
const firebaseStub = {
  app: 'export const initializeApp=()=>({})',
  auth: `
 export const getAuth=()=>({}), setPersistence=()=>{}, signInWithCustomToken=()=>{}
 export function onAuthStateChanged(auth,callback) {
   callback(window.Telegram?{uid:'tg-42-99',getIdToken:async()=>'mock'}:null)
 }
 `,
  firestore: `
 export const getFirestore=()=>({}),doc=(_,collection,id)=>collection+'/'+id
 const docSnap=()=>({data:()=>window.testDocument,exists:()=>true})
 export const getDocFromServer=async()=>docSnap()
 export function onSnapshot(path,...args) {
  if(path.startsWith("linkedGoogle/")){
   window.testLinked=account=>args[0]({data:()=>account})
   window.testLinked(null)
  }
  return ()=>{}
 }
 export const runTransaction=(_,work)=>work({get:docSnap,set:(ref,value)=>window.testDocument=value})
 export const serverTimestamp=()=>123,setDoc=async()=>{}
 `,
}
async function run(browser, telegram) {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } })
  page.setDefaultTimeout(4000)
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  let requests = 0,
    reminders = 0,
    failRates = false
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    const js = (body) =>
      route.fulfill({ contentType: 'text/javascript', body, headers: { 'access-control-allow-origin': '*' } })
    if (url.hostname === 'telegram.org')
      return js(
        telegram
          ? `window.Telegram={WebApp:{platform:'ios',initData:'test',initDataUnsafe:{user:{id:99}},ready(){},expand(){},isVersionAtLeast(){return true},BackButton:{onClick(fn){window.back=fn},offClick(){delete window.back},show(){},hide(){}},openLink(url){window.testLink=url}}}`
          : '',
      )
    if (url.hostname === 'www.gstatic.com')
      return js(firebaseStub[url.pathname.match(/firebase-(\w+)\.js/)[1]])
    if (url.hostname === 'api.frankfurter.dev') {
      requests++
      return route.fulfill({
        headers: { 'access-control-allow-origin': '*' },
        status: failRates ? 503 : 200,
        json: ['USD', 'PLN', 'UAH'].map((quote, i) => ({
          quote,
          date: '2026-03-05',
          base: 'EUR',
          rate: [1.2, 4, 50][i],
        })),
      })
    }
    if (url.origin + '/' !== origin) return route.abort()
    if (url.pathname === '/firebase-config.js')
      return js('window.firebaseConfig={apiKey:"test",authDomain:"test",projectId:"test",appId:"test"}')
    if (url.pathname === '/telegram-config.js') return js('window.telegramLoginUrl="/login"')
    if (url.pathname === '/login') {
      if (route.request().postDataJSON().batch) {
        reminders++
        return route.fulfill({ json: { saved: true } })
      }
      return route.fulfill({ json: { token: 'test', uid: 'tg-42-99' } })
    }
    if (url.pathname === '/planner.html' || /^\/planner\/[\w-]+\.(js|css)$/.test(url.pathname))
      return route.fulfill({ path: path.join(root, url.pathname) })
    return route.abort()
  })
  await page.addInitScript((data) => {
    window.testDocument = { rev: 1, payload: JSON.stringify(data) }
    if (!localStorage.length) {
      localStorage.setItem('planner.accounts.v3', JSON.stringify(data.book))
      localStorage.setItem('planner.prefs.v3', JSON.stringify({ month: data.month }))
    }
  }, snapshot)
  await page.goto(origin + 'planner.html')
  const click = (a) => page.click('[data-a="' + a + '"]')
  const open = () => click('settings')
  const close = () => click('close-settings')
  const visible = (selector) => page.waitForSelector(selector)
  await visible('#open-settings')
  assert.equal(requests, 0)
  if (telegram) {
    await page.waitForFunction(() => document.querySelector('#month')?.value === '2026-03')
    await click('new')
    await page.fill('input[name=name]', 'Test reminder')
    await page.click('#entry .primary')
    await page.waitForFunction(() => window.testDocument.rev >= 3)
    assert.equal(reminders, 1)
    await open()
    await click('cloud-google')
    await page.waitForFunction(() => window.testLink)
    assert.match(await page.evaluate(() => window.testLink), /google\.html#[\da-f]{64}$/)
    await page.evaluate(() => window.testLinked({ email: 'tester@example.org' }))
    await visible('[data-a=cloud-disconnect]')
    assert.match(await page.textContent('#account-status'), /tester@example.org/)
    await click('theme:light')
    await page.waitForFunction(() => JSON.parse(window.testDocument.payload).light)
    assert.equal(
      await page.evaluate(() => JSON.parse(window.testDocument.payload).tasks[0].title),
      'Test reminder',
    )
    await page.evaluate(() => window.back())
    await page.waitForSelector('#settings', { state: 'hidden' })
    assert.equal(reminders, 1)
    if (process.env.PREVIEW_DIR)
      await page.screenshot({ path: path.join(process.env.PREVIEW_DIR, 'planner-overview.png') })
  } else {
    await open()
    await visible('#quotes .quote')
    await visible('[data-a=cloud-in]')
    if (process.env.PREVIEW_DIR)
      await page.screenshot({ path: path.join(process.env.PREVIEW_DIR, 'planner-dark.png') })
    await click('theme:light')
    await page.selectOption('#lang', 'uk')
    assert.equal(await page.textContent('#settings-title'), 'Налаштування')
    await page.selectOption('#cur', 'USD')
    if (process.env.PREVIEW_DIR)
      await page.screenshot({ path: path.join(process.env.PREVIEW_DIR, 'planner-light.png') })
    await page.keyboard.press('Escape')
    await page.reload()
    await visible('body.light')
    assert.equal(await page.getAttribute('html', 'lang'), 'uk')
    await click('nav:budget')
    await page.waitForFunction(() => document.querySelector('#combined h2')?.textContent.includes('180'))
    assert.equal(requests, 2)
    await open()
    assert.equal(await page.inputValue('#cur'), 'USD')
    failRates = true
    await click('rates')
    await page.waitForFunction(() => document.querySelector('#quotes')?.textContent.includes('Немає курсу'))
    failRates = false
    await click('rates')
    await visible('#quotes .quote')
    assert.equal(requests, 4)
    await close()
    for (const name of ['tasks', 'cal', 'work', 'budget', 'overview']) {
      await click('nav:' + name)
      assert.equal(
        await page
          .locator('#app input[type=file],#app select,#app #account,#app [data-a=rates],#app [data-a=backup]')
          .count(),
        0,
      )
      await open()
      await visible('#lang')
      await close()
    }
    assert.equal(requests, 4)
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 800 })
      await open()
      for (const lang of ['fr', 'en', 'uk', 'ru']) {
        await page.selectOption('#lang', lang)
        assert.ok(
          await page.evaluate(() =>
            [document.documentElement, document.querySelector('#settings')].every(
              (el) => el.scrollWidth <= el.clientWidth + 1,
            ),
          ),
        )
      }
      if (width === 1280)
        if (process.env.PREVIEW_DIR)
          await page.screenshot({ path: path.join(process.env.PREVIEW_DIR, 'planner-desktop.png') })
      await close()
    }
    assert.deepEqual(
      await page.evaluate(() => JSON.parse(localStorage.getItem('planner.accounts.v3'))),
      fixture,
    )
    await click('nav:work')
    await click('shift')
    await page.fill('input[name=project]', 'Overnight')
    await page.fill('input[name=date]', '2026-03-31')
    await page.fill('input[name=from]', '23:30')
    await page.fill('input[name=to]', '01:00')
    await page.fill('input[name=rate]', '10.01')
    await page.click('#entry .primary')
    await visible('details summary')
    await page.click('details summary')
    await click('jump:2026-04 USD')
    assert.match(await page.textContent('#app'), /Overnight/)
    await click('nav:budget')
    await click('credit')
    await page.waitForFunction(() => document.querySelector('.income .value').textContent.includes('10,01'))
    assert.equal(await page.locator('input[type=file]').count(), 0)
  }
  assert.deepEqual(errors, [])
  await page.close()
}
;(async () => {
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROMIUM ||
      (require('node:fs').existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
    headless: true,
  })
  try {
    for (const telegram of [false, true]) {
      await run(browser, telegram)
      console.log(
        'PASS',
        telegram ? 'Telegram and reminder sync' : 'Settings, preferences, navigation, rates',
      )
    }
  } finally {
    await browser.close()
  }
})().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
