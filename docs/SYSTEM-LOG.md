# System log 功能契约

更新：2026-12-02。

## 入口与路由

- Plants Overview 的 `System log` 卡打开 route-backed Modal，不替换、卸载或重建
  已挂载的 Overview；只有刷新或首次深链接没有可复用 Overview 时才完整渲染。
- 规范 URL 为 `/plants/:id/logs`，保留 `device / subsystem`。
- 手动日志详情使用 `?logId=`；刷新、复制链接和浏览器历史恢复同一详情。
- 关闭、Escape 或遮罩返回原 Overview；详情内 `Back to logs` 只返回列表并移除
  `logId`，不关闭 Modal。
- 桌面 Modal 宽 `min(1364px, calc(100vw - 32px))`、高 `min(900px, calc(100vh - 32px))`，
  复用共享 `createModalDialog()`、Glass Surface、焦点管理和滚动反馈。

## 数据

已确认接口：

```text
POST /plant/log/page
POST /plant/log/manual
GET  /plant/log/manual/{logId}
```

列表请求字段：

```text
current, size, plantId
subSysIds?: string[]
types?: number[]
content?: string
startTime?: number
```

类型映射：

| `type` | 页面分类 |
|---|---|
| `0` | Manual input |
| `1` | Running |
| `2` | Warning |
| `3` | Fault |

DTO 至少保留 `logId / plantId / subSysId / subSysName / type / title / content /
status / createId / createName / avatar / createTime / logDetailList`。附件使用
`logDetailList.type=5` 表示图片、`type=6` 表示文件。

手动日志详情接口当前测试样例返回 `null`，页面必须先回退到列表记录中的详情字段，
不能把 `null` 直接当成无内容。正式详情字段或权限变化仍需后端确认。

新增手动日志 payload：

```text
plantId, subSysId, title, content, logDetailList
```

`logDetailList` 中 `type=5` 为图片、`type=6` 为文件、`type=2 / 3` 为提及用户 /
公司。新增界面在正文卡顶部使用无外框的标题输入，再填写正文；当前附件数组为空，
附件上传与提及仍需后续接入。

## 页面行为

- Overview 卡读取 `current=1`、`size=8` 的最新日志；卡片时间使用电站时区。
- 同一 `createTime` 与同一 `subSysId` 的日志合并为一条；设备名只显示一次，消息中
  的 `•` 分段各自独占右列一行。Running / Warning / Fault / Manual input 使用
  绿色运行符号、橙色告警、红色故障和蓝色手动日志小标记，图标槽统一。
- Overview 卡固定使用黑色终端语境，背景复用 Current state 的 Generating
  `#3A3A3A` 填充并叠加 `blur(18px) saturate(1.12)` 磨砂效果；首次载入逐字
  显现，统一使用全站 SF Pro 通用字体。阴影只保留内侧描边和高光，不得向下覆盖
  Service tickets；不保留任何向下外投影。
  每条日志固定时间列，设备和消息放入独立右列并在右列换行。live 模式每 `8s`
  静默读取最新 8 条，只在日志集合变化时更新，并仅对新增记录播放逐字写入；
  请求失败保留最后成功内容，减少动态效果时直接显示全文。
- Modal 首次显示 Overview 已加载摘要作为首帧，再静默读取 `size=50` 的完整第一页。
- 列表支持系统、分类、具体日期、搜索和分页；日期默认 `Any date`，使用共享
  `createDatePicker({singleDate:true})` 纯日历浮窗选择单日，不显示快捷范围、
  手动日期字段或 Cancel / Apply，点击日期即应用并关闭。月份标题可进入月份 /
  年份选择视图，选中月份后返回日历。标题栏固定为左箭头 → 月份/年份 → 右箭头，
  浮窗宽度贴合日历网格，不在右侧保留大块空白；日历内部四周统一 `20px` 内距。
  左右切换月份时标题只在原位置淡入，不做横向滑动或生成第二层文字。选中日期
  按电站时区当天 00:00 生成
  `startTime`。筛选变化回到第 1 页，请求期间保留旧列表并
  `aria-busy`，响应返回后一次性替换。
- 系统菜单按最长设备名称实测自适应宽度；分类菜单完整显示 Running / Warning /
  Fault / Manual input。三个筛选有值时，hover / focus-within 将其尾部图标换成
  清除 X，点击移除该条件。
- 分页居中显示Previous / `Page [可编辑页码] of N` / Next，不另放 `Go to`；
  分页区复用 Add device 的共享 `.wd-dialog-actions`，操作栏高 `68px`、按钮上下
  各约 `16px`，顶部 1px 分隔线横贯弹窗左右边缘。列表时间保持单行，类型 / 系统 /
  消息使用 `14px / 20px` 阅读层级，Source 列不显示。自动日志消息按接口原文
  `pre-wrap` 展示，保留 API 中的换行并继续对超长单行自动折行。
- 自动日志只读；`type=0` 手动日志在列表内直接展示标题与正文，超长时折叠并显示
  `Show full text`，点击整行原地展开，不打开次级详情页。手动日志行 hover /
  focus-within 时右侧出现与共享控件一致的 `36px` 玻璃三点按钮，菜单提供 Edit /
  Delete；写后刷新当前页。手动日志标题与左侧时间顶部对齐，标题 / 正文间距小于
  普通行内段落，不使用垂直居中。
- 分类图标统一使用 `18px` 槽位；Running 使用运行符号，Warning / Fault 使用告警
  符号，Manual input 使用日志符号。分类菜单为每个选项保留同宽图标槽，All 项不
  绘制图形但保留左侧空间。
- 工具栏右侧新增按钮打开同 Modal 的新建视图。新建时隐藏列表工具栏、不重复
  页面标题；保留共享玻璃 `Back to logs`、自适应系统菜单和 Service Ticket
  风格编辑卡。卡片内标题输入与正文共用编辑面，校验系统、标题和正文后调用
  `POST /plant/log/manual`；Cancel / Create 居中固定在编辑区底部，上方分隔线
  横贯弹窗左右边缘。底部复用 Add device 的共享 `.wd-dialog-actions`，操作栏高
  `68px`、按钮上下各约 `16px`，不再叠加页面专属底部留白。编辑视图不得产生横向
  滚动，返回按钮阴影不得被裁切。新建时若当前电站只有一个设备，系统自动带入该
  唯一设备；有多个设备或编辑已有日志时仍以原值为准，不替用户猜测。进入视图时
  不自动聚焦标题，避免首帧蓝色焦点框。
- 系统未选择时的错误文案紧邻系统选择器，选择器同时进入红色错误态；选定系统后
  错误文案与红色状态同步清除。
- 新建或编辑内容有未保存修改时，Back to logs、Cancel、关闭按钮、Escape、遮罩和
  页面级未保存守卫统一显示 `Stay / Discard`；选择 Stay 保持编辑内容和焦点。
- 列表和详情均使用共享滚动反馈；失败显示真实错误与 Retry，不能留下旧请求结果。
- `≤760px` 列表改为纵向记录卡；`≤520px` 筛选器单列，页面不得横向溢出。

## 当前边界

- Edit 使用 `PUT /plant/log/manual`，Delete 使用
  `DELETE /plant/log/manual/{id}`；自动化只验证 stub / payload，未修改共享测试
  数据，正式权限仍需后端确认。
- 新增按钮的正式权限门禁、精确日期筛选、附件上传和提及尚未完成生产确认；
  自动化新增只写 stub，不修改共享测试数据。

## 验收

```powershell
cd design-preview
npm run check
node tests/verify-plant-system-log.cjs
node tests/verify-routing.cjs
```

专项覆盖 Overview 卡进入 Modal、系统 / 分类 / 搜索筛选、分页、手动日志详情、
`logId` 刷新恢复、返回列表、具体日期筛选、页码跳转、新增日志、Escape 关闭、
窄屏堆叠与真实 fixture DTO 映射。
