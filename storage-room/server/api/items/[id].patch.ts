import { useDb } from '../../utils/db'
import { requireMemberName } from '../../utils/auth'
import { attachBoxes, attachTags, type ItemRow } from '../../utils/shape'
import { setItemTags } from '../../utils/tags'
import { normalizeId, normalizeName, normalizeQuantity, normalizeTagNames, normalizeText, requireId } from '../../utils/validate'
import { normalizePhotoPath, removePhotoFile } from '../../utils/storage'

export default defineEventHandler(async (event) => {
  requireMemberName(event)
  const id = requireId(getRouterParam(event, 'id'), '物品编号')
  const body = (await readBody(event)) as Record<string, unknown> | null
  const db = useDb()

  const row = db.prepare('SELECT * FROM item WHERE id = ? AND deleted_at IS NULL').get(id) as unknown as
    | ItemRow
    | undefined
  if (!row) throw createError({ statusCode: 404, statusMessage: '物品不存在或已删除' })

  const payload = body ?? {}
  const name = 'name' in payload ? normalizeName(payload.name, '物品名称') : row.name
  const quantity = 'quantity' in payload ? normalizeQuantity(payload.quantity, row.quantity) : row.quantity
  const notes = 'notes' in payload ? normalizeText(payload.notes, 1000) : row.notes
  const photoPath = 'photoPath' in payload ? normalizePhotoPath(payload.photoPath) : row.photo_path

  let boxId = row.box_id
  if ('boxId' in payload) {
    boxId = normalizeId(payload.boxId)
    if (boxId !== null) {
      const box = db.prepare('SELECT id FROM box WHERE id = ? AND deleted_at IS NULL').get(boxId)
      if (!box) throw createError({ statusCode: 400, statusMessage: '储物盒不存在或已删除' })
    }
  }

  let location = 'location' in payload ? normalizeText(payload.location, 80) : row.location
  if (boxId === null && !location) {
    throw createError({ statusCode: 400, statusMessage: '不入盒的物品请填写存放位置' })
  }

  db.prepare(
    `UPDATE item
     SET box_id = ?, name = ?, photo_path = ?, quantity = ?, location = ?, notes = ?, updated_at = datetime('now')
     WHERE id = ?`,
  ).run(boxId, name, photoPath, quantity, location, notes, id)

  if ('tags' in payload) setItemTags(db, id, normalizeTagNames(payload.tags))

  if (row.photo_path && row.photo_path !== photoPath) removePhotoFile(row.photo_path)

  const updated = db.prepare('SELECT * FROM item WHERE id = ?').get(id) as unknown as ItemRow
  const [item] = attachBoxes(db, attachTags(db, [updated]))
  return item
})
