# Fault & warning 功能需求与数据契约

更新：2026-12-02。

入口：Plants Overview 的 `Fault & warning` 卡片。点击卡片背景后在当前 Overview 上方打开列表 Modal，URL 为 `/plants/:id/faults`；点击具体事件行时追加 `faultId` 并直接选中对应详情。`device / subsystem` 查询参数继续保留，但 Fault & warning 默认按电站视图展示所有已连接系统。刷新 `/faults?faultId=...` 必须恢复同一事件；关闭、Escape 或点击遮罩后返回原 Overview 并清除 `faultId`。

## 1. 产品范围

- 概览卡和子页必须读取同一份事件数据，不能一处在本地拼空态、另一处展示真实进行中事件。
- 默认视图为 `All systems`，包含当前电站内所有系统。用户可以切换到具体系统；筛选后列表、计数和详情同步更新。
- 事件类型固定为 `Fault` 和 `Warning`，分别使用红色与橙色语义状态。
- 每个事件必须有四位数字代码，例如 `8596`、`4805`、`1855`。
- 事件状态固定为 `Ongoing` 和 `Closed`。每个事件包含开始时间；已结束事件必须同时包含结束时间。
- 列表排序固定为：
  1. `Ongoing` 在前。
  2. `Closed` 在后。
  3. 各组内按开始时间倒序，最新事件在上。
- `Closed` 事件按开始时间所在月份分组，月份按时间倒序；所有月份默认折叠，用户可独立展开和收起。
- 月份展开和收起只更新当前月份内容，不得重建其他月份卡或整列滚动内容。
  月份事件使用 DocumentFragment 一次挂载并启用 `content-visibility:auto`；大月份
  展开使用透明度与短位移；收起必须同时动画高度、顶部边线、透明度和短位移，
  两者统一使用 compact disclosure `280ms` / `cubic-bezier(.4,0,.2,1)`，让卡片背景
  与内容同步收回，不能先淡出内容再释放背景高度。
  月份在 pointerenter `80ms`、pointerdown 或 focus 时预取，加载期间不显示
  Loading 文案。
- 存在 Ongoing 时默认选中第一条 Ongoing 并展示详情。没有 Ongoing 时不自动选中
  任何 Closed 事件，右侧显示 `No ongoing faults`，由用户主动展开月份后再选择。
  说明固定分两行：第一行
  `No active fault or warning is currently ongoing.`，第二行从
  `Open a closed month to inspect its history.` 开始，不得在 `Open a` 后自动换行。
- 选中任一事件后，右侧详情展示事件原因和解决方式。列表与详情在桌面并排，窄屏改为上下排列。
- 没有选中事件时的详情占位使用共享 `Title3/Emphasized` 标题和
  `Footnote/Regular` 说明，在完整详情区居中后统一上移 `20px`；已有 Closed
  月份时不得同时渲染列表空态。

## 2. 页面结构

### 2.1 Operations 概览卡

- 标题：`Fault & warning`。
- 有进行中事件时显示完整数量，并在标题栏右侧显示 `{count} alerts`；卡片只列出事件标题和共用代码徽章，不在 Overview 行内重复系统名、类型说明或设备 SN。具体事件行是原生按钮，点击后进入该事件的详情。
- Fault 卡头压缩为 `20px` 高并使用 `6px` 行间距；事件行固定 `30px` 行高、上下内距为 `0`、左右内距 `16px`，内容列 `row-gap:0`，相邻行直接相接，不得恢复旧的 `36px + 2px` 节奏。活动行 hover / focus 的浅灰面必须从卡片左内缘通到右内缘、圆角为 `0`，不能只包住文字或出现胶囊底板；空态行不得产生 hover 灰底。
- Overview 卡不使用滚动条或果冻条。事件内容超出时裁切并以底部渐变遮罩隐入背景。右侧 Operations 三卡保持 `8px` 间距：无告警时 Fault 保持 `80px` 空态；1–2 条时卡高跟随标题栏和报错行真实内容，并在最后一行下保留 `10px` 内距，不得贴底或被 flex 权重拉高；3 条以上时 Fault 才与 System log 分摊剩余高度。Fault 收紧后释放的高度交给 System log，Service tickets 保持内容所需的紧凑高度。
- 没有进行中事件时显示单行 `No ongoing faults`，不显示说明副行；图标使用中性灰
  圆形对号，图标与文字的垂直中心必须重合；
  圆形对号，与文案同一三级灰和 `Footnote/Regular` 字阶，整组居中。
- 不显示 `Clear` 操作。
- 点击整卡打开 `/plants/:id/faults` 对应的 route-backed Modal，保留当前 `device / subsystem`；底层 Overview 不卸载、不替换。

### 2.2 弹窗与列表

- 复用共享 `createModalDialog()`、Depth Reveal、Glass Surface、Esc、遮罩关闭、焦点循环和焦点归还；不得另造遮罩或弹窗动画。
- 桌面弹窗宽 `min(1364px, calc(100vw - 32px))`、高 `min(900px, calc(100vh - 32px))`。标题只出现在 Modal 标题栏，左侧使用共享 `40px` 图标底托，不在内容区重复 `Fault & warning` 页头。
- Modal 标题栏沿用 `22px` 内容边距；Fault 内容区左右同为 `22px`，内部双栏工作区维持最大 `1320px`。详情卡右缘和底部留白必须与标题栏关闭按钮的 `22px` 边距一致。
- 左侧列表填满弹窗底部，列表最后约 `14px` 渐隐到 Glass Surface 底缘高光中；右侧详情保留正常 `22px` 底部留白，不能恢复整列空带。
- 系统筛选与左侧事件卡同宽、同左缘。共享滚动轨道通过 `railGutter:4` 放入内容外侧槽位，不能覆盖列表或详情正文。
- test / live 模式首次只读取 Ongoing 与 Closed 月份索引；展开某个月份时才请求该月事件。不得一次请求全部月份后把数千条事件全部挂载到 DOM。加载、失败和 Retry 必须可见。
- 系统筛选切换时必须使用独立请求代际：旧 Ongoing、月份索引或日历请求即使在切换后返回，也只能丢弃；不能让旧 `subSysId` 的结果覆盖当前系统。月份请求同样按当前代际和月份 key 校验，旧的 loading / error 状态不得清理新请求。
- 底层 Overview 的面包屑与 `Overview / Devices / Site details` 页签保持原状态，不在弹窗打开时改成子页面包屑。
- `System` 选择器默认值为 `All systems`；选项由当前电站的实际系统生成，当前排序为 Inverter、Battery、Heater。
- 系统筛选器外框与左侧卡片等宽，不保留额外左右外边距；内部文字左侧内距为 `17px`，与卡片内容线对齐，与 `Ongoing` 分组之间保留 `20px` 下方留白。展开后的系统菜单与筛选器同宽、同左缘。
- 进行中事件在 `Ongoing` 组中直接展示。
- 已结束事件在 `Closed` 组中按月份折叠。所有月份默认收起；月份标题显示月份、年份和记录数。
- `Ongoing` / `Closed` 分组标题统一使用深灰次级文字色；Closed 的实心圆对勾使用比 Ongoing 图标更小的绘制盒，消除完整圆形带来的视觉放大。月份折叠箭头复用共享 `wd-disclosure-glyph` 的 `--wd-motion-disclosure` 旋转动效，折叠时朝右、展开时朝下。
- `Ongoing` 事件合并在一张分组卡中，多个事件之间使用单条内部分割线；每个 `Closed` 月份也是“月份摘要 + 当月事件”的单张分组卡。状态标题不再额外显示数量。
- 分组标题到第一张事件卡保留 `8px` 间距；Ongoing 与 Closed 两组之间为 `26px`。分组标题、月份标题和事件行统一 `18px` 左右内距。事件行上下内距为 `12px / 13px`，相邻 Closed 月份卡之间保留 `8px` 间距。
- 每条事件至少展示：
  - 事件标题；
  - 带事件类型颜色和图标的四位代码标记，不显示 F/W 字母前缀；
  - 设备图标、系统名和设备 SN；
  - 时间行；`Closed` 事件在一行内显示“开始时间 – 结束时间”，不显示 `Start / End` 文案。
- 列表不再重复详情中的简要说明、设备系统类型和结束时间；这些信息只在右侧详情完整展示。
- 事件行使用统一浅底与圆角形成扫描节奏，不画横线；月份使用单层、克制的摘要卡片承载月份与记录数。禁止嵌套第二层卡片或使用无意义的分隔线。
- 分组卡内部的记录分割线使用与选中行相同的 `Fills/Tertiary` 中性颜色。
- Ongoing 分组卡、Closed 月份卡与右侧详情卡统一复用 Service Ticket 的 `.wd-discussion-card` 材质：深色使用 `Backgrounds/Secondary`、1px 内描边与零位移双层阴影；浅色使用纯白表面并移除内描边和投影。
- 事件标题使用 `15px / 510`，比设备与时间高一级但不使用过重字重；设备与时间使用同一颜色，时间行不再使用更浅的 Tertiary 色。代码徽章图标与数字间距为 `2px`，数字使用标准界面字体 `11px / 510 / 14px`，不使用等宽字体，也不显示 `F/W` 字母前缀。
- Overview 与子页共用 `pages/plants/fault-code-badge.js` 生成代码徽章，避免两处样式和 DOM 再次分叉；徽章只表达事件类型色、图标和四位代码。
- 同一日期内的 Closed 时间段只显示一次日期：`YYYY/MM/DD HH:mm – HH:mm`；跨日时两端保留完整日期。跨日与同日都保持同一语义 `<time>` 数据。
- 列表使用共享滚动反馈。键盘方向键在事件按钮之间移动焦点，Enter / Space 打开详情。
- 列表中的设备与时间图标从首次渲染起就使用 `masks/` 不透明遮罩，不能依赖用户刷新后才被页面级 icon preparation 修正。
- 键盘方向键只在当前可见事件和月份按钮之间移动；折叠月份中的事件不得进入焦点序列。最后一个可见事件之后转到下一个月份按钮。
- 切换系统后，如果原选中事件不再可见，只自动选中筛选结果中的第一条 Ongoing；
  没有 Ongoing 时清空选择并保持所有 Closed 月份折叠。已有 Closed 月份索引时，
  列表不得额外渲染 `No events found`。
- `≤900px` 时用户选择事件后，将详情区平滑滚动到可见位置；减少动态效果时直接定位。

### 2.3 事件详情

- 右侧详情使用一块轻量内容面，标题顺序为 `Event {code}`、事件标题、简要说明。
- 事件标题与简要说明共用左侧一条连续的 `2px` 强调线，行间不出现断口；不要把竖线分别挂在两个段落边框上。
- 信息组固定包含 `Device / Event type / Status / Started / Ended`。`Device` 按线上格式显示 `系统名 | SN`。
- 每个信息标签都必须由同色图标和全大写文字组成；图标使用不透明遮罩，避免原稿透明度把图标削成比文字更浅的灰色。Explanation 与 Corrective measures 标题同样使用同色图标、全大写与一致的标签色。
- 页面标题与 `Event {code}` 使用 `590` 字重；`Ongoing` 状态文字和三根 `3px × 12px` 信号柱使用与事件类型一致的颜色：Fault 取红色，Warning 取橙色。动画以 `--wd-motion-live-status` `1100ms` 周期和 `180ms` 错峰呼吸，减少动态效果时静止。
- `Ongoing` 状态图标使用紧凑的 `16px` 三柱活动指示器，柱体不透明度从 `.55` 提升至 `1`，保证一眼可辨；不得恢复为圆点、同心环或其它与实时活动语义不清的静态标记。
- `Closed` 详情状态只显示文字，不附带圆点、对勾或其它前置图标；列表与 Corrective measures 的完成对勾不受此规则影响。
- 进行中事件的 `Ended` 值为 `Not ended`，使用与字段标签一致的次级色；存在真实结束时间时，Ended 时间值使用主文字色（浅色主题为黑色）。字段图标、标签和占位说明保持同一色彩层级。
- 详情内容面可以保留轻量底色，但不能叠加描边和多条字段分隔线；Modal 内的列表 / 详情工作区必须占满弹窗剩余高度。
- 右侧详情内容面与左侧分组卡使用同一主题表面值，并随右侧列自适应铺满。
- 详情卡内部四周内距为 `36px / 40px`；详情列顶部不再保留额外空白，详情卡从列顶开始，右侧和底部保留与关闭按钮一致的 `22px` 间距。
- `Device / Status / Started / Ended` 等值统一为 `14px / 510 / 20px`，不得混用 12px Caption。
- `Explanation` 展示后端返回的事件原因。
- `Corrective measures` 按后端返回顺序展示解决步骤；不得在前端补造硬件指令或额外步骤。
- `Explanation` 正文与 `Corrective measures` 列表正文统一使用主文字色，排版为 `15px / 22px`，比上方 `14px / 20px` 的详情值大一档；浅色主题为黑色，深色主题为主题主文字色。
- 所有时间使用带时区的 ISO 8601 数据源，并通过共享时间格式化入口展示；列表、详情、同日判断和 `monthKey` 统一使用电站时区，不得使用浏览器本地时区。live plant 先按已知地址 / 国家校正错误或默认接口时区，未知地点才回退 `info.timezone / runtime.timezone`；stub 由站点地址国家经 `plant-timezone.js` 派生并传入 fault DTO / 格式化函数。共享 formatter 按 `timeZone` 缓存，页面不得自行写补零或时区格式化。
- 详情区域保持无外框、无投影和无结构分隔线；原因与解决方式通过图标、标题、留白和正文宽度分层。
- `Closed` 分组与 `Corrective measures` 的完成图标使用共享 `check-circle.svg` 实心圆加负形对勾，不使用弱描边线性图标。

## 3. 当前样例数据

- stub 模式使用 `design-preview/src/pages/plants/fault-data.js` 的确定性样例；test / live 模式读取真实告警接口，不得继续显示固定样例。
- `p25` 用于覆盖完整场景：5 条进行中、5 条已结束、4 个月份、3 个系统。Overview 验证超出内容后的渐变裁切且不得出现内部滚动；Modal 验证列表自身共享滚动、Closed 月份惰性加载和大量历史数据不会一次挂载。
- 其他电站只使用已结束样例，避免正常电站概览意外出现进行中告警。
- stub 模式下，Overview 与 `/plants/:id/faults` Modal 使用上述确定性样例；test / live 模式下 Overview、Ongoing、Closed 月份和详情都读取测试后端真实告警。系统筛选变化时按当前 `subSysId` 重新请求 Ongoing 与月份索引，展开月份时再按同一 `subSysId` 请求该月事件。
- 告警确认、清除、设备控制与持久化仍未接入。接口字段以本文 DTO 为页面稳定契约，真实接入时不得让页面直接依赖后端原始字段。

## 4. 本地 DTO 与待确认后端边界

页面层只依赖下列稳定 DTO，不直接依赖数据库字段或设备协议枚举。stub 模式的
`faultEventsForPlant(plant)` 返回本地确定性样例；test / live 模式由 repository /
adapter 转换为同一 DTO。项目已采样的测试 API 告警
路径见 [API 接入计划](./API-INTEGRATION-PLAN.md) 和
[API 观测记录](./API-CONTRACT-observations.md)。下面示例中的 `/api/v1/plants/...`
是本地 DTO 的传输占位，不是已确认的 WattDesk 测试或生产 endpoint；后端接入时
必须用真实测试响应校准 method、参数和 response，不得直接按示例上线。

已确认的测试读取接口：

```text
GET /plant/alarm/record/ongoing/list
GET /plant/alarm/record/complete/group
GET /plant/alarm/record/complete/month/list
```

查询参数使用 `plantId`，可选 `subSysId`；月份列表必须带 `month`。线上
`logType === 3` 为 Fault，其他为 Warning；时间字段为 13 位毫秒时间戳，
`cause / solution` 分别对应 Explanation / Corrective measures。

### 4.1 列表

```http
GET /api/v1/plants/{plantId}/fault-events
```

可选查询参数：

| 参数 | 说明 |
|---|---|
| `systemId` | `inverter`、`bms`、`heater`；省略表示全部系统 |
| `status` | `ongoing`、`closed`；省略表示全部 |
| `from` | 开始时间下界，ISO 8601 |
| `to` | 开始时间上界，ISO 8601 |
| `cursor` | 分页游标 |
| `limit` | 每页数量 |

响应示例：

```json
{
  "plantId": "p25",
  "generatedAt": "2026-11-26T11:02:00+08:00",
  "systems": [
    {
      "id": "inverter",
      "name": "iHybrid",
      "kind": "Inverter",
      "deviceSerial": "WSAUTSM382R224INV"
    }
  ],
  "items": [
    {
      "eventId": "p25-8596-20261126",
      "code": "8596",
      "title": "Grid connection fault",
      "summary": "Wrong phase sequence",
      "type": "fault",
      "status": "ongoing",
      "systemId": "inverter",
      "systemName": "iHybrid",
      "systemKind": "Inverter",
      "deviceSerial": "WSAUTSM382R224INV",
      "startedAt": "2026-11-26T10:31:20+08:00",
      "endedAt": null,
      "monthKey": "2026-11",
      "explanation": "The inverter detected an abnormal phase sequence while synchronising with the grid.",
      "correctiveMeasures": [
        "Verify the grid wiring and phase order.",
        "Restart the inverter after correction."
      ]
    }
  ],
  "nextCursor": null
}
```

### 4.2 单事件详情

```http
GET /api/v1/plants/{plantId}/fault-events/{eventId}
```

返回与列表项相同的完整事件对象。详情接口不得再要求前端根据 `code` 猜测原因或解决方式。

### 4.3 字段约束

| 字段 | 约束 |
|---|---|
| `eventId` | 稳定唯一 ID；不得使用数组下标 |
| `code` | 四位数字字符串 |
| `type` | `fault` 或 `warning` |
| `status` | `ongoing` 或 `closed` |
| `startedAt` / `endedAt` | ISO 8601；`ongoing` 的 `endedAt` 为 `null` |
| `monthKey` | 站点时区下的 `YYYY-MM`；用于稳定分组，缺失时页面才从 `startedAt` 推导 |
| `systemId` | 系统稳定枚举或 ID；页面筛选项来自响应的 `systems` |
| `deviceSerial` | 用于区分同型号设备，不可省略 |
| `explanation` | 面向用户的完整原因说明 |
| `correctiveMeasures` | 有序字符串数组；没有内容时返回空数组 |

排序可由前端作为防御性兜底，但后端列表应保证稳定排序和分页一致性：`ongoing` 优先，再按 `startedAt` 倒序。

## 5. 验收

- 点击 Overview 卡打开 route-backed Modal，URL 为 `/plants/p25/faults?device=inverter`，底层 Overview 仍保留。
- Overview 卡与子页使用同一数据源；`p25` 显示 5 条进行中事件，Overview 不得出现滚动条，下方必须使用渐变遮罩，并与 System log 大致均分剩余高度。
- 10 条样例事件全部有四位代码，5 条进行中在 5 条已结束之前。
- 已结束事件形成 4 个月份组，所有月份默认折叠；存在 Ongoing 时首条 Ongoing
  默认选中。Closed-only 情况下默认无选中项，右侧提示暂无 Ongoing；展开 November
  后可查看并选择该月事件。
- 系统筛选只显示对应系统的事件。
- Fault 和 Warning 都能在选中后更新右侧详情。
- 详情包含系统、设备、类型、状态、开始时间、结束时间、原因和解决方式；类型与状态不得丢失。
- 桌面 Modal 内为列表 / 详情双栏，窄屏上下堆叠，弹窗外层负责滚动，均无横向溢出。
- Escape、关闭按钮和遮罩都回到同一 Overview，并保留 `device / subsystem`；刷新 `/faults` 恢复同一弹窗且不叠加多个实例。
- test / live 模式首次只请求 Ongoing 与月份索引，展开月份才请求该月记录；真实大列表不得一次挂载全部隐藏 DOM。
- 系统筛选以当前 `subSysId` 重新请求；失败显示 Retry，重试后不保留重复事件或旧筛选结果。
- 深浅主题、键盘焦点、月份展开 / 收起和共享滚动正常。

专项验证：

```powershell
cd design-preview
npm run check
$env:WATTDESK_PREVIEW_URL='http://127.0.0.1:4173/plants/p25/faults?device=inverter&glass=figma'
node tests/verify-fault-warning.cjs
node tests/verify-routing.cjs
```
