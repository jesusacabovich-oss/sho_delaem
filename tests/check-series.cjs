const assert = require('node:assert/strict')
const path = require('node:path')

const plans = [
  {
    id: 21,
    name: 'Интернет',
    date: '2026-11-26',
    frequency: 'monthly',
    amount: 2200,
    cur: 'EUR',
    kind: 'bill',
  },
  {
    id: 22,
    name: 'Абонемент',
    date: '2026-09-10',
    frequency: 'yearly',
    amount: 8400,
    cur: 'USD',
    kind: 'bill',
  },
  { id: 23, name: 'Зарплата', date: '2026-09-25', repeat: true, amount: 125000, cur: 'EUR', kind: 'regular' },
  {
    id: 24,
    name: 'Разовая оплата',
    date: '2026-12-30',
    frequency: 'once',
    amount: 750,
    cur: 'EUR',
    kind: 'bill',
  },
  {
    id: 25,
    name: 'Старая подписка',
    date: '2025-01-15',
    repeat: true,
    stop: '2026-01',
    amount: 490,
    cur: 'EUR',
    kind: 'bill',
  },
]
const rows = [
  { id: 31, cur: 'EUR', name: 'Интернет', date: '2026-11-26', amount: -2200, plan: 21 },
  { id: 32, cur: 'EUR', name: 'Зарплата', date: '2026-12-25', amount: 125000, plan: 23 },
  { id: 33, cur: 'EUR', name: 'Интернет', date: '2027-01-26', amount: -2200, plan: 21 },
]
const seriesData = { plans, rows, limits: {} }

async function checkSeries(page, cloud) {
  const shot = async (name) => {
    if (cloud && process.env.PREVIEW_DIR)
      await page.screenshot({ path: path.join(process.env.PREVIEW_DIR, name + '.png') })
  }
  const click = (action) => page.click('[data-a="' + action + '"]')
  const book = () =>
    page.evaluate(
      (cloud) =>
        cloud
          ? JSON.parse(window.testDocument.payload).book
          : JSON.parse(localStorage.getItem('planner.accounts.v3')),
      cloud,
    )
  const cancel = (name) => page.locator('.series-row').filter({ hasText: name }).locator('button').click()
  const modal = page.locator('.series-dialog')
  const count = async (n) => assert.equal(await modal.locator('.series-row').count(), n)
  const confirm = async (id, stop) => {
    await page.click('#series-confirm')
    if (cloud)
      await page.waitForFunction(
        ([id, stop]) =>
          JSON.parse(window.testDocument.payload).book.plans.find((p) => p.id === id).stop === stop,
        [id, stop],
      )
    assert.equal((await book()).plans.find((p) => p.id === id).stop, stop)
    assert.match(await page.innerText('.series-status'), /Повторы отменены/)
  }
  if (cloud) await page.waitForFunction(() => window.testLinked)
  await page.setViewportSize({ width: 390, height: 844 })
  await click('nav:budget')
  await shot('series-budget')
  await page.click('[data-plan="bill"] [data-a="series"]')
  assert.match(await page.locator('.series-body h3').first().innerText(), /Платежи/)
  await count(3)
  assert.match(await modal.innerText(), /84,00.*\$/)
  assert.match(await modal.innerText(), /10 сент.*2027/)
  assert.match(await modal.innerText(), /25 янв.*2027/)
  assert.doesNotMatch(await modal.innerText(), /Разовая оплата|Старая подписка/)
  await shot('series-list')
  await cancel('Интернет')
  assert.match(await modal.innerText(), /26 дек.*2026/)
  await shot('series-confirm')
  await page.click('#series-back')
  await cancel('Интернет')
  if (cloud) await page.evaluate(() => window.back())
  else await page.keyboard.press('Escape')
  await count(3)
  await page.click('#series-close')
  await page.waitForSelector('#modal', { state: 'hidden' })
  assert.deepEqual(await book(), seriesData)
  await page.setViewportSize({ width: 320, height: 640 })
  await page.click('[data-plan="regular"] [data-a="series"]')
  assert.match(await page.locator('.series-body h3').first().innerText(), /Поступления/)
  assert.ok(await modal.evaluate((el) => el.scrollWidth <= el.clientWidth))
  await cancel('Интернет')
  if (!cloud) {
    await page.evaluate(() => {
      const set = Storage.prototype.setItem
      Storage.prototype.setItem = function () {
        Storage.prototype.setItem = set
        throw Error('write failed')
      }
    })
    await page.click('#series-confirm')
    await page.click('#series-back')
    await count(3)
    assert.deepEqual(await book(), seriesData)
    await cancel('Интернет')
  }
  await confirm(21, '2026-12-26')
  await count(2)
  await cancel('Зарплата')
  await confirm(23, '2027-01-25')
  await count(1)
  await cancel('Абонемент')
  await confirm(22, '2027-09-10')
  await count(0)
  assert.match(await modal.innerText(), /Нет предстоящих/)
  await page.click('#series-close')
  await page.waitForSelector('#modal', { state: 'hidden' })
  if (!cloud) {
    await page.reload()
    await click('nav:budget')
  }
  await page.click('[data-kind="bill"][data-a="series"]')
  await count(0)
  await page.click('#series-close')
  const after = await book()
  assert.deepEqual(after.rows, rows)
  assert.deepEqual(after.plans.slice(3), plans.slice(3))
  assert.equal(after.plans.length, plans.length)
  assert.equal(await page.locator('[data-a="settle:21:2026-12-26"]').count(), 0)
  assert.equal(await page.locator('[data-a="settle:24:2026-12-30"]').count(), 1)
  await click('nav:cal')
  await click('day:2026-12-26')
  assert.doesNotMatch(await page.innerText('.agenda'), /Интернет/)
  await click('next')
  await click('day:2027-01-26')
  assert.match(await page.innerText('.agenda'), /Интернет/)
  assert.match(await page.innerText('.agenda'), /Оплачено/)
}
module.exports = { seriesData, checkSeries }
