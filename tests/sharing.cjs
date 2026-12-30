// Exercise the published subdirectory layout without any network or real messages.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const path = require('node:path')
const root = path.join(__dirname, '..')
const site = 'https://planner.test/sho_delaem/'
const tasks = [
  ['2026-03-08', '08:00', 'Личное'],
  ['2026-03-09', '09:00', 'Завтрак с друзьями'],
  ['2026-03-09', '14:30', 'Обсудить поездку'],
  ['2026-03-10', '10:00', 'Встреча в офисе'],
  ['2026-03-12', '18:00', 'Тренировка'],
  ['2026-03-15', '20:00', 'Концерт'],
  ['2026-03-16', '12:00', '<img src=x onerror=alert(1)>'],
  ['2026-03-11', '11:00', 'Закрытая задача', true],
].map(([date, time, title, done = false], id) => ({
  date,
  time,
  title,
  done,
  id: id + 1,
  note: 'Приватная заметка',
  remind: 15,
}))
tasks[1].endTime = '10:30'
tasks[5].endTime = '01:00'
const book = {
  rows: [{ name: 'Личный доход', date: '2026-03-09', id: 101, amount: 9000, cur: 'EUR' }],
  limits: {},
}

async function run(browser) {
  const errors = []
  const shots = process.env.PREVIEW_DIR
  const shot = async (page, name) => {
    if (shots) await page.screenshot({ path: path.join(shots, name + '.png') })
  }
  async function newPage(reader = false) {
    const page = await browser.newPage({
      viewport: { width: 375, height: 812 },
      locale: 'ru-RU',
      colorScheme: 'light',
    })
    page.setDefaultTimeout(4000)
    page.on('pageerror', (e) => errors.push(e.message))
    await page.route('**/*', (route) => {
      const url = route.request().url()
      if (
        !reader &&
        [
          'https://telegram.org/js/telegram-web-app.js',
          site + 'telegram-config.js',
          site + 'firebase-config.js',
        ].includes(url)
      )
        return route.fulfill({ contentType: 'text/javascript', body: '' })
      if (url.startsWith(site)) {
        const file = new URL(url).pathname.slice('/sho_delaem/'.length)
        if (
          (!reader && file === 'planner.html') ||
          file === 'plans.html' ||
          /^planner\/[\w-]+\.(js|css)$/.test(file)
        ) {
          if (reader && ['planner/app.js', 'planner/storage.js'].includes(file))
            errors.push('reader loaded private app')
          return route.fulfill({ path: path.join(root, file) })
        }
      }
      errors.push('Unexpected request: ' + url)
      return route.abort()
    })
    return page
  }
  const sender = await newPage()
  await sender.clock.setFixedTime(new Date('2026-03-09T12:00:00Z'))
  await sender.addInitScript(
    ({ tasks, book }) => {
      localStorage.setItem('planner.offline.v2', JSON.stringify({ tasks, pending: [], lastBatch: [] }))
      localStorage.setItem('planner.accounts.v3', JSON.stringify(book))
      localStorage.setItem('planner.prefs.v3', JSON.stringify({ month: '2026-03' }))
      window.Telegram = {
        WebApp: {
          platform: 'ios',
          initData: 'test',
          initDataUnsafe: { user: { id: 99 } },
          isVersionAtLeast: () => true,
          ready() {},
          expand() {},
          BackButton: {
            show() {},
            hide() {},
            onClick(fn) {
              window.back = fn
            },
            offClick() {
              delete window.back
            },
          },
          openTelegramLink(url) {
            window.telegramLink = url
          },
          openLink(url) {
            window.externalLink = url
          },
        },
      }
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async (url) => (window.copied = url) },
      })
      Object.defineProperty(navigator, 'share', { value: undefined, writable: true })
    },
    { tasks, book },
  )
  await sender.goto(site + 'planner.html?tgWebAppData=secret#not-public')
  await sender.check('#accept-terms')
  await sender.click('#consent button')
  await sender.waitForSelector('[data-a="nav:cal"].active')
  await sender.click('[data-a="day:2026-03-09"]')
  await shot(sender, 'share-calendar')
  await sender.click('[data-a=share-plans]')
  const count = async (n) => assert.equal(await sender.locator('.share-entry').count(), n)
  await count(5)
  assert.doesNotMatch(await sender.innerText('#modal'), /Приватная|Личный|Закрытая/)
  await sender.click('[data-period=planDay]')
  await count(2)
  await sender.locator('#share-preview input').nth(1).uncheck()
  await sender.click('[data-period=month]')
  await count(7)
  assert.equal(await sender.locator('#share-preview img').count(), 0)
  await sender.click('[data-period=planWeek]')
  await count(5)
  assert.equal(await sender.locator('#share-preview input:checked').count(), 4)
  await sender.click('#share-copy')
  await sender.waitForFunction(() => window.copied)
  const link = await sender.evaluate(() => window.copied)
  assert.ok(link.startsWith(site + 'plans.html#2'))
  assert.equal(await sender.locator('#share-preview time').first().innerText(), '09:00–10:30')
  assert.doesNotMatch(link, /secret|not-public/)
  await sender.click('#share-send')
  await sender.click('#share-telegram')
  await sender.click('#share-whatsapp')
  assert.equal(new URL(await sender.evaluate(() => window.telegramLink)).searchParams.get('url'), link)
  assert.ok(new URL(await sender.evaluate(() => window.externalLink)).searchParams.get('text').endsWith(link))
  await sender.evaluate(() => window.back())
  await sender.evaluate(() => {
    navigator.share = async (payload) => (window.native = payload)
  })
  await sender.click('#share-send')
  assert.equal(await sender.evaluate(() => window.native.url), link)
  await sender.fill('#share-from', '2026-03-17')
  assert.ok(await sender.isDisabled('#share-send'))
  await sender.fill('#share-to', '2026-03-25')
  await count(0)
  assert.ok(await sender.isDisabled('#share-copy'))
  await sender.fill('#share-from', '2026-03-16')
  await count(1)
  await sender.click('#share-all')
  assert.ok(await sender.isDisabled('#share-copy'))
  await sender.click('#share-all')
  await sender.click('#share-copy')
  const escapedLink = await sender.evaluate(() => window.copied)
  assert.ok(escapedLink.startsWith(site + 'plans.html#1'))
  await sender.click('[data-period=planWeek]')
  await sender.waitForSelector('#share-send:enabled')
  await shot(sender, 'share-preview')
  await sender.evaluate(() => {
    navigator.share = async () => {
      throw new DOMException('Denied', 'NotAllowedError')
    }
  })
  await sender.click('#share-send')
  await sender.waitForSelector('#share-targets')
  await shot(sender, 'share-targets')
  await sender.evaluate(() => window.back())
  await sender.evaluate(() => {
    navigator.share = async () => {
      throw new DOMException('Cancelled', 'AbortError')
    }
    navigator.clipboard.writeText = async () => {
      throw new Error('No clipboard permission')
    }
    document.execCommand = () => false
  })
  await sender.click('#share-send')
  assert.ok(await sender.isHidden('#share-targets'))
  await sender.click('#share-copy')
  await sender.waitForSelector('#share-manual')
  assert.equal(await sender.inputValue('#share-manual'), link)
  await sender.click('[data-period=planDay]')
  assert.ok(await sender.isHidden('#share-manual'))
  assert.equal(await sender.inputValue('#share-manual'), '')
  await sender.setViewportSize({ width: 320, height: 600 })
  assert.ok(
    await sender.evaluate(
      () => document.querySelector('#modal').scrollWidth <= document.querySelector('#modal').clientWidth,
    ),
  )
  await sender.evaluate(() => window.back())
  await sender.waitForSelector('#modal', { state: 'hidden' })
  assert.deepEqual(
    await sender.evaluate(() => JSON.parse(localStorage.getItem('planner.offline.v2')).tasks),
    tasks,
  )
  await sender.click('[data-a=new]')
  await sender.waitForSelector('#entry')
  await sender.click('[data-a=close]')
  const reader = await newPage(true)
  await reader.goto(link)
  await reader.waitForSelector('bdi')
  assert.deepEqual(await reader.locator('bdi').allTextContents(), [
    'Завтрак с друзьями',
    'Встреча в офисе',
    'Тренировка',
    'Концерт',
  ])
  assert.equal(await reader.locator('button,input,textarea,form').count(), 0)
  assert.deepEqual(await reader.locator('time').allTextContents(), [
    '09:00–10:30',
    '10:00',
    '18:00',
    '20:00–01:00 (+1)',
  ])
  assert.equal(await reader.evaluate(() => localStorage.length), 0)
  await shot(reader, 'share-recipient')
  await reader.goto(escapedLink)
  await reader.waitForFunction(() => document.querySelector('bdi')?.textContent.includes('<img'))
  assert.equal(await reader.locator('img').count(), 0)
  await reader.goto(site + 'plans.html#broken')
  await reader.waitForFunction(() => document.querySelector('main').textContent.includes('Не удалось'))
  assert.equal(await reader.locator('bdi').count(), 0)
  assert.deepEqual(errors, [])
  console.log(
    'PASS sharing: preview, period, exclusion, clipboard, system share, Telegram, WhatsApp, clean reader, invalid link',
  )
}
;(async () => {
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROMIUM ||
      (require('node:fs').existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  })
  try {
    await run(browser)
  } finally {
    await browser.close()
  }
})().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
