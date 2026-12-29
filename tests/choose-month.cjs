const assert = require('node:assert/strict')

module.exports = async function chooseMonth(page, period) {
  const [year, month] = period.split('-')
  await page.click('#month')
  if ((await page.inputValue('#month-year')) !== year) await page.fill('#month-year', year)
  await page.click('.month-options [data-month="' + month + '"]')
  await page.waitForSelector('#modal', { state: 'hidden' })
  assert.equal(await page.getAttribute('#month', 'value'), period)
}
