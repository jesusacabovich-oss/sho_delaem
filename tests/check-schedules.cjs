const assert = require('node:assert/strict')
const path = require('node:path')

module.exports = async function checkSchedules(page, cloud) {
  const shot = async (name) => {
    if (cloud && process.env.PREVIEW_DIR)
      await page.screenshot({ path: path.join(process.env.PREVIEW_DIR, name + '.png') })
  }
  const click = (action) => page.click('[data-a="' + action + '"]')
  const field = (name) => page.locator('#entry [name="' + name + '"]')
  const save = async () => {
    await page.click('#entry .primary')
    await page.waitForSelector('#modal', { state: 'hidden' })
  }
  const book = () =>
    page.evaluate(
      (cloud) =>
        cloud
          ? JSON.parse(window.testDocument.payload).book
          : JSON.parse(localStorage.getItem('planner.accounts.v3')),
      cloud,
    )
  const prior = await book()
  const dates = async (action) =>
    page
      .locator('[data-a^="' + action + ':"]')
      .evaluateAll((buttons) => buttons.map((button) => button.dataset.a.split(':')[2]))
  const on = (action, date) => page.locator('[data-a^="' + action + ':"][data-a$=":' + date + '"]')
  const select = (value) => field('frequency').selectOption(value)
  const preview = page.locator('.repeat-preview')
  await click('regular')
  assert.equal(await field('frequency').inputValue(), 'monthly')
  await field('category').fill('Зарплата')
  await field('date').fill('2026-03-02')
  await field('sum').fill('250')
  await select('biweekly')
  assert.match(await preview.innerText(), /16 мар.*30 мар/)
  await page.click('#entry h2')
  await shot('schedule-income')
  await save()
  assert.deepEqual(await dates('receive'), ['2026-03-02', '2026-03-16', '2026-03-30'])
  await click('bill')
  assert.equal(await field('frequency').inputValue(), 'once')
  await field('category').fill('Тренировка')
  await field('date').fill('2026-03-03')
  await field('sum').fill('15')
  await select('custom')
  await field('every').fill('0')
  await page.click('#entry .primary')
  assert.ok(await page.isVisible('#entry'))
  await field('every').fill('10')
  await field('unit').selectOption('day')
  await page.click('#entry h2')
  assert.match(await preview.innerText(), /13 мар.*23 мар/)
  await shot('schedule-payment')
  await page.setViewportSize({ width: 320, height: 680 })
  assert.ok(await page.locator('#modal').evaluate((m) => m.scrollWidth <= m.clientWidth))
  await save()
  assert.deepEqual(await dates('settle'), ['2026-03-03', '2026-03-13', '2026-03-23'])
  assert.match(await page.innerText('#app'), /К оплате · 45,00/)
  assert.match(await page.innerText('#app'), /Ожидается · 750,00/)
  await on('receive', '2026-03-16').click()
  assert.deepEqual(await dates('receive'), ['2026-03-02', '2026-03-30'])
  await click('nav:cal')
  await click('day:2026-03-13')
  await on('settle', '2026-03-13').click()
  assert.equal((await dates('settle')).length, 0)
  assert.equal(await page.getByText('Тренировка', { exact: false }).count(), 1)
  await click('day:2026-03-23')
  assert.deepEqual(await dates('settle'), ['2026-03-23'])
  await click('nav:budget')
  assert.match(await page.innerText('#app'), /К оплате · 30,00/)
  await on('frequency', '2026-03-13').click()
  assert.equal(await field('every').inputValue(), '10')
  await select('weekly')
  await shot('schedule-edit')
  await save()
  assert.deepEqual(await dates('settle'), ['2026-03-03', '2026-03-20', '2026-03-27'])
  page.once('dialog', (dialog) => dialog.accept())
  await on('stop', '2026-03-27').click()
  assert.deepEqual(await dates('settle'), ['2026-03-03', '2026-03-20'])
  if (cloud)
    await page.waitForFunction(
      () => JSON.parse(window.testDocument.payload).book.plans[1]?.stop === '2026-03-27',
    )
  const after = await book()
  assert.deepEqual(after.rows.slice(2), prior.rows)
  assert.deepEqual(
    after.rows.slice(0, 2).map((row) => [row.date, row.amount]),
    [
      ['2026-03-13', -1500],
      ['2026-03-16', 25000],
    ],
  )
  assert.equal(after.plans[1].changes[0].frequency, 'weekly')
  assert.equal(after.plans[0].frequency, 'biweekly')
  if (!cloud) {
    await page.reload()
    await click('nav:budget')
    assert.deepEqual(await dates('settle'), ['2026-03-03', '2026-03-20'])
    assert.deepEqual(await dates('receive'), ['2026-03-02', '2026-03-30'])
  }
  await require('./choose-month.cjs')(page, '2026-04')
  assert.deepEqual(await dates('receive'), ['2026-04-13', '2026-04-27'])
  assert.deepEqual(await dates('settle'), [])
  await click('nav:cal')
  await click('day:2026-04-05')
  await page.click('.day-add summary')
  await click('bill')
  assert.equal(await field('date').inputValue(), '2026-04-05')
  await field('category').fill('Обед')
  await field('sum').fill('8')
  await select('daily')
  await save()
  await click('nav:budget')
  assert.equal((await dates('settle')).length, 26)
  await page.locator('details[id^=more-bills] summary').click()
  await on('settle', '2026-04-30').click()
  assert.equal((await dates('settle')).length, 25)
  assert.equal(await page.locator('details[id^=more-bills][open]').count(), 1)
}
