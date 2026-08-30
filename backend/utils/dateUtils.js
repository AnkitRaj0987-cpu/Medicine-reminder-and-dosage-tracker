/**
 * Returns today's date as a YYYY-MM-DD string in LOCAL time.
 * Using toISOString() would give the UTC date, which is wrong for
 * timezones ahead of UTC (e.g. IST = UTC+5:30 causes the date to
 * roll back by one day during the first 5.5 hours of the local day).
 */
function localDateISO(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * Returns the local ISO date N days ago.
 */
function daysAgoISO(n) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return localDateISO(d)
}

module.exports = { localDateISO, daysAgoISO }
