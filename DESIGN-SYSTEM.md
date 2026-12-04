# WattDesk 全站设计与交互规范

更新：2026-12-04。当前首页、Plants 列表、Plants Overview / Devices、Inverter settings、Site details、Service Ticket、Cell balance、Module balance、Device track 与 Your teams 沿用本规范；旧 `/site` 仅作为隐藏兼容路由存在。开发入口为根目录 `AGENTS.md`；本文件记录全站共享资源、状态、动效与验收。Inverter settings 的页面专属布局、字体角色、输入、Grid 门禁、保存作用域和防回归要求统一见 [页面契约](./docs/INVERTER-SETTINGS.md)，本文不再复制页面参数。

## 1. 当前设计依据

- Figma：[WattDesk-UI / Home-主画板](https://www.figma.com/design/7hGGOqflIMGWTYQMm9tce0/WattDesk-UI?node-id=14434-3261)。以该画板、当前母版状态和最新用户标注为准。
- 浅色依据：[Home-主画板 - 浅色模式](https://www.figma.com/design/7hGGOqflIMGWTYQMm9tce0/WattDesk-UI?node-id=14704-3871)。深浅画板分别核对，不能用反色、黑色滤镜或深色 RGB 近似映射代替真实变量绑定。
- 网页入口：`/home?glass=figma`；`/`、`/home.html` 会规范到 `/home`。基准尺寸 1920×1080；实际评审尺寸还包括 1545×1252。
- 当前技术：原生 HTML / CSS / JavaScript。沿用已有结构，避免为单个页面引入另一套样式与组件体系。
- 历史 glass / linear / workspace 原型已移除并备份，2026-09 业务规划在 `docs/history/`。它们的旧菜单、材质、字体和动效值不覆盖本规范，历史功能不代表已迁移。
- 后续页面复用通用 token 与控件状态。首页的 Figma 绝对坐标提取用于当前还原，不应作为所有页面的布局模板；新页面采用语义结构与适合内容的布局。

### 2026-12-01–03 日终归档索引

- `2026-12-03` Inverter settings 的最终页面细节统一以
  [页面契约](./docs/INVERTER-SETTINGS.md) 为准：CT Self-check 使用上下排列的
  内容自适应成功 / 失败卡和分页历史；Battery 删除 Protocol、增加逐簇
  `Battery Enabled` 折叠；standalone 强制 stub、关闭 X 仅保留交互不执行关闭。
  本文不重复这些页面专属尺寸与业务状态。
- `2026-12-03` 账户身份在 test/live 下采用真实用户缓存优先：有缓存同步显示最终
  身份，无缓存先隐藏，响应后一次显示；stub 始终使用演示账户。左下职位文字使用
  `80% Labels/Tertiary + 20% Labels/Secondary`，双箭头首帧使用 `currentColor`
  遮罩。共享头像必须幂等更新，同源复用、换图保留旧图、无旧图时中性圆形等待，
  只有失败才显示字母；禁止 `默认头像 → 真实头像 → 默认头像` 循环闪烁。
- `2026-12-03` 工作区标签按规范页面位置去重：Plants 与 Home 单例，临时 Home
  导航完成后关闭，同名不同页面显示页面上下文，命中已有标签只激活并给出轻量
  `Already open` 提示，dirty 标签切换或关闭统一使用 `Discard / Stay`。
- `2026-12-03` 最终状态：共享 Modal 背景只淡入 opacity，blur 与 tint 首帧固定；
  Device track 已替换 Coming soon；Module balance 与 Cell balance 使用同一任务中心
  骨架。Cell balance 的加载骨架保留 `4px` 标题间距，列表 / 详情 End 使用共享
  `danger-solid`，网络不可达仍显示 Retry；Battery 设备行可进入共享风格的多簇电芯
  任务创建 Modal。
- Battery 的 Module balance 创建弹窗必须使用共享分段控件保留 `Create plan` 与
  `Task history` 两个同弹窗视图，分段轨道与选项铺满弹窗内容宽度。历史任务固定按
  当前 Battery `productSn` 查询，并直接复用侧边栏 Module balance 任务中心的
  `.module-balance-content / section / group-header / task-row` 样式；弹窗内隐藏
  Plant 列，任务行由侧边栏六列收为 Mode / BMS SN / Balance time / Created /
  Ended 五列。Ongoing / Finished 分组，点击行在原地进入详情并提供 Back / End。
  详情打开时再次点击当前 `Task history` 必须返回任务列表；End 只对 `ACTIVE` 且具备
  `Module_balance_set` 的任务显示，写后同时刷新列表与详情。任务详情摘要左右各
  内收 `18px`，等于下方卡片倒角半径；Balanced modules 卡与内容区等宽、不再左右
  留白。历史列表最末内容直接贴到底部操作栏分割线，不保留底部空白带。共享滚动轨道放在内容右缘外的
  预留槽位，使用 `railGutter:4` 从 viewport 外缘再向右 `4px` 起绘制，不得覆盖
  摘要、表格、任务行或 Balanced modules 卡。详情请求返回前保持原任务列表挂载，
  不得先清空为空白或闪出独立 loading 面。
- Module balance 创建动作按钮文案固定为 `Start balancing`，顶部页签仍为
  `Create plan`。按钮只在至少选中一个模块后可点击；无选择、加载中、只读或提交中
  必须保持禁用。未选模块的校验文案若出现必须单行显示，不能被 `132px` Balance
  time 字段挤成多行。
- Cell balance 与 Module balance 顶部切换统一使用
  `.wd-segmented-control--dialog-tabs`：控件本体 `36px` 高、全宽等分、选项内距
  `12px`，上下 margin `10 / 14px`。两个弹窗尺寸固定同为 `760 × 680px`，不得各写
  一套高度、间距或对话框宽高。
- `2026-12-03` Wattsonic Technology 与 Your teams 已接入：前者直接展示当前登录
  公司且不显示公司树；后者默认只显示下级公司列表并排除当前公司根节点，点击后
  才显示详情。两页共用 Plant info 的 Mapbox Hero、玻璃定位点、成员 / 访客目录。
  `2026-12-04` 新增访客的 Plant access 列表使用与 Site details Owner 权限一致的
  18px 圆形勾选语义，不显示原生方形 checkbox；列表视口固定 `210px`，Loading、
  空态、错误与 Retry 都在同一视口内覆盖，异步电站列表返回时不得改变弹窗高度或
  出现一次性的布局跳卡。Team / Visitor 行不显示成员和访客创建时间；公司 Hero 的
  创建时间保留。
  成员新增、访客新增 / 编辑和账户资料编辑中的称谓选择统一使用 `Gender` 标签与
  `Choose gender` 可访问名称，不得继续显示误导性的 `Title`。
  Visitor 行没有 Plant access 时显示 `--`；存在电站时由 hover 或键盘 focus
  直接打开浮窗，不要求点击。浮窗隐藏 `Plant access` 标题，只显示可进入的电站行；
  指针移入浮窗时保持展开，离开后短暂延迟再关闭。
  公司 Logo 独占上方一行，名称与 Company ID 在其下；信息按
  Plants / Parent、Users / Website 排成前两行，第三行左侧显示 `Created on …`，
  右侧显示完整地址；地址使用统一 `16px` 图标和 Secondary 文本，点击可复制。
  Country 不再单独显示或叠加到地图上。列距 `24px`、行距 `12px`。Parent 有
  `parentId` 时进入对应公司详情。六项均使用左侧 `16px` 图标和右侧
  Secondary/Tertiary 单行内容，不直接使用纯黑信息值；Plants 必须复用侧栏
  `asset-6.svg` 几何，但通过中性遮罩渲染，不显示彩色。Company ID、Website、
  地址、邮箱和电话点击复制。桌面公司
  Logo 上留白为 `100px`，底部留白为 `80px`；Hero 与人员目录共用 `12px` 横向
  内距，Company ID 到信息组为 `40px`。Edit 与 Logo 顶部对齐，定位点与 Company ID
  垂直居中。公司编辑提供 `72px` 圆角矩形
  Logo 上传与缩写回退，上传区采用联系人资料弹窗同款居中纵向结构，不显示冗余
  `Company logo` 标签和格式说明，按钮位于预览下方，保存时提交 Logo URL。成员行
  不绘制行分隔线；折叠标题与
  成员行 hover 面使用同一整行宽度和 `10px` 圆角。人员列标题整行不渲染。成员姓名
  使用 14/510，展示正常大小写的性别称谓和完整姓名；ADMIN 与姓名同线，职称放在
  姓名下方且空值隐藏。`2026-12-04` 新版进一步改为无容器
  上下结构：顶部公司地图信息区不使用卡片背景、描边、圆角或投影，地图贴顶缘
  并向左、下、右融入页面；底部 Team / Visitor 合并为连续透明目录，只用细线、
  留白和行级 hover。标题折叠使用共享生长动画，不得恢复明显卡片壳或边缘通开的
  旧表面。内容列固定收窄为 `800px`，
  `/teams` 未选择公司时公司列表占满该列；首次选择后列表移动到工作区最左侧，
  宽屏使用 `clamp(272px, 18vw, 320px)` 的公司索引，右侧 `800px` 详情居中于索引之后
  的剩余空间。选中态关闭外层页面滚动，公司索引与详情各自滚动，画板和轨道延伸到
  工作区底部；索引列表越过搜索标题后使用 `24px` 顶部透明渐隐，详情滚动条固定在
  工作区最右侧。详情滚动视口保留 `24px` 阴影槽位，不得裁切搜索框或控件阴影。
  点击公司同时展开其直接下级，选中行使用左右全圆角；索引末尾不保留空带。空
  Visitor 目录只保留标题与数量副标题，不显示解释性空态句。
  公司间切换保留旧详情至新数据返回，并直接复用 Inverter settings 的
  `260ms` 内容透明度交叉淡变；左右两页必须同层覆盖，不得先纵向堆叠。窄屏上下布局中的
  人员行将身份、联系方式与 Plant access 分层排列，禁止联系方式压住姓名。
  `1359px` 以下上下布局，`760px` 以下人员行两列
  堆叠；不得另做页面私有地图或线上旧表格外观。
- 侧栏激活路由若位于默认折叠分组内，首次加载、深链接或刷新时必须自动展开该分组，
  使选中 tab 可见；没有折叠分组内激活路由时继续保持各分组默认折叠状态。
- 工作区标签按规范页面位置识别；产品设备轨按实际实例与 `subsystem` 定位。
- Plants 列表的 Company 列默认隐藏，刷新和 live 回包不得自动显示；只允许用户
  从 Columns 菜单临时开启。
- Energy trend 最终视觉以本文件 2026-12-01 条目和 [功能契约](./docs/ENERGY-TREND.md)
  为准：完整读数、Cell / Balance、固定 Fault 轨道、原地淡出全屏退出、
  `1px` 全幅不透明分隔线和 `7 / 8 / 14px` 图表节奏。
- Energy trend 的 Tag Add / Edit 使用共享窄版 `640px` 弹窗；Check code 在
  Inverter / Heater 设备行默认显示四位明文，不再显示圆点。
- Devices 排序成功后不得整页重建或立即用滞后列表响应回滚；松手动画结束前保持
  源卡绝对定位与占位符。拖动帧只写 `transform`，跨中线时才测布局；分割线由每张
  卡片常驻 pseudo 绘制，并以共享 `wd-edge-opacity` 做 `220ms` 透明度交接。
  常驻线必须用 `2px` 的 `border-top` 绘制并通过 mask 做两端渐隐，不能再用等高的
  背景层；在非整数 DPR 下由浏览器把 border 吸附为 2 个物理像素，避免不同行出现
  粗细差异，同时保持用户确认的可读厚度。
- Battery / Heater Statistics、设备排序 FLIP、宽浮窗自动外圆角偏移和图表采样
  均使用共享组件；不得在各页面复制局部版本。
- Fault & warning 从 Overview 卡打开 route-backed Modal，底层 Overview、范围页签
  和设备上下文保持不变；模态内容按 [Fault & warning 功能契约](./docs/FAULT-WARNING.md)
  执行，不得恢复独立整页、第三层面包屑或隐藏范围页签。
- Service tickets 同样从 Overview 打开 `1364×900` 的 route-backed Modal；无
  `ticketId` 时显示当前电站的 Service Ticket 卡片列表，卡片点击后在同一个弹窗
  内进入详情，`?ticketId=` 负责刷新恢复。整体直接复用 `/service` 的列表、详情、
  筛选、Button、Glass 和滚动组件，不为 Plants 再复制一套工单界面。
- Fault & warning 的 live 数据由 Ongoing、Closed 月份索引和按需月份详情三段组成；
  首次只渲染当前展开月份，加载和 Retry 使用真实状态，不得为了保留隐藏 DOM 而
  一次挂载全部历史记录。
- System log 从 Overview 卡打开 `1364×900` route-backed Modal，列表复用共享
  Select、搜索、Button 与滚动反馈；桌面使用连续只读日志行，窄屏改为卡片式堆叠。
  时间保持单行、隐藏 Source 列，分页居中并提供跳页与通开分隔线；手动日志详情
  和新增表单沿用共享讨论卡 / Adaptive 字段，不新增第二套页面外框。
- Overview 的 System log 卡不使用内部滚动：卡头压缩为 `20px`、正文间距 `6px`，
  日志行使用 `18px` 行高且不再保留行前空白，内容铺到卡片底边后以与 Fault 卡相同
  的 `26px` 渐隐蒙版裁切。`LIVE` 绿点使用 `1100ms` 单次透明度心跳，只让
  opacity 在 `0–1` 之间平滑变化，不缩放、不回弹；采用 content-settle 缓动，
  减少动态效果时静止。
- Overview 的 System log 卡固定采用黑色终端语境与浅色文字，填充复用 Current
  state 的 Solar / Generating `#3A3A3A`，并叠加 `blur(18px) saturate(1.12)`
  磨砂层，不随页面主题变白。阴影只保留内侧描边和高光，不能向下覆盖 Service
  tickets 卡。每条日志使用固定时间列和独立右侧内容列，时间位置不变，设备与消息
  只在右列换行；同一时间戳与同一设备合并，`•` 分段各占一行，Running / Warning /
  Fault / Manual 使用绿 / 橙 / 红 / 蓝状态标记。日志使用全站 SF Pro 通用字体。
  初次载入按字符逐字显现，并保持完整文本布局；实时查询只对新增记录播放写入效果。
  打字动画仅改变字符透明度，减少动态效果时直接显示全文。
- Overview 的 Service tickets 卡展示全部 Ongoing 工单并复用同一紧凑卡头；
  1–2 条按内容自适应高度，3 条以上参与剩余高度分配。工单行左右内距各 `16px`、
  行间 `2px`；hover / focus 灰面通栏且无圆角，`ONGOING` 始终保持橙色状态色。
  内容溢出时使用相同 `26px` 底部渐隐蒙版；空态文案在正文居中后上移 `6px`。
- 从已加载 Overview 打开 Fault & warning、System log 或 Service tickets 时，只创建
  路由弹层，不得重建底层 Overview 与图表。直接深链接仍可完整恢复页面；关闭弹层
  只移除 Modal，异步数据刷新不得阻塞首帧打开。
- 已知站点时区的 Fault 时间必须统一使用电站 IANA 时区：共享时间格式化器缓存
  按站点时区创建的 formatter，列表、详情、同日范围和月份 key 共用同一时区。
- 弹窗右侧和底部的关闭按钮对齐，以及左侧列表进入底部 Glass 高光的裁切，都属于
  Modal 内的页面专属内容布局；只有全局圆角、玻璃材质、滚动轨道和焦点管理复用
  共享层。
- Energy trend 读数值的指标名固定使用 `--plant-overview-ink-secondary` 次级灰
  `12px / 510`，以当前前端为准，不随折线颜色变化。

## 2. 共享文件与调整入口

| 内容 | 维护入口 | 页面或组件职责 |
|---|---|---|
| 主题、语义色、字体、字号、间距、圆角、动效节奏 | `design-preview/src/foundations/tokens.css` | 引用 token，不重复定义同义值 |
| 通用语义 DOM | `design-preview/src/foundations/dom.js` | `createTextElement()` 统一元素、文本和完整 type style 绑定；不写布局 |
| 组件级共享动效契约 | `design-preview/src/foundations/motion.css` | `shared.css` 自动加载；组件只声明默认与激活视觉值，不写局部 transition 时长 |
| 可见时间节点 | `design-preview/src/foundations/time.js` / `src/components/time-label.js` | 格式化函数只处理时间值；`formatTimestamp()` 最多显示 7 天相对时间后回退绝对时间，`formatRelativeTime()` 用于需要长期相对年龄的实体（当前为 Organisation Created），页面不得私写月份/年份换算；`createTimeLabel()` 统一 `<time datetime>`、绝对 `title` 和可见文案 |
| 滚动反馈 | `design-preview/src/components/scroll-feedback.js` / `.css` | 自定义滑块样式、hover / 拖动；需要回弹的列表传入滚动内容节点并启用默认弹性，固定滚动区显式用 `elastic:false`；颜色可用 `--wd-scroll-feedback-thumb-color` / `--wd-scroll-feedback-thumb-hover-color` 映射 |
| Figma 文字样式源与生成 token | `design-preview/design/figma/figma-type-source.json` / `src/foundations/type.css` | `npm run sync:type` 生成；`typography.js` 将节点或语义组件绑定至命名 style |
| 全局连续圆角与分隔线宽度 | `design-preview/src/foundations/geometry.css` / `geometry.js` | 保留半径、尺寸；普通圆角矩形平滑，原稿圆形和胶囊形保持 round |
| 标准头像 | `design-preview/src/components/avatar.js` / `.css` | 1px 同色内描边；深色中心扩散阴影，浅色无外投影；`createAvatar()` 按 22–24 / 25–32 / 33+ 三档设置缩写字号 |
| 玻璃填充、黑白轮廓、内阴影、反光、投影、hover 亮度 | `design-preview/src/components/glass-material.css` | 只决定尺寸、圆角与是否使用玻璃 |
| 材质挂载和鼠标微光 | `design-preview/src/components/glass-material.js` | 通过 `createGlassMaterial({surfaces})` 注册表面 |
| 浮层开合、图表首次可见载入 | `design-preview/src/foundations/motion.js` | 调用共享控制器，不复制动画 |
| 控件文字与图标的共享 hover / focus 状态 | `design-preview/src/components/control-states.css` / `control-states.js` | 保留原始字形，复用不透明状态遮罩 |
| 整卡 hover 填充 | `design-preview/src/foundations/motion.css` 的 `.wd-hover-fill` | 卡片宿主声明默认与 hover 背景，共享层统一提供 `240 / 360ms` 的非对称过渡；页面不写局部 transition |
| 非玻璃控件按压深度 | `design-preview/src/foundations/motion.css` 的 `.wd-press-scale` | 不挂玻璃材质但需要统一抬升/按压反馈的按钮；复用玻璃的 hover `1.025 / press 1.065` 参数与释放节奏 |
| Hover 像素纹理 | `design-preview/src/components/pixel-card.js` | React Bits PixelCard 的原生 JS / Canvas 适配层；只绘制在宿主内容下方，默认不可见，用于允许指针交互的普通卡片 |
| 指针倾斜与反光 | `design-preview/src/components/flip-card.js` | React Bits FlipCard 的原生 JS 交互适配层；提供指针倾斜、hover 抬升、光标反光与拖动回弹，不附加描边或投影 |
| 语义日期选择与周期范围 | `design-preview/src/components/date-picker.js` / `.css` | 预设、日历、起止日期与 Apply；面板 462px 宽、最低 433px 高，≤520px 视口切换纵向布局 |
| 标准按钮与弹窗操作栏 | `design-preview/src/components/button.css`、`controls.js` | `.wd-button--pill` 胶囊基础；`.wd-button--neutral` 中性玻璃、`.wd-button--primary` 实心蓝、`.wd-button--danger-solid` 实心红、`.wd-button--gray-solid` 选中态中性灰实底；`createStandardButton()` 统一 DOM，材质由共享层提供。`.wd-dialog-actions` 统一设置式弹窗底部布局、模糊分割线、按钮最小宽度和窄屏等分规则 |
| Balance 计划弹窗外壳 | `design-preview/src/components/modal-surface.css` | `.wd-balance-dialog` / `.wd-balance-dialog-content` 统一 Cell / Module balance 的 `760×680`、圆角弹窗底部内容内距、窄屏尺寸和响应式高度；业务内容仍由各页面拥有 |
| 串行异步队列 | `design-preview/src/foundations/serial-queue.js` | `createSerialQueue()` 统一写操作、写后刷新和连续请求的串行执行，避免各页面重复维护 `Promise` 尾链 |
| 图片预览 | `design-preview/src/components/image-preview.js` / `.css` | `createImagePreview({glass,title,images,startIndex})` 统一 Plant picture 与 Service Ticket 图片附件预览；透明全屏、双图层预加载交叉淡入、Previous / Next 圆形玻璃按钮、左右与上下方向键循环切换、Escape / 空白关闭和焦点恢复均由共享层提供。预览存续期间键盘监听由共享层在 document capture 阶段接管，缩略图仍保持焦点时也必须可切换；关闭时立即移除监听。调用方只传图片 DTO 与业务标题，不复制预览 DOM、尺寸和切换逻辑 |
| 范围切换 | `design-preview/src/components/scope-control.css` | `.wd-scope-button` 供 Plants 详情页签与 Service Ticket 范围筛选共用；36px 胶囊、4px 组内间距，未选中无描边实体填充，选中使用更强实体层级与共享内描边；hover `1.045`、press `1.09` |
| 分段切换 | `design-preview/src/components/segmented-control.js` / `.css` | `createSegmentedControl()` 统一生成玻璃轨道、`600ms` soft-spring 移动胶囊、键盘导航和尺寸观测；调用方只传选项、无障碍名称、现有 glass 与业务回调，不再传页面专属尺寸 class。消费页面重绘时必须保留并重新挂回同一控件 DOM |
| 开关 | `design-preview/src/components/toggle-switch.js` / `.css` | `createToggleSwitch()` 生成 42×24 真实 switch、共享玻璃轨道与滑块，状态用 `aria-checked`；滑块 `600ms` soft-spring、轨道颜色使用 `480ms` 可中断 WAAPI 插值。消费页面重绘时保留同一 switch DOM；同值同步不得取消动画，依赖内容立即更新 |
| 讨论卡表面 | `design-preview/src/components/cards.css` | `.wd-discussion-card`：Service Ticket 讨论卡与 Plants Operations 共用的 18px 连续曲率和零位移双层阴影；浅色主题统一为纯白无描边、无投影平面，内距由调用方声明 |
| 数据页头 | `design-preview/src/components/page-header.js` / `.css` | `createPageHeader({breadcrumb})` 与 `.wd-page-header` / `.wd-page-breadcrumb`；固定 40px 高，面包屑与右侧动作同轴垂直居中。页头文字动作使用 `createPageHeaderAction()` 的轻量变体。Home 以外的所有页面都必须复用该页头，包括 Plants 列表与详情、Service Ticket 与 Coming soon 路由 |
| 首页布局与本地交互装配 | `design-preview/src/pages/home/home.css` / `src/pages/home/index.js` | 页面语义、局部布局与状态 |
| Figma 测量、图标、Logo、字体 | `design-preview/home-assets/` | 使用原始资源并保留来源 |
| 原始玻璃参数存档 | `design-preview/design/figma/glass-source.json` | 用于溯源，不是第二套运行时参数 |
| 原始浅色玻璃与场景绑定 | `design-preview/design/figma/glass-light-source.json` / `home-light-source.json` | 保存浅色节点、变量绑定及原始混合效果 |
| Figma 双主题颜色源与生成 token | `design-preview/design/figma/figma-color-source.json` / `src/foundations/colors.css` | 62 个 Colors 变量含双模式及别名；用 `npm run sync:themes` 生成 |
| 提取场景的主题适配 | `design-preview/src/pages/home/scene-theme.js` / `src/pages/home/data/theme-map.json` | 使用真实浅色绑定与本地 SVG；切回深色逐项恢复原样式 |
| 全站主题切换 | `design-preview/src/foundations/theme-controller.js` / `theme-transition.css` | 同时淡变页面、SVG 与玻璃；不复制到每个控件 |
| 首页实现与边界说明 | `docs/PROJECT-STATUS.md` | 记录本页历史、验证与局限 |

新增变量先查既有 token；确实缺失时在共享文件命名并定义深浅主题值。修改共享值要检查全部消费方，避免逐页补丁或用大量 `!important` 掩盖状态冲突。

## 3. 主题、文字与素材

- 使用 Labels/Primary、Secondary、Tertiary、Fills、Separators 等语义 token。普通 Labels 与 Labels/Vibrant 不混用，SVG 已有透明度时避免再次乘上相同透明度。
- 图标默认使用实心面状符号：主体以填充轮廓一次成形，内部细节通过负形表达；除非用户明确要求，新增或返工的图标不得使用仅描边的线性风格。
- 圆形单选 / 多选对勾必须使用单一 `fill-rule="evenodd"` 路径完成“实心圆 + 透明对勾负形”，并设置 `shape-rendering="geometricPrecision"`。Settings、Select option 与 Battery option 使用该路径作为唯一 CSS mask 时，必须移除元素的 `border-radius`、边框和内阴影，避免圆角裁切与 mask 叠加造成双重抗锯齿。Initialization 侧栏的 16px 完成标记直接使用同一路径的内联 SVG、`currentColor` 填充和 `geometricPrecision`，不再经过 CSS mask；不得为追求锐度重画近似图形。
- 图表数据卡片轮廓使用 `--wd-separator-vibrant`，对应 Figma Separators/Vibrant：深色 `#1A1A1A`，浅色 `#E6E6E6`。
- 右侧工作区只有一个共享 `.wd-main-panel` 表面，由 Home 外层 `#home-workspace-panel` 持有。深色保留 `inset` 1px `Separators/Opaque` 内描边与 `0 0 4px rgba(0,0,0,1)`；浅色使用纯中性灰 `#F7F7F7`，不绘制内外描边，仅保留小幅向下偏移的轻阴影 `0 2px 3px rgba(0,0,0,.035) + 0 4px 9px -3px rgba(0,0,0,.05)`。该浅色比参考工具的 `#F9F9FA` 右区略深一档。Plants、Service Ticket 与所有内容路由必须透明并把背景、圆角轮廓和投影交给该外层，不得在页面视图上重复添加背景或 `box-shadow`。
- 字体使用已提供的 SF Pro 本地 WOFF2 与系统回退。字号、字重、行高沿用 Figma 样式，数字、单位和更新时间保持稳定对齐。
- 页面级大标题（含首页 `14445:3352`）使用 **semibold 590**，保留 34px 字号、41px 行高与 0.4px 字距；Figma 通用 `Large Title/Emphasized` 仍为 700，不得为统一页面标题反向修改通用 style。首页当前由 `home.css` 覆盖；数据页统一使用 `components/page-header.css` 的 `.wd-page-header` / `.wd-page-breadcrumb`，不再另建 `.wd-page-title`。
- 2026-10-16 文字核对：归档 36 个命名 style（含外部库 ID）及当前画板 101 个可见文字节点的绑定。使用 `data-type-style="14/14 medium"` 等完整样式，不按字号推测样式。Medium 为 SF Pro 原始可变字重 **510**，Emphasized 按 style 使用 **590 / 700**，不能一律替换成 500 / 600。`14/14 medium` 为 14px、AUTO 行高、-1% 字距；用于侧栏菜单、侧栏搜索、tab、日期周期及头像缩写。分类标题用 Caption1/Emphasized（12/590），账户姓名 Footnote/Emphasized（13/590），角色 Caption2/Regular（11/400）。提取场景保留真实混合文字分段，统一样式的旧分段不得覆盖新绑定的字重。更新源数据后运行 `npm run sync:type`；生成文件不手工修改。旧 `--wd-type-*` / `--wd-leading-*` 已移除，字体只使用 `type.css` 的命名 style；组件 fallback 使用明确像素值，不再保留旧字号别名。
- 侧栏文字在深浅主题使用同一套 `14px / 510`、字体、字号、字距和行高，仅颜色不同；深色下浅色文字因对比与抗锯齿显得更亮、更粗，不代表字重不同。不得为消除这种观感差异而修改主题级字重。
- Logo 与图标使用原始导出 SVG，不能用近似图标、Unicode 字符或重画路径代替；中性与彩色状态基于同一个原始字形。
- 正式运行使用已保存的本地资源，不依赖会过期的 Figma MCP 临时 URL。新增资源记录来源节点，参考 `design/figma/source-icons.json`。
- 深浅主题保持一致语义、层次和操作反馈，不通过整页反色实现。
- 全量 Figma 颜色使用 `--wd-figma-*`，由保存的变量 ID 和 Light / Dark 值生成。已有 `--wd-label-*`、`--wd-bg-*` 等为组件语义入口；新增组件直接引用主题 token，不硬编码深色 SVG 的填充。旧提取场景通过 `home-theme-map.json` 读取对应浅色节点的真实填充、描边、文字分段与阴影，避免根据 RGB 猜测语义。
- 浅色运行主题按 2026-10-30 明确反馈收敛为中性灰：画布 / 图表页底色为 `#EDEDED`，右侧主面板为略深于参考工具的 `#F7F7F7`，Home 的统计与业务数据卡独立使用纯白底；中性表面不使用带蓝通道的 `#F2F2F7`。网格和面板描边为中性 `#C6C6C6`，主文字黑色，次级文字 `rgba(60,60,60,.6)`。原始 Figma 双主题绑定仍保留在生成源中，运行 token 只覆盖中性色通道；植物橙、状态红、图表蓝等语义 Accent 不变，也不能对彩色素材加黑色滤镜。
- 灰色中性图标的原 SVG 带 `fill-opacity="0.7"`；直接作为遮罩会把主文字色削成浅灰。运行遮罩改用 `home-assets/masks/` 下同路径几何的不透明副本，由 `npm run sync:masks` 生成，禁止手改颜色或按截图猜值。
- 顶部标签图标高亮时只接受两种状态：原始彩色图标继续显示彩色；灰色中性图标（Cell balance、Module balance、Device track 等）改用当前主文字色的遮罩，深色下必须是纯白，不能直接显示灰色导出图。实现通过 `isNeutralIconFile()` 分流，不改素材、尺寸或颜色 token。
- 工作区标签默认只有一个 Home，不预置 Plants 占位；已有 Home 时点击 Add 只激活原 Home，没有 Home 才创建临时 Home。最大宽度 180px，最小 58px，在可用空间内自适应，空间不足才进入横向滚动。
- 新增工作区标签时，先按插入后的标签数量算出最终平均槽位，再让既有标签在首帧直接采用该槽位；新标签只从 0 展开到该槽位。入场期间由 `is-entering` / `is-resizing` 隔离宽度过渡，禁止既有标签再播放第二条 `flex-basis` / `width` 动画，也禁止新标签先按旧平均宽度出现一帧。回归以 `getComputedStyle(...).width` 验证布局槽位，不能用包含玻璃按压缩放的 `getBoundingClientRect()` 代替。
- 工作区标签在压缩或横向溢出时，鼠标停留于标签条内关闭任意标签，剩余标签保持当前宽度、位置与 `scrollLeft`；后一个标签的关闭 X 移入空出的位置，支持在原位连续关闭。鼠标离开标签条后才按可用空间恢复自适应宽度。溢出期间用隐藏的尾部占位维持滚动范围，避免删除节点夹紧滚动位置；宽标签未压缩时保留标准关闭动画。
- 顶部标签总宽度已占满可用空间时，Add 按钮固定在标签条最右侧；新标签从 0 展开不得带动 Add 左移。占满时标签列表填满剩余宽度（`is-slot-filled`），未占满时仍按内容自然增长。验收用真实指针逐帧核对 Add 的位置，不允许只检查静态布局或 `flex` 值。
- 工作区标签支持按住拖拽改序：水平移动超过 `4px` 后进入拖动，跨过相邻标签中心即实时换位，邻居使用共享 `--wd-motion-tab-out`（`220ms`）与 `--wd-ease-tab-in` 做 FLIP；释放后源标签平滑吸附，不得误触发标签切换或关闭。拖动中活动标签、页面内容和 URL 保持不变；焦点始终随活动标签，不会落到未被激活的拖动标签。触屏仅接管水平手势；溢出时靠近标签条左右边缘自动横向滚动。键盘可用 `Ctrl/Cmd + Shift + ←/→` 等价换位，并通过 polite live region 报出新的位置。
- 工作区标签采用会话级持久化：`wattdesk.workspace.v1` 在 `sessionStorage` 保存版本、有序标签、活动 ID、`{route, params}` 和页面快照；普通刷新与同标签同源导航恢复，关闭浏览器标签页后清空。启动时当前 URL 优先；标签唯一性按 `pathForRoute()` 的规范页面位置判断，重复项保留第一个标签并合并活动重复项的最新视图，活动 ID 映射到保留项。Plants 列表始终只有一个标签；同一电站的 Overview、Devices、Site details、不同子系统属于不同页面，可分别保留。`Add` 在已有 Home 时激活原 Home，没有 Home 时才临时创建；临时 Home 导航到已有目标后关闭。同名不同页面在标签标题追加可见页面上下文，并优先保留上下文而非从尾部截断。切换或关闭存在未保存修改的 tab 时必须显示统一 `Discard / Stay` 确认。未知路由或不存在的资源剔除。前进/后退栈、来源标签关系和未提交草稿不持久化。
- live 电站 / 工单的标题可能晚于工作区快照恢复。此时必须保留快照中的稳定标签 ID、标题和顺序，后台再原位刷新名称；不能因为 `resolve*Title()` 暂时为空就剔除标签，更不能随后把当前 URL 重建成新的 `route-N`。只有已持久化标题也缺失，或明确记录为资源不存在时才剔除。
- hover / focus 的中性图标必须实际显示为主文字色，深色下为纯白。原始 SVG 的标签透明度只用于默认状态；共享状态遮罩去除该透明度，不能只设置 CSS 颜色却仍显示半透明灰。保留原始路径与原始素材，彩色图标继续显示原色。
- 命令型菜单中的危险操作统一使用 `.wd-menu-row.is-danger`：图标和文字默认及 hover / focus 都是 `Accents/Red`，hover / focus 背景为红色 `11%` 透明层；不得在单个页面复制红色菜单样式。

### 时间显示

- 全站时间展示统一使用 `design-preview/src/foundations/time.js`；页面不得各自维护 `relativeTime` / `absoluteTime`。数据排序继续使用原始时间值，展示格式化不能反向影响排序。
- 相对时间窗口为 `7 天`：`0–9 秒` 显示 `Just now`；`10–59 秒` 显示 `N second(s) ago`；`1–59 分钟` 显示 `N minute(s) ago`；`1–23 小时` 显示 `N hour(s) ago`；`1–6 天` 显示 `N day(s) ago`。达到 `7 天` 后显示本地时间 `YYYY/MM/DD HH:mm`。
- 使用向下取整保证文字不会夸大经过时间；未来时间按 `Just now` 处理。单词按 `1 second / 2 seconds` 规则变化。所有相对时间和绝对时间节点都保留完整绝对时间到 `title`，并使用标准 `<time datetime>` 值。
- 工程日志、终端事件等必须让用户直接读取发生时刻时，使用共享 `formatClockTime()` 或 `createTimeLabel(..., {clock:true})` 显示 `HH:mm:ss`；不得在页面内另写补零或时区格式化。`title` 与 `datetime` 仍保留完整时间戳。调用方已知站点 / 业务时区时必须向共享函数传 `timeZone`；Fault & warning 的列表、详情、同日判断和月份 key 一律使用电站时区，而不是浏览器本地时区。
- 上述时区规则适用于所有绑定电站的数据展示：Overview System log、Energy trend、
  Site details、嵌入式 Service Ticket、设备固件日期和 Plants 列表绝对时间都必须传入电站 IANA 时区。
  共享 formatter 按 `timeZone` 缓存；只有不绑定具体电站的用户 / 系统事件才使用
  用户本地时区。

- 数据页写操作成功后的详情刷新必须是静默刷新：编辑、回复、编辑/删除回复、关闭/重开等操作在当前详情仍可用时保留原内容与滚动位置，后台重新读取完成后再一次性替换；不得先清空正文、切到整页骨架或显示全屏 Loading。只有首次进入、直接深链接或首次创建后的详情可以使用加载骨架。
- 详情页使用本地缓存首屏时，后台校验不得替换当前已挂载的 Overview。Energy trend 与 Statistics 没有结构变化时只能原位更新数据；只有 Plant 身份、名称或设备结构变化才允许重建 Overview，避免同一图表先出现、消失、再出现。

## 4. 统一玻璃材质

### 分层

所有玻璃复用同一组件，保留两个独立物理层：

1. `.wd-glass-fill` 对应 **Fill + Shadow**：中性底色、背景模糊、暗色外轮廓与轻投影。
2. `.wd-glass-optics` 对应 **Glass Effect**：上缘暗带、下缘回光、窄白色内亮边，内部挂载共享状态层与微光层。

材质在文字与图标下面，内容保持锐利。黑色外轮廓与白色内亮边分开，厚度集中在边缘；避免大面积白渐变、整圈亮描边、强烈眩光和过重投影。Figma 原生 GLASS 由网页近似实现，必须对照真实浏览器画面校准，不能只比较参数。

当前首页的玻璃表面共用同一材质：历史/前进/后退、Workspace tab、工具栏整组、侧栏搜索和主搜索、四张状态卡、周期选择、刷新及通知。实际表面数量随打开的 tab 变化，验收按当前 DOM 核对，不把“15”当作静态数量。图表卡片仍为普通数据表面；不要将全站统一理解为所有容器玻璃化。

### 参数与状态

- 正式方向使用 `figma`；弃用 `liquid` 对比只在外部备份，运行代码不保留组件级材质分叉。光学参数统一位于 `glass-material.css` 的 `--wd-glass-*`。
- 深色设计稿底色为 17% 中性灰、背景模糊 6px、投影 4%；已确认的上缘暗带 `.215` 不变。2026-10-22 按实拍收敛白光：普通玻璃白内沿顶/底为 `.145/.118`、内阴影高光 `.085/.12`；**Glass Surface** 白内沿顶/底为 `.15/.118`。上下反光带的长度与外层黑轮廓不变，只降低白色强度，避免边缘读成白线。
- 浅色以黑 25%、白 25%、`#444` 60% Linear Dodge、`#F8F8F8` 20% Luminosity 为来源，运行时中性底为 `rgba(238,238,238,.74)`；独立高光层暗带 `.05`。浅色调整不能回写深色。
- 2026-10-16 浅色收敛：居中柔和反射和低对比上下渐变，移除对角冷蓝/灰紫色块与有色侧亮边；2026-10-21 进一步提升可见度：白内沿 `1 / .65px`、内高光 `.92/.62`，投影 `.04`、y=10px、blur=22px，叠加 `.004`、y=2px、blur=4px、spread=-1px 的短阴影。2026-10-22 底缘厚度保持 `14px`，但不再使用 `4px` 纯白台面，改为从 `.78` 起连续衰减，保留上下厚度同时降低纯白占比。
- 2026-10-22 浅色外轮廓最终定稿：保留上下细黑灰线与左右略深的纵向渐变，不再是均匀灰框。普通玻璃上下 `rgba(0,0,0,.09)` / 有效宽度约 `.85px`，左右 `rgba(0,0,0,.38)` / 有效宽度约 `1.1px`；hover 只小幅增至上下 `.11`、左右 `.42`，不能跳回浅色。深色外轮廓 `.95` 与面板 `.72` 均不变。该边界来自 `.wd-glass-fill` 的侧缘与上下单边阴影，不是边框或焦点环。

| 项目 | 深色 | 浅色 |
|---|---|---|
| 指针附近轮廓 | 白 `.72` | 普通表面近黑 `.42`；圆钮近黑 `.72` |
| 轮廓宽度 | `1px` | `0.5px` |
| 轮廓定位 | `inset:0` | `inset:-0.5px`，贴齐真实外轮廓、覆盖亮缝 |
| 内部跟随光斑 | `.07` | `.58` |
| 局部半径 | `44px` | `44px` |
| 投影 / 外轮廓 | 保持确认值 | 投影 `.075→.085`；上下 `.09`、左右 `.38`（纵向渐变），hover `.11/.42`，左右略深但不形成黑框 |
| 圆钮上下沿高光 | `.30/.38` | 同层级独立值，避免小尺寸白块 |

- hover 只提亮指针附近的一段边缘；内部不整片变白，整圈轮廓不一起增亮。浅色轮廓外扩半像素是为了贴边，不向内占用表面。选中 tab 使用同一反光场由 `.08` 淡变到 `1`，不瞬间换渐变。
- 正圆玻璃控件：宿主为正方形且半径达到短边一半时，共享材质自动加 `.wd-glass--disc`；调用方不手写、不改半径、不写独立光晕。键盘 focus 与 hover 共用边缘光。

### 浮层玻璃（Glass Surface）

- 名称：**Glass Surface**（浮层玻璃材质）。来源分支 `.wd-glass--surface`；宿主同时加 `.wd-glass-popup` 表示“整面板不缩放”，与 `.wd-glass-chrome` 不是同一语义。
- 默认范围：所有菜单、popover、tooltip、toast 和图表数据浮签等**浮层一律默认使用 Glass Surface**；已有浮层和将来新增浮层都按此执行。图表卡片、状态卡等常驻数据容器仍是普通表面，不因本条自动玻璃化。
- toast 是全局顶部短反馈：固定在视口顶部，但数据页纵向位置必须读取当前可见 `.wd-page-breadcrumb-current` 的真实 rect，再按 toast 实际高度计算居中 `top`；隐藏的旧页面标题不参与测量。CSS `top:70px` 只作为没有页面面包屑时的回落，不能假定所有页头仍固定为该高度。页面级提示默认以视口中心 `left:50%` 并由 `translateX(-50%)` 校正；只有真正限定在局部内容区的提示才传 `{centerWithin}`，按目标容器的实时几何中心定位。Inverter settings 的保存、恢复和校验 toast 属于页面级反馈，必须使用视口中心，并和其他页面共享完全相同的材质、尺寸和动画。上下内距固定 `8px`、左右 `18px`；不得逐页覆盖。
- toast 的 Glass Surface 必须在控制器创建时预挂载，隐藏态也不能等到首次调用后才生成材质。入场时 Glass 宿主保持 `opacity:1`，只让内部文字淡入并让整个 toast 从 `translateY(-4px)` 下落入位；退场必须保证文字和玻璃同时消失：宿主连同文字从 `opacity:1` 同步淡到 `0`，整体上浮到 `-4px`，不能先淡文字再由玻璃单独收尾。入场使用 `--wd-motion-panel` / `--wd-ease-panel`，退场使用 `--wd-motion-panel-exit` / `--wd-ease-hover-out`，结束后才隐藏。连续提示从当前位移和透明度续接，减少动态效果时立即显示和移除。禁止单独对 `.wd-glass-fill` 的 opacity / backdrop-filter 做过渡。
- 复用方式：直接用共享 `createPopoverController({overlays,toastElement,motion,glass})`。`popover()` / `registerPanel()` 会自动加 `.wd-glass--surface wd-glass-popup` 并以 `radius:18,interactive:false` 挂载，调用方不要再手写材质。自定义面板需自行加类并调用 `glass.addSurface()`；内容放在同级容器，禁止自己写 `blur`、底色或 `box-shadow`。
- 浮层圆角按尺度分三档，统一取 token：紧凑提示 / 数据浮签 / tooltip 用 `--wd-radius-compact`（12px），通用 popover / 图表菜单用 `--wd-radius-medium`（18px），标准浮层菜单与日期、搜索、历史等大面板用 `--wd-radius-large`（30px）。圆角只由宿主声明，玻璃各层继承；不按单个内容再发明半径，也不为“看起来更大”随意加值。图表数据浮签按此规则从原稿的 8px 提到 12px。
- 已自带 `.wd-glass` 的弹窗（日期、历史、搜索）由控制器自动跳过，不能重复挂载第二层材质或第二个 `ResizeObserver`。tooltip、toast 与图表数据浮签属于只读表面，必须传 `interactive:false`，保留材质和指针光晕但不响应 hover / 按下缩放；它们的文案要放在独立 span 中，不能用 `textContent` 覆盖宿主，否则会删掉材质子层。
- 需要实际背景模糊的 Glass Surface 如果也带 `.wd-glass`，必须以匹配或更高特异性覆盖 `isolation:auto`；共享 `.wd-glass` 的默认 `isolate` 仍会保留 `backdrop-filter` 计算值，却阻断真实背景采样。不得通过动画 `backdrop-filter` 制造入场感：可见时材质与模糊直接到终态，内容可使用共享 stagger 延后，退场时内容先退、材质后收。hover tooltip 由目标 hover / leave 控制显隐，绝对覆盖且不占布局高度；点击不应让它持久停留。
- 信息型 hover / focus tooltip 默认由共享 `bindHoverPanel()` 挂载，并围绕触发图标居中对齐；面板中心与触发图标中心误差不超过 `1px`。不得由页面自行向右偏移或越过所属卡片内容边界。
- 结构仍是 **Fill + Shadow 底层 + Glass Effect 高光层**：`.wd-glass-fill` 负责底色、背景模糊、暗外轮廓与投影；`.wd-glass-optics` 负责内亮边、hover 状态层和指针微光。内容不穿过 filter。
- 深色：`blur 18px`、`saturate 1.20`、底色 `rgba(28,28,30,.30)`；浅色：`blur 9px`、`saturate 1.45`、底色 `rgba(234,234,234,.44)`。浮层必须能透出背后页面，不能读成实心卡片；浅色尤其不能靠加高不透明度换取“干净”。浅色模糊压到 `9px` 是为了保留背后卡片的边缘与色块，模糊越大越读成均匀白膜。
- 浅色浮层整圈外轮廓从 `.27/.33` 收到 `.16/.20`（外圈 / 侧缘）；普通玻璃以上下 `.09`、左右 `.38` 的纵向渐变独立表达卡片厚度，浮层不套用这组侧缘值。全屏搜索结果面板是唯一搜索专用例外：使用 `--wd-search-outline .08 / --wd-search-outline-side .10`，避免在整页霜化背景上读成黑框。指针深色弧与水洗参数不变。深色浮层 `.72` 外轮廓保持不变。
- 2026-10-22 深色浮层厚度：移除整面斜向反光，改为顶部约 `9px`、底部约 `14px` 的独立白色厚度带；白内沿 `.15/.118`、带宽 `.68px`。浅色浮层同样改为顶部约 `9px`、底部约 `15px` 的白色厚度带，白内沿 `.94/.80`、带宽 `.72px`；浅色外轮廓、投影和指针深色弧保持已确认值。
- `2026-11-10` 浮层指针白光收敛：深色内部光斑 `.035`、指针边缘 `.38`、半径 `140px / 90px`；浅色内部白光 `.42`、指针边缘为**深色弧** `black .25`、半径 `120px / 90px`。Glass Surface hover 状态层渐变同步降为深色 `.035 / .008 / .020`、浅色 `.18 / .045 / .12`。只亮指针附近一段，不整圈发白；浅色仍用深色弧 + 轻微内部白光形成“光斑”，不是整圈白描边。透明度进入 `240ms cubic-bezier(.16,1,.3,1)`、离开 `360ms cubic-bezier(.3,0,.2,1)`，不新增局部动画参数。
- 浅色弹窗不再另设 `tint/blur` 覆盖；所有浮层共用上面这一组 token，避免只有弹窗再次变实。浅色普通玻璃同步为 `tint rgba(238,238,238,.74)`、白内沿 `1 / .65px`、内亮边 `.92/.62`、指针边缘黑色 `.42`，与浮层形成“浅底 + 深弧 + 白内沿”的同一套语言。
- 嵌套玻璃只由最内层响应指针：弹窗内的输入框、Cancel/Apply、月份圆钮各自拥有 `data-glass-pointer` 与光斑，外层浮层不抢状态。该规则在共享 `glass-material.js` 中按 `event.target.closest('.wd-glass')` 判定，新组件自动继承，不写局部例外。
- 共享材质只提供零优先级的定位默认值 `:where(.wd-glass){position:relative}`，用于让材质层有包含块；不得用普通类选择器声明 `position` 覆盖页面节点的 `absolute` 或顶栏按钮的绝对定位。首页节点、侧栏圆钮和浮层各自拥有定位，材质层不得改变布局。
- 微光只跟随当前鼠标所在的一个表面，每帧最多更新一次；没有持续空转循环，不倾斜或移动控件。移出、滚动与窗口失焦后淡出；触屏和减少动态效果关闭跟随。嵌套时以最内层玻璃为准，避免外层浮层吞掉控件自己的光。
- 浮层退出统一由共享生命周期处理：点击外部、Apply / Cancel、按 Esc、切换侧栏路由、切换工作区标签或离开当前页面时，宿主内容、`.wd-glass-fill` 与 `.wd-glass-optics` 必须沿同一时间轴淡出后再整体移除，不能先隐藏内容、后收底板，也不能让浮层跨页残留。新浮层接入共享控制器即可继承，不逐组件补退出逻辑。
- 自定义内容浮层即使不使用 `mountMenu()`，也必须将内容根节点登记为 `panel._wdFade`；通知中心等列表型浮层的内容、fill 与 optics 必须同步淡出，禁止背景先消失而正文继续覆盖页面。
- 页面级 `#overlays` 必须高于活动 Modal：当前 Modal 使用 `z-index:1200`，共享锚定浮层使用 `1300`，toast 使用 `1310`。弹窗内部的 Select 等控件挂载到 `#overlays` 后必须真实显示在弹窗之上，不能出现“点击后状态更新但选项被 Modal 遮住”的假失效。
- 通知浮窗使用约 380px 的共享 Glass Surface、500px 列表视口并固定在铃铛上方，固定高度避免异步列表增长后覆盖触发按钮。铃铛蓝色未读角标内的数字在默认、hover、focus 和展开状态都必须保持白色，不能被共享 `.wd-control-label` 的主文字色覆盖成黑色。顶部 `Mark all as read` 使用共享中性玻璃按钮；其下分段控件铺满浮窗内容宽度，采用 `64px + 1fr + 1fr` 列宽：`All` 保持紧凑，`Service ticket` 与 `Firmware update` 平分剩余空间，避免长标签拥挤。列表行使用 32px 头像或升级结果图标、8px 未读点、标题与摘要最多两行、类型和共享时间标签。未读行保持完整对比度；已读行整体透明度为 `.68`，hover / keyboard focus 回升到 `.88`。通知列表是标准可浏览列表，必须通过 `createScrollFeedback({host,viewport,content,visibility:"hover"})` 默认启用顶部/底部回弹与共享果冻轨道，不得使用 `elastic:false`。列表宿主和滚动视口都必须继承浮窗底部圆角并裁切内容，末行 hover、背景和边缘不能突出成直角。空态、加载态和错误 Retry 必须在同一列表区域显示；已读与全部已读调用测试接口后刷新列表和未读角标，不能仅改本地样式。
- 设置 / 确认类全屏弹窗使用 `.wd-modal-fullscreen`、`.wd-modal-backdrop`、`.wd-modal-panel` 与 `.wd-modal-panel-frame`，配合 `modalOverlayEnterDuration()` / `modalOverlayExitDuration()`；不能继续套用搜索的 `.wd-search-*` 入场。当前入场节奏为遮罩 `220ms`、内容清晰化 `300ms`、窗口落位 `360ms`；遮罩复用搜索同等级 `--wd-search-veil`、`--wd-search-veil-blur-base` 和 blur/饱和度。**入场不得动画 `backdrop-filter`、blur 半径或 tint 色值**：Chrome 会在滤镜层逐帧重建时出现渐亮模糊后又突然变深、变黑的合成跳变。最终 blur 与 `background-color` 必须首帧固定，遮罩整层只用 `opacity: 0 → 1`、`--wd-ease-modal-blur-in: linear` 快速淡入，`will-change` 只写 `opacity`。退场时弹窗、内容 frame 与背景共用同一 `420ms` 时间轴且都从 `0ms` 开始；背景不保持满模糊段，tint 与 blur 从第一帧同步下降。弹窗本体不纵向滑动，在 `perspective:1400px` 中从屏幕近端 `translateZ(64px)` 轻微放大的状态单调收拢到实际尺寸 `translateZ(0)`，不得穿过目标平面形成反向回弹；内容 frame 初始保持约 `22%` 可见，并在 `300ms` 内按 `16 / 10.5 / 6.5 / 3.8 / 2 / .8 / .15 / 0px` 连续清晰化。退场向 `translateZ(42px)` 轻微放大、淡出并在内容侧模糊至 `8px`。页面样式只声明业务尺寸、位置、Glass Surface 与 `30px` 圆角，不得另写遮罩 blur 或关键帧。设备弹窗宽度：Add / Rename / Replace 使用 `640px`，其中 Replace 在窄版内纵向组织旧设备信息与替换表单、表单字段保持 2×2；只有 Settings 使用 `1160px` 双栏，Unbind 确认 `480px` 例外。所有弹窗先垂直居中，再按档位上移：窄版 `80px`、宽版 `24px`；减少动态效果时直接显示/移除。
- 弹窗完成入场后必须保留 `data-entering` 终态和 backdrop 的 `will-change: opacity`，只添加 `data-entered` 作为完成标记；不得在开放状态移除入场动画或 opacity 合成提示。关闭时必须在同一任务中移除 `data-entering` 并设置 `data-closing`，从入场终态无跳变地切入退场。
- 上述共享效果正式命名为 **Depth Reveal（景深浮现）**：背景使用搜索同级模糊，窗口从近端轻微放大收拢到实际尺寸，内容 blur 以连续缓出变为清晰，退场反向收回。Add / Rename / Replace / Settings / Unbind 及后续同类设置、确认弹窗都必须复用这一效果，不能按页面另写动画。
- 所有是 / 否确认使用 `createConfirmDialog()`，固定 `480px` 居中布局、Glass Surface 与 Depth Reveal。危险操作使用红色图标底托和红色确认按钮；普通状态变更可省略图标并使用中性确认按钮。单操作安全通知复用同一弹窗并传 `showCancel:false`，只保留一个整行宽的 `OK`，不得另造通知弹层。未通过 Cancel / Confirm 明确结束时，Escape、遮罩或程序关闭都按取消处理并调用 `onCancel`。设备 Unbind、Site details 删除 / 丢弃未保存资料、Service Ticket 删除工单 / 删除回复 / 关闭 / 重开必须统一使用；浏览器原生 `confirm / alert / prompt` 全站禁止。
- 多个 modal 必须通过共享活动栈叠放，不能由新 modal 强制关闭旧 modal。子确认层打开时父层暂时 `inert`；子层关闭后恢复父层焦点与可交互状态，整组关闭时按栈反向释放。
- 标准表单弹窗标题栏左侧必须使用 `40px` 图标底托和 `22px` 语义图标，标题、图标与 `36px` 玻璃关闭圆钮垂直居中，关闭 glyph 为 `14px`；标题下不再显示副标题。所有标准标题弹窗都通过共享 `createDialogTitleIcon()` 生成图标位；调用方优先传业务语义图标，未传时使用共享信息图标兜底，任何新弹窗不得出现无 icon 的标题栏。底部操作区使用共享 `.wd-dialog-actions`，按钮居中且复用共享 36px 标准按钮。
- 确认型（是 / 否）弹窗使用居中的简化结构：无顶部关闭按钮；`64px` 图标底托与 `28px` 语义图标置顶，标题和说明居中，底部仅保留两个并排操作按钮。`createConfirmDialog()` 必须始终生成图标：调用方未显式传 `icon` 时，普通确认使用信息图标，危险确认使用删除图标；页面不得通过省略 `icon` 绕过该结构。内容水平居中，并按普通窄弹窗的“视口居中后上移 `80px`”定位。
- 浮层定位属于触发元素，不属于视口：所有锚定浮层（日期选择、`Chart options`、语言 / 外观 / WattDesk 菜单、历史、工作区标签 tooltip、内联搜索结果及后续同类浮层）在页面内任意滚动容器滚动、窗口缩放或 `visualViewport` 变化时，必须按触发元素当下的视口坐标重新定位，不得缓存首次 `getBoundingClientRect()`。统一在文档捕获阶段监听 `scroll`（嵌套滚动区不会冒泡）并用 `requestAnimationFrame` 合并更新；触发元素大部分滚出视口后关闭浮层，不得把它夹在视口边缘。新增浮层一律接共享 `registerPanel()` 或同一套实时定位约定。
- 所有可点击的锚定浮层必须通过共享 `toggle(anchor, open)` 开合。当前触发器已打开自己的面板时，再次点击只能调用共享 `close()`，不能先清理再重建同一面板；关闭后第三次点击重新打开，`aria-expanded` 始终同步。适用范围包括顶栏 Language / Appearance / WattDesk、Recent activity、Home 图表菜单与日期选择、Plants 筛选 / 列 / 追加筛选、设备更多操作、Site details 下拉与 Owner actions、Statistics 周期，以及 Service Ticket 的状态、电站、工单和回复菜单。Hover / focus tooltip、输入 `@` 自动弹出项和面板内部选项仍按各自生命周期处理，不强行使用点击 toggle。

#### 标准浮层菜单（Standard Shell Menu）

- 适用：顶栏 `Language`、`Appearance`、`WattDesk`，历史浮窗及后续文本型菜单。统一使用 `components/menu-popover.js` 的 `menuHeading` / `menuList` / `menuRow` / `menuNote` / `mountMenu`，内容根节点为 `.wd-menu`；外壳仍由 `registerPanel()` 或历史面板自己挂载 Glass Surface。
- 外壳：紧凑菜单固定 **200px** 宽、**30px** 圆角、0 内距，由 `.popover--menu` 提供；历史浮窗因完整层级路径，是唯一保留最多 **380px** 宽度（小视口下为视口减 16px）的例外。不能按文案临时加宽，也不能为单个菜单另写外壳。
- 内胆：`.wd-menu` 有标题时顶部内距 `20px`，左右与底部各 `10px`，标题/列表纵向间距 `10px`；没有标题时由 `mountMenu()` 自动添加 `.wd-menu--no-heading`，顶部与底部均为 `10px`。标题使用 `Footnote/Emphasized`（13px / 590、`Labels/Secondary`），左右内缩 `14px`。列表行固定 `36px` 高、胶囊圆角，左右内距 `14px`、图标间距 `8px`，文字用 `14/14 medium`（14px / 510），默认 `Labels/Secondary`。
- `menuRow()` 支持 `iconPosition:"start" | "end"`、`showCheck` 与可选 `description`。说明型 Select 沿用共享内外距和 1px 行距，选项由 14px 标签与 11px/14px 说明组成，行高按内容自动增长并只在需要时增高；不得通过页面私有内距或固定 48px 行制造大块空白。
- 状态：行 hover / 键盘 focus 使用 `--wd-fill-secondary` 背景并让文字、中性图标同步转为 `Labels/Primary`；选中行文字为主文字色。勾选固定占尾部 `20px` 槽位，用 `currentColor` 加 `/home-assets/tickle.svg` 不透明遮罩，未选中仅隐藏不占位变化，切换语言时标签不能左右跳。设备操作中的危险项是明确例外：默认、hover、focus-visible 的图标与文字都使用纯 `Accents/Red`，hover 背景使用 `Accents/Red 11%` 的淡红透明层，不能回落到普通中性 hover。

- 共享 `.wd-edit-field` 统一承接普通可编辑表单字段的表面和动效：默认无边框、无内阴影；深色默认为主文字色 `8%`、hover `11%`、focus `13%`；浅色默认使用 `Fills/Quaternary` 的中性灰 `8%`，hover 与 focus 使用 `Fills/Tertiary` 的中性灰 `12%`，不得在 focus 时切回纯白。所有字段统一以 `380ms` / `--wd-ease-disclosure` 过渡填充、描边、阴影、轮廓颜色、文字色和透明度，不能在 `motion.css` 维护页面专项类名清单。字段内 `input / textarea`、Select 当前值、占位文字、箭头和数字单位也使用同一节奏，不能出现外壳已缓动、箭头或文字仍瞬变。默认保留 `1px` 透明 outline，focus 只把同一 outline 的颜色提升到低对比中性色，避免 outline 从无到有时瞬时跳变；原生 `input / textarea / select` 不显示浏览器蓝色 outline。直接输入、复合输入和 Select 触发器都只靠 `.wd-edit-field` 继承动效，placeholder、错误态和禁用态也必须由同一状态矩阵覆盖。错误态通过 `.is-invalid` / `aria-invalid="true"` 同时切换红色描边、可见 outline 与淡红填充，Adaptive 变体只追加圆角边框映射，页面不得复制错误色。设备弹窗和 Site details 正文资料字段共同复用该实现；页面身份标题可使用标题专用编辑表面，但必须记录为明确例外。
- 弹窗内的异步表单校验必须把过程中和结果写回当前弹窗：字段专属错误只放在对应输入下方，整体状态或自动回填说明放在表单内独立状态区；同一条错误不得在字段和状态区重复显示。不得只显示弹窗外的 toast。查重、禁用和提交失败期间弹窗保持打开，只有服务端操作成功后才关闭。
- 所有 Modal 必须监听真实内容高度变化。内容增加、减少、错误出现或异步状态切换造成高度改变时，使用共享 `--wd-motion-content-grow`（当前 `280ms`）和 `--wd-ease-content-grow` 从当前渲染高度平滑生长或收缩；连续变化取消旧动画并从中间高度续接。弹窗入场阶段不叠加第二次高度动画，减少动态效果时直接切换；动画结束后移除临时 `height`、裁切和 `will-change`，恢复内容自然高度。
- `.wd-edit-field--adaptive` 是 Inverter settings 风格的可复用文本 / 数字字段表面，不是页面私有变体：`36px` 高、`18px` 圆角、`1px` 描边、13/510 字阶；深色默认 / hover / focus 为主文字色 `8% / 15% / 20%`、描边 `10% / 26% / 46%`、黑色阴影 `20% / 30% / 36%`；浅色默认透明，hover / focus 为 `6% / 12%`，描边 `16% / 32%`，阴影 `.08 / .14 / .16`。页面只负责宽度、内容顺序、左 / 右对齐和必要的字体例外，不得复制圆角、描边、状态或阴影。Devices 弹窗、Site details 的标题 / 地址 / 数字字段和同类编辑控件优先消费这一共享状态。
- Site details 的国家、时区、电价区域、货币、安装商和联系人统一使用 `createSelectControl({searchable:true})`：触发器本身是可键入 combobox，输入后实时过滤 label 与 description，方向键、Enter、Escape、无结果态和滚动仍由共享 Select 负责。页面只提供完整选项，不自行增加第二套搜索输入框。
- `adaptive` Select 的交互状态由 `select-control.css` 统一维护：深色默认 / hover / active 填充为主文字色 `8% / 15% / 20%`，描边 `10% / 26% / 46%`，阴影为黑色 `20% / 30% / 36%`；按下、键盘 focus 和 `[aria-expanded="true"]` 使用 active 态。浅色保持原方案：默认透明，hover / focus / 展开使用 `Fills/Quaternary`，描边和阴影不额外增强。页面不得覆盖 Economic Schedule 或 ToU Mode Select 的这套状态。
- 图标来源：菜单行不另建按文件名猜色的逻辑，直接复用侧栏路由图标。`Home` 为灰色 mono 遮罩；`Plants`、`Service ticket`、`Statistics` 保留原始彩色；`Cell balance`、`Module balance`、`Device track`、`WattDesk`、`Your teams`、`End users` 等中性素材走 `isNeutralIconFile()` 的共享灰色/主色状态。不得把全部行统一压成 mono，也不得在浅色下贴入白色 Home 原图。动态生成的菜单（历史浮窗等）必须在挂载前调用 `prepareIconMasks()`，得到与首屏侧栏相同的 `opaqueMaskURL` 不透明内联遮罩；否则原始导出的 `fill-opacity` 会让 hover 主色发灰。悬停反馈共用 `.wd-menu-row` 的图标与文字状态，不另写颜色或节奏。
- 尾距：列表最后一行到面板底缘固定 `10px`。历史列表与紧凑菜单共用同一内胆，不为历史另写行高、标题或勾选样式。
- 扩展：语言等预览菜单可以放占位语言并做本地勾选切换，但不得据此声称已接入本地化、持久化或真实后端。新增菜单先复用上述 API；说明型 Select 可使用 288px 共享默认浮窗宽度。只有确实需要图表自定义布局时才使用通用 18px popover。

- 禁用控件不响应；未选中 tab 保留默认材质，不能看起来像 disabled。新页面直接挂载共享组件，不复制材质 CSS 或恢复旧提取光学层。

### 标准按钮（Standard Button）

- 所有面板、菜单、表单与后续新增界面的操作按钮统一使用共享 `components/button.css` 的胶囊按钮，**不按页面另写颜色、圆角、内距或材质**。日期选择器的 `Cancel` / `Apply` 是当前基准实例。
- `.wd-button--primary` 的蓝色实心底上始终使用白色文字和图标；浅色主题 hover / 键盘 focus 时也不能套用普通控件的黑色主文字状态。该例外由共享 `control-states.css` 统一承接，调用方不写局部颜色覆盖。
- `.wd-button--danger-solid` 复用 primary 的实底玻璃结构，只把强调色从 `Accents/Blue` 换成 `Accents/Red`；默认与 hover 都保持白色文字，用于需要明确实心红确认的破坏性操作。`.wd-button--gray-solid` 同样复用该实底结构，使用共享 `Grays/Gray`，用于明确的选中态；文字、图标和嵌套编辑 glyph 始终为白色。页面只能选择这些共享变体，不得复制材质或改成本地颜色。
- `createConfirmDialog()` 的危险确认在未指定其他变体时自动使用 `danger-solid`；删除菜单行同步使用共享 `.is-danger`。红色确认按钮在 hover / 键盘 focus 中仍保持白字，不能因通用 `.wd-control-state` 状态变成主文字色。
- `.wd-button--primary`、`.wd-button--danger-solid` 与 `.wd-button--gray-solid` 共用同一套按主题分流的实底玻璃光学结构，只替换实底颜色。浅色模式保留独立于 hover 的高亮白色 rim `0.60 / 0.34`、inner `0.46 / 0.24`、optical `0.36 / 0.18`；深色模式默认使用 rim `0.38 / 0.24`、inner `0.21 / 0.11`、optical `0.15 / 0.075`，hover / 键盘 focus 再增强共享 hover 光场与内侧边缘。浅色高亮覆盖必须限定在 `:root[data-theme="light"]` 并只写在共享 `button.css`，页面不得按主题另写按钮光学层。
- 标准圆形图标按钮 hover / focus 不只放大玻璃轮廓：内部 `.wd-control-icon` / 直接 `.target-icon-art` 同时放大到 `1.06`，按下到 `1.12`。宿主维持共享圆钮 `1.07 / 1.18` 深度，图标 transform 不改变 18px 或 16px 的布局盒；释放、进入和减少动态效果复用共享玻璃 token。
- 结构固定为 `wd-button wd-button--pill` 加一个变体：中性按钮 `.wd-button--neutral`，主按钮 `.wd-button--primary`，实心危险按钮 `.wd-button--danger-solid`，选中态实底按钮 `.wd-button--gray-solid`。它们高度 `36px`、左右内距 `16px`、胶囊圆角 `999px`、文字 `13px / 510 / 18px`、字距 `-.08px`，不按文案长度改字号或高度。
- 中性按钮：挂共享普通玻璃（默认 `18px` 半径），默认 `Labels/Secondary`，hover / 键盘 focus 变为 `Labels/Primary`；用于 `Cancel`、关闭、次要操作。
- 主按钮：实心 `Accents/Blue`，不使用背景模糊或整面白色反射场；保留细深色外轮廓、共享 rim、inner / optical 光学层与指针高光，hover 只轻微提亮，不能洗成浅蓝。浅色使用上述高亮白色光学层，并以 `--wd-glass-drop-y:4px`、`--wd-glass-drop-blur:10px`、`--wd-glass-drop:rgba(0,0,0,.18)` 和 `--wd-glass-contact:rgba(0,0,0,.08)` 形成与中性按钮同级但更紧凑的悬浮投影；深色默认使用可见的同级光学层并在 hover / 键盘 focus 时增强内发光。每个视图只保留一个主按钮，用于 `Apply`、保存、确认等唯一主动作。
- 所有实底变体都属于同一类可交互玻璃：可用态 hover / 按下缩放与指针边缘光弧由共享材质提供；真实 `disabled` / `aria-disabled` 必须阻止点击和 Enter / Space，并在 hover / focus 时保持颜色、玻璃状态和 transform 不变。中性 disabled 使用 `opacity .55`，primary / `danger-solid` / `gray-solid` disabled 使用更明确的 `opacity .48` 与 `cursor:default`，调用方不写局部覆盖。
- 设置式弹窗统一使用 `.wd-dialog-actions`：深色 `18px / saturate 1.2`、浅色 `9px / saturate 1.45` 的背景模糊，顶部 1px 分隔线、上下 `10px / 24px` 内距、按钮间距 `8px`。标准按钮默认最小宽 `100px`、宽度按文案内容增长；`≤680px` 时按钮等分可用宽度。页面只保留定位类，不复制操作栏材质、按钮宽度或 disabled 变体。
- 圆形图标动作复用同一胶囊按钮，加 `.wd-button--disc`：`36×36`、零左右内距、`50%` 圆角，保留共享中性玻璃、缩放、指针光弧、焦点和禁用契约。用于工具栏的筛选、列显示、刷新等动作；不得另建页面局部圆钮材质。宿主为正方形且半径饱和时，共享材质自动加 `.wd-glass--disc`。
- 页头右侧的图标+文字动作使用 `createPageHeaderAction()` / `.wd-page-action`，不挂玻璃：高 `28px`、左右 `10px` 内距、`6px` 图文间距、14px 图标、13px / 510 文字。默认透明且使用 `Labels/Secondary`，hover / 键盘 focus 才出现 `Fills/Tertiary` 浅灰胶囊并转 `Labels/Primary`；不得继续套用 36px 玻璃标准按钮。
- 标准 DOM 由 `createStandardButton()` 生成完整类名、可访问名称、`.wd-control-label` 与可选图标；页面只负责玻璃实例的注册与生命周期。日期选择器已移除旧 `.wd-date-action` 兼容类，所有调用方直接使用同一标准类名。

## 5. 控件状态约定

| 对象 | 默认 | hover / 键盘 focus | 点击 / 选中 |
|---|---|---|---|
| 侧栏导航 | 次级文字与中性图标，彩色图标保留来源色 | 文字统一主文字色（深色纯白），禁止彩色文字；中性图标主色，彩色图标保留原色；背景轻亮 | 选中背景按设计，无额外描边和阴影 |
| 顶部 tab | 未选中图标、文字为 Labels/Tertiary | 原始彩色/白色图标、主文字色，玻璃正常响应 | 选中图标原色、文字主色；本页仅切换本地状态 |
| 账户入口 | 姓名为主文字色，双箭头为 Labels/Secondary 灰色 | 姓名、头像与双箭头一起变为主文字色，深色下为纯白 | 点击在按钮上方打开账户浮窗；`aria-expanded`、再次点击、外部点击和 Escape 统一由共享 popover controller 管理 |
| 通知按钮 | 中性铃铛图标与默认玻璃，右上角显示未读数量；蓝色角标内数字始终为白色 | 图标实际变为主文字色，深色下为纯白；角标保持蓝色语义且数字不得继承主文字色变为黑色。`Mark all as read` 使用共享中性按钮默认文字色，不得单独变成蓝色 | 点击打开通知浮窗，再次点击、外部点击或 Escape 关闭 |
| 玻璃控件与卡片内的中性图标 | 次级图标和默认玻璃 | 图标实际变为主色（深色纯白），玻璃面部与底缘明显但克制地提亮 | 有限反馈，不跳动 |
| 工具栏组内图标 | 保持组内分隔与共享玻璃 | 图标下方圆形高亮，不用整格矩形色块 | 轻量浮层开合 |
| 前进/后退等中性图标控件 | 可用时 Labels/Secondary，不可用时 Labels/Quaternary | 可用时图标主文字色；不可用时保持 Quaternary，不高亮玻璃或微光 | 不可用时阻止点击、Enter 和 Space；由实际业务状态控制 |
| 图表三点菜单 | 原始三点字形 | 三点下方圆形亮起，图标提亮 | 扩大命中区时保持原图标中心 |
| 前两张状态卡片 | 默认玻璃与右上箭头 | 卡片略亮，内部箭头向右上 2px 并平滑复位；卡片本体不动 | 在当前标签内跳转 `/plants`；筛选结果待真实接口接入，预览不伪造筛选结果 |
| 快捷入口 / View all | 原始文字与图标 | 下划线淡入，保持几何稳定 | 本页反馈，不假装完成未实现的跳转 |

真正 disabled 必须有业务或状态依据并阻止操作；未选中不是 disabled。每个交互控件同时检查默认、hover、focus、选中和禁用/加载（适用时）。

账户浮窗复用标准 Glass Surface 与 `.wd-menu` 内胆：宽约 272px、24px 圆角，从左下角账户按钮向上展开并与触发按钮左缘对齐。姓名、邮箱、头像和底部职称读取 `/user/current`：姓名使用 `name`、邮箱使用 `email`、两处头像使用 `avatar`、职称只使用 `position`；字段缺失时才回退预览值，`roleNameList[0]` 不得作为职称。头像必须使用互斥分支：有图片时直接显示圆形 `<img>`、1px 描边和外阴影并隐藏首字母；无图片或加载失败时才使用共享填色 Avatar + 英文首字母。浮窗内容整体左对齐，身份区使用 48px Avatar、`17px` 姓名和 13px 邮箱，不显示角色行；账户浮窗大头像使用共享 `.wd-avatar--elevated` 的 `0 0 4px rgba(0,0,0,.16)` 轻阴影。命令项使用 36px 共享菜单行、13px 菜单字阶和 20px 左侧实心语义图标盒。条目固定为 `Edit Profile / Download APP / Modify Password / Logout`；Edit Profile 与 Modify Password 使用 `520px` 共享 `.wd-modal-panel--narrow`、Adaptive 字段和 `.wd-dialog-actions`。资料弹窗包含 Gender、姓名、职位、只读邮箱、手机和头像；头像与 Change photo 居中上下排列，Gender 与姓名间距约 8px，Gender Select 可展开且必须高于 Modal，移除上传说明文字；操作栏分隔线通栏，操作区贴齐弹窗底边。头像通过测试 `GET /oss/token` + 同源 `/dev/avatar-upload` 上传，资料保存 `PUT /user/current` 后重新读取用户。密码校验与线上一致并提交 `PUT /user/password`，成功后退出重登；Logout 使用共享危险确认，只有确认后调用 `GET /logout`。Language 只保留右上角入口并使用 `Aa` 语言图标，图标盒为 22px，但按钮外框和其他顶栏图标尺寸不变。Download APP 复用共享二维码弹窗。

- `2026-12-04` 覆盖上述账户资料段的旧称谓：Account Center、Organisation 成员、新增访客和编辑访客统一显示 `Gender` 标签与 `Choose gender` 可访问名称，不再显示 `Title`。资料保存成功后，最新本人姓名、Gender、职位、手机和头像还须同步到已加载的 Organisation / Your teams 成员行。

基础控件统一使用 `control-states.css` / `control-states.js`：容器挂 `.wd-control-state`，文字挂 `.wd-control-label`，中性图标使用原始 SVG 的不透明状态遮罩。hover / 键盘 `:focus-visible` 时文字与图标一起变为 Labels/Primary，深色下为纯白；鼠标点击留下的普通 DOM 焦点不持续呈现 hover，离开指针后恢复默认色。日期选择器（Last 7 days）、搜索、导航、图标按钮和主题切换按钮都遵循该规则；主题按钮点击后不得残留主色，普通焦点为 Labels/Secondary，键盘 `:focus-visible` 才保持 Labels/Primary。不要给统计数值或整张图表套用控件文字规则。沿用共享 hover 进入 `240ms` / 离开 `360ms` 的渐入渐出，不改变位置。
原生 input / textarea 的 placeholder 颜色过渡由 `foundations/motion.css` 统一提供，使用宿主当前的 `--wd-hover-duration` / `--wd-hover-ease`；进入与离开分别继承共享 `240 / 360ms`，调用方只声明默认与激活颜色，不写局部 transition。

统计周期控件默认文字与日历图标同为 Labels/Secondary；hover / 键盘 focus 时二者一起变为 Labels/Primary。胶囊宽度由当前文字实测宽度决定，切换预设或自定义范围后自动调整，不能固定宽度或裁切。刷新按钮右缘固定并与下方图表卡片右缘对齐，周期胶囊向左增长，二者保留 10px 间距。

日期选择器使用共享 `components/date-picker.js` / `.css`：Home 等默认消费方固定为 `Today`、`Yesterday`、`Last 24 hours`、`Last 7 days`、`Last 30 days`、`This month`、`Custom range`；输入为 `Start date` / `End date`，动作为 `Cancel` / `Apply`。默认消费方选择预设只更新草稿，点击 `Apply` 才提交主周期标签。Energy trend 通过共享组件显式传入线上 12 个预设、时区预设解析器与 `commitPreset:true`，使预设按线上行为立即查询；自定义日历仍使用 `Apply`，该选项不得改变 Home。面板默认宽 462px、最低高 433px；预设超过 8 个时使用共享双列预设区和最大 620px 宽度；视口不超过 520px 时改为纵向排列，宽高限制在视口减 24px 内并允许滚动。旧 `Custom date range…` 入口已废弃，不得恢复。
- `createDatePicker({maxDate})` 必须同步禁用未来日期格、下一月份按钮和未来手动输入；
  Energy trend 与 Statistics 使用电站当地 `now` 作为上限。Home 未显式传 `maxDate`
  时保持原行为。

时间范围编辑统一使用 `components/time-range-control.js`。Economic Schedule 与 ToU 共用八位时间掩码、四列时间滚轮、键盘光标定位和关闭提交，不允许页面再自建时间选择器。调用方传入 `stepMinutes`：15 分钟显示 `00 / 15 / 30 / 45`，30 分钟显示 `00 / 30`；稀疏分钟列每个值只渲染一次，不得复制多组周期或通过隐藏重复组回中。1 小时把分钟列渲染为单个居中静态 `00`，不得保留滚动容器、吸附动画或滚轮位移。业务重叠校验由调用方提供。

时间字段的独立打开箭头必须复用共享 Select 的视觉状态：`14px`、右侧内距约 `12px`、垂直居中、使用 `currentColor`，默认透明度 `.72`，hover / focus / 展开为 `1`；不得改回 12px、三级文字色或仍有位置偏移的页面专属图标。

共享浮窗水平定位使用以下语义，不允许页面自行猜测或添加无意义像素：

| 模式 | 实现 | 使用场景 |
|---|---|---|
| 左缘对齐 `start` | `align:"start"` | 普通 Select、筛选菜单、工具栏下拉的默认方案 |
| 右缘对齐 `end` | `align:"end"` | 页面右边缘的动作菜单、末列操作菜单 |
| 左侧外扩 | `align:"start", offsetX:-radius` | 胶囊 trigger 的浮窗需要从圆角外侧视觉延续 |
| 右侧外扩 | `align:"end", alignRight:menuEndAlign(anchor,radius)` | 同类胶囊 trigger 位于右侧 |
| 中心对齐 | `align:"center"` | 信息 tooltip、单点说明，不用于列表菜单 |
| 与 trigger 同宽 | `matchTriggerWidth:true` + `start` | 短选项表单 Select；长名称 / 分组仍使用内容宽度 |

垂直方向统一距 trigger `8px`，空间不足时向上翻转，并受视口 `12px` 安全边距约束。宽度默认由内容决定；菜单最小宽度可共享组件控制，但不得为了“好看”固定成远超 trigger 的大面板。所有模式都必须随滚动、ResizeObserver 和窗口尺寸变化重新定位，并使用布局盒尺寸，避免 hover 缩放导致漂移。

共享 `registerPanel()` 自动处理宽浮窗：普通 `start / end` 面板先按 trigger 对应边缘对齐，宽度大于 trigger 时再读取面板实际圆角并向对应外侧偏移该半径，最后由视口 `12px` 安全边距夹取。历史、日期、通知、设备更多、账户等调用方不再逐页传固定偏移；显式 `offsetX`、`alignRight`、`alignAnchor` 或已有特殊定位的面板继续保留自身配置。

Economic Schedule 的换算 kW 辅助值使用 `Labels/Secondary`，与 ToU 表格的 kW 辅助值保持同一颜色层级；百分比输入值仍使用主文字色，单位与辅助换算值不得重新使用更深的 status ink。

Economic Schedule 与 ToU 的 info hover / focus 浮窗统一使用共享 `bindHoverPanel()` 的 `align:"center"` 规则，浮窗中心必须与被触发的 info 图标中心对齐。

日期输入是固定格式控件：`/`、`/`、空格、`:` 由控件绘制，位置固定且不可输入，分段只接受各自位数的数字，满位后自动跳到下一段。校验失败时整个玻璃框进入错误态——1px `Accents/Red` 内描边加一层淡红外环，分段、分隔符和日历图标同时变红；不能只让文字变红。说明文字位于两个时间框下方、收尾分割线上方，不能放在分割线下的 footer。错误态在定位到分段或用 Apply 提交时都必须保持，只在用户重新输入出合法范围后清除，不能因为分段获得焦点就被抹掉。

搜索使用共享 `components/search-surface.js` / `.css`。侧栏 Quick search、首页内联搜索框和结果面板的键盘提示必须由同一组 `Ctrl` + `K` 键帽生成，不能从 Figma 导出复制独立文本节点，也不能各写一套颜色或背景。键帽固定为两枚独立矩形，间距 `4px`，使用 `Footnote/Regular`、SF Pro 字体族和 `--wd-control-muted` 背景、`--wd-vibrant-label-secondary` 文字；深浅主题自动继承，不按主体文字色重新着色。底部操作提示使用同一键帽外观：方向导航是一枚合并的 `↑ ↓` 键帽，不能拆成两枚；其余为 `Enter Open`、`Esc Close`。动作名保持英文，不得退回浏览器等宽字体或中文动作名。底部提示是真实可操作控件，不是装饰文字：`Navigate` 推进当前结果选中并循环，`Open` 打开当前选中项，`Close` 关闭当前搜索面板；鼠标点击后焦点仍留在输入框，键盘方向键、输入和再次激活可立即继续。首页内联搜索的键帽组以搜索框右缘内缩 `20px` 为固定锚点向左生长；不能沿用导出稿的 `35px` 单字形列宽，也不能让共享键帽溢出或压到框边。两处搜索框的可见默认文字只能来自 `components/search.js` 的 `SEARCH_FIELD_PLACEHOLDER`，全屏不得另写 `Search WattDesk` 之类文案；`aria-label` 等无障碍名称不要求与占位文案相同。共享清除按钮固定在输入区尾部，保持 `18px × 18px`、零内距并与字段垂直同中心；嵌入浮层时不得被外层 `.popover > button` 的菜单按钮样式命中。

搜索结果每项保持 `40px` 行高。标题与分类属性显示在同一行，格式为 `Plants - Pages`：标题使用主文字色，`- Pages` 使用 Labels/Secondary；两者之间是 `4px` 视觉空格，不恢复上下两行。标题过长时省略，分类保持完整；右侧回车提示只在选中时显示。

全屏搜索（`Ctrl/Cmd+K` 与顶栏搜索按钮）复用首页内联搜索框的字段实现：同一 `46px / 23px` 胶囊、`20px` 左内边距、18px 放大镜和共享玻璃填充/模糊；只隐藏右侧快捷键，不另建字段材质或图标。放大镜统一使用 `asset-35.svg` 的不透明状态遮罩，避免全屏沿用 `asset-4.svg` 的 30% 导出透明度而显得发灰。首页内联结果浮窗复用日期选择器的玻璃材质，不另建材质；全屏搜索使用同一玻璃分层，并增加整页高斯模糊底层，不把模糊从玻璃中拆掉。结果浮窗不得用投影或连续背景与搜索框视觉连成一体。

`createSearchField({...,size:"compact"})` 提供侧栏 Quick search 的紧凑字段：`36px` 高、`18px` 圆角、`0 14px` 内距、`9px` 图标间距、`14/14 medium`；结构与玻璃、放大镜、清空按钮仍共用同一工厂。放大镜默认使用 `Labels/Secondary`，hover / focus-within 才与侧栏 Quick search 一样转 `Labels/Primary`；页面不得单独覆盖搜索图标颜色。用于内容页工具栏等与侧栏搜索同级的控件，例如 Plants 列表；宽度由宿主页面决定，不把紧凑尺寸扩散到首页内联或全屏搜索的 `46px` 胶囊。

首页内联搜索框与全屏搜索框始终是高度固定的胶囊：边框半径等于高度一半，结果面板以独立间距出现在下方。这两处搜索框挂 `.wd-glass--no-scale`，hover、点击和键盘 focus 只改变材质高光，不放大、不拉伸、不向下延伸；不能因为结果区域高度或 stage 高度改变搜索框轮廓。内容页工具栏的紧凑搜索（例如 Plants）是独立宿主，刻意启用 `scalable:true`，按共享玻璃材质响应 hover / 按下缩放，与筛选、列等玻璃按钮的动效一致；不得因首页的固定胶囊规则把工具栏搜索一起禁用。Esc 或点击全屏空白区域关闭全屏搜索。内联结果中的空态和操作提示使用 `Footnote/Regular`，不能放大为主标题或正文尺寸。

全屏搜索的入场与退场是同一组动作的正反方向，不各自另编时序。入场时结果面晚搜索框一步进入；退场时结果面先向下离开、搜索框随后向下离开，二者共用 `--wd-motion-search-out`，错落使用独立的 `--wd-motion-search-out-stagger`，不得复用较长的进场 stagger。退场必须明显快于入场，当前为结果面 `0ms`、搜索框 `40ms` 开始，玻璃各 `180ms`；背景遮罩使用 `--wd-motion-search-veil-delay: 70ms` + `--wd-motion-search-veil-out: 490ms`，在 `36%` 前完整保留模糊，等两块玻璃都离开后按 `75% / 46% / 18%` 的模糊与底色比例分段化开，总退场约 `560ms`。遮罩尾段必须保留可感知的中间段，不能用一个两段插值让模糊在前三分之一就掉光；也要避免过长导致关闭显得拖沓。遮罩只动画模糊半径与底色，且两者同步收拢；不对遮罩或弹窗根节点做 `opacity` 动画——任何祖先的不透明度动画都会把 `backdrop-filter` 放进独立合成层，模糊在第一帧就失效。因此模糊与底色必须落在同一层（`background-color`，不用伪层或 `background` 简写），尾帧两者同时归零，卸载时不会出现清晰帧跳变。组件必须保持挂载到遮罩退场结束，不能提前卸载。减少动态效果时所有搜索入场/退场直接结束。浅色全屏搜索使用独立搜索遮罩与投影 token，不沿用 `Overlays/Activity View Controller` 的密集活动遮罩：底色 `rgba(0,0,0,.10)`、模糊 `16px`，保留页面轮廓与色块；结果卡片使用 `--wd-search-outline: .08`、`--wd-search-outline-side: .10`、`--wd-search-drop: .055 / 16px / 34px` 与 `--wd-search-contact: .02`，不得直接沿用普通卡片的 `.16` 外轮廓和 `.16` 深投影，否则浅色下会形成明显黑边与黑底。参数只作用于 `.wd-search-panel--fullscreen` 的浅色分支；深色遮罩仍用 `29% + 28px`，深色投影、普通玻璃和其他浮层不得改变。

报错出现和清除都使用生长动画：卡片从 433px 增长到 460px，报错行从 0 到 30px 展开并让文字淡入；改正后按同一节奏收回 433px，不能一帧跳高或先清空文字再收高。测量顺序必须先在显示前记录起始高度，显示后再量目标高度；同一文案、同一字段的重复报错不重播入场，避免连续输入与 Apply 相互取消动画。面板位于触发按钮上方时，向上生长并以底缘保持 8px 间距，位移并入同一条高度动画，不能在结束时二次改 `top`。

月份标题使用 `14/14 medium`（14px / 510），并按第一个星期标题 “M” 的字形左边界对齐，不能对齐 30px 单元格边缘。左右月份按钮与星期行固定不动；切换月份只让日期网格同方向滑动、月份标题交叉淡入淡出，选中区域不能在切换过程中消失。

弹窗退出时内容、玻璃 fill 与光学层必须同时淡出（约 `--wd-motion-panel-exit` 的 94%），宿主自身保持不透明以继续合成 `backdrop-filter`，最后整体移除。不能让内容先淡完而底板仍在，否则会出现“只有底、没有内容”的空壳中间态。

`Cancel` 使用共享中性玻璃；`Apply` 是面板中唯一的实心强调色，按 Figma `14736:5234` 用 `Accents/Blue` 实心填充。它不增加背景模糊或整面白色反射场，但必须保留共享实底按钮的细深色外轮廓、白色 rim、inner / optical 高光与指针高光；不能以“避免洗白”为由移除这些默认光学层次。深浅主题分别微调外轮廓与投影，hover 只轻微提亮，不改变饱和度。

### 无内容页面占位

- 非 Home 路由暂无真实内容时，统一使用共享 `components/empty-state.js` / `.css`，在页面面板水平居中，显示 64×64 图标与 18px / 510 灰色 `Coming soon`，间距 10px；图标与文字整体相对面板垂直中心上移 119px，落到主干内容区上部，整体保持轻量，不加卡片、玻璃或额外按钮。
- 图标取当前路由的原始素材：Plants、Service ticket、Statistics 等彩色图标保留原色；Cell balance、Module balance、Device track、Organisation、Teams、User 等中性图标使用 `home-assets/masks/` 不透明副本和 Labels/Tertiary 遮罩，避免导出稿透明度让灰色变淡。
- 进入无内容页面时播放一次短距离 4px 上移淡入，时长/缓动取 `--wd-motion-panel` / `--wd-ease-panel`；减少动态效果时直接显示。不循环、不缩放、不移动宿主面板。
- 占位是页面内容层的保底展示，不能覆盖未来真实页面内容；有内容后由路由替换该层，而不是叠加在上面。

### Service Ticket

- Service Ticket 列表在桌面为 `3–4 → 2 → 1` 列响应式网格；详情桌面为正文与 Properties 双列，窄屏收为单列并允许 Properties 移到正文上方或收起，不得重叠、不得产生整页横向滚动。回复、附件、排序和状态操作在窄屏与无 hover 设备上仍必须可访问。验收覆盖 1545×1252、1920×1080 与 420px 单列。
- `POSTER` / `YOU` 是 Service Ticket 的固定实底标识：`POSTER` 使用 `color-mix(Accents/Brown 64%, Grays/Black 36%)` 的深琥珀背景，不再使用亮黄底；`YOU` 使用共享 `Accents/Blue` 背景。两者文字在深浅主题下固定为白色，不跟随 Labels/Primary 变化，POSTER 白字对比度必须达到 `4.5:1`。胶囊仍为 15px 高、`10px / 12px` 字盒。
- 共享头像缩写字号由尺寸决定，不在页面重复覆盖：`22–24px` 为 `9px / 10px`，`25–32px` 为 `11px / 13px`，`33px+` 为 `14px`。Service Ticket 列表卡片 24px 作者头像与 Properties 22px 作者头像都用 compact 档；头像直径、共享 0.5px 内描边、浅色无外投影和 `.wd-avatar-label` 的 0.5px 光学下移保持不变。传入服务端头像 `src` 时仍使用同一圆形、尺寸和描边，图片以 cover 填满；缺图时回退现有缩写。
- `/service` 将 `Ongoing` / `Closed` 混排为留白充足的等高窄卡，桌面 3–4 列，与 Plants 表格明确区分；不使用分组标题、masonry 或 Kanban。卡片左上为等宽字体编号胶囊、右上为状态，标题与摘要下方用一条左右贯通的 `Separators/Non-opaque` 分隔线承托作者和时间。卡片高度保持 184px，标题上距 18px、摘要到分隔线约 17px、分隔线到 Footer 10px、Footer 到底缘 16px；通过压缩底部区归还顶部阅读留白。已发布卡片默认无描边、无投影，也不绘制静态点阵；hover 背景高亮与阴影暂时关闭，反馈只来自 `pixel-card.js` 的低透明度像素、微光，以及 `flip-card.js` 的最大 12° 指针倾斜、1.03 抬升、0.22 光标反光和拖动回弹。每次指针进入卡片时，编号胶囊额外播放一次从左上到右下的斜向扫光，使用 `--wd-motion-sheen` / `--wd-ease-sheen`，不循环且不改编号底色。`--wd-card-hover-shadow` 保留为后续显式启用入口，当前不得应用。点击仍是打开工单，拖动超过 4px 不触发跳转，减少动态效果时关闭像素、倾斜、反光和扫光。滚动视口向页面内侧借出约 16px 左侧和 18px 顶部绘制空间，保证 hover 缩放不被裁切；卡片内容线、右缘和滚动轨道位置保持不变，网格右缘继续与 `New ticket` 对齐。
- 共享滚动反馈的越界回弹面默认透明，Plants 表格与 Service Ticket 列表直接露出共享 `wd-main-panel` 母表面，Company 等浮层列表露出 Glass Surface；不能出现通栏白色或 `Backgrounds/Tertiary` 实底条。只有确实需要独立表面的场景才通过 `--wd-scroll-pull-surface` 显式覆盖。回弹距离、内容位移、滑块缩短与 `10px` 底部安全留白继续由共享滚动组件负责。
- Service Ticket 卡片的点阵按主题取色：深色使用白色点阵，浅色使用共享 `Labels/Secondary` 深色 ink，保证白色与浅灰表面不再因低对比而需要额外放大透明度；FlipCard glare 和编号胶囊扫光在浅色仍保持白色光效。点阵必须覆盖到远离指针的卡片底部，静态状态仍不显示点阵、反光或扫光。像素点径、间距、展开与清理参数不变。
- 页头必须通过共享 `createPageHeader()` 生成，只传入面包屑数组，位置与 Plants 完全一致。单级页面同样使用面包屑当前项，不能再渲染独立页面标题。工具栏最左为状态筛选，后接 30px 竖分隔线，再放 `All / Mentioned me / Created by me`，搜索靠右；范围 tab 互斥，状态筛选与搜索为独立 AND 条件。范围按钮固定 36px 高，与左侧 `All status` 一致；默认使用更淡的 `Fills/Quaternary`，选中态使用稍亮的 `Fills/Primary`、主文字色和 1px `Labels/Quaternary` 内描边，不能只依赖接近的半透明填充区分。范围按钮挂共享 `.wd-press-scale`，hover / 键盘 focus 与按下使用和玻璃按钮相同的缩放及释放节奏。
- 新建工单从列表 `New ticket` 在新工作区标签打开 `/service/new`，原列表标签保留；该页面复用详情双栏，打开即聚焦标题，不先显示空工单详情或列表草稿卡。左列承载标题、正文、附件与右对齐的 Cancel / Publish 操作，按钮右缘必须与标题和正文列一致；右列 Properties 与标题顶部对齐，正常显示 Status / Plant / Author / Created / Last activity / Replies。Plant 是选择控件，点击后在 Properties 下方打开 288px 浮窗，结构与 Plants 公司筛选二级浮窗一致：`wd-filter-menu` 内胆、玻璃搜索框、32px 行、选中标记和共享滚动反馈；支持按电站名称或 SN 搜索，单选后关闭并回显名称。发布后当前新标签原地切换为 `/service/:ticketId` 详情，取消则关闭新标签并回到来源列表。编辑已有工单、新建回复和编辑回复仍在最终展示位置原位切换，共用 `TicketContent` / `ReplyRow` 的视觉骨架，不使用弹窗。列表 `New ticket` 与 Plants `New plant` 都使用共享 `createPageHeaderAction()` 轻量文字动作，默认透明，hover / focus 才显示浅灰胶囊。新建页和工单详情编辑态的标题与正文沿用展示态的字体、字号、字重、颜色和无外框视觉；正文使用 `rows=1` 的自动增高 textarea，`resize:none` 且不出现内部滚动，不能恢复拖拽手柄。标题、描述、电站均必填。编辑区不得显示文字型 `Add image or file`、`Mention` 工具条或上传说明，附件入口使用与评论输入一致的 36px 圆形回形针玻璃按钮，并与 Cancel / Publish 或 Cancel / Save 同处底部动作行；`@` 仍可在正文中触发提及。Activity 顶部的新回复编辑器不再保留姓名标题行，桌面空态高度约 100px，内距为 14px / 16px，右下为 36px 中性玻璃附件圆钮和发送圆钮；发送圆钮统一使用 16px 向上箭头，不复用旋转后的导航箭头。发送在正文与附件都为空时禁用，有内容后切为共享蓝色主按钮，占位文字在 hover / focus-within 时转主文字色并继承共享 `240 / 360ms` 颜色节奏。顶部评论框在 Ongoing 工单中常驻，并使用独立评论草稿；打开楼内回复或编辑回复时不能把它移除，草稿也不能丢失。它与讨论列表之间至少保留 16px。顶部评论框、一级回复卡和 Properties 统一使用共享 `wd-discussion-card` 表面和 `18px` 连续曲率；深色主题保留 1px `Separators/Non-opaque` 内描边与零位移双层阴影，浅色主题下三者统一使用纯白 `Backgrounds/Primary` 背景，并移除内描边和全部投影。该圆角由 `geometry.js` 识别为 continuous 并渲染为 `superellipse(1.2)`，不能退回普通圆角。一级讨论卡内的回复编辑器使用 28px 当前用户头像与 `7px` 间距的透明内容列，不再铺独立高亮面；展示态与编辑态统一使用 `0px` 头像行到正文间距，楼中楼组间距为 `12px`、内部上下内距为 `10px`。回复入口与内联编辑器行高 `49px`、外距 `8px`、上下内距 `10px`，头像实际上下留白为 `11px / 10px`；操作按钮相对整行绝对居中，在右侧渐显，不因切换状态增高，只有内容换行后才自适应。两处输入框四边无边框，随内容纵向增长至 180px 上限。POSTER / YOU 标签保留 `Caption2/Regular` 的字族与字重，文字使用 `10px / 12px` 行盒，胶囊高度保持 15px。
- 已发布工单详情的 Properties 将票号作为列表第一项：`Ticket ID` 标签在上，票号胶囊在下，其他属性从下一项继续。票号直接复用列表卡片 `.service-card-number` 的字体、填充、圆角和等宽数字；属性栏修饰类只将高度收紧到 `20px`、水平内距收紧到 `7px`。新建草稿尚未产生稳定票号，不得显示伪造占位。
- Service Ticket 回复输入使用 `contenteditable` 文本盒并序列化为 `\n\n` 段落数据；基础排版固定为 SF Pro / `Subheadline/Regular` 的 15px / 400 / 20px / -0.23px，Enter 创建段落、Shift + Enter 创建段内换行。相邻段落额外 `6px` 上距，输入态与发送后的回复正文保持一致，段间距必须大于行距；占位通过 `data-empty` + `::before` 呈现并沿用共享颜色过渡。
- 多行输入与其他内容驱动的容器增高统一调用 `animateContentHeight()`，时长与缓动取 `--wd-motion-content-grow` / `--wd-ease-content-grow`（当前 `280ms`）。连续输入打断上一轮时从当前可见高度重新生长；初始测量与减少动态效果直接落位。页面不得自行写高度动画参数。
- Service Ticket 回复输入超出 `180px` 后使用共享非弹性滚动反馈：原生滚动条隐藏，轨道沿用共享 `10px` 车道、`6px` 滑块和 `24px` 最小滑块；滚轮指针位于输入框内时先滚动文本，到对应边界后才交还外层页面。独立回复框和楼内编辑器必须一致，输入内容滚动时上方固定编辑器不移动。
- `contenteditable` 粘贴必须走纯文本路径：优先读取 `text/plain`，阻止默认富文本插入；只有纯文本为空时才从 `text/html` 降级提取文字。粘贴结果重新构建为普通段落与 `<br>`，禁止携带来源颜色、字重、字号、链接、列表或布局。
- Service Ticket 浅色主题只在 `.service-board`、`.service-empty`、`.service-detail-content` 内容范围覆盖 `Labels/Secondary` 为约 70% 主文字黑、`Labels/Tertiary` 为约 55% 主文字黑，用于正文、属性标签、时间、回复上下文和中性操作文字；达到至少 4.5:1 对比度。楼内 `Reply to this thread…` 默认提示是例外，使用约 45% 主文字黑降低视觉权重，hover / focus 回到主文字黑。页头、工具栏和所有共享搜索框必须继承全局 label token，不得被内容可读性覆盖；该修正不得改写全局 token，且不得连带提亮禁用态或深色主题。
- 一级讨论卡底部的内联回复编辑器中，hover / focus 只把 `Leave a reply…` 占位文字提升到 `Labels/Primary`；左侧 28px 当前用户头像保持默认填充、缩写色、内描边和阴影，不随父级状态高亮。
- 工单编辑态切换使用可逆布局过渡：标题、正文和附件必须保持展示态原坐标；标题输入使用与展示标题相同的 25px 行盒，并以 11px 底部间距保留原来的 36px 标题行高度，正文与附件使用 block / 16px 间距避免 inline 基线空隙和 margin collapse。标题获得焦点时使用 `preventScroll` 并把光标放到末尾。附件、Cancel、Save 按左到右使用共享 hover 时长与 `--wd-motion-stagger` 只在原位渐显，禁止横向或纵向位移；Activity 内容用展示态偏移做 FLIP，在 `--wd-motion-panel` 内向下接住扩展后的工具栏。保存或取消时标题、正文和附件保持完全可见，只让按钮按相反顺序原位渐隐、Activity 平滑回到原坐标，最后一帧再恢复展示态；减少动态效果时直接切换。工单编辑态只控制标题、正文和附件，不得隐藏 Activity、一级讨论卡或 `Reply to this thread…`；工单编辑器与楼内回复编辑器可以同时存在，关闭回复编辑器只退出回复态，不能连带退出工单编辑。
- Service Ticket 标题输入是单行语义的自动增高 `textarea`，不能退回横向裁切的 `input`。短标题保持 `25px` 行盒与 `11px` 下距；超过 `760px` 内容宽后自动按词和长串换行并继续向下生长，Enter 不插入换行，粘贴换行归一为空格。展示标题使用相同宽度上限、字体、行高与 `overflow-wrap:anywhere`，发布或保存前后必须呈现相同换行结果。
- 回复楼层不再渲染独立 `Reply` 操作，回复动作只通过卡片底部常驻入口触发。自己的回复在卡片 hover / 键盘 focus 时渐显一个 36px 中性玻璃三点圆钮，图标使用 `asset-70.svg`，点击后共享菜单浮层只包含 `Edit / Delete`；编辑在原位切换，删除使用确认弹窗，指针离开且菜单关闭后圆钮渐隐。操作容器的透明度必须使用共享 `.wd-hover-reveal-host` / `.wd-hover-reveal` 契约，进入 `240ms`、离开 `360ms`；按钮子节点自身的共享状态不能替代父容器的透明度动画。进入本人回复的原位编辑时，作者行必须保持 `36px` 高，展示正文与单行 `contenteditable` 编辑器必须共用 `20px` 行盒的顶部和高度；不允许因三点按钮消失或输入盒默认最小高度而让卡片内容、底部分隔线和回复入口跳动。编辑态在附件与发送之间显示 36px 中性玻璃 X 圆钮，X 图标盒收为 10px，`aria-label="Cancel"`；点击立即丢弃当前草稿并恢复原回复。新建回复不显示该 Cancel 圆钮。其他用户回复不生成空的操作容器。所有回复发送圆钮共用 16px 向上箭头，36px 圆钮尺寸、玻璃材质和三按钮中心线不变。
- 详情使用共享页头承载 `Service ticket > ticket id` 面包屑，与列表标题区固定同为 40px 高；面包屑统一为 `14/14 medium`（14px / 510），路径分隔直接复用顶栏 `asset-14.svg` 前进箭头并显示为 14px，颜色与父级 `Service ticket` 同为 `Labels/Secondary`。箭头首次渲染直接引用 `masks/asset-14.svg` 不透明面具，不能先显示原稿 30% 透明度的暗色中间态。多级路径移除列表 `gap`，由父级链接右内距和当前项左内距各留 8px，使箭头左右视觉间距一致；父级非当前目录可点击，hover / focus 使用 `Fills/Tertiary` 的两端半圆胶囊底，不使用文字下划线。桌面工单操作入口放在标题同一行右端，与主内容列右缘对齐，不留在页面级页头：使用共享 36px 中性玻璃圆钮、`asset-70.svg` 不透明面具和 18px 三点图标，图标与圆钮中心完全重合，可访问名称为 `Ticket actions`。展开后的菜单不显示可见标题，只保留 `aria-label="Ticket actions"` 和共享 `.wd-menu--no-heading` 的上下各 `10px` 内距。正文直接铺在页面、不套卡片底，使用 `Subheadline/Regular`；Properties 与一级讨论卡使用同一语义表面，顶部与工单标题顶部对齐并为 Author 显示头像，吸顶偏移取标题顶部的实际初始距离，从滚动第一像素起就固定。评论区从上到下固定为：正文分割线、常驻新回复编辑器、Activity 标题与排序按钮、一级讨论卡列表。排序按钮显示向下箭头，复用 `asset-14.svg` 旋转 90°，箭头与文字同步继承共享控件状态；排序文字底部与 Activity 标题底部对齐，文字、箭头和 hover 背景必须共用同一垂直中心线，文字和箭头间距为 6px。一级讨论卡使用比页面更浅的表面，二级回复在同一卡内用分隔线区分，每卡底部提供无内框的回复入口；默认 Oldest first，可切到 Newest first。
- 所有工作、评论、属性区域使用语义表面与分隔线；标准按钮、搜索、菜单、提及选择和外部分层继续复用共享玻璃。
- Service Ticket 附件交互按文件能力分流：图片附件点击后在同一页面打开共享图片预览器，不新建浏览器标签；多图支持左右与上下方向键以及 Previous / Next 循环切换。预览存续期间键盘监听由共享层接管，焦点仍停在缩略图时也必须有效，关闭预览时立即移除。PDF 与浏览器可直接读取的纯文本类文件在新标签页打开；Office 文档、压缩包、HTML 等可能触发主动内容或无法可靠内嵌的文件直接下载，下载不得替换当前工单页。`.png / .jpg / .jpeg / .gif / .webp / .avif / .bmp / .svg` 按图片处理；`.pdf / .txt / .log / .csv / .tsv / .json / .xml / .yaml / .yml / .md` 与对应安全的只读 MIME 按新页浏览处理；其余默认下载。文件缺少 URL 时保持不可点击，不伪造打开结果。键盘 Enter / Space 与点击行为完全一致。
- Service Ticket 列表加载时使用共享骨架的 `service-card` profile，禁止复用从 `0,0` 开始的通用 `text` profile。占位编号必须从卡片 `18px / 18px` 内容内距开始，右侧状态贴近真实右缘，标题与摘要沿用 `58 / 73 / 83 / 102px` 节奏，分隔线在 `133px` 处通栏，作者头像与更新时间落在 `144 / 150px` 的 Footer 区域；骨架层仍覆盖完整 184px 卡片，不改变卡片圆角、背景和网格高度。
- 当前列表、编辑、回复、状态、提及和附件预览已接入测试环境真实工单与附件 URL；附件打开规则本身只依赖 DTO 的 URL、文件名与 MIME，不需要正式环境。刷新恢复样例仅适用于未登录或 stub 数据源。真实权限、正式环境、上传策略和持久化继续按测试接入边界处理。
## 6. 动效规范

动效解释输入反馈、对象关系和状态变化：少量、有限、可中断，不增加操作等待，不改变信息含义。

### 组件级共享动效契约

- 所有页面通过 `src/shared.css` 自动加载 `foundations/motion.css`。新页面、新组件和后续动态挂载的 DOM 无需逐个补 transition；原生控件、常见 ARIA role（button / tab / menuitem / switch / checkbox / radio / option / treeitem 等）、`.wd-control-state` / `.wd-control-label`、共享玻璃层、Workspace tab、快捷入口和折叠箭头都继承统一节奏。
- 整张可点击卡片的背景 hover 使用 `.wd-hover-fill`：页面只声明 idle / hover 颜色，共享层负责进入 `240ms`、离开 `360ms`。不得在页面里补 `transition`、给内部行另画局部灰底，或对整卡增加缩放来代替背景反馈。
- 仅由父级 hover / focus 触发的显隐容器使用 `.wd-hover-reveal-host` + `.wd-hover-reveal`。宿主负责声明默认与激活透明度，共享动效负责透明度属性和非对称节奏：进入 `240ms`、离开 `360ms`。不能只在容器内的按钮上依赖共享 transition；透明度绘制在父层时必须在父层接入契约。
- 共享默认只过渡 `color`、`background-color`、`border-color`、`box-shadow`、`opacity`、`text-decoration-color`、`filter`。hover 进入使用 `--wd-motion-hover:240ms` / `--wd-ease-hover:cubic-bezier(.16,1,.3,1)`，离开使用 `--wd-motion-hover-out:360ms` / `--wd-ease-hover-out:cubic-bezier(.3,0,.2,1)`；宿主在 hover / 键盘 focus 时切换共享变量，文字与图标叶节点继承同一节奏。这是 2026-10-21 用户确认的“弹性灵动”方向，进入快、离开柔。组件与页面 CSS 只声明视觉状态，不再写 `transition`、`transition-property`、`transition-duration` 或缓动；禁止 `transition: all`。
- `2026-10-26` 表格行与表头并入同一契约：`tr` / `td` / `th` 与 `[role=row]` / `[role=cell]` / `[role=columnheader]` / `[role=rowheader]` 同时获得过渡属性与 hover 变量切换，密集列表的行底色、焦点环因此不需要页面局部 `transition`。电站列表（`src/pages/plants/`）是首个使用方。
- JS 动画必须调用 `motionDuration(token)` / `motionEasing(token)`，不得硬编码毫秒或 `cubic-bezier`。CSS 与 WAAPI 共用同一组 token；减少动态效果时由共享层压到 `1ms`，并关闭位移、旋转、缩放和鼠标跟随。
- 文字与图标联动时，最深层可见文字叶节点承担一次淡变；嵌套 `.wd-control-label` 不重复计时。中性图标走共享状态遮罩，原始彩色图标不改色。
- 图标状态遮罩（`::before` / `::after`）是独立图层，不能继承宿主的 `transition`，必须在共享层单独声明同一 hover 节奏；它们与文字、`<img>` 必须同步渐入渐出，不能瞬间切换或出现黑灰中间态。伪元素选择器不能写进 `:is()` / `:where()` 的参数列表，否则整条规则会被解析器丢弃、退回浏览器默认 `0s`。
- 折叠只让 `.wd-disclosure-icon` 内的原始实心箭头和精确路径遮罩旋转，宿主不旋转；展开朝下、收起转向 `-90°`，变换原点 `50% 54%`，时长 `--wd-motion-disclosure:380ms`。支持中途反向，不通过替换 SVG 瞬间切换。
- 折叠内容的高度动画必须使用共享 `bindDisclosure()`，并在收起结束时同时把 margin、padding 收到 `0`。`box-sizing:border-box` 不能让元素实际高度小于 padding 与 border 总和；只动画 `height` 会让底部停在 padding 高度，再因透明度继续下降形成“卡一下”的残影。内容需要固定 padding 时优先使用无内距 wrapper 做高度动画；页面不得复制只改 `height` 的局部实现。只服务横向布局的 `ResizeObserver` 必须按 `contentRect.width` 过滤，不能让折叠产生的高度变化逐帧触发尺寸读取和样式写回。
- 持续循环的状态图标使用 `--wd-motion-ambient:3200ms` 与 `--wd-motion-ambient-stagger:180ms`，通过弹性生长、短暂停留和柔和淡出形成一轮，不使用高频闪烁。只对少量状态图标启用，密集列表默认保持静态；`prefers-reduced-motion` 时必须取消循环并直接显示静态终态。
- 图标按钮不得用 `filter: brightness()` 等局部提亮伪造 hover；颜色状态通过共享遮罩与 token 表达，避免与遮罩交叉淡化叠加出闪烁。`Add tab` 是当前已修正的实例。
- Workspace tab 的颜色反馈使用 hover 节奏；宽度、`flex-basis` 与内边距进入 `280ms`、退出 `220ms`，文字/图标切换 `110ms`，关闭标签自身的收起动画 `260ms`（离开缓动）。调用方不复制时长。

| 场景 | 当前时长 | 共享 Token / 缓动 |
|---|---:|---|
| hover 进入，颜色/下划线/微光淡变 | 240ms | `--wd-motion-hover` / `--wd-ease-hover` |
| hover 离开，回到默认色 | 360ms | `--wd-motion-hover-out` / `--wd-ease-hover-out` |
| 分类收起/展开 | 380ms | `--wd-motion-disclosure` / `--wd-ease-disclosure` |
| 状态图标循环入场 / 柱间错峰 | 3200ms / 180ms | `--wd-motion-ambient` / `--wd-motion-ambient-stagger` |
| 设置 / 确认弹窗入场 / 退场 | 背景 220ms、内容 300ms、窗口 360ms；统一退场 420ms | `--wd-motion-modal-backdrop-in` / `--wd-motion-modal-content-in` / `--wd-motion-modal-in` / `--wd-motion-modal-out` |
| 浮层展开 | 320ms | `--wd-motion-panel` / `--wd-ease-panel` |
| 浮层收起 | 200ms | `--wd-motion-panel-exit` / `--wd-ease-hover-out` |
| toast 文字淡入 / 位移动画 | 320ms | `--wd-motion-panel` / `--wd-ease-panel` |
| toast 文字淡出 / 位移动画 | 200ms | `--wd-motion-panel-exit` / `--wd-ease-hover-out` |
| Workspace 标签关闭 | 260ms | `--wd-motion-tab-close` / `--wd-ease-hover-out` |
| Workspace 标签拖拽换位 | 220ms | `--wd-motion-tab-out` / `--wd-ease-tab-in` |
| 图表首次进入可视区 | 900ms | `--wd-motion-chart` / `--wd-ease-chart` |
| 柱形逐项延迟 | 每项 35ms | `--wd-motion-stagger` |
| 点击刷新图标转一圈 | 640ms | `--wd-motion-refresh` |
| 工单编号单次扫光 | 680ms | `--wd-motion-sheen` / `--wd-ease-sheen` |
| 内容自适应增高 | 280ms | `--wd-motion-content-grow` / `--wd-ease-content-grow` |
| 底部内容收缩后的滚动跟随 | 280ms | `--wd-motion-content-grow` / `--wd-ease-content-settle` |
| switch 滑块 / 分段胶囊 | 600ms | `--wd-motion-switch-thumb` / `--wd-ease-switch-thumb` |
| switch 轨道变色 | 480ms | `--wd-motion-switch-track` / `--wd-ease-switch-track` |
| 设置导航选中层 / 页面交叉淡变 | 260ms | `--wd-motion-view-switch` / `--wd-ease-view-switch` |
| 设置旧页淡出 / 新页淡入 | 同步 260ms / 0ms delay | `--wd-motion-view-switch-out` / `--wd-motion-view-switch-in` / `--wd-motion-view-switch-delay` |
| 深浅主题整体淡变 | 620ms | `--wd-motion-theme` / `--wd-ease-theme` |
| 顶部 overscroll 回弹 | 640ms | `--wd-motion-pull-rebound` / `--wd-ease-spring` |

- 长列表和达到高度上限的多行输入由共享 `components/scroll-feedback.js` / `.css` 提供滚动视觉。原生滚动优先：实际 viewport 的 wheel 监听必须是 passive，普通滚动与边界回弹都不得 `preventDefault()`；共享层无论 `elastic:true / false` 都必须给 viewport 添加 `.wd-scroll-feedback-viewport`，以 `overscroll-behavior:contain` 防止滚动链。`elastic:false` 只关闭 pull surface、内容位移和回弹逻辑，不得连滚动链隔离一起省略。只有覆盖视口的视觉轨道可以归一化 `deltaMode` 后消费滚轮。视觉滑块是 DOM 层：默认 `6px`、hover `8px`；颜色与宽度按共享 `240 / 360ms` 进入/离开节奏，轨道宽度保持 `10px`，不引发布局槽位变化。轨道顶部从固定表头下方的数据起始线开始，底部与内容区底边保留 `10px` 安全留白，并由轨道自身裁切；滑块位置由滚动同步并支持拖动。滑块在每个 rAF 读取当前 `scrollTop`，普通滚动和回弹阶段都不得暂停同步。默认上下 overscroll 先经过约 `4px` 粘滞区，再逐步显示最高 `16px` 的主题背景空白；Inverter settings 使用 `wheelDeadZone:1.5` / `wheelPullRatio:.08`，第一格滚轮即产生约 `3–4px` 可见反馈。越界过程中滑块同步收缩，松手回位使用上表共享 spring 缓动，滑块长度也沿同一时间轴恢复；减少动态效果时不显示位移与收缩动画。任何反方向滚动都必须立即结束 pull、允许当前滚轮继续驱动原生 viewport，不能为了回弹继续吞掉输入。固定高度的多行输入显式使用 `elastic:false`，隐藏原生滚动条、保留滚动链隔离并让滚轮优先滚动文本；Service Ticket 顶层与楼内回复输入都按此接入。底部内容真实变短时由共享 bottom-scroll guard 使用 `--wd-ease-content-settle`（`cubic-bezier(.4,0,.2,1)`）跟随新底边，避免复用快速起步的 content-grow 曲线造成首帧大幅位移。
- 圆角弹窗和面板内的滚动视口应铺到面板内边界；`bottomInset` 只控制轨道与滑块的裁切安全区，内容尾部 padding 单独控制最后一行留白。两者可由同一局部变量取值，但不能再给 host 添加固定底部 padding，否则会在初始态形成卡片下方的空带，并在滚到底时叠加成双倍间距。具体 inset 由圆角和页面契约决定，不把某个页面的 `22px` 误升级成全站固定值；验收同时检查初始态、滚到底、窄屏和轨道边界。

### 玻璃按压反馈

| 宿主 | hover | 按下 | 按下相对 hover |
|---|---:|---:|---:|
| 普通玻璃 | `1.025` | `1.065` | 至少 `4%` |
| 正圆玻璃（`.wd-glass--disc`） | `1.07` | `1.18` | 至少 `10%` |

- 按下 `--wd-motion-glass-press`（当前 `110ms`）快速起步，松开 `--wd-motion-glass-release`（当前 `420ms`）缓慢回落；hover 进入使用 `--wd-motion-glass-hover`（当前 `300ms`）。离开 hover 回到原尺寸。带极小的非等比液态拉伸，但不能夸张变形。玻璃缩放沿用自身节奏，不随 hover 颜色的 240/360ms 变量改变。
- 36px 圆钮按下外径约 `42.5px`；快速点击（约 20ms）也必须明显可见，不能只看慢速长按或代码断言。验收同时覆盖真实指针快速点击。
- 缩放锚点是宿主自身物理中心，由 `.wd-glass.wd-glass { transform-origin:center }` 统一保证；页面级 `.node` 等规则不能覆盖。缩放只改变视觉矩阵，`offsetWidth` / `offsetHeight`、布局槽位和命中区不变。
- 缩放只属于可交互玻璃。纯展示、点击没有跳转的玻璃表面在注册时传 `interactive:false`，共享材质加上 `.wd-glass--static`，保留材质、hover 光晕与指针跟随，但 hover / 按下均保持 `scale(1)`、布局盒不动；页面和组件不得用局部 `transform:none` 规避。首页 `Connected devices` / `Self-consumption` 是当前实例；`Sites online` / `Needs attention` 等可点击卡仍按普通玻璃缩放。默认 `interactive:true`，既有控件不需要声明。
- 复合容器固定为 `1`：顶部 `.wd-glass-chrome` 整组、`.wd-glass--surface` 弹窗/浮层。内部独立的玻璃日期框、月份圆钮、Apply 等仍按自身状态缩放；点击面板空白或内部任意位置都不能带动大卡片。规则在共享材质中实现，新增浮层自动继承。
- 减少动态效果与粗指针设备直接复位。


### 载入状态

- 载入占位只覆盖真正等待远端或派生数据的区域；静态外壳（侧栏、顶栏、工作区标签、已装配的搜索与快捷入口）立即显示，不等待字体或卡片数据。没有真实等待时不制造 Loading，不伪造进度或延迟。
- 区域通过 `data-skeleton="chart|status|links|text|service-card|table|organisation|organisation-tree"` 标记，由共享 `components/skeleton.js` 的 `mountSkeletons()` 统一挂载；页面不另写骨架条、扫光或逐卡计时。复杂卡片必须使用与其真实内容坐标匹配的命名 profile，不能用从宿主 `0,0` 开始的通用 `text` 轮廓近似；Service Ticket 的 `service-card` profile 固定在真实 `18px` 内距与标题 / 摘要 / 分隔线 / Footer 坐标。Organisation 使用 `organisation` / `organisation-tree`：前者对齐 64px Logo、标题 / Company ID、六项元数据、Team 标题与人员行，后者对齐 34px 公司树行；不得恢复 `status` / `text`。多区域在同一帧进入 pending，使用一个共享 stagger，避免各自错峰显得嘈杂。
- 内容在 `--wd-motion-skeleton-delay`（当前 `140ms`）内就绪时绝不绘制骨架；超过阈值才让骨架与原内容在同一重算中切换。快速加载不得闪骨架，也不因为字体晚到而延长骨架。
- 骨架层绝对覆盖宿主，继承真实圆角、描边、玻璃与尺寸，只替换内容可见性；不改变卡片边界、布局槽位或滚动高度，淡出后内容不跳动。骨架内的条形只描述结构，不逐条动画。
- 扫光为每区域一次、直线单次通过（`--wd-motion-skeleton-sheen:1400ms`、延迟 `200ms`），不循环、不逐条闪动。退出与内容淡入用 `--wd-motion-skeleton-out` / `-in` 与共享缓动；时长集中在 `foundations/motion.css` / `tokens.css`，组件和页面不写局部 transition。
- `prefers-reduced-motion: reduce` 时仍显示真实等待的静态骨架（防闪阈值保留），但关闭扫光、淡入淡出与 stagger；骨架移除后内容立即可交互。
- 骨架存在期间宿主标记 `aria-busy` 并暂时 `inert`；结束、无骨架或组件销毁时在同一流程释放，不留下不可聚焦或不可点击的卡片。

### 其他动效边界

- 普通 hover 不移动、缩放、旋转控件和文字，不改变布局。唯一位移例外是前两张可点击状态卡内部箭头向右上移动 `2px`，卡片本体不动。
- 带圆角背景的列表行如果背景使用共享离场过渡，轮廓半径必须常驻在默认状态；状态规则只切换背景与文字色，不能让圆角先于背景消失。
- 点击展开允许高度、透明度和轻微浮层缩放，可中断、可反向；不等待动画结束才响应输入。图表标题、数值、单位和坐标轴稳定显示，曲线从左至右揭示、柱形从底部展开，首次可见播放一次，不循环、不伪造网络进度。
- 刷新只转图标一圈，容器不动，期间防重复触发。
- 主题使用一次有限的整页交叉淡入：`620ms`，包含外部 SVG、渐变和玻璃；首次载入不播放，连续切换以最后一次意图为准，减少动态效果立即到最终态。新主题快照生成期间（`data-theme-snapshot`）元素过渡统一压到 `0s`，避免把旧主题的中间色冻结进快照；`transition.ready` 后立即恢复 `240 / 360ms`。禁止全页反色、`transition: all` 或残留的临时过渡。
- `tests/verify-motion.cjs` 检查共享入口与模板加载、动态控件继承、页面无局部 transition、折叠宿主不动、唯一位移例外及深浅主题/减少动态效果。
- `tests/verify-responsive.cjs` 在 1920–420px 的 12 个宽度上检查内容居中、无横向滚动、画布/列无缩放、状态卡与业务卡 `4/2/1`、能源卡 `2/1`、快捷入口 `3/2/1`、图表与菜单不越界、刷新与周期右缘对齐、窄屏图标轨及账户/通知不重叠；同时覆盖状态卡悬停后箭头仍在边界内。
- `tests/verify-workspace-tabs.cjs` 用真实指针和键盘检查标签双向跨位拖动、活动标签与 URL 保持、拖后焦点归属、快捷键及深浅主题截图。

## 7. 布局、语义与交互

- Inverter settings 独立预览是发布壳层例外，不是新的全站页面模板：`https://inverter.carlwang.cn/` 只显示设置窗口，默认浅色，并在视口底部 `32px` 处使用共享标准按钮切换主题；主题选择只保留在当前标签页会话内。该默认值和按钮不得扩散到主站或其他页面。
- 登录与注册是认证态壳层例外，不在已登录区域中展示侧栏和顶栏：`/login`、`/login/password`、`/forgot-password`、`/forgot-password/verify`、`/forgot-password/complete`、`/register`、`/register/private`、`/register/professional`、`/register/professional/company`、`/register/professional/profile`、`/register/complete`。登录、密码确认与找回密码使用中性画布上的无卡片边框居中单列表单，表单列宽约 `360px`；`--auth-content-shift:-104px` 是唯一内容定位入口，先在可用工作区垂直居中再统一上移，注册页也不得逐页另写偏移。注册流程保留左侧品牌与插画区。认证顶栏在视口内左右撑开，品牌使用 `Title3/Emphasized`，不显示 Preview environment 标签。`/login` 默认显示 Email、Password、协议与提交按钮，`/login/password` 使用同一表单作为兼容直达页；两者标题固定为 `Sign in to WattDesk`，不在标题上方显示 `WATTDESK ACCOUNT`，不显示说明段。找回密码单页默认展示邮箱、验证码、新密码、确认密码和底部操作；`Get code` 使用共享 Primary Glass 紧凑尺寸并固定在 Email 输入框右侧，邮箱为空、未完成或格式错误时禁用，合法后才可请求测试接口并进入倒计时，`/forgot-password/verify` 复用同一表单。邮箱字段在失焦时校验格式；找回密码、个人注册和专业注册的新密码必须至少 `6` 位并同时包含大小写字母和数字，确认密码必须一致。公司 ID 输入满六位后自动查询一次，成功直接进入公司资料步骤，失败只显示一处内联错误。表单协议行到登录主按钮使用 `--auth-consent-action-gap:16px`，不得退回 `8px`。认证业务只通过 `services/repositories/auth.js` 调用受控测试 API；登录只保存 Token，不保存密码，注册和重置不得静默引导测试账号登录。认证背景不叠加蓝色径向渐变；表单复用 `.wd-edit-field--adaptive`、`variant:"adaptive"` Select、全圆端 `createStandardButton()`、圆形 `selection/check-circle.svg` 选择图标、`createModalDialog()` 与 `createScrollFeedback()`；Terms of Use 直接使用 Wattsonic Legal Statement，Privacy Policy 使用官网 2025-04-27 版本；两个法律弹窗使用共享标准标题图标，关闭按钮默认使用原始 `tab-close.svg`。正文区在固定高度弹窗内使用共享滚动反馈，滚动轨道占用独立右侧槽位；`Agree` 同步勾选触发它的协议行，`Disagree` 清除勾选，底部按钮固定在弹窗内。认证字段滚动容器必须为 focus / invalid 轮廓预留左右空间；长列表 Select 使用共享 `searchable` 模式，触发框本身是文本输入，默认只使用淡色 placeholder，focus 后立即隐藏 placeholder 并进入纯输入状态；用户直接输入过滤，浮层不得重复提供第二个搜索框；弹层与触发框同宽左对齐，选项区有约 `320px` 固定最大高度和共享滚动反馈。专业注册管理员资料页不使用内部字段滚动，允许底部按钮下移以保持链路标题基线并优先一屏完成，`Position` 与 `Telephone` 在同一行等宽。登录页底部包含版权、Download APP、Cloud Version 2.0.1、公安备案与 ICP 链接；footer 全部文案使用同一 `12 / 16` 字号和 Labels/Secondary 色。Download APP 使用原始二维码资产，并在图标旁显示 WattDesk 文字。`tests/verify-auth.cjs` 是认证路径、共享定位、控件状态、测试 API payload、弹窗几何、滚动反馈、长列表搜索、校验错误、兼容路由和窄屏的回归入口。
- 注册页使用独立的分栏规则：桌面左侧为 `500px` 上限的中性灰渐变卡片，插画来自用户导出的透明 Figma 素材 `home-assets/auth/register-art.png`，标题文案由代码生成且使用 `22px / 30px`；卡片保留 `28px` 圆角和双层阴影，但不得重复放置 logo，站点 logo 必须继续位于与登录页相同的全局左上角。右侧操作区使用与登录页相同的 `360px` 内容列和统一上移 token，不绘制分栏线、外层玻璃或预览 footer。营销 kicker、说明段落和账号类型补充说明不得恢复；成对短字段使用等宽两列：`Title + Name`、管理员资料页 `Position + Telephone`，其余注册字段使用整行宽度。账号类型区、字段区和底部操作之间统一使用约 `30px` 的内容到操作间距。移动端隐藏左侧卡片，右侧表单继续占满可用宽度，成对字段改为单列。
- 注册卡片高度以 `700px` 为桌面上限并上移 `32px`；浅色使用纯中性灰多层渐变，深色切换深灰渐变、浅色文字和更深投影，不得回到底部蓝色光晕，也不得对插画反色。账号类型卡默认和选中都不显示描边；hover 只提升中性填充，选中使用更深中性填充与共享圆形对勾。专业注册步骤条按设计稿使用人物、信息、账户三个图标及 `Superior Company / Your Company Info / Your Info` 标签；当前和此前步骤均高亮，连续底部强调线按 `1/3 → 2/3 → 全宽` 增长，不使用数字圆圈或蓝色高亮，说明文案在各步保留。进度到首个字段额外增加 `14px` 间距。三个专业注册步骤的标题顶部基线保持一致；Company ID 与 Company info 可固定底部操作区，管理员资料步骤不得产生内部字段滚动，应优先一屏展示并允许按钮下移。公司 ID 提示和公司 Logo 上传都从可见表单删除。
- 全站圆角曲线由 `geometry.css` 的 `--wd-corner-shape:superellipse(1.2)` 统一管理，当前及未来页面加载该文件。普通圆角矩形使用共享的原生连续曲线，组件保留原来的 `border-radius`；玻璃物理层、描边、状态层及伪元素继承宿主曲线，不另外裁切。**`1.2` 是用户在实际 30px 卡片上确认的视觉值，不是 Figma Corner Smoothing 60% 的参数换算。** Figma 会延长切线，而原生 `superellipse()` 始终限制在半径盒内，两种曲线不能逐点精确匹配；不得把 60% 当成指数 0.6 使用。完整 `squircle` 等于 `superellipse(2)`，在相同半径下明显压小圆角，因此不能直接作为全局值。旧浏览器忽略增强规则并保留原有普通圆角，无额外遮罩，也不牺牲投影与焦点。**原稿正圆与胶囊形必须保持原形**：顶栏圆按钮、通知、刷新为圆形，tab、工具栏、搜索、侧栏菜单和周期为胶囊；头像、圆形 hover 底和图表圆点保持正圆。`geometry.js` 的 `preserveCornerProfile` 按原始尺寸与半径识别（半径达到短边一半即饱和），只设置 `data-corner-profile`，不改实际半径；圆/椭圆也可挂 `.wd-shape-round`。新组件明确其原稿形状，不让圆形容器的规则污染内部键帽等独立矩形。严禁为平滑圆角修改半径、组件尺寸、布局或交互。
- 标准头像 `.wd-avatar` 使用共享 **1px** 内描边，描边颜色与内部填充相同；深色以中心扩散的短距离阴影表现厚度，阴影不向下偏移，浅色不显示外投影。缩写位于共享 `.wd-avatar-label` 文字层并向视觉中心下移 `0.5px`；`createAvatar()` 按直径写 `compact / small / regular` 档位，字号分别为 `9/10`、`11/13`、`14px`。不得改变头像尺寸、描边、阴影或页面布局。两种主题都不扩大布局。参数在 `avatar.css`。浅色主内容面板使用 `--wd-main-panel-shadow` 的短距离投影，但隐藏内外描边，不套用玻璃或扩大为光晕；深色面板保持原材质与 1px 内描边。
- 首页全部状态卡片和图表卡片保留原稿 **30px**，右侧整体内容底板保留 **10px**，同样使用共享连续曲线，不能为恢复视觉大小退回 `round` 或添加 `.wd-corners-original` 例外。浏览器轮廓验收：当前 `superellipse(1.2)` 在 30px 对角边界处比原普通圆角内收约 **0.97px**，肩部更紧但视觉半径仍读作 30px；直接套完整 Squircle 则向内收缩约 **4px**。38 个主要组件的半径保持不变。`verify-foundations.cjs` 检查审计表面的原始半径、实际命中轮廓、连续曲线确实生效、玻璃各层贴合，以及不支持增强时的回退；响应式后的尺寸与位置由 `verify-responsive.cjs` 单独验收。Figma 归档读数：深色首两张图表 smoothing 为 6%，浅色首两张、其余图表和主底板为 60%；`1.2` 只作为当前确认的视觉曲线，不回写或等同于任一 Figma smoothing 数值，也不改变各元素各自的半径。
- 快捷入口行间分割线为 `--wd-divider-width:1px`，Workspace 的 Statistics (coming soon) 下方隐藏分隔线；其他分组原本没有末尾分隔线的继续隐藏。不用加粗描边表示分组结束。
- 快捷入口三列的所有行都是可操作目标：Workspace 的 Plants、Service ticket、Statistics 打开各自路由，Following 的电站行进入 Plants（示例名称尚未对应真实电站 ID）。复用共享 `enhanceControl()` / `openRoute()`，支持 Enter、Space 并在当前标签内打开，不新增标签。回归见 `tests/verify-shortcuts.cjs`。
- 侧栏导航按顶层工作区标签维护独立导航记忆。每个分组离开前保存完整路由参数与页面滚动位置；Detail 和其父列表共用同一分组。从其他分组首次点击时恢复该标签上次位置；已经在该分组内时再次点击回到规范列表页，但不删除记忆。顶部标签切换也恢复对应快照。不要把记忆做成全局单例，否则多个工作区标签会互相覆盖。
- 浅色主题前两张状态卡右上箭头使用降透明度的墨色（`brightness(0) opacity(.55)`），不得使用纯黑；深色主题保持原稿状态。
- Home 以外的新页面统一以 Plants 数据页为外壳基准：根视图透明并占满右侧工作区，顶部使用固定高度的共享 `createPageHeader()` 承载面包屑与同行页面动作，正文在页头下方独立滚动。需要横向浏览大量数据、表格或设备的页面继续铺满工作区；不需要占满全屏的设置、详情和资料页使用共享 `.wd-page-content`，最宽为 `--wd-page-content-max`（当前 `1000px`）并水平居中，内部卡片和网格撑满该内容列。页面级内距使用 `--wd-page-inset`，当前默认 `24px`。内容列不能继承 Home 的 `48px` 阴影 gutter；长正文阅读列、对话框和组件可读宽度仍按各自契约处理。
- Plants Overview 详情在 `pages/plants/detail.js` / `detail.css` 内使用一张连续画布，Energy flow、Operations rail 不拆成同权重卡片。Energy flow 只保留透明的布局占位，不绘制任何渐变、背景填充、边框、圆角或阴影。详情页内距为 `32px`，画布占满页头与标签行以下的工作区高度。`Overview / Devices / Site details` 位于主导航下一行并复用 Service Ticket 的 `.wd-scope-control` / `.wd-scope-button` 完整结构：36px 胶囊、4px 组内间距、13px / 510 `Footnote/Medium` 标签；未选中为无描边 `Fills/Quaternary` 实体填充，选中为 `Fills/Primary` 与共享内描边；标签行复用 Service Ticket 工具栏的上 `16px` / 下 `14px` 留白且不绘制底部分隔线，窄屏横向滚动。玻璃只用于可操作控件，静态上下文条与 Statistics / Energy trend 不得玻璃化。两区只使用各自顶部的 `1px` 全幅不透明分隔线，桌面伪元素左右各外扩 `32px`、窄屏各 `16px`、移动端全屏 `18px`；颜色使用 `--plant-overview-separator-color`，避免纵向渐变背景把半透明线叠出不同视觉粗细。不画左右 / 底部边框，不使用圆角外框、实底面板或底部填充；Statistics 上下内距 `20px`、左右 `0`，Energy trend 顶部 `20px`、底部 `0`。趋势内部使用 `40px` 标题行、自适应绘图区和独立 `18px` 时间轴行；不显示常驻纵轴刻度或大面积图例，多序列通过 `Metrics` 菜单和局部共享玻璃读数表达。
- Plants Overview 只有一台设备时隐藏整个设备切换轨并回收画布；多台时显示，默认选中设备顺序第一项，当前设备写入 `?device=`。运行状态、通信、天气、地点与本地时间四项保留，但 Plant context 不使用背景面板或圆角，信息以图标 + 值直接落在画布上。桌面优先保持四项同一行；宽度不足时由地点文字自适应收窄，只有 `≤900px` 才切换为顺序展开。状态与通信的名称、图标和语义色必须复用 Plants 列表的 `HEALTH_META / CONNECTION_META`，使用 `Attention / Normal / Unbound` 与 `Online / Partially online / Offline / Unbound`；天气和定位使用实心图标。天气 glyph 在 16px 下保持单一实心云日轮廓，不使用容易发碎的多根短射线；本地时钟按站点时区在整分钟原位刷新，并在页面重新可见时立即校准。状态条只占中间主列并停在 Operations rail 左侧；Operations rail 从状态条顶边开始，跨上下文和 Energy flow 两行，下缘与 Energy flow 对齐。`Energy flow` 删除标题与 LIVE 整行，只保留空舞台，且舞台从 Energy flow 容器顶边铺满。
- Plant context 保持现有页签 `16px / 14px` 与 viewport `8px` 顶部节奏并垂直居中；已经撤回的 `5px` 压缩方案不再有效，不得把 context 贴到页签底边。
- 逆变器默认进入 `Statistics / Today` 天视图：顶部单条横线下方分 Energy、Savings、Self-powered、Current state 四组，四边保留统一 `16px` 内距；Energy 以点阵展示购售电、电池充放、光伏和家庭用电，其中 `From battery` 使用放电量、`To battery` 使用充电量，不能让方向互换。Savings 使用胶囊 lollipop 列表，Self-powered 使用 L10 半径扇区，Current state 使用中性状态条。周期支持 `Day / Month / Year / Total`，四种视图均在本地预览中可用。
- Operations rail 使用内容驱动的三卡自适应高度，保持 `8px` 间距；顶部与上下文条齐平并填满可用列高，不再固定三行等高。三卡直接复用 `.wd-discussion-card`，18px 圆角、上下 `12px` / 左右 `16px` 内距；Fault & warning、System log、Service tickets 都使用 `20px + 6px` 紧凑卡头。没有报错、1 条、2 条和多条报错时按内容调整权重；多条报错时 Fault 与 System log 大致均分剩余高度，Service tickets 按全部 Ongoing 工单内容与剩余空间分配。三卡都不使用内部滚动或轨道，超出内容以共享 `26px` 底部渐变遮罩裁切。Fault 整卡背景仍可进入 `/plants/:id/faults` 列表，具体事件行进入带 `faultId` 的对应详情；System Log 使用固定深色磨砂终端，不再嵌套第二层终端矩形；Service Tickets 的 Overview 卡不显示 linked 计数或标题行加号。
- Plants Overview 页头收藏不挂玻璃材质，避免出现玻璃底缘；它与标题间距保持约 `4px`，图标做 `0.5px` 光学下移并与标题垂直居中。外层按钮命中区和布局盒不得位移或缩放，只放大内部图标：hover / focus `1.28`、按下 `1.38`，使用共享 motion token，缩放原点必须为图标中心。
- Plants Overview 的三个范围页签必须完全共享 `.wd-scope-button` 的字号、实体填充、hover 与按压状态。`Overview / Devices / Site details` 均使用真实按钮和 `aria-current`；Devices 进入 `/plants/:id/devices`，可见的 `Site details` 使用 `/plants/:id/site-v2`，旧 `/site` 仅保留为隐藏兼容路由且不得恢复页签。Devices 页使用扁平设备行、语义字段和 36px 共享玻璃操作，不准把设备信息塞回 Overview 的设备轨。
- Plants Devices 页沿用详情外壳，内容列宽 `1130px` 并在工作区水平居中。设备采用 Linear 式紧凑产品列表而非卡片：条目常态透明、无描边、无阴影，不复用 `.wd-discussion-card`；操作按钮或行内控件的 hover / focus 只改变控件自身，不能给整条设备行或整组底部绘制背景。相邻设备由一条 `1px` `Separators/Non-opaque` 分隔线隔开，左右延伸到工作区边缘，两端各用约 `64px` 透明渐变融入背景。设备身份区统一由 `createDeviceIdentity()` 生成并严格两行：第一行只放设备名，第二行以在线状态开头，随后是类型、产品名和运行摘要，两行间距 `10px`。设备名为 `16px / 590`，第二行为 `13px`，普通字段为 `12px` 且使用标准界面字体。桌面产品图区域固定 `120px × 96px`，图片 `object-fit:contain`、不得裁切，与内容列间距 `16px`；右上 `36px` 共享玻璃操作按钮组间距 `8px`，顶部 Add Device 使用共享玻璃胶囊。所有设备字段共用六列网格。字段顺序固定为 Inverter `Model / Hardware / Firmware / Boot / SN / Check code`、Sub-master BMS `ID / Model / Hardware / Firmware / SN`、Batteries `ID / Hardware / Firmware / SN`、Heater `Model / Hardware / Firmware / SN / Check code`；Inverter / Heater 的 `Check code` 默认显示四位明文。Battery 不显示设置入口；所有 Cluster 进入页面时默认收起，包括 `Cluster #1`。每个 Cluster 收起行的箭头左侧显示淡色模块数量，例如 `6 modules`；数量使用 `Caption1/Regular` 与 Labels/Tertiary，并与箭头组成右侧固定尾部组。Cluster 横线保持内容列原宽，行高 `40px`、标签 `14px / 590`、箭头 `18px`，hover 面左右各外扩 `10px` 且圆角 `12px`；整块 Cluster 都可点击开合，所有 SN 复制按钮独立响应，复制 SN 不得触发折叠。展开区顶部保留 `8px`，Sub-master BMS / Batteries 小节标题为 `14px / 590`，大于下方 `13px` 字段与值；两组间距 `18px`。Batteries 四列对齐 Sub-master BMS 前四列。电池行不得有 hover 背景，表头下首行额外增加 `5px` 上内距。`≤1100px` 字段三列，`≤720px` 行转单列，`≤520px` 字段与 Cluster 明细单列。stub 模式的新增、命名、替换、解绑与设置只在当前页面会话生效；live 测试模式按已登记接口执行 SN 校验、绑定、命名、替换、解绑、固件包读取和用户确认后的升级请求，失败时保留原状态。生产硬件控制、真实上传、正式权限和未登记能力不得伪造成功结果。
- 设备行操作从右到左固定为 `Option → Upgrade → Settings → Module balance → Cell balance`；不适用于当前设备的入口直接不渲染。按左到右 DOM 顺序即为其反向，Battery 为 `Cell balance / Module balance / Upgrade / Option`，Inverter 为 `Settings / Upgrade / Option`。所有行操作保持 `36px` 玻璃圆钮和 `8px` 组内间距，仅将内部图标统一提升为 `18px`。
- `Module balance / Cell balance` 权限加载不得调用整行或整组重绘。入口在权限未知时先占据最终布局位置并保持透明、禁用，权限返回允许后再按共享按钮 opacity 节奏渐显；拒绝时才移除。刷新页面不得出现“消失—出现—再消失—再出现”的循环或推动相邻按钮。
- `2026-12-01` Sub-master BMS 的长 Model（例如 `Energy Block Sub-Master BMS GEN3 2.0`）必须在自己的六列网格列内自然换行，整行高度随最长内容增长，不得用 `white-space:nowrap` 溢出覆盖 Hardware version。上下各字段继续保持原列起点，换行后也不得改变 Batteries 表头与 Sub-master 前四列的纵向对齐。Devices 的 Inverter / Heater `Check code` 默认显示真实四位值。
- `2026-12-01` Devices 行间分割线必须与拖拽占位符解耦：每张卡片常驻 `::before` 上边界线，首行 `.is-flow-first` 只把 opacity 降为 `0`；占位符前的线由相邻卡片 `::after` 常驻绘制，并通过 `:has(+)` 只切换透明度。任何状态都不能删除 pseudo content 或依赖 `.plants-device-card + .plants-device-card`，否则占位符插入会造成多条线闪断。首行切换和占位符移动使用共享 `wd-edge-opacity` 的 `220ms` opacity 过渡；浮动源卡隐藏上下边界线，避免分割线随拖动卡片漂移。
- Devices 拖动性能遵循“每帧只写 transform”：拖动开始时缓存源卡以外的卡片集合和各卡中线槽位；普通 `pointermove` 不查询 DOM、不读布局，只有跨过缓存中点时才移动占位符，并在这一次边界变化中读取旧 / 新 top、启动邻居 `280ms` FLIP。首个移动事件只能安排一次 rAF，不能同步更新后再次调度同一帧；排序成功后继续复用当前 DOM，不整页重绘。
- 旧 `/plants/:id/site` 隐藏兼容页使用共享详情页头和 `.wd-page-content` 最大 `1000px` 居中内容列（历史实现，当前可见入口见下方 `Site details 当前最终规则`）。正文顶部直接以电站名作为标题，右侧为玻璃操作区且不显示额外页面说明：查看态为 `Edit`，编辑态时电站名在同一标题位置改为自动增高文本区，默认高 `44px`、最宽约 `760px`，超长名称自然换行向下生长，短标题进入编辑时标题行高度稳定，Basic information 不再重复 Plant name；操作为 `Cancel / 蓝色主按钮 Save changes`。Save changes 与 Home 日期选择器 Apply 使用完全相同的文本按钮类路径，不加额外图标且始终可用，无修改时点击安全退出编辑。桌面使用两列等宽设置页布局：左列 Basic information、Electricity price、Installer contact，右列 Owner information、Visitor management、Plant picture。Installer company、Contact email、Alarm email recipient 与 Address 使用加宽值列；Visitor 空态保持紧凑，未接入说明只在本地开发预览显示。每个模块一张卡，去边框、去阴影，行分隔线低对比；模块标题使用 `15px` 名称样式。查看值、编辑值、单位和下拉当前值统一 `14px`，不得在同一填充框混合 13 / 14px。详情隐藏原生滚动条并只显示共享 `createScrollFeedback()`；数字输入隐藏原生步进器；Plant ID 不在页面展示；下拉信息使用自定义选择按钮和共享 Glass Surface 选项层，箭头复用 `asset-14.svg` 并旋转 90°。编辑态保持模块与右侧控件几何稳定，focus 使用更亮中性填充与浅中性轮廓。告警通知使用共享 `createToggleSwitch()` 的真实 switch。Danger zone 只在编辑态出现并横跨两列，位于资料内容底部；使用淡红背景，Delete plant 复用 Save changes 的标准玻璃胶囊结构，仅把玻璃底和描边替换为纯红色，文字始终白色，hover / focus 只在红色族内提亮。校验错误写回行内并聚焦首错。已保存值仅保留在当前 Plants 页面会话；上传、访客、属主权限、删除和后端写入未接入时必须保持明确预览边界。
- `Site details 2` 是历史名称；`/plants/:id/site-v2` 现已作为当前可见的 `Site details`，不再与旧页并列显示第四个页签。以下旧对比页视觉与内容要求仅用于追溯，当前入口、页签和最终覆盖以本节 `Site details 当前最终规则` 为准。
- `Energy trend` 使用真实多序列图表，不显示可见标题和标题旁参数行。左侧动作组先放系统切换（存在时），再放 `Metrics / Cells`；右侧放时间导航、日期、Reset、导出和全屏。Inverter Metrics 使用线上分组卡，Battery / Heater 使用扁平列表；Battery Cell、Balance status、簇过滤、设备号、完整名称、采样、Realtime、空错态、Fault、换机、全屏拆分、标签和导出均以下方 2026-12-01 条目及 [Energy trend 功能契约](./docs/ENERGY-TREND.md) 为准。旧的 `Metrics` 永远居中或最左、系统 Select 位于指标之后、`All / Default / Battery / Frequency` 假分段、隐藏折线、按来源 ID 固定 Self-powered 标签等中间态全部不得恢复。
- `2026-12-01` Energy trend 日终收口：Battery / Heater 的已知字段必须使用 `trend-field-meta.js` 的线上完整名称、单位和语义色，例如 `SOC(%) / CCL(A) / Max. Cell(V)(ID) / Power(W) / Heating Power(W)`；未知字段才回退 `legendName`。`Max/Min Cell`、`Max/Min Temp.` 的设备号与数值同 point 对齐，设备号数组不得成为独立折线。Metrics 没有指标变化时只开合不得请求；超过 `24` 条曲线使用一次 line-group 揭示；按站点时区缓存时间格式化器。刷新失败时必须清空旧 SVG、读数、Fault / 换机层、Cell 快照和拆分卡，隐藏旧 Balance 轨并禁用导出。
- `2026-11-30` 日期选择器日历底部保留 `10px` 净距，日历日期与下方分割线不能贴靠；该间距通过同步收紧顶部内距维持 433 / 460px 面板高度。
- `2026-11-30` `Metrics` 菜单按线上截图收敛为桌面最多四列、卡片等高：直接指标占整行，带相数据的子项按原始 label 与等宽按钮成组；无标题的 Battery 成对行、Grid Load / Grid-Tied Inverter 三相行也必须保留成组，不能拍平成整行。组顺序固定为 PV、Genset、Grid(Meter)、Backup Load、Status、Battery、Inverter AC、Grid Load、Grid-Tied Inverter。指标行不显示行首色点和单位，文字使用线上 alias / name；选中态复用页面页签的 `.wd-scope-button.is-selected` token：`--wd-fill-primary`、`--wd-label-primary` 和 `1px --wd-label-quaternary` 内描边，不再使用 `#606060`。`Clear / Select all` 共用中性玻璃按钮，原生滚动条隐藏，只保留单个共享滚动轨道。指标原色与 alias 以 `pages/plants/trend-field-meta.js` 为准；单电池标题为 `Battery`，双电池才拆分 `Battery #1 / Battery #2` 并保留 Power 行。新增标签按钮与标签同为 `28px` 高。
- `2026-11-30` Metrics 桌面宽度上限 `1150px`，浮窗从触发点向右展开后按共享 `offsetX` 左移 `30px`（当前圆角）并保持在工作区内，不得贴视口左缘。卡片为无描边圆角表面，底色使用 `5.5%` 中性墨，`Clear / Select all` 左侧与首卡内容线对齐；组头图标、组标题与子组标签统一使用 `Labels/Secondary`。子组标签使用 `11px / 590`，选项文字使用 `13px / 510`，所有标签必须无省略号。接口 `groupName` 优先，`Inverter Frequency` 位于 Backup Load，`Grid Frequency` 位于 Inverter AC；`dgLight=0` 隐藏 Genset，单电池 `bat2PowerTotal` 作为 Battery Total Power 置顶。
- `2026-11-30` Energy trend 的慢加载必须可读：超过 `700ms` 显示 `Loading Energy trend`；Fault / 换机辅助请求最多阻塞主图 `1200ms`，超时后主时序先提交，辅助数据晚到只更新绝对叠加层。接口失败时错误文案和共享 Retry 必须真实挂在绘图区内；只有 `data-trend-state="error"` 而没有可见错误面板属于回归。接口成功但当前范围无读数时，正文动作是 Reset，必须恢复电站时区 Today、清空缩放与当前标签、恢复设备默认指标并重新查询；指标全部取消时也必须显示同一个 Reset，不能只提示选择指标而留下无操作入口的空态。
- `2026-12-01` Tag Add / Edit 弹窗统一使用共享窄版 `640px` 宽度，窄视口以 `calc(100vw - 40px)` 收边。两种状态共用标准 Modal 标题体系：Add 标题图标为加号、Edit 为编辑铅笔，均使用 `Labels/Secondary` 与标准 `40px` 中性底托，不显示说明副标题；Tag 专用 glyph 收为 `18px`，不能再套普通 Modal 的 `22px` 内图标。Tag name 为外置标签 + `36px` Adaptive 输入面，打开时不自动聚焦。正文左右 `22px`、底部无额外 padding；选择卡片复用 Metrics 的无描边卡片、图标、`11/590` 组标签、`13/510` 选项与页签式选中态（`--wd-fill-primary / --wd-label-primary / 1px --wd-label-quaternary`）；滚动轨道通过共享 `railGutter:4` 定位到正文右槽，不覆盖 viewport 或卡片，并启用共享上下回弹。选择区最多显示两整行卡片，按真实行高裁切，底部不得露出半卡或额外空白；弹窗卡片按自身内容高度贴合，不得被同排较高卡拉伸成空白底面，Metrics 菜单本身仍保持同排等高。Edit 的 Delete 位于标题栏右侧关闭按钮前，底部 Cancel / Save 整体居中。
- `2026-11-30` Energy trend 最新读数规则覆盖前文“1/2/3 列 + N more”以及后续固定列数中间态：读数按 Metrics 卡片分组，组顺序和组内字段顺序与 Metrics 保持一致。列数按数据量自适应：少量 1–2 列、中等 3 列、全选等密集数据最多 4 列；同一组过长时允许在列尾续排到下一列并重复组头，不能因整组原子布局留下参差空白。完整渲染全部选中值，不得截断或显示余量计数。名称使用共享 `--plant-overview-ink-secondary` 灰阶、`12px / 510` 单行显示，禁止纯黑/纯白、换行和 ellipsis。浮窗优先位于图表上方，横向限制在绘图区内，避免被左侧内容区裁切并保证十字线完整可见；高度上限为视口可用高度。主折线使用线上字段语义色；深色模式显示色使用 `oklch(from 原色 max(l, 0.64) c h)` 和 `.82` 不透明度，对每个语义色单独保证最低亮度，不能统一混白、整体提亮或降低为灰色；浅色模式直接使用原色和 `.72` 不透明度。交点色点继续使用完整原色。当前时刻线为 `1px` 主文字色实线、透明度约 `.72`，并用 `removeAttribute("hidden")` / `setAttribute("hidden","")` 控制 SVG 可见性。非等比 SVG 中的交点使用按横向 / 纵向比例补偿的 `ellipse rx / ry`，屏幕包围盒必须保持正圆；不能直接放大 `circle` 的 `r`。
- `2026-11-30` Energy trend 周期标签与轴端点按真实范围显示：同一天只显示 `Today` / `Yesterday` / `Nov 29`，完整月显示 `Nov 2026`，完整年显示 `2026`；Previous / Next 按日、月、年日历单位移动，不能按毫秒时长平移。时间轴首尾直接取查询区间边界，不能取最近采样点；日内视图使用 `HH:mm:ss`，多日视图的首尾标签同样显示秒并准确落在 `00:00:00` / `23:59:59`。设备换机标记图标位于绘图区垂直中心，竖线贯穿绘图区。
- `2026-11-30` Energy trend 图标与节奏最终校准：下载图标使用 `20px` 图形盒，全屏图标使用 `13px` 图形盒，以抵消两份 SVG 不同的内边距并得到一致光学大小；绘图区下移 `7px`，图表框上 / 下留白约 `7 / 8px`；缩放条下移 `8px`，时间标签位于 `top:14px`，缩放条到时间约 `5px`。标签行保留 `4px` 下外边距，标签胶囊及新增按钮间距为 `8px`。该条覆盖上文“导出和全屏均为 16px”、旧 `4px` / `10px` 标签间距和旧纵向位置描述。
- Energy trend 未选中标签与新增按钮文字使用共享 `--wd-label-secondary`，与当前未选中的 `Overview / Devices / Site details` 页签文字一致；hover / focus 提升为主文字色，选中标签继续使用灰实底白字。
- Energy trend 折线按单位共享缩放，并在近似重合时启用分层位移：同单位系列共享 min/span，重合系列使用不同的 `center` 和压缩后的 `amplitude`，密集 Cell 图使用更小的 lane span。每个数据点映射为 `center + (normalized - .5) * amplitude` 后绘制，浮窗仍读原始值。曲线使用平滑 cubic，Inverter、Battery、Heater、Cell 共用同一实现。
- Energy trend 标签点击切换采用原位更新，不重建标签列表：保留同一 `.plant-overview-trend-tag-item`、玻璃材质与 Add 按钮 DOM，仅同步选中类、`aria-pressed` 和编辑入口。标签宿主固定 `wd-glass--no-scale`，不叠加共享玻璃 hover/press 缩放。宽度变化使用共享 280ms 内容生长动画，避免整排按钮与新增按钮抖动。
- `2026-11-30` 任何已挂共享 Glass Surface 的按钮在切换状态图标时，只允许替换对应 glyph 节点；禁止用 `textContent`、`innerHTML` 或 `replaceChildren()` 清空宿主，否则会连 `.wd-glass-material` 一起删除。全屏、折叠、播放和异步状态图标均适用。
- `2026-11-30` Energy trend 时间缩放条直接复用 Inverter settings SOC 范围条的样式与交互细节，唯一色彩例外是选中区间使用中性灰而非主题蓝：24px 透明命中区，默认 4px、轨道 hover 或手柄 focus-visible 时增至 8px；16px 共享玻璃双端手柄无内部小点，在轨道 hover / focus 时同步 spring 放大。点击轨道移动最近端点，拖动连续更新，松手刷新；方向键逐点、Page/Shift 粗调、Home/End 到边界。手柄 hover / focus 显示跟随的共享 Glass 时间浮窗，离开或 blur 后关闭，拖拽期间保持显示；focus-visible 不得再绘制黑色外圈 outline。该条覆盖上文中“拖动完整窗口平移”的旧描述。
- `2026-11-30` Energy trend Fault 叠加只显示红 / 橙事件区间条，不再显示 `Fault & warning` 标题、空态文字、灰色底板或内描边；事件条位于图表顶部不参与网格布局的绝对叠加层，无可见事件时隐藏该层。重叠的报错区间必须自动分配到不同泳道并向下展开，不重叠事件复用可用泳道；同一时刻的零时长报错也必须逐条占用独立泳道，不能叠成一条。Fault 区域总高度固定 `28px`，泳道增加时只把事件条变细并在固定高度内均分，每行有轻量虚线引导；不得用增加轨道高度表达更多报错，且不得改变画布、折线图、缩放条、标签或 Statistics 的位置。Fault / 换机事件浮窗挂在 portal 中，左侧字段名与右侧值统一使用主文字色，并通过 `placement:"above"` 放在线图上方。事件浮窗打开时必须清除折线读数、十字线和固定状态；悬停事件条期间图表 pointermove 不得重新打开读数。
- `2026-11-30` Energy trend 任意分图入口都同时进入全屏并创建该分组。主图与全部有数据的拆分卡共享同一时间域和唯一时间轴，卡片不重复时间轴；任一图 hover / focus 必须把同一时间索引同步到主图和所有拆分卡，并同时显示各自的紧凑 Glass 读数浮窗。唯一时间轴标签与首排拆分卡之间保留净距，不能重合。拆分卡右上放大 / 关闭图标使用 `15px` 图形盒；组指标浮窗最大宽度 `500px`。Status 拆分卡在 `errorFault` 有效时复用固定 `28px` Fault 区域；单泳道最大 `14px`，多泳道自动变细，不能压入布局或拦截共享 hover。
- `2026-11-30` Energy trend 的拆分卡只属于全屏模式。普通 Overview 不允许保留或操作常驻拆分卡；点击任意分图图标直接进入全屏拆分。退出全屏时清空分组、放大状态和拆分浮层，恢复单主图，拆分状态不能带回普通页面。
- `2026-11-30` Energy trend 全屏进入使用共享 motion token 的约 `200ms` 轻缩放和 `7px` 模糊；图标、状态与无障碍属性立即更新。`prefers-reduced-motion` 下取消模糊、缩放与淡变。
- `2026-12-01` 以上退出全屏规则由本轮覆盖：先复制当前全屏视觉快照，再把真实 section 立即恢复进原 grid 占位；快照只做原地 opacity 交叉淡出并在 `120–160ms` 后移除，禁止缩小、位移、逐帧 blur、非等比压缩，或等动画结束才恢复布局。快照必须 `inert`、`aria-hidden`、无指针事件；焦点在快照清除后恢复。进入全屏的既有轻放大与 `7px` 模糊保持不变。导出 busy 时下载图标和旋转环统一 `Accents/Blue`、opacity `1`。
- `2026-12-01` Energy trend 全屏拆分网格必须按卡片数自适应：1 张跨满宽，2 张等宽均分，奇数最后一张跨整行；行高在可用区域中等分，卡片等高并拉伸到拆分区域底边，不留右侧或底部无意义空白。全屏浮窗在绘图区 / 拆分卡内垂直居中，横向按曲线走向选择竖线另一侧并紧邻数据点；主图和多指标拆分卡保持约 `10–12px` 安全间距，单指标拆分卡当前 `6px`，不得吸底、漂到外缘或覆盖竖线。拆分浮窗复用共享 Glass Surface，内容更新只替换内部 body，禁止删除 `.wd-glass-material`；宿主必须 `isolation:auto`。拆分卡片 hover / focus 不改变边框颜色，不出现黑边；主图与拆分图数据线宽 `1.6px`。
- `2026-12-01` Energy trend 的 Battery / Heater 使用扁平指标模式：浮窗宽度约 `340px`，Metrics 为单个无分组卡片的纵向列表，不显示组头、组图标或分图入口；指标顺序以线上接口图例顺序为准，已知指标使用线上前端可读名称，未知指标回退接口名称。折线读数同样为单列无分组，并沿用同一顺序。Inverter 的四列分组卡、组子项和分图规则不受此条影响。首屏折线只渲染当前 `defaultShow` 指标集合，菜单勾选和实际序列必须一致。
- `2026-12-01` Battery / Heater 的 Metrics 菜单继续约 `340px`；折线读数独立使用 `max-content`，最小 `220px`、最大 `280px`，避免固定宽度造成标签与数值间的大段空白，同时保证全部指标名完整。
- `2026-12-01` Battery Metrics 使用重要项整行、相关项两列的混合布局：SOC、Voltage difference、SOH、Power、Fault & Warnings 等独立指标占整行；接口中相邻的 CCL / DCL、Max/Min Cell、Current / Voltage、Max/Min Temp、Total Charged/Discharged 两两等宽排列。配对只在相邻同类字段之间发生，不能重排接口顺序或强行把所有指标塞成双列。Heater 保持全单列。
- `2026-12-01` Battery Cell chart 使用独立趋势模式：系统选择显示 `(Cell)` 条件，控制按钮文案为 `Cells`，普通 Tags 隐藏。数据菜单使用与 Metrics 相同的选中态，顺序固定为 Module voltage、Cell voltage、Balance status、Cluster SOC、Module balance。模块选择同样复用指标行样式并固定三列，最多同时保留最后点击的三个模块。24 节电芯以同模块语义色的独立折线呈现，Cell voltage 与 Cluster SOC 默认开启。Cell 读数使用顶部时间、Cluster SOC 摘要和模块卡；每张模块卡内完整显示 Module Voltage、可选 Module balance 状态及两列 24 节 Cell。均衡 Cell 不回退为独立列表，而是在对应行使用 `color-mix(Accents/Red 16%, transparent)` 一类主题化柔和红底高亮。模块卡使用中性半透明内表面，三张卡按可用宽度均衡排布，窄屏回落一到两列。
- `2026-12-01` Cell balance 从 `POST /tsd/bat/cell/balance` 读取，选中后在各主图上方显示 `64px` 状态轨并让出主图高度。状态轨不显示左侧标题，只用一个个水平线段表示连续均衡区间，不能把 0/1 状态连接成折线；每个模块使用一条 lane。hover / focus 使用共享 Glass Surface 显示 `Balance Function`；不显示 `CELL / FROM / TO` 表头，每行左侧为 Cell 名、右侧为合并时间范围，开始取 `metadata.startTime`，结束取 `metadata.endTime`，无结束时显示 `--`，多模块时 Cell 名包含模块名。标题右侧使用绿色 `cell-balance` 语义图标，浮窗位于轨道下缘外侧，不能盖住正在 hover 的状态段。多簇 Battery 把簇选择收进左侧 `System / Cell` 分段控件：默认选中真正未过滤的 `System`，System 文字右侧显示小三角；簇菜单必须复用共享 `.wd-menu-list` 和 36px `.wd-menu-row`，固定先列 `System`，再按接口顺序列每个 Cluster。面板沿用共享 `popover--menu` 内距与圆角，不能把 row 直接挂在带 `gap:10px` 的 `.wd-menu` 下。选中簇后将 System 段文字改为该簇名，普通时序 / Battery 导出携带 `bcuSn`；选择 System 时清空 `bcuSn` 并恢复 System。不得再放独立 Cluster Select。Cell 簇选择位于 Cell 菜单并把同一簇传给 Cell / Cell balance。Cell 导出固定使用 `BATTERY_MODULE + bmuSns`。Realtime + Cell 在图表右上显示最新 SOC、模块电压、模块均衡状态与全部电芯值，轮询时原位更新。共享 `chart-primitives.js` 统一 SVG 节点和静态 readout 构造；业务页面只负责坐标、数据与布局。
- `2026-12-01` 图表性能以显示像素预算而不是原始点数决定绘制成本。共享 `components/chart-primitives.js` 的 `createSampledSmoothPath()` 接收原始 values、宽高、`maxPoints` 与 `mapY`；超过预算时按连续非空段分 bucket，每段保留首尾和局部 min/max，再生成 cubic path，null 仍保持断线。Energy trend 主图和全屏拆分图的预算统一为 `clamp(plot.clientWidth * 1.1, 96, 1200)`，原始数据始终保留用于 hover、浮窗、键盘、CSV 和接口导出，不能把降采样后的数组写回业务 DTO。`plot.dataset.pointCount / renderedPointCount / renderSampling` 与每条 path 的 `data-source-point-count / data-rendered-point-count` 是可观测契约。对于大数据，scale extent 和重合检测采用单次扫描与固定上限抽样，禁止 `Math.min(...largeArray)`、全量 flatMap 或 `series² × pointCount` 两两全扫。
- `2026-12-01` Cell 读数浮窗宽度跟随选中模块数量：1 / 2 / 3 个模块分别为 `520px / 620px / 720px`，并始终受工作区宽度约束。模块大卡不使用 border、box-shadow 边缘光影或全包围描边，只保留背景；顶部圆角 `12px`、底部圆角 `7px`。Cell 区为两列均分，小矩形填满列宽，列间约 `10px`、纵向无 gap，每个小矩形保留 `1px` 底边。均衡态背景四角统一 `5px` 圆角；非均衡态只使用上方圆角。紧凑尺寸下 Cell label 与三位电压必须完整显示。Balance Function 使用内容宽 `max-content`，最大宽 `440px`，body 最大高 `285px` 并内部滚动；浮窗底部贴近状态矩形顶部上方约 `8px`，状态轨层级高于控制行。
- `2026-12-01` System / Cluster 菜单属于共享选择菜单，选中项右侧必须显示 `home-assets/icons/selection/check-circle.svg` 的圆形对勾。该图标只使用单一 CSS mask，不添加宿主圆角、边框或内阴影；普通菜单的 tickle 勾线不得出现在该菜单。
- `2026-12-01` Energy trend 固定读数的关闭按钮使用 `20×20px` 圆形 Glass Surface，内部 `tab-close.svg` 图形盒 `10px`，玻璃宿主圆角 `10px`。按钮需要独立挂载和释放玻璃材质；图表拖动捕获必须忽略读数浮窗内部的 pointerdown。
- `2026-12-01` System / Cluster 菜单必须继承宽浮窗的 `_autoOutside`：调用 `registerPanel()` 时只给 `align:"start"` / `radius:30`，不能再传 `offsetX:0`。共享定位中有限 `offsetX` 是覆盖信号；0 也会阻止自动外移，导致菜单与触发按钮齐平。
- `2026-12-01` Battery 的 System/Cluster 菜单仅在簇数量大于 1 时存在。单簇或无簇时不渲染 caret、不开放菜单，system 段只显示 System；有多个簇时才显示 `System / Cluster #1 / Cluster #2...`。Cell 数据菜单内的簇选择也遵循 `> 1` 条件。
- `2026-12-01` Balance 浮窗采用“先测量、后显示”：内容写入并取消 `hidden` 后先设置 `visibility:hidden`，用实际宽度和高度计算最终位置，再设置 `visibility:visible`。默认 CSS 使用 `top:0;bottom:auto` 且保持 hidden，不能保留旧的 bottom 锚点作为第一帧位置。
- `2026-12-01` Balance Function 内容表不显示 `CELL / FROM / TO` 表头。时间是单一合并范围：开始 `YYYY/MM/DD HH:mm`，同日结束只显示 `HH:mm`，跨日结束显示完整日期时间，分隔符 `–`；列距约 `10px`，浮窗按内容自适应宽度。
- `2026-12-01` Energy trend 左侧动作组顺序固定为系统切换在前、指标按钮在后；右侧单独保留时间导航、日期、导出与全屏。仅两个系统条件且包含普通 System / Cell 时使用共享 `createSegmentedControl()`，显示 `System / Cell`；三个及以上条件使用共享 `createSelectControl()`。两者宽度均按内容自适应，组件样式和浮窗不得页面私有复制。切换期间保留同一 Segmented Control DOM，`Metrics` / `Cells` 宽度和文字使用共享 `280ms` 内容生长与淡变过渡。
- `2026-12-01` Energy trend 图表固定占用主绘图网格行，即使 Tags 隐藏也不能掉入 auto 行。无数据 / 错误 / 加载内容在完整图表内居中，位置统一由 `--plant-overview-state-padding:24px` 和 `--plant-overview-state-offset-y:20px` 控制；拆分图空态沿用 padding、垂直偏移归零。页面不得为 Cell 空态写局部定位。
- Plants Overview 中的 live 设备切换按产品实例而非设备类目排列：同类多台 Battery 分别显示，使用真实产品名和独立选中态。每个 Battery 内部的 Energy trend 只显示该产品的 System/Cell，不把其他 Battery 拉入选择器。选择状态通过 `subsystem` 深链接持久化，刷新、返回和子页导航保持同一产品。
- Devices / Overview 的产品顺序是电站级共享顺序。Devices 产品图左侧使用 `26px` 实心六点拖动手柄，默认透明且不占额外视觉噪声，仅在卡片 hover / `focus-within` 时按共享 hover 节奏显现；触屏常显为低对比状态。手柄垂直中心与产品图中心对齐，不贴卡片顶边。拖动中允许整行轻微中性填充，源行不能显示描边、阴影或卡片外框。源卡留在列表内使用 `position:absolute` 与 GPU transform 跟随指针，禁止在可能经过变换的祖先中使用 `fixed` 导致坐标重复和右下跳动；占位符跨过卡片中线时，邻居卡片使用共享 `280ms` / content-grow easing 的 FLIP 位移与 `.72 → .94 → 1` 透明度过渡，源卡松手后仅纵向平滑吸附到最终槽位。松手后的 `220ms` 落位动画结束前，源卡必须继续保持绝对定位、`.is-reordering` 与占位符，不能提前回到文档流造成源卡和占位符同时占高；动画完成后才替换占位符并移除拖动态。拖动卡片和占位符使用不透明 `--wd-main-panel-background`，重叠区域不得透出下方卡片。排序成功提交完整 `{subSysId, sorted}` 后，保留当前 DOM 顺序并同步详情缓存 / Overview，不得触发整页重绘或立即用可能滞后的列表响应回滚顺序；失败才恢复原序。Overview 必须直接消费同一产品数组顺序，不得再次按类型 `flatMap`。
- `2026-12-01` Energy trend 标签宽度动画必须保持单行。标签文字和内部文字按钮始终 `white-space:nowrap`；宽度回缩时让文字按钮自身收缩并裁切，不能折行。共享 Glass Surface 宿主会强制 `overflow:visible`，不得试图用宿主 `overflow:hidden` 解决折行。快速选中、取消或连续切换长标签时，设置图标与文字不得互相覆盖。
- Operations 卡标题最终文案使用 sentence case：`Fault & warning`、`System log`、`Service tickets`，三卡统一使用 `20px` 卡头加 `6px` 正文间距。Energy trend 的 Today 按钮继续复用 Home 的 36px 玻璃周期控件、日历图标和日期浮窗；Statistics 使用独立的 `Day / Month / Year / Total` 周期控件，不得把两种周期入口合并。Statistics 与 Energy trend 不保留左右内容内距。Overview 的 Service tickets 展示全部 Ongoing，Closed 不混入；空态不显示 `None`，固定单行显示 `No ongoing service tickets`，只保留文字、不加图标。空卡与 Fault 空态同为 `80px`，标题顶部 `12px`、标题行 `20px`、到正文 `6px`，文案在剩余正文区域居中后再以 `transform:translateY(-6px)` 做光学上移；`64px` 卡片及 `4px` / `10px` 历史偏移均废弃。完整 Modal 的零工单空态仍为 `No service tickets yet`。no-fault 使用更淡的 Quaternary 灰圆形对号，图标与文字垂直中心重合，文案保持 Overview Ticket 空态的三级灰和 `Footnote/Regular`，间距 `8px`，整组水平、垂直居中并上移 `6px`。Overview System Log 使用固定黑色终端卡面、SF Pro 通用字体、固定时间列和右侧内容列，不使用内部滚动；超出内容以底部渐隐蒙版裁切，不能恢复等宽字体内嵌终端或果冻条。
- Fault & warning Overview 是 Operations 通用卡头的专用例外：标题在左、`{count} alerts` 在右，卡头 `20px`、到正文 `6px`。活动行不显示左侧类型图标，也不显示系统名 / 类型说明，只保留标题和不含 `F/W` 的代码徽章；每行固定 `30px` 行高、上下内距为 `0`、左右内距 `16px`，内容列 `row-gap:0`，相邻行直接相接。0 条保持 `80px` 空态；1–2 条使用内容高度并在最后一行下保留 `10px` 内距，不得贴底或被剩余空间权重拉高；3 条以上才参与剩余高度分配。hover / focus 灰面横向贯穿卡片并保持直角；空态行没有 hover 灰面。全部 Ongoing 事件都不使用滚动条，超过两条时使用底部透明渐变遮罩。具体事件行点击进入 `faultId` 对应详情，点击卡片背景进入列表。
- Fault & warning 细节以 [Fault & warning 功能契约](./docs/FAULT-WARNING.md) 为准：从 Overview 卡打开 route-backed Modal，底层 Overview 保持挂载；弹窗宽 `1364px`、高最多 `900px`，左右内距 `22px`，详情右缘和底部对齐关闭按钮边距；左侧列表填满底部并渐隐进 Glass Surface 高光；列表 / 详情滚动条进入外侧槽位。存在 Ongoing 时默认选中第一条 Ongoing；Closed 月份全部默认折叠，Closed-only 时默认不选中并在详情区居中提示暂无 Ongoing。可见事件键盘序列、首次渲染不透明图标、状态三柱动效、连续标题强调线和窄屏详情定位等规则不得回退。
- Energy trend 位于 Statistics 上方，模块顺序在桌面、中等宽度和 `≤900px` 单列布局中保持一致。Statistics 高度由布局固定：Inverter 在 `>1320px` 为 `224px`、`901–1320px` 为 `300px`；Battery / Heater 在 `>1320px` 统一为 `160px`、`901–1320px` 为 `220px`；`≤900px` 才进入顺序流。趋势模块顶部内距 `20px`、底部 `0`，顶部使用 `1px` 全幅不透明分隔线。Energy trend 的 `0.6px` 网格、真实折线和控件直接显示在透明画布上；时间轴使用独立 18px 行，不进入 SVG 拉伸。多序列先按单位共享 min/span，再为近似重合序列分配对称 lane，禁止每条线独立拉满高度；读数显示站点时区时间、指标单位与真实值，空值和缺失点断开，不补零。
- `2026-12-01` Statistics / Energy trend 分隔线保留 `2px` 透明宿主 `border-top` 布局轨，并用 `top:-2px` 的绝对定位 `::before{border-top:1px solid}` 绘制可见线。禁止直接删除透明轨，因为原 `2px` border 参与盒模型，删除会让正文整体上移；禁止使用 `height:1px + background`，否则 125% / 150% DPR 的不同落点会分别栅格成 1 行和 2 行。DPR 1.5 的实际 used value 为 `0.666667 CSS px = 1 physical px`。
- Plants Overview 最新信息层级：Plant context 分为 `System status` 与 `Site environment` 两个语义组，桌面默认同一行左右分布，`≤900px` 才顺序展开。天气读取真实 `weatherCurrent.temperature + weatherDesc` 并去掉 `(Day) / (Night)`；地点时间使用 `runtime.now` 与解析后的站点 IANA 时区。已知地址国家优先于冲突的接口默认时区，未知地点才回退显式接口时区。Energy trend 位于 Statistics 上方。
- 逆变器 Statistics 在 `>1320px` 使用 `Energy / Self-powered` 窄列与 `Savings / Current state` 宽列交错排列的单行版；`901–1320px` 才使用 2×2 等宽组网格。四组均为 `20px` 标题行加 `10px` 间距后的正文区，组标题 `14px / 510`，同顶对齐且正文同基线。
- 统计图表统一由 `pages/plants/statistics-charts.js` 装配，遵循 `lieflat-charts` 的真实模板骨架：Energy 为 F6 Paired Rungs，Savings 为 L3 Barcode Lollipop 横置版，Self-powered 为 L10 Radial Patchwork。
- Current state 不使用图表，改为四行 Battery / Grid / Home / Solar 状态条：左侧标签、右侧胶囊内从左到右显示状态与常驻 kW；胶囊只使用四档黑白灰，最亮一档在顶部并向下逐级变深，框内文字为 `12px / 400` 白字。
- Savings 去掉纵向网格，每条 lollipop 使用独立浅色底轨；最长值用实心端点，其他值用空心端点，端点半径统一放大。Savings 行标签使用句首大写、12px 字号，与组标题左缘对齐，并通过 `dominant-baseline:middle` 加 `1px` 光学下移与对应线条垂直居中，四行使用 `28` 个 viewBox 单位的行距。
- Battery / Heater Statistics 由 `pages/plants/device-statistics.js` 装配并与逆变器共用外层标题、分隔线、固定高度和字号层级，但不新增灰色卡片底。Battery 使用严格 `1 / 1` 双列：左半区再分为两行总充放电数值与右侧趋势，右半区横排 Coal saved / CO2 emission avoided / Trees saved，每项 icon 在上、数值与标签在下；趋势末点必须是 HTML `7px` 正圆并带 `1px` 主面板背景色描边，不能使用会被非等比 SVG 拉伸的 `circle`。Heater 的 Today / Total 左右并列，每组各自拥有 Solar 占比圆环与 Solar energy、Grid energy、Consumption ratio 数据。Firmware、Model、Running status、Heating power、Systems、SOC、装机容量等低价值摘要不进入 Statistics。
- Trend 模块显示接口默认指标的真实多序列折线、时间轴和读数，不再隐藏数据或保留占位模式切换。Operations 三卡按 2026-12-02 最终方案使用 `20px + 6px` 卡头、`8px` 卡间距、内容驱动高度、`26px` 底部渐隐和通栏直角交互；不得恢复统一 `36px` 标题行或固定等高。浅色 Overview 内容辅助文字使用页面级约 72% / 54% 主文字合成色，不覆盖共享搜索、日期和玻璃控件。
- `2026-12-01` Battery Statistics 的所有主数值统一为 `18px / 590 / 1.08`，所有说明标签统一为 `Caption1/Regular`（`12px / 400 / 16px`），左侧 Total charged / Total discharged 与右侧环保值必须使用同一字号层级。Battery 外部分栏间距为 `36px`，左半区数据到趋势为 `16px`，右侧环保内容左侧内距为 `28px`。Coal saved / CO2 emission avoided / Trees saved 使用用户提供的 40×40 SVG 几何，经平台生成的主题色遮罩渲染，深色与浅色都随 Labels/Secondary 着色；不得恢复手绘近似路径或直接使用黑色 `<img>`。
- `2026-12-01` Heater Statistics 的圆环到右侧内容间距为 `36px`，内容区标题到数据行仅 `2px`，单个值到标签仅 `2px`。三项指标使用内容宽度轨道并均匀分布，不能继续用三个等宽 `1fr` 轨道在内容右侧制造大块隐形空白；同组相邻指标的实际可见间距必须小于原 `80px` 级空白且三项之间相等。Today / Total 标题以圆环顶端为定位基准，标题盒顶部必须与圆环顶部对齐，不能继续使用相对 `translate` 估算不同高度下的位置。不得通过增加整块上下 padding 实现视觉调整，否则会重新挤压 Energy trend。Inverter Statistics 保持原有布局和高度，不随 Battery / Heater 的紧凑参数变化。
- `2026-11-05` Current state 状态列表顶部保留 `8px` 光学留白，使首行中心与左侧统计首行对齐；四行在剩余高度内等分，不能因顶部留白溢出组底。
- `2026-11-05` Energy 使用 F6 Paired Rungs：`Grid / Storage` 各有 Supply 与 Demand 两根纵向点列，`Solar` 仅 Supply，`Site` 仅 Demand，每个点表示 `1 kWh`。Supply 在深色主题为前景白、浅色主题为中性深灰 `#73726d`，Demand 使用共享橙色；列顶显示直接舍去小数后的整数，图例和分类名使用 sentence case，hover / focus 读数继续提供对应方向的未截断精确 kWh。
- `2026-11-05` Self-powered 的最终样式覆盖上方 Tick Donut：使用 L10 Radial Patchwork 的扇区语法，三个等角花瓣以 `share / 100` 的绝对比例改变半径，最大值也必须保留未填充的底扇区。每项先绘制浅色全长底扇区，再叠加数据扇区；两层使用同一套低强度中性细描边和短距离辉光，底环更弱、数据环略清晰，相邻扇区从内圈到外圈保持统一的 `5` 单位间距。名称与百分比全部放在底盘外侧并与扇区保持距离，中心留空；引导线使用三节点折线，先斜向引出，再转成水平尾段指向标签，不能画成单根斜线。花瓣使用三级浅灰。hover / focus 时对应花瓣仅外扩 `2.5` 单位，侧边共享静态 Glass Surface 浮窗显示来源、百分比与 kWh，并保持零覆盖。
- `2026-11-05` Self-powered 底扇区使用独立主题填充：深色为主题前景色 28% 的浅灰，浅色为 12% 的浅灰，避免底盘与页面背景混成过深表面。
- `2026-11-05` Energy 的 F6 点阵画布使用 `270×116` 与内容区同高，顶部不得出现 letterbox；分类、顶部整数值和图例文字统一使用 `12px / 600`。图例圆必须复用柱顶数据圆的半径，圆点相对文字做少量视觉上移并与文字共用垂直中线，两组图例之间至少保留 `6px` 净空。普通点半径上限 `1.8`，顶部点按安全步距放大到约 `3.35` 且不能与下一点重叠；浅色 Supply 使用低透明中性灰辉光，避免纯黑点与脏边。
- `2026-11-06` Savings 的最终呈现覆盖此前白色值线加浅灰全长底轨方案：四行使用铺满组宽的响应式胶囊容器，容器 `2px` 半透明描边、`999px` 圆角；左侧标签 `12px / 400`，文字固定为 Figma 的 `iStorage > home / iStorage > Grid / Solar > home / Solar > grid`。右侧使用 `16px` 灰轨；左端 `12px` 状态点以整数位置完整位于轨道内部，右端圆点与轨道同高；两个端点均使用内联 SVG circle 绘制，右端描边位于 SVG 圆内，不使用阴影、投影或超出轨道高度的外轮廓。轨道使用低透明颗粒和可见水平渐变。轨道右端平切并藏在端点下方，最小宽度 `24px`，避免最短数据的两端点过近或重叠。最长金额的端点实心，其余空心，深色轨道与内部统一为 `#4d4d4d`、浅色按主题派生；轨道尾部预留 `6px`，使最长值端点右侧留空与轨道上下留空一致。灰轨长度按真实金额相对最大值计算，不得按示意图固定位置。标题与 `total: kr 12.48` 使用同一 `Labels/Secondary` 层级，总额右缘与行容器右缘对齐。
- `2026-11-06` Savings 行框颜色统一为前景墨色 12% 的淡描边，默认与 hover 保持一致；键盘 focus 使用 `Labels/Secondary` 级 1px 外轮廓。hover / focus 玻璃浮窗只显示两位小数金额，不显示来源文案或 `kr` 前缀，完整语义继续保留在 `aria-label`。
- `2026-11-06` Savings 浮窗最终显示金额和单位（如 `kr 5.99`），但不显示来源文案；完整来源和金额继续保留在 `aria-label`。
- `2026-11-06` Statistics 宽屏使用七列布局：窄内容 `clamp(176px,11.8vw,205px)`、弹性等分间隙 `minmax(32px,1fr)`、宽内容 `clamp(289px,calc(27.2vw - 119px),720px)`，顺序为窄 / 间隙 / 宽 / 间隙 / 窄 / 间隙 / 宽。Energy 与 Self-powered、Savings 与 Current state 各自同宽，三条可见间隙始终保持相等；Energy 从内容区左缘开始，Current state 在右缘结束。超宽屏时间隙与宽内容同步扩大。
- `2026-11-06` Energy SVG viewBox 为 `0 0 228 116`，Self-powered 为 `34 0 206 116`，分别裁去无效左右留白，标题与图形实际内容左缘对齐。删除 Energy 柱下横线；浮窗横向回到当前柱组并在模块边界内夹取，以最高柱顶数值为纵向锚点，底部与其保持至少 `5px`；不能为了避让图例而漂到其他柱组。分类名 `12px / 16px`，两组读数以 `13px / 17px` 分两行显示 Supply / Demand。
- `2026-11-09` Statistics 材质增强仅发生在具体图表元素上：SVG 颗粒裁切到 Self-powered 底扇区，Savings 轨道与 Current state 胶囊各自持有局部纹理，不允许出现覆盖整块图表的矩形噪点层。Self-powered 使用缩放后的中性白光、中性径向底盘渐变，以及底环/数据环共享的左上亮、右下暗中性渐变描边；Savings 使用颗粒与透明渐变；Energy 顶点使用双层短距离辉光；Current state 使用大范围从左到右水平高光，但不得有描边或任何内/外阴影。圆环光不得带色相或被裁切；共享玻璃浮窗保持原材质并置于图表材质上方。Statistics 外层必须继续透明、无底色、无边框、无圆角、`box-shadow:none`，不得增加矩形底板或页面底部存档副本。
- `2026-11-09` Statistics 多周期最终规则：标题右侧使用 36px 共享玻璃周期控件，左箭头 / 当前标签 / 右箭头位于同一胶囊；点击标签打开共享玻璃选择浮层，浮层顶部直接复用 `createSegmentedControl()`。`Day` 选择具体日期，`Month` 选择月份，`Year` 选择年份，`Total` 立即提交；粒度切换本身不提前改变数据视图。月视图采用 F2 Hairline Line 的逐日发丝线、日历底刻和确定性幅度，年视图采用同一四项指标的月度 Rungs 聚合；两项都固定 `Home Usage / Solar Energy / From iStorage / Grid Usage`，Grid 拆分 Purchase / Injection 双方向柱并保留 hover 明细。Total 采用八项累计指标、带可见金额的 L3 Savings 和独立 SVG defs 的 L10 Self-powered。四视图常驻 DOM、仅显示当前模式，视图切换使用 `--wd-motion-panel` / `--wd-motion-chart` / `--wd-motion-stagger` 的淡入上移与错峰入场，`prefers-reduced-motion` 下全部关闭。所有数字均为本地样例的确定性派生值，不代表后端聚合。
- `2026-11-09` 月、年布局最终增加 `Separate / Combined`：36px 共享玻璃分段开关位于时间控件左侧，Day 与 Total 隐藏。Separate 保持四张小多图；Combined 使用一张 F2 共享时间轴叠加 Home Usage、Solar Energy、From iStorage 三条折线和 Grid Purchase / Grid Injection 两组方向柱，月模式为逐日，年模式必须显示完整年份的每日序列（平年 365 点、闰年 366 点）。Grid 不得压成一条净交换线。绘图区横向铺满 Statistics 内容列，SVG 用 `preserveAspectRatio="none"` 拉伸几何，轴标签保留在独立 HTML 覆盖层避免字形变形；历史折线使用平滑三次贝塞尔路径，不能用硬折角。超过 120 点的全年密集序列可使用 7 天加权平滑生成可见走势，但 tooltip / focus / `aria-label` 必须保留原始当天值。Combined 单点悬浮一次显示五组读数。选择器内的年月切换箭头统一使用共享中性玻璃圆钮。统计图表入场统一使用从左到右的 `clip-path`，共享 chart duration 为 `900ms`；同一图表内部标记约 `3ms` 递增，不同小图约 `28ms` 起始差，不能让第二张图等第一张图所有点播完。切换布局和点击重播都共享同一 helper，减少动态效果时关闭。
- `2026-11-09` Statistics 可读性字号最终统一为：图表玻璃 readout 标签 `12px / 16px`，数值 `13px / 17px`；history 轴标签、Combined 图例和 HTML 日期轴 `12px`；Self-powered 百分比 `14px / 600`、来源名 `11px / 600`；Savings 行可见金额 `12px`。History 图不显示柱顶常驻峰值数字，具体值只通过 hover / focus 浮窗展示。History 浮窗整体上移；Combined 五项读数使用两列摘要，工具卡底部必须位于绘图区上缘以上。周期或布局刷新失败时保留上一次成功图表，并在标题操作区显示 `Update failed · Retry`，不能静默把旧数据当作当前周期。图表不因列宽较小退回到 8–10px 文本；放不下时优先增加浮窗内距、行高或换行。Self-powered 的标签和引导线始终按排序后的扇区槽位对应，不能按来源 ID 固定；右上、右下、左上三个槽位必须连续映射，不得产生交叉。
- `2026-11-06` Self-powered 深色底扇区使用前景墨色 16%、浅色使用 8%；浅色数据扇区固定为 `#BEBDB7 / #91908A / #666560`。外置百分比 `14px / 600`、来源名 `11px / 600`，颜色使用模块次级灰，两行基线距离 `15`。每个完整底扇区都是热区；浮窗只显示 kWh 数值与单位，跟随指针并显示在其上方约 `13px`。
- Self-powered 的数据语义以直接来源 DTO 为准：`solarToHomeKwh / batToHomeKwh / gridToHomeKwh` 三项都存在时，按三项占比计算；三项合计为 `0` 时全部显示 `0%`，不得给 Grid 补 100%。自供比例只包含 Solar + Battery，Grid 排除在分子外。无直接明细且家庭用电大于零时才允许合成兜底。
- `2026-11-06` Savings 深色主题左端点固定为 `#a6a6a6`，要与 `#4d4d4d` 轨道清楚区分，同时仍弱于主文字与右端主体；浅色继续使用主题前景墨色派生。端点尺寸、轨道内定位与内联 SVG circle 方式不变。
- `Energy trend` 的系统切换允许且要求在恰好两个条件时使用共享 `createSegmentedControl()`，不得创建页面私有分段或玻璃嵌套；系统、周期、指标和缩放操作都复用共享控件状态。指标行 hover / focus 只改变共享菜单填充和文字层级，圆形选中标记使用 `selection/check-circle.svg` 的单一路径遮罩，选中宿主不叠加圆角、边框或内阴影。系统 Select / Segment、日期浮层和指标列表的关闭、键盘与焦点归还继续由共享组件负责。
- 通用分段切换必须通过 `createSegmentedControl()` 使用：`items` 为 `{id,label,disabled?}`，`value` 为初选项，`label` 为 `tablist` 无障碍名称，`glass` 传入页面现有玻璃控制器；返回 `{element,value,setValue,destroy}`。组件负责箭头键 / Home / End、禁用项跳过、ResizeObserver 重算和快速连续点击时从当前视觉位置续接动画。连续点击必须先读取正在运动胶囊的实际边界，再取消旧动画；不能先 cancel 后读取，否则会回落到上一次端点并产生跳跃。ResizeObserver 在动画进行中必须保留当前中间位置并续接，不得使用无动画定位重置。指示胶囊使用独立 `--wd-segmented-control-indicator-fill`：浅色保持共享 `20%` 主填充，深色固定为 `rgba(120,120,128,.56)`，必须与轨道形成清楚对比；不得恢复原 `36%` 弱填充，也不得依靠描边提亮。指示胶囊使用与共享开关相同的 `600ms` soft-spring 位移，标签使用 flex 几何居中且不再做上移校正。页面若在切换后重绘，必须保留并重新挂回同一分段控件 DOM，让胶囊动画继续；不能延迟依赖内容或新建控件替换正在运动的胶囊。调用方不得复制 `.wd-segmented-control-*` DOM、局部 transition 或指示层定位逻辑。
- 底部内容收缩保护由共享 `createBottomScrollGuard()` 统一实现，并通过 `createScrollFeedback({preserveBottomOnShrink:true})` 接入页面级滚动区。视口位于底部且最终内容变短时，组件临时添加 `.wd-scroll-shrink-spacer` 保留旧滚动范围，再以 `--wd-motion-content-grow` 的时长和独立的 `--wd-ease-content-settle` 标准 ease-in-out 平滑落到新底边；不得复用快速起步的 `--wd-ease-content-grow`。内容增长只更新基线，不得产生缓冲或让页面上移。判断基于最终布局，不读取渲染中的瞬时矮帧；连续收缩从当前位置续接，用户滚轮 / 触控优先，页面不得复制该逻辑。对整片内容同步替换且缩短的交互，必须在替换前调用 `holdBottomShrink()`、替换后调用 `settleBottomShrink(hold)`，不能等 MutationObserver 在浏览器夹取滚动值后再补救。
- 页面标题后的首个内容统一距标题 `18px`。如果页面正文首个元素是 `.isw-note`，必须清除其相对卡片说明的负上边距，设置 `margin-top:0`，最终实际视觉间距仍为 `18px`；后续说明到卡片的 `--isw-note-gap` 不变。
- Frequency-Watt (F-P) 的行内数字字段统一使用标准 `128 × 36px`，并与卡片内容右缘对齐；字段内部通过 `justify-content:flex-end` 让数值与单位整体贴右，不能居中或从左侧排布。该页不得继续让 `.isw-mini-number` 按内容自动收窄。分段选择与开关保持各自组件尺寸。
- 使用 `overflow-x:auto` / `overflow-y:hidden` 实现横向滚动的按钮组，必须为 hover、press 和 focus 轮廓预留至少上下各 `8px` 的裁剪缓冲。Plants 详情页签使用 `height:calc(100% + 16px)`、`padding:8px`，再以 `top:-8px` 和左右 `margin:0 -8px` 抵消，保持按钮原坐标和滚动起点。
- 二值设置使用 `createToggleSwitch()`：真实 `button[role="switch"]`、`aria-checked`、42×24 轨道与 18px 滑块。轨道外部直接复用标准玻璃按钮材质；关闭态使用共享中性控制填充，确保深浅主题下都能清楚看出开关，开启态只把玻璃填充与轮廓替换为蓝色。开关内部反射、指针光晕和高光保持克制，不能出现大块白团；保留蓝色轨道与白色滑块作为状态主体。点击切换时，滑块从当前已渲染位置出发，用 `--wd-motion-switch-thumb`（当前 `600ms`）与 `--wd-ease-switch-thumb`（`cubic-bezier(.34,.16,.18,1)`）做可中断的 WAAPI 飞行：前段缓起，中段约 `1.05 / .95` 轻微拉伸，越过目标约 `1.4px`，随后反向 `0.55px` 回摆并在 `0.18px` 内收，最后平滑落定。轨道颜色必须单独使用 WAAPI，从当前计算 `background-color` 到目标色插值 `--wd-motion-switch-track`（当前 `480ms`）与 `--wd-ease-switch-track`；不能只靠 `color-mix()` 的 CSS transition，否则 Chromium 会直接跳到终点。轨道 transition 只保留轮廓 / 阴影并跟随滑块的 `600ms` 节奏。快速反向点击必须从当前滑块位置和当前轨道中间色续接，不得重启或跳回端点；减少动态效果时不创建位移或颜色动画。调用方若会在 `onChange` 后重建页面，语义状态、dirty/Save 操作层和依赖内容必须立即更新，同时保留当前 switch DOM 并重新挂回新内容；重绘产生的同值 `setValue(...,{notify:false})` 不得取消运行中的动画。查看态不能用可编辑 switch 偷改数据，必须用真实 `disabled`；编辑态只通过 `onChange` 更新草稿。不得继续用 On / Off 分段控件冒充开关。
- 开关的浅色主题使用组件级光学校准：24px 轨道顶部反射上限约 `.18`、底部 `.08`，rim 顶/底 `.48 / .24`，内部亮边 `.16 / .08`，hover 反射也保持低强度。不得直接继承大尺寸 Glass Surface 的 `.92 / .78` 白色 shelf；深色主题保持原参数。
- 首页内容画布最大 `1000px`，由内容列按视口收窄，不使用区域级 `transform: scale()`；画布在右侧工作区内水平居中，左右各保留共享 `48px` 阴影空间。内容列最小 `240px`，窄屏继续纵向重排，不引入横向滚动。
- 首页重排节奏固定：状态卡与业务图表卡 `4 → 2 → 1` 列（内容宽 `≥860px` / `≥520px` / 更窄），两张能源卡 `2 → 1`，快捷入口 `3 → 2 → 1` 列（内容宽 `≥680px` / `≥440px` / 更窄）。不得出现 `3+1` 的残行组合；卡片换列时高度真实撑开，由页面纵向滚动承接。
- 侧栏随视口收窄：默认 `248px`、主区偏移 `278px`；`≤1100px` 为 `216px` / `246px`；`≤760px` 切为 `76px` 图标轨，主区偏移 `106px`，导航文字视觉隐藏但保留可访问名称。窄屏账户与通知改为不重叠的横向布局；`≤520px` 顶栏操作区收至 `132px`。
- 侧栏折叠分组中的激活 tab 必须在刷新恢复时自动展开所属分组；其他情况下不得改变
  Teams 等分组的默认折叠状态。展开同步维护 `aria-expanded`、`hidden` 与 `inert`。
- 公司 / 团队页滚动轨道使用共享滚动反馈并位于工作区最右槽位，四周保留安全留白；
  `/organisation` 固定 `800px` 内容列并由外层页面滚动。`/teams` 选中态的公司索引
  与详情独立滚动，详情轨道固定在整页最右侧。
- Organisation / Your teams 的公司信息固定两列三行：
  `Total plants / Superior company`、`End users / Website`、`Created on … / Company
  address`。所有值复用左侧 16px 图标与 Secondary 单行排版，Country 不单独显示，
  地址不再叠加在地图上。
- Team / Visitor 使用整行折叠标题和副标题总数；`18px` 折叠箭头紧接标题右侧，
  展开 / 折叠复用共享高度生长动画，箭头通过共享 disclosure glyph transition
  平滑旋转；向下状态使用 `1px` 基准，右向状态再额外上移 `1px`。区块之间不使用分隔线，
  改用 `24px` 留白。标题、列图标和人员行共用同一左右内距，标题
  hover 面与成员行 hover 面等宽同圆角。人员表头整行不渲染；身份区使用 32px 头像，
  姓名行显示正常大小写的性别称谓、完整姓名和 ADMIN，职称在姓名下方且空值隐藏；
  超长姓名在身份列内单行省略，hover 使用共享 Glass 浮层展示完整姓名；
  浮层按内容自适应宽度并设置合理最大宽度，字体与触发姓名完全一致；Team / Visitor
  桌面列间距统一收紧为 `8px`，姓名列 `210px`，状态列和创建时间列移除，电话固定
  `112px`，Team 邮箱固定 `190px`；Active / Disabled 状态列不渲染，成员/访客创建时间列也不渲染，
  空电话完全隐藏，Plant access 使用 `64px` 单行列；被空间限制截断的联系方式在
  hover 时显示完整原值；Team 联系方式左侧使用 `52px` 内留白，形成 `60px` 列起点间隔，邮箱
  固定 `190px`、保持统一左缘并整体右移 `16px`，电话固定 `112px` 子列并左对齐；
  Team 邮箱与电话列间距为 `58px`，文本视觉间隔约 `75px`；无电话时邮箱保持固定区域
  并省略超长值；默认字体和颜色一致，hover / focus 独立；
  Own company 不得创建内层详情滚动，hover 成员行时滚轮仍驱动页面外层滚动；
  Team / Visitor 按 ADMIN、本人、Active、Disabled 的稳定优先级排序。
  成员行不画分隔线，向下状态使用 `1px` 光学位置，
  右向状态净位置为 `0px`。
  浅色主题的 section 副标题与成员职称提升为 Secondary，保证可读性。
  Options 默认只有 18px 三点图标，只有整行 hover / keyboard focus 时才挂载 36px
  共享 Glass Surface。自己的菜单仅 Edit profile / Modify password，Modify password
  复用账户中心同一弹窗；Manage access、Reset password 和状态操作只用于他人。
  成员删除菜单按线上保持隐藏。
  Edit profile 保存成功后，账户中心返回的最新成员字段必须同步到 Organisation /
  Your teams 已加载的 Team 列表并立即原位重绘，不得要求刷新整个页面。
  权限弹窗左侧图标使用 currentColor，与同行文字同色。新增成员按钮只在 `Add_company_account` 权限满足线上角色条件
  时显示，固定在行尾并与 Options 共用同一垂直中心线；提交 `POST /user`，成功后
  刷新成员并打开账户凭据弹窗。新增成员表单的 Gender / Name / Email 必填并显示星号，
  Gender 列使用紧凑内容宽度，不留右侧空白；测试代理必须允许 `POST /user`。
  Gender 字段和表单容器必须保留可见 overflow，不能裁切选择器阴影。
- `Add_visitor` 权限满足时，Visitor 标题右侧显示与 Team 同轴的加号。弹窗读取
  `POST /v2/plant/available/list/{companyId}` 的可选电站并支持搜索多选，提交
  `POST /visitor/save`；成功后刷新访客并打开可 Copy all 的 `Visitor created`
  凭据弹窗。编辑、重置密码、启停和删除分别使用测试接口
  `POST /visitor/update`、`POST /visitor/password/reset/{id}`、
  `PUT /visitor/status/update`、`POST /visitor/delete/{id}`。测试代理必须显式允许
  这些接口。
- Visitor 行按四项访客权限显示统一 Options：编辑、重置密码、禁用/恢复和删除。
  禁用访客仍排在列表末尾，不能插入活跃访客之间。
- 公司 / 账户编辑弹窗复用共享 640px 设备弹窗表单、标题图标与操作栏；公司、
  账户、Manage access 和密码确认分别使用公司、用户、锁和密码 28px 语义图标。
- Manage access 复用 Site details Owner 权限弹窗；重置密码成功后必须打开账户
  凭据成功弹窗，显示 Account / Email / Default password / Login 与 Copy all。
- Organisation 长列表滚动禁用整页弹性位移，成员行不得使用
  `content-visibility` 改变滚动高度估算；行内 Options 的 Glass Surface 采用视口
  附近懒挂载和离开即移除，避免数百行同时维护材质与指针层。
- 侧栏底部账户按钮的职位文字必须比 Labels/Tertiary 稍深、仍明显弱于
  Labels/Secondary，固定使用两者 `80% / 20%` 的 `color-mix`。姓名继续
  Labels/Primary，hover / focus 只提升头像与双箭头，不改变职位文字语义层级。
- 已登录账户刷新时，页壳必须同步恢复最近一次真实 `user/current` 缓存，不能先
  绘制写死的姓名、职位或原始箭头图片。无缓存时先隐藏账户身份，等真实响应后
  一次显示；本地 stub 无会话时才允许使用演示账户。账户缓存在登录切换、退出和
  修改密码后清除。双箭头从首帧起就是 `currentColor` 遮罩图标，不得先显示 `<img>`。
- 共享 Avatar 更新必须幂等：同一图片源不得移除并重载当前图片；不同图片源加载
  期间必须继续显示旧头像，只有新图 ready 后才替换。存在图片源时首帧保持中性圆形
  并隐藏字母，加载失败才回退字母头像；不得出现 `默认头像 → 图片 → 默认头像`。
- 侧栏顶部历史控件固定为三个 `36px` 正圆，彼此间距 `8px`；最右侧前进按钮的右缘与 Quick search 的右缘严格对齐。定位用侧栏右缘反算（共享 `--wd-history-step`），不能写死 `left` 像素；侧栏宽度变化时按钮组整体跟随，不允许出现挤压间距或越过搜索右缘。

- 侧栏玻璃、卡片本体与文字字号不随响应式缩放；重排只改变列宽、列数和可见标签。正文与控件文字保持原设计字号，不通过缩小字体换列。
- 首页内容画布保留最大 1000px 时，搜索下方快捷入口左右各内收 20px，等分列间距 20px；收窄后沿用 `3 → 2 → 1` 列节奏，仍不通过缩小字体实现内收。
- 滚动区域左右各保留共享 48px 阴影空间；底部留白以最后一张图表卡片为基准，具体数值由单独的布局文档负责，本规范不另设固定 32px。Period statistics 的时区与 As-of 文案节点已永久删除，不做隐藏或恢复。调整 `overflow` 与层叠后重新检查阴影。
- `Recently visited` 与左上角历史浮窗共用一份跨标签的访问归档；保存单位是 `{route, params}`，因此 `Plants` 列表和 `Plants / 电站名` 是两条独立记录。详情路径中父级与 `/` 使用 Labels/Secondary，最后一级电站名使用 Labels/Primary；首页行与浮窗均通过 `components/history-path.js` 渲染。`/` 左右各保留 `4px` 共享内距，不能依赖原始空格，因为 flex 项边缘会吞掉空白。可见路径不能换行或溢出，也不能使用固定字符数预算：必须按实际字体和当前容器宽度测量，完整内容能放下时原样显示；确需截断时先用满可用宽度，并优先保留紧邻末级的父路径、先缩短单页标题；只有父级加最小可读末级仍放不下时，才丢弃更早层级并在最前列显示 `… /`。容器宽度或字体变化后由共享 `ResizeObserver` 重算，不能留下本可利用的大段尾部空白。完整标题仍写入 `aria-label` / `title`。首页历史行在 hover / 键盘 focus 时由整个路径容器绘制一条连续 Labels/Primary 下划线；顶栏后退 / 前进继续按标签独立，不读取或修改这份公共访问归档。左上角 Recent activity 按钮必须按当前 `aria-expanded` 状态开合：关闭时打开；已打开时再次点击调用共享 `close()` 收起，不能先关闭再重开。按钮状态和浮窗可见性始终同步，第三次点击重新打开。
- 优先使用真实 button / input；提取节点需提供等效角色、Enter/Space 和可见焦点。鼠标 hover 有对应 focus 状态。
- 分类使用设计稿实心箭头，维护 `aria-expanded` / `aria-controls`；隐藏内容不可聚焦。浮层支持 Esc 和外部点击关闭，退出后不残留透明遮挡层。
- 三点菜单的圆形 hover 背景与命中区为 30px，保持原始三点中心。标题容器允许控件溢出，不能用 18px 标题行裁切圆底；文字省略仍由文字节点自身控制，不全局取消图表或滚动区域裁切。
- 不用全局 `transform:none` 修复 hover，它会破坏布局定位和响应式缩放。图标对齐需看真实路径的视觉中心。
- 当前 Home、认证、Plants 列表、Plants Overview 详情、Plants Devices、Plants Site details、Service Ticket、Cell balance、Module balance 与 Device track 是真实本地页面；测试数据源已覆盖登录会话、Home / Plants / 详情 / 设备 / 电站资料 / Operations / Energy trend / 通知 / 工单 / Cell balance / Module balance / Device track 的已登记接口，Devices 管理写入、Site details Owner / Visitor / 图片写入和 Service Ticket 写入也已接入测试边界。`/plants/:id` 直接展示设备第一项的 Overview，`/plants/:id/devices` 展示测试设备列表，`/plants/:id/site-v2` 展示当前电站资料页。Plants 列表行会新建并激活详情标签，原列表标签保留。名称为 `?` 的电站表示设备上线时已自动建站、资料未补全，仍属于正常电站；行可进入详情，标签与详情主标题都显示 `?`，不得显示 `Unassigned device`。生产 API、正式权限、硬件完成态和未登记设备控制仍未接入。样例数据、CSV 和提示应如实说明当前数据源与能力边界。



### Cell balance 任务中心（2026-12-03 最终规则）

- 页面标题继续使用共享全宽页头和原 `24px` 页面内距，不随任务内容列居中。标题下方 `.cell-balance-scroll-host` 才应用 `--cell-balance-content-max:1180px`，工作区更宽时左右留白且两侧间距相等。
- Ongoing / Finished 各自使用同一 `36px` 高、10px 圆角的浅色分组标题，左侧为同一原始实心三角素材；按钮维护 `aria-expanded` / `aria-controls`，折叠内容同时 `hidden` / `inert`，展开与收起复用共享 disclosure 高度动效。
- 分组正文不放表头，也不放持久卡片底；任务行使用同一列模板 `21% / 19% / 15% / 12% / 16% / 17%`。行默认透明，hover / 键盘 focus 才显示 10px 圆角 `Fills/Quaternary`，整行可点击，Enter / Space 打开详情。
- Ongoing 和 Finished 的 BMS SN、Plant、Cycle、Status、Created 必须上下同轴；唯一差异是最后一列为 Actions 或 Ended。BMS SN 不允许省略；Plant 单元格右侧保留 `36px` 空白；后续列不得为了填满剩余宽度而扩张。
- 状态胶囊保持 22px 高和现有语义色，文字固定 `Caption1/Emphasized`（12 / 590）。Ongoing 末列操作从列左侧起排，`Pause` / `Continue` 与 `End` 均为 `80px` 等宽。
- Cell balance 列表 `End` 与详情 `End task` 必须复用 Logout 危险确认同款共享 `danger-solid` 红底白字按钮；不得使用 `danger` 浅红描边，也不得添加页面私有红色按钮覆盖。
- Battery 设备行在 `Cell_balance_read` 且 `isBalanceBtnDisplay` 为真时显示 `36px` 共享玻璃 Cell balance 图标按钮；不得复制线上 `28px` 灰色圆钮。创建 Modal 与 Module balance plan Modal 使用相同尺寸：宽 `760px`、高 `680px`，并复用共享讨论卡、滚动反馈、状态色和 Primary 按钮。
- Cell balance 创建 Modal 固定提供 `Create plan / Task history` 两个入口，并使用共享分段切换：外层胶囊占满内容宽度、两段等宽、保持共享默认 `36px` 高度，选中项为内层灰色胶囊；不得恢复左对齐下划线页签或整体加高控件。Create plan、Task history、空态和详情的弹窗高度始终为默认 `680px`，不得按内容调整。
- Cell balance 与 Module balance 的对话框分段切换必须恢复 hover / press 放大。两者统一使用 hover `1.018`、press `1.055`，stretch `0.002 / 0.004`，过渡 `360ms / 160ms`；缩放只发生在外层控件，内部 option 不得重复 transform。不得禁用缩放，也不得沿用普通按钮的 `1.025 / 1.065`。
- Device Task history 的 Ongoing / Finished 复用任务中心视觉：`36px` 圆角分组头、实心折叠三角、无表头透明行和横向列；空态居中后轻微上移。折叠三角需上移 `1px` 做光学居中，主任务中心同步生效。列表与空态底部使用共享操作栏并只显示 `Close`。任务概览、Cell 进度与 Cycle history 在同一个 Modal 内切换，详情继续保留 `Create plan / Task history`，底部只显示 `Back to tasks`，且点击已选中的 `Task history` 也返回列表；详情顶部不重复放返回按钮。
- Device Task history 状态文字与主任务中心统一为 Labels/Secondary；Created / Ended 合并为同一时间范围。Cycle history 使用序号 / 状态与完整起止时间两行布局，不允许截断时间。
- Cell progress 的左右内距必须对称，电芯 rails 列为 `minmax(0, …)`，不得因固定最小宽度向右溢出。Cycle history 状态胶囊使用 `Caption2/Emphasized`（11 / 590），保持比任务列表主状态更紧凑。
- Device Task history 列表分组头对齐分段控件两缘，行内使用 `18px` 列间距；行本身不得建立会截断按钮阴影的绘制 containment。详情摘要与右侧操作按钮保留 `18px` 内距，避免阴影贴边；详情双面板本身取消左右额外留白，与分段控件两缘对齐并撑满。摘要左排并使用 `40px` 固定间距；详情面板到底部操作栏保留约 `16px`。
- Device Task history 的滚动条使用独立右侧 gutter；轨道上下各内缩 `8px`，垂直范围只覆盖任务滚动内容，不得延伸到列表顶边、底部操作栏或压住行内按钮。
- Device Task history 列表发生滚动后，在分段控件下方使用与 Inverter settings 侧栏相同的 `24px` 顶部渐隐 mask，让离开视野的内容自然融回 Modal 背景；回到顶部时移除 mask。列表顶部间距使用 `6px`，不得用永久透明遮住首行。
- 明确禁止恢复：`Balance / Tasks` 文案、下划线页签、详情隐藏切换、按内容变化的 `560 / 600px` 弹窗高度、Device Task 行绘制 containment、详情双卡内层左右 gutter、`wd-glass--no-scale` 和双层 transform。主任务中心长列表的离屏性能优化不受此限制。
- Cell / Module balance 创建草稿的 `Discard / Stay` 保护跨两个页签生效：即使打开了 Task history，关闭弹窗仍要提示；提交进行中禁止关闭。Module 历史 End 成功需通知外部任务页刷新。
- 共享 `createScrollFeedback({topFade:24})` 负责顶部渐隐状态和 mask；Cell balance 详情外层、Cell progress、Cycle history，以及 Module balance 弹窗的创建列表、任务历史列表和任务详情都必须复用它，不得各写滚动监听或 gradient。
- 创建 Modal 的 Balance cycles 必须使用与 Module balance `Balance time` 相同的纵向字段板式：外层为 `plants-device-field`，标签在上，`plants-device-field-control` 在下；`cycles` 单位位于输入框内部，数字左对齐。说明文案隐藏。电芯列表卡高度最多 `600px`，底部与操作栏之间必须保留可见留白。
- 簇标题与 BMU 行右侧的计数、全选、重置使用同一固定三列网格并右对齐；两处全选按钮文案统一为 `Select all`。`Select all / Reset` 使用内容自适应宽度的灰色胶囊背景，不能透明或撑满整列。摘要、簇 SN、计数使用 `Labels/Secondary`，不能继续使用低对比度 Tertiary。
- 创建 Modal 提供多 BMS 簇切换、逐 Cell 选择、当前簇全选 / 重置和单行全选 / 重置；24 节电芯在桌面保持单行网格，窄屏等比收紧。已选 Cell 使用 `Accents/Blue`，无选择时 `Start balancing` 禁用。
- 创建只为有选中 Cell 的簇发送 `{bcuSn,nestedBalanceList,targetCount}`，空簇跳过；提交要求 `Cell_balance_set`。读取权限只能查看，权限检查失败不得显示伪入口。
- 已选择 Cell 或修改 cycles 后，Cancel、关闭、Escape、遮罩和主动关闭统一显示 `Discard / Stay`，提交成功后才清除草稿状态；不得静默丢弃。
- 页面先校验 `view/battery_cell_balance_page` 与 `Cell_balance_read`，再请求任务。权限检查失败显示 Retry 且不请求数据；Ongoing / Finished 独立加载，一个失败不得清空另一组。写操作、写后刷新和外部创建刷新串行执行，falsy 写回包按失败处理。
- 列表、详情和循环历史时间按各任务所属电站时区显示；同一列表含多个电站时分别解析，不得统一成浏览器时区。无有效电芯的簇和 `cellCount <= 0` 的模块不渲染。
- 主任务中心详情是 route-backed：打开时在现有 `/cell-balance` 参数上增加 `taskId`，关闭移除该参数并保留 `device / subsystem` 等上下文；刷新可恢复详情，工作区切页不得误清。
- `≤1180px` 视口下任务行改为两列字段布局，Plant 与 BMS 跨整行，操作仍保持左对齐；页面不得用缩小字号或删除 Plant 信息换取空间。
- Ongoing / Finished 的加载骨架必须与真实任务列表共用 `cell-balance-group-content` 包裹，使分组标题与骨架之间保持固定 `4px` 间距；不得把骨架直接挂在分组标题旁而让加载态重新贴合。
- 网络不可达仍按现有数据契约显示 `Balance tasks unavailable` 与 Retry；用户已说明短暂 unavailable 可能只是本地网络问题，不得因此擅自定义第二套样例回退。
- 明确禁止恢复：顶部三项统计汇总、Ongoing 独立任务卡、空表头、BMS SN ellipsis、Actions 右贴边、按钮按文案宽度、44px 分组标题和“线上原版表格直译”。

### Module balance 任务中心（2026-12-03）

- `/module-balance` 与 Cell balance 共享同一任务中心视觉骨架：全宽 `40px` 数据页头、`1180px` 居中内容列、`36px` 可折叠分组头、无表头透明行和共享详情 Modal；不得另起一套线上 Vue 表格外观。
- 任务列固定为 Mode、BMS SN、Balance time、Plant、Created、Actions / Ended；Mode 使用紧凑语义胶囊，BMS SN 完整显示，行默认透明且仅 hover / keyboard focus 出现 10px 圆角填充。`≤1180px` 转为两列卡片式字段，不删 Plant 或缩小 BMS SN。
- `planStatus === 0` 为 Ongoing，其余为 Finished；关闭任务只调用结束 plan，不提供 Pause / Continue。`Module_balance_set` 控制 End，确认、busy、失败恢复与写后静默刷新复用共享控件。
- Module balance 列表 `End` 与详情 `End task` 必须复用共享 `danger-solid` 变体；默认红底白字，与 Logout 等危险确认按钮一致，不得使用 `danger` 浅红描边样式。
- 详情不显示 BMS 副标题；Mode、Balance time、Plant、Created、Ended、Operator 使用同一行六列系统式属性组并左右内收 `20px`，不再额外叠加状态行。Mode 直接复用列表胶囊；Plant 默认使用 Labels/Primary，继承列表 `plantId / plantName` 并进入对应电站；详情 DTO 缺失时不得覆盖成 `?`。
- 摘要上下内距对称 `16px`，使用 `align-items:center`；整组标签和值必须在摘要区域垂直居中，不能偏上贴住标题栏。
- Ongoing 模块区以 `Balancing n/total`、Finished 以 `Balanced n/total` 加
  `44×4px` 线性进度表示均衡结果，不使用无含义圆点，也不得让已完成任务继续使用
  进行时。模块行显示 BMU 编号、SN、电压与 Balancing / Idle，状态图标和文字必须
  共用固定左缘逐行对齐。Modules 卡片使用剩余高度向下延伸，底部保留 `22px` 后
  衔接操作栏，不得恢复固定高度造成空白带。没有模块数据时显示真实空态，不得用
  样例补齐。
- Ongoing / Finished 的加载骨架与真实任务列表使用同一 `group-content` 包裹和顶部间距；分组标题与骨架卡之间保留 `4px`，不得在加载态重新贴合。
- Module balance 的 `Balance time` 与 Cell balance 的 `Balance cycles` 使用相同 `132px × 36px` Adaptive 输入框；`hours / cycles` 单位都位于输入框内部，数字左对齐。
- 详情摘要内部使用固定 `20px` 间距从左依次排列，不使用 `1fr` 等分把字段拉满；Mode 胶囊宽度按文字收紧。摘要下不画分割线。
- Modules 卡无数据时，空态文字在扣除卡头后的剩余区域水平与垂直居中。
- Modules 卡头复用任务行的电压/状态列网格，并以 `Range` 测量电压和标签的可见文字左缘做最终校准；`Balancing / Balanced n/total` 必须与电压字形左缘对齐，颜色与电压一致。进度条紧跟文字右侧 `8px`，不得拉到卡片最右。
- 无模块数据时必须隐藏整个 `Balancing / Balanced / 比例条 / 隐藏电压基准`，卡头只保留 Modules；不得显示 `Balancing / Balanced 0/0`。
- 有数据时标题、基准和状态组必须显式固定在同一 Grid 行。比例条固定 `44px`，右缘至少保留 `24px` 卡内留白。
- 不可达降级提示包含 `Reconnect`；重连成功后恢复真实数据与权限，失败时保留只读样例。End 写入串行执行，避免并发刷新被页面级 loading 吞掉。
- 任务与模块列表提供 `list / listitem` 语义；长任务列表可用 `content-visibility:auto` 降低离屏绘制成本。
- 页面先验证页面 / 读取权限再请求任务数据；权限校验失败时 fail-closed，不发送任务列表请求。
  Battery 创建后打开的任务页使用 `productSn` 过滤，并显示可清除的范围条。
- Ongoing 任务每 `30s`、Active 详情每 `10s` 静默刷新；隐藏时暂停，恢复时立即校准，
  列表刷新保留当前滚动位置。
- 任务时间按对应 `plantId` 的电站 IANA 时区显示；解析失败显示 `--`，不得用浏览器时区
  或 `plantName` 猜测。
- Plants → Devices 的 Battery 操作在 `Module_balance_read` 与
  `canModuleBalance` 同时满足时出现，固定复用 36px 共享玻璃圆钮和
  `module-balance.svg`。不得复制线上的 28px 灰色圆钮。
- 手动创建弹窗复用共享 Modal、Button、Desktop 字段与滚动反馈；默认 `1` 小时，
  最小 `1`。每个 Cluster 可折叠，单簇最多选择 2 个 BMU，第三次选择淘汰该簇最早
  选择项；至少选择一个模块后才能提交。只读权限保留模块浏览，不显示提交。
- 创建弹窗的 Balance time 必须复用设置页纵向字段：标签在上、36px Adaptive
  控件在下。模块选择说明默认隐藏；未选择模块时 `Start balancing` 禁用，选中任一
  模块后立即启用。若校验文案出现必须单行，不能被 `132px` 字段宽度挤断。
- 创建弹窗在桌面使用 `760px` 上限，`≤520px` 收至视口减 `24px`；模块表列固定为
  Module / BMU SN / Voltage / Select，Voltage 左对齐、Select 右对齐，BMU SN 可省略但保留
  title。加载、空态、错误 Retry、权限态和提交 busy 不改变对话框宽度。
- BMU 当前均衡时在 SN 前显示 16px 蓝色 `isBalance` 图标；该状态与人工选择复选框
  相互独立。创建请求期间锁定时长、模块选择和操作按钮。
- 创建弹窗内选中行灰底左右通开到卡片边缘，选中前后行高固定不变；Cluster SN
  紧邻 BMS 编号并使用 Labels/Secondary，表内次级文字统一加深到同一层级。
  Voltage 表头与电压值左缘对齐；滚动卡与底部操作栏分割线之间保留约 `10px` 留白。

### Device track（2026-12-03）

- `/device-track` 使用共享 40px 数据页头和 `600px` 可见内容列；标题区只保留
  `Title2/Emphasized` 的 `Find a device`。搜索框使用共享默认 `46px` 尺寸与
  `createSearchField({scalable:true})`，不得缩成 36px compact 或另造输入材质。
- 空查询只显示标题和搜索框，不显示额外空态卡、标题下说明或搜索框下方提示。
  搜索列以 `clamp(176px,22vh,280px)` 的视口比例上移到纵向中间偏上；`≤620px`
  使用 `clamp(96px,16vh,180px)`。结果出现后从同一搜索区下方展开。
- 滚动容器需为搜索玻璃阴影左右各留约 `24px` 绘制空间：外层 use `648px` 上限，
  内层内容列保持 `600px`；不得让滚动 viewport 的 `overflow-x` 直接裁掉阴影。
- 清除控件必须同步清空输入值、取消旧查询并回到无结果内容状态；结果卡头部到字段
  网格及网格行间使用 `14px` 纵向间距。通信状态直接使用 `createConnectionGlyph`，
  Online / Offline 与 Devices 共用动态信号和红 X 节奏，不得用静态圆点代替。
- 搜索区本身是聚焦热区：点击标题、空白或输入框都必须在第一次点击内把焦点和
  光标放进输入框。聚焦时有值直接编辑，无值则清空 placeholder；失焦后仍为空时
  恢复 placeholder。权限读取不得通过预先禁用输入框吞掉首次点击。
- 页面首次进入或刷新时不得自动聚焦输入；空输入 placeholder 保持
  Labels/Secondary，只有主动点击后才进入编辑状态。
- 共享搜索框的 hover / focus-within 同步把搜索图标和 placeholder 切到
  Labels/Primary，沿用 `240 / 360ms` 文字颜色节奏；浅色下即为主墨色黑，不得只提亮
  图标而让 placeholder 保持次级灰。
- `Find a device` 标题使用 `padding-left:23px`，对齐搜索框的胶囊半径起点；只移动
  标题文本，不移动搜索框、结果列或页面内容列。
- Device track 搜索框单独收窄玻璃深度反馈：`--wd-glass-hover-scale:1.012`、
  `--wd-glass-hover-stretch:.003`、`--wd-glass-press-scale:1.032`、
  `--wd-glass-press-stretch:.006`，有效比例约 `1.015×1.009 / 1.038×1.026`。
  该覆盖只作用于 `.device-track-search`，不得改写共享玻璃 token。
- Product / Logger SN hover 保留下划线虚线；关联电站名称 hover / focus 使用主文字
  色实线下划线，二者不得共用同一装饰样式。
- 搜索防抖 `300ms` 并中止上一请求。已有旧结果时保留旧卡片直到新响应到达，只有
  没有旧结果才切换为居中加载态；输入框下方不显示加载或结果数量文案。
- 存在旧结果时，搜索图标切换为 `18px` 槽位内的旋转环并同步 `aria-busy`；
  返回或失败后恢复搜索图标。Unreported 使用独立全 muted 信号柱动画，不复用
  Offline 红 X 或 Unbound 减号。结果字段单行省略并提供完整 `title`。
- 结果卡使用共享讨论卡表面，深色为 `Backgrounds/Secondary`，浅色为纯白；桌面
  字段网格固定为三列，`820px` 以下两列，`620px` 以下单列。每卡只显示一次 subtype，
  通信状态按 Online / Offline / Unreported 使用绿 / 红 / 中性语义色。
- Product SN 与 Logger SN 为文本复制按钮，hover / focus 只出现虚线主文字色下划线，
  不添加独立复制图标。关联当前账号电站使用带右箭头的文字按钮；外部电站和无关联
  电站保持不可跳转说明。
- 无结果、搜索错误、权限检查失败和显式权限拒绝使用同一居中状态骨架；可恢复错误
  提供共享 Retry。页面根节点、正文和滚动区均透明，不重复工作区面板背景或投影。
- 自动化固定检查 stub 结果、复制、电站跳转、查询代际、错误 Retry、`520px`
  响应式和 pointerdown / click / keyboard 清除；真实测试 API 只读检查通过
  `WATTDESK_DEVICE_TRACK_LIVE=1` 显式开启，不纳入默认套件。正式权限与生产接口
  不作为已完成能力。

### Site details 当前最终规则（2026-11-27）

- Site details 编辑态的 Country、Timezone、Price area、Currency、Installer company 与 Contact 全部使用共享 `createSelectControl({variant:"adaptive"})`，与 Inverter settings 共享 36px 高、18px 圆角、1px 描边、14/510 字体、轻阴影和 30px Glass 浮层；页面类只控制左右对齐和网格位置。
- Site details 的 Address 直接使用 Inverter settings `.isw-wifi-field`，Grid price 使用 `.isw-number + .isw-number-unit`，不得再自建等价外观。Plant name 保持标题字阶，使用 44px 高、22px 半圆端、14px 左右内距和垂直居中；其自适应编辑表面复用共享字段状态。
- Site details Select 使用共享菜单默认 `200px` 宽度与 `align:"end"` + `30px` 右缘偏移，不得传入按触发器宽度计算的 `menuWidth`。浮层顶部距触发器 `8px`；标题 textarea 自身保持透明，聚焦底色与轮廓只由 Adaptive 外壳绘制。

- 页面 `/plants/:id/site-v2` 使用 `1000px` 内容列；Hero 与资料卡共享 `--site-v2-card-surface`。Hero 使用 `1px var(--wd-separator-nonopaque)` 浅描边，确保地图卡片与背景有可辨边界但不加投影；下方资料卡保持无描边、无阴影。Hero 圆角裁切只使用 `border-radius + overflow:hidden`，不能再叠加 `clip-path`，以免侧边可见但四角描边被裁掉。Hero 最小高约 `264px`，地图继承 `26px` 圆角并铺满内容区；Hero 不显示 Plant type / Normal 胶囊。
- Site details 桌面资料卡使用左右独立纵向流：左列 `Energy & tariff / Owner information / Visitor access`，右列 `Installer & support / Plant picture`。列内和列间固定 `16px`，每张卡 `align-self:stretch` 撑满列宽；不得复用共享 grid 行造成另一列高度影响本列后续位置。`≤760px` 时列容器 `display:contents` 合并为单列，并用 `order` 恢复 `Energy / Installer / Owner / Picture / Visitor` 的视觉阅读顺序。
- Site details 的 Installer Alarm email 行与上方 Contact 内容只保留 `2px` 顶部内距，联系方式行整体再上移 `8px`。Plant picture 单图满宽；多图使用两列独立瀑布列、`12px` 间隔，按两列实时高度把下一张图放入较短列；卡片自适应增高但图片区最高 `440px`；只有实际溢出时才使用共享 `createScrollFeedback({visibility:"hover"})`，轨道默认隐藏并在 hover 后出现，通过负右侧偏移放进卡片现有 `20px` 右留白，不得增加内容 padding、压缩图片列宽或覆盖图片。有图时滚到底直接抵达卡片下缘。点击图片进入无卡片、无标题栏、无序号、无关闭按钮的全屏预览，只显示一张四角均引用 `--wd-radius-large`（与共享弹窗一致的 `30px`）且无投影和灰底的大图和固定在预览最底部操作区的切换按钮；点击图片本身不能退出，点击图片外的舞台边距、预览容器空白或遮罩必须关闭。双层 `.wd-crossfade-layer` 预加载后交叉淡入，切换图片不得闪灰、闪黑或让按钮移动，固定预览关闭 Modal 内容高度动画。每图 hover/focus 使用共享中性玻璃圆钮、约 `20px` 红色删除图标和危险确认；Add picture 直接打开多文件选择器，只接受 JPEG / PNG、单文件严格小于 `10MB`，本地测试预览通过 STS → 同源上传代理 → OSS → `POST /plant/pic` 新增，新增和删除成功仅显示共享顶部 toast。
- 当前地图只请求一张 Mapbox Static Images API `dark-v11 / light-v11` 图片，方括号 bbox、`720x440@2x`、站点 zoom `13`，并通过 `setfilter=["boolean",false]` 与 `layer_id=road-label-simple` 隐藏道路名称。同一响应渲染清晰底图与 `blur(10px)` 上层：右上焦点区保持 0 模糊，沿标注红线到绿线通过 `28deg` 渐变蒙版从 `42%` 到 `78%` 连续增强，绿线外侧固定为 `10px`；模糊层向外 overscan `10px` 避免四边透明软边。深浅主题 map bank 共用 `--wd-motion-theme` 620ms 与 `--wd-ease-theme` 交叉淡变，另一主题在前一主题显示后空闲预加载；目标未就绪时保留旧图，不先切空。同一文档首次真正显示地图时淡入一次，后续进入该页面立即显示，完整刷新后重置。地址直接落图并显示国家与完整地址，可换行、点击复制，浮窗只显示完整地址。旧的双 URL 清晰/模糊地图、径向遮罩、`navigation-*` 样式和旧缩放中间值均废弃。
- Wattsonic Technology 的公司地图复用同一组件和同一视觉契约；调用方通过
  `entityLabel` 提供公司名，使地图与图片的无障碍名称不再误写为 plant。该参数
  只影响语义标签，Site details 未传时继续使用 `this plant`。
- 定位点位于 Hero 约 `75% / 39%`，保留共享 36px 按钮命中区。深色模式使用玻璃圆钮与两圈波纹，blur `14px` / tint `.24`。浅色模式恢复 36px 共享玻璃圆盘，blur `18px` / tint `rgba(238,238,238,.64)`，并保留 8px 纯色 `--wd-accent-blue` 蓝芯、淡蓝光晕、核心呼吸与两圈 `1.3s` 错峰波纹；波纹使用深蓝灰描边和克制蓝色 glow。浅色 `::after` 白点、hover 指针白高光与额外外描边/阴影继续隐藏。减少动态效果时停止全部动画并保留静态蓝点。地址右侧内距 `24px`、底部 `28px`；底图简化不得删除定位、地址浮窗或复制交互。
- Hero/Company/Contact 共用 `createInfoGroup()`，无卡片底和描边；图标默认实心面状，使用 Labels/Secondary 加 `opacity:.78`。Plant picture、账户命令菜单同样使用实心图标，`Edit account` 为实心铅笔/底线，`Manage access` 为实心锁体/锁梁与负形锁孔。
- `Manage access` 的权限分组图标属于接口数据，不是本地装饰替换：每行直接使用 `permission.icon`，位于圆角权限行内部的权限名称左侧，当前尺寸为 `18px` 固定盒、`object-fit:contain`，图文间距 `10px`。接口无图时只省略图标，不显示 broken image；图标使用空 `alt` 与 `aria-hidden`，权限名称仍提供按钮的可访问文本。保存 payload 只提交 `userId / permitGroupId / displayStatus`，不得把展示用 icon 写回接口。
- Site details 当前可见编辑控件全部按共享字段分层：Select 使用 Adaptive Select；标题、地址、Grid price 与 Devices 表单使用 `.wd-edit-field.wd-edit-field--adaptive` 或 Inverter 既有复合字段类。普通 `.wd-edit-field` 的 background blur 继续提供基础采样，Adaptive 外壳负责 1px 描边、轻阴影与深浅主题状态，不能挂完整 Glass Material。标题外壳高 `44px`、圆角 `22px`、textarea 高 `42px` 且透明；左右视觉外扩 `15px`（`14px` 文本内距 + `1px` 边框），查看态与编辑态文字保持同 X、同顶部基线，进入编辑不得上浮或出现灰色底条。选项浮窗继续使用共享 Glass Surface。
- 是 / 否确认弹窗可以保留自己的居中按钮容器，但按钮本体仍必须使用共享 `createStandardButton()` 与相同 variant 材质；primary / `danger-solid` 的可用、hover、focus、disabled 与浅色浮起阴影不能因容器不同而分叉。
- `Energy & tariff` 固定 `Timezone / Price area / Currency / Grid price`，44px 行、20px 内距、卡内 Calendar 标题、无行前图标。Installer 与 Owner 联系方式统一 `13px/18px/400`、1px 竖线、点击复制和 toast，禁用 mailto/tel。
- Owner 账户行分隔线全宽贯穿卡片；行盒左右 `-20px`、内距 `20px`，内容坐标不变，首行无线。Plant picture 的 16px 实心图片图标、20px 空态行高，空卡与 Visitor 等高。
- 范围页签横向滚动容器为 hover/focus 预留上下各 `8px`：列表高度 `calc(100% + 16px)`、`padding:8px`，以 `top:-8px` 和左右 `margin:0 -8px` 抵消，页签位置与 66px 行高不变。

### Site details 2 历史迭代记录（仅追溯，不作为实现依据）

- 本节保留下方中间态用于理解演进；与上方当前最终规则冲突的旧值一律视为已废弃，不得重新写回代码。

- Site details 2 Hero 只使用干净实色底，不允许径向蓝光或白色装饰层污染左侧内容。地图铺满 Hero 四周并继承 `26px` 圆角，`clip-path` 锁定四角。清晰地图与 `24px` 不透明模糊地图使用同一全幅几何；模糊层在下提供左侧真实高斯模糊和地图灰度，清晰层通过椭圆径向遮罩在上方弧形渐入，约 `0%–42%` 保持模糊、`42%–84%` 渐变、之后完全清晰。Mapbox bbox 使用方括号语法与街区级 `15.2` zoom，将真实电站放在右侧清晰区中心 `75% / 50%`。
- Site details 2 编辑态隐藏地图定位图标；Country、Installer company、Contact 统一使用共享选择触发器与 Glass 选项浮窗。右下信息层显示“国家 + 完整地址”，不使用局部玻璃、底色、圆角卡片或额外渐变遮罩；地址直接落在模糊地图上并自然换行且不得省略。
- Site details 2 定位最终覆盖上方规则：定位层使用全 Hero 约 `75% / 34%` 的坐标，即右半清晰地图水平中心与地址遮罩上方空白区垂直中心，直接复用 `createStandardButton({iconOnly:true})` 的 `36px` 共享玻璃圆钮与 `glass.addSurface({radius:18})`，外层叠加两圈错峰扩散波纹。地址区使用 `20px` 实心面性 `plants/detail/location-solid.svg`；hover / focus 通过共享 Glass Surface 浮窗展示完整地址，点击复制完整文本并提示 `Address copied`。
- 定位点玻璃必须让底图产生可见模糊，而不是透明圆底上加光点：继续使用共享 material，只通过 `--wd-glass-blur`、`--wd-glass-saturation`、`--wd-glass-tint` 调整局部材质；深色 blur `14px`、tint `rgba(153,153,153,.24)`，浅色 blur `18px`、tint `rgba(238,238,238,.64)`。`.site-v2-map-pin.wd-glass` 必须设为 `isolation:auto`，避免宿主隔离取消 `backdrop-filter`。浅色蓝点关闭 `::after` 白色光点；核心仅从亮蓝 `#56c4f2` 过渡到 `#0b7fbe / #075c8d`，中心渐变、环形描边和短晕均不得使用白色。
- Site details 标题编辑复用共享 `.site-details-page-title-input`，textarea 使用 `display:block`，单行编辑框与承托层等高，不得因 inline 基线留下额外灰条。编辑框宽度铺满 `.site-v2-title-region` 并与区域左缘对齐，左右内距至少 `14px`；查看态与编辑态标题保持同一 X 与同一顶部基线，进入编辑不得让标题上浮。长标题自然换行增高，查看态与编辑态都不得让标题文字贴边。
- Site details 2 地址浮窗最终覆盖上方规则：浮窗仅显示完整地址，不重复国家，不显示操作提示文字；四边采用明确的内边距，左右统一 `16px`。地址 hover / focus 只出现文字下划线，不使用底部高亮或按钮底色；点击仍复制完整地址并提示 `Address copied`。
- Site details 2 的 Energy & tariff 信息组删除额外前缀图标，只保留卡头 Calendar 标题图标。Alarm email 信息按钮使用 `info2.svg` 的纯图形遮罩，尺寸 `14px`，不附加圆底、边框或阴影；默认颜色直接继承同一行标签的 Labels/Secondary，hover / focus 才切到 Labels/Primary，源文件颜色不参与渲染。
- Site details 2 的 Mapbox 底图使用成对的 `dark-v11` / `light-v11` Public Styles，使用方括号 bbox 与街区级 `15.2` zoom。组件同时渲染全幅 `14px` 地图模糊层和全幅清晰层，清晰层通过椭圆径向遮罩控制弧形过渡。不得用 `backdrop-filter` 替代地图图像本身的模糊；右侧必须清晰可辨，左侧保留真实高斯模糊与地图灰度。
- 本地一次性 Token 引导只允许 `localhost / 127.0.0.1` 的 `?mapboxToken=pk...`；读取后组件立即移除查询参数并尝试写入本地存储，正式域名不接受该入口。
- Site details 2 的 Hero 指标图标按语义固定：Plant type = `organisation.svg`、PV capacity = `solar-panel.svg`、Commissioned = `imgBoldTimeCalendar.svg`、Battery storage = `battery-storage.svg`。PV 与电池必须使用实心面状轮廓，内部网格和电量符号通过负形表达，不能使用线性描边；全部继承指标组的中性遮罩色。
- Site details 2 Hero 与除 `Energy & tariff` 外的资料卡统一引用 `--site-v2-card-surface`；Hero 不得单独更暗，地图左侧渐隐桥接继续使用同一个 surface token。
- Site details 2 地址信息不使用任何独立背景或遮罩；地址文字与定位图标直接落在地图层的模糊区域上，点击复制和 Glass 浮窗交互保持不变。
- Site details 2 Hero 不显示 Plant type 和 Normal 状态胶囊，标题直接作为左侧首项；`--site-v2-card-surface` 使用 `10%` 主文字色与页面背景混合，Hero、常规资料卡和地图桥接保持同一可辨表面。
- Site details 2 Hero 桌面最小高约 `264px`，左右约 `1.1 / 0.9`；标题区上下留白更大，编辑态使用共享标题输入。四个指标为 2×2 透明、无描边的图标信息组并降低高度，右侧地图同步放大。
- Site details 2 资料卡外层与 Energy 标题/数据行统一使用 `20px` 左右内距。
- Site details 2 深色卡片与 Service Ticket 卡片统一使用 `Backgrounds/Secondary`；Hero、资料卡和地图桥接都使用该值，禁止更深黑混合或 Energy 私有 4% 填充。
- Site details 2 的分隔线和描边全部服从全局 `1px var(--wd-separator-nonopaque)`，不保留页面私有的分隔色或不同线宽。
- Site details 共享选择控件的 `asset-14.svg` 向下箭头统一使用 `14px` 字形盒，旧 `10px / 12px` 尺寸废弃。
- Site details 2 的 `Energy & tariff` 单独沿用旧版 `Electricity price` 参考卡：主文字色 `4%` 透明卡面、`16px` 圆角，标题仍在卡内，卡体上下各保留 `16px` 内距。行序固定为 Timezone / Price area / Currency / Grid price，使用 `44px` 行高、共享左右 `20px` 内距、`14px / 510` 标签和常规字重标准界面字体值；卡片按自身内容高度顶对齐，不得被同行卡片拉伸，查看态和编辑态共用同一高度、行序，标题与行标签位置保持不变。编辑态全部可改，Grid price 为无双箭头数字输入，其余复用共享 Glass 选择器，Currency 变化同步单位。
- Site details 2 最终覆盖 Hero 指标样式：四张指标卡与 Company / Contact 共用 `createInfoGroup()`，使用左侧 16px 图标和右侧标签/值信息组，移除 1px 外框、圆角和卡片底色；图标相对完整信息组垂直居中。第一行 `Plant type / PV capacity`，第二行 `Commissioned / Battery storage`；对应 organisation、module-balance、calendar、cell-balance 图标。指标网格使用内容自适应列和 `40px` 中心列距，避免等宽列产生过大空白。指标图标与小标签统一使用 Grid price 的 Labels/Secondary 色。Company / Contact 编辑选择框保持左对齐和 `width:max-content`、`max-width:100%`。`Energy & tariff` 保持原有卡面与行结构，不增加前缀图标。
- Site details 2 的 `Plant picture` 标题图标使用 `16px` 单一连续实心面状图片符号，内部细节为负形；无图卡片与 `Visitor access` 使用相同紧凑高度，有图再随图片自然增高。账户操作等命令型菜单的每个功能项必须在文字左侧配语义图标，图标使用菜单次级色并在 hover / focus 与文字同步提升。
- Site details 2 的 `Owner information` 联系方式和 Installer 联系方式必须复用同一个复制控件格式：`13px / 18px / 400`、次级文字色、hover / focus 主文字色与下划线、`cursor:copy`、中间 1px 非透明分隔线；点击复制并显示对应 toast，不使用浏览器导航链接。
- Site details 2 的信息组图标继续使用 `Labels/Secondary`，但以 `0.78` 不透明度做光学减淡，使 Hero 指标及 Installer company / Contact 的实心图标与相邻小标签视觉重量一致；不要通过改成 Tertiary 或硬编码灰色解决。
- Site details 2 的编辑字段不套完整 Glass Material。共享 `.wd-edit-field` 使用现有浅灰半透明填充并直接应用 `backdrop-filter`：深色 `blur(14px)`、浅色 `blur(16px)`，无 rim、无 reflection、无内阴影和 box-shadow。标题编辑承托层左右各外扩 `14px`、文本内距 `14px`，保证编辑文字与查看标题同 X；所有共享选择触发器自动继承同一规则。
- Site details 2 的 Owner 账户分隔线必须全宽贯穿卡片：行盒通过左右各 `-20px` 外边距扩展到卡片边缘，并补回左右 `20px` 内距维持内容坐标。首行仍无分隔线，所有分隔统一 `1px var(--wd-separator-nonopaque)`。

### 路由与 URL

- 未登录认证页使用独立状态机，不显示工作区 chrome。桌面居中布局的登录、找回密码与完成态共用 `620px` 外层舞台、`360px` 表单列和 `472px` 最小舞台高度；定位固定为“可用工作区垂直居中后应用 `--auth-content-shift:-104px`”，不得逐页复制偏移。`/login` 默认显示 Email、Password、协议选择与提交按钮，登录通过测试 API 成功后保存 Token 并进入 Home；`/login/password` 保留同一表单作为兼容直达页。两者只保留 `Sign in to WattDesk` 标题与业务表单，不显示说明段，`/forgot-password` 默认完整展示 Email、Code、New password、Confirm password、`Get code` 与 `Back to sign in / Reset password`；`Get code` 使用共享 Primary Glass 紧凑尺寸放入 Email 输入框右侧，只有合法邮箱可启用，请求验证码不得切换页面或隐藏其余字段，`/forgot-password/verify` 复用同一表单作为兼容直达页。邮箱格式和错误态、新密码复杂度、确认密码一致性都必须覆盖；找回密码不显示 kicker、说明段或 preview note。注册流程继续保留左侧品牌与插画区。
- 规范 URL 与完整表见 [站点路由](./docs/ROUTING.md)：Home `/home`、Plants `/plants`、电站详情 `/plants/:id`，其余侧栏页面使用对应短路径。`/`、`/home.html`、`/index.html` 以 `308` 规范到 `/home`。
- 地址栏镜像当前激活工作区标签的 `{route, params}`；切换标签、侧栏导航、页面内跳转都更新 URL，刷新和复制链接恢复同一页面，不得回到 Home。
- Plants 列表行和自动建站 `?` 提示中的 `setup` 是明确的新标签入口，调用 `openRouteInNewTab()` 并激活详情标签；自动建站电站的标签标题为 `?`。`Back to Plants` 优先激活来源列表标签并关闭当前详情标签，无来源标签时在当前标签内返回 Plants。侧栏与首页快捷入口仍在当前标签内导航。
- 深链接由服务端/静态资源层返回 SPA 外壳：本地 `server.js` 按路径回退，线上由 `wrangler.jsonc` 的 Workers Assets `single-page-application` 模式回退；`_redirects` 只承担首页规范跳转。不得把业务路径以 `200` 重写到 `/index.html`，否则新版 Workers 会判定后缀归一化循环。HTML 使用 `<base href="/">`，多级路径下的脚本、样式和素材仍从站点根解析。
- 路由层是唯一可以写浏览器历史的位置：页面调用 `openRoute(route,{params})`，不直接在组件里拼 URL 或调用 `pushState`。未知路径和未知电站 ID 显示 not-found，不静默回首页。
- 路由变化先关闭活动浮层；页面标题随路由更新。详情类 URL 使用稳定业务 ID，不按名称或数组下标生成。
- 新增路由同时更新 `ROUTE_CATALOG`、`server.js` 的 `canonicalRoutes`、构建脚本的 `appRoutes` 与对应路由专项；认证路径由 `tests/verify-auth.cjs` 覆盖，其他页面继续由 `tests/verify-routing.cjs` 覆盖。

### Plants 筛选与列可视性

- Plants 筛选入口使用共享锚定浮层。主面板只列 4 个类目：Company、Device、Connection、Running status，宽度 `260px`、高度贴合类目内容，不在内部预留条件区；工具栏入口的右缘与列可视性浮层右缘对齐，筛选条加号的入口则在加号下方展开并与加号左缘对齐。加号面板打开后固定初始视口位置，新增 chip 导致加号重新排版时不得带着面板移动。鼠标悬停或键盘聚焦类目后，以独立 Glass Surface 次级浮窗展示条件；Company 使用 `288px` 承载完整层级名称，Device、Connection、Running status 统一使用 `208px`，保证选项单行且三项同宽。次级浮窗锚定当前类目行，优先出现在空间更充足的一侧并与主面板内缘重叠 `12px`。类目 hover 采用 `380ms` 意图延迟，鼠标斜穿其他类目前往二级浮窗时不得误切换。
- 二级浮窗的垂直基准是**第一个可选项**：第一个选项的文字/行盒与对应一级类目行对齐，而不是让二级标题对齐类目。Company 带搜索框时使用 `100px` 顶部内容偏移，其余条件组使用 `54px`；顶部空间不足时由共享浮窗定位夹紧到 12px 视口边距。
- Company 固定在第一项，条件区顶部提供共享玻璃搜索框；默认展示 15 个节点的多级公司树，展开按钮与复选框同为 `16px` 方形，箭头为 `12px` 且两者垂直中心对齐，支持父级 `checked / mixed / unchecked` 三态。公司名称使用 `Footnote/Medium`（13 / 510 / 18px），仅在文本确实超长时换行，禁止出现横向滚动条；复选框中线对齐公司名第一行。Company 专用的紧凑左侧几何只作用于 `.plants-filter-options.is-company`；Device、Connection、Running status 保持标准内容缩进，不能被公司树的宽度回收规则带到浮窗边缘。Company 列表左侧只保留约 `4px` 容器内距，层级每级 `12px`；名称与默认滑块至少留约 `8px`，滚动条距卡片右缘约 `4px`。面板限制为 `70vh / 520px` 内的最大高度，超出时使用默认弹性模式的共享滚动反馈，并把公司列表节点作为 `content` 传入。标题和搜索框固定，只有列表内容参与上下越界位移；回弹空白必须透明并透出同一 Glass Surface，不能填入普通数据列表的实底色。滑块随回弹同步缩短，松手后恢复。选中顶层公司时，筛选条只显示顶层公司汇总 chip，不展开所有子公司。
- Connection 与 Running status 是两个独立筛选组。Connection 使用 `Online / Partially online / Offline / Unbound` 四态信号图标；Running status 使用 `Attention / Unbound / Normal` 三种运行健康状态及其原始语义图标。Device 的最终名称与筛选顺序固定为 `Inverter / BMS / Heater`；电站可包含多个设备，表格按同一顺序以 `Inverter/BMS/Heater` 组合展示。Device、Connection、Running status 的多选均按并集匹配：电站含有任一选中设备，或命中任一选中连接 / 运行状态，即可展示。筛选条件与表格 Status 图标都使用不透明掩码，不能因导出透明度或从详情页返回而发灰；生成脚本必须把所有 `fill-opacity` / `stroke-opacity` 归一到 `1`，不是只处理原稿常见的 `.7`。表格 Status 的掩码 span 必须同时包含 `.plants-icon` 基础绘制类和对应 `--icon-mask`，只有颜色、尺寸或掩码变量但没有基础绘制层时图标不可见。图标为 14–18px，与所在行文字垂直居中。筛选条件与表格 Status 的图标和文字间距均为 `4px`；Company、Device 的普通条件不加装饰图标。
- 每条条件行由独立复选区和条件名称按钮组成。点击复选框立即筛选且两个浮层都保持打开；点击条件名称/选项主体会应用该条件并关闭筛选。复选框使用 `Accents/Blue` 选中态和更大的白色勾选遮罩。row 本体不画 hover 底，只有文字按钮区域出现一层高亮；复选框与条件之间的间距为 `4px`。条件旁不再显示数量数字。
- 一级筛选与二级条件共用 `.wd-filter-menu` 内胆，四边 `20px`；标题、搜索框、条件区和滚动区沿同一内容线。列可视性继续沿用 `.wd-menu` 的 `20px` 顶部标准。任何可见滚动条统一使用共享 `createScrollFeedback()`：需要回弹的数据列表与浮层列表都传入实际内容节点并启用默认弹性，只有无需回弹的固定滚动区才传 `elastic:false`；Inverter settings 的左侧导航和右侧内容两条轨道都使用 `visibility:"hover"`、`elastic:true` 与真实内容节点，默认隐藏并在宿主 hover 时以共享 `240 / 360ms` 渐入渐出。实际 viewport 的 wheel 必须保持 passive，普通滚动和边界都不得被主线程阻断；`overscroll-behavior:contain` 负责阻止滚动链。只有覆盖在视口上的视觉轨道可以消费滚轮并直接驱动对应 `viewport`。`Ctrl/Cmd + 滚轮` 属于缩放，不得被接管。禁止恢复独立 `.wd-scrollbar`、页面私有滑块或原生 `::-webkit-scrollbar`。
- 共享滚道需要占用内容区外的右侧空槽时，页面只传 `createScrollFeedback({railGutter:4})`，不得写局部负 `right`。组件按默认 `10px` 轨道 lane 加 `4px` 间距自动形成 `right:-14px`，因此内容 viewport 与卡片宽度保持不变；`railGutter:0` 表示整个 lane 紧贴宿主外缘。可浏览列表、选择器和长列表默认启用同一套上下 pull surface、内容位移、滑块缩短与 spring 回弹；仅固定高度编辑器或明确无需回弹的控件允许 `elastic:false`。
- 有筛选时在工具栏下显示条件条。每个具体条件是独立小 tab，只显示条件文字，例如 `Inverter`；tab 后面是复用完整筛选内容与交互的加号，点击后在加号下方左对齐打开主筛选面板，`Clear` 固定在条件区最右侧并始终垂直居中。条件条使用 `Backgrounds/Tertiary Elevated`：深色 `#3A3A3C`、浅色纯白，chip 使用 `Fills/Secondary`；深色不能再使用与渐变面板左端同为 `#2C2C2E` 的普通 Tertiary。Plants 表头和数据滚动区必须分成两个表格/两个滚动层，列宽与横向位置实时同步；表头位于滚动区外，透明显示父面板背景，滚动行不能进入表头区域，也不能使用 `backdrop-filter` 形成模糊色带。浅色表头使用与 `.wd-main-panel` 相同的底色。Plants 搜索字段必须位于表头与筛选条之上，使玻璃投影完整绘制，不能在表面交界处被截成浅边。
- Plants 的刷新是一次本地列表重置：点击后仍只让刷新图标转一圈并防重复触发，同时清空全部筛选、恢复默认列显隐和默认 `Last update` 降序排序，三者在同一轮渲染中完成。搜索词和收藏状态不被刷新清除。刷新完成提示需说明视图已重置。
- Plants 行高亮由首末单元格拼成整行 `10px` 圆角。首末半径必须常驻在 `.plants-cell:first-child` / `:last-child`，状态规则只切换背景；焦点离开后的 `360ms` 淡出期间四角保持完整，不能出现直角残影。
- 列可视性菜单继续使用共享 `.wd-menu` 外壳和 36px 行，但每行状态图标改为用户提供的 `Eye` / `Eye Closed`，固定在文字前；不得再放尾部对勾。显示时 Eye 为 Labels/Secondary，隐藏时 Eye Closed 与文字为 Labels/Tertiary，hover / focus 恢复主文字色。`Plant type` 不再列为可切换列。
- Company 列默认隐藏，仍保留在 Columns 菜单中供当前页面会话临时显示；stub / live 首次渲染和 live 数据回包都不得覆盖该默认状态，页面刷新重置也恢复为隐藏。
- 筛选与眼睛图标原稿存放在 `design-preview/design/figma/plants/icons/`，运行副本在 `design-preview/home-assets/plants/icons/`，来源索引为 `design-preview/design/figma/plants/icons-source.json`。筛选数据仍是本地样本，不宣称后端查询、权限或持久化。

- Device、Connection、Running status 小条件浮窗的选项内容使用约 `20px` 标准左内缩；选项按钮内部再保留 `8px` 文字左内距，复选框、文字和 hover 背景都不能贴住左缘。该调整只改变水平位置，浮窗宽度、高度与底部坐标保持不变，Company 的 `.is-company` 紧凑规则不受影响。

## 8. 开发与验收

1. 阅读根目录 `AGENTS.md` 和本文；确认最新要求及正确 Figma 节点。
2. 查已有 token、素材、材质和交互，明确共享修改的影响范围。
3. 先修改共享层，再装配页面。关键设计或业务缺失时补充信息；常规实现选择自行判断。
4. 检查深浅主题、各控件状态、动画反向、连续点击、快速点击与键盘；默认日期/时间控件验证“预设写草稿、Apply 才提交”，Energy trend 单独验证“预设立即查询、自定义范围 Apply 提交”。减少动态效果单独验证。
5. 运行相关检查。视觉修改需真实浏览器截图，不能只通过语法检查；共享参数需扫过全部使用表面。
6. 同步规范和页面说明，交付时如实说明完成内容、验证及已有边界。

验证范围按风险分层，不能把“匹配检查”默认解释成全量检查：

- **页面局部快速路径（默认）**：单页或单模块的 CSS、DOM、文案、局部交互修改，运行 `npm run check`、对应专项脚本和真实浏览器截图。例如 Site details 2 使用 `npm run test:file -- tests/verify-site-details-v2.cjs`。整套通常约 10–20 秒，不需要运行 `npm test`。
- **相关多套件**：同一页面的共享 JS 被多个相邻页面消费时，运行这些页面的专项脚本；Site details 的可见页面专项与旧路由兼容专项仍需分别验证，但没有必要启动无关的 Home、Service Ticket、Statistics 与工作区标签测试。
- **全量路径**：`npm test` 串行执行 54 个 Playwright 套件，耗时过长，不自动运行。修改 `foundations/`、通用 `components/`、glass、motion、theme、路由或跨页面约定时，改为运行 `npm run check`、受影响的多个页面专项、必要构建与截图；只有用户明确要求时才执行完整回归。
- 连续视觉批注期间不要每轮重复全量测试。先把批注批量完成，再做一次最终分层验证；若全量运行中代码已变化，旧结果无效，应停止并在修改完成后重新选择检查范围。

在 `design-preview` 目录运行：

```powershell
npm run dev
npm run check
npm run test:file -- tests/verify-site-details-v2.cjs
node tests/verify-home.cjs
node tests/verify-shortcuts.cjs
node tests/verify-routing.cjs
node tests/verify-plants-filters.cjs
node tests/verify-workspace-tabs.cjs
node tests/verify-glass.cjs
node tests/verify-theme.cjs
node tests/verify-foundations.cjs
node tests/verify-components.cjs
node tests/verify-motion.cjs
node tests/verify-search.cjs
node tests/verify-time.cjs
npm run sync:themes
npm run sync:type
```

`npm run test:file -- tests/<file>.cjs` 是默认验证入口，只运行指定专项。`npm test` 虽覆盖 54 个套件，但耗时过长，当前项目规则是不自动执行；只有用户明确要求完整回归时才运行。日常和共享改动以 `npm run check`、最相关的页面专项、必要的共享消费方专项、构建和截图组成证据链。浏览器运行配置见 `design-preview/tests/runtime.cjs` 和运行 README，可通过环境变量指定 Playwright、Chrome、Python；截图输出到 `tests/output/`，可整体清理，固定基线 `tests/fixtures/` 与 `verify-*` / runner 文件不得删除。`npm run test:visual` 对比整理前四张主题/尺寸基线，`npm run audit:assets` 检查引用。更新归档来源后用 `npm run sync` 生成运行数据与样式；生成文件不手改。

## 9. 维护约定

- 新增通用内容先补共享实现和本文，再供页面复用；对话不能成为唯一规则来源。
- 最新明确反馈与旧条目冲突时修改旧条目，记录日期，不并列保留矛盾规则。
- `AGENTS.md` 保存开发约束和阅读入口；本文保存详细设计表；`docs/PROJECT-STATUS.md` 保存当前实现与边界；`docs/USER-REQUIREMENTS.md` 保存用户明确修正；架构和组件手册记录实际用法。
- 本文描述可复用基础，不宣称全部历史原型已迁移，也不构成擅自改变所有旧页面的授权。
- 规则归档只记录用户最终确认的方案与仍有效的实现约束；一次性调整、已推翻方案和未确认推测不得写成全局规范。
