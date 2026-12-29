const assert = require('node:assert/strict')
const path = require('node:path')
const chooseMonth = require('./choose-month.cjs')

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
  await chooseMonth(page, '2026-11')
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
  await chooseMonth(page, '2027-01')
  await absent('[data-plan=bill]')
  assert.ok(await page.isVisible('[data-plan=regular]'))
  await chooseMonth(page, '2026-12')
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
        await chooseMonth(page, '2026-11')
        assert.equal(await page.locator('.plan-shortcut .series-open').count(), 2)
        assert.equal(await page.locator('.budget-fold[open]').count(), 0)
        await checkWidth()
        if (process.env.PREVIEW_DIR && width === 320) {
          await page.evaluate(() => window.scrollTo(0, 0))
          await page.screenshot({
            path: path.join(process.env.PREVIEW_DIR, `budget-empty-${lang}-${theme}.png`),
          })
        }
        await chooseMonth(page, '2026-12')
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

async function checkLocale(page, cloud) {
  const click = (action) => page.click('[data-a="' + action + '"]')
  if (cloud) await page.waitForFunction(() => window.testLinked)
  await page.setViewportSize({ width: 320, height: 700 })
  await click('nav:budget')
  const shot = async (name) => {
    if (!cloud && process.env.PREVIEW_DIR)
      await page.screenshot({ path: path.join(process.env.PREVIEW_DIR, name + '.png') })
  }
  for (const [lang, name] of Object.entries({
    ru: 'декабрь',
    uk: 'грудень',
    en: 'december',
    fr: 'décembre',
  })) {
    await click('settings')
    await page.selectOption('#lang', lang)
    assert.deepEqual(await page.locator('#cur option').allTextContents(), ['₴', '€', '$', 'zł'])
    await click('close-settings')
    for (const tab of ['work', 'cal', 'budget']) {
      await click('nav:' + tab)
      if (tab === 'cal') await click('summary')
      assert.ok((await page.innerText('#month')).toLowerCase().includes(name))
    }
    await page.click('#month')
    assert.equal((await page.innerText('.month-options [aria-pressed=true]')).toLowerCase(), name)
    assert.equal(await page.locator('.month-options button').count(), 12)
    assert.ok(await page.locator('#modal').evaluate((el) => el.scrollWidth <= el.clientWidth))
    if (lang === 'uk') await shot('months-uk')
    await page.click('[data-step="1"]')
    assert.equal(await page.inputValue('#month-year'), '2027')
    if (cloud) await page.evaluate(() => window.back())
    else await page.keyboard.press('Escape')
    assert.equal(await page.getAttribute('#month', 'value'), '2026-12')
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: width === 320 ? 700 : 844 })
      const fits = await page
        .locator('.stat .value')
        .evaluateAll(
          (nodes) =>
            nodes.every(
              (node) =>
                node.scrollWidth <= node.clientWidth + 1 &&
                node.clientHeight <= parseFloat(getComputedStyle(node).lineHeight) + 1,
            ) && document.documentElement.scrollWidth <= innerWidth,
        )
      assert.ok(fits, lang + ' ' + width)
      if (lang === 'uk') {
        assert.equal((await page.innerText('.stat.income .value')).replace(/\s/g, ''), '123456,78€')
        await shot('currency-uk-' + width)
      }
    }
    await page.setViewportSize({ width: 320, height: 700 })
  }
  await click('nav:cal')
  await click('summary')
  await page.click('#month')
  await page.click('[data-step="1"]')
  await page.click('[data-month="01"]')
  assert.match(await page.innerText('#month'), /janvier 2027/i)
  await click('report:budget')
  assert.match(await page.innerText('#month'), /janvier 2027/i)
  // Large totals must be readable even if they need separate rows.
  const income = await page.locator('.income .value').boundingBox()
  const expense = await page.locator('.expense .value').boundingBox()
  assert.ok(income.y + income.height <= expense.y || income.x + income.width <= expense.x)
  assert.ok(
    await page
      .locator('.stat .value')
      .evaluateAll((nodes) =>
        nodes.every(
          (node) =>
            node.scrollWidth <= node.clientWidth + 1 && node.getBoundingClientRect().right <= innerWidth,
        ),
      ),
  )
  await shot('currency-large')
  await page.click('#month')
  await page.click('[data-month=now]')
  assert.match(await page.innerText('#month'), /décembre 2026/i)
}

module.exports = {
  locale: {
    data: {
      book: {
        rows: [
          { id: 1, name: 'Income', date: '2026-12-01', cur: 'EUR', amount: 12345678 },
          { id: 2, name: 'Expense', date: '2026-12-02', cur: 'EUR', amount: -7500 },
          { id: 3, name: 'Income', date: '2027-01-01', cur: 'EUR', amount: 99999999900 },
          { id: 4, name: 'Expense', date: '2027-01-02', cur: 'EUR', amount: -12345678900 },
        ],
        limits: {},
      },
    },
    check: checkLocale,
  },
  firstBudget: { data: { book: { rows: [], limits: {} } }, check: checkFirstBudget },
  budgetLayout: { data: { book: sample }, check: checkLayout },
}
