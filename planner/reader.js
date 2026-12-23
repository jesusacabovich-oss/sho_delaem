import { langs, translate } from './i18n.js'
import { dateText, rangeText, readPlanLink } from './plan-link.js'
import { clockText } from './task-time.js'

const container = document.getElementById('shared-plans')
const language = navigator.language.split('-')[0]
const defaultLang = Object.hasOwn(langs, language) ? language : 'ru'
document.body.classList.toggle('light', !matchMedia('(prefers-color-scheme: dark)').matches)

function element(tag, text) {
  const node = document.createElement(tag)
  if (text !== undefined) node.textContent = text
  return node
}

async function display() {
  const hash = location.hash
  container.replaceChildren()
  try {
    const { lang, from, to, entries } = await readPlanLink(hash)
    if (location.hash !== hash) return
    document.documentElement.lang = lang
    const t = (key) => translate(lang, key)
    document.title = t('plansTitle')
    const header = element('header')
    const badge = element('small', t('planReadOnly'))
    header.append(element('b', t('planner') + '.'), badge)
    const heading = element('h1', t('plansTitle'))
    const range = element('p', rangeText(from, to, lang))
    container.append(header, heading, range)
    let group, previous
    for (const [date, time, title, endTime] of entries) {
      if (date !== previous) {
        group = element('section')
        const day = element('h2', dateText(date, lang))
        group.append(day)
        container.append(group)
        previous = date
      }
      const row = element('div')
      if (endTime) group.classList.add('has-interval')
      const clock = element('time', clockText(time, endTime))
      clock.dateTime = date + 'T' + time
      const label = element('bdi', title)
      row.append(clock, label)
      group.append(row)
    }
  } catch (e) {
    if (location.hash !== hash) return
    document.documentElement.lang = defaultLang
    container.replaceChildren(
      element('h1', translate(defaultLang, 'plansTitle')),
      element('p', translate(defaultLang, e.message === 'unsupported' ? 'planUnavailable' : 'planBroken')),
    )
  }
}
window.addEventListener('hashchange', display)
display()
