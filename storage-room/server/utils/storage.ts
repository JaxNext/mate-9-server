import { mkdirSync, readdirSync, statSync, unlinkSync } from 'node:fs'
import { isAbsolute, join, resolve } from 'node:path'

const MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
}

export function uploadsDir(): string {
  const configured = process.env.STORAGE_UPLOAD_DIR || 'data/uploads'
  const dir = isAbsolute(configured) ? configured : resolve(process.cwd(), configured)
  mkdirSync(dir, { recursive: true })
  return dir
}

export function contentTypeFor(file: string): string {
  const ext = file.split('.').pop()?.toLowerCase() ?? ''
  return MIME[ext] ?? 'application/octet-stream'
}

/** 只允许 /uploads/xxx.jpg 形式的相对路径，防止越权读写。 */
export function normalizePhotoPath(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed) return null
  if (!/^\/uploads\/[A-Za-z0-9._-]+$/.test(trimmed)) return null
  return trimmed
}

/** 删除照片文件（忽略不存在的情况）。 */
export function removePhotoFile(photoPath: string | null) {
  if (!photoPath) return
  const name = photoPath.split('/').pop()
  if (!name) return
  try {
    unlinkSync(join(uploadsDir(), name))
  } catch {
    // 文件已不存在，忽略
  }
}

/** 统计上传目录占用，供设置页展示。 */
export function uploadsStats(): { files: number; bytes: number } {
  const dir = uploadsDir()
  let files = 0
  let bytes = 0
  for (const name of readdirSync(dir)) {
    try {
      const info = statSync(join(dir, name))
      if (info.isFile()) {
        files += 1
        bytes += info.size
      }
    } catch {
      // 忽略读不到的条目
    }
  }
  return { files, bytes }
}
