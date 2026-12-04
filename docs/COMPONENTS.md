# 共享组件手册

更新：2026-12-04。本文对应实际模块；完整视觉要求见 [DESIGN-SYSTEM.md](../DESIGN-SYSTEM.md)。路径均相对 `design-preview/`。

所有页面加载 `/src/shared.css`，包含 SF Pro、语义颜色、完整 Figma 字体 styles、材质、状态、动效、头像和连续曲线。页面局部 CSS 在共享入口之前加载，不自行拼出另一套基础。

## 实现入口

| 内容 | 模块 | 实际 API |
|---|---|---|
| 颜色 / 节奏 | `src/foundations/tokens.css`、`colors.css` | `--wd-label-*` / `--wd-bg-*` / `--wd-accent-*` 等语义入口 |
| 共享动效 | `src/foundations/motion.css` | `shared.css` 自动加载；组件不写局部 transition |
| 字体 | `foundations/typography.js`、`type.css` | `applyTypeStyle(el,name)` 或 `data-type-style` |
| 语义 DOM | `foundations/dom.js` | `createTextElement(tag,className,content,typeStyle)`；只负责元素、文本和可选完整 type style，不参与布局 |
| 时间 | `foundations/time.js`、`components/time-label.js` | `formatTimestamp()` / `formatAgeMinutes()` / `formatAbsoluteTime()` 负责时间格式化；`formatRelativeTime()` 提供不自动回退绝对时间的长期相对年龄（Organisation 的 `Created N ... ago`），页面不得私写日/月/年换算；`formatAbsoluteDate()` 统一输出纯日期 `YYYY/MM/DD`；`zonedStartOfDay('YYYY-MM-DD',{timeZone})` 返回指定电站当地日期 00:00 的绝对时间戳。`createTimeLabel(value,{ageMinutes,className,typeStyle,now})` 统一生成带 `title` 与 `<time datetime>` 的语义节点。Inverter settings 的 Last scan / Last check 也从 minutesAgo 走同一入口，禁止硬编码时间文案 |
| 图标 | `components/icons.js` | `createIcon(name,tone?)` 使用命名注册表；`createMaskedIcon(url,className)` 统一内联遮罩 span、无障碍隐藏和 `--icon-mask` 写入 |
| 按钮 | `components/controls.js`、`button.css` | 低层 `button()` 保留给现有节点；`createStandardButton({label,variant,className,icon,iconOnly,typeStyle})` 生成标准胶囊/圆钮的完整类名、标签与图标结构；`setControlLabel()` 统一原位更新按钮文案。共享变体包括 `neutral / primary / danger-solid / gray-solid`；`.wd-dialog-actions` 统一弹窗底部居中布局、模糊操作层、最小按钮宽度、长文案扩展与窄屏等分。玻璃实例仍由调用页面注册 |
| 编辑字段 | `components/edit-field.css` + `foundations/motion.css` | `.wd-edit-field` 承接普通可编辑填充与背景模糊；`.wd-edit-field--adaptive` 是 Inverter settings 风格共享变体：`36px` 高、`18px` 圆角、1px 描边、13/510 字阶。深色默认 / hover / focus 为主文字色 `8% / 15% / 20%`、描边 `10% / 26% / 46%`、黑色阴影 `20% / 30% / 36%`；浅色默认透明、hover / focus `6% / 12%`、描边 `16% / 32%`、阴影 `.08 / .14 / .16`。页面只声明宽度、内容顺序与对齐，不得复制字段材质。所有字段继承共享 `380ms` disclosure；input / textarea / placeholder / 单位同节奏，禁止浏览器蓝框。Site details、Devices 弹窗与同类编辑控件共同消费 |
| 现有节点控件化 | `components/controls.js` | `enhanceControl(el,{label,onActivate})`，返回事件清理函数 |
| 搜索 | `components/search.js`、`search-surface.js` | `createSearchTrigger(label,className)` / `createSearchInput({label,placeholder,className})`；内联与工具栏字段用 `createSearchField({glass,placeholder,label,size})` |
| 设置 / 确认弹窗 | `components/modal-dialog.js`、`confirm-dialog.js`、`modal-surface.css`、`foundations/motion.js` | `createModalDialog()` 统一弹窗外壳、焦点、关闭和 Depth Reveal；所有标准标题弹窗通过 `createDialogTitleIcon(source)` 生成 `40px` 底托与 `22px` 语义图标，调用方未传 `titleIcon` 时自动使用共享信息图标。`.wd-balance-dialog` / `.wd-balance-dialog-content` 统一 Cell balance 与 Module balance 的 `760×680` 外壳、内容内距、窄屏尺寸与低高度位置。认证 Terms of Use / Privacy Policy 继续使用共享标准标题图标。Modal 对 frame 挂载 `ResizeObserver`，内容高度变化使用 `--wd-motion-content-grow` / `--wd-ease-content-grow` 做可中断生长与收缩，结束后释放临时高度样式；入场期间和 reduced-motion 不追加高度动画。未传 `closeIcon` 时默认使用原始 `tab-close.svg` 生成可见关闭图标。`panelMaterial:false` 用于需要自行组合多个共享 Glass Surface 的复合窗口（当前 Inverter settings），默认保持单一共享面板材质。`closeOnBackdrop` 与 `closeOnEscape` 默认 `true`，需要仅由显式 X 关闭的页面可传 `false`。多个 modal 使用可嵌套栈：确认层叠在设置窗上，父窗暂时 inert，关闭后恢复焦点。`registerSurface(host,radius,options)` 可登记静态子表面。`createConfirmDialog()` 提供 480px 居中确认层和始终存在的 `64px` 图标底托；未传 `icon` 时普通确认使用信息图标、危险确认使用删除图标。默认显示 Cancel / Confirm，传 `showCancel:false` 时生成单按钮、整行宽的 `OK` 安全通知；`confirmVariant` 可把确认按钮切到共享 `primary / warning / danger / neutral` 变体，默认 neutral。未点击 Cancel / Confirm 而由 Escape、遮罩或程序关闭时统一按取消处理并调用 `onCancel`；页面只声明业务内容与回调 |
| 串行异步队列 | `foundations/serial-queue.js` | `createSerialQueue()` 返回 `{enqueue,idle}`；同一 queue 上的写操作、写后刷新和连续请求严格串行，前一项失败后仍继续执行后续任务。Cell / Module balance 的页面和弹窗共用该实现，不各自维护 `Promise` 尾链 |
| 账户菜单 | `components/account-menu.js` / `.css`、`menu-popover.js`、`avatar.js`、`services/account-cache.js` | `createAccountMenu({user,onEditProfile,onDownloadApp,onModifyPassword,onLogout})` 生成约 272px、24px 圆角的左对齐身份区与共享菜单行；`resolveAccountUser()` 将 `/user/current` 的 `name / email / avatar / position` 映射为显示数据，职称只取 `position`，不得把 `roleNameList[0]` 当职称。页壳刷新时通过 `readCachedAccountUser()` 同步恢复最近真实身份，响应后由 `writeCachedAccountUser()` 原位更新；登录切换、退出和改密调用 `clearCachedAccountUser()`。stub 固定使用演示账户，只有 test/live 才应用“缓存优先、无缓存隐藏等待”的首帧策略。`updateAccountMenu()` 允许异步用户数据原位更新已打开浮层。身份头像 `48px`、姓名 `17px`、邮箱 `13px`，浮层内不显示角色行，底部职称与浮层头像分别使用 `position` 和 `.wd-avatar--elevated`；左下职位使用 `80% Labels/Tertiary + 20% Labels/Secondary`，菜单文字 `13px`、图标盒 `20px`、行高保留 36px |
| 账户资料与密码 | `components/account-dialogs.js` / `.css` | `openAccountProfileDialog()` 复用 520px `.wd-modal-panel--narrow`、Adaptive 字段、可交互 Select、Avatar 与共享按钮；头像和 Change photo 居中上下排列，Gender 与 Name 间距约 8px，邮箱只读，操作栏通栏并贴齐弹窗底边。资料保存 `PUT /user/current` 后重新读取用户；头像通过 `GET /oss/token` 与同源 `/dev/avatar-upload` 走测试 OSS V4 `public-read` 上传。`openAccountPasswordDialog()` 提供旧密码、新密码、确认密码和显隐，校验至少 6 位且含大小写字母和数字，提交 `PUT /user/password` 成功后需重新登录。Select 浮层经 `#overlays` 覆盖 Modal |
| 通知中心浮窗 | `components/notifications-popover.js` / `.css`、`segmented-control.js`、`scroll-feedback.js`、`time-label.js` | `createNotificationCenter({trigger,glass,repository,registerPanel,close,toggle,onOpenTicket,onOpenDevice})` → `{open,refreshUnread,preloadUnread,isOpen}`。统一未读角标、约 380px Glass Surface、`64px + 1fr + 1fr` 类型筛选、500px 稳定列表视口、32px 行头像、已读 `.68` / hover `.88`、空/错误/Retry、单条与全部已读及路由跳转。铃铛蓝色未读角标内数字在默认、hover、focus、展开时始终白色；`Mark all as read` 使用共享中性按钮默认文字色，不得局部写成蓝色。列表使用默认弹性共享滚动；宿主 24px / 内容 23px 底角裁切；内容根节点赋给 `panel._wdFade`，关闭时内容与玻璃同步淡出。未读数、列表和已读接口分别为 `GET /plant/messageCenter/unread`、`POST /plant/messageCenter/page`、`PUT /plant/messageCenter/read` |
| App 下载弹窗 | `components/app-download-dialog.js` / `.css` | `openAppDownloadDialog({glass})` 统一 WattDesk 二维码、品牌与说明，登录页 footer 和账户菜单共用，不复制第二套下载弹窗 |
| 图片预览 | `components/image-preview.js` / `.css` | `createImagePreview({glass,title,images,startIndex,onClose})` 统一 Plant picture 与 Service Ticket 图片附件。图片数组接受 `{url|previewUrl,name,alt}`；共享组件负责透明全屏 Modal、30px 大图圆角、双层预加载交叉淡入、单图/多图、Previous/Next、左右与上下方向键、Escape、空白关闭与焦点恢复。Plant 业务可传 `legacyClassPrefix:"site-v2-picture-preview"` 兼容既有专项选择器 |
| 设置模式动效 | `components/settings-mode-motion.js` | `createSettingsModeMotion({scope,onSettled})` → `{animate,clear,destroy}`；共用 Running Mode 的 `320ms` 卡片高度生长/收起、说明透明度续接、连续切换中断和 reduced-motion 终态。Inverter settings 与初始化向导不得各写一份模式动画 |
| 设置页切换 | `components/settings-page-transition.js` | `animateSettingsPageTransition({page,outgoingPage,titleLayer,incomingTitle,outgoingTitle,titleLeft})` 统一旧页/新页和固定标题的 `260ms` crossfade，返回可追加动画的 `animations`、共享 timing 与 `finish()`；`animateSettingsPageEnter(page)` 复用同一 incoming timing，供没有旧页的首次内容入场。Inverter settings、初始化向导与 Your teams 公司详情共用 |
| MPPT 并联分组 | `components/mppt-group-editor.js` | `createMpptGroupEditor({model,glass,registerPanel,closePanels,togglePanel,addDisposer,onChange,autoOpen})` → `{element,destroy}`；共用双 MPPT 选择、已占用项禁用、剩余两路直接补全、`+` 加组、危险 `Delete group` 与拾取器关闭行为。模型的数据能力仍由 `settings-model.js` 提供 |
| 信息浮窗绑定 | `components/hover-panel.js` | `createHoverPanelBinder({registerPanel,closePanels,addDisposer})` 返回 `bindHoverPanel(anchor,message,label,width,{align,onActivate})`；统一 hover / focus 打开、离开延时、浮层内保持和清理。Inverter settings 与初始化设置共享，页面不复制计时或关闭逻辑 |
| 计划编辑业务契约 | `pages/inverter-settings/schedule-editor.js` | `sortSchedulePeriods()`、`validateScheduleRange()`、`validateSchedulePeriods()`、`scheduleSegments()` 与 `requiresBatteryExportConfirmation()` 统一 Economic / ToU / 初始化的排序、重叠/步长校验、时间轴和电池上网确认条件；页面只负责表格 DOM 与交互装配，时间输入继续复用共享 `createTimeRangeControl()` |
| 电池字段契约 | `pages/inverter-settings/battery-editor.js` | `batteryEntries()`、`batteryConfigurationFields()`、`batteryValidationError()` 统一单路/并联/分置电池条目、Brand / BMS Communication / Protocol / 电流字段和协议校验；BMS 关闭时协议可见但锁定。设置页与初始化页不得各写一套字段定义 |
| Grid profile 契约 | `pages/inverter-settings/grid-profile-editor.js` | `gridProfileEntries()` 与 `filterGridProfiles()` 统一 profile 可选状态、状态文案、预览标记和搜索过滤；设置页与初始化页共用同一 profile 数据解释 |
| 导航 | `components/navigation.js`、`layouts/app-shell.js` | `makeNavRow(label,key,file,extraClass,tone,{labelClassName,trailing})` 输出共享侧栏行结构；Inverter settings 通过第六参数追加右侧状态值、锁和展开箭头。`createAppShell()` 返回 `revealRoute(route)`：workspace 恢复激活路由时，只展开该路由所在的折叠分组并同步 `aria-expanded / hidden / inert`；没有折叠分组内激活路由时保留分组默认折叠状态 |
| 路由与 URL | `pages/home/routes.js`、`pages/home/workspace.js` | `routeFromPath(pathname)` → `{route,params}`；`pathForRoute(route,params)`；页面只调用 `openRoute(route,{params})`。`/`、`/home.html` 规范到 `/home`，深链接由 `server.js` / `_redirects` 回退，详见 [ROUTING.md](./ROUTING.md) |
| 折叠 | `components/disclosure.js` | `bindDisclosure(heading,content,{animateHeight=true})`；动画期间在 heading 上维护 `is-expanding / is-collapsing`，消费方可据此延迟圆角、边线等最终态切换。容器已有 padding 时默认用完整高度动画；内容可达数千行的大列表可传 `animateHeight:false`，展开使用透明度 / 短位移，收起仍同步动画高度、顶部边线、透明度和短位移，确保卡片背景不滞后 |
| 头像 | `components/avatar.js`、`avatar.css` | `createAvatar(initials,{size=36,className,src})`；缩写自动包入 `.wd-avatar-label`，共享实现负责文字光学居中，并按 22–24 / 25–32 / 33+ 写 compact / small / regular 字号档位。传入 `src` 时先隐藏字母并使用中性圆形等待，图片 ready 后显示同尺寸圆形 cover `<img>`、1px 描边与外阴影；无图或最终失败才显示字母。`updateAvatar(element,initials,{src})` 必须幂等：相同源复用当前 `<img>`；不同源加载时保留旧图，新图 ready 后再替换。`.wd-avatar--elevated` 复用通用头像结构并恢复 `0 0 4px rgba(0,0,0,.16)` 轻阴影，当前供账户浮窗 48px 头像使用。账户、账户菜单、资料编辑、Service Ticket、Notifications、System log 与 Site details Owner 全部消费该组件或其字母头像约定，不得在页面另写会反复切换默认 / 真实图片的加载状态 |
| 日期选择 | `components/date-picker.js` / `.css` | `createDatePicker({trigger,glass,registerPanel,close,onApply,range})` → `{panel,close,getRange}`；另有 `presetRange / describeRange / parseDateInput / formatDateInput`。`singleDate:true` 切换为约 300px 的纯日历：隐藏快捷范围、输入区和底部操作，点击日期立即应用；四周统一 `20px` 内距，标题栏为左箭头 / 月年 / 右箭头，切换月份仅淡入标题，月份标题可切换月份与年份选择 |
| 时间范围 | `components/time-range-control.js` | `createTimeRangeControl()` 统一 Economic Schedule 与 ToU 的八位时间掩码、时间滚轮、键盘定位、关闭提交和清理。调用方传入 `stepMinutes`：`1 h` 的分钟列为单个居中静态 `00`，`15 / 30 mins` 每个允许值只渲染一次，不得循环复制或通过隐藏组回中。打开箭头复用 Select 视觉：14px、右缘约 12px、垂直居中、默认 `.72`，hover / focus / 展开为 `1`。点击值的平滑定位期间暂停滚动同步，避免草稿被中间值覆盖；业务校验仍由调用方提供 |
| 范围条高度动效 | `foundations/motion.css` | `.isw-soc-range-track / .plant-overview-trend-zoom-track` 的 4/8px 高度和圆角变化统一使用 `--wd-motion-hover-out`（360ms）与 `--wd-ease-content-settle`；SOC 与 Energy trend 的范围条必须共享该缓入缓出，不在页面 CSS 写局部时长 |
| 危险确认 | `components/confirm-dialog.js`、`button.css` | `createConfirmDialog()` 在 `danger:true` 且未指定其他变体时解析为共享 `danger-solid`：红色实底、白色文字，hover / focus 不回落为主文字色；默认必须保留与 primary 同级的白色 rim、inner 与 optical 高光 |
| 卡片 | `components/cards.js`、`cards.css` | `prepareCard(el,variant)` / `createCard({variant,radius,content})` |
| 讨论卡表面 | `components/cards.css` | `.wd-discussion-card`：Service Ticket 顶部评论框、回复卡、Properties 与 Plants Operations 共用；深色为 18px 连续曲率和零位移双层阴影，浅色统一为纯白无描边、无投影平面；内容内距由调用方负责 |
| 数据页头 | `components/page-header.js` / `.css` | `createPageBreadcrumb(items)`；`createPageHeader({breadcrumb})` → `{element,heading,breadcrumb,actions}`。固定 40px 高；多级路径中位于分隔箭头后的可点击父级取消负左边距，保持与两级路径同 X 起点，左右各 `8px` 内距和 hover 胶囊不得覆盖箭头 |
| 居中内容列 | `foundations/base.css` `.wd-page-content`、`tokens.css` | 非全屏设置/详情/资料页使用 `width:min(100%,var(--wd-page-content-max))` 并水平居中，当前上限 `1000px`；内部卡片和网格撑满该列，密集表格与设备清单仍可满宽 |
| Plants Overview | `pages/plants/detail.js` / `detail.css`、`statistics-charts.js`、`statistics-period.js` | `createPlantDetailTabs()` 生成 Overview 胶囊导航；`createPlantOverview(...)` 生成实际产品设备轨、横向状态条、Statistics / Energy trend、三卡 Operations rail 与子页导航。设备轨按 Inverter、每台 Battery、每台 Heater 的产品实例生成并同步 `device / subsystem`；单设备仍隐藏设备轨。Statistics 使用共享周期控件与 F6 / L3 / L10 / F2 / F1 图表模板，Battery / Heater 由 `device-statistics.js` 装配；Operations 子页保留当前设备 |
| Plants Fault & warning | `pages/plants/faults.js` / `faults.css`、`fault-data.js`、`fault-code-badge.js` | `createPlantFaults({plant,presentation:"dialog",systemOptions,loadEvents,loadMonth})` 生成弹窗内容；Plants 页面用共享 `createModalDialog()` 在保留的 Overview 上打开 route-backed Modal。默认 `All systems`、系统筛选、Ongoing / Closed 排序、Closed 月份折叠、可见事件键盘导航、事件列表和详情。`createFaultCodeBadge()` 同时供弹窗与 Overview 使用，只显示事件类型图标和四位代码，不显示 `F/W`。`loadEvents` 返回 Ongoing + 月份索引，`loadMonth` 仅在展开月份时读取该月事件；加载、错误与 Retry 由页面状态呈现。详情字段来自统一事件 DTO，包含状态、系统 / 设备 SN、时间、原因和有序解决步骤。完整需求、弹窗几何、排序、滚动与接口边界见 [FAULT-WARNING.md](./FAULT-WARNING.md) |
| Plants System log | `pages/plants/system-log.js` / `system-log.css`、`system-log-data.js` | `createPlantSystemLog({plant,timeZone,systemOptions,initialPage,loadPage,createLog,updateLog,deleteLog,...})` 生成 route-backed 列表与内联编辑视图。列表复用共享 Select、单日 Date Picker、搜索、Button、滚动反馈和 Modal，支持系统 / 类型 / 具体日期 / 搜索 / 分页与可编辑页码；系统菜单宽度按最长项测量，分类选项共用 18px 图标槽。手动日志标题与正文在行内展示，超长可原地展开；36px 玻璃 More 菜单提供 Edit / Delete。新建视图隐藏列表工具栏，复用玻璃 Back Button、自适应系统菜单和讨论卡编辑器，底部复用 Add device 的共享 `.wd-dialog-actions` 并居中固定 Cancel / Create，操作栏高 `68px`、按钮上下各约 `16px`、分隔线横贯弹窗左右边缘；有未保存草稿时通过共享 Modal close hook 与页面 guard 提示 Stay / Discard。`loadPage` 映射 `POST /plant/log/page`，`createLog / updateLog / deleteLog` 分别映射 POST / PUT / DELETE manual log。完整契约见 [SYSTEM-LOG.md](../docs/SYSTEM-LOG.md) |
| Plants Devices | `pages/plants/devices.js` / `devices.css` | `createPlantDevices(...)` 生成产品列表、添加 / 命名 / 替换 / 解绑 / 固件流程与 Cluster 展开；live 模式按测试 API 读写并复用 `/plant/subSys/sort`。行操作保持 36px 圆钮，内部图标统一为 18px；Battery 在 `Module_balance_read` 与 `canModuleBalance` 同时满足时显示 Module balance 圆钮，并打开 `module-balance/plan-dialog.js` 创建流程。行常态透明无描边无阴影；设备图左侧拖动手柄支持指针 / 触屏与 `Alt + ↑ / ↓`，源卡使用列表内 absolute + `translate3d()`，拖动开始时缓存卡片集合与中线，每帧只写 transform，占位符跨线时邻居使用 `280ms` FLIP。松手动画结束前保持源卡绝对定位、`.is-reordering` 与占位符；成功后保留当前 DOM / 缓存顺序，不整页重绘或按滞后回包回滚，失败才恢复旧顺序。行分割线由每张卡片常驻 `2px border-top` pseudo 绘制，两端用 `64px` mask 渐隐，首行和占位符邻接通过共享 `wd-edge-opacity` 过渡；不得恢复 `1px` 高背景层，DPR 1.5 下最终厚度为 2 个物理像素。Inverter / Heater 默认显示四位明文 Check code；Overview 使用同一产品顺序 |
| Inverter settings | `pages/inverter-settings/*` | `openInverterSettings(...)` 生成 route-backed 设置窗口。页面专属布局、字体角色、控件选择、保存作用域、Grid 门禁、滚动和防回归要求统一见 [INVERTER-SETTINGS.md](./INVERTER-SETTINGS.md)；本手册只记录其使用的共享组件 API。 |
| IPS Check | `pages/inverter-settings/ips-check.js` | 意大利 `IT CEI 0-21` 的条件自检页与记录弹窗。入口由已保存 Grid Code 和 `IPS_Selfcheck_Require` 控制，离线优先；八项结果只作为瞬态 RO 数据，不进入普通 Save、dirty 或 Operation Log。点位与状态映射集中在 `settings-options.js`，不得复制认证参数。 |
| Initialization previews | `pages/inverter-settings/initialization.js` / `.css` | `/setup/20kw` 与 `/setup/50kw` 共用 route-backed 初始化向导；复用设置页 shell、nav、panel、row、MPPT group editor、Running Mode motion、page transition、Economic / ToU 时间与表格。最后一个设置页直接 Apply，无 Review 页；Battery / MPPT 接线图使用边缘连通透明 PNG 并继承 `.isw-panel`；未来步骤图标与文字使用同一 `72%` ink，已完成步骤使用 16px 内联 SVG 对勾。完成页显示无白色内矩形成功态和默认共享玻璃倒计时按钮，并可随时手动关闭。当前仅模拟提交，不写设备或后端 |
| 设备身份 | `pages/plants/device-identity.js` | `createDeviceIdentity({name,status,metaItems})` 统一生成设备两行身份区。第一行只放设备名，第二行以在线状态开头并继续类型和运行摘要；返回 `{element,titleLine,metaLine,statusChip}`，供 Inverter / Battery / Heater 共用，行间固定 `10px` |
| Legacy Site details | `pages/plants/site-details.js` / `.css` | 旧 `/site` 隐藏兼容页；`createPlantSiteDetails(...)` 只用于直达链接与回归兼容，不在详情页签中显示 |
| Plants Site details | `pages/plants/site-details-v2.js` / `.css` | `createPlantSiteDetailsV2(...)` 生成当前 `Site details`：Hero、全出血 Mapbox、Energy / Installer / Owner / Picture / Visitor 卡及会话内编辑。`site-v2` 是稳定路由，可见页签与页面标题不带数字 `2` |
| Cell balance | `pages/cell-balance/index.js` / `task-dialog.js` / `.css`、`services/repositories/cell-balance.js` | `createCellBalancePage({glass,repository,toast,onOpenPlant})` 生成任务中心与详情；`openCellBalanceTaskDialog()` 从 Battery 设备行创建任务。Ongoing / Finished 共用 36px 折叠标题、同一列模板和无表头透明行；行默认透明，仅 hover / focus 显示 10px 圆角，点击或 Enter / Space 打开详情。任务内容最大 `1180px`，页头保持全宽原位。BMS SN 完整显示，Plant 右留白 36px，Actions 左对齐且 Pause / Continue / End 为 80px 等宽，状态文字 12/590。加载骨架放入同一 group-content 并保留 4px 标题间距。写权限按 `Cell_balance_set` 控制；列表 End 与详情 End task 使用共享 `danger-solid`，End 继续经过危险确认，写后静默刷新。设备行入口要求 `Cell_balance_read + isBalanceBtnDisplay`，创建读取 `GET /balance/task/multi/cell/info/{subSysId}`，提交 `POST /balance/task/multi`，payload 为有选中 Cell 的簇 `{bcuSn,nestedBalanceList,targetCount}`。创建弹窗与 Module balance plan 弹窗共用以 `wd-balance-dialog` 为根的 760×680px 外壳，顶部 `Create plan / Task history` 使用共享 36px 分段切换；Balance cycles 复用纵向 `plants-device-field` 且单位内嵌，计数 / 全选 / 重置固定三列右对齐。Task history 使用独立右侧 gutter 滚动、24px 顶部渐隐、18px 列间距、合并起止时间、两行 Cycle history 和底部 Close / Back；未保存保护跨页签并在提交时锁定关闭。网络不可达保留错误与 Retry，不自动切换本地样例 |
| Module balance | `pages/module-balance/index.js` / `.css`、`plan-dialog.js`、`services/repositories/module-balance.js` | `createModuleBalancePage(...)` 生成 plan 中心与模块详情；`openModuleBalancePlanDialog(...)` 生成 Battery 手动创建计划弹窗。Ongoing / Finished 共用 36px 折叠头、`1180px` 内容列和无表头透明行；加载骨架使用同一 group-content 与顶部间距。详情不显示 BMS 副标题，六项 plan 属性按固定 `20px` 间距左排列并垂直居中；Mode 复用宽度自适应的列表胶囊，Plant 默认主文字色并继承列表上下文进入对应电站。Ongoing 使用 `Balancing n/total`，Finished 使用 `Balanced n/total`；模块卡头用 `Range` 按电压可见字形左缘校准，进度条 `44×4px` 紧跟文字右侧 `8px`，右缘至少 `24px`。创建弹窗与 Cell balance 共用 `wd-balance-dialog` 和 `.wd-segmented-control--dialog-tabs`（36px、全宽等分、外层 hover/press `1.018/1.055`），保留 `Create plan / Task history`。创建按 Cluster 展开 BMU，默认 1 小时、132×36px 内嵌单位字段；每簇最多 2 项并淘汰最早选择，未选择时 `Start balancing` 禁用。Task history 固定当前 `productSn`，复用任务中心分组与行样式但隐藏 Plant、使用五列；列表、历史和详情共用 `topFade:24`，轨道用 `railGutter:4` 外置，详情返回列表且进入前保留旧列表。未保存保护跨页签、提交中禁止关闭；End `danger-solid` 经共享串行队列执行并通知外部任务页刷新，不可达提供 Reconnect |
| Device track | `pages/device-track/index.js` / `.css`、`services/repositories/device-track.js` | `createDeviceTrackPage({glass,repository,toast,onOpenPlant,onAccessChange})` 生成 product / logger SN 只读搜索页。搜索使用共享 46px 字段、300ms 防抖、旧请求中止与代际校验；结果展示 subtype、通信状态、双 SN、Model、Firmware、Hardware 和 Related plant。清除必须覆盖 click、pointerdown-only 和键盘 Enter；页面进入不自动聚焦，首次点击标题 / 空白 / 输入框均聚焦。通信状态复用 `createConnectionGlyph`，关联电站沿 Overview → Devices → Site details 权限落点进入既有 plant-tab；显式 `Device_track=false` 隐藏入口，权限检查失败显示 Retry。内容列为 600px、外容器 648px，窄屏单列 |
| Organisation / Your teams | `pages/organisation/index.js` / `.css`、`services/repositories/organisation.js` | `createOrganisationPage({mode:"current"|"teams",...})` 装配两个入口。`current` 对应 `/organisation`，读取当前公司后直接显示无容器 Hero、Mapbox 与 Team / Visitor 目录，不显示公司树；`teams` 对应 `/teams`，默认只显示公司列表并排除当前公司根节点，点击后才读取详情。两页内容列固定 `800px`；未选中 `/teams` 时列表占满该列，选中后列表贴左并使用 `clamp(272px,18vw,320px)` 索引，右侧 `800px` 详情居中，`1359px` 以下上下布局，`760px` 以下人员行两列堆叠。索引和详情独立滚动并延伸到工作区底部，索引越过搜索标题后使用 `24px` 顶部渐隐，详情轨道固定在整页最右侧并保留 `24px` 阴影槽；Own company 只由外层页面滚动，不得创建内层纵向滚动。Hero `background / border / radius` 为透明或 0，地图向左右底三侧淡出，桌面上下留白 `100 / 80px`，Hero 与目录共用 `12px` 横向内距，Company ID 到信息组 `40px`。Hero 复用 `createMapboxStaticMap()`，Logo 独占一行，名称与 Company ID 位于其下，信息固定 `Plants / Parent`、`Users / Website`、`Created / Address`，列距 `24px`、行距 `12px`；Country 不单独渲染，地址不再叠加到地图上。Company ID、Website、地址、邮箱和电话点击复制。`Edit_company_info` 下显示共享玻璃 Edit，公司编辑使用共享 `640px` 弹窗、72px 圆角 Logo 上传 / 缩写回退与 `.wd-dialog-actions`；Company name 必填且最多 128 字符，Address 必填且最多 300 字符，Website 可选、最多 200 字符并校验 HTTP(S) 或带域名地址。Team / Visitor 无人员列标题、无成员行分隔线、无持久卡底，section 间距 `24px`；18px disclosure 向下状态使用 `1px` 光学位置，右向状态净位置 `0`，并通过共享 transition 平滑旋转。身份区为 32px `.5px` 描边头像，正常大小写的 Gender、完整姓名和 ADMIN 同线，职位在姓名下方且空值隐藏；超长姓名省略并在 hover / focus 用内容自适应 Glass 展示全文。Active / Disabled 与成员 / 访客创建时间列均不渲染，稳定排序为 ADMIN、本人、Active、Disabled。Team 联系方式左侧内留白 `52px`、姓名列 `210px`；邮箱列 `190px` 且整体右移 `16px`，电话 `112px` 左对齐，列间距 `58px`、视觉间隔约 `75px`；无电话时电话隐藏，邮箱保持 `190px` 并省略，邮箱和电话默认排版一致但独立 hover。Visitor 的 Plant access 空值显示 `--`，数量列 `64px` 且不换行；有电站时 hover / focus 直接打开无标题浮窗，指针可移入浮层。Options 默认只有 18px 三点图标，整行 hover / focus 才挂载 36px Glass；本人仅 Edit profile / Modify password，后者复用账户中心，他人按权限提供资料、Manage access、密码重置和启停，成员删除按线上源码保持隐藏。`Add_company_account` 满足角色条件时显示新增成员按钮并与 Options 同轴；Gender / Name / Email 必填显示星号，成功后提交 `POST /user`、刷新列表并打开可复制凭据弹窗。`Add_visitor` 满足权限时显示同轴新增按钮，从 `/v2/plant/available/list/{companyId}` 读取并搜索多选电站，选项使用 18px 圆形勾选、视口固定 `210px`；提交 `POST /visitor/save` 后刷新并打开可复制凭据弹窗。浅色主题下 section 副标题与成员职称使用 Secondary；权限弹窗复用电站 Owner 权限控制。长列表禁用 `content-visibility` 高度估算和整页弹性 transform；Options Glass 只在视口附近挂载 |
- 2026-12-04 最终覆盖：Team / Visitor 不渲染 Active / Disabled 与创建时间列；空 Visitor section 只保留标题和数量，不显示解释性空句。Company Hero 的 Created 使用 `formatRelativeTime()` 并保留绝对 `title`。
- 最新覆盖：Organisation 身份列超长姓名单行省略并在 hover 使用 Glass 显示全文；disclosure 向下状态使用 1px 基准，右向状态再上移 1px；成员和访客表单的 Gender 字段保留可见 overflow。
- 组织成员新增、访客新增 / 编辑和账户资料编辑的称谓选择统一显示 `Gender`，可访问名称为 `Choose gender`；不得继续显示 `Title`。
- Visitor 的 Plant access 无电站时显示 `--`；有电站时 hover / focus 打开无标题浮窗，点击不再是打开前提，浮窗只保留电站列表。
- 姓名截断浮层使用内容自适应宽度并继承触发姓名的排版；Team / Visitor 桌面网格统一 `8px` 列间距与 `210px` 姓名列，状态及创建时间列均移除；超长联系方式保留完整 hover 文案。
- Organisation 人员行不再渲染 Active / Disabled 状态列；无电话时只显示邮箱并保持固定
  邮箱视口。Plant access 使用 `64px` 列与 `white-space:nowrap`，数量与单位始终一行显示。
- Organisation Team 联系方式左侧使用 `52px` 内留白，结合列间距形成 `60px` 视觉间隔；邮箱固定 `190px`，电话固定 `112px` 子列并左对齐，两者列间距 58px、文本视觉间隔约 75px；无电话行保持 190px 邮箱区域并省略超长值。
- Team 邮箱保持统一左缘并右移 16px，邮箱与电话默认共用同一排版权威样式但独立 hover；Own company 的外层页面滚动是唯一纵向滚动容器。
- Organisation 暴露 `syncCurrentUser()`：Account Center 的 Edit profile 保存成功后合并最新本人字段并立即重绘 Team 行。
- Organisation 的 Team / Visitor 按 ADMIN、本人、Active、Disabled 稳定排序；Visitor 行的 Options 按四项访客权限提供编辑、重置密码、禁用/恢复和删除。自己的成员菜单只显示 Edit profile / Modify password，密码弹窗复用账户中心；Manage access 与 Reset password 仅对他人显示，成员删除入口按线上保持隐藏。权限图标使用 currentColor 与文字同色。
| Mapbox 静态定位图 | `components/mapbox-static-map.js` | `createMapboxStaticMap(...)` 只请求一个 `dark-v11 / light-v11` URL，将同一响应渲染为清晰底层与 `blur(10px)` 上层，`28deg` 蒙版在 `42%–78%` 连续过渡，模糊层向外 overscan `10px`。深色/浅色 map bank 使用 `--wd-motion-theme` 620ms 交叉淡变，另一主题空闲预加载；同一文档仅首次真正显示地图时淡入，刷新后重置。公开 Token 由 `WATTDESK_MAPBOX_TOKEN` 注入 meta；不得恢复双 URL、`navigation-*`、占位底图或重复入场 |
| 非玻璃按压缩放 | `foundations/motion.css` `.wd-press-scale` | 无玻璃材质的按钮复用 hover `1.025`、press `1.065`、release `420ms` 深度反馈；调用方不加局部时长 |
| 范围切换 | `components/scope-control.css` `.wd-scope-button` | Service Ticket 范围筛选与 Plants 详情页签共用；未选中无描边实体填充，选中使用共享内描边，不允许逐页复制状态样式 |
| 范围切换交互 | `components/scope-control.css` + `foundations/motion.css` | `.wd-scope-button` hover / focus `1.045`、press `1.09`；禁用占位保留 hover 视觉但不响应点击 |
| 横向滚动范围页签 | `pages/plants/detail.css` | `.plants-detail-tab-list` 保留 `overflow-x:auto`，同时为控件放大预留上下各 `8px`：总高 `calc(100% + 16px)`、`padding:8px`，以 `top:-8px` 和左右 `margin:0 -8px` 抵消；不得用 2px 缓冲或 `overflow:visible` 破坏横向滚动 |
| 分段切换 | `components/segmented-control.js` / `.css` | `createSegmentedControl()` 统一玻璃轨道、响应式最大宽度、移动指示层、键盘与 ResizeObserver；选项文字采用真实几何居中、偏移固定 `0px`；胶囊指示层使用与共享 switch 相同的 `600ms` soft-spring 位移。连续点击先在取消旧动画前捕获当前可见边界，再把该位置作为下一段动画起点；动画中的 ResizeObserver 也保持当前位置续接，不得重置到端点。默认几何由组件级 CSS 变量管理，返回 `{element,value,setValue,destroy}`。`.wd-segmented-control--dialog-tabs` 是 Cell balance 与 Module balance 弹窗共用的顶部切换：本体高 `36px`、全宽、选项等分、`12px` 选项内距，上下 margin 固定 `10 / 14px`；两个弹窗本体均为 `760 × 680px`。页面重绘必须保留并重新挂回同一 segmented-control DOM，不能替换正在运动的胶囊 |
| 选择器 | `components/select-control.js` / `.css` | `createSelectControl({label,value,options,onChange,registerPanel,close,toggle,variant,panelBuilder,searchable,...})` 返回 `{element,valueElement,getValue,getOptions,setValue,setOptions,updateOption,destroy}`。支持 ArrowUp / ArrowDown、Home / End、typeahead、Escape / Tab 与打开聚焦当前项；`variant` 接受 `default / form / compact / table / adaptive`。`searchable:true` 让触发框本身成为可输入 combobox：默认空值只显示淡色 placeholder，focus 后隐藏 placeholder 并进入纯输入态；直接输入即时过滤，浮层内不再生成第二个搜索框，选项区提供空结果态、约 `320px` 最大高度与共享滚动反馈。长国家列表等必须优先使用该模式，不得另拼搜索菜单。`adaptive` 提供 Economic 风格的自适应编辑框外观。Option 可传 `description`，共享菜单自动生成 14px 标签 + 11px 说明的双行紧凑行；说明型菜单用 288px 宽度，仍沿用 `.wd-menu` 的 10px 内距和 1px 行距，页面不得自拼菜单行。`panelBuilder({field,selectedValue})` 可复用同一共享触发器和 toggle / 关闭 / 焦点生命周期，承载需要 Save 提交的业务多选面板；浮层仍由 `registerPanel()` 锚定。浮层右缘按触发器布局右缘再外扩一个当前圆角值；需要与输入框完全对齐时显式使用 `align:"start"`、`alignOffset:0` 与 `menuWidth:field=>field.offsetWidth`，页面不得自拼触发结构或覆盖定位 |

`adaptive` Select 的状态基线：深色默认 / hover / active 填充 `8% / 15% / 20%`、描边 `10% / 26% / 46%`、黑色阴影 `20% / 30% / 36%`；浅色保持默认透明和 `Fills/Quaternary` 交互底色。按下、键盘 focus 与展开态使用 active 基线，页面不得再覆盖。

选择项右侧 `18px` 圆形对勾由 `home-assets/icons/selection/check-circle.svg` 提供，图形必须是单一路径负形，选中时 `.wd-select-check` 的边框和圆角归零，避免二次裁切。Settings 的模式卡、Grid Profile 和 MPPT picker 使用结构相同的 `home-assets/icons/settings/check-circle.svg`。Initialization 侧栏的 16px 完成标记使用同一路径的内联 SVG、`currentColor` 与 `geometricPrecision`，避免小尺寸 CSS mask 落在半像素边界。

`registerPanel()` 自动执行宽浮窗外侧偏移：普通 `start / end` 面板先对齐 trigger 对应边缘，当实际宽度大于 trigger 时，读取面板计算后的圆角并向对应外侧移动该半径。历史、日期、通知、设备更多和账户菜单无需逐页传固定偏移；显式 `offsetX`、`alignRight`、`alignAnchor` 或特殊定位仍作为覆盖值保留。`menuEndAlign(anchor,radius)` 继续用于必须手工覆盖的既有场景。页面不得直接覆盖 `style.left`。

注意：`offsetX` 的“显式覆盖”判断使用 `Number.isFinite`，因此 `offsetX:0` 也会关闭 `_autoOutside`。只有确定不要共享圆角外移时才传 `0`；普通宽于 trigger 的 start / end 菜单应完全省略 `offsetX`。

`createModalDialog({autoFocus:false})` 可关闭默认的“聚焦首个输入或按钮”行为；仅当打开弹窗的任务不是立即输入时使用，键盘 Tab 顺序与焦点陷阱仍保持。需要用户立即编辑的表单弹窗继续保留默认自动聚焦。
- 弹窗 Escape 由共享组件在 document capture 阶段处理，只关闭 `activeDialogs` 的最上层；焦点因内容重绘落到 `body` 时仍能关闭。存在真正可见的 `#overlays .popover` 时先让浮层消费 Escape，隐藏或已淡出的旧 popover 不得阻止 Modal 关闭。

信息型 hover / focus tooltip 统一使用 `bindHoverPanel(anchor,message,label,width,{align:"center"})`：面板中心与触发 info 图标中心误差不超过 `1px`，不得由页面另行向右偏移。Economic Schedule 的 Power limit 与 ToU 的 Battery power limit 都必须遵循该入口。


| 开关 | `components/toggle-switch.js` / `.css` | `createToggleSwitch({label,checked,disabled,className,glass,onChange})` 生成 42×24 的真实 `role="switch"`、共享玻璃轨道和 18px 滑块；点击时滑块以 `600ms` soft spring 做可中断多段位移，轨道 `background-color` 用 `480ms` 可中断 WAAPI 从当前计算色过渡到目标色，不能只依赖 `color-mix()` CSS transition。返回 `{element,checked,setValue,destroy}`，页面重绘保留同一节点；同值同步不取消动画，依赖内容即时显隐 |
| Energy trend | `pages/plants/energy-trend.js` / `detail.css`、`adapters/trend.js` | `createEnergyTrend()` 生成系统选择、指标多选、前后周期、共享日期按钮、多序列 SVG、hover / focus 读数、拖动缩放、Reset、标签方案、skeleton / 空态 / Retry 与清理。首次加载从首帧预留标签与时间轴布局，主数据和辅助数据合并后只提交一次图表；Fault 为不参与网格的绝对叠加层。标签与新增按钮默认挂共享玻璃、间距 `8px`；选中态使用共享灰色实底与固定白字，编辑图标使用 `16px` 简洁设置图形，标签宽度变化通过共享内容生长动效过渡。页面只传入设备类型和 live loader；接口 DTO 必须先经 adapter 统一，完整契约见 [ENERGY-TREND.md](./ENERGY-TREND.md) |
| Chart primitives | `components/chart-primitives.js` | 统一 SVG 节点、静态 readout 与 `createSampledSmoothPath()`。大数据只传显示预算，原始数据保持不变；采样保留分段极值、null 断线与真实读数索引，Energy trend 与 Statistics 共用 |
| 空状态 | `components/empty-state.js` / `.css` | `createEmptyState({iconFile,label})` → `{element,update,play}` |
| 滚动反馈 | `components/scroll-feedback.js` / `.css`、`components/bottom-scroll-guard.js` | `createScrollFeedback({host,viewport,content,elastic,railGutter,preserveBottomOnShrink,topInset,bottomInset,maxPull,deadZone,visibility})` → `{element,sync,cancelBottomShrink,holdBottomShrink,settleBottomShrink,destroy}`；需要弹性时传实际内容节点，固定滚动区显式传 `elastic:false`。`railGutter` 是内容右侧外槽 API：默认不启用，传入 `4` 时共享 `10px` lane 自动位于宿主外缘再加 `4px`，计算为 `right:-14px`；页面不得再用局部负 `right`。页面级内容可动态增减的主滚动区传 `preserveBottomOnShrink:true`，由共享守卫处理底部内容缩短；内容增长只更新基线。整片滚动词法被同步替换时，消费方须在替换前 `holdBottomShrink()`、替换后 `settleBottomShrink(hold)`，避免浏览器先夹到新最大滚动值 |
| 玻璃 | `components/glass-material.js` / `.css` | `createGlassMaterial({surfaces:[{host,radius,chrome,interactive}]})`，返回 `destroy()`；`interactive:false` 用于纯展示表面 |
| 控件状态 | `components/control-states.js` / `.css` | 内容挂载后 `await prepareControlStates(container)` |
| 悬停显隐 | `foundations/motion.css` `.wd-hover-reveal-host` / `.wd-hover-reveal` | 父级 hover / focus 控制显示透明度的容器接入共享 `240 / 360ms` 节奏；子按钮 transition 不能替代父层透明度过渡 |
| 历史浮窗 | `components/history-popover.js` / `.css` | `createHistoryPopover({anchor,entries,onSelect,registerPanel,close,motion})`；复用共享玻璃与 30px 浮层圆角，最多 8 行 |
| 浮层 / 提示 | `components/popover.js` / `.css` | `createPopoverController({overlays,toastElement,motion,glass})`；返回 `toggle(anchor, open)` 统一同一触发器的“打开 → 收起 → 再打开”状态。`toast(message,{centerWithin})` 默认按视口中心，传入局部容器时按容器实时中心；数据页 toast 同时读取当前可见 `.wd-page-breadcrumb-current` 的实际几何，按自身渲染高度垂直居中，不能依赖固定 `top` 猜测标题高度。菜单、tooltip、toast 自动使用 Glass Surface |
| 标准浮层菜单 | `components/menu-popover.js`、`popover.css` 的 `.wd-menu` | `menuHeading / menuList / menuRow / menuNote / mountMenu`；顶栏紧凑菜单 200px，历史完整层级最多 380px。命令型危险项添加 `.wd-menu-row.is-danger`，共享规则统一图标、文字纯红和 `11%` 淡红 hover 底 |
| 历史层级路径 | `components/history-path.js` / `.css` | `renderHistoryPath(container,parts)`；按实际容器宽度和字体测量，父级/分隔符与末级分别使用语义色，末级中间省略、整体尾部优先，首页最近访问和历史浮窗共用 |
| 有限动效 | `foundations/motion.js` | `createHomeMotion({duration,easing,reducedMotion})`；名称保留，行为共享 |
| JS 动效节奏 | `foundations/motion.js` | `motionDuration(token)` / `motionEasing(token)`，禁止硬编码毫秒或曲线 |
| 内容自适应增高 | `foundations/motion.js` | `animateContentHeight(element,height,{from,animate})`；使用共享 `--wd-motion-content-grow` / `--wd-ease-content-grow`，可被下一次输入中断并从当前可见高度继续 |
| 主题 | `foundations/theme-controller.js` | `createThemeController({initialTheme,apply})`，每页一个 |
| 圆角 | `foundations/geometry.js` / `.css` | `preserveCornerProfile(el,{radius,width,height,ellipse})` |
| 工作区标签 | `components/workspace-tabs.js` / `.css` | `createWorkspaceTabs({container,addButton,createIcon,panelId,...})`；`add/hydrate/find/update/activate/closeActive`、`captureCurrent`、状态快照与 `onStateChange`；`panelId` 用于 `aria-controls`，省略时不写该属性 |
| 外壳 | `layouts/app-shell.js` / `.css` | `createAppShell({sidebar,header,workspacePanelId})`；调用方提供位置、标签面板 ID 与业务事件 |

## 文字与颜色

```js
import {applyTypeStyle} from "/src/foundations/typography.js";
applyTypeStyle(label,"14/14 medium"); // 14px / 510，原稿行高、字距
```

```css
.page-title { color:var(--wd-label-primary); }
.description { color:var(--wd-label-secondary); }
.surface { background:var(--wd-bg-secondary); }
```

62 个双主题 Figma 变量与 36 个文字 styles 由来源生成，不手改生成文件。Medium 为 510；强调按具体 style 为 590 / 700。不要根据字号猜测 style。未绑定 style 的原稿写死值保留；旧 `--wd-type-*` / `--wd-leading-*` 已移除，字体只使用 `type.css` 的命名 style；组件 fallback 使用明确像素值，不据旧名称新增字体样式。

颜色优先走语义入口；未暴露的 Figma 语义用 `--wd-figma-*`。已确认的玻璃、头像、浮层透明度是共享光学参数，保留显式值，不强行替换成近似色。旧提取用的 RGB/opacity 和 Fills/Quaternary 兼容值不扩展到新组件。

## 按钮、图标与玻璃

设置域图标统一登记在 `components/icons.js` 的 `SETTINGS_ICON_FILES`，运行文件存放在共享 `home-assets/icons/settings/`，来源与哈希见 `design/inverter-settings/settings-icons-source.json`。这些 SVG 只提供形状，必须通过遮罩与 `currentColor` 着色；其他页面复用同一注册表，不得把图标重新命名后复制到页面目录。侧栏默认使用 `Labels/Tertiary` 或工作区侧栏的次级灰，选中后才继承主文字高亮；Running Mode 的单选项默认 `Labels/Tertiary`、选中使用 `Labels/Primary`。


这些卡片统一使用 `--isw-card-inset: 24px` 作为圆角与左右内距参数，并使用页面级 `--isw-card-gap: 30px` 控制卡片之间纵向间距；紧随卡片的 `.isw-note` 使用独立 `--isw-note-gap: 10px` 控制其到上方卡片的距离。所有主页面与 Grid 子页的同类表面都必须引用这两个变量，不得逐页写 `20px` 或用正负 margin 覆盖。标题、正文和说明文字都不得贴入倒角区域。分组标题使用 `12px / 590 / 16px` 的主文字色句首大写样式，不使用全大写或扩张字距。卡片级标题放在卡外，不嵌入玻璃表面；Economic Schedule 使用 `24h Overview` 和 `Schedule periods` 两个外部 group title。行标题使用 `14/14 medium` 主文字色，说明使用 `Caption1/Regular` 次级色，数值使用 `14/14 medium` 或 `Footnote/Medium` 主文字色。行文案列使用弹性增长，提示文字可占满控件之外的剩余宽度，不得继续固定 `330px`。设置页常规表头与 Economic Schedule 表头统一使用 `12px / 400 / 16px`、`32px` 行高的安静样式。表格主值为 `Footnote/Medium`，辅助值为 `Caption1/Regular`。info 说明行使用 `4px` 图标到文字间距，图标和说明文字同用 `Labels/Secondary`。


卡片外侧说明通道沿用卡片内容安全宽度。重点词用 `70% Labels/Secondary + 30% Labels/Primary` 的中性混合色轻微加强，不改成纯黑、纯白，不改变整句字号；只提高字重到 `510`。

设置页标题的固定层保持通栏，但可见文字与卡片内容共用 `--isw-card-inset: 24px` 左右线；标题层位于滚动和弹性位移节点之外。Effective chain 使用上下 `12px`、左右 `24px` 内距；三行自身高度统一 `36px`，标签与数值都与同页 `Command timeout` 行使用相同的 SF Pro 字体栈、`14px / 510 / 18px`、`-0.14px` 字距和主文字色。数值行网格为 `170px / 1fr / 108px`、列间距 `14px`。顺序固定为 `Effective power limit → Limit source → PV curtailed`；首行是设备最终结果，使用主题蓝进度条并在下方以 `16px` 间隔和 `1px` 分隔线隔开两个支持值。Limit source 是分类状态而不是比例值：该行不绘制空进度轨，改为 `170px / minmax(0,1fr)` 两列，右侧使用不换行的状态点 + 单行源标签，并与数值列共用右缘。卡片下方说明使用 `--isw-note-gap` 计算与卡片的净距，当前为 `10px`，不得用页面私有负数 margin 猜测。

Running Mode 卡片默认预留 `1px` 透明边框；选中态使用 `--isw-mode-selected-fill` 和 `1px var(--isw-mode-selected-border)`，浅色为轻灰底黑字、深色为深灰底白字，选中模式图标也使用同一主文字色。浅色选中填充取共享选中色的 `60%`，描边取 `82% Separators/Non-opaque + 18% Labels/Primary`，只比基础分隔线略深。未选中卡 hover / focus 使用 `--isw-mode-hover-fill` 改变底色，并显示 `1px var(--isw-mode-hover-border)`；hover 描边取选中描边的 68% 与透明色混合，弱于选中态，右侧圆环仍保持不变。浅色主题需要单独覆盖同特异性的浅色卡底，确保 hover 不被后续规则覆盖。右侧选中标记来自 `home-assets/icons/settings/check-circle.svg`，以 `currentColor` 遮罩实现与未选圆环同为 `18px` 的实心圆和负形对号。模式标题、摘要、flow 与说明四段统一 `3px` 间距，说明上方不绘制分隔线。摘要、flow 与说明统一使用 `Footnote/Regular 13/400/18` 次级色，flow 使用字符 `→`。模式切换使用 `320ms` 的 `--wd-motion-panel` / `--wd-ease-panel` 对高度做生长 / 收起，展开和收起共享同一时间轴；说明只淡变透明度。动画中再次选择时从当前可见高度和说明透明度续接，不能先跳到上一动画终点。

侧栏 Running Mode 的右侧值列最大宽度为 `108px`，必须完整容纳 `Peak Load Shifting`；不得使用省略号截断模式名称。

```js
import {button} from "/src/components/controls.js";
import {createIcon} from "/src/components/icons.js";
import {applyTypeStyle} from "/src/foundations/typography.js";
import {prepareControlStates} from "/src/components/control-states.js";
import {createGlassMaterial} from "/src/components/glass-material.js";

const control=button("Search");
const label=document.createElement("span");label.textContent="Search";
control.append(createIcon("search"),label);
applyTypeStyle(control,"14/14 medium");
container.append(control);
const material=createGlassMaterial({surfaces:[{host:control,radius:18}]});
await prepareControlStates(container);
// 卸载时：material.destroy()
```

玻璃表面默认 `interactive:true`，按共享参数响应 hover / 按下缩放。纯展示、没有点击目标的卡片必须传 `interactive:false`：材质、边缘微光和指针跟随保留，但共享层加上 `.wd-glass--static`，hover / 按下都不缩放。不要在页面写局部 `transform:none`，也不要为了取消缩放移除玻璃。复合容器继续用 `chrome:true` 或 `.wd-glass--surface` 表示“整组不缩放”，两者语义不同，不能混用。

按钮第 3 参数只允许项目可信静态 HTML，动态文本使用 `textContent` / DOM 节点。`iconAsset(file,tone)` 留给已有原始文件适配，业务代码优先 `createIcon`；禁止 Unicode / 近似字形替代。

### 标准按钮

面板、菜单、表单和后续新增界面的动作按钮统一使用共享胶囊按钮，不按页面复制材质或字号：

```js
import {createStandardButton} from "/src/components/controls.js";
import {createMaskedIcon} from "/src/components/icons.js";
import {assetURL} from "/src/components/icons.js";

const cancel=createStandardButton({label:"Cancel"});
const apply=createStandardButton({label:"Apply",variant:"primary"});
const refresh=createStandardButton({
  label:"Refresh",
  iconOnly:true,
  icon:createMaskedIcon(assetURL("light/imgLinearArrowsRefresh.svg"),"wd-control-icon")
});
material.addSurface({host:cancel,radius:18});
material.addSurface({host:apply,radius:18});
material.addSurface({host:refresh,radius:18});
```

- 两者固定 `36px` 高、左右内距 `16px`、胶囊圆角、`13px / 510 / 18px`；字号和高度不随文案变化。放入 `.wd-dialog-actions` 时宽度以 `100px` 为下限并按文案内容增长，`≤680px` 时两个按钮等分可用宽度。
- 圆形图标动作使用同一胶囊按钮并追加 `.wd-button--disc`：`36×36`、零左右内距、`50%` 圆角；图标保持视觉居中，并保留共享玻璃、缩放、焦点和禁用行为。不要为工具栏另写圆钮背景、描边或投影。
- `.wd-button--neutral` 使用共享普通玻璃，默认 `Labels/Secondary`，hover / 键盘 focus 为 `Labels/Primary`，用于 `Cancel`、关闭和次要操作。
- `.wd-button--primary` 是实心 `Accents/Blue`：关闭背景模糊和整面白色反射场，但保留细深色外轮廓、共享 rim、inner / optical 光学层与指针高光；hover 仅轻微提亮，不能洗成浅蓝。一个视图只保留一个主按钮，用于 `Apply`、保存、确认。`.wd-button--danger-solid` 与 `.wd-button--gray-solid` 复用完全相同的实底结构和按主题分流的光学层级，只把颜色换成 `Accents/Red` / `Grays/Gray`，默认和 hover 都保持白色文字。浅色使用高亮白色 rim / inner / optical，并增加 `4px / 10px / .18` 的抬升投影和 `.08` contact shadow；深色默认使用 rim `0.38 / 0.24`、inner `0.21 / 0.11`、optical `0.15 / 0.075`，hover / 键盘 focus 再增强内发光。高亮和阴影覆盖只能写在共享 `button.css` 的浅色主题作用域，页面不得局部覆盖。
- 特殊色按钮共用一套玻璃契约：`.wd-button--warning` 使用 `Accents/Orange`，`.wd-button--danger` 使用 `Accents/Red`。默认填充约 `10%`、描边 `.5px`、阴影仅 `1px / 2px` 低透明下沉，文字保持对应特殊色；hover / focus 使用专用叠加层，warning 为高饱和橙红、danger 为纯红，不得混黑，并将文字切为白色。叠加层按共享 `240ms` 进入 / `360ms` 离开渐入渐出。warning 用于断电、重启等中断性操作；danger 只保留给恢复出厂等破坏性操作。
- 主按钮、实心危险按钮与灰色实底选中按钮在深浅主题的默认、hover 与键盘 focus 状态都保持白色文字和图标。共享控件 hover 规则在浅色主题会将普通文字切为主文字色，因此 `control-states.css` 必须为 `.wd-button--primary` / `.wd-button--danger-solid` / `.wd-button--gray-solid` 及其嵌套编辑按钮保留白色覆盖；页面不得另写按钮文字颜色。
- `.wd-button--disc` 内图标使用共享 `wd-control-icon` 类或直接的 `.target-icon-art`：hover / focus 时在按钮外壳缩放之外再放大到 `1.06`，按下到 `1.12`。仅改变视觉 transform，不改变图标的布局尺寸，因此 36px 圆钮和周围排版保持稳定。
- 缩放、边缘光弧、指针跟随和禁用态由共享材质与 `.wd-control-state` 提供；调用方不写局部 `transform`、`box-shadow`、transition，也不新增第三套玻璃。Primary / `danger-solid` 的 disabled 使用 `opacity .48`，hover / focus 不改变 tint 或缩放。日期选择器已删除旧 `.wd-date-action` 兼容类，新组件直接使用 `createStandardButton()` 或同一标准类名。
- Operation Log 复用 Economic Schedule 的 `12px / 400` 表头；行内所有文字统一 `12px`。表格使用 `112px / minmax(0,1fr) / 112px`，中间 Change 列吞掉剩余宽度，表头与正文同列。时间节点由 `createTimeLabel()` 生成；操作人姓名是键盘可聚焦按钮，hover / focus 使用共享 Glass 浮窗显示邮箱。邮箱浮窗使用内容宽度并 `align:"center"`，邮箱按钮可点击复制、hover / focus 只显示下划线。邮箱浮窗内部 burn 阴影、按钮 hover 背景、圆角和内阴影都必须清空。`changes` 数组中的每一项独立换行，记录一行本身不截断。

`.wd-control-state` 为容器，`.wd-control-label` 为文字。hover / 键盘 `:focus-visible` 时中性文字和图标一起变主文字色，深色纯白、浅色主墨色；鼠标点击留下的普通 DOM 焦点不应持续呈现 hover，离开指针后恢复默认色。原始彩色图标保留原色。材质微光只影响光学层，控件和文字不位移。

Inverter settings 独立预览底部的主题切换按钮不是新的共享组件，而是标准按钮的直接消费方：使用 `createStandardButton()` 并挂载共享 Glass Surface，固定在视口底部 `32px`，标签在 `Dark mode` / `Light mode` 间切换。它只存在于 `/settings` standalone 模式；新标签默认浅色，偏好写入独立的 `wattdesk-standalone-theme` sessionStorage key。不得把该行为写成全站主题默认值，也不得用页面私有按钮材质替代标准按钮。

交互组件不要写组件内 `transition` 或 `transition-duration`：只要页面加载 `shared.css`，原生 `button` / `a` / `input`、常见 ARIA role、`.wd-control-state`、共享玻璃层、tab、快捷入口和折叠箭头就自动继承 `foundations/motion.css` 的属性和节奏。组件只声明默认、hover、focus、选中、禁用等视觉值。需要 JS 几何动画时读取 `motionDuration()` / `motionEasing()`；`prefers-reduced-motion` 由共享层统一处理。

### Hover 节奏

hover 进入 `240ms`、离开 `360ms`，由 `motion.css` 的宿主变量统一切换：交互宿主在 `:hover` / `:focus-visible` / `:has(:focus-visible)` 时把 `--wd-hover-duration` / `--wd-hover-ease` 切到进入值，文字与图标叶节点继承同一对值，背景、文字和图标不会各自计时。父级 hover / focus 才出现的容器挂 `.wd-hover-reveal-host`，被显隐的绘制层挂 `.wd-hover-reveal`；透明度动画因此在父层执行并同样分 `240 / 360ms`。新增组件不要自带时长；玻璃缩放固定走 `300ms` / `110ms` / `420ms`，不受该变量影响。Workspace 标签关闭使用 `--wd-motion-tab-close`（`260ms`）加离开缓动；浮层、搜索和日期错误行退出使用 `--wd-ease-hover-out`。

真实 button 使用 `disabled`；等效角色节点使用 `aria-disabled="true"`，经 `enhanceControl` 阻止点击和 Enter/Space。未选中 tab 仍可操作。挂载后对所属容器调用一次 `prepareControlStates`，避免重复增强同一棵 DOM。

玻璃一次注册全部表面，只传几何信息，不复制光学参数；重复挂载会报错。普通图表卡片不挂玻璃。两主题均由 `glass-material.css` 控制，来源在 `design/figma/glass*-source.json`。正方形且半径达到短边一半的宿主由共享材质自动加 `.wd-glass--disc`，圆钮使用更窄的边缘高光与短半径光晕；新组件无需手写该类。

### 浮层玻璃 Glass Surface

所有菜单、popover、tooltip、toast 和图表数据浮签默认使用共享的 **Glass Surface** 分支，不要另调一套模糊。标准入口是共享控制器；它会自动为普通 `.popover` 挂载材质，并在关闭时卸载：

```js
const {popover,toast,registerPanel}=createPopoverController({
  overlays,toastElement,motion,glass
});
```

需要独立面板（例如带自有开合动画的组件）时，才自行声明材质：

```js
const panel=document.createElement('div');
panel.className='my-panel wd-glass--surface wd-glass-popup';
const material=createGlassMaterial({surfaces:[{host:panel,radius:30}]});
```

- `.wd-glass--surface` 选择更强的浮层雾面参数；`.wd-glass-popup` 表示整块面板不随点击缩放，只有内部独立玻璃控件响应。
- 浮层圆角按尺度取共享 token：紧凑 tooltip / 数据浮签用 `--wd-radius-compact`（12px），通用 popover / 图表菜单用 `--wd-radius-medium`（18px），标准浮层菜单与大面板用 `--wd-radius-large`（30px）。`addSurface()` 的 `radius` 必须与宿主实际 `border-radius` 一致；玻璃层继承宿主，不在内容或伪元素上另写半径。
- 已自带 `.wd-glass` 的面板（日期、历史、搜索）不能再调用 `addSurface()`；共享控制器检测到已有材质会自动跳过，避免双层模糊和重复观察。tooltip、toast 与图表数据浮签传 `interactive:false`：保留材质和指针光晕，但不缩放。动态文案写入内部 span，不得用 `textContent` 清空宿主。
- 小型 tooltip 如果必须让 `backdrop-filter` 真实采样，宿主规则需显式覆盖为 `isolation:auto`，不能只验证 `getComputedStyle().backdropFilter` 有值。`backdrop-filter` 本身不做过渡：开时材质和模糊直接到终态，正文可延后；关时正文先退、材质后收。tooltip 由目标 hover / focus 控制，绝对定位、不占布局高度，并通过 `ResizeObserver` 或直接百分比坐标跟随目标。
- toast 由共享 `#toast` 宿主统一固定在视口顶部。数据页显示时先排除隐藏的旧页面标题，再读取当前可见 `.wd-page-breadcrumb-current` 的真实 rect，以 `titleCenter - toastHeight / 2` 设置 `top`；CSS `top:70px` 只作为没有页面面包屑时的回落。页面级提示默认水平中心为视口中心 `left:50%`。只有真正限定在局部内容区的提示调用 `toast(message,{centerWithin:element})`，在显示和视口变化时读取目标容器几何中心；Inverter settings 的页面级保存与校验提示使用同一默认入口，不允许页面覆盖 padding、材质或动画。Glass Surface 在 controller 创建时预挂载，首次显示前已经带 blur；入场时宿主 `opacity:1`，只动画内部文字透明度与 toast 位移；退场时宿主和文字作为一个整体同步 `1 → 0`，避免文字先消失后只剩空玻璃。首次出现从上方 `4px` 下落，自动消失上浮 `4px`，入场使用 `--wd-motion-panel` / `--wd-ease-panel`，退场使用 `--wd-motion-panel-exit` / `--wd-ease-hover-out`；退出结束才设置 `hidden`，重复提示从当前位移和透明度续接。上下内距固定 `8px`、左右 `18px`，不得逐页定义尺寸。
- 内容独立放在同级容器（如 `.wd-date-picker-content`、`.wd-search-panel-body`），不要塞进 `.wd-glass-material`。
- 深色 `18px` 模糊 / `30%` 中性底；浅色 `9px` 模糊 / `44%` 浅灰底 + `saturate 1.45`，模糊太高会把背后卡片抹成均匀白膜。深浅主题都保留背后页面可辨；不要再写 `backdrop-filter`、`background` 或局部 `--wd-glass-surface-tint` 覆盖。
- hover 时指针附近出现光斑和一段边缘弧，由共享材质自动处理；深色是白弧，浅色是深色弧配白色内光斑。不要给浮层另外写 `:hover` 阴影或渐变。
- 嵌套玻璃以最内层为准：弹窗里的输入框、按钮、月份圆钮各自响应 hover，外层浮层不接管 `data-glass-pointer`。共享材质已按 `event.target.closest('.wd-glass')` 判定，新组件无需额外处理。

### 标准浮层菜单

文本型菜单只复用一套内胆，外壳宽度由具体入口决定。顶栏 `Language` / `Appearance` / `WattDesk` 使用 `.popover.popover--menu`（200px），历史浮窗 `.wd-history-popover` 最多 380px；两者的标题、行、勾选和尾距都来自 `.wd-menu`。历史行使用共享 `history-path.js`，单行显示且不能溢出：`/` 左右各使用 `4px` 内距，不能依赖会被 flex 吞掉的原空格；完整路径能放下时不得截断，必须截断时根据实际字体与当前行宽使用可用空间，优先保留紧邻末级的父路径并缩短单页标题，父级加最小可读末级仍放不下时才以 `… /` 丢弃更早层级。禁止恢复 `leafLimit` / `totalLimit` 一类固定字符预算；容器或字体改变后必须重算。Recent activity 触发按钮按 `aria-expanded` 做真正的 toggle：已打开时再次点击调用 controller 的 `close()`，不能先清理旧面板再立即调用 `open()`，否则浮窗会视觉闪开而无法收起。

```js
import {menuHeading,menuList,menuRow,mountMenu} from "/src/components/menu-popover.js";

const panel=document.createElement("div");
panel.className="popover popover--menu";
const list=menuList();
list.append(menuRow("English",{checked:true}),menuRow("简体中文"));
mountMenu(panel,{label:"Language",children:[menuHeading("Language"),list]});
registerPanel(panel,trigger,{label:"Language",radius:30});
```

- `.wd-menu`：有标题时顶部 20px、左右/底部 10px；无标题时 `mountMenu()` 自动添加 `.wd-menu--no-heading`，顶部与底部都改为 10px。标题与列表间距 10px；标题 `Footnote/Emphasized` 次级色、14px 缩进；行 36px 高、14/14 medium（14px / 510）、胶囊 hover，中性图标与文字同步转主文字色。
- 勾选槽固定 `20px`，使用 `currentColor` + `/home-assets/tickle.svg` 遮罩；未选中时保留槽位并隐藏，避免切换语言导致文字位移。列表末尾到底缘固定 10px。
- `menuRow(label,{iconFile,iconTone,checked,onSelect,description})` 输出语义按钮和 `aria-checked`；传入 `description` 时生成 `.wd-menu-copy`、`.wd-menu-label` 与 `.wd-menu-description`，并将说明合并到可访问名称。`menuNote(text)` 用于无操作说明。不要在页面内再拼 `.wd-menu-heading` / `.wd-menu-row` 的独立样式。
- 命令型菜单（账户操作、设备操作、编辑 / 删除等）的每个功能项必须在文字左侧提供实心面状语义图标；可以用 `iconFile` 或 `iconNode` 接入，主体必须有填充轮廓、细节用负形，不能使用 stroke-only 图标。图标与文字共享当前菜单颜色并同步响应 hover / focus。选择型菜单（语言、筛选等）不需要为了装饰强行补图标。
- 危险菜单行必须由页面声明明确的语义例外，并同时覆盖默认、hover 和 `focus-visible`：图标与文字使用纯 `Accents/Red`，hover 底使用红色 `11%` 淡透明层；不能只改默认文字色后又被共享中性 hover 覆盖。
- 需要和侧栏完全一致的路由图标时，传 `iconNode`（现成 `.target-icon-art`），例如历史浮窗克隆 `.target-nav[data-route]` 的同款节点；这条路径必须保留原 `tone`，不得按文件名再转 mono，也不要另建“文件名 → 颜色”表。`Plants` 保持橙色、`Service ticket` 蓝色、中性导出与侧栏同灰，hover 时统一转主文字色。
- 语言占位只改变本地勾选视觉，不切换页面语言、不持久化；真正接入本地化时另立需求并替换占位数据。

### 全屏模态弹窗

- 设置与确认类弹窗外壳使用 `wd-modal-fullscreen`、`wd-modal-backdrop`、`wd-modal-panel`、`wd-modal-panel-frame`、Glass Surface 与 `modalOverlayEnterDuration()` / `modalOverlayExitDuration()`。页面只能声明业务宽度、位置和响应式边界，不得复制遮罩 blur、玻璃反射、`30px` 圆角或关键帧。
- 背景遮罩复用搜索同等级 `--wd-search-veil` 与 `--wd-search-veil-blur-base`。当前入场为遮罩 `220ms`、内容清晰化 `300ms`、窗口落位 `360ms`。入场遮罩的最终 blur 与 tint 必须首帧固定，只允许整层 `opacity: 0 → 1` 使用 `--wd-ease-modal-blur-in: linear`；禁止动画 `backdrop-filter`、blur 半径或 tint 色值，避免 Chrome 在逐帧重建滤镜层时突然加深变黑。`will-change` 只声明 `opacity`。退场时窗口、panel frame 和背景共用 `--wd-motion-modal-out:420ms`，三者都从 `0ms` 开始；背景没有满模糊保持段，tint 与 blur 从第一帧同步下降，并前快后慢地连续收尾。弹窗本体不向上滑动，而是在 `1400px` perspective 中从屏幕近端 `translateZ(64px)` 的轻微放大状态单调收拢到 `0`；内容 frame 在 `300ms` 内按 `16 / 10.5 / 6.5 / 3.8 / 2 / .8 / .15 / 0px` 连续清晰化。搜索仍保留自己的纵向错峰序列，二者不能互相复用。
- 入场结束后，`data-entering` 与 backdrop 的 `will-change: opacity` 必须预留到关闭；`data-entered` 仅标记完成。打开状态不得移除入场动画层。关闭时同一任务内移除 `data-entering` 并设置 `data-closing`，从入场终态无跳变地切入退场。
- 该效果的公共名称为 **Depth Reveal（景深浮现）**，实现入口统一为 `createModalDialog()` / `createConfirmDialog()` + `.wd-modal-*`。Add、Rename、Replace、Settings、Unbind 以及后续设置/确认弹窗共用同一动效；业务页面只传内容与尺寸。确认层固定为 `480px`，全部是 / 否流程不得调用原生 `confirm / alert / prompt`。
- 设备流程中 Add / Rename / Replace 使用 `640px` 窄版，Replace 的内容列改为单列顺序、字段网格保持 2×2；只有 Settings 使用 `1160px` 双栏，Unbind 确认 `480px`。窄版先视口居中再上移 `80px`，宽版上移 `24px`；不要使用固定 `top`，否则不同高度弹窗会下沉。Plants Energy trend 的 Tag Add / Edit 同样使用 `640px` 窄版。
- 标准标题栏左侧为 `40px` 图标底托与 `22px` 图标，标题、图标、`36px` 关闭圆钮共用中心线，关闭 glyph 为 `14px`；标题下不放副标题。确认层无标题栏和 X，使用 `64px` 图标底托、`28px` 图标、居中标题/说明；默认并排 Cancel / Confirm，单操作通知使用 `showCancel:false` 和整行宽 `OK`。
- Add / Replace 按必填有效性控制提交；Settings / Rename 按草稿相对初始值决定 dirty，只有真实修改后启用 Primary，改回初始值立即禁用。弹窗默认支持 Esc、外点关闭、Tab 焦点循环和关闭后焦点归还，并复用共享非弹性滚动反馈。

hover / 按下的视觉缩放由材质与 `motion.css` 自动继承，调用方不写缩放值：

| 宿主 | hover | 按下 | 按下节奏 |
|---|---:|---:|---|
| 普通玻璃 | `1.025` | `1.065` | `110ms` 起步，`420ms` 回落 |
| 正圆玻璃（自动 `.wd-glass--disc`） | `1.07` | `1.18` | 同上，快速点击须可辨 |

- 锚点必须是宿主自身物理中心；只改视觉矩阵，`offsetWidth` / `offsetHeight`、布局槽位和命中区不变。页面级 `.node` 不能覆盖该锚点。
- 复合容器固定静止：注册时传 `chrome:true` 的整组 chrome，以及带 `.wd-glass--surface` 的弹窗、浮层。内部日期框、月份按钮、Apply 等独立玻璃控件仍按自身状态响应；点击面板空白或内部任意位置不能带动大卡片。
- 新组件不手写缩放、延迟或禁用规则；减少动态效果与粗指针设备由共享层直接复位。
- hover 边缘高光同样只由材质决定。浅色近黑轮廓、深色白色轮廓、`.wd-glass--disc` 的贴边和线宽以 `DESIGN-SYSTEM.md` 的玻璃参数表为准，组件不复制 CSS。

### Plants 筛选与列可视性

Plants 的结构化筛选与列显隐位于 `src/pages/plants/index.js` / `plants.css`，属于该页面的业务装配，不是第二套浮层材质：

- 主筛选只调用一次 `registerPanel(panel,anchor,{radius:30,width:260,...})`，高度贴合 4 个类目。工具栏入口传 `align:"end",alignRight`，右缘与列可视性菜单一致；筛选条加号传 `align:"start"`，在加号下方左对齐，并传 `pinPosition:true` 固定打开瞬间的视口位置，新增 chip 导致锚点重排时面板不移动。类目 hover / focus 时通过 `registerPanel(...,{keepOpen:true,placement:"side"})` 注册独立条件 Glass Surface：Company 为 `288px`，Device / Connection / Running status 为 `208px`，保证选项单行且三项同宽。`keepOpen` 让主面板保留，`placement:"side"` 让次级浮窗以 12px 重叠贴住一级浮窗内缘。类目 hover 有 380ms 意图延迟。
- `placement:"side"` 的 `sideTopOffset` 负责把第一个选项而非二级标题对齐类目行：Company 使用 `100`，其余条件组使用 `54`。函数形式可随活动类目变化；共享定位继续负责视口顶部夹紧。
- 一级与二级内容共用 `components/filter-menu.css` 的 `.wd-filter-menu`（四边 20px）。Company 长列表以 `content: secondaryBody` 接入共享滚动反馈的默认弹性模式，视觉、hover、拖动与 Plants 表格一致，标题和搜索框保持固定，只有公司列表在上下边界越界并回弹；浮层通过 `--wd-scroll-pull-surface: transparent` 让回弹空隙透出母玻璃，不能复制表格的实底背景。页面不得再引用独立 `.wd-scrollbar` 或自写滚动条伪元素。Company 专用的宽度与左侧几何通过 `.is-company` 限定；切换到 Device / Connection / Running status 时必须移除该状态并恢复标准内容缩进。公司树左侧保持约 `4px` 容器内距、层级每级 `12px`；展开按钮与复选框同为 `16px` 方形，箭头为 `12px` 且两者垂直中心对齐；名称与默认滑块至少留约 `8px`，轨道距卡片右缘约 `4px`。条件面板内的公司树搜索、父级展开和复选框使用该页面的单一 `state.filters`；搜索字段直接复用 `createSearchField({size:"compact",scalable:true})`，其清除按钮保持共享的 18px 零内距并垂直居中。示例公司树有 15 个节点；名称使用 `Footnote/Medium`，仅在文本确实超长时换行、禁止横向滚动，复选框对齐第一行；所有条件不显示数量，Company / Device 不显示选项图标，Connection / Running status 使用 18px 不透明状态图标，图标与文字间距固定 `4px`。掩码生成必须把任意 `fill-opacity` / `stroke-opacity` 归一到 `1`，否则 `.3` 导出的 Attention 会被削淡。表格 Status 图标与文字间距固定 `4px`；顶层公司的所有后代被选中时，chips 只显示一个顶层公司项。复选框点击只应用筛选并重绘结果，不关闭任何一个浮层；条件名称按钮才调用 `close()`。
- 已应用条件由同一状态生成 chips，每个具体条件一个短 tab；条件条使用 `Backgrounds/Tertiary` 实底（浅色为纯白），chip 使用 `Fills/Secondary`，不得用透明叠加造成偏粉或偏紫。浅色固定表头使用与主面板相同的底色，搜索字段绘制层级高于筛选条与固定表头，保证玻璃投影不被截断。末尾只允许一个加号，它复用完整筛选内容和交互，并在自身下方左对齐打开；唯一 `Clear` 固定在最右侧并垂直居中。不得另存快捷筛状态或增加第二套清除入口。
- Plants 刷新按钮继续使用共享圆钮材质和 `--wd-motion-refresh` 图标旋转。点击后同步清空全部筛选、将 `state.hidden` 恢复为 `DEFAULT_HIDDEN`、将 `state.sort` 恢复为 `{key:"updated",dir:DEFAULT_DIR.updated}`，再统一执行列、表头和行的重新渲染；搜索词和 `localStorage` 收藏状态不清除。
- 列菜单沿用 `.wd-menu` 外壳和 36px 行高，但行结构为“Eye / Eye Closed 图标 + 文字”，不生成 `.wd-menu-check`。眼睛素材来自 `home-assets/plants/icons/`，原始副本与来源见 `design/figma/plants/`。
- 名称为 `?` 的电站属于正常可进入的电站。`?` 在 hover / 键盘 focus 时显示共享锚定 Glass Surface；浮窗可以接收指针和键盘焦点，离开触发按钮后有短暂关闭意图缓冲，便于指针跨过锚点间距进入浮窗。固定文案为 `This device is not currently associated with any plant. Please proceed with the setup.`；其中的 `setup.` 是真实按钮，加下划线但不使用按钮底色、外框或独立块级布局，始终留在原说明段落中；hover / focus 只把文字提为主文字色。点击 `?`、行内其他区域或提示中的 `setup.` 都可进入详情；标签与详情主标题显示 `?`。
- Plants 表体的整行高亮由首末 `.plants-cell` 拼成。左右外侧 `10px` 圆角定义在单元格默认状态，hover / focus 仅切换背景色；焦点离开后背景按共享节奏淡出，淡出全过程必须保持原圆角，不能出现直角残影。回归断言在 `tests/verify-routing.cjs`。
- Device、Connection、Running status 小浮窗的选项内容保持约 `20px` 左内缩，选项按钮内的文字再保留 `8px`；复选框、文字和 hover 背景不能贴边。该几何只影响水平位置，不改变浮窗尺寸或底部锚点。Company 的 `.is-company` 紧凑规则独立保留。
- 回归入口为 `tests/verify-plants-filters.cjs`，覆盖三态公司树、复选不关闭、名称点击关闭、筛选条、眼睛状态、键盘展开、小浮窗内容内缩及浅色主题。

### Plants Overview 详情

- 页面使用一张连续画布，不再把 Energy flow、KPI、趋势和状态 rail 拆成独立卡片。`Overview / Devices / Site details` 位于共享页头下方，直接复用共享 `.wd-scope-control` / `.wd-scope-button`：36px 胶囊、13px / 510 标签、4px 间距，未选中无描边实体填充、选中共享内描边；hover `1.045`、press `1.09`。标签行复用 Service 工具栏的上 `16px` / 下 `14px` 留白，不在标签组底部画整行分隔线；窄屏标签行可横向滚动。
- 详情页水平内距 `32px`，画布占满页头与标签以下的工作区高度。设备轨只在电站包含两台及以上设备时存在；默认选中设备顺序第一项，点击后更新中央设备、读数、统计、日志和趋势，并通过 `onDeviceChange` 将 `{plantId,device}` 同步到 URL。
- 横向上下文条固定展示运行状态、通信、天气、地点与本地时间，使用图标 + 值，重复字段名仅保留在 `aria-label`。桌面优先保持四项同一行，空间不足时由地点文字收窄，只有 `≤900px` 才按单列顺序展开；不得恢复 `901–1450px` 两行规则。状态与通信的名称、图标、语义色复用 Plants 列表定义，天气和定位使用实心图标；天气 glyph 在 16px 下保持简洁云日轮廓，本地时钟按站点时区逐分钟原位刷新。上下文条继续保留页签 `16px / 14px` 与 detail viewport `8px` 的顶部节奏并垂直居中；已撤回的 `5px` 压缩方案不得恢复。上下文条容器背景透明、无圆角面板；Operations 三卡使用共享 `.wd-discussion-card` 并从状态条顶边纵向铺到底；Statistics 和 Energy trend 不用卡片表面，各只在顶部绘制一条 `1px` 全幅不透明分隔，原 `2px` border 仅作透明布局轨。只有可操作控件允许使用共享玻璃。
- 当前 `Energy flow` 删除标题和 `LIVE` 整行，只保留从容器顶边铺满的空舞台；内部设备、读数、流线与圆环全部移除。逆变器默认进入 `Statistics / Today` 天视图：顶部横线下方分为 Energy、Savings、Self-powered、Current state 四组；周期支持 `Day / Month / Year / Total`，月 / 年视图支持 `Separate / Combined`。
- `Energy trend` 不显示可见标题、来源行或标题旁参数列表。左侧动作组固定为系统切换在前、`Cells / Metrics` 在后；右侧独立保留时间导航、周期、导出、全屏和 Reset。两个 System/Cell 条件使用共享 segmented control，三个以上使用共享 Select。指标菜单按线上组卡或 Battery / Heater 扁平列表渲染，选中态复用页面页签视觉。图表使用共享采样 SVG、完整 Glass readout、可拖动缩放条和固定高度 Fault 叠加层；Battery Cell 模式的模块选择最多保留最后三个，`Balance status` 使用离散水平区间。`createEnergyTrend()` 返回 `{element,controls,refresh,destroy}`，完整契约见 [ENERGY-TREND.md](./ENERGY-TREND.md)。
- Operations rail 从状态条顶边开始，保持 `8px` 间距并使用内容驱动的三卡自适应高度，不再固定三行等高。三卡复用 `wd-discussion-card`，圆角 `18px`、上下内距 `12px`、左右内距 `16px`；Fault & warning、System log、Service tickets 都使用 `20px + 6px` 紧凑卡头。0 条 Fault 与空 Ticket 为 `80px`；1–2 条 Fault 按内容收紧并在末行下保留 `10px`，3 条以上才与 System log 分配剩余高度。Service tickets 展示全部 Ongoing，1–2 条按内容增高，3 条以上参与剩余高度分配；工单行左右内距各 `16px`、行间 `2px`，hover / focus 灰面从左缘到右缘通栏且无圆角，`ONGOING` 始终保持橙色。Fault、System log、Service tickets 都不使用内部滚动；超出内容以共享 `26px` 底部渐变遮罩裁切。System log 是固定深色磨砂终端卡，时间列固定、设备与消息在独立右列换行，字体使用全站 SF Pro。`/faults`、`/logs`、`/tickets` 都是真实 route-backed Modal，已挂载 Overview 时只叠加弹层、不卸载或重建；分别按各自专项契约恢复列表、`faultId`、`logId`、`ticketId`。Service tickets 弹窗复用 `/service` 列表 / 详情组件并固定当前 `plantId`；工具栏最右 36px 玻璃加号从首帧占位，权限 pending 时禁用但保持最终尺寸和视觉重量，确认后原位启用。
- Plants Overview 页头收藏不挂玻璃；它与标题间距约 `4px`，图标下移 `0.5px` 对齐文字中线。外层按钮保持静止，内部 `.plants-detail-favorite-glyph-frame` 使用 `.wd-press-scale` 并覆盖为 hover `1.28` / press `1.38`，缩放原点固定中心。
- Operations 标题固定为 `Fault & warning / System log / Service tickets`。Overview 的 Service tickets 卡展示全部 Ongoing 工单；无 Ongoing 时不渲染 `None`，空态固定单行显示 `No ongoing service tickets`，只保留文字，不添加图标。空态卡与 Fault 空态同为 `80px`，标题顶部 `12px`、标题行 `20px`、到正文 `6px`；文案在剩余正文区域居中后以 `translateY(-6px)` 做光学上移。完整 Plant Service tickets Modal 仍保留默认 Ongoing 筛选和 Closed 状态，其零工单空态继续使用 `No service tickets yet`。no-fault 使用更淡的 Quaternary 灰圆形对号，图标与文字垂直中心重合，文案为与 Overview Ticket 空态相同的三级灰 `Footnote/Regular`，图文间距 `8px`，整组在剩余正文区域水平、垂直居中并上移 `6px`。System Log 采用固定深色磨砂终端卡面、全站 SF Pro 字体、固定时间列和独立右内容列，不显示内部轨道；消息在右列按原文换行，超出内容由底部渐隐蒙版裁切。Energy trend 的 Today 继续复用 Home 的 36px 玻璃周期按钮、日历图标与日期浮窗；Statistics 使用独立的多周期控件。
- Operations 三卡使用内容权重自适应高度并保持 `8px` 间距，不再固定等高。Fault & warning 的数量固定在标题栏右侧，活动行只显示标题和代码徽章，行距 `2px`；hover / focus 灰面横向贯通卡片且无圆角，空态无 hover。Fault 卡不挂共享滚动反馈，超过两条事件使用底部渐变遮罩；具体事件按钮通过 `faultId` 直达详情，卡片背景仍进入列表。
- 详情下半区行间距 `16px`；Statistics 基础行高 `224px`、上下内距 `20px`，2×2 中窄布局为 `300px`；Battery / Heater 使用固定 `160px / 220px`，释放高度给 Energy trend。Energy trend 顶部内距 `20px`、底部 `0`。两个模块顶部是 `1px` 全幅不透明分隔，图表网格为 `0.6px` 非缩放描边。Energy trend 先按单位共享缩放，再为重合序列分配 lane，折线使用平滑 cubic；主图与拆分图共用同一映射但读数显示原值。Statistics 的局部读数路径仍保留安全留白；Inverter Statistics 通过 `statistics-charts.js` 的 Energy F6、Savings L3、Self-powered L10 装配，Battery / Heater 由设备统计模块装配。所有图表热区提供语义名称，读数同步到可访问状态。
- Statistics 的时间周期与布局开关必须分别复用共享分段组件；年月内的左右选择箭头使用共享中性玻璃圆钮，关闭选择浮层时同步释放嵌套玻璃材质。`Separate` 与 `Combined` 只出现在 Month / Year，月 Combined 使用逐日数据，年 Combined 使用完整年份逐日数据（平年 365、闰年 366）。Combined 绘图区铺满内容列，几何允许非等比拉伸，日期文字必须放在独立 HTML 层；History 折线和 Combined 折线共用平滑路径 helper，全年密集序列可先做 7 天加权平滑显示但读数仍取原值。
- Statistics 图表入场统一由 `detail.js` 的图表分组 helper 处理：同图内部使用左到右 `clip-path` 和约 `3ms` 标记递增，四张小图只做约 `28ms` 分组起始差，`--wd-motion-chart` 当前为 `900ms`；不得改回按整个视图 DOM 顺序的串行延迟。History readout 标签/值为 `12/16px`、`13/17px`；年图不显示静态峰值标签，Combined 五项数值用两列摘要并放在绘图区上方。`chart-primitives.js` 统一 SVG 节点、静态 readout 构造与 `createSampledSmoothPath()`；大数据调用方只传显示预算，不修改原始数据，采样必须保留局部极值和 null 断线。
- Self-powered 的外置标签和引导线必须按排序后的 `sourceIndex` 分配槽位，不能按 `source.id` 写死。当前三槽顺序固定为右上、右下、左上；共享图表在 mark 上保留 `data-source` / `data-share`，专项回归必须验证 `Grid 100% / Solar 0% / Battery 0%` 的标签顺序和引导线零交叉。
- Self-powered 的直接来源电量统一由 `solarToHomeKwh / batToHomeKwh / gridToHomeKwh` 提供；三项都存在时以它们计算百分比，总和为零则三项均为 `0%`，不得补 100% 给 Grid。`Self-powered` 指标只计入 Solar + Battery。本地合成拆分只在直接明细缺失且家庭用电大于零时使用。
- 回归入口 `tests/verify-plant-detail-overview.cjs`，覆盖胶囊标签、无底部横线、设备首项与 URL、单设备隐藏切换轨、Operations 三卡自适应高度/共享材质/无 linked 计数与加号/子页导航、趋势标签、刷新恢复、深浅主题与 420px 页面无横向溢出。

### Plants Devices

- `pages/plants/devices.js` 负责设备行产品图、类型专属字段、Cluster 展开、设备级操作菜单与本地对话框；`device-identity.js` 负责三种设备共用的两行身份区；`devices.css` 只负责该页布局、字段和响应式。设备行不使用 `.wd-discussion-card`，必须保持透明底、`border:0`、`box-shadow:none`，以 Linear 式紧凑列层级替代卡片；相邻行使用 `1px` `Separators/Non-opaque` 伪元素分隔，左右延伸到工作区边缘并在两端用约 `64px` 渐变淡出。行操作和 Add Device 使用 `createStandardButton()` + 共享玻璃，行内按钮组间距 `8px`。桌面产品图区域固定 `120px × 96px`，图片 `object-fit:contain` 且不得裁切，和内容列间距 `16px`。技术字段使用标准界面字体，不使用代码字体；三种设备共用六列字段网格。所有 Cluster 默认收起，包括 `Cluster #1`；Cluster 横线保持内容列宽度，行高 `40px`、标签 `14px / 590`、箭头 `18px`，文字与主内容列对齐，hover 面左右各外扩 `10px`、圆角 `12px`。展开区顶部 `8px`，小节标题 `14px / 590` 高于下方 `13px` 字段与型号值，Sub-master 与 Batteries 间距 `18px`；Batteries 四列对齐 Sub-master BMS 前四列，表头与上方字段标签同为 `13px`。表头下首行额外增加 `5px` 上内距，电池行无 hover 背景。更多菜单使用 `.wd-menu` / `registerPanel()`，菜单圆角 `30px`、右缘对齐触发按钮；设置正文超出时使用 `createScrollFeedback({elastic:false})`。
- 字段顺序固定为 Inverter `Model / Hardware / Firmware / Boot / SN / Check code`、Sub-master BMS `ID / Model / Hardware / Firmware / SN`、Batteries `ID / Hardware / Firmware / SN`、Heater `Model / Hardware / Firmware / SN / Check code`。行操作从右到左固定为 `Option / Upgrade / Settings / Module balance / Cell balance`，不适用项不渲染；Battery 不显示设置按钮。更多菜单提供 System test、Replace device、Rename、Unbind device，四项图标位于文字左侧；危险项 hover / focus-visible 使用淡红底和纯红图标、文字。
- Sub-master 的 Model 等长值必须在所属网格列内自然换行，禁止 `nowrap` 横向覆盖 Hardware version；网格行随最长值增高，并保持后续 Batteries 表头与前四列的原纵向对齐。
- Heater keeps the compact device settings dialog. Inverter no longer uses `openSettingsDialog()` or the old eight-category schema; its independent settings module is authoritative. Battery has no settings action. Inverter `Save` writes the prototype state back to the current device session and `Cancel` closes the settings window without applying an unsaved draft.
- Add Device 保持 Device SN / Device name 两个必填字段，并在当前电站内阻止重复 SN。本地预览按 SN 前缀推断设备类型，仅用于展示；不得把该规则写成生产协议。Replace、Rename、Unbind 和设置都使用共享 Glass Surface 对话框，支持 Esc、Tab 焦点循环与关闭后焦点归还。
- 页面回归入口为 `tests/verify-plant-devices.cjs`，覆盖 `/plants/:id/devices` 直达与刷新、三类卡片、产品图、Cluster、设置保存、重命名、新增、解绑、Overview 往返、420px 单列和深浅主题。

### Legacy Plants Site details

- `src/pages/plants/site-details.js` / `site-details.css` 装配 `/plants/:id/site`。页面接收 `{plant,details,glass,registerPanel,close,toast,onSave}`，返回 `{element,setEditing,hasUnsavedChanges,destroy}`；布局不依赖 Home scene 或设备页节点。
- 正文顶部是页面内标题与玻璃操作区：查看态为共享中性玻璃 `Edit`，编辑态为共享玻璃 `Cancel / Save changes`。动作不写入共享页头；页面级 `Save changes` 与 Home 日期选择器 `Apply` 共用同一按钮类路径并始终可用，无变更时点击直接退出编辑。设备设置 / Rename 弹窗中的保存按钮才按 dirty state 禁用；两类保存状态不得混写。
- 桌面资料区使用共享 `.wd-page-content` 最大 `1000px` 居中内容列和两列等宽网格。每模块一张卡，卡片去边框、去阴影；行间只保留低对比 1px 分隔。模块标题使用 `15px / 590`，标签、值、输入、单位和下拉当前值统一 `14px`，技术数值仅保留 tabular numerals。
- 查看态左侧为 Basic information、Electricity price、Installer contact，右侧为 Owner information、Visitor management、Plant picture；Installer company、Contact email、Alarm email recipient 与 Address 使用加宽值列。编辑时把可修改值原位替换成 36px `.wd-edit-field` 输入或自定义 Glass Surface 选择按钮，只读 ID 不渲染，创建时间只读。
- Owner 头像复用 `createAvatar()`，行尾三点使用 36px 中性玻璃标准按钮，`New owner` 位于 Owner section 标题行右侧。Alarm email notification 复用 `createToggleSwitch()`，查看态保留真实关闭交互的禁用 switch，编辑态切换 `aria-checked` 并标记表单已修改。图片与访客只有明确空态，不能伪造上传或邀请成功。
- Danger zone 仅在编辑态出现，横跨两列并位于全部资料模块下方。`validate(details)` 负责必填、有限非负数、邮箱和告警收件人依赖校验；错误写回 `aria-invalid`、行内错误和 `role="alert"` 汇总。完整字段、响应式和 API 就绪边界见 [SITE-DETAILS.md](./SITE-DETAILS.md)。
- 回归入口 `tests/verify-site-details.cjs`，覆盖直达 URL、共享卡表面、编辑状态、保存、会话内返回、校验、未保存拦截、深浅主题与 420px 无横向滚动。

### Plants Site details（当前）

- `src/pages/plants/site-details-v2.js` / `site-details-v2.css` 装配当前 `/plants/:id/site-v2`，可见页签与页面隐藏标题均为 `Site details`。旧 `/site` 只保留隐藏兼容路由。返回 `{element,destroy}`，与当前 Site details 会话数据互通。
- 编辑态 Country、Timezone、Price area、Currency、Installer company 与 Contact 全部使用 `createSelectControl({variant:"adaptive"})`，与 Inverter settings 共用同一组件状态和 30px Glass 浮层。`.site-v2-*` 类只处理左右对齐与网格位置，不得设置背景、边框、字体、圆角、阴影、箭头或局部焦点样式。
- Address 使用 Inverter settings `.isw-wifi-field`，Grid price 使用 `.isw-number + .isw-number-unit`。Plant name 复用共享自适应字段状态，并使用 44px 高、22px 半圆端、14px 左右内距与垂直居中。
- Site details Select 不传 `menuWidth`，独占共享菜单默认 `200px` 宽度、`align:"end"` 与 `30px` 右缘偏移。标题 textarea 在 hover / focus 时保持透明，焦点面和轮廓由外层 `.wd-edit-field--adaptive` 绘制。
- Site details 资料卡桌面使用 `.site-v2-grid` + 两个 `.site-v2-grid-column`：左列 Energy / Owner / Visitor，右列 Installer / Picture。列内和列间均 `gap:16px`，`.site-v2-grid-column>.site-v2-panel` 必须 `align-self:stretch`；不得让卡片自身的 `align-self:start` 在 flex 列里收缩宽度。`≤760px` 列容器 `display:contents`，单列视觉顺序为 Energy / Installer / Owner / Picture / Visitor。
- Plant picture 单图使用满宽 `.site-v2-picture-row`；多图使用 `.site-v2-picture-gallery.is-multiple` 的两个 `.site-v2-picture-masonry-column`，按两列实时高度把下一张图放入较短列。图片区最大高 `440px`，只有实际溢出时才使用 `createScrollFeedback({elastic:false,visibility:"hover"})`；轨道放进卡片现有右侧留白，不增加内容 padding、不压缩列宽。每张图是独立按钮并打开共享 `createImagePreview()`：透明全屏、`30px` 圆角、双层交叉淡入、Previous / Next、方向键、Escape 和图片外空白关闭；不显示标题栏、卡片底、序号或关闭按钮。删除按钮使用共享中性玻璃圆钮和约 `20px` 红色图标，hover / focus 或触屏环境揭示，危险确认后按 `picId` 删除。新增与删除成功只显示顶部 toast，页头只保留 Add picture。

#### 当前最终规则（2026-11-27）

- Hero 使用 `1px var(--wd-separator-nonopaque)` 浅描边，不用投影；下方资料卡仍无描边、无阴影。Hero 圆角只由 `border-radius + overflow:hidden` 裁切，禁止再叠加 `clip-path`。Hero 最小高约 `264px`，地图铺满 padding-box 内容区并继承 `26px` 圆角，不显示 Plant type / Normal 胶囊。
- `createMapboxStaticMap({location,showLocation:false})` 只请求一张 `dark-v11 / light-v11` 静态图，方括号 bbox、`720x440@2x`、zoom `13`。同一响应渲染清晰底层与 `blur(10px)` 上层，`28deg` 蒙版在 `42%–78%` 连续过渡，层外 overscan `10px`；道路文字通过 `setfilter=["boolean",false]` 与 `layer_id=road-label-simple` 隐藏。主题 map bank 共用 620ms 主题动效交叉淡变，首次入场只在同一文档播放一次。
- 定位层位于 Hero 约 `75% / 39%`，保留 `createStandardButton({iconOnly:true})` 的 36px 命中区。深色使用共享玻璃圆钮与两圈波纹，blur 14px / tint `.24`；浅色恢复 36px 共享玻璃圆盘（blur 18px / tint `rgba(238,238,238,.64)`）与 8px 纯蓝核心、呼吸、光晕、双波纹。浅色 `::after` 白点、hover 白高光与额外外描边/阴影继续隐藏。
- 地址直接落图，显示国家与完整地址；右侧 `24px`、底部 `28px`，无局部底色或遮罩。hover / focus 用共享 Glass Surface 只显示完整地址，点击复制并 toast `Address copied`。底图简化不得删除定位、地址浮窗或复制。
- Hero/Company/Contact 使用 `createInfoGroup()`，16px 语义图标在左，Labels/Secondary 加 `opacity:.78`。Plant picture 和账户命令菜单使用实心面状图标；禁止线条图标。
- Site details 当前编辑控件按共享字段分层：Select 使用 Adaptive Select；标题、地址、Grid price 与 Devices 表单使用 `.wd-edit-field.wd-edit-field--adaptive` 或 Inverter 既有复合字段类。标题外壳高 `44px`、圆角 `22px`、textarea 高 `42px` 且透明；视觉上左右各外扩 `15px`（`14px` 文本内距 + `1px` 边框），编辑文字与查看标题同 X、同顶部基线，切换编辑不得上浮或出现灰色底条。选项浮层继续使用 Glass Surface。
- 确认弹窗可保留独立居中按钮容器，但按钮必须直接消费共享 primary / `danger-solid` 的材质、白字、hover、disabled 与浅色浮起阴影；不得因容器不同而降级成无立体感的页面私有按钮。
- `Energy & tariff` 固定 `Timezone / Price area / Currency / Grid price`，44px 行高、20px 内距、卡内 Calendar 标题、无行前图标；查看/编辑态卡高与固定文字位置一致。Installer 与 Owner 联系方式统一 `13px/18px/400`、1px 竖线、点击复制和 toast，不使用 mailto/tel。
- Owner 账户分隔线通过行盒左右 `-20px` 全宽贯穿，内容仍保持 20px 内距，首行无线。Plant picture 空态行高 20px，并与 Visitor 卡等高。
- `Manage access` 的每个权限行按接口 `permission.icon → permitGroupName → displayStatus` 渲染。图标位于圆角行内部的文字左侧，使用 `18px` 固定盒、`object-fit:contain` 与 `10px` 图文间距；接口无图标时省略，不生成破图。图标为装饰内容，空 `alt`、`aria-hidden`；提交 payload 不夹带 `icon`。
- Mapbox Token 只由 `WATTDESK_MAPBOX_TOKEN` 注入 meta；localhost 的 `?mapboxToken=...` 读取后立即移除，正式域名不接受查询参数。Token 缺失或加载失败时只保留空白地图。
- `≤1000px` 保持全幅 Hero；`≤760px` 指标两列、资料卡单列；`≤520px` 指标与信息行单列、Hero 最小高 520px 并隐藏定位点。页面不得横向溢出。

#### 历史迭代记录

- 已废弃 Site details 2 的双 URL、双层全幅地图、弧形径向遮罩、未处理单图版本和 `navigation-*` 样式；也废弃 `75% / 34%` 定位坐标及线性账户菜单图标。历史细节只用于追溯，不得作为当前实现依据。

- 回归入口 `tests/verify-site-details-v2.cjs`，覆盖直达 URL、三页签、Hero 描边与无裁剪圆角、地图分区模糊、主题交叉淡变、首次入场与返回不重播、五卡布局、标题编辑 X/Y 基线、会话编辑、深浅定位、Token URL、窄屏页签滚动和 420px 无页面横向溢出。

### Service Ticket

- `.service-user-badge--poster` 使用 `color-mix(in srgb, var(--wd-accent-brown) 64%, var(--wd-gray-black) 36%)` 的深琥珀实底，禁止恢复亮黄底；`.service-user-badge--you` 使用 `--wd-accent-blue` 实底。两者文字固定 `#fff`，深浅主题都不继承 Labels 颜色，POSTER 白字对比度至少 `4.5:1`。`Caption2/Regular` 的 `10px / 12px` 行盒和 15px 胶囊高度保持不变。
- 共享头像缩写按直径统一：22–24px 为 `9px / 10px`，25–32px 为 `11px / 13px`，33px+ 为 14px。Service Ticket 列表卡片 24px 作者头像和 Properties 22px 作者头像都走 compact 档；不改变头像直径、共享描边、主题投影或 `0.5px` 光学下移，页面不再单独覆盖同一尺寸字号。
- 页面模块 `src/pages/service-ticket/index.js` / `service-ticket.css` / `data.js` 当前提供 `/service` 卡片列表、`/service/new` 新建编辑页与 `/service/:ticketId` 详情。Ongoing / Closed 混排为桌面 3–4 列轻量窄卡；工具栏最左是状态菜单，短竖线后是 All / Mentioned me / Created by me，搜索靠右。
- 标题行复用 `components/page-header.js` / `.css`；卡片、正文、评论和 Properties 使用普通 `Backgrounds` / `Labels` / `Separators` token，不挂玻璃。卡片左侧为等宽编号胶囊，右侧为状态；正文与元信息之间使用左右通开的 `Separators/Non-opaque` 细分隔线。已发布卡片默认无描边、无重投影且没有静态点阵，指针 hover 只通过 `components/pixel-card.js` 在内容下方绘制低透明度像素和光标微光，离开后淡出并清空 canvas；键盘 focus 只使用焦点环。搜索、标准按钮、状态菜单、更多菜单和提及菜单分别复用共享搜索、Button、Popover、`.wd-menu` 与 Glass Surface；`New ticket` 与 Plants `New plant` 共用 `createPageHeaderAction()` 的 28px 轻量文字动作，默认透明且无玻璃，hover / focus 才显示浅灰胶囊。网格右缘对齐该按钮，滚动轨道放在右侧空隙。
- `New ticket` 通过 `openRouteInNewTab("service",{params:{newTicket:true}})` 打开新工作区标签 `/service/new`，原列表标签保留；页面直接复用详情双栏与编辑骨架，标题自动聚焦。左列是标题、正文、附件与共享 Cancel / Publish 操作行，按钮右缘与正文列一致；右列显示与详情同构的 Properties 卡及 Status / Plant / Author / Created / Last activity / Replies。Plant 选择位于 Properties，点击后打开 288px 浮窗，复用 Plants 公司筛选二级浮窗的 `wd-filter-menu`、玻璃搜索、32px 行、选中标记和共享滚动反馈，支持按名称或 SN 搜索并在单选后回显。发布后向当前标签执行参数替换为稳定 `ticketId` 并渲染详情，取消则关闭新标签回到来源列表。已有工单编辑替换详情中的标题/正文位置，回复创建和编辑使用同一 `ReplyRow` 骨架。标题编辑器是单行语义的自动增高 `textarea`：短标题 `25px` 行盒，超过 `760px` 内容宽后自然换行并增高；Enter 不插入换行，粘贴换行归一为空格，展示标题复用同宽与同换行规则。Activity 顶部新回复编辑器不显示头像或姓名标题行，桌面空态高度约 100px，内距为 14px / 16px；它使用独立 `commentDraft` 并在 Ongoing 工单中始终展示，打开楼内回复或编辑回复时不得隐藏或丢失草稿，并与讨论列表保持至少 16px 间距。顶部评论框、一级回复卡和 Properties 统一使用 `wd-discussion-card`，并由 `geometry.js` 识别为 continuous、渲染为 `superellipse(1.2)` 的 `18px` 圆角；深色主题保留 1px `Separators/Non-opaque` 内描边和零位移双层阴影，浅色主题下三者统一为纯白背景并移除内描边和全部外侧投影。回复正文使用无四边框的 `contenteditable` 文本盒，随内容增高至 180px，SF Pro / `Subheadline/Regular` 固定为 15px / 400 / 20px / -0.23px；Enter 创建段落、Shift + Enter 创建段内换行，相邻段落额外 `6px` 上距。右下附件与发送均为共享 36px 玻璃圆钮，附件使用回形针，所有回复发送按钮统一使用 `home-assets/service-ticket/send-up.svg` 的 16px 向上箭头，发送在空内容时禁用、有正文或附件后切为主按钮，占位文字在 hover / focus-within 时转主文字色，并继承共享 `240 / 360ms` 颜色节奏。一级讨论卡内的回复编辑器改为 `28px` 当前用户头像加 `7px` 间距的透明内容列，与上方评论头像和正文共用同一条左缘；展示态与编辑态统一使用 `0px` 头像行到正文间距，楼中楼组间距为 `12px`、内部上下内距为 `10px`。回复入口与内联编辑器高度均为 `49px`，外距 `8px`、上下内距 `10px`，头像实际上下留白为 `11px / 10px`，右侧按钮相对整行绝对居中并渐显，只有内容换行才增高。本人回复原位编辑时，作者行固定 `36px`，正文与编辑器共用 `20px` 行盒的顶部和高度，卡片顶边、底缘与回复入口不得跳动；编辑态操作顺序为附件、Cancel、发送，Cancel 使用 36px 中性玻璃 X 圆钮、10px 图标盒，并立即恢复原回复。新建回复不显示 Cancel。POSTER / YOU 标签保留 `Caption2/Regular` 字族和字重，文字为 `10px / 12px` 行盒，胶囊高度保持 15px。真实 API 接入时仍保持 read / edit / create 的 DOM 与视觉位置不变。
- Service Ticket 回复输入改为 `contenteditable` 文本盒，保持无外框外观和自动增高；SF Pro / `Subheadline/Regular` 的 15px / 400 / 20px / -0.23px 为基础排版。按 Enter 创建独立段落，Shift + Enter 创建段内换行，段落额外 `6px` 上距并以 `\n\n` 序列化；发送后的回复正文同样渲染为段落，保证输入态与展示态段间距一致。
- `contenteditable` 的 paste 由输入组件拦截并只接受 `text/plain`；有 HTML 也不得插入其标签或样式。纯文本会重新分段为普通 `<div>` / `<br>` 节点并复用 6px 段间距，避免外部富文本污染回复样式。
- Service Ticket 在浅色主题内仅通过 `.service-board`、`.service-empty`、`.service-detail-content` 局部语义变量提升内容可读性：Secondary 为约 70% 主文字黑、Tertiary 为约 55% 主文字黑；正文、属性标签、时间、回复上下文和中性按钮达到 4.5:1 以上对比度。页头和工具栏的共享控件继续使用全局 token，尤其搜索框不得继承内容文字覆盖。楼内 `Reply to this thread…` 默认提示使用约 45% 主文字黑，hover / focus 回到主文字黑。
- 已发布详情 Properties 使用 `ticketNumberPill()` 作为列表第一项：`Ticket ID` 标签在上，票号胶囊在下；同时保留 `.service-card-number` 与修饰类 `.service-properties-number`。属性栏只覆盖 `20px` 高度和 `7px` 水平内距，编号字体、填充、圆角和扫光继续与列表卡片共用；新建草稿不显示占位编号。
- 列表和详情页头都由 `createPageHeader({breadcrumb})` 生成同一结构：列表为单级 `Service ticket`，详情为 `Service ticket > ticket id`，并共享 40px 页头高度。面包屑统一为 14px / 510，分隔使用顶栏 `asset-14.svg` 前进箭头，箭头颜色与父级一样使用 `Labels/Secondary`，并首帧引用 `masks/asset-14.svg` 不透明面具；列表 `gap:0`，父级右内距与当前项左内距均为 8px，箭头左右视觉间距必须对称。父级 hover / focus 显示 `Fills/Tertiary` 的两端半圆胶囊底，不显示下划线。工具栏范围按钮固定 36px 高，与 `All status` 一致；默认 `Fills/Tertiary`、选中 `Fills/Primary`，并使用 `.wd-press-scale`。正文不套卡片底，Properties 与一级回复卡背景一致且顶部与工单标题对齐，Author 行使用共享头像。桌面操作入口在标题行右端，使用 36px 中性玻璃圆钮和 18px `asset-70.svg` 三点图标，图标中心与圆钮中心重合，`aria-label` 保持 `Ticket actions`；右缘与主内容列一致。点击后的菜单不显示可见标题，由 `mountMenu({label:"Ticket actions"})` 保留语义名称并自动获得 `.wd-menu--no-heading` 的上下 `10px` 内距。评论区顺序固定为正文分割线、新回复编辑器、Activity 标题与排序、一级讨论卡列表；排序按钮显示向下箭头，复用 `asset-14.svg` 并旋转 90°，排序文字底部与 Activity 标题底部对齐，文字、箭头和 hover 背景的中心线必须一致，文字和箭头间距为 6px。回复只渲染一层楼中楼；一级回复各自形成更浅的讨论卡，二级回复收在同一卡内并用分隔线区分，每卡底部提供展开式回复入口。楼层不再显示专用 `Reply` 按钮；自己的回复仅在 hover / focus 时通过 `.wd-hover-reveal-host` / `.wd-hover-reveal` 渐显共享 36px 三点玻璃圆钮，透明度进入 `240ms`、离开 `360ms`，菜单只含 `Edit / Delete`，编辑原位执行，删除使用确认弹窗。默认 Oldest first，切换为 Newest first 时只改变一级讨论组顺序。
- Service Ticket 在测试数据源下已接入列表、详情、权限、电站 / 用户 / 公司候选、附件上传及工单 / 回复写入；stub 模式继续使用本地会话样例。任何已有内容的写后刷新都必须保留正文、讨论和滚动位置，后台读取完成后一次性替换，不能先清空或显示整页骨架。图片附件在当前页使用共享图片预览；PDF 与安全文本格式在新标签打开；Office、ZIP、HTML 与未知二进制下载。完整接口、附件分流和回归入口以 `design-preview/src/pages/service-ticket/README.md` 与 `tests/verify-service-ticket*.cjs` 为准。

### PixelCard 适配层

- `src/components/pixel-card.js` 将 React Bits PixelCard 的 Canvas 视觉转成项目原生 DOM / JS 组件，不引入 React。调用方只提供宿主和设计参数，内容仍由宿主自身布局并位于 canvas 上层。
- 当前参数为 `gap 5`、`pixelSize 1`、`speed 35`、`revealDuration 600`、`spotlight .72`、`glow .58`、`opacity .48`、`fade .35`，从指针位置展开；只支持当前已确认的方形像素与 hover 触发。深色使用白色点阵，浅色使用 `lightColors:["var(--wd-label-secondary)"]` 的深色 ink；两主题都可选独立 `lightGlowColor`，Service Ticket 的点阵与 glare 保持各自已确认颜色。亮度只提高点阵和局部微光，不增加静态点阵或整卡高亮。
- 默认不绘制 intro，canvas 在无 hover 时不可见。指针离开后绘制层淡出、最终清空并移除状态属性；`prefers-reduced-motion` 下关闭波动和展开过程。调用方通过 `colors / lightColors` 与 `glowColor / lightGlowColor` 分别声明双主题 palette；Service Ticket 的深色点阵为白色、浅色点阵为共享深色 ink，白色仅继续用于 glare 与编号扫光。
- 组件负责 canvas 生命周期、ResizeObserver、主题观察、指针事件和清理函数。页面重绘时必须调用清理函数，不能只移除 DOM 而留下监听器。

### FlipCard 交互适配层

- `src/components/flip-card.js` 将 React Bits FlipCard 的指针交互转成项目原生 DOM / JS 实现，不引入 React 或 motion 依赖。Service Ticket 需要点击打开工单，因此不复用 flip-on-click，而是保留点击语义并采用 tilt、glare、hoverScale、perspective、stiffness 与 damping。
- 当前参数为 `tiltMax 12`、`glareOpacity .22`、`hoverScale 1.03`、`perspective 1100`、`stiffness 170`、`damping 20`。深色主题 Glare 使用共享主文字色与 soft-light；浅色主题必须使用白色径向渐变与 `screen`。卡片默认无描边、无投影，hover 背景高亮和投影暂时关闭。`--wd-card-hover-shadow` 仅作为后续显式启用入口保留，当前调用方不得引用。指针进入时，编号胶囊用共享 `--wd-motion-sheen` / `--wd-ease-sheen` 播放一次斜向扫光；浅色主题扫光也必须为白色，只能播放一次，不循环、不改变文本或底色。列表滚动视口仍需为左侧和顶部预留缩放绘制空间，不能以内容线裁掉卡片圆角。
- 指针进入后按位置计算 X/Y 倾斜；按住横向或纵向拖动超过 `4px` 会继续加大有限倾斜并在释放时回弹，同时抑制随后 click，避免拖动误开工单。普通点击不抑制。
- 组件维护 pointer capture、rAF spring、media-query 变化、减少动态效果与完整清理函数。页面重绘时必须调用清理函数；不能只移除 DOM 留下列表监听器或残留 transform。

### 登录与注册页面

- `pages/auth/index.js` 是登录、找回密码、个人注册和专业注册的单一状态机；页面重绘只替换右侧表单内容，左侧品牌视觉、认证外壳、主题按钮和滚动反馈保持同一实例。
- `pages/auth/screens.js` 是认证 URL 与标题的唯一映射。新增步骤必须同时更新 `routes.js`、`server.js`、`scripts/build-site.cjs` 与 `tests/verify-auth.cjs`。
- 输入字段使用共享 `.wd-edit-field`；单选字段使用 `createSelectControl()`；按钮使用 `createStandardButton()` 并注册现有 Glass；弹层使用 `createModalDialog()`；表单内容滚动使用 `createScrollFeedback({elastic:false})`。
- 登录 / 找回密码采用中性背景的居中单列表单，桌面共享 `620px` 舞台、约 `360px` 内容列和 `472px` 最小舞台高度，不显示外层卡片边框或阴影；`--auth-content-shift:-104px` 统一负责居中后的上移，页面不得写局部偏移。注册页才显示左侧品牌插画。认证字段固定使用 `.wd-edit-field--adaptive`，Select 使用 `variant:"adaptive"`，按钮保持共享全圆端胶囊；`Preview environment` 标签不得恢复。`/login` 默认复用完整邮箱与密码表单、协议选择及提交动作，登录通过测试 API 成功后只保存 Token 并进入 Home；`/login/password` 使用同一渲染函数作为兼容直达页。两者只保留 `Sign in to WattDesk` 标题与表单，不显示说明段，`/forgot-password` 默认由一个渲染函数完整生成邮箱、验证码、新密码、确认密码与 `Back to sign in / Reset password`；`Get code` 使用共享 Primary Glass 紧凑按钮并位于 Email 输入框右侧，空邮箱或错误格式时禁用，合法后调用测试接口并只更新共享倒计时，不得切页，`/forgot-password/verify` 复用同一函数。邮箱字段在失焦时执行格式校验，新密码按线上规则至少 `6` 位并同时包含大小写字母和数字，确认密码必须一致。公司 ID 满六位后自动查询一次，成功直接进入下一步，失败只在该字段显示一条错误，并允许手动重试。找回密码不显示 kicker、说明段和 preview note。协议勾选使用共享 `selection/check-circle.svg` 圆形选择图标；`Agree` 同步勾选，`Disagree` 清除勾选。专项 `verify-auth.cjs` 覆盖定位、按钮启用/禁用/恢复、自动公司查询、测试 API payload、校验错误和所有认证控件状态。
- 注册页左侧由 `createHero()` 生成 `.auth-hero-card`：透明 Figma 插画只负责图形，标题和 WattDesk 强调词由页面 DOM 与 type token 生成；桌面最大宽 `500px`，右侧 `.auth-screen` 维持 `360px`。卡片不重复 logo，站点 logo 使用与登录页相同的 `.auth-topbar .auth-brand`；`auth-hero-image` 不得内嵌文字、按钮、logo 或背景渐变。注册完成态与其他步骤都使用同一分栏。移动端不渲染左卡，避免把桌面装饰压进表单。
- `.auth-account-type` 默认无描边，使用共享中性填充；选中态只能加深中性填充并显示共享圆形对勾，不得改回 Blue 或额外 focus 外框。`createWizardProgress()` 按设计稿生成人物、信息、账户图标与 `Superior Company / Your Company Info / Your Info` 标签；当前和前序步骤都使用主文字色，`.auth-wizard-progress::before` 按当前步骤把强调线设为 `1/3 / 2/3 / 全宽`，说明文案各步保留。三个专业注册步骤标题顶部基线一致；Company ID 和 Company info 可固定底部操作区，管理员资料步骤不使用内部字段滚动并允许按钮下移。管理员资料页 `Position + Telephone` 使用等宽两列。公司 ID 字段不再显示 `Use WATT01...` hint；Company info 不提供 Logo 上传。左卡桌面高度上限 `700px` 且上移 `32px`，标题 `22px / 30px`；浅色为中性灰渐变，深色切换深灰卡片和浅色文字。
- 认证页使用共享 logo、原始图标资源、`type.css` 命名文字样式与深浅主题 token。不得另建第二套按钮、输入框、选择器、复选框、图标或玻璃参数。
- 工作区快照只保留当前认证屏幕，不保存邮箱、密码、验证码或表单草稿。登录、验证码、重置密码、个人注册和组织注册只经 `services/repositories/auth.js` 调用受控测试 API；Token 可持久化，密码不可持久化。Terms of Use 和 Privacy Policy 使用真实法律文本，登录页 footer 与 Download APP 二维码复用原始资源。

## 工作区标签

```js
import {createWorkspaceTabs} from "/src/components/workspace-tabs.js";
const tabs=createWorkspaceTabs({container,addButton,createIcon});
tabs.captureState=()=>({route,home:homeSnapshot()});
tabs.restoreState=snapshot=>{showRoute(snapshot.route);restoreHome(snapshot.home)};
tabs.onStateChange=()=>scheduleWorkspacePersist();
tabs.onBeforeSelect=()=>hasUnsavedChanges()?false:true;
tabs.onBeforeClose=()=>hasUnsavedChanges()?false:true;
tabs.mountTab=tab=>glass.addSurface({host:tab,radius:18});
tabs.onUnmount=tab=>glass.removeSurface(tab);
tabs.add({id:"route-1",title:"Plants",kind:"route",route:"plants",snapshot:{route:"plants"}});
tabs.hydrate(savedTabs,savedActiveId);
tabs.update(tab,{route:"plants",title:"Plants",kind:"route",iconFile:"asset-6.svg"});
tabs.activate(tab);tabs.closeActive();
```

每个 tab 持有自己的 `snapshot`；激活新 tab 前会先 `captureCurrent()`。`onStateChange` 在增删、切换、更新和排序后通知页面层做防抖持久化；`hydrate()` 只在启动时批量恢复，跳过入场动画和逐标签页面选择。顶部标签图标由 `createRouteIcon()` 同时建立原色层与单色遮罩层；`icons.js` 的 `isNeutralIconFile()` 标记灰色中性素材，这些图标在选中/hover 时隐藏灰色原图并显示 `currentColor` 遮罩（深色纯白），彩色素材仍显示原色层。中性素材的遮罩引用 `home-assets/masks/` 不透明副本（`npm run sync:masks` 生成），避免原稿 0.7 透明度让白色高亮变灰。`layout()` 在 58–180px 内计算宽度，空间不足进入横向滚动；初始只有一个 Home 标签，不预置 Plants 占位，产品层已有 Home 时 Add 只激活该标签。新增/关闭、路由文字图标淡变、关闭 X 的颜色过渡读取共享 motion token，调用方不重复写时长。关闭中的 tab 临时解除 58px 最小宽度，确保槽位与间距一起收至零。压缩或溢出时，鼠标位于标签条内关闭任意标签，会冻结剩余标签的布局宽度与 `scrollLeft`；溢出时用尾部占位维持可滚动范围，使后一个 X 落在指针下，可原位连续关闭。指针离开标签条后移除占位并恢复布局；宽标签未压缩时保留标准关闭动画。新页面的侧栏和普通页内导航应调用 `update/activate`；Plants 列表行与自动建站 `?` 提示中的 `setup` 是已确认的新标签入口，调用 `workspace.openRouteInNewTab()`；自动建站电站的 tab 标题为 `?`。`openRoute()` / `openRouteInNewTab()` 需先按规范页面位置查找已有标签，命中时直接激活并显示轻量已有标签提示；带业务参数时同步更新筛选。无 Home 时由 Add 创建的临时 Home 在跳转到已有页面后关闭。同名不同页面需要由页面层提供 `Overview / Devices / Site details` 等可见上下文，长名称不得截掉页面后缀。Plants 列表为单例；同一电站的不同子页面或子系统不得因 `plantId` 相同而被合并。标签切换与关闭前必须调用当前 route view 的 `hasUnsavedChanges()`，有 dirty 时用共享 `Discard / Stay` 确认，`onBeforeSelect` / `onBeforeClose` 返回 false 时不得改变标签、内容或焦点。`Back to Plants` 调用 `workspace.returnToPlantsList()`：激活来源列表标签后关闭详情标签；来源已不存在时在当前详情标签内返回 Plants。

标签支持指针拖拽重排，并暴露 `tabs.move(tab,index)` 供程序化排序。拖动超过 `4px` 才进入手势，跨过邻居中心实时换位，邻居用共享 FLIP 节奏移动；释放后源标签吸附，活动标签和 URL 不因拖动改变。溢出时左右 `28px` 边缘触发自动滚动。键盘使用 `Ctrl/Cmd + Shift + ←/→`，结果通过 polite live region 公布。不要把这段状态复制到页面层，也不要为拖拽另写时长。

工作区会话快照使用 `sessionStorage` 的 `wattdesk.workspace.v1`：保存版本、有序 tabs、activeId、ID 计数器、`{route, params}` 和页面 snapshot。刷新时当前 URL 优先；恢复和持久化前按规范页面位置去重，保留第一个槽位，活动重复项的最新视图合并到保留项，删除项的活动 ID 映射到保留项。失效路由、不存在资源、内存中本地工单和 `/service/new` 未提交草稿不恢复。标签内 back/forward 栈与来源标签关系也不写存储；关闭浏览器标签页自动清空。
## 卡片、搜索、头像与折叠

```js
import {createCard} from "/src/components/cards.js";
import {createAvatar} from "/src/components/avatar.js";
const card=createCard({variant:"chart",radius:30,content:chartContent});
const avatar=createAvatar("CW",{size:36});
```

`createAvatar()` 始终将缩写放入 `.wd-avatar-label`，并用 `0.5px` 下移修正 SF Pro 字体基线的视觉上浮。宿主尺寸、圆形外观、1px 内描边、深浅主题阴影和调用方布局均不变化；页面不得另写头像文字位移。

卡片 variant 为 `panel` / `chart` / `status`，表示表面/状态契约，不强制大小卡片共用尺寸。`chart` 用 Vibrant 描边；`panel` 提供 `inset` 1px `Separators/Opaque` 内描边和主题轻投影；`status` 可配共享玻璃。右侧工作区只由 Home 外层 `#home-workspace-panel` 使用 `panel`，Plants、Service Ticket 和后续内容路由只负责内部布局，视图根节点必须透明且无 `box-shadow`，不能重复一层背景或投影。`prepareCard` 增强已有节点，不改原尺寸半径。

搜索输入放入已定位、有明确宽高的容器；工厂提供输入和命名字体，查询/结果由页面提供。侧栏搜索入口复用 `createSearchTrigger`。内联或全屏默认字段调用 `createSearchField({glass,placeholder,label})`，保持 `46px / 23px` 胶囊；内容页需要与侧栏 Quick search 同尺寸时传 `size:"compact"`，得到 `36px / 18px`、`0 14px` 与 `14/14 medium`，宽度仍由页面容器控制。两种尺寸共用结构、玻璃、图标与清空逻辑，不能自建另一套输入框。字段默认输出 `combobox` 语义供键盘结果面板使用；结果直接渲染在下方而非独立 listbox 时，调用方传 `role:"searchbox"`，不得伪造 combobox 语义。placeholder 在 hover / focus-within 与搜索图标同步使用 Labels/Primary，使用共享 hover 时长。

全屏搜索由 `components/search-surface.js` / `.css` 提供，入场和退场使用同一组共享 token，页面不另写时长。退场与入场方向相反：结果面板先向下离开，搜索框晚一个 `--wd-motion-search-stagger` 向下离开，背景遮罩最后才退。遮罩必须保留完整模糊直到内容走完，再用 `--wd-motion-search-veil-delay` + `--wd-motion-search-veil-out` 的长尾化开；不要让它和内容共用 `--wd-motion-search-out`。遮罩退场只能动画底色与 `backdrop-filter`，不能降低元素自身 `opacity`，否则 `backdrop-filter` 会提前丢失。调用方要等遮罩退场结束再卸载全屏搜索节点，避免背景突然变清晰。

折叠 heading 先设置 `aria-expanded="true"`、`aria-controls` 指向 content.id，再调用 `bindDisclosure`；原始实心图标挂 `.wd-disclosure-icon`，遮罩式箭头可挂 `.wd-disclosure-glyph`，两者复用同一 disclosure token。共享逻辑维护 hidden/inert、高度/margin/padding/透明度动画、动画期间的临时裁切及中途反向，不换图模拟旋转。带 padding 的内容不能另写只改 `height` 的局部动画，否则实际高度会被盒模型占位卡住；仅服务横向布局的 ResizeObserver 也不得响应折叠带来的高度变化。Fault 的大月份通过 `animateHeight:false` 使用轻量透明度 / 位移，并在内容节点使用 `content-visibility:auto`；展开与加载只替换当前月份内容，不重建整个月份列表。

## 长列表滚动反馈

```js
import {createScrollFeedback} from "/src/components/scroll-feedback.js";

const feedback=createScrollFeedback({
  host,
  viewport,
  content,
  railGutter:4,
  topInset:()=>viewport.offsetTop+header.offsetHeight,
  bottomInset:10
});
// 内容重排、列显隐或数据刷新后：feedback.sync()
// 页面销毁时：feedback.destroy()
```

`host` 是承载滚动视口的内容外壳，`viewport` 是实际 `overflow:auto/scroll` 的节点，`content` 是越界时参与平移的内容节点。组件自动创建轨道、滑块和上下回弹面，维护 `ResizeObserver`、滚动、滚轮、触摸与指针拖动；页面不再复制这些监听器或写局部动效时长。

顶部和底部内距由调用方给出：列表有固定表头时，`topInset` 应返回表头下沿相对宿主顶端的位置；底部默认应保留 `10px` 安全留白，避免轨道端点落在圆角裁切区。需要把轨道放进内容外侧的右侧空槽时，传 `railGutter:4`，组件会用 `10px` lane 加 `4px` 间隔自动得到 `right:-14px`；`railGutter:0` 表示 lane 紧贴宿主外缘。页面不得再用局部负 `right` 猜槽位。卡片内部的特殊内距仍可只在 `.wd-scroll-feedback` 上覆盖 `--wd-scroll-feedback-right`；`--wd-scroll-feedback-lane` / `--wd-scroll-feedback-thumb` 控制轨道与默认滑块宽度，回弹面的背景与圆角由 `--wd-scroll-pull-surface` / `--wd-scroll-pull-start-radius` / `--wd-scroll-pull-end-radius` 提供。回弹背景的共享默认值必须是 `transparent`：Plants 与 Service Ticket 列表露出 `wd-main-panel`，Company 筛选树露出 Glass Surface；只有确有独立表面的调用方才能显式覆盖，不能恢复 `Backgrounds/Tertiary` 默认实底。

`topInset` / `bottomInset` 是轨道几何，不是滚动内容的占位，也不应由它替代 host padding。圆角弹窗、抽屉或面板需要视口铺到内边界时，host 与 viewport 不应再保留同一份隐藏底边；滚动的最后一行由 content 自己的尾部 padding 留出，轨道安全区通过 `bottomInset` 单独设置。两者可以读取同一个局部 CSS 变量，但必须各自消费，避免“视口内距 + 内容尾距”形成双倍空白。回归应断言初始态无固定空带、滚到底最后一行与面板底边保持一次 inset、轨道与滑块不越过圆角边界，并覆盖窄屏横向尺寸。

滑块默认颜色取 `--wd-scroll-feedback-thumb-color`（Labels/Tertiary），hover / 拖动取 `--wd-scroll-feedback-thumb-hover-color`（Labels/Secondary）。位于内容可读性覆盖中的滚动区若需要与页面主滚动条一致，应显式把这两个变量映射到全局 `--wd-figma-labels-*`，不能另写背景色。

上下越界时，回弹面逐步展开，内容沿越界方向平移，滑块同步缩短并在松手后沿 `--wd-motion-pull-rebound` / `--wd-ease-spring` 恢复。所有可浏览的数据列表、浮层列表、选择器与 Tag 选择区默认启用这一共享行为；`elastic:false` 只留给固定高度编辑器或明确无需回弹的控件，不代表可以省略共享轨道。所有 viewport 上的 wheel 监听都必须为 passive，普通滚动和边界回弹都不能调用 `preventDefault()`；共享组件无论 `elastic:true / false` 都添加 `.wd-scroll-feedback-viewport`，以 `overscroll-behavior:contain` 防止滚动链。只有覆盖在视口上的视觉轨道可以按 `deltaMode` 归一化后消费滚轮并直接驱动 viewport。回弹期间滑块仍必须在每个 rAF 跟随最新 `scrollTop`，不得因 settling 状态暂停。弹性状态下反向滚动时立即清除 pull，当前滚轮继续由浏览器原生处理。默认 `wheelDeadZone:4` / `wheelPullRatio:.035` 保持既有粘滞感；Inverter settings 显式传 `wheelDeadZone:1.5` / `wheelPullRatio:.08`，第一格滚轮就产生约 `3–4px` 可见反馈。`Ctrl/Cmd + 滚轮` 属于缩放，不得被接管。`prefers-reduced-motion` 下直接复位，不保留位移动画。组件只替换滚动视觉与越界反馈，不负责列头、行 hover、排序、筛选或数据。

固定高度且无需回弹的多行输入传 `elastic:false`。Service Ticket 回复框由 `.service-reply-input-host` 包裹实际 `contenteditable` 视口，隐藏原生滚动条并显示共享 `10px` 轨道；滚轮在输入框内先滚动文本，到达上下边界后才把后续滚动交还页面，独立回复框和楼内编辑器共用这一实现。

页面级滚动区若存在条件内容、说明或底部避让层显隐，应启用 `preserveBottomOnShrink:true`。共享 `createBottomScrollGuard()` 会跟踪最终滚动高度，只在视口已经位于底部且内容真实变短时临时添加 `.wd-scroll-shrink-spacer`，再按 `--wd-motion-content-grow` / `--wd-ease-content-settle` 平滑回落到新底边。滚动跟随使用独立的标准 ease-in-out 曲线，不能复用快速起步的 content-grow 缓动；内容增长不会触发缓冲；连续缩短从当前滚动位置续接，用户滚轮 / 触控会立即接管。当前接入方为 Inverter settings、Plants 列表与详情、Plants Devices 设置区和 Service Ticket 列表 / 详情，页面不得复制这套逻辑。

## 空状态

```js
import {createEmptyState} from "/src/components/empty-state.js";
const empty=createEmptyState({iconFile:"asset-6.svg",label:"Coming soon"});
panel.append(empty.element);
empty.play();
```

所有暂未接入真实内容的页面复用该组件，不再各自写“空白页”或临时文案。图标保持当前路由的原始素材：彩色文件直接显示原图；`icons.js` 标记的中性文件使用 `home-assets/masks/` 不透明副本与 Labels/Tertiary 遮罩。组件在宿主内水平居中，图标与文字整体相对垂直中心上移 119px；图标为 64×64，文字为 18px / 510 / 24px 行高，间距 10px。进入时整组从下方 4px 淡入一次，减少动态效果直接显示。本身不创建圆角卡片，不拦截指针。路由变化时调用 `update()` 再 `play()`；有真实内容后移除占位节点，不能把它永远叠在内容上。

## 日期选择器

```js
import {createDatePicker,describeRange,presetRange} from "/src/components/date-picker.js";
const range=presetRange("Last 7 days",new Date());
const picker=createDatePicker({
  trigger,
  glass,
  registerPanel,
  close:()=>popover.close(),
  range,
  onApply:next=>setPeriodLabel(describeRange(next))
});
// 页面负责浮层开合与触发按钮文案；picker.getRange() 返回当前草稿
```

日期选择器持有草稿范围与日历状态，不发起数据查询；`onApply` 只把最终范围交给页面。选择预设只更新面板草稿，点击 `Apply` 后才更新主周期标签。预设固定为 `Today` / `Yesterday` / `Last 24 hours` / `Last 7 days` / `Last 30 days` / `This month` / `Custom range`；输入为 `Start date`、`End date`，动作为 `Cancel` / `Apply`。日期支持 `YYYY-MM-DD` 与 `YYYY/MM/DD HH:mm`，无效或结束早于开始时不提交。`describeRange()` 返回预设名称或 `Custom range`，用于同步周期胶囊；胶囊宽度必须按文字自动测量，不能写死。

输入区按固定格式渲染：`YYYY/MM/DD HH:mm` 的 `/`、空格、`:` 由控件绘制，不可输入也不随取值移动；五个分段各自只接受本段位数的数字，满位自动前进，退格回到上一段。粘贴整串时间会按分段长度拆分。`parseDateInput()` 仍兼容 `YYYY-MM-DD`，但界面只呈现固定格式。

校验失败时 `showInvalid()` 给对应 `.wd-date-field-control` 加 `wd-date-invalid`：`::after` 覆盖 1px `Accents/Red` 内描边与淡红外环（共享玻璃会清除原生 `box-shadow`，所以错误态必须走覆盖层），分段、分隔符与图标一并变红。原因行 `.wd-date-message > .wd-date-error` 位于输入区与第二条 `.wd-date-rule` 之间，不能放回 footer。分段 `focus` 不清除错误，只有重新输入产生合法范围时才 `clearInvalid()`；否则 Apply 或定位到分段都会把刚出现的红框立刻抹掉。

错误行存在生长期与回收期：`showInvalid()` 在显示 `status` 之前记录报错行与面板的起始高度，显示并量出 30px 行高和 460px 面板后，再写回起始高度交给 `growMessage({from,target,panelFrom,panelTarget})`。报错行高度/透明度与面板高度由同一条 `--wd-motion-panel` WAAPI 动画推进；`liftForGrowth()` 把避免压到触发按钮的位移并入同一条面板动画，结束后不再二次改 `top`。`collapseMessage()` 必须保留文案直到收起动画结束，再 `hidden=true` 并清空，避免先清空再收高。同一文案、同一字段已报错时不重播入场；`commitInputs()` 不再先 `clearInvalid()`。

`alignMonth()` 用 `Range` 量出第一个星期标题 “M” 的字形左边界并写入 `.wd-date-month` 的 `margin-left`，字体加载与 resize 后重算；标题绑定 `14/14 medium`。`enterMonth()` 只重建日期网格并做同方向滑动，月份标题交叉淡入淡出，左右按钮与星期行保持静止。

`closePanel()`（`foundations/motion.js`）对玻璃宿主不淡出自身 `opacity`，而是让 `_wdFade` 内容层、`.wd-glass-fill` 与 `.wd-glass-optics` 以同一时长（约 94% 的退出时长）一起淡出，随后整体移除。遮罩与内容不能分先后，否则会留下只有模糊底板的空壳。
浮层生命周期由共享控制器负责：外部点击、Esc、Apply / Cancel 以及页面路由变化都调用同一个 `close()`。侧栏导航、工作区标签切换和其他离开当前页面的入口必须在共享层关闭活动浮层，不能只依赖日期组件局部监听，也不能让弹窗跟随新路由留在页面上。可点击的浮层触发器必须调用 `toggle(anchor, open)`：同一触发器已拥有打开面板时只执行 `close()`，不再创建替代面板；第三次点击再打开。`registerPanel()` 负责把 `aria-expanded` 写成真实状态。


面板宽 462px、最低高 433px；视口不超过 520px 时改为纵向排列，宽度与高度分别限制在视口减 24px 内并允许滚动。面板、前后月按钮、日期输入和 `Cancel` 复用共享玻璃；`Apply` 使用共享 primary 实心 `Accents/Blue`（Figma `14736:5234`），关闭背景模糊与整面白色反射场，但保留深色外轮廓、共享白色 rim、inner / optical 高光与指针高光，不能做成偏白的浅蓝胶囊。日历左右键移动一天、上下键移动一周；前后月按钮使用真实 disabled。旧的 `Custom date range…` 单按钮入口已废弃，不得在页面另建替代弹层。


## 载入骨架

```js
import {mountSkeletons} from "/src/components/skeleton.js";
card.dataset.skeleton="chart"; // 或 links / status / text / table / service-card
const skeletons=mountSkeletons({root,delay:140});
// 真实内容就绪后统一结束；减少动态效果时传 instant=true
skeletons.settle();
await skeletons.allSettled();
```

只给真正等待数据的宿主加 `data-skeleton`，不要包住侧栏、顶栏、标签或已经可用的搜索/快捷入口。`mountSkeletons()` 自动生成 `wd-skeleton-layer`、维护 `waiting / pending / settled` 与 `aria-busy`/`inert`；`ResizeObserver` 按宿主当前像素尺寸重建条形，适配响应式宽度。组件不改变宿主的圆角、描边、玻璃与布局盒。

快速加载使用 `--wd-motion-skeleton-delay`（当前 `140ms`）防闪；区域在阈值内完成则不绘制。超时后单次扫光，扫光与淡出由 `foundations/motion.css` 统一控制，页面不写局部 transition。减少动态效果保留静态骨架但不扫光、不淡入；传入 `settle(true)` 或销毁时立即释放。图片/图表区域使用 `chart`，状态卡使用 `status`，链接列表使用 `links`，普通文本块使用 `text`，任务表格使用 `table`，Service Ticket 卡片使用 `service-card`，Organisation 详情与公司树分别使用 `organisation` / `organisation-tree`。复杂卡片必须建立与真实内容坐标一致的命名 profile，不能把通用 `text` 轮廓从宿主左上角直接覆盖上去；`service-card` 当前固定编号 `18/18`、状态右缘、标题 `58/73`、摘要 `83/102`、通栏分隔线 `133`、头像 `144` 与 Footer `150`。Organisation 的 Logo `12/100`、标题 `12/182`、元数据自 `273` 起、目录标题 `459`、首行头像 `528`，公司树按 34px 行高生成。

## 主题、浮层、图表与圆角

- 首帧加载 `theme-bootstrap.js` 读取偏好，后续只走共享 theme controller。键 `wattdesk-home-theme` 保留兼容旧偏好，后续页面共用。`apply(mode)` 只适配确有差异的图像/图表；CSS token 自动跟随。
- Popover controller 返回 `popover(anchor,trustedHTML,width)`、`toggle(anchor,open)`、`close(immediate)`、`toast(message,{centerWithin})`、`reposition()`、`destroy()`；提供 overlays 与 role=status 的 toast 宿主。`toggle()` 按当前 anchor 是否拥有已打开 panel 分流；支持 Esc、外部点击及焦点恢复，这是轻量浮层，不是完整模态焦点陷阱。存在打开浮层时，共享 Escape 监听必须关闭该浮层并调用 `preventDefault()` 消费本次按键；没有打开浮层时不得阻止默认行为。下层全屏、弹窗等 Escape 处理必须检查 `event.defaultPrevented`，避免关闭菜单时同时关闭下层页面。
- 锚定面板由 `registerPanel()` 实时跟随触发元素：打开、`scroll`（document 捕获阶段，覆盖嵌套滚动区）、`resize` 与 `visualViewport` 变化都重新测量。位置以 `offsetWidth` / `offsetHeight` 计算，避免开合 `scale()` 让翻转点漂移；触发元素一半以上滚出视口时关闭，不能贴在视口边缘。调用方不得缓存坐标或另写滚动监听；内联搜索结果与工作区标签 tooltip 沿用同一约定（tooltip 由 workspace-tabs.js 自管坐标，但必须使用相同的捕获阶段监听与 rAF 合并）。
- Motion controller 提供 `openPanel`、`closePanel`、`observeCharts(cards,scrollRoot)`。曲线挂 `.chart-mark`，柱形另挂 `.chart-bar`，观察点挂 `.chart-observation`；首次可见播放一次，减少动态效果时直接可见。
- 圆角使用共享 `superellipse(1.2)`，保留组件自己的半径。该值由用户在实际 30px 卡片上确认，并非 Figma Corner Smoothing 60% 的数值换算；Figma 会延长切线，CSS 指数始终限制在半径盒内，两者不能逐点精确匹配。原稿正圆/胶囊保持 round，玻璃各层继承宿主，不加 clip-path 裁掉投影。

新增组件核对默认、hover、focus、选中、禁用/加载（适用时）、双主题和减少动态效果。共享参数调整必须检查全部使用处。
