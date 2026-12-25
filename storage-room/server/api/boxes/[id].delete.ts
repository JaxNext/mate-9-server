import { useDb } from '../../utils/db'
import { requireMemberName } from '../../utils/auth'
import { mapBox, type BoxRow } from '../../utils/shape'
import { requireId } from '../../utils/validate'

/**
 * 删除储物盒：软删除盒子本身，盒内物品解绑并转为「未入盒物品」，绝不连带删除。
 * 物品位置为空时，用盒子位置（或盒子名）兜底，避免出现没有位置的散件。
 */
export default defineEventHandler((event) => {
  requireMemberName(event)
  const id = requireId(getRouterParam(event, 'id'), '盒子编号')
  const db = useDb()

  const row = db.prepare('SELECT * FROM box WHERE id = ? AND deleted_at IS NULL').get(id) as unknown as
    | BoxRow
    | undefined
  if (!row) throw createError({ statusCode: 404, statusMessage: '储物盒不存在或已删除' })

  const fallback = row.position?.trim() || `原「${row.name}」盒内`

  db.exec('BEGIN')
  try {
    db.prepare(
      `UPDATE item
       SET box_id = NULL,
           location = COALESCE(NULLIF(TRIM(location), ''), ?),
           updated_at = datetime('now')
       WHERE box_id = ? AND deleted_at IS NULL`,
    ).run(fallback, id)

    db.prepare("UPDATE box SET deleted_at = datetime('now'), updated_at = datetime('now') WHERE id = ?").run(id)
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }

  const moved = db
    .prepare('SELECT COUNT(*) AS count FROM item WHERE box_id IS NULL AND deleted_at IS NULL')
    .get() as { count: number }

  return { ok: true, unboxedCount: Number(moved.count) }
})
