const assert = require('node:assert/strict')
const path = require('node:path')

const book = (page, cloud) =>
  page.evaluate(
    (cloud) =>
      cloud
        ? JSON.parse(window.testDocument.payload).book
        : JSON.parse(localStorage.getItem('planner.accounts.v3')),
    cloud,
  )

async function checkFirstBudget(page, cloud) {
  const click = (action) => page.click('[data-a="' + action + '"]')
  const field = (name) => page.locator('#entry [name="' + name + '"]')
  const save = async () => {
    await page.click('#entry .primary')
    await page.waitForSelector('#modal', { state: 'hidden' })
  }
  const add = async (action, name, sum, date) => {
    await click(action)
    await field('category').fill(name)
    await field('sum').fill(sum)
    if (date) {
      await field('date').fill(date)
      await field('frequency').selectOption('monthly')
    }
    await save()
  }
  const absent = async (selector) => assert.equal(await page.locator(selector).count(), 0, selector)
  if (cloud) await page.waitForFunction(() => window.testLinked)
  await page.setViewportSize({ width: 320, height: 700 })
  await click('nav:budget')
  await absent(
    '.planned-group, .budget-limit, .budget-credit, #budget-currencies, [data-a="tx"], .budget-fold[open]',
  )
  assert.equal(await page.locator('.plan-shortcut').count(), 2)
  await page.click('.plan-shortcut [data-kind=regular]')
  assert.match(await page.innerText('.series-body'), /Нет предстоящих/)
  await page.click('#series-close')

  await add('tx:income', 'Премия', '150.25')
  await add('tx:expense', 'Кофе', '10.25')
  await click('limit')
  await field('limit').fill('0')
  await save()
  assert.match(await page.innerText('.budget-limit'), /0,00/)
  await click('limit')
  await field('limit').fill('100')
  await save()
  assert.match(await page.innerText('.budget-limit'), /100,00/)
  assert.equal(await page.locator('.track div').evaluate((el) => el.style.width), '10.25%')
  await add('bill', 'Интернет', '30', '2026-12-26')
  assert.ok(await page.isVisible('[data-plan=bill] .series-open'))
  assert.ok(await page.isVisible('.plan-shortcut [data-a=regular]'))
  await add('regular', 'Аванс', '300', '2026-12-28')
  await absent('.plan-shortcuts')
  assert.match(await page.innerText('.balance .value'), /140,00/)
  assert.match(await page.innerText('.budget-available'), /110,00/)
  if (cloud)
    await page.waitForFunction(() => JSON.parse(window.testDocument.payload).book.plans?.length === 2)
  const before = await book(page, cloud)
  assert.equal(before.limits['EUR2026-12'], 10000)
  assert.deepEqual(
    before.rows.map((r) => r.amount),
    [-1025, 15025],
  )
  await click('settle:' + before.plans[0].id + ':2026-12-26')
  assert.match(await page.innerText('.balance .value'), /110,00/)
  assert.match(await page.innerText('.budget-available'), /110,00/)

  // An empty month must still offer cancellation, keeping the already paid date.
  await page.fill('#month', '2026-11')
  await absent('.planned-group, .budget-limit')
  await page.click('.plan-shortcut [data-kind=bill]')
  await page.locator('.series-row').filter({ hasText: 'Интернет' }).locator('button').click()
  await page.click('#series-confirm')
  await page.click('#series-close')
  if (cloud) await page.waitForFunction(() => JSON.parse(window.testDocument.payload).book.plans[0].stop)
  const after = await book(page, cloud)
  assert.equal(after.plans[0].stop, '2027-01-26')
  assert.deepEqual(after.plans[1], before.plans[1])
  assert.deepEqual(after.rows.slice(1), before.rows)
  assert.equal(after.rows[0].amount, -3000)
  await page.fill('#month', '2027-01')
  await absent('[data-plan=bill]')
  assert.ok(await page.isVisible('[data-plan=regular]'))
  await page.fill('#month', '2026-12')
  assert.match(await page.innerText('[data-plan=bill]'), /Оплачено/)
}

const sample = {
  rows: [
    { id: 1, name: 'Зарплата', date: '2026-12-05', cur: 'EUR', amount: 185000 },
    { id: 2, name: 'Продукты', date: '2026-12-07', cur: 'EUR', amount: -9250 },
    { id: 3, name: 'Перевод', date: '2026-12-12', cur: 'USD', amount: 12000 },
    { id: 4, name: 'Смена', date: '2026-12-20', cur: 'EUR', rate: 1500, minutes: 480 },
  ],
  limits: { 'EUR2026-12': 95000 },
  plans: [
    {
      id: 5,
      name: 'Аренда',
      date: '2026-12-26',
      cur: 'EUR',
      amount: 40000,
      kind: 'bill',
      frequency: 'monthly',
    },
    {
      id: 6,
      name: 'Подработка',
      date: '2026-12-29',
      cur: 'EUR',
      amount: 8000,
      kind: 'regular',
      frequency: 'monthly',
    },
  ],
}

async function checkLayout(page) {
  const click = (action) => page.click('[data-a="' + action + '"]')
  const labels = { ru: 'После платежей', uk: 'Після платежів', en: 'After bills', fr: 'Après paiements' }
  await click('nav:budget')
  for (const [lang, label] of Object.entries(labels)) {
    for (const theme of ['dark', 'light']) {
      await click('settings')
      await click('theme:' + theme)
      await page.selectOption('#lang', lang)
      await click('close-settings')
      assert.equal(await page.getAttribute('html', 'lang'), lang)
      assert.equal(await page.locator('body.light').count(), Number(theme === 'light'))
      for (const [width, height] of [
        [320, 700],
        [390, 844],
        [1280, 900],
      ]) {
        await page.setViewportSize({ width, height })
        const checkWidth = async () => {
          const overflow = await page.evaluate(() => {
            const nodes = document.querySelectorAll(
              'html, .budget-view section, .budget-view .stat, .plan-shortcut, .budget-fold',
            )
            return [...nodes]
              .filter((el) => el.scrollWidth > el.clientWidth + 1)
              .map((el) => el.className || el.tagName)
          })
          assert.deepEqual(overflow, [], [lang, theme, width].join(' '))
          assert.doesNotMatch(await page.innerText('.budget-view'), /undefined|NaN/)
        }
        assert.equal(await page.innerText('.budget-available span'), label)
        assert.equal(await page.locator('.budget-fold:not([open])').count(), 2)
        assert.equal(await page.locator('.planned-group').count(), 2)
        assert.ok(
          await page
            .locator('.budget-credit')
            .evaluate(
              (row) =>
                row.querySelector('button').getBoundingClientRect().top <
                row.querySelector('b').getBoundingClientRect().bottom,
            ),
        )
        await checkWidth()
        if (process.env.PREVIEW_DIR) {
          await page.evaluate(() => window.scrollTo(0, 0))
          await page.screenshot({
            path: path.join(process.env.PREVIEW_DIR, `budget-${lang}-${theme}-${width}.png`),
          })
        }
        await page.click('#budget-currencies > summary')
        await page.click('#budget-history > summary')
        assert.match((await page.innerText('#combined h2')).replace(/\s/g, ''), /1,?857[,.]50/)
        assert.match(await page.innerText('#budget-history'), /Продукты/)
        await checkWidth()
        await page.fill('#month', '2026-11')
        assert.equal(await page.locator('.plan-shortcut .series-open').count(), 2)
        assert.equal(await page.locator('.budget-fold[open]').count(), 0)
        await checkWidth()
        if (process.env.PREVIEW_DIR && width === 320) {
          await page.evaluate(() => window.scrollTo(0, 0))
          await page.screenshot({
            path: path.join(process.env.PREVIEW_DIR, `budget-empty-${lang}-${theme}.png`),
          })
        }
        await page.fill('#month', '2026-12')
      }
    }
  }
  assert.deepEqual(await book(page, false), sample)
  await click('credit')
  assert.equal(await page.locator('.budget-credit').count(), 0)
  await page.click('#budget-history > summary')
  page.once('dialog', (dialog) => dialog.accept())
  await click('undo:4:2026-12-20')
  assert.match(await page.innerText('.budget-credit'), /120,00/)
}

module.exports = {
  firstBudget: { data: { book: { rows: [], limits: {} } }, check: checkFirstBudget },
  budgetLayout: { data: { book: sample }, check: checkLayout },
}
