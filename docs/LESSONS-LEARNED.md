# 经验与防回归清单

更新：2026-12-03。本文只记录已经发生、已纠正且容易再次踩到的问题。开工前先读本页，再读 [用户要求记录](./USER-REQUIREMENTS.md) 和与任务相关的组件文档；Inverter settings 的有效页面规则见 [页面契约](./INVERTER-SETTINGS.md)，本页只保留可复用的根因和验收方法。用户当前明确要求仍优先于历史经验。

## 2026-12-03 已登录账户刷新不能先画演示身份

- **现象**：刷新已登录页面时，侧栏底部先出现 `Carl Wang / Organisation admin`
  和一块黑色箭头图片，随后才被真实账户替换。
- **根因**：页壳直接写死演示账户作为首帧；真实 `/user/current` 异步返回后才覆盖。
  账户双箭头同时先以普通 `<img>` 出现，去透明 mask 准备完成后才变成图标。
- **最终规则**：已登录时同步读取最近真实用户缓存并首帧渲染；无缓存先隐藏账户
  身份，真实响应后一次显示。仓库型本地 stub 才使用演示账户。缓存必须在重新登录、
  退出和修改密码时清除，避免账号切换时显示上一用户。
- **图标规则**：账户双箭头首帧直接使用 `currentColor` 遮罩和同步 fallback mask，
  不得先插入原始图片。异步 mask 规范化只能替换颜色源，不能改变首帧形状。
- **验收**：延迟 `/user/current` 时，刷新首帧仍显示缓存姓名/职位，且
  `.target-account-arrow img` 数量为 `0`；放行响应后再原位更新为新数据。
- **头像闪烁**：共享 `updateAvatar()` 不能每次调用都删除当前图片并把字母头像
  设为可见。相同 URL 必须直接返回；不同 URL 要保留旧图直到新图 `onload`；
  没有旧图时先保持中性圆形并隐藏字母，只有新图失败才显示字母。
- **头像验收**：刷新后连续采样头像节点必须是同一张已加载图片，字母层始终隐藏；
  接口返回相同 URL 后 `.wd-avatar-image` 节点不能重建。
- **stub 不能沿用真实会话缓存**：`dataSource=stub` 必须始终使用演示账户；如果 stub
  页面残留 test/live Token 但本地没有账户缓存，不能进入“等待真实用户”的分支，
  否则账户区会永久空白。缓存优先只适用于 test/live。

## 2026-12-03 Modal backdrop 在 Chrome 中不能动画 blur 层

- **现象**：系统 Chrome 打开全屏浮窗时，背景先逐渐模糊，随后突然变深、变黑；
  侧边 Chromium 预览正常，但所有共享 Modal 都受影响。
- **根因**：`.wd-modal-backdrop` 入场同时插值 `--wd-modal-veil-blur` 与
  `background-color`。Chrome 需要逐帧重建 `backdrop-filter` 合成层，最终帧
  可能与前面的合成结果发生跳变。
- **最终规则**：blur、饱和度和 tint 首帧即使用最终值，只动画遮罩层的 `opacity`，
  并使用 `linear`；`will-change` 只能写 `opacity`。不要通过增加中间 blur 关键帧、
  调整 easing 或把遮罩拆成多个透明滤镜层规避。
- **验收**：共享 modal 入场关键帧只能包含 `opacity`；多个动画时间点的
  `backdropFilter` 与 `backgroundColor` 必须完全相同，opacity 必须单调递增。
  Chromium 预览通过不能替代系统 Chrome 验收。
- **时长回退**：修复合成问题后，`520ms` 的整屏模糊等待仍被用户判定过慢。
  当前最终节奏为遮罩 `220ms`、内容 `300ms`、窗口 `360ms`；退场保持 `420ms`。
- **人工验收**：用户已在两个页面手动复测并确认当前背景动画通过，要求保留。
  未提供具体页面名称，记录时不得自行补写。

## 2026-12-03 Device track 的清除、聚焦和视觉边界不能只按单一事件路径验证

- **清除消失**：内嵌浏览器和辅助技术路径可能只触发 `pointerdown`，没有后续
  `click`。清除必须在捕获阶段同时处理 `pointerdown` 和 `click`，键盘 Enter 仍由
  click 路径覆盖；三条路径都必须用“已有成功结果”的状态做回归，不能只测空输入。
- **首次聚焦失败**：权限加载期间预先 `disabled` 输入框会吞掉第一次点击。输入框应
  保持可聚焦，只延后真实搜索请求；用户主动点击搜索区任意位置后显示光标。
- **进入页自动聚焦**：页面进入即聚焦会让 `focus-within` 把 placeholder 提成主文字
  色，看起来像“黑色占位内容”。刷新和重新进入页面不得自动聚焦；空输入保持
  Labels/Secondary，主动点击后才清空 placeholder。
- **阴影被裁切**：`600px` 内容列直接作为 `overflow-x:hidden` viewport 只有约
  `7px` 余量，搜索玻璃阴影会被左右切掉。最终使用 `648px` 外容器、左右 `24px`
  optical gutter 和 `600px` 可见内容列。
- **权限 fail-open**：`/user/current` 或 `/permit/list` 失败不能被当作权限允许。
  权限读取失败应显示 Retry；显式 `Device_track=false` 才隐藏入口并拒绝搜索。
- **连接动画不完整**：动态信号柱曾通过 `fill-opacity === "0.3"` 识别 muted 柱，
  因而调用方传 `.55` 时 Offline / Unreported 柱没有动画，红色告警还可能被误选。
  path 必须显式写 `data-connection-tone`，按 tone 选择 ink / muted / alert。
- **验收环境**：判定 stub 固定样例和侧栏位置必须使用独立
  `WATTDESK_DATA_SOURCE=stub` 服务；共享 test 服务中的数据量、连接态和布局会
  导致错误结论。清除必须同时在普通 Playwright click、pointerdown-only 和当前
  in-app browser 真实激活路径中验证。

## 2026-12-03 Cell balance 加载结构与危险动作再次分叉

- **现象**：Cell balance 的真实列表有标题下间距，但加载骨架贴着 Ongoing / Finished
  标题；列表和详情的 End 又退回浅红描边，与用户指定的 Logout 实心红按钮不一致。
- **根因**：加载分支直接拼接 heading 与 skeleton，绕过了真实列表使用的
  `.cell-balance-group-content`；End 入口使用 `danger`，只有确认弹窗使用
  `danger-solid`，同一危险动作被拆成两种视觉语义。
- **最终规则**：加载骨架也必须包进 `.cell-balance-group-content`，标题与骨架保持
  `4px`；列表 End、详情 End task 和危险确认统一选择共享 `danger-solid`。不得在
  Cell balance 复制红色材质或只把中性按钮染红。
- **网络边界**：本次用户明确说明先前的 unavailable 来自本地网络问题，只要求修
  骨架样式。Cell balance 继续显示现有错误与 Retry，不因这次问题加入本地样例回退。
- **验收**：延迟 503 时实际测量标题底边到骨架容器的间距为 `4px`；列表与详情 End
  均断言 `wd-button--danger-solid`；原有错误 Retry、确认、写后刷新和响应式套件继续
  通过。

## 2026-12-03 Module balance 弹窗的共享 Tab、历史切换和侧向滚道

- **现象**：Module balance 创建弹窗与 Cell balance 的分段控件尺寸、位置不一致；
  任务详情再次点击当前 `Task history` 没有返回列表；点击任务时先清空列表，出现
  一帧白色空白；历史滚道覆盖任务行。
- **根因**：两个弹窗各自声明分段尺寸；共享分段控件对当前已选 tab 的重复点击直接
  return，不触发页面 `onChange`；进入详情时先删除列表再等待接口；滚道仍使用
  viewport 内的右侧偏移。
- **最终规则**：两个弹窗统一使用
  `.wd-segmented-control--dialog-tabs`：本体 `36px`、全宽等分、上下 margin
  `10 / 14px`；弹窗外壳同为 `760 × 680px`。选中任一弹窗中的当前 tab 且处于详情时，
  返回该 tab 的列表，不能停留在详情。
- **历史列表**：直接复用任务中心分组与行样式，但弹窗内隐藏 Plant，将六列收为
  Mode / BMS SN / Balance time / Created / Ended 五列；侧边栏任务中心保留 Plant。
  列表底部不留空白，最后内容贴住操作栏分割线。
- **详情与滚动**：摘要左右内收 `18px`，Balanced modules 卡与内容区等宽。滚道通过
  共享 `railGutter:4` 放在 viewport 右侧外槽，不占内容宽度、不覆盖任务行；外层
  容器不得 `overflow:hidden` 裁掉外置轨道。
- **闪白修复**：点击任务后保留原列表，详情响应成功或失败返回后再一次性替换；
  不得先渲染空 DOM 或独立空白 loading 面。刷新已有详情时也保留旧内容。
- **创建动作**：按钮文案为 `Start balancing`，页签仍为 `Create plan`；无模块选择、
  加载中、只读、提交中禁用。不能靠点击后显示校验文案代替禁用态；校验若出现必须
  单行显示。
- **验收**：断言两弹窗及 tabs 的 dialog 相对几何完全一致；五列且无 Plant；底部
  gap `0`；摘要 `18px`、详情卡满宽；滚道位于 viewport 外 `4px`；延迟详情响应期间
  列表仍可见；无选择按钮禁用，选择首个模块后启用。

## 2026-12-03 权限异步返回不能整行重建 Battery 操作区

- **现象**：Cell balance 的权限读取比首帧晚返回；若随后调用 `render()` 重建设备
  列表，新生成的图标会错过首轮 `prepareIconMasks()`，测试读到 URL 而不再是内联
  不透明 mask，同时也会打断 hover、焦点和正在进行的行交互。
- **最终规则**：Battery 行先创建稳定的 Cell balance 动作节点，按
  `Cell_balance_read` 只切换 `hidden` 和操作区可见性；权限完成不得重建整行。
  `isBalanceBtnDisplay` 与读取权限缺一不可，提交再单独检查 `Cell_balance_set`。
- **创建数据**：多簇电芯选择只提交有选中 Cell 的簇，空簇跳过；`nestedBalanceList`
  必须保持 BMU 顺序的 0 / 1 矩阵，不能在 UI 合并所有簇后压平。
- **验收**：异步权限返回后设备图标仍为不透明 mask，焦点不丢失；创建弹窗断言簇
  数量、BMU 数量、每行 24 节 Cell、全选 / 重置、提交 payload 与成功后清空选择。

## 2026-12-02 Plant context 不能信默认时区，也不能在桌面硬拆两行

- **现象**：中国测试站显示 Ghana 时间，且 1402px 桌面把状态、通信、天气、地点拆成两行。
- **根因**：前端先信 `info.timezone / runtime.timezone`；测试 API 返回 `Africa/Accra`。同时 `901–1450px` 媒体规则把 context 强制改成单列两行。
- **最终规则**：`plant-timezone.js` 的 `resolvePlantTimeZone()` 先按已知地址 / 国家校正，未知地点才回退显式接口时区。`live-detail.js` 将解析值写回统一 bundle，所有消费者读取同一 IANA 时区。
- **布局规则**：Plant context 桌面优先同一行；空间不足时只让地点文字收窄，`≤900px` 才顺序展开。状态、通信、天气、定位的名称、图标和语义色复用 Plants 列表定义，天气与定位使用实心图标。
- **验收**：数据层断言 `China + Africa/Accra → Asia/Shanghai`、天气去掉 `(Day)`；Stub / live 浏览器都断言四项同一行、状态与通信和列表一致、天气与 `runtime.now` 非占位值，并在 1402×1261 实测无横向溢出。

## 2026-12-02 Plant context 时钟与票据按钮不能依赖后续异步结果补入

- **现象**：Plant context 的本地时间停留在进入页面的时刻；Service tickets Modal 的 `New ticket` 在权限返回后才出现，工具栏发生跳动。天气图标在 16px 下有多根短射线，视觉发碎。
- **最终规则**：live context 的时钟读取校正后的站点 IANA 时区，按整分钟定时原位替换地点行时间；页面重新可见时立即校准。时钟更新不得重建 context 或玻璃 / 布局节点。天气图标使用更完整的实心云日轮廓，避免短射线堆叠。
- **票据按钮规则**：`New ticket` 在工具栏首帧创建并占据最终位置；权限 pending 时禁用但保持正常 opacity，权限确认后原位启用，拒绝时才移除。验收应延迟 `/permit/list/{userId}`，断言 pending 与 resolved 状态的 `offsetWidth / offsetHeight` 不变。
- **顶距回退**：Plant context 的 `5px` 顶部间距试改已被用户判定过近并撤回。最终继续使用页签 `16px / 14px` 与 detail viewport `8px` 的组合节奏，内容垂直居中；不要只依据单个截图再次压缩。

### 2026-12-01 日终归档索引

- 工作区标签身份、live 冷启动恢复与重复页面去重见本页对应条目。
- Energy trend 的标签 DOM、长标签宽度动画、Battery / Heater 扁平指标、Battery
  Cell / Balance、空态网格、Select 对齐、高密度采样和全屏退出均为独立根因，
  不得只修最终截图而不修对应状态。
- 设备统计必须固定高度；产品必须按实例而非类别组织；设备拖动必须避免逐帧
  DOM 重排、全卡布局读取和 fixed 祖先坐标；松手阶段不得提前退出拖动态。
- 设备行分割线不能依赖卡片兄弟选择器；必须常驻于卡片自身并使用共享透明度交接。
  Sub-master 长 Model 必须自然换行；Tag Add / Edit 固定窄版 `640px`；Check code
  默认显示四位明文。
- 同组分隔线不能只比较 CSS height / alpha，必须在真实 DPR 下验证物理像素、
  透明布局轨和共同不透明颜色。
- Fault & warning 的入口是 route-backed Modal，不是独立整页或页内小卡；
  底层 Overview、关闭恢复、尺寸、底部高光和站点时区必须一起验收。
- 规则正文只保留当前有效方案；已被替代的旧宽度、旧掩码、旧动画等具体实现
  不再长期并列陈列，必要的过程追溯统一放入 `CHANGELOG.md`。

## 2026-12-02 Fault 一次挂载全部历史会把真实数据变成性能问题

- **现象**：真实测试电站返回约 2000 条 Closed 告警；虽然月份默认折叠，旧实现仍为
  每个事件创建按钮，首次打开弹窗挂载约 2000 个隐藏节点并显著增加内存与布局成本。
- **最终规则**：Ongoing 与月份索引先返回；月份只在展开时请求并渲染。系统筛选变化
  时同时刷新 Ongoing 与月份索引，并使用当前 `subSysId`；切换筛选后清空已加载月份，
  避免把其他系统的旧记录混入。
- **时区**：Closed 月份 key 的 fallback 也必须接收电站时区，不能继续调用浏览器
  本地 `getFullYear/getMonth`。所有绑定电站的时间统一使用相同 IANA 时区。
- **未来日期**：日期组件必须显式支持 `maxDate`，同时约束日格、月份翻页和手动输入；
  不能只禁用 Next 按钮。Statistics 缓存键加入电站时区，时区保存后清理旧缓存。
- **快速筛选竞态**：Fault 的系统级 load 和按需月份请求都必须带代际 token；
  只有当前 token、当前 `subSysId` 和当前月份仍匹配时才能提交响应或清理状态。
- **验收**：真实测试电站首次只存在当前展开月份的事件 DOM；展开下个月才增加一次
  `complete/month/list` 请求；失败显示 Retry；在非欧洲浏览器时区下月份和详情时间
  仍按电站时区显示。

## 2026-12-02 全量回归中的测试稳定性

- **运行环境**：stub 视觉与路由回归必须指向独立 `WATTDESK_DATA_SOURCE=stub`
  服务；`dev:test` 的 test 数据源不能用来验证固定样例标题、详情和设备卡。
- **过渡态**：读取精确计算颜色前必须等待 CSS transition 完成；若浏览器用
  `oklab(...)` 序列化近乎透明的颜色，应比较 alpha 阈值而非字符串全等。
- **异步首帧**：共享 Scroll Feedback 等控件可能在下一帧同步，断言可见性前先用
  `waitFor({state:"visible"})`，不能以同一事件循环内的瞬时状态判定失败。
- **主题截图**：比较往返截图时忽略单通道抗锯齿抖动，但必须单独统计
  `>1` 通道差异；不能为了通过而放宽真实材质或颜色变化。
- **慢加载**：完整套件中的嵌套 timeline 页面需要显式更长的 `waitForFunction`
  超时；单套件通过不能覆盖冷启动/资源竞争场景。
- **Overview 摘要不是完整列表**：Service tickets 摘要必须在 `slice` 前过滤
  `status === "ongoing"`，Closed-only 电站不能显示 Closed 行；空态文案固定单行
  `No ongoing service tickets`，完整 Modal 才保留所有状态和自身空态。

## 2026-12-02 Operations 高度按内容分配，空态光学偏移只保留一个终值

- **现象**：Fault 1–2 条时曾继续按剩余空间权重拉高，2 条空态与多条共用同一
  比例；Service tickets 空态又在 `64 / 80px`、`4 / 6 / 10px` 负位移之间反复，
  导致卡片底部留白和文案中心线持续变化。
- **最终规则**：Fault 行固定 `30px`、上下 `0`、左右 `16px`、`row-gap:0`。Fault
  0 条固定 `80px`，1–2 条按内容高度并保留末行下 `10px`，3 条以上才与 System log
  分配剩余高度。Service tickets 展示全部 Ongoing，1–2 条按内容，3 条以上再分配；
  空态与 Fault 同为 `80px`，标题顶部 `12px`、标题行 `20px`、到正文 `6px`。
- **空态定位**：Service tickets 文案先在剩余正文区域通过布局居中，再固定使用
  `transform:translateY(-6px)` 做光学上移。`64px` 卡、`transform:none` 以及
  `4px` / `10px` 偏移都是已废弃中间态，不得重新引入。
- **验证方法**：专项同时断言两类空态等高、标题相对顶部一致，并验证空态文案
  相对正文几何中心固定上移 `6px`；仅目测截图不能代替中心线与实际边界值。

## 2026-12-02 Operations Modal 不能在打开前重建 Overview

- **现象**：Fault & warning、System log、Service tickets 原先通过完整路由渲染路径
  打开，点击后会重新生成 Overview、图表、Statistics 和设备轨，出现数秒等待。
- **最终规则**：已加载同一电站 Overview 时，三个入口只创建 route-backed Modal 并
  更新 URL；底层 Overview 节点保持原身份，关闭时只移除弹层。弹窗数据校验在首帧
  打开后异步执行，不能阻塞视觉反馈。只有刷新或首次深链接没有可复用 Overview 时
  才允许完整渲染。
- **验收方法**：打开前后比较 Overview 的探针属性或节点身份，并记录从点击到 Modal
  节点出现的时间；不能只检查 URL 和最终弹窗内容。专项应覆盖 Fault、System log、
  Service tickets 三个入口及关闭后的上下文恢复。

## 2026-12-01 Fault & warning 入口尺寸和时区是同一组回归

- **现象**：实现曾在页内小卡、独立整页与大尺寸 Modal 之间反复，关闭后上下文容易
  丢失；底部填充又曾把列表和详情直接露到玻璃边缘，或为对齐关闭按钮制造整列空带。
- **最终规则**：URL `/plants/:id/faults` 使用 route-backed Modal。底层 Overview
  保持挂载；刷新恢复弹窗，关闭 / Esc / 遮罩返回原 `device / subsystem`。桌面使用
  `1364 × 900px` 上限、左右 `22px` 内距，详情右缘和底部对齐关闭按钮。
- **底部处理**：左侧列表与详情工作区填满弹窗底部；只有列表最后约 `14px` 通过
  mask 渐隐进 Glass Surface 高光。右侧详情保留 `22px` 正常留白，不能恢复整列
  底部空带。滚动轨道统一 `railGutter:4` 放入外侧槽位。
- **时区处理**：绝对时间格式化、同日判断和 `formatYearMonth()` 必须共用电站
  IANA 时区。live 先按已知地址 / 国家校正，未知地点才回退
  `info.timezone / runtime.timezone`；stub 从国家映射；
  不能只修列表文案而让详情或月份分组继续受浏览器时区影响。
- **验收**：弹窗 role / aria-modal、底层面包屑与页签、刷新恢复、重复打开防重、
  Escape 回 Overview、右侧 / 底部 `22px`、左侧底部 `0px`、mask 和 rail 外槽同时
  通过；在非电站浏览器时区下验证日期、时钟和月份 key。

## 2026-12-01 工作区标签只按标题或电站 ID 去重会误删不同页面

- **现象**：重复打开同一页面会产生视觉相同的标签，刷新后还可能再补一个；但同一电站的 Overview、Devices、Site details 或不同子系统又是不同页面，不能合并。
- **最终规则**：标签身份使用 `pathForRoute()` 的规范页面位置。Plants 列表忽略筛选参数并保持单例；同一电站的其他页面按完整子路径、`device / subsystem / serial` 等参数区分。完全相同的页面只保留第一个标签。
- **导航**：`openRoute()` / `openRouteInNewTab()` 命中已有规范页面时直接激活；从 `Add` 新建的临时 Home 导航到已有页面时，激活目标后关闭该 Home。
- **单 Home**：已有 Home 时 `Add` 只激活原 Home，不得继续创建同名标签；只有当前不存在 Home 时才创建临时 Home。
- **参数与反馈**：带筛选参数的业务入口在激活已有 Plants 后仍要应用新参数；命中已有标签使用轻量 toast 说明已切换，不静默无响应。
- **可辨识标题**：同名但不同页面追加 `Overview / Devices / Site details` 等后缀；页面上下文必须优先保留，不能只从尾部截断。
- **未保存保护**：tab 切换、键盘切换和关闭都读取当前 route view 的 dirty 状态，用统一 `Discard / Stay`；Stay 必须保持标签、DOM、滚动和焦点不变。
- **网格值不能靠 nowrap 硬塞**：Sub-master Model 曾强制单行，长名称在原列内产生溢出并覆盖 Hardware version。长文本应在所属列内自然换行并让网格行增高；验收需用真实长 Model 检查行数大于 1，且文字 Range 不越过下一列。
- **恢复**：`sessionStorage` 恢复和再次持久化前都要去重；活动重复项的 `{route, params}` 与页面快照合并到保留项，`activeId` 重映射。当前 URL 命中已有页面身份但参数更完整时，更新该标签而不是新增。
- **验收**：同一 Plants 列表只保留一个；相同详情页重复打开保持不变；同一电站 Overview 与 Devices 同时存在；刷新可消除旧会话里的重复页面且不丢当前活动页。

## 2026-12-01 Cell / Cluster / Statistics 收尾

- **Cell 类别漏项**：本地只实现了 Module voltage、Cell voltage、Module balance、
  Cluster SOC，线上第 5 类是受控的 Balance status。最终顺序固定为
  Module voltage / Cell voltage / Balance status / Cluster SOC / Module balance。
  Balance status 是离散状态，不是连续折线：必须用一条条水平线段表示连续均衡
  区间，状态轨左侧不显示标题。
- **导出错误**：Cell chart 使用普通 `BATTERY` payload 会漏掉模块选择。最终必须使用
  `BATTERY_MODULE + bmuSns`；普通 Battery 在选中簇时附 `bcuSn`。
- **多簇过滤错误**：Cell 请求如果始终使用 `clusters[0]`，用户在菜单选择其他簇后
  会被过滤成空模块。当前簇 ID 必须随请求进入数据层，并同时用于 Cell 与
  Cell balance。多簇入口属于左侧 `System / Cell` 分段控件的 System 段：
  System 右侧带小三角，点击打开簇菜单，不再额外放一个 Cluster Select。默认
  System 必须清空 `bcuSn`，不能偷偷落到第一个簇；菜单使用共享
  `.wd-menu-list` / 36px `.wd-menu-row`，固定先列 System 再列真实 Cluster。
  选中簇后 System 段文案必须切为簇名；将 row 直接挂在带 `gap:10px` 的
  `.wd-menu` 下会把共享菜单撑出大块空白。选中标记必须使用共享
  `selection/check-circle.svg`，不能沿用普通菜单的 tickle 勾线。宽菜单左缘
  还必须由共享 `_autoOutside` 外移一个 `30px` 圆角；显式 `offsetX:0` 在共享层
  被视为覆盖值并关闭该行为，是菜单与触发按钮齐平的根因。线上菜单本身用
  `clusters.length > 1` 控制可见性；本地不能用 `> 0`，否则单簇会出现无意义的
  `System / Cluster #1` 二选一。
- **Realtime 快照**：Cell 模式只有折线不足以复刻线上最新状态。Realtime 必须显示
  模块电压、模块均衡状态和全部电芯值，轮询时只更新内部 body，不能重建玻璃宿主。
- **Cell 均衡信息不能重复列两份**：Cell 电压浮窗以模块卡承载 24 节读数，正在
  均衡的 Cell 只在原行加柔和红色底。另建 balancing cells 列表会让同一数据重复、
  打乱阅读顺序，并容易因列数自适应产生空白。Balance 状态轨使用独立
  `Balance Function` 列表，不显示 `CELL / FROM / TO` 表头；Cell 名与合并时间
  范围两列展示。重建状态轨时必须把既有浮窗宿主重新挂回，
  `replaceChildren(svg)` 不能意外将 tooltip 从 DOM 删除。
- **浮窗紧凑化不能靠盲目缩宽**：只要模块大卡仍保留 border 或 inset 边缘光影，
  圆角收口就会形成用户可见的外框。大卡必须完全取消边缘装饰，只保留背景；
  Cell 两列均分、中缝约 `10px`、纵向零 gap，每个小矩形恢复底边；均衡态背景
  四角都圆。把单行固定成 `150px` 会留下过大中缝，不能再用。Balance 浮窗最终
  使用内容宽并贴近状态矩形顶部约 `8px`、body 最大高 `285px`，状态轨层级高于控制行。
- **Battery 极值不能只读数值**：线上 `maxVoltage / minVoltage /
  maxTemperature / minTemperature` 会与 `*DeviceNo` 配对。adapter 若只做
  `Number(value)`，不仅会丢掉 `C1-M1-C19` 一类设备号，对象值还会被判成 null。
  稳定 DTO 必须在数值序列旁保留 `deviceNumbers`，主图和拆分图读数显示
  数值 + 单位 + `(deviceNo)`，设备号数组本身不得成为折线。
- **Battery / Heater 名称不能直接信接口短名**：线上先与硬编码图例合并，最终
  使用 `SOC(%) / CCL(A) / Max. Cell(V)(ID) / Power(W) / Heating Power(W)` 等
  完整名称。接口 `legendName` 只用于未知字段兜底。
- **浮窗内部按钮不能触发图表拖动**：固定读数关闭按钮位于 plot 内，若 plot
  的 `pointerdown` 不忽略 `.plant-overview-trend-readout`，pointer capture 会把
  关闭动作改写成一次新的图表点击，表现为按钮无效。关闭按钮本身使用 `20px`
  圆形 Glass Surface 和 `10px` X，并在隐藏或重绘时释放独立材质。
- **浮窗首帧不能先使用旧锚点**：如果 CSS 保留 `bottom` 默认值，JS 完成测量前
  会先在旧位置绘制一帧，再跳到最终位置。必须按“取消 hidden → visibility:hidden
  → 测量并写入 left/top → visibility:visible”的顺序显示。
- **时间范围不能重复列头与双日期**：Balance Function 不需要
  `CELL / FROM / TO` 表头；开始时间保留完整日期，同日结束只显示时间，跨日才
  重复结束日期，与 Fault & warning 的事件时间规则保持一致。
- **删除标签不能只取消高亮**：当前标签被删除后，图表指标必须恢复为应用标签前
  的集合并重新查询；否则按钮已经取消选中，线图却仍停留在被删除标签的方案。
- **Grid 净值陷阱**：月 / 年把 Grid 画成一条 `purchase - injection` 净值会丢失同日
  双向流。最终 Separate 和 Combined 都使用 Purchase / Injection 双方向柱；
  Combined 图例和读数共 5 项。
- **静默旧数据**：Statistics 周期请求失败时只保留旧图而不提示，会被误读为当前周期。
  最终保留旧图，同时在操作区显示 `Update failed · Retry`。
- **共享构造**：`components/chart-primitives.js` 统一 SVG 节点与静态 readout；
  页面不再重复实现基础 DOM 构造。权限控制按本轮用户决定暂缓。

## 2026-12-01 每条折线独立归一化会把不同数据画成同一条线

- **现象**：选中多个指标后曲线大量重合，数值和形态都难以区分，尤其电压、电芯和同单位功率。
- **根因**：`scaleForValues()` 被逐条调用，每条线都独立拉满 0–100% 高度；数值不同但形态相近的数据被映射到几乎相同的 y 坐标。
- **最终规则**：先按单位共享 min/span，再检测曲线接近程度；重合组按顺序分配对称 center，amplitude 随组内数量压缩。1–2、3–6、7–12、13+ 条分别使用自适应 lane span，24 条 Cell voltage 也要有不同 center，但不能压成不可见直线。
- **绘制**：所有数据点映射为 `center + (normalized - .5) * amplitude`；SVG 使用平滑 cubic，并在 null 处断线。Inverter、Battery、Heater、Cell 共用 `layoutTrendSeries()`，split chart 与 readout 复用同一映射，但原始数值不变。
- **验收**：`verify-energy-trend-line-layout.cjs` 覆盖四类设备、同组 scale 一致、重合组不同 center、24 节 Cell lane、平滑路径和控制台无异常。

## 2026-12-01 原始点数直接进入 SVG 会让加载和 hover 明显变重

- **根因**：旧路径生成逐点写 cubic segment；scale 使用 `filter/map/Math.min(...values)`，
  重合检测对每组做 `series² × N` 全量扫描；Realtime 轮询又每次重建 SVG 并重播
  所有折线动画。点数增长时 DOM 不变，但 path 字符串、布局和主线程计算持续放大。
- **最终规则**：显示层使用共享 `createSampledSmoothPath()`，目标点数取有效像素
  预算 `96–1200`；bucket 保留首尾、min/max 和 null 断线。原始数组保留给交互与
  导出，scale extent 用单次扫描，重合检测用固定上限抽样。轴标签按实际宽度和
  文本类型决定数量，ResizeObserver 变化只重排轴。
- **刷新规则**：指针移动的浮窗和轴重排用 rAF 合并；Realtime 轮询关闭折线入场
  动画，辅助数据只渲染一次并最多阻塞 `320ms`。条件 / 图例继续走缓存，已知
  `subSysId` 时图例与条件并行预取。
- **高密度入场与无效请求**：超过 24 条线时不能逐条启动 clip-path 动画；改为
  对整个 line group 做一次揭示。Metrics 菜单只有指标实际变化时才请求，单纯
  打开 / 关闭不能刷新 API；关闭时保留已安排的延迟查询，但新的周期、系统或重试
  请求必须取消旧定时器。故障刷新后还要移除旧 SVG、读数、Fault / 换机层、
  Cell 快照和拆分卡，否则错误面板下会残留上一次数据。
- **验收**：5 万点单序列绘制点必须降到 240 以内，局部尖峰仍存在、null 保持两段
  path；真实 API 页面暴露 `renderSampling` 与原始 / 绘制点数，且单条 path 不超过
  `1200` 点。

## 2026-12-01 设备统计不能由内容撑高并挤压趋势图

- **现象**：1400px 级宽度下逆变器 Statistics 被切成 2×2 并增高到 `370px`，Energy trend 只剩
  窄条；Battery / Heater 又沿旧摘要显示不同高度，三台设备的统计板块无法横向比较。
- **根因**：中等宽度断点同时承担“列数切换”和“内容高度”两个职责，统计行高直接写在不同模块
  分支上；设备摘要没有线上完整的统计 DTO，只放了少量即时读数。
- **最终规则**：Inverter 保持 `>1320px / 224px`、`901–1320px / 300px`；Battery / Heater
  内容更少，统一为 `>1320px / 160px`、`901–1320px / 220px`，`≤900px` 才进入顺序流。逆变器不得在 1400px
  重新切成 2×2 / 370px。Battery / Heater 由 `device-statistics.js` 装配，固定高度内显示
  loading、error、Retry 或完整线上字段，不能由动画或文本长度改变外层几何。
- **视觉修正**：设备统计不能另造灰色卡片体系。Battery 使用严格 `1 / 1` 双列，右侧环保
  三项横排并配实心图标；Heater 的 Today / Total 各自拥有一组圆环和数据，左右独立成组。
- **非等比 SVG 端点**：Battery 趋势为填满容器的非等比 SVG，`circle` 会被横向拉伸成椭圆，
  且只填色时没有可见描边。末点改为 HTML 绝对定位的 `7px` 正圆，并用 `1px` 主面板背景色
  描边；不要通过换回留白的 `meet` 比例牺牲趋势绘制宽度。
- **Battery 字号与分栏**：左侧累计值不能比右侧环保值更抢眼。最终两侧主值同为
  `18px / 590`，所有标签同为 `12px / 400`；外部分栏 `36px`、累计值到趋势 `16px`、
  环保列表左内距 `28px`。图标使用用户提供的面状 SVG 几何，经主题遮罩确保双主题可见，
  不能用黑色 `<img>` 或手绘近似路径。
- **Heater 空间节奏**：圆环与内容之间需要清晰分组，但文字内部应紧凑。最终圆环到内容
  `36px`，标题 / 值 / 标签内部行距 `2px`。三项指标不能继续使用三个等宽 `1fr` 轨道，
  否则内容右侧的隐形空白会被读成超大列间距；改为内容宽度轨道并均匀分布，使实际可见
  间距变小且相等。周期标题顶部以圆环顶部为绝对定位基准，不能继续用 `translate` 估算
  不同高度下的位置。不应通过放大整块 padding 实现，否则会重新占用趋势区高度。
  Inverter Statistics 不参与这些调整。
  Firmware、Model、Running status、Heating power、Systems 等低价值字段不再进入统计区。
- **接口陷阱**：Battery 总充放电按 kWh，`totalChargeTrend` 是 30 点数组；Heater 四个能量字段
  按 Wh 返回，必须除以 `1000` 再显示 kWh。百分比只计算一次，零总量显示 `0%`，不能补成 100%。
- **验收**：`verify-plant-detail-overview` 同时检查 Battery / Heater / Inverter 的统计高度、
  内部无 `scrollHeight > clientHeight`、Battery 30 天趋势和环保字段、Heater 两个环与全部字段；
  1400×1261 下 Battery / Heater 固定 `160px` 时趋势区约 `409px`。

## 2026-12-01 冷启动异步标题导致 live 标签丢失

- **现象**：打开多个 live 电站标签后刷新，只剩列表标签和当前标签；原详情标签被重新创建，
  ID 从 `route-1` 跳到新的 `route-N`。
- **根因**：`restoredTabState()` 在应用冷启动时同步调用 `resolvePlantName()`；详情和标题尚未
  加载时返回空字符串，被当作无效资源剔除。当前 URL 随后生成一个新标签。
- **最终规则**：已有快照标题时先恢复标签和稳定 ID，异步标题只更新展示文本。只有路由未知、
  标题从未落盘，或标题已是明确的 not-found 时才剔除。Plants 标题还应优先查询详情缓存。
- **验收**：`verify-workspace-live-persistence.cjs` 使用测试 API 打开两个电站详情标签，刷新后
  断言标签集合、顺序、标题、活动 ID 与 `route-*` 身份完全不变。

## 2026-12-01 宽浮窗只做边缘对齐仍会产生错误附着感

- **现象**：日期选择器和 Recent activity 的宽度远大于触发按钮，但面板只把右缘或
  左缘与 36px 按钮齐平，视觉上仍像从按钮内部伸出，没有延续浮窗胶囊外轮廓。
- **最终规则**：实际宽度大于 trigger 且未定义为特殊定位的浮窗，必须在对齐后向
  对应外侧移动一个当前圆角半径。右对齐使用
  `align:"end",alignRight:menuEndAlign(trigger,radius)`；左对齐使用
  `align:"start",offsetX:-radius`。日期选择器与历史浮窗当前 radius 均为 `30px`。
  仅在视口边缘使用共享 `12px` 安全边距夹取，页面不得写另一套水平位置。
- **验收**：面板宽度大于 trigger 时，右对齐面板的右缘等于
  `min(innerWidth-12,trigger.right+radius)`；左对齐面板的右缘按相同规则向左计算。

## 2026-12-01 设备拖动不能每帧重排 DOM

- **现象**：拖动设备卡片时卡顿，指针移动与卡片位置不同步。
- **根因**：每次 pointermove 都移动完整卡片的 DOM，卡片含产品图、字段网格和
  展开表格，频繁布局会使整个列表重新计算。
- **最终规则**：拖动开始后让源卡片留在列表内改为 `position:absolute`，用
  `translate3d(0,deltaY,0)` 跟随指针，并在原位放同高占位符。指针每帧只更新
  transform；只有跨过目标卡片中线时才移动轻量占位符。松手后让源卡片替换占位符，
  再走一次排序提交；取消时恢复原顺序。
- **坐标陷阱**：`position:fixed` 在存在 transform 的祖先中会相对该祖先建立包含块，
  把视口坐标再叠加一次，最终会在提交时向右下跳动。禁止用 fixed 修补，必须使用
  列表内 absolute + 列表相对坐标。源卡和占位符还要使用不透明面板背景，不能以
  半透明填充重叠。
- **平滑接续**：邻居卡片换位不能直接跳变。每次移动占位符前记录各卡当前屏幕
  top，取消旧 FLIP 动画后移动占位符，再以“旧视觉位置 → 新布局位置”的
  `280ms` content-grow FLIP 动画恢复，透明度从 `.72 / .94` 平滑到 `1`。源卡
  松手后从当前固定位置动画吸附到占位符，动画完成后再提交排序。
- **松手不能提前回流**：`is-reordering` 必须保持到源卡落位动画结束。若在动画
  开始前移除，源卡会恢复文档流且占位符仍在目标位置，列表瞬时长出第二份卡片高度，
  表现为源卡跑向底部、关联卡片一起位移。只有动画完成后才能用源卡替换占位符并
  移除绝对定位状态。
- **分割线不能依赖兄弟选择器**：`.card + .card::before` 会在拖拽占位符插入后
  改变匹配对象，造成多条线同时闪断。每个卡片必须常驻自己的边界 pseudo；首行
  和占位符邻接仅切换 opacity，并通过共享 `wd-edge-opacity` 的 `220ms` 节奏交接。
  浮动源卡的边界线保持隐藏，不能让分割线跟着拖拽卡片漂移。
- **非整数 DPR 下不要用背景层冒充边框线**：`height:1px` 的高亮层始终占 1 个
  CSS 像素，在 `DPR 1.5` 下是 1.5 个物理像素，落到不同子像素位置会被抗锯齿
  摊成不同行数；Chrome 会把 border 宽度吸附成整数个物理像素。设备间渐隐
  分割线应使用 `2px border-top + mask-image`，既保证各行一致，也避免只取
  1 个物理像素后显得过细；不要通过改背景高度或透明度掩盖栅格差异。
- **逐帧查询 DOM 会拖慢长设备列表**：拖动时每帧重新 `querySelectorAll()` 并读取
  所有卡片 rect，会反复触发样式 / 布局同步。拖动开始必须缓存卡片集合和中线，
  普通帧只写一个 transform；仅跨过中线时测量旧 / 新 top 并启动 FLIP。首帧也不能
  同步执行一次后再排入 rAF，否则同一指针事件会重复计算。
- **验收**：拖动中只允许一个 `.is-floating` 源卡和一个占位符，源卡
  `position:absolute`、有 transform、`will-change:transform`，占位符高度与卡片一致；
  邻居动画时长为 `280ms` 且含 transform + opacity；不得通过逐帧
  `insertBefore()` 移动完整卡片。松手动画首尾 left 必须一致，只允许 top 变化；
  拖动手柄中心与产品图中心误差不超过 `2px`。

## 2026-12-01 自定义设备顺序不能被类型分组覆盖

- **现象**：后端已经返回电站级设备顺序，但 Overview 的 `liveProductsFor()` 仍按
  `DEVICE_ORDER.flatMap()` 重新聚合；Devices 即使完成拖动，详情也会回到
  Inverter / Battery / Heater 的固定顺序。
- **线上依据**：`Device.vue` 使用 `.handle` 拖动 `deviceSubList`，结束后立即向
  `PUT /plant/subSys/sort` 提交完整 `{subSysId, sorted}`。
- **最终规则**：设备顺序只以后端 `/plant/subSys/list/flat` 为准。Devices 与
  Overview 都保留该数组顺序，只过滤未知设备类型，不得二次按类型排序。live 排序成功后
  保留当前已挂载的 DOM 顺序并更新详情缓存，禁止整页重绘或立即用可能滞后的
  列表响应短暂回滚；失败才恢复旧 DOM 顺序，不能留下乐观假状态。
- **交互**：手柄位于产品图左侧，默认透明，卡片 hover / focus-within 时显示；
  指针、触屏与键盘 `Alt + ↑ / ↓` 都调用同一提交函数。拖动期间不能触发设备操作，
  也不能为源卡新增描边或阴影。
- **验收**：stub 拖动后 Devices 与 Overview 顺序一致；live 回归拦截 sort 请求，
  验证 method、完整 id 集和连续 index，且不写共享测试电站。

## 2026-12-01 Energy trend 标签切换不能重建整排 DOM

- **现象**：点击标签后，标签按钮和旁边的新增按钮同时抖动，玻璃底也有闪烁。
- **根因**：`selectTag()` 调用会重建全部标签节点并卸载/重挂玻璃材质；趋势数据
  reload 时 `syncSystemOptions()` 又无条件调用 `loadTags()`，即使标签已加载也会
  再渲染一次。
- **最终规则**：切换选中只调用原位 `updateTagSelection()`，保留同一批标签、
  玻璃材质与 Add 按钮；reload 在标签已加载且 scope 未变化时使用
  `preserveDom:true`，不得重建。只有发生真实宽度变化才启动共享 280ms 宽度动画；
  快速连点要取消同节点上一段宽度动画后从当前可见宽度续接。标签宿主使用
  `wd-glass--no-scale`，禁止共享玻璃 hover/press 缩放叠加到宽度动画。

## 2026-12-01 Battery / Heater 不能复用 Inverter 的分组图例

- **现象**：Battery 与 Heater 的 Metrics 被套用 Inverter 的 Status / Battery 分组卡，出现无意义组头、宽浮窗和多列密度；折线读数也重复组名。
- **根因**：`metricForLegendOption()` 和 `metricPanel()` 只按设备元数据本地推断布局，没有区分这类只有单一线性指标集合的设备；接口顺序又被 `groupMetrics()` 重排。
- **最终规则**：`bms` / `heater` 使用独立扁平分支。Metrics 保持接口图例顺序，单个窄列直接排列，不渲染组头、图标或分图入口；读数同样单列无分组。已知指标优先显示线上前端名称，未知指标回退 API `legendName`。Inverter 继续保留四列组卡。
- **默认值陷阱**：首屏 `legendOptions` / `defaultFieldIds` 可能在主序列请求之后才赋给页面，如果不先按选中字段过滤 `currentSeries`，菜单会显示默认 6 项而图表画出接口返回的全部 11 条。验收必须同时检查默认勾选集合和第一帧折线字段。
- **验收**：Battery / Heater Metrics 菜单宽度不超过 `340px`，折线读数为
  `max-content`、约 `220–280px`；无 `.plant-trend-group` /
  `.plant-trend-group-head`，标签顺序逐项等于接口顺序；Battery 读数无组头且为
  单列；默认图表序列集合等于默认勾选项。
- **Battery 信息密度**：全部单列会让 15 个左右的电池指标过长，但全部双列又会让 SOC、Power、Fault 等重要项失去层级。最终只在接口顺序下将相邻同类项配对：CCL/DCL、Max/Min Cell、Current/Voltage、Max/Min Temp、Total Charged/Discharged；其他项整行。配对必须等宽且文字完整，不能跨过独立指标重排。

## 2026-12-01 长标签宽度动画中途折行

- **现象**：长标签切换选中状态时，文字偶尔折成两行并顶到设置图标，动画结束后才恢复。
- **根因**：胶囊宽度由 WAAPI 从当前宽度插值到目标宽度，内部文字按钮仍可收缩且没有 `nowrap`；取消选中时宽度回缩，文字在中间帧获得第二行布局。共享 `.wd-glass` 又用 `overflow:visible!important` 控制玻璃宿主，不能在宿主上直接裁切。
- **最终规则**：胶囊文字始终保持 `white-space:nowrap`。文字按钮使用 `flex:1 1 auto`、`min-width:0`、自身 `overflow:hidden` 和 `text-overflow:clip`，在宽度回缩期间裁切，不折行也不压住编辑图标。不要依靠 `.wd-glass` 宿主的 `overflow`。
- **验收**：给标签使用 `Total char/disc` 一类长名称，选中后立即再次取消，并把宽度动画暂停在 50% 中间帧；计算样式必须为文字按钮 `nowrap` + `overflow:hidden`，文字实际范围高度不超过单行行高，动画结束后可再次正常选中。

## 2026-12-01 Battery 电芯图不是普通 Battery 指标

- **现象**：Battery Overview 没有线上已有的逐节电芯图，系统选择里也看不到 `(Cell)` 条件。
- **根因**：条件加载只保留 Battery `dataType=0`，把同一 `subSysId` 下的 Cell `dataType=2` 过滤掉；普通 Battery 图例里的 Max/Min Cell 只是汇总指标，不能替代 24 节电芯时序。
- **接口与数据**：Cell chart 使用 `POST /tsd/bat/cell`，body 为 `{startTime,endTime,bmuSns}`。每个条件带 `clusters[].batterys[]`，响应每模块含 24 个 `_cellN` 以及 `_voltage / _moduleBalance / _soc`；观测值是 `[timestamp,value,metadata]`，必须映射为共享时间和四类稳定序列。
- **交互边界**：同一 Battery 的普通条件与 Cell 条件 `subSysId` 相同，因此系统选择必须使用唯一 `chartsId`，不能继续用 `subSysId` 作为值，否则选择 Cell 后仍会回落到普通 Battery。Cell 模式隐藏 Tags，默认首个模块、Cell voltage 和 Cluster SOC，模块最多 3 个。
- **验收**：stub 必须覆盖 2 个模块 × 24 节电芯、类别开关、双模块、Cell 读数；真实测试 API 必须验证 `/tsd/bat/cell` 请求、`bmuSns`、`(Cell)` 系统名、至少 24 条曲线和 Tags 隐藏。

## 2026-12-01 空态落入隐藏标签的 auto 网格行

- **现象**：Cell 模式无数据时，占位标题停在图表上半部，下面还有大块空白；看起来没有垂直居中。
- **根因**：趋势网格第 2 行是 Tags，第 3 行才是 `minmax(0,1fr)` 图表。Cell 模式隐藏 Tags 后，图表没有显式 `grid-row`，被自动排入第 2 行 `auto`，只获得约 `120px` 高，主绘图行反而空着。
- **最终规则**：`.plant-overview-chart` 固定 `grid-row:3`，Cell / 普通模式的图表布局一致。空态使用 `.plant-overview` 上的 `--plant-overview-state-padding:24px` 与 `--plant-overview-state-offset-y:20px` 在完整图表中居中；拆分图使用同一 padding、偏移 0。Operations 小卡保持自己的标题与空态距离。
- **验收**：隐藏 Tags 后 trend grid 应为 `40px 0px 1fr 0px`；空态中心与完整 chart 中心误差不超过 `5px`；Reset 后恢复 24 节 Cell + SOC 共 25 条曲线。

## 2026-12-01 Select 使用默认右对齐导致浮窗漂移

- **现象**：Energy trend 多系统下拉的浮层明显位于 trigger 右侧，且 trigger 仍使用浏览器默认大字。
- **根因**：`createSelectControl()` 的历史默认 `align:"end"` 面向旧右侧表单；本场景没有显式指定左对齐，于是 200px 菜单按 trigger 右缘反推，宽下拉向左/右产生错误视觉。compact variant 仅定义尺寸，没有声明共享字体。
- **最终规则**：普通菜单 / Select 应在调用点显式选择 `align:"start"`；右边缘动作菜单才用 `end`。外侧圆角偏移只允许 `offsetX:-radius` 或 `menuEndAlign(anchor,radius)`。短选项 Select 可同宽，长名称使用内容宽度。compact Select 固定共享 `13/510/18` 字体。
- **验收**：真实 API 浮层左缘与 trigger 误差不超过 `2px`，trigger computed font 为 `13px / 510` 且字体族为 SF Pro。

## 2026-12-01 同类设备被错误聚合为产品类目

- **现象**：电站有 5 台 Battery，但 Overview 左侧只显示一个 `iStorage-G3`；下方系统菜单把 5 台 Battery 和 5 个 Cell 条件混在一起，无法识别当前产品。
- **根因**：设备轨使用 `devicesFor(plant)` 的类型数组，仅保留 `bms` 类目；Energy trend 又按 `deviceType=0` 拉取全电站所有 Battery 条件，没有继续用 `subSysId` 收窄。
- **最终规则**：live Overview 使用 `liveBundle.devices` 的实际产品数组，每个产品一个按钮，并保存唯一 `subsystem`。energy conditions 先按产品类型筛选，再按当前 `subsysId` 过滤，所以每个 Battery 只有自己的 System/Cell。`device` 表示类型，`subsystem` 表示实例。
- **验收**：真实测试电站 rail 必须出现 1 台 Inverter + 5 台 Battery；选择第二台 Battery 后 URL 写入对应 `subsystem`，只出现 System/Cell；刷新仍选中同一产品，缓存刷新不重建整页。

## 2026-11-30 趋势错误态只有父级状态、没有可见 DOM

- **现象**：复合设备电站的 Energy trend 长时间没有折线，随后 `data-trend-state` 已变为 `error`，但画布完全空白；Fault / 换机请求较慢时，主时序也要一直等待。
- **根因**：错误/空态面板创建后被保存在变量中却从未 append 到 plot；`renderChart()` 又会清空 plot。另一个问题是首次加载无条件 `await` Fault / 换机请求，慢接口会把已返回的主折线继续锁在 skeleton 后。
- **最终规则**：错误面板必须从创建时就挂在 plot 内，并在每次 `replaceChildren` 后重新保留；主时序失败显示错误和 Retry，不允许只有 `data-trend-state`。初次加载超过 `700ms` 显示可读加载文案。Fault / 换机最多阻塞 `1200ms`，超时后主图先提交，晚到数据只更新绝对叠加层。
- **验收**：mock 一个永不返回的 Fault 请求，主图必须在有界时间内 ready；mock 主时序失败，错误标题、文案和 Retry 必须实际 connected 且可见。真实复合设备电站从约 12 秒缩短到约 3 秒内出图。

## 2026-11-30 Metrics 图例不能靠本地推断

- **现象**：Metrics 初版虽然分了卡片，但颜色由本地哈希取分组色板，行首重复色点，卡片按平均三列铺开；线上截图里的卡片顺序、相数据并排、电池成对行和多电池标题都没有恢复。接口 mock 或单电池工况下看不出，真实复合机型会暴露。
- **根因**：只实现了“分组”视觉，没有把线上 `defaultInverterLegends.ts` 的字段元数据、分组顺序、子组边界与机型可见性作为数据契约；`defaultShow` 被当成整张卡是否展示的条件，而不是单行默认选中。
- **最终规则**：字段 alias、name、unit、color 和子组关系以 `trend-field-meta.js` 的线上复制表为准。Metrics 桌面最多四列、卡片等高；直接指标整行，相数据和 Battery 成对行保持原始子组。单电池标题固定 `Battery`，`tsdType=7/12` 才拆双电池。Genset、Battery、PV list 与六 CT Grid-Tied Inverter 均由条件过滤。
- **滚动与按钮**：Metrics 只能有共享滚动轨道；viewport 必须隐藏原生滚动条。`Clear / Select all` 复用共享中性玻璃，不得保留页面私有实底按钮。新增标签按钮必须和标签同为 `28px` 高。
- **选中态一致性**：指标菜单和 Tag 选择器最初沿用页面私有 `#606060` 深灰实底白字，与数据页页签的选中态不一致。最终直接复用 `.wd-scope-button.is-selected` 的 `Fills/Primary`、主文字色和 `1px Labels/Quaternary` 内描边；验收通过计算样式逐项比较选中指标行与当前页签，避免只靠近似颜色判断。
- **验收**：浏览器专项同时断言四列、卡片等高、无行首色点/单位、选中行与页面页签相同的 `--wd-fill-primary / --wd-label-primary / 1px --wd-label-quaternary`、单个滚动轨道、两个玻璃动作按钮、线上组图标与条件过滤；真实预览标签至少检查单电池和多卡片顺序。
- **Portal token 与字段分组**：菜单挂在页面 scope 外，组图标和标签不能引用 `.plant-overview` 私有 token，否则 mask 会保留但背景是透明；必须使用全局 `Labels/Secondary`。接口 `groupName` 优先，否则 `Inverter Frequency` 会被本地字段规则错误塞进 Inverter AC。没有发电机的设备以子系统 `dgLight=0` 隐藏 Genset；单电池 `bat2PowerTotal` 命名为 Battery Total Power 并置顶。最终组标签 `11/590`、选项 `13/510`，所有标签不得有省略号。
- **宽浮窗定位与内部对齐**：Metrics 浮窗按 `align:"end"` 放入宽菜单时会被视口夹到最左侧，看起来与页面脱离。最终改为共享 `align:"start"` + `offsetX:-30`、宽度上限 `1150px`，从 Metrics 触发点向右展开后左移一个圆角距离。内部卡片不需要描边，底色 `5.5%`；底部动作行需要单独补 `8px` 左内距，才能与 body 的 `8px` 卡片内距共用同一条内容线。

## 2026-11-30 趋势交互的点击、范围与读数浮窗

- **整颗胶囊命中**：标签只有内部文字按钮有 click，用户点在 padding / 底色时第一次无响应。最终把 click 挂到 list item，并排除编辑按钮；浏览器专项从胶囊边缘 x=3 点击验证一次切换。
- **范围增长节奏**：plant zoom track 原来没有共享 transition，高度和圆角瞬变。`motion.css` 把 SOC 与 trend track/fill 合并到 `360ms` `ease-content-settle`，不再只在页面 CSS 写局部时长。
- **读数不能上下追鼠标**：指针 Y 不参与读数定位。读数按 Metrics 卡片分组，组序和组内字段顺序与 Metrics 一致；列数按数据量自适应为 1–4 列，同一组过长时可以跨列续排并重复组头，不能把整组视为不可拆而留下参差空白，也不能用 `+N more selected` 截断。主折线保留字段语义色；深色模式显示色使用 `oklch(from 原色 max(l, 0.64) c h)` 和 `.82` 不透明度，对每个语义色单独保证最低亮度并保留原色相、饱和度，不能统一混白、整体提亮或降低为灰色；浅色模式继续使用原色和 `.72` 不透明度。交点色点保持完整颜色。浮窗优先放在图表上方，横向限制在绘图区内，避免被左侧内容区裁切并保证十字线可见；高度上限为视口可用高度。`replaceChildren` 仍只能作用于 readout body，不能删掉宿主里的 Glass Surface。
- **时间、名称与线**：读数时间统一 `YYYY/MM/DD HH:mm:ss`，指标名取线上完整 `name`，使用共享 `--plant-overview-ink-secondary` 灰阶 `12/510` 并保持单行完整显示，禁止纯黑/纯白、换行和 ellipsis。十字线为 1px 主文字色实线；SVG 元素没有可靠的 `.hidden` IDL 反射，显示用 `removeAttribute("hidden")`、隐藏用 `setAttribute("hidden","")`。非等比 `preserveAspectRatio="none"` 下的交点不能直接画 `circle`，必须按视口比例补偿 `ellipse rx / ry`，让屏幕包围盒保持正圆。色点 8px、无阴影、1px 细描边。
- **事件浮窗与折线读数必须互斥**：Fault / 换机浮窗的 `Started / Ended / Device` 等左侧标签曾使用 Tertiary 而过淡，后续也不能只改成次级灰；最终左右文字统一主文字色。浮窗通过 `placement:"above"` 放在线图上方。打开时必须清除折线读数、十字线和 pinned 状态，并在事件条 pointermove 分支直接 return，避免读数被父级 pointermove 重新打开。
- **日期范围和轴端点不能按采样点或毫秒平移推断**：完整日曾可能显示成跨日，月 / 年范围也会因用固定时长平移产生边界错误；时间轴使用最近采样点时会显示 23:58 而不是 23:59:59。周期标签应按完整日 / 月 / 年结构格式化，Previous / Next 使用日历单位移动；轴首尾直接绑定查询区间 startTime / endTime，并显示精确秒。设备换机图标使用绘图区垂直中心，竖线继续贯穿绘图区。
- **并发报错不能共用一条轨道，也不能撑高图表**：多个 Fault 区间完全重叠时如果都固定在同一 top，会把事件压成一条，无法看出数量。按开始时间排序后为每个事件寻找第一个已释放泳道，未释放则新建泳道；Fault 容器固定 `28px`，泳道增加时只缩小每个事件条并均分行距，每行生成轻量虚线引导，仍使用绝对叠加层，不影响图表和 Statistics 布局。
- **Tag 弹窗不能维护第二套选择器**：旧 Add / Edit 使用独立双栏、描边卡片、圆点色条和页面私有输入高度，并与 Metrics 菜单产生两套视觉与滚动。最终弹窗直接复用无描边卡片、组图标、条件过滤、字号和选中态；正文左右 `22px`，滚动轨道通过共享 `railGutter:4` 进入正文右槽，选择区启用共享上下回弹。选择区按实际卡片 offsetTop / offsetHeight 计算最多两整行高度，防止固定 max-height 露出半卡；第三行起滚动。弹窗卡片使用 `align-items:start` 按自身内容高度贴合，不能因 Metrics 菜单的等高规则在同排短卡底部留下整块空白灰面。标题栏使用标准 `40px` 图标底托，但 Tag 专用 glyph 固定 `18px`，Edit 为编辑铅笔、Add 为加号；名称字段复用 Adaptive 并通过 `autoFocus:false` 阻止打开即聚焦。Edit 的危险动作放标题栏右侧，底部只保留居中 Cancel / Save。

## 2026-11-30 切换图标不能清空共享玻璃宿主

- **现象**：Energy trend 进入再退出全屏后，按钮仍可点击、图标仍在，但 36px 玻璃圆底消失。
- **根因**：图标切换使用 `replaceChildren()`，把共享 Glass Surface 注入的 `.wd-glass-material` 一并删除；宿主还保留 `wd-glass` 类，因此看起来像材质加载失败。
- **最终规则**：状态图标只替换对应 glyph，例如 `currentIcon.replaceWith(nextIcon)`；不得用 `textContent`、`innerHTML` 或 `replaceChildren()` 重写已挂载共享材质的按钮宿主。
- **验收**：进入全屏后确认按钮仍有 `.wd-glass-material`，退出全屏后再次确认；不能只检查按钮可见或图标存在。

## 2026-11-30 Energy trend 标签阴影与选中切换

- **现象**：选中标签改为实底按钮后，上下的 `4px / 10px` 投影被横向滚动列表裁切；再次点击已选标签仍只是重复选择，无法取消。
- **根因**：`overflow-x:auto` 会同时建立纵向裁剪，原列表只预留 `4px` 内距，不够容纳实底按钮向下 `4px`、向外 `10px` 的阴影；标签点击被实现为单向应用。
- **最终规则**：标签滚动容器改为上下各 `16px` 内距并以等量负外边距抵消布局位置，完整保留 hover 缩放后的实底阴影。第一次点击标签保存当前指标并应用标签，第二次点击清除选中并恢复保存的指标；编辑保存使用非切换路径，不能把正在编辑的标签误关闭。
- **验收**：滚动容器到标签上下净距不小于 `16px`，实底阴影不为 `none`；再次点击后 `aria-pressed=false`、编辑入口消失，并恢复套用标签前的指标集合。

## 2026-11-30 Energy trend 刷新发生二次布局

- **现象**：页面刷新时先显示一条位于上方的缩放条，折线出现后，折线与缩放条又整体移动一次；Fault / 换机数据晚到时还会再次改变 Statistics 位置。
- **根因**：标签行在数据返回前为 `hidden`，时间轴在 loading 时已经显示；图表先按主数据提交，Fault 数据后到又通过画布行高和图表网格行切换插入轨道，导致同一区域连续重排。
- **最终规则**：标签行从首帧保留；时间轴 / 坐标轴在 ready 前保留占位但隐藏；主时序、Fault 与换机数据合并后只提交一次图表；Fault 事件条改为绝对叠加层，不参与网格或画布行高计算。
- **验收**：加载态只出现完整骨架，不出现可交互时间轴；ready 前后标签、图表、缩放条、Statistics 的尺寸与相对位置不变；Fault 从无到有时上述几何完全不变。

## 2026-11-30 缓存校验替换整棵 Overview

- **现象**：Energy trend 首次出图后整张图消失再出现，Statistics 也同步重绘；两个模块像刷新了两次。
- **根因**：详情页先渲染本地缓存，随后后台强制请求返回又调用 `renderDetail()` 替换整棵 Detail / Overview DOM。图表内部即使已经稳定，也会随着父级控制器一起销毁重建。
- **最终规则**：缓存命中时，后台校验只能原位更新 Overview。Plant context 可替换；Statistics 在数据 revision 变化时原位更新内部视图；Energy trend 保持当前挂载。只有 Plant 身份、名称或设备列表结构变化时才允许重建 Overview。
- **验收**：带缓存刷新后，`.plant-overview-canvas`、`.plant-overview-trend`、`.plant-overview-trend-svg`、`.plant-overview-stats` 各只挂载一次；后台接口完成后节点身份和图表数量不变。

## 2026-11-30 全屏、拆分状态和共享 Escape 必须分层

- **现象**：分图菜单关闭后，拆分卡仍留在普通 Overview；拆分卡指标浮窗按 Esc 时，共享 popover 先关闭，随后 Energy trend 的文档级监听又把同一次 Esc 当成退出全屏，导致全屏和分图状态意外丢失。
- **根因**：拆分状态没有绑定全屏生命周期；共享 popover 与页面级全屏监听都处理文档级 Escape，但前一层关闭后没有消费事件，后一层只检查“当前是否还有浮层”，因此把已经关闭的浮层误判为不存在。
- **最终规则**：分图只存在于全屏。分图入口同时进入全屏；主图与所有有数据的拆分卡共享唯一时间轴、hover 索引和同步浮窗；退出全屏必须清空 `splitGroups`、放大状态与拆分浮层，恢复单主图。共享 popover 只有在确有打开浮层时关闭并 `preventDefault()` 消费 Escape；没有浮层时不得阻止默认行为。页面级全屏 / 弹窗 Escape 监听必须检查 `event.defaultPrevented`。
- **动效与验收**：全屏进入使用约 `200ms` 轻缩放和 `7px` 模糊；退出先恢复真实 grid 布局，再让当前全屏快照在 `120–160ms` 内原地淡出。不得缩小、位移、对全屏大画布逐帧 blur、非等比压缩或等动画结束才搬回 DOM。减少动态效果时直接切换。专项必须覆盖：点击分图自动全屏、多个拆分卡共享时间索引、Esc 只关闭分组菜单、保留一个拆分卡后退出全屏会清空分图并恢复单主图、退出快照存在且 transform 为 none、真实节点提前回位且不超过 `160ms`。

## 2026-12-01 拆分浮窗重写宿主会删除共享玻璃

- **现象**：拆分卡 hover 浮窗只有文字，没有磨砂底和阴影；普通主图浮窗正常。
- **根因**：shared Glass Surface 的 `.wd-glass-material` 是浮窗宿主的直接子节点，拆分浮窗每次 hover 使用 `replaceChildren(header, list)`，把材质节点一起删除；仅添加 `isolation:auto` 无法补回材质。
- **最终规则**：浮窗宿主下创建固定的 `.plant-trend-split-readout-body`，每次只更新该 body 的内容，Glass 材质常驻宿主。宿主带 `.wd-glass` 时使用匹配特异性的 `isolation:auto`，否则真实背景模糊不采样。拆分卡 hover 不得改变边框色，避免出现黑边。
- **布局验收**：单卡跨满宽，双卡等宽等高，奇数最后一张跨整行；可用高度在行间均分，卡片必须拉伸到拆分区域底边，不能保留基础 `244px` 高度。读取 `.wd-glass-material` 数量必须为 1，`isolation` 为 `auto`，hover 前后边框色一致，数据线为 `1.6px`。
- **浮窗避让**：浮窗不能只按指针 X 居中、紧贴十字线、吸底或漂到图表外缘；曲线会从交点继续向同侧延伸。全屏主图与拆分图在可用高度内垂直居中，再按曲线走向选择竖线左侧或右侧，并保持主图 / 多指标卡约 `10–12px`、单指标卡 `6px` 间距。专项断言浮窗贴近十字线且不覆盖竖线。

## 2026-11-27 Cell balance 多轮视觉纠偏

- **现象**：首版直接复刻线上表格后，用户连续否定纯表格、独立 Ongoing 卡片、顶部汇总、列错位、Plant 信息弱化、BMS SN 截断、Actions 右贴边和不等宽按钮。多次修改都只因某一局部被指出，说明只照搬功能结构、没有先建立页面的最终信息层级。
- **根因**：把“参考线上功能”误解为“复刻线上视觉”；Ongoing 使用不同于 Finished 的卡片并把字段拆成多列后，虽然单行更紧凑，但无法与 Finished 形成同一扫描轴。随后把最大宽度加在页面外层，也一并移动了共享页头。
- **最终规则**：Cell balance 的产品结构沿用线上，但视觉以 WattDesk 为准；Ongoing / Finished 必须共用同一可折叠分组、同一列模板和同一行交互。固定最大宽度只能作用于页头下方内容，页头标题继续使用全宽页面的原 `24px` 内距。
- **列与操作**：BMS SN 是不可省略主键，Plant 必须保留且右侧留 `36px`；Actions 列向左起排，Pause / Continue / End 固定等宽 `80px`。不要用“填满整行”作为目标，剩余宽度应服务可读间距或留在内容区外。
- **视觉细节**：分组标题固定 `36px`，状态胶囊保留 22px 高但文字使用 `12 / 590`。正文无表头、无默认底色，仅 hover / focus 出现 10px 圆角；不得恢复顶部三项汇总。
- **验收**：同时覆盖 169 条真实 Finished 数据、stub 中两条 Ongoing、宽屏 `1804px`、常规 `1480px`、`≤1180px` 重排、折叠 / 展开、键盘打开、BMS 无截断、两列组逐列宽度完全相等、操作左对齐和两个按钮等宽。

## 2026-11-27 功能已落地但规则仍可能散落旧状态

- **现象**：Energy trend 已改为真实数据，入口规则仍可能保留假分段和隐藏折线；Fault & warning、Service Ticket 与 Cell balance 已落地后，项目地图、架构和页面 README 仍可能把它们写成占位或仅本地样例。
- **根因**：实现时只更新当前页面 README 或状态摘要，没有反向搜索入口规则、项目地图、架构职责和旧功能断言中的历史措辞。
- **最终规则**：功能交付和每日归档都必须以最终实现、测试与当前数据边界为准，同步搜索并修正 `AGENTS.md`、`DESIGN-SYSTEM.md`、`PROJECT-MAP.md`、`PROJECT-STATUS.md`、页面 README 和专题规格中的冲突描述。日期历史可以保留，但必须明确标记为旧中间态。
- **验收**：归档后搜索“占位”“未接”“本地样例”“假分段”“隐藏折线”等旧措辞，确认只出现在明确的历史或仍未实现的边界中。

## 2026-11-27 复杂卡片骨架不能复用零起点 text profile

- **现象**：Service Ticket 加载时六张卡片的骨架条全部贴住卡片左上缘，而真实卡片内容有 `18px 18px 16px` 内距；右侧状态、通栏分隔线、作者头像和更新时间也完全缺失。
- **根因**：列表直接使用通用 `text` profile，该 profile 的坐标以宿主边框 `0,0` 为原点，只描述“标题 + 两行正文”，不代表 Service Ticket 卡片的真实布局。
- **最终规则**：复杂卡片需要与真实 DOM 同构的命名 profile。Service Ticket 必须使用 `service-card`：编号 `18/18`、右侧状态、标题 `58/73`、摘要 `83/102`、通栏分隔线 `133`、头像 `18/144`、Footer `18/150`；骨架仍覆盖完整的 `184px` 卡片，不能改变卡片尺寸、圆角或网格。
- **验收**：专项必须在固定宽度卡片上逐个读取 `data-skeleton-part` 的 left / top / width / height，并与真实卡片元素坐标比较；不能只截图后凭肉眼判断。

## 2026-11-27 elastic:false 不能关闭滚动链隔离

- **现象**：Service Ticket 多行回复框能显示共享滑块并滚动文本，但滚轮同时把外层详情页推动，导致用户在编辑回复时页面跳动。
- **根因**：`createScrollFeedback()` 把 `.wd-scroll-feedback-viewport` 只在 `pullEnabled` 时添加；`elastic:false` 因此只生成了轨道，没有获得 `overscroll-behavior:contain`。
- **最终规则**：所有由共享组件接管的滚动 viewport 无论 `elastic:true / false` 都添加 `.wd-scroll-feedback-viewport`。`elastic:false` 只关闭 pull surface、内容位移和边界回弹，不得关闭滚动链隔离或退回原生可见滚动条。
- **验收**：在固定编辑器中先确认内部 `scrollTop` 变化，再断言外层详情 `scrollTop` 不变；同时覆盖 `elastic:false` 和默认弹性列表。

## 2026-11-27 认证交互与共享表单控件的回归点

### 可搜索 Select 不能把搜索再放进浮层

- **现象**：Country 先做成按钮触发器，再在浮层顶部增加第二个搜索框；视觉与交互都与用户要求的“输入框本身可搜索”不一致。
- **最终规则**：`searchable:true` 时触发框本身就是 combobox input。默认空值只显示淡色 placeholder，focus 后 placeholder 消失并进入纯输入状态；输入即时过滤，浮层内不得有第二个搜索框。认证长列表浮层与触发框同宽左对齐，约 `320px` 最大高度，并使用共享滚动反馈。
- **验收**：placeholder 只在非 focus 空值态可见；focus 后 `value=""` 且 placeholder 为空；输入筛选后只保留匹配项；浮层宽度与触发器布局宽度误差小于 `1px`。

### 自动校验必须有并发和重试边界

- **现象**：公司 ID 满六位后自动查询，同时保留 Next 按钮；若没有 guard，会在输入、定时器和手动点击之间发出重复请求。
- **最终规则**：满六位后只自动查询一次；成功直接进入下一步；失败只在该字段下显示一条内联错误。用户修改后清除旧结果并允许再次自动查询，手动 Next 可强制重试，但查询中不得重入。
- **验收**：mock 统计同一 ID 只出现一次请求；失败只存在一条可见错误；修改值后可再次请求；成功无需点击按钮即可导航。

### 内部滚动容器不能裁切 focus / invalid 轮廓

- **现象**：找回密码邮箱和公司 ID 的红色错误轮廓在左右边缘被裁掉，视觉像容器破口。
- **根因**：`.auth-form-fields` 使用纵向滚动后，横向绘制也被 overflow 裁切，字段轮廓没有预留 gutter。
- **最终规则**：认证字段滚动区用等量 padding / 负 margin 预留约 `6px` 轮廓空间，字段本体在滚动容器左右各至少留 `5px`；页面不得靠缩窄字段宽度解决。模态滚动轨道则放入独立右侧 gutter，正文不得被滚动条覆盖。
- **验收**：聚焦错误字段后读取 surface 与 scroll container rect，左右余量均不少于 `5px`；法律弹窗正文右缘与滚动轨道左缘不重合或交叠。

### Agree / Disagree 必须更新触发页面状态

- **现象**：法律弹窗关闭后页面协议没有变化，用户仍需再次勾选；不同入口容易只关闭弹窗。
- **最终规则**：所有 Terms / Privacy 入口的 Agree 必须勾选触发它的协议控件，Disagree 必须清除；登录和个人/专业注册的确认弹窗共用这一语义。按钮必须留在弹窗内，移动端也不得被裁出。
- **验收**：Agree 后 checkbox `checked=true`，Disagree 后 `false`；Escape/X 不等同于 Agree。

### 专业注册一屏布局不能沿用固定底部按钮的旧规则

- **现象**：管理员资料字段多，早期统一固定按钮和内部滚动导致实际浏览需要滚动，且后续把 Position / Telephone 分成两行进一步放大高度。
- **最终规则**：三个专业步骤标题顶部基线一致；Company ID / Company info 可固定底部操作。管理员资料页不使用内部字段滚动，优先一屏展示并允许操作按钮下移；`Position + Telephone` 同行等宽，移动端再回落单列。最新规则覆盖旧的“所有步骤按钮必须同一底边”。
- **验收**：profile `.auth-form-fields` 无内部溢滚；标题与其它步骤同基线；按钮在 auth stage 内；Position / Telephone 顶边相同且宽度差小于 `1px`。

## 2026-12-02 Fault Overview 不再使用内部滚动

- **现象**：固定高度卡片里的共享滑块在两条事件时也容易产生细小溢出、末行裁切或底部空带，和当前 Operations 卡的紧凑内容节奏冲突。
- **最终规则**：Fault & warning Overview 卡不接入共享滚动反馈、滚动条或果冻条。0 条使用 `80px` 空态；1–2 条按内容高度收紧并在末行下保留 `10px`；3 条以上才与 System log 分配剩余高度。超过可视容量的事件由 `26px` 底部透明渐变遮罩裁切。
- **Modal 规则**：Fault Modal 的列表和详情继续使用共享滚动，外槽统一用 `railGutter:4`；月份历史惰性请求和渲染，不能把数千条 Closed 事件一次挂入 DOM。
- **验收**：Overview 无论 0 / 1 / 2 / 多条都不得出现可见轨道、果冻条或 hover 滚道；具体事件行仍可点击并打开 `faultId` 详情，卡片背景打开列表。

### 首次渲染图标不能依赖后续 mask preparation

- **现象**：第一次从 Overview 进入 Fault 页时，时间图标颜色比文字浅，刷新后才正确。
- **根因**：列表仍直接引用带 `stroke-opacity="0.3"` 的原始时间 SVG；刷新路径中的图标准备流程会把它修正，造成首帧与刷新后不一致。
- **最终规则**：所有以 `currentColor` 显示的列表设备 / 时间图标、详情字段图标从创建时就使用 `masks/` 下不透明副本；新增 mask 必须加入 `scripts/build-icon-masks.cjs` 并由 `npm run sync:masks` 生成。
- **验收**：不刷新，直接从 Overview 点击进入 Fault 页，断言所有 inline icon 的 `--icon-mask` 指向 `/masks/`，且颜色与相邻文字一致。

### 异步 hover 断言不能用固定几十毫秒等待

- **现象**：Overview 专项偶发报页签没有放大，但人工检查动画正常。
- **根因**：固定 `80ms` 采样受机器负载影响，命中 CSS transition 的起步帧。
- **最终规则**：应等待目标 computed value 达到阈值后再断言，不用固定等待赌动画完成。

## 2026-12-01 站点时间不能只修显示文本

- **现象**：Fault 列表和详情仍按浏览器时区显示，而月份 key 使用站点时区，跨午夜事件可能在文本与分组之间不一致。
- **根因**：`Intl` 格式化和 `Date#getFullYear/getMonth/getDate` 都直接读取运行环境时区；只给 DTO 加 `monthKey` 没有覆盖列表、详情和同日范围判断。
- **最终规则**：共享 `time.js` 的绝对时间、日期、时钟、相对时间回退和 `formatYearMonth()` 都接受 `timeZone`。Fault 从 `plant-timezone.js` 取得 IANA 时区，并将同一值传给事件 DTO、列表、详情、同日判断和月份分组。live plant 先按已知地址 / 国家校正，未知地点才回退接口 `info.timezone / runtime.timezone`；stub 从站点地址国家映射，无效或缺省时不得静默使用浏览器时区。
- **验收**：在非 Berlin 浏览器时区运行 Fault 专项，列表与详情仍显示电站时间；时间格式化专项同时断言 Berlin 日期、时钟和 `YYYY-MM`。

## 2026-11-27 通知列表只接滚动条却漏掉边界回弹

- **现象**：通知浮窗能滚动并显示共享轨道，但滚到顶部或底部没有出现项目标准的越界位移和回弹。
- **根因**：新列表调用 `createScrollFeedback()` 时显式传了 `elastic:false`，因此只生成轨道，没有 pull surface 和触摸/滚轮边界逻辑。
- **最终规则**：通知、消息和通用数据列表默认使用 `createScrollFeedback({host,viewport,content,visibility:"hover"})` 的默认弹性模式；只有 Select、日期等固定选项区或明确不可回弹的编辑器才允许关闭弹性。
- **验收**：在确实溢出的视口中分别滚到顶部和底部，断言对应 `.wd-scroll-feedback__pull--start` / `--end` 高度大于 0，且底部轨道与圆角面板不越界。

## 2026-11-27 未读角标被通用控件 hover 改写为黑色

- **现象**：浅色主题下悬停铃铛时，蓝色未读角标里的白色数字变成主文字黑色。
- **根因**：角标文本在共享控件准备阶段自动获得 `.wd-control-label`，通用 hover 规则以 `!important` 将它改成 `Labels/Primary`，覆盖了角标自身的白色。
- **最终规则**：通知角标数字在所有交互状态固定白色；组件使用足够特异性的状态规则保护它，不能为角标移除标签类后破坏共享控件结构。
- **验收**：浅色和深色主题下分别 hover / focus 铃铛，角标文字的计算颜色都必须是 `rgb(255, 255, 255)`。

## 2026-11-27 中性按钮被局部蓝字覆盖

- **现象**：`Mark all as read` 使用共享中性玻璃按钮，但文字在默认状态下显示为 Accent Blue，与标题和共享按钮层级不一致。
- **根因**：通知组件为 `.notification-mark-all .wd-control-label` 写了局部 `--wd-accent-blue`，覆盖了 `.wd-button--neutral` 的共享默认文字色。
- **最终规则**：中性按钮不得因业务文案被局部改成品牌蓝。颜色、hover 和 focus 全部由共享 neutral 按钮契约控制；组件只声明宽度、位置与布局。
- **验收**：专项比较按钮宿主与 `.wd-control-label` 的计算色，二者在默认态一致，且都不等于 `rgb(10, 132, 255)`。

## 2026-11-27 自定义浮层退出时背景先消失

- **现象**：通知中心关闭时玻璃底板先淡出，通知标题、筛选和列表正文仍短暂停留，页面内容从浮层下方穿出。
- **根因**：浮层使用自定义 DOM，没有经过 `mountMenu()` 设置 `_wdFade`，共享 closePanel 只淡出了玻璃 fill/optics。
- **最终规则**：任何自定义 Glass Surface 浮层都必须把实际内容根节点赋给 `panel._wdFade`；关闭时内容与两侧玻璃层必须在同一退场时间轴内完成。
- **验收**：关闭浮层后读取内容、fill、optics 的动画 duration 和中间 opacity，三者必须同步；最终节点移除前不得出现只有正文或只有空玻璃的帧。

## 2026-11-27 账户职称误取角色列表

- **现象**：底部账户职称显示 `SALES`，与测试账号真实职位 `Designerrrrr` 不一致。
- **根因**：组件把 `/user/current.roleNameList[0]` 当成职位，没有读取同响应的 `position`。
- **最终规则**：职称只消费 `position`；`roleNameList` 只保留权限 / 角色语义，不得作为职位显示。头像仍按图片优先的互斥分支：有 `avatar` 时显示图片 + 描边 + 阴影，无图或加载失败才显示共享字母头像。
- **验收**：同时提供 `position` 与 `roleNameList` 时，浮层身份区和底部账户按钮只显示 `position`；切换有效 / 失效头像 URL，验证图片与字母回退互斥。

## 2026-11-27 OSS V4 区域和本地上传代理

- **现象**：本地预览直传 OSS 先报浏览器 `Failed to fetch`，改走同源代理后又返回 HTTP 400。
- **根因**：浏览器 origin 不在 OSS CORS 允许范围内；同时 OSS V4 的 endpoint 区域写成 `oss-cn-shanghai`，但签名 scope 需要标准区域 `cn-shanghai`。
- **最终规则**：本地测试走 `/dev/plant-picture-upload` 同源代理；endpoint host 继续使用 `oss-cn-shanghai`，V4 credential scope 固定 `cn-shanghai`。只有 OSS 返回对象 URL 后才调用 `/plant/pic` 并显示成功提示。
- **验收**：签名单测锁定完整 Authorization；使用项目内非敏感测试图实际上传一次并删除诊断对象，证明 STS、签名、对象 ACL 和最终 URL 均可工作。

## 2026-11-27 权限接口的图标不能再用本地近似图

- **现象**：Manage access 已有权限名称和勾选状态，但每项接口返回的业务 `icon` 没有进入 UI；只显示统一锁图标会让不同权限组失去可辨识语义。
- **根因**：权限行只消费 `permitGroupName` 和 `displayStatus`，把图标误当成弹窗标题装饰，而不是列表项数据的一部分。
- **最终规则**：权限行按接口 `icon → permitGroupName → displayStatus` 渲染；icon 放在圆角权限行内部、文字左侧，当前 `18px` 固定盒与 `object-fit:contain`。缺图时省略，不能生成 broken image；图标使用空 `alt` 与 `aria-hidden`，名称文本保留完整可访问语义。
- **接口边界**：`icon` 只用于展示，`PUT /user/permitGroup/relation` 仍只提交 `userId / permitGroupId / displayStatus`。
- **验收**：专项断言图标在文字前、位于按钮行内部、权限切换后图标节点不丢失，且保存 payload 不新增 icon；真实标签需确认远程图标在深浅主题加载完成。

## 2026-11-25 初始化页不能复制设置页业务分支

- **现象**：初始化页复用了设置页的视觉 class，却仍保留自己的计划排序、重叠校验、MPPT 空组判断和电池字段定义；局部功能因此出现“设置页正确、初始化页丢失”的分叉。
- **根因**：只抽取了 CSS 或单个控件，没有把决定行为和字段语义的纯业务函数一起抽到共享模块。视觉复用不等于业务复用。
- **最终规则**：`schedule-editor.js` 统一计划排序、范围/重叠/时长校验、24h segment 和 Economic Discharge 的电池上网确认条件；`battery-editor.js` 统一拓扑条目、字段与协议校验；`grid-profile-editor.js` 统一 profile 可选状态和搜索过滤。时间输入继续使用共享 `createTimeRangeControl()`，MPPT 分组继续使用共享组件。
- **确认弹窗**：未按 Cancel / Confirm 的 Escape、遮罩和程序关闭都必须走取消路径，调用 `onCancel` 让受控 Select 回滚；不能只在 Cancel 按钮上恢复旧值。
- **验收**：初始化专项必须覆盖 MPPT 无组阻断、空计划表内错误、权限确认 Cancel / Escape / Continue、完成页自动与手动关闭；设置专项必须覆盖同一字段、模式 wire value 和 Operation Log 可读值。

## 2026-11-25 小尺寸矢量对勾仍可能被中间渲染层发糊

- **现象**：圆形对勾虽然来自 SVG，但 14px 完整圆形路径经过 CSS mask 和当前 125% 显示缩放后落在半像素边界，视觉上仍像模糊位图；为进一步提亮而直接覆盖遮罩宿主的背景色还可能破坏原有字形观感。
- **根因**：矢量源不等于最终栅格清晰。小尺寸 CSS mask、元素自身圆角 / 边框 / 内阴影和半像素布局会叠加抗锯齿。
- **最终规则**：Settings / Select / Battery 的 18px 标记继续使用单一 negative-space 路径作为唯一 mask，并确保选中元素自身圆角、边框和内阴影归零。Initialization 完成步骤使用同一路径的 16px 内联 SVG、`fill="currentColor"` 与 `shape-rendering="geometricPrecision"`；只改 `color`，不在 mask 宿主上另写背景绘制。
- **验收**：测试必须断言 DOM 为 SVG、路径使用 `currentColor`、尺寸为 16×16、`geometricPrecision` 有效且不存在旧 `--icon-mask` 导航节点，并以真实预览标签复核。

## 2026-11-25 同为 1px 的横线可能因绘制模型不同而一粗一细

- **现象**：固定标题线肉眼比卡片行分隔线粗，但两者都声明为 1px。
- **根因**：标题线使用 `height:1px + background`，行分隔线使用 `border-top:1px`；在 125% DPR 下浏览器对背景盒和边框采用不同的设备像素吸附，实际可见重量不同。
- **最终规则**：需要与相邻分隔线严格同粗细的标题线也使用 `border-top:1px solid var(--wd-separator-nonopaque)`，不要复制颜色后再用背景盒实现。
- **验收**：比较标题线与 `::after` 行分隔线的 computed border width、color，并在真实深色标签中复核。

## 2026-11-25 白底插画不能靠深色卡面覆盖遮成“透明”

- **现象**：Battery / MPPT 插画卡在深色模式下仍出现白色矩形，与其它 `.isw-panel` 不一致；仅修改卡片背景会被 JPG 自带白底覆盖。
- **根因**：源图是白底 JPG，图片像素本身不透明；`mix-blend-mode` 在深色背景上会牺牲产品线条对比，无法等价替代真实 alpha。
- **最终规则**：用 `scripts/make-initialization-illustrations-transparent.py` 只删除与画布边缘连通的近白区域，保留产品轮廓内部的白色面，运行资产改为透明 PNG。卡片本身不再声明私有底色，直接复用 `.isw-panel` 的当前主题表面、描边与阴影。
- **验收**：同时检查 PNG 引用、源图与运行图哈希、浏览器卡片/相邻卡片的 background 与 shadow 一致、图片角点 alpha 为 `0`，并分别在深浅主题真实预览中检查。

## 2026-11-25 弹窗滚动内距不能重复叠加

- **现象**：IPS 记录弹窗第一次修复轨道越界后，卡片下方仍有一条固定空白；把内容尾距继续加在 host 底部后，滚到底又出现约双倍空带。
- **根因**：把三个不同几何混成一个 `padding`：滚动视口到面板底边的布局、轨道滑块需要避开的圆角安全区、最后一行需要保留的内容尾距。host padding 会永久压缩视口；content padding 又会在滚动终点叠加。
- **最终规则**：视口铺到圆角面板内边界，host 不再添加同一份底部占位；`bottomInset` 只由共享滚动轨道读取，content 使用自己的尾部 padding。两者可共用一个局部变量，但分别作用于轨道和内容，不得重复消费。`IPS Check Record` 当前使用 `22px`，这是一条页面契约，不是全站固定值。
- **验收**：初始态不能出现卡片下方固定空带；滚到底最后一行完整可见且与面板底边保持一次 inset；轨道和滑块不越过圆角边界；窄屏没有横向滚动。专项需同时断言 modal、viewport、track、last card 的 rect。

## 2026-11-24 ToU shared controls and destructive states

### Price series and planned operating modes need different visual channels

- **Symptom**: Dynamic ToU drew 96 pairs of bars and colored each pair by the
  current operating mode. The chart therefore mixed price magnitude with ToU
  state, and it no longer matched the live page's two stepped price lines.
- **Source check**: The live `24h Overview` DOM uses blue Buy and orange Sell
  step lines. Planned runs are separate full-height background rectangles:
  uncovered time is General, plan-covered time uses that period's mode tint,
  and both layers remain visible together.
- **Final rule**: Keep the 96 fifteen-minute price points on two 2px stepped
  lines. Render plan coverage as a separate background layer, with General Mode
  filling uncovered gaps. Do not encode mode by recoloring individual price
  bars or points.
- **Prevention**: Before changing chart semantics, inspect the live DOM/SVG and
  source bundle when available. Regression must assert both line series and the
  independent mode-band layer.

### ToU time picking must not grow a second wheel implementation

- **Symptom**: ToU initially used a text-based popover while Economic Schedule
  used the established four-wheel time control; interval restrictions were
  validated only after entry.
- **Fix**: `components/time-range-control.js` now owns the eight-digit mask,
  wheel DOM, caret navigation, validation-on-close and cleanup for both pages.
  Callers pass `stepMinutes`; `1 h` exposes only `00` minutes, `30 mins`
  exposes `00 / 30`, and `15 mins` exposes four values.
- **Prevention**: Time range changes must be verified through both Economic
  Schedule and ToU, including editing a middle digit and Backspace at the caret.

### A custom red class does not make a confirmation destructive

- **Symptom**: ToU delete confirmation turned its red label into the theme
  primary ink on hover because the shared control hover rule uses `!important`.
- **Fix**: Dangerous confirmations without an explicit variant resolve to the
  shared `danger-solid` button. Its red fill and white label remain unchanged
  through hover and keyboard focus. Menu rows use shared `.is-danger`.
- **Prevention**: Do not create page-local danger colours through class names.
  Use the shared danger menu and solid button variants, then assert computed
  hover/focus colours.

### Inline error identity must not come from the current value

- **Symptom**: Repeated ToU time edits stacked multiple copies of the same error
  under one row and made the table tall enough to look broken.
- **Root cause**: field identity fell back to `input.value`; each wheel position
  produced a different error key, so the shared error component appended a new
  message instead of replacing the current one.
- **Final rule**: ToU inputs use their stable `data-isw-tou-time-input` identity.
  One field owns at most one current error. ToU errors span the Time range / Mode
  columns on one left-aligned line and use short copy.
- **Prevention**: Any repeated inline-validation surface must derive identity from
  a stable model key, never display text, timestamps or transient input values.

### Sparse wheels must not fake continuity with hidden duplicate cycles

- **Symptom**: At 15 / 30 minute intervals the wheel visibly jumped while
  scrolling because four or two values were repeated into five hidden cycles and
  recentered through a distant copy.
- **Final rule**: `1 h` renders one static `00`; 15 / 30 minutes render their
  allowed values once with proximity snapping. Click-driven smooth centering
  temporarily suppresses scroll-to-draft synchronization so Playwright’s
  pre-click scroll or a browser intermediate frame cannot overwrite the chosen
  value.
- **Prevention**: Verify wheel count, cycle count, stable scroll position, center
  alignment and draft value together. Do not use “identical repeated content” as
  proof that a loop jump is invisible.

### “No truncation” is a measured layout contract

- **Symptom**: Reducing the main ToU table to 640px fixed several earlier layout
  issues but clipped `Battery Discharge` and made kW values crowd the PV switch.
- **Final rule**: Resolve column widths against the actual content box, keep
  `Mode` wide enough for the longest live label, keep time input scrollWidth within
  clientWidth, keep the PV header nowrap, and preserve a measured gap before the
  PV switch.
- **Prevention**: Test the rendered text/input fit and target-to-neighbour distance;
  do not infer fit from a container screenshot or only from grid-template values.

### Informational tooltips share a centered anchor

- **Symptom**: Battery power-limit and Economic power-limit help panels opened to
  the right of their info icons and could escape the card’s visual reading line.
- **Final rule**: Both use shared `bindHoverPanel(...,{align:"center"})`; panel
  center and trigger-icon center differ by at most 1px.
- **Prevention**: Position assertions belong beside tooltip text/material checks.

### `color-mix()` cannot consume a gradient background token

- **Symptom**: The scrolled ToU Advanced title lost its background tint.
- **Root cause**: `--wd-main-panel-background` is a gradient in dark mode, so using
  it inside `color-mix()` made the declaration invalid.
- **Final rule**: Tint overlays must mix a solid semantic colour token such as
  `--wd-bg-secondary`, then layer blur separately.
- **Prevention**: Check the token’s value type before using it in colour math.

### Schedule color must not compete with the price curve

- **Symptom**: Full-height mode tints made the Dynamic ToU plot read as six large
  pastel blocks. Muting and blurring those blocks made them dirty without fixing
  the hierarchy; even after restoring theme colors, mode fill still competed with
  Buy and Sell.
- **Final rule**: Keep the six semantic modes in the plot background at 8 percent,
  with crisp internal boundaries and a mask only at the outer edges. Do not add a
  separate mode rail. Buy is the 2px primary line with a restrained area fill;
  Sell is a 1.5px secondary line. Emphasize only the active 15-minute column
  during hover. Keep the user-approved legend structure unchanged.
- **Prevention**: Assert the background colors and 8-percent opacity, crisp
  `filter:none`, plot edge mask, Buy area, line hierarchy, price summary and
  hover-column mode. Also assert that the legend's text and DOM order have not
  changed and that no mode rail is rendered.

### A changed source file does not prove the user’s tab has changed

- **Symptom**: The latest ToU title class existed in the working tree and rendered
  correctly in an isolated verification tab, but the user’s actual preview tab
  still showed the older DOM and reported that the change had not landed.
- **Root cause**: The long-lived preview tab had stale CSS/JS/DOM. Testing a fresh
  tab or running the page suite proves the implementation, not that the user is
  looking at it.
- **Final rule**: Visual completion requires checking the user’s actual preview
  tab. Confirm that the new semantic class, token, computed layout or behavior is
  present there; if absent, reload that tab and re-enter the target page before
  reporting completion.
- **Prevention**: Record evidence from the actual tab, including the new class or
  computed style and a fresh screenshot. Do not use “source changed” or “test tab
  passed” as a substitute.

## 2026-11-24 编辑字段状态与动效契约

### 共享字段动效不能依赖页面类名清单

- **现象**：数字字段和 Wi-Fi 字段样式一致，但新增 Wi-Fi 字段的 hover 背景瞬时变化；在 `motion.css` 补上 `.isw-wifi-field` 后症状消失，下一次新增字段仍可能再次遗漏。
- **根因**：字段表面状态由 `edit-field.css` 和页面 CSS 维护，过渡规则却由 `foundations/motion.css` 手工枚举 `.isw-number / .isw-mini-number / .isw-wifi-field` 等页面类名。新增变体需要跨文件人工登记，测试又只验证 hover 的最终颜色，不能发现“有样式、无中间帧”。
- **最终规则**：所有 `.wd-edit-field` 直接继承同一 `380ms` disclosure 契约；`motion.css` 不得再维护页面字段白名单。字段颜色通过共享自定义属性提供，基础、hover、focus、invalid、disabled、深浅主题和 Select 触发器共用同一状态矩阵。字段内输入、Select 当前值、占位文字、箭头和单位也继承同一节奏。默认 outline 固定为 `1px solid transparent`，focus 只动画颜色，避免轮廓样式从无到有造成突变。
- **验收**：用真实 Chromium 同时挂载直接输入、复合输入和 Select 字段；断言 computed transition 包含背景、边框、阴影和 outline，hover / leave / focus 在中间时刻的颜色既不同于起点也不同于终点，Select 箭头透明度也经过中间值；浅深主题、placeholder、invalid、disabled 与 reduced-motion 均走同一基线。专项命令为 `npm run audit:motion`。

### 固定 toast top 不能跟随变化的页面标题高度

- **现象**：toast 的水平位置正确，但数据页标题行高度调整后，toast 中心比当前面包屑中心低约 `3px`，路由回归失败。
- **根因**：CSS 仍以固定 `top:70px` 和 toast 自身高度推算中心，页面标题却由实际 28px 行盒与 header 内距决定；两者一旦变化就不再同轴。
- **最终规则**：toast 显示后先排除隐藏的旧页面标题，再读取当前可见 `.wd-page-breadcrumb-current` 的真实 rect，以 `titleCenter - toastHeight / 2` 写入 `top`；没有页面标题时移除内联 `top` 并回落到共享默认值。toast 重开、滚动和视口变化都重新定位。
- **验收**：toast 与当前可见标题中心误差小于 `1.5px`，书签重排、键盘焦点和历史页面隐藏标题均不影响结果。

### toast 入场不能淡 Glass 宿主，退场不能让文字先走

- **现象**：toast 第一次出现时文字和圆角轮廓已经可见，但背景先透明，下一帧才有高斯模糊；Inverter settings 中因叠层背景已经模糊，看起来反而不明显。
- **根因**：首版入场对整个 `.wd-glass` 宿主做 `0 → 1` opacity，且首次显示同帧才挂载材质，导致开头一帧没有有效 backdrop 采样。只修入场后，又把退场拆成“文字单独淡出、玻璃保持不透明到隐藏”，于是出现文字先消失、空玻璃随后消失。
- **最终规则**：`createPopoverController()` 创建时预挂载静态 Glass Surface。入场时宿主始终 `opacity:1`，只淡 `.wd-toast-text` 并做 `4px` 下落；退场时宿主和文字必须作为完整 toast 同步 `opacity:1 → 0` 并上浮 `4px`，禁止文字单独先退或只改 fill。所有页面与 Inverter settings 共用同一个 `#toast`，上下内距固定 `8px`，不得页面覆盖。
- **验收**：toast 仍隐藏时材质与 blur 已存在；入场宿主无 opacity 关键帧、文字独立 `0 → 1`；退场只有一个宿主动画，同时含 opacity `1 → 0` 和上浮 `4px`，且没有额外文字退场动画。

### 可写设置不能推导设备生效值

- **现象**：顶部状态和 Currently effective 能显示看似合理的限功率、限制来源和弃光量，但这些值来自 Setpoint、Export limit 和电池能力的本地计算，设备实际上报值可能不同。
- **根因**：把“配置期望值”当成“设备最终生效值”，并用前端公式补全缺失 telemetry，导致云端展示无法证明来源。
- **最终规则**：`ActivePower_Effective_Limit`、`ActivePower_Limit_Source`、`ActivePower_PV_Curtailed` 三个 RO 点只展示设备上报值；Setpoint、Export limit、电池能力或 PV 可用量变化不得触发本地重算。点位缺失显示 unavailable，不提供计算 fallback。
- **验收**：模型级测试修改 Setpoint 后，三个 RO 值保持不变；telemetry 不可用时三个值均为 null / unavailable；DOM 的顶部状态和 Effective chain 都带对应 `data-isw-point`。

### Firmware-pending 候选值不能升级成生产枚举

- **现象**：`Output_Capability_Mode` 在 preview 已有 `Rated / Overload / Underload` 控件，容易被后续实现误认为数值枚举、点位地址和发布条件已经确认。
- **最终规则**：这些只是候选文案；契约必须保留 `availability:"pending-firmware"`，在固件给出确认前不得固化数值映射或宣称已接入。
- **验收**：点位契约测试显式断言候选值和 pending 状态；文档与 COPY audit 同时保留未决边界。

### 分类值不能套用数值进度条，也不能换行成两条

- **现象**：Effective chain 的 `Limit source` 被放在数值行第三列，右侧 `Battery charging` 被 `108px` 列宽挤成两行；若为了“填满”中间区域而加一条空横线，又会像值为零或数据缺失。调整后卡片说明又因 `-12px` 私有 margin 与卡片相距约 `18px`。
- **根因**：分类状态与数值幅度共用了同一行几何，但二者语义不同；卡后说明也使用了局部负 margin，而不是共享 note gap。
- **最终规则**：Currently effective 只显示三个 RO 值并按“结果 → 原因 → 弃光”排序；Limit source 使用独立的两列文本行，不绘制空进度轨，右侧使用状态点 + 单行源标签并与其他数值保持同一条右缘。卡片到说明的距离由 `calc(var(--isw-note-gap) - var(--isw-card-gap))` 计算。
- **验收**：Source 行无 `.isw-chain-track`，computed `white-space:nowrap`，单行高度不超过行高加 `1px`，右缘与数值列误差不超过 `1px`；卡片和说明的实际净距为共享 `10px`。

## 2026-11-23 SOC 双端、刻度与玻璃浮窗

### 双端范围不应被实现成不可交叉的 min/max

- **现象**：拖动起点超过终点时手柄被挡回，无法自然交换 Start / End；用户还要求两端在同一位置时给出错误。
- **最终规则**：轨道点击选择距离最近的端点；拖动允许两端重合和交叉。提交时按数值排序，较小值自动成为 Start、较大值成为 End。只有两者相等才是错误，不能继续返回旧 `lower ≤ upper` 校验错误。数值输入反向也按同一规则排序。
- **验收**：点击轨道后最近端点到达点击值；拖到另一端时显示相等错误；继续越过另一端后错误清除、字段和手柄角色自动交换，Save 只在相等时被阻止。

### 六等分网格不能给百分比刻度定位

- **现象**：`20%` 刻度落在约 `25%` 的视觉位置，和值为 20 的手柄对不上。
- **根因**：`repeat(6, 1fr)` 的每个文字盒中心分别落在约 `8.3% / 25% / 41.7%...`，不是 `0 / 20 / 40...`。
- **最终规则**：刻度文字绝对定位到真实百分比坐标；首尾标签分别以左、右缘贴齐轨道，中间标签以中心对齐。文字使用 `12px` Labels/Secondary，卡片底部留白保持紧凑。
- **验收**：逐项比较 label 锚点与 `track.left + track.width * index / 5`；中间项中心误差不超过 `1px`，首尾分别对齐轨道左右缘。

### Glass tooltip 有 blur 计算值却没有真实模糊

- **现象**：小浮窗入场时先看到文字和轮廓，背后文字仍未模糊；只调整 opacity 或延后正文仍会复现。
- **根因**：浮窗继承了共享 `.wd-glass` 的 `isolation:isolate`，浏览器不会采样浮窗外部的 backdrop；同时过渡 `backdrop-filter` 会让模糊层在合成阶段滞后。
- **最终规则**：需要真实透明模糊的 Glass Surface 显式用匹配特异性覆盖为 `isolation:auto`。模糊层直接到终态，不对 `backdrop-filter` 做 transition；正文可延后 `70ms` 进入，退出时正文先退、材质与模糊延后 `70ms` 退场。浮窗由端点 hover / leave 控制，拖拽期间保持，绝对覆盖且不占卡片高度。
- **验收**：确认 computed isolation 为 `auto`；冻结动画第 50ms 时只能看到玻璃和真实背景模糊、正文透明，约 100ms 后正文出现；退出时正文先消失、材质随后退场。不能只断言 CSS 文本里存在 `blur()`。

## 2026-11-20 设置页与共享交互回归

### 多个独立预览入口不能使用前缀通配

- **现象**：独立域名原先只代理 `/settings`，已完成的 `/setup/20kw` 与
  `/setup/50kw` 在该域名下返回 404；若直接补一条 `/setup/*` 代理，又会把未知
  初始化变体和未来页面一并暴露。
- **最终规则**：Worker 必须使用精确路径白名单，只放行 `/settings`、
  `/setup/20kw`、`/setup/50kw` 和静态资源；根 `/` 仍只跳转 `/settings`，其他
  WattDesk 路径返回 `404`。页面继续复用主站同一模块，不复制源码。
- **验收**：三个公开路径均为 200；`/setup`、`/setup/30kw`、`/home` 与 `/plants`
  均为 404；两个初始化链接分别加载对应机型插画，刷新和主题切换正常。

### 同域名 standalone 链接不等于隔离

- **现象**：设置页虽然隐藏了 WattDesk 外壳，但拿到同一域名链接的人仍可手动访问 `/home`、`/plants` 等页面。
- **最终规则**：独立预览必须使用专用域名和只允许设置页、静态资源的 Worker 白名单；根路径只能跳转到 `/settings`，其他 WattDesk route 返回 `404`。不得把同域名 `standalone=1` 当作访问隔离，也不得复制设置页源码。
- **验收**：独立域名 `/settings` 为 200，`/home` 与 `/plants` 为 404；主站设置更新后独立链接自动读取新版本。

### 独立预览主题不能继承主站偏好

- **现象**：主题 bootstrap 默认读取共享 `localStorage`，用户在主站选择深色后，第一次打开独立设置页仍是深色；同时没有可见入口切回浅色。
- **最终规则**：standalone 新标签首次打开必须默认浅色，使用独立的 `wattdesk-standalone-theme` `sessionStorage` 记录当前标签页选择；不可改变主站主题默认值。底部主题按钮必须使用共享 `createStandardButton()` 与 Glass Surface，距视口底边 `32px`，并为窗口高度预留空间。
- **验收**：先写入主站深色偏好，再打开新独立预览仍为浅色；按钮默认显示 `Dark mode`，双向切换正常，按钮与设置窗口不重叠。

### 反向代理静态资源不能沿用源请求绝对 URL

- **现象**：独立 Worker 在代理 `/src/*` 时用原请求的绝对 URL 构造上游地址，实际再次请求自身，导致页面资源超时或连接关闭。
- **最终规则**：代理到主站时必须显式使用 `pathname + search` 拼接 `MAIN_ORIGIN`，并在部署后通过真实浏览器验证 HTML、CSS、JS、字体和图标都能加载；不能只验证 HTML 状态码。
- **验收**：设置窗口真正渲染、控制台无资源错误；HTML、核心 JS、CSS 和首页字体均来自代理域名并成功返回。

### 新子域名传播与用户链接

- **现象**：新绑定的自定义域名在部分公共 DNS 上短暂返回 NXDOMAIN，本机/其他解析器表现不一致。
- **最终规则**：发布后至少用两个公共解析器、HTTP 最终跳转和真实浏览器验证。不得因为一次解析异常就长期引入用户未批准的备用公开路由；用户明确删除的 fallback 必须同时删除代码、Cloudflare route 和文档，并验证返回 404。
- **验收**：目标域名根路径最终 200、`/settings` 200、其他 WattDesk 页面 404；被废弃的 fallback URL 也必须返回 404。

### 淡出动画先结束，旧页透明度回弹

- **现象**：Inverter settings 左栏切页时，右侧已经淡出的旧内容在尾段突然重新出现一瞬，看起来像卡片卡顿或上下跳。
- **根因**：旧页只播放 `80ms` 淡出，但旧页需要保持到约 `180ms` 新页接力结束才移除；动画没有保持终态，80ms 后透明度先回到基础值 `1`，随后才被移除。
- **最终规则**：旧正文、旧标题和新正文、新标题的接力动画都必须保持终态；旧层在结束到移除之间保持 `opacity:0`。最终使用同步 `260ms` 互补交叉淡变，两页从第一帧同时变化，新页位于旧页上方；不能用“先退后进”的接力制造可见空白。快速二次切换必须先记录当前实际透明度，再从该值继续，不得先恢复正常可见度。
- **验收**：中间帧旧页与新页透明度都必须位于 `0–1` 之间且两者之和接近 `1`，旧页尾帧归零；第二页淡入到中间值时立即切到第三页，第三页的 out 动画起点必须接近第二页切换前的真实透明度。

### 标题层透明度动画破坏 backdrop blur

- **现象**：切页后正文过渡看似不明显，顶部标题出现新旧文字叠影，滚动到正文下方时标题高斯模糊也不见了。
- **根因**：`.isw-title-layer` 整体参与 opacity 动画并挂 `will-change:opacity`，形成新的合成组；其内部 `.isw-page-title` 的 `backdrop-filter` 改变了背景采样根。旧标题又作为完整 layer clone 叠加，导致叠字。
- **最终规则**：固定标题层始终 `opacity:1`，不得动画 `opacity` / `filter`；只动画内部 `.isw-title-label`。旧标题 ghost 只克隆文字标签并放入新标题元素内，不复制标题层、背景或 blur。
- **验收**：切页过程中 `.isw-title-layer` 自身无动画，标题 label 与正文共用同步 `260ms` 交叉淡变且前后 label 的 X/Y 误差不超过 `1px`；滚动产生重叠时计算后的 `backdrop-filter` 仍为 `blur(18px) saturate(1.2)`。

### 切页必须恢复目标页自己的滚动位置

- **现象**：从已向下滚动的设置页切换标签时，新内容可能继承旧页滚动距离；旧实现又强制所有新页回到顶部，用户再次进入时丢失原位置。
- **根因**：单一共用内容 viewport 没有页面级位置记录；只依赖 `preserveScroll:false` 既无法区分旧页位置，也无法恢复目标页位置。
- **最终规则**：在设置窗口会话内按页面 key 记录 `scrollTop`。普通主页面各保存一份，Grid 使用 `grid:${gridSub}` 为每个二级页分别保存；替换 DOM 后应用目标页记录，首次进入才为 `0`。左侧导航轨也保存并恢复自身滚动位置。退场旧页仍使用固定 rect 快照，避免目标页恢复滚动时推动旧页。
- **验收**：从保护页滚到 `140`、切到 Dispatch 滚到 `96`，再切入 Grid 必须恢复 Protection 页和 `140`；再切回 Dispatch 必须恢复 `96`。新页不得继承旧页的滚动值，旧页切换前后的屏幕坐标误差不超过 `1px`。

### 分段胶囊先取消动画再读位置导致回跳

- **现象**：连续点击分段选项时，移动胶囊会先跳回上一次选项，再向右移动，看起来卡顿、乱跳。
- **根因**：`positionIndicator()` 先调用 `animation.cancel()`，之后才读取 `getBoundingClientRect()`。cancel 后内联样式回落到上一段终点，读到的不是当前中间位置；页面重绘触发的 ResizeObserver 也可能用 `animate:false` 直接重置。
- **最终规则**：连续点击必须先读取正在运动胶囊的实际边界，再把该位置写回内联样式并取消旧动画，最后从该中间位置创建下一段 `600ms` soft-spring 动画。ResizeObserver 在动画进行中按当前位置 animate 续接，不能无动画跳到语义终点。
- **验收**：把第一段动画暂停在 `250ms`，立即点击另一选项；点击前后胶囊左边界的误差应仅为一个正常帧的进展，不能出现接近选项距离的回跳。共享组件和 Inverter settings 的 DI Port 都要覆盖。

### Grid 二级列展开先推动旧页再切换

- **现象**：从其他设置页进入 Grid & Protection 时，旧页先向右移动一截，随后才完成淡变；根因是 Grid 子导航的 `208px` 列在页面替换前已改变父级网格。
- **最终规则**：退场页面节点必须直接移出内容列，作为 `inert` 快照挂到 `.isw-body`，以切换前 `getBoundingClientRect()` 的 left/top/width 做绝对定位；不要深拷贝整页。Grid 二级栏自身还需要继续复用，因此离开时使用独立快照。新页直接使用目标布局；父级 `208px + 1fr` 布局变化只能影响新页，不得推动或缩窄旧页。旧标题 ghost 同时按旧 X 坐标补正。
- **验收**：解锁 Grid 后先回到 Dispatch，再重新进入 Grid；退场快照的 left/top/width 与点击前误差均不超过 `1px`，新页 left 必须使用带子导航的目标位置。

### Grid 二级栏提前完整入场

- **现象**：进入 Grid 时，右侧二级导航先完整出现，之后正文才开始切换，和页面渐入渐出不是同一节奏。
- **最终规则**：进入时二级栏从 `opacity:0` 与正文、标题使用同一 `260ms` 交叉曲线渐入；离开时立即恢复目标父布局，并用切换前固定 rect 的 `inert` 二级栏快照同步渐出。快照不得参与布局。
- **验收**：进入首帧二级栏 opacity 为 `0` 且存在相同 timing 的动画；离开首帧快照 opacity 为 `1`、几何不变，并在 `260ms` 同步结束。

### 开关轨道使用 color-mix CSS transition 仍会跳色

- **现象**：开关滑块已经在缓动，但轨道背景从灰到蓝、蓝到灰仍瞬间跳变。
- **根因**：轨道颜色由不同 `color-mix()` 表达式切换；虽然声明了 `transition: background-color`，Chromium 实际将颜色变化离散应用。页面重绘中的同值 `setValue(...,{notify:false})` 还会取消刚刚创建的动画。
- **最终规则**：轨道颜色必须用 WAAPI 从点击前计算色插值到目标色，时长 `480ms`；CSS transition 只保留轮廓 / 阴影。同值同步必须直接返回，不得取消 thumb/track 动画。
- **验收**：动画中点颜色必须同时不同于起点和终点；快速连点从当前颜色反向。共享组件与 Inverter settings 重绘后都应继续。

### Device Features 误继承窄面板宽度

- **现象**：Device Features 三个卡片明显比其他设置页窄，而页面内容列本身仍为 `640px`。
- **根因**：三个面板都带 `isw-panel--narrow`，该类的 `max-width:560px` 属于 Grid & Protection 子页专项约束，不应出现在常规设置页。
- **最终规则**：除明确使用 `560px` 的 Grid 子页外，Inverter settings 常规卡片必须撑满 `640px` 内容列，不得用窄版类控制内容密度。
- **验收**：逐个比较卡片和 `.isw-page` 宽度，误差不超过 `1px`。

### 状态窗上浮动画在刷新首帧前已经播放完

- **现象**：代码里存在入场动画，刷新或直接打开设置 URL 时却只能看到终态。
- **根因**：动画绑定在整个 modal 的 `data-entering` 生命周期，而设置页模块、字体、首帧布局和 `data-ready` 准备时间已经超过动画时长；元素真正可见时动画已结束。
- **最终规则**：状态窗只做 transform 上浮，从 `translate3d(0,20px,0)` 使用 `--wd-motion-modal-content-in` / `--wd-ease-spring` 归位。必须在应用 `data-ready` 后再经过两个 `requestAnimationFrame` 才添加启动类；不得给玻璃宿主叠加局部 opacity / filter，不得带动下层设置窗，也不得在页面切换或局部更新时重播。减少动态效果时不添加启动类。
- **验收**：直接刷新设置 URL 时必须能捕获到动画 `currentTime < duration`，起点 transform Y 为 `20px`，终态回到 `0`；不能只在打开后几百毫秒看到一个已完成的动画对象。

### 把已有层叠阴影误做成新的渐变层

- **现象**：用户要求调整上下窗之间已有的黑色倒影，实现却新增了一个独立伪层，视觉和代码都变成第二套投影。
- **最终规则**：继续修改既有非玻璃 `.isw-main-shell` 的向上 `box-shadow`，不得新增伪元素、额外渐变层或第二套投影。接触线 `0 -1px 0 rgba(0,0,0,.06)`，衰减 `0 -10px 28px -10px`；浅色 `22%` 黑、深色 `34%` 黑，两种主题都保持黑色，不能变成白色或浅色反光。
- **验收**：计算样式只包含既有 shell 上的接触线与 `0 -10px 28px -10px` 阴影；深层主题都没有白色阴影；`.isw-main-shell::before` 不参与该视觉。

### 弹性回弹吞掉反向滚轮并冻结滑块

- **现象**：快速上下滚动时内容偶尔停住，右侧滚动条不能追上当前 `scrollTop`，在边界反向滚动时尤其明显。
- **根因**：回弹 settling 阶段直接跳过滑块同步；反向输入仍被 `preventDefault()` 消费；轨道滚轮又把 `deltaMode` 为非像素的事件按原始 `deltaY` 当作像素，导致迟缓。
- **最终规则**：共享滚动组件使用单个 rAF 合并更新，滑块在普通滚动和回弹期间都读取最新位置；弹性状态下反向滚动立即清除 pull，并把当前 wheel 交还 viewport。轨道滚轮按 `deltaMode` 归一为像素，行模式使用真实行高尺度。不得在页面层复制修正。
- **验收**：边界回弹后立即反向滚动时事件未被阻止、pull 已清除；新的滚动位置与滑块计算位置误差不超过 `1px`；行模式 `deltaY=3` 至少推进约 `48px`。该规则需同时通过共享组件、设置页、Plants 筛选/设备和 Service Ticket 专项。

### Running Mode 生长动画过度提速并被打断时跳回终点

- **现象**：首版 `380ms` 生长动画偏慢；改为 `240ms` 强 ease-out 后又在前几十毫秒完成大部分位移，看起来突然弹开。展开与收起还容易被感知成一快一慢。
- **根因**：只优化了 duration，没有统一中间打断的起点；每次重启动画先取消旧高度并回到上一语义终点，再从终点重播；说明文字还叠加了 `translateY`。
- **最终规则**：展开和收起统一使用 `320ms` 的 `--wd-motion-panel` / `--wd-ease-panel`，共享完全相同的时间轴。说明只淡变 opacity，不加第二段位移。动画中再次选择时，从当前可见卡片高度和说明透明度续接，禁止先跳到上一目标。结束后恢复 `height:auto` 并清理临时动画类。
- **验收**：展开、Cancel 回滚和快速打断的高度动画 duration/easing 一致；同步点击前后卡片高度差接近 `0`；展开和收起在同一 `currentTime` 的中间高度应对称。

### Save / Cancel 使用全局基线导致跨页提交或丢失

- **现象**：某一设置页修改后直接切换页面会绕过确认，底部 Save 还可能把其他页面的草稿一起提交；Grid 多个二级页共用整份 `g` 时也会互相污染 dirty 状态。
- **根因**：单一全局 fingerprint 同时承担“是否存在修改”和“要提交哪些字段”；Grid 子页没有按参数路径拆分作用域。
- **最终规则**：Save / Cancel 均按当前主页面或当前 Grid 二级页作用域工作。Grid Code 负责 profile 标识和载入的认证基线，其他 Grid 页按各自表格、曲线和开关字段建立路径集合。当前页 dirty 时，主页面和 Grid 二级页切换都先走共享确认层；Keep Editing 留在原页，Discard 在点击当下回滚当前页并立即启动目标页转场，确认层退场与切页并行。只有右上 X 的退出确认检查全局未保存状态。
- **验收**：保存 Protection Limits 后进入 Grid Connection 不出现 dirty；Grid 二级页切页显示带当前页名称的共享确认层；Discard 后旧页操作栏清除且目标页已经同步开始进入；X 仍能识别任意未保存页。

### 门禁解锁时内容列变窄导致卡片横移

- **现象**：输入正确安全码后，Grid 二级栏展开使内容列变窄，门禁卡在淡出过程中先向右跳一下。
- **根因**：卡片仍按新内容列居中，而退场动画只处理 opacity，没有锁定解锁前的屏幕几何。
- **最终规则**：解锁前记录卡片屏幕中心；布局变化后仅在退场期间用 X/Y transform 补偿中心差值，动画结束立即清理。补偿只服务门禁退场，不能进入常态布局或影响后续 Grid 页面。
- **验收**：解锁首帧卡片中心与解锁前误差不超过 `1px`；门禁退场结束后临时 offset 已清空。

## 2026-11-19 集中回归

### setting title 被 elastic transform 一起搬走

- **现象**：设置页在顶部或底部越界回弹时，标题文字、吸顶背景模糊和底部规则跟着正文移动，出现挖空和错位。
- **根因**：标题虽然是 sticky，但仍在 `createScrollFeedback()` 会执行 `translate3d` 的 `.isw-page-host` 内；sticky 只能响应滚动，不能抵消祖先 transform。
- **最终规则**：标题移到与滚动内容同级的 `.isw-title-layer`，正文保留等高占位；elastic 位移只作用于 `.isw-page-host`。禁止再用 sticky + 反向 transform 修补。
- **验收**：分别触发顶部下拉和底部上拉，比较标题层、标题文字、规则 rect 与 title backdrop，回弹前后必须一致。

### 共享玻璃宿主的 box-shadow 被 `!important` 清空

- **现象**：给设置下层窗口直接写 `box-shadow` 后计算值仍是 `none`，层叠关系没有阴影。
- **根因**：`glass-material.css` 对 `.wd-glass` 使用 `box-shadow:none!important`，材质阴影位于内部 `.wd-glass-fill`。
- **最终规则**：组合层级阴影写到非玻璃外壳 `.isw-main-shell`；不要提高 `.wd-glass` 局部优先级，也不要另造材质。

### toast 把页面级与局部内容级混为一谈

- **现象**：先按视口中心定位，页面级提示仍被要求按右侧内容区；再按 `.isw-body` 定位，用户又指出整体未居中。
- **最终规则**：区分作用域：页面级 `toast(message)` 使用视口中心；只有真正限定在局部容器的提示使用 `toast(message,{centerWithin:element})`，并按实时 rect 居中。Inverter settings 的保存/恢复/校验属于页面级。
- **禁止**：`calc(50% + 140px)`、写死内容区中心、只按页面名猜测 scope。

### 页面重绘把共享控件的动画宿主替换掉

- **现象**：switch 滑块和 segmented 胶囊有时直接跳到终点；旧 DOM 在动画首帧前被移除。
- **最终规则**：依赖内容立即更新，但消费页面必须在重绘前保留同一控件节点，并把它重新挂回新 DOM；不能延迟业务内容等待动画结束。switch 滑块用 `600ms` soft-spring、轨道 `480ms`；segmented 复用 `600ms`，标签垂直偏移固定 `0px`。同卡条件行随内容即时更新，卡片用 `280ms` content-grow 从旧高度过渡；页面切换使用同步 `260ms` 互补交叉淡变。
- **禁止**：替换正在运动的控件 DOM、条件卡固定高度后硬跳、页面 `±3px` 方向位移、缩放/模糊、长距离滑动、两页同时清晰或旧页仍可交互。

### 模式局部内容切换不能重建整页

- **现象**：Shadow scan 从 Individual 切回 All 时，旧长内容先停顿，随后整页换成短内容并跳到底部；分段胶囊动画和底部回落无法连续观察。
- **根因**：模式点击虽然只改变一个局部区域，却触发整页 `renderPage()`，销毁并重新 hydrate 所有开关、分段、选择器和时间标签；主线程被重绘占满，首帧被推后。
- **最终规则**：允许的两种模式在同一页面预渲染，切换只原位显示目标区域、把旧区域设为 `hidden` / `inert`，再交给共享 bottom-scroll guard 从旧底边平滑跟随。页面、无关卡片和分段控件必须保持同一 DOM；滚动跟随使用 `--wd-ease-content-settle`，不与快速起步的 content-grow 共用。
- **预防**：局部模式、筛选或显隐切换不得为了改变一段子内容而整页重建；专项同时断言内容切换、首帧不夹底、滚动单调和周围节点身份不变。

### Grid 门禁与二级导航泄漏

- **现象**：未输入安全码时二级导航仍可见；Continue 使用页面私有蓝色按钮；锁图标因替换后丢失 `.isw-icon` 基础类而空白。
- **最终规则**：门禁期间 `.isw-sub` 完全隐藏，gate 占满 `.isw-body`；解锁后才显示 `208px + 1fr` 和贯穿分割线。首次进入 Grid 使用 `Grid Code`，后续恢复上次二级页和滚动位置；普通主页面也分别恢复自己的滚动位置。二级列表顶部/左右 `18px`、行内 `12px`，最长标签单行，hover / selected 为半圆胶囊。Grid 子页卡片居中 `560px`，标题层与卡片外框同宽、文字内收 `24px`。档案行 hover 必须铺到卡片边缘但保持内容线，选择标记与 Running Mode 共用 `18px` 对号 / 空心圆。Protection 表头复用 Economic 样式，Setting / Trip time 与字段中心对齐；行高至少 `48px`、上下 `6px`，输入框最宽 `112px`，阶段符号列收紧、居中并左移 `6px`。开关变化不得绘制橙色偏差起始条。密码上方使用 19px 锁遮罩；Continue 使用共享蓝色主按钮并保持 `38px`。该行尾部箭头始终朝右，不旋转。
- **2026-11-20 补充**：Grid Connection 两个窗口卡必须统一 `48px / 6px` 行节奏、普通卡片标题主色字体和右对齐 `128px × 36px` 标准字段。偏差状态只保留计数与说明；任何开关、分段、数字或其他控件都不得绘制橙色行首竖条，不能只为 `.wd-switch` 写局部分支。
- **2026-11-20 共享选择器视觉分叉**：根因是 Economic 外观此前由页面 `.isw-eco-field.isw-eco-select` 双重类提供，组件 API 只有 `default / form / compact / table`，其他调用方只能复制类名或固定宽度，最终产生两套视觉。现在正式增加 `variant:"adaptive"`：组件负责自适应宽度、36px 高、18px 圆角、编辑表面、字体、18px 单选标记、关闭和焦点归还；页面只传业务选项、菜单宽度和回调，不得继续叠用旧 `.isw-eco-field.isw-eco-select`，也不得使用横向 chip / 分段控件。
- **2026-11-20 菜单右对齐重复公式**：Economic `•••` 菜单只传 `align:"end"` 时，右缘会与按钮齐平，与共享 Select 的“右缘外扩一个圆角”不一致。定位公式已抽成 `menuEndAlign(anchor,radius)`，Select 与普通菜单共同调用；以后遇到右对齐浮层不要复制布局宽高换算。
- **2026-11-20 输入命名与命中区**：只靠视觉行标题不能让辅助技术识别 `num()` / `mini()` 输入。所有数字字段必须在 hydrate 时生成“行 / 列 / 单位”上下文；共享 Select 的 `aria-label` 不能只写当前值。复制值、info、时间箭头和日志账户名可以用负 margin 扩大按钮命中盒而不改变视觉布局，不能为了视觉紧凑保留 16–18px 的实际点击区域。

### route-backed 弹窗退场被路由立即卸载

- **现象**：设置页点 X 后没有退场，因为路由先切换并移除了 modal。
- **最终规则**：X 先校验 dirty，未保存时开共享确认层；真正关闭后先播 `420ms` Depth Reveal，`onClose` 再切回 Devices。空白遮罩和 Escape 不关闭设置页。

### 输入错误态被浅色主题的 focus 规则覆盖

- **现象**：输入框正在输入并报错时，数值已经变红，但字段背景仍是中性灰、描边仍是灰色；浅色主题尤其明显。
- **根因**：数字字段的通用错误选择器优先级低于 `:root[data-theme="light"] .isw-number.wd-edit-field:focus-within`，主题焦点规则重新覆盖了 `border-color` 与 `background`。
- **最终规则**：错误态必须同时限定设置窗口和字段基础类，并在默认、hover、focus-within、正在输入四种状态保持红色描边与淡红底；浅色主题焦点规则不能覆盖错误主题。错误文字、数值和单位也共用同一 red token。
- **验收**：在浅色主题聚焦输入超范围值，断言 `border-color` 等于共享 danger token、背景等于错误填充、`aria-invalid=true`，且输入中与失焦后都保持红色。

### 错误提示占用既有留白，卡片看起来没有生长

- **现象**：Economic Schedule 百分比出错后提示已经出现，但行高和卡片高度几乎不变，提示贴住分隔线或挤到下一行。
- **根因**：结构化表格行本身有默认上下留白，错误提示加入后被自动放进原有高度，`getBoundingClientRect()` 前后没有足够变化，`280ms` content-grow 即使执行也表现为“不长”。
- **最终规则**：错误出现在基础行节奏之外必须产生额外高度。Economic 行使用独立上下缓冲，普通 `.isw-table-row` 错误态增加 `6px` 上下内距；提示使用 `2px` 紧凑间距并按实际输入框右缘对齐，而不是贴整行右缘。
- **验收**：Economic 百分比和 Point Table 各触发一次错误，断言错误前后行高、卡片高度均增长，提示与输入框的横向右缘误差不超过 `1px`，并同时检查 `280ms` 高度动画。

## 一、先确认语义，再动实现

### 1. 侧栏导航被误做成“新建标签”

- **现象**：点击侧栏 Plants / Service ticket，顶部多出一个标签，而不是当前标签切换内容。
- **根因**：把“页面导航”和“工作区标签管理”混成同一动作；只看到“可点击”就接了 `add`。
- **修复**：侧栏只更新当前标签的 `route`、标题、图标和内容。后续最终规则进一步收敛为：已有 Home 时 `Add` 只激活原 Home，没有 Home 时才创建临时 Home；Plants 列表行与自动建站 `?` 提示中的 `setup` 是详情新标签入口，不能反过来让侧栏创建标签。
- **预防**：先写清“点击后应该发生什么”，再选 API。侧栏默认是当前标签内导航，除非用户明确要求打开新标签。

### 2. 把用户的“连续关闭”误解成“固定滚动容器宽度”

- **现象**：用户要求在同一个 X 位置连续关闭多个标签，执行时却改了滚动容器宽度，没有解决指针落点。
- **根因**：没有按用户实际操作复现；用替代性的 UI 改动冒充交互修复。
- **修复**：压缩/溢出时冻结剩余标签的布局宽度与 `scrollLeft`，让后一个 X 移到原指针位置；移出标签条后恢复自适应。
- **预防**：先用真实鼠标坐标复现“关一个后，指针下是不是下一个 X”。验收看命中位置，不看“看起来稳定”。

### 3. 历史：多 Home 标签显示 Home 1 / Home 2

- **现象**：新增 Home 后标签出现编号，和设计稿及用户预期不一致。
- **根因**：把内部唯一 ID 直接当展示标题。
- **修复**：内部 ID 仅用于状态区分和测试，展示标题统一为 `Home`；其他页面同理使用语义名称。现行规则已进一步禁止产生第二个 Home：已有 Home 时再次点击 Add 只激活原 Home。
- **预防**：展示名与稳定标识分离。新增标签前检查标题是否来自 ID 拼接。

### 4. 默认 Plants 占位残留

- **现象**：用户要求只保留 Home，但首次打开仍出现 Plants 标签。
- **根因**：初始化代码仍主动 `add` 了示例标签；文档写了“默认 Home”，实现却没删初始化。
- **修复**：初始只创建 `home-1`。
- **预防**：默认数据改动后断言初始标签 ID 数组，而不是只检查界面上“有标签”。

### 4A. 简单修复被扩成过度设计

- **现象**：用户只要求修一个明确问题，执行时却扩展了无关视觉或功能；或没有按真实操作复现，用替代性改动冒充结果，最终返工。
- **根因**：开工前没有把操作路径、直接目标与验收点说清；把“顺手优化”当成需求，或只检查代码/静态截图。
- **修复**：收回未要求的扩展，只改导致问题的共享路径；按用户实际操作复现并验收。
- **预防**：先复述“点击哪里、期望发生什么、如何判定完成”；改动只覆盖该路径；完成后检查是否新增了未要求的功能、视觉或全局规则。

## 一 A、共享样式与页面定位

### 4B. 共享玻璃类覆盖了首页与顶栏的定位

- **现象**：1452px 下侧栏历史/后退/前进按钮跑到搜索左侧，四张状态卡逐行阶梯下坠；图表区被顶到错位。没有脚本报错。
- **根因**：共享材质用普通类选择器写 `.wd-glass{position:relative}`，优先级高于首页的 `.node{position:absolute}` 和按钮的绝对定位；玻璃挂载后把整组节点改成相对定位，内联 `left/top` 变成相对位移。
- **修复**：共享材质只保留零优先级默认值 `:where(.wd-glass){position:relative}`；页面节点、侧栏按钮和浮层继续拥有自己的定位。
- **预防**：共享组件新增 `position`、`display`、尺寸或 `transform` 默认值时，先用 `:where()` 降级，或在应用后量测宿主定位；回归检查 `getComputedStyle(...).position` 与同一行卡片 `y` 是否一致，不能只看截图是否“像恢复”。

### 4C. 同材质搜索框因图标素材分叉而显得颜色不对

- **现象**：全屏搜索框与首页内联框的玻璃数值相同，但全屏放大镜明显偏灰，看起来像材质或主题不一致。
- **根因**：两个字段各自拼 DOM，全屏沿用 `asset-4.svg` 的 `fill-opacity="0.3"`，首页则通过共享状态遮罩使用不透明路径；只比较 `border-radius` 和玻璃样式无法发现图标墨色差异。
- **修复**：全屏字段复用 `createSearchField()`，放大镜使用 `masks/asset-35.svg` 的不透明遮罩，只隐藏快捷键。
- **预防**：声称“复用同一材质”时同时比较字段结构、实际图标源与计算样式；图标先检查 SVG 是否带导出 alpha，再决定是否使用不透明状态遮罩，不通过改玻璃 tint 补偿。

### 4D. 浮层通用按钮样式穿透到嵌套共享控件

- **现象**：Company 条件浮窗的共享搜索框出现后，清除按钮被压成 `24 × 18px` 且向下偏移；共享搜索组件本身没有缺定位。
- **根因**：`.popover button` 为了 Chart options 等普通菜单按钮设置了块级宽度和 `9px 12px` 内距，同时命中浮层内嵌套的 `.wd-input-clear`，覆盖了共享清除按钮的 `18px` 方形与零内距。
- **修复**：通用菜单按钮样式限制为 `.popover > button`，只作用于浮层直接子按钮；共享搜索、日期、菜单等组件内部的真实按钮继续使用各自契约。
- **预防**：浮层容器不得用后代 `button` 选择器统一样式；新增嵌入控件时同时量控件中心线与字段中心线、实际宽高和 computed padding，不能只看组件源码。

### 4E. 不透明掩码生成只替换了 `.7`

- **现象**：筛选中的 Attention 计算色已经是 `#FF4245`，视觉上仍比文字暗，像叠了透明度。
- **根因**：图标生成器只把 `fill-opacity="0.7"` 改成 `1`，而 `asset-64.svg` 原稿使用 `.3`；CSS mask 继续按 30% alpha 取形，红色因此被削淡。
- **修复**：掩码生成器统一把任意 `fill-opacity` / `stroke-opacity` 改为 `1`，重新生成全部共享掩码。
- **预防**：不要只断言 `color`；同时读取掩码源中的 opacity，或直接检查最终图标像素。新增状态资源必须先确认原始透明度。

### 4F. 条件变化触发锚点移动，浮窗跟着漂移

- **现象**：从筛选条加号打开面板后，勾选一个条件会新增 chip，加号重排，主筛选面板也跟着移动。
- **根因**：共享浮窗默认实时跟随 anchor；筛选重绘后显式 `reposition()`，把新的加号位置重新应用到主面板。
- **修复**：共享 `registerPanel()` 新增可选 `pinPosition`；加号入口首次定位后固定视口位置，二级条件浮窗仍按类目行定位。
- **预防**：内容更新会改变锚点几何时，必须先判断“跟随锚点”还是“固定打开位置”；不能默认对所有重新布局都执行实时重测。

## 二、动画与布局

### 5. 新增/关闭标签生硬，关闭时瞬移

- **现象**：加号直接跳到新位置；关闭时标签先卡在最小宽度，再突然消失。
- **根因**：只动画视觉宽度，没有同时动画 flex 槽位；58px 最小宽度阻止关闭槽位收拢；间距没有一起退场。
- **修复**：同时动画 `flex-basis` 与 `width`，关闭时临时解除最小宽度，并让内边距、间距、透明度和位移一起过渡。
- **预防**：涉及布局槽位的动画要检查“节点宽度、flex 基准、间距、Add 位置”四者是否连续；不要只盯元素自身。

### 5A. 局部设置修改触发整页重绘与二次入场

- **现象**：切换 Inverter settings 的 `%Pn / kW` 后，右侧内容区整体淡入并跳动；后续还发现侧栏被整套重建。
- **根因**：所有控件回调都调用完整 navigation + page 重建，`.isw-page` 每次重新挂载时重播当时的 `160ms` 入场动画；虽然常驻 `scrollTop` 多数情况下未被浏览器夹回，但视觉上仍是一次全页刷新。该参数是历史中间态，当前页面切换以 2026-11-20 的同步 `260ms` 交叉淡变和局部刷新 no-op 为准。
- **修复**：普通状态修改只重绘当前页面并原地同步侧栏值，给新页面加 `.isw-page--instant` 禁止入场动画，重绘前后保存/恢复 `scrollTop` 和等效焦点；页面导航才播放入场。Grid profile 因会改变二级页集合，只额外刷新二级导航。
- **预防**：状态控件更新必须用真实操作断言“滚动位置、页面顶部、动画数量、侧栏节点身份、焦点”五项；不能只断言最终值正确。

### 6. 关闭标签时 Add 与邻居仍然瞬跳

- **现象**：新增动画正常，关闭仍有一次跳变。
- **根因**：关闭分支和新增分支使用的动画属性不对称；冻结布局或滚动夹紧在节点移除后触发重排。
- **修复**：关闭使用与新增一致的槽位属性；溢出时保留尾部占位，移除后恢复 `scrollLeft`；冻结宽度用 `offsetWidth`。
- **预防**：新增和关闭必须成对验收，逐帧或相邻帧记录 Add、邻居和指针位置；不能只看关闭瞬间的截图。

### 7. 压缩状态下连续关闭需要不断移动鼠标

- **现象**：关掉一个标签后，剩余标签立刻变宽，原本的 X 移走。
- **根因**：关闭后立即重新计算自适应宽度；溢出时滚动范围缩小又夹紧 `scrollLeft`。
- **修复**：指针在标签条内时冻结宽度和滚动位置，并在溢出时保留被关槽位；移出后一次性恢复。
- **预防**：把“同一坐标连续关闭”写成真实指针测试，至少连关两个；不要只用 DOM 点击模拟。

### 8. 页面缩放后“宽度冻结”反而让标签条抖动

- **现象**：浏览器缩放时，冻结的标签宽度和屏幕显示不一致。
- **根因**：用 `getBoundingClientRect().width`（受缩放影响）写 CSS 布局宽度。
- **修复**：布局宽度使用 `offsetWidth`；屏幕坐标与命中使用 `getBoundingClientRect()`。
- **预防**：区分“CSS 布局尺寸”和“屏幕渲染尺寸”，不要混用。

### 9. 关闭 X 的颜色变化没有过渡，hover 出现异常描边

- **现象**：X 背景/字形瞬间切换；hover 时出现非设计描边。
- **根因**：局部颜色直接赋值，没有走共享动效；按钮的默认 outline / focus 状态没有和设计状态分开。
- **修复**：X 的背景与字形都使用共享 hover 过渡（进入 `240ms` / 离开 `360ms`）；hover 只换底色与字形色，focus 使用明确的主题 focus 样式，不叠加异常 outline。
- **预防**：检查默认、hover、focus、选中四种状态；关闭按钮必须分别验证颜色过渡和描边。

### 10. 导航栏四周阴影被裁切

- **现象**：玻璃或导航外部阴影在容器边缘被切掉。
- **根因**：外层 `overflow:hidden` / `clip-path` 裁掉了绘制区域，或阴影被父容器尺寸限制。
- **修复**：放开外层裁切，仅对需要滚动的内容使用局部裁切，并保留绘制余量。
- **预防**：任何涉及玻璃、阴影、浮层的改动都要看边缘像素；不要用 `overflow:hidden` 做圆角或布局捷径。

### 10A. 从其他页面切回 Home 后使用隐藏时的测量结果

- **现象**：直接打开 Plants 再进入 Home，快捷入口、状态卡与统计区偶发重叠；刷新后恢复。
- **根因**：Home 以 `hidden` 状态完成首次绝对坐标测量，隐藏节点高度为 `0`；路由切回时只取消隐藏，没有重新运行首页布局，页面一直沿用启动时的零高度结果。
- **修复**：路由层在 Home 重新可见后、下一次绘制前统一调用首页布局重新测量；连续快速切换时由最后一帧取消并重跑，不在各页面入口各写一份。
- **预防**：任何带缓存几何或绝对坐标的页面，从 `hidden` 恢复后都要按真实可见尺寸重算。回归必须覆盖“直接深链进入其他页面 → 返回目标页面”，并与目标页面直接刷新的坐标一致；不能只测先打开 Home 再切出的常见路径。

### 10B. 原生滚动条无法满足可动画的视觉滑块

- **现象**：本机 Chrome 显示宽、方角、常驻的系统滚动条，并额外出现底部横向条；Playwright 截图却看不到，或只显示 overlay 样式。
- **根因**：Chromium 对 `::-webkit-scrollbar` 伪元素支持基础尺寸和颜色，却不稳定支持 hover 宽度与颜色 transition；不同系统的原生轨道宽度还会制造首帧横向溢出。
- **修复**：隐藏原生滚动条视觉但保留表体滚动，使用独立 DOM 滑块同步滚动位置并支持拖动；track 固定宽度、thumb `6 → 8px` 在内部展开，因此过渡不触发表格重排。双向回弹由 DOM 空白面和 WAAPI 控制，使用主题背景、`4px` 粘滞区、`16px` 最大可见范围、目标值缓动跟随和共享 `640ms` spring 时长，避免白闪、瞬跳与大位移。
- **预防**：需要动画、可拖动或跨系统一致的滚动条不能只写原生伪元素；验收必须有头 Chrome/Edge，检查 hover 中间宽度与颜色、拖动、宽屏无横向条、顶部回弹，以及减少动态效果路径。

### 11. 标签切换内容时文字/图标硬切

- **现象**：侧栏切换 route，标题和图标瞬间替换。
- **根因**：只更新 DOM 文本，没有旧内容退场与新内容入场。
- **修复**：旧内容 110ms 渐出，提交新内容后 220ms 渐入；快速连续切换用 token 丢弃过期动画。
- **预防**：内容替换要考虑竞态；动画未完成时的新操作必须能覆盖旧操作，不能等旧动画结束才响应。

### 12. 动效参数散落在组件里

- **现象**：同类 hover、标签、关闭按钮时长不一致；改一处后另一处仍旧生硬。
- **根因**：在局部 CSS / JS 写死毫秒和曲线，没有走共享 motion 入口。
- **修复**：CSS 继承 `motion.css`；JS 使用 `motionDuration()` / `motionEasing()`。
- **预防**：禁止 `transition: all` 和局部硬编码节奏；新增动效先找共享 token。

## 三、图标与视觉状态

### 13. 灰色中性图标高亮后仍不是白色

- **现象**：CSS 计算色已经是白色，但截图仍是浅灰。
- **根因**：原始 SVG 自带 `fill-opacity="0.7"`，作为遮罩时把白色削成半透明灰。
- **修复**：中性素材使用 `home-assets/masks/` 下同几何的不透明副本；彩色素材继续保留原色层。
- **预防**：同时检查 computed color、SVG 原始属性、遮罩源和截图像素；不能只改颜色变量就判定完成。

### 14. Device tool 箭头与文字视觉中心不齐

- **现象**：箭头先下沉，调整后又偏上。
- **根因**：用局部 padding 反复猜，没有按图标盒和文字实际视觉中心对齐；缺少改后截图比较。
- **修复**：统一图标盒尺寸，按实际视觉中心校正，并检查展开/收起状态。
- **预防**：对齐问题先量图标盒与文字盒，再改位移；每次改完立即截图对比上下留白。

### 15. 连续圆角被误认为“统一圆角数值”

- **现象**：为做 Squircle 差点改 `border-radius` 或加大半径补视觉。
- **根因**：把“曲率平滑”与“半径大小”混为一谈。
- **修复**：保留所有原始半径，只通过共享连续曲线改变曲率；圆形和胶囊保持原形。
- **预防**：任何圆角任务先记录原半径；验收同时看 `border-radius` 与真实轮廓，禁止用半径补偿曲线。

## 三A、共享反馈与复合交互

### 21. 按钮“看得见放大”被参数细节掩盖

- **现象**：代码里已经有 hover/按下缩放，但用户快速点击正圆小图标时觉得没有变化。
- **根因**：按下差值太小，且起步曲线过长；验收只看了慢速长按或只断言了矩阵数值，没有模拟快速点击。
- **修复**：普通玻璃 `1.025 / 1.065`，正圆 `1.07 / 1.18`；按下 `110ms` 起步、松开 `420ms` 回落，并确认 36px 圆钮快速点击也能看见。
- **预防**：每次调按压反馈同时检查“差值、起步时长、物理中心锚点、布局盒不变”，并用真实指针快速点击验收；不要用代码通过代替肉眼可辨。

### 22. 复合卡片整体放大，内部控件反而被淹没

- **现象**：日期弹窗里点日期框、Apply 或空白处，整张大卡片也放大，看起来吵闹。
- **根因**：只按“玻璃宿主”统一加缩放，没有区分复合容器和可独立交互的子控件；事件冒泡让外层也被激活。
- **修复**：`.wd-glass-chrome` 整组与 `.wd-glass--surface` 弹窗固定为 `1`，内部日期框、月份钮、Apply 继续按自身状态响应；语义写在共享材质，不逐页禁用。
- **预防**：新浮层先判断“它本身是不是一个可点击单位”。复杂内容容器不整体缩放，验收时点击内部多个位置，确认只有对应控件反馈。

### 23. 交互流程改版后测试仍按旧假设断言

- **现象**：日期选择迁移为语义面板后，预设一点击就断言主周期标签，测试失败或迫使实现错误地提前提交。
- **根因**：测试沿用了旧入口/旧流程，没有同步“草稿”和“Apply 提交”的边界。
- **修复**：点击预设只更新草稿，点击 `Apply` 后再断言主周期标签；旧 `Custom date range…` 入口不再作为测试锚点。
- **预防**：组件迁移时同时更新运行代码、测试和文档中的交互语义；先确认提交点，再写断言。

### 24. 结果行可见，但选择逻辑查询了空容器

- **现象**：搜索底部有 `Navigate` / `Open` 提示，结果行也能正常显示，但按钮和方向键没有可见反应。
- **根因**：结果行实际挂在滚动 `body` 的分组里，选中逻辑却从只含 live region 的 `list` 查询 `[role="option"]`；查询结果恒为空，`setActive()` 每次提前返回。旧测试只断言提示文案存在，没有点按钮验证状态变化。
- **修复**：改为从承载结果行的 `body` 查询，恢复首位选中、方向键、hover、Navigate 与 Open；提示改用真实 `<button>`，用 `pointerdown` 阻止指针抢焦点，保留键盘可访问性。
- **预防**：列表类交互先确认 DOM 实际父容器，再写查询；验收必须断言 `aria-selected` 或 `is-active` 真的发生移动，并实际点击 Open / Close，不能只检查标签和布局存在。

## 四、测试与文档

### 16. 宽度从 120px 放宽到 180px 后，旧溢出测试不再触发

- **现象**：测试仍固定新增 8 个标签，结果没有进入溢出状态，连续关闭断言失真。
- **根因**：测试依赖固定数量假设，而不是实际可用宽度。
- **修复**：持续增加标签直到 `is-overflowing`，再做溢出用例。
- **预防**：响应式/容量测试用状态条件收敛，不写死“几个标签一定溢出”。

### 17A. 新标签入场把占满状态的 Add 按钮带走

- **现象**：标签条已占满时点击 Add，加号先向左跳一段再回到右侧，新标签同时展开。
- **根因**：标签列表按内容宽度收缩；新标签从 0 开始时列表变短，Add 被一起推向左，随后列表增长又把加号带回。
- **修复**：占满时让标签列表填满剩余宽度（`is-slot-filled`），Add 固定在右端；未占满时保持内容增长。
- **预防**：凡是“固定按钮 + 可展开邻居”的布局，验收要逐帧读按钮横坐标，不能只看结束状态或静态 flex 值；同时检查未占满、占满、溢出滚动和减少动态效果四种状态。

### 17. 文档被错误写入方式截断成 “utf8”

- **现象**：归档时多个 Markdown 只剩占位文本。
- **根因**：调用 `writeFileSync(path, 'utf8')`，把编码字符串当成了文件内容。
- **修复**：显式写入完整内容并恢复文档；存档前检查文件大小和关键标题。
- **预防**：所有文档写入必须传入真实内容；写后验证大小、首尾标题和链接，不能只看命令成功。

### 18. 共享改动只验一个主题或一个状态

- **现象**：深色通过，浅色或 focus 状态出问题；或者默认正常，hover 出现描边。
- **根因**：验收范围按“当前截图”而不是“全部状态”。
- **修复**：按默认、hover、focus、选中、禁用/加载（适用时）及深浅主题逐项检查。
- **预防**：共享组件改动固定跑状态矩阵；减少动态效果单独验证。

### 19. 语义组件迁移后测试仍点击旧文案

- **现象**：周期选择器已迁移为日期面板，测试仍查找旧的 `Custom date range…`，导致专项失败。
- **根因**：只更新了运行组件，没有同步测试中的语义入口和断言。
- **修复**：测试改为点击当前 `Custom range` 预设，并直接断言 `Custom range` 与面板内的起止日期。
- **预防**：组件迁移、重命名或删除旧入口时，同时搜索测试和文档中的旧文案；完成标准按当前可见语义核对。

### 20. 主题切换后立即取色，读到过渡中的颜色

- **现象**：点击主题按钮后马上断言文字或图标颜色，偶发读到上一主题或过渡中间值。
- **根因**：620ms 整页交叉淡变尚未结束；把动画过程中的 computed style 当成最终状态。
- **修复**：等待共享主题过渡稳定后再断言，并区分普通 DOM 焦点与 `:focus-visible`。
- **预防**：主题、玻璃和 hover 的颜色验收先等共享时长结束；同时检查深色、浅色、鼠标焦点和键盘焦点。

### 21. 绝对定位玻璃材质以错误的祖先为包含块

- **现象**：全屏搜索框视觉上只有 56px 高，但玻璃底板向下延伸，并在点击时出现整块方形/连体轮廓。
- **根因**：`.wd-glass-material` 绝对定位并依赖 `inset:0` 贴合宿主；宿主未建立定位包含块时，浏览器按最近的定位祖先 `.wd-search-stage` 计算，高度从 56px 变成整列高度。
- **修复**：把 `.wd-glass` 自身的 `position` 设为 `relative`，让材质层始终锚定宿主；结果面板保持独立间距和自身阴影。
- **预防**：任何绝对定位的材质、遮罩、描边或高光层都必须确认宿主建立了定位包含块。验收同时量宿主与各玻璃层的 `getBoundingClientRect()`，不能只看视觉截图的搜索框轮廓。

### 22. 共享快捷键键帽沿用导出的单字形列宽

- **现象**：首页内联搜索的 `Ctrl K` 右侧几乎贴住搜索框，侧栏与结果区看起来又偏白或偏暗。
- **根因**：Figma 导出的 `right content` 只有 35px，原本是单个 mac 字形的槽位；替换为共享键帽后实际宽度约 52px，旧列宽与绝对子节点的收缩计算彼此叠加，键帽向右溢出。字体和颜色也残留了组件级旁路样式。
- **修复**：三处统一由 `createShortcutKeycaps()` 生成，颜色、背景和 `Footnote/Regular` 由共享 CSS 决定；内联宿主以搜索框右缘内缩 20px 为锚点、`width:max-content` 向左生长，内层导出组改为参与测量的相对定位。
- **预防**：替换导出图形组时先测真实组件宽度，再确认锚点是左缘还是右缘；绝对定位容器不能用 `width:auto` 或被子项的 35px 旧列宽反向限制。快捷键类元素不得从 Figma 文本节点复制，也不得各页面单独补样式。

### 23. 图标 hover 瞬间跳变，时长改了也没用

- **现象**：共享 token 已经写成较长时长，侧栏图标与 `Add tab` 仍是硬切，并短暂出现黑灰中间态。
- **根因**：`.target-icon-neutral::before` / `::after` 被写进了 `:where(...)` 的参数列表。CSS 规范不允许伪元素出现在 `:is()` / `:where()` 中，整条声明被解析器丢弃，伪元素退回浏览器默认 `transition: 0s`。同时 `Add tab` 还叠加了 `filter: brightness(1.3)` 的局部 hover，与遮罩交叉淡化叠加。
- **修复**：改成 `:where(.target-icon-neutral)::after` 这种宿主在 `where` 内、伪元素在外的合法写法；移除局部 `brightness` 提亮，颜色状态统一由共享遮罩与 token 表达。减少动态效果的 `:where(*, *::before, *::after)` 同样被丢弃，一并修正。
- **预防**：写伪元素过渡时先看 computed `transitionDuration`，不要只看源码；全站扫描 `:where()` / `:is()` 参数里是否含 `::`；图标遮罩过渡用真实 hover 中间帧验证，不只看最终色。

### 24. 搜索退场时背景模糊比内容先消失

- **现象**：全屏搜索关闭时，结果卡和搜索框还在往下走，背景已经变清晰，页面像先弹了一下再收尾。
- **根因**：遮罩和内容共用同一个短退场长度，模糊还没退完内容已经走光；更隐蔽的一层是弹窗根节点上的占位 `opacity` 动画，它让整个弹窗进入独立合成层，层内 `backdrop-filter` 采样不到页面，遮罩在第一帧就失效。即使只给遮罩动画底色、不降 `opacity`，底色保持 29% 到最后再整体卸载，也会在末帧突然清晰。
- **修复**：遮罩使用独立的 `--wd-motion-search-veil-delay` + `--wd-motion-search-veil-out`，前 `36%` 保持满模糊，等结果面与搜索框都离开后再收；用 `@property` 注册模糊长度并和 `background-color` 在同一 keyframe 里按 `75% / 46% / 18%` 的比例分段降到 0，尾帧已透明再卸载。两段插值即使总时长够长，模糊也会在前三分之一掉光，因此必须保留可感知的中间关键帧。全屏搜索节点监听遮罩退场动画结束（不再只靠固定 `setTimeout`）后移除。当前退场参数为玻璃 `180ms`、退场错落 `40ms`、遮罩 `70ms + 490ms`，不得与进场 `980ms / 90ms` 共用 stagger；测试必须先完成退场采样，再单独打开搜索断言进场，避免测试自身提前卸载遮罩。
- **预防**：涉及全屏模糊层时，先画真实时间轴，确认内容退完那一刻模糊仍是满值、末帧模糊与底色已归零；退场验收要采样 computed `backdropFilter` 和 `backgroundColor`，不能只看截图观感。禁止对遮罩或任何祖先节点动画 `opacity`/`filter`，也不要把底色拆到伪层——这些都会破坏 `backdrop-filter` 采样。

### 25. 搜索专用变量在同一选择器里自引用

- **现象**：给全屏搜索卡片设置 `--wd-glass-drop: var(--wd-search-drop)` 后，投影完全消失或退回旧值。
- **根因**：基础规则与覆盖规则写在同一元素，变量解析成 `--wd-glass-drop: var(--wd-search-drop)` 后又间接引用自身，形成循环；另外浅色玻璃的表面分支优先级高于普通搜索规则，只把值写在共享基础层会被覆盖。
- **修复**：只在 `.wd-search-panel--fullscreen > .wd-glass-material` 的基础规则映射 `drop-y/blur`；浅色投影、外沿和接触阴影放到 `:root[data-theme="light"] .wd-search-panel--fullscreen > .wd-glass-material` 这一更高优先级分支，并分字段覆盖，避免同名变量自引用。
- **预防**：CSS 自定义属性覆盖前检查变量链是否回到自身；浅色特例先比较选择器优先级与层叠顺序，再看 computed `boxShadow`。验收同时检查浅色与深色实际计算值，不能只看源码里有声明。

### 26. 缩短搜索退场时误改了已经认可的进场

- **现象**：用户只要求退场快一点，删减搜索时长时把 `--wd-motion-search-stagger` 一起改小，导致原本已认可的 980ms 进场错落也被改变。
- **根因**：进场与退场共用了同一个 stagger token，代码看起来只改一个值，实际跨越了两条时间轴；测试也只断言退出顺序，没有锁定进场时长。
- **修复**：新增 `--wd-motion-search-out-stagger: 40ms`，退场只读取这一项；进场继续使用 `90ms`。玻璃退出与遮罩退尾分别独立缩短，并用 computed animation timing 同时断言进场和退场。
- **预防**：调整进场或退场的节奏前先列出所有读取该 token 的规则；只要两种方向存在不同的设计意图，就拆成方向专用 token。验收必须覆盖未要求改变的另一条时间轴，不能只测被改的方向。

### 27. 历史浮窗图标被“统一成中性灰”，覆盖了侧栏原色

- **现象**：用户指出浅色主题历史浮窗里 Home 变白、Plants 不再是黄色。修改后虽然 Home 恢复正常，但实现里仍靠 `route === "home" ? "mono" : "color"` 这类特判拼色调，属于把同一份图标规则复制了第二遍。
- **根因**：`menu-row` 原始实现会按文件名把中性图标强制转成 `mono`，历史浮窗又统一传 `mono`，两层归一化叠加后把彩色路由图标压平；修复时只针对单条路由打补丁，没有回到“复用侧栏同路由图标”这一语义。
- **修复**：`history-popover.js` 打开时直接 `cloneNode` 侧栏同路由的 `.target-icon-art`，`menu-popover.js` 接受现成图标节点并停止按文件名改 tone；`prepareIconMasks()` 从 `control-states.js` 导出，供晚创建的浮窗在挂载前执行，且跳过已是 `data:` 的 mask。
- **预防**：历史浮窗、搜索结果、最近访问这类“同路由同图标”的位置，一律从 `app-shell` 的导航节点复用，禁止另写文件→tone 映射表或按路由名判断颜色。改动后必须逐路由对比 tone class、图片 `src`、`--icon-mask` 与侧栏完全一致，并在浅色和深色下各看一次默认与 hover，而不是只确认“有个灰色图标”。

### 28. 浮窗只在打开时量一次锚点，滚动后留在原地

- **现象**：日期选择器和 `Chart options` 打开后滚动工作区，浮窗不跟随触发按钮，仍停在原来的视口坐标；页面缩放下也可能错位。
- **根因**：打开时把 `getBoundingClientRect()` 的结果用于一次性 `left/top`，后续没有任何重算。只在窗口 `scroll` 上监听也接不住嵌套工作区的滚动，因为滚动事件不会从内部滚动容器冒泡到文档。
- **修复**：共享 `popover.js` 维护已打开面板集合，`placePanel()` 每次都用实时包围盒与 `offsetWidth/offsetHeight` 重算，统一处理 8px 间距、12px 视口边距和上下翻转；在 document 捕获阶段监听 `scroll`，并监听 `resize`、`visualViewport` 变化，用 `requestAnimationFrame` 合并更新。内联搜索结果与工作区标签 tooltip 走同一契约，触发元素一半以上离开视口即关闭，避免浮窗贴边“悬空”。
- **预防**：禁止缓存锚点坐标，也不能只在打开时算一次；所有锚定浮层必须复用共享实时定位，滚动监听写在 document 捕获阶段。新增浮层只接入 `registerPanel()` 或同一 `position()` 契约，不另写滚动关闭或固定坐标。验收必须在真实滚动容器里滚动后量浮窗与触发的相邻关系和边对齐，再检查滚出视口会关闭。

### 29. 主题切换把元素级颜色过渡冻结进新快照

- **现象**：当前活动页不是 Home 时，切换深浅主题，侧栏 Home 的 mono 图标先闪一下旧主题的亮色，再慢慢变成目标灰。选中状态下几乎看不出来。
- **根因**：`theme-controller.js` 用 `startViewTransition()` 生成新主题快照，但元素上仍有 `240ms / 360ms` 的 `color`、`background-color` 过渡（mono 图标是 `background: currentColor` + mask）。快照拍到的是过渡中途的颜色，于是旧墨色被冻结进整段 `620ms` 交叉淡入里。
- **修复**：新快照生成期间给 `<html>` 挂临时 `data-theme-snapshot`，`theme-transition.css` 在该窗口内把过渡时长和延迟压到 `0s`（不限颜色属性，覆盖 mask 背景、伪元素和 SVG 滤镜）；`transition.ready` 之后立即移除，恢复原有 `240 / 360ms`。
- **预防**：涉及 View Transition 的整页主题切换时，先确认参与快照的元素在快照帧里是终态；颜色、背景、遮罩和伪元素都不能带残余过渡。验收时让目标元素处于未选中、未 hover 状态，再逐个方向切换并暂停在中间帧读取 computed 颜色，不能只看切换结束后的最终值。

### 30. 只在内存里切换页面，刷新就回首页

- **现象**：侧栏切到 Plants 或详情后看起来正常，但地址栏仍是 `/home`；刷新、复制链接或浏览器后退全部回到首页。
- **根因**：路由只更新了标签和 DOM，没有把 `{route, params}` 写入浏览器地址栏；服务端也没有为 `/plants/:id` 返回 SPA 外壳。只补 `pushState` 还不够，直接打开多级路径时相对脚本和素材会按 `/plants/` 解析而 404。
- **修复**：`routes.js` 统一路径与参数互转，`workspace.js` 同步地址栏；`server.js` 与构建后的 `_redirects` 为页面路径返回 SPA 外壳；HTML 加 `<base href="/">`；`verify-routing` 覆盖刷新、复制链接、标签切换和前进/后退。
- **预防**：新增路由时同时验证“直接打开该 URL”和“在该 URL 刷新”，不能只点导航看视图。不要在页面里直接拼 URL 或写 `pushState`；深链接回退不能用会吞掉 `/src/*` 的全站代理。`/home.html` 与 `/home` 的自动重定向不得互相指回。

### 31. 标签拖拽换位一次后停止

- **现象**：首轮拖拽只能把标签移动一位，继续拖动时指针已离开被拖节点，邻居不再换位。
- **根因**：实时重排使用 `insertBefore` 移动了正在 `setPointerCapture` 的源节点；节点从一个兄弟位置移到另一个位置时，Chromium 会隐式释放 pointer capture，随后 `lostpointercapture` 被当成拖拽结束。
- **修复**：每次 DOM 换位后重新捕获同一个 pointerId；`lostpointercapture` 若仍在拖拽中则优先重绑，只有无法恢复时才走取消流程。回归用真实指针连续跨过两个邻居拖到末尾，再反向拖回首位。
- **预防**：拖动中的节点如果会被移动、重挂载或替换，必须验证 pointer capture 生命周期。不能只测单次换位；至少覆盖向前、向后、跨多个标签、释放后不误触 click。

### 32. 最近访问只保存路由，详情层级和跨标签记录丢失

- **现象**：进入某个电站后，`Recently visited` 和左侧历史浮窗仍只显示 `Plants`；`Plants` 列表与不同电站详情被当成同一条记录，其他标签打开的页面也无法区分。
- **根因**：访问归档只保存 `route`，没有保存 `params`；去重和显示都按父级路由处理。视觉层又把标题当成单一字符串，无法分别设置父级、分隔符和末级名称。
- **修复**：条目升级为 `{route, params}`，`/plants/:id` 通过稳定电站 ID 生成独立记录；所有标签共用一个访问归档，页面导航统一在位置渲染时写入。首页和浮窗共用 `history-path.js`，父级与分隔符使用 Labels/Secondary，末级使用 Labels/Primary。
- **预防**：最近访问、搜索结果和标签快照只要包含参数，就必须比较完整 location，不能只比较 route。两处以上展示同一历史时必须复用同一描述器和面包屑组件；回归至少覆盖多标签切换、列表→详情→另一标签→返回首页后的完整路径与跳转参数。

### 33. 浮层另造原生滚动条，视觉与列表不一致

- **现象**：Plants 表格使用 6px / hover 8px 的共享滑块，Company 筛选浮窗却出现系统宽度的原生滚动条，圆角、颜色和拖动行为都不一致。
- **根因**：筛选实现单独引入 `.wd-scrollbar` 和 `::-webkit-scrollbar`，把“可滚动”误当成“可使用另一套滚动条视觉”。
- **修复**：删除独立样式，浮层改调用共享滚动反馈；Company 传入列表内容节点启用默认弹性，标题和搜索框保持固定，几何内距由页面提供。
- **预防**：可见滚动条只能使用共享组件。需要回弹的滚动区同时提供 `host`、`viewport` 与 `content`；无需回弹的固定区域才显式传 `elastic:false`。玻璃浮层中的回弹空隙必须透明并透出母材质，不能沿用普通数据表的 `--wd-bg-tertiary` 实底。树控件优先用同尺寸的展开按钮与复选框压缩无意义槽位；长名称仍换行时，再按实际文本宽度调整浮层宽度，不靠继续压缩控件间距。共享列表容器上的 Company 专用几何必须用状态类限定，并回归其他二级浮窗，避免一次局部调宽把 Device 等选项整体带到边缘。选中内容与轨道之间必须实测留白，不能只比较 CSS 类名；也不能新建原生伪元素、页面私有滑块或按页面复制 6/8px 参数。

### 34. 背景淡出过程中圆角先消失

- **现象**：Plants 行失焦后，原本的圆角高亮在颜色尚未完全消失时短暂变成直角块。
- **根因**：背景色参与共享离场过渡，但首末单元格的 `10px` 圆角只写在 hover / focus 状态里；状态撤销后背景仍在淡出，圆角却已消失。
- **修复**：把首末圆角移到 `.plants-cell:first-child` / `:last-child` 的默认样式，激活状态只改变背景色。
- **预防**：任何在背景离场时会短暂保留的圆角表面，轮廓必须常驻；回归应在过渡中间帧同时检查背景尚未透明、四角半径仍然存在。

### 35. SPA 路由重写到 index.html 触发部署循环

- **现象**：Cloudflare 构建命令成功，但创建 Worker 版本时返回 `_redirects` 无限循环。
- **根因**：新版 Workers 会识别 `/index.html` 的 HTML 后缀归一化；业务路径以 `200` 重写到该目标后，可能再次进入同一规则。
- **修复**：使用 `wrangler.jsonc` 的 `assets.not_found_handling: "single-page-application"` 处理深链接；`_redirects` 只保留首页规范跳转。
- **预防**：SPA 深链接由静态资源平台的 fallback 能力负责，不能自造 catch-all 重写到 HTML 文件；`verify-build-config` 检查配置与生成产物。

### 36. 历史路径按固定字符数截断，留下大段空白

- **现象**：历史浮窗和首页最近访问明明还有横向空间，长工单标题仍被提前省略成 `…/Request: export m…ault histor…`。
- **根因**：共享路径组件先按 `leafLimit` / `totalLimit` 字符数压缩，再交给 CSS 排版；字符数与实际字体宽度无关，容器变宽也不会继续显示。
- **修复**：移除固定字符预算，按实际字体和容器宽度测量；完整路径优先，必须截断时先保留紧邻末级的父路径并缩短单页标题，父级加最小可读末级仍放不下才丢弃更早层级。分隔符改为独立 span 的左右 `4px` 内距，避免 flex 吞掉 `/` 两侧空白。通过 `ResizeObserver` 在容器或字体尺寸变化后重算。
- **预防**：路径、标签、面包屑等单行自适内容不能用字符数代替像素宽度；不能依赖文本节点首尾空白制造间距。回归必须用长标题同时检查首页摘要与浮窗不溢出、父级可见、完整叶子在能放下时不被省略、`/` 两侧有稳定间距，并确认没有可利用的大段尾部空白。

### 37. 滚动回弹沿用默认实底，出现白色横条

- **现象**：Service Ticket 和 Plants 等列表在浅色模式下拉动时，内容与工具栏之间出现通栏白色区域，和右侧母面板不连续。
- **根因**：共享滚动反馈默认用 `Backgrounds/Tertiary` 填充上下回弹面；多数列表本身透明并依赖外层 `wd-main-panel`，因此这个不合适的默认值被显性暴露，逐页补透明又容易漏改。
- **修复**：把共享 `wd-scroll-feedback__pull` 的默认背景改为 `transparent`，所有列表和浮层直接继承透明；需要实底的特殊场景再通过 `--wd-scroll-pull-surface` 显式覆盖。
- **预防**：通用滚动组件先选适合多数宿主的安全默认值，不能把某个独立表面的视觉前提设成全局默认。回归至少检查 Plants、Service Ticket 与浮层滚动列表的顶部和底部，不能只修用户当页或只看静态初始位置。

### 38. 浅色卡片的白色光效被主题分支反转成黑点

- **现象**：Service Ticket 小卡片在浅色主题 hover 时出现深灰点阵和黑色跟随光影，与要求的白色光效相反。
- **根因**：PixelCard 为了让浅色背景上的点“可见”，在浅色主题硬编码了深灰 palette 和灰色 glow；FlipCard glare 又直接使用浅色主题的黑色主文字色。两层都把光效语义错误地当成普通文字对比度处理。
- **修复**：PixelCard 改为按主题接收独立 palette：深色点阵保持白色，浅色点阵使用共享深色 ink；FlipCard 在浅色主题仍使用白色径向渐变与 `screen` 混合，编号胶囊扫光也保持白色。
- **预防**：光效、辉光和扫光使用独立的亮度语义，不能复用正文主色或按主题反转。回归读取 canvas 非透明像素的平均 RGB，并检查 glare 的渐变颜色与混合模式；默认和离开后仍需完全清理。

### 39. 状态徽标只按品牌色选底，忽略白字对比度

- **现象**：Service Ticket 的 `POSTER` 使用亮黄色 Accent 配白字，浅色尤其是深色主题下辨识度不足。
- **根因**：把装饰性 Accent 直接当成文字徽标背景，只验证颜色来源，没有计算前景与背景的实际对比度。
- **修复**：`POSTER` 改为共享 Brown 64% + Black 36% 的深琥珀底，继续使用白字；`YOU` 保持蓝色实底白字。徽标尺寸和排版不变。
- **预防**：小字号实底徽标必须按 WCAG 正文阈值验证对比度，至少 `4.5:1`；品牌色亮度不足时用已定义中性色加深，不能靠描边或阴影补救。

### 40. 页面级文字可读性覆盖污染共享搜索控件

- **现象**：Service Ticket 搜索框明明直接使用 `createSearchField()`，图标和占位文字却比 Plants / Quick search 更重。
- **根因**：浅色可读性 token 被设在 `.service-view` 根节点，工具栏内的共享搜索也继承了加深后的 `Labels/Secondary`。
- **修复**：把可读性覆盖收窄到 `.service-board`、`.service-empty`、`.service-detail-content` 等内容容器；页头、工具栏和共享搜索控件继续使用全局 label token。
- **预防**：页面级 token 覆盖必须放在最小内容宿主上，不得放在包住共享控件的页面根节点；搜索框回归同时比较图标、占位文字和侧栏 Quick search。

### 41. 搜索阴影“被裁切”其实是后续表面覆盖

- **现象**：工具栏搜索框底部出现一条浅边，看起来像玻璃阴影被 `overflow` 截断。
- **根因**：搜索玻璃本身没有裁剪，后续固定表头 / 条件条先绘制背景，覆盖了向外延伸的投影。
- **修复**：Plants 搜索字段建立高于表头的局部绘制层，让真实投影覆盖下方表面。
- **预防**：阴影接缝先检查元素、祖先 `overflow` 与后续兄弟层叠，不能直接继续减淡投影；验收截图需同时覆盖有筛选条和无筛选条两种状态。

### 42. 页头文字动作被错误套成标准玻璃按钮

- **现象**：`New plant` / `New ticket` 过高、玻璃感过强，与参考中的轻量页头动作不一致。
- **根因**：页头文字动作直接复用了 36px 标准玻璃按钮，没有区分页头动作与表单 / 工具栏动作。
- **修复**：新增共享 `createPageHeaderAction()` / `.wd-page-action`，28px 高、默认透明，hover / focus 才出现浅灰胶囊；标准 36px 玻璃按钮保持原用途。
- **预防**：先判断动作所属层级，再用现有变体；同类页头动作只扩展现有共享 API，不逐页另写尺寸与材质。

### 43. 相对时间规则散落在页面内

- **现象**：Plants 与 Service Ticket 对分钟、小时、天和绝对时间的截断规则不同，Properties 的 Created 又始终显示绝对时间。
- **根因**：每页各自维护 `relativeTime` / `absoluteTime`，阈值与舍入方式逐步漂移。
- **修复**：新增共享 `foundations/time.js`，固定 7 天相对窗口与统一绝对时间格式；页面只传时间值。
- **预防**：新增时间展示先调用共享格式化函数，并用固定 `now` 覆盖秒、分、时、天和 7 天边界；不得复制阈值或单复数逻辑。

### 44. 浅色卡片的白色点阵始终不够清楚

- **现象**：Service Ticket 卡片在浅色主题 hover 时，顶部仍能隐约看到白色像素，但远离指针的卡片底部几乎完全消失；深色主题正常。
- **根因**：白色点阵在 `#EDEDED` 表面上的最大亮度差很小，当前远端 alpha 只有约 `73/255`，同时画布按到卡片边缘的距离继续淡出，底部再乘以 `0.65`，视觉上等于没有效果。只看是否存在白色的断言无法发现这个对比度问题。
- **修复**：PixelCard 增加按主题选择的 palette。Service Ticket 深色继续使用白色点阵，浅色改为共享 `Labels/Secondary` 的 `rgb(60,60,60)` 深色 ink；最终用户明确允许浅色使用深色点。点间距、尺寸、边缘衰减、展开与清理保持原值。回归同时读取画布颜色及下半区覆盖。
- **预防**：光效颜色必须按实际表面对比验证；白色在浅色表面上即使提高 alpha 也很容易只剩极低亮度差。不能只断言“存在非透明像素”，也不能让主题切换后的颜色读取缓存失效。

### 45. 深色 Plants 筛选条左侧融入渐变面板

- **现象**：深色模式有筛选条件时，筛选条右侧能看出边界，左侧却与工作区背景融为一体；固定表头还形成一块独立的实色矩形。
- **根因**：两者都使用普通 `Backgrounds/Tertiary` 的 `#2C2C2E`，恰好等于工作区斜向渐变的左端；表头再用同一实色覆盖滚动区，就会在任何位置形成固定矩形。
- **修复**：筛选条改用 `Backgrounds/Tertiary Elevated` 的 `#3A3A3C`。表头与数据滚动区拆成两个同步列宽的表，深色表头位于滚动区外并透明显示父面板，停止使用背景模糊；浅色仍保持纯白条带和主面板同色表头。
- **预防**：叠在渐变母面板上的固定表面不能假设单一顶部色值能代表整条背景；用 elevated 语义或透明隔离方案保证整宽可见。修改表头时必须同时滚动验证：既不能出现额外色带，也不能让数据行文字透到表头。

### 46. 共享遮罩图标工厂替换后丢失基础绘制类

- **现象**：Plants 的 Status 列只剩 `Normal / Attention` 文字，没有绿色勾选和红色警示；Unbound 的内联 SVG 仍正常。
- **根因**：页面改用共享 `createMaskedIcon()` 后，Status 调用传入尺寸、颜色和状态类，却漏掉了提供 `background-color` 与 `mask` 规则的 `.plants-icon` 基础类。DOM 中存在掩码变量和 14px 盒子，因此只看尺寸或 `--icon-mask` 会误判为正常。
- **修复**：为 Status 遮罩节点补回 `.plants-icon`，回归同时检查实际 mask、语义背景色、14×14 尺寸和基础类。
- **预防**：共享图标工厂迁移时，调用方仍必须提供该页面负责实际绘制的宿主类；验收以最终可见像素或 computed mask/background 为准，不能只检查 URL、颜色或盒子尺寸。

### 47. 全屏弹窗按固定顶部定位，换高度后再次上移/下沉

- **现象**：设置弹窗位置刚调好，窄版 Rename / Unbind 又偏下；用户连续要求上移，固定 `top` 或单档 translate 反复失效。
- **根因**：把不同内容高度的弹窗当成同一几何，或只修某一类弹窗的局部例外。
- **修复**：统一先视口居中，再按宽度档位应用固定偏移：普通窄版 `80px`、宽版 `24px`、确认版 `80px`。业务弹窗只声明宽度、高度和内容，不写第二套背景或关键帧。
- **预防**：新增或改动弹窗时至少实测 Add / Rename、Settings / Replace、Unbind 三类高度，并断言视口中心偏移；不得只检查其中一个弹窗的截图。

### 48. “复用首页材质”被实现成复制参数

- **现象**：首页搜索的遮罩、反射、圆角与进出场看似一致，但设备弹窗另写一份 CSS，后续任何参数修正都会漂移。
- **根因**：只复制视觉值，没有复用相同 DOM 类、Glass Surface 和共享时长函数。
- **修复**：直接复用 `.wd-search-fullscreen`、`.wd-search-backdrop`、`.wd-search-panel--fullscreen`、`.wd-search-panel-frame`、Glass Surface 与 `fullscreenOverlayEnterDuration()` / `fullscreenOverlayExitDuration()`。
- **预防**：用户要求“统一/标准化”时，验收共享类名、共享组件 API 和计算参数，不能只比较截图看起来接近。

### 49. 浅色输入框用白底混合，focus 又切纯白

- **现象**：深色主题正常，浅色输入框看起来像白色浮层，与 Site details 的灰色填充不一致。
- **根因**：用主文字色与白色混合生成浅色底，并在 hover / focus 直接把背景设为白色。
- **修复**：浅色默认使用透明中性 `Fills/Quaternary`，hover / focus 使用 `Fills/Tertiary`；focus 只增加中性轮廓，不改变成白底，也不使用浏览器蓝框。
- **预防**：共享字段必须同时读取默认、hover、focus 的 computed background，并与 Site details 对照；不能用“更亮”概括为白色。

### 50. 危险菜单状态被共享中性 hover 覆盖

- **现象**：Unbind 默认文字是红色，但 hover 后图标变白、背景仍是普通中性色。
- **根因**：共享 `.wd-menu-row` 的 hover 选择器优先级更高，页面只覆盖了默认颜色。
- **修复**：页面为危险项同时覆盖默认、hover、`focus-visible` 的文字、图标和背景；图标与文字均使用纯红，背景使用红色 `11%` 淡透明层。
- **预防**：所有语义状态都按默认 / hover / focus-visible / disabled 全矩阵验收，并同时比较图标与文字 computed color；不能只检查静态截图。

### 51. 一次视觉反馈允许后续迭代，但旧参数必须从规则中删除

- **现象**：Cluster 曾要求首项默认展开、图片曾要求 `72px / 96px`、Heater 字段顺序与弹窗宽度也经过多轮调整，文档仍同时保留多个旧值。
- **根因**：只追加新条目，没有回收被覆盖的旧规则，新对话可能读到相反要求。
- **修复**：以最新明确要求重写同一规则，旧值只在确有必要说明“已废弃”时保留；当前最终值为全 Cluster 收起、产品图 `120px × 96px contain`、Heater `Model / Hardware / Firmware / SN / Check code`、Unbind 独立 `480px`。
- **预防**：每次更新用户要求时运行关键字反查，确认旧尺寸、旧顺序、旧默认状态和旧实现方式没有残留在 AGENTS、设计规范、组件手册或页面 README 中。

### 52. 原生滚动条出现后把整页卡片挤移

- **现象**：Site details 从查看切到编辑后内容变高，浏览器原生滚动条出现，两列卡片和右侧控件横向跳动；共享滚动条也没有及时出现。
- **根因**：详情视口仍绘制原生滚动条，而共享 `createScrollFeedback()` 只观察宿主和视口尺寸，不观察内容替换/增高。
- **修复**：详情视口隐藏原生滚动条；滚动反馈同时监听内容 `ResizeObserver` 和视口子树变更。内容可滚动时只显示共享轨道，页面放得下时轨道保持隐藏。
- **预防**：任何“查看/编辑”或“折叠/展开”会改变内容高度的页面，都要比较切换前后卡片 left/width 与视口 `scrollbarWidth`。不能只在首次渲染后调用 `sync()` 或只看静态截图。

### 53. 编辑态控件变大导致行高和后续卡片位移

- **现象**：Site details 查看行 52px，编辑输入把同一行撑高，下一张卡向下移动；右侧字段文字也变大。
- **根因**：输入框自身高度、上下 padding 和字号没有与展示态共同约束。
- **修复**：行默认保持 `52px`；值、输入、单位和自定义选择当前值统一 `14px`；标题输入是唯一允许因真实换行增高的例外。
- **预防**：切换状态前读取卡片 rect、行高和右侧控制盒，切换后逐项比较。不能只检查内容是否存在或视觉上“差不多”。

### 54. “复用按钮”只复制默认色，没有覆盖交互态

- **现象**：Delete plant 静态是红色，hover 后却变回共享 Primary 的蓝色。
- **根因**：页面只覆盖了默认玻璃 tint，没有覆盖共享 `.wd-button--primary:hover` 的更高优先级规则。
- **修复**：危险按钮复用 Save / Apply 的文本按钮类路径和尺寸，再对默认、hover、focus 分别写红色 tint；文字始终白色。
- **预防**：所谓复用样式必须核对默认、hover、focus-visible、disabled 的类路径与 computed 颜色。不能只截图默认态。

### 55. 原生 select 与平台步进器破坏统一界面

- **现象**：Site details 的下拉由系统弹层绘制，箭头和选项行与全站菜单不同；数字输入出现难看的浏览器上下箭头。
- **根因**：页面直接使用 `<select>`、`number` 默认控件和 disclosure 三角形。
- **修复**：下拉改为自定义选择按钮 + 共享 Glass Surface 浮层，箭头复用 `asset-14.svg` 并旋转指向下方；数字输入隐藏原生 spin button。
- **预防**：涉及选项和数值设置时先检查共享 Field / Popover，不能把浏览器原生 UI 当作最终视觉；禁用箭头后仍要验证键盘输入。

### 56. 开关为了去光而关闭态不可见

- **现象**：Alarm notification 关闭后轨道太透明，几乎看不出是开关；开启状态内部又出现强白光。
- **根因**：组件自定义了一整套玻璃光学变量，既削弱了关闭态中性填充，也让状态和高光失衡。
- **修复**：轨道外部直接复用标准玻璃按钮材质；OFF 使用可见的中性控制填充，ON 只覆盖填充/轮廓为蓝色，白色滑块固定，内部反射克制。
- **预防**：开关必须同时检查 ON、OFF、hover、focus、disabled 和深浅主题。材质复用要比较实际 `wd-glass-fill`，不能只看 host 上有 `.wd-glass`。

### 57. 设置页在宽屏被拉成整屏

- **现象**：Site details 在超宽显示器上两列被无限拉长，标签与值相距过远，阅读效率下降。
- **根因**：沿用“详情页满宽”的旧外壳规则，没有区分数据密集页与设置型页面。
- **修复**：新增 `.wd-page-content` 和 `--wd-page-content-max:1000px`；设置/详情/资料页居中，内部网格撑满内容列；表格和设备清单继续满宽。
- **预防**：新增页面先判断是“浏览大量数据”还是“编辑有限资料”，不要默认复制满宽布局，也不要复制 Home 的 shadow gutter。

### 58. 页面标题与表单标题重复，长名称又被单行输入裁切

- **现象**：顶部已有 Site details/Plant name，Basic information 又显示 Plant name；编辑长名称只能横向滚动。
- **根因**：把页面身份标题和资料字段当成两个独立事实，并使用单行 input。
- **修复**：顶部直接显示电站名，编辑时原位使用默认 `44px`、最宽 `760px` 的自动增高 textarea；Basic information 删除重复 Plant name，Enter 不产生段落，换行归一为空格。
- **预防**：同一事实只保留一个编辑位置；标题、描述等用户可输入的长文本使用共享 `animateContentHeight()`，并覆盖短标题、长标题、连续输入与减少动态效果。

### 59. 模板变化后规范仍在描述旧实现

- **现象**：Site details 已使用共享 Glass Surface 下拉、52px 行高和无阴影卡片，文档仍写原生 select、54px 和讨论卡投影；组件 API 文档还残留 `actionsHost`。
- **根因**：只追加新需求，没有同步清理被覆盖的旧句。
- **修复**：以当前实现和测试为证据逐项反查页面规格、README、组件手册和 AGENTS；无法统一的实现债另列到规则总表，不写成“已经统一”。
- **预防**：视觉/交互收口后执行关键字反查：`原生 select`、旧高度、旧半径、`actionsHost`、旧按钮 state、已删除字段和废弃文案。文档不得同时存在互相冲突的最终规则。

### 60. 小多图按整个 DOM 顺序串行入场

- **现象**：月 / 年 Separate 的四张图不是同时开始，第一张图所有记录点播完后，第二张才开始，整体显得拖沓。
- **根因**：把整屏 `.plant-overview-chart-mark` 当成一个数组递增 delay，没有按图表分组。
- **修复**：以图表容器分组，图内标记使用左到右 `clip-path` 和约 `3ms` 微错峰，四张图之间约 `28ms` 起始差；共享 chart duration 当前 `900ms`。
- **预防**：新增小多图时先测“各图首标记的 delay 差”和总启动窗口。不得仅用整屏 DOM 顺序做 `index * stagger`。

### 61. SVG 等比缩放让横向铺满失效

- **现象**：Combined 图表面板已是满宽，内部绘图仍左右各空出一大块，看起来像居中缩略图。
- **根因**：容器宽度增加后仍使用 `preserveAspectRatio="xMidYMid meet"`，SVG 按高度等比缩放并自动留下左右 letterbox。
- **修复**：Combined 几何使用 `preserveAspectRatio="none"` 铺满；日期轴标签移到独立 HTML 覆盖层，避免字形被横向拉伸。
- **预防**：图表“铺满”必须检查实际 SVG 内容包围盒，不只看外层宽度；含文字的坐标轴不能直接接受非等比拉伸。

### 62. 年视图 Combined 把每日序列错误聚合为 12 个月

- **现象**：年视图 Combined 只有 12 个点，与参考图的全年趋势密度不符。
- **根因**：月 / 年共用了一套按月份聚合的数据生成逻辑。
- **修复**：Separate 年视图保留月度 Rungs；Combined 单独生成完整年份逐日序列，平年 365 点、闰年 366 点，`data-point-count` 与每日 focus 热区一并生成。
- **预防**：同一周期下不同布局可以有不同的聚合粒度；验收必须断言数据点数和首末日期，不能只看图形轮廓。

### 63. 放大浮窗后覆盖图表或重复峰值标签

- **现象**：History 浮窗放大后压住绘图区；年图柱顶又常驻一个峰值 kWh，和 hover 内容重复。
- **根因**：只放大了字号，没有重新安排浮窗位置；峰值标签是早期模板残留。
- **修复**：年图删除静态峰值标签；History 浮窗整体上移，Combined 使用两列四项摘要并保证工具卡底部位于绘图区上缘以上；Self-powered 浮窗同步增加上移与横向夹取。
- **预防**：字号调整后必须重新截图检查浮窗、标题、图例、扇区和绘图区的关系，不能只断言字号变大；同类信息不得同时常驻和 hover 重复展示。

### 64. 平滑折线改变读数语义

- **现象**：为了视觉平滑使用了 7 天加权路径，若继续用平滑后位置生成 tooltip，会把平均趋势误当成当天值。
- **根因**：把“显示路径”与“原始数据索引”混成一个数据序列。
- **修复**：仅对超过 120 点的密集路径做可见折线平滑；点标记、hover / focus、`aria-label` 和日期仍取原始逐日值。
- **预防**：任何 smoothing / interpolation 都必须明确区分 display series 与 source series，并在测试中抽查原始日期和数值。

### 65. 折叠高度动画被 padding 地板卡住

- **现象**：Battery Cluster 收起时，内容已经几乎透明，却会短暂停在约 `22px` 的中间高度，最后再突然消失，看起来像动画卡顿。
- **根因**：详情容器的上下 padding 合计为 `22px`，旧动画只把 border-box 的 `height` 收到 `0`。浏览器仍必须为 padding 保留空间，所以实际高度最低停在 `22px`；透明度继续下降期间就会暴露截图中的残影。另有设备布局观察器把纵向高度变化也当成重新计算列宽的信号，造成额外的逐帧尺寸读取和样式写回。
- **修复**：共享 `bindDisclosure()` 同时动画高度、margin、padding 与透明度；设备布局观察器按 `contentRect.width` 过滤，只在横向尺寸变化时更新六列和分隔线。
- **预防**：不得只在带固定 padding / border 的容器上动画 `height:0`。要么使用无内距 wrapper，要么同步收起盒模型占位；对高负载容器同时检查 ResizeObserver 回调是否按真实需要的轴过滤。回归至少取样动画尾段，确认高度连续下降后再进入 `hidden`。

### 66. 同一浮层触发器无法二次收起

- **现象**：Recent activity 和历史菜单第二次点击仍保持打开；随后审计又发现顶栏 Language / Appearance / WattDesk、Home 图表、设备更多操作、Site details 下拉 / Owner actions、Statistics 周期等同类入口也各自缺少统一收起逻辑。
- **根因**：每个打开函数先由 `registerPanel()` 清掉已有面板，再无条件创建新面板；第二次点击实际完成了“关闭后立即重开”。逐个页面手写 `aria-expanded` 判断还会继续遗漏新的锚定浮层。
- **修复**：Popover controller 提供共享 `toggle(anchor, open)`，通过 `openPanels` 中找到当前 anchor 的面板决定收起；所有可点击锚定浮层统一接入。`aria-expanded` 继续由 `registerPanel()` / `close()` 统一维护。
- **预防**：新增可点击锚定浮层时先接 `toggle()`，不要在页面里复制“如果 expanded 就 close，否则 open”。回归至少真实点击同一触发器三次，断言“打开 → 关闭且 `aria-expanded=false` → 再打开”；hover tooltip、`@` 自动选择器和面板内操作不属于这条点击 toggle 契约。

### 68. 对比页完成后仍把旧版入口留在产品里

- **现象**：为比较新版 Plant Info 曾并列显示 `Site details / Site details 2`。新版最终确认后，旧页签仍占据导航，用户要求隐藏旧页，并把新版名称恢复为 `Site details`。
- **修复**：详情导航收口为 `Overview / Devices / Site details` 三项；可见 Site details 继续使用稳定 `site-v2` 路由，旧 `/site` 仅保留隐藏兼容路由和回归测试，不再显示入口。
- **预防**：临时对比入口必须在最终验收时收口。隐藏页面不删除可恢复实现和数据契约，但所有可见标签、页面标题、路线索引与测试都必须以最终产品名称更新。

### 69. 地图密钥缺失被当成设计失败

- **现象**：Mapbox Static Images API 需要公共 Token；直接把空 Token 拼进 URL 会返回 401，页面看似布局坏了。
- **修复**：地图组件先检查全局变量、本地存储与 meta 配置，缺失时不发请求；加载前地图区域保持空白，加载成功后才显示真实底图，失败时不渲染道路/水域占位图。
- **预防**：第三方地图、分析和鉴权 API 都要区分“未配置、加载中、成功、失败”四种状态；缺失 Token 或失败时不得用自绘假地图冒充真实结果。密钥通过部署配置或 meta 注入，不把示例值、个人 Token 或伪造成功写进仓库和后端声明。

### 71. 地图滤镜存在但被上层清晰图覆盖

- **现象**：给地图图片声明了 `filter:blur()`，用户仍反馈地图是清晰的；计算样式正常，但视觉没有模糊。
- **根因**：模糊层与清晰层同时存在时，清晰层仍在上方或模糊层透明度不足，实际混合结果主要由清晰图决定。
- **修复**：若产品要求模糊地图，必须确保模糊层真正位于清晰层上方，或让清晰层通过对应弧形遮罩工作；不能用仅存在于 CSS 计算值的滤镜代表视觉结果。当前 Site details 2 只请求一个 Mapbox 图片 URL，将同一响应渲染为清晰底层与 `blur(10px)` 上层，并通过 `28deg` 蒙版在 `42%–78%` 做渐进过渡。
- **预防**：地图模糊必须通过截图确认边缘细节确实被模糊；同时检查 DOM 顺序、`z-index`、opacity 和 mask，而不是只断言 `filter` 字符串。

### 72. Mapbox bbox 缺少方括号导致缩放突变

- **现象**：改用“让站点位于右侧焦点中心”的 bbox 后，Mapbox 显示成大区域地图，`13–15` 级街区细节看起来消失。
- **根因**：Static Images 路径中的 bbox 必须使用 `[minLon,minLat,maxLon,maxLat]` 方括号语法；省略方括号后请求按另一套路径语义解析，缩放与预期不一致。
- **修复**：使用方括号 bbox，并固定当前站点 zoom `13`；电站位置仍保持在右侧定位点对应的焦点中心。
- **预防**：生成第三方地图 URL 时同时断言完整路径、bbox 和视觉缩放；不能只验证 HTTP 200。

### 70. 把完整回归当成每次改动的默认验收入口

- **现象**：连续视觉批注期间多次启动 23 个 Playwright 套件的全量 `npm test`，确认耗时过长并打断迭代。
- **根因**：旧规则把共享基础、组件和跨页面改动默认导向完整回归，没有优先使用受影响页面的证据链。
- **修复**：默认验证改为 `npm run check`、相关页面专项、必要的共享消费方专项、构建、截图和 `audit:assets`；`npm test` 仅在用户明确要求时运行。
- **预防**：先判断变更的真实消费方，只验证受影响的页面和共享能力；代码已变化时立即停止旧全量进程，不能用过期结果完成验收。

### 73. `clip-path` 把自身 1px 描边的圆角裁掉

- **现象**：Hero 左右边线可见，但四个圆角没有描边，看起来像描边断开。
- **根因**：元素同时使用 `border`、`overflow:hidden` 和 `clip-path: inset(... round 26px)`；`clip-path` 在绘制边缘再次裁切，正好削掉位于边界上的边框。
- **修复**：移除 Hero 的 `clip-path`，只由 `border-radius + overflow:hidden` 裁切地图与内容。描边保持在圆角内侧，地图仍不会溢出。
- **预防**：已有 `overflow:hidden + border-radius` 时，不要为了“锁圆角”再叠加同尺寸 `clip-path`。验收同时看四条边和四个圆角，并断言 Hero `clipPath:none`。

### 74. Mapbox 主题切换直接改 `src` 会滞后并突然变色

- **现象**：切换深浅主题后页面先完成淡变，地图稍后才突然从深色变成浅色。
- **根因**：主题 MutationObserver 直接覆盖当前图片 `src`，视觉切换取决于新网络请求完成时间，且没有旧图到新图的独立交叉淡变。
- **修复**：深色和浅色各使用独立 map bank；首图完成后空闲预加载另一主题。主题变化时旧图继续显示，新图就绪后用共享 `--wd-motion-theme` 620ms 与 `--wd-ease-theme` 交叉淡变。
- **预防**：网络资源参与主题切换时，必须分离“请求完成”和“视觉提交”；不能把新 URL 直接赋给唯一可见节点。测试需覆盖预加载、旧图保留、双 bank opacity 和最终主题。

### 75. 每次进入页面都重复地图入场

- **现象**：首次进入时地图淡入合理，但切换到 Overview 再返回 Site details 时仍重复播放，造成多余闪烁。
- **修复**：模块级记录当前文档是否已经真正显示过地图。首次显示淡入；同文档返回立即显示；整页刷新重新建立模块状态后才再次淡入。
- **预防**：区分“首次文档入场”和“主题交叉淡变”两种动画。不要用 `sessionStorage` 保存入场状态，否则刷新也不会重播；页面级一次性入场应只存活于当前 JS 文档。

### 76. inline textarea 让标题上浮并多出 4px 灰条

- **现象**：点击 Edit 后标题向上跳约 2px，输入框灰色承托层下方多出一条 4px 灰带。
- **根因**：44px textarea 仍以 inline 元素参与排版，line box 额外产生 4px 基线空间；承托层变为 48px，标题区域重新居中后使文字上移。
- **修复**：textarea 设置 `display:block`，承托层恢复为与输入框相同的 44px。查看态与编辑态使用同一顶部基线，长标题仍自动增高。
- **预防**：标题编辑、单行编辑器和原位替换必须比较查看/编辑的顶部坐标与承托层/输入高度，不能只验证左边对齐；检查截图时同时看文字和输入表面的下缘。

### 77. 单活动 modal 让设置窗内无法使用共享确认弹窗

- **现象**：经济模式删除确认如果直接调用 `createConfirmDialog()`，会把上层设置窗口一起关闭；页面自绘确认层又失去共享的 Depth Reveal、焦点循环和焦点归还。
- **根因**：共享 modal 控制器只保存一个活动弹窗；新弹窗创建时先强制关闭旧弹窗。
- **修复**：`createModalDialog()` 改为活动弹窗栈，子确认层打开时父弹窗临时 inert，关闭后恢复父层并把焦点还给原触发点；页面继续直接使用 `createConfirmDialog()`。
- **预防**：不能在页面复制确认弹窗动效或遮罩。出现“设置窗上再确认”时必须扩展共享 modal 栈，而不是绕过共享组件。

### 78. 共享开关还没开始动画就被页面重绘替换

- **现象**：共享 switch 已声明滑块位移和轨道变色，但设置页点击时仍像瞬切；逐帧采样看不到中间位置或中间颜色。
- **根因**：Inverter settings 在 `onChange` 中立即调用整页局部重绘，旧 switch 及其动画宿主在下一帧前就被移除；组件动画本身没有机会进入时间轴。
- **修复**：立即重建依赖内容，但重绘前缓存当前 switch，随后把同一 DOM 节点重新挂回新行；滑块动画不中断，下方设置区域也不等待动画结束。连续点击会从当前中间位置反向。
- **预防**：共享控件由消费页面重绘时，不能靠延迟业务内容来保住动画；应保留控件节点并在新 DOM 中复用。组件专项看中间帧，消费页面专项同时断言“依赖内容立即变化”和“switch 节点保持同一个”。

### 79. 分段胶囊同样被重绘截断，文字补偿方向又与用户感知相反

- **现象**：Setpoint unit 切换时选中胶囊直接跳到新选项；文字看起来略微上浮。
- **根因**：分段控件的 `onChange` 在动画首帧前触发页面重绘，移动指示层被新建实例替换；同时组件继承了旧的 `-0.5px` 上移光学校正。
- **修复**：Inverter settings 保留并复用同一 segmented-control DOM，让 `600ms` soft-spring 胶囊动画继续；标签偏移改为 `0px`，实测文字盒中心与选项几何中心一致。
- **预防**：任何带移动指示层、滑块或进度层的共享控件都必须检查消费页面是否在首帧替换宿主。字体墨迹校正必须由实际可见结果验证，不能沿用过期的固定像素补偿。

### 80. 条件行直接消失让卡片高度硬跳

- **现象**：Export limit 等开关关闭后，卡片内下一行立即消失，虽然内容更新及时，但卡片高度瞬间收缩，缺少对象关系反馈。
- **根因**：局部重绘直接替换卡片 DOM，没有保留旧高度，也没有为新的高度建立过渡。
- **修复**：以页面、分组标题和首行文本生成稳定卡片 key，重绘前记录高度，重绘后从旧高度动画到新高度，动画期间裁切绘制并在结束后恢复 `height:auto`；版本守卫保证快速反向时旧动画不能清理新动画样式。
- **预防**：同一表面的条件内容增删应动画真实高度或等价布局属性，不能用整卡 opacity 或延迟内容冒充生长。高度动画必须允许中途反向，并最终释放固定高度。

### 81. 为了切换页面重建整栏导航，选中反馈只能硬切

- **现象**：左侧页面已经高亮，但其他选项的选中背景与图标直接跳变；右侧页面也缺少完整的退出与进入反馈。
- **根因**：每次 `go()` 都重建整栏导航，任何背景过渡都从首帧开始；正文与固定标题又被直接替换。
- **修复**：页面切换保留导航 DOM，只同步选中类；选中背景由伪层做 `260ms` 交叉淡变。该条经历过 `80ms` 过早消失、`180ms` 重叠、顺序接力的中间空档，最终改为旧、新同步 `260ms` 互补交叉淡变；旧层保持 `inert`，新页首帧透明并位于旧页上方。
- **预防**：频繁切换的导航不要为了更新 selected 状态重建整组节点。页面切换优先验证纯透明度；位移、缩放或模糊只有在确有必要时才加入。

### 82. 时间浮层只退场玻璃，滚轮内容留在最后一帧

- **现象**：关闭时间选择器时，玻璃背景先淡出，数字滚轮仍保持清晰，直到节点被移除时突然消失。
- **根因**：浮层宿主已经使用共享 Glass Surface 退场，但没有把滚轮内容节点赋给 `panel._wdFade`；共享 motion 只淡出了玻璃 fill / optics。
- **修复**：时间滚轮内容赋给 `_wdFade`，与玻璃面共用同一退出时长、缓动和进度。
- **预防**：自定义 Glass Surface 浮层必须显式声明需要随表面一起退场的内容根节点；不能因为宿主带 `.wd-glass--surface` 就假定所有子内容自动同步。专项要读取两层动画的 currentTime、duration 和中间 opacity。

### 83. 掩码输入强制全选或固定删末位，无法修改中间数字

- **现象**：八位时间掩码虽然能连续输入，但点击后总是全选，退格也只删除最后一位，用户无法直接修正中间小时或分钟。
- **根因**：首次实现把“方便输入”误解为“每次从头输入”，在 focus 时 `select()`，并在 keydown 中写死删除尾部数字。
- **修复**：允许光标定位任意数字；Backspace / Delete 根据光标所在数字索引编辑邻位，遇到固定冒号或横线时映射到相邻数字；输入事件按数字索引恢复光标。
- **预防**：掩码输入必须验证中间插入、选区内替换、中间 Backspace / Delete、分隔符附近操作和错误态恢复。固定标点不能用禁止编辑光标的方式实现。

### 84. 当前规则摘要保留着已推翻的中间态

- **现象**：最终代码已改为 `--` 占位、八位掩码和 `22px` 删除图标，但部分“当前有效”摘要仍残留 `—`、组合按钮、居中时间框和 `18px` 图标。
- **根因**：连续迭代只在文件末尾追加新条目，没有回写最早的总规则行；历史记录与当前规则同时被新对话当作有效约束。
- **修复**：直接更新当前总规则行，合并重复条目；PROJECT-STATUS 中必须保留的旧实现显式标记为“历史中间态，已由上方规则覆盖”。
- **预防**：每次规则归档先搜索旧值、旧组件描述和相反行为；当前有效区只能保留一个最终答案，历史区不得与当前总表并列成同等优先级。

### 85. 同一页面里“看起来相似”的字体实际不是同一 style

- **现象**：`Command timeout` 行和 Currently effective 行都使用 SF Pro 与主文字色，但前者视觉更清晰；后者实际是 `13px / 400`，前者是 `14px / 510`。
- **根因**：只比较了字体家族和颜色，没有比较字号、字重、行高、字距；放大到一致字重后又暴露出旧的 `160px` 标签列无法容纳 `Battery power capability`。
- **修复**：两处统一为同一 computed type style；行高调至 `36px`、列距 `14px`，标签列扩到 `170px`，卡片上下内距调到 `12px`，再检查最长标签不截断。
- **预防**：视觉“统一字体”必须比较 family、size、weight、line-height、letter-spacing 和颜色六项，并在独立页面上用最长文案做 overflow 断言；不能通过缩小字号掩盖列宽不足。

### 86. 设置页命令动作继续复制私有按钮，异步文案还会删除玻璃层

- **现象**：CT Detection 的 `Run check` 与维护页动作仍使用页面私有胶囊；Parameter Export 点击后按钮外观可能突然失去玻璃，只剩普通文字。
- **根因**：页面绕开 `createStandardButton()` 自行维护按钮样式；繁忙态又直接重写整个 `button.textContent`，把共享 `.wd-glass-material` 子节点一并删除。
- **修复**：所有普通命令动作先生成标准按钮槽，再在 `hydratePage()` 中替换为共享按钮并挂载 Glass Surface；主/中断/破坏/次操作分别传 `primary / warning / danger / neutral`。`Power off`、`Restart` 使用 warning，只有 `Reset all settings` 使用 danger。异步文案仅更新 `.wd-control-label` 和 `aria-label`。
- **预防**：共享按钮的尺寸、颜色和禁用态只能由组件层决定；页面不得恢复 `.isw-inline-button`。任何按钮状态文案都要验证更新后 `.wd-glass-material` 仍为 1 个，且按钮高度与右缘不漂移。

### 87. 多参数日志被压成单行，时间和操作人各用一套页面私有格式

- **现象**：Operation Log 的时间、变更和操作人分别使用 11px / 12px 与手写日期字符串；一次提交多个参数只能挤在一行，账户邮箱没有承载入口。
- **根因**：日志数据把每次操作建模为单一 `p/a/b/w` 字符串，表格直接拼文本；时间没有经过共享格式化组件，操作人也只是不可交互文本。
- **修复**：日志记录改为 `minutesAgo + operator + changes[]`。时间由 `createTimeLabel()` 生成语义 `<time>`，操作人通过共享 Glass hover/focus 浮层显示邮箱；浮层使用内容宽度、以账户名为中心，邮箱按钮可复制；浮层内部 burn 阴影清为透明，并以更高特异性覆盖通用 `.popover > button:hover` 的背景和圆角；每个 change 独立成行并允许 `overflow-wrap:anywhere`。
- **预防**：审计/操作日志不得页面内自写相对时间；多参数记录必须用数组而不是拼接字符串。专项需断言所有行文字字号一致、至少一条多行记录、长行无横向溢出，以及 7 天内 / 后的时间分支。

### 88. 同一组曲线点表仍使用旧表头和自动宽度字段

- **现象**：Reactive Power 的 Q(U) / cos φ(P) / Q(P) / cos φ(U) 点表仍使用较重表头，输入胶囊宽度随单位和内容变化，表头与字段中心没有稳定对齐。
- **根因**：四个模式各自渲染 `.isw-table--narrow`，没有共享的点表变体；表格行沿用基础 `36px` 节奏，数字继续使用 mini 字段的自动宽度。
- **修复**：四表统一 `.isw-point-table` 与 `.isw-quiet-table-head`，采用 `12/400` 表头、`48px + 6px` 行节奏、`13/18` Point 标签、`112 × 36px` 居中字段，并将右侧表头居中到字段列。
- **预防**：同构曲线参数表必须先抽共享表体样式，再逐个填充业务字段；专项同时比较表头类型、行高/内距、字段尺寸和字段/表头中心线。

### 89. 组件字体各自声明，视觉看似一致但角色和回退规则持续漂移

- **现象**：标题、元信息、表头、说明和字段散落大量直接字号/行高；同一语义在不同页面使用 `font-size:12px`、`line-height:16/18px` 或不同 token 组合，容易在后续修改中分叉。普通表头还残留 `11 / 590` 的旧分支。
- **根因**：只有基础 type token，没有 Inverter settings 自己的语义角色层；页面直接引用底层 size/weight/leading，导致“同义不同写”。
- **修复**：在 `.inverter-settings-window` 集中定义 `--isw-type-title-* / row-* / caption-* / reading-leading / field-*`，组件按角色取字体；普通设置表头统一 `12/400/16`。可编辑 Select 与数字/百分比/时间字段最终统一 `13/510/18`，不再误用行标题的 `14/510/20`。新增运行时审计，扫描主页面、Grid 子页、门禁和浮层，约束 SF Pro、允许字号与 `400/510/590` 字重。
- **预防**：新增设置组件先选择语义角色，不得直接新增 font-family 或随手写字号。审计要覆盖折叠项、弹层、下拉菜单和确认框，不能只检查当前可见页面的标题。

### 90. 卡片标题放在玻璃卡面内部，无法复用页面分组层级

- **现象**：Economic Schedule 的 `24h Overview` 留在第一张卡里，第二张排程卡没有对应外部标题，与其他设置页“分组标题在卡外、卡片承载内容”的结构不一致。
- **根因**：卡片按一次性视觉稿实现，标题被视为卡片装饰而不是页面信息层级。
- **修复**：`24h Overview` 与 `Schedule periods` 都改为卡外 `.isw-group-title`；标题距卡 `7px`，两组之间 `20px`，卡内只保留时间轴、图例、列头、行和新增操作。
- **预防**：所有设置卡先区分 group title 与 card content；标题不得依赖卡片 padding、圆角或内部居中规则。

### 91. 门禁位于页面交叉淡变之外，切换锁页时仍然瞬切

- **现象**：普通页面切换有 `260ms` 渐入渐出，但进入 Grid & Protection 时锁卡片直接出现；离开锁页或解锁时也会突然消失。
- **根因**：门禁是 `.isw-content-pane` 下独立于 `.isw-page` 的覆盖层，`renderPage()` 只动画正文和标题，`syncGate()` 随后直接修改 `hidden`，没有进入共享时间线。
- **修复**：门禁增加独立但同参数的 opacity 动画；进入从透明渐入，离开/解锁渐出，退场立即 `inert`，动画结束后才隐藏。快速切回会从当前 opacity 续接。
- **预防**：页面中所有覆盖正文的门禁、空态或二级层都必须检查是否绕过了 `renderPage()` 的共享转场；测试必须比较它与 incoming/outgoing page 的实际 duration/easing，而不是只断言元素最终可见。

### 92. 浅色按钮的高亮光学层覆盖了深色实底按钮

- **现象**：Inverter settings 深色模式的蓝色 `Save` 与红色 `Discard Changes` 出现明显白色内发光，浅色模式则保持正常。
- **根因**：`button.css` 为 primary / `danger-solid` 设置的高亮白 rim、inner 和 optical 变量没有主题作用域，浅色专用数值在深色主题同样生效。
- **修复**：高亮变量收进 `:root[data-theme="light"]`；深色不沿用浅色重值，也不把光学层清零，默认使用 rim `.38 / .24`、inner `.21 / .11`、optical `.15 / .075`，hover / 键盘 focus 再增强共享 hover 光场和内侧边缘。共享组件测试同时对比 blue / red 按钮光学层并锁定默认与 hover 两套值。
- **预防**：任何“发白”“发光过强”的玻璃按钮参数先检查是否缺少主题作用域，不能通过页面级按钮覆盖或只改某页 Save 来掩盖；“太重”按减淡处理，不能从有直接改成无。共享按钮视觉变化必须同时验证 primary、`danger-solid`、默认 / hover / focus、深色与浅色。

### 93. 非 passive 滚轮和强阻尼把设置页滚动变得不跟手

- **现象**：设置页需要滚很多格才移动一点，连续滚动一顿一顿；所有页面都受共享滚动组件影响。
- **根因**：实际 viewport 注册了 `passive:false` 的 wheel 监听，浏览器无法完全走合成线程滚动；到边界后又把滚轮输入按 `3.5%` 压缩为回弹，短页面很快进入该状态。
- **修复**：viewport wheel 改为 passive，普通滚动及边界均不 `preventDefault()`；`.wd-scroll-feedback-viewport` 用 `overscroll-behavior:contain` 防止滚动链。Inverter settings 的自定义边界反馈改为 `wheelDeadZone:1.5` / `wheelPullRatio:.08`，第一格即有明显反馈。视觉轨道保留自己的 wheel 消费以覆盖自身区域。
- **预防**：不要为了回弹、轨道或装饰效果给主滚动视口加非 passive wheel；先保留原生滚动，再用 passive 可视反馈与 CSS overscroll containment。回归必须同时验证事件不阻止、正常 delta 原样驱动、边界第一格有反馈、反向滚动立即交还。

### 94. 径向图按来源 ID 固定标签，排序后发生交换与交叉

- **现象**：Self-powered 在 `Grid 100% / Solar 0% / Battery 0%` 时，扇区按占比排序后 Grid 进入上方槽位，但标签仍按固定来源 ID 放回 Battery / Grid 的旧位置，导致 Battery 与 Grid 看似互换、引导线互相交叉。
- **根因**：扇区几何使用排序后的 `sourceIndex`，标签锚点和引导线仍使用 `source.id` 的固定坐标。
- **修复**：继续按占比降序生成扇区；标签和引导线改按同一 `sourceIndex` 映射右上、右下、左上槽位，并在图表 mark 上写入 `data-source` / `data-share` 供测试核对。
- **预防**：所有会重新排序的图表必须让数据图形、标签、注释、引导线和交互热区共享同一排序索引。至少覆盖单一来源 100% 与普通三项占比，并断言标签语义顺序和引导线零交叉。

### 95. 总来源电量为零时把 100% 余量补给 Grid

- **现象**：接口返回 Solar / Battery / Grid 三项家庭来源均为 `0 kWh`，Self-powered 仍显示 `Grid 100%`，与真实数据矛盾。
- **根因**：百分比分配只为真实来源计算份额，却无条件把 `100 - 已分配份额` 的余量补给最大来源；总电量为零时这个 `100` 被错误地视为 Grid 数据。
- **最终规则**：三项直接来源字段都存在时，先计算总来源。总和大于零才按真实 kWh 分配并处理舍入余量；总和等于零时三项全部输出 `0%`。`Self-powered` 指标固定为 `(Solar + Battery) / 总数`，Grid 不计入分子。无直接明细且家庭用电大于零时才允许合成兜底。
- **预防**：回归必须同时覆盖正常占比、单一来源 100% 和三项全零；全零场景要显式断言标签和数值均为 `0%`，并确认没有合成数据回填真实明细。

### 96. 写操作后的刷新先清空旧内容

- **现象**：Service Ticket 与 Cell balance 在编辑、回复或状态写入后重新读取详情时，页面先清空正文或出现整页骨架，导致闪烁并丢失当前滚动位置。
- **根因**：把写后刷新当作首次加载处理，在请求返回前就卸载旧内容并启用 loading 状态。
- **最终规则**：已有内容时，写后刷新必须保持当前正文、讨论 / 详情和滚动位置，后台读取完成后一次性替换；只有首次无内容加载才显示骨架。失败时保留可恢复的旧内容并提供明确错误反馈，不得伪造成成功或清空用户上下文。
- **预防**：用人为延迟的 route mock 验证请求等待期间旧节点仍存在、loading 骨架不出现、滚动位置不变，再验证回包后的一次性更新。

### 97. CT 结果卡为对齐状态而设置固定高度，内容中间留下大片空白

- **现象**：CT Self-check 的成功与失败结果卡看起来等高，但成功卡只有标题和完成时间时，中间出现明显空白；多错误失败卡也被同一高度限制。
- **根因**：结果卡继承或声明了固定高度 / 最小高度，布局按卡片等高而不是按各自内容计算。
- **最终规则**：成功和失败卡必须上下排列且各自内容自适应，使用 `min-height: 0`，只保留 `12px / 16px` 内距和固定间距；不得用等高、固定高度或 `justify-content:center` 制造对齐。失败标签和历史 Reason 使用 `flex-wrap`，让多错误自然增高而不是溢出。
- **预防**：专项断言两张卡的 computed `min-height` 为 `0`、容器为单列，并同时检查单错误与多错误数据；视觉审阅要确认成功卡底部紧接内容，失败卡高度随标签行数增长。

### 98. Battery Protocol 重复且关闭某一电池簇后整卡仍可编辑

- **现象**：Battery 配置中 `Battery Protocol` 与 `Battery Brand` 重复；取消并联后，即使关闭某个 Battery Enabled，该簇的品牌、BMS 和电流字段仍全部显示。
- **根因**：协议字段被错误保留为独立配置；逐簇使能只保存状态，没有参与该簇字段的条件渲染。
- **最终规则**：删除 Battery Protocol。取消并联后，每个 Battery #1 / #2 卡片各自提供 Battery Enabled；关闭后只保留使能行并收起其余字段，另一簇和共享 SOC 不变，重新开启恢复原配置。
- **预防**：回归必须覆盖两张分置卡的开关顺序、单簇关闭后的标签数量和另一簇保持状态；live 拓扑必须读取 `pcsVo.batParallelSwitch`，不能因详情缓存或列表 DTO 缺少能力字段而隐藏并联开关。

### 99. Standalone 预览继承 test 数据源后显示空白

- **现象**：`/settings` 和独立域名的设置页只显示背景与主题按钮，设置窗口没有挂载；本地 4173、4175 都可能出现。
- **根因**：standalone 路由虽然固定使用样例电站 `p25`，API 配置仍优先读取浏览器保存的 `test` 数据源，因而请求不存在的 `p25` live 详情并长期停在空态；旧 workspace 状态也可能污染独立入口。
- **最终规则**：`/settings`、`/setup/20kw`、`/setup/50kw` 必须强制使用 bundled stub，忽略本地保存的 test 数据源；standalone 初始化前清除 workspace 持久化，且不持久化 standalone 工作区。右上角共享关闭 X 可见并保留 hover / press / focus，但点击为 no-op，不关闭窗口，也不跳回 Plants / Devices。
- **预防**：独立路由专项必须预置 `wattdesk.api.data-source.v1=test` 和过期 workspace 后仍能渲染，断言没有 `/api/*` 请求、设置窗口存在、关闭按钮可见且点击后 URL 保持 `/settings`。

## 2026-12-03 测试输出、常驻预览与恢复快照的边界

- **现象**：测试目录长期积累截图和视频，容易被误认为源码或回归基线；本地预览曾以一次性后台进程启动，终端或当前任务结束后服务停止。
- **最终规则**：`design-preview/tests/output/` 只保存可重新生成的运行产物，可以整体清理；`verify-*`、`run.cjs`、`runtime.cjs` 与 `fixtures/` 是回归实现和基线，不得随输出一起删除。
- **常驻服务**：固定 stub 预览 `http://127.0.0.1:4175` 由计划任务
  `WattDesk Preview Stub 4175` 管理，登录后启动并在退出后每 2 秒重启。需要停止时
  显式停用计划任务，不用一次性 shell 进程替代。
- **恢复快照**：历史恢复目录放在 Source 外 `Backups/`，不能为了让仓库看似干净而
  删除唯一可恢复版本，也不能把快照重新纳入站点仓库。
- **进程清理**：测试断言失败后 Playwright 可能残留无头 Chrome / Node 子进程；
  需按明确命令行和目标端口核对后清理，不得按宽泛进程名直接终止用户正在使用的
  浏览器或编辑器。
- **验证数量**：当前 `tests/run.cjs` 注册 54 个套件；文档中的历史数字只代表当时
  快照，当前数量以 runner 文件为准。日常仍按风险运行专项，不因文件数变化自动
  执行全量 `npm test`。

## 2026-12-01 同一 1px 分隔线在渐变背景上视觉粗细不同

- **现象**：Energy trend 与 Statistics 顶部线都计算为 `1px`，但上方线看起来更亮、更粗。
- **根因**：两条线仍使用半透明 `--plant-overview-line`，而面板背景是纵向渐变；相同透明度叠在亮度不同的背景上，会得到不同的实际视觉重量。
- **最终规则**：两条全幅分隔线使用由主文字色与主题背景计算出的不透明 `--plant-overview-separator-color`，高度固定 `1px`；桌面左右各外扩 `32px`，窄屏各 `16px`，移动端全屏 `18px`。专项必须同时断言两端到达内容面板边缘、两条线高度一致且计算颜色一致。
- **布局占位与栅格**：原 `2px` border 参与盒模型，不能直接删除；保留透明 `2px` border，并用 `top:-2px` 的绝对伪元素 `border-top:1px solid` 绘制可见线。不能改回 `height:1px + background`：DPR 1.5 下背景盒在整数 / 半像素落点会分别形成 2 / 1 个物理像素，而 border 会吸附为统一 1 个物理像素。专项同时断言透明轨、正文位置和 DPR 1.5 used width。
- **预防**：跨越渐变或不同材质的同组分隔线，不能只比较 alpha / CSS 高度；必须比较最终合成效果，优先使用不透明主题色或共同底板。

## 五、开工前检查清单

- 先读 `AGENTS.md` → `DESIGN-SYSTEM.md` → `docs/PROJECT-STATUS.md`。
- 涉及顶栏标签，再读 `docs/TOP-BAR-TABS.md`；涉及既往纠正，再读 `docs/USER-REQUIREMENTS.md`。
- 先用一句话复述用户的操作路径和期望结果，特别是“同一位置连续操作”“当前标签内切换”这类语义。
- 在真实浏览器复现，不用只读 CSS 或只看静态截图代替。
- 检查初始状态、默认、hover、focus、选中、禁用/加载（适用时）、深色、浅色、减少动态效果。
- 检查阴影/浮层是否被裁切；检查关闭按钮是否有异常描边。
- 检查 SVG 原始透明度与遮罩源，不只检查 `color`。
- 遮罩图标先检查是否叠了多层裁切：SVG 自身 `<mask>`、CSS `mask`、元素
  `border-radius` 或内阴影只要叠加两层，小尺寸曲线边缘就会发毛。圆形对勾使用
  单一 even-odd 负形路径，并在选中态清零元素圆角、边框和内阴影。
- 涉及历史浮窗、最近访问或搜索结果图标时，直接复用侧栏同路由节点，并逐路由比对 tone / `src` / mask，不新增色调映射表。
- 涉及圆角时记录所有原半径，只改曲率，不改数值、尺寸或布局。
- 检查周期按钮的实测宽度、是否裁切文字，以及刷新右缘是否仍与图表卡片对齐。
- 检查账户名称、头像和双箭头的默认色，以及 hover / 键盘 focus 是否同时切换。
- 主题切换必须让未选中、未 hover 的图标也保持自然过渡，不能只验选中态；暂停中间帧读 computed 颜色。
- 涉及玻璃浮层时，同时量宿主与材质层的包围盒；两者尺寸不一致时先查定位包含块。
- 涉及锚定浮层时，先滚动真实工作区再量浮窗与触发元素的间距、边对齐和滚出视口行为；不能只看打开瞬间的位置。
- 涉及快捷键或导出组替换时，量实际键帽宽度与右缘间距，并检查字体族与背景是否来自共享样式。
- 涉及搜索、列表或提示按钮时，实际点击并断言选中项移动、打开与关闭；不能只确认元素和文案存在。
- 涉及统计小多图时，断言各图首标记的 delay 差、图表 duration、数据点数和 Reduced Motion；不得只看截图是否出现。
- 涉及 Combined / 图表铺满时，检查 SVG `preserveAspectRatio`、轴标签覆盖层和左右内容边界；非等比拉伸不能作用于文字。
- 涉及图表浮窗时，检查放大字号后的标题、图例、绘图区、扇区与外置标签覆盖关系，并移除重复的静态峰值标签。
- 涉及 Self-powered 等排序型径向图时，同时核对扇区、标签、引导线和热区是否使用同一排序索引，不能按来源 ID 固定文案槽位。
- 涉及 Self-powered 数据时，核对 `solarToHomeKwh / batToHomeKwh / gridToHomeKwh` 的字段是否存在；三项全零必须输出三个 `0%`，自供比例不得把 Grid 计入分子。
- 涉及写后刷新时，已有内容必须保留到新数据返回，滚动位置不变，只有首次无内容加载才允许骨架。
- 涉及新增/关闭，逐项验证 Add、邻居、指针落点和滚动位置连续。
- 涉及折叠高度动画，检查容器 padding、border、margin、min-height 是否在结尾仍有占位；采样尾段高度必须连续到 `0`，相关 ResizeObserver 不得因纵向变化重复写布局。
- 页面根节点新增 token 覆盖时，检查工具栏、搜索框、按钮等共享控件是否被意外继承；可读性覆盖必须收窄到内容容器。
- 阴影被裁切时先检查真实祖先 `overflow` 和后续兄弟绘制顺序；不要用继续减淡阴影掩盖层叠问题。
- 页头图标+文字动作使用 `createPageHeaderAction()`；除页头轻量动作外的常规按钮仍使用 36px 标准按钮。
- Inverter settings 的命令按钮必须检查共享 `primary / warning / danger / neutral` 分类、`.wd-glass-material`、36px 高度与右缘；Operation Control 同时检查统一宽度，切换 busy 文案后再次确认玻璃子节点未丢失。
- 操作日志需检查共享时间节点、统一字号、账户邮箱浮窗的内容宽度/居中/复制行为、多参数逐行和长文本换行；不得手写 `today` 或页面私有相对时间。
- 所有相对 / 绝对时间展示使用 `foundations/time.js`，并运行 `node tests/verify-time.cjs`。
- 共享改动跑 `npm run check` 与受影响的页面专项；视觉共享改动提供截图。完整 `npm test` 仅在用户明确要求时运行。
- 完成后更新 `docs/PROJECT-STATUS.md`、相关规范和用户要求记录，再生成追加存档。
