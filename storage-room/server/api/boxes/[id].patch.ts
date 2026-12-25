import { useDb } from '../../utils/db'
import { requireMemberName } from '../../utils/auth'
import { mapBox, type BoxRow } from '../../utils/shape'
import { normalizeName, normalizeText, requireId } from '../../utils/validate'

export default defineEventHandler(async (event) => {
  requireMemberName(event)
  const id = requireId(getRouterParam(event, 'id'), '盒子编号')
  const body = (await readBody(event)) as Record<string, unknown> | null

  const db = useDb()
  const row = db.prepare('SELECT * FROM box WHERE id = ? AND deleted_at IS NULL').get(id) as unknown as
    | BoxRow
    | undefined
  if (!row) throw createError({ statusCode: 404, statusMessage: '储物盒不存在或已删除' })

  const name = 'name' in (body ?? {}) ? normalizeName(body?.name, '盒子名称') : row.name
  const position = 'position' in (body ?? {}) ? normalizeText(body?.position, 60) : row.position
  const color = 'color' in (body ?? {}) ? normalizeText(body?.color, 20) : row.color

  db.prepare("UPDATE box SET name = ?, position = ?, color = ?, updated_at = datetime('now') WHERE id = ?").run(
    name,
    position,
    color,
    id,
  )

  const updated = db.prepare('SELECT * FROM box WHERE id = ?').get(id) as unknown as BoxRow
  return mapBox(updated)
})
