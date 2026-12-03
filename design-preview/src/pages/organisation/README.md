# Wattsonic Technology / Your teams

## 入口与范围

- 规范 URL：`/organisation`、`/teams`
- 线上参考：`Source online/desk-v4/src/views/organization/Organization.vue`
- `/organisation`：展示当前登录公司自身，不显示公司树
- `/teams`：展示下级公司列表，点击公司后才显示详情
- 两者都包含公司概览、Team management、Visitor management 与 Plant info 同款地图
- 生产 API、正式权限和公司 / 成员 / 访客写入尚未接入

## 数据契约

| 内容 | 接口 |
|---|---|
| 权限 | `GET /user/current`、`GET /permit/list/{userId}` |
| 当前公司 | `GET /company/current`、`GET /company/v2?companyId=` |
| 公司树 | `GET /company/tree` |
| 公司概览 | `GET /company/v2?companyId=` |
| 团队成员 | `GET /user/v2/list?companyId=` |
| 公司访客 | `POST /visitor/company/list/{companyId}` |

页面不直接调用 HTTP。线上响应先经 `services/adapters/organisation.js` 映射，再由
`services/repositories/organisation.js` 提供给页面。权限请求失败时侧栏入口保留，
页面显示 Retry；显式缺少 `view/organization` 时隐藏侧栏入口并显示 Access
restricted。

## 交互与视觉

- `/organisation` 直接读取并展示当前登录公司，不请求 `/company/tree`。
- `/teams` 首次进入只显示左侧公司列表，不自动选择公司，也不请求或渲染右侧公司详情。
  `GET /company/tree` 返回的当前登录公司根节点不显示，列表从其直接下级公司开始。
- 公司树支持选择、折叠、方向键和 Enter / Space；搜索保留命中节点及其祖先，并
  高亮命中文字。
- 当 `/teams` 为当前路由时，刷新会通过共享侧栏 `revealRoute()` 自动展开 Teams
  分组；未激活任何 Teams 路由时仍保留默认折叠状态。
- 公司概览与地图组成无描边 Hero。地图直接复用 Plant info 的
  `createMapboxStaticMap()`、深浅主题 map bank、定位玻璃按钮和地址复制行为。
- 公司选择后并行读取公司、成员与访客。单个辅助列表失败只在该卡显示 Retry，
  不覆盖已经成功返回的公司详情与地图。
- 桌面左侧公司树保持 sticky，右侧详情独立延伸；`1090px` 以下改为上下布局，
  `760px` 以下成员与访客行切换为两列堆叠，`520px` 下保持完整标题、地址与地图。
- 访客拥有 plant 列表时可打开共享锚定浮层，并通过现有 plant-tab 流程进入对应电站。

## 验证

```powershell
npm run check
npm run verify:organisation
```

专项覆盖默认未选择态、当前公司根节点排除、公司点击、搜索、成员 / 访客数量、地图
与地址、访客电站浮层、刷新、深色 / 浅色主题和 520px 无横向溢出。真实测试环境额外
验证了当前公司下 124 个可见公司节点，以及 M-TEC 子公司的 15 名成员、1 名访客和
地图切换。
