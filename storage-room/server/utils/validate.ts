import { createError } from 'h3'

export function normalizeName(value: unknown, label: string, max = 40): string {
  const text = typeof value === 'string' ? value.trim() : ''
  if (!text) throw createError({ statusCode: 400, statusMessage: `请填写${label}` })
  if (text.length > max) throw createError({ statusCode: 400, statusMessage: `${label}不能超过 ${max} 个字` })
  return text
}

export function normalizeText(value: unknown, max = 500): string | null {
  if (value === null || value === undefined) return null
  if (typeof value !== 'string') return null
  const text = value.trim()
  if (!text) return null
  return text.slice(0, max)
}

export function normalizeQuantity(value: unknown, fallback = 1): number {
  if (value === null || value === undefined || value === '') return fallback
  const num = Number(value)
  if (!Number.isFinite(num)) throw createError({ statusCode: 400, statusMessage: '数量必须是数字' })
  const int = Math.floor(num)
  if (int < 0) throw createError({ statusCode: 400, statusMessage: '数量不能为负数' })
  if (int > 99999) throw createError({ statusCode: 400, statusMessage: '数量过大' })
  return int
}

export function normalizeId(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const num = Number(value)
  return Number.isInteger(num) && num > 0 ? num : null
}

export function requireId(param: string | undefined, label = '编号'): number {
  const id = normalizeId(param)
  if (id === null) throw createError({ statusCode: 400, statusMessage: `${label}不正确` })
  return id
}

export function normalizeTagNames(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  const names: string[] = []
  for (const entry of value) {
    if (typeof entry !== 'string') continue
    const name = entry.trim().slice(0, 20)
    if (!name) continue
    if (!names.includes(name)) names.push(name)
    if (names.length >= 12) break
  }
  return names
}
