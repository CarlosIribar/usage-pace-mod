export type Level = 'green' | 'amber' | 'red'

export type Pace = {
  spent: number
  limit: number
  allowed: number
  ratio: number | null
  level: Level
  isOver: boolean
  weekdaysTotal: number
  weekdaysElapsed: number
  weekdaysLeft: number
  perDayLeft: number | null
}

const isWeekday = (d: Date) => d.getDay() >= 1 && d.getDay() <= 5

/**
 * Pace of a monthly budget spread evenly over the weekdays (Mon-Fri) of the
 * calendar month. Weekends add no allowance: it stays frozen at Friday's.
 * A weekend that opens the month already gets the first weekday's share, so
 * spending then is weighed against a budget instead of against zero.
 */
export function computePace(spent: number, limit: number, now: Date): Pace {
  const year = now.getFullYear()
  const month = now.getMonth()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  let weekdaysTotal = 0
  let weekdaysElapsed = 0
  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, month, day)
    if (!isWeekday(d)) continue
    weekdaysTotal += 1
    if (day <= now.getDate()) weekdaysElapsed += 1
  }

  const allowed =
    weekdaysTotal === 0 ? 0 : (limit * Math.max(1, weekdaysElapsed)) / weekdaysTotal
  const ratio = allowed > 0 ? spent / allowed : null
  let level: Level
  if (ratio === null) level = spent > 0 ? 'red' : 'green'
  else if (ratio <= 1) level = 'green'
  else if (ratio <= 1.2) level = 'amber'
  else level = 'red'

  // Weekdays still to come, today included when it is one.
  const weekdaysLeft = weekdaysTotal - weekdaysElapsed + (isWeekday(now) ? 1 : 0)
  const perDayLeft = weekdaysLeft > 0 ? Math.max(0, limit - spent) / weekdaysLeft : null

  return {
    spent,
    limit,
    allowed,
    ratio,
    level,
    isOver: spent >= limit,
    weekdaysTotal,
    weekdaysElapsed,
    weekdaysLeft,
    perDayLeft,
  }
}

const money = (n: number) => `$${n.toFixed(2).replace(/\.00$/, '')}`

export type ChipData = {
  color: 'green' | 'yellow' | 'red'
  width: number
  filled: number
  /** Where today's pace falls along the bar, in cells, unrounded (0 to width). */
  markAt: number
  detail: string
}

const COLORS = { green: 'green', amber: 'yellow', red: 'red' } as const

/**
 * What the chip draws (cells spent, where today's pace mark falls) and the
 * sentence shown when it is clicked. Plain data: it crosses to the chip module
 * as props.
 */
export function describe(spent: number, limit: number, now: Date, width: number): ChipData {
  const pace = computePace(spent, limit, now)
  const filled = Math.min(width, Math.round((spent / limit) * width))
  const markAt = Math.min(width, (pace.allowed / limit) * width)
  const diff = spent - pace.allowed
  const verdict = pace.isOver
    ? 'limit exceeded'
    : `${money(Math.abs(diff))} ${diff <= 0 ? 'under' : 'over'} pace`
  const hint =
    pace.level !== 'green' && !pace.isOver && pace.perDayLeft !== null
      ? ` · ${money(pace.perDayLeft)}/day left`
      : ''

  return {
    color: COLORS[pace.level],
    width,
    filled,
    markAt,
    detail: `${money(spent)} / ${money(limit)} · ${verdict}${hint}`,
  }
}
