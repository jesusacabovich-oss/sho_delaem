import { datesFor, frequencies, schedule, units } from './recurrence.js'

export function frequencyLabel(rule, t) {
  if (rule.frequency !== 'custom') return t(rule.frequency)
  return t('customLabel').replace('{0}', rule.every + ' ' + t('unit_' + rule.unit))
}

export function scheduleFields(rule, t) {
  const options = (values, selected, label) =>
    values
      .map(
        (value) =>
          `<option value="${value}" ${value === selected ? 'selected' : ''}>${label(value)}</option>`,
      )
      .join('')
  return `<label>${t('frequency')}
    <select name="frequency">${options(frequencies, rule.frequency, t)}</select>
  </label>
  <div class="flex custom-period" hidden>
    <label>${t('countUnits')}<input name="every" type="number" step="1" min="1" max="365" required inputmode="numeric" value="${rule.every ?? 1}" disabled></label>
    <label>${t('periodUnit')}<select name="unit" disabled>${options(units, rule.unit || 'day', (unit) => t('period_' + unit))}</select></label>
  </div>
  <small class="repeat-preview" aria-live="polite"></small>`
}

export function wireSchedule(form, t, fmt, until) {
  const f = form.elements
  const preview = form.querySelector('.repeat-preview')
  const refresh = () => {
    const custom = f.frequency.value === 'custom'
    form.querySelector('.custom-period').hidden = !custom
    f.every.disabled = f.unit.disabled = !custom
    const date = f.date.value
    const rule = schedule({ frequency: f.frequency.value, every: f.every.value, unit: f.unit.value })
    preview.textContent = ''
    if (!rule || !date || rule.frequency === 'once') return
    const upcoming = datesFor({ date, ...rule }, date, until, 3).slice(1)
    if (upcoming.length)
      preview.textContent =
        t('nextDates') +
        ' · ' +
        upcoming.map((day) => fmt(day, { day: 'numeric', month: 'short', year: 'numeric' })).join(' · ')
  }
  for (const field of [f.date, f.frequency, f.every, f.unit]) {
    field.oninput = refresh
    field.onchange = refresh
  }
  refresh()
}
