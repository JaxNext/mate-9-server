import { useDb } from '../../utils/db'
import { requireMemberName } from '../../utils/auth'
import { normalizeId } from '../../utils/validate'

const TABLES: Record<string, string> = {
  box: 'box',
  item: 'item',
  tag: 'tag',
}

/**
 * 恢复回收站里的条目：
 * - 盒子恢复后是空盒子（物品在删除时已解绑，不会回来）
 * - 物品恢复后是未入盒物品（不会放回原盒子）
 * - 标签恢复后不自动恢复与物品的关联
 */
export default defineEventHandler(async (event) => {
  requireMemberName(event)
  const body = (await readBody(event)) as Record<string, unknown> | null

  const type = String(body?.type ?? '')
  const table = TABLES[type]
  if (!table) throw createError({ statusCode: 400, statusMessage: '类型不正确' })

  const id = normalizeId(body?.id)
  if (id === null) throw createError({ statusCode: 400, statusMessage: '编号不正确' })

  const db = useDb()
  const row = db.prepare(`SELECT id FROM ${table} WHERE id = ? AND deleted_at IS NOT NULL`).get(id)
  if (!row) throw createError({ statusCode: 404, statusMessage: '记录不存在或未在回收站中' })

  db.prepare(`UPDATE ${table} SET deleted_at = NULL WHERE id = ?`).run(id)
  return { ok: true, type, id }
})
