const assert = require('node:assert/strict')
const path = require('node:path')
const data = require('./check-shift-pins.cjs').pinData(true)
data.book.rows.push(
  {
    id: 44,
    date: '2026-12-31',
    cur: 'EUR',
    name: 'Ночная',
    from: '23:00',
    to: '01:00',
    minutes: 120,
    rate: 1000,
  },
  { id: 45, date: '2027-01-02', cur: 'EUR', name: 'Перевод', amount: 1250 },
)
data.book.plans = [
  {
    id: 46,
    date: '2026-12-01',
    cur: 'EUR',
    name: 'Интернет',
    amount: 900,
    kind: 'bill',
    frequency: 'monthly',
  },
]

async function check(page, cloud) {
  const click = (action) => page.click('[data-a="' + action + '"]')
  const shot = async (name) => {
    if (!cloud && process.env.PREVIEW_DIR) {
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.screenshot({ path: path.join(process.env.PREVIEW_DIR, name + '.png') })
    }
  }
  const fits = async (selector) =>
    assert.ok(
      await page
        .locator(selector)
        .evaluate(
          (el) =>
            el.scrollWidth <= el.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      selector,
    )
  const days = page.locator('#calendar-days button')
  const selected = () => page.getAttribute('#calendar-days .pick', 'data-a')
  if (cloud) await page.waitForFunction(() => window.testLinked)
  await page.setViewportSize({ width: 390, height: 844 })
  const initial = await page.evaluate(() => window.testDocument)
  const height = (await page.locator('#calendar-days').boundingBox()).height
  await click('calendar-mode')
  assert.equal(await days.count(), 7)
  assert.ok(height - (await page.locator('#calendar-days').boundingBox()).height > 110)
  assert.equal(await selected(), 'day:2026-12-24')
  assert.equal(await page.locator('.pick .shift-pin').count(), 2)
  assert.deepEqual(await page.evaluate(() => window.testDocument), initial)
  await shot('week')
  await page.reload()
  if (cloud) await page.waitForFunction(() => window.testLinked)
  await page.waitForSelector('#calendar-days')
  assert.equal(await days.count(), 7)
  await click('next')
  assert.equal(await selected(), 'day:2026-12-31')
  assert.equal(await days.first().getAttribute('data-a'), 'day:2026-12-28')
  assert.equal(await days.last().getAttribute('data-a'), 'day:2027-01-03')
  assert.ok(await page.isVisible('[data-a="day:2027-01-01"] .outflow'))
  assert.ok(await page.isVisible('[data-a="day:2027-01-01"] .shift-pin:not(.planned-pin)'))
  assert.ok(await page.isVisible('[data-a="day:2027-01-02"] .inflow'))
  await click('day:2027-01-01')
  assert.match(await page.innerText('#calendar-content'), /Интернет/)
  assert.match(await page.innerText('#calendar-content'), /Ночная/)
  await click('summary')
  assert.equal(await page.getAttribute('#month', 'value'), '2027-01')
  await click('summary')
  await click('prev')
  assert.equal(await selected(), 'day:2026-12-25')
  await click('calendar-mode')
  assert.equal(await days.count(), 31)
  assert.equal(await selected(), 'day:2026-12-25')
  await click('nav:work')
  const add = page.locator('[data-a=shift]')
  assert.ok((await add.boundingBox()).y < (await page.locator('.work-history').boundingBox()).y)
  assert.ok((await add.boundingBox()).y < 480)
  await shot('work-top')
  await add.click()
  await page.waitForSelector('#entry')
  await page.keyboard.press('Escape')
  await click('nav:cal')
  await click('calendar-mode')
  await click('next')
  for (const [i, lang] of ['ru', 'uk', 'fr', 'en'].entries()) {
    const theme = i % 2 ? 'light' : 'dark'
    await click('settings')
    await page.selectOption('#lang', lang)
    await click('theme:' + theme)
    const label = await page.innerText('#open-privacy')
    await click('privacy')
    assert.equal(await page.innerText('#privacy-title'), label)
    assert.equal(await page.locator('#privacy h3').count(), 14)
    assert.match(await page.innerText('#privacy'), /Firestore/)
    if (i === 0) await shot('privacy')
    await page.setViewportSize({ width: 320, height: 640 })
    await fits('#privacy')
    if (cloud) await page.evaluate(() => window.back())
    else await click('close-privacy')
    await page.waitForFunction(() => document.activeElement?.id === 'open-privacy')
    assert.ok(await page.isVisible('#settings'))
    await click('close-settings')
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 844 })
      await fits('.calendar-period')
      await fits('#calendar-days')
      assert.equal(await days.count(), 7)
      if (lang === 'uk' && width === 390) await shot('week-light')
    }
  }
  await page.goto('https://planner.test/privacy.html?lang=fr&theme=light')
  assert.equal(await page.title(), 'Politique de confidentialité')
  assert.ok(await page.isVisible('body.light'))
  await page.selectOption('#language', 'ru')
  assert.equal(await page.title(), 'Политика конфиденциальности')
  assert.equal(await page.locator('article h3').count(), 14)
  assert.equal(await page.locator('article a').getAttribute('href'), 'mailto:Artem.liubchenko.fr@gmail.com')
}
async function checkConcurrency(page) {
  await page.waitForFunction(() => window.testLinked)
  await page.click('#open-settings')
  const key = 'planner.draft.tg-42-99'
  await page.evaluate(() => {
    window.concurrentCommit = (doc) => doc
  })
  await page.click('#theme-light')
  await page.waitForSelector('#account-status[data-state=online]')
  assert.equal(await page.evaluate((k) => localStorage.getItem(k), key), null)
  assert.equal(await page.evaluate(() => JSON.parse(window.testDocument.payload).light), true)
  await page.evaluate(() => {
    window.concurrentCommit = (doc) => {
      const data = JSON.parse(doc.payload)
      data.book.rows.push({ name: 'Other change', cur: 'EUR', amount: 200, date: '2026-12-24', id: 321 })
      return { ...doc, payload: JSON.stringify(data) }
    }
  })
  await page.click('#theme-dark')
  await page.waitForSelector('#account-status[data-state=conflict]')
  const draft = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
  assert.equal(draft.data.light, false)
  assert.equal(
    draft.data.book.rows.some((r) => r.id === 321),
    false,
  )
  assert.equal(await page.evaluate(() => JSON.parse(window.testDocument.payload).book.rows.at(-1).id), 321)
}
module.exports = { data, check, checkConcurrency }
