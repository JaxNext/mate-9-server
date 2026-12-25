#!/bin/sh
# 构建并发布「储物间」到 Mate9 家庭服务器
# 用法：./deploy.sh
# 可覆盖变量：MATE9_HOST（默认 mate9）、MATE9_REMOTE_DIR（默认 storage-room）、MATE9_PORT（默认 8082）
set -eu

cd "$(dirname "$0")"

HOST="${MATE9_HOST:-mate9}"
REMOTE_DIR="${MATE9_REMOTE_DIR:-storage-room}"
PORT="${MATE9_PORT:-8082}"

echo "==> 构建（Nuxt SPA + Nitro node-server）"
pnpm build

echo "==> 上传 .output 到 $HOST:~/$REMOTE_DIR"
ssh "$HOST" "mkdir -p ~/$REMOTE_DIR/data/uploads"
rsync -az --delete .output/ "$HOST:~/$REMOTE_DIR/.output/"
rsync -az backup.mjs "$HOST:~/$REMOTE_DIR/backup.mjs"

echo "==> 重启 pm2（端口 ${PORT}）"
ssh "$HOST" "cd ~/$REMOTE_DIR && \
  if pm2 describe storage-room >/dev/null 2>&1; then \
    PORT=${PORT} pm2 restart storage-room --update-env; \
  else \
    PORT=${PORT} pm2 start .output/server/index.mjs --name storage-room --max-memory-restart 300M; \
  fi && pm2 save"

echo "==> 配置每日备份（03:40；数据库保留 7 份，照片每周日打包保留 4 份）"
ssh "$HOST" "cd ~/$REMOTE_DIR && \
  if pm2 describe storage-room-backup >/dev/null 2>&1; then \
    pm2 restart storage-room-backup >/dev/null; \
  else \
    pm2 start backup.mjs --name storage-room-backup --cron '40 3 * * *' --no-autorestart >/dev/null; \
  fi && pm2 save >/dev/null"

echo "==> 完成：http://192.168.123.33:${PORT}"
echo "    数据：~/$REMOTE_DIR/data/storage.db，照片：~/$REMOTE_DIR/data/uploads/"
echo "    备份：~/backup/storage-*.db、~/backup/storage-uploads-*.tar.gz"
