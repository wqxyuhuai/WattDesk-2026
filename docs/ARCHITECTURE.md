# 架构与扩展约定

更新：2026-12-03。当前阶段采用原生网页，不引入新的 UI 框架、状态库或构建链。

```text
Source/
  AGENTS.md / DESIGN-SYSTEM.md / README.md
  docs/                         架构、组件、要求、状态、整理记录
      PROJECT-MAP.md              项目总索引、标准选择与交接流程
    history/                    历史业务规划，非当前视觉标准
  design-preview/
    home.html                   首页 HTML 外壳（/home 与深链接入口）
    server.js                   本地静态预览服务
    src/
      shared.css                全站共享样式入口
      foundations/              tokens、生成色/字、主题、时间、动效、几何、基础字体
      components/               控件、搜索、头像、玻璃、卡片、折叠、浮层
      services/                 API 配置、会话、请求客户端与后续 repository / adapter
      layouts/                  app-shell：侧栏与顶栏的组合
      pages/home/               首页装配、专用场景适配、局部 CSS
        data/                   生成的精简节点、素材绑定、主题映射、运行期排版投影
      pages/auth/               登录、找回密码与个人 / 专业注册共享状态机
      pages/plants/             Plants 列表、Overview、Devices 与 Site details
      pages/inverter-settings/  独立逆变器设置窗口、国别档案与页面状态
      pages/service-ticket/     Service Ticket 卡片列表、详情、原位编辑与回复
      pages/organisation/       Wattsonic Technology、公司树、团队与访客
    home-assets/                实际使用的本地 SVG / 字体
    design/figma/               完整 Figma 来源归档
    deploy/                     Inverter settings 独立预览 Worker
    scripts/                    生成和静态检查
    templates/                  新页面起始模板，非业务页面
    tests/fixtures/             固定回归基线
    tests/output/               检查产物，可清理
```

## 职责边界

依赖方向为页面 → layout / component → foundation。共享组件不能反向导入 `pages/home` 或依赖具体 Figma 节点 ID。`home-assets` 名称保留以稳定原素材 URL，实际是全站共用资产。

- 基础：`tokens.css` 的语义颜色引用按 Figma 变量 ID 生成的 `colors.css`；文字绑定完整命名 style。`dom.js` 只提供不带布局副作用的通用语义文本工厂。`time.js` 是相对 / 绝对时间的唯一格式化入口，`components/time-label.js` 统一生成可见 `<time>` 节点；页面只传时间值，不各自维护阈值、格式或属性。`design/figma/figma-type-source.json` 是带来源元数据的完整归档，`src/pages/home/data/type-runtime.json` 只保留运行所需的 `styles` 与 `rows`，由 `npm run sync:type` 同时生成，页面不直接读取设计归档。`geometry.js` 是连续圆角适配器的唯一启动入口，页面模块显式导入；不再需要 CSS 或独立空壳入口转发。材质和共享投影由各自组件入口控制。
- API 数据层：`src/services/` 是真实数据接入的唯一传输边界。`api-config.js` 只解析 `stub / test / production`；`/settings`、`/setup/20kw`、`/setup/50kw` 这类 bundled standalone 预览固定使用 stub，并忽略浏览器保存的 live 偏好。`auth-session.js` 管理自有站点会话；`api-client.js` 统一 URL、请求头、超时、响应 envelope、业务错误和 `0202` Token 刷新。本地 `server.js` 的 `/api/test/*` 使用精确方法 + 路径白名单代理测试后端，页面不得直接写测试 IP 或 Token。页面最终通过 repository / adapter 消费稳定 DTO，不能直接依赖官方接口字段。默认仍为 stub；test 模式已覆盖认证、Home、Plants、Overview、Devices、Site details、Energy trend、Fault & warning 全量历史、Cell balance、Module balance、通知和 Service Ticket 读写；production 未授权。
- 组件：共享外观、状态和行为契约；内容、尺寸、半径与业务操作由调用方提供，不能为了“统一”改变原稿几何。`components/controls.js` 同时提供低层真实按钮与标准按钮 DOM 工厂，玻璃实例生命周期仍由页面统一管理；`components/icons.js` 统一命名图标、原文件 URL、不透明遮罩和页面内联遮罩节点。`components/select-control.js` 统一单选触发器、共享菜单浮层、选项标记、关闭与焦点归还，页面不得复制选择器内部结构。`components/page-header.js` 同时提供页头结构和轻量文字动作；`components/search-surface.js` 统一搜索图标、清楚控件和玻璃字段。`components/pixel-card.js` 只负责原生 Canvas hover 纹理的绘制、主题重建和监听器清理；`components/flip-card.js` 只负责指针倾斜、反光与拖动回弹，不覆盖宿主的 click 动作；Service Ticket 卡片负责内容层级、语义状态和由共享 token 驱动的 hover 轻阴影。
- 滚动反馈：`components/scroll-feedback.js` / `.css` 负责长列表的视觉滑块、拖动和上下越界回弹；`components/bottom-scroll-guard.js` 提供可选的底部内容收缩保护。页面提供宿主、滚动视口、内容节点与内距，并保留列头、行样式、业务数据和局部背景。Home 主画布、搜索面板和菜单的 overflow 不因组件存在而自动替换。
- 外壳：`layouts/app-shell.js` 组合组件，`createAppShell({sidebar,header,workspacePanelId})` 接收页面提供的标签面板 ID，标签通过 `aria-controls` 指向该面板；组件不写死首页节点 ID。尚未提供 `workspacePanelId` 时组件不输出无效的 `aria-controls`。当前菜单以首页确认稿为准；后续按真实需求扩展配置，不提前制造不存在的路由。
- 首页：`scene.js` 只适配当前 Figma 绝对坐标提取，不是全站布局引擎。新页面使用语义 DOM 和适合内容的布局，不复制 scene JSON。live 模式下 `pages/home/account-data.js` 复用 PlantsRepository：读取完整电站列表中的 `focus` 项更新 Following，并用状态统计更新 Sites online / Needs attention；未确认设备总数与自用电聚合源的卡片显示 unavailable。
- Service Ticket：`pages/service-ticket/index.js` 装配卡片列表、详情、工单/回复的原位编辑、提及与附件；`data.js` 提供 stub 会话样例，`service-ticket.css` 只声明页面布局与视觉状态。test 模式经 repository / adapter 接入真实工单、树形回复、权限、电站 / 用户 / 公司候选、附件上传与全部对应写操作；写后静默刷新当前详情并保留滚动。附件按共享图片预览、安全文档新页、风险文件下载三级分流。
- Cell balance：`pages/cell-balance/index.js` 负责同一列模板的 Ongoing / Finished 任务列表、详情与状态交互，`task-dialog.js` 负责 Battery 设备行的多簇电芯选择与创建；`services/adapters/cell-balance.js` 把官方分页、单簇 / 多簇详情、任务创建配置和子任务映射为稳定 DTO，`services/repositories/cell-balance.js` 统一权限、任务读取、`GET /balance/task/multi/cell/info/{subSysId}`、`POST /balance/task/multi` 与 `PUT /balance/task`。页面不直接调用测试 API，也不复制线上 Vue 视觉；固定宽度、列比例、选择矩阵和行交互以页面 README 为准。
- Module balance：`pages/module-balance/index.js` 负责跨电站 plan 的 Ongoing / Finished 列表、详情与停止交互；`plan-dialog.js` 承载 Plants → Devices 的 Battery 手动创建流程；`services/adapters/module-balance.js` 将 plan、cluster 和 BMU DTO 映射为稳定结构；`services/repositories/module-balance.js` 统一 `Module_balance_read / Module_balance_set` 权限、任务 list / detail / stop、`GET /ops/autoBalancePlan/module/info/{sn}` 与 `POST /ops/autoBalancePlan/multi/manual`。完整边界见页面 README。
- Device track：`pages/device-track/index.js` 负责 SN 搜索、请求代际、复制、关联电站跳转和页面状态；`services/adapters/device-track.js` 将线上 product search DTO 映射为稳定结果和 `isBelong` 三态，`services/repositories/device-track.js` 统一 `Device_track` 权限、`GET /plant/product/search/{sn}` 及电站 Overview / Devices / Site details 落点权限。权限检查失败必须由页面显示 Retry，显式拒绝隐藏侧栏入口。搜索只读，不提供绑定、替换或设备控制；完整边界见页面 README。
- Organisation / Your teams：同一 `pages/organisation/index.js` / `.css` 工厂装配两个视图。`/organisation` 使用 current 模式，通过 `GET /company/current` 与 `/company/v2` 展示当前公司，不显示公司树；`/teams` 使用 teams 模式，查询 `/company/tree`、隐藏当前公司根节点，默认不选择公司，点击后才加载详情。`data.js` 提供 stub 样例。`services/adapters/organisation.js` 将公司、成员、访客、可选电站和权限响应映射为稳定 DTO，`services/repositories/organisation.js` 统一 `view/organization`、`view/organization/team_manage`、`view/organization/visitor_manage` 及公司 / 账户编辑、密码重置、启停、权限关系、新增成员和访客增删改/重置/启停接口。地图直接复用 Plant info 的 Mapbox 静态组件。当前测试边界覆盖公司、账户、成员和访客写操作；生产 API 与正式权限尚未接入。
- 交互：`pages/home/index.js` 只做装配；`layout.js` 负责响应式重排，`period.js` 周期与刷新，`search.js` 内联/全屏搜索，`workspace.js` 标签、会话级持久化、标签内历史与地址栏同步，`recent-visits.js` 本地最近访问，`routes.js` 是路由路径、`params` 与搜索索引的唯一清单。新增页面照此拆模块，不把业务逻辑堆回 `index.js`。
- URL：`routes.js` 的 `routeFromPath()` / `pathForRoute()` 负责路径与 `{route, params}` 互转，包括 `/plants/:id`、`/service/new` 与 `/service/:ticketId`；新建工单使用 `{newTicket:true}` 参数并由 `pathForRoute()` 生成规范路径。`workspace.js` 只在这里调用 `pushState` / `replaceState`，页面通过 `openRoute()` 导航。深层链接由 `server.js`（本地）与 `wrangler.jsonc` 的 Workers Assets `single-page-application` 回退（线上）返回 SPA 外壳；规则见 [ROUTING.md](./ROUTING.md)。
- Plants：默认 `stub` 仍由 `data.js` 提供 46 条样例。`home/index.js` 读取运行时 API 配置并创建 `PlantsRepository`；`pages/plants/index.js` 在 repository 为 live 时读取测试 API 第 1 页 100 条列表、真实公司树、收藏和详情快照，未登录时提供 local-only `/dev/api-login.html` 入口。local-only 登录页把数据源和 Token 写入浏览器 `localStorage`，会从旧 `sessionStorage` 自动迁移；因此在已经运行的 `preview-start.cmd` / `4173` 中无需重启，刷新和同一浏览器新标签都保持测试会话。本地 HTTP 预览直接使用测试 API，非本地环境仍走同源代理。页面只接收 adapter 生成的稳定行 DTO，`plantPower` 分量不擅自求和；当前分页筛选仍只作用于已加载页，完整服务端分页待后续契约。
- Plants Operations 子页沿用同一 `plants` route，通过
  `{plantId,device,subsystem?,section,ticketId?}` 参数生成
  `/plants/:id/faults|logs|tickets`；`sections.js` 是 slug 与显示名的共享清单。
  `faults` 与 `tickets` 使用 route-backed Modal，底层保留 Overview。
  Service tickets 直接复用 `pages/service-ticket`，由 `fixedPlantId` 收窄真实
  `POST /workOrder/list`，列表卡和详情通过 `ticketId` 在同一弹窗内切换。
  Overview 设备轨按实际产品实例组织，`subsystem` 同时传入统计、趋势和 Cell
  数据层。`statistics-period.js` 负责 Inverter Statistics 周期状态，
  `statistics-charts.js` 通过共享 `chart-primitives.js` 装配 SVG / readout /
  采样，`device-statistics.js` 负责 Battery / Heater 的线上统计与固定高度。
  `energy-trend.js` 独占真实时序、系统 / 指标 / Cell / Cluster 状态、全屏拆分
  和清理；数据经 `adapters/trend.js` 统一 DTO 后由 Plants repository 提供。
  Workspace 按 `pathForRoute()` 的规范页面位置恢复和去重标签；子页在当前标签内
  导航并支持刷新 / 历史。
- Fault & warning 使用 `pages/plants/faults.js` / `faults.css`、`fault-data.js`、`fault-code-badge.js` 与 `plant-timezone.js`。`createPlantFaults({presentation:"dialog"})` 生成弹窗内容，Plants 页面用共享 `createModalDialog()` 在保留的 Overview 上挂载 route-backed Modal；`/faults` 刷新恢复同一弹窗，关闭后回到原 `device / subsystem`。test / live 模式由 repository 读取 Ongoing、Closed 月份索引，并在展开月份时惰性请求该月记录；`subSysId` 同时作用于索引和月份事件请求。页面负责系统筛选、Ongoing / Closed 排序、月份分组、加载 / 错误 / Retry、可见事件键盘导航、列表选择和详情渲染。stub 模式继续读取本地样例；告警确认、清除、设备控制和持久化仍未接入。完整契约见 [FAULT-WARNING.md](./FAULT-WARNING.md)。
- System log 使用 `pages/plants/system-log.js` / `system-log.css` 与
  `system-log-data.js`。`/plants/:id/logs` 在 Overview 上挂载 route-backed Modal；
  列表经 `POST /plant/log/page` 读取，支持系统、类型、搜索和分页。`type=0`
  手动日志经 `?logId=` 在同一 Modal 内恢复详情，并优先使用列表 DTO、再调用
  `GET /plant/log/manual/{logId}`。新增手动日志调用
  `POST /plant/log/manual`；编辑和删除未接入。完整契约见
  [SYSTEM-LOG.md](./SYSTEM-LOG.md)。
- Devices 通过 `{plantId,device?,section:"devices"}` 生成 `/plants/:id/devices`；可见的 Site details 使用 `{plantId,device?,tab:"site-v2"}` 生成 `/plants/:id/site-v2`，旧 `{tab:"site"}` 仅保留隐藏兼容路由。三者仍属于 `plants` routeView，由 `pages/plants/index.js` 根据 section/tab 选择 `devices.js`、`site-details.js` 或 `site-details-v2.js`。`devices.js` 在 test 模式经 repository 执行 SN 校验、绑定、命名、替换、解绑与固件升级；`site-details-v2.js` 装配 Hero、Mapbox 和资料卡，test 模式接入基础资料、Owner、Visitor、权限与图片写入，stub 模式保持会话数据。`mapbox-static-map.js` 负责静态图片 API URL、单响应分区模糊、深浅主题 map bank 交叉淡变、首次入场和失败/无 Token 空白态。页面不直接请求测试 API，也不伪造未确认的硬件结果。
- 登录与注册使用 `pages/auth/index.js` 的单一状态机，`screens.js` 统一维护 11 个认证 URL 与标题。该 routeView 挂载到 `document.body`，显示时隐藏 Home 工作区与工作区 chrome；登录、找回密码、账户类型、个人资料、公司 ID、公司信息、管理员资料和完成态共享同一套表单结构、校验、选择器、弹窗、玻璃与页面转场。认证业务统一经 `services/repositories/auth.js` 调用受控测试 API，公开请求使用 `skipBootstrap:true` 与 `retryAuth:false`：登录 `POST /login`，验证码 `POST /user/password/reset/sendVerifyCode`，重置 `PUT /user/password/reset`，个人注册 `POST /user/end/register`，组织注册 `POST /company/register`，公司查询 `GET /company/queryByCode/{6-digit-code}`，国家列表 `GET /countryMap/list`。登录只持久化 Token；
- Inverter settings 使用 `{plantId,device:"inverter",section:"devices",settings:true,serial?}` 生成 route-backed 设置窗口。`devices.js` 只通过 `onOpenInverterSettings` 发出具体设备；`pages/plants/index.js` 负责路由和背景 Devices 装配，`pages/inverter-settings/` 独占设置页面、`settings-content.js`、`settings-model.js`、`grid-profiles.js`、门禁和会话草稿。设置图标通过 `components/icons.js` 的 `SETTINGS_ICON_FILES` 读取共享 `home-assets/icons/settings/`，页面不得自建资产副本。普通设置值更新走局部页面重绘与侧栏值同步，不重建导航；Save / Cancel 与未保存校验按主页面和 Grid 二级页独立作用域，Grid Code 负责 profile 标识与载入基线，其余 Grid 页只提交自身字段。Heater 保留现有紧凑弹窗。该目录不依赖 Plants 局部 CSS 或首页 scene。
- Inverter settings 与初始化独立预览不复制页面模块：`deploy/inverter-preview-worker.js` 与 `wrangler.inverter-preview.jsonc` 只定义专用域名、允许路径和反向代理。`inverter.carlwang.cn/` 重定向到 `/settings`；白名单只允许 `/settings`、`/setup/20kw`、`/setup/50kw` 与静态资源，其他 WattDesk 路由必须返回 404。主站页面发布后代理自动使用最新内容；只有 Worker 白名单或代理逻辑变化时才单独重新部署。

## 增加页面

1. 阅读规则、当前状态及本次需求，确认正确 Figma 节点和主题。
2. 从 `templates/page.html` 复制入口，在 `src/pages/<名称>/` 写局部 CSS / JS。共享样式通过 `src/shared.css` 加载。页面外壳沿用 Plants：根视图占满右侧工作区，顶部用共享 `createPageHeader()` 固定面包屑页头，正文在其下方独立滚动。密集表格和设备清单可横向铺满；设置、详情和资料页面使用共享 `.wd-page-content` 的 `--wd-page-content-max`（当前 `1000px`）内容列，并在工作区内居中，内部布局撑满该列。
3. 复用外壳和组件 API，只在页面写内容布局及业务装配，不复制材质、字体、图标和状态体系。
4. 已有 Figma style 必须绑定；原本写死的设计值可保留。新增共享参数需有实际复用依据。
5. 页面状态先局部维护；多个页面确有共享数据后再建立服务/状态模块，以真实 API 契约为依据。不预建假接口、假权限和演示业务能力。
6. 在 `routes.js` 登记规范路径，并同步 `server.js` 的 SPA 回退与构建脚本的 `_redirects`；URL、深链接与刷新规则见 [ROUTING.md](./ROUTING.md)。组件卸载应调用其清理函数；应用是原生 SPA，页面模块自行负责挂载/显隐生命周期。
7. 验证深浅主题、控件状态、键盘及减少动态效果，更新当前状态和共享规范。

## 来源与资产

完整 `scene-source.json` 保留 509 个节点用于溯源，生成运行数据仅保留 328 个；`selectHomeScene()` 还会排除旧外壳、重复光学层、已删除入口及已永久删除的 Period metadata 整枝，当前实际渲染 326 个。原始快照不能反向覆盖当前语义组件。

新增素材登记 Figma 来源并保存本地文件。图标优先注册在 `components/icons.js`，主题差异明确绑定各主题资产，不按 RGB 猜测语义。删除前运行引用检查并核对动态引用。

`.target-*` / `.node` 是当前还原的内部 CSS 类；新页面调用组件 API，不复制内部 DOM。URL 路由与深链接已经接入；测试 API 已覆盖多条页面读取和部分写入边界。Energy trend 当前按期查询真实时序，但标签方案、二进制导出、设备换机标记、Fault 叠加和实时轮询仍按 [ENERGY-TREND.md](./ENERGY-TREND.md) 的边界后置。
