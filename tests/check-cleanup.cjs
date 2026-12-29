const assert = require('node:assert/strict')
const path = require('node:path')
const data = {
  tasks: [
    { id: 10, title: 'Покупки', date: '2026-12-24', time: '10:00', endTime: '11:00' },
    { id: 11, title: 'Книга', done: true },
  ],
  book: {
    rows: [
      { id: 1, name: 'Оплата', cur: 'EUR', date: '2026-12-15', amount: 4500 },
      { id: 2, name: 'Кофе', cur: 'EUR', date: '2026-12-24', amount: -350 },
      { id: 3, name: 'Смена', cur: 'EUR', date: '2026-12-24', minutes: 60, rate: 1000, credited: true },
      { id: 4, name: 'Смена', cur: 'EUR', date: '2026-11-15', minutes: 60, rate: 800, credited: true },
      { id: 5, name: 'Другая валюта', cur: 'USD', date: '2026-12-24', amount: 990 },
    ],
    rotations: [
      {
        id: 12,
        cur: 'EUR',
        name: 'Смена',
        date: '2026-12-01',
        work: 5,
        rest: 2,
        from: '10:00',
        to: '11:00',
        rate: 1000,
      },
    ],
    limits: { 'EUR2026-12': 50000 },
  },
}

async function check(page, cloud, reminders) {
  if (cloud) await page.waitForFunction(() => window.testLinked)
  const read = () =>
    page.evaluate(
      (cloud) =>
        cloud
          ? JSON.parse(window.testDocument.payload)
          : {
              ...JSON.parse(localStorage.getItem('planner.offline.v2')),
              book: JSON.parse(localStorage.getItem('planner.accounts.v3')),
            },
      cloud,
    )
  const open = (kind) => page.click('[data-clear="' + kind + '"]')
  const cancel = () => page.click('#cleanup-cancel')
  const confirm = async () => {
    await page.click('#cleanup-confirm')
    await page.waitForSelector('#cleanup-undo')
  }
  const undo = async () => {
    await page.click('#cleanup-undo')
    await page.waitForFunction(() =>
      document.querySelector('#cleanup-status')?.textContent.includes('восстановлены'),
    )
  }
  const shot = async (name) => {
    if (process.env.PREVIEW_DIR)
      await page.screenshot({ path: path.join(process.env.PREVIEW_DIR, name + '.png') })
  }
  await page.setViewportSize({ width: 320, height: 680 })
  await page.click('[data-a=settings]')
  const before = await read()
  assert.equal(await page.locator('#cleanup path[d="undefined"]').count(), 0)
  for (const [lang, theme] of [
    ['fr', 'light'],
    ['en', 'dark'],
    ['uk', 'light'],
    ['ru', 'dark'],
  ]) {
    await page.selectOption('#lang', lang)
    await page.click('[data-a="theme:' + theme + '"]')
    for (const kind of ['balance', 'tasks', 'work']) {
      await open(kind)
      assert.doesNotMatch(await page.innerText('#cleanup'), /undefined|NaN/)
      assert.ok(await page.locator('#settings').evaluate((el) => el.scrollWidth <= el.clientWidth))
      await cancel()
    }
  }
  assert.deepEqual((await read()).book, before.book)
  assert.deepEqual((await read()).tasks, before.tasks)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('#cleanup').scrollIntoViewIfNeeded()
  await shot('cleanup-menu')
  await open('balance')
  assert.match(await page.innerText('#cleanup'), /декабрь 2026.*€.*3/i)
  await shot('cleanup-balance')
  if (!cloud) {
    await page.evaluate(() => {
      const set = Storage.prototype.setItem
      Storage.prototype.setItem = function () {
        Storage.prototype.setItem = set
        throw Error('quota')
      }
    })
    await page.click('#cleanup-confirm')
    assert.match(await page.innerText('#cleanup [role=alert]'), /не удалось/)
    assert.deepEqual(await read(), before)
  }
  await confirm()
  const cleared = await read()
  await shot('cleanup-undo')
  assert.deepEqual(
    cleared.book.rows.map((x) => x.id),
    [3, 4, 5],
  )
  assert.equal(cleared.book.rows[0].credited, false)
  assert.deepEqual(cleared.tasks, before.tasks)
  assert.deepEqual(cleared.book.limits, before.book.limits)
  await undo()
  assert.deepEqual((await read()).book, before.book)
  await open('work')
  await shot('cleanup-work')
  await confirm()
  const work = (await read()).book
  assert.deepEqual(work.rotations, [])
  assert.ok(work.rows.every((row) => !row.minutes))
  assert.deepEqual(
    work.rows.map((r) => r.amount),
    [4500, -350, 1000, 800, 990],
  )
  await undo()
  assert.deepEqual((await read()).book, before.book)
  await open('tasks')
  await confirm()
  assert.deepEqual((await read()).tasks, [])
  assert.deepEqual((await read()).book, before.book)
  if (cloud) await page.waitForFunction(() => !JSON.parse(window.testDocument.payload).pending.length)
  assert.deepEqual(cloud ? reminders() : (await read()).pending, [
    { id: 10, remove: true },
    { id: 11, remove: true },
  ])
  await undo()
  assert.deepEqual((await read()).tasks, before.tasks)
  if (cloud) {
    await page.waitForFunction(() => !JSON.parse(window.testDocument.payload).pending.length)
    assert.deepEqual(
      reminders().map((r) => r.id),
      [10, 11],
    )
    assert.ok(!('endTime' in reminders()[0]))
    await open('work')
    await page.evaluate(() => {
      const doc = window.testDocument
      const payload = JSON.parse(doc.payload)
      payload.book.rows.push({ id: 900, name: 'New', date: '2026-12-01', cur: 'EUR', amount: 2000 })
      window.testRemote({ rev: doc.rev + 1, payload: JSON.stringify(payload) })
    })
    assert.equal(await page.locator('#cleanup-confirm').count(), 0)
    assert.equal((await read()).book.rows.at(-1).id, 900)
    await open('work')
    await page.evaluate(() => window.testDocument.rev++)
    await page.click('#cleanup-confirm')
    assert.match(await page.innerText('#cleanup [role=alert]'), /изменились/)
    assert.equal((await read()).book.rotations.length, 1)
  } else {
    await open('work')
    await page.evaluate(() => {
      const key = 'planner.accounts.v3'
      const stale = JSON.parse(localStorage.getItem(key))
      stale.rows.push({ id: 900, name: 'New', date: '2026-12-01', cur: 'EUR', amount: 2000 })
      localStorage.setItem(key, JSON.stringify(stale))
    })
    await page.click('#cleanup-confirm')
    assert.match(await page.innerText('#cleanup [role=alert]'), /изменились/)
    const updated = (await read()).book
    assert.equal(updated.rows.at(-1).id, 900)
    assert.deepEqual(updated.rotations, before.book.rotations)
    await cancel()
    await open('tasks')
    await confirm()
    await page.click('#settings-close')
    await page.reload()
    await page.click('[data-a=settings]')
    await open('tasks')
    assert.equal(await page.locator('#cleanup-confirm').count(), 0)
    assert.deepEqual((await read()).tasks, [])
    assert.deepEqual((await read()).book, updated)
  }
}
module.exports = { data, check }
