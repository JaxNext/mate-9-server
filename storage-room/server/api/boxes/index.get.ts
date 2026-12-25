import { useDb } from '../../utils/db'
import { mapBox, type BoxRow } from '../../utils/shape'

export default defineEventHandler((event) => {
  const q = String(getQuery(event).q ?? '').trim()
  const db = useDb()

  const rows = db
    .prepare(
      `SELECT * FROM box
       WHERE deleted_at IS NULL ${q ? 'AND name LIKE ?' : ''}
       ORDER BY name COLLATE NOCASE`,
    )
    .all(...(q ? [`%${q}%`] : [])) as unknown as BoxRow[]

  const boxes = rows.map((row) => {
    const stat = db
      .prepare(
        `SELECT COUNT(*) AS count,
                (SELECT photo_path FROM item
                 WHERE box_id = ? AND deleted_at IS NULL AND photo_path IS NOT NULL
                 ORDER BY updated_at DESC LIMIT 1) AS photo
         FROM item WHERE box_id = ? AND deleted_at IS NULL`,
      )
      .get(row.id, row.id) as { count: number; photo: string | null }

    return mapBox(row, { itemCount: Number(stat.count), photoPath: stat.photo })
  })

  const unboxed = db
    .prepare('SELECT COUNT(*) AS count FROM item WHERE deleted_at IS NULL AND box_id IS NULL')
    .get() as { count: number }

  return { boxes, unboxedCount: Number(unboxed.count) }
})
