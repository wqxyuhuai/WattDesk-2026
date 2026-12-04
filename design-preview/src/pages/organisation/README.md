# Wattsonic Technology / Your teams

## 入口与范围

- 规范 URL：`/organisation`、`/teams`
- 线上参考：`Source online/desk-v4/src/views/organization/Organization.vue`
- `/organisation`：展示当前登录公司自身，不显示公司树
- `/teams`：展示下级公司列表，点击公司后才显示详情
- 两者都包含公司概览、Team management、Visitor management 与 Plant info 同款地图
- 默认只接测试环境。公司编辑、成员编辑 / 权限维护 / 密码重置 / 启停状态已接
  测试接口；访客写入、生产 API 与正式权限尚未接入

## 数据契约

| 内容 | 接口 |
|---|---|
| 权限 | `GET /user/current`、`GET /permit/list/{userId}` |
| 当前公司 | `GET /company/current`、`GET /company/v2?companyId=` |
| 公司树 | `GET /company/tree` |
| 公司概览 | `GET /company/v2?companyId=` |
| 团队成员 | `GET /user/v2/list?companyId=` |
| 公司访客 | `POST /visitor/company/list/{companyId}` |
| 成员权限 | `GET /user/permitGroup/relation/{userId}`、`PUT /user/permitGroup/relation` |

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
- 公司六项信息使用两个纵向字段列：左列为
  `Total plants / End users / Country`，右列为
  `Superior company / Website / Created`。左列按内容宽度收紧，两列只保留
  `36px` 间距，不再用等宽半列制造中间空白。Hero 右上按 `Edit_company_info`
  显示共享玻璃 `Edit`，保存 `PUT /company`。Superior company 存在 `parentId`
  时可进入对应公司详情；`/teams?companyId=` 支持直接恢复该详情。
- Company ID、Website、完整地址、成员 / 访客邮箱和电话均为点击复制控件；
  默认无下划线，hover / focus 才显示复制提示与文字下划线。
- 公司选择后并行读取公司、成员与访客。单个辅助列表失败只在该卡显示 Retry，
  不覆盖已经成功返回的公司详情与地图。
- Team / Visitor 卡使用整行折叠按钮、右端箭头和副标题总数；卡头线通开，成员行
  分割线从内容左缘开始并只向右通到卡边；折叠后底内距和标题底边线归零，成员行
  hover 灰底左右通开，展开 / 收起使用共享生长动画。成员行 Options 按权限提供
  资料编辑、Manage access、密码重置与启停。
- 折叠动画方向由共享 disclosure 的 `is-collapsing / is-expanding` 状态驱动：
  收起期间保持卡头下方直角与分割线，内容完全消失后才切成圆角；展开期间保持
  圆角，内容完全展开后才恢复直角。底部留白放在动画内容节点内，不提前跳到最终态。
- 公司和账户编辑使用共享 640px 设备弹窗表单及公司 / 用户语义标题图标。
- Manage access 复用电站 Owner 权限弹窗；密码重置使用 28px confirm 图标，成功后
  打开账户凭据弹窗并提供 Copy all。
- 长成员列表滚动使用共享条样式但关闭弹性位移；人员行不使用
  `content-visibility`，Options Glass Surface 按视口懒挂载，避免滚动时行高漂移、
  空白和按钮残影。
- 桌面左侧公司树保持 sticky，右侧详情独立延伸；`1090px` 以下改为上下布局，
  `760px` 以下成员与访客行切换为两列堆叠，`520px` 下保持完整标题、地址与地图。
- 访客拥有 plant 列表时可打开共享锚定浮层，并通过现有 plant-tab 流程进入对应电站。

## 验证

```powershell
npm run check
npm run verify:organisation
```

专项覆盖默认未选择态、当前公司根节点排除、公司点击、搜索、成员 / 访客数量、地图
与地址、编辑弹窗、折叠、账户菜单、Quick search、访客电站浮层、刷新、深浅主题和
520px 无横向溢出。真实测试环境额外
验证了当前公司下 124 个可见公司节点，以及 M-TEC 子公司的 15 名成员、1 名访客和
地图切换。
