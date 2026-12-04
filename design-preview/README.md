# 本地运行与检查

当前真实页面为 Home、认证、Plants 列表与电站 Overview / Devices / Site details、Inverter settings、Fault & warning、Service Ticket、Cell balance、Module balance、Device track 与通知中心。Plants 详情、测试 API、工作区标签和深链接均可直接刷新恢复。需要 Node.js 22 或更新版本，运行网页没有第三方依赖，不需要 npm install。

```powershell
npm run dev
```

打开 [Home](http://127.0.0.1:4173/home?glass=figma)。根路径 `/` 与 `/home.html` 会以 `308` 规范到 `/home`；Plants 为 `/plants`，电站详情为 `/plants/:id`。监听 127.0.0.1:4173，可用 WATTDESK_PREVIEW_PORT 改端口。正式材质只保留 figma。路由规则见 [站点路由](../docs/ROUTING.md)。

当前 Windows 工作区另有一个固定 stub 预览：<http://127.0.0.1:4175/home?glass=figma>。
它由计划任务 `WattDesk Preview Stub 4175` 管理，登录后自动启动，并由
`dev/preview-4175.ps1` 在服务退出后每 2 秒自动重启。不要用一次性后台进程替代该
任务；需要停用时运行 `Stop-ScheduledTask -TaskName 'WattDesk Preview Stub 4175'`。

## 测试 API 数据

继续使用 `preview-start.cmd` 启动的 `4173` 预览即可，不需要另开服务。打开
<http://127.0.0.1:4173/dev/api-login.html?next=/plants>，该页会把浏览器数据源
切到 WattDesk 测试 API，登录后进入真实 Plants 列表；测试凭据只从浏览器表单输入，
Token 存在浏览器 `localStorage`，并镜像到同源 Cookie 作为刷新兜底；刷新和同一
浏览器新标签无需再次登录。点击
`Use sample data` 可恢复默认样例数据。Plants 最近一次成功列表会在整页刷新时
先行恢复并在后台校验，避免先出现整页 Loading 或把已有列表清空。
本地预览服务还提供仅 `127.0.0.1` 可访问的 `/dev/api-session`：浏览器没有 Token、
Token 过期或刷新失败时，会用 `.env.local` 中已有的测试凭据自动恢复测试会话，
无需在每次代码更新后重新登录。该入口不属于正式 API，也不会部署线上。

`npm run dev:test` 仍保留为需要同源代理时的高级启动方式，但不是使用测试数据的前置条件。

## 页面批注

需要指出具体哪个元素要改时，用本地批注模式：

1. 打开 <http://127.0.0.1:4173/home?glass=figma&annotate=1>（`npm run dev` 保持运行）。
2. 点右下角「批注」，鼠标移到元素上出现高亮框，单击即可写意见；`Alt+↑/↓` 或面板里的「上一级 / 下一级」切换要批注的层级。
3. `Ctrl/⌘+Enter` 保存，页面上留下编号图钉；再点图钉可以修改或删除。
4. 批注按页面写入本目录 `annotations.json`，同时存在浏览器 `localStorage`；「复制」可导出纯文本清单。

批注层只在 URL 带 `?annotate=1` 时由 `server.js` 注入：普通页面、`npm run test:visual` 截图和 `npm run build:site` 产物都不包含它。`annotations.json` 是本地反馈记录，已加入 `.gitignore`，不代表业务数据。

## 常用命令

```powershell
npm run check         # 当前 JS 语法
npm run sync          # 生成精简场景、双主题颜色和文字 styles
npm run audit:assets  # 缺失/闲置运行资产
npm test              # 全站分层回归：路由、工作区、共享组件、各业务页与响应式
npm run test:visual   # 与整理前双主题 × 双尺寸截图比较
```

浏览器检查前保持预览服务运行。检查需要 Playwright 与 Chrome/Chromium，不会自动下载浏览器。tests/runtime.cjs 优先读取 WATTDESK_PLAYWRIGHT 指定模块，再尝试可解析的 playwright，最后使用当前 Codex 桌面依赖；WATTDESK_BROWSER 指定浏览器，否则查找 Windows 系统 Chrome 或使用 Playwright 的既有浏览器。WATTDESK_PREVIEW_URL 可指定完整首页 URL；URL 路由专项为 `node tests/verify-routing.cjs`。

像素比对还需 Python + Pillow，WATTDESK_PYTHON 可指定 Python。环境缺失应如实报告，
不能将跳过检查记为通过。`tests/output/` 只保存可重新生成的截图和视频，可以整体
清理；`verify-*`、`run.cjs`、`runtime.cjs` 与 `tests/fixtures/` 是回归实现和固定
基线，不得随输出删除，也不要为消除失败直接覆盖基线。当前 `run.cjs` 注册 54 个
套件；日常修改按风险运行专项，只有用户明确要求完整回归时才运行全量 `npm test`。

## 发布

线上 <https://wattdesk-preview.carlwang.cn/> 由 Cloudflare 从仓库 `master` 构建：构建命令 `npm run build:site:public`，部署命令 `npx wrangler deploy --assets=./dist`，根目录 `/design-preview`。

```powershell
npm run build:site:public   # 本地构建到 dist/，仅用于自检，不入库
```

提交并 Push 后 Cloudflare 自动重建；完整流程、产物边界与发布后验证见 [发布与部署](../docs/DEPLOYMENT.md)。不要手改 `dist/`，也不要把 `dist/` 或 `dist-public/` 提交进仓库。

## 来源和入口

- design/figma/：原始变量、文字 style、玻璃分层与完整场景，不是第二套运行配置。
- src/foundations/colors.css、type.css：生成文件，不手改。
- src/foundations/tokens.css：语义别名、共享节奏及已确认的控件值。
- src/pages/home/data/：生成的精简场景、素材绑定、主题适配和运行期排版投影；排版投影由 `npm run sync:type` 从设计归档生成，避免把完整 Figma 元数据发布到站点。
- home-assets/：实际使用的本地 Figma SVG / 字体，保留文件名溯源。

更新来源后运行 npm run sync，再检查引用与真实浏览器。Figma 修改不会自动同步到网页。

先读根目录 [开发规则](../AGENTS.md)、[项目地图](../docs/PROJECT-MAP.md)、[设计规范](../DESIGN-SYSTEM.md)、[当前状态](../docs/PROJECT-STATUS.md)。架构与实际 API 见 [架构](../docs/ARCHITECTURE.md)、[组件手册](../docs/COMPONENTS.md)。
