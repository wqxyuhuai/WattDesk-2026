# 线上版对照与接口核查

更新：2026-11-27。

## 1. 适用条件

用户提出以下任一要求时，必须执行本流程：

- “按线上版优化 / 对齐线上 / 参考官网版本”
- 补充线上已有功能、交互、校验、弹窗、排序、筛选、权限或异常态
- 页面需要接入业务接口，但请求格式、DTO、刷新逻辑或错误处理未完全确认
- 当前实现与线上行为不一致，需要判断是缺陷、版本差异还是产品决策

目标不是只写分析报告，而是：

1. 找到对应的线上页面、组件、接口和数据结构。
2. 明确本地还缺什么、错什么、与线上哪里不一致。
3. 把可确认的问题直接修复。
4. 只有凭据、产品决策、正式环境授权或后端契约确实无法确认时才停下来提问。

## 2. 唯一参考源

本地线上版只读代码：

```text
E:\OneDrive\Design files sync\AI\Proj. WattDesk\Source online\desk-v4
```

边界：

- 只能读取，不在其中修改、提交、推送或部署。
- 不得访问、修改或调用正式环境接口，除非用户明确执行 API-10 并指定正式环境操作。
- 默认使用自有站点、测试 API 和本地 mock。
- 线上源码、当前测试环境真实响应和已保存 fixture 冲突时，先以实际测试响应确认 DTO，再回看源码分支与版本差异。

## 3. 定位顺序

### 3.1 页面与路由

从页面名称、菜单名、按钮文案、路由或 URL 开始搜索：

```powershell
rg -n "<页面名|菜单名|按钮文案|route path>" "E:\OneDrive\Design files sync\AI\Proj. WattDesk\Source online\desk-v4\src\router" "E:\OneDrive\Design files sync\AI\Proj. WattDesk\Source online\desk-v4\src\views"
```

重点目录：

| 内容 | 路径 |
|---|---|
| 页面和业务组件 | `src/views/` |
| 路由与菜单元信息 | `src/router/routes/` |
| 多语言真实文案 | `src/locales/langs/en/`、`src/locales/langs/zh-CN/` |
| 全局状态与业务上下文 | `src/store/modules/` |
| 表单校验与工具函数 | `src/utils/` |
| 图标、插画和产品图 | `src/assets/` |

必须确认页面入口、路由参数、主组件、弹窗/菜单/表格/筛选器子组件、真实文案、跳转关闭返回和操作后的刷新方式。

### 3.2 接口定义

先在页面组件中搜索 API 函数名，再到 API 层追 endpoint：

```powershell
rg -n "<apiFunction|interfaceName|fieldName>" "E:\OneDrive\Design files sync\AI\Proj. WattDesk\Source online\desk-v4\src"
```

重点目录：

| 内容 | 路径 |
|---|---|
| WattSpace 业务 API | `src/api/wattspace/` |
| 系统、用户、字典、国家 API | `src/api/wattspace/system.ts` |
| 请求/响应模型 | `src/api/wattspace/model/` |
| HTTP 封装 | `src/utils/http/axios/` |

每个接口至少核对：

- endpoint 常量和完整 URL
- HTTP method
- query / path / JSON body 的真实位置
- 请求字段名、类型、枚举、可选性和默认值
- 响应 envelope、业务 code、成功态和错误文案
- 列表、详情和写入后的刷新时机
- 权限限制与按钮可见性
- Token、租户、公司和电站上下文
- 写操作是否有确认弹窗、成功弹窗和失败恢复

### 3.3 测试响应校准

静态源码不足时，使用已保存 fixture 或测试环境只读响应确认：

- `output/api-capture/test/`
- `docs/API-CONTRACT-observations.md`
- `scripts/capture-api-fixtures.cjs`
- 必要的只读或明确无效输入测试查询

禁止为了确认字段随机创建、删除、解绑、升级、重启或修改共享测试数据，禁止用生产接口做对齐验证，禁止根据字段名猜测枚举或业务含义。

## 4. 本地映射

| 线上概念 | 本地落点 |
|---|---|
| 页面/组件 | `design-preview/src/pages/` |
| 共享 UI | `design-preview/src/components/` |
| Token 和基础样式 | `design-preview/src/foundations/` |
| API 传输 | `design-preview/src/services/api-client.js` |
| DTO 映射 | `design-preview/src/services/adapters/` |
| 用例与刷新边界 | `design-preview/src/services/repositories/` |
| 本地测试代理白名单 | `design-preview/server.js` |
| 数据源开关 | `WATTDESK_DATA_SOURCE=stub|test` |

页面不能直接依赖线上接口原始字段。原始响应先在 adapter 中映射成稳定 DTO，再由 repository 提供给页面。新增接口必须同时检查测试代理白名单、错误处理、Token 刷新、loading、empty、error 和写后刷新。

## 5. 功能对照清单

| 类别 | 必须检查 |
|---|---|
| 数据 | 默认值、空值、分页、排序、筛选、汇总、缓存与刷新 |
| 操作 | 新增、编辑、删除、解绑、重置、保存、取消、重试 |
| 校验 | 必填、格式、范围、重复值、后端字段错误位置 |
| 异步态 | loading、disabled、防重复提交、超时、错误恢复 |
| 反馈 | toast、字段内错误、成功弹窗、确认弹窗、关闭后刷新 |
| 权限 | 操作是否可见、禁用或只读，以及服务端拒绝态 |
| 导航 | 返回、取消、关闭、深链接和刷新后的状态 |
| 视觉 | 图标、层级、尺寸、弹窗结构、响应式、深浅主题 |
| 可访问性 | label、role、键盘、focus、Escape |

“只显示 toast”“提交后无变化”“列表不刷新”“错误出现在弹窗外”都必须视为待核查缺口。

## 6. 必须返回的审查结果

在实现前或实现过程中，向用户返回简明对照结果：

```markdown
### 线上对照

- 线上页面：`src/views/...`
- 线上组件：`src/views/.../*.vue`
- 接口：`METHOD /path`
- 本地页面：`design-preview/src/pages/...`
- 本地数据层：`adapters/...`、`repositories/...`

### 缺口与处理

| 模块 | 当前问题 | 线上行为/接口 | 处理 |
|---|---|---|---|
| Add owner | 提交后列表不刷新 | PUT /owner/bind 后重新读取 owner list | 已修复 |

### 仍需确认

- 仅列出无法从源码、fixture 或测试响应确认的事项。
```

不要只说“已按线上优化”，必须指出参考入口；不要只列问题不修；不要隐瞒版本差异或未决接口。测试环境写操作使用 mock 时，必须说明哪些经过 mock 验证、哪些经过真实只读接口验证。

## 7. 完成条件

1. 已定位线上页面、组件和 API 函数。
2. 已核对 endpoint、method、payload、response 和错误态。
3. 已列出本地与线上的功能/接口缺口。
4. 可确认的缺口已实现。
5. adapter、repository、页面状态和测试已同步。
6. 未连接、未授权或无法确认的能力保持明确边界。
7. 运行 `npm run check`、相关专项、构建和必要的真实浏览器检查。
8. 更新 `docs/PROJECT-STATUS.md`、相关页面规格和用户要求记录。
