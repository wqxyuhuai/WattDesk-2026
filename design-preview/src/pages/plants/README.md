# Plants 页面功能说明

更新：2026-12-02

适用页面：`/plants?glass=figma`、`/plants/:id`、`/plants/:id/devices`、`/plants/:id/site`、`/plants/:id/site-v2` 与 `/plants/:id/faults|logs|tickets`

实现入口：`index.js`、`plants.css`、`detail.js`、`detail.css`、`energy-trend.js`、`statistics-charts.js`、`faults.js`、`faults.css`、`fault-data.js`、`devices.js`、`device-identity.js`、`connection-icon.js`、`devices.css`、`site-details.js`、`site-details-v2.js`、`data.js`

本文记录 Plants 页面当前**已实现**的功能、按钮行为、筛选规则、列表列、数据语义、路由与键盘交互。后续修改功能时，应同步更新本文和相关回归测试。

## 1. 页面边界

- Plants 是当前设计预览中的真实列表页，搜索、筛选、排序、列显隐和书签均在前端实际执行。
- 默认 `stub` 数据来自 `data.js` 的 46 条示例电站。继续使用 `preview-start.cmd` 的 `4173` 预览即可：打开本地 `/dev/api-login.html` 会把浏览器数据源切到 `test` 并建立测试会话，登录后 `/plants` 直接读取测试 API，无需重启或另起服务。
- 数据源覆盖和 Token 以浏览器 `localStorage` 为主存储，并镜像到同源 Cookie；刷新与同一浏览器新标签保持登录，标签存储被嵌入浏览器丢弃时仍能从 Cookie 恢复。旧 `sessionStorage` 会自动迁移。登录页的 `Use sample data` 会同时清除两处持久化并恢复样例数据。
- live 列表最近一次成功返回的 100 行和公司树按数据源缓存在 `localStorage`。整页刷新先同步恢复缓存行并保持可见，同时在后台重新请求测试 API；请求失败但会话仍有效时保留缓存。首次没有缓存时才在现有表格结构内显示 12 行骨架，不能显示居中的整页 `Loading plants…`，也不能让表格先消失再出现。
- live 列表当前读取测试环境第 1 页 100 条记录，并显示真实总数（当前测试账号为 1824）。搜索、Device / Connection / Running status 筛选和排序只作用于已加载的 100 条；caption 必须明确显示已加载数量和总数，不能把当前页描述成完整账号数据。
- live 模式显示真实 Company 筛选和 Company 列。筛选树来自 `/company/tree`；列表接口不含公司，首屏 100 条会通过单站 `/v2/plant/{id}` 的 `installerId / installerName` 非阻塞补取公司字段，未完成前显示 `--`。
- live 行只能读取 `plantId / plantName / plantProductType / software / SN / plantPower / comStatus / runningStatus / lastUpdateTime`。`plantPower` 的四个分量按官方列表顺序用 ` / ` 连接显示，不擅自相加。
- live 列表行、直接 `/plants/:id` 链接和刷新后的详情工作区会加载真实测试数据。
  当前包含单站资料、运行 / Overview、设备平铺列表、子系统详情、天气、Owner、
  Visitor、Statistics、Energy trend、Fault & warning、System log 与 Plant 级
  Service tickets；不能回落到本地样例。Inverter settings 继续是独立本地配置
  预览，写入边界见对应页面契约。
- 成功详情按测试数据源缓存最近 12 个电站快照。刷新先同步恢复缓存详情并后台
  校验；瞬时请求 / 鉴权错误不替换已有页面。首次无快照显示详情骨架，最终错误态
  的文字必须位于正文内容区中心，不能贴左显示。
- 后台详情校验返回时，如果设置页或设备弹窗仍在 body 下打开，必须跳过整页
  详情重绘，避免设置页被销毁后重新挂载形成“刷新再打开一次”的视觉跳动；不得
  只检查 `#overlays` 内的弹窗。
- Overview 命中缓存后的后台校验必须原位更新，不得重新执行整页 `renderDetail()`。
  Energy trend 保持当前挂载；Statistics 仅在日 / 月 / 年数据 revision 变化时
  更新内部图表；只有 Plant 身份、名称或设备结构变化才允许重建 Overview。
- Overview Operations 三卡读取真实测试数据：Fault & warning 使用 Ongoing
  事件，空数组时显示 `No ongoing faults`；System log 使用 `/plant/log/page`；
  Service tickets 使用 `/workOrder/list` 只显示最新一条；Overview 不显示 linked
  计数或 New ticket 加号，新增入口只存在于工单弹窗工具栏最右侧。
- Operations 三卡必须保留整卡 hover / 按压反馈，并以 `role="link"` 点击进入对应
  `faults / logs / tickets` 子页。三卡按内容自适应高度；无 Fault 和无 Ongoing
  Ticket 时保持同样的 `80px` 空态。Fault 为 1–2 条时只占标题栏与报错行所需高度，
  并在最后一行下保留 `10px` 内距；3 条以上才参与剩余高度分配；释放的高度始终
  交给 System log。三卡标题到卡片
  顶端的距离统一为 `12px`。Fault 活动行固定为 `30px` 行高、上下内距为 `0`、
  左右内距为 `16px`，内容列不增加额外 `row-gap`，相邻报错直接相接。无告警空态使用更淡的
  Quaternary 灰圆形对号，图标与
  文字垂直中心重合，间距 `8px`，整组在标题下方空白区域水平、垂直居中并上移
  `6px`；Service tickets 空态只保留文字、不加图标，卡高同为 `80px`，标题
  顶部 `12px`、标题行 `20px`、到正文 `6px`，提示文字在剩余区域内上下居中。
- 逆变器统计使用官方 `/pcs/statistics/daily` 与 `/pcs/statistics/total`，不再
  使用子系统实时详情内的日统计副本。若当天接口返回 0，则显示 0；累计 Savings
  使用 Total 接口的 `totalCost`。
- live 逆变器统计必须复用完整 `Day / Month / Year / Total` 视图、日期导航、
  Month / Year 的 `Separate / Combined` 布局和共享周期控件，不能退化成五张
  简表。Month / Year 的曲线数据使用 `/pcs/statistics/aggregate/list`。
- `/plants/:id` 是真实、可刷新、可进入浏览器历史的 URL；详情导航固定为 `Overview / Devices / Site details`。Devices 提供设备列表、命名、新增、替换、解绑和设置预览；可见的 Site details 使用 `/plants/:id/site-v2`，以 Hero + 全出血 Mapbox + 左右独立堆叠资料卡展示和编辑。旧 `/plants/:id/site` 仅保留为隐藏兼容路由，不再显示页签。test 模式已接入设备 SN 校验、绑定、命名、替换、解绑、固件升级，以及 Site details 基础资料、Owner、Visitor、权限和 Plant picture 上传 / 删除；生产 API、正式权限和硬件完成态尚未接入。
- Devices 内的 Battery 在有 `Module_balance_read` 且 `canModuleBalance` 为 true 时
  显示共享 Module balance 操作。该操作打开手动计划弹窗，读取
  `/ops/autoBalancePlan/module/info/{sn}`，按簇最多选择 2 个 BMU 并设置至少
  `1` 小时，提交到 `/ops/autoBalancePlan/multi/manual`；成功后保留 Devices 标签
  并在新标签打开 Module balance task center。
- Module / Cell balance 权限按钮在权限未知时透明占位，返回后只原位渐显，不得通过
  重绘设备行造成按钮闪烁。权限结果按 repository 缓存，登录、登出和密码变更时
  必须清空；操作按钮保持 `36px`，图标为 `18px`。
- 侧栏、顶部工作区标签、主题按钮属于共享 App Shell；本文只记录它们与 Plants 页面的衔接行为。
- `New plant` 当前只显示预览提示，不会创建电站，也不会打开创建表单。

## 2. 页面结构

从上到下分为：

1. 页头：标题 `Plants` 和 `New plant`。
2. 工具栏：搜索、筛选、列显隐、刷新。
3. 已应用筛选条：仅有筛选时显示，包含条件 chip、加号与 `Clear`；条带使用 `Backgrounds/Tertiary Elevated`，深色为 `#3A3A3C`、浅色为纯白，用于突出已应用条件。
4. 列表：固定表头、可滚动数据行；表头位于数据滚动区外并与表体共享列宽/横向位置，深色透明显示父面板背景，浅色使用与工作区面板相同的底色，不使用 `backdrop-filter`。
5. 空态：没有匹配结果或没有数据时显示。
6. 详情 Overview：进入 `/plants/:id` 时替代列表区域；顶部固定复用共享 40px 页头，面包屑为 `Plants / 电站名`，下方是胶囊页签和连续能量画布。

## 3. 按钮与可交互元素

### 3.1 页头

| 元素 | 触发 | 当前行为 |
|---|---|---|
| `New plant` | 点击、Enter、Space | 使用共享 28px `wd-page-action` 轻量文字动作，默认透明，hover / focus 显示浅灰胶囊。点击只显示全局 toast：`Plant creation is a preview in this build — no plant was created`，不会新增行或进入新页面。 |

### 3.2 工具栏

| 元素 | 触发 | 当前行为 |
|---|---|---|
| 搜索框 | 输入文字 | 立即按关键词过滤列表，不打开搜索结果浮层，不需要 Apply。 |
| 搜索清除按钮 | 输入框内有内容时点击 | 清空关键词并恢复受搜索影响的列表结果；这是共享搜索字段的清除按钮。 |
| `Filters` | 点击 | 使用共享 `toggle()` 打开筛选主浮窗；再次点击同一按钮关闭，第三次重新打开。有筛选时按钮右上显示 `7px` 蓝点。 |
| `Columns` | 点击 | 使用共享 `toggle()` 打开列显隐菜单；再次点击同一按钮关闭，第三次重新打开。当前列配置与默认配置不同时显示 `7px` 蓝点。 |
| `Refresh plants` | 点击 | 刷新当前本地列表配置；动画期间阻止重复触发。完整重置规则见第 7 节。 |

工具栏中的筛选、列显隐和刷新均使用共享 `36px` 圆形中性玻璃按钮。

### 3.3 已应用筛选条

| 元素 | 触发 | 当前行为 |
|---|---|---|
| 条件 chip | 点击主体 | 当前没有额外动作；具体操作入口是 chip 尾部的关闭按钮。 |
| chip 关闭按钮 `×` | 点击 | 移除该条件并立即重新计算结果。公司父级 chip 会一次移除该父级及其所有后代条件。 |
| `Add filter` 加号 | 点击 | 使用共享 `toggle()` 在加号下方左对齐打开完整筛选面板，再次点击关闭；内容与交互复用工具栏筛选面板。面板打开后固定在初始视口位置；新增条件导致 chip 换行或加号移动时，面板不跟着漂移。 |
| `Clear` | 点击 | 清除全部筛选条件，但不清除搜索词、排序、列显隐或书签。筛选条在最后一个条件移除后隐藏。 |

筛选 chip 只显示条件文字，不显示“类别：值”的长前缀。公司父级已选中时，只生成一个父级汇总 chip，不列出全部子公司。

### 3.4 表格

| 元素 | 触发 | 当前行为 |
|---|---|---|
| 可排序表头 | 点击、键盘激活 | 切换当前列的升降序；其他列沿用该列的默认方向。 |
| 数据行 | 点击非按钮区域 | 新建并激活 `/plants/:id` 详情标签，原 Plants 列表标签保留；默认选中设备顺序第一项。 |
| 数据行 | 行获得焦点后按 Enter | 与点击数据行相同。书签等行内按钮保留自己的键盘行为。 |
| 数据行 | `↑`、`↓`、`Home`、`End` | 在行之间移动 roving focus，不打开详情。 |
| 收藏按钮 | 点击 | 切换收藏状态，不触发行跳转；已收藏行移动到列表顶部，并用共享 FLIP 动效调整位置。 |
| `?` 电站名 | 点击 | 进入该电站详情；测试和当前实现将资料未全的电站也视为可进入的电站。 |
| `?` 电站名 | 默认显示 / hover / 键盘 focus | 接口返回空名称或字面量 `?` 时，均只显示单一 `22px` 圆形问号按钮，不得添加 info 图标；hover / focus 打开说明浮层。浮层支持移入，移入时不会自动关闭，离开后延迟关闭。 |
| 提示中的 `setup.` | 点击 | 打开对应电站详情，并关闭说明浮层。文案保持在同一段落内、带下划线；hover/focus 只变文字颜色，不加按钮底色。 |

Status 列中 `Normal / Attention` 的图标是 14px 不透明 CSS 遮罩，必须同时具有 `.plants-icon` 基础绘制类和对应状态色；`Unbound` 使用内联 SVG。三类状态都保持“图标 + 同色文字”，图标与文字间距 4px。

live 数据源中，收藏置顶状态在加载列表后由每条记录的 `focus` 字段初始化；详情页收藏按钮调用测试接口 `PUT /v2/plant/focus`，成功后同步当前详情、Plants 收藏组与 Home Following。请求失败时保留原状态并显示错误提示。Home 的 Following 继续读取同一 `focus` 字段，因此两个页面的收藏集合一致。

默认排序先分收藏组，再分普通组；两组都按 `Last update` 从近到远排列。`?` 名称只显示圆形问号控件，hover / focus 使用共享居中信息浮窗，浮窗里的 `setup.` 仍可进入详情。
后台通过单站资料补取 Company 时只原位更新对应单元格，不能周期性整表重绘；否则会把正在 hover 的 `?` 行替换掉，使浮窗失去锚点或悬停状态中断。

### 3.5 筛选浮窗

| 元素 | 触发 | 当前行为 |
|---|---|---|
| 类目 `Company`、`Device`、`Connection`、`Running status` | hover | 经过 `380ms` 意图延迟后打开对应二级浮窗。斜穿其他类目时不会立即误切换。 |
| 类目 | 键盘 focus 或点击 | 立即打开对应二级浮窗。 |
| 条件复选框 | 点击 | 立即应用或取消该条件，主浮窗和二级浮窗保持打开；重渲染后焦点回到同一复选框。 |
| 条件文字/图标按钮 | 点击 | 应用该条件并关闭筛选浮窗；不会通过这个入口取消已选条件。 |
| Company 展开箭头 | 点击 | 展开或收起该公司的子级；维护 `aria-expanded`。 |
| Company 复选框 | 点击 | 对当前节点及其所有后代执行三态切换：未全选时全选，已全选时清空，部分选中时补全。浮窗保持打开。 |
| Company 名称按钮 | 点击 | 若当前节点未被完整选中，选择其完整子树；随后应用并关闭筛选浮窗。 |
| Company 搜索框 | 输入文字 | 按公司名称即时过滤，只显示匹配节点；搜索状态临时拉平层级，不显示不匹配的父级。 |
| Company 搜索清除按钮 | 点击 | 清空公司搜索并恢复公司树。 |
| `Esc` | 在浮窗内按下 | 关闭当前浮窗。 |
| 浮窗外部 | 点击 | 由共享浮层控制器关闭。 |

## 4. 搜索

搜索使用共享紧凑玻璃搜索框 `createSearchField({size:"compact"})`，占位文案为：

`Search plants, installers or SN`

放大镜、清除按钮、玻璃材质和状态颜色全部来自共享字段；默认使用 `Labels/Secondary`，hover / focus 才转 `Labels/Primary`，Plants 不单独覆盖搜索图标。

搜索为大小写不敏感的包含匹配，搜索范围包括：

- 电站名称；
- 公司名称；
- 分销商名称；
- 安装商名称；
- SN。

搜索词会与全部筛选组同时生效：搜索条件与筛选组之间是 AND 关系。

## 5. 筛选

### 5.1 类目和选项

主筛选浮窗固定只有 4 个类目：

| 类目 | 选项 | 选项图标 |
|---|---|---|
| Company | stub 为 15 节点示例树，live 为测试 API 返回的真实公司树（当前 125 节点） | 无选项图标 |
| Device | `Inverter`、`BMS`、`Heater` | 无选项图标 |
| Connection | `Online`、`Partially online`、`Offline`、`Unbound` | 使用对应连接信号图标 |
| Running status | `Attention`、`Unbound`、`Normal` | 使用对应运行状态图标 |

`Plant type`、`Power`、`SN`、`Software version`、`Last update` 不再作为筛选项。

### 5.2 公司层级

当前公司树为：

```text
Wattsonic Energy Technology
├─ FE Energiesysteme GmbH (AC)
│  └─ FE Energiesysteme Nord GmbH
├─ Bischoff Energiesysteme GmbH
│  └─ Bischoff Service & Wartung GmbH
├─ Rheinland Energie Technik GmbH
├─ Alpenstrom Handels GmbH
│  └─ Alpenstrom Süd Service GmbH
├─ Energiekonzepte Deutschland GmbH
│  ├─ Elektro-Service Winkler
│  ├─ KSW Handwerks GmbH
│  ├─ Sonnenwerk Vertrieb GmbH
│  │  └─ Sonnenwerk Service Nord GmbH
│  └─ Nordlicht Solar GmbH
└─ Nordsee Wärmesysteme GmbH
```

公司树默认展开全部层级。每级缩进 `12px`，展开按钮和复选框均为 `16px` 方形命中区，箭头为 `12px`。

### 5.3 组合规则

- 同一筛选组内的多个选项为 OR：例如选择 `Inverter` 和 `BMS`，会显示包含 Inverter 或 BMS 的电站，不要求两者同时存在。Connection 和 Running status 同样采用“任一选中状态命中即可”的并集逻辑。
- 不同筛选组之间为 AND：例如 `Company = Wattsonic`、`Connection = Online` 必须同时满足。
- 搜索与筛选之间为 AND。
- 选择公司父级等价于选择该父级及所有后代公司。
- 复选框只改变条件，不关闭浮窗；条件名称按钮应用后关闭。
- 筛选即时生效，没有 Apply 步骤。

### 5.4 筛选浮窗布局和状态

- 主筛选浮窗宽度 `260px`，高度贴合内容。
- 工具栏筛选入口与 Columns 菜单右对齐。
- 筛选条加号入口在自身下方左对齐打开。
- 已应用筛选条使用 `Backgrounds/Tertiary Elevated` 实底形成层级；深色条带为 `#3A3A3C`，整条在斜向渐变面板上都必须可见；chip、加号和 `Clear` 继续使用各自控件表面。
- 表头使用独立表格并固定在数据滚动区外，列宽和横向滚动位置与表体同步；深色直接透出父面板背景，浅色继续使用主面板底色。滚动内容不会进入表头，也不得使用背景模糊。
- 工具栏搜索字段提高绘制层级，使玻璃投影覆盖后续筛选条 / 固定表头，而不是在两者交界处被裁成浅边。
- Company 二级浮窗宽 `288px`；Device、Connection、Running status 二级浮窗统一宽 `208px`。
- 二级浮窗是独立 Glass Surface，覆盖主浮窗内缘约 `12px`。
- 二级浮窗首项与一级类目行对齐；顶部空间不足时由共享定位限制在视口边距内。
- Company 列表最大高度为 `70vh / 520px` 中较小者；标题和搜索框固定，列表内容可滚动。
- 所有长列表使用共享滚动反馈，不显示原生滚动条。
- Company 列表启用共享上下弹性：顶部下拉和底部上拉使用完全相同的透明回弹面，空隙透出母玻璃；滑块随回弹缩短，标题和搜索框保持固定。
- Device、Connection、Running status 的选项内容距浮窗左缘约 `20px`，选项按钮内部文字再保留 `8px` 左内距；复选框、文字和 hover 背景不能贴边，浮窗宽度和底部位置不因该内缩变化。
- 一级类目右侧数量表示该类目当前选中的底层条件数；二级标题右侧显示 `N selected`。具体选项旁不显示数量。

## 6. 列表列与数据

### 6.1 列定义

| 顺序 | 列 | 默认状态 | 可排序 | 可隐藏 | 显示内容 |
|---:|---|---|---|---|---|
| 1 | 收藏 | 始终显示 | 否 | 否 | 书签按钮；默认只在行 hover/focus 或已收藏时可见 |
| 2 | Connection | 始终显示 | 否 | 否 | 仅图标，无表头文字；覆盖 Online、Partially online、Offline、Unbound |
| 3 | Plant name | 始终显示 | 是 | 否 | 电站名称；空名显示 `?` |
| 4 | Device | 显示 | 否 | 是 | 一个电站可含多个设备，按 `Inverter/BMS/Heater` 顺序以斜杠组合显示 |
| 5 | Power | 显示 | 是 | 是 | kW 数值，按规则显示正负号或无数据 |
| 6 | Status | 显示 | 是 | 是 | 运行状态图标和文字 |
| 7 | SN | 显示 | 否 | 是 | 设备序列号；完整值保留在 title |
| 8 | Firmware | 显示 | 是 | 是 | 表头显示 `Firmware`，菜单和无障碍名称使用 `Software version`；完整值保留在 title |
| 9 | Last update | 显示 | 是 | 是 | 相对时间；title 提供绝对时间 |
| 10 | Company | 默认隐藏 | 否 | 是 | 公司名称 |

Company 在 stub 与 live 中均默认隐藏，可从 Columns 菜单临时显示；live 数据加载不得自动覆盖该默认状态。`Plant type` 已不在列定义和 Columns 菜单中。

### 6.2 Columns 菜单

Columns 菜单显示 7 个可操作列：

`Device`、`Power`、`Status`、`SN`、`Software version`、`Last update`、`Company`

- 显示状态在文字前使用 Eye 图标。
- 隐藏状态使用 Eye Closed 图标，文字和图标进入较弱层级。
- 点击行立即显示或隐藏该列，菜单保持打开。
- 收藏、Connection 和 Plant name 是锁定列，不进入菜单。
- 列显隐只在当前页面会话有效，不写入 localStorage。

### 6.3 排序

可排序列及首次点击方向：

| 列 | 首次方向 | 规则 |
|---|---|---|
| Plant name | 升序 | `Intl.Collator`，支持数字自然排序 |
| Power | 降序 | 数值比较；空值始终排在最后，不受升降序影响 |
| Status | 升序 | Attention → Unbound → Normal；同级按名称排序 |
| Firmware | 降序 | 按版本号数字分段比较，不做普通字符串比较 |
| Last update | 降序 | 最新在前；相同时按名称排序 |

再次点击当前列会在升序和降序间切换。当前排序列显示方向箭头，并同步 `aria-sort`。

已收藏电站始终形成一个置顶组。置顶组和普通组内部都继续使用当前列排序；取消收藏后，该行立即回到普通组中的正确位置。

### 6.4 表格滚动

- 表头固定，只有数据区域内部纵向滚动。
- 纵向滚动使用共享圆角滑块；默认 `6px`，hover 变为 `8px`，支持拖动。
- 列表到达顶部或底部后继续拉动会显示弹性空白，松手后回弹，不产生真实额外数据；顶部与底部必须使用同一个主题表面颜色，不能出现一端更深或更亮。
- 桌面宽度下不出现表格横向滚动；可用宽度不足时表体自身允许横向滚动，页面整体不横向滚动。
- 行高为 `44px`；hover 或键盘 focus 使用整行圆角填充反馈。首末单元格的 `10px` 外角必须常驻，焦点离开后背景沿共享 `360ms` 淡出期间四个外角仍保持圆角。
- Device 列使用最短可读宽度，保留 `20px` 左内距，不在列尾留下大块空白；剩余空间优先分配给电站名和右侧指标列。

### 6.5 数据显示规则

#### 电站名称

- 有名称为 `Subheadline/Regular`，过长时省略，title 保留完整名称。
- 空名称显示为圆形 `?` 按钮，并用浮层解释当前资料状态。
- `?` 提示固定为 `This device is not currently associated with any plant. Please proceed with the setup.`，其中 `setup.` 是同一段落内的可点击下划线按钮。

#### Connection

| 数据状态 | 图标语义 |
|---|---|
| `online` | Online |
| `partial` | Partially online |
| `offline` | Offline |
| `unbound` | Unbound |

Connection 列不显示文字，图标的 `aria-label` 和 title 提供可读名称。

#### Status

| 原始数据状态 | 表格显示 |
|---|---|
| `normal` | Normal |
| `attention` | Attention |
| `offline` | Attention |
| `partially_offline` | Attention |
| `unbound` | Unbound |

Connection 与 Running status 是两个独立维度。Offline 和 Partially offline 在 Connection 图标上保留差异，在 Status 列统一归入 Attention。

#### Power

- `null` 或 `undefined` 显示 `--`。
- `powerSigned: true` 且值为正：显示 `+{数值}`。
- `powerSigned: true` 且值为负：显示 `−{数值}`。
- `powerSigned: false`：只显示绝对值，不带正负号。样例中的 Heater 使用此规则。
- 数值统一保留一位小数。

#### Last update

- 使用共享 `foundations/time.js`：`0–9` 秒为 `Just now`，`10–59` 秒为秒前，`1–59` 分钟为分钟前，`1–23` 小时为小时前，`1–6` 天为天前。
- 达到 `7` 天后显示本地 `YYYY/MM/DD HH:mm`。
- 排序继续使用原始 `updatedMinutes`，不受显示格式影响。
- 所有行在 title 中提供 `YYYY/MM/DD HH:mm` 绝对时间，并使用 `<time datetime>`。

#### SN 和 Firmware

- 内容缺失时显示 `--`。
- 有内容时 title 保存完整值。
- 列内容单行省略，不撑破列宽。

## 7. 刷新和重置

浏览器整页刷新与页面内 `Refresh plants` 是两件事：整页刷新复用缓存并后台校验测试 API；`Refresh plants` 是“刷新并恢复默认列表视图”，保留当前已加载数据。点击后：

1. 关闭当前浮层。
2. 清空全部筛选。
3. 恢复默认可视列，Company 保持隐藏。
4. 恢复默认排序：`Last update` 降序。
5. 刷新筛选和列按钮蓝点。
6. 让刷新图标转一圈，期间阻止重复点击。
7. 完成后显示顶部 toast：`Plants refreshed — filters and view reset`。

不会被刷新清除的状态：

- 当前搜索词；
- 收藏及其持久化数据；
- `prefers-reduced-motion` 设置。

## 8. 收藏

- 存储键：`wattdesk.plants.bookmarks.v1`。
- 存储内容：电站 ID 字符串数组。
- 收藏状态跨刷新保留。
- 默认未收藏的书签在行 hover/focus 时显示，已收藏书签始终显示。
- 点击书签使用 `aria-pressed` 表示状态，并阻止事件冒泡到整行。
- 已成组排行为使用共享 FLIP 动效，不改变列表滚动位置；`prefers-reduced-motion` 时直接换位。
- 切换后保留键盘焦点在原电站的书签按钮。
- 显示顶部 toast：`Following {name}` 或 `Removed {name} from Following`。
- live 测试模式只在服务端成功返回后切换视觉状态；按钮请求期间禁用，失败时不伪造成功。

## 9. 空态

### 搜索或筛选无结果

- 标题：`No plants match your search`
- 说明：`Try another name, installer or SN, or clear the active filters.`
- 按钮：`Clear filters`
- 点击按钮会同时清空搜索词和全部筛选条件。

### 完全没有数据

- 标题：`No plants yet`
- 说明：`Plants appear here once a device on the site is linked to a plant.`
- 不显示清除按钮。

当前样例数据不会产生“完全没有数据”状态，除非数据源改为空数组。

## 10. 详情路由与工作区标签

### 打开详情

- 点击任一列表行或资料未全电站的 `?`，打开 `/plants/:id`。
- 详情通过 `openRouteInNewTab()` 在新工作区标签中打开并立即激活。
- 原 Plants 列表标签保留。
- 新标签标题使用电站名称；空名称电站使用 `?`。
- 详情顶部复用 `createPageHeader()`，面包屑为 `Plants / 电站名`；父级 `Plants` 同时承担返回逻辑，未知 ID 的末级为 `Plant not found`。电站名旁的书签与列表共用 `wattdesk.plants.bookmarks.v1`。
- 收藏按钮紧跟电站标题，视觉间距约 `4px`，图标与标题垂直居中；按钮不挂玻璃材质。外层按钮保持静止，只让内部图标以中心放大：hover / focus `1.28`、按压 `1.38`，使用共享动效节奏且不能横向位移。
- 页头固定，下一行使用复用共享 `.wd-scope-control` / `.wd-scope-button` 的 `Overview / Devices / Site details` 页签；36px 胶囊、13px / 510 标签、4px 间距，未选中为无描边实体填充，选中使用共享内描边；标签行复用 Service 工具栏的上 `16px` / `14px` 留白且无底部分隔线。页签 hover `1.045`、按压 `1.09`；Devices 使用 `/plants/:id/devices`，可见的 Site details 使用 `/site-v2`；旧 `/site` 不显示入口。窄屏页签允许横向滚动。
- 范围页签的横向滚动容器为 hover / focus 预留上下各 `8px`：总高 `calc(100% + 16px)`、`padding:8px`，并用 `top:-8px` 与左右 `margin:0 -8px` 抵消；页签原位置、行高和横向滚动起点不变，上下描边不得被裁切。
- Overview 使用一张连续画布，水平内距 `32px` 并填满可用高度。只有一台设备时隐藏设备轨；多台设备按 `data.js` 当前设备顺序显示，默认选中第一项。切换后统计、日志、趋势和 `?device=` URL 同步更新。玻璃只用于可操作控件；状态条使用普通实体表面，Operations 三卡直接复用共享 `wd-discussion-card`。Statistics 和 Energy trend 不再使用卡片底或四周边框，只在各自顶部保留一条 `1px` 全幅不透明分隔，不画底部线。
- 运行状态、通信、天气、地点与本地时间组成横向上下文条；四项使用图标 + 值显示，完整字段名写入 `aria-label`。容器背景透明且无圆角面板。该条只占中间主列并停在 Operations rail 左侧。Operations rail 从状态条顶边开始，跨越上下文与 Energy flow 两行。下半区行间距 `16px`；Energy trend 位于 Statistics 上方，桌面、中等宽度与 `≤900px` 单列顺序一致。Inverter Statistics 保持 `>1320px / 224px`、`901–1320px / 300px`；Battery / Heater 内容较少，统一使用 `>1320px / 160px`、`901–1320px / 220px`，并将标题行收至 `28px`、标题到内容留白收至 `6px`，释放出的高度自动交给 Energy trend；`≤900px` 进入顺序流。内容网格填满剩余高度，图表容器与组底对齐。Energy trend 顶部内距 `20px`、底部 `0`。模块顶部分隔线为 `1px` 全幅不透明线，图表网格为 `0.6px` 非缩放描边，真实数据折线和时间轴默认可见。`≤900px` 改为单列 Flex 流，不能截断或重叠信息。
- `Energy flow` 删除标题和 `LIVE` 整行，只保留从容器顶边铺满的透明空舞台；内部设备、PV / Battery / Grid / Home 节点、连接线、读数和圆环均已移除，画布与舞台的渐变、背景、边框、圆角和阴影也全部删除，后续新设计确认后再接入。
- 逆变器默认显示 `Statistics / Today` 天视图：顶部横向分隔线下方排列 Energy、Savings、Self-powered、Current state 四组。通过 `statistics-charts.js` 按 lieflat-charts 的真实骨架生成：Energy 为 F6 Paired Rungs，Savings 为 L3 Barcode Lollipop 横置版，Self-powered 为 L10 Radial Patchwork；Current state 四行状态条。`>1320px` 四组单行并使用交错窄 / 宽列，`901–1320px` 改为 2×2 等宽组网格；组标题统一 `14px / 510`。Savings 与 Current state 的最终视觉沿用下方专用条目。Self-powered 的来源 kWh 优先使用真实 `solarToHomeKwh / batToHomeKwh / gridToHomeKwh`；三项均存在时按真实占比计算，合计为零则三项全部为 `0%`，不得用 `homeToday × percentage` 覆盖真实明细，合成仅作为直接字段缺失时的兜底。图表长度、扇区半径或刻度数量与数值成正比，不断轴；图表入场使用共享 chart motion token，减少动态效果时关闭。
- `>1320px` 时 Statistics 保持四组单行，Energy / Self-powered 使用窄列，Savings / Current state 使用宽列；中间宽度不再把逆变器统计切成 2×2 后增高到压缩趋势图。`901–1320px` 才使用 2×2 固定高度。Battery / Heater 统计由 `device-statistics.js` 提供同一外层标题与固定高度，不得恢复旧的 `136px` 摘要。
- Battery Statistics 使用线上 `GET /tsd/bat/statistic/{subSysId}`，采用严格 `1 / 1` 透明双列：左半区再分为左侧两行总充放电数值、右侧 Recent 30 days trend；右半区横排三项带实心语义图标的 Coal saved、CO2 emission avoided、Trees saved，每项 icon 在上、数值与标签在下。主值与环保值统一为 `18px / 590`，全部说明标签统一为 `Caption1/Regular`；双列中缝 `36px`、数据到趋势 `16px`、环保列表左内距 `28px`。三项环保图标必须使用 `home-assets/plants/statistics/` 下用户提供的 coal / CO2 / tree 面状几何，以主题色遮罩渲染。折线末点使用 `7px` HTML 正圆和 `1px` 主题背景色描边，禁止 SVG 非等比缩放把圆点拉成椭圆。Heater Statistics 使用线上 `GET /tsd/wattmate/statistic/{subSysId}`：Today 与 Total 是两个独立透明区块，各自拥有 Solar 占比圆环以及 Solar energy、Grid energy、Consumption ratio 数据；圆环到内容为 `36px`，标题 / 值 / 标签使用 `2px` 内部间距，三项指标采用内容宽度轨道并均匀分布，周期标题顶部以圆环顶部为绝对基准对齐。不能共用圆环、灰色底板或留下大块空白。软件版本、型号、运行状态、加热功率、系统数量等非统计摘要从该模块删除。子系统切换按当前实际产品 `subSysId` 请求并缓存 30 秒。
- Statistics 的 Today 周期控件只在最外层显示共享 36px 玻璃胶囊。中央 Today 触发区 hover / focus 只提升文字和图标颜色，不得再绘制内部 `Fills/Quaternary` 小胶囊底；左右翻页按钮保留各自的 hover 反馈。
- Self-powered 来源数据的最新规则覆盖上方本地派生描述：`solarToHomeKwh / batToHomeKwh / gridToHomeKwh` 都存在时，按三项 kWh 计算占比；三项合计为零则三项全部为 `0%`，不得补 100% 给 Grid。自供比例只计入 Solar + Battery，Grid 排除；只有直接明细缺失且家庭用电大于零时才允许本地合成兜底。
- Current state 使用四行 `label + pill` 状态条：左侧标题使用次级文字色，右侧胶囊内左侧状态、右侧功率。胶囊采用四档黑白灰，最亮的一档在顶部 Battery，向下逐级变深；胶囊内使用 `12px / 400` 白字，不能再加粗或引入品牌彩色。列表顶部保留 `8px` 光学留白，使首行中心与左侧统计首行对齐；四行在剩余高度内等比排布，窄屏也不截断。
- Current state 的功率先归一化再格式化：绝对值小于 `0.05` 时按零处理，必须显示 `0.0 kW`，不得出现 `−0.0 kW`；正负号只在四舍五入后仍为非零时显示。
- Energy 的 F6 Paired Rungs 采用四个点阵分组：`Grid` 和 `Storage` 各保留 Supply / Demand 双列；`Solar` 只显示 Supply 单列，`Site` 只显示 Demand 单列。每个圆点代表 `1 kWh`，顶部数值直接舍去小数，不做四舍五入。Supply 在深色主题使用前景白、浅色主题使用中性深灰 `#73726d`，Demand 使用共享 `Accents/Orange`；顶部点按安全步距放大到约 `3.35`，浅色 Supply 辉光必须低透明且中性。分类与数值使用 `12px / 600`，图例使用 sentence case，hover / focus 仍显示未截断的精确 kWh。画布使用与内容区同高的 `270×116` 比例，顶部不留 letterbox；数值区、图例和分类共同撑满高度，圆点按至少相切的安全间距排布。
- Statistics 最新列宽规则覆盖上文：宽屏使用七列 `窄 / 弹性间隙 / 宽 / 弹性间隙 / 窄 / 弹性间隙 / 宽`。窄内容为 `clamp(176px,11.8vw,205px)`，宽内容为 `clamp(289px,calc(27.2vw - 119px),720px)`，三条间隙使用同一个 `minmax(32px,1fr)`。Energy 必须从内容区左缘开始，Current state 在内容区右缘结束；三个可见模块间隙始终相等。`901–1450px` 的 2×2 和更窄断点继续使用等宽组网格。
- Energy SVG viewBox 使用 `0 0 228 116`，Self-powered 使用 `34 0 206 116`，裁去无效左右留白并让标题与图形实际内容左缘对齐。Energy 第一组双列点左侧保留约 `8px` 内缩；图例圆复用柱顶数据圆半径，文字 `12px / 600`，两组图例间至少保留 `6px`。配对方向浮窗回到当前柱组正上方，以最高柱顶数值为纵向锚点，底部至少留 `5px`，并在模块边界内夹取。
- Statistics 材质增强只改图表本体：颗粒分别裁切在 Self-powered 底扇区、Savings 轨道和 Current state 胶囊上，不使用覆盖整块图表的矩形噪点层。Self-powered 增加收缩后的中性白光、中性径向底盘渐变，以及底环/数据环共享的左上亮、右下暗中性渐变描边；Savings 轨道使用颗粒和透明渐变，Energy 顶点使用双层短距离辉光，Current state 胶囊使用颗粒与大范围从左到右水平高光且不得有描边或任何内/外阴影。圆环光不得带色相或被裁切，玻璃浮窗保持原材质并位于图表材质上方。外层 Statistics 仍是透明直接展开布局，`background-image:none`、无边框、无圆角、无投影，也不在页面底部复制存档面板。
- 已废弃方案，不得恢复：Self-powered F4 外圈图标 / 刻度环。当前最终实现是下一段的 L10 Radial Patchwork 扇区。
- Self-powered 最终按参考图改用 `lupi-gallery.html` 的 L10 Radial Patchwork 扇区语法，替换此前的 Tick Donut / 外圈图标：三项等角分槽，每项先绘制一条浅色、固定全长的底扇区，再叠加数据扇区；数据半径按 `14 + 42 × 百分比 / 100` 计算，不把最大值归一化为满长。底扇区和数据扇区使用同一套低强度中性细描边与短距离辉光，底环更弱、数据环略清晰，扇区之间保持内外同宽的 `5` 单位空隙。名称与百分比全部放在底盘外侧并与扇区保持距离，中心保持留空；每根引导线使用三节点折线：先从数据扇区外缘斜向引出，到标签高度后转为足够长的水平尾段指向文字，不能退化成单根直线。数据扇区使用三级浅灰。hover / focus 时对应扇区外扩 `2.5` 单位并显示侧边共享玻璃浮窗，浮窗写来源、百分比和 kWh，不覆盖扇区。
- Self-powered 最新规则覆盖上文：深色底扇区降为前景色 16%，浅色降为 8%；浅色数据扇区改为 `#BEBDB7 / #91908A / #666560` 三级灰阶以保证可辨。来源按占比降序排列后，外置标签与三节点引导线必须跟随扇区槽位，不得按 Battery / Solar / Grid 的固定来源 ID 绑位置；单一来源占满时也不能交换标签或让引线交叉。外置百分比使用 `14px / 600`、来源名使用 `11px / 600`，均使用模块次级灰而不是纯白，两行基线间距保持 `15` 个 viewBox 单位。完整底扇区都是 hover / focus 热区，不再只响应实际数据半径。浮窗仅显示 `7.8 kWh` 这类数值与单位，并跟随鼠标定位在指针上方约 `13px`；键盘 focus 回到对应扇区中心锚点。
- 图表读数浮签复用静态共享 Glass Surface（`.wd-glass--surface` + `.wd-glass--static`），由 `detail.js` 随图表明细一起挂载，不使用页面私有背景。浮签根据当前 hover / focus 行线条的真实屏幕位置动态上移，左缘与线条起点对齐，Savings 使用标签与金额同一行的布局并与线条保留 `6px`；同时避开标题、总额。若上方浮签会与总额碰撞，Savings 浮签自动翻到线条下方，并继续保持 `6px` 净空。文字内容单独放在 `.plant-overview-chart-readout-copy`，切换数值时不能替换 `<output>` 的全部子节点，否则会删除玻璃材质；回归覆盖共享材质、无局部底色、线条间距、左缘对齐以及 1440 / 1519 / 1640 三个宽度的文本覆盖关系。
- Savings 最新设计覆盖上方旧版 L3 呈现：四行改为铺满内容宽度的响应式胶囊轨道，不再使用固定比例 SVG。每行包含 `2px` 半透明描边、`999px` 胶囊圆角、左侧 `12px / 400` 来源标签、`16px` 灰色数据轨道、轨道内整数定位的 `12px` 起始点和 `16px` 末端圆点；两个端点都用内联 SVG circle 绘制以保持平滑边缘。轨道使用低透明颗粒和可见水平渐变。右端空心圆使用圆内描边，外缘严格落在 16px 画布内，不使用阴影、投影或外扩描边。最大值使用实心端点，其余保持空心，深色轨道与空心内部统一为 `#4d4d4d`，消除线帽接缝；浅色按主题派生。轨道右端使用平切并藏在端点圆下方，避免线帽外露；最小轨道宽度为 `24px`，使最短数据的两个端点接近但不重叠。轨道有效长度另预留 `6px` 尾部净空，使最长值端点与行框右侧的留白约等于轨道上下留白。标题右侧改为与标题同级的 `total: kr 12.48`，并与行容器右缘精确对齐。来源文案按 Figma 固定为 `iStorage > home / iStorage > Grid / Solar > home / Solar > grid`；轨道长度仍按各自 kr 相对最大值的真实比例计算，不能用设计稿示意位置覆盖数据。hover / focus 继续显示共享玻璃读数。
- Statistics 周期控件使用 `components/segmented-control.js` 的玻璃单选模式：`Day / Month / Year / Total`。Day 显示日历月网格，Month 显示 12 个月，Year 显示 9 年网格；选择粒度本身不提交，日期/月份/年份被确认后才更新视图。月视图使用 F2 Hairline Line 小多图，年视图使用 F1 Rung Bars 的月度聚合小多图，二者固定 `Home Usage / Solar Energy / From iStorage / Grid Usage` 四项；Grid 使用 Purchase / Injection 双方向柱。Total 显示八项累计指标、可见金额的 L3 Savings 和独立 defs 的 L10 Self-powered。所有视图一次性挂载并按模式显示，避免反复重建玻璃浮窗；切换入场使用共享 panel/chart motion token，减少动态效果时不播放。示例数据按日期键确定性派生，不代表后端聚合。
- 月、年视图在时间控件左侧增加 `Separate / Combined` 36px 共享玻璃分段开关，Day 与 Total 不显示。Combined 使用一张共享时间轴叠加 Home Usage、Solar Energy、From iStorage 三条 F2 发丝线和 Grid Purchase / Grid Injection 两组方向柱；月模式为当月逐日，年模式为完整年份逐日（平年 365 点、闰年 366 点），不是 12 个聚合成月点。绘图区必须从内容列最左缘铺到最右缘：SVG 使用 `preserveAspectRatio="none"` 拉伸几何，Jan/Jul/Dec 轴标签放在独立的 HTML 覆盖层，避免文字被横向拉扁。所有历史折线使用平滑三次贝塞尔路径，不得保留硬折角；超过 120 点的全年密集序列对可见路径使用 7 天加权平滑，但 hover / focus 和 `aria-label` 必须返回当天原始值。鼠标或键盘聚焦单日时在共享玻璃浮窗中一次列出五项读数。周期或布局刷新失败时保留上次成功图表并显示 `Update failed · Retry`。统计图表统一按图分组入场：`--wd-motion-chart` 使用 `900ms`，图内标记从左到右通过 `clip-path` 揭示，每个标记仅递增约 `3ms`，四个并列小图之间约 `28ms` 起始差，整体首尾启动差不超过约 `110ms`；减少动态效果时关闭。
- Statistics 图表字体不应继续使用 8–10px 的展示级字号。共享 readout 标签为 `12px / 16px`、数值为 `13px / 17px`；History 轴、Combined 图例和日期标签统一 `12px`；Self-powered 来源名 `11px / 600`、百分比 `14px / 600`；Savings 可见金额 `12px`。年图不再绘制柱顶常驻峰值数字，数值只在浮窗中出现。History 浮窗整体上移；Combined 的五项读数使用两列摘要，浮窗底部停在绘图区上缘之上。空间不足时增加浮窗内距、提高行高或让图例换行，不缩小文字。
- Savings 行框默认与 hover 都使用前景色 12% 透明度的淡描边，hover 不再切换到更亮的 `--chart-muted`；键盘 focus 使用 `--chart-muted` 的 1px 外轮廓。hover / focus 的玻璃浮窗只显示两位小数金额，不重复来源名称或 `kr` 前缀；完整来源和金额继续保留在行级 `aria-label`。
- Savings 浮窗最终显示金额和单位（例如 `kr 5.99`），不再显示来源名称。
- 深色 Savings 左端点使用 `#a6a6a6`，比 `#4d4d4d` 轨道清楚更亮但低于主文字和右端主体；浅色仍由主题前景墨色派生。
- Savings 的四项金额全部为 `0` 时不得把第一行提升为实心最大值端点；所有行继续显示普通空心端点。只有最大金额大于零时才允许一条实心端点。
- `Energy trend` 位于 Statistics 上方，使用顶部 `1px` 全幅不透明分隔、顶部内距 `20px`、底部 `0`，并通过真实测试时序渲染。默认指标来自 legend `defaultShow`，数据来自 `/plant/subSys/tsd/list`。不显示可见标题和标题旁参数行；左侧动作组先显示系统切换（存在时），再显示 `Cells / Metrics`，右侧放时间导航、日期、Reset、`20px` 导出和 `13px` 全屏。Inverter 使用线上分组 Metrics；Battery / Heater 使用扁平列表和 `220–280px` 读数。Cell、Balance status、簇过滤、设备号、采样、Realtime、Fault、换机、标签、全屏拆分与导出边界只以 [Energy trend 功能契约](../../../../docs/ENERGY-TREND.md) 为准。全屏进入保留约 `200ms` 轻缩放与模糊；退出先恢复真实 grid，再用 `120–160ms` 快照原地淡出，不得继续使用旧的全屏模糊退出。
- `2026-12-01` 多序列曲线布局：先按单位共享 scale，再对近似重合的系列分配对称竖向 lane 和压缩 amplitude；Inverter、Battery、Heater、Cell 共用，曲线使用平滑 cubic 且 null 断线。hover 浮窗和拆分图沿用同一 y 映射，但显示原始值。
- `2026-11-30` Energy trend 时间缩放条复用 Inverter settings SOC 范围条：`24px` 透明命中区、默认 `4px` / hover 或手柄 focus 时 `8px` 的中性灰轨道与灰色选中区间、`16px` 共享玻璃双端手柄、点击最近端点、连续拖动、松手刷新、方向键 / Page / Home / End，以及跟随手柄的 Glass 时间浮窗；手柄 focus-visible 不绘制黑色外圈。下载 / 导出图标使用 `20px`、全屏图标使用 `13px`；绘图区下移 `7px`，使图表框上 / 下留白约 `7 / 8px`；缩放条下移 `8px`，时间标签位于 `top:14px`，缩放条到时间约 `5px`。标签行下外边距 `4px`，标签胶囊及新增按钮间距 `8px`。Fault 叠加只显示红 / 橙事件区间条，无标题、空态文字或灰色底板；事件条使用不参与布局的绝对叠加层，没有可见事件时隐藏，显示与隐藏不得改变图表、缩放条、标签或 Statistics 几何。事件浮窗挂在 portal，左侧字段名与右侧值统一使用主文字色，并通过 `placement:"above"` 放在线图上方。打开事件浮窗时清除折线读数、十字线和固定状态，悬停事件条期间 pointermove 不得重新打开读数。替换设备图标位于绘图区垂直中心，竖线贯穿绘图区。该规则覆盖此前“拖动完整窗口平移”、两者均为 `16px`、旧 `4px` / `10px` 标签间距和旧纵向位置描述。
- `2026-12-01` Statistics / Energy trend 两条顶部线声明高度均为 `1px`，桌面左右各外扩 `32px`、窄屏各 `16px`、移动端全屏 `18px`，并使用同一不透明 `--plant-overview-separator-color`。元素保留 `2px` 透明 border 作为布局占位，可见线由 `top:-2px` 的 `::before{border-top:1px solid}` 绘制；不能删掉透明轨，也不能改回 `height:1px + background`。DPR 1.5 下实际 used value 为 `0.666667 CSS px = 1 physical px`。
- `2026-11-30` Fault 叠加中的并发报错按区间分配泳道：同一时段重叠的事件向下展开为多行，不重叠事件复用空余行；Fault 容器固定 `28px`，泳道增加时只缩小每个事件条并均分行距，每行绘制轻量虚线引导，但继续使用绝对叠加，不推动图表、缩放条或 Statistics。
- `2026-11-30` Metrics 最终宽度上限 `1150px`，从触发点向右展开后使用共享 `offsetX:-30` 左移一个圆角距离并保持在主工作区内；卡片为无描边、`5.5%` 中性墨表面，`Clear / Select all` 左侧与首卡内容线对齐。组头图标、组标题和子组标签统一使用 `Labels/Secondary`；子组标签 `11px / 590`，选项 `13px / 510`，所有选项与 `Inverter_GridL1/L2/L3` 标签必须完整显示。接口 `groupName` 优先决定卡片归属：`Inverter Frequency` 在 Backup Load 第二行，`Grid Frequency` 在 Inverter AC 第三行。`dgLight=0` 隐藏 Genset；单电池 `bat2PowerTotal` 显示为 Battery Total Power 并位于首行。浏览器专项同时断言图标不是透明、组标签与图标同色、无文本省略、无卡片描边、动作行对齐和浮窗工作区定位。
- `2026-11-30` 分图入口统一先进入全屏再创建分组卡片。主图与所有有数据的拆分卡共享同一时间域、唯一时间轴和 hover 索引；任一图触发时，全部对应图表同步十字线、交点与紧凑组内浮窗。唯一时间轴与首排卡片必须保持净距；拆分卡放大 / 关闭图标为 `15px`，组指标浮窗最大 `500px`。Fault 容器固定 `28px`，单泳道最大 `14px`、多泳道自动变细；Status 拆分卡复用相同泳道并在卡片顶部绝对叠加。
- `2026-11-30` 全屏进入 / 退出使用共享短动效：进入约 `200ms`，退出 `120–160ms`。宿主背景始终保持不透明，只对 section 做轻缩放与 `7px` 模糊，不能对整块做透明度淡出；结束时恢复原布局和焦点。全屏状态、图标与无障碍属性立即更新，`prefers-reduced-motion` 下直接切换。
- `2026-11-30` 拆分卡只存在于全屏模式。普通 Overview 不保留常驻分图；点击分图入口直接进入全屏，退出时清空分组、放大状态及浮层并恢复单主图。
- `2026-12-01` 全屏拆分网格按数量自适应：1 张满宽，2 张等宽均分，奇数最后一张跨整行；可用高度在行间等分，默认卡片等高并撑满到底部，不得保留基础 `244px` 高度。拆分浮窗必须保留共享 `.wd-glass-material`，只替换内部 body，并用 `.wd-glass` 匹配特异性设置 `isolation:auto`；卡片 hover 不得改边框颜色。主图与拆分图数据线统一 `1.6px`。
- `2026-12-01` Battery / Heater 的 Metrics 改为约 `340px` 的扁平单列：不渲染 `.plant-trend-group`、组头或分图入口，指标顺序直接沿用 `/seq/chart/config/legend/list`。已知字段使用线上前端可读名称，未知字段回退接口 `legendName`；折线读数同样单列且顺序一致，但按内容自适应为约 `220–280px`。Inverter 的四列组卡保持原规则。首次绘制前还要按 `defaultShow` / `defaultFieldIds` 过滤 `currentSeries`，避免菜单默认勾选 6 项时图表仍出现全部 11 条。
- `2026-12-01` Battery Metrics 在该扁平列表中增加混合行：SOC、Voltage difference、SOH、Power、Fault & Warnings 等独立项整行；相邻的 CCL/DCL、Max/Min Cell、Current/Voltage、Max/Min Temp、Total Charged/Discharged 两两等宽。配对不改变接口顺序，也不跨过其他指标搜索；Heater 继续每项一行。
- `2026-12-01` Battery 接入线上 `dataType=2` Cell chart。系统选择中出现 `(Cell)` 条件后，`Cells` 菜单固定为 Module voltage / Cell voltage / Balance status / Cluster SOC / Module balance，当前簇模块最多选择 3 个，默认 Cell voltage + Cluster SOC 和首个模块。每模块 24 节电芯按独立曲线显示，请求 `POST /tsd/bat/cell`；Cell 读数按模块卡显示 Cluster SOC、Module Voltage、可选 Module balance 和两列 24 节 Cell，均衡 Cell 在原行使用柔和红色底高亮，不另建 balancing cells 列表。Balance status 请求 `POST /tsd/bat/cell/balance`，使用主图上方 64px 状态轨；状态轨不显示左侧标题，只用一个个水平线段表示连续均衡区间，不使用 0/1 折线，悬浮显示不含表头的 `Balance Function` 列表，Cell 名与合并时间范围分两列。Cell 导出使用 `BATTERY_MODULE + bmuSns`；多簇 Battery 的簇选择收进左侧 `System / Cell` 分段控件，默认未过滤的 System；System 右侧小三角打开共享菜单，选项依次为 `System / Cluster #1 / Cluster #2...`，选择后按钮显示簇名并在普通时序 / 导出附 `bcuSn`，回到 System 时清空 `bcuSn`。Cell + Realtime 显示最新模块电压、均衡状态和全部电芯值。
- `2026-12-01` Energy trend 的 SVG 路径通过共享 `createSampledSmoothPath()` 按图表像素宽度采样到最多 `1200` 点，保留每段首尾、局部极值和 null 断线；原始数据继续用于 hover、浮窗和导出。时间轴标签按时钟 / 多日类型自适应为最多 `6 / 5` 个且不得重叠。Realtime 轮询不重播折线动画，辅助数据只阻塞 `320ms`，hover 与轴重排按 rAF 合并。
- `2026-12-01` Energy trend 最终线上补对：Battery 极值同时保留 `deviceNumbers`，主图和拆分图显示 `value + unit(deviceNo)`；Battery / Heater 使用线上完整名称、单位和语义色，例如 `SOC(%) / Max. Cell(V)(ID) / Power(W) / Heating Power(W)`。Metrics 未改指标就关闭时不请求，新的周期 / 系统 / Retry 请求取消旧定时器；超过 `24` 条线改用一次 line-group 揭示；刷新失败清除旧 SVG、读数、Fault / 换机层、Cell 快照和拆分卡，隐藏旧 Balance 轨并禁用导出。删除当前标签后恢复应用前指标。时间格式化器按站点时区缓存。
- `2026-12-01` Cell 读数浮窗按模块数使用 `520 / 620 / 720px` 宽度；模块大卡完全取消外描边和边缘光影，仅保留背景与 `7px` 底部圆角。Cell 两列均分，中缝约 `10px`、纵向无行间空白，每个小矩形保留底边；均衡态四角统一 `5px` 圆角。Balance Function 浮窗使用 `max-content`、最大宽 `440px`、body 最大高 `285px`，贴近状态矩形顶部约 `8px` 并内部滚动。
- `2026-12-01` System / Cluster 菜单的当前选中项使用共享 `selection/check-circle.svg` 圆形对勾，不再使用普通 tickle 勾线。
- `2026-12-01` System / Cluster 菜单不得传 `offsetX:0`；有限 offsetX 会关闭共享宽浮窗的自动外移，菜单应按 `radius:30` 自动向左外扩。
- `2026-12-01` Balance 浮窗先隐藏测量最终坐标再显示，CSS 不得保留默认 bottom 锚点，避免首帧在上、随后跳下的闪烁。
- `2026-12-01` Balance Function 移除 `CELL / FROM / TO` 表头，Cell 与合并时间范围两列展示；同日结束时间只显示 `HH:mm`，跨日才显示完整日期时间。
- `2026-12-01` System / Cluster 菜单只在多个簇时显示；0 或 1 个簇时只保留 System 和 System/Cell 分段，不显示 caret 或单簇选项。
- `2026-12-01` Energy trend 固定读数关闭按钮使用 `20px` 圆形玻璃宿主和 `10px` X；plot 的拖动捕获忽略读数内部交互，确保关闭点击有效。
- `2026-12-01` Energy trend 系统控件位于指标按钮左侧；恰好两个条件时使用共享 `createSegmentedControl()` 显示 `System / Cell`，超过两个才使用共享 Select。控件宽度按内容自适应，右侧时间导航、周期、导出和全屏组成独立尾组。
- `2026-12-01` 左侧动作组顺序最终为系统切换 → `Cells / Metrics`。切换期间保持同一 Segmented Control DOM，指标按钮宽度与文字使用 `280ms` 共享内容生长 / 淡变。Cell 菜单上下两组选项统一使用指标行样式，模块三列显示且最多保留最后点击的三个。
- `2026-12-01` Energy trend 多系统 Select 使用共享 compact 字体 `13/510/18`，浮层 `align:"start"` 并采用 `max(triggerWidth,200px)` 宽度。通用浮窗按 start / end / outside / center / match-width 语义选择，不得写零散水平像素偏移。
- `2026-12-01` Plants Overview live 设备轨按实际产品实例生成，同类多台 Battery/Heater 不聚合。按钮携带 `data-subsystem`，URL 使用 `device=<type>&subsystem=<subSysId>`。当前产品只加载自身 Energy trend 条件，因此单台 Battery 内部只有自己的 System/Cell；刷新、面包屑和子页返回保持产品选择。Devices 页与 Overview 使用同一批实际产品。
- `2026-12-01` Energy trend 图表固定占用主绘图网格行，Tags 隐藏时也不能被 CSS Grid 自动排入上方小行。所有无数据 / 错误 / 加载占位使用 `--plant-overview-state-padding:24px` 和 `--plant-overview-state-offset-y:20px` 在完整图表内居中；拆分图空态使用相同 padding、偏移为 `0`。
- `2026-12-01` Energy trend 长标签在宽度动画中必须保持单行：文字按钮使用 `flex:1 1 auto`、`min-width:0`、`white-space:nowrap`、`overflow:hidden` 和 `text-overflow:clip`。共享 `.wd-glass` 宿主上的 `overflow:visible!important` 不得被局部规则覆盖；快速选中 / 取消长标签时，只能暂时裁切文字，不能折行或压住设置图标。
- `2026-12-01` 全屏浮窗要留在 hover 竖线旁边并避开曲线交点：纵向在图表 / 拆分卡内居中，横向按曲线走向选择左侧或右侧；主图 / 多指标卡保持约 `10–12px`、单指标卡 `6px` 间距。浮窗不能吸底或漂到图表外缘，必须限制在图表或卡片内部。
- `2026-11-30` Energy trend 的读数浮窗不随指针 Y 上下移动；按 Metrics 卡片分组，组顺序和组内字段顺序与 Metrics 保持一致。列数按数据量自适应为 1–4 列，同组过长时可在列尾续排到下一列并重复组头，完整列出全部选中值，不再显示 `+N more selected`。浮窗优先位于图表上方，横向限制在绘图区内，避免被左侧内容裁切并保证十字线可见；高度上限为视口可用高度。主折线保留线上语义色并使用 `.72` 不透明度。名称使用共享 `--plant-overview-ink-secondary` 灰阶 `12/510`，必须单行完整显示，禁止纯黑/纯白、换行和 ellipsis。时间使用 `YYYY/MM/DD HH:mm:ss`，名称使用线上完整 `name`；当前时刻竖线 `1px` 主文字色实线，离开绘图区时通过 SVG `hidden` 属性隐藏。非等比图表的交点使用补偿后的 `ellipse rx / ry`，屏幕保持正圆。色点 8px、无阴影、1px 细描边。周期按钮按完整日 / 月 / 年显示，前后切换按日历单位；轴首尾绑定查询边界并显示精确秒。范围条高度与圆角使用共享 `360ms` ease-in-out；标签整颗胶囊均可点击。日历底部另保留 `10px` 净距。
- `2026-12-01` 上一条读数规则的色彩部分更新为：浅色主折线 `.72`，深色按字段原色提升到最低亮度 `.64` 并使用 `.82` 不透明度；其余读数、时间、交点和胶囊规则继续有效。
- `2026-12-01` Tag Add / Edit 弹窗统一使用共享窄版 `640px` 宽度，窄视口以 `calc(100vw - 40px)` 收边。两者删除说明副标题；Add 使用加号、Edit 使用编辑铅笔标题图标，共享标准 `40px` 中性底托，Tag 专用 glyph 固定 `18px` 而不是普通 Modal 的 `22px`。Tag name 改为外置标签 + `36px` Adaptive 输入面，打开时不自动聚焦。正文左右 `22px`、底部无额外留白，选择卡片与 Metrics 菜单共用无描边卡片、组图标、`11/590` 组标签、`13/510` 选项和页签式选中态（`--wd-fill-primary / --wd-label-primary / 1px --wd-label-quaternary`）；共享滚动组件直接传 `railGutter:4`，以默认 `10px` lane 自动得到 `right:-14px` 放入正文右槽，不覆盖 viewport。Tag 选择区默认启用共享顶部 / 底部回弹，页面不得退回 `elastic:false`。选择区按真实卡片行高最多显示两整行，底部不会露出半卡或多余空白，第三行起滚动查看；弹窗卡片按自身内容高度贴合，不被同排较高卡拉伸成空白底面。Edit 的 Delete 位于标题栏右侧关闭按钮前，底部只保留居中的 Cancel / Save。
- Fault & warning 子页默认采用电站视图 `All systems`，可筛选 Inverter / Battery / Heater。页面铺满右侧工作区，不套外层小卡片；宽屏内容最大 `1320px` 居中。页头只保留 `Fault & warning`，内距为 `24px 0 24px 18px`，标题文字与左侧卡片内容线对齐，字重为 `590`。系统筛选器外框与卡片等宽，内部文字左内距为 `17px`，下方留白 `20px`；展开菜单与筛选器同宽、同左缘。事件以 Ongoing 在前、Closed 在后排序；Closed 再按开始时间月份倒序折叠，所有月份默认收起。列表沿用线上结构，只保留事件标题、类型与四位代码、系统名与设备 SN、时间，并用类型、设备、时间图标辅助扫读；事件标题为 `15px / 510`，时间不显示 Start / End 文案，同一天的 Closed 范围显示为 `日期 开始 – 结束`，跨日才重复两端日期，颜色与设备一致。Ongoing 事件合并为一张卡，Closed 月份摘要与当月事件合并为一张卡，记录间分割线使用选中行填充色且 hover 时隐藏相邻白线，月份卡间保留 `8px`；分组标题到卡片为 `8px`，Ongoing / Closed 两组间距为 `26px`，分组标题、月份标题和事件行统一 `18px` 左右内距，事件行上下内距为 `12 / 13px`，代码徽章图标间距为 `2px`、数字为标准字体 `11px / 510`，状态标题不显示重复数量。Ongoing / Closed 标题统一深灰；月份箭头复用共享 disclosure 旋转动画，折叠朝右、展开朝下；Closed 的实心圆对勾使用 `11px` 绘制盒，与 `13px` 的 Ongoing 状态图标保持相近光学大小。键盘方向键只在可见事件和月份按钮之间移动，折叠事件不进入焦点序列；筛选后自动选中的 Closed 月份会同步展开。Ongoing 分组、Closed 月份和右侧详情统一复用共享 `.wd-discussion-card` 材质；详情卡内距为 `36 / 40px`，详情列顶部无额外留白、底部保留 `12px`，`Event {code}` 使用 `590` 字重，事件标题与简要说明共用一个连续 `2px` 左侧强调线，字段标签与 Explanation / Corrective measures 标题统一使用同色图标和全大写文字，字段图标必须先经 `masks/` 不透明遮罩保证与文字同色；Explanation 正文与 Corrective measures 列表正文使用主文字色和 `15px / 22px`；Ongoing 状态文字与 `16px` 内三根 `3px × 12px` 信号柱使用事件类型色，Fault 为红、Warning 为橙，以 `1100ms` 周期和 `180ms` 错峰呼吸，reduced-motion 时静止；Closed 详情状态只显示文字；`Not ended` 与字段标签使用次级色，有真实结束时间时 Ended 使用主文字色；Closed 与 Corrective measures 使用实心圆对勾。桌面为列表 / 详情双栏，窄屏上下堆叠，点击事件后详情自动进入可视区域；减少动态效果时直接定位。Overview 与子页共用 `fault-data.js` 的同一事件来源。完整 DTO、接口参数和验收见 [Fault & warning 功能需求](../../../../docs/FAULT-WARNING.md)。
- Fault 默认选中规则覆盖上面“筛选后自动选中”的描述：存在 Ongoing 时只自动选中
  第一条 Ongoing；没有 Ongoing 时不选中 Closed，所有月份保持折叠，详情区居中显示
  `No ongoing faults`。已有 Closed 月份索引时不得再显示列表空态。
- `2026-12-01` 以下规则覆盖上一条中的整页入口、页头尺寸和详情 `12px` 底部留白：Fault & warning 从 Overview 卡打开 route-backed Modal，底层 Overview 保持挂载；规范 URL 仍为 `/plants/:id/faults`，刷新恢复弹窗，关闭后返回原 `device / subsystem`。弹窗复用共享 `createModalDialog()`、Depth Reveal、Glass Surface 和焦点管理，宽 `1364px`、高最多 `900px`，左右内距 `22px`，内容列最大 `1320px`。标题只在 Modal 标题栏出现一次；详情卡右缘和底部留白与关闭按钮一致为 `22px`；左侧列表填满弹窗底部，并于最后约 `14px` 渐隐进 Glass Surface 底缘高光。列表与详情滚动轨道都通过 `railGutter:4` 放入外侧槽位。
- `2026-12-02` Fault & warning 的 test / live 数据使用 `ongoing/list`、`complete/group`、`complete/month/list` 三段接口；系统筛选带当前 `subSysId`，月份事件只在展开时请求。首次只渲染当前展开月份，错误态显示共享 Retry。`logType=3` 为 Fault，其他为 Warning。站点时区统一覆盖 Fault、Overview 日志、趋势、Site details、固件日期和 Plants 绝对更新时间。
- 上述 Fault 弹窗和 Overview 的代码徽章统一使用 `fault-code-badge.js`，只显示事件类型图标与四位代码，不显示 `F/W` 字母前缀。
- `2026-12-02` Plant context 在桌面优先保持状态、通信、天气、地点与本地时间四项同一行；`901–1450px` 不得再强制两行，只有 `≤900px` 顺序展开。状态和通信必须复用 Plants 列表的 `HEALTH_META / CONNECTION_META`、glyph 与语义色，文案为 `Attention / Normal / Unbound` 和 `Online / Partially online / Offline / Unbound`；天气与定位使用实心图标。
- `2026-12-02` 天气读取真实 `weatherCurrent.temperature + weatherDesc` 并去掉 `(Day) / (Night)`；地点时间读取 `runtime.now`。`plant-timezone.js` 的 `resolvePlantTimeZone()` 以已知地址 / 国家优先校正错误或默认接口时区，未知地点才回退显式 DTO；`live-detail.js` 将结果写回 `info / runtime / plant`，所有页面消费者共用同一 IANA 时区。
- `2026-12-02` live Plant context 的地点时间必须在页面保持打开时按整分钟自动刷新，并在标签页重新可见时立即校准；只原位更新地点行文字，不重建 context。天气使用简洁的实心云日图标，16px 下不得堆叠多根容易发碎的短射线。
- `2026-12-02` Plant context 继续使用页签上 `16px` / 下 `14px` 与 detail viewport `8px` 上内距，内容垂直居中。只留 `5px` 的试改已被用户撤回，不能作为最终规则或后续优化目标。
- Fault 列表、详情、同日范围和月份 key 统一使用电站时区；共享 `time.js` 接受 `timeZone`，stub 地址国家映射由 `plant-timezone.js` 提供，live plant 先按已知地址 / 国家校正，未知地点才回退接口时区。
- 未知 ID 显示 `Plant not found`，不静默回到 Home。

### 返回列表

`Back to Plants` 的优先级：

1. 激活打开详情时记录的来源 Plants 列表标签；
2. 关闭当前详情标签；
3. 如果没有来源标签，激活另一个现有 Plants 列表标签；
4. 如果不存在可用列表标签，则在当前标签内返回 `/plants`。

### URL

- 列表：`/plants`
- 详情：`/plants/:id`；选中设备后可带 `?device=inverter|bms|heater`
- Devices：`/plants/:id/devices`，可继续带 `?device=`；直接打开和刷新仍显示 Devices
- 隐藏兼容 Site details：`/plants/:id/site`，可继续带 `?device=`；仅保留旧链接和回归兼容，不显示页签
- 当前 Site details：`/plants/:id/site-v2`，可继续带 `?device=`；直接打开和刷新显示当前资料页
- Operations 子页：`/plants/:id/faults`、`/plants/:id/tickets` 与
  `/plants/:id/logs` 均为 route-backed Modal，底层保留 Overview；Service
  tickets 复用全局 `/service` 组件并固定当前 `plantId`，用 `?ticketId=`
  恢复详情；System log 支持系统 / 类型 / 具体日期 / 搜索 / 分页与可编辑页码，
  可按 stub 流程新增手动日志，`type=0` 日志用 `?logId=` 恢复详情。所有入口均
  保留 `?device=&subsystem=`。
- Overview 的 Fault & warning 卡显示完整 Ongoing 数量并要求数量位于标题栏右侧；活动行只保留事件标题与不含 F/W 字母的共用代码徽章，不重复系统名或类型说明。每行固定 `30px` 高、上下内距 `0`、左右 `16px`、列表 `row-gap:0`；hover / focus 灰面横向贯通卡片且无圆角，空态行不出现 hover 灰面。0 条固定 `80px`，1–2 条按内容增高并在末行下保留 `10px`，3 条以上才与 System log 分配剩余高度。卡片不渲染滚动条或果冻条，超过两条时以底部渐变遮罩裁切。点击具体事件行追加 `faultId` 并直接进入对应详情，点击卡片其余区域进入列表。
- 刷新详情 URL 后仍停留在对应详情。
- 缺少 `device` 时读取该电站设备顺序并选中第一项；刷新、复制链接和标签恢复保留当前设备。
- 浏览器前进/后退与工作区标签 URL 保持同步。
- 页面标题使用 `WattDesk · {电站名}` 或 `WattDesk · Plant not found`。

### Devices

参考页研究结论：典型设备页按设备类型展示身份、连接状态、技术字段和专属操作。设备设置、固件检查、重命名、替换、系统测试与解绑都属于设备级操作，不应提升为页面级全局按钮。WattDesk 本地实现参考 Linear 的紧凑产品工作流，不照搬参考页的悬浮卡片，也不继续使用大圆角色块，而使用连续、无边框的扁平设备行。

- 电站设备使用统一产品顺序，Devices 与 Overview 设备轨必须按同一数组展示，不能按设备类型重新分组。产品图左侧提供实心六点拖动手柄，位置与产品图垂直中心对齐，仅在卡片 hover / `focus-within` 时显示，触屏使用低对比常显；鼠标 / 触屏指针拖动和键盘 `Alt + ↑ / ↓` 都提交完整顺序。拖动源卡留在列表内使用绝对定位与 GPU transform 跟随指针，禁止 fixed 在 transform 祖先中重复计算坐标；占位符跨过卡片中线时邻居卡片使用共享 `280ms` FLIP 位移和 `.72 → .94 → 1` 淡入恢复，源卡松手后仅纵向吸附到最终槽位。松手后的 `220ms` 落位动画结束前，源卡必须继续保持绝对定位、拖动态和占位符；不能提前回到文档流造成源卡与占位符同时占高、关联设备被推动。动画完成后才替换占位符并退出拖动态。源卡和占位符使用不透明主面板背景，重叠时不能透出下方内容。线上对应接口为 `PUT /plant/subSys/sort`，body 为全部 `{subSysId, sorted}`，`sorted` 从 `0` 连续递增；成功响应后保持当前已挂载的 DOM 顺序并同步详情缓存 / Overview，不得重新渲染整页或立即用可能滞后的 `/plant/subSys/list/flat` 响应回滚；失败才恢复原顺序。自动化不得修改共享测试电站真实排序，写请求使用 route mock。
- Devices 页沿用 Plants 详情外壳：固定页头、共享胶囊页签和独立滚动正文；设备内容列最大宽度 `1130px` 并在可用工作区中水平居中，不再横向铺满，也不套用 Home 的 `1000px` 居中画布。设备身份第二行开头的连接状态只允许 `Online / Offline` 两态，并复用 Plants 列表 Connection 列的内联信号图标，在设备行收至 `16px` 并上移 `1px` 做文字光学对齐：Online 显示四根主墨色信号柱，Offline 显示 55% 不透明信号柱和红色 X；动画只改变整体 opacity，不能再次乘低静音柱的填充透明度。图形与文字间距 `4px`。设备页图标持续循环展示：一轮 `3200ms`，四根柱以 `180ms` 错峰从左到右弹性生长、停留后柔和淡出归零；Offline 的红色 X 在信号柱后从 `-55°` 旋转归位，并在本轮末尾淡出后进入下一轮。Plants 列表内的大量连接图标保持静态，避免重复动效干扰扫读；`prefers-reduced-motion` 时取消循环并直接显示静态终态。`p25` 的 BMS 示例设备固定为 Offline，用于同时展示两种图标。不得使用 Status 列的 `tickle.svg` 勾选图标、Warning 状态或自定义圆点。
- 页面顶部不再显示设备数量与在线/离线分布摘要，只保留右对齐的 `Add device`；不增加页面级预览说明行。本地会话与未接后端的事实继续通过对话框文案和操作后的 toast 表达。
- 设备行不再复用 `.wd-discussion-card`：常态 `background:transparent`、四边 `border:0`、`box-shadow:none`；操作按钮或行内控件 hover / focus 只改变控件自身，不再给整行或整组绘制背景高亮。桌面左侧产品图区域使用 `120px` 宽、`96px` 高，产品图通过 `object-fit:contain` 完整显示且不得裁切，再以 `16px` 间距接连续内容列，默认不形成独立卡片表面；平板和移动端继续按现有断点收窄。相邻设备之间由行顶部 `1px` `Separators/Non-opaque` 分隔线隔开，设备间分隔线左右延伸到工作区两侧，并在两端各用 `64px` 透明渐变融入背景，不是卡片描边。
- `2026-12-01` 行间分割线必须常驻于卡片自身，首行用 `.is-flow-first` 隐藏，占位符前的线由前一张卡片 `::after` 绘制。不能继续使用 `.plants-device-card + .plants-device-card`：占位符插入后该关系会断开并让多条线闪断。首行切换和占位符邻接只允许通过共享 `wd-edge-opacity` 的 `220ms` opacity 过渡；浮动源卡的上下边界线保持隐藏。`2026-12-03` 起视觉线必须使用 `2px` `border-top` 和横向 `mask-image`，不得用 `1px` 高背景层；这样非整数 DPR 下也由 Chrome 吸附为一致的 2 个物理像素，避免统一后过细。
- `2026-12-01` 拖动循环在开始时缓存源卡外的卡片数组和每张卡片的垂直中线。每帧 `pointermove` 只更新源卡 `transform`；只有跨过缓存中线时才移动占位符、读取一次旧 / 新布局并启动邻居 `280ms` FLIP。不得在普通帧调用 `querySelectorAll()` 或批量 `getBoundingClientRect()`，首个移动事件也不得同步处理后再重复安排 rAF。
- 设备身份区统一由 `device-identity.js` 的 `createDeviceIdentity()` 生成，Inverter / Battery / Heater 共用。固定两行：第一行只放设备名，第二行以在线状态开头，随后是类型、产品名和运行摘要；两行间距 `10px`。设备名使用 `16px / 590`，第二行使用 `13px`。技术字段统一使用六列网格，Battery 的 Installation capacity 必须与 Inverter 的 Hardware version 同列；字段标签为 `12px`，深色使用 `Labels/Tertiary`，浅色提升到可读的 `Labels/Secondary`。技术值保持 `Footnote/Medium` 类型绑定并使用标准界面字体，SN 复制按钮继承该字段样式。
- Inverter / Heater 行操作固定为固件检查、设置和更多菜单；Battery 不提供设置入口，保留 Cell balance、固件检查、Module balance 与更多菜单，其中 Cell balance / Module balance 仅在设备能力字段和相应读取权限同时满足时显示。所有行操作使用 `36px` 共享中性玻璃圆钮，按钮组使用共享 `8px` 间距。顶部 `Add device` 同样使用共享中性玻璃胶囊。固件检查改用 Figma `ICON/update` 原始升级图标，并通过遮罩缩放收在按钮内芯。更多菜单提供 `Run system test / Replace device / Rename / Unbind device`，四项均使用 Figma 导出图标，统一视觉高度并放在文字左侧。操作菜单复用标准 `30px` 浮层圆角，右缘与更多按钮对齐，不得被视口边距夹到最右侧。`Unbind device` 的默认、hover 与 `focus-visible` 图标和文字都保持纯红，hover 背景使用红色 `11%` 淡透明层，不能被普通菜单的中性 hover 覆盖。Rename 与 Settings 的 Primary 保存按钮统一采用“无真实修改即禁用”逻辑：回到初始值时重新禁用；Add / Replace 继续按必填字段有效性控制。所有弹窗主按钮直接复用 Inverter settings 的共享 primary glass，不写页面私有材质；disabled 透明度为 `.48`，hover / focus 不提亮、不缩放。
- `2026-12-03` Battery 的 Cell balance 按钮要求 `Cell_balance_read` 且 `isBalanceBtnDisplay === true`；点击按设备 `subSysId` 读取 `GET /balance/task/multi/cell/info/{subSysId}`，在共享创建 Modal 中选择簇、BMU 和 Cell。提交需要 `Cell_balance_set`，调用 `POST /balance/task/multi`，只为有选中 Cell 的簇发送 `{bcuSn,nestedBalanceList,targetCount}`。创建 Modal 的逐 Cell 选择、簇 / 行全选与重置、24 节单行矩阵、加载 / 错误 / Retry、只读态和窄屏布局属于 Devices 回归范围；自动化写操作只允许 stub 或 route mock。
- Inverter 行展示运行模式、运行状态与系统系列，字段顺序为 Model、Hardware version、Firmware version、Boot version、SN、Check code。`Check code` 默认直接显示真实四位明文。
- Inverter settings 不再由 Devices 内的 `openSettingsDialog()` 生成。`Open iHybrid settings` 打开稳定路由 `/plants/:id/devices/inverter-settings?device=inverter&serial=<SN>`，页面模块位于 `src/pages/inverter-settings/`，完整页面、字段、文案、状态、门禁和回归契约见该目录 `README.md`。窗口在当前工作区标签内以 route-backed modal 呈现，`Cancel / Save` 位于右侧设置内容底部；关闭或浏览器后退返回 Devices。Battery 不提供设置入口。
- Heater 继续使用紧凑设置弹窗和现有 dirty-state 保存逻辑：打开时 `Save changes` 原生禁用；产生真实修改后启用；恢复初始值后重新禁用。Primary 按钮沿用共享蓝色玻璃与白字，禁用态只降低透明度。
- Battery 行展示 Firmware version 与 Installation capacity，并列出可展开的 Cluster 行；所有 Cluster 进入页面时默认收起，包括 `Cluster #1`。Cluster 区域顶部和每个 Cluster 之间使用 `1px` `Separators/Non-opaque` 分隔线，设备技术字段底缘到首个 Cluster 分隔线保持 `16px`；Cluster 横线保持内容列原始宽度，不得向工作区外延伸。Cluster 行高 `40px`，文字 `14px / 590`，箭头 `18px`；箭头默认使用 `Labels/Tertiary`，整块 Cluster hover 或键盘 `focus-visible` 时提升为 `Labels/Primary`，Cluster 标签自身保持主文字色。鼠标点击留下的普通 `:focus-within` 不得继续维持整块高亮，指针移开后必须消失。文字与设备内容列左对齐。展开后的整块 Cluster 都是折叠热区，hover / keyboard focus 使用左右各外扩 `10px`、圆角 `12px` 的整块低对比高亮；点击任意非 SN 内容收起，标题按钮继续负责键盘开合。开合复用共享 `bindDisclosure()`：内容用共享 `--wd-motion-disclosure` / `--wd-ease-disclosure` 做高度与透明度过渡，详情上下 padding 必须随高度同步收敛，否则会在 `22px` 残留高度上停顿；动画期间只裁切越界内容，箭头以相同节奏旋转，`prefers-reduced-motion` 时直接切换。设备布局观察器只在容器宽度变化时重算六列宽度和分隔线位置，不能因 Cluster 高度动画逐帧重写卡片样式。展开区顶部保留 `8px` 留白，Sub-master BMS 与 Batteries 两组间距为 `18px`；两个小节标题使用 `14px / 590`，比下方 `13px` 字段与型号值更大。三种内容共用设备顶部六列网格：Sub-master BMS 的 ID / Model / Hardware / Firmware / SN 依次落到第 1–5 列，Batteries 的 ID / Hardware / Firmware / SN 依次落到第 1–4 列。展开容器不再保留右侧内距，表头文字与上方字段标签统一为 `13px`。展开区只显示参考页中的两类数据：Sub-master BMS 五项字段，以及 Batteries 表中至少 6 个电池模块的 ID、Hardware version、Firmware version、SN；Batteries 记录使用全站标准字体，不使用代码字体。设备行顶部与 Cluster 内的所有 SN 都是独立复制按钮：hover / focus 显示下划线，点击复制序列号；Cluster 内复制不得折叠。Batteries 表头下第一行额外增加 `5px` 上内距，其余行保持统一紧凑行距；电池行本身不增加单独 hover 背景。
- `2026-11-17` Battery Cluster 的收起行必须在箭头左侧显示淡色模块数量，例如 `6 modules`；数量使用 `12px` Caption 层级与 `Labels/Tertiary`，并与箭头组成右侧固定尾部组。
- Heater 行字段顺序为 Model、Hardware version、Firmware version、SN、Check code；Settings 提供 Operating mode、Temperature、Operation control、Networking 与 Safety。
- live `Add device` 先通过 `/plant/product/sn/{sn}` 校验设备，按返回结果显示 Check code、默认名称和绑定状态，再调用 `PUT /plant/subSys/bindPlant` 并重新读取设备。stub 仍使用本地样例推断。Rename、Replace precheck / replace、Unbind 与固件升级均调用对应测试接口；Replace 在提交前显示 precheck 结果，固件升级必须由用户再次确认。
- Add 的 SN 校验错误必须紧贴在 Device SN 字段下方，并同步把 `.wd-edit-field` 切到共享 `.is-invalid` / `aria-invalid="true"` 红色状态；正确 SN 自动带入 `defaultSubSysName`，并根据 `hasCheckCode` 显示 Check code 字段。隐藏时不参与原生 required 校验。详情页收藏复用 `PUT /v2/plant/focus`。Inverter settings 按钮必须打开现有共享本地设置页面，不纳入配置 API 写入。
- live Site details 保留整页 `Edit`，基础资料通过测试接口 `PUT /v2/plant`
  保存；国家选项来自 `/countryMap/list`，显示国家优先采用完整地址末段，
   避免错误的 `regionName` 覆盖地址实际国家。test 模式 Owner 邮箱检查、绑定、
   编辑、权限、重置密码和解绑，Visitor 绑定 / 解绑，以及 Plant picture 的 STS
   上传和删除均按测试接口工作；生产权限和共享测试数据写入仍不得伪造。
- Rename 使用单字段对话框；Replace 保留当前设备位置并展示旧 SN/检查码只读信息，新设备需要 SN、检查码与 Remarks；Unbind 使用明确确认层，文案为 `Unbind {name}?`，说明只从电站移除、不删除历史。stub 模式的修改只存在于当前页面会话；live 测试模式调用对应接口并在成功后重新读取设备，失败时保留原设备并显示错误。
- Unbind 使用独立的居中确认布局：宽度 `480px`，无顶部关闭按钮，顶部为 `64px` 底托与 `28px` 红色删除图标，下方居中显示标题和说明，底部并排 `Cancel / Unbind device`；内容水平居中，整体沿用窄弹窗的“垂直居中后上移 `80px`”规则。
- 所有设备对话框使用共享 `.wd-modal-fullscreen` / `.wd-modal-backdrop` / `.wd-modal-panel` / `.wd-modal-panel-frame` 与 Glass Surface，不再复用搜索的纵向入场。遮罩沿用搜索同等级的深浅主题 tint 与 blur；弹窗本体沿屏幕 Z 轴从近端 `translateZ(64px)` 的轻微放大状态单调收拢到实际尺寸，不穿过目标平面回弹。窗口起始约 `22%` 可见并以 `blur(16px)` 持续清晰化；退场向 `translateZ(42px)` 轻微放大、淡出并模糊至 `8px`。设备弹窗只提供内容宽度、位置和业务结构，不复制遮罩或关键帧。表单弹窗宽度为 Add / Rename / Replace `640px`，Settings `1160px` 双栏；Replace 在该窄版内将旧设备信息与替换表单纵向排列，表单字段保持 2×2。`Unbind` 使用独立 `480px` 居中确认层。所有弹窗先按视口垂直居中，再按尺寸档位上移：窄版 `80px`，宽版 `24px`。标准标题栏左侧使用 `40px` 图标底托，图标、标题和右侧关闭按钮共用垂直中心，关闭图标收为 `14px`；标题下不显示解释副标题。确认层无标题栏与 X，使用 `64px` 图标底托、`28px` 图标、居中标题/说明和并排按钮。表单字段统一复用 `.wd-edit-field.wd-edit-field--adaptive`：36px 高、18px 圆角、1px 描边、13/510 字体和 Inverter settings 共享 hover / focus / light-theme 状态。底部操作区复用 `.wd-dialog-actions`；按钮最小宽 `100px`、长文案自适应，窄屏等分。主按钮禁用时使用 `.48` 透明度，hover / focus 不提亮或缩放。
- 设备弹窗退场使用统一 `420ms`：窗口、内容 frame 与背景同时从 `0ms` 开始并同时结束。背景不得保持满模糊滞后，tint 与 blur 从第一帧同步下降，并在前半段快速消退主要模糊、后半段以更小步长缓释到零，不能出现最后突然消失。
- 设备弹窗背景、窗口与内容统一在 `520ms` 内完成入场；背景按约 `25%` 到模糊的 `52%`、`50%` 到 `78%`、`75%` 到 `93%` 建立，再在结尾收满，避免背景提前定型。
- 设备弹窗内容 frame 的入场 blur 在 `520ms` 内按 `16 / 10.5 / 6.5 / 3.8 / 2 / .8 / .15 / 0px` 连续收束；前段先快速去除主要模糊，后段每级变化量递减并平滑归零。
- 以上共享入场 / 退场效果统一命名为 **Depth Reveal（景深浮现）**。Add、Rename、Replace、Settings、Unbind 均通过 `createDialog()` 共用该效果，不允许单页覆盖或复制关键帧。
- 入场完成后不能移除 `data-entering` 或背景合成提示，只增加 `data-entered`；关闭时再同一帧切换到 `data-closing`，避免最后一帧重新合成 `backdrop-filter` 而闪暗。
- Responsive：宽桌面保持紧凑双列行；`≤1100px` 技术字段改为三列，Cluster 改为两列；`≤900px` 产品缩略图收到 `56px`；`≤720px` 设备行改为单列，图片和操作与身份分行；`≤520px` 字段及 Cluster 明细改为单列。页面不得产生整页横向滚动。
- 键盘：所有卡片操作、菜单项、Cluster 展开按钮和设置字段均使用真实可聚焦控件；模态层支持 Esc 关闭、Tab 焦点循环和关闭后焦点归还；减少动态效果时关闭对话框位移动画。
- 产品图来源记录在 `design/figma/plants/devices-source.json`，运行资产位于 `home-assets/plants/devices/`；运行时 PNG 只移除边缘连续白色底，不重画产品。Battery 当前使用用户提供的 `R13_list_dark.png` 透明原稿，来源副本为 `design/figma/plants/devices/r13-list-dark-source.png`，运行副本为 `home-assets/plants/devices/istorage-r13.png`，尺寸 `600×600`，不进行像素处理。

### Site details

完整字段、状态、响应式和验收契约见 [Site details 页面规格](../../../../docs/SITE-DETAILS.md)。本页只维护电站级资料，不重复设备页的 SN、固件或控制能力。

#### 旧 `/site` 隐藏兼容页

- 可见页面使用共享页头、收藏按钮和 `Overview / Devices / Site details` 三个范围页签。正文顶部直接以电站名作为标题，右侧是玻璃操作区，不显示额外页面说明，也不在共享页头放页面业务按钮。旧 `/site` 仅保留隐藏兼容路由。
- 宽屏正文使用共享 `.wd-page-content`，最大宽度 `--wd-page-content-max`（当前 `1000px`）并居中；页面标题、两列卡片和提示共同撑满该内容列，避免超宽屏把设置项无限拉长。
- 桌面左列为 Basic information、Electricity price 与 Installer contact，右列为 Owner information、Visitor management 与 Plant picture；两列等宽。Installer company、Contact email、Alarm email recipient 与 Address 使用更宽的值列，查看和编辑态都不截断长内容。
- 每个模块一张卡，卡片无描边、无阴影，行间只保留低对比 1px 分隔；模块标题使用 `15px / 590`，其余标签和值使用 14px 设置页字阶。
- 详情滚动隐藏浏览器原生滚动条，只使用共享 `createScrollFeedback()`；内容增高时由共享滚动组件同步可见轨道，避免编辑态出现第二条样式不一致的滚动条或挤压卡片。
- 查看态直接显示标签和值；整页编辑态在原位置替换为表单，顶部玻璃操作区切换为 Cancel 与 Save changes。标题电站名在原位改为自动增高文本区，默认高 `44px`、宽至约 `760px`，超长自然换行并向下生长；短标题进入编辑时标题行高度不变。Basic information 不再重复 Plant name。Save changes 与 Home 日期选择器 Apply 共用文本按钮结构，无额外图标且始终可用；无变更时点击直接退出编辑，校验失败时移动到第一个错误字段。
- 切换编辑态不得改变任何卡片的位置或尺寸，行右侧控件的左右边界必须与查看态一致；编辑行默认保持 `52px` 高。查看值、输入和下拉文本统一 `14px`。
- 文本、数字和自定义选择字段统一复用 `.wd-edit-field`：共享浅灰半透明填充 + 背景模糊，深色 blur 14px、浅色 16px；不挂完整 Glass Material，不显示 rim、高光、内阴影或投影。focus 只使用低对比中性轮廓，不使用蓝色描边；浅色默认与 focus 保持共享中性灰填充，不使用白底。编辑值、单位、文本输入和下拉当前值统一为 14px。
- Basic information 包含 Plant type、PV capacity、Battery installation capacity、Creation time、Timezone、Country、Price area 和 Address；Plant name 只在页面标题行编辑，稳定内部 Plant ID 不向用户展示。
- Electricity price 包含 Currency 与 Grid price/kWh。Owner information 复用共享头像和 36px 中性玻璃三点按钮。
- Installer contact 包含安装商、联系人、邮箱、电话、Alarm email notification 和 recipient；通知使用共享 `createToggleSwitch()` 的真实 switch，状态由 `aria-checked` 表达。轨道复用标准玻璃按钮材质，关闭态保持可见中性填充，开启态为蓝色玻璃，内部高光克制。
- Visitor management 空态保持紧凑，未连接说明只在本地开发预览显示；Plant picture 继续保留明确空态。没有上传或邀请服务时不伪造成功状态。
- Danger zone 只在编辑态出现并横跨两列，位于全部资料模块下方；`Delete plant` 必须使用共享 `createConfirmDialog()` 的 `480px` 居中确认弹窗，与设备 `Unbind device` 同构并复用 Depth Reveal；不得调用浏览器原生 `confirm()`。确认动作只说明后端未连接，不删除本地电站。
- Danger zone 使用淡红色背景隔离危险操作；`Delete plant` 复用 Save changes 的标准玻璃胶囊结构，但使用纯红玻璃底和始终为白色的文字，hover / focus 也只改变红色亮度，不能变蓝。
- 数字输入不显示浏览器上下步进器；Plant type、Timezone、Country、Price area 和 Currency 使用自定义选择按钮 + 共享 Glass Surface 选项浮层，不使用原生 select 弹层。下拉箭头复用通用 `asset-14.svg` 并旋转 90° 指向下方。
- 已保存资料只保留在当前 Plants 页面会话中，切换详情页签后仍存在，刷新恢复样例。
- `≤1000px` 主资料列改为单列，Owner、Visitor 与 Plant picture 组成两列、图片占满第二行；`≤640px` 全部单列、字段标签在上；长邮箱和地址换行，页面不得横向滚动。
- 专项回归为 `tests/verify-site-details.cjs`。

### Site details

#### 当前最终规则（2026-11-27）

- Site details 编辑态全部 Select 复用 Inverter settings 的 `variant:"adaptive"`：Country、Timezone、Price area、Currency、Installer company、Contact 统一内容宽度、36px 高、18px 圆角、1px 描边、14/510 字体、轻阴影、共享状态与 30px Glass 浮层。页面类只保留左右对齐，不得覆盖组件外观。
- Address 直接使用 Inverter settings `.isw-wifi-field`，Grid price 直接使用 `.isw-number + .isw-number-unit`，数字与币种位于同一胶囊。Plant name 使用 44px 高、22px 半圆端与 14px 左右内距，文字垂直居中。
- Site details Select 不覆盖菜单宽度：使用共享默认 `200px`、右缘 `+30px` 和顶部 `8px` 间距。标题 textarea 聚焦时保持透明，灰色焦点面与轮廓只由外层 Adaptive 胶囊绘制。

- 页面只显示 `Overview / Devices / Site details` 三个页签；旧 `Site details` 页签隐藏，可见的 `Site details` 使用稳定路由 `/plants/:id/site-v2`，原 `/site` 仅保留为隐藏兼容路由。标签与页面隐藏标题都删除数字 `2`。Hero 和资料卡共享 surface；Hero 使用 `1px var(--wd-separator-nonopaque)` 浅描边防止融入背景但不加投影，下方资料卡保持无描边、无阴影。Hero 四角只通过 `border-radius + overflow:hidden` 裁切，不得叠加 `clip-path`，否则描边会在四个圆角消失。Hero 最小高约 `264px`，地图铺满内容区并继承 `26px` 圆角，不显示 Plant type / Normal 胶囊。
- 地图以当前代码和测试为准：只请求一张 Mapbox Static Images `dark-v11 / light-v11` 图片，方括号 bbox、`720x440@2x`、站点 zoom `13`。同一响应渲染为清晰底层与 `blur(10px)` 上层，上层通过 `28deg` 渐变蒙版在 `42%–78%` 范围实现“焦点区 0 → 过渡带连续增强 → 外层固定 10px”的分区模糊；模糊层向外 overscan `10px`，避免四边透明软边。深浅主题各使用预加载 map bank，主题变化共享 620ms 主题时长和缓动做交叉淡变。同一文档首次显示地图时淡入一次，离开再进入不重播，刷新后重置。通过 `setfilter=["boolean",false]` 与 `layer_id=road-label-simple` 隐藏道路文字。地址直接显示在地图上并保留完整换行与复制。
- 定位点位于 Hero 约 `75% / 39%`，保留 36px 共享按钮命中区。深色继续使用玻璃圆钮与两圈波纹，blur 14px / tint `.24`。浅色恢复 36px 共享玻璃圆盘，blur 18px / tint `rgba(238,238,238,.64)`，并保留 8px 纯色 `--wd-accent-blue` 蓝芯、淡蓝光晕、核心呼吸和两圈 `1.3s` 错峰波纹；波纹使用深蓝灰描边与克制蓝色 glow。浅色 `::after` 白点、hover 指针白高光与额外外描边/阴影继续隐藏；减少动态效果时只显示静态蓝点。底图简化不得删除定位、地址浮窗或复制交互。
- 当前编辑控件按共享字段分层：Select 使用 Adaptive Select；标题、地址与 Grid price 使用 `.wd-edit-field.wd-edit-field--adaptive` 或 Inverter 既有复合字段类，保留 36px / 18px / 1px 描边、13/510 字阶、共享 hover / focus 和轻阴影。标题外壳高 44px、圆角 22px、textarea 高 42px 且透明；视觉上左右各外扩 15px（14px 文本内距 + 1px 边框），编辑文字与查看标题保持同 X 和同一顶部基线，进入编辑不得上浮或出现灰色底条。选项浮层仍用 Glass Surface。
- Hero 指标、Installer、Owner、Plant picture 的图标和命令菜单遵循“新图标默认实心面状”；Owner 联系方式与 Installer 联系方式统一 13px/18px/400、1px 竖线、点击复制并 toast。
- `Manage access` 每个权限行按接口 `icon → permitGroupName → displayStatus` 渲染；图标在圆角行内部、权限文字左侧，`18px` 固定盒、`object-fit:contain`、间距 `10px`。接口无图时省略，不生成破图；图标空 `alt`、`aria-hidden`，保存 payload 只含 `userId / permitGroupId / displayStatus`。
- `Energy & tariff` 固定 `Timezone / Price area / Currency / Grid price`，44px 行、20px 内距、卡内标题、无行前图标。Owner 分隔线全宽，Plant picture 空态与 Visitor 等高。
- 范围页签滚动容器高度 `calc(100% + 16px)`、`padding:8px`，通过 `top:-8px` 与左右 `margin:0 -8px` 抵消，确保 hover/focus 不被上下裁切。
- 资料卡桌面拆成左右两个独立 flex 列：左列 `Energy & tariff / Owner information / Visitor access`，右列 `Installer & support / Plant picture`。列内和列间固定间距 `16px`，每张卡满列宽；任一列卡片增高只推动本列后续卡片。`≤760px` 使用 `display:contents` 合并为单列，并按 `Energy / Installer / Owner / Picture / Visitor` 顺序视觉排列。
- Installer 的 Contact 内容到 Alarm email 行只保留 `2px` 顶部内距，联系方式行整体再上移 `8px`。Plant picture 单图铺满列宽；多图使用两列独立瀑布列，图片区最高 `440px`，只有实际溢出时才通过共享 hover-only 滚动反馈在卡片内滚动。滚动条放在卡片现有右留白，不压缩内容或覆盖图片；无溢出时不显示。有图时滚到底直接抵达卡片下缘。全屏预览不显示标题栏、卡片、底栏、`1 / N` 序号或关闭按钮，只显示一张四角均引用 `--wd-radius-large`（与共享弹窗一致的 `30px`）且无投影和灰底的大图和固定在预览最底部操作区的 Previous / Next，并支持方向键、Escape 与焦点循环。点击图片本身不能退出；点击图片外的舞台边距、预览容器空白或遮罩必须关闭。双层 `.wd-crossfade-layer` 预加载后交叉淡入，切换期间按钮不移动且不闪灰黑底；固定预览关闭 Modal 内容高度动画，避免聚焦底部按钮造成整体位移。删除按钮恢复共享中性玻璃圆钮，保留 `20px` 红色危险图标，确认弹窗后才调用对应图片 id；图片新增和删除成功只显示顶部 toast，不打开成功弹窗。Add picture 直接打开多文件选择器，只接受 JPEG / PNG 且单文件严格小于 `10MB`；测试模式通过 `/oss/token`、同源 `/dev/plant-picture-upload` OSS 代理和 `POST /plant/pic` 批量新增，stub 仅使用对象 URL。图片均使用 lazy loading、async decode、有序 alt 和失败占位。

#### 历史迭代记录（仅追溯，不作为实现依据）

- 本节保留下方中间态用于理解演进；与上方当前最终规则冲突的旧值一律视为已废弃，不得重新写回代码。

- 入口为 `Overview / Devices / Site details / Site details 2` 的第四个页签，规范路径 `/plants/:id/site-v2`；原 `/site` 保持不变用于对比。
- 顶部 Hero 卡不显示公司/SN 副标题，只承载电站名、四个指标和地图。地图层铺满 Hero 四周，并通过 `clip-path: inset(0 round 26px)` 与地图焦点层继承圆角。清晰地图与 `14px` 模糊地图使用同一全幅几何；模糊层在下提供真实模糊和地图灰度，清晰层通过椭圆径向遮罩在上方弧形渐入。约 `0%–42%` 保持模糊、`42%–84%` 渐变、之后完全清晰。Mapbox bbox 使用方括号语法和街区级 `15.2` zoom，把真实电站位置固定在清晰区中心 `75% / 50%`；页面定位点位于全 Hero 约 `75% / 34%`。
- 地图组件为 `components/mapbox-static-map.js`，使用成对的 `dark-v11 / light-v11` 静态样式，默认街区级 zoom `15.2`，bbox 必须使用方括号语法。组件同时渲染同一全幅几何的清晰地图与 `24px` 不透明模糊地图。
- 地图不使用 `backdrop-filter`：模糊层与清晰层同几何，清晰层通过椭圆径向遮罩从模糊地图上弧形显出。不得用不同裁切比例或直线遮罩拼接，否则会出现重影、脏带或假模糊。浅色主题保留柔和街区灰度，左侧同色蒙版极弱。
- 定位圆点最新覆盖：继续使用共享 `createStandardButton` + `glass.addSurface({radius:18})`，通过共享玻璃变量产生明确毛玻璃，深色 blur 14px / tint `.24`、浅色 blur 18px / tint `.64`。宿主必须设置 `isolation:auto`，否则 backdrop 隔离会让模糊失效。浅色 `::after` 白点隐藏，核心只用 `#56c4f2 → #0b7fbe → #075c8d` 的纯蓝渐变。
- 本地开发额外支持 `?mapboxToken=pk...` 一次性引导，仅在 `localhost / 127.0.0.1` 生效；地图组件读取后立即移除查询参数并尝试写入本地调试存储，正式域名不接受该参数。
- 顶部 Hero 与下方卡片全部无描边、无阴影。每张资料卡的标题、标题图标与右上角加号都放回卡片内部；所有卡统一 `16px` 标题到正文间距，并去掉标题下横线。第一行 `Energy & tariff`、`Installer & support` 同列宽、顶对齐并最终等高；`Energy & tariff` 借用旧版 `Electricity price` 的 `4%` 透明卡面与 `16px` 圆角，同时保留卡内标题，卡体上下各保留 `16px` 内距，固定行序为 `Timezone / Price area / Currency / Grid price`，四项使用 `44px` 行高、共享左右 `20px` 内距、`14px / 510` 标签和常规字重标准字体值。Installer 标题不动；公司与联系人采用相同的上下排版，`12px` 次级标签在上、`14px / 510` 信息值在下，每组最左侧使用 organisation / user 原始图标，联系人不显示头像。邮箱和电话位于联系人下方，直接拼接为 `邮箱 | 电话`，不再显示标题；两者统一为 `13px / 18px / 400` 次级色，分别是点击复制按钮，不使用 `mailto:`、`tel:` 或跳转。Alarm email 为底部设置行，其分隔线贯穿卡片左右边缘，文案右侧提供 14px info 按钮，hover / focus 显示参考图说明，按钮使用普通 pointer 光标而不是 help 问号。页面提供本地 `Edit / Cancel / Save changes`：Energy 四项全部可编辑且编辑态保持同一行序，Grid price 为数字输入且隐藏原生步进器，其余使用共享选择器；Company / Contact 在编辑态为选择器，Email / Phone 随联系人自动带入但仍可点击复制，Alarm email 使用共享开关且仅在编辑态可切换。第二行 `Owner information`、`Plant picture` 等宽；Owner 固定展示三个信息完整示例账户，每个有头像、姓名、邮箱、电话与三点菜单，行间距收紧且联系字段同为 14px。`Visitor access` 位于 Owner 下方左列并复用其列宽，空态文字与 Plant picture 同色且不再保留大块底部空白。`Plant picture` 使用面性标题图标、紧凑空态和小圆形玻璃加号；无图保持较矮，有图随图片自然增高。账户、访客和图片上传仍只提供本地预览提示。
- Site details 2 最新覆盖：Plant picture 标题图标使用 16px 单一连续实心面状图片符号，内部细节为负形；无图占位区从 76px 压缩为 20px，卡片高度与 Visitor access 完全一致，有图时高度跟随图片增长。账户操作等命令型菜单的每个功能项都在文字左侧显示 16px 实心面状语义图标；`Edit account` 使用填充铅笔/底线，`Manage access` 使用填充锁体/锁梁与负形锁孔。图标与文字继承同一菜单色并在 hover / focus 同步提亮，不允许退回线性描边。
- Owner information 的邮箱和电话复用 Installer 联系方式的复制控件：13px / 18px / 400 次级色、中间 1px 竖线、hover / focus 主色下划线与 `cursor:copy`；点击分别复制并提示 `Email copied` / `Phone number copied`，不得生成 `mailto:` / `tel:` 链接。
- Hero 指标与 Installer company / Contact 的信息组图标保留 Labels/Secondary 语义色，并以 `0.78` 不透明度做光学减淡，使实心图形与相邻小标签看起来同色、同视觉重量。
- 最新覆盖：Hero 四张指标卡与 Company / Contact 共用 `createInfoGroup()` 图标信息组，左侧使用 16px 图标、右侧为小标签和值，移除外框、圆角和卡片底色；图标相对完整信息组垂直居中。排布改为 `Plant type / PV capacity` 与 `Commissioned / Battery storage` 两行，分别使用 organisation、module-balance、calendar、cell-balance 图标；列宽按内容自适应并使用 `40px` 中心列距。图标与小标签统一使用 Grid price 的 Labels/Secondary 色。Company / Contact 编辑选择框左对齐并随文案自适应宽度，Energy 保持原卡面与行结构。
- `≤1000px` 保持全幅 Hero；`≤760px` 指标两列、资料卡单列；`≤520px` 指标单列、Hero 最小高 `520px` 且隐藏地图定位点，避免定位点压住指标。
- 专项回归为 `tests/verify-site-details-v2.cjs`，覆盖页面路由、页签、标题编辑、Energy、四项编辑控件、Hero 圆角与全幅地图、模糊底图与右半清晰焦点、定位坐标、国家与完整地址、无地址遮罩、地址换行不截断、深浅 Mapbox 样式、定位玻璃、窄屏和横向溢出。

- Hero 不叠加径向蓝光或白色装饰渐变；左侧同色渐变只在模糊地图上方承托文字。四个指标卡使用两行网格并整体垂直居中，标题和主值分别共享基线；Commissioned 的日期时间同一行，主值使用 `14px / 510`。地图信息国家在上、完整地址在下；编辑态国家使用下拉、地址使用共享编辑字段样式的输入框；Edit / Cancel / Save changes 固定在 Hero 地图侧右上角。
- Site details 2 标题编辑承托层左右各外扩 `14px`、输入内距 `14px`，因此编辑文字与查看态标题保持同一 X 坐标；承托层只使用浅灰填充和共享背景 blur，不显示玻璃高光、rim 或投影。选择触发器沿用同一 `.wd-edit-field` 模糊规则。
- Owner information 的账户行用左右 `-20px` 外边距扩展到卡片边缘，再用 `20px` 左右内距恢复内容坐标；因此账户分隔线全宽贯穿，首行仍无分隔线。
- 编辑态隐藏地图定位图标。Country、Installer company、Contact 统一使用共享 `.site-details-select-trigger` 与 Glass 选择浮窗，禁止原生 select。默认地址使用完整街道地址示例并允许更长输入。
- 地址区不添加任何玻璃、底色、圆角卡片或底部渐变；`20px` 实心面性 `plants/detail/location-solid.svg`、国家与完整地址直接落在地图轻微模糊区域。地址自然换行且不得省略。hover / focus 仍打开可移入的共享 Glass Surface，浮窗只显示完整地址；地址本身只使用文字下划线，点击复制并提示 `Address copied`。
- Energy & tariff 行前不再绘制额外图标，只保留卡头 Calendar 标题图标。Alarm email 信息按钮使用 `plants/detail/info2.svg` 的 `14px` 单色遮罩，不附加圆底、描边或阴影；默认颜色直接继承同一行 `Alarm email` 标签的 Labels/Secondary，hover / focus 才切换到 Labels/Primary，颜色完全继承主题 token。
- Hero 指标图标固定为 Plant type `organisation.svg`、PV capacity `solar-panel.svg`、Commissioned `imgBoldTimeCalendar.svg`、Battery storage `battery-storage.svg`。PV 与电池使用独立的实心面状遮罩，内部网格与电量符号以负形表达，不得改成线性图标或用 Module balance / Cell balance 代替。
- 共享开关在浅色主题使用更低的内部白光：顶部反射约 `.18`、底部约 `.08`，rim 顶/底 `.48 / .24`，内部亮边 `.16 / .08`；开启态蓝色轨道和白色滑块不变，深色模式不变。
- 标题编辑态复用 `.site-details-page-title-input`：输入框铺满 `.site-v2-title-region`、与区域左缘对齐，左右内距至少 `14px`；长标题自动换行增高，内容不得贴边。
- Hero 与除 `Energy & tariff` 外的资料卡统一引用 `--site-v2-card-surface`，地图左缘桥接也使用同一 token，Hero 不得偏深。
- 地址信息不使用独立背景或遮罩，直接依靠左侧地图模糊层承托可读性。
- Hero 不显示 Plant type 与 Normal 状态胶囊；Hero、常规资料卡和地图桥接使用同一 `10%` 主文字色混合 surface。`Energy & tariff` 单独使用旧版参考卡的 `4%` 卡面、`16px` 圆角与 `44px` 紧凑行；它按自身内容高度顶对齐，不得被 Installer 拉伸，查看态与编辑态卡高和固定文字位置一致，并在编辑态开放四项设置。
- Hero 桌面最小高约 `264px`；标题区增加上下留白并使用全宽共享标题输入，四个指标使用 2×2 紧凑透明、无描边图标信息组，右侧地图比例放大。
- 所有资料卡内容左右内距统一为 `20px`，Energy 标题与数据行同步。
- 深色主题 Hero、资料卡和地图桥接统一使用 Service Ticket 同色 `Backgrounds/Secondary`，不使用更深黑或 Energy 私有填充。
- 指标卡外框、Energy 行线、账户行与 Alarm 分隔统一使用 `1px var(--wd-separator-nonopaque)`。
- 共享下拉箭头使用 `asset-14.svg`、`14px × 14px` 字形盒并向下旋转。

## 11. 键盘与无障碍

- 表头排序使用真实 button，并通过 `aria-sort` 公布当前状态。
- 数据行使用 roving tabindex：首行可 Tab 进入，其他行通过方向键移动。
- `↑`、`↓`、`Home`、`End` 移动行焦点；`Enter` 打开详情。
- 收藏按钮使用 `aria-pressed`，不触发行点击。
- `?` 按钮具有说明性的 `aria-label`，打开提示时写入 `aria-describedby`，关闭时移除。
- 筛选类目维护 `aria-expanded`、`aria-controls` 和 `aria-current`。
- Company 展开按钮维护 `aria-expanded`。
- 筛选复选框使用原生 checkbox，并为父级设置 `indeterminate` 三态。
- 二级筛选中的已选数量使用 `role="status"`。
- Columns 行使用 `role="menuitemcheckbox"` 和 `aria-checked`。
- 浮窗支持 Esc、外部点击关闭和焦点可见状态。
- 所有动画遵循 `prefers-reduced-motion`。

## 12. 数据契约

每条样例电站当前包含以下字段：

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | string | URL 使用的稳定电站 ID，例如 `p01` |
| `name` | string | 电站名称；空字符串表示资料未全 |
| `companyId` | string | 公司 ID，对应 `COMPANIES` 和 `COMPANY_TREE` |
| `installer` | string | 安装商，仅参与搜索 |
| `sn` | string | 设备序列号 |
| `type` | enum | `heating`、`battery`、`hybrid`；当前不显示为列或筛选 |
| `devices` | enum[] | 电站包含的设备集合；可为 `inverter`、`bms`、`heater` 的任意组合 |
| `powerKw` | number/null | 功率；`null` 显示 `--` |
| `powerSigned` | boolean | 是否显示正负号 |
| `status` | enum | `attention`、`offline`、`partially_offline`、`unbound`、`normal` |
| `firmware` | string/null | 软件版本 |
| `updatedMinutes` | number | 相对加载时间的分钟数 |

派生数据：

- `companyLabel(companyId)`：公司显示名。
- `distributorLabel(companyId)`：样例数据的派生分销商名，只供搜索。
- `deviceLabel(device)`：设备显示名。
- `plantById(id)`：稳定 ID 查找。

### 样例数据概览

- 总数：46。
- 公司：Wattsonic 7、FE 9、Bischoff 8、Winkler 8、EKD 8、KSW 6。
- Plant type：Heating 26、Battery 10、Hybrid 10。
- Device：46 个电站中有 11 个同时包含三类设备；按设备出现次数统计为 Inverter 25、BMS 34、Heater 27。
- Connection：Online 38、Partially online 2、Offline 2、Unbound 4。
- Running status：Normal 29、Attention 13、Unbound 4。
- 空名称/资料未全：`p21`、`p22`、`p23`、`p41`。
- Firmware 缺失：`p21`、`p22`、`p23`、`p41`。
- Power 缺失：`p07`、`p15`、`p23`、`p41`。

## 13. 状态持久化范围

| 状态 | 当前生命周期 |
|---|---|
| 搜索词 | 当前页面实例 |
| 筛选条件 | 当前页面实例 |
| 排序 | 当前页面实例 |
| 列显隐 | 当前页面实例 |
| 公司树展开状态 | 当前筛选浮窗实例 |
| 收藏 | `localStorage`，刷新后保留 |
| 工作区标签及 URL | 工作区标签/路由状态 |

当前没有保存视图、筛选 URL 参数、账号同步、服务端筛选或分页。

## 14. 共享组件依赖

Plants 页面不新增第二套基础样式或交互，主要复用：

- `components/search-surface.js`：搜索框、放大镜、清除按钮；
- `components/popover.js`：浮窗锚定、跟随、开合与 Esc；
- `components/scroll-feedback.js` / `.css`：表格与 Company 列表滚动反馈；
- `components/glass-material.js`：玻璃按钮、搜索框和浮层材质；
- `components/menu-popover.js`：Columns 菜单结构；
- `components/control-states.js`：按钮、图标与文字的 hover/focus 状态；
- `foundations/motion.js` / `motion.css`：刷新、FLIP 和浮层动效；
- `home-assets/plants/` 与 `design/figma/plants/`：Plants 图标及其来源记录。

## 15. 回归测试

主要测试文件：

- `design-preview/tests/verify-plants-api.cjs`
- `design-preview/tests/verify-plants-filters.cjs`
- `design-preview/tests/verify-routing.cjs`
- `design-preview/tests/verify-plant-devices.cjs`
- `design-preview/tests/verify-inverter-settings.cjs`
- `design-preview/tests/verify-components.cjs`

覆盖范围包括：

- live 列表缓存刷新、首次骨架、后台校验和刷新不重复登录；
- 4 个筛选类目与三类二级浮窗；
- stub 15 节点 / live 125 节点公司树、三态复选、搜索和滚动反馈；
- 复选框保持浮窗打开、条件名称点击后关闭；
- chip 添加、移除、单个 Clear、短标签与多行布局；
- 筛选与 Columns 面板对齐；
- 列显隐、Eye / Eye Closed、Plant type 移除；
- 刷新重置筛选、列和排序；
- 默认排序、收藏置顶与跨刷新持久化；
- 行打开详情、Back to Plants、未知 ID 和空名称电站；
- 详情共享页头、`Plants / 电站名` 面包屑、直接深链和未知 ID 末级；
- `?` 提示的 hover/focus、setup 跳转与不透明状态图标；
- Devices 入口打开独立逆变器设置路由、返回 Devices 和 `Check code` 四位明文；
- Inverter settings 的导航、门禁、国别档案、偏离恢复、保存和深浅 / 窄屏；
- 深色、浅色主题；
- 宽屏列宽、表格滚动、页面无整页横向溢出。

文档或实现发生变更时，至少重新运行：

```powershell
cd design-preview
npm run check
$env:WATTDESK_PREVIEW_URL='http://127.0.0.1:4173/plants?glass=figma'
node tests/verify-plants-filters.cjs
node tests/verify-routing.cjs
```

- `2026-12-01` Energy trend 深色模式主折线保留字段语义色，但显示色使用
  `oklch(from 原色 max(l, 0.64) c h)` 和 `.82` 不透明度，对每个语义色单独保证
  最低亮度并保留原色相、饱和度，避免整体发灰和深蓝曲线不可见；不能统一混白、
  整体提亮或降低为灰色。浅色模式直接使用原色与 `.72` 不透明度。交点、图例和
  浮窗色点继续使用完整原色。
