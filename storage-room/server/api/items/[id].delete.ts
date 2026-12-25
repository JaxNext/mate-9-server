import { useDb } from '../../utils/db'
import { requireMemberName } from '../../utils/auth'
import { type ItemRow } from '../../utils/shape'
import { requireId } from '../../utils/validate'

/**
 * 删除物品：软删除的同时解除与盒子的关联，照片文件留到 30 天后清理。
 * 恢复时按设计只恢复为「未入盒物品」，不会回到原盒子。
 */
export default defineEventHandler((event) => {
  requireMemberName(event)
  const id = requireId(getRouterParam(event, 'id'), '物品编号')
  const db = useDb()

  const row = db.prepare('SELECT * FROM item WHERE id = ? AND deleted_at IS NULL').get(id) as unknown as
    | ItemRow
    | undefined
  if (!row) throw createError({ statusCode: 404, statusMessage: '物品不存在或已删除' })

  if (row.box_id !== null) {
    const box = db.prepare('SELECT position FROM box WHERE id = ?').get(row.box_id) as
      | { position: string | null }
      | undefined
    const fallback = row.location?.trim() || box?.position || null
    db.prepare(
      `UPDATE item
       SET box_id = NULL, location = ?, deleted_at = datetime('now'), updated_at = datetime('now')
       WHERE id = ?`,
    ).run(fallback, id)
  } else {
    db.prepare("UPDATE item SET deleted_at = datetime('now'), updated_at = datetime('now') WHERE id = ?").run(id)
  }

  return { ok: true }
})
