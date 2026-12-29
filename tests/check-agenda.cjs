const assert = require('node:assert/strict')
const path = require('node:path')

const data = {
  tasks: [
    { id: 1, title: 'Встреча', date: '2026-12-02', time: '10:00', done: true, note: '' },
    { id: 10, title: 'Тренировка', date: '2026-12-24', time: '09:00', done: true, note: '' },
    { id: 11, title: 'Позвонить в мастерскую', date: '2026-12-24', time: '13:00', done: false, note: '' },
    { id: 12, title: 'Выбрать подарок', date: '', time: '', done: false, note: '' },
  ],
  book: {
    limits: {},
    rows: [
      { id: 2, date: '2026-12-03', cur: 'EUR', name: 'Премия', amount: 14000 },
      { id: 3, date: '2026-12-04', cur: 'EUR', name: 'Такси', amount: -900 },
      { id: 4, date: '2026-12-05', cur: 'EUR', name: 'Перевод', amount: 7500 },
      { id: 5, date: '2026-12-05', cur: 'EUR', name: 'Обед', amount: -1200 },
      { id: 6, date: '2026-12-06', cur: 'EUR', name: 'Кафе', minutes: 120, rate: 1100, credited: true },
      { id: 7, date: '2026-12-01', cur: 'USD', name: 'Другой счёт', amount: 100 },
    ],
    plans: [
      {
        id: 8,
        date: '2026-11-07',
        cur: 'EUR',
        name: 'Интернет',
        amount: 1800,
        kind: 'bill',
        frequency: 'monthly',
      },
    ],
    rotations: [
      {
        id: 9,
        date: '2026-12-08',
        until: '2026-12-08',
        work: 5,
        rest: 2,
        name: 'Склад',
        cur: 'EUR',
        from: '09:00',
        to: '17:00',
        rate: 1100,
        salary: { date: '2026-12-09', frequency: 'once' },
      },
    ],
  },
}

async function check(page, cloud) {
  if (cloud) await page.waitForFunction(() => window.testLinked)
  await page.setViewportSize({ width: cloud ? 390 : 320, height: cloud ? 844 : 680 })
  const click = (action) => page.click('[data-a="' + action + '"]')
  const panel = page.locator('.day-agenda')
  const read = () => page.evaluate((cloud) => (cloud ? window.testDocument : { ...localStorage }), cloud)
  const before = await read()
  const groups = async (...keys) => {
    assert.deepEqual(
      await panel.locator('[data-group]').evaluateAll((els) => els.map((el) => el.dataset.group)),
      keys,
    )
    assert.doesNotMatch(await panel.innerText(), /Записей пока нет/)
  }
  const show = async (day, ...keys) => {
    await click('day:2026-12-0' + day)
    await groups(...keys)
    assert.equal(await panel.locator('.day-add[open]').count(), 0)
  }
  const shot = async (name) => {
    if (cloud && process.env.PREVIEW_DIR) {
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.screenshot({ path: path.join(process.env.PREVIEW_DIR, 'agenda-' + name + '.png') })
    }
  }
  await groups('tasks')
  assert.match(await panel.innerText(), /Готово · 1 \/ 2/)
  assert.equal(await panel.locator('.row').count(), 2)
  await shot('home')
  await click('fold')
  assert.equal(await panel.locator('.row').count(), 0)
  await click('fold')
  assert.equal(await panel.locator('.row').count(), 2)
  await click('summary')
  assert.equal(await page.getAttribute('#month', 'value'), '2026-12')
  const metrics = page.locator('#month-summary .metric')
  assert.equal(await metrics.count(), 3)
  assert.match(await metrics.nth(0).innerText(), /2 ч 0 мин/)
  assert.match(await metrics.nth(1).innerText(), /0,00/)
  assert.match(await metrics.nth(2).innerText(), /198,00/)
  await shot('summary')
  await click('next')
  assert.equal(await page.getAttribute('#month', 'value'), '2027-01')
  assert.match(await metrics.nth(2).innerText(), /-18,00/)
  await click('report:budget')
  assert.equal(await page.getAttribute('#month', 'value'), '2027-01')
  await click('nav:cal')
  assert.ok(await page.isHidden('#month-summary'))
  await click('nav:cal')
  assert.equal(await page.getAttribute('.pick.now', 'data-a'), 'day:2026-12-24')
  await click('summary')
  await metrics.first().click()
  assert.equal(await page.getAttribute('#month', 'value'), '2026-12')
  await click('nav:cal')
  await show(2, 'tasks')
  assert.match(await panel.innerText(), /Встреча/)
  assert.match(await panel.innerText(), /Готово · 1 \/ 1/)
  await show(3, 'income')
  await show(4, 'payments')
  await show(5, 'income', 'payments')
  assert.equal(await panel.locator('.day-progress').count(), 0)
  assert.match(await panel.innerText(), /Перевод/)
  assert.match(await panel.innerText(), /Обед/)
  await shot('budget')
  await click('task-list')
  const list = page.locator('.task-list')
  assert.equal(await page.getAttribute('nav .active', 'data-a'), 'nav:cal')
  assert.equal(await list.locator('.row').count(), 4)
  assert.match(await list.innerText(), /Без даты/)
  assert.equal(await panel.count(), 0)
  await shot('tasks')
  await click('edit:12')
  assert.equal(await page.inputValue('#entry [name="date"]'), '')
  assert.ok(await page.locator('#entry [name="date"]').evaluate((e) => !e.required))
  await click('close')
  page.once('dialog', (d) => d.dismiss())
  await click('delete:12')
  assert.match(await list.innerText(), /Выбрать подарок/)
  await click('filter:today')
  assert.equal(await list.locator('.row').count(), 2)
  await click('filter:done')
  assert.equal(await list.locator('s').count(), 2)
  await click('task-list')
  await groups('income', 'payments')
  assert.equal(await page.getAttribute('.pick', 'data-a'), 'day:2026-12-05')
  await click('task-list')
  await show(6, 'shifts', 'income')
  await show(7, 'payments')
  assert.match(await panel.innerText(), /Интернет/)
  await show(8, 'shifts')
  await show(9, 'income')
  assert.match(await panel.innerText(), /Зарплата/)
  await show(1)
  assert.equal(await panel.locator('.row').count(), 0)
  assert.doesNotMatch(await panel.innerText(), /Задачи|Доходы|Платежи|Смены/)
  await shot('empty')
  for (const action of ['shift', 'rotation', 'regular', 'bill', 'new']) {
    await panel.locator('summary').click()
    if (action === 'shift') await shot('add')
    await click(action)
    assert.equal(await page.inputValue('#modal [name="date"]'), '2026-12-01')
    if (action !== 'new') await click('close')
  }
  assert.deepEqual(await read(), before)
  await page.fill('#entry [name="name"]', 'Пробежка')
  await page.click('#entry .primary')
  await groups('tasks')
  assert.ok(await page.isVisible('.day-agenda .group [data-a="new"]'))
  await show(5, 'income', 'payments')
  await show(1, 'tasks')
  assert.match(await panel.innerText(), /Пробежка/)
  const after = await read()
  assert.deepEqual(
    cloud ? JSON.parse(after.payload).book : JSON.parse(after['planner.accounts.v3']),
    data.book,
  )
}

module.exports = { data, check }
