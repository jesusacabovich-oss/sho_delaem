// Task times are local wall-clock values. An earlier end belongs to the next day.
export const validTime = (value) => typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
export const validInterval = (start, end) => validTime(start) && validTime(end) && start !== end

export function clockText(start, end) {
  if (!validInterval(start, end)) return start || ''
  return start + '–' + end + (end < start ? ' (+1)' : '')
}

// Keep the existing reminder protocol. Only the planner needs the end time.
export function reminderChange({ endTime, ...change }) {
  return change
}

export function sameReminder(a, b) {
  return (
    a.id === b.id &&
    a.title === b.title &&
    (a.note || '') === b.note &&
    (a.date || '') === b.date &&
    (a.time || '') === b.time &&
    (a.remind || 0) === b.remind &&
    !!a.done === b.done
  )
}
