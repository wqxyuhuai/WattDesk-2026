# 站点路由与 URL 规范

更新：2026-12-04。开发入口见 [AGENTS.md](../AGENTS.md)，视觉与组件规则分别见 [DESIGN-SYSTEM.md](../DESIGN-SYSTEM.md) 与 [COMPONENTS.md](./COMPONENTS.md)。

## 1. 当前 URL 表

| 页面 | 规范 URL | 当前内容 |
|---|---|---|
| Home | `/home` | 真实首页 |
| Sign in | `/login` | 邮箱、密码与协议确认；调用测试登录接口，保存 Token 后返回 Home |
| 密码确认 | `/login/password` | 复用同一完整登录表单；兼容直达页 |
| 找回密码 | `/forgot-password` | 邮箱、验证码、新密码与确认密码的完整单页表单；验证码与重置调用测试接口 |
| 找回密码兼容页 | `/forgot-password/verify` | 复用同一完整找回表单；兼容直达页 |
| 密码重置完成 | `/forgot-password/complete` | 测试环境重置完成态与返回登录 |
| 创建账户 | `/register` | Professional / Private 账户类型选择 |
| 个人账户注册 | `/register/private` | 个人资料、线上密码规则与法律确认；提交测试注册接口 |
| 专业账户 · 公司 ID | `/register/professional` | 上级公司 ID 六位输入；调用测试公司查询并保存 `parentId` |
| 专业账户 · 公司信息 | `/register/professional/company` | 公司名称、网站、国家与地址；不提供 Logo 上传 |
| 专业账户 · 管理员资料 | `/register/professional/profile` | 管理员身份、联系方式与密码；提交测试组织注册接口 |
| 注册完成 | `/register/complete` | 测试环境注册完成态 |
| Plants | `/plants`；`/plants?connection=online`；`/plants?status=attention` | 默认 46 条样例；本地开发可切换测试数据源并读取真实分页公司、状态和收藏；两个查询预设分别对应首页在线 / Attention 状态卡 |
| 电站详情 | `/plants/:id`；`/plants/:id?device=inverter|bms|heater&subsystem=<subSysId>` | 从列表行或自动建站 `?` 提示中的 `setup` 在新标签打开；Overview 按实际产品实例切换，同级多台 Battery 或 Heater 各自独立，`subsystem` 定位具体产品并参与刷新恢复 |
| 电站 Devices | `/plants/:id/devices`；可附带 `?device=` | 当前工作区标签内的设备列表；支持刷新、复制链接和浏览器历史。test 模式按测试 API 完成设备校验、绑定、命名、替换、解绑和固件升级；Inverter settings 保持本地预览 |
| Inverter settings | `/plants/:id/devices/inverter-settings?device=inverter&serial=<SN>` | 从 Devices 的逆变器设置入口打开；同一工作区标签内显示 route-backed 设置窗口，刷新、深链接和浏览器后退有效 |
| Inverter settings 简洁预览 | `/settings` | 固定打开 `p25` 的第一台逆变器；保持简洁 URL 并进入 standalone 模式 |
| Initialization · 20 kW | `/setup/20kw` | standalone 初始化预览；4 路 MPPT、单电池路径、20 kW 系列插画 |
| Initialization · 50 kW | `/setup/50kw` | standalone 初始化预览；4 路 MPPT、双电池路径、50 kW 系列插画 |
| 隐藏兼容站资料 | `/plants/:id/site`；可附带 `?device=` | 旧资料页直达兼容路由，不在详情页签中显示；会话内保存与刷新恢复样例的边界不变 |
| 电站 Site details | `/plants/:id/site-v2`；可附带 `?device=` | 当前可见的站点资料页；旧 `/site` 仅保留为隐藏兼容路由。test 模式接入基础资料、Owner、Visitor、权限和图片测试写入，地图通过 Mapbox Static Images API 加载 |
| 电站 Fault & warning | `/plants/:id/faults`；可附带 `?device=&subsystem=&faultId=` | route-backed Modal；底层保留 Overview，刷新恢复弹窗，关闭返回同一 Overview。无 `faultId` 显示列表，有 `faultId` 直接选中对应事件详情；默认所有系统，支持系统筛选、进行中 / 已结束排序和月份分组 |
| 电站 Service tickets | `/plants/:id/tickets`；可附带 `?device=&subsystem=&ticketId=` | route-backed Modal；底层保留 Overview。无 `ticketId` 显示当前电站工单列表，有 `ticketId` 直接显示详情；刷新恢复，关闭返回同一 Overview |
| 电站 System log | `/plants/:id/logs`；可附带 `?device=&subsystem=&logId=` | route-backed Modal；底层保留 Overview。无 `logId` 显示列表，有 `logId` 直接恢复手动日志详情；刷新恢复、关闭返回同一 Overview |
| Service ticket | `/service` | stub / test 双模式卡片列表；支持状态、范围和关键词筛选。test 模式读取真实分页、权限与关联 DTO，`New ticket` 在新标签打开新建编辑页 |
| 新建电站关联工单 | `/service/new?plantId=...&plantName=...` | 电站工单弹窗工具栏的玻璃加号在新标签打开；`plantId` 用于预选并提交关联电站，`plantName` 只用于首帧回显 |
| 新建工单 | `/service/new` | 新标签中的工单详情同构编辑页；test 模式读取真实电站、用户和公司候选并支持上传，发布成功后在当前标签切换到 `/service/:ticketId` |
| 工单详情 | `/service/:ticketId` | stub / test 双模式详情；test 模式支持刷新、编辑、删除、关闭 / 重开、树形回复和附件分类打开，写后静默刷新 |
| Statistics | `/statistics` | Coming soon |
| Cell balance | `/cell-balance` | 任务中心：Ongoing / Finished 可折叠分组、无表头透明行、详情、电芯进度、循环历史和暂停 / 继续 / 结束 |
| Module balance | `/module-balance` | 任务中心：Ongoing / Finished 可折叠分组、无表头透明行、详情、模块电压 / 均衡状态和结束任务 |
| Device track | `/device-track` | 全局 product / logger SN 搜索；结果展示通信、双 SN、型号、固件、硬件和关联电站，支持复制与电站跳转 |
| Wattsonic Technology | `/organisation` | 展示当前登录公司自身，不显示公司树；公司概览、Plant info 同款 Mapbox、Team management 与 Visitor management；stub / test 部分读写接入 |
| Your teams | `/teams` | 默认显示下级公司列表且不展示当前公司根节点或右侧详情；点击公司后才显示对应详情；stub / test 部分读写接入 |
| End users | `/users` | Coming soon |

- `/`、`/home.html`、`/index.html` 统一以 `308` 跳到 `/home`；保留查询参数。
- 登录与注册页面是同一 SPA 中的独立认证视图；显示时隐藏已登录工作区、侧栏和顶栏。所有路径必须支持直接打开与刷新，且不能回退为 Coming soon。认证操作经 `services/repositories/auth.js` 调用受控测试 API；登录只持久化 Token，账户字段、验证码与密码不进入 `sessionStorage` 工作区快照。公开查询和注册不得先自动登录测试账号；
- 页面路径忽略末尾斜杠，客户端会以 `replaceState` 收回规范 URL。
- 未知路径、未知电站 ID 和未知工单 ID 分别显示 `Page not found` / `Plant not found` / `Ticket not found`，不得静默回到 Home。
- 查询参数原样保留，例如 `/plants?glass=figma`、`/home?annotate=1`。
- 首页 `Sites online` 与 `Needs attention` 状态卡分别使用 `connection=online`、`status=attention`。列表页必须把预设还原为对应筛选 Chip；用户清除 Chip 或改成其他组合时，通过 `replaceState` 移除该预设参数，并继续保留 `glass` 等非路由查询参数。预设 URL 必须支持直接打开与刷新。
- 电站详情使用本地数据中的稳定 `id`（如 `p02`），不按名称或数组下标生成 URL。可选 `device` 只接受 `inverter`、`bms`、`heater`；缺省时页面读取该电站设备顺序并选中第一项。刷新、复制链接和标签恢复保留当前设备。详情页接入真实接口后沿用同一 URL 契约，接口 ID 或稳定设备 ID 变化必须视为 URL 变更。
- Devices 使用稳定 slug `devices`；与 Overview 之间切换写入当前工作区标签历史，并保留 `device` 查询参数。刷新、复制链接、标签恢复和浏览器前进/后退仍停留在对应状态。
- Inverter settings 使用稳定 slug `inverter-settings`，位于 `devices` 下；`serial` 用于在多台同类型设备中定位具体逆变器。只有右上 X 会返回 `/plants/:id/devices?device=inverter`；`Cancel` 只回滚当前主页面或当前 Grid 二级页并留在设置页。当前页 dirty 时切换主页面或 Grid 二级页会先显示共享确认；Discard 在点击当下启动目标页转场。空白遮罩和 Escape 都不退出。设置页的临时子页面和草稿不进入 URL；刷新后恢复样例设置，因为后端持久化尚未接入。
- `device` 继续表示设备类型，用于页面能力与统计布局；`subsystem` 表示具体实际产品。两者同时存在时，`subsystem` 优先决定 Overview 的选中产品、Energy trend 条件范围和统计摘要。仅带 `device` 的旧链接回落到该类型第一台产品，选择其他产品后补写 `subsystem`。
- `/settings`、`/setup/20kw` 与 `/setup/50kw` 是独立域名的公开简洁路径。
  `/settings` 固定映射到 `p25` 的第一台逆变器并启用 standalone。专属域名
  `inverter.carlwang.cn` 只代理这三个精确路径与静态资源；`/` 重定向到
  `/settings`，`/setup`、`/setup/30kw` 及其余 WattDesk 页面返回 404，避免通过
  独立域名访问整体设计。Worker 禁止使用 `/setup/*` 通配。
- `/setup/20kw` 与 `/setup/50kw` 是初始化流程的独立预览入口；线上地址分别为
  `https://inverter.carlwang.cn/setup/20kw` 和
  `https://inverter.carlwang.cn/setup/50kw`。前者使用
  `4 MPPT / 1 battery path` 夹具，后者使用 `4 MPPT / 2 battery paths`
  夹具；两者共用同一向导，刷新、主题切换和直接打开有效。当前只模拟最终提交，
  不写设备或 `Device_Init_Flag`。
- `/settings`、`/setup/20kw` 与 `/setup/50kw` 是仅有的公开分享路径，必须保持
  简洁。不得新增或恢复
  `wattdesk-preview` 长分享链接、`/inverter` 应用别名或
  `www.carlwang.cn/inverter` 备用路由；旧入口删除后，其 HTTP 响应应为 404。
- 独立预览仅在专用域名暴露给外部；standalone 模式隐藏 `#home`、侧栏、其他
  页面入口和关闭 X。页面底部主题按钮使用共享标准按钮，默认浅色、距底边
  `32px`，偏好按标签页会话保存，不得改变主站路由或主站主题默认值。
- Site details 使用稳定 slug `site`；与 Overview、Devices 之间切换写入当前工作区标签历史，并保留 `device` 查询参数。存在未保存编辑时，页签和父级返回先提示保存或取消。
- 可见的 Site details 使用稳定 slug `site-v2`，详情导航固定为 `Overview / Devices / Site details`；旧 `site` 隐藏且不显示页签。该页读取当前会话的 Site details 数据；刷新、复制链接与浏览器历史均保持 `device` 参数。
- Operations 只接受 `faults`、`logs`、`tickets` 三个稳定 slug，三者都是
  route-backed Modal。Service tickets 的 `ticketId` 只属于 `tickets`，Fault 的
  `faultId` 只属于 `faults`，手动 System log 的 `logId` 只属于 `logs`。刷新、
  复制链接、标签恢复和浏览器前进/后退都必须恢复对应弹层与详情，并保留
  `device / subsystem`；回到列表或关闭 Modal 时清除当前详情参数。
- 已加载的 Plants Overview 打开这三个 slug 时，只创建路由弹层并更新 URL，
  不得销毁或重建底层 Overview、图表、Statistics、设备轨和范围页签；关闭时只
  移除 Modal。只有刷新或首次深链接没有可复用 Overview 时才完整渲染页面。未知
  子页不得静默回落到 Overview。
- Service Ticket 详情使用稳定 `ticketId`（如 `st-25638663`）；可读票号只用于显示，不作为路由主键。`/service/new` 是新建编辑页的保留路径，直接刷新会重新开始空白编辑；发布成功后当前标签原地替换为稳定 `ticketId` URL。stub 新建工单只在页面会话内存在；test 模式以服务端返回 ID 为准，写后静默刷新当前详情。

## 2. 运行时规则

- `design-preview/src/pages/home/routes.js` 是路由、路径与搜索索引的唯一来源：`ROUTE_CATALOG[route].path` 定义可访问路径，`routeFromPath()` 负责路径到 `{route, params}`，`pathForRoute()` 负责反向生成。
- `workspace.js` 把**当前激活标签**的 `{route, params}` 镜像到地址栏：新导航用 `pushState`，初始规范化、标签内前进/后退用 `replaceState`，浏览器 `popstate` 时按 URL 恢复当前标签内容。
- 同一浏览器标签页刷新时，`workspace.js` 还会从 `sessionStorage` 的 `wattdesk.workspace.v1` 恢复标签集合、顺序、活动 ID 和安全快照。URL 是活动页面的最高优先级来源；恢复和再次持久化前按 `pathForRoute()` 的规范页面位置去重，保留第一个槽位，若活动项是重复项则把其最新 `{route, params}` 与页面快照合并到保留项并重映射 `activeId`。URL 命中已有页面时更新或激活该标签，不因 `device / subsystem / section` 的持久化竞态新增同页标签；失效资源剔除。关闭浏览器标签页后会话状态清空。
- Plants 列表行和自动建站 `?` 提示中的 `setup` 使用 `openRouteInNewTab()` 打开详情；若规范页面位置已有标签则直接激活，否则才新建。原列表标签及其历史保留；自动建站电站的标签标题为 `?`。`Back to Plants` 优先激活来源列表标签并关闭当前详情标签。无来源列表标签时回退到 `openRoute("plants")`。侧栏与首页快捷入口仍使用 `openRoute()`，但发现目标规范页面已有标签时也直接激活。
- Service Ticket 卡片使用 `openRouteInNewTab()` 新建并激活详情标签，原列表标签保留；详情标签标题使用工单标题。`Back to tickets` 优先激活来源列表标签并关闭当前详情标签，无来源列表标签时在当前标签内返回 `/service`。
- Service Ticket 的 `New ticket` 使用新标签打开 `/service/new`，原列表标签保留；新页直接进入编辑态并聚焦标题。发布后只把当前新标签的参数替换为该工单的 `ticketId`，不再额外新建标签；取消时关闭当前新标签并回到来源列表。
- 切换工作区标签会更新地址栏到该标签自己的路由；每个标签仍保留自己的滚动态、搜索、周期和标签内历史。标签身份使用规范页面位置：Plants 列表无论筛选参数如何只有一个；同一电站的 Overview、Devices、Site details、设置和不同 `subsystem` 是不同页面，可同时存在；完全相同的页面不得重复。
- `Add` 只允许一个 Home：当前已有 Home 时直接激活原标签；没有 Home 时才创建一个临时 Home，该临时 Home 只是下一次导航的来源。若导航目标在另一标签已存在，先激活该标签，再关闭这个临时 Home，不能把 Home 留在顶部形成两个相同标签。
- 带业务参数的入口（例如 Home 的 `View sites online / needing attention`）在激活已有标签后，必须同时应用请求的筛选参数；普通侧栏点击只激活已有标签，不覆盖其当前参数。
- 同一电站在不同子页面同时打开时，标签标题追加 `Overview / Devices / Site details` 等上下文；上下文相同但产品不同时再补充设备或子系统短标识，尾部的页面上下文不得被普通截断吞掉。
- 侧栏导航在每个顶层工作区标签内分别记忆最近一次位置：Plants 与 `/plants/:id` 属于同一 `plants` 分组，Service Ticket 与 `/service/:ticketId` 属于同一 `service` 分组。离开页面时保存完整 `{route, params}` 和页面滚动位置；从其他分组首次点击时恢复上次详情与滚动。已经处于该分组的详情或筛选页面时，再点同一侧栏入口回到该分组的规范列表页。记忆继续保留，下次从其他分组进入时仍先恢复上次位置。不同工作区标签拥有独立记忆，关闭标签时清理。
- 页面标题随路由更新：`WattDesk · Home`、`WattDesk · Plants`、`WattDesk · Silvio Bräuer`、`WattDesk · MPPT charge reduces to zero for no reason`。未知路由为 `WattDesk · Page not found`。
- 路由变化必须先关闭活动浮层（菜单、筛选、日期、搜索等），不把浮层带到新页面。
- 新增导航一律调用 `openRoute(route, {params})`，不要直接在页面里拼 URL 或调用 `history.pushState`；只有路由层可以写浏览器历史。
- 不使用 hash 路由；URL 必须是可直接分享、刷新和收藏的普通路径。

## 3. 深链接与部署

浏览器直接打开 `/plants/p02` 或 `/service/st-25638663` 时，静态资源层必须返回 SPA 外壳，再由客户端读取路径：

- 本地预览：`design-preview/server.js` 对 `/home`、`/plants`、`/plants/:id`、`/plants/:id/:section`、`/service`、`/service/:id` 及上表其余路径返回 `home.html`。
- 线上：`wrangler.jsonc` 使用 Workers Assets 的 `single-page-application` 未命中回退，把深链接返回给客户端路由；`scripts/build-site.cjs` 生成的 `_redirects` 只处理 `/`、`/home.html`、`/index.html` 到 `/home` 的规范跳转。不要恢复 `200` 代理到 `/index.html` 的规则，否则会被新版部署校验判定为循环。
- `/home` 由 Cloudflare 静态资源层从 `home.html` 提供；不得添加 `/home /home.html` 规则，否则会与自动重定向形成循环。
- 不使用 `/* /index.html 200` 这类全站兜底，避免把 `/src/*`、`/home-assets/*` 等真实资源也代理成 HTML。
- HTML 使用 `<base href="/">`，保证 `/plants/p02` 这类多级路径下的相对脚本、样式和素材仍从站点根解析。
- 深链接的 HTML 与页面资源都使用 `max-age=0, must-revalidate`，避免部署后 URL 已更新但 JS/CSS 仍是旧版。

## 4. 新增页面或详情路由

1. 在 `routes.js` 的 `ROUTE_CATALOG` 增加 `path`，并确认侧栏/搜索是否有入口。
2. 在 `server.js` 的 `canonicalRoutes` 与 `build-site.cjs` 的 `appRoutes` 同步路径。
3. 页面导航统一走 `openRoute`；详情类路由把稳定 ID 放在 `params`，不要把 ID 拼进页面内部状态。
4. 在 `tests/verify-routing.cjs` 增加直接打开、刷新、浏览器后退和标题断言。
5. 更新本文件、[PROJECT-STATUS.md](./PROJECT-STATUS.md) 和 [ARCHITECTURE.md](./ARCHITECTURE.md)。

## 5. 验证

```powershell
cd design-preview
npm run check
node tests/verify-routing.cjs
npm test
npm run build:site:public
```

必须实际验证：从 `/` 进入 `/home`；在 `/plants` 刷新仍在 Plants；打开 `/plants/p02` 后刷新仍是同一电站；打开 `/service/st-25638663` 后刷新仍是同一工单；两种详情返回来源列表；未知路径不回到 Home；构建产物 `_headers` 为 `/plants/*` 与 `/service/*` 保持 HTML 重验证。
独立预览另需验证：`inverter.carlwang.cn/` 302 到 `/settings`，`/settings`、
`/setup/20kw` 与 `/setup/50kw` 为 200；该域名 `/setup`、`/setup/30kw`、
`/home` 与 `/plants` 为 404，旧 `/inverter` 兼容入口为 404。
