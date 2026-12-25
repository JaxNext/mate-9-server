import { setResponseStatus } from 'h3'
import { useDb } from '../../utils/db'
import { requireMemberName } from '../../utils/auth'
import { attachBoxes, attachTags, type BoxRow, type ItemRow } from '../../utils/shape'
import { setItemTags } from '../../utils/tags'
import { normalizeId, normalizeName, normalizeQuantity, normalizeTagNames, normalizeText } from '../../utils/validate'
import { normalizePhotoPath } from '../../utils/storage'

export default defineEventHandler(async (event) => {
  const member = requireMemberName(event)
  const body = (await readBody(event)) as Record<string, unknown> | null
  const db = useDb()

  const name = normalizeName(body?.name, '物品名称')
  const quantity = normalizeQuantity(body?.quantity, 1)
  const notes = normalizeText(body?.notes, 1000)
  const photoPath = normalizePhotoPath(body?.photoPath)
  const tagNames = normalizeTagNames(body?.tags)

  let boxId = normalizeId(body?.boxId)
  if (boxId !== null) {
    const box = db.prepare('SELECT id FROM box WHERE id = ? AND deleted_at IS NULL').get(boxId) as unknown as
      | Pick<BoxRow, 'id'>
      | undefined
    if (!box) throw createError({ statusCode: 400, statusMessage: '储物盒不存在或已删除' })
  }

  let location = normalizeText(body?.location, 80)
  if (boxId === null && !location) {
    throw createError({ statusCode: 400, statusMessage: '不入盒的物品请填写存放位置' })
  }
  if (boxId !== null && !location) {
    const box = db.prepare('SELECT position FROM box WHERE id = ?').get(boxId) as { position: string | null }
    location = box.position
  }

  const result = db
    .prepare(
      `INSERT INTO item (box_id, name, photo_path, quantity, location, notes, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(boxId, name, photoPath, quantity, location, notes, member)

  const id = Number(result.lastInsertRowid)
  setItemTags(db, id, tagNames)

  const row = db.prepare('SELECT * FROM item WHERE id = ?').get(id) as unknown as ItemRow
  const [item] = attachBoxes(db, attachTags(db, [row]))

  setResponseStatus(event, 201)
  return item
})
