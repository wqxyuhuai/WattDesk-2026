# WattDesk 项目地图与交接索引

更新：2026-12-04。

本文是新对话的项目总索引，只汇总稳定边界、共享标准和维护入口，不复制
`DESIGN-SYSTEM.md` 的完整视觉参数。需要执行具体改动时，仍以根目录
`AGENTS.md` 和相关页面 README 为准。

## 阅读顺序

1. 用户当前明确要求。
2. `AGENTS.md`：目录边界、当前有效交互与禁止恢复项。
3. `DESIGN-SYSTEM.md`：颜色、字体、玻璃、按钮、动效和验收参数。
4. `docs/PROJECT-STATUS.md`：当前实现、最近验证和待办边界。
5. 修改 Inverter settings 时必须读 `docs/INVERTER-SETTINGS.md`。
6. 修改 ToU Manual / Dynamic、动态电价、Intelligent Mode、时间段编辑或 ToU
   视觉时，还必须读 `docs/TOU-MODE-SETTINGS.md`。
7. 新增页面时读 `docs/ARCHITECTURE.md`、`docs/COMPONENTS.md`。
8. 修改既有交互时读 `docs/LESSONS-LEARNED.md`、`docs/USER-REQUIREMENTS.md`；
   涉及顶栏标签再读 `docs/TOP-BAR-TABS.md`。
9. Plants、Service Ticket、Cell balance、Module balance 与 Device track 的具体行为分别读对应页面 README。
10. 修改 Plants Overview `Energy trend` 时，必须读
    `docs/ENERGY-TREND.md`。
11. 修改 Plants Operations `Fault & warning` 卡片、事件列表或详情时，必须读
    `docs/FAULT-WARNING.md`。
12. 修改 Plants Operations `System log` 卡片、列表、筛选或详情时，必须读
    `docs/SYSTEM-LOG.md`。
13. 修改当前可见的 `Site details`、图片图库、Owner / Visitor 或权限时，必须读
    `docs/SITE-DETAILS.md` 与 Plants 页面 README。

任何“按线上版优化 / 对齐线上 / 参考官网版本”的任务，还必须先读
[线上版对照与接口核查](./ONLINE-PARITY-AUDIT.md)。线上版只读源码入口固定为
`E:\OneDrive\Design files sync\AI\Proj. WattDesk\Source online\desk-v4`。

历史计划放在 `docs/history/`，只用于理解背景，不能覆盖当前规范。`CHANGELOG.md`
保留逐日过程记录；当前有效规则以本索引指向的规范文件为准。
`docs/PROJECT-STATUS.md` 与 `docs/USER-REQUIREMENTS.md` 顶部的
`2026-12-03` 归档是最近一次实现和用户确认入口。12 月 3 日新增并收口
Wattsonic Technology / Your teams 公司页、Module balance、Device track、
Cell balance 设备行任务创建 / 加载骨架 /
网络错误 Retry / 危险按钮、Shared Modal 稳定背景动画，以及 Module balance 的
连接降级、Reconnect、串行 End
和无障碍 / 离屏渲染优化。12 月 2 日最终规则覆盖：
Fault 全量历史接口、月份惰性加载、加载 / 错误 / Retry、`logType` 映射、
电站时区全链路、未来日期限制和 Statistics 时区缓存；同时还包含 Plant Service
tickets 与 System log route-backed Modal。Overview Operations 当前最终状态为：
Fault 活动行 `30px` / 零纵向内距 / `row-gap:0`，0 条 `80px`、1–2 条按内容增高并
保留 `10px` 末行内距、3 条以上再分配剩余高度；Service tickets 展示全部 Ongoing，
1–2 条按内容增高，行间 `2px`，hover 通栏直角且 `ONGOING` 保持橙色；Fault / Service
空态同为 `80px`，Service 文案在正文区居中后以 `translateY(-6px)` 光学上移。三卡
统一使用 `20px + 6px` 卡头；System log 使用固定深色磨砂终端、SF Pro、固定时间列、
仅透明度心跳的 `LIVE` 和 `26px` 渐变裁切。Fault / System log / Service tickets
从已挂载 Overview 打开时只叠加 route-backed Modal，不得重建底层页面。12 月 1 日最终规则覆盖：
工作区标签规范页面身份与去重、实际产品设备轨与设备排序、Energy trend 线上补对 /
Cell / Balance / 全屏 / 分隔线、Battery / Heater Statistics、宽浮窗自动外扩和
工作区 live 标签刷新恢复；Plants Company 列默认隐藏且刷新不得自动显示。
12 月 2 日同时最终确认：Plant context 桌面单行、状态与通信复用 Plants 列表语义、
真实天气与地址校正时区、本地时钟逐分钟原位刷新；Plant Service tickets 的
`New ticket` 首帧占位、权限返回后原位启用。Plant context 的 `5px` 顶距试改已撤回，
继续保留原页签与 viewport 节奏。
工作区只允许一个 Home；命中已有页面时激活原标签，带筛选参数时同步应用参数，
同名不同页面显示页面上下文，dirty tab 使用 `Discard / Stay`。Devices 的 Check
code 默认显示四位明文；设备排序成功后保留当前 DOM 并同步缓存，不整页重绘；
松手动画期间源卡保持绝对定位，行分割线通过常驻 pseudo 与共享透明度过渡。
Tag Add / Edit 使用 `640px` 窄版；Sub-master 长 Model 在自身网格列内换行。
Fault & warning 以 route-backed Modal 打开，底层 Overview 保留，关闭后恢复
同一 `device / subsystem`；其列表、详情、同日范围和月份 key 统一使用电站时区。
Energy trend 的最新补对还包括 Battery 极值设备号、
Battery / Heater 完整名称与语义色、标签删除恢复、Metrics 无效请求消除、
高密度整组动画和失败态旧图层清理。2026-11-26–30 的 Adaptive 字段 / Select、弹窗、认证、
API、Fault、Service Ticket、Site details 与其他共享组件规则继续有效；冲突时以
2026-12-01 日终归档、当前设计规范、专项页面规格和已验证代码为准。

归档只基于当前可访问的对话记录、当前工作树 diff、运行代码、专项测试和现有文档。
无法直接访问的并行对话不补写、不推断；文档中的“待确认”项必须继续视为未决，
直到用户或后端给出明确结论。

## 当前产品边界

| 路径 | 状态 | 数据与行为 |
|---|---|---|
| `/home` | 已完成设计预览 | Home Figma 场景、搜索、周期、刷新、快捷入口、标签与历史；测试数据源下 Following 读取收藏电站，Sites online / Needs attention 使用实时状态统计 |
| `/login` 等认证路由 | 已完成测试接口接入 | 邮箱 / 密码 / 找回密码、账户类型、个人注册与专业注册向导；共享同一认证状态机和组件。登录、验证码、重置、个人 / 组织注册及公司 / 国家查询经受控测试 API；Country 为触发框内直接搜索，六位公司 ID 自动查询，登录只保存 Token；扫码登录不属于当前产品范围 |
| `/plants` | 已完成本地交互预览 | 默认 46 条样例；已运行的本地预览可经 `/dev/api-login.html` 切换到测试 API，Token 和模式保存在浏览器，刷新与新标签无需重复登录；读取第 1 页 100 条真实记录，最近成功列表在整页刷新时先恢复再后台校验，筛选并集、列显隐、排序、收藏、滚动反馈保留 |
| `/plants/:id` | Overview 已接入测试只读数据 | 默认进入当前产品轨首项并同步 `device / subsystem`；test 模式显示真实运行状态、天气、站点时间、Statistics 和 Energy trend。趋势支持线上名称 / 设备号、Inverter 分组指标、Battery / Heater 扁平指标、Battery Cell / Balance status、多簇、周期、完整读数、缩放和全屏拆分；边界见 [ENERGY-TREND.md](./ENERGY-TREND.md) |
| `/plants/:id/devices` | Devices 已接入测试读写 | test 模式展示真实 Inverter / Battery 子系统、型号、固件、SN、连接状态及 BCU / BMU；Add、Rename、Replace、Unbind 与固件升级按测试 API 流程执行，破坏性操作先确认；Inverter settings 仍为本地设置预览 |
| `/plants/:id/devices/inverter-settings` | 已完成本地交互预览 | route-backed 逆变器设置窗口；5 组导航、17 个主页面入口（含 Manual / Dynamic 两个 `ToU Mode`）、18 个国别档案、Check code 门禁、意大利条件页 `IPS Check`、维护页、本地会话保存、1120 `Limit basis`、BMS / 逐簇 Battery Enabled、Import / Export Permissions、CT 状态与历史，以及单/双电池拓扑、共享 SOC、加热配置；完整有效契约见 [INVERTER-SETTINGS.md](./INVERTER-SETTINGS.md) |
| ToU Manual / Dynamic | 已完成本地交互预览 | [ToU 功能契约](./TOU-MODE-SETTINGS.md) 已确认并实现双入口、手动计划、动态电价、五种控制模式、Intelligent 云端决策、费用与生成计划；暂不实现侧栏资格隐藏及真实后端下发 |
| `https://inverter.carlwang.cn/settings` | 已发布独立预览 | 根 `/` 302 到该路径；仅显示 `p25` 第一台逆变器设置；独立 Worker 精确白名单代理，不允许访问其他 WattDesk 页面；预览强制 stub 且不受已保存 test 数据源影响；右上关闭 X 仅保留视觉交互、不执行关闭或跳转；默认浅色，底部 `32px` 主题按钮，复用同一页面代码 |
| Initialization · 20 / 50 kW | 已发布独立预览 | `https://inverter.carlwang.cn/setup/20kw` 使用 4 MPPT + 单电池，`/setup/50kw` 使用 4 MPPT + 双电池；两端都支持 MPPT 并联与分组，共用五步初始化、条件计划、最后设置页直接 Apply 和本地模拟完成页；无独立 Review，Battery / MPPT 插画按系列使用透明 PNG 并复用设置卡表面 |
| `/plants/:id/site` | 隐藏兼容路由 | 旧资料页仅保留直达链接和回归兼容，不在详情页签中显示 |
| `/plants/:id/site-v2` | Site details 已接入测试读写 | test 模式 Hero、Mapbox 与资料卡使用真实 Plant info；基础资料保存、Owner 绑定 / 权限 / 解绑、Visitor 和 Plant picture 按测试 API 与 OSS 链路工作。规格见 [SITE-DETAILS.md](./SITE-DETAILS.md) |
| `/plants/:id/faults` | test 读取已接入 | route-backed Fault & warning Modal；Ongoing 与月份索引先行，展开月份才读取详情；系统筛选携带 `subSysId`，失败显示 Retry。底层 Overview 保持挂载，刷新恢复弹窗，Esc / 关闭 / 遮罩返回原 `device / subsystem`。站点时区、排序、键盘和共享滚动均由 [FAULT-WARNING.md](./FAULT-WARNING.md) 约束 |
| `/plants/:id/tickets` | stub / test 已接入 | route-backed Service tickets Modal，底层保留 Overview；无 `ticketId` 时显示当前电站列表，有 `ticketId` 时直接显示详情。复用全局 Service Ticket 卡片、详情、筛选、回复和附件组件 |
| `/plants/:id/logs` | stub / test 读取已接入 | route-backed System log Modal，底层保留 Overview；支持系统 / 类型 / 搜索与分页，手动日志可在同一 Modal 内通过 `?logId=` 打开详情并刷新恢复；契约见 [SYSTEM-LOG.md](./SYSTEM-LOG.md) |
| `/service` | 已完成 stub / test 接入 | 工单卡片、状态与范围筛选、搜索；test 模式读取真实分页、权限和关联 DTO，写后静默刷新 |
| `/service/new` | 已完成 stub / test 接入 | 新标签双栏编辑、共享 Plant / 用户 / 公司搜索、测试上传与发布；正式 API 未授权 |
| `/service/:ticketId` | 已完成 stub / test 接入 | 详情、Properties、树形回复、原位编辑、权限操作与附件分类打开；图片走共享预览，安全文档新页，风险文件下载 |
| `/cell-balance` | 已完成 stub / test 接入 | 同一列模板的 Ongoing / Finished 可折叠任务组、无表头透明行、详情，以及 Battery 设备行多簇电芯任务创建；内容区最大 `1180px`，页头保持全宽原位；读取、创建与状态写入边界见页面 README，写操作只经 stub / mock 验证 |
| `/module-balance` | 已完成 stub / test 接入 | 同一列模板的 Ongoing / Finished module balance plan、无表头透明行、模块详情与 End；Plants → Devices 的 Battery 可读取模块并创建手动计划。读取、停止和创建接口见页面 README，写命令只经 mock 验证 |
| `/device-track` | 已完成 stub / test 只读接入 | 同时按 product / logger SN 搜索；结果展示通信、型号、固件、硬件、双 SN 与关联电站，支持复制和电站跳转；错误 Retry、权限拒绝和响应式状态见页面 README |
| `/organisation` | 已完成 stub / test 接入 | 展示当前登录公司自身，无公司树；读取公司、成员、访客和权限并使用 Plant info 同款 Mapbox。固定 `800px` 内容列、无容器 Hero、Team / Visitor 连续目录、稳定排序和共享写入流程以页面 README 为准；生产 API 未授权 |
| `/teams` | 已完成 stub / test 接入 | 默认只显示公司列表，不显示当前公司根节点或右侧详情；点击公司后读取公司概览、Plant info 同款 Mapbox、Team management 和 Visitor management。宽屏使用左侧索引 + 居中 800px 详情，索引/详情独立滚动并延伸到工作区底部；公司、成员和访客测试写入按页面 README 执行，生产 API 未授权 |
| Statistics 等其余侧栏路由 | Coming soon | 共享页头与原始空状态图标 |

默认数据源仍是 `stub`。已有多组测试 API 的登录、权限、读取、上传和页面写入接入，
但生产后端与未经单独验收的设备能力仍未接入；每个页面的真实能力边界以其专项规格、
adapter / repository 和回归记录为准，不能把 mock 验证描述成已在共享测试设备执行。

## 技术分层

```text
pages  →  layouts / components  →  foundations
```

- `src/foundations/`：颜色生成、语义 token、文字 style、主题、时间、动效、连续圆角、通用 DOM 工厂。
- `src/components/`：按钮、搜索、玻璃、头像、页头、菜单、浮层、滚动、时间标签和交互卡适配层。
- `src/services/`：API 数据源配置、自有会话、统一请求客户端以及后续 repository / adapter；页面不得直接拼测试 API。
- `src/layouts/`：侧栏、顶栏与共享工作区外壳。
- `src/pages/`：页面装配、业务状态和局部布局，不复制共享材质。
- `src/pages/auth/`：登录、找回密码与注册共享状态机；`screens.js` 维护路径与标题，具体行为见页面 README。
- `src/pages/inverter-settings/`：独立逆变器设置页面、国别档案、门禁和页面级交互。
- `deploy/inverter-preview-worker.js` 与 `wrangler.inverter-preview.jsonc`：独立设置与初始化域名的精确白名单代理，不复制页面代码。
- `design/figma/`：不可手改的上游来源；`home-assets/`：运行时本地资产，其中 `home-assets/icons/settings/` 为共享设置图标。
- `src/foundations/colors.css`、`type.css` 与 `src/pages/home/data/`：生成文件，不手改。

共享层不得反向依赖 Home 节点 ID。Home 的绝对坐标 scene 只服务首页，不能被新
页面复制为通用布局系统。

## 设计标准应用

| 类别 | 唯一入口 | 使用规则 |
|---|---|---|
| Figma 颜色 | `foundations/colors.css` + `tokens.css` | 优先使用 `--wd-label-*`、`--wd-bg-*`、`--wd-fill-*`、`--wd-accent-*`；未暴露语义时用 `--wd-figma-*` |
| 深浅主题 | `theme-controller.js` + 根节点 `data-theme` | 两套值独立维护；浅色中性色保持等 RGB，不用反色或猜色 |
| 字体 | `type.css` + `applyTypeStyle()` / `data-type-style` | 使用完整命名 style；不得按字号猜字重。原稿确有写死的未绑定值可以保留 |
| 玻璃 | `glass-material.js` / `.css` | 组件只声明尺寸、圆角和是否交互；材质参数与分层不进页面 |
| 普通按钮 | `createStandardButton()` + `button.css` | 标准 36px 胶囊或圆钮；页面只注册玻璃实例与生命周期 |
| 页头动作 | `createPageHeaderAction()` + `page-header.css` | 28px 轻量透明动作，不套 36px 玻璃按钮 |
| 搜索 | `createSearchField()` + `search-surface.css` | 默认 46px，数据页紧凑 36px；不另写图标、清除或玻璃 |
| 编辑字段 | `edit-field.css` + `motion.css` | `.wd-edit-field` 统一填充、outline、placeholder 与 `380ms` disclosure；直接输入、复合输入和 Select 自动继承，不登记页面类名白名单 |
| 页头/面包屑 | `createPageHeader()` + `page-header.css` | Home 以外页面共用 40px 固定页头 |
| 居中内容列 | `foundations/base.css` `.wd-page-content` + `tokens.css` | 非全屏设置/详情页最大 `1000px` 并居中；表格与设备清单仍可使用满宽布局 |
| 卡片 | `cards.js` / `cards.css` | `panel`、`chart`、`status` 表示表面契约；讨论与 Operations 卡统一用 `.wd-discussion-card`，浅色纯白无投影 |
| 浮层 | `popover.js` + `menu-popover.js` | 统一 Glass Surface、实时锚定、无标题菜单对称内距 |
| 滚动 | `createScrollFeedback()` + `createBottomScrollGuard()` | 列表默认弹性；固定编辑器显式 `elastic:false`；页面级动态内容可启用 `preserveBottomOnShrink:true`；页面不写原生滚动条或复制底部回落逻辑 |
| 时间 | `time.js` + `createTimeLabel()` | 格式化与 `<time datetime>` / `title` 共用；排序继续用原值 |
| 动效 | `motion.css` / `motion.js` | 组件不写局部时长；JS 动画读取 token；减少动态效果统一处理 |
| 圆角 | `geometry.js` / `.css` | 保留原半径，普通矩形用 `superellipse(1.2)`，圆形和胶囊保留 round |
| 分段切换 | `components/segmented-control.js` / `.css` | `createSegmentedControl()` 统一玻璃轨道、`600ms` soft-spring 选中层、键盘、尺寸观测与销毁；标签偏移固定 `0px`；页面只传选项、无障碍名称、现有 glass 与回调；重绘保留同一 DOM |
| Statistics 图表 | `pages/plants/statistics-period.js`、`statistics-charts.js` / `detail.css` | 页面级周期控件与 History / Combined 图表；Day 用 F6 / L3 / L10，Month Separate 用 F2，Year Separate 用 F1，Combined 用共享逐日时间轴；共享 chart motion token |
| Battery / Heater Statistics | `pages/plants/device-statistics.js` / `detail.css`、`services/adapters/operations.js`、`services/repositories/plants.js` | 与逆变器统一外层的固定高度设备统计；Battery 总充放电 / 30 天趋势 / 环保数据，Heater 今日与累计能量 / 来源占比；按当前 `subSysId` 读取并缓存 |
| 开关 | `components/toggle-switch.js` / `.css` | `createToggleSwitch()` 统一真实 switch 语义、玻璃轨道、滑块位置与状态回调；滑块 `600ms` soft-spring、轨道颜色 `480ms` WAAPI；适用于二值设置，不代替分段选择；重绘保留同一 DOM，同值同步不取消动画，依赖内容即时更新 |
| 头像 | `createAvatar()` + `avatar.css` | 尺寸由调用方提供；描边、阴影和缩写光学居中由共享层负责 |
| 图标 | `createIcon()` / `createMaskedIcon()` | 使用原始素材；中性遮罩统一生成不透明副本 |

`2026-11-20` 的 switch、分段、条件卡高度生长和 Inverter settings 页面切换最终参数，以 [当前状态最高优先级总表](./PROJECT-STATUS.md) 与 [设计规范动效表](../DESIGN-SYSTEM.md) 为准。

强制顺序是：先找完全匹配的共享组件；没有时给现有组件增加可验证变体；只有
尺寸、数据契约或业务状态确有页面差异时，才允许页面局部实现。视觉相同但结构
不同的代码不应继续复制。

“统一”不等于把所有值改成 token。Figma 已绑定的颜色和文字必须走共享语义；
原始稿件确实写死的光学、尺寸和几何值可以保留。改动共享值前检查全部消费方。

## 设计来源与生成链

- Home 深色画板：`7hGGOqflIMGWTYQMm9tce0` / `14434:3261`。
- Home 浅色画板：同一文件 / `14704:3871`。
- 完整颜色和文字来源在 `design/figma/`。
- `npm run sync` 依次生成 Home 精简数据、双主题颜色、文字 styles 和不透明图标遮罩。
- 生成文件不手改；来源更新后重新生成并检查引用、主题和真实浏览器。

## 记录职责

| 文件 | 负责内容 |
|---|---|
| `AGENTS.md` | 新对话入口、有效项目规则、结构边界、关键交互 |
| `DESIGN-SYSTEM.md` | 全站视觉与交互参数、组件级验收标准 |
| `docs/PROJECT-MAP.md` | 项目总索引、标准选择、交接与清理快照 |
| `docs/PROJECT-STATUS.md` | 当前实现、最近验证、已知边界与待办 |
| `docs/ARCHITECTURE.md` | 分层、模块职责、扩展流程 |
| `docs/COMPONENTS.md` | 共享组件 API 与组合方式 |
| `docs/INVERTER-SETTINGS.md` | Inverter settings 唯一页面契约、组件选择、未决边界和防回归 |
| `docs/TOU-MODE-SETTINGS.md` | ToU Manual / Dynamic 页面、高级设置、数据契约、生产边界和防回归要求 |
| `docs/ENERGY-TREND.md` | Plants Overview Energy trend 的线上来源、API、DTO、交互、视觉和未实现边界 |
| `docs/FAULT-WARNING.md` | Fault & warning 概览卡、route-backed Modal、列表、详情、站点时区、排序、DTO 和验收 |
| `docs/SITE-DETAILS.md` | 当前 Site details 的 Hero、资料卡、Owner / Visitor、图片、API 和响应式契约 |
| `docs/ONLINE-PARITY-AUDIT.md` | 线上只读参考路径、页面 / API 定位、缺口核查和完成条件 |
| `docs/USER-REQUIREMENTS.md` | 用户明确要求与已推翻方案 |
| `docs/LESSONS-LEARNED.md` | 已发生问题、根因和防回归检查 |
| `docs/ROUTING.md` | 路径、深链接、刷新与回退 |
| `docs/DEPLOYMENT.md` | 构建、Cloudflare 发布与发布后检查 |
| `docs/API-INTEGRATION-PLAN.md` | 自有站点接入 WattDesk 测试 / 正式 API 的阶段计划、只读边界、命令和验收门槛 |
| `docs/API-CONTRACT-observations.md` | 测试 API 已观测的通用协议、端点用途、响应字段和非敏感数据统计 |
| `CHANGELOG.md` | 按日期保留的实现与验证历史 |

Plants、Service Ticket、Cell balance、Module balance 与 Device track 的具体页面 README 是页面行为契约的一部分，
修改对应页面时必须同步更新。Inverter settings 的 README 只作导航指针，唯一
行为契约是 [INVERTER-SETTINGS.md](./INVERTER-SETTINGS.md)。

## 标准工作流

### 新增页面

1. 读本索引、`AGENTS.md`、`DESIGN-SYSTEM.md`、`PROJECT-STATUS.md`。
2. 核对 Figma 节点、浅深主题和原始素材。
3. 从 `templates/page.html` 建立语义外壳，复用 Plants 数据页布局。
4. 登记 `routes.js`、本地/生产 SPA 回退和路由回归。
5. 页面只写布局与业务装配；共享能力缺失时先扩展组件 API。
6. 验证默认、hover、focus、选中、禁用/加载、双主题、减少动态效果和响应式；共享字段或交互控件还要验证中间帧，而不是只看最终颜色。

### 修改视觉

1. 先读 `design-preview/annotations.json`，排除旧批注。
2. 定位唯一共享入口，列出所有消费方。
3. 记录原半径、尺寸和主题值，避免用半径或滤镜补偿结构问题。
4. 更新共享规范；只有用户明确表达长期偏好时才升级为全局规则。

### 清理资产或代码

1. 检查静态引用和动态拼出的文件名。
2. 排除生成源、恢复快照和仍需追溯的设计数据。
3. 先建立可恢复快照，再移除；保留原因和结果记录。
4. 运行语法、资产、构建和受影响页面回归。

## 验收命令

在 `design-preview/` 下运行：

```powershell
npm run check
npm run audit:motion
npm run test:file -- tests/verify-<page>.cjs
npm run build:site:public
npm run audit:assets
git diff --check
```

`npm test` 只在用户明确要求完整回归、或共享基础发生跨页面高风险变更时执行；
日常页面改动使用对应专项，避免重复运行全部 Playwright 套件。共享字段、动效
宿主或状态矩阵变化先运行 `npm run audit:motion`。

`npm run check` 同时验证 JavaScript 语法、必读文档是否存在，以及页面是否重新
引入本地 `text()` / 时间格式化、旧 `.wd-date-action` 兼容类或局部 transition。
视觉共享改动还需真实 Chrome 截图和计算样式检查；有固定基线时运行
`npm run test:visual`，不能为了消除失败直接覆盖基线。

## 2026-11-25 Native scroll 优化前快照

- 快照：
  `E:\OneDrive\Design files sync\AI\Proj. WattDesk\Backups\WattDesk-before-native-scroll-20261125-153341.zip`
- SHA-256：
  `C5F6572A4C3170DCFF66128BBAD999A42F8608F57A4D7554B9526812C6C449F7`
- 8,161,669 bytes；保存修改前全部工作树源码、文档、测试、设计源和运行资产，
  排除 `.git`、`node_modules`、构建产物、测试输出和日志。

## 2026-11-23 1120 Limit basis 实施前快照

- 快照：
  `E:\OneDrive\Design files sync\AI\Proj. WattDesk\Backups\WattDesk-before-1120-limit-basis-20261123-110928.zip`
- SHA-256：
  `044FFF7AA5A2EF1AF781103FC3FBF74C37227F91C40B232452EF514A09C432CA`
- 445 项、4,670,860 bytes；用于回退本次 Limit basis 增量。

## 2026-11-20 Inverter settings 整理快照

- 整理前快照：
  `E:\OneDrive\Design files sync\AI\Proj. WattDesk\Backups\WattDesk-inverter-settings-before-integration-20261120-155852.zip`
- SHA-256：
  `9AAE8B6151AAEEA78B76B242C81CBDA0705B01FB63F05631F98D88EC3E8FDD4C`
- 快照为 463 项、6,635,126 bytes；排除 `.git`、`node_modules`、构建产物、
  测试输出和日志。需要回退视觉或交互时可先恢复该快照。
- 本轮只做资源与文档整合，不改变现有页面视觉和行为。完整契约见
  [INVERTER-SETTINGS.md](./INVERTER-SETTINGS.md)。

## 2026-10-30 整理快照

- 整理前完整工作树快照：
  `E:\OneDrive\Design files sync\AI\Proj. WattDesk\Backups\WattDesk-current-working-tree-20261030-151240.zip`
- SHA-256：
  `70C230037CF608AAF0963BB2D01BE6AF8BA5741A9A703A47F5C812C7DA5DCFC0`
- 快照包含当时所有未提交源码、文档、测试、设计源和运行资产；只排除日志、
  `node_modules`、`dist` 等可再生产物。
- 整理后另清理 1393 个可再生产物文件（约 161.97 MB）：根探针截图、测试输出、
  旧 `output/` 和本地 `dist/`。固定基线、正式测试脚本、设计来源与运行源码保留。
- 本轮整理保持页面布局、视觉参数、路由和用户交互不变，重点合并重复实现，
  删除过期兼容类与停用 token，并建立本文作为单一切换入口。

最新验证结果由 `docs/PROJECT-STATUS.md` 维护；本文不重复堆积每次测试数字。
