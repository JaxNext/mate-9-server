import { useDb } from '../../utils/db'
import { requireMemberName } from '../../utils/auth'
import { normalizeId } from '../../utils/validate'

/**
 * 批量移入盒子：已关联其它盒子的物品视为「从原盒移入」。
 * boxId 传 null 表示批量移出为未入盒物品（位置用原盒位置兜底）。
 */
export default defineEventHandler(async (event) => {
  requireMemberName(event)
  const body = (await readBody(event)) as Record<string, unknown> | null
  const db = useDb()

  const ids = Array.isArray(body?.itemIds)
    ? body.itemIds.map((value) => normalizeId(value)).filter((value): value is number => value !== null)
    : []
  if (!ids.length) throw createError({ statusCode: 400, statusMessage: '请先选择物品' })
  if (ids.length > 200) throw createError({ statusCode: 400, statusMessage: '一次最多移动 200 件' })

  const boxId = normalizeId(body?.boxId)
  if (boxId !== null) {
    const box = db.prepare('SELECT id FROM box WHERE id = ? AND deleted_at IS NULL').get(boxId)
    if (!box) throw createError({ statusCode: 400, statusMessage: '目标储物盒不存在或已删除' })
  }

  const target = boxId === null ? null : (db.prepare('SELECT position FROM box WHERE id = ?').get(boxId) as { position: string | null })

  let updated = 0
  db.exec('BEGIN')
  try {
    for (const id of ids) {
      const row = db
        .prepare('SELECT box_id, location FROM item WHERE id = ? AND deleted_at IS NULL')
        .get(id) as { box_id: number | null; location: string | null } | undefined
      if (!row) continue

      if (boxId === null) {
        let location = row.location?.trim() || ''
        if (!location && row.box_id !== null) {
          const origin = db.prepare('SELECT name, position FROM box WHERE id = ?').get(row.box_id) as
            | { name: string; position: string | null }
            | undefined
          location = origin?.position?.trim() || (origin ? `原「${origin.name}」盒内` : '')
        }
        if (!location) location = '未分类'

        db.prepare(
          "UPDATE item SET box_id = NULL, location = ?, updated_at = datetime('now') WHERE id = ?",
        ).run(location, id)
      } else {
        const location = row.location?.trim() || target?.position || null
        db.prepare(
          "UPDATE item SET box_id = ?, location = ?, updated_at = datetime('now') WHERE id = ?",
        ).run(boxId, location, id)
      }
      updated += 1
    }
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }

  return { ok: true, updated }
})
