# Cell balance

更新：2026-12-03。

路由：`/cell-balance`。

线上参考：

- 页面：`Source online/desk-v4/src/views/device/Balance.vue`
- 详情：`src/views/device/components/BalanceDetail.vue`
- 设备弹窗中的任务创建：`CellBalanceModal.vue`、`SubmitBalance.vue`
- 路由：`src/router/routes/modules/plantList.ts` 的 `CellBalance`
- API：`src/api/wattspace/devices.ts`

本地实现：

- `index.js`：数据页外壳、Ongoing / Finished 可折叠任务列表、详情弹窗和任务状态操作。
- `task-dialog.js`：Battery 设备行进入的 `Create plan / Task history` 全宽分段弹窗，包含多簇创建、设备任务列表、任务详情与状态操作。
- `cell-balance.css`：页面布局、响应式任务卡和详情面板；材质、字体、控件、滚动和动效来自共享层。
- `data.js`：仅在 `stub` 数据源显示的确定性任务样例。
- `services/adapters/cell-balance.js`：任务列表、详情、电芯簇和子任务 DTO。
- `services/repositories/cell-balance.js`：权限、读取和状态更新边界。

共用边界：

- 与 Module balance 共用 `wd-balance-dialog` / `wd-balance-dialog-content` 对话框外壳、`wd-segmented-control--dialog-tabs` 切换规格、`createScrollFeedback({topFade:24})`、`setControlLabel()` 和 `createSerialQueue()`。
- 电芯选择矩阵、Cell 的状态枚举、Cycle history 和 Cell progress 数据形态属于本页业务，不能为了减少代码合并进 Module balance。

功能：

- 首次进入必须先通过 `view/battery_cell_balance_page` 页面权限与 `Cell_balance_read` 读取权限，再请求任务数据。权限检查失败必须 fail-closed，显示 `Access check unavailable` 与 Retry，不得发送任务列表请求；显式无页面权限或读取权限显示 `Access restricted`。Home 侧栏按 `canView` 隐藏入口，权限读取失败时保留入口并由页面显示 Retry。
- Ongoing / Finished 独立请求、独立保存错误。一个分组失败时，另一个分组已成功的数据继续展示；失败分组只在自身正文显示 Retry，刷新失败时保留该分组旧列表，不得再用单一 `Promise.all` 清空整页。
- Battery 设备行在 `Cell_balance_read` 且 `isBalanceBtnDisplay === true` 时显示 Cell balance 图标按钮；点击后按设备 `subSysId` 打开共享任务创建 Modal。按钮沿用 Devices 现有 36px 中性玻璃圆钮，并在普通只读设备页之外独立显示；没有读取权限或设备未开放入口时不创建伪按钮。
- 创建 Modal 与 Module balance plan Modal 保持同一尺寸：宽 `760px`、高 `680px`。Balance cycles 复用 Module balance `Balance time` 的纵向 `plants-device-field` 板式，标签在上、输入框在下；`cycles` 单位放在输入框内部，数字左对齐，不显示辅助说明。电芯列表卡最高 `600px`，并在底部与操作栏之间保留可见留白。
- 簇级与 BMU 行的 `selected` 计数、`Select all`、`Reset` 使用同一固定三列网格右对齐，所有行的列左缘与右缘必须一致；`Select all / Reset` 使用内容自适应宽度的灰色胶囊背景。
- 摘要、簇 SN 与 selected 计数使用 `Labels/Secondary`，在浅色和深色主题都必须清晰可读。
- 创建 Modal 先读取多簇电芯配置，支持 BMS 簇切换、逐 Cell 选择、当前簇全选 / 重置和单行全选 / 重置；已选 Cell 使用蓝色语义填充，24 节 Cell 在桌面单行、窄屏等比收紧。
- 创建必须至少选择一个 Cell；没有选中时 `Start balancing` 禁用。提交只为存在选中 Cell 的簇生成 payload，空簇跳过；成功后清空选择并提示 `Cell balance task created`。
- 创建提交要求 `Cell_balance_set`。只有读取权限时可以查看电芯矩阵，但所有选择控件和提交按钮保持不可用；权限检查失败不显示按钮，页面不得 fail-open。已选择 Cell 或修改 cycles 后，Cancel、关闭按钮、Escape、遮罩和主动关闭统一显示 `Discard / Stay`；选择或提交完成前不得静默丢弃草稿。
- 未保存草稿保护跨页签生效：即使当前已切到 Task history，关闭弹窗仍必须提示 `Discard / Stay`；提交请求进行中禁止关闭。
- Ongoing 与 Finished 使用完全同构的可折叠分组：分组标题是 36px 高的浅色圆角背景，左侧实心三角控制展开，右侧显示数量。正文列表默认透明、没有表头；单行 hover / focus 才显示 10px 圆角填充，点击行打开详情。
- 两组使用同一套列模板，任务身份、Plant、Cycle、Status、Created 必须上下对齐；唯一区别是最后一列为 Actions 或 Ended。无 Ongoing 时显示专用空态，不伪造空列表头。
- Finished 可能包含数百条历史任务；任务行使用 `content-visibility:auto` 与对应 intrinsic size 保留滚动高度并减少离屏绘制。不得为此切回分页表头、截断记录或整页虚拟滚动容器。
- BMS SN 必须完整显示；Plant 单元格右侧保留 `36px` 留白，Cycle / Status / 时间列使用更紧凑比例。状态胶囊和低干扰进度条提供快速扫描，窄屏两组统一转换为任务卡式行。
- 状态胶囊文字使用 `Caption1/Emphasized`（12 / 590），胶囊高度和状态色保持不变。
- 页面主体使用 `1180px` 最大宽度并水平居中，宽屏左右留白，不再随工作区无限拉伸；Actions 从最后一列左侧起排，Pause / Continue 与 End 使用相同 `80px` 宽度。
- 列表 `End` 与详情 `End task` 使用 Logout 危险确认同款共享 `danger-solid` 红底白字按钮，不再使用浅红 `danger` 或页面私有颜色覆盖。
- 首次加载的 Ongoing / Finished 骨架与真实列表使用同一 `.cell-balance-group-content` 包裹，分组标题与骨架之间固定保留 `4px` 间距。
- 行或键盘 Enter / Space 打开详情；Plant 名称单独进入 Plant 详情标签。详情 URL 使用 `?taskId=`，刷新或复制链接直接恢复同一详情；关闭详情移除 `taskId` 并保留其他现有参数，切换工作区标签或暂时隐藏页面不得误清该参数。
- 详情展示已完成循环、创建时间、Plant、操作人、各 BMU 电芯进度和循环历史。
- 列表、详情和循环历史的时间必须按任务 `plantId` 对应电站的 IANA 时区格式化；先并行解析当前任务涉及的电站时区，解析完成前显示 `--`，不得回退到浏览器时区。无法解析时继续使用明确的 `--` 占位。
- 有 `Cell_balance_set` 时可 Pause / Continue；End 必须经过危险确认。
- Pause / Continue / End、页面创建后的外部刷新和 Device Task history 写操作都必须串行执行。`PUT /balance/task` 只有 truthy 回包才算成功；falsy 回包保持原状态、恢复按钮且不得显示成功 toast。写操作只显示轻量 busy 状态，不遮断当前内容；成功后排队静默刷新列表和已打开的详情，不能被页面级 loading 直接跳过。
- 没有写权限时保留可读数据并显示 Read only，不显示写按钮。
- Device 创建弹窗使用共享分段切换承载 `Create plan / Task history`：外层胶囊占满内容宽度、两段等宽，高度沿用共享默认 `36px`，选中项显示内层灰色胶囊；不要恢复左对齐下划线页签，也不要把分段控件整体加高。Create plan、Task history、空态和任务详情始终使用创建弹窗默认 `680px` 高度，不按内容缩短。Task history 首次进入调用 `POST /balance/task/page`，body 固定包含当前设备 `subSysId`，且不传 `ongoing`；按 `PROCESSING / PAUSE` 与 `COMPLETED / CANCEL` 分成 Ongoing / Finished。
- Cell balance 与 Module balance 的弹窗分段切换必须保留 hover / press 放大反馈，不得使用 `wd-glass--no-scale` 禁用。两个控件统一使用共享比例：hover `1.018`、press `1.055`，横向 stretch `0.002 / 0.004`；只由外层分段控件缩放，内部 option 禁止再次缩放，避免双 transform 叠加造成卡顿。hover / press 过渡分别为 `360ms / 160ms`。
- Device Task history 的 Ongoing / Finished 复用任务中心视觉：`36px` 圆角分组头、实心折叠三角、无表头透明行、hover 圆角填充和统一横向列。列表与空态底部使用共享操作栏，只放一个居中 `Close`；空态提示在可用正文区域居中后轻微上移。
- Device Task history 行点击后在同一个弹窗内显示概览、Cell 进度和循环历史；活动任务可按写权限 Pause / Continue / End。任务详情继续显示 `Create plan / Task history` 切换，不得隐藏，且不显示顶部 `Back to tasks`。详情底部操作栏只提供 `Back to tasks`，返回任务列表；详情中点击已选中的 `Task history` 分段也返回列表。状态写后刷新当前设备任务和详情，并通知任务中心静默刷新。
- Device Task history 与主任务中心的分组三角必须做 `1px` 向上的光学校正，使向下形态在 `36px` 分组头中纵向居中。状态文字统一使用 Labels/Secondary，不使用比主任务中心更亮的 Primary。已完成行把 Created / Ended 合并为一个 `开始 – 结束` 时间范围；循环历史改为两行，第一行为序号和状态，第二行显示完整开始与结束时间，不得省略。
- Cell progress 的行左右内距必须对称，电芯 rails 只能占自身自适应列宽，不能因固定 `220px` 最小宽度向右溢出并挤压留白。Cycle history 状态使用 `Caption2/Emphasized`（11 / 590）和更紧凑的胶囊，不得与任务列表主状态同字号。
- Task history 列表分组头与 `Create plan / Task history` 分段控件左右对齐；任务行内部各列使用 `18px` 间距。任务行不得使用 `content-visibility` 等绘制裁切，否则右侧 Pause / Continue / End 按钮的玻璃阴影会被截断。
- Task history 列表使用独立滚动宿主和右侧 `18px` gutter；滚动条轨道放在内容右侧空白区，不得压住任务时间或操作按钮。轨道相对滚动内容上下各内缩 `8px`，且滚动宿主在底部操作栏之前结束，不得伸入 Close / Back 操作区。
- Task history 列表滚动后，内容在分段控件下方使用 `24px` 顶部渐隐 mask，与 Inverter settings 侧栏一致；未滚动时不加 mask。列表上方间距同步收紧为 `6px`，使内容区获得更多高度，但不得让首行永久透明。
- 任务详情的 Cell progress、Cycle history 以及详情外层滚动区同样使用共享 `topFade:24`；回到各自顶部后取消。不得为详情面板另写第二套 gradient。
- 任务详情的摘要与右侧操作按钮左右保留 `18px`（与卡片圆角宽度一致）内距，避免按钮阴影贴边；下方两张详情卡则不做额外左右留白，必须与 `Create plan / Task history` 分段控件左右对齐并撑满内容宽度。详情摘要采用左对齐的紧凑 flex 布局，固定间距 `40px`；双面板与底部操作栏之间保留约 `16px`。
- `stub` 数据源允许本地演示状态操作；`test` 数据源调用受控测试 API。生产环境未授权。

接口：

| 操作 | Method / endpoint | 请求 |
|---|---|---|
| 未结束任务 | `POST /balance/task/page` | `{current:1,size:100000,ongoing:true}` |
| 已结束任务 | `POST /balance/task/page` | `{current:1,size:100000,ongoing:false}` |
| 任务详情 | `GET /balance/task/detail/{taskId}` | 路径参数 |
| 多簇电芯配置 | `GET /balance/task/multi/cell/info/{subSysId}` | 路径参数 |
| 创建多簇任务 | `POST /balance/task/multi` | `[{bcuSn,nestedBalanceList,targetCount}]` |
| Pause / Continue / End | `PUT /balance/task` | `{taskId,opTargetStatus:"PAUSE"｜"RESTART"｜"CANCEL"}` |
| Device Tasks | `POST /balance/task/page` | `{current:1,size:100000,subSysId}`，不传 `ongoing` |
| 权限 | `GET /user/current`、`GET /permit/list/{userId}` | 读取 `view/battery_cell_balance_page` / `Cell_balance_read` / `Cell_balance_set` |

DTO：

- 任务 DTO 必须保留 `taskId` 与 `subSysId`；Device Tasks 以 `subSysId` 校验范围。
- 多簇创建配置与任务详情中的空簇、`cellCount <= 0` 模块必须在 adapter 过滤，不得生成零高度 Tab、空行或 `0/0 selected`。

验收：

```powershell
npm run verify:cell-balance
npm run test:file -- tests/verify-plant-devices.cjs
node tests/verify-routing.cjs
```

自动化只对真实测试 API 执行只读校准；状态写入与任务创建通过浏览器 / repository mock 验证，不修改共享测试设备。回归必须覆盖三类权限分支、权限失败不请求数据、falsy 写回包、Ongoing / Finished 独立失败、任务 DTO `subSysId`、Device Tasks 请求范围与页签详情、跨电站时区、空簇过滤和创建未保存保护。页面视觉不得恢复已被用户删除的顶部三项汇总条，不得给 Ongoing 添加独立于 Finished 的特殊卡片结构，也不得让主体重新铺满宽屏。
