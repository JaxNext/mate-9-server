#!/bin/sh
# 发布家庭服务导航页到 Mate9 的 Caddy 静态目录
# 用法：./deploy.sh
# 可覆盖变量：MATE9_HOST（默认 mate9）、MATE9_PORTAL_DIR（默认 mate9-portal）
set -eu

cd "$(dirname "$0")"

HOST="${MATE9_HOST:-mate9}"
REMOTE_DIR="${MATE9_PORTAL_DIR:-mate9-portal}"

echo "==> 上传导航页到 $HOST:~/$REMOTE_DIR"
ssh "$HOST" "mkdir -p ~/$REMOTE_DIR"
rsync -az --delete --exclude deploy.sh ./ "$HOST:~/$REMOTE_DIR/"

echo "==> 完成，访问 http://$HOST:8080（本机访问用 Mate9 的局域网 IP）"
