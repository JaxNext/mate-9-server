import type { DatabaseSync } from 'node:sqlite'

export interface BoxRow {
  id: number
  name: string
  position: string | null
  color: string | null
  nfc_code: string | null
  created_by: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface ItemRow {
  id: number
  box_id: number | null
  name: string
  photo_path: string | null
  quantity: number
  location: string | null
  notes: string | null
  created_by: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface TagRow {
  id: number
  name: string
  created_at: string
  deleted_at: string | null
}

export interface TagDTO {
  id: number
  name: string
}

export interface BoxDTO {
  id: number
  name: string
  position: string | null
  color: string | null
  nfcCode: string | null
  itemCount: number
  photoPath: string | null
  createdBy: string | null
  updatedAt: string
  deletedAt: string | null
}

export interface ItemDTO {
  id: number
  boxId: number | null
  boxName: string | null
  boxPosition: string | null
  name: string
  photoPath: string | null
  quantity: number
  location: string | null
  notes: string | null
  tags: TagDTO[]
  createdBy: string | null
  updatedAt: string
  deletedAt: string | null
}

export function mapBox(row: BoxRow, extra: { itemCount?: number; photoPath?: string | null } = {}): BoxDTO {
  return {
    id: row.id,
    name: row.name,
    position: row.position,
    color: row.color,
    nfcCode: row.nfc_code,
    itemCount: extra.itemCount ?? 0,
    photoPath: extra.photoPath ?? null,
    createdBy: row.created_by,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  }
}

/** 一次性把一批物品的标签查出来，避免 N+1。 */
export function attachTags(db: DatabaseSync, rows: ItemRow[]): ItemDTO[] {
  const tagMap = new Map<number, TagDTO[]>()
  if (rows.length) {
    const placeholders = rows.map(() => '?').join(',')
    const links = db
      .prepare(
        `SELECT it.item_id AS item_id, t.id, t.name
         FROM item_tag it JOIN tag t ON t.id = it.tag_id
         WHERE it.item_id IN (${placeholders})
         ORDER BY t.name COLLATE NOCASE`,
      )
      .all(...rows.map((row) => row.id)) as Array<{ item_id: number; id: number; name: string }>

    for (const link of links) {
      const list = tagMap.get(link.item_id) ?? []
      list.push({ id: link.id, name: link.name })
      tagMap.set(link.item_id, list)
    }
  }

  return rows.map((row) => ({
    id: row.id,
    boxId: row.box_id,
    boxName: null,
    boxPosition: null,
    name: row.name,
    photoPath: row.photo_path,
    quantity: row.quantity,
    location: row.location,
    notes: row.notes,
    tags: tagMap.get(row.id) ?? [],
    createdBy: row.created_by,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  }))
}

/** 给物品补上所属盒名称与位置（未入盒时为 null）。 */
export function attachBoxes(db: DatabaseSync, items: ItemDTO[]): ItemDTO[] {
  const boxIds = [...new Set(items.map((item) => item.boxId).filter((id): id is number => id !== null))]
  if (!boxIds.length) return items

  const placeholders = boxIds.map(() => '?').join(',')
  const boxes = db
    .prepare(`SELECT id, name, position FROM box WHERE id IN (${placeholders})`)
    .all(...boxIds) as Array<{ id: number; name: string; position: string | null }>
  const map = new Map(boxes.map((box) => [box.id, box]))

  return items.map((item) => {
    const box = item.boxId === null ? undefined : map.get(item.boxId)
    return { ...item, boxName: box?.name ?? null, boxPosition: box?.position ?? null }
  })
}
