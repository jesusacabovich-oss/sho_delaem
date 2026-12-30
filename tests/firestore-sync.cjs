// Optional integration test. Real web SDK + disposable local Firestore.
// Telegram, identity tokens and notifications are fixtures, not production credentials.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const fs = require('node:fs')
const net = require('node:net')
const os = require('node:os')
const path = require('node:path')
const { setTimeout: delay } = require('node:timers/promises')
const root = path.join(__dirname, '..')
const projectId = 'demo-planner-sync'
const sdk = process.env.FIREBASE_WEB_SDK
const jar = process.env.FIRESTORE_JAR
const log = []
const draft = 'planner.draft.tg-42-99'
const webSDK = 'https://www.gstatic.com/firebasejs/13.5.1/'
const fixtureRules = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function own(uid) { return request.auth != null && request.auth.uid == uid; }
    match /planners/{uid} {
      allow get: if own(uid);
      allow create: if own(uid) && request.resource.data.rev == 1;
      allow update: if own(uid) && request.resource.data.rev == resource.data.rev + 1;
    }
    match /linkedGoogle/{uid} { allow get: if own(uid); }
  }
}`

async function freePort() {
  const server = net.createServer().listen(0, '127.0.0.1')
  await once(server, 'listening')
  const { port } = server.address()
  await new Promise((resolve) => server.close(resolve))
  return port
}
async function client(browser, port, id = 99, rejectLogin = false) {
  const uid = 'tg-42-' + id
  const origin = 'http://127.0.0.1:' + port
  const page = await browser.newPage({ locale: 'ru-RU', viewport: { width: 390, height: 844 } })
  page.setDefaultTimeout(15000)
  page.on('pageerror', (e) => log.push(e.message))
  page.on('dialog', (d) => (d.type() === 'beforeunload' ? d.accept() : d.dismiss()))
  await page.addInitScript((id) => {
    if (location.pathname === '/planner.html') localStorage.setItem('planner.welcome.v1.tg.' + id, 'true')
  }, id)
  const dbCode = `
  import * as sdk from './emulated-firestore.js'
  export * from './emulated-firestore.js'
  export function getFirestore(app){
    const db=sdk.getFirestore(app)
    sdk.connectFirestoreEmulator(db,'127.0.0.1',${port},{mockUserToken:{sub:'${uid}'}})
    window.readServer=async key=>(await sdk.getDocFromServer(sdk.doc(db,'planners',key))).data()
    return db
  }
  export function onSnapshot(ref,...args) {
    if(ref.path.startsWith('linkedGoogle/')) window.attached=true
    return sdk.onSnapshot(ref,...args)
  }`
  let blockCommit = false
  page.blockWrites = (value) => {
    blockCommit = value
  }
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url())
    const js = (body) =>
      route.fulfill({ body, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } })
    if (url.hostname === 'telegram.org')
      return js(`window.Telegram={WebApp:{
      platform:'ios',initData:'fixture',initDataUnsafe:{user:{id:${id}}},ready(){},expand(){}}}`)
    if (url.href.startsWith(webSDK)) {
      if (url.pathname.endsWith('/firebase-auth.js'))
        return js(`
        export const getAuth=()=>({}),setPersistence=async()=>{}
        export const signInWithCustomToken=async(a,t)=>{if(t!=='fixture')throw Error('unexpected token');window.authenticated=true}
        export const onAuthStateChanged=(a,cb)=>cb({uid:'${uid}',getIdToken:async()=>'fixture'})
      `)
      if (url.pathname.endsWith('/firebase-firestore.js')) return js(dbCode)
      if (url.pathname.endsWith('/emulated-firestore.js'))
        return js(fs.readFileSync(path.join(sdk, 'firebase-firestore.js'), 'utf8'))
      if (url.pathname.endsWith('/firebase-app.js'))
        return js(fs.readFileSync(path.join(sdk, 'firebase-app.js'), 'utf8'))
    }
    if (url.origin !== origin) return route.abort()
    if (url.pathname === '/firebase-config.js')
      return js(
        `window.firebaseConfig={projectId:'${projectId}',authDomain:'localhost',apiKey:'fixture',appId:'fixture'}`,
      )
    if (url.pathname === '/telegram-config.js') return js("window.telegramLoginUrl='/login'")
    if (url.pathname === '/login') {
      const { batch } = route.request().postDataJSON()
      return route.fulfill({
        json: batch ? { saved: true } : { token: 'fixture', uid: rejectLogin ? 'tg-42-0' : uid },
      })
    }
    if (url.pathname === '/planner.html' || /^\/planner\/[\w-]+\.(js|css)$/.test(url.pathname))
      return route.fulfill({ path: path.join(root, url.pathname) })
    if (blockCommit && url.pathname.endsWith(':commit')) {
      page.blockedCommit = true
      return route.abort('internetdisconnected')
    }
    return route.continue()
  })
  await page.goto(origin + '/planner.html')
  await page.check('#accept-terms')
  await page.click('#consent button')
  if (rejectLogin) {
    await page.waitForSelector('#sync-warning button')
    assert.ok(await page.evaluate(() => !window.authenticated && !window.attached))
  } else await page.waitForFunction(() => window.authenticated && window.attached)
  return page
}

async function run(browser, port) {
  const refused = await client(browser, port, 1, true)
  await refused.close()
  console.log('PASS Mismatched Telegram identity rejected before sign-in')
  const a = await client(browser, port)
  const saved = (page) => page.waitForFunction((key) => !localStorage.getItem(key), draft)
  await saved(a)
  const b = await client(browser, port)
  const read = async (page) =>
    JSON.parse(await page.evaluate(async () => (await window.readServer('tg-42-99')).payload))
  const action = (page, key) => page.click('[data-a="' + key + '"]')
  await action(a, 'settings')
  a.removeAllListeners('dialog')
  a.on('dialog', (d) => d.accept())
  await action(a, 'reminders:allow')
  await a.waitForSelector('[data-a="reminders:stop"]')
  await action(a, 'close-settings')
  await action(b, 'settings')
  await b.waitForSelector('[data-a="reminders:stop"]')
  await action(b, 'close-settings')
  await a.click('.day-add summary')
  await action(a, 'new')
  await a.fill('input[name=name]', 'Sync fixture')
  await a.click('#entry .primary')
  await b.getByText('Sync fixture', { exact: true }).waitFor()
  await saved(a)
  await b.waitForFunction(
    async () => JSON.parse((await window.readServer('tg-42-99')).payload).pending.length === 0,
  )
  await Promise.all([saved(a), saved(b)])
  for (const page of [a, b]) assert.equal(await page.textContent('#sync-warning'), '')
  await action(b, 'nav:work')
  await action(b, 'shift')
  await b.fill('input[name=project]', 'Shift fixture')
  await b.fill('input[name=from]', '08:00')
  await b.fill('input[name=to]', '10:00')
  await b.fill('input[name=rate]', '12')
  await b.click('#entry .primary')
  await saved(b)
  assert.equal((await read(a)).book.rows[0].name, 'Shift fixture')
  await a.locator('.calendar-shift').filter({ hasText: 'Shift fixture' }).waitFor()
  console.log('PASS Two isolated clients, bidirectional updates of tasks and shifts')
  await action(a, 'nav:budget')
  await action(a, 'tx:income')
  await a.fill('input[name=category]', 'Recovered income')
  await a.fill('input[name=sum]', '42.31')
  a.blockWrites(true)
  await a.click('#entry .primary')
  await a.waitForFunction(
    (key) => JSON.parse(localStorage.getItem(key))?.data.book.rows[0].amount === 4231,
    draft,
  )
  for (let i = 0; i < 100 && !a.blockedCommit; i++) await delay(50)
  assert.ok(a.blockedCommit, 'The test must interrupt a real Firestore commit')
  assert.equal((await read(b)).book.rows.length, 1)
  // Reopen the Mini App with the same device storage and a working connection.
  await a.goto('about:blank')
  a.blockWrites(false)
  await a.goto('http://127.0.0.1:' + port + '/planner.html')
  await a.waitForFunction(() => window.attached)
  await saved(a)
  await action(b, 'nav:budget')
  await b.waitForFunction(() => document.querySelector('.income .value')?.textContent.includes('42,31'))
  const result = await read(b)
  assert.deepEqual(
    result.book.rows.map((x) => x.name),
    ['Recovered income', 'Shift fixture'],
  )
  assert.equal(result.tasks[0].title, 'Sync fixture')
  console.log('PASS Interrupted write restored from draft after reopen, no duplicates')
  const other = await client(browser, port, 100)
  const denied = await other.evaluate(async () => {
    try {
      await window.readServer('tg-42-99')
      return false
    } catch (e) {
      return e.code === 'permission-denied'
    }
  })
  assert.ok(denied)
  assert.ok(await other.getByText('Sync fixture', { exact: true }).isHidden())
  console.log('PASS A distinct account is isolated under the local test rules')
  assert.deepEqual(log, [])
}

async function main() {
  if (!sdk || !jar) throw Error('Set FIREBASE_WEB_SDK and FIRESTORE_JAR to local test dependencies')
  const port = await freePort()
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'planner-emulator-'))
  fs.writeFileSync(path.join(cwd, 'test.rules'), fixtureRules)
  const emulator = spawn(
    'java',
    [
      '-jar',
      path.resolve(jar),
      '--host',
      '127.0.0.1',
      '--port',
      String(port),
      '--project_id',
      projectId,
      '--rules',
      'test.rules',
    ],
    { cwd },
  )
  let diagnostics = ''
  for (const stream of [emulator.stderr, emulator.stdout])
    stream.on('data', (data) => {
      diagnostics = (diagnostics + data).slice(-4096)
    })
  let browser
  try {
    for (let i = 0; i < 75; i++) {
      if (emulator.exitCode !== null) throw Error(diagnostics)
      if (
        await fetch('http://127.0.0.1:' + port).then(
          () => true,
          () => false,
        )
      )
        break
      await delay(200)
    }
    browser = await chromium.launch({
      executablePath:
        process.env.CHROMIUM || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
    })
    await run(browser, port)
  } catch (e) {
    for (const context of browser?.contexts() || []) {
      for (const page of context.pages()) {
        console.error(
          await page
            .evaluate(() => ({
              warning: document.querySelector('#sync-warning')?.textContent,
              planner: document.querySelector('#app')?.innerText.replace(/\s+/g, ' ').slice(-150),
              draft: Object.keys(localStorage).some((k) => k.startsWith('planner.draft.')),
            }))
            .catch(() => null),
        )
      }
    }
    console.error(log, diagnostics.slice(-550))
    throw e
  } finally {
    emulator.kill()
    await browser?.close()
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
