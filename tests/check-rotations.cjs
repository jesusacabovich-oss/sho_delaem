const assert = require('node:assert/strict')
const path = require('node:path')
module.exports = async function checkRotations(page, cloud) {
  const click = (a) => page.click('[data-a="' + a + '"]')
  const field = (name) => page.locator('#rotation-form [name="' + name + '"]')
  const shot = async (name) => {
    if (cloud && process.env.PREVIEW_DIR)
      await page.screenshot({ path: path.join(process.env.PREVIEW_DIR, name + '.png') })
  }
  const getBook = () =>
    page.evaluate(
      (cloud) =>
        cloud
          ? JSON.parse(window.testDocument.payload).book
          : JSON.parse(localStorage.getItem('planner.accounts.v3')),
      cloud,
    )
  const rejectNextSave = () =>
    page.evaluate(() => {
      const set = Storage.prototype.setItem
      Storage.prototype.setItem = function () {
        Storage.prototype.setItem = set
        throw Error('write failed')
      }
    })
  await page.clock.setFixedTime(new Date('2026-12-24T12:00:00Z'))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.fill('#month', '2027-03')
  const before = await getBook()
  await click('rotation')
  await field('date').fill('2027-03-01')
  await field('project').fill('Кофейня')
  await field('rate').fill('12')
  assert.equal(await page.locator('.rotation-grid .work').count(), 10)
  await page.click('[data-cycle="3/3"]')
  assert.equal(await field('work').inputValue(), '3')
  assert.equal(await page.locator('.rotation-grid .work').count(), 8)
  await field('rest').fill('4')
  assert.equal(await page.locator('.rotation-grid .work').count(), 6)
  await page.click('[data-cycle="5/2"]')
  await page.click('#rotation-title')
  await shot('rotation-edit')
  if (!cloud) {
    await rejectNextSave()
    await page.click('#rotation-form .primary')
    assert.ok(await page.isVisible('#rotation-form'))
    assert.deepEqual(await getBook(), before)
  }
  const rev = await page.evaluate(() => window.testDocument.rev)
  await page.click('#rotation-form .primary')
  await page.waitForSelector('.rotation-row')
  if (cloud) {
    await page.waitForFunction(() => JSON.parse(window.testDocument.payload).book.rotations?.length === 1)
    assert.equal(await page.evaluate(() => window.testDocument.rev), rev + 1)
  }
  assert.deepEqual((await getBook()).rows, before.rows)
  assert.equal((await getBook()).rotations.length, 1)
  await shot('rotation-work')
  await click('rotation-day:2027-03-01')
  assert.equal(await page.locator('.shift-pin:not(.legend .shift-pin)').count(), 23)
  await click('day:2027-03-06')
  assert.match(await page.innerText('.agenda'), /Выходной по графику/)
  await click('day:2027-03-03')
  await shot('rotation-calendar')
  await page.click('[data-a^="record-shift:"]')
  assert.equal(await page.inputValue('#entry [name=date]'), '2027-03-03')
  assert.equal(await page.inputValue('#entry [name=to]'), '17:00')
  assert.equal(await page.inputValue('#entry [name=rate]'), '12')
  if (!cloud) {
    await rejectNextSave()
    await page.click('#entry .primary')
    assert.ok(await page.isVisible('#entry'))
    assert.deepEqual((await getBook()).rows, before.rows)
  }
  await page.click('#entry .primary')
  assert.equal(await page.locator('.planned-shift').count(), 0)
  assert.equal(await page.locator('.calendar-shift').count(), 1)
  await click('nav:work')
  await page.click('[data-a^="rotation:"]')
  await page.setViewportSize({ width: 320, height: 680 })
  assert.ok(await page.locator('#modal').evaluate((m) => m.scrollWidth <= m.clientWidth))
  await page.click('[data-cycle="3/3"]')
  await page.click('#rotation-form .primary')
  if (cloud)
    await page.waitForFunction(() => JSON.parse(window.testDocument.payload).book.rotations[0].rest === 3)
  else {
    await page.reload()
    await click('nav:work')
  }
  assert.equal(await page.innerText('.cycle-badge'), '3/3')
  const recorded = await getBook()
  assert.equal(recorded.rows.length, before.rows.length + 1)
  assert.equal(recorded.rows[0].minutes, 480)
  assert.deepEqual(recorded.rows.slice(1), before.rows)
  page.once('dialog', (d) => d.accept())
  await page.click('[data-a^="stop-rotation:"]')
  if (cloud) await page.waitForFunction(() => JSON.parse(window.testDocument.payload).book.rotations[0].stop)
  assert.deepEqual((await getBook()).rows, recorded.rows)
  assert.equal(await page.locator('.rotation-row').count(), 0)
  await click('nav:cal')
  assert.equal(await page.locator('.grid .shift-pin').count(), 1)
}
