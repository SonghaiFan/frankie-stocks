const etClock = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
})

const etParts = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

const etWeekday = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'long' })

/** Clock-based US regular session check. Exchange holidays are not modelled. */
export function getMarketStatus(now = new Date()) {
  const parts = etParts.formatToParts(now)
  const weekday = parts.find((part) => part.type === 'weekday')?.value
  const hour = Number(parts.find((part) => part.type === 'hour')?.value || 0)
  const minute = Number(parts.find((part) => part.type === 'minute')?.value || 0)
  const minutes = hour * 60 + minute
  const isWeekday = weekday !== 'Sat' && weekday !== 'Sun'

  return {
    open: isWeekday && minutes >= 9 * 60 + 30 && minutes < 16 * 60,
    time_et: etClock.format(now),
    weekday: etWeekday.format(now),
  }
}
