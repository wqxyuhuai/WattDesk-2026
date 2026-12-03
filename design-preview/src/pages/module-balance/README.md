# Module balance

更新：2026-12-03。

路由：`/module-balance`。

线上参考：

- 页面：`Source online/desk-v4/src/views/device/ModuleBalance.vue`
- 详情：`src/views/device/components/ModuleBalanceDetail.vue`
- 设备弹窗内的任务创建：`ModuleBalanceSetting.vue`、`ClusterModuleSelector.vue`
- 路由：`src/router/routes/modules/plantList.ts` 的 `ModuleBalance`
- API：`src/api/wattspace/devices.ts`

本地实现：

- `index.js`：Task center 外壳、Ongoing / Finished 可折叠列表、详情弹窗和结束任务交互。
- `plan-dialog.js`：Battery 设备手动创建计划弹窗、按簇模块选择、均衡时长与提交。
- `module-balance.css`：页面布局、任务卡、模块读数和响应式；材质、字体、按钮、滚动与动效来自共享层。
- `data.js`：仅在 `stub` 数据源显示的确定性任务样例。
- `services/adapters/module-balance.js`：官方 plan 列表、详情和模块 DTO。
- `services/repositories/module-balance.js`：只读、权限与停止 plan 的统一边界。

共用边界：

- 与 Cell balance 共用 `wd-balance-dialog` / `wd-balance-dialog-content` 对话框外壳、`wd-segmented-control--dialog-tabs` 切换规格、`createScrollFeedback({topFade:24})`、`setControlLabel()` 和 `createSerialQueue()`。
- 模块表、Auto / Manual 状态、计划时长和模块详情属于 Module balance 业务，不能为了代码复用引入 Cell 电芯矩阵模型。

功能：

- 首次进入读取 `planType=0` 的全部 module balance plans，并按 `planStatus === 0` 分成 Ongoing / Finished。
- 页面先验证 `view/battery_module_balance_page` / `Module_balance_read` 权限，再请求
  任务列表；权限接口失败时 fail-closed，显示 Access unavailable 与 Retry。
- 从 Battery 创建流程进入时携带该 Battery 的 `productSn`，列表请求传 `sn` 并显示
  当前任务范围；`Show all` 清除过滤并恢复全局任务。
- Ongoing / Finished 复用同一 `36px` 折叠头和任务行列模板：Mode、BMS SN、Balance time、Plant、Created、Actions / Ended。
- 行默认透明，hover / keyboard focus 才出现圆角填充；整行点击或 Enter / Space 打开详情，Plant 名称单独进入电站标签。
- 详情不显示重复 BMS 副标题，六项 plan 属性使用单行系统式摘要并左右内收 `20px`；Mode 复用列表胶囊，Plant 默认主文字色，保留列表 DTO 的 `plantId / plantName` 并可进入对应电站。
- 单行摘要使用上下对称 `16px` 内距和 `align-items:center`，整组标签与值必须在摘要区域垂直居中。
- Ongoing 模块区用线性进度条显示 `Balancing n/total`，Finished 显示
  `Balanced n/total`；不得让已完成任务继续使用进行时。每行状态图标与
  Balancing / Idle 文案共用固定左缘，确保逐行对齐。
- Modules 卡片使用剩余高度向下延伸，底部只保留 `22px` 内容留白，再衔接共享操作栏；不得恢复固定 `430px` 高度造成的空白带。
- 首次加载的 Ongoing / Finished 骨架必须放进与真实列表相同的 `group-content` 容器，标题与骨架之间保留相同 `4px` 间距，不能直接贴近分组标题。
- `Balance time` 使用与 Cell balance `Balance cycles` 相同的 `132px × 36px` Adaptive 字段，`hours` 位于输入框内部，数字左对齐。
- 详情摘要使用固定 `20px` 间距从左排列，不拉伸填满；Mode 胶囊按文字自适应宽度。摘要下方不再绘制分割线。
- 无模块数据的文案必须在 Modules 卡剩余正文区域水平、垂直居中，不能停在卡片顶部。
- Modules 卡头复用电压 + 状态列网格，并在布局后用 `Range` 读取电压文字的可见左缘校准整组位置；`Balancing / Balanced n/total` 必须与电压字形左缘对齐，文字颜色与电压一致；进度条紧邻文字右侧 `8px`，不能拉到卡片最右。
- 无模块数据时必须完全隐藏 `Balancing / Balanced / 比例条 / 隐藏电压基准`，卡头只保留 Modules。
- 有模块数据时，标题、隐藏电压基准和状态组必须显式固定在同一 Grid 行，避免自动排布把状态挤到第二行。
- 进度条宽 `44px`，其右缘至少距卡片右侧 `24px`。
- Ongoing plan 在 `Module_balance_set` 权限下可 End；操作必须经过共享危险确认，成功后静默刷新列表和已打开详情。
- 列表 `End` 与详情 `End task` 使用与 Logout / 危险确认一致的共享 `danger-solid` 红底白字按钮，不使用浅红描边按钮。
- 没有写权限时保留读取和详情，只显示 `Read only`，不伪造结束按钮。
- 失败状态使用共享 Retry；写后刷新失败保留已更新状态并显示内联提示。
- 详情 DTO 缺少电站信息时，必须保留列表任务中的上下文；不得用 `?` 覆盖已有 Plant 名称。
- 首次 test 加载遇到网络中断、`API_PROXY_UNAVAILABLE` 或等价不可达错误时，显示明确提示的本地样例任务并禁用写操作；已有数据后的刷新失败仍保留旧列表，不得切换样例或清空页面。
- 降级提示提供 `Reconnect`；成功后恢复真实列表、权限和写操作，失败时保留样例并继续只读。
- 同一时间只执行一个 End 写操作，后续请求按队列串行处理，避免第二次刷新被页面级 loading 吞掉。
- 任务列表和模块列表提供 `list / listitem` 语义；长任务列表使用 `content-visibility:auto` 减少离屏绘制。
- Automatic plan 缺失 `createName` 时，Operator 固定显示 `System`；Manual plan 缺失操作者才显示 `--`。
- Plants → Devices 的 Battery 卡在 `Module_balance_read` 且 DTO
  `canModuleBalance === true` 时显示共享 36px Module balance 圆钮，内部图标为 18px。
- 创建弹窗读取该 Battery 的 Cluster / BMU 信息，默认均衡 `1` 小时且最小为
  `1`；每簇最多选择 2 个模块，选择第三个时淘汰该簇最早选择项，至少选择一个
  模块才能提交。
- 模块读取必须使用 Battery 的 `productSn`，不能用显示用 `sn` 替代。
- BMU 当前 `isBalance` 状态以蓝色状态图标显示。提交开始后时间字段、选择框和操作
  按钮全部锁定，失败后恢复。
- Balance time 使用设置页同构的纵向字段：标签在上、36px Adaptive 控件在下，
  不在同一行平铺。模块选择说明默认隐藏，只有未选择模块就提交时才在字段下方以
  红色校验文案出现；选中任一模块后立即收起。
- 选中模块行的灰底和底边左右通开到 Battery modules 卡片边缘，选中前后行高必须
  固定不变；Cluster SN 紧邻 BMS 编号并使用次级文字色。表内灰色标签统一使用
  Labels/Secondary，Voltage 表头与电压值左缘对齐。
- Battery modules 滚动卡底部与操作栏分割线之间保留约 `10px` 白色间距，不贴住
  分割线。
- Module balance 弹窗中的模块选择列表、任务历史列表和任务详情滚动区统一使用
  共享 `createScrollFeedback({topFade:24})`；滚动后在切换控件或详情顶部形成
  与 Inverter settings 侧栏一致的渐隐，回到顶部时移除。
- 已选择模块或修改 Balance time 后，无论当前处于 Create plan 还是 Task history，
  Cancel、关闭、Escape、遮罩和主动关闭都统一显示 `Discard / Stay`；提交请求中
  不得关闭弹窗。任务历史 End 成功后必须通知已打开的 Module balance 页面静默刷新。
- 创建成功后显示共享 toast，保留 Devices 标签并在新工作区标签打开 Module
  balance task center，并按当前 Battery `productSn` 过滤任务。
- Ongoing 列表每 `30s` 静默刷新，打开中的 Active 详情每 `10s` 静默刷新；隐藏时暂停，
  恢复可见时立即校准，并保留原列表滚动位置。
- 任务时间使用对应电站时区；时区解析失败显示 `--`，不退回浏览器时区。

接口：

| 操作 | Method / endpoint | 请求 |
|---|---|---|
| Plan 列表 | `POST /ops/autoBalancePlan/list` | `{current:1,size:100000,planType:0}`；Battery 上下文追加 `sn` |
| Plan 详情 | `GET /ops/autoBalancePlan/detail/{planId}` | 路径参数 |
| 结束 Plan | `GET /ops/autoBalancePlan/stop/{planId}` | 路径参数 |
| Cluster / BMU | `GET /ops/autoBalancePlan/module/info/{sn}` | 路径参数为 Battery product SN |
| 创建手动 Plan | `POST /ops/autoBalancePlan/multi/manual` | 按簇提交 `bcuSn`、`planType:0`、BMU 选择数组与小时数组 |
| 权限 | `GET /user/current`、`GET /permit/list/{userId}` | 页面准入 `view/battery_module_balance_page`，Battery 入口 `Module_balance_read`，写入 `Module_balance_set` |

边界：

- Task center 本身不创建计划；创建入口位于 Plants → Devices 的 Battery 卡。
- 自动化通过 route mock 覆盖列表、详情、End、权限、503 Retry、模块读取和
  `multi/manual` payload；未向真实测试设备提交停止或创建命令。
- 逐条时区通过电站资料按 `plantId` 批量解析并缓存；解析不到时显示 `--`。
- `isBalance` 表示模块当前均衡状态；Finished 任务固定使用 `Balanced n/total`。
- Automatic plan 的操作者统一显示 `System`，不依赖接口是否返回占位 `createName`。
- `stop` 与 `multi/manual` 只有 truthy 响应才算成功；`null / false` 均保持失败态。
- 生产 API、正式权限与真实设备控制尚未授权。

验收：

```powershell
npm run verify:module-balance
node tests/verify-routing.cjs
npm run test:file -- tests/verify-plant-devices.cjs
```
