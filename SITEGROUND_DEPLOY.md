# SiteGround Node.js 运维与二次部署操作手册

本手册记录当前独立站项目（`autotranspro.com`）在 **SiteGround GrowBig（Node.js Projects）** 上的完整架构、日常修改/重新部署流程以及避坑指南。

---

## 一、当前线上架构一览

| 项目 | 当前配置 |
| :--- | :--- |
| **正式域名** | `https://autotranspro.com/`（已开启 `HTTPS Enforce` 强制 301 跳转 + Let's Encrypt 免费 SSL） |
| **管理后台** | `https://autotranspro.com/admin` |
| **托管方式** | SiteGround **GrowBig** → `Websites → NODE.JS PROJECTS`（Node.js 22.x） |
| **运行模式** | 单服务全栈：Express 后端同时托管 `/api/*` 接口、`/uploads/*` 素材以及编译后的前端 `client/dist` |
| **持久化数据库** | `DATA_DIR=/home/customer/www/autotranspro.com/data`（SQLite 文件：`storefront.db`） |
| **持久化上传目录** | `UPLOADS_DIR=/home/customer/www/autotranspro.com/data/uploads`（后台上传的商品图/Banner） |
| **图片与缓存优化** | 内置透明 WebP 协商中间件（`/uploads/seed/*.png` 自动返回体积小 83% 的 `.webp`）+ `30 天` 图片强缓存 + `1 年 immutable` 前端静态资源缓存 |

---

## 二、日常如何修改前后端并重新部署

### 方式 A：手动打包上传（当前已配置方式，最直接）

#### 第 1 步：本地开发与验证
在项目根目录 `d:\WEGOProject\Storefront` 打开终端：

```powershell
# 1. 启动本地前后端热更新开发服务器
npm run dev
# 前端访问: http://localhost:5173
# 后端接口: http://localhost:4000/api/health
```

修改完前端（`client/src/`）或后端（`server/src/`）代码后，先在本地编译前端，确保无 TypeScript/打包报错：

```powershell
# 2. 编译前端生产包（输出到 client/dist）
npm --prefix client run build
```

#### 第 2 步：一键打包部署 ZIP
在项目根目录运行以下 PowerShell 脚本，会在桌面或项目目录生成干净的 `storefront-deploy.zip`（自动排除 `node_modules`、本地 `.env` 和本地测试数据库，不会覆盖线上数据）：

```powershell
$stage = Join-Path $env:TEMP "storefront-stage"
$zipPath = "D:\WEGOProject\Storefront\storefront-deploy.zip"
if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
if (Test-Path $zipPath) { Remove-Item $zipPath -Force }
New-Item -ItemType Directory -Path $stage -Force | Out-Null

# 根目录文件
Copy-Item "package.json", "package-lock.json", ".gitignore" -Destination $stage

# 后端源码 + 默认素材（不打包 node_modules / .env / 本地 data）
$serverStage = Join-Path $stage "server"
New-Item -ItemType Directory -Path $serverStage -Force | Out-Null
Copy-Item "server\package.json", "server\package-lock.json", "server\.env.example" -Destination $serverStage
Copy-Item "server\src" -Destination (Join-Path $serverStage "src") -Recurse
New-Item -ItemType Directory -Path (Join-Path $serverStage "uploads") -Force | Out-Null
Copy-Item "server\uploads\seed" -Destination (Join-Path $serverStage "uploads\seed") -Recurse

# 前端源码 + 已编译好的 dist（不打包 node_modules）
$clientStage = Join-Path $stage "client"
New-Item -ItemType Directory -Path $clientStage -Force | Out-Null
Copy-Item "client\package.json", "client\package-lock.json", "client\index.html", "client\vite.config.ts", "client\tsconfig.json", "client\tsconfig.app.json", "client\tsconfig.node.json" -Destination $clientStage -ErrorAction SilentlyContinue
Copy-Item "client\src" -Destination (Join-Path $clientStage "src") -Recurse
Copy-Item "client\dist" -Destination (Join-Path $clientStage "dist") -Recurse

# 使用 POSIX 兼容的 tar 打包为 zip
Push-Location $stage
tar.exe -a -c -f $zipPath .
Pop-Location
Write-Host "打包完成: $zipPath"
```

#### 第 3 步：上传到 SiteGround 发布
1. 登录 SiteGround Client Area：`https://my.siteground.com/websites/nodejs`
2. 找到 `autotranspro.com`，点击 **SITE TOOLS**。
3. 进入左侧菜单 **Node.js → Deployment Options**。
4. 在 **Deploy method** 列表中点击右侧操作菜单（或直接点 **SAVE AND DEPLOY** 进入上传向导）。
5. 上传刚生成的 `storefront-deploy.zip`，点击 **CONTINUE** 等待出现 **Deployed!** 即可。
6. 发布完成后，建议把本地临时的 `storefront-deploy.zip` 删除，避免误提交到 Git。

---

### 方式 B：改用 GitHub 自动部署（后续高频迭代推荐）

如果你以后需要频繁修改代码，建议把项目推到 GitHub 私有仓库，实现 **`git push` 自动上线**：

1. 把本地代码推送到 GitHub 仓库（`.gitignore` 已正确排除 `node_modules`、`.env`、`server/data/*.db`）。
2. 进入 Site Tools → **Node.js → Deployment Options**，把部署方式切换为 **GitHub Repository**，选择你的仓库与分支（如 `main`）。
3. **关键配置**：在 **Build settings** 里将 **Build command** 改回：
   ```text
   run build
   ```
   （根目录 `package.json` 的 `build` 脚本已适配 SiteGround 生产环境，会自动执行 `npm --prefix server install --omit=dev && npm --prefix client install --include=dev && npm --prefix client run build`。）
4. 开启 **Auto-deploy**。以后每次在本地执行 `git push`，SiteGround 会自动拉取代码、编译前端并重启服务。

---

## 三、重要注意事项与避坑指南

### 1. 数据与图片持久化（绝对不要删这两个环境变量）
SiteGround 每次重新部署都会重建应用代码目录，**放在代码目录里的文件会被覆盖**。  
务必在 Site Tools → **Node.js → Deployment Options → Manage Environment Variables** 中保留以下变量：
- `DATA_DIR` = `/home/customer/www/autotranspro.com/data`（SQLite 数据库所在目录）
- `UPLOADS_DIR` = `/home/customer/www/autotranspro.com/data/uploads`（后台上传图片所在目录）

> **备份建议**：可以定期通过 Site Tools → **Site → File Manager** 或 **SSH** 下载 `/home/customer/www/autotranspro.com/data/storefront.db` 和 `uploads/` 目录做异地备份。

### 2. Node.js 版本必须保持 ≥ 22.5
后端 `server/src/db.js` 使用了 Node.js 原生内置的 `node:sqlite` 模块，在 Site Tools → **Node.js → Deployment Options** 中 **Node version** 必须保持在 **22 或更高版本**，切勿降级到 Node 18/20。

### 3. Build Command（构建命令）差异说明
- **手动 ZIP 上传模式**（当前）：因为 ZIP 里已包含本地编译好的 `client/dist`，Build command 设为 `run postinstall`（只安装后端 5 个生产依赖，部署最快且不消耗服务器编译内存）。
- **GitHub 自动部署模式**：Build command 需设为 `run build`，由 SiteGround 在云端执行前端构建。

### 4. 安全必做检查清单
- **修改默认管理员密码**：首次上线后请立刻登录 `https://autotranspro.com/admin` 修改默认密码（`admin123`）。
- **配置强随机 `JWT_SECRET`**：在 Site Tools → **Node.js → Deployment Options → Add New Environment Variables** 中新增 `JWT_SECRET`（随便填一串 32 位以上随机字符），防止使用默认密钥。
- **完成域名邮箱验证**：检查注册 `autotranspro.com` 时使用的邮箱，点击 SiteGround 发出的域名验证链接，避免域名因未验证被暂停解析。
- **HTTPS 强制跳转**：保持 Site Tools → **Security → HTTPS Enforce** 为开启状态（已为你开启）。

### 5. 图片加载速度与后续提速建议
- 以后在后台上传新的商品图或轮播图时，建议**先压缩为 WebP 或 JPG 格式**（单张商品图控制在 `100 KB` 以内、轮播大图控制在 `250 KB` 以内），避免直接上传几 MB 的原图。
- 如果面向全球或国内访客希望进一步提速，可以将 `autotranspro.com` 免费接入 **Cloudflare CDN**（缓存静态图片与 JS/CSS 到全球边缘节点）。

### 6. 线上排错方法
如果某次发布后网站打不开或接口报错：
1. 先访问 `https://autotranspro.com/api/health`，确认后端进程是否存活。
2. 在 Site Tools → **Node.js → Deployment Options** 查看最近一次构建日志（Build logs）。
3. 通过 Site Tools → **Devs → SSH Keys Manager** 登录 SSH 查看服务端实时日志与文件目录权限。
4. **注意动态接口缓存**：SiteGround 的 NGINX 反向代理默认会对没有 `Cache-Control` 头的 `GET` 请求启用 Dynamic Cache（`X-Proxy-Cache: HIT`）。本项目已在 `server/src/index.js` 中对所有 `/api/*` 统一添加了 `Cache-Control: no-store, no-cache, must-revalidate, private`，确保后台装修、商品、分类等修改立即生效。
