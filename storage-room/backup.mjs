import { DatabaseSync } from 'node:sqlite'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, statSync, unlinkSync } from 'node:fs'
import { dirname, isAbsolute, join, resolve } from 'node:path'
import { homedir } from 'node:os'

// 数据库快照：每天一份，保留最近 7 份
// 照片打包：每周日一份，保留最近 4 份
const configured = process.env.STORAGE_DB_PATH || 'data/storage.db'
const dbPath = isAbsolute(configured) ? configured : resolve(process.cwd(), configured)
const uploadsConfigured = process.env.STORAGE_UPLOAD_DIR || 'data/uploads'
const uploadsPath = isAbsolute(uploadsConfigured) ? uploadsConfigured : resolve(process.cwd(), uploadsConfigured)
const dir = process.env.STORAGE_BACKUP_DIR || join(homedir(), 'backup')
const keepDb = Number(process.env.STORAGE_BACKUP_KEEP || 7)
const keepPhotos = Number(process.env.STORAGE_PHOTO_KEEP || 4)

mkdirSync(dir, { recursive: true })

const now = new Date()
const pad = (value) => String(value).padStart(2, '0')
const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`

function prune(pattern, keep) {
  const files = readdirSync(dir)
    .filter((name) => pattern.test(name))
    .map((name) => ({ name, mtime: statSync(join(dir, name)).mtimeMs }))
    .sort((a, b) => b.mtime - a.mtime)
  for (const item of files.slice(keep)) unlinkSync(join(dir, item.name))
}

// 1. 数据库一致性快照（VACUUM INTO）
if (existsSync(dbPath)) {
  const dest = join(dir, `storage-${stamp}.db`)
  const db = new DatabaseSync(dbPath)
  db.exec(`VACUUM INTO '${dest.replaceAll("'", "''")}'`)
  db.close()
  prune(/^storage-\d{8}\.db$/, keepDb)
  console.log(`[backup] 数据库 ${dest}（保留 ${keepDb} 份）`)
} else {
  console.warn(`[backup] 未找到数据库 ${dbPath}，跳过`)
}

// 2. 每周日打包照片目录
if (now.getDay() === 0 && existsSync(uploadsPath)) {
  const dest = join(dir, `storage-uploads-${stamp}.tar.gz`)
  try {
    execFileSync('tar', ['-czf', dest, '-C', dirname(uploadsPath), 'uploads'])
    prune(/^storage-uploads-\d{8}\.tar\.gz$/, keepPhotos)
    console.log(`[backup] 照片 ${dest}（保留 ${keepPhotos} 份）`)
  } catch (error) {
    console.error('[backup] 照片打包失败', error)
  }
}
