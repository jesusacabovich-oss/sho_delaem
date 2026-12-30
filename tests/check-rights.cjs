const assert = require('node:assert/strict')
const path = require('node:path')
const fs = require('node:fs/promises')
const tasks = [{ id: 98, title: 'Private fixture', date: '2026-12-24', time: '10:00', note: 'Sample note' }]
const data = { botConsent: undefined, tasks, pending: tasks }
const shot = async (page, name) =>
  process.env.PREVIEW_DIR && page.screenshot({ path: path.join(process.env.PREVIEW_DIR, name + '.png') })
async function fits(page) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
  assert.doesNotMatch(await page.innerText('body'), /undefined|\[object Object\]/)
}
async function before(page) {
  assert.ok(await page.isDisabled('#consent button'))
  assert.ok(await page.isHidden('#open-settings'))
  assert.equal(
    await page.evaluate(() =>
      performance.getEntriesByType('resource').some((r) => /firebasejs|\/login$|frankfurter/.test(r.name)),
    ),
    false,
  )
  for (const lang of ['en', 'uk', 'fr', 'ru']) {
    await page.selectOption('#notice-lang', lang)
    for (const light of [true, false]) {
      await page.evaluate((light) => document.body.classList.toggle('light', light), light)
      for (const width of [320, 390, 1280]) {
        await page.setViewportSize({ width, height: 844 })
        await fits(page)
        if (width === 390 && lang === 'ru' && !light) await shot(page, 'rights-notice')
      }
    }
    await page.click('details:nth-of-type(2) summary')
    assert.match(await page.innerText('article:visible'), /Любченко Артем Олегович/)
    await page.click('details:nth-of-type(2) summary')
  }
}
async function download(page, selector) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.click(selector)])
  assert.equal(file.suggestedFilename(), 'planner.json')
  const document = JSON.parse(await fs.readFile(await file.path(), 'utf8'))
  assert.deepEqual(document.tasks, tasks)
  assert.equal(document.book.rows[0].name, 'Salary')
  for (const key of ['pending', 'lastBatch', 'token', 'uid', 'erasure']) assert.ok(!(key in document))
}
async function check(page, cloud, reminders) {
  const click = (a) => page.click('[data-a="' + a + '"]')
  const read = () => page.evaluate(() => JSON.parse(window.testDocument.payload))
  const confirm = () => page.once('dialog', (d) => d.accept())
  await page.waitForFunction(() => window.testLinked)
  await page.setViewportSize({ width: 390, height: 844 })
  await click('settings')
  await page.waitForSelector('[data-a="reminders:allow"]')
  assert.equal(reminders(), undefined)
  await click('terms')
  assert.match(await page.innerText('#privacy'), /Любченко Артем Олегович/)
  await click('close-privacy')
  await download(page, '[data-a=download]')
  await page.click('#device-history summary')
  await click('copies:on')
  const saved = '#copy-actions [data-a^="copies:"]:not([data-a="copies:off"]):not([data-a="copies:on"])'
  await download(page, saved)
  assert.equal(
    await page.evaluate(async () => {
      const result = await import('./planner/device-copy.js?v=rights11')
      const rows = await result.history('tg-42-99')
      return (
        rows.length === 1 &&
        rows[0].body instanceof ArrayBuffer &&
        !JSON.stringify(rows).includes('Private fixture') &&
        (await result.history('tg-42-100')) === null
      )
    }),
    true,
  )
  await page.locator('#rights').evaluate((e) => e.scrollIntoView({ block: 'center' }))
  await shot(page, 'rights-settings')
  confirm()
  await click('copies:off')
  await page.waitForSelector('[data-a="copies:on"]')
  assert.equal(await page.locator(saved).count(), 0)
  confirm()
  await click('reminders:allow')
  await page.waitForFunction(() => JSON.parse(window.testDocument.payload).pending.length === 0)
  assert.equal((await read()).botConsent.enabled, true)
  assert.equal(reminders()[0].title, 'Private fixture')
  confirm()
  await click('reminders:stop')
  await page.waitForFunction(() => !JSON.parse(window.testDocument.payload).pending.length)
  assert.equal((await read()).botConsent.enabled, false)
  assert.deepEqual(reminders(), [{ id: 98, remove: true }])
  await click('erase')
  await page.once('dialog', (d) => d.dismiss())
  await click('erase-action')
  assert.equal((await read()).erasure, undefined)
  confirm()
  await click('erase-action')
  const code = await page.locator('.erase-request code').innerText()
  assert.match(code, /^[a-f0-9]{32}$/)
  assert.equal((await read()).erasure.id, code)
  const link = decodeURIComponent(await page.locator('.erase-request a').getAttribute('href'))
  assert.ok(link.includes(code))
  assert.doesNotMatch(link, /Private fixture|tg-42|Sample note/)
  await fits(page)
  await page.waitForFunction(() => !JSON.parse(window.testDocument.payload).pending.length)
  confirm()
  await click('erase-action')
  await page.waitForFunction(() => !JSON.parse(window.testDocument.payload).erasure)
  assert.deepEqual((await read()).tasks, tasks)
  assert.equal((await read()).botConsent.enabled, false)
  await click('close-privacy')
  await click('close-settings')
  await page.reload()
  await page.waitForSelector('#open-settings')
  assert.equal(await page.isVisible('#consent'), false)
  await page.goto('https://planner.test/terms.html?lang=fr')
  assert.equal(await page.title(), 'Conditions d’utilisation')
  await page.click('.policy-link')
  await page.waitForSelector('#policy article')
  assert.equal(await page.title(), 'Politique de confidentialité')
}
module.exports = { before, check, data }
