import type { H3Event } from 'h3'
import { createError, getHeader } from 'h3'

/**
 * 写操作必须带 x-member-name（前端 encodeURIComponent 后放在头里）。
 * 无密码体系下这只是行为约束，不是权限控制。
 */
export function requireMemberName(event: H3Event): string {
  const raw = getHeader(event, 'x-member-name')
  if (!raw) throw createError({ statusCode: 401, statusMessage: '请先输入你的名字' })

  let decoded = raw
  try {
    decoded = decodeURIComponent(raw)
  } catch {
    // 头部可能已是明文，忽略解码失败
  }

  const name = decoded.trim().slice(0, 24)
  if (!name) throw createError({ statusCode: 401, statusMessage: '请先输入你的名字' })
  return name
}
