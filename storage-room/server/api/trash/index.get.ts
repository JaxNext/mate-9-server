import { useDb } from '../../utils/db'
import { PURGE_AFTER_DAYS } from '../../utils/cleanup'
import type { BoxRow, ItemRow, TagRow } from '../../utils/shape'

/** 回收站：列出 30 天内软删除的盒子 / 物品 / 标签，并给出彻底清除时间。 */
export default defineEventHandler(() => {
  const db = useDb()

  const boxes = db
    .prepare(
      `SELECT *, datetime(deleted_at, '+${PURGE_AFTER_DAYS} days') AS purge_at
       FROM box WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC`,
    )
    .all() as unknown as Array<BoxRow & { purge_at: string }>

  const items = db
    .prepare(
      `SELECT i.*, b.name AS origin_box_name, datetime(i.deleted_at, '+${PURGE_AFTER_DAYS} days') AS purge_at
       FROM item i LEFT JOIN box b ON b.id = i.box_id
       WHERE i.deleted_at IS NOT NULL ORDER BY i.deleted_at DESC`,
    )
    .all() as unknown as Array<ItemRow & { origin_box_name: string | null; purge_at: string }>

  const tags = db
    .prepare(
      `SELECT *, datetime(deleted_at, '+${PURGE_AFTER_DAYS} days') AS purge_at
       FROM tag WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC`,
    )
    .all() as unknown as Array<TagRow & { purge_at: string }>

  return {
    boxes: boxes.map((row) => ({ id: row.id, name: row.name, position: row.position, deletedAt: row.deleted_at, purgeAt: row.purge_at })),
    items: items.map((row) => ({
      id: row.id,
      name: row.name,
      photoPath: row.photo_path,
      quantity: row.quantity,
      location: row.location,
      deletedAt: row.deleted_at,
      purgeAt: row.purge_at,
    })),
    tags: tags.map((row) => ({ id: row.id, name: row.name, deletedAt: row.deleted_at, purgeAt: row.purge_at })),
  }
})
