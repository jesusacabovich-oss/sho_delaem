const assert = require('node:assert/strict')
const path = require('node:path')

const shift = { name: 'Кофейня', cur: 'EUR', from: '09:00', to: '17:00', rate: 1200 }
const rotation = { ...shift, id: 1, date: '2026-12-21', work: 5, rest: 2 }
const mixed = '2026-12-24'
const logged = (day) => ({ ...shift, id: day, rotationId: 1, minutes: 480, date: '2026-12-' + day })
function pinData(cloud) {
  const rotations = [rotation]
  // On the narrowest screen exercise all six possible dots, including an absence.
  if (!cloud)
    rotations.push({
      ...rotation,
      id: 2,
      name: 'Кафе',
      date: mixed,
      until: mixed,
      absences: { [mixed]: 'off' },
    })
  return {
    tasks: [{ id: 7, date: mixed, title: 'Встреча', time: '14:30', note: '', done: false, remind: 0 }],
    book: {
      limits: {},
      rotations,
      rows: [
        logged(21),
        logged(22),
        logged(23),
        { ...shift, id: 4, name: 'Склад', date: '2026-12-23', from: '23:00', to: '01:00', minutes: 120 },
        {
          ...shift,
          id: 5,
          name: 'Доставка',
          date: mixed,
          from: '18:00',
          to: '20:00',
          minutes: 120,
          credited: true,
        },
        { id: 6, name: 'Проезд', cur: 'EUR', date: mixed, amount: -180 },
      ],
    },
  }
}

async function checkShiftPins(page, cloud) {
  const click = (a) => page.click('[data-a="' + a + '"]')
  const day = (d) => page.locator('[data-a="day:2026-12-' + d + '"]')
  const shot = async (name) => {
    if (cloud && process.env.PREVIEW_DIR)
      await page.screenshot({ path: path.join(process.env.PREVIEW_DIR, name + '.png') })
  }
  if (cloud) await page.waitForFunction(() => window.testLinked)
  await page.setViewportSize({ width: cloud ? 390 : 320, height: cloud ? 844 : 680 })
  const data = () => page.evaluate((cloud) => (cloud ? window.testDocument : { ...localStorage }), cloud)
  const before = await data()
  await click('nav:cal')
  await click('day:' + mixed)
  assert.deepEqual(await data(), before)
  const labels = {
    ru: ['Осталось по графику · 48 ч', 'Запланированная смена', 'Учтённая смена'],
    uk: ['Залишилося за графіком · 48 год', 'Запланована зміна', 'Врахована зміна'],
    en: ['Scheduled hours remaining · 48 h', 'Scheduled shift', 'Logged shift'],
    fr: ['Heures restantes au planning · 48 h', 'Poste prévu', 'Poste enregistré'],
  }
  for (const theme of ['dark', 'light']) {
    for (const [lang, [remaining, scheduled, recorded]] of Object.entries(labels)) {
      await click('settings')
      await click('theme:' + theme)
      await page.selectOption('#lang', lang)
      await click('close-settings')
      await click('nav:work')
      assert.ok((await page.locator('.rotation-row').first().innerText()).includes(remaining))
      if (lang === 'ru') {
        assert.match(await page.innerText('#app'), /28 ч 0 мин/)
        assert.match(await page.innerText('#app'), /Заработок · 336,00/)
        if (theme === 'dark') await shot('hours-remaining')
      }
      await click('nav:cal')
      await click('day:' + mixed)
      await click('summary')
      assert.equal(await page.locator('#month-summary .metric').count(), 3)
      assert.doesNotMatch(await page.innerText('#app'), /undefined/)
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
      await click('summary')
      assert.equal(await page.locator('.day-agenda .group').count(), 4)
      assert.equal(await page.locator('.day-add').count(), 0)
      await click('day:2026-12-25')
      assert.equal(await page.locator('.day-agenda .group').count(), 1)
      assert.ok(await page.isVisible('.day-agenda [data-group="shifts"]'))
      await page.click('.day-add summary')
      assert.ok(await page.isVisible('.day-options [data-a="new"]'))
      assert.ok(await page.locator('.day-options').evaluate((el) => el.scrollWidth <= el.clientWidth))
      await click('day:' + mixed)
      const label = await day(24).getAttribute('aria-label')
      assert.ok(label.includes(scheduled) && label.includes(recorded))
      assert.equal(await page.locator('.legend .shift-pin').count(), 1)
      assert.equal(await page.locator('.legend .pin').count(), cloud ? 4 : 5)
      assert.equal(await day(24).locator('.pin').count(), cloud ? 5 : 6)
      const states = (d) =>
        day(d)
          .locator('.shift-pin')
          .evaluateAll((pins) =>
            pins.map((p) => (p.classList.contains('planned-pin') ? 'planned' : 'logged')),
          )
      assert.deepEqual(await states(23), ['logged'])
      assert.deepEqual(await states(24), ['planned', 'logged'])
      assert.deepEqual(await states(25), ['planned'])
      assert.deepEqual(await states(26), [])
      assert.ok(
        await day(24).evaluate((el) => {
          const area = el.getBoundingClientRect()
          return [...el.querySelectorAll('.pin')].every((pin) => {
            const rect = pin.getBoundingClientRect()
            return (
              rect.width >= 4 &&
              Math.abs(rect.width - rect.height) < 0.1 &&
              rect.left >= area.left - 0.1 &&
              rect.right <= area.right + 0.1
            )
          })
        }),
      )
      if (lang === 'ru') {
        await shot('shift-pins-' + theme)
        for (const selected of [true, false]) {
          if (!selected) await click('day:2026-12-25')
          const [ring, solid] = await day(24)
            .locator('.shift-pin')
            .evaluateAll((pins) =>
              pins.map((pin) => {
                const s = getComputedStyle(pin)
                return { fill: s.backgroundColor, stroke: s.borderColor, width: parseFloat(s.borderWidth) }
              }),
            )
          assert.equal(ring.fill, 'rgba(0, 0, 0, 0)')
          assert.ok(ring.width >= 1)
          assert.equal(ring.stroke, solid.fill)
          assert.equal(
            solid.fill,
            selected
              ? theme === 'dark'
                ? 'rgb(120, 68, 200)'
                : 'rgb(206, 175, 255)'
              : theme === 'dark'
                ? 'rgb(173, 135, 255)'
                : 'rgb(120, 68, 200)',
          )
        }
      }
    }
  }
  const after = await data()
  const book = cloud ? JSON.parse(after.payload).book : JSON.parse(after['planner.accounts.v3'])
  assert.deepEqual(book, pinData(cloud).book)
  if (cloud) {
    // Another device logs the 25th. Rendering its new revision must not write it back.
    const remote = JSON.parse(after.payload)
    remote.book.rows.push(logged(25))
    const doc = { rev: after.rev + 1, payload: JSON.stringify(remote) }
    await page.evaluate((doc) => window.testRemote(doc), doc)
    assert.equal(await day(25).locator('.shift-pin:not(.planned-pin)').count(), 1)
    assert.equal(await day(25).locator('.planned-pin').count(), 0)
    await click('nav:work')
    assert.match(await page.innerText('.rotation-row'), /40 h/)
    assert.deepEqual(await data(), doc)
  }
}
module.exports = { pinData, checkShiftPins }
