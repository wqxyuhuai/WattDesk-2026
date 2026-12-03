# WattDesk 测试 API 观测记录

更新：2026-11-27

本文记录自有站点接入 WattDesk 测试 API 后观察到的真实响应形状。原始数据只保存在
被 gitignore 的 `design-preview/output/api-capture/test/`；本文不包含用户姓名、
邮箱、地址、设备 SN、坐标、Token、工单正文或故障原始记录。

执行依据见 [API-INTEGRATION-PLAN.md](./API-INTEGRATION-PLAN.md)。

## 1. 本次采样范围

- 环境：test
- API：`http://121.40.203.12:8888`
- 账号：已通过本地未入库环境变量登录
- 采集方式：登录后仅发起读取请求
- 成功读取：34 个接口
- 写操作：0
- 原始响应目录：`design-preview/output/api-capture/test/`

覆盖：

- 当前用户与 179 项权限
- 真实公司树、当前公司、上下级关系与可修改公司树
- 电站分页第 1 页
- 带 `focus:true` 的分页对照请求
- 单个电站资料、运行信息和 Overview
- 单个电站的 Owner 列表与 Visitor 列表
- 设备平铺列表与 6 个子系统
- 一个逆变器子系统的实时详情
- 逆变器日统计、月 / 年聚合与总统计
- 设备 SN 校验与最新固件包
- 天气和 Home cards
- 进行中故障、已结束故障分组及一个月份的事件列表
- System log 列表和详情
- Service ticket 列表、详情、回复与计数

## 2. 通用协议

成功响应 envelope：

```json
{
  "code": "0000",
  "msg": "",
  "data": {}
}
```

已观察到的业务错误：

| Code | 观察到的含义 |
|---|---|
| `0000` | 成功 |
| `0101` | 请求路径不存在 |
| `0104` | 请求参数绑定异常 |
| `0202` | Access Token 过期 |
| `9999` | 服务端未知错误 |

所有业务错误当前都可能以 HTTP 200 返回，客户端必须以业务 `code` 判断结果。

## 2.1 Cell balance 任务接口校准

2026-11-27 额外只读确认：

- `POST /balance/task/page` 的请求体使用 `current / size / ongoing`。返回通用分页字段，记录包含 `taskId / bauSn / bcuSn / productSn / successCount / failureCount / targetCount / taskStatus / createTime / endTime / plantId / plantName`。
- 当前测试账号的 ongoing 查询返回 0 条，finished 查询返回 169 条且状态为 `COMPLETED`；不能据此假设其他环境没有 `PROCESSING / PAUSE / CANCEL`。
- `GET /balance/task/detail/{taskId}` 顶层包含循环计数、创建时间、操作人、状态、`balanceCellVoList`、`multiBalanceCellVoList` 和 `subTaskVoList`。
- 多簇结构的 `multiBalanceCellVoList[]` 包含 `bcuSn / bcuIndex / batteryCellVoList[]`；每个电芯单元包含 `bmuIndex / bmuSn / productSn / cellCount / balanceList[]`，本次样本为 24 个 0 / 1 值。
- 权限列表包含 `view/battery_cell_balance_page`、`Cell_balance_read`、`Cell_balance_set`。本次测试账号三者均为 granted；页面写按钮只按 `Cell_balance_set` 显示。
- `PUT /balance/task` 的源码请求体固定为 `{taskId, opTargetStatus}`，目标状态为 `PAUSE / RESTART / CANCEL`。本轮没有向真实测试设备提交该写请求。
- Battery 设备行的创建入口来自 `device-battery.vue`：只有
  `Cell_balance_read` 且设备 `isBalanceBtnDisplay === true` 时显示。读取配置使用
  `GET /balance/task/multi/cell/info/{subSysId}`，返回多簇 `bcuSn` 和
  `batteryCellVoList`；提交使用 `POST /balance/task/multi`。
- 创建请求是数组，每个有选中电芯的簇发送
  `{bcuSn,nestedBalanceList,targetCount}`；`nestedBalanceList` 按 BMU 顺序保存
  0 / 1 矩阵，未选电芯的簇不提交。源码要求的 `Cell_balance_set` 仍需正式权限确认。

## 2.2 Module balance 源码契约

2026-12-03 根据线上源码和本地 route mock 对齐：

- `POST /ops/autoBalancePlan/list` 使用
  `{current:1,size:100000,planType:0}`；页面按 `planStatus === 0` 分为 Ongoing，
  其余记录进入 Finished。
- 列表记录当前使用 `autoBalancePlanId / bcuSn / plantId / plantName /
  triggerMode / balanceTime / planStatus / createTime / endTime / createName`。
  `triggerMode === 0` 显示 Automatic，其余显示 Manual；Automatic 缺少
  `createName` 时页面固定显示 `System`。
- `GET /ops/autoBalancePlan/detail/{planId}` 返回同一 plan 元数据以及
  `moduleBalanceDetailVoList[]`；模块单元包含
  `bmuIndex / bmuSn / voltage / isBalance`。
- `GET /ops/autoBalancePlan/stop/{planId}` 结束 Ongoing plan。自动化只通过浏览器
  route mock 验证该 GET 与写后刷新，没有操作真实测试设备。
- `GET /ops/autoBalancePlan/module/info/{productSn}` 返回 Cluster 数组；每簇包含
  `bcuSn` 和 `moduleBalanceDetailVoList[]`，模块继续使用
  `bmuIndex / bmuSn / voltage / isBalance`。
- 路径参数必须使用 Battery `productSn`；设备 display `sn` 不能替代。列表在
  Battery 上下文中可通过可选 `sn` 限定当前设备任务。
- `POST /ops/autoBalancePlan/multi/manual` 的 body 是按已选簇组成的数组：
  `{bcuSn, planType:0, activeBalanceSaveEvent:{activeBalanceDataList, activeBalanceHourList}}`。
  两个内部数组与 `moduleBalanceDetailVoList` 顺序一一对应；选中值为 `1` 和均衡
  小时数，未选中值为 `0`。
- 页面权限使用 `Module_balance_read` 与 `Module_balance_set`；线上路由页面准入为
  `view/battery_module_balance_page`。
- `stop / multi/manual` 的源码成功逻辑是 truthy data；`null / false` 不得显示成功。
- 本次没有重新采样真实测试响应；如测试 DTO 与上述源码字段冲突，应先保存只读
  fixture 再校准 adapter，不得猜字段或枚举。

## 3. 登录、用户与权限

### `POST /login`

请求：

```json
{
  "username": "<email>",
  "password": "<redacted>"
}
```

响应 `data`：

```json
{
  "accessToken": "<redacted>",
  "refreshToken": "<redacted>"
}
```

### 认证、找回密码与注册

以下契约来自 `Source online/desk-v4` 的 `src/api/sys/user.ts`、
`src/views/sys/login/ForgetPasswordForm.vue` 与 `src/views/sys/register/`，
并在自有认证页通过受控测试代理接入。除登录会话相关请求外，公开认证请求不得为了
复用本地测试账号而先执行自动登录。

| 方法 | 路径 | 请求 `data` |
|---|---|---|
| `POST` | `/user/password/reset/sendVerifyCode` | `{ email, type: 1 }` |
| `PUT` | `/user/password/reset` | `{ email, code, newPassword }` |
| `POST` | `/user/end/register` | `{ email, mobile, password, name, sex }` |
| `POST` | `/company/register` | 公司三步合并 payload，见下 |
| `GET` | `/company/queryByCode/{6-digit-code}` | 无请求体；返回含 `companyId` 的公司记录 |
| `GET` | `/countryMap/list` | 无请求体；返回 `areaCode / commonName / localName / longitude / latitude / flag` |

组织注册 payload：

```json
{
  "parentId": "<companyId from queryByCode>",
  "companyName": "<company name>",
  "website": "<optional website>",
  "region": "<country areaCode>",
  "address": "<address>",
  "longitude": 0,
  "latitude": 0,
  "contactName": "<administrator name>",
  "email": "<administrator email>",
  "password": "<password>",
  "mobile": "<optional mobile>",
  "position": "<position>",
  "sex": 1
}
```

本地认证页只使用上述字段。`sex` 固定映射：`Mr. = 1`、`Ms. = 2`、`Mx. = 0`。
密码与线上表单验证一致：至少 6 位，同时包含大写字母、小写字母和数字。公司 ID
固定 6 位数字。

无 Token 只读验证结果：

- `GET /countryMap/list` 返回 `0000` 和 238 个国家。
- `GET /company/queryByCode/951236` 返回 `0000`，可取得测试上级公司的
  `companyId`。
- 附加无效 `Access-Token` 后上述两个 GET 仍返回 `0000`，说明注册前置查询不依赖
  登录态；页面仍通过精确白名单代理访问，不开放任意路径。
- 当前 `countryMap/list` 样例的 `longitude` / `latitude` 看起来与常见地理坐标轴
  顺序相反；在前端不得自行交换字段，需以正式接口契约或更多测试样本确认轴向。

认证页交互约束：公司 ID 输入满 6 位后自动调用一次
`GET /company/queryByCode/{code}`，成功直接进入公司资料步骤，失败只保留一个
字段级错误并允许手动重试。Country 使用同一 `GET /countryMap/list` 数据，
但由共享 `searchable` Select 在触发框内直接搜索，不得增加第二个浮层搜索请求或
接口。

密码重置与账户创建属于有副作用请求。自动化只 mock 这些接口并验证请求 body；
真实测试环境不执行随机建号、真实验证码发送或真实密码重置。

### `GET /user/current`

顶层字段：

```text
userId, email, mobile, name, position, sex, avatar, status,
companyId, companyName, roleIdList, roleNameList, roleFlagList,
createId, createName, createTime
```

`position` 是账户职称字段；`roleNameList` 只表达角色 / 权限语义，不能作为职称。
头像字段为空或 URL 加载失败时才回退共享字母头像。

账户写入、密码与退出端点的请求体由线上页面实现确认，但本次没有对共享测试账号
执行真实写操作：

```text
PUT /user/current  {avatar, sex, name, position, email, mobile, userId, companyId}
PUT /user/password {oldPassword, newPassword}
GET /logout        no body
```

资料保存成功后重新读取 `GET /user/current`。头像先读取 `GET /oss/token`；本地预览
通过同源开发代理上传，生产环境不得使用该代理。密码规则为至少 6 位且同时包含
大小写字母和数字，成功后应退出并重新登录。

### `GET /permit/list/{userId}`

当前测试账号返回 179 项，字段：

```text
permitId, name, isGranted
```

其中 143 项授权、36 项未授权。已确认与当前页面相关的读取权限：

- `view/plant_list`
- `view/plant_list/overview_page`
- `view/plant_list/device_page`
- `view/plant_list/plant_info_page`
- `view/plant_list/line_graph`
- `view/plant_list/fault_warning`
- `view/plant_list/service_ticket`
- `view/plant_list/system_log`

写权限和设置权限必须在对应页面阶段另行处理，不能因为读取权限存在就开放写操作。

## 4. Plants 列表

### `POST /v2/plant/page`

本次请求：

```json
{
  "current": 1,
  "size": 20
}
```

响应为分页对象：

```text
records, total, size, current, orders, optimizeCountSql,
searchCount, countId, maxLimit, pages
```

本次结果：

- `total = 1824`
- `current = 1`
- `size = 20`
- `pages = 92`
- `records.length = 20`

补充探测：

- `size = 2000` 时一次返回全部 1824 条，`pages = 1`，响应文件约 842 KB。
- 请求体增加 `focus: true` 后仍返回全部 1824 条；前 100 条中有 94 条
  `focus = false`，说明当前测试后端没有执行该过滤参数。
- 收藏电站必须从完整列表结果按每条记录的 `focus` 字段筛选；本次完整数据中共有
  6 条收藏记录。

列表项字段：

```text
plantId, plantName, plantType, software, sn, plantPower,
comStatus, runningStatus, lastUpdateTime, contactId, focus,
plantProductType
```

`plantPower` 是对象：

```text
batChargePower, batDischargePower, wmPower, pcsPower
```

因此不能继续假设 `plantPower` 是单一 kW 数字。页面适配层需要分别决定总功率、
充放电和热泵功率如何合并显示。

首屏 20 条的枚举分布：

- `plantType`: `1 × 4`, `2 × 4`, `4 × 7`, `5 × 5`
- `comStatus`: `0 × 17`, `1 × 2`, `2 × 1`
- `runningStatus`: `0 × 12`, `1 × 8`

官方代码注释已确认：

- `comStatus`: `-1` incomplete, `0` offline, `1` online, `2` partially online
- `runningStatus`: `0` normal, `1` attention

`plantType` 的文字标签不能由这几个样本数量推断；实际接口还提供
`plantTypeName` 的其他位置字段，适配时应优先查官方枚举或明确映射表。

## 5. 单个电站

### `GET /v2/plant/{plantId}`

字段：

```text
plantId, plantName, plantPicture, plantType, software, regionName, region,
area, timezone, address, longitude, latitude, category, pvCapacity,
gridPrice, currencyType, currency, sn, plantPower, batTotalCharge,
batTotalDischarge, batTotalCapacity, comStatus, runningStatus,
lastUpdateTime, installerId, installerName, contactId, contactName,
contactSex, contactEmail, contactMobile, createTime, focus,
alarmEmailEnabled, alarmEmailRecipient, plantTypeName, plantProductType
```

### `POST /v2/plant/runtimeInfo/ids`

请求：

```json
{
  "plantIds": ["<plantId>"]
}
```

响应 `data` 为数组，第一项字段：

```text
plantId, plantName, plantType, plantTypeName, comStatus, runningStatus,
latitude, longitude, timezone, utc, timezoneOffset, now, realTimePowers
```

观测：

- `now` 是 13 位毫秒时间戳。
- `timezoneOffset` 是毫秒偏移，本次为 `3600000`。
- `utc` 为 `UTC+01:00`。
- 本次电站的 `realTimePowers` 为 `null`，页面必须处理缺失。

### `GET /v2/plant/overview`

请求参数：

```text
plantId
offset
```

响应字段：

```text
todayTotalCharge, todayTotalDischarge, totalCharge, totalDischarge,
dioxide, trees, carbons, offlineCount, warnCount, focus
```

其中前七项为数值，`offlineCount` / `warnCount` 为整数，`focus` 为布尔值。

## 6. 设备与子系统

### `GET /plant/subSys/list/flat`

请求参数：

```text
plantId
```

本次返回 6 项。字段：

```text
subSysId, subSysName, upgradeType, comStatus, runningStatus,
softwareVersion, hardwareVersion, productSn, modelId, outerModel,
systemName, newVersionFlag, majorImgUrl, dataSourceType,
appMajorImageUrl, initStatus, workMode, bootVersion, checkCode,
lan, wifi, series, soc1, soc2, acPowerSwitch, dcPowerSwitch, systemType
```

本次分布：

- `systemType = 0`（Battery）5 项
- `systemType = 3`（Inverter）1 项
- `comStatus = 0` 4 项
- `comStatus = 1` 2 项

### `GET /plant/subSys/{plantId}`

返回 6 项轻量子系统：

```text
type, subSysId, subSysName, comStatus, runningStatus, initStatus
```

本次 `type = 0` 5 项、`type = 3` 1 项。

### `GET /plant/subSys/detail/{subSysId}`

响应：

```text
wmVo, pcsVo
```

本次选择逆变器子系统，`wmVo = null`，`pcsVo` 为对象。

`pcsVo` 主要字段：

```text
pcsSn, pvDcTotalPower, pvDcInfoList, batParallelSwitch,
batDcTotalPower, batDcInfoList, gridAcTotalPower, gridAcInfoList,
loadAcTotalPower, loadAcInfoList, loadAcBackupTotalPower,
loadAcBackupInfoList, loadAcGridTotalPower, loadAcGridInfoList,
meterCtChannelMode, gridTiedInverterActivePowerTotal,
gridTiedInverterActivePowerA/B/C, networkType, lanInfo, wifiInfo,
workMode, solarLight, batLight, gridLight, backupLight, dgLight,
cloudLight, faultLight, softwareVersion, hardwareVersion,
comStatus, runningStatus, initStatus, reportTime, lightImageUrl,
darkImageUrl, imageUrl, appMajorImageUrl, pcsSeriesName, checkCode,
bootVersion, modelId, outerModel, dayStatistics, totalStatistics
```

`pvDcInfoList` 本次 4 项，`gridAcInfoList` 本次 3 项，`reportTime` 为 13 位
毫秒时间戳。字段名来自官方接口，功率单位需在页面适配阶段通过真实读数和页面
契约再次确认，不能只凭字段名写入 UI。

### `GET /tsd/bat/statistic/{subSysId}`

测试站 Battery 只读响应字段：

```text
totalCharge, totalDischarge, totalChargeTrend,
dioxide, trees, carbons
```

本次 `totalCharge = 13.25`、`totalDischarge = 11.4`，按千瓦时展示；
`totalChargeTrend` 为 30 项数值数组。`dioxide` / `carbons` 以 kg 为业务质量值，
页面按 kg / t 自适应；`trees` 为数量。

### `GET /tsd/wattmate/statistic/{subSysId}`

测试站 Heater 只读响应字段：

```text
threePhase24HSolarPower, threePhase24HGridPower,
threePhaseTotalSolarPower, threePhaseTotalGridPower
```

四项按 Wh 返回。本次响应为 `0 / 0 / 5 / 575`，页面适配层除以 `1000` 后以
kWh 展示。Consumption ratio 不直接返回，按
`solar / (solar + grid) × 100` 计算；两项都为零时显示 `0%`。

## 7. 天气与 Home cards

### `GET /weather/{plantId}`

顶层：

```text
weatherDailyList, weatherCurrent
```

本次 `weatherDailyList` 5 项，字段：

```text
week, date, weatherCode, weatherDesc, minTemperature, maxTemperature
```

`weatherCurrent` 字段：

```text
sunriseTime, sunsetTime, ultravioletLevel, ultravioletDesc, temperature,
weatherCode, weatherDesc, weatherVideoUrl, windSpeed, windDirection,
lastUpdateTime
```

### `GET /plant/card`

响应：

```text
usedCards, unusedCards
```

本次 `usedCards = 12`、`unusedCards = 0`；current 端只收到 `type` 与 `order`。

### `GET /plant/statistics/status/count`

响应：

```text
totalCount, onlineCount, partOnlineCount, offlineCount,
normalCount, attentionCount
```

本次：

- `totalCount = 1824`
- `onlineCount = 2`
- `partOnlineCount = 1`
- `offlineCount = 1692`
- `normalCount = 1553`
- `attentionCount = 142`

在线、部分在线和离线合计为 1695，与总数相差 129；这 129 条不应当作在线或离线
自行补算成业务状态，除非后端确认其含义。

## 7A. Company tree and plant company

### `GET /company/tree`

响应为树形对象：

```text
id, parentId, weight, name, avatar, children
```

本次共 125 个组织和部门节点。该树可作为 Company 筛选的选项来源。

### `GET /v2/plant/{plantId}`

电站详情返回的 `installerId` 与 `installerName` 能和 `/company/tree` 节点精确
对应。当前将 `installerId` 作为电站公司字段、`installerName` 作为公司显示名。
列表接口本身不返回公司字段，因此需要为首屏记录补取单站资料，不能根据静态公司
样例猜测归属。

### `GET /company/current` / `GET /company/relation`

- `/company/current` 返回当前登录账号公司资料。
- `/company/relation` 返回 `superiorCompany` 与 `subordinateCompany`。
- `/v2/company/group` 在当前测试环境返回 `0101`，不可用。

## 8. Fault & warning

### `GET /plant/alarm/record/ongoing/list`

本次返回空数组。没有进行中故障，不能据此定义非空详情 DTO；需要后续用有
Ongoing fixture 的测试电站补采。

### `GET /plant/alarm/record/complete/group`

请求参数：

```text
plantId
```

返回月份分组：

```text
month, recordCount
```

本次共 8 个分组。

### `GET /plant/alarm/record/complete/month/list`

请求参数：

```text
plantId, month
```

事件字段：

```text
recordId, subSysName, productSn, onGoing, startTime, endTime,
alarmId, alarmName, alarmCode, cause, solution, logType
```

时间字段为 13 位毫秒时间戳；`onGoing` 为布尔值。页面现有 fault DTO 需要增加一层
adapter，不能直接复用本地样例字段名。

## 9. System log

### `POST /plant/log/page`

请求：

```text
current, size, plantId
```

响应分页字段与 Plants 相同：

```text
records, total, size, current, pages, ...
```

本次：

- `records.length = 50`
- `total = 7464`
- 50 条记录的 `type = 1`、`status = 1`

记录字段：

```text
logId, plantId, subSysId, subSysName, sn, type, title, content,
status, createId, createName, avatar, hasImageFlag, hasFileFlag,
createTime, logDetailList
```

### `GET /plant/log/manual/{logId}`

本次样例返回 `null`。页面不能假设详情一定存在，必须保留列表记录中的
`logDetailList` 作为候选数据来源。

## 10. Service ticket

### `POST /workOrder/list`

请求：

```text
current, size, plantId, status
```

本次 `status = 0`，返回 4 条。

记录字段：

```text
workOrderId, workOrderNumber, title, content, replyCount,
latestReplyCount, recentReplyUsers, mentionedMe, createdByMe,
associationList, status, readCount, creatorId, firstReplyId,
lastReplyId, creatorEmail, creatorName, creatorAvatar, lastReplyEmail,
lastReplyName, lastReplyAvatar, lastReplyTime, createTime, updateTime
```

### `GET /workOrder/{workOrderId}`

详情字段与列表记录基本一致，可视为同一 Ticket 视图模型。

### `GET /workOrder/reply/list/{workOrderId}`

参数：

```text
orderByTimeAsc
```

回复字段：

```text
workOrderReplyId, workOrderId, replyParentId, replyUserId,
replyUserName, replyUserEmail, replyUserAvatar, replyContent,
removed, creatorId, creatorEmail, creatorName, creatorAvatar,
lastReplyTime, createTime, updateTime, associationList,
subReplyList
```

回复是树形数据；页面必须递归处理 `subReplyList`，不能只渲染顶层数组。

### `GET /workOrder/count`

响应：

```text
allCount, mentionedMeCount, sendByMeCount, latestReplyUsers
```

本次计数为 `allCount = 58`、`mentionedMeCount = 3`、`sendByMeCount = 0`。

### Service Ticket 写操作与关联选项

线上源码中的写契约为：

```text
POST /workOrder
PUT /workOrder
DELETE /workOrder/{workOrderId}
PUT /workOrder/status
POST /workOrder/reply
PUT /workOrder/reply
DELETE /workOrder/reply/{replyId}
```

`associationList` 的已知类型：电站 `0`、用户 `2`、公司 `3`、图片 `5`、附件 `6`。
回复顶层评论时传 `workOrderId / content / associationList`；回复某层评论时额外传
`replyParentId` 与 `replyUserId`。回复的 `associationList` 只包含图片、附件和提及，
不再重复传电站关联。新建工单的电站选项来自
`GET /v2/plant/list/currentUser/page`；用户和公司候选分别来自
`GET /user/list?plantId=`、`GET /company/list?plantId=`。当前账号权限必须读取
`GET /permit/list/{userId}`，不能把 `/user/permitGroup/relation/{userId}` 的权限组
列表当成具体操作权限。

### 通知中心

本次只读确认：

- `GET /plant/messageCenter/unread` 返回数字 `0`。
- `POST /plant/messageCenter/page` 请求 `{current:1,size:20}` 返回
  `records / total`，当前账号共 21 条。
- 记录字段：`id, messageTitle, messageContent, relationId, readStatus,
  relationType, workOrderId, workOrderReplyCreatorId,
  workOrderReplyCreatorName, workOrderReplyCreatorAvatar, plantName, plantId,
  timezone, subSysId, type, deviceName, createTime, updateTime`。
- RelationType：`0 Mentioned / 1 Reply ticket / 2 Reply comment /
  3 Update success / 4 Update failure / 5 Publish ticket`。
- 已读接口为 `PUT /plant/messageCenter/read`，body 为通知 ID 数组；空数组表示
  全部已读。完成接口 `PUT /plant/messageCenter/done` 已从线上源码确认，但当前
  铃铛浮窗没有使用。

## Energy trend 时序

测试电站 `1766026824565043202` 的只读校准结果：

- `GET /tsd/condition/list?plantId=...` 返回 11 个可绘制条件，包括 1 个
  Inverter、5 个 Battery 和对应 Cell 视图。关键字段为
  `chartsId / subSysId / subSysName / dataType / tsdType / pvList / clusters`。
- `GET /seq/chart/config/legend/list?type=3&platform=0&subSysId=...` 返回
  98 条 Inverter 图例配置。配置提供 `legendId / serverPropertyName /
  defaultShow`，展示名称、单位和颜色仍需本地语义映射。
- `POST /plant/subSys/tsd/list` 的 Inverter 响应为
  `{time, [serverPropertyName]: number[]}`；当前 24 小时样本约 289 点。
- 同一接口的 Battery 响应为
  `{xaxis, yaxis:[{[serverPropertyName]: number[]}]}`；当前样本约 287 点。
  Battery 响应即使只请求部分字段，也可能附带额外派生字段；页面必须按
  `fieldList` 过滤，不能直接绘制全部返回键。
- Battery 的 `maxVoltage / minVoltage / maxTemperature / minTemperature`
  同时附带 `maxVoltageDeviceNo / minVoltageDeviceNo /
  maxTemperatureDeviceNo / minTemperatureDeviceNo`，设备号是
  `C1-M1-C19` 一类字符串。稳定 DTO 必须把设备号作为对应序列的
  `deviceNumbers`，不能把它当独立折线，也不能在对象值转换时丢失。
- `null` 表示该时刻无读数，必须保留断点，不能转成 0。时间戳由 adapter 统一，
  页面按 Plant timezone 格式化。
- Battery Cell chart 使用 `POST /tsd/bat/cell`，body 为
  `{startTime,endTime,bmuSns}`。测试电站样本返回 2 个模块，每模块 27 个 key：
  24 个 `_cellN`、1 个 `_voltage`、1 个 `_moduleBalance`、1 个 `_soc`。
  观测值为 `[timestamp,value,metadata]`；电芯 metadata 包含
  `cellNo / value / isBalance`。Cell condition 的 `clusters[].batterys[]`
  提供 `batteryName / bmuSn`，且与普通 Battery 条件共享 `subSysId`，选择状态
  必须用唯一 `chartsId` 区分。

## 11. 接入要求

1. 页面只消费 adapter 后的稳定 DTO，不直接访问本文中的后端字段。
2. 所有 13 位时间值统一交给 `foundations/time.js`，时区使用站点返回的
   `timezone` / `utc` / `timezoneOffset`。
3. `null`、空数组和缺失字段必须保持 unavailable，不得填零。
4. 列表分页统一处理 `records / total / current / size / pages`。
5. Ticket 回复保留 `subReplyList` 层级。
6. Fault 和日志保留原始 `recordId` / `logId`，显示编号只作为展示字段。
7. 任何写操作都不在只读阶段加入。

## 12. 待补采

- 有 Ongoing Fault 的测试电站。
- 电池子系统的 `bmVo` / 相关实时字段。
- 逆变器日 / 月 / 年统计接口参数及空数据差异。
- Inverter settings 的 `pcs/config/query` 和 `pcs/config/meta`。
- ToU 配置、计划、价格、预测和收益接口。
- 正式环境只读对照。
