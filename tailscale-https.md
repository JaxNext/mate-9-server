# Mate9 上 Tailscale HTTPS 域名实施方案

> **最终结论（2026-12-26）：放弃 HTTPS，storage-room 直接用纯 HTTP。**
> NFC 贴写 `http://192.168.123.33:8082/box/<nfc_code>`，碰一下浏览器直接打开，**不会有证书警告页**（仅地址栏显示「不安全」角标）。
> 下面 1–8 节保留为**实施记录**：记录了尝试 Tailscale 权威证书的三条路径及各自失败原因，供以后参考（例如换设备、换部署环境时可复现）。

| 尝试过的路径 | 结果 | 失败原因 |
|---|---|---|
| A. Mac 跑 `tailscale cert` 签 Mate9 的域名 | ❌ | Tailscale 只允许给**当前节点自己**的域名签证书，报 `invalid domain; must be one of ["mbp-jax..."]` |
| B. tsnet 用户态网关跑在 Mate9 上 | ❌ | 与手机上的 Android Tailscale App 抢网卡：tsnet 把 App 的 `tun1`（`100.99.71.16`）当成自己的出口，控制面登录卡在 `doLogin` 不返回 |
| C. Caddy 本地 CA（`tls internal`）+ 手机装根证书 | 未采用 | 需要每台家人手机手动安装一次 CA，用户选择更简单的纯 HTTP |

顺带解决并记录的两个 Termux 环境坑：
1. **Go 静态二进制在 Android 上解析不了域名** —— Android 没有 `/etc/resolv.conf`，需自行探测可用 DNS（路由器 `192.168.123.1` 可用）。
2. **Tailscale 的 `dnscache` 单例在包初始化时固定了空 resolver** —— 只覆盖 `net.DefaultResolver` 无效，必须同时覆盖 `dnscache.Get().Forward`。

> 建议：在路由器给 Mate9 做 **DHCP 地址保留**（固定 `192.168.123.33`），否则 NFC 里的 IP 会在重新分配后失效。

---

## 1. 为什么需要 Tailscale HTTPS

NFC「碰一碰」直链的 URL 形如 `https://mate9.tailc78a3d.ts.net:8443/box/<nfc_code>`，需要满足：

1. **手机信任该证书** —— 自签证书（Caddy `tls internal`）不被 iOS/Android 系统信任，会报「此连接非私密连接」，NFC 拉起浏览器时体验断裂。
2. **证书有公网可达的域名** —— 家庭局域网是私有 IP，Let's Encrypt 无法给 `192.168.x.x` 或 `.local` 签发证书。
3. **纯局域网无需暴露公网端口** —— Tailscale 是 overlay 网络，证书由 Tailscale 代签，不需要路由器开端口、不需要公网 IP。

Tailscale 恰好提供：**MagicDNS 域名**（`<hostname>.tailc78a3d.ts.net`）+ **自动签发的 Let's Encrypt 证书**（受系统信任），完美覆盖以上三点。

---

## 2. 现状与约束

| 项 | 现状 / 约束 |
|---|---|
| Mate9 | unrooted Android 9，Termux 环境 |
| 端口 | Termux 无 root，**无法监听 443（<1024）**，HTTPS 需用高位端口（如 `8443`） |
| Caddy | 已安装，现监听 `:8080`，Caddyfile 在 `~/Caddyfile`，用 `setsid caddy run` 后台运行 |
| 服务 | storage-room(8082)、family-calendar(8081)、mate9-monitor(8080)，均 pm2 常驻 |
| SSH | 已配置，Mac 可通过 `ssh mate9` / `scp` 管理（deploy.sh 在用） |
| Tailscale CLI | Android 官方 App **不暴露 `tailscale cert` 命令**，证书需在另一台 tailnet 设备（Mac）上签发 |

**核心约束结论**：
- 证书签发/续期 → 由 **Mac**（已加入同一 tailnet）跑 `tailscale cert`。
- TLS 终结 → Mate9 上的 **Caddy**，监听高位端口 `8443`。
- 证书域名 → `mate9.tailc78a3d.ts.net`（Tailscale 只给节点名这一级域名，不能自造 `storage.mate9...` 子域；不同服务用路径或端口区分）。

---

## 2.1 实测结论（2026-12-25，与上方假设冲突，务必先看）

实际查了 Mate9 与本机 Mac 的 Tailscale 状态，结果与「已组好 tailnet、直接签发证书」的假设**不一致**：

| 检查项 | 实测结果 |
|---|---|
| Mate9 是否安装 Tailscale | **未安装**：无 `tailscale` 命令、无 `tun` 虚拟网卡、无 `100.x` 地址、`pm list packages` 无 tailscale 包、无任何 VPN 连接 |
| Mate9 当前网络 | 仅 `wlan0` = `192.168.123.33/24`（家庭局域网） |
| Mac 是否安装 Tailscale | 已装 `/Applications/Tailscale.app`，系统扩展进程存在，但**主程序未运行/未连接**（`tailscale status` 报 `CLI credentials are not available`），无 `100.x` 地址 |
| Mac 使用的控制平面 | **不是官方 Tailscale SaaS**：缓存配置 `ControlURL = https://intra.mcpcc.cc`，`DomainName = intra.mcpcc.cc`，`MagicDNSName` 为占位值 `example.com` |
| 登录账号 | `qianjunyinggo@gmail.com`（DisplayName: Jax），profile ID 6666，最后更新 2025-04 |
| 控制服务器可达性 | `intra.mcpcc.cc` 解析到 `198.18.0.206`（代理工具 fake-IP 网段），TLS 直连失败 —— 只在特定代理/内网环境可达 |

**由此得出的关键结论**：

1. 目前**不存在 `mate9.tailc78a3d.ts.net` 形式的域名**，无法按上文「阶段 2」直接 `tailscale cert mate9.xxx.ts.net`。
2. Mac 连接的是**自建/企业控制服务器**（形似 Headscale）。Headscale 类控制平面**不提供 `tailscale cert` 所需的 Cert API**，官方路径拿证书大概率失败。
3. 把家里的 Mate9 接入 `intra.mcpcc.cc` 这个自建网络，涉及把家庭服务器放进公司/自建网络，**合规与安全上需要你确认是否合适**。
4. 因此本方案需要先选定控制平面：官方个人 tailnet（推荐），还是自有公网域名方案（见 §2.2）。

## 2.2 实测后的两条可行路线

| 路线 | 做法 | 优点 | 代价 |
|---|---|---|---|
| **路线 1：新建官方个人 tailnet（推荐）** | Mac 上退出当前自建控制平面，改用官方 Tailscale 登录个人账号；Mate9 装官方 App 加入同一 tailnet；其余按本文阶段 2–5 执行 | 真的是 `tailscale cert` 一条命令，`*.ts.net` 证书受信、自动滚动；与公司网络隔离 | 需要新建/使用个人 Tailscale 账号；Mac 需切换控制平面（可能影响现有用法） |
| **路线 2：自有域名 + DNS-01（不依赖 Tailscale 证书）** | 用你已有的公网域名 `mcpcc.cc`（如 `home.mcpcc.cc`）指向 Mate9；Caddy 用 Cloudflare DNS-01 签发公共证书；HTTPS 走局域网/内网穿透 | 域名可控、证书 90 天自动续、无需 Tailscale 账号 | 需要该域名的 DNS API 权限（Cloudflare Token）；若要从外网访问还需端口映射或 Tunnel；家庭内网直接访问也能用（证书与访问路径无关） |

> **2026-12-26 决策**：`mcpcc.cc` 非本人域名且已弃用，**路线 2 排除**，最终采用路线 1（详见 §3）。


> 简言之：**路线 1 只解决「可信 HTTPS + 远程可达」，路线 2 只解决「可信 HTTPS」，外网可达性另议**。若只在家庭局域网内用 NFC（手机连家里 Wi-Fi），路线 2 用一个公网域名 + 内网解析即可，甚至不需要 Tailscale。


---

## 3. 方案决策（2026-12-26 已定）

**采用方案 A：官方个人 tailnet + MagicDNS + `tailscale cert` + Caddy 反代。**

用户已确认的三条前提：

1. `mcpcc.cc` 不是自己的域名，且已不再使用 → 排除路线 2（自有域名 + DNS-01）。
2. `intra.mcpcc.cc` 是别人的自建控制平面 → **Mate9 绝不接入该网络**，Mac 也需退出该控制平面。
3. 只在家里用、不需要外网访问 → 不追求公网可达性，Tailscale 只用来拿**受信的 `*.ts.net` 域名与证书**。

| 方案 | 结论 |
|---|---|
| **A. 官方 tailnet + `tailscale cert` + Caddy（`8443`）** | ✅ **采用** |
| B. Tailscale Serve | 备选；Android App 是否支持待验证，本期不做 |
| C. 自签证书（Caddy `tls internal`） | ❌ 手机不信任，已否决 |
| D. 自有域名 + DNS-01 | ❌ 域名非本人所有，不可用 |

> 补充：因为只在家庭局域网用，`*.ts.net` 域名在手机上靠 Tailscale App 的 MagicDNS 解析；
> 若不想让手机常开 Tailscale，可在路由器上把 `mate9.tailc78a3d.ts.net` 静态解析到 `192.168.123.33`（证书只看域名，照样有效）。二者选其一即可。

---

## 4. 前置条件

| # | 条件 | 说明 |
|---|---|---|
| 1 | **个人 Tailscale 账号** | 免费个人版即可（1 用户 / 100 台设备），不要用 `intra.mcpcc.cc` 那个 |
| 2 | **Mac 退出自建控制平面** | 当前 `ControlURL = https://intra.mcpcc.cc`，需登出并恢复官方 `controlplane.tailscale.com` |
| 3 | **Mac 安装并启用 CLI** | `tailscale cert` 需要 CLI；用 App 菜单的「Install CLI…」或 Homebrew |
| 4 | **tailnet 开启 MagicDNS + HTTPS Certificates** | 登录 <https://login.tailscale.com/admin/dns> 同时打开这两项，否则 `tailscale cert` 报错 |
| 5 | **Mate9 已加入同一 tailnet** | 官方 App（`com.tailscale.ipn`），设备名设为 `mate9` |
| 6 | **Mate9 只能连家庭网络** | 明确不接入 `intra.mcpcc.cc`；Mate9 上除个人 tailnet 外不装其它 VPN |

最终目标域名：**`mate9.tailc78a3d.ts.net`**（tailnet 后缀 `tailc78a3d.ts.net` 已由 Mac 端 `tailscale status` 确认；Mac 节点为 `jaxs-macbook-pro-2.tailc78a3d.ts.net` = `100.71.82.83`）。

---

## 5. 实施步骤

### 阶段 0：Mac 从别人的控制平面切回官方 ✅ 已完成（2026-12-26）

Mac 当前缓存着 `intra.mcpcc.cc` 的 profile，必须先清掉，避免继续连别人的控制服务器：

1. 打开 Tailscale.app，若已连接先 **Log out**，再 **Quit**。
2. 确认没有残留的 daemon 在跑：
   ```sh
   pgrep -fl tailscaled || echo "无 daemon 残留"
   ```
3. 清理缓存的控制平面地址（App 的 Debug 菜单里也有「Reset」选项，二选一）：
   ```sh
   defaults delete io.tailscale.ipn.macsys ControlURL 2>/dev/null || true
   defaults delete io.tailscale.ipn.macsys ControlURLSet 2>/dev/null || true
   ```
4. 重新打开 Tailscale.app，用**自己的账号**登录（Google/GitHub/Microsoft 均可），确认状态页显示的是官方 tailnet 名，而不是 `intra.mcpcc.cc`。
5. 安装 CLI（`tailscale cert` 要用）：
   ```sh
   # 方式一：App 菜单栏图标 → Install CLI…（生成 /usr/local/bin/tailscale）
   # 方式二：Homebrew
   brew install tailscale
   tailscale version   # 能输出版本号即 OK
   ```
6. 在 admin console 的 DNS 页开启 **MagicDNS** 与 **HTTPS Certificates**，记下 tailnet 名。

**实测结果（2026-12-26，账号已更换为 `jaxnext.github`，重新验证）**：

```
$ tailscale status
100.117.192.111  mbp-jax      JaxNext@  macOS    -
100.99.71.16     mate9        JaxNext@  android  idle, tx 2868 rx 4604
100.74.251.16    redmi-k40    JaxNext@  android  -

$ tailscale ping mate9
pong from mate9 (100.99.71.16) via 192.168.123.33:42292 in 87ms   # 局域网直连

$ curl http://100.99.71.16:8082/     → 200
```

→ tailnet 后缀 = **`tailc78a3d.ts.net`**，账号 `jaxnext.github`，Mac 节点 `mbp-jax`，Mate9 节点 `mate9`（`100.99.71.16`，在线、局域网直连）。

> 账号切换后 tailnet 变了，**新 tailnet 的「HTTPS Certificates」开关默认关闭**，此时 `tailscale cert` 报
> `500 Internal Server Error: your Tailscale account does not support getting TLS certs`，
> 需在新 tailnet 后台重新打开（见阶段 0 第 6 步）。
> 另一个 Mac 本机问题：代理工具把 `*.ts.net` 劫持到 fake-IP（`198.18.0.x`），导致 Mac 上用域名访问失败；验证时请用 IP，或在代理里把 `*.ts.net` 加直连。



### 阶段 1：Mate9 加入个人 tailnet 并确认可达

> **必须是 Android 应用，不能在 Termux 里装。**
> Tailscale 要创建系统级 `tun` 网卡并改路由，属于 VPN 权限；Termux 无 root，`tailscaled` 在 Android 上无法创建 tun（权限拒绝），装上也起不来。
> 正确做法：装官方 App（`com.tailscale.ipn`，通过 Android `VpnService` 获得系统授权）；Termux 只是被动使用者，App 接通后 Termux 内 `curl` 同样可达。

1. Mate9 安装官方 Tailscale App，**登录同一个个人账号**（`qianjunyinggo@gmail.com`）。

   > **Mate9 是鸿蒙 2.x（无 GMS），不需要也不要折腾 Google Play**，直接用官方 APK 侧载：
   > ```
   > https://pkgs.tailscale.com/stable/tailscale-android-universal-1.106.7.apk
   > ```
   > 备选：F-Droid `com.tailscale.ipn`。安装时允许「外部来源应用」；首次连接允许「VPN 连接请求」（`VpnService` 授权）。
   > 鸿蒙后台保活：设置 → 应用 → Tailscale → 耗电管理 → 允许后台活动，否则锁屏后 MagicDNS 解析会失效。

2. App 内把设备名改为 `mate9`，确认拿到 `100.x.y.z` 地址、状态为 Connected。
3. 在 admin console → Machines 里确认 Mate9 的 FQDN 为 `mate9.tailc78a3d.ts.net`。
4. 从 Mac 验证连通性：
   ```sh
   tailscale status | grep mate9
   tailscale ping mate9
   curl -s -o /dev/null -w "%{http_code}\n" --max-time 5 http://mate9.tailc78a3d.ts.net:8082/
   ```
   预期 `200`（storage-room 监听 `0.0.0.0:8082`）。

> 注：家庭局域网内 Tailscale 会走 direct（局域网直连），不依赖公网带宽；但**首次登录与证书签发需要联网**。
> 手机端已确认**常开 Tailscale**，因此 `*.ts.net` 由 MagicDNS 解析，无需在路由器加静态 DNS。



### 阶段 2：Mac 签发 Tailscale HTTPS 证书

```sh
mkdir -p ~/.tailscale-certs
tailscale cert \
  --cert-file="$HOME/.tailscale-certs/mate9.crt" \
  --key-file="$HOME/.tailscale-certs/mate9.key" \
  mate9.tailc78a3d.ts.net
```

- 命令成功后，`mate9.crt` 为证书链（叶子 + 中间 CA），`mate9.key` 为私钥。
- 证书由 Let's Encrypt 签发，有效期 90 天，Tailscale 会自动滚动，**需定时重跑本命令拉新**（见阶段 4）。
- 若报 `MagicDNS is not enabled` 或 `HTTPS is not enabled`，回到阶段 0 第 6 步在 admin console 打开 **MagicDNS** 与 **HTTPS Certificates**。
- 重复执行是安全的：证书离到期还远时，Tailscale 会直接返回现有证书，不会反复签发。

> **注意 flag 写法**：必须用 `--cert-file=...` 等号形式、且域名放最后，否则会报 `Usage: tailscale cert ...`。
> **已验证（2026-12-26）**：用 Mac 自身节点做过真实签发测试，得到 Let's Encrypt 证书 `CN=jaxs-macbook-pro-2.tailc78a3d.ts.net`，`notAfter=2027-03-26`（90 天），链路可用。



### 阶段 3：同步证书到 Mate9 并配置 Caddy

1. 在 Mate9 上建证书目录并推证书：
   ```sh
   ssh mate9 "mkdir -p ~/certs"
   scp ~/.tailscale-certs/mate9.crt ~/.tailscale-certs/mate9.key mate9:~/certs/
   ```

2. 在根目录 `Caddyfile` 中新增一个 HTTPS 站点（`8443`），按路径把不同服务反代出去。根路径给 storage-room（NFC 直链最短）：

   ```caddyfile
   # 原有 monitor（HTTP 内网直连不变）
   :8080 {
       handle /api/* {
           reverse_proxy 127.0.0.1:3100
       }
       handle {
           root * {$HOME}/mate9-monitor-web
           file_server
       }
   }

   # 新增：Tailscale HTTPS（根路径 → storage-room）
   mate9.tailc78a3d.ts.net:8443 {
       tls {$HOME}/certs/mate9.crt {$HOME}/certs/mate9.key

       # storage-room（根路径，含 /api、/uploads、SPA 路由）
       handle {
           reverse_proxy 127.0.0.1:8082
       }
   }
   ```

   > 说明：
   > - `tls <cert> <key>` 显式指定 Tailscale 证书，Caddy 不再走 ACME。
   > - storage-room 的 Nuxt SPA 路由 `/box/:id`、`/item/:id`、`/manage/*` 都在根路径，反代根即可。
   > - 证书域名 `mate9.tailc78a3d.ts.net` 只验证域名、不验证端口，`https://mate9.tailc78a3d.ts.net:8443/...` 完全有效。
   > - 若要让 calendar(8081) 也走 HTTPS，再加 `handle /calendar/*` 之类路径分流（前端基路径需相应调整，本期不做）。

3. 部署并校验（复用现有 deploy-caddy.sh 的流程）：
   ```sh
   ./deploy-caddy.sh
   ```
   或手动：
   ```sh
   scp Caddyfile mate9:Caddyfile
   ssh mate9 'caddy validate --config ~/Caddyfile && caddy reload --config ~/Caddyfile'
   ```

### 阶段 4：证书自动续期与同步

证书 90 天一续，为避免 Mac 忘记续期导致过期，用一个脚本 + 定时任务每天跑一次。

Mac 上脚本 `~/.tailscale-certs/renew.sh`：

```sh
#!/bin/sh
set -eu
HOST=mate9
FQDN="mate9.tailc78a3d.ts.net"
DIR="$HOME/.tailscale-certs"

tailscale cert "$FQDN" \
  --cert-file "$DIR/mate9.crt" \
  --key-file  "$DIR/mate9.key"

scp "$DIR/mate9.crt" "$DIR/mate9.key" "$HOST:~/certs/"
ssh "$HOST" 'caddy reload --config ~/Caddyfile'
```

定时：`crontab -e` 加一行（每天 03:30）：

```cron
30 3 * * * /bin/sh "$HOME/.tailscale-certs/renew.sh" >> "$HOME/.tailscale-certs/renew.log" 2>&1
```

> 若 Mac 长期关机，证书最多还有约 90 天缓冲；到期前需跑一次脚本。可在「设置 → 日历」加个每月提醒兜底。

### 阶段 5：验证

```sh
# Mac 上（走 tailnet）
curl -s -o /dev/null -w "storage HTTPS %{http_code}\n" --max-time 8 https://mate9.tailc78a3d.ts.net:8443/

# 用 openssl 看证书是否有效、域名是否匹配
echo | openssl s_client -connect mate9.tailc78a3d.ts.net:8443 -servername mate9.tailc78a3d.ts.net 2>/dev/null \
  | openssl x509 -noout -issuer -subject -dates
```

手机端（关键）：用手机浏览器打开 `https://mate9.tailc78a3d.ts.net:8443/`，确认**无证书警告**、地址栏显示锁图标。

---

## 6. NFC 直链使用（对接 storage-room）

证书就绪后，NFC v2 只需：

1. 给每个储物盒生成 `nfc_code`（数据库已预留 `box.nfc_code` 字段）。
2. NFC 贴写入 NDEF URL：`https://mate9.tailc78a3d.ts.net:8443/box/<nfc_code>`。
3. 手机碰一下 → 系统识别 URL → 拉起浏览器，无证书警告，直接进入该盒子页面。

> 带 `:8443` 端口不影响证书信任，NDEF URL 支持端口号。若未来切到方案 B（Tailscale Serve），把 URL 里的 `:8443` 去掉即可。

---

## 7. 风险与回退

| 风险 | 影响 | 应对 |
|---|---|---|
| Mac 关机导致证书过期 | HTTPS 短暂失效（HTTP 内网直连不受影响） | 90 天缓冲 + 每天续期 + 日历提醒 |
| 更换 tailnet 或设备重装 | FQDN / 证书失效 | 重跑阶段 1–3，更新 Caddyfile 域名 |
| Tailscale 账号超限 | 设备加不进 | 免费版够用（家庭几台设备） |
| 证书私钥泄露 | 理论可被中间人 | 私钥只存 Mac + Mate9，不提交 git |
| `8443` 端口被占 | Caddy 起不来 | 换 `8444` 等其它高位端口，同步更新 NFC URL |

回退：任何时刻可直接回到 HTTP 内网直连（`http://192.168.123.33:8082/`），NFC 功能暂时退回「无 NFC / 用二维码」——HTTPS 只影响 NFC 直链，不影响现有网页使用。

---

## 8. 决策与进度（已收尾）

**最终决策（2026-12-26）**：**放弃 HTTPS，改用纯 HTTP。**

`storage-room` 直接走 `http://192.168.123.33:8082/`，NFC 贴写：

```
http://192.168.123.33:8082/box/<nfc_code>
```

理由：三条 HTTPS 路径全部受阻（见文首表格），而「只在家里用」的场景下纯 HTTP 完全没有证书警告页，体验差异只在地址栏那个「不安全」角标。

**已清理的产物**（避免留死代码）：
| 文件 | 处理 |
|---|---|
| `tsnet-gateway/`（Go 网关，20MB 二进制） | 已删除（本机与 Mate9 双端） |
| `tailscale-cert-sync.sh` | 已删除 |
| `Caddyfile` 里的 `:8443` HTTPS 站点 | 已回滚，仅保留 `:8080` monitor |

**保留的成果（与 HTTPS 无关，仍有效）**：
- Mac 与 Mate9 已加入官方个人 tailnet `tailc78a3d.ts.net`（账号 `jaxnext.github`），互通正常
- Tailscale 仍可用于远程运维（`ssh mate9` 之外的备用通道），但不参与站点访问
- 已排除把 Mate9 接入他人控制平面 `intra.mcpcc.cc`

**后续建议**：
1. **路由器给 Mate9 做 DHCP 地址保留**（固定 `192.168.123.33`），否则 NFC 里的 IP 会失效
2. （v2）storage-room 生成 `nfc_code`，NFC 贴写上述 `http://` URL
3. 若将来确实需要 HTTPS（例如用摄像头、Service Worker），再走「Caddy 本地 CA + 手机装根证书」路线





