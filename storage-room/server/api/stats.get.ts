import { useDb } from '../utils/db'
import { uploadsStats } from '../utils/storage'

export default defineEventHandler(() => {
  const db = useDb()

  const boxCount = Number((db.prepare('SELECT COUNT(*) AS c FROM box WHERE deleted_at IS NULL').get() as { c: number }).c)
  const itemCount = Number((db.prepare('SELECT COUNT(*) AS c FROM item WHERE deleted_at IS NULL').get() as { c: number }).c)
  const unboxedCount = Number(
    (db.prepare('SELECT COUNT(*) AS c FROM item WHERE deleted_at IS NULL AND box_id IS NULL').get() as { c: number }).c,
  )
  const tagCount = Number((db.prepare('SELECT COUNT(*) AS c FROM tag WHERE deleted_at IS NULL').get() as { c: number }).c)
  const trashCount = Number(
    (
      db
        .prepare(
          `SELECT (SELECT COUNT(*) FROM box WHERE deleted_at IS NOT NULL)
                + (SELECT COUNT(*) FROM item WHERE deleted_at IS NOT NULL)
                + (SELECT COUNT(*) FROM tag WHERE deleted_at IS NOT NULL) AS c`,
        )
        .get() as { c: number }
    ).c,
  )

  return { boxCount, itemCount, unboxedCount, tagCount, trashCount, photos: uploadsStats() }
})
