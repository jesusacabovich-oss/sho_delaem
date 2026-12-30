// Run with Node and Playwright installed. All HTTP requests are intercepted.
const { chromium } = require('playwright')
const { seriesData, checkSeries } = require('./check-series.cjs')
const { pinData, checkShiftPins } = require('./check-shift-pins.cjs')
const { firstBudget, budgetLayout, locale } = require('./check-budget.cjs')
const dailyAgenda = require('./check-agenda.cjs')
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
  botConsent: { version: '2026-12-30', enabled: true, at: '2026-12-30T12:00:00Z' },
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
  if(path.startsWith("planners/")){
   window.testRemote=doc=>{
    window.testDocument=doc
    args[1]({...docSnap(),metadata:{hasPendingWrites:false,fromCache:false}})
   }
  }
  if(path.startsWith("linkedGoogle/")){
   window.testLinked=account=>args[0]({data:()=>account})
   window.testLinked(null)
  }
  return ()=>{}
 }
 export const runTransaction=(_,work)=>work({get:docSnap,set:(ref,value)=>{
   if(window.concurrentCommit) {
     window.testRemote(window.concurrentCommit(value))
     throw Error('concurrent write')
   }
   window.testDocument=value
 }})
 export const serverTimestamp=()=>123,setDoc=async()=>{}
 `,
}
async function run(browser, telegram, scenario) {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 }, locale: scenario?.locale })
  page.setDefaultTimeout(4000)
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  let requests = 0,
    reminders = 0,
    lastReminder,
    failRates = false
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    const js = (body) =>
      route.fulfill({ contentType: 'text/javascript', body, headers: { 'access-control-allow-origin': '*' } })
    if (url.hostname === 'telegram.org')
      return js(
        telegram
          ? `window.Telegram={WebApp:{platform:'ios',initData:'test',initDataUnsafe:{user:{id:99,language_code:'uk-UA'}},ready(){},expand(){},isVersionAtLeast(){return true},BackButton:{onClick(fn){window.back=fn},offClick(){delete window.back},show(){},hide(){}},openLink(url){window.testLink=url}}}`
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
        lastReminder = route.request().postDataJSON().batch.changes
        return route.fulfill({ json: { saved: true } })
      }
      return route.fulfill({ json: { token: 'test', uid: 'tg-42-99' } })
    }
    if (
      ['/planner.html', '/privacy.html', '/terms.html'].includes(url.pathname) ||
      /^\/planner\/[\w-]+\.(js|css)$/.test(url.pathname)
    )
      return route.fulfill({ path: path.join(root, url.pathname) })
    return route.abort()
  })
  if (scenario) await page.clock.setFixedTime(new Date('2026-12-24T12:00:00Z'))
  await page.addInitScript(
    ({ data, newDevice, newAccount }) => {
      if (!newAccount) window.testDocument = { rev: 1, payload: JSON.stringify(data) }
      if (newDevice) return
      if (!localStorage.length) {
        localStorage.setItem('planner.accounts.v3', JSON.stringify(data.book))
        if (data.tasks.length)
          localStorage.setItem('planner.offline.v2', JSON.stringify({ tasks: data.tasks }))
        localStorage.setItem('planner.prefs.v3', JSON.stringify({ month: data.month }))
      }
    },
    {
      data: scenario ? { ...snapshot, month: '2026-12', ...scenario.data } : snapshot,
      newDevice: scenario?.newDevice,
      newAccount: scenario?.newAccount,
    },
  )
  await page.goto(origin + 'planner.html')
  if (scenario?.before) await scenario.before(page)
  await page.check('#accept-terms')
  await page.click('#consent button')
  const click = (a) => page.click('[data-a="' + a + '"]')
  const open = () => click('settings')
  const close = () => click('close-settings')
  const visible = (selector) => page.waitForSelector(selector)
  await visible('#open-settings')
  assert.deepEqual(
    await page.locator('nav button').evaluateAll((buttons) => buttons.map((b) => b.dataset.a)),
    ['nav:cal', 'nav:work', 'nav:budget'],
  )
  assert.equal(await page.getAttribute('nav .active', 'data-a'), 'nav:cal')
  await visible('.pick.now')
  assert.equal(await page.isVisible('#month-summary'), false)
  assert.equal(requests, 0)
  if (scenario) {
    await scenario.check(page, telegram, () => lastReminder)
    assert.deepEqual(errors, [])
    await page.close()
    return
  }
  if (telegram) {
    await page.waitForFunction(() => window.testLinked)
    await visible('.pick.now')
    await page.click('.day-add summary')
    await click('new')
    await page.fill('input[name=name]', 'Встреча с друзьями')
    const start = page.locator('input[name=time]')
    const end = page.locator('input[name=endTime]')
    const preview = page.locator('#taskDuration')
    await end.fill('17:00')
    assert.equal(await start.evaluate((e) => e.checkValidity()), false)
    await start.fill('17:00')
    assert.equal(await end.evaluate((e) => e.checkValidity()), false)
    await page.click('#entry .primary')
    assert.ok(await page.isVisible('#entry'))
    await end.fill('20:00')
    await page.selectOption('select[name=rem]', '15')
    assert.equal(await preview.innerText(), '3 ч')
    assert.match(await page.textContent('#reminderTime'), /16:45/)
    await page.click('#entry h2')
    if (process.env.PREVIEW_DIR)
      await page.screenshot({ path: path.join(process.env.PREVIEW_DIR, 'task-editor.png') })
    await page.click('#entry .primary')
    await page.waitForFunction(() => window.testDocument.rev >= 3)
    assert.equal(reminders, 1)
    assert.equal(lastReminder[0].time, '17:00')
    assert.equal(lastReminder[0].remind, 15)
    assert.ok(!('endTime' in lastReminder[0]))
    assert.equal(await page.evaluate(() => JSON.parse(window.testDocument.payload).tasks[0].endTime), '20:00')
    assert.match(await page.innerText('#app'), /17:00–20:00/)
    assert.equal(await page.getAttribute('.pick.now', 'data-a'), 'day:' + lastReminder[0].date)
    await click('task-list')
    assert.ok(await page.isVisible('.task-list'))
    assert.match(await page.innerText('#app'), /17:00–20:00/)
    await click('nav:cal')
    assert.doesNotMatch(await page.innerText('.agenda .legend'), /Сегодня/)
    assert.equal(await page.locator('.agenda .legend .pin').count(), 4)
    await page.click('.agenda .grid .now')
    assert.match(await page.innerText('.agenda'), /17:00–20:00/)
    if (process.env.PREVIEW_DIR)
      await page.screenshot({ path: path.join(process.env.PREVIEW_DIR, 'task-calendar.png') })
    const edit = () => page.click('[data-a^="edit:"]')
    await edit()
    assert.equal(await end.inputValue(), '20:00')
    await end.fill('00:30')
    assert.match(await preview.innerText(), /7 ч 30 мин · Следующий день/)
    await page.click('#entry .primary')
    await page.waitForFunction(() => JSON.parse(window.testDocument.payload).tasks[0].endTime === '00:30')
    assert.match(await page.innerText('.agenda'), /17:00–00:30 \(\+1\)/)
    await edit()
    await page.click('#clearEnd')
    assert.equal(await start.inputValue(), '17:00')
    assert.equal(await end.inputValue(), '')
    assert.ok(await preview.isHidden())
    await page.click('#entry .primary')
    await page.waitForFunction(() => !('endTime' in JSON.parse(window.testDocument.payload).tasks[0]))
    assert.equal(await page.innerText('.task-clock'), '17:00')
    await click('nav:cal')
    await open()
    await click('cloud-google')
    await page.waitForFunction(() => window.testLink)
    assert.match(await page.evaluate(() => window.testLink), /google\.html\?lang=ru&theme=dark#[\da-f]{64}$/)
    await page.evaluate(() => window.testLinked({ email: 'tester@example.org' }))
    await visible('[data-a=cloud-disconnect]')
    assert.match(await page.textContent('#account-status'), /tester@example.org/)
    await click('theme:light')
    await page.waitForFunction(() => JSON.parse(window.testDocument.payload).light)
    assert.equal(
      await page.evaluate(() => JSON.parse(window.testDocument.payload).tasks[0].title),
      'Встреча с друзьями',
    )
    await page.evaluate(() => window.back())
    await page.waitForSelector('#settings', { state: 'hidden' })
    assert.equal(reminders, 1)
    if (process.env.PREVIEW_DIR)
      await page.screenshot({ path: path.join(process.env.PREVIEW_DIR, 'planner-overview.png') })
  } else {
    await open()
    await visible('#quotes .quote')
    assert.doesNotMatch(await page.innerText('#quotes'), /EUR|USD|UAH|PLN/)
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
    assert.ok(await page.isHidden('#combined h2'))
    await page.click('#budget-currencies > summary')
    await page.waitForFunction(() => document.querySelector('#combined h2')?.textContent.includes('180'))
    assert.match(await page.innerText('#combined small'), /€.*\$/)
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
    for (const name of ['work', 'budget', 'cal']) {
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
    assert.equal(await page.locator('.budget-credit').count(), 0)
    assert.equal(await page.locator('input[type=file]').count(), 0)
    await page.setViewportSize({ width: 320, height: 680 })
    await click('nav:cal')
    await click('nav:cal')
    await visible('.pick.now')
    await page.click('.day-add summary')
    await click('new')
    await page.fill('input[name=name]', 'Test')
    await page.fill('input[name=time]', '09:35')
    await page.fill('input[name=endTime]', '10:00')
    assert.equal(await page.innerText('#taskDuration'), '25 мин')
    assert.ok(await page.locator('#modal').evaluate((m) => m.scrollWidth <= m.clientWidth))
    await page.click('#entry .primary')
    await page.reload()
    await visible('.task-clock')
    assert.equal(await page.innerText('.task-clock'), '09:35–10:00')
    await page.click('[data-a^="edit:"]')
    assert.equal(await page.inputValue('input[name=endTime]'), '10:00')
    await click('close')
  }
  // Both entry points must work above a long history, including in a narrow WebView.
  await click('nav:budget')
  await require('./choose-month.cjs')(page, '2026-03')
  await page.click('#budget-currencies > summary')
  await visible('#combined h2')
  await page.click('#budget-currencies > summary')
  if (telegram) {
    await open()
    await click('theme:dark')
    await close()
  }
  const currency = telegram ? 'EUR' : 'USD'
  assert.equal(await page.locator('.stats button').count(), 2)
  for (const width of [320, 1280, 390]) {
    await page.setViewportSize({ width, height: 740 })
    for (const kind of ['income', 'expense']) {
      const plus = page.locator('.stat.' + kind + ' button')
      assert.equal(
        await plus.getAttribute('aria-label'),
        kind === 'income' ? 'Добавить доход' : 'Добавить расход',
      )
      assert.ok(
        await plus.evaluate((button) => {
          const bounds = button.getBoundingClientRect()
          const value = button.closest('section').querySelector('.value').getBoundingClientRect()
          const icon = button.querySelector('svg').getBoundingClientRect()
          return (
            bounds.width >= 44 &&
            bounds.height >= 44 &&
            bounds.bottom < innerHeight &&
            icon.width > 0 &&
            icon.bottom < value.top &&
            button.closest('section').scrollWidth <= button.closest('section').clientWidth
          )
        }),
      )
    }
  }
  const readRows = () =>
    page.evaluate(
      (cloud) =>
        cloud
          ? JSON.parse(window.testDocument.payload).book.rows
          : JSON.parse(localStorage.getItem('planner.accounts.v3')).rows,
      telegram,
    )
  const before = await readRows()
  await click('tx:income')
  await click('close')
  assert.deepEqual(await readRows(), before)
  assert.equal(await page.locator('#budget-history[open]').count(), 0)
  await page.click('#budget-history > summary')
  await page.evaluate(() => window.scrollTo(0, 0))
  for (const [kind, name, sum] of [
    ['income', 'Премия', '85.50'],
    ['expense', 'Кофе', '3.25'],
  ]) {
    assert.equal(await page.evaluate(() => scrollY), 0)
    await page.click('.stat.' + kind + ' button svg')
    assert.equal(await page.inputValue('#entry select[name=type]'), kind)
    assert.ok((await page.innerText('#entry h2')).endsWith(currency === 'EUR' ? '€' : '$'))
    assert.match(await page.inputValue('#entry input[name=date]'), /^2026-03-/)
    await page.fill('#entry input[name=date]', '2026-03-09')
    await page.fill('#entry input[name=category]', name)
    await page.fill('#entry input[name=sum]', sum)
    await page.click('#entry .primary')
    await page.waitForSelector('#modal', { state: 'hidden' })
    assert.ok((await page.innerText('#budget-history[open]')).includes(name))
  }
  if (telegram)
    await page.waitForFunction(() => JSON.parse(window.testDocument.payload).book.rows[0].name === 'Кофе')
  const rows = await readRows()
  assert.deepEqual(rows.slice(2), before)
  assert.deepEqual(
    rows.slice(0, 2).map((row) => [row.cur, row.amount]),
    [
      [currency, -325],
      [currency, 8550],
    ],
  )
  assert.match(await page.innerText('.stat.income .value'), telegram ? /285,50/ : /85,50/)
  assert.match(await page.innerText('.stat.expense .value'), telegram ? /3,25/ : /63,25/)
  assert.match(await page.innerText('.stat.balance .value'), telegram ? /282,25/ : /22,25/)
  await page.click('#budget-history > summary')
  if (process.env.PREVIEW_DIR)
    await page.screenshot({
      path: path.join(process.env.PREVIEW_DIR, telegram ? 'budget-dark.png' : 'budget-light.png'),
    })
  if (telegram) assert.equal(reminders, 1)
  assert.equal(await page.locator('[data-a="tx"]').count(), 0)
  await click('tx:expense')
  assert.equal(await page.inputValue('#entry select[name=type]'), 'expense')
  await click('close')
  await require('./check-schedules.cjs')(page, telegram)
  await click('nav:cal')
  if (!telegram) {
    await click('day:2026-04-01')
    assert.match(await page.innerText('.calendar-shift'), /00:00–01:00/)
    assert.match(await page.innerText('.calendar-shift'), /Зачислено/)
    await click('prev')
    await click('day:2026-03-31')
    assert.match(await page.innerText('.calendar-shift'), /23:30–00:00/)
    await click('next')
  }
  await click('day:2026-04-13')
  await page.click('.day-add summary')
  await click('shift')
  assert.equal(await page.inputValue('[name=date]'), '2026-04-13')
  await page.fill('[name=project]', 'Смена в кафе')
  await page.fill('[name=from]', '09:00')
  await page.fill('[name=to]', '17:30')
  await page.fill('[name=rate]', '12')
  await page.click('#entry .primary')
  assert.equal(await page.locator('[data-a="day:2026-04-13"] .shift-pin').count(), 1)
  assert.match(await page.innerText('.calendar-shift'), /09:00–17:30 · 8 ч 30 мин/)
  assert.match(await page.innerText('.calendar-shift'), /102,00/)
  if (telegram && process.env.PREVIEW_DIR) {
    await page.setViewportSize({ width: 390, height: 900 })
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.screenshot({ path: path.join(process.env.PREVIEW_DIR, 'calendar-shifts.png') })
  }
  await click('nav:work')
  assert.equal(await page.locator('.row').filter({ hasText: 'Смена в кафе' }).count(), 1)
  await require('./check-rotations.cjs')(page, telegram)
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
    if (process.argv.length === 2 || process.argv.includes('--rights')) {
      await run(browser, true, require('./check-rights.cjs'))
      console.log('PASS Terms, consent, encrypted device history, copy, erasure request and cancellation')
      if (process.argv.includes('--rights')) return
    }
    if (process.argv.length === 2 || process.argv.includes('--week')) {
      for (const telegram of [false, true]) await run(browser, telegram, require('./check-week.cjs'))
      await run(browser, true, { check: require('./check-week.cjs').checkConcurrency })
      console.log('PASS Month and week, work summary, privacy in local and Telegram modes')
      if (process.argv.includes('--week')) return
    }
    if (process.argv.length === 2 || process.argv.includes('--welcome')) {
      await require('./check-welcome.cjs')(browser, run)
      console.log('PASS First launch, help, Telegram back and localized Google linking')
      if (process.argv.includes('--welcome')) return
    }
    for (const telegram of [false, true]) {
      await run(browser, telegram, require('./check-cleanup.cjs'))
      console.log(
        'PASS Settings cleanup, cancellation, undo and save guards',
        telegram ? 'cloud stub' : 'local',
      )
    }
    if (process.argv.includes('--cleanup')) return
    for (const telegram of [false, true]) {
      await run(browser, telegram, locale)
      console.log('PASS Localized month picker and large currency amounts', telegram ? 'cloud stub' : 'local')
    }
    if (process.argv.includes('--locale')) return
    await run(browser, false, budgetLayout)
    console.log('PASS Budget layout at 320, 390 and 1280 px in four languages and two themes')
    for (const telegram of [false, true]) {
      await run(browser, telegram, firstBudget)
      console.log(
        'PASS First budget entries, limits and managing repeats from an empty month',
        telegram ? 'cloud stub' : 'local',
      )
      if (process.argv.includes('--budget')) continue
      await run(browser, telegram, dailyAgenda)
      console.log('PASS Selected-day sections and adding the first entry', telegram ? 'cloud stub' : 'local')
      await run(browser, telegram, { data: pinData(telegram), check: checkShiftPins })
      console.log('PASS Shift markers and remaining hours', telegram ? 'cloud stub' : 'local')
      await run(browser, telegram, { data: { book: seriesData, light: !telegram }, check: checkSeries })
      console.log('PASS Recurring cancellations', telegram ? 'cloud stub' : 'local')
      await run(browser, telegram)
      console.log(
        'PASS',
        'Work rotations, scheduled payments and income, budget quick add,',
        telegram
          ? 'Intervals, cloud sync and Telegram reminders'
          : 'Local intervals, settings, navigation, rates',
      )
    }
  } finally {
    await browser.close()
  }
})().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
