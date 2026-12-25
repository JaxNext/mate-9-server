import { useDb } from '../../utils/db'
import { requireMemberName } from '../../utils/auth'
import { requireId } from '../../utils/validate'

/** 删除标签：软删除并解除与物品的关联（物品本身不受影响）。 */
export default defineEventHandler((event) => {
  requireMemberName(event)
  const id = requireId(getRouterParam(event, 'id'), '标签编号')
  const db = useDb()

  const row = db.prepare('SELECT id FROM tag WHERE id = ? AND deleted_at IS NULL').get(id)
  if (!row) throw createError({ statusCode: 404, statusMessage: '标签不存在或已删除' })

  db.exec('BEGIN')
  try {
    db.prepare('DELETE FROM item_tag WHERE tag_id = ?').run(id)
    db.prepare("UPDATE tag SET deleted_at = datetime('now') WHERE id = ?").run(id)
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }

  return { ok: true }
})
