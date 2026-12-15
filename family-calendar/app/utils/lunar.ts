export const LUNAR_MONTHS = [
  '正月',
  '二月',
  '三月',
  '四月',
  '五月',
  '六月',
  '七月',
  '八月',
  '九月',
  '十月',
  '冬月',
  '腊月',
]

const DAY_NAMES = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十']

export const LUNAR_DAYS = Array.from({ length: 30 }, (_, index) => {
  const day = index + 1
  if (day <= 10) return `初${DAY_NAMES[day - 1]}`
  if (day <= 19) return `十${DAY_NAMES[day - 11]}`
  if (day === 20) return '二十'
  if (day <= 29) return `廿${DAY_NAMES[day - 21]}`
  return '三十'
})

export function lunarText(month: number | null, day: number | null) {
  if (!month || !day) return ''
  return `农历${LUNAR_MONTHS[month - 1] ?? ''}${LUNAR_DAYS[day - 1] ?? ''}`
}
