import test from 'node:test'
import assert from 'node:assert/strict'
import { currencySymbol, formatMoney, langs } from '../planner/i18n.js'
import { curr } from '../planner/finance.js'

const signs = { UAH: '₴', EUR: '€', USD: '$', PLN: 'zł' }
for (const lang of Object.keys(langs)) {
  test(`${lang}: amounts keep their sign, precision and localized currency placement`, () => {
    for (const code of curr) {
      assert.equal(currencySymbol(code), signs[code])
      for (const cents of [-12345678, 0, 1, 15025]) {
        const text = formatMoney(cents, code, lang)
        const amount = new Intl.NumberFormat(lang, { minimumFractionDigits: 2 }).format(cents / 100)
        assert.ok(text.includes(signs[code]))
        assert.ok(!text.includes(code))
        assert.equal(text.replace(signs[code], '').replace(/\s/g, ''), amount.replace(/\s/g, ''))
        assert.equal(text.indexOf(signs[code]) < text.search(/\d/), lang === 'en')
      }
    }
  })
}
