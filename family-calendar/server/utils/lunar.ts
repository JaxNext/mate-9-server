import { Lunar, LunarYear, Solar } from 'lunar-typescript'

export const CALENDARS = ['solar', 'lunar'] as const
export type CalendarKind = (typeof CALENDARS)[number]

const MONTH_NAMES = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊']
const DAY_NAMES = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十']

const splitDate = (date: string) => {
  const [y, m, d] = date.split('-').map(Number)
  return { y, m, d }
}

export function solarToLunar(date: string) {
  const { y, m, d } = splitDate(date)
  const lunar = Solar.fromYmd(y, m, d).getLunar()
  return { year: lunar.getYear(), month: Math.abs(lunar.getMonth()), day: lunar.getDay() }
}

/** 农历某年某月（非闰月）的天数，用于「三十」遇到小月时回退到廿九。 */
export function lunarMonthDays(year: number, month: number) {
  const lunarMonth = LunarYear.fromYear(year).getMonth(month)
  return lunarMonth ? lunarMonth.getDayCount() : 30
}

export function lunarToSolar(year: number, month: number, day: number) {
  const safeDay = Math.max(1, Math.min(day, lunarMonthDays(year, month)))
  return Lunar.fromYmd(year, month, safeDay).getSolar().toYmd()
}

/** 从 from 起（含当天）下一次农历 month/day 对应的公历日期。 */
export function nextLunarSolar(month: number, day: number, from: string) {
  const { year } = solarToLunar(from)
  const current = lunarToSolar(year, month, day)
  return current >= from ? current : lunarToSolar(year + 1, month, day)
}

export function lunarLabel(month: number, day: number) {
  const monthName = month >= 1 && month <= 12 ? `${MONTH_NAMES[month - 1]}月` : ''
  let dayName = ''
  if (day >= 1 && day <= 10) dayName = `初${DAY_NAMES[day - 1]}`
  else if (day >= 11 && day <= 19) dayName = `十${DAY_NAMES[day - 11]}`
  else if (day === 20) dayName = '二十'
  else if (day >= 21 && day <= 29) dayName = `廿${DAY_NAMES[day - 21]}`
  else if (day === 30) dayName = '三十'
  return `农历${monthName}${dayName}`
}
