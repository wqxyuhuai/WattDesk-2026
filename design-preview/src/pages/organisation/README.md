# Wattsonic Technology / Your teams

## 入口与范围

- 规范 URL：`/organisation`、`/teams`
- 线上参考：`Source online/desk-v4/src/views/organization/Organization.vue`
- `/organisation`：展示当前登录公司自身，不显示公司树
- `/teams`：展示下级公司列表，点击公司后才显示详情
- 两者都包含公司概览、Team management、Visitor management 与 Plant info 同款地图
- 默认只接测试环境。公司编辑、成员新增 / 编辑 / 权限维护 / 密码重置 / 启停状态，
  以及访客新增 / 编辑 / 重置密码 / 启停 / 删除均已接测试接口；生产 API 与正式权限
  尚未接入。自动化只使用 stub / mock，不执行真实共享账户或访客写操作。

## 数据契约

| 内容 | 接口 |
|---|---|
| 权限 | `GET /user/current`、`GET /permit/list/{userId}` |
| 当前公司 | `GET /company/current`、`GET /company/v2?companyId=` |
| 公司树 | `GET /company/tree` |
| 公司概览 | `GET /company/v2?companyId=` |
| 团队成员 | `GET /user/v2/list?companyId=` |
| 新增成员 | `POST /user` |
| 公司访客 | `POST /visitor/company/list/{companyId}` |
| 新增访客 | `POST /v2/plant/available/list/{companyId}`、`POST /visitor/save` |
| 编辑访客 | `POST /visitor/update` |
| 重置访客密码 | `POST /visitor/password/reset/{userId}` |
| 访客状态 | `PUT /visitor/status/update` |
| 删除访客 | `POST /visitor/delete/{userId}` |
| 成员权限 | `GET /user/permitGroup/relation/{userId}`、`PUT /user/permitGroup/relation` |
| 公司 Logo | `GET /oss/token` 上传至测试 OSS，保存时随 `PUT /company` 的 `avatar` 字段提交 |

页面不直接调用 HTTP。线上响应先经 `services/adapters/organisation.js` 映射，再由
`services/repositories/organisation.js` 提供给页面。权限请求失败时侧栏入口保留，
页面显示 Retry；显式缺少 `view/organization` 时隐藏侧栏入口并显示 Access
restricted。

## 交互与视觉

- `/organisation` 直接读取并展示当前登录公司，不请求 `/company/tree`。
- `/teams` 首次进入只显示公司列表，列表先占满并与 `/organisation` 相同的
  `800px` 页面列，不自动选择公司，也不请求或渲染右侧公司详情。第一次点击公司
  时，列表移动到工作区最左侧并收窄为响应式 `272–320px` 公司索引，右侧出现固定
  `800px` 详情内容列并居中于索引之后的剩余空间；
  之后切换公司只交叉淡变详情页。
  `GET /company/tree` 返回的当前登录公司根节点不显示，列表从其直接下级公司开始。
- 公司树支持选择、折叠、方向键和 Enter / Space；点击公司时同时展开其直接下级，
  选中行使用左右完全半圆的胶囊底。搜索保留命中节点及其祖先，并高亮命中文字。
- 当 `/teams` 为当前路由时，刷新会通过共享侧栏 `revealRoute()` 自动展开 Teams
  分组；未激活任何 Teams 路由时仍保留默认折叠状态。
- 页面固定为上下两部分。上半部是公司与地图组成的无容器 Hero，下半部是连续的
  Team / Visitor 目录；两区都不使用明显卡片底色、外描边、圆角容器或投影。
- 页面内容列固定收窄为 `800px`，比 Site details 更紧凑；公司 Logo 独占上方一行，
  其下依次为公司名称、Company ID 与三行两列的其他信息。桌面顶部内容留白最终为
  `100px`；Edit 按钮与该留白后的公司 Logo 顶部对齐，底部留白为 `80px`。Hero
  与人员目录共用 `12px` 横向内距，Company ID 到信息组的间距为 `40px`。
- 地图直接复用 Plant info 的 `createMapboxStaticMap()`、深浅主题 map bank、
  定位玻璃按钮和地址复制行为。地图从信息区顶缘开始，左、右、底三侧都通过双层
  mask 淡出到工作区背景，不保留矩形边缘或底部分隔线。公司地址不再叠加在地图上，
  而是并入信息组右列第三行；地图只保留定位点，定位点垂直居中于 Company ID，
  地图底图同步下移并轻微放大以匹配新的视觉焦点。
- 公司信息采用两列三行：
  `Total plants / Superior company`、`End users / Website`，最后一行左侧为
  `Created on …`、右侧为完整地址。Country 不再单独显示，由地址本身表达。两列
  仅保留 `24px` 间距，行距 `12px`。公司 Logo 在名称上方，名称与 Company ID
  位于中间层。每项信息使用左侧 `16px` 图标和右侧单行值，图标与文字统一使用
  Secondary 色且图标不额外降透明度；Plants 复用左侧导航的 `asset-6.svg` 几何，
  但以中性遮罩渲染，不保留彩色；User / Company 必须使用不透明 mask 版本，
  不能直接使用原始 SVG 的 `.7` 填充透明度。Hero 右上按 `Edit_company_info` 显示共享
  玻璃 `Edit`，保存
  `PUT /company`。Superior company 存在 `parentId` 时可进入对应公司详情；
  `/teams?companyId=` 支持直接恢复该详情。
- Edit company information 首项提供公司 Logo 编辑：`72px` 圆角矩形预览，无图显示
  公司缩写；不显示 `Company logo` 标签和格式说明，Logo 与上传按钮整体居中纵向
  排列，按钮位于预览下方。支持 JPEG / PNG 上传，完成后立即替换预览并随 Save
  changes 提交。
- 公司名必填且最多 128 字符，Address 必填且最多 300 字符；Website 保持可选、
  最多 200 字符，但输入时必须为合法 HTTP(S) URL 或带域名的地址，其他协议、
  空白和无域名文本会显示行内错误并阻止保存。
- Company ID、Website、完整地址、成员 / 访客邮箱和电话均为点击复制控件；
  默认无下划线，hover / focus 才显示复制提示与文字下划线。
- 公司选择后并行读取公司、成员与访客。单个辅助列表失败只在该卡显示 Retry，
  不覆盖已经成功返回的公司详情与地图。
- 首次打开详情的布局让位和后续公司切换共用 Inverter settings 的
  `--wd-motion-view-switch` 时间轴；切换公司时保留旧详情直到新数据返回，再用
  `animateSettingsPageTransition()` 做 `260ms` 透明度交叉淡变，不重跑整页布局。
  右侧详情恢复与 `/organisation` 一致的 `800px` 固定内容列；Team / Visitor 行
  保持完整桌面列宽，不得把详情压成半栏。选中态关闭外层页面滚动，公司索引与右侧
  详情各自滚动。公司索引和画板高度延伸到工作区底部，索引滚出搜索标题后使用
  与 Inverter settings 左栏相同的 `24px` 顶部透明渐隐；详情滚动条固定在整页最右侧，
  详情滚动视口左右额外预留 `24px` 阴影槽位，搜索框和控件阴影不得被索引或内容
  边缘裁切。公司列表末尾不保留额外底部内距，滚动区域直接贴到工作区底边。
- 首次加载不使用通用 `status / text` 骨架。详情使用 `organisation` profile，
  与真实页面共享 Logo、标题 / Company ID、六项元数据、目录标题和成员行的坐标；
  公司树使用 `organisation-tree` profile，按真实 34px 行高绘制公司标记与名称。
- Team / Visitor 是同一目录下的连续 section，折叠箭头紧接标题右侧，副标题显示
  总数；section 之间不画分隔线，改用 `24px` 留白，成员行同样不画分割线，标题与行
  hover 面同宽同内距，不使用卡片背景。折叠后底内距归零，展开 / 收起使用共享生长
  动画，箭头通过共享 disclosure glyph 平滑旋转；向下状态使用 `1px` 基准，右向
  状态再额外上移 `1px`。人员表头整行不渲染；身份区为 32px 头像加带性别的
  `Mr. / Mrs. / Mx.` 全名，ADMIN 与姓名同线，职位在姓名下方且使用统一左缘，
  空职位隐藏。Active / Disabled 状态和成员 / 访客创建时间均不作为列表列渲染；
  Team 联系方式使用下文的固定列契约，无电话时直接隐藏，不显示 `--`。
  成员行 Options 默认只有图标，
  行 hover / focus 时才出现共享玻璃圆钮。自己的菜单只提供 Edit profile 与
  Modify password；Modify password 复用左下角账户中心的同一弹窗。其他成员才按权限
  提供账户编辑、Manage access、密码重置与启停；成员删除菜单按线上保持隐藏。
- Edit profile 保存成功后，Account Center 返回的最新姓名、性别、职位、手机和头像
  必须同步到当前页与 Your teams 的成员数组并立即重绘对应行，不允许等待手动刷新。
- 超长姓名必须在身份列内单行省略，不能压住邮箱或后续列；hover 时通过共享 Glass
  浮层展示完整姓名。浮层宽度按文本自适应并限制最大宽度，字体、字号、字重、行高和
  字距必须直接继承被 hover 的姓名，不能使用独立的 Footnote 样式。
- Team / Visitor 桌面网格统一为 `8px` 列间距；姓名列固定 `210px`，状态列和创建
  时间列都移除。Team 按下方固定邮箱 / 电话列执行，Visitor 保留自身布局；被空间
  限制截断的邮箱或电话 hover 时仍显示完整原值。Plant access 数量使用
  `64px` 列并强制单行，不能把数字与 `plants` 拆成两行。
- Team 联系方式内容区左侧使用 `52px` 内留白，与姓名列的 `8px` 网格间距共同形成
  `60px` 列起点间隔；Team 邮箱列固定 `190px`，文本保持统一左缘并右移 `16px`。
  Visitor 继续保持自身布局。电话使用固定 `112px` 子列并从列首左对齐，确保所有有电话的行起点一致。
- Team 邮箱与电话列间距为 `58px`，形成约 `75px` 的文本视觉间隔；无电话时邮箱仍保留
  `190px` 区域并对超长内容省略。两种联系方式共用相同的
  默认字体、字号、字重、行高、字距与颜色；hover / focus 只高亮当前触发的邮箱或
  电话，不得带动另一个复制控件同时变深。
- Own company 的详情滚动只由页面外层滚动宿主承担；内层详情容器不得创建纵向滚动或
  使用 `overscroll-behavior:contain`，鼠标位于成员行时滚轮必须继续滚动页面。
- Team / Visitor 按稳定优先级排序：ADMIN、本人、可用账号、不可用账号；同一优先级
  保持接口原顺序。
- 折叠动画方向由共享 disclosure 的 `is-collapsing / is-expanding` 状态驱动；
  目录标题自身只有 hover 圆角面，不形成持久卡片壳。底部留白放在动画内容节点内，
  不提前跳到最终态。向下状态使用 `1px` 光学位置，右向状态净位置为 `0px`。
  浅色主题下，section 副标题与成员职称使用 `Labels/Secondary`，不能继续使用
  对比度不足的 Tertiary。
- 公司和账户编辑使用共享 640px 设备弹窗表单及公司 / 用户语义标题图标。
- 公司 Logo 编辑区不显示 `Company logo` 标签或格式说明，仅保留居中预览和下方
  上传按钮。成员 / 访客的 Gender 选择器和表单必须保留可见 overflow，不能裁切
  选择器阴影。
- Manage access 权限列表的左侧图标使用 `currentColor` 遮罩，颜色和透明度必须与
  同行文字完全一致。
- 有 `Add_company_account` 权限且满足线上角色条件时，Team 标题右侧显示 `+`
  新增成员入口，并与行内 Options 共用同一垂直中心线。弹窗提交 `POST /user`，
  成功后重新读取成员列表并打开可复制的账户凭据弹窗。Gender / Name / Email 为必填，
  标签带星号；Gender 使用紧贴内容宽度的紧凑列，不能保留右侧空白。测试代理显式白名单
  `POST /user`，不能把链路通断误报为业务错误。
- `Add_visitor` 权限满足时，Visitor 标题右侧显示同轴 `+`。弹窗包含 Gender / Name /
  Email / Mobile 和 Plant access；电站选项从 `POST /v2/plant/available/list/{companyId}`
  读取并支持搜索多选。选项使用共享视觉语义的 18px 圆形勾选按钮，不渲染原生方形
  checkbox；列表视口固定为 `210px`，Loading / 空态 / 错误与 Retry 在视口内绝对定位，
  异步返回前后不得改变弹窗高度或产生跳卡。提交 `POST /visitor/save`，成功后刷新
  访客并打开可复制的 `Visitor created` 凭据弹窗。测试代理显式允许这两个接口。
- 每个 Visitor 行按 `Edit_visitor / Reset_visitor_password /
  Control_visitor_account / Delete_visitor` 显示同一个 Options 入口，分别提供编辑、
  重置密码、禁用或恢复、删除；仅菜单打开时挂载共享 Glass Surface。
- Visitor 的 Plant access 无权限时显示 `--`。有电站时直接 hover / 键盘 focus
  打开共享锚定浮层，不要求点击；浮层不显示 `Plant access` 标题，只显示电站列表，
  鼠标移入浮层保持打开，离开后延迟关闭。
- Visitor 列表为空时保留 section 标题和 `0 visitor accounts` 副标题，但不再显示
  `No visitor accounts for this company.` 提示句。
- Team / Visitor 行不显示成员或访客创建时间；公司 Hero 的创建时间不受影响。
- Manage access 复用电站 Owner 权限弹窗；密码重置使用 28px confirm 图标，成功后
  打开账户凭据弹窗并提供 Copy all。
- 长成员列表滚动使用共享条样式但关闭弹性位移；人员行不使用
  `content-visibility`，Options Glass Surface 按视口懒挂载，避免滚动时行高漂移、
  空白和按钮残影。
- 桌面左侧公司树固定贴工作区左缘并在宽屏使用 `clamp(272px, 18vw, 320px)`；
  右侧详情独立滚动；`1359px` 以下改为上下布局，
  `760px` 以下成员与访客行切换为两列堆叠，`520px` 下保持完整标题、地址与地图。
- 访客浮层中的电站项继续通过现有 plant-tab 流程进入对应电站。

## 验证

```powershell
npm run check
npm run verify:organisation
```

专项覆盖默认未选择态、当前公司根节点排除、无卡片 Hero、地图顶缘贴边、公司点击、
搜索、成员 / 访客数量、地图与地址、编辑弹窗、折叠、账户菜单、Quick search、
访客电站浮层、刷新、深浅主题和 520px 无横向溢出。真实测试环境额外
验证了当前公司下 124 个可见公司节点，以及 M-TEC 子公司的 15 名成员、1 名访客和
地图切换。
