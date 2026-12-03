# Energy trend 功能契约

更新：2026-12-01。

本文是 Plants Overview `Energy trend` 的唯一页面功能契约。视觉共享规则仍以
[设计规范](../DESIGN-SYSTEM.md) 为准，数据接入边界以
[API 接入计划](./API-INTEGRATION-PLAN.md) 为准。

## 线上参考

- 页面：`src/views/plant_v4/overview.vue`
- 主组件：`src/views/plant_v4/components/power-overview/PowerOverviewChart.vue`
- 图表头与图例：`ChartsHeaderNew.vue`
- 折线配置：`useNewStatistic.ts`
- 默认指标：`useInverterDefaultLegends.ts`、
  `defaultInverterLegends.ts`
- 时间范围：`components/DateTimePicker/DateTimePicker.vue`
- 接口定义：`src/api/wattspace/powerStation.ts`

线上能力包括真实多序列时序、设备 / 子系统选择、指标图例、12 个时间预设、
Realtime 轮询、前后周期、拖动缩放、Reset、点击固定读数、全屏、Excel 数据导出、
标签方案增删改、Fault 叠加、设备换机标记和逆变器分组小图。本轮已按当前
WattDesk 的共享组件和视觉体系完成本地化，不复制线上旧布局或浅色样式。

## 本地实现

- 页面装配：`design-preview/src/pages/plants/detail.js`
- 趋势组件：`design-preview/src/pages/plants/energy-trend.js`
- 页面样式：`design-preview/src/pages/plants/detail.css`
- 指标名称 / 单位 / 语义色：`design-preview/src/pages/plants/trend-field-meta.js`
- DTO 映射：`design-preview/src/services/adapters/trend.js`
- 用例层：`design-preview/src/services/repositories/plants.js`
- 浏览器专项：`design-preview/tests/verify-plant-detail-overview.cjs`
- 测试接口专项：`design-preview/tests/verify-energy-trend-api.cjs`

页面仍属于 `/plants/:id?device=`，不新增路由。设备轨决定 `deviceType`：
Inverter 对应趋势 `type=3`、Battery 对应 `type=0`、Heater 对应 `type=1`。
同一设备类型存在多个可绘制子系统时，趋势标题行显示共享 Select 控件；切换后，
时间轴、指标默认值、图例和序列全部更新。

live Overview 的设备轨按实际产品实例生成，URL 额外使用
`subsystem=<subSysId>` 定位具体 Battery/Inverter/Heater。趋势条件首先按
产品类型筛选，再按当前 `subSysId` 收窄；因此一台 Battery 内部只会出现自己的
`System / Cell`，不会把同电站其他 Battery 混在同一选择器。

测试环境当前页面展示 Inverter / Battery / Heater；Battery 的系统选择同时包含
线上 `dataType=2` 的 Cell chart 条件。Cell chart 使用专用电芯接口与图表模式，
不能把模块的 `Max/Min Cell` 指标冒充为逐节电芯曲线。

## 接口

### 可绘制系统

```text
GET /tsd/condition/list?plantId={plantId}
```

关键字段：`chartsId`、`subSysId`、`subSysName`、`dataType`、`tsdType`、
`pvList`。页面按 `dataType` 过滤为 Inverter / Battery / Heater 系统。

### 默认指标

```text
GET /seq/chart/config/legend/list?type={0|1|3}&platform=0&subSysId={subSysId}
```

`defaultShow=true` 的 `serverPropertyName` 是首屏选中指标。页面再根据当前
`tsdType` 和 `pvList` 过滤不适用项，避免把其他机型的分组混入图例。

### 时序数据

```text
POST /plant/subSys/tsd/list
```

请求体：

```json
{
  "startTime": 1795737600000,
  "endTime": 1795823999000,
  "subSysId": "1993876870021177346",
  "fieldList": ["soc", "power"]
}
```

测试环境当前存在两种响应结构，adapter 必须同时兼容：

- 逆变器：`{time, [serverPropertyName]: number[]}`
- 电池：`{xaxis, yaxis: [{[serverPropertyName]: number[]}]}`

adapter 统一输出 `{times, series:[{field, values}], raw}`。页面只消费稳定
DTO，不直接读取后端字段。`null` 保持为空值，不补零。
`errorFault` 是叠加轨道指标，不进入 `/plant/subSys/tsd/list` 的 `fieldList`。
Battery 的 `maxVoltage / minVoltage / maxTemperature / minTemperature`
可能与同名 `*DeviceNo` 数组成对返回，也可能以 `{value, deviceNo}` 对象返回。
adapter 必须把设备号保存到对应序列的 `deviceNumbers`，设备号数组不得成为
独立折线；主图和拆分图读数在数值单位后追加 `(deviceNo)`。

### 电芯时序

```text
POST /tsd/bat/cell
```

请求体：

```json
{
  "startTime": 1796000000000,
  "endTime": 1796086400000,
  "bmuSns": ["BCU-PACK-01", "BCU-PACK-02"]
}
```

每个模块最多同时请求 3 个。响应为 `{chartsId, chartsName, data}` 数组；
`data` 内的 key 可包含 `_cellN`、`_voltage`、`_moduleBalance`、`_soc`，
观测值为 `[timestamp, value, metadata]`。adapter 必须统一为共享时间轴、
`cell-voltage / module-voltage / module-balance / cluster-soc` 四类稳定序列，
保留 `null` 和 `metadata.isBalance`，不得把缺失值补零。

### 电芯均衡历史

```text
POST /tsd/bat/cell/balance
```

请求体与电芯时序一致：`{startTime, endTime, bmuSns}`，最多 3 个模块。
`_cellN` 的 `0 / 1` 观测映射为 `balance-status`，并保留
`metadata.startTime / endTime`。选中 `Balance status` 时，主图上方出现独立
`64px` 状态轨，主图让出对应高度；状态轨不带左侧标题，只用一个个水平线段表示
连续“均衡中”区间，不连接 0/1 折线。每个模块一条 lane。悬浮状态段时显示
`Balance Function` 列表；不显示 `CELL / FROM / TO` 表头。每行左侧为 Cell 名，
右侧为合并时间范围，格式与 Fault & warning 一致：开始显示完整
`YYYY/MM/DD HH:mm`，同日结束只显示 `HH:mm`，跨日结束显示完整日期时间，
无结束时显示 `--`，中间用 `–`。浮窗宽使用 `max-content`、上限 `440px`，body
最大高度 `285px`；浮窗底部贴近当前状态矩形顶部上方约 `8px` 并只在内部滚动，
状态轨层级必须高于控制行。关闭类别后状态轨隐藏并恢复主图行号。

### 标签方案

```text
GET    /seq/chart/config/tag/name/list?type={0|1|3}
POST   /seq/chart/config/tag
PUT    /seq/chart/config/tag
DELETE /seq/chart/config/tag/{tagId}
```

新增 / 更新请求体：

```json
{
  "tagName": "Morning overview",
  "type": 3,
  "legendIdList": ["legend-id-1", "legend-id-2"]
}
```

更新请求额外包含 `tagId`。标签读取和选择使用真实测试接口；自动化中的新增、
编辑、删除一律通过 route mock 验证 payload，不修改共享测试账号的标签数据。

### Fault 叠加

```text
GET /plant/log/alarm/list
```

查询参数为 `subSysId / startTime / endTime`。adapter 将
`realStartTime / realEndTime` 优先作为真实区间，缺失时兼容
`conditionStartTime / conditionEndTime`，并映射名称、四位代码、类型、设备和 SN。
Fault 区间显示在图表顶部不占布局的事件轨道；轨道不显示标题、空态文案、
灰色底板或内描边。类型 3 使用红色，其他 warning 使用橙色。超过当前查询区间
的部分裁切到边界，未结束事件延伸到查询终点；没有可见事件时轨道整体隐藏，
不保留空白占位，也不改变图表、缩放条、标签或 Statistics 几何。时间区间重叠的
多个报错必须分配到不同泳道并向下展开为多行；不重叠事件复用空闲泳道。Fault
区域高度固定为 `28px`，泳道增加时只缩小每个事件条的高度并均分可用行距，每行
提供轻量虚线引导；仍保持绝对叠加，不能推动下方几何。
即使两个事件的开始和结束时间完全相同、时长为零，也必须占用不同泳道并各自保留
可见命中区，不能因区间重叠判断复用成同一条线。
Fault 与换机事件浮窗挂在 portal 中，左侧字段名与右侧值统一使用主文字色；浮窗通过
`placement:"above"` 放在线图上方。打开事件浮窗时必须清除折线读数、十字线和
固定状态，悬停事件条期间 pointermove 不得重新打开读数。

### 设备换机

```text
GET /plant/product/replacement/record/list/subSys/{subSysId}
```

查询参数为 `startTime / endTime / status=1`。有效记录在绘图区画一条竖向标记线，
并使用线上原始 `device_replacement_marker.png`；hover / focus 显示时间、旧 SN、
新 SN 和操作人邮箱。标记图标必须位于绘图区垂直中心，竖线贯穿绘图区；事件
浮窗放在线图上方，打开时让折线读数和十字线消失。

### 数据导出

```text
POST /tsd/download
```

逆变器请求 `{downloadType:"INVERTER", startTime, endTime, subSysId, fieldList}`；
Battery 使用 `BATTERY`（选中 Cluster 时附 `bcuSn`），Heater 使用 `WATTMATE`，
Cell chart 使用 `{downloadType:"BATTERY_MODULE", startTime, endTime, bmuSns}`。
共享 API client 以 blob 响应
读取文件，文件名优先使用 `Content-Disposition`。stub 模式导出当前可见序列的
CSV，仅用于本地功能验证，不宣称为线上 Excel 文件。

## 交互

- 默认范围为电站时区的 `Today`；日期按钮复用共享
  `createDatePicker()`。Energy trend 向共享控件传入 `presets`、
  `resolvePreset` 和 `commitPreset:true`，预设范围立即查询并关闭浮层；
  自定义日历仍通过 `Apply` 提交。Home 等其他日期控件保持“预设写草稿、
  Apply 提交”的既有语义。
- 预设在线上顺序固定为 Realtime / Today / Last 2 days / Last 3 hours /
  Yesterday / Last 7 days / Last 12 hours / This month / Last 30 days /
  Last 24 hours / This year / Last 12 months。当前小时为 Realtime，每
  `4000ms` 重读一次；切换其他周期、发生缩放或页面隐藏时停止轮询。
- 左右箭头按当前范围的同长度上 / 下周期移动；未来周期的 Next 禁用。
- 周期按钮显示按范围结构推导：完整单日只显示 `Today / Yesterday / Nov 29`，
  不能把同一天写成起止两天；完整月显示 `Nov 2026`，完整年显示 `2026`。
  Previous / Next 对完整日、月、年分别按日历单位移动，不能按毫秒时长平移，
  避免 DST、月长和闰年导致范围溢出。
- 不显示可见的 `Energy trend` 标题和标题旁参数行。左侧动作组先显示当前系统
  切换（存在时），再显示 `Metrics / Cells`；指标按钮使用折线图图标、纯文字
  标签和右侧下箭头，不显示选中数量。时间导航、日期、Reset、导出和全屏位于右侧。
- `Metrics` 打开共享 Glass Surface 菜单，按线上 `ChartsHeaderNew.vue` 的
  PV / Battery #1 / Battery #2 / Genset / Grid(Meter) / Backup Load /
  Inverter AC / Grid-Tied Inverter / Grid Load / Status 分成独立卡片。实际展示
  顺序为 PV、Genset、Grid(Meter)、Backup Load、Status、Battery、Inverter AC、
  Grid Load、Grid-Tied Inverter。桌面最多四列且同排卡片等高；直接指标占整行，
  PV / Genset / Grid(Meter) / Backup Load / Inverter AC 的相数据保留线上 label
  宽度与等宽子行，Battery 成对指标、Grid Load / Grid-Tied Inverter 三相指标
  也必须保持无标题子组，不能拍平成整行。卡片包含线上语义图标、标题和 `28px`
  指标行；行内只显示线上 alias / name，不显示序列色点或单位。选中行复用
  页面页签的 `--wd-fill-primary` 底、`--wd-label-primary` 文字和
  `1px --wd-label-quaternary` 内描边；底部 `Clear / Select all` 都使用共享中性玻璃
  按钮、间距 `8px`。原生滚动条隐藏，菜单只保留一个共享滚动轨道。可多选，
  指标变更后重新请求。
- Metrics 桌面宽度上限为 `1150px`，从触发点向右展开后按通用浮窗规则左移 `30px`（当前圆角）并保持在主工作区内。卡片底色使用 `5.5%` 中性墨且无描边，确保底部边界仍可辨认。组头图标、组标题和子组标签统一使用
  `Labels/Secondary`；子组标签为 `11px / 590`，选项文字为 `13px / 510`。
  所有选项与组标签必须完整显示，不能用省略号掩盖宽度不足。卡片为无描边圆角表面，底部动作行左缘与首卡内容线对齐。
- 接口 `groupName` 是分组位置的第一来源，本地字段规则只可兜底。`Inverter
  Frequency` 固定进入 `Backup Load` 第二行，`Inverter AC` 第三行是
  `Grid Frequency`。`dgLight=0` 时不显示 Genset；单电池
  `bat2PowerTotal` 使用 `Battery Total Power` 名称并排在 Battery 卡首行。
- Battery（`deviceType=bms`，趋势 `type=0`）与 Heater（`deviceType=heater`，
  趋势 `type=1`）不使用上述分组卡。这两类设备的 Metrics 是约 `340px` 的窄
  浮窗，只渲染一个无组头、无组图标、无分图入口的单列纵向列表。行顺序严格按
  `/seq/chart/config/legend/list` 返回顺序；已知字段显示
  `trend-field-meta.js` 的线上前端名称，未知字段回退接口 `legendName`。
  Battery 固定使用 `SOC(%)`、`CCL(A)`、`DCL(A)`、`Max. Cell(V)(ID)`、
  `Min. Cell(V)(ID)`、`Power(W)`、`Total Charged(kWh)`、
  `Total Discharged(kWh)` 等线上名称；Heater 固定使用
  `Heating Power(W)`、`EMS Target Power(W)`、`Grid Target Temp.(°C)`、
  `Solar Target Temp.(°C)`、`Water Temp.(°C)`、`Solar Heating(W)`、
  `Grid Heating(W)`、`L1 Voltage(V)`、`L1 Current(A)`。各指标使用线上语义色；
  深色模式通过统一亮度下限保持可见，不能把所有 Battery / Heater 曲线压成
  同一组绿色或任意本地哈希色。折线
  读数同样使用单列无分组列表，顺序与 Metrics 一致。Inverter 和多指标分图继续
  使用组卡，不得被扁平模式覆盖。Metrics 菜单保持约 `340px`；折线读数使用
  `max-content`，最小 `220px`、最大 `280px`，不能固定占满 340px。
- Battery Metrics 使用混合行布局但保持接口顺序：SOC、Voltage difference、
  SOH、Power、Fault & Warnings 等独立或重要指标占整行；只有相邻同类指标才
  配对为等宽两列，包括 CCL / DCL、Max. Cell / Min. Cell、Current / Voltage、
  Max. Temp. / Min. Temp.、Total Charged / Total Discharged。不能通过跨项
  搜索把不相邻字段拉在一起。Heater 继续每项一行。
- Battery 的 `dataType=2` 条件在系统选择中显示为 `(Cell)`。进入后控制按钮由
  `Metrics` 改为 `Cells`，隐藏普通 Tags，并打开 Cell chart 数据菜单：
  `Module voltage / Cell voltage / Balance status / Cluster SOC / Module balance`；
  默认选择
  Cell voltage 与 Cluster SOC，默认模块为当前簇第一个。模块选择框与数据类别
  使用同一指标行样式并固定三列；最多同时保留最后点击的三个模块，新增第四个
  时淘汰最早点击项。
  每个模块包含 24 个 `Cell #n` 序列，同模块共用线上语义色。Cell 读数必须使用
  顶部 `YYYY/MM/DD HH:mm:ss`、Cluster SOC 摘要和按选中模块生成的水平模块卡；
  每张卡显示 Module Voltage、按需显示 Module balance 状态，并以两列完整展示
  24 节 Cell。`metadata.isBalance` 为真的 Cell 只在对应行显示柔和红色底，
  `currentCellBalanceData` 只作为缺失 metadata 时的同步时刻兜底；不得再生成
  balancing cells 独立列表，不得遗漏 null Cell 行。三张模块卡优先并排，
  浮窗宽度随模块数取 `520 / 620 / 720px`，窄屏逐级回落为两列或一列；模块卡
  本身完全取消边框和边缘光影，只保留背景与底部 `7px` 圆角；Cell 两列均分，
  中间只保留约 `10px` 且纵向无 gap，每个小矩形保留 1px 底边；均衡态四角统一
  使用 `5px` 圆角，不得只圆上方两角，所有 `Cell #n` 编号和值必须完整。
  不加载 Fault / 换机辅助层。Realtime + Cell 模式
  在图表右上显示最新时刻快照，包含模块电压、模块均衡状态和以 6 列网格排列的
  全部电芯值；每 4 秒轮询时原位更新。取消全部模块或类别显示 Reset，并恢复
  默认模块和默认类别。
- 系统选择控件位于左侧动作组最前方，指标按钮紧随其后；日期导航、周期、导出
  和全屏保留在右侧动作组。恰好两个条件且包含普通 System / Cell 时使用共享
  `createSegmentedControl()` 显示 `System / Cell`，三条件及以上使用共享
  `createSelectControl()`。控件宽度按标签内容自适应，按钮与下拉浮窗不得写
  页面私有样式。切换时保留同一 Segmented Control DOM，`Metrics / Cells` 文案
  使用共享 `280ms` 内容生长和淡变，不能重建控件造成闪烁。
- 多系统 Select 使用共享 compact `13px / 510 / 18px` 字体，浮层显式
  `align:"start"`，左缘与 trigger 对齐；菜单宽度取
  `max(triggerWidth, 200px)`，长名称仍由共享省略与视口夹取处理。
- 多簇 Battery 的簇选择必须收进左侧 `System / Cell` 分段控件，不能另放独立
  Cluster Select。默认选中真正未过滤的 `System`，System 文字右侧显示小三角。
  菜单使用共享 `.wd-menu-list` / 36px `.wd-menu-row`，固定列出 `System`、
  `Cluster #1`、`Cluster #2...`；不得把菜单行直接挂到带 `gap:10px` 的
  `.wd-menu` 下形成大留白。选择簇后 System 段文案改为该簇名，普通时序与
  Battery 导出携带当前 `bcuSn`；重新选择 System 时清空 `bcuSn`。宽菜单必须让
  共享 `registerPanel()` 自动执行 `_autoOutside`，调用处不得传 `offsetX:0`
  关闭该规则。Cell 模式
  继续在 Cell 数据菜单内选择 Cluster，并把当前簇传给 Cell 与 Cell balance 请求。
  当前选中项必须显示共享 `selection/check-circle.svg` 圆形对勾，不能使用普通勾线。
  System/Cluster 菜单和 caret 只在 `clusters.length > 1` 时出现；单簇时仅保留
  System，不得生成仅含一个 Cluster 的无效选择。
- 图表容器必须显式占用趋势主网格第 3 行。Cell 模式隐藏 Tags 后，第 2 行高度
  为 `0`，图表继续占满 `1fr` 主行。无数据、错误和加载内容在该完整图表内居中，
  共享位置参数为 `--plant-overview-state-padding:24px` 与
  `--plant-overview-state-offset-y:20px`；拆分图空态使用同一 padding 且偏移
  为 `0`。不能依赖 CSS Grid 自动排布，否则空态会掉进上方 120px 行。
- 首次请求可能返回当前条件下的全部序列，而首屏选中集合来自
  `defaultShow` / `defaultFieldIds`。在第一次 `renderChart()` 前必须用该集合
  过滤 `currentSeries`；否则菜单显示 6 项、图表却画出 11 条，直到下一次交互
  才纠正。成功空态、清空全部指标和 Reset 仍按下方状态规则执行。
- 多序列曲线必须按单位共享缩放，不能每条线独立铺满全高。Power、Voltage、
  Current、Temperature、Percent、Energy、Frequency 分别成组，同组共享
  `min / span`；当两条或多条曲线明显近似重合时，按组序分配对称竖向 lane，
  并用压缩 amplitude 保证完整、可辨识的曲线形态。曲线数量越多 lane span 越
  克制，24 条 Cell voltage 各占不同 center，但不能把每条压成不可阅读的直线。
  数据坐标映射固定为 `center + (normalized - .5) * amplitude`；折线使用平滑
  cubic segment，null 值断线。Inverter、Battery、Heater 与 Cell 共用该布局，
  hover / focus 浮窗和导出继续使用原始值。
- 绘制层使用共享 `createSampledSmoothPath()`。单条 path 的目标点数取
  `clamp(plot.clientWidth * 1.1, 96, 1200)`；超过预算时按连续非空段 bucket
  采样并保留每段首尾、局部 min/max，确保尖峰和断线不丢。采样结果只用于 SVG，
  原始 `currentTimes / currentSeries` 必须继续供 hover、浮窗、键盘、CSV 和导出
  使用。`plot.dataset.renderSampling` 为 `full / adaptive`，并暴露原始点数和
  实际绘制点数，方便真实项目监控。
- 首次折线动画超过 `24` 条时只对整个 line group 执行一次揭示动画；较少曲线才
  使用逐线 stagger，且总 stagger 不超过共享 panel 时长。不能为 50–100 条序列
  同时启动几十个独立裁剪动画。`plot.dataset.lineAnimationMode` 暴露
  `group / staggered / none` 供回归。
- 时间轴标签密度由容器实际宽度和标签类型决定：时钟标签最多 6 个，多日标签
  最多 5 个，首尾必须保留；标签不可重叠。ResizeObserver 变化后用 rAF 合并
  重排，不重建图表。
- 指针 hover 的读数更新必须每帧最多一次。Realtime 后台轮询不播放折线入场动画，
  Fault / 换机辅助请求最多阻塞主图 `320ms`；`loadAuxiliary({render:false})` 的
  结果只由随后的 `renderChart()` 提交一次，避免重复渲染。条件与图例已有缓存，
  已知 `subSysId` 时应并行预取图例，不得串行增加首屏往返。
- 指标全部取消时显示空态，不把空数组当成“使用默认值”。
- 删除当前选中的标签后，必须恢复应用该标签前的指标集合，并立即重新查询；
  不能只取消标签高亮而让图表继续停留在被删标签的指标上。
- 打开 Metrics 后直接关闭且没有改变任何指标时不得重新请求趋势数据。指标点击
  仍合并到一次延迟查询，新的周期 / 系统 / 重试请求会取消尚未执行的旧指标查询。
- 图表 hover 显示当前时间及各序列读数；键盘聚焦后使用
  Left / Right / Home / End 移动读数。
- 读数浮窗使用当前 WattDesk 的静态 Glass Surface，不复用旧灰色底板：18px
  圆角、时间和值使用主文字色、指标名为共享 `--plant-overview-ink-secondary`
  灰阶 `12/510`。
  指标名使用线上 `defaultInverterLegends.ts` 的完整 `name`，不能显示本地缩短
  alias，必须单行完整显示，不能换行或 ellipsis。左侧色点 `8px`、无阴影、仅 `1px`
  细描边；hover 竖线使用 `1px` 主文字色实线，透明度约 `.72`，不使用虚线。
  鼠标离开绘图区后必须用 `setAttribute("hidden","")` 真正隐藏 SVG 竖线，
  显示时用 `removeAttribute("hidden")`，不能只写 SVG 的 `.hidden` 属性。
  图表 SVG 使用非等比拉伸，交点必须按 `PLOT_WIDTH / clientWidth` 与
  `viewBoxHeight / clientHeight` 补偿椭圆 `rx / ry`，确保屏幕包围盒是正圆。
- 单击图表固定读数，并将浮窗转为可交互；浮窗提供关闭按钮，点击图表外关闭。
- 图表横向拖动建立时间选区；释放后查询缩小区间并显示 `Reset`。Reset 返回
  当前基础周期，不重置指标选择。
- 绘图区下方始终显示与 Inverter settings SOC 范围条同构的时间缩放条：
  `24px` 透明命中区，未选中轨道和填充区间使用中性灰，默认线高 `4px`；
  轨道 hover 或手柄 `focus-visible` 时增至 `8px`。两端是 `16px` 共享玻璃圆钮，
  无内部小点，并在同一 hover / focus 状态下同步 spring 放大。
  轨道和选中区间从 `4px` 到 `8px`、圆角从 `2px` 到 `4px` 必须走共享
  `360ms` `ease-content-settle` 缓入缓出，不能瞬时切换；SOC 范围条同步复用。
- 点击轨道会移动距离最近的端点；拖动端点时，手柄、填充和跟随浮窗按指针连续
  更新，松手后提交查询。方向键逐点移动，Page/Shift 粗调，Home / End 到达边界。
  手柄 hover / focus 显示共享 Glass 时间浮窗，离开或 blur 关闭，拖拽期间保持
  显示。手柄 focus-visible 只保留玻璃态、轨道和浮窗反馈，不显示黑色外圈
  outline。缩放后 `Reset` 返回当前基础周期和完整全宽。
- 初次加载使用共享 `chart` skeleton；标签行从首帧起保留固定布局，时间轴和
  坐标轴在 `ready` 前只隐藏可见性、不回收占位，不能先显示一条会位移的缩放条。
  主时序、Fault 和换机数据必须合并后再首次提交图表，不能让折线先出现、随后
  再因辅助数据返回发生第二次布局。已显示内容后的刷新继续保留旧图，只显示轻量
  底部加载线，并在新数据完整就绪后一次性替换。
- 初次加载超过 `700ms` 时必须在 skeleton 上显示可读的
  `Loading Energy trend` / `Fetching time series and fault context.` 文案，不能让
  用户只看到近空白画布。Fault / 换机辅助请求最多阻塞主图 `1200ms`；超时后先用
  已返回的主时序提交图表，辅助请求稍后到达时只更新绝对叠加层，不重新布局主图。
  主时序失败时必须显示 `Trend data unavailable`、具体错误文案和共享 `Retry`；
  错误面板必须真实挂载在绘图区内，不能只切换 `data-trend-state` 后留下空白。
- 刷新失败时必须移除旧 SVG、读数、Fault / 换机层、Cell 实时快照与拆分图内容，
  隐藏旧 Balance 轨并禁用导出；不能在新错误态下层继续显示上一次的图表和浮层。
- 空数据、加载失败和指标为空都有独立正文状态。接口失败使用共享 Retry；接口成功
  但当前范围没有读数时使用 Reset，点击后恢复到电站时区的 Today、清空缩放和当前
  标签，并恢复该设备类型的默认指标后重新查询。指标全部取消时仍显示 Reset，点击
  后同样恢复默认指标和今天范围，不能让用户停留在无操作入口的空态。
- 标题行右侧提供 Excel / CSV 导出与全屏按钮。全屏将同一趋势节点移动到
  `body` 下并铺满视口，Escape 或缩放按钮退出，关闭后回到原布局和触发焦点。
- 下载 / 导出图标使用 `20px` 图形盒，全屏图标使用 `13px` 图形盒，以补偿两份
  SVG 的不同内边距并保持光学大小一致。绘图区下移 `7px`，使图表框上 / 下留白
  约 `7 / 8px`；缩放条下移 `8px`，时间标签位于 `top:14px`，缩放条到时间约
  `5px`。Fault 叠加不参与网格高度，显示与隐藏都不得移动图表和缩放条。标签行
  从首帧保留 `4px` 下外边距，标签胶囊与新增按钮间距为 `8px`。
- 全屏按钮在进入 / 退出时只替换 glyph，不重建按钮或删除 `.wd-glass-material`；
  两个状态下都保持相同的 36px 玻璃圆底。
- 进入全屏使用约 `200ms` 轻缩放与 `7px` 模糊。退出时先捕获当前全屏视觉快照，
  再立即把真实 section 恢复进原 grid 占位；快照只做原地 opacity 交叉淡出，
  `120–160ms` 后移除，不缩小、不位移。不得对全屏大画布做逐帧 blur、非等比
  压缩，也不得等动画结束才切换布局。快照必须 `inert`、
  `aria-hidden` 且无指针事件；状态、图标和 `dataset` 立即切换，焦点在快照清除后
  恢复。`prefers-reduced-motion` 下直接切换。
- 导出请求期间按钮保持可辨认的高亮状态：下载图标与旋转环统一使用
  `Accents/Blue`，不能因按钮 disabled 变成 Quaternary 灰。
- 标签行列出当前设备类型的线上标签。标签可点击切换；选中标签显示编辑入口。
  点击已选中的标签会取消选择，并恢复套用该标签之前的指标集合；编辑后保存
  仍保持该标签选中，不按取消选择处理。
  整颗标签胶囊都是命中区，不能只有内部文字按钮可点；padding、选中底色和玻璃
  表面边缘也必须在第一次点击时完成切换。
  标签因选中、取消、改名或编辑图标显隐发生宽度动画时，文字必须始终保持单行。
  共享 `.wd-glass` 宿主会强制 `overflow:visible`，因此由内部文字按钮
  `flex:1 1 auto`、`min-width:0`、`white-space:nowrap`、`overflow:hidden`
  自行裁切中间帧；不能把长标签折成两行或让文字压住设置图标。
  Add / Edit 使用共享 Modal、Adaptive 字段、分组数据选择、共享滚动反馈和
  统一底部操作栏；Edit 另有危险删除确认。
- Tag Add / Edit 弹窗不再显示说明副标题。标题图标使用共享语义图标：
  Add 为加号、Edit 为编辑铅笔，并沿用标准 `40px` 中性底托和 `Labels/Secondary`
  颜色；Tag 专用 glyph 使用 `18px`，不能沿用普通 Modal 的 `22px`。
  两种状态统一使用共享窄版 `640px` 弹窗，窄视口以 `calc(100vw - 40px)` 收边；
  Tag name 使用外置字段标签 + `36px` 共享 Adaptive 输入面，打开弹窗不得
  自动聚焦名称输入框。内容区左右内距 `22px`，选择区卡片复用 Metrics 的无描边
  卡片、组图标、行字号和页签式选中态；完整滚动轨道通过共享
  `createScrollFeedback({railGutter:4})` 占用独立右侧槽位并自动形成
  `right:-14px`，不得压在卡片或内容 viewport 内，也不得由页面写局部负偏移。
  选择区默认启用共享顶部 / 底部回弹。选择区默认只显示最多两整行卡片，按实际行高
  截断，第三行起通过滚动进入，不能默认露出半张卡。内容区不使用额外底部留白，
  卡片/选择区结束位置直接贴合操作栏分割线；弹窗卡片按自身内容高度贴合，不能
  因同一行存在更高卡而在短卡底部拉伸空白底面。Edit 的 `Delete` 位于标题栏
  右侧关闭按钮之前，底部 `Cancel / Save` 使用共享操作栏整体居中。
- 标签胶囊与新增按钮默认使用共享玻璃材质，按钮间距固定 `8px`。选中标签改用
  共享 `.wd-button--gray-solid` 灰色实底按钮，复用 primary / `danger-solid`
  的实底光学、hover 和阴影规则；标签文字、设置图标及其 hover / focus 状态固定
  为白色。标签因选中、取消、改名或编辑入口显隐发生宽度变化时，必须使用共享
  内容生长动效，不能瞬跳。标签横向滚动容器上下各保留 `16px` 绘制区，避免
  实底按钮的 `4px / 10px` 阴影被 `overflow` 裁切。编辑入口使用 `16px` 的简洁
  实心设置图标。新增标签按钮使用纯加号，不使用带实底方块的完整 add-tag 图标。
  新增按钮与标签胶囊同高，当前为 `28×28px`。
- 指标字段的颜色、alias、单位与名称以
  `design-preview/src/pages/plants/trend-field-meta.js` 为准，该文件逐项复制线上
  `defaultInverterLegends.ts`，不得再按本地哈希从分组色板取色。分组图标使用
  `home-assets/plants/trend/` 下的线上原始 `pv / battery / genset /
  grid_meter / backup_load / grid_inverter / grid_load / status` SVG。
- 图例可见性必须同步线上机型规则：PV stream 按 `pvList`；Genset 仅
  `tsdType=5/6/7`；Battery #1 仅 `5/7/10/12`；Battery #2 仅
  `6/7/11/12`；Grid-Tied Inverter 仅六 CT 模式 `meterCtChannelMode=14050`
  且图例配置存在。单电池机型标题为 `Battery` 且不显示重复的 `bat1Power /
  bat2Power` 行；`tsdType=7/12` 双电池才使用 `Battery #1 / Battery #2` 并保留
  各自 Power 行。同一字段在多电池卡片中出现时，所有对应可见行必须同步选中态。
- `Metrics` 每组标题提供分图入口。分图卡片支持标题菜单、整组指标调整、单卡
  放大 / 还原、关闭、拖拽排序，以及 Alt + Left / Right 键盘排序；Reset 仍
  作用于所有分图共享的时间窗口。
- 点击任意分图入口时，必须同时进入 Energy trend 全屏并创建对应分组卡片，
  不能只在页面内追加一张小图。全屏中的主图与所有有数据的拆分卡共享
  `currentTimes` 时间域和唯一时间轴；卡片不重复绘制独立时间轴。主图或任一拆分卡
  hover / focus 时，只计算一个共享时间索引，主图与所有有数据的拆分卡同步显示
  同一时刻的十字线、交点和组内读数浮窗。拆分卡浮窗使用紧凑 Glass 表面，
  含完整时间与组内全部有效值；离开整个拆分区域后统一隐藏。
- 普通非全屏视图不支持常驻拆分卡。退出全屏时必须清空 `splitGroups`、
  单卡放大状态和所有拆分浮层，回到只有主图的 Overview；再次点击分图入口才重新
  进入全屏拆分视图，不能把拆分状态带回普通页面。
- 全屏拆分网格按卡片数量自适应：1 张铺满整行，2 张等宽均分；更多卡片使用
  两列，奇数数量时最后一张跨整行。可用纵向空间在行之间等分，卡片默认等高并
  拉伸到拆分区域底边，不得因为固定 `300px` 高度、基础 `244px` 高度或左右固定
  两列而留下右侧、底部的大块空白。
- 唯一时间轴的首尾和中部标签与首排拆分卡之间必须保留独立净距，不能因为时间轴
  的 `top` 光学偏移而压到卡片标题行。拆分卡右上放大 / 关闭图标使用 `15px`
  图形盒，比原 `14px` 略加粗；组指标浮窗最大宽度 `500px`。

## 视觉

- 继续沿用 Overview 的连续画布、顶部 `1px` 全幅不透明分隔线和 `0.6px`
  图表网格，不增加卡片底色、圆角外框或阴影。桌面分隔线左右各外扩 `32px`
  到内容面板边缘；窄屏外扩 `16px`，移动端全屏为 `18px`。颜色由
  `--plant-overview-separator-color` 统一给出，不能直接叠半透明色导致上下两条线
  因背景渐变而视觉粗细不同。原 `2px` border 改为透明布局轨继续占位，只在
  `top:-2px` 的 `::before` 中用 `border-top:1px solid` 绘制可见线，避免正文位置
  变化、双线叠加和非整数 DPR 下的不同栅格厚度。DPR 1.5 下实际 used value 为
  `0.666667 CSS px`，即一个物理像素。
- 标题保持 `Subheadline/Emphasized`；参数标签使用小号次级文字与 7px 序列色点。
  操作区使用 36px 共享玻璃圆钮 / 胶囊，指标菜单使用共享 Glass Surface。
- 多序列按数据语义使用共享 Accent token；同一序列在折线、图例和读数中保持
  同一颜色。同单位序列共享纵向 `min / span`；检测到近似重合时再分配自适应 lane
  和压缩 amplitude，复现线上多 Y 轴的并列比较行为；读数必须
  带单位和真实时间。主折线保留线上字段语义色，但统一使用 `.72` 透明度降低视觉
  重量；深色模式显示色使用 `oklch(from 原色 max(l, 0.64) c h)` 和 `.82`
  不透明度，对每个语义色单独保证最低亮度并保留原色相、饱和度；不能统一混白、
  整体提亮或降低为灰色。浅色模式直接使用原色并保持 `.72` 不透明度；交点色点和
  读数中的图例颜色保持完整不透明。
- hover / focus 读数使用 WattDesk 静态 Glass Surface，不再复用旧线上
  `e-tooltip`。浮窗 18px 圆角，时间和值使用主文字色，名称使用共享
  `--plant-overview-ink-secondary` 灰阶 `12/510`；不随指针 Y 上下移动。
  读数按 Metrics 卡片分组，组顺序和组内字段顺序与 Metrics 一致。列数按数据量
  自适应：少量数据 1–2 列、中等 3 列、全选等密集数据最多 4 列；同一组数据
  过长时可在列尾续排到下一列并重复组头，不能因整组不可拆产生参差空白。
  完整渲染全部选中值，不得再截断为 `+N more selected`。
  浮窗优先位于图表上方，横向限制在绘图区内，
  避免被左侧内容区裁切并保证十字线完整可见；高度上限为视口可用高度。名称
  必须单行完整显示，禁止换行和 ellipsis；行高紧凑到 `20px` 级别，当前示例
  62 个指标需在一次视口内完整可见。时间格式固定 `YYYY/MM/DD HH:mm:ss`，
  名称使用线上完整 `name`。
  序列色点 8px、无阴影、1px 细描边；十字竖线 `1px` 主文字色实线、透明度
  约 `.72`，指针离开绘图区后立即隐藏，不能停在最左侧。非等比 SVG 的交点
  必须补偿 `rx / ry`，屏幕上是正圆而不是椭圆。没有有效值的采样点不显示空
  tooltip。
- 时间轴使用 `Caption2/Regular`，宽度不足时自动由 5 个刻度降为 3 个。首尾
  标签必须直接使用查询区间的 startTime / endTime，不能取最近采样点；日内
  视图显示 `HH:mm:ss`，多日视图的首尾标签也显示秒，必须准确覆盖
  `00:00:00` 与 `23:59:59` 等真实边界。移动端操作区可换行，图表不产生页面级
  横向溢出。
- 标签条使用 28px 胶囊，按钮间距 `8px`；选中标签使用共享灰色实底、固定白字，
  22px 编辑按钮内使用 `16px` 简洁实心白色设置图标。滚动容器的上下绘制余量
  固定 `16px`，任何实底按钮阴影都不得被裁切。Fault 轨道仅保留当前主题的
  红 / 橙色事件条，不增加标题或承载底板；重叠事件按泳道向下换行，不重叠事件
  复用空余行，泳道虚线仅作轻量引导。事件层绝对覆盖在图表顶部，不改变任何
  下方块体的布局。分图卡片与全屏继续使用当前主题 token。
- Status 拆分卡在 `errorFault` 选中且存在有效事件时，复用同一 Fault 泳道数据
  和红 / 橙色语义，在固定 `28px` 区域顶部叠加事件矩形；单泳道保持最大 `14px`，
  多泳道按数量变细。事件层不参与拆分卡图表布局，也不拦截共享 hover。
- 拆分卡 hover / focus 时不改变卡片边框颜色，不显示黑色外框。拆分读数浮窗
  必须持续挂载共享 Glass Surface；每次更新只替换
  `.plant-trend-split-readout-body` 的内容，不能重写整个浮窗，宿主使用匹配
  特异性的 `isolation:auto`，确保真实背景模糊。主图与拆分图数据线统一使用
  `1.6px` 非缩放描边。
- 全屏读数浮窗必须避开 hover 竖线和当前曲线交点，同时保持在数据点附近：
  在绘图区或拆分卡内垂直居中；优先按曲线走向选择左侧或右侧，主图和多指标拆分卡
  保持约 `10–12px` 安全间距，单指标拆分卡当前 `6px`。浮窗不能吸底、漂到图表
  外缘或覆盖竖线，仍限制在图表或拆分卡内部。
- Metrics 菜单的卡片使用与 WattDesk 一致的浅中性内卡、12px 连续圆角和 1px
  非透明分隔线；卡片内距 `8px`、标题到正文 `6px`、行间距 `3px`。未选中行
  使用半透明主题主背景，选中行复用页面页签的 `--wd-fill-primary`、主文字色和
  `1px --wd-label-quaternary` 内描边。新增标签
  按钮为 `28×28px` 圆角玻璃控件，图标 `12px`，与相邻标签同高。
- 全屏背景使用共享主工作区表面，不复用线上浅色固定值和旧圆角卡片。标签编辑
  弹窗使用共享 40px 语义图标位，普通标题弹窗不新增第二套材质。

## 当前边界

- 测试环境已读取真实标签、Fault 和换机记录；标签创建 / 编辑 / 删除、二进制
  导出响应仅通过 mock 验证，未改动共享测试标签数据。
- 无线实时推送、正式环境权限、生产 API、设备控制和生产数据导出未接入。
- Cell chart 的模块平衡标记来自 `/tsd/bat/cell` 的 `moduleBalance` / 单元格
  `metadata.isBalance`，并在 Cell 电压卡内直接高亮；`Balance status` 的独立
  历史来自 `POST /tsd/bat/cell/balance`，悬浮只输出 `Balance Function` 表格。
  权限控制按本轮用户决定暂缓，未授权状态不作为当前验收项。

## 验收

```powershell
npm run check
npm run test:file -- tests/verify-plant-detail-overview.cjs
npm run test:file -- tests/verify-energy-trend-loading.cjs
npm run test:file -- tests/verify-energy-trend-line-layout.cjs
npm run verify:chart-primitives
npm run verify:energy-trend-api
npm run test:file -- tests/verify-live-overview-cache.cjs
npm run test:file -- tests/verify-api-client.cjs
npm run build:site:public
npm run audit:assets
```

本地专项覆盖默认指标、指标多选、12 个预设、点击固定读数、时间轴、键盘、
拖动缩放、Reset、全屏、导出、标签 CRUD、Fault 轨道、换机标记、分图放大 /
关闭、移动端和深浅主题；加载专项额外锁定标签行与时间轴占位、单次图表提交、
Fault 叠加前后几何稳定。API 专项覆盖 Inverter / Battery DTO、标签读取与 mock
写入、Fault / 换机读取、Realtime 4 秒轮询、导出 payload 和二进制文件名。
