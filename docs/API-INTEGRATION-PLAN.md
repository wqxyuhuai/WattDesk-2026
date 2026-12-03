# WattDesk 自有站点 API 接入计划

更新：2026-12-02

状态：`API-00` 至 `API-07A` 与 `API-08A / 08B / 08C` 已完成，并完成首页、Plants 列表、电站 Overview、
设备列表、Plant info、Fault & warning 历史与 Service Ticket 读写接入。测试账号真实登录成功，只读接口
已采样，Service Ticket 与 Cell balance 写操作以 mock 契约验证，
脱敏契约见 [API-CONTRACT-observations.md](./API-CONTRACT-observations.md)。
repository / adapter 边界与 Plants live 列表已建立；页面默认仍为 `stub`，尚未
发布正式网站。正式 API 不在授权范围内，不得执行 `API-10`。

本文是后续按阶段执行的唯一 API 接入计划。执行前仍需阅读根目录
[AGENTS.md](../AGENTS.md)、[项目地图](./PROJECT-MAP.md)、
[当前状态](./PROJECT-STATUS.md) 和 [架构](./ARCHITECTURE.md)。

## 1. 目标与边界

最终目标是在当前自有设计预览中读取 WattDesk 测试环境的真实数据，验证页面、
字段和状态，再在测试稳定后切换到正式环境。

执行边界：

- 自有站点代码只改本目录 `Source/design-preview/`，不改
  `Source online/desk-v4/` 的远端仓库。
- `Source online/desk-v4/` 只作为接口、请求格式、鉴权和 DTO 的只读参考。
- 不推送 `desk-v4`，不修改 `www.wattdesk.com`，不触发任何正式网站部署。
- 默认 local-only。只有用户明确说“发布 / 上线 / 推送”时才允许更新远端。
- 第一阶段只接只读接口。保存、删除、重启、升级、解绑、设备控制和计划下发
  必须逐项立项并单独授权。
- 页面组件不直接拼 API URL，不各自判断测试 / 正式环境；环境差异只存在于
  数据源、传输层和适配层。

## 2. 已完成排查

### 2.1 当前自有站点

- `design-preview/` 是原生静态 SPA，没有 Vue、React、Axios 或状态库。
- `design-preview/server.js` 只提供静态文件、注释接口和 SPA 路由回退，目前没有
  API 代理。
- Plants 列表直接读取 `src/pages/plants/data.js` 的 `PLANTS`。
- Plants Overview 的统计、设备、天气和趋势仍由
  `src/pages/plants/detail.js` 的本地确定性数据派生。
- Fault & warning 的 test 模式已读取 Ongoing、Closed 月份索引和按需月份详情；
  stub 模式继续使用 `src/pages/plants/fault-data.js` 的本地样例。
- Service Ticket 直接读取 `src/pages/service-ticket/data.js`。
- Inverter settings 与 ToU 已有较完整的本地模型和交互，但尚未连接后端。

### 2.2 官方测试后端

当前确认的本地开发测试后端：

```text
http://121.40.203.12:8888/
```

只读探测结果：

- `GET /` 返回 HTTP 200。
- `GET /user/current` 无 Token 时返回 HTTP 200，响应体为
  `{"code":"0202","msg":"Access token expired","data":null}`。
- `OPTIONS /login` 接受来源 `http://127.0.0.1:4173` 的预检请求。
- `OPTIONS /user/current` 接受来源
  `https://wattdesk-preview.carlwang.cn` 的预检请求。
- CORS 返回 `Access-Control-Allow-Origin: *` 和
  `Access-Control-Expose-Headers: *`。
- 允许的请求头包含 `content-type`、`access-token`、`refresh-token`、
  `platform`、`apps` 和 `accept-language`。

这说明测试 API 可以在本地通过浏览器请求，但自有站点最终仍应通过同源代理访问，
原因见 2.4。

### 2.3 鉴权与响应格式

官方接口使用：

- 登录：`POST /login`，JSON 参数为 `{ username, password }`。
- 成功数据包含 `accessToken` 和 `refreshToken`。
- 后续请求通过 `Access-Token` 和 `Refresh-Token` 请求头传递 Token。
- 通用请求头还包含 `Platform: web`、`apps: DESK` 和当前 `Accept-Language`。
- 业务响应通常是 `{ code, msg, data }`。
- `code === "0000"` 表示成功；示例中的 `"0202"` 表示 Access Token 过期。
- 刷新 Token：`POST /refreshToken`。

官方页面把 Token 写入 `.wattdesk.com` 主域 Cookie。本自有站点不是该域，不能
复用这一 Cookie 策略。自有站点必须管理自己的会话状态，再把 Token 放入请求头。

### 2.4 代理是必要能力

测试 API 当前是 `http://`，自有站点正式预览是 `https://`。浏览器会阻止 HTTPS
页面直接请求 HTTP 接口，因此正式环境的自有站点必须使用同源 HTTPS API 代理。

本地阶段也优先使用自有代理：

```text
自有页面
  -> /api/test/*
  -> design-preview/server.js 本地代理
  -> http://121.40.203.12:8888/*
```

这样可以提前验证与正式代理相同的路径、Token 传递、Cookie 和错误处理，避免
本地直连成功、线上因混合内容或 CORS 失败。

### 2.5 官方接口规模

参考仓库 `src/api/` 中有 231 个 `defHttp` 调用，覆盖登录、电站、设备、统计、
告警、日志、工单、Inverter settings、ToU 和大量写操作。不能整体自动透传。

所有请求必须按阶段加入白名单。POST 不等于写操作：例如电站分页、统计查询和
部分列表查询使用 POST，但业务语义仍是读取。白名单必须按“方法 + 精确路径 +
用途”维护。

## 3. 目标架构

```text
pages/
  -> data repositories
    -> API adapters
      -> shared api client
        -> same-origin proxy
          -> stub fixtures / test API / production API
```

建议新增的共享层：

```text
src/services/api-client.js
src/services/api-config.js
src/services/api-errors.js
src/services/repositories/plants.js
src/services/repositories/overview.js
src/services/repositories/operations.js
src/services/adapters/plants.js
src/services/adapters/overview.js
src/services/adapters/operations.js
```

职责：

- `api-client.js`：请求、超时、Token 请求头、错误 envelope、刷新 Token 和取消。
- `api-config.js`：解析 `stub / test / production` 与代理根路径。
- adapters：把官方 DTO 转换为页面已有 DTO，页面不直接依赖后端字段。
- repositories：按业务动作提供 `getPlants()`、`getPlantOverview()` 等稳定入口。
- `server.js`：只转发白名单路径，不把任意 URL 暴露为开放代理。

## 4. 数据源模式

计划使用三个明确模式：

| 模式 | 用途 | 当前默认 |
|---|---|---|
| `stub` | 保持现有本地样例、离线开发和视觉回归 | 是 |
| `test` | 连接测试后端，只读验证真实数据 | 否 |
| `production` | 测试稳定后才允许只读试运行 | 否 |

模式只影响配置和数据源，不改变页面布局。默认继续 `stub`，防止未配置 API 时
打开页面就出现空表或错误弹层。

本地模式建议通过未入库的 `design-preview/.env.local` 或启动环境变量提供：

```text
WATTDESK_DATA_SOURCE=test
WATTDESK_TEST_API_BASE=http://121.40.203.12:8888
```

正式域名下由部署环境提供代理。页面源码中禁止写死测试 IP、账号、密码或 Token。

## 5. 页面与接口优先级

首批只接读取路径，按以下顺序推进：

| 顺序 | 自有页面 | 首读接口组 | 备注 |
|---|---|---|---|
| 1 | 登录 / 会话 | `POST /login`、`GET /user/current`、`POST /refreshToken` | 先建立 Token 和错误 envelope |
| 2 | Plants | `POST /v2/plant/page`、公司树、状态统计 | 先验证分页、筛选字段和 ID |
| 3 | Plant Overview | `GET /v2/plant/{id}`、`GET /v2/plant/overview`、`GET /v2/plant/deviceList/{id}`、`GET /plant/subSys/{id}` | 验证设备、状态、天气与时间 |
| 4 | 统计与趋势 | `POST /pcs/statistics/daily`、`aggregate/list`、`total`、`GET /tsd/bat/statistic/{subSysId}`、`GET /tsd/wattmate/statistic/{subSysId}`、`GET /tsd/condition/list`、`GET /seq/chart/config/legend/list`、`POST /plant/subSys/tsd/list`、`POST /tsd/bat/cell`、`POST /tsd/bat/cell/balance`、标签 / Fault / 换机读取、`POST /tsd/download` | Inverter Statistics、Battery / Heater Statistics、Energy trend 普通时序、Battery Cell / Balance chart、标签读取、Fault / 换机叠加与二进制导出已接入；标签写操作经 mock 验证 |
| 5 | Fault & warning | `/plant/alarm/record/ongoing/list`、`complete/group`、`complete/month/list` | 已完成 test 读取、按系统筛选、月份惰性和 Retry；写操作仍未接入 |
| 6 | System log | `POST /plant/log/page`、`POST /plant/log/manual`、`PUT /plant/log/manual`、`GET|DELETE /plant/log/manual/{id}` | 列表、筛选、分页、新增、编辑、删除与手动日志读取已接入；写操作仅 stub / payload 验证 |
| 7 | Service tickets | `POST /workOrder/list`、`GET /workOrder/{id}`、`GET /workOrder/reply/list/{id}` | 先读详情和回复 |
| 8 | Devices | `/v2/plant/deviceList/{id}`、`/plant/subSys/list/flat`、`/plant/subSys/detail/{id}` | 先不接替换、解绑和升级 |
| 9 | Site details | `/v2/plant/{id}`、Owner、Visitor 列表读取 | 编辑与图片上传后置 |
| 10 | Inverter settings / ToU | `/pcs/config/query`、`/pcs/config/meta`、`/pcs/config/tou/{id}`、`/pcs/tou/plan/query`、`/ai/tou/*` | 只读设置和计划优先 |

具体参数和 DTO 在阶段执行时从 `Source online/desk-v4/src/api/` 及真实响应中确认，
不能仅凭页面文案猜测。

## 6. 分阶段执行与命令

后续可直接用阶段编号命令启动对应工作，例如“执行 `API-02`”。

### API-00：工作树基线保护

状态：Fault & warning 与 System log 读取已完成；Service Ticket 沿用已接入能力。

目的：

- 记录当前未提交改动，确保后续不会 reset、覆盖或误提交。
- 确认新增文档与现有改动可区分。

命令：

```powershell
git status --short
git diff --check
```

通过条件：

- 记录当前脏文件清单。
- 不执行 `git reset --hard`、`git checkout --` 或批量格式化。

### API-01：测试 API 只读探测

目的：

- 建立可重复的连通性、CORS、响应 envelope 和错误码探测。
- 仍不提交登录表单。

计划新增：

```text
design-preview/scripts/probe-wattdesk-api.cjs
```

命令：

```powershell
cd design-preview
node scripts/probe-wattdesk-api.cjs
```

通过条件：

- 显示测试 API 可达。
- 覆盖无 Token 的 `/user/current`。
- 覆盖 `login` 预检。
- 输出中不含任何密码或 Token。

### API-02：登录、Token 与请求客户端

目的：

- 在自有站点建立自己的会话和统一请求客户端。
- 不修改现有页面数据。

计划新增：

```text
design-preview/src/services/api-client.js
design-preview/src/services/api-config.js
design-preview/src/services/api-errors.js
```

以及本地同源代理：

```text
design-preview/server.js 中新增 /api/test/*
```

命令：

```powershell
cd design-preview
npm run check
node tests/verify-api-client.cjs
```

通过条件：

- 登录成功时只保存 Token，不保存密码。
- 收到 `0202` 时只刷新一次并重放原请求。
- 刷新失败时清理会话并返回登录态。
- 日志、DOM 和 fixture 中不出现明文 Token。
- `/api/test/*` 只允许明确加入白名单的路径和方法。

### API-03：真实响应采样与 DTO 对照

目的：

- 用测试账号读取第一批页面数据，保存脱敏 fixture。
- 形成字段映射，不修改页面渲染。

命令：

```powershell
cd design-preview
node scripts/capture-api-fixtures.cjs --profile test --read-only
node tests/verify-api-fixtures.cjs
```

输出计划：

```text
design-preview/output/api-capture/test/
docs/API-CONTRACT-observations.md
```

通过条件：

- 只调用白名单读取接口。
- 原始响应只保存在 gitignore 的本地采样目录，Token / 密码字段自动替换为
  `<redacted>`。
- 姓名、邮箱、地址、SN、坐标等真实数据不得转存到公开 fixture。
- 记录时间单位、时区、空值、枚举和分页结构。
- 不得把测试 Token、密码或 Cookie 写入 fixture。

### API-04：数据源边界与页面适配层

目的：

- 保持 `stub` 为默认模式。
- 建立 repository / adapter，页面不直接读取 API 原始 JSON。

命令：

```powershell
cd design-preview
npm run check
node tests/verify-data-source.cjs
npm test
```

通过条件：

- 未配置环境时页面与当前本地样例一致。
- 切换 `test` 只改变数据来源。
- 页面组件中没有测试 IP、Token 或环境判断。
- 现有路由和主题回归不发生变化。

### API-05：Plants 列表接入

目的：

- 首次把测试环境真实电站列表接到自有 Plants 页面。
- 先保留现有筛选、排序、列显隐和收藏交互。

命令：

```powershell
cd design-preview
npm run check
node tests/verify-plants-api.cjs
node tests/verify-plants.cjs
```

通过条件：

- 列表、总数、分页和加载态真实。
- 无数据、401、权限不足和网络失败均有明确状态。
- 未绑定 / 资料未完成电站不被错误改写为正式名称。
- 不使用数组下标代替稳定 `plantId`。

### API-06：Overview、设备与统计接入

目的：

- 读取真实电站、设备、子系统、天气、统计和趋势。
- 区分“设备上报值”“聚合值”和“前端推导值”。

命令：

```powershell
cd design-preview
node tests/verify-plant-detail-api.cjs
node tests/verify-plant-detail-overview.cjs
node tests/verify-plant-devices.cjs
```

通过条件：

- 缺失值显示 unavailable，不伪造为零。
- 电流、功率、电压单位与后端字段一致。
- 时间按站点时区显示，排序继续使用原始时间值。
- 多设备 `?device=` 契约不变。

### API-07：Fault & warning、日志与工单接入

目的：

- 将 Operations 读取数据切到测试接口。
- 保留当前页面 DTO 和交互。

命令：

```powershell
cd design-preview
node tests/verify-plant-detail-api.cjs
node tests/verify-fault-warning.cjs
node tests/verify-service-ticket-api.cjs
```

通过条件：

- Ongoing / Closed、月份分组和系统筛选来自真实响应。
- Ongoing 与月份索引先返回；月份事件只在展开时读取，初始只挂载当前展开月份。
- 请求失败显示共享 Retry；系统筛选和月份详情请求都携带当前 `subSysId`。
- System log 的 POST 查询有精确白名单。
- 工单回复只读时隐藏或禁用写操作，不伪造成功。
- 分页、空态和权限拒绝状态可验证。

### API-08：Site details、Inverter settings 与 ToU 只读接入

目的：

- 读取站点资料、逆变器设置、ToU 计划和相关统计。
- 仍不提交配置、不触发设备操作。

命令：

```powershell
cd design-preview
node tests/verify-site-details-api.cjs
node tests/verify-inverter-api.cjs
node tests/verify-tou-api.cjs
```

通过条件：

- 设置值区分 RO / RW / pending-firmware。
- 不以配置期望值冒充设备生效值。
- 编辑按钮在只读阶段有明确边界。
- 所有时间、地区和货币字段遵循站点上下文。

### API-09：稳定性与离线能力

目的：

- 验证超时、刷新 Token、重试、并发加载和测试接口波动。
- 保证 API 故障不会破坏设计预览。

命令：

```powershell
cd design-preview
npm run check
npm run audit:motion
npm test
npm run build:site:public
```

通过条件：

- 401 / 403 / 超时 / 5xx 有区分。
- 刷新 Token 不产生重复请求风暴。
- 页面重建或切换不会重复挂载监听器。
- 测试 API 不可用时可以切回 `stub`。
- 构建产物中无测试账号、Token 或明文密码。

### API-10：正式环境只读试运行

> 用户仅允许命令执行时才能进入此阶段。不得自动读取、调用或配置正式 API。

目的：

- 在测试环境稳定后，仅切换正式 API 配置做对照检查。
- 不发布自有网站，不做业务写入。

命令：

```powershell
cd design-preview
node scripts/capture-api-fixtures.cjs --profile production --read-only
node tests/verify-api-profile-parity.cjs
```

通过条件：

- 测试 / 正式字段、枚举、单位、权限差异有清单。
- 正式账号只读验证，不提交任何写请求。
- 线上正式 WattDesk 未被修改。

## 7. 写操作启用门槛

以下能力默认全部保持关闭：

- 逆变器配置保存与恢复
- 设备控制、重启、升级和自检触发
- 解绑、替换、新增和排序设备
- ToU 计划保存、删除或下发
- 告警确认 / 清除
- 工单新建、回复、状态修改和删除
- Site details 保存、图片上传、Owner / Visitor 修改

每项写操作必须单独满足：

1. 精确端点和参数已确认。
2. 测试环境已有成功的只读对照。
3. 有显式确认、loading、成功、失败和防重复提交。
4. 不在页面 DOM、日志或错误信息中暴露 Token。
5. 用户明确授权该写操作。

## 8. 测试账号与敏感信息

- 账号密码只在本地登录界面输入，不写入文档、代码、fixture 或对话记录。
- Token、Cookie、Authorization 类请求头不得进入截图和测试报告。
- 测试 fixture 默认脱敏；含真实个人信息的数据只保存在 gitignore 路径。
- `.env.local` 已被 gitignore，可保存本地 API 根地址；密码仍优先由用户在页面输入。
- 不把测试环境的账号复制到正式环境配置。

## 9. 当前已知风险

- 测试后端是 HTTP，正式预览是 HTTPS，必须同源代理。
- CORS 当前为 `*` 且没有 `Access-Control-Allow-Credentials`，不能依赖跨域 Cookie。
- 官方登录、列表和统计接口混用 GET / POST，不能按请求方法简单判断读写。
- 官方 Token Cookie 作用域属于 `.wattdesk.com`，自有站点不能直接读取。
- 测试环境代码分支与 `main` 已分叉，接口字段必须以实际测试响应对照。
- 当前 `Source` 工作树已有大量未提交改动，所有后续工作都必须增量修改。
- `test-desk-v4.wattdesk.com` 当前前端产物与本仓库 Vue 版本不一致，不作为自有
  站点接入目标；以本地代理和明确测试 API 根地址为准。

## 10. 阶段完成记录模板

每完成一个阶段，在本文末追加：

```text
### 阶段：
- 日期：
- 代码范围：
- 使用环境：stub / test / production
- 调用的只读接口：
- 验证命令与结果：
- 截图或报告：
- 已知差异：
- 是否涉及写操作：否
- 是否发布：否

```

只有测试和用户确认都完成后，才允许进入下一阶段。

### 阶段：API-00 工作树基线保护

- 日期：2026-11-27
- 代码范围：仅记录当前 `git status` 与 `git diff --check`，未清理任何既有改动。
- 使用环境：stub
- 调用的只读接口：无
- 验证命令与结果：`git diff --check` 通过；现有 dirty worktree 完整保留。
- 截图或报告：无
- 已知差异：`Source` 在 API 工作开始前已有多组未提交页面、测试和文档改动。
- 是否涉及写操作：否
- 是否发布：否

### 阶段：API-01 测试 API 只读探测

- 日期：2026-11-26
- 代码范围：`scripts/probe-wattdesk-api.cjs`、`package.json` 的 `probe:api`。
- 使用环境：test
- 调用的只读接口：`GET /`、`GET /user/current`、`OPTIONS /login`。
- 验证命令与结果：`npm run probe:api` 通过；测试 API HTTP 200，无 Token 用户
  请求返回 `0202`，登录预检允许 WattDesk 鉴权请求头。
- 截图或报告：命令输出仅包含状态码、业务 code、CORS 与是否含数据；未输出 Token。
- 已知差异：探测不提交登录表单，不访问账号数据。
- 是否涉及写操作：否
- 是否发布：否

### 阶段：API-02 登录、Token 与请求客户端

- 日期：2026-11-26
- 代码范围：`src/services/api-config.js`、`api-errors.js`、`auth-session.js`、
  `api-client.js`、`server.js` 测试代理、`tests/verify-api-client.cjs`、
  `home.html` 运行时 meta 和测试入口。
- 使用环境：stub / test
- 调用的只读接口：客户端回归使用本地 mock upstream；真实测试 API 只用
  `API-01` 的只读探测。
- 验证命令与结果：`npm run test:api` 与 `npm run check` 通过。本地 mock 覆盖
  登录、Token 请求头、`0202` 自动刷新、刷新失败清会话、同源代理、运行时
  `test` 配置和未授权路由 404。
- 截图或报告：`npm run test:api` 输出 `API client tests passed.`
- 已知差异：真实测试账号登录尚未执行；页面仍默认 `stub`，未读取真实数据。
- 是否涉及写操作：否
- 是否发布：否

### 阶段：API-03 真实响应采样与 DTO 对照

- 日期：2026-11-26
- 代码范围：`scripts/capture-api-fixtures.cjs`、`tests/verify-api-fixtures.cjs`、
  `docs/API-CONTRACT-observations.md`。
- 使用环境：test
- 调用的只读接口：登录后共 21 个，覆盖用户、权限、Plants、单站、Overview、
  设备、逆变器实时详情、天气、Home cards、故障、System log 和 Service ticket。
- 验证命令与结果：`npm run capture:api` 成功；`npm run verify:api-fixtures`
  通过，21 个文件中的密码 / Token 字段均已脱敏。
- 截图或报告：原始响应在 gitignore 的 `design-preview/output/api-capture/test/`；
  脱敏契约在 `docs/API-CONTRACT-observations.md`。
- 已知差异：当时测试电站没有 Ongoing Fault；System log 详情样例返回 `null`；
  电池子系统明细和统计 / ToU 接口尚待后续采样。Battery / Heater Statistics
  已于 2026-12-01 补齐只读采样与页面接入，ToU 相关接口仍按后续阶段处理。
- 是否涉及写操作：否
- 是否发布：否

### 阶段：API-04 数据源边界与页面适配层

- 日期：2026-11-26
- 代码范围：`src/services/adapters/plants.js`、
  `src/services/repositories/plants.js`、`tests/verify-api-data-source.cjs`。
- 使用环境：stub / test fixture
- 调用的只读接口：测试使用合成 DTO 与 mock client，未访问写接口。
- 验证命令与结果：`npm run test:api-data` 通过。覆盖 stub 透传、live repository、
  状态映射、毫秒时间、null 保持、设备类型、子系统详情及精确请求参数。
- 截图或报告：无视觉改动。
- 已知差异：Plants 行仍使用原页面 model；真实 API 的 `plantPower` 是四个分量
  构成的对象，适配层保留分量而不擅自加总。company / plant type 仍需后端枚举或
  后续列表参数确认。
- 是否涉及写操作：否
- 是否发布：否

### 阶段：API-05 Plants 列表接入

- 日期：2026-11-26
- 代码范围：`dev/api-login.html/js`、`scripts/dev-test.cjs`、`server.js` 代理
  白名单、`src/pages/home/index.js`、`src/pages/plants/index.js`、
  `src/services/adapters/plants.js`、`tests/verify-plants-api.cjs` 和 Plants
  README。
- 使用环境：stub / test
- 调用的只读接口：`POST /login`、`POST /v2/plant/page`；浏览器专项只观察到这
  两个 API 请求。
- 验证命令与结果：`npm run verify:plants-api` 通过，真实测试账号登录后加载
  100 条真实列表记录并显示真实总数；该专项用默认 `stub` server 启动，只通过
  浏览器级数据源覆盖连接测试 API，证明无需另起服务。`verify-plants-filters.cjs`
  stub 回归通过。
- 截图或报告：无视觉改稿；登录页是 local-only 开发工具，不进入静态构建产物。
- 当前操作：继续使用 `preview-start.cmd` 与已运行的 `4173`，重新打开
  `/dev/api-login.html?next=/plants` 并登录即可切换浏览器到测试数据；数据源和
  Token 使用 `localStorage`，刷新与同一浏览器的新标签均保持登录。
  `Use sample data` 清除会话并恢复本地样例。`npm run dev:test` 仅保留为可选
  的同源代理启动方式，不是必需步骤。
- 已知差异：当前只读取第 1 页 100 条。搜索与筛选只作用于已加载记录；Company
  筛选由后续 API-05C 恢复。点击 live 行暂不进入详情，直接详情 URL 显示
  API-06 待接入提示，不能回落到本地样例。
- 是否涉及写操作：否
- 是否发布：否

### 阶段：API-05A Home 首批数据

- 日期：2026-11-26
- 代码范围：`src/pages/home/account-data.js`、`src/pages/home/index.js`、
  Plants adapter / repository、Home API 浏览器专项。
- 使用环境：stub / test
- 调用的只读接口：`POST /login`、`POST /v2/plant/page`、
  `GET /plant/statistics/status/count`。
- 实现：Following 从完整 1824 条列表按 `focus` 筛选并显示前 5 条；Sites online
  与 Needs attention 使用实时状态统计；Connected devices 与 Self-consumption
  没有确认的数据源，live 模式显示 `--`。
- 验证命令与结果：`npm run verify:home-api` 通过，真实加载 5 个可见 Following
  项和两张实时状态卡；请求只包含上述三个测试 API。
- 已知差异：测试后端忽略 `focus:true` 过滤参数，因此 Home 需要一次读取 1824 条
  后在前端筛选；当前显示 5 个收藏位，更多收藏通过 `View all` 进入 Plants。
  Plants live 列表的收藏状态已与 API `focus` 同步；本阶段仍只读取，收藏修改在
  后续 API-06C 通过 `PUT /v2/plant/focus` 接入测试环境。
- 会话持久化：Token 与 `test` 数据源写入浏览器 `localStorage`，并自动迁移旧
  `sessionStorage`；同时镜像到同源 Cookie，防止嵌入浏览器丢弃标签存储。
  `npm run verify:home-api` 已验证同一页面刷新和同一浏览器新标签均不再发起
  第二次 `/login`。
- 是否涉及写操作：否
- 是否发布：否

### 阶段：API-05C Plants 公司与排序

- 日期：2026-11-26
- 代码范围：Plants adapter / repository、`pages/plants/index.js` / `plants.css`、
  shared hover panel。
- 使用环境：test
- 调用的只读接口：`GET /company/tree`、首屏最多 100 次
  `GET /v2/plant/{plantId}` 公司补取。
- 实现：Company 筛选恢复为真实 125 节点公司树；Company 列默认隐藏（2026-12-01
  用户反馈覆盖原默认显示），可从 Columns 菜单临时显示，使用
  `installerId / installerName` 映射；收藏组在前、普通组在后，两组默认均按
  `lastUpdateTime` 降序。`?` 名称增加实心 info 图标，hover / focus 使用共享
  `bindHoverPanel` 居中浮窗。
- 验证：`npm run verify:plants-api`、`verify-plants-filters.cjs` 与
  `verify-routing.cjs` 通过；真实 browser 检查包含 Company 列手动显示、真实公司树、
  收藏分组排序和 `?` 浮窗。

### 阶段：API-05D Plants 刷新稳定性

- 日期：2026-11-26
- 代码范围：`services/plants-cache.js`、`pages/plants/index.js` /
  `plants.css`、开发登录页和 Plants API 浏览器专项。
- 使用环境：stub / test
- 调用的只读接口：刷新后台校验继续使用 `POST /v2/plant/page` 与
  `GET /company/tree`；不新增接口。
- 实现：最近一次成功列表与公司树按数据源写入 `localStorage`。整页刷新先同步
  恢复缓存并保持现有行可见，再后台校验；首次无缓存加载使用表格内 12 行骨架。
  非鉴权错误保留缓存，登出、切换样例或确认鉴权失效时清除缓存。
- 验证：`npm run verify:plants-api` 人为延迟列表请求 2.5 秒，刷新后的缓存行仍
  在 0.9 秒内直接出现，未出现居中 Loading 或骨架；刷新不重复登录。
  `verify-plants-filters.cjs`、`verify-routing.cjs` 与 `verify:home-api` 通过。
- 是否涉及写操作：否
- 是否发布：否

### 阶段：API-05E 未命名电站在列表中的识别

- 日期：2026-11-26
- 代码范围：Plants live name cell、Company 异步补取与 API 浏览器专项。
- 使用环境：test
- 调用的只读接口：不新增；继续使用 `POST /v2/plant/page` 与单站
  `GET /v2/plant/{plantId}`。
- 实现：测试接口把未命名电站返回为字面量 `?`，不能只按空字符串判断。空名称和
  `?` 现在统一渲染单一圆形问号控件并提供共享居中的信息浮窗，不应在按钮内再
  添加 info 图标。Company 补取从周期性整表重绘改为原位更新公司单元格，避免
  后台加载替换正在交互的行并让浮窗失去锚点。
- 验证：`npm run verify:plants-api` 强制断言 live 数据中至少存在一个该控件，
  检查图标、文字、hover 浮窗和移出关闭；100 条列表、Company 和刷新回归通过。
- 是否涉及写操作：否
- 是否发布：否

### 阶段：API-05F 测试会话刷新持久化兜底

- 日期：2026-11-26
- 代码范围：`services/persistent-storage.js`、`auth-session.js`、
  `api-config.js` 与 API 客户端专项。
- 使用环境：test / stub
- 调用的只读接口：不新增。
- 实现：测试 Token 与数据源仍以 `localStorage` 为主存储；仅在
  `127.0.0.1 / localhost` 额外镜像到同源 `SameSite=Lax` Cookie。页面启动优先
  读取 localStorage，缺失时从 Cookie 恢复并回写；退出、切换样例或鉴权失效同时
  清理两处。Cookie 只承载测试会话和数据源这两个小值，不用于正式域名，也不存
  Plants 大数据缓存。
- 验证：`npm run test:api` 使用模拟“localStorage 全部抛错”的浏览器存储，
  验证 Token 与数据源仍能通过 Cookie 在新实例恢复并正确清除；
  `npm run verify:home-api` 和 `npm run verify:plants-api` 的刷新、新标签以及
  不重复 `/login` 回归通过。
- 是否涉及写操作：否
- 是否发布：否

### 阶段：API-06A 电站详情、设备列表与 Plant info 只读接入

- 日期：2026-11-26
- 代码范围：Plants adapter / repository、`pages/plants/live-detail.js`、
  `index.js`、`detail.js`、`devices.js`、`site-details-v2.js`、`server.js`
  与新增浏览器专项。
- 使用环境：test
- 调用的只读接口：`GET /v2/plant/{id}`、`GET /owner/list/{id}`、
  `POST /visitor/plant/list/{id}`、`POST /v2/plant/runtimeInfo/ids`、
  `GET /v2/plant/overview`、`GET /plant/subSys/list/flat`、
  `GET /plant/subSys/detail/{subSysId}`、`GET /weather/{id}`。
- 实现：列表行现在进入真实详情工作区。Overview 使用真实运行状态、通信、天气、
  站点本地时间和逆变器日统计；设备列表按 API 返回的 Inverter / Battery 子系统
  生成真实行与 BCU / BMU 展开数据；Plant info 使用真实名称、类型、PV / 电池
  容量、投运时间、时区、地区、价格、安装商、联系人、Owner、Visitor 与图片。
- 本轮边界：live Devices 后续在 API-06C 恢复设备管理操作；Site details 仍隐藏
  Edit、人员与图片写入口。
- 验证：`npm run verify:plant-detail-api` 从未登录的新浏览器直接进入
  `/plants?dataSource=test`，自动恢复本地测试会话后验证首站 Overview、6 台设备、
  Owner、Plant picture 和 Site details；随后刷新验证详情快照首屏、无错误页闪现，
  最终错误态在正文内容区双向居中。`verify:plants-api`、`verify:home-api`、
  `test:api` 通过。
- 是否涉及写操作：否
- 是否发布：否

### 阶段：API-06B Overview Operations 只读数据

- 日期：2026-11-26
- 代码范围：operations adapter、Plants repository、live detail bundle、
  Overview Operations rail 与浏览器专项。
- 使用环境：test
- 调用的只读接口：`GET /plant/alarm/record/ongoing/list`、
  `POST /plant/log/page`、`POST /workOrder/list`、
  `POST /pcs/statistics/daily`、`POST /pcs/statistics/total`。
  `POST /pcs/statistics/aggregate/list` 也已采样并接入。
- 实现：Fault & warning 显示真实 Ongoing 事件；当前测试电站接口为空，因此显示
  “No ongoing faults”。System log 显示最近设备日志及时间；Service tickets 显示
  该电站的 Ongoing 工单数量和最新一条，其他记录由后续工单页承接。三张卡恢复
  原整卡 hover / 按压与点击进入子页的交互；逆变器统计恢复原
  `Day / Month / Year / Total` 完整视图，Day 使用 Daily，Month / Year 使用
  Aggregate，Total 使用 Total。当前日统计为零而总 Savings 返回非零值。
- 只读边界：工单发布、回复、关闭、告警清除仍未接入；Overview 卡片当前只展示
  数据，不伪造操作成功。
- 验证：`npm run verify:plant-detail-api` 校验三个接口均已请求、卡片不再出现
  “will be connected”占位，并保留详情刷新与错误态居中回归。
- 是否涉及写操作：否
- 是否发布：否

### 阶段：API-06B-Trend Energy trend 真实时序

- 日期：2026-11-27
- 代码范围：`adapters/trend.js`、Plants repository、测试代理白名单、
  `pages/plants/energy-trend.js` 与 Overview 装配。
- 使用环境：test
- 读取接口：`GET /tsd/condition/list`、
  `GET /seq/chart/config/legend/list`、`POST /plant/subSys/tsd/list`、
  `GET /seq/chart/config/tag/name/list`、`GET /plant/log/alarm/list`、
  `GET /plant/product/replacement/record/list/subSys/{subSysId}`。
- 二进制读取：`POST /tsd/download` 由共享 API client 的 blob 分支接收，文件名读取
  `Content-Disposition`；测试自动化 route mock 响应，避免依赖共享测试文件生成。
- 标签写接口：`POST / PUT /seq/chart/config/tag` 与
  `DELETE /seq/chart/config/tag/{tagId}`。真实测试环境只读取标签；自动化使用 mock
  验证新增 / 编辑 / 删除 payload，未改动共享标签。
- 请求：趋势查询传 `{startTime, endTime, subSysId, fieldList}`；时间戳为毫秒。
  默认指标取图例配置的 `defaultShow`，再按 `dataType / tsdType / pvList`
  过滤当前设备适用项。
- 响应兼容：逆变器返回 `{time, [serverPropertyName]: values}`；电池返回
  `{xaxis, yaxis:[{[serverPropertyName]: values}]}`。adapter 输出统一
  `{times, series:[{field, values, deviceNumbers}]}`，缺失值保持 `null`。
  Battery 四个极值字段的 `*DeviceNo` 与数值按时间点配对，设备号只作为读数
  元数据，不进入独立折线。
- 页面行为：真实多序列、系统 / 指标、线上 12 个时间预设、Realtime 4 秒轮询、
  前后周期、hover / focus / 点击固定读数、键盘、拖动缩放、Reset、全屏、
  标签方案、Fault / 换机叠加、二进制导出、逆变器分组小图和 Battery Cell chart
  已接入。旧占位文案及
  `All / Default / Battery / Frequency` 假切换删除。
- Cell chart 读取 `POST /tsd/bat/cell`，请求
  `{startTime,endTime,bmuSns}`，每个模块最多 3 个；按 24 节电芯、
  模块电压 / 均衡和簇 SOC 归一化。`POST /tsd/bat/cell/balance` 使用相同
  body 读取 Balance status，响应映射为 0/1 状态序列与区间 metadata。
- Cell chart 导出使用 `POST /tsd/download` 的
  `{downloadType:"BATTERY_MODULE",startTime,endTime,bmuSns}`；普通 Battery
  选中簇时附 `bcuSn`。
- 边界：标签写入、导出成功和异常态以 route mock 验收；未接无线实时推送、正式
  权限或生产 API。Energy trend 内的 Cell / Module balance 细粒度能力仍暂缓；
  独立任务中心按各自页面 README 接入。详见
  [ENERGY-TREND.md](./ENERGY-TREND.md)。
- 验证：`npm run verify:energy-trend-api` 使用真实测试环境只读查询，校验趋势、
  Cell chart、标签、Fault、换机和导出路由；标签写入与二进制导出使用 mock；
  `verify-plant-detail-overview.cjs` 校验全屏、导出、标签 CRUD、Fault 轨道、
  分图、点击固定读数和响应式；`verify-api-client.cjs` 校验 blob 文件名与内容。
- 是否涉及写操作：标签写入 interface 已接入，但真实共享数据未被修改；自动化
  通过 mock 验证。
- 是否发布：否

### 阶段：API-06C Devices 管理与固件读取

- 日期：2026-11-26
- 代码范围：Devices 页面、Plants repository、测试 API 白名单与浏览器 / repository
  回归。
- 使用环境：test
- 读取接口：`GET /plant/product/sn/{sn}`、`GET /upgPackage/latest/{modelId}`。
- 已接入写入接口：`PUT /plant/subSys/bindPlant`、`PUT /plant/subSys/name`、
  `PUT /plant/subSys/unbindPlant/{subSysId}`、`POST /plant/product/replace/precheck`、
  `POST /plant/product/replace`、`PUT /plant/subSys/upgrade`、
  `PUT /plant/subSys/sort`、`PUT /v2/plant/focus`。
- 流程：Add 先校验 SN、Check code 和默认设备名，再绑定；Rename 保存真实名称；
  Replace 先轮询兼容性 precheck 再提交；Unbind 使用确认弹窗；固件按钮读取最新包，
  由用户明确确认后才请求升级。详情页收藏使用真实 focus 接口。Add 校验成功后自动
  带入默认设备名并显示 Check code；校验失败信息放在 SN 字段下方，并让输入框
  进入共享红色 invalid 状态。Inverter settings 入口打开现有共享本地设置页面，
  不扩展为配置写入。产品拖动排序提交全电站 `{subSysId, sorted}` 数组，成功后
  重新读取设备列表；Overview 与 Devices 都消费同一顺序。
- 验证：浏览器专项覆盖 Add、Firmware、Rename、Replace、Unbind 弹窗和只读接口；
  route mock 校验排序方法、完整产品集合与连续索引；repository mock 校验其余
  write payload。为避免破坏共享测试设备，自动化不执行 bind / sort / rename /
  replace / unbind / upgrade / focus 写请求。
- 是否涉及写操作：代码已接入，自动化通过 mock 校验 payload
- 是否发布：否

### 阶段：API-06D Site details 基础资料编辑

- 日期：2026-11-26
- 代码范围：Site details v2、Plants repository、测试代理白名单与详情专项。
- 使用环境：test
- 读取接口：`GET /countryMap/list`、`GET /dictionary/timezone`、
  `GET /dictionary/CURRENCY`、`GET /countryMap/area/{countryCode}`、
  `GET /company/tree`、`GET /user/v2/list`。
- 已接入写入接口：`PUT /v2/plant`。
- 流程：live 测试详情显示 `Edit`，使用现有整页编辑态；保存时提交电站名称、国家码、
  地址、时区、电价区域、币种、电价、容量、安装商 / 联系人关联和报警邮件设置。
- 国家显示：地址末段的实际国家优先于可能不一致的 `regionName`；当前测试站地址为
  China，因此显示 `China` 并提交 `region: "CN"`。编辑选项来自测试环境国家列表。
- 选择交互：国家、时区、电价区域、货币、安装商和联系人全部使用共享
  `searchable` combobox，可直接键入过滤；国家切换后刷新区域和公司联系人。
- 边界：Owner、Visitor 的新增/解绑与图片列表/新增/删除已接测试接口；权限、
  访客编辑/密码和业主权限编辑尚未接入。
- 低层模块：Owner 已接入 `/owner/bind`、`/owner/unbind`；Visitor 已接入
  `/visitor/plant/bind`、`/visitor/plant/unbind`；Plant picture 已接入
  `GET /oss/token`、本地同源 `/dev/plant-picture-upload` OSS V4 代理、
  `/plant/pic` 与 `/plant/pic/{picId}`。
  Add picture 直接选择 JPEG / PNG 多文件，单文件严格小于 10MB；上传结果以
  一批 `picUrls` 提交。`stub` 模式只生成当前会话对象 URL，不调用远端。
- OSS endpoint 仍使用 `oss-cn-shanghai`，V4 签名的 credential scope 必须使用
  标准区域 `cn-shanghai`。浏览器直连 OSS 会因本地 origin 的 CORS 失败，本地
  测试统一走同源代理；代理返回成功对象 URL 后才允许调用 `/plant/pic`。
- 验证：`verify-site-picture-gallery` 覆盖直接文件选择、类型/大小校验、条件滚动槽位、
  卡片底部无白带、固定预览按钮、双层交叉淡入和中性玻璃危险删除；
  `verify-api-client` 覆盖 `/oss/token` 代理、OSS V4 签名、同源上传代理和对象 URL；
  `verify-site-details-v2` 继续覆盖 stub 编辑视觉与本地保存。
  已用项目内测试图片实际上传一次并删除诊断对象，确认 STS、签名、对象 ACL 和最终
  URL 可用。
  `verify-plant-detail-api` 当前仍先在既有的 “Add owner uses the semantic account
  icon” 断言失败，尚未执行到图片新增分支。
- 是否涉及写操作：代码已接入；自动回归使用 mock 拦截，不修改共享测试电站。
- 是否发布：否

### 阶段：API-07A Service Ticket 列表、详情、回复与写操作接入

- 日期：2026-11-27
- 代码范围：operations adapter、Plants repository、Service Ticket 页面、
  测试代理白名单、API data-source 专项与新增浏览器专项。
- 使用环境：test
- 线上参考：`src/views/ticket_v4/Ticket.vue`、
  `src/views/ticket_v4/detail/Detail.vue`、
  `src/api/wattspace/serviceTicket.ts`。
- 读取接口：`POST /workOrder/list`、`GET /workOrder/{workOrderId}`、
  `GET /workOrder/reply/list/{workOrderId}`、`GET /workOrder/count` 与
  `GET /user/current`；新建工单还读取
  `GET /v2/plant/list/currentUser/page`、`GET /user/list`、
  `GET /company/list` 与 `GET /permit/list/{userId}`。
- 列表：状态映射为 `status 0 / 1 / 未传`，范围映射为
  `mentionedMe / createdByMe`，搜索使用 `keyword`；真实返回 58 条工单时按
  `updateTime` 降序进入现有等高卡片网格。
- 详情：关联电站、正文、图片 / 文件附件、作者、创建 / 最后活动时间均来自
  服务端；回复按 `subReplyList` 递归读取后压平到现有“一层讨论卡 + 楼内回复”
  展示结构，数量使用服务端 `replyCount`。
- 状态：首次请求使用卡片骨架，详情使用正文骨架；失败时在列表或详情正文区提供
  Retry，不显示虚构空态。live 模式头像直接显示服务端头像 URL，缺失时回退缩写。
- 写入接口：`POST /workOrder`、`PUT /workOrder`、`DELETE /workOrder/{id}`、
  `PUT /workOrder/status`、`POST /workOrder/reply`、`PUT /workOrder/reply` 与
  `DELETE /workOrder/reply/{id}`。
- 写流程：New ticket 使用真实可访问电站；`@` 用户与 `#` 公司分别读取线上接口；
  图片和附件先经 `/oss/token` 上传再写入 `associationList`。工单编辑保留原电站并
  提交类型 0/2/3/5/6 association；回复本身只提交 2/3/5/6，不重复电站关联。
  回复支持顶层评论、回复顶层评论和回复楼内回复；
  `replyParentId` 固定顶层评论 ID，`replyUserId` 为实际被回复人。编辑/删除回复、
  关闭/重开和删除工单均在成功后重新读取详情或列表。
- 权限：`/permit/list/{userId}` 的真实权限控制 New ticket、编辑/删除工单、评论、
  回复、编辑/删除回复和状态操作；live 模式不再只靠本地作者字段猜测权限。
- 验证：`npm run test:api-data` 覆盖 DTO、树形回复、请求参数与 endpoint；
  `npm run verify:service-ticket-api` 从测试环境真实读取列表、详情和回复，并验证
  Closed 筛选、真实电站/@用户/#公司选项且不提交写请求；
  `npm run verify:service-ticket-writes` 使用路由 mock 覆盖全部写 endpoint、payload、
  写后刷新和成功返回，不修改共享测试数据。
- 是否涉及写操作：代码已接入测试接口；自动化使用 mock，未提交真实测试工单。
- 是否发布：否

### 阶段：API-08A 通知中心

- 日期：2026-11-27
- 代码范围：`services/adapters/notifications.js`、
  `services/repositories/notifications.js`、`components/notifications-popover.js`、
  测试代理白名单、Home API 专项与新增通知专项。
- 使用环境：test / stub
- 线上参考：`src/layouts/default/header/components/notify/Notify.vue`、
  `src/views/notification/Notification.vue`、
  `src/api/wattspace/serviceTicket.ts`。
- 接口：`GET /plant/messageCenter/unread`、
  `POST /plant/messageCenter/page`、`PUT /plant/messageCenter/read`。
- DTO：`id / messageTitle / messageContent / relationType / readStatus /
  relationId / workOrderId / plantId / plantName / deviceName /
  workOrderReplyCreator* / createTime`。RelationType 固定为
  `0 Mentioned / 1 Reply ticket / 2 Reply comment / 3 Update success /
  4 Update failure / 5 Publish ticket`。
- 实现：铃铛显示真实未读角标；浮窗支持 All / Service ticket /
  Firmware update、Mark all as read、单条已读、空态、错误与 Retry；
  工单通知进入 Service Ticket 详情，升级通知进入 Plants Devices。
- 验证：真实测试环境只读确认 21 条通知、未读 0；`verify-home-api`
  验证未读数与列表请求，`verify-notifications.cjs` 使用 stub 覆盖角标、
  筛选、全部已读与浮层开关，不修改共享测试通知。
- 是否涉及写操作：代码已接入 `PUT /read`；自动化没有提交真实已读写操作。
- 是否发布：否

### 阶段：API-02A 登录、找回密码与注册认证

- 日期：2026-11-26 / 2026-11-27 收口
- 代码范围：`pages/auth/`、`services/repositories/auth.js`、认证测试代理白名单、
  `tests/verify-auth.cjs`、`docs/API-CONTRACT-observations.md`。
- 使用环境：test / mock
- 调用的只读接口：真实无 Token 验证 `GET /countryMap/list` 和
  `GET /company/queryByCode/951236`；分别返回 `0000`、238 项国家和测试公司记录。
- 接入的认证接口：`POST /login`、
  `POST /user/password/reset/sendVerifyCode`、`PUT /user/password/reset`、
  `POST /user/end/register`、`POST /company/register`。
- 验证命令与结果：认证专项使用 mock API 验证登录 token、公开请求不自动 bootstrap、
  公司查询、验证码、重置、个人注册和组织注册的完整 payload、错误提示、法律弹层、
  Country 直接输入搜索、公司 ID 满六位自动查询、固定布局与 420px 响应式。
- 规则：新密码至少 6 位且同时包含大小写字母和数字；公司 ID 为 6 位数字；
  `sex` 使用 `Mr.=1 / Ms.=2 / Mx.=0`。公司 ID 满六位只自动查询一次，成功后
  直接进入下一步，失败只留一处内联错误并允许手动重试。登录只保存 Token，
  不保存密码。
- 交互收口：Country 使用共享 `searchable` combobox，触发框本身可输入；默认
  淡色 placeholder，focus 后消失；浮层与触发框同宽左对齐，不再包含第二个搜索
  框。法律弹窗 Agree 同步勾选、Disagree 清除勾选。
- 自动化不执行真实注册、验证码邮件或密码重置；扫码登录不属于当前产品范围。
- 待确认：`GET /countryMap/list` 样例的 `longitude / latitude` 轴向需要用后端契约复核；在确认前不得在前端自行交换字段。认证登录不会自动把整站业务数据源从 `stub` 切到 `test`。
- 是否涉及写操作：代码已接入测试接口；自动化未调用真实写操作
- 是否发布：否

### 阶段：API-08B Cell balance 任务中心

- 日期：2026-11-27
- 代码范围：`services/adapters/cell-balance.js`、
  `services/repositories/cell-balance.js`、`pages/cell-balance/`、
  测试代理白名单与 `tests/verify-cell-balance.cjs`。
- 使用环境：test / stub / mock
- 线上参考：`src/views/device/Balance.vue`、
  `src/views/device/components/BalanceDetail.vue`、
  `src/api/wattspace/devices.ts`。
- 只读接口：`POST /balance/task/page`、`GET /balance/task/detail/{taskId}`；
  权限继续使用 `GET /user/current`、`GET /permit/list/{userId}`。
- 已接入状态操作：`PUT /balance/task`，payload
  `{taskId,opTargetStatus:"PAUSE"|"RESTART"|"CANCEL"}`。
- `2026-12-03` 补齐 Battery 设备行的任务创建入口：只读配置使用
  `GET /balance/task/multi/cell/info/{subSysId}`，提交使用
  `POST /balance/task/multi`，每个有选中电芯的簇发送
  `{bcuSn,nestedBalanceList,targetCount}`。入口按 `Cell_balance_read +
  isBalanceBtnDisplay` 显示，提交按 `Cell_balance_set` 控制。
- 验证：真实测试环境只读确认 ongoing / finished、单簇 / 多簇详情与权限；
  `npm run verify:cell-balance` 使用浏览器 mock 覆盖列表、详情、Pause、
  End 确认、写后刷新、只读权限、错误 Retry、payload、创建接口契约和 420px
  布局；`verify-plant-devices` 覆盖设备行入口、多簇电芯选择与 stub 创建流程。
- 当前未向真实测试设备提交创建或状态写操作；创建只经 stub / repository / route
  mock 验证，不能据此宣称生产写入已验收。
- 是否涉及写操作：代码已接入测试接口；自动化只使用 mock
- 是否发布：否

### 阶段：API-08D Module balance 任务中心

- 日期：2026-12-03
- 代码范围：`services/adapters/module-balance.js`、
  `services/repositories/module-balance.js`、`pages/module-balance/`、
  `pages/plants/devices.js`、
  测试代理白名单与 `tests/verify-module-balance.cjs`。
- 使用环境：stub / test route mock
- 线上参考：`src/views/device/ModuleBalance.vue`、
  `src/views/device/components/ModuleBalanceDetail.vue`、
  `src/api/wattspace/devices.ts`。
- 只读接口：`POST /ops/autoBalancePlan/list`、
  `GET /ops/autoBalancePlan/detail/{planId}`；权限读取
  `Module_balance_read / Module_balance_set`。
- Battery 创建读取：`GET /ops/autoBalancePlan/module/info/{sn}`。
- 已接入写操作：`GET /ops/autoBalancePlan/stop/{planId}`、
  `POST /ops/autoBalancePlan/multi/manual`。
- 验证：`npm run verify:module-balance` 覆盖 stub 列表 / 详情、End 确认、写后刷新、
  只读权限、503 Retry、502 样例降级、Reconnect 恢复、串行 End、请求 payload、
  深浅主题和 420px 布局。
- 创建入口位于 Plants → Devices 的 Battery 卡；弹窗按簇读取模块，单簇最多选择
  两个 BMU，默认均衡 `1` 小时。提交成功后保留 Devices 标签并打开 Module
  balance task center，携带 Battery `productSn` 过滤任务。
- 页面准入读取 `view/battery_module_balance_page`；权限校验失败时不请求任务列表。
  BMU 当前 `isBalance` 状态、提交锁定、Ongoing / 详情静默刷新和任务电站时区均已
  纳入页面状态。
- 本轮没有向真实测试设备停止或创建任务，也没有重新采样真实响应 DTO；写请求
  仅通过浏览器 route mock 验证。`stop / multi/manual` 的 `null / false` 响应按失败
  处理。
- 是否涉及写操作：代码已接入测试接口；自动化只使用 mock
- 是否发布：否

### 阶段：API-08C 账户资料与安全

- 日期：2026-11-27
- 代码范围：`services/repositories/auth.js`、`components/account-menu.js`、
  `components/account-dialogs.js`、`pages/home/index.js`、测试代理白名单与
  `tests/verify-account-menu.cjs`。
- 使用环境：test / stub / mock
- 线上参考：`src/layouts/default/header/components/user-dropdown/UserDropdown.vue`、
  `Profile.vue`、`PasswordModal.vue` 和对应 user API。
- 读取接口：`GET /user/current`。stable DTO 至少使用
  `name / email / avatar / position / mobile / sex / userId / companyId`；
  `roleNameList` 不得作为职称。
- 资料写接口：`PUT /user/current`，保存后重新读取当前用户。payload 由页面草稿与
  身份上下文组成：`avatar / sex / name / position / email / mobile / userId / companyId`。
- 头像上传：先 `GET /oss/token`；本地预览经同源 `POST /dev/avatar-upload`
  完成 OSS V4 `public-read` 上传，成功后才把对象 URL 写入资料草稿。生产环境不得
  复用本地开发代理。
- 密码写接口：`PUT /user/password`，payload
  `{oldPassword,newPassword}`；确认密码只用于前端校验。密码规则为至少 6 位且
  同时包含大小写字母和数字，成功后清会话并要求重新登录。
- 退出接口：`GET /logout`。只有危险确认中的确认按钮可触发；Cancel、Escape、
  遮罩或程序关闭均保留会话。
- 验证：`verify-account-menu.cjs` 覆盖身份字段映射、头像互斥分支、272px 左对齐
  浮层、48px 身份头像、无角色行、四个菜单项与图标、资料 / 密码弹窗、Title Select、
  mock 头像上传、Logout 取消与确认分支。自动化没有向共享测试账号提交资料、
  密码或真实头像写操作。
- 是否涉及写操作：代码已接入测试接口；自动化只使用 mock
- 是否发布：否
