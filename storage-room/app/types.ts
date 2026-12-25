export interface Box {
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

export interface Tag {
  id: number
  name: string
  count?: number
}

export interface Item {
  id: number
  boxId: number | null
  boxName: string | null
  boxPosition: string | null
  name: string
  photoPath: string | null
  quantity: number
  location: string | null
  notes: string | null
  tags: Tag[]
  createdBy: string | null
  updatedAt: string
  deletedAt: string | null
}

export interface TrashData {
  boxes: Array<{ id: number; name: string; position: string | null; deletedAt: string; purgeAt: string }>
  items: Array<{
    id: number
    name: string
    photoPath: string | null
    quantity: number
    location: string | null
    deletedAt: string
    purgeAt: string
  }>
  tags: Array<{ id: number; name: string; deletedAt: string; purgeAt: string }>
}
