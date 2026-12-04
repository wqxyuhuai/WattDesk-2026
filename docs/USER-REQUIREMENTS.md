# 用户明确要求与修正记录

更新：2026-12-04。保存当前有效要求，避免新对话恢复被否定的旧方案。全站共享参数见 [设计规范](../DESIGN-SYSTEM.md)，Inverter settings 的完整页面契约见 [逆变器设置页面契约](./INVERTER-SETTINGS.md)；后续明确反馈优先，并替换冲突条目。

## 2026-12-04 日终规则归档

- 本节只依据当前可访问对话、当前 worktree、运行代码、专项测试和已落盘文档整理；
  无法访问的并行对话未纳入，也不推断。冲突时本节优先于 `2026-12-03 Your teams`
  接入阶段的历史描述；页面完整执行契约仍以 Organisation README 为准。
- 只有跨任务仍适用的最终约束才进入长期规则。`214 / 226 / 338px` 等中间邮箱宽度、
  `20 / 32px` 等中间联系方式内留白、按组 hover、状态列、创建时间列、Own company
  内层详情滚动和 `1090px` 断点都已撤回；当前有效值固定为联系方式内留白 `52px`、
  邮箱 `190px`、电话 `112px`、列间距 `58px` 和响应式断点 `1359px`。
- `/organisation` 展示当前登录公司自身，不显示公司树；`/teams` 展示下级公司并排除
  当前公司根节点。两页均使用无容器 Hero、Mapbox、Team 和 Visitor 连续目录，不得
  恢复 Coming soon、明显卡片壳或线上旧表格外观。
- `/teams` 默认只显示公司列表，列表占满与 `/organisation` 相同的 `800px` 内容列，
  不自动选择公司、请求详情或渲染右侧内容。首次选择公司后，列表移动到工作区左缘并
  收缩为 `clamp(272px, 18vw, 320px)` 索引；右侧详情固定为 `800px` 内容列，并水平
  居中于索引后的剩余区域。`1359px` 以下切换为上下布局。
- 点击公司同时展开其直接下级；选中行使用左右全圆角。公司索引和详情分别滚动，
  画板、索引和轨道延伸到工作区底部，列表末尾不留空带。索引越过搜索标题后用
  `24px` 顶部透明渐隐；详情滚动条位于整页最右侧。
- 首次进入详情需要完成列表左移收窄和详情入场；后续切换公司保留旧详情直到新数据
  返回，再复用 `animateSettingsPageTransition()` 的 `260ms` 透明度交叉淡变。新旧
  详情必须同层绝对覆盖，晚到旧响应或旧地图不得覆盖当前公司。
- 详情滚动视口左右保留 `24px` 阴影槽位；搜索、字段和控件阴影不得被列表或内容边缘
  裁切。点击事件、键盘选择和 URL `companyId` 必须恢复同一公司和展开状态。
- 公司 Hero 复用 `createMapboxStaticMap()`、深浅 map bank、玻璃定位点和地址复制。
  Logo 独占上方一行；桌面顶/底留白 `100 / 80px`，Hero 与目录共用 `12px` 横向内距，
  Company ID 到信息组 `40px`。信息固定两列三行：
  `Plants / Parent`、`Users / Website`、`Created / Address`，列距 `24px`、行距
  `12px`，单项使用 16px 图标与 Secondary 单行值；Country 不单独显示。
- 公司编辑复用共享 640px 表单和 `.wd-dialog-actions`；名称必填最多 128，地址必填
  最多 300，Website 可选但必须为 HTTP(S) 或带域名地址。Logo 使用 72px 圆角矩形、
  缩写回退和居中上传区，不显示冗余标签；`PUT /company` 保存名称、Website、地址、
  `avatar`，并保留经纬度。
- Team / Visitor 无表头、无成员行分隔线、无持久卡底；section 间使用 `24px` 留白。
  折叠箭头紧接标题，向下状态 `1px` 光学位置、右向净位置 `0`。标题和行 hover 同宽、
  同内距、`10px` 圆角。人员头像 32px / `.5px` 描边，姓名 14/510，Gender、完整姓名、
  ADMIN 同线，职位在下方且空值隐藏。
- 状态列和成员/访客创建时间列均不渲染。超长姓名单行省略，hover/focus 使用内容自适应
  Glass 浮层并继承原姓名排版。Team 联系方式左侧 `52px` 内留白形成约 `60px` 列起点
  间隔，邮箱固定 `190px`、统一右移 `16px`，电话固定 `112px`，列间距 `58px`、视觉
  间隔约 `75px`；无电话时邮箱保持固定视口。两种联系方式默认排版一致，只高亮当前项。
- Visitor 的 Plant access 空值显示 `--`；有电站时 hover/focus 即打开无标题 Glass
  浮层，指针移入浮层继续浏览。Plant access 数量列 `64px` 且不换行。空 Visitor
  section 只保留标题和数量副标题，不显示 `No visitor accounts...` 解释句。
- Team / Visitor 稳定排序为 ADMIN、本人、Active、Disabled。Options 默认只有 18px
  三点图标，行 hover/focus 才挂载 36px Glass。本人仅 Edit profile / Modify password；
  他人按权限提供 Edit account、Manage access、Reset password、Disable/Recover，
  成员删除继续隐藏。Manage access 复用电站 Owner 权限行。
- `Add_company_account` 满足线上角色条件时显示成员新增按钮并提交 `POST /user`。
  `Add_visitor` 满足权限时显示访客新增按钮，通过
  `POST /v2/plant/available/list/{companyId}` 读取电站，提交 `POST /visitor/save`。
  访客编辑、重置密码、状态和删除分别使用 `POST /visitor/update`、
  `POST /visitor/password/reset/{id}`、`PUT /visitor/status/update`、
  `POST /visitor/delete/{id}`。成功后打开可复制的 Account / Email /
  Default password / Login 凭据弹窗。
- 新增成员、新增/编辑访客和个人资料编辑统一使用 `Gender` 标签与
  `Choose gender` 可访问名称，不得显示 `Title`。Visitor Plant access 使用 18px
  圆形勾选，不显示原生 checkbox；视口固定 `210px`，Loading / 空态 / 错误 / Retry
  都在内部覆盖，异步响应不得改变弹窗高度。
- Edit profile 成功后，Account Center 返回的最新姓名、Gender、职位、手机和头像必须
  同步到两个 Organisation 页面已加载的成员数据并立即重绘对应行，不需要刷新。
- Company Hero 的 Created 使用共享 `formatRelativeTime()` 输出
  `Created N ... ago`，绝对时间保留在 `<time title>`；页面不得私写日/月/年换算。
  `formatTimestamp()` 的 7 天绝对时间规则继续服务其他通用时间，不被本页覆盖。
- 公司、成员或访客任一接口失败只在对应区域显示 Retry，不能清空已成功的 Hero、地图
  或另一列表。请求成功后不叠加旧数据；晚到的旧选择必须丢弃。公司树搜索保留命中
  节点及祖先并高亮命中文字，方向键、Enter/Space 和折叠状态保持可访问。
- 长列表禁用 `content-visibility` 高度估算和整页弹性 transform；Own company 只能
  由外层页面滚动，内层详情不得截获滚轮。Options Glass 只在视口附近挂载。
  `/organisation` Quick search 必须打开可聚焦全屏搜索并在 Escape 后完整卸载。
- 当前仍是设计预览，默认只接测试环境。公司、成员、访客和 Logo 写入只在受控测试
  链路或 stub / mock 中验证；生产 API、正式权限及真实共享账户/访客写操作未授权。

## 2026-12-03 Inverter settings 最终锁定

- 独立 `https://inverter.carlwang.cn/settings` 页面必须保留设置窗口右上角共享关闭 X；按钮位置、尺寸、玻璃、hover、按压和焦点反馈与主站设置窗口一致，但点击只保留视觉交互，不关闭当前窗口，也不跳回 Plants / Devices 列表。
- `/settings`、`/setup/20kw`、`/setup/50kw` 是本地样例预览，必须强制使用 bundled stub 数据，不受主站 test 数据源偏好影响；不得等待不存在的 `p25` live 数据而显示空白。
- CT Detection 保留 `Current Mode / Direction check`，删除旧 `L1 / L2 / L3 / Last check` 表。最近成功和最近失败上下显示为内容自适应结果卡，失败支持多个错误标签；历史每页 5 条、最多 50 条，状态与时间使用共享格式。旧结果表、固定等高卡和横排结果卡均不得恢复。
- Battery 不显示重复的 `Battery Protocol`。并联开关来自 live `pcsVo.batParallelSwitch`；关闭并联后，每个 Battery #1 / #2 卡片各自提供 `Battery Enabled`，关闭某一簇后该卡只保留使能行，另一簇和共享 SOC 不受影响。设置页与初始化向导必须同步此规则。

## 2026-12-03 Your teams 接入（历史；最终以 2026-12-04 归档为准）

- `2026-12-04` 新版视觉必须明显区别于上一版卡片式页面：不要明显卡片背景、
  卡片边框、容器圆角或投影。页面固定上下两部分，上部是公司信息，地图作为信息区
  背景并贴顶部，向左、下、右融入页面；下部是连续的 Team / Visitor 信息，内容
  不需要左右通开，使用 Linear 式细线、留白和轻量行级 hover。
- `Wattsonic Technology` 展示当前登录公司自身，不显示公司列表。组织管理列表放在
  左侧 Teams 的 `Your teams` 中。页面参考线上
  `Organization.vue` 的公司层级、公司概览、Team management 与 Visitor management
  功能范围，同时使用 WattDesk 全站页头、字体、语义色、讨论卡、玻璃搜索、滚动和
  响应式体系。
- `Your teams` 首次进入默认只显示左侧公司列表；顶部不展示当前登录公司自身，也不
  自动选中公司或显示右侧详情。点击具体公司后才显示公司 Hero、地图、成员和访客。
- 侧栏中如果当前 tab 位于折叠分组，页面首次加载或刷新后必须自动展开该分组，让
  激活 tab 可见；没有折叠分组内激活 tab 时必须继续遵守分组原有默认折叠规则。
- 公司地图卡必须参考 Plant info 的地图层级：使用同一个 Mapbox Static Images
  组件、深色 `dark-v11` / 浅色 `light-v11`、定位玻璃按钮、主题交叉淡变和地址
  点击复制，不另做一张普通占位卡。
- 内容列固定为 `800px`，不得保留独立的 `1180 / 1080px` 宽度。公司 Logo 独占
  上方一行，名称与 Company ID 在其下；
  信息按 `Plants / Parent`、`Users / Website` 排列，第三行左侧为 `Created`、
  右侧为完整地址；Country 不再单独显示。列距 `24px`、行距 `12px`。
  每项必须采用左侧图标、右侧单行内容的格式，图标 16px，文字使用中性灰层级而
  不是纯黑。Plants 项必须复用左侧栏 Plants 导航的 `asset-6.svg` 几何，但不得
  显示彩色；其他图标也不能退回灰色树形占位图。User / Company 图标必须使用
  不透明 mask，原始 SVG 的 `.7` 填充透明度不得保留。
  Hero 右上恢复公司 Edit 按钮。Superior company 有上级公司时点击进入对应详情，
  并支持 `/teams?companyId=` 直接恢复。
- 顶部地图必须在左、右、底三侧融入页面背景，底色与内容区一致，不保留矩形卡片
  边缘或底部分隔线。地址不叠加在地图上，而是使用与信息组一致的 16px 定位图标、
  13px Secondary 文字和点击复制交互，并与 `Created` 同排。
  桌面顶部内容留白最终为 `100px`、底部为 `80px`；Hero 与人员目录共用 `12px`
  横向内距，Company ID 到信息组为 `40px`。Edit 与 Logo 顶部对齐，定位点与
  Company ID 垂直居中，地图同步调整视觉焦点。
- Company ID、Website、完整地址、邮箱和电话都是点击复制控件；默认不使用常驻
  下划线，hover / focus 时显示复制反馈。
- Team management 总数写在标题下副标题中，例如 `202 people with access`；
  Team / Visitor 的折叠箭头紧接标题右侧，默认更淡，展开 / 收起复用生长动画。
  箭头必须随状态平滑旋转，不能瞬间切换。Team / Visitor 区块之间不画横线，改用
  `24px` 留白；向下状态保持对齐，右向状态相对其上移 `1px`。
  卡头文字与下方成员内容同轴，折叠后不能留下底部空白或底边分割线。人员列标题整行
  不渲染，不使用文字或图标表头；折叠标题和成员行保持同一左右内距。
- 卡片收起时不能先切出圆角再播放内容关闭动画；应保持直角和底边线，直到内容完全
  收起后才变圆角。展开时同样保持圆角到内容完全展开，再恢复直角和底边线。
- 每个成员行右侧必须有 `36px` Options 命中区，并提供本人资料编辑或其他成员的账户
  编辑、Manage access、重置密码、禁用 / 恢复等关联操作。默认只显示 18px 三点
  图标，行 hover / keyboard focus 时才显示共享玻璃按钮。`Add_company_account`
  权限满足线上角色条件时，Team 标题行显示新增按钮；新增按钮与 Options 水平居中对齐。
- 自己的成员 Options 只显示 Edit profile 与 Modify password；Modify password
  必须复用左下角账户中心同一个密码弹窗，不能出现 Manage access、Reset password
  或禁用自己。他人菜单中的 Manage access 左侧图标必须与同行文字同色、同透明度。
  成员删除入口继续按线上保持隐藏。
- 编辑个人信息保存成功后，Organisation 与 Your teams 中的本人行必须立即自动同步
  姓名、性别、职位、手机和头像，不允许用户再手动刷新页面。
- Manage access 必须参考电站联系人里的权限控制弹窗，不能使用当前描边卡片样式；
  标题使用锁图标。密码重置确认图标不能过小，确认成功后必须再显示账户、邮箱、
  默认密码和登录地址的凭据弹窗，并提供复制操作。
- 折叠后的 Team / Visitor 不能保留标题下空白；标题与人员行 hover / focus 面必须
  等宽、同圆角，并共用相同左右内距。身份区不可把姓名、ADMIN 和职位堆成多行；
  头像使用 32px 且行内描边降为 `.5px`；姓名使用 14/510，展示正常大小写的
  `Mr. / Mrs. / Mx.` 与完整姓名，职称在姓名下方并从统一左缘开始，未填写时隐藏。
  Team 联系方式使用固定邮箱 / 电话列，电话为空时完全隐藏；Active / Disabled
  状态和创建时间不在列表中显示。向下箭头使用 `1px`
  光学位置，右向状态再上移 `1px`。
  成员行与表头都不绘制横向
  分隔线。浅色主题下 section 副标题与成员职称必须使用可读的 Secondary，不能用
  看不清的 Tertiary。公司和账户编辑弹窗必须
  使用整站共享弹窗表单设计，公司标题图标不能继续使用账户铅笔图标。
- 超长成员 / 访客姓名必须在身份列内单行省略，hover 后通过共享浮层显示完整姓名，
  不能压住邮箱或后续列。浮窗必须按内容自适应，不得固定成过宽面板；其中文字的字体、
  字号、字重、行高和字距必须与触发的姓名字段一致。
- Team / Visitor 两个列表同步收紧右侧布局：名称列使用 `210px`，列间距 `8px`，
  状态列和创建时间列移除，Team 电话使用 `112px` 固定子列。被空间限制截断的
  邮箱或电话，hover 时必须展示完整原值。Plant access 的数量与单位必须始终在同一行显示。
- Team 联系方式内容区最左侧使用 `52px` 内留白，与列间距共同形成 `60px` 的姓名到
  邮箱列起点间隔；Team 邮箱列固定 `190px` 并保持统一左缘右移 `16px`。电话使用固定 `112px` 子列并左对齐，不能因
  号码长度不同而左右漂移。
- Team 邮箱与电话列间距为 `58px`，文本视觉间隔约为 `75px`；无电话时邮箱保持固定区域
  并省略超长内容。电话字体、字号、
  字重、行高、字距和默认颜色必须与邮箱完全一致；hover / focus 仅高亮当前邮箱或
  电话，不能两项同时变深。
- 鼠标 hover 在成员行或内容区域时，滚轮仍必须滚动页面；Own company 不能再由内层
  详情容器截获纵向滚动。
- Team 与 Visitor 都按 ADMIN、本人、可用账号、不可用账号的优先级稳定排序；同一
  优先级保持接口原顺序。
- 公司编辑必须支持 Logo 上传。预览使用圆角矩形而不是头像圆形；没有 Logo 时显示
  公司缩写。Logo 和按钮必须像联系人资料弹窗一样居中对齐，按钮放在预览下方；
  不显示冗余的 `Company logo` 标签和格式说明。支持 JPEG / PNG，上传后立即更新
  预览，并随公司 Save changes 保存。
- 公司编辑以及成员 / 访客新增、编辑弹窗中的选择器阴影不能被字段或表单容器裁切。
- 公司Website 保持可选，但填入后必须通过 URL 格式校验；允许 `https://example.com`、
  `www.example.com` 和 `example.com/path`，拒绝其他协议、空白和无域名文本。
- 页面滚动条使用共享样式与交互，位于工作区最右侧并保留外缘留白，不能停在内容
  列右缘。
- `/organisation` 上 Quick search 必须正常打开全屏搜索、聚焦输入并在 Escape 后
  完全退出。
- 长成员列表向下滚动时不得出现果冻位移、卡顿、滚动失控或内容空白/残留按钮。
  页面滚动应保持与输入同步；成员行不进行离屏高度估算，行内材质只在视口附近存在。
- 公司树选择后必须真实读取公司、成员和访客；当前测试环境从自身公司下读取 124 个
  可见公司节点，点击子节点后重新请求对应数据与地图。
- 当前只接测试环境。公司编辑、成员编辑、权限维护、重置密码和启停状态已按测试
  接口接入；新增访客也接测试接口，正式环境仍未授权。自动化不得提交真实公司、
  账户或访客写操作。
- 新增团队成员表单中 Gender / Name / Email 为必填并显示星号，Gender 选择器紧贴其
  紧凑列宽，右侧不能保留空白。测试代理必须允许 `POST /user`；添加成功后立即显示
  账户、邮箱、默认密码和登录地址凭据弹窗，并支持 Copy all。
- Visitor 标题右侧在 `Add_visitor` 权限下显示同轴加号。新增访客弹窗包含
  Gender / Name / Email / Mobile 与 Plant access；新增和编辑访客共用 `Gender`，
  不再显示 `Title`。可绑定电站由
  `POST /v2/plant/available/list/{companyId}` 读取，支持搜索多选。电站选项必须使用
  与 Site details Owner 权限一致的 18px 圆形勾选，不显示原生方形 checkbox；列表
  固定 `210px` 高，Loading / 空态 / 错误与 Retry 在视口内覆盖，异步加载时弹窗
  不得改变高度或卡顿。提交 `POST /visitor/save`。成功后刷新访客并显示可 Copy all
  的 `Visitor created` 凭据弹窗。测试代理必须允许这两个接口。
- 每个 Visitor 行右侧必须有 Options，并按权限提供编辑、重置密码、禁用/恢复和
  删除；菜单样式与成员 Options 共用共享玻璃和菜单组件。
- Visitor 的 Plant access 为空时仅显示 `--`，不能显示 `No plant access`。有电站时
  鼠标 hover 或键盘 focus 直接打开浮窗，不需要点击；浮窗标题 `Plant access` 隐藏，
  只保留电站列表，并保证指针从触发文字移入浮窗后不会立即关闭。
- Organisation 的加载骨架必须和真实页面结构对齐，不得沿用通用状态卡轮廓。公司详情
  骨架需表现 Logo、标题 / Company ID、两列元数据、目录标题和成员行；公司树骨架需
  按真实行高表现公司标记和名称。
- Team / Visitor 行统一隐藏成员与访客创建时间；公司 Hero 的创建时间保留。

## 2026-12-03 全屏浮窗背景动画

- 所有共享 Modal 的背景入场必须使用已经完整建立的 blur 与 tint，只做整层
  透明度淡入，不能在 Chrome 中逐帧改变 `backdrop-filter` 或 blur 半径。
- 不允许出现先慢慢模糊、随后突然变深或变黑的合成跳变。`opacity` 单调增加，
  blur、底色和饱和度在入场全过程保持固定；减少动态效果时直接显示最终状态。
- 开场的模糊停留时间需要明显缩短：遮罩 `220ms`、内容清晰化 `300ms`、窗口
  落位 `360ms`。不得恢复旧的 `520ms` 统一等待时长。
- 当前方案已由用户手动测试两个页面并确认通过，保留 `220 / 300 / 360ms` 与
  固定 blur/tint、仅 opacity 淡入的最终实现。

## 2026-12-03 侧栏账户职位

- 左下角账户按钮的职位文字要比当前 Labels/Tertiary 稍深一点，但不能接近
  姓名主色或与 Labels/Secondary 同级；最终使用 `80% Tertiary + 20% Secondary`
  的 `color-mix`。姓名、头像和双箭头的现有交互层级保持不变。
- 已登录页面刷新时不得先闪出 `Carl Wang / Organisation admin` 等占位身份或
  原始黑色箭头图片。首帧必须同步使用最近一次真实账户缓存；首次没有缓存时保持
  身份隐藏，真实 `/user/current` 返回后再显示。退出、重新登录和修改密码后清除
  旧缓存，避免切换账号时短暂显示上一个用户。
- 头像不得在刷新时反复出现“默认头像 → 真实头像 → 默认头像 → 真实头像”。
  同一头像 URL 必须复用已显示图片；头像源变化时保留旧图直到新图加载完成，
  没有旧图时显示中性圆形并隐藏字母，加载失败后才回退字母头像。

## 2026-12-03 Devices 行分割线

- Devices 不同设备行之间的分割线必须呈现为相同的视觉粗细，不能因卡片落在
  非整数 CSS 像素位置而出现有的更细、有的更粗；统一后还不能过细，最终厚度为
  2 个物理像素。
- 常驻分割线继续由每张卡片 pseudo 绘制，保留左右各 `64px` 渐隐、首行隐藏、
  拖动占位符交接和 `220ms` opacity 过渡；视觉线使用 `border-top` 绘制，
  不得恢复为 `1px` 高背景层。

## 2026-12-03 工作区标签最终规则

- Plants 列表只能存在一个标签。新开 Plants 命中已有 Plants 时直接定位并激活原
  标签，不新增重复项；从临时 Home 进入已有 Plants 后，目标标签被激活，临时 Home
  同时关闭，最终不能留下两个 Home 或两个 Plants。
- 已有 Home 时 `Add` 只激活原 Home，只有没有 Home 时才创建临时 Home。侧栏普通
  导航只切当前标签的内容，不因重复点击制造多个同名标签。
- 同一电站的 Overview、Devices、Site details、设置页和不同 `subsystem` 是不同
  页面，可分别保留。标签标题在重名时必须显示页面类型上下文；空间不足时优先保留
  页面后缀。命中已有标签使用轻量 `Already open` toast；带明确业务参数的入口在
  激活已有 Plants 后仍应用新筛选。
- 刷新恢复以 URL 优先，按规范页面去重并合并活动快照。切换、键盘切换或关闭存在
  未保存修改的标签时必须统一使用 `Discard / Stay`；Stay 保持当前标签、滚动和焦点。

## 2026-12-03 本地预览与发布边界

- 默认仍是 local-only，只有用户明确说“发布 / 上线 / 推送”后才允许更新远端和
  线上。发布后以目标地址与 Cloudflare check 为准，不能只凭构建成功判定上线完成。
- 本地固定 stub 入口是 `http://127.0.0.1:4175`，由计划任务
  `WattDesk Preview Stub 4175` 自动启动并守护；不得用一次性进程替代，以免对话结束
  或终端关闭后服务停止。
- `design-preview/tests/output/` 是可重新生成的测试截图 / 视频输出，可整体清理；
  `verify-*`、`run.cjs`、`runtime.cjs` 与 `fixtures/` 必须保留。测试中断后检查明确
  的残留测试进程；历史恢复快照放在 Source 外 `Backups/`，不进入站点仓库。
- 当前 `tests/run.cjs` 注册 54 个套件。日常仍按风险运行 `npm run check` 和专项，
  只有用户明确要求完整回归时才运行全量 `npm test`。

## 2026-12-03 Cell balance 最终收口

- Cell balance 列表 `End` 与详情 `End task` 必须共用 Logout 危险确认同款
  `danger-solid` 红底白字按钮，不能继续使用浅红描边 `danger` 或页面私有红色样式。
- 首次加载的 Ongoing / Finished 骨架必须与真实列表共用 `.cell-balance-group-content`，
  分组标题与骨架之间保留 `4px`，不能直接把骨架贴在标题下方。
- 网络不可达仍显示 `Balance tasks unavailable` 与 Retry；用户已说明先前的
  unavailable 来自其本地网络问题，本次只修加载骨架，不新增 Cell balance 本地样例
  自动回退。
- Battery 设备行需要补齐线上 Cell balance 创建入口：`Cell_balance_read` 且
  `isBalanceBtnDisplay === true` 时显示按钮，点击使用该设备 `subSysId` 读取多簇
  电芯并创建手动均衡任务；提交按 `Cell_balance_set` 控制。
- 创建界面必须沿用 WattDesk 的 Modal、Adaptive 字段、讨论卡、滚动、语义色和
  Primary 按钮，不复制线上旧弹窗视觉。至少覆盖簇切换、逐 Cell 选择、行 / 簇全选和
  重置、未选校验、只读状态、加载失败 Retry 和成功反馈。
- 创建请求只为有选中 Cell 的簇发送 payload，空簇跳过；自动化写操作只允许 stub /
  mock，不得对共享测试设备创建真实任务。
- Cell balance 创建弹窗的 Balance cycles 必须与 Module balance 的 `Balance time`
  使用同一纵向 `plants-device-field` 板式：标签在上、输入框在下，`cycles` 位于
  输入框内部，数字左对齐；说明文案隐藏，电芯列表卡最高 `600px` 并在操作栏上方留白。
- `2026-12-03` 最终尺寸继续对齐 Module balance plan Modal：Cell balance 创建弹窗
  使用 `760 × 680px`，两者实际宽高必须一致。
- 簇级与 BMU 行的计数、`Select all`、`Reset` 必须使用固定列宽右对齐并上下同轴；
  两处全选文案统一为 `Select all`，按钮使用内容自适应宽度的灰色背景。
- 摘要、簇 SN 和 selected 计数必须清晰可读，不能继续使用过淡的 Tertiary 色。
- Module balance 的 `Balance time` 输入框不能继续使用 `180px`，必须与 Cell balance
  的 `Balance cycles` 统一为 `132 × 36px`；`hours` 放在输入框内，数字左对齐。
- `/cell-balance` 必须先校验 `view/battery_cell_balance_page` 与
  `Cell_balance_read`；权限请求失败要 Retry，不能 fail-open 或继续请求任务。
  Ongoing / Finished 独立失败、独立重试，一个接口失败不能丢掉另一组成功内容。
- Pause / Continue / End、写后刷新及 Device 创建后的刷新必须串行；状态接口 falsy
  回包是失败，不能提示成功。任务时间必须使用任务所属电站时区。
- Cell Battery 创建弹窗必须提供 `Create plan / Task history` 全宽分段切换，外层胶囊占满内容
  宽度、两段等宽、高度使用共享默认值，选中项使用内层灰色胶囊；不要下划线页签，
  也不要额外加高。Task history 固定按当前
  `subSysId` 查询且不传 `ongoing`，支持在同弹窗内查看任务详情及状态操作；列表
  无表头、默认透明、hover 后显示圆角背景，并复用任务中心的折叠分组样式。
- Cell balance 与 Module balance 弹窗顶部的分段切换都要保留 hover / press
  放大反馈，并统一使用克制的比例；不能一边无缩放、另一边沿用普通按钮比例。
  缩放只作用于外层控件，内部选项不得二次缩放，过渡要足够平滑，避免卡顿。
- Create plan、Task history、空态和任务详情始终使用创建弹窗默认高度，不按内容缩短。
  Task history 列表与空态底部只放居中 `Close`；任务详情仍保留 `Create plan / Task history`
  切换，底部只放 `Back to tasks`，移除顶部重复返回按钮。详情中点击已选中的
  `Task history` 也返回列表。
- 主任务中心与 Device Task history 的折叠三角在向下状态必须纵向居中；状态文字统一
  使用次级色。任务列表把 Created / Ended 合并成开始到结束的范围，循环历史
  采用两行并完整显示起止时间，不能省略。Cell progress 左右留白要对称；
  循环历史状态使用更小的 `Caption2/Emphasized`，不能比任务列表状态更醒目。
- Task history 列表分组头对齐分段控件；详情摘要和操作按钮保留与卡片圆角一致的内距，
  但下方两张详情卡不再增加左右留白，直接与分段控件左右对齐。任务行列间距略
  放大，详情摘要紧凑左排，详情面板下方恢复统一留白，并确保按钮阴影不被裁切。
- Task history 列表滚动条必须位于右侧预留空白区，纵向轨道上下各留 `8px`，并在底部
  操作栏之前结束；不能覆盖内容或压住右侧按钮。
- Task history 列表向下滚动时，在分段切换下方增加与 Inverter settings 侧栏相同的
  渐隐遮罩，让内容自然融入背景并提高可用内容高度；回到顶部时取消遮罩。
- Cell balance 任务详情及 Module balance 弹窗中的列表、任务历史和详情滚动区
  复用同一顶部渐隐能力，不能分别实现。
- Cell balance 与 Module balance 的弹窗外壳、分段切换、滚动渐隐、按钮忙碌文案
  和串行写入队列应复用共享能力；电芯矩阵与模块表、两种任务状态模型和各自详情
  数据仍保持页面业务边界，不为减少文件数强行合并。
- 两个弹窗的未保存选择保护必须在 Task history 页签下仍生效，提交过程中禁止关闭。
  Module balance 历史页 End 成功后必须刷新已打开的 Module balance 页面，不能等
  用户切换标签后才更新。
- 已选择 Cell 或修改 cycles 后关闭创建弹窗，必须统一弹出 `Discard / Stay`；不能
  静默丢弃。空簇及 `cellCount=0` 模块不得显示。
- Cell balance 任务详情的 `taskId` 必须进入 URL，刷新可直接恢复；关闭详情移除
  `taskId`，同时保留当前设备与其他页面参数。
- 明确废弃：`Balance / Tasks` 文案、下划线页签、任务详情隐藏切换、按内容变化的
  `560 / 600px` 弹窗高度、Device Task 行 `content-visibility` 裁切、详情双卡内层
  左右 gutter、`wd-glass--no-scale` 和双 transform 的弹窗段切换。主任务中心长列表
  仍可按性能规则使用离屏优化。

## 2026-12-03 Module balance 创建与状态修正

- Finished Module balance 任务的模块进度必须显示 `Balanced n/total`，不得继续
  使用进行时 `Balancing n/total`；Ongoing 任务保留 `Balancing n/total`。
- Automatic plan 没有返回操作者时，详情 Operator 固定显示 `System`；Manual plan
  缺值才显示 `--`。
- Battery 内需要补齐线上 Manual Module balance plan 创建：从 Plants → Devices 的
  Battery 卡进入，读取 `GET /ops/autoBalancePlan/module/info/{sn}`，并按簇提交
  `POST /ops/autoBalancePlan/multi/manual`。入口需要同时满足
  `Module_balance_read` 与 `canModuleBalance`，提交需要 `Module_balance_set`。
- 创建弹窗默认均衡 `1` 小时，最小 `1`；每个 Cluster 可折叠，单簇最多选择 2 个
  BMU，选择第三个时淘汰该簇最早选择项，至少选择一个模块才能提交。
- 弹窗必须沿用 WattDesk 共享 Modal、按钮、字段、滚动与状态，不复制线上的旧小圆钮、
  灰色控件或原生 `alert / confirm / prompt`。覆盖 loading、空态、错误 Retry、只读
  与提交 busy；创建成功后保留 Devices 标签并打开 Module balance task center。
- 模块读取必须使用 Battery `productSn`；创建后任务中心按该 SN 过滤。BMU 当前
  `isBalance` 要显示状态图标，提交时锁定所有选择控件。
- Module balance 页面先校验权限再请求任务数据；权限失败 fail-closed。Ongoing 列表与
  Active 详情分别低频静默刷新，隐藏时暂停。任务时间按对应电站时区显示，解析失败显示
  `--`。`stop / multi/manual` 只有 truthy 响应才算成功。
- Balance time 必须沿用设置页的纵向字段排版；创建动作按钮文案固定为
  `Start balancing`，顶部页签仍为 `Create plan`。未选择模块时按钮必须禁用，选中
  第一个模块后立即启用，不要求用户先点击提交才看到错误。若校验文案出现必须单行
  展示，不能被 `132px` 时长字段宽度挤压折行。选中行灰底左右通开且选中前后行高
  保持不变，Cluster SN 靠近 BMS 且加深，Voltage 表头与数值左对齐，滚动卡与底部
  操作栏之间保留少量白位。
- 自动化写操作只允许 route mock，不得向共享测试设备提交真实创建或停止命令。
- Plants → Devices 行操作从右到左固定为
  `Option → Upgrade → Settings → Module balance → Cell balance`；Battery 无 Settings
  时保持其余顺序，Inverter 无 Module / Cell 时保持 `Option → Upgrade → Settings`。
  行操作圆钮维持 `36px`，只把内部图标统一放大到 `18px`，共享玻璃材质与 `8px`
  间距不变。
- 刷新 Devices 时，权限相关按钮应先预留位置并透明禁用，权限返回后渐显；不得通过
  重绘整行造成按钮反复消失、出现或推动相邻按钮。

## 2026-12-03 Device track 接入

- 侧栏 `Device track` 不得继续显示 Coming soon，必须进入真实设备 SN 搜索页。
- 搜索必须同时支持 product SN 和 logger SN，并在输入停顿后查询；结果展示设备
  子类型、通信状态、外部 / 内部 SN、型号、固件、硬件和关联电站。
- Product SN 与 Logger SN 均可点击复制。当前账号关联电站可打开详情；无关联和
  外部电站必须明确区分，不得伪造成可跳转电站。
- 页面视觉继续沿用 WattDesk 数据页页头、搜索框、卡片、滚动、状态色和响应式，
  不直接复制线上 Vue 原版的白卡和内部布局。
- 空查询不显示额外占位卡、标题下说明或搜索框下方提示；搜索框沿用共享标准
  `46px` 高度。搜索列可见宽度使用约 `600px`，并以视口比例放在页面纵向中间偏上，
  查询结果继续从搜索区下方展开。
- 搜索玻璃阴影必须在左右保留可绘制空间，不得由 `600px` 内容列或滚动 viewport
  在两侧直接裁切。
- 搜索框清除 X 必须立即清空输入值、收起结果并取消进行中的旧查询；不得只隐藏
  清除按钮或等待下一轮搜索覆盖。
- 搜索区第一次点击就必须获得输入焦点并显示光标，不要求第二次点击。点击标题或
  搜索区空白同样聚焦输入；聚焦时清除占位文案，失焦且没有输入时再恢复占位。
- 初次进入或刷新 Device track 时不得自动聚焦搜索框，空输入 placeholder 保持
  Labels/Secondary 灰色；只有用户主动点击后才进入编辑状态。
- 搜索框 hover / focus-within 时，placeholder 必须与搜索图标同步切到主文字色；
  浅色主题下为黑色，深色主题下为白色。
- `Find a device` 标题相对搜索框外缘右移 `23px`，对应搜索框胶囊半径，使标题与
  搜索框圆角起点对齐；搜索框和结果列位置不变。
- Device track 搜索框的 hover / 按压缩放需小于全站普通玻璃：有效比例约
  `1.015×1.009` / `1.038×1.026`，只对该搜索框特殊覆盖，不修改其他玻璃控件。
- 设备通信状态复用 Plants / Devices 的统一动态信号图标：Online 为柱形信号动画，
  Offline 为静音信号柱与红色 X 动画，Unreported 使用独立的全 muted 信号柱动画；
  禁止继续使用静态圆点，也不得把 Unreported 混用为 Offline / Unbound。
- 权限检查失败不能直接放行搜索，必须显示可重试的 Access check 错误；显式
  `Device_track=false` 时隐藏侧栏入口。关联电站按 Overview → Devices → Site
  details 权限落点；`isBelong=null` 显示未知关系，不得伪装成外部电站。
- 关联电站名称 hover / focus 使用主文字色黑色实线下划线，不使用虚线。结果卡顶部
  到字段区、字段行之间的纵向间距适当收紧，保持约 `14px`。
- test / live 必须接入线上设备搜索接口；连续搜索时旧响应不能覆盖新查询。空结果、
  请求失败 Retry 和正式权限拒绝都应有真实可见状态。
- 自动化只允许对受控测试环境执行只读 SN 搜索；生产接口、正式权限和设备写入仍
  未授权。

## 2026-12-03 Module balance 接入

- 侧栏 `Module balance` 不得继续显示 Coming soon，必须进入真实 module balance task center。
- 页面读取线上既有 plan 列表与详情，按 `planStatus` 分成 Ongoing / Finished；列表和详情必须显示 Mode、BMS SN、Balance time、Plant、时间、操作人和模块电压 / 均衡状态。
- 详情摘要必须符合 WattDesk 系统风格：删除标题下重复 BMS 副标题，六项 plan 属性收成单行；Plant 名称可点击并进入对应电站，详情 DTO 缺失电站字段时继承列表上下文。
- Plant 链接默认用主文字黑色；摘要左右内收一个卡片圆角距离；Mode 值必须复用列表中的胶囊标签，不能显示为普通文字。
- 模块状态列的图标与文字都左对齐且逐行同轴；Ongoing `Balancing n/total`、
  Finished `Balanced n/total` 不能再用孤立蓝点，必须显示真实线性进度。
- Modules 卡片必须向下延伸占满详情正文，底部只保留操作栏前的小幅留白。
- 首次加载的模块任务骨架必须沿用加载后列表的标题下间距，Ongoing / Finished 标题与骨架卡之间不能贴合。
- Mode 胶囊按文字自适应，不占满固定列宽；摘要元素使用略小的固定间距向左侧依次排列，不随容器等分拉伸。
- 摘要内容必须在自身区域上下居中，不能偏上贴住标题栏。
- Module balance 的列表 End 和详情 End task 必须使用 Logout 危险确认同款红底白字按钮样式。
- 摘要与 Modules 卡之间不再显示分割线；无模块数据文案必须在卡片剩余区域上下居中。
- Modules 卡头 `Balancing / Balanced n/total` 必须按下方电压文字的真实可见左缘对齐，不能只对齐列盒；文字颜色与电压一致，比例条紧接文字右侧 `8px`。
- 比例条右侧要增加留白，但状态文字左缘不能移动；无模块数据时必须直接隐藏整个状态组，不能显示 `Balancing / Balanced 0/0`。
- 测试 API 短暂不可达时不能让整页再次变成 unavailable：首次加载显示明确标注的本地样例并禁用写操作，已有内容则保留旧列表。
- 有 `Module_balance_set` 权限时可以结束 Ongoing plan，但必须先经过共享危险确认；写后静默刷新列表和详情。无写权限保留读取并显示只读。
- 页面视觉跟随当前 WattDesk Task center，不用线上原版表格直译，也不复制一套新的材质、按钮、弹窗和滚动。
- 列表、详情与权限流程必须同时提供 stub 样例和测试 API 的 adapter / repository 接入；停止命令自动化只允许 mock，不得操作共享测试设备。
- 测试 API 降级提示必须提供 `Reconnect`；成功后恢复真实列表和权限，失败时保留只读样例。
- 多个 End 操作不能并发；写请求和写后刷新必须串行，避免后一次刷新被前一次吞掉。
- 任务与模块列表使用 `list / listitem` 语义；长任务列表允许用 `content-visibility:auto` 降低离屏绘制。
- Battery 设备内的手动创建计划已按上方同日最终规则接入；实际测试设备的创建写操作
  仍未执行，route mock 不代表正式生产能力。
- Battery 的 Module balance 创建弹窗不能只有创建表单，必须同时提供历史任务查看。
  最终方案使用共享分段控件显示 `Create plan / Task history`，两个视图在同一弹窗内
  切换，不得跳转独立页面，也不得因切换重建或清空创建表单。分段轨道必须与弹窗
  内容区等宽，两个选项等分宽度，不能继续使用左侧内容宽度的紧凑胶囊。
- 历史任务固定按当前 Battery `productSn` 查询，按 Ongoing / Finished 分组；列表至少
  显示 Mode、BMS SN、Balance time、Created / Ended 和状态。点击任务行在弹窗内读取并
  显示详情，提供 Back to tasks；`ACTIVE` 且有 `Module_balance_set` 时提供 End。
- 弹窗历史列表必须和从侧边栏打开的 Module balance 任务中心共用同一套列表样式与
  结构：使用相同分组头、Mode 胶囊、Created / Ended 列、hover 与 End 按钮。
  弹窗内必须隐藏 Plant 列并把侧边栏六列收为五列；侧边栏任务中心本身仍保留 Plant。
  不得继续维护一套独立的弹窗历史行视觉。
- 在任务详情页再次点击当前已选中的 `Task history` 时，必须返回任务列表；不能因为
  tab 已经选中而停留在详情。Back to tasks 仍保留同样行为。
- 任务详情里的摘要左右各向内收约一个下方倒角宽度 `18px`；Balanced modules
  卡片必须取消左右留白并与内容区等宽，不能和摘要使用同一层水平内距。
  滚动轨道必须使用共享 `railGutter:4` 放到内容 viewport 右侧外的空槽，不得压住
  任务行、表格或卡片。
- 历史任务列表底部不得保留空白带，滚到底时应直接贴住底部操作栏分割线。
- 点击历史任务进入详情时，原任务列表必须保持到详情数据返回后再切换；不得先清空
  内容、闪白或短暂显示独立空白 loading 面。
- Cell balance 与 Module balance 弹窗内的顶部切换组件必须使用同一套位置和尺寸。
  切换组件本体最终为 `36px` 高，不得改成 `44px`；轨道全宽、选项等分，上下位置
  和间距保持一致。两个弹窗本体也必须同为 `760 × 680px`。
- End 必须复用共享危险确认，成功回包后才更新状态，并刷新历史列表与当前详情；只读
  状态不得显示 End。历史加载、空态、错误 Retry 与窄屏内部滚动都需要真实可见。
- Module balance 任务时间必须按每项 `plantId` 解析并缓存对应电站 IANA 时区；
  解析失败显示 `--`，不得使用浏览器时区或 `plantName` 猜测。Finished 文案与
  Automatic Operator 回退已经确认；生产权限和真实设备控制仍未授权。

## 2026-12-02 Plants Overview Plant context

- 状态、通信、天气、地点与本地时间在桌面优先排成一行；只有 `≤900px` 才顺序展开，不能继续在中宽桌面强制两行。
- 状态和通信的名称、图标、语义色与 Plants 列表保持一致：`Attention / Normal / Unbound`、`Online / Partially online / Offline / Unbound`。不得使用 `Plant partially offline` 或 `Comms partially offline` 等第二套文案。
- 天气与定位图标使用实心样式。天气读取真实 `weatherCurrent.temperature + weatherDesc`，去掉 `(Day) / (Night)`；本地时间读取 `runtime.now`，不显示样例或浏览器时间。
- 天气图标必须简洁耐看，避免 16px 下由多根细小射线造成发碎感。站点页面保持打开时本地时间必须每分钟自动更新，不能停留为进入页面时的固定值。
- 站点地址国家已知时，用它校正错误或默认的接口时区。例如测试 API 返回 `Africa/Accra`，但地址为中国时必须显示 `China · HH:mm` 的上海时间；未知地点才回退显式接口时区。
- 校正后的同一时区必须贯穿 Overview、Statistics、Energy trend、Fault、Site details 和固件日期，不能只修上下文条。
- Plant context 保持现有页签 `16px / 14px` 与 detail viewport `8px` 顶部节奏并垂直居中。用户已撤回“只留 `5px`”的试改，当前与页签的距离视为合适，不得继续压缩或贴边。

## 2026-12-02 Fault 数据与时间一致性

- Fault & warning Modal 不能继续在 test / live 模式显示本地样例。必须读取 Ongoing、
  Closed 月份索引和按需月份详情；系统筛选携带当前 `subSysId`。
- 月份事件必须惰性加载和渲染。真实电站可能有上千条历史，不能在打开弹窗时一次
  挂载全部隐藏事件；月份请求失败应显示错误，并允许重试该月份或整个弹窗。
- 告警类型按线上 `logType=3 → Fault，其他 → Warning`；详情原因与解决方式使用
  `cause / solution`，代码和起止时间不得丢字段或改写枚举。
- 我们比线上更统一：凡是绑定电站的可见时间都使用电站时区，包括 Fault、
  Overview System log、Energy trend、Site details、嵌入式 Service Ticket、固件日期和 Plants 绝对更新时间。
  只有不绑定电站的用户 / 系统事件才使用用户本地时区。
- Energy trend / Statistics 不允许选择未来日期。手动输入未来日期必须给出错误，
  月份导航不能进入未来；日期边界仍按电站当地日历计算。
- Statistics 缓存必须包含电站时区；时区修改后旧详情、统计和趋势缓存不得继续复用。
- 生产环境聚合时区、正式权限、告警确认 / 清除和真实设备控制仍需后端明确，不因
  测试 API 读取完成而视为已授权。

## 2026-12-02 Overview Fault & warning 卡片

- `{count} alerts` 固定在标题栏右侧，不紧跟标题；活动行删除系统名和类型说明，
  只保留事件标题与代码徽章。
- 事件行固定 `30px` 行高、上下内距 `0`、左右内距 `16px`，列表不增加额外
  `row-gap`；hover / focus 灰面必须从卡片左内缘贯通到右内缘并使用直角。无告警
  空态行不得出现 hover 灰面。
- Fault 卡不使用滚动条或果冻条。超过两条报错时以卡片底部透明渐变遮罩裁切；
  无报错固定 `80px`，1–2 条按内容增高且末行下保留 `10px`，3 条以上才与
  System log 分配剩余高度。
- Operations 三卡保持 `8px` 间距并按内容分配高度；Service tickets 为 1–2 条时
  同样按内容增高，3 条以上才参与剩余高度分配。
- 具体事件行点击直接打开对应 `faultId` 详情；点击卡片背景或标题区域进入 Fault
  列表 Modal。URL 使用 `/plants/:id/faults?...&faultId=...`，关闭后清除 `faultId`
  并回到原 Overview。

## 2026-12-02 Plant Service tickets 入口

- 从 Plants Overview 的 `Service tickets` 卡进入时，保留当前 Overview，并在其上
  打开与 Fault & warning 一致的 route-backed Modal；不新建工作区标签，也不替换为
  独立详情页。无 `ticketId` 时是当前电站的工单列表，点击卡片直接进入同一弹窗内
  的详情；`?ticketId=` 可刷新恢复具体详情。
- Overview 卡内的具体工单行直接打开该工单详情；点击卡片标题栏或卡片其余区域
  打开列表。列表、详情、筛选、回复、附件与权限继续复用 `/service` 的同一组件和
  真实测试接口，不复制第二套样式或数据逻辑。
- Plant 入口的列表查询必须携带当前 `plantId`，默认按 Ongoing 显示；状态、
  scope、搜索和详情加载继续使用 Service Ticket 原有行为。关闭、Escape 或遮罩
  返回同一电站并保留 `device / subsystem`。
- 默认 Ongoing 是入口预设，不算用户主动筛选：当前电站没有任何工单时必须显示
  `No service tickets yet` 和 `No service tickets are linked to this plant.`，
  不得显示 `No tickets match this view` 或 `Clear filters`。
- Plants Overview 的 Service tickets 摘要卡展示全部 Ongoing 工单，Closed 不得混入；
  没有 Ongoing 时固定单行显示 `No ongoing service tickets`，不得换行，也不添加
  图标；空态卡与 Fault 同为 `80px`，标题顶部 `12px`、标题行 `20px`、到正文
  `6px`，提示文字在剩余正文区域居中后再以 `translateY(-6px)` 做光学上移。
  完整工单 Modal 仍可按
  Ongoing / Closed 状态筛选，并保留自己的 `No service tickets yet` 零工单空态。
- Overview 的 Service tickets 卡不显示 `linked` 计数，也不在 Overview 卡添加
  New ticket 加号。电站工单弹窗工具栏最右侧保留 36px 玻璃新增按钮；点击在新
  工作区标签打开 `/service/new?plantId=...`，并默认带入当前电站。
- 弹窗打开时 `New ticket` 必须与工具栏同时出现。权限请求期间可以禁用，但必须
  保持最终尺寸和视觉重量；权限返回后原位启用，不得稍后才把按钮插入工具栏。

## 2026-12-02 System log 接入

- Plants Overview 的 `System log` 卡必须真正可用，不得继续进入占位页。点击后
  保留 Overview，并打开 `/plants/:id/logs` route-backed Modal。
- Overview 的 Fault & warning、System log、Service tickets 点击后必须立即在当前
  Overview 上叠开 Modal，不得先销毁并重建图表、Statistics 或设备区；关闭时同样
  只移除弹层并保留原 Overview。
- Overview 的 `System log` 卡头与正文之间不留大块空白，日志行前不再保留额外
  间距并把多行行距收紧；卡片内不显示滚动条，超出内容直接裁到卡片底边，并复用
  Fault 卡相同的底部渐隐蒙版。`LIVE` 前绿点按 `1100ms` 单次透明度心跳，opacity
  在 `0%–100%` 之间平滑变化；不缩放、不回弹，也不使用突兀闪烁。
- System log 卡改为固定黑色终端主题，不随站点浅色主题变白。背景填充参考
  Current state 的 Generating 状态胶囊，并使用同感的磨砂材质；只使用内侧描边和
  高光，不能让卡片外投影遮住下方工单卡。时间保持固定左列，设备与消息在右侧独立
  内容列换行，不能折回时间下方。日志改用全站 SF Pro 通用字体，不再使用等宽
  字体；初次载入使用克制的逐字显现，实时刷新时新日志也使用写入效果，已有日志
  不重复播放。同一时间戳与同一设备的日志合并为一条；接口消息中的 `•` 分段在
  右列各占一行。Running / Warning / Fault / Manual input 分别使用绿 / 橙 / 红 /
  蓝的小状态标记。实时查询每 `8s` 静默读取最新 8 条，请求失败保留最后成功内容。
- Overview 的 `Service tickets` 卡展示全部 Ongoing 工单，不再只显示第一条；
  卡头与正文之间收紧，1–2 条按内容自然增高，3 条以上按剩余空间分配并在溢出时
  增加底部渐隐。工单 hover 灰底左右通栏、四角无圆角，行内左右间距一致，工单间
  使用 `2px` 紧凑间距；hover / focus 时 `ONGOING` 保持橙色，不得变成主文字色。
- Service tickets 的空态 `No ongoing service tickets` 在当前 `80px` 卡片剩余
  正文区域居中后再以 `transform:translateY(-6px)` 做光学上移；历史 `64px` 卡、
  `transform:none` 与上移 `4px` / `10px` 均为已废弃中间态。
- 卡片和列表读取同一日志数据；Modal 支持系统、类型、具体日期、搜索和分页。
  类型继续沿用线上 `0=Manual input / 1=Running / 2=Warning / 3=Fault`。
- 分页必须居中、使用较细常规文字，中间的当前页码可以直接编辑，不再单独显示
  `Go to`；分页区上方绘制通开分隔线。日志时间保持单行，删除无信息量的 Source
  列，分类与系统文字使用可读的 13px 层级并收紧行距。
- 工具栏左侧筛选保持紧凑通用宽度，搜索框与最右侧新增按钮组成右侧动作组；系统
  菜单必须显示完整系统名称，分类菜单必须显示完整类别。时间筛选必须允许选择
  具体日期，并复用共享日期浮窗，不使用浏览器原生日期控件。单日日期浮窗只保留
  日历，不要快捷范围、手动日期字段和 Cancel / Apply；点击日期立即应用。月份
  标题可进入月份 / 年份选择。标题栏使用“左箭头 — 月年 — 右箭头”的居中结构，
  浮窗宽度贴合日历，不出现右侧大块留白，内部四周留白统一。箭头切换月份时
  标题原位置淡入，不能闪烁或横向移位。系统菜单宽度按内容自适应，不能固定过宽。
- 系统、分类、时间筛选已有值时，鼠标 hover / 键盘 focus 时尾部图标切换为清除
  X；点击只清除当前筛选项并刷新列表。
- 列表底部分页按钮与新建 / 编辑页底部操作按钮使用同一 Add device 操作区节奏：
  高 `68px`、按钮上下约 `16px`，分隔线左右贯到弹窗边缘。
- 自动日志消息如果接口原文包含换行，列表必须按原换行分段展示；没有换行的长内容
  仍按消息列宽度自然折行，不得压成省略号或仅用空格替代换行。
- 日志行的时间、类型、系统和消息统一使用 `14px / 20px` 阅读层级，日志字体使用全站 SF Pro 通用字体；
  空态图标、标题和说明使用共享占位灰阶，在完整内容区居中并略微上移。
- 手动日志 `type=0` 可在同一 Modal 内打开详情并支持 `?logId=` 刷新恢复；
  自动日志保持只读。关闭、Escape 和遮罩返回 Overview，详情返回只回到列表。
- 新增日志已接 `POST /plant/log/manual`，当前只使用 stub 验证；编辑、删除仍需
  正式权限与单独授权。
- 新建日志时隐藏列表工具栏，不重复显示 `New system log` 标题；`Back to logs`
  使用共享玻璃按钮且不得裁切阴影。表单参考 Service Ticket：标题使用卡片顶部
  的无外框输入并直接衔接正文；系统菜单宽度按内容自适应。Cancel / Create 居中
  固定在底部，操作栏复用 Add device 的共享 `68px` 高度与按钮上下约 `16px`
  留白；分隔线左右通开，并禁止出现横向滚动条。进入新建视图时不得自动聚焦标题
  或出现蓝色焦点框。当前电站只有一个设备时自动带入该系统；多个设备时必须由
  用户手动选择。
- 手动日志标题与正文直接在列表中展示；超长时折叠并显示 `Show full text`，
  点击行原地展开，不进入次级详情页。用户创建的日志 hover 时显示玻璃更多按钮，
  提供 Edit / Delete。更多按钮与其他标准按钮同为 36px；标题与左侧内容顶部对齐，
  标题和正文之间使用更紧凑的间距。
- 分类图标统一尺寸；Running 必须是运行符号而不是对号。分类菜单每一项都带图标，
  All 项不画图标但保留同宽空白。
- 新建日志未选择系统时，错误文案紧贴系统选择器，选择器同步变红；选定系统后
  两项状态一起清除。
- 新建或编辑未保存时退出必须显示 Stay / Discard 提示；关闭按钮、Escape、遮罩、
  Back to logs、Cancel 和页面级切换都不得静默丢弃草稿。

## 2026-12-01 Fault & warning 入口与弹窗收尾

- Overview 的 `Fault & warning` 卡点击后必须保留当前 Overview，并在其上打开
  route-backed Modal；不得切换成独立整页。URL 仍为
  `/plants/:id/faults`，刷新恢复同一弹窗，关闭、Escape 或遮罩返回原
  `device / subsystem`。
- 弹窗复用共享 `createModalDialog()`、Depth Reveal、Glass Surface 和焦点管理，
  桌面宽 `1364px`、高最多 `900px`，内容列维持 `1320px`。标题只在 Modal 标题栏
  出现一次，不在内容区重复页头。
- 左侧列表必须填满弹窗底部，最后约 `14px` 渐隐到弹窗底缘高光中，不能把列表
  卡片和滚动条硬露到最外缘。右侧详情保留正常留白，右缘和底部均与关闭按钮的
  `22px` 边距一致。
- 列表与详情滚动轨道都使用共享 `railGutter:4` 进入内容外侧槽位，不得覆盖卡片、
  文字或通过缩窄内容伪造轨道空间。
- 月份展开 / 收起不得重建整列月份卡。当前月份加载完成后只原位替换该月份内容，
  事件用 DocumentFragment 批量挂载，屏外行使用 `content-visibility:auto`；大月份
  展开使用透明度 / 短位移，收起同时动画高度、边线与透明度，保证卡片背景和内容
  同步收回。详情暂无 Ongoing 的占位使用共享
  `Title3/Emphasized`，在内容区居中后上移 `20px`；说明固定从
  `Open a closed month to inspect its history.` 另起一行，不得在 `Open a` 后换行。
- 用户确认的关闭返回、刷新恢复、系统筛选、月份折叠、详情信息和窄屏堆叠均继续
  有效；所有时间、同日范围与 `monthKey` 继续使用电站时区。

## 2026-12-01 日终规则索引

- **归档依据**：仅使用当前可访问对话、当前工作树差分、运行代码、专项测试和已落盘文档；未访问到的并行对话不补写、不推断。
- **全局与共享控件**：宽于触发器的浮窗由共享 `registerPanel()` 在 start / end 对齐后向对应外侧移动实际圆角半径，再以 `12px` 视口安全边距夹取；页面不得写零散固定偏移。Energy trend / Statistics 顶部使用同一不透明 `1px` 全幅分隔线，原 `2px` border 仅作透明布局轨，并用 `border-top` 规避非整数 DPR 栅格差异。产品实例、设备顺序、标签身份、确认弹窗、Adaptive 字段、分段切换、滚动反馈和响应式断点继续以 `AGENTS.md` / `DESIGN-SYSTEM.md` 为准。
- **Plants / Devices**：Company 列默认隐藏，刷新和 live 回包不得自动显示；电站设备顺序以后端 `/plant/subSys/list/flat` 为唯一依据，Devices 与 Overview 不按类别二次分组；拖动使用列表内 absolute + GPU transform、同高占位和 `280ms` FLIP，提交完整连续 `{subSysId, sorted}`，失败回滚。工作区标签按规范页面位置去重，同一电站不同页面和不同 `subsystem` 必须并存。
- `2026-12-01` Sub-master BMS 的长 Model（例如 `Energy Block Sub-Master BMS GEN3 2.0`）不得压到 Hardware version。它必须在自己的六列网格列内自然换行，整行随最长内容增高，左右字段列起点与 Batteries 表头对齐保持不变。
- **Energy trend 最终状态**：Battery 极值保留 `deviceNumbers`；Battery / Heater 使用线上完整名称、单位和语义色；当前标签删除后恢复应用前指标；Metrics 无变化的开合不发请求；高密度曲线使用整组入场；刷新失败清理全部旧覆盖层与导出状态。主图上下留白约 `7 / 8px`，缩放条 `top:8px`，时间标签 `top:14px`；Fault 固定 `28px`、无标题 / 灰底且不占空行。退出全屏先恢复真实 grid，再用 `120–160ms` 快照原地淡出，不缩小、不位移、不逐帧 blur。详细契约见 [ENERGY-TREND.md](./ENERGY-TREND.md)。
- **Battery / Heater Statistics**：使用测试 API、固定高度和透明表面；Battery 主值 / 标签统一为 `18/590` 与 `12/400`，环保图标使用用户提供的 coal / CO2 / tree 几何；Heater 的 Today / Total 标题与各自圆环顶部对齐，指标改为内容宽度轨道。Inverter Month / Year Grid 区分 Purchase / Injection，Combined 为 3 条线 + 2 组柱共 5 项；刷新失败保留旧图并显示 Retry。
- **Cell / Cluster 最终状态**：类别顺序为 `Module voltage / Cell voltage / Balance status / Cluster SOC / Module balance`；Balance status 使用离散水平区间轨，`Balance Function` 无表头并使用合并时间范围；Circle-check 只用于多簇菜单，簇菜单仅在 `clusters.length > 1` 时出现；Cell 默认 `Cell voltage + Cluster SOC`，模块最多保留最后点击的三个。
- **明确废弃**：Balance 的 `CELL / FROM / TO` 表头；单簇仍显示 Cluster 选项；Battery / Heater 复用 Inverter 分组卡；按 Inverter / Battery / Heater 类目聚合实际产品；Energy trend 假分段、隐藏折线、读数截断、Fault 轨道撑高、普通 Overview 常驻分图、全屏退出逐帧模糊或缩小；宽浮窗逐页手写固定偏移；拖动卡片使用 `fixed` 或逐帧重排完整 DOM。
- **2026-12-01 最终补充**：Tag Add / Edit 统一为 `640px`；Devices 的
  Inverter / Heater Check code 默认显示四位明文；设备排序成功后不整页重绘，
  松手动画期间保持源卡绝对定位与占位符；行分割线常驻并使用共享透明度过渡；
  拖动帧只写 `transform`，跨中线时才测布局；Sub-master 长 Model 在自身列内换行。
- **一次性操作 / 非规则**：测试电站 ID、当次截图尺寸、一次性 API 响应样本、route mock 验证和临时测试输出不属于产品约束；可复用的是其揭示的数据语义、接口边界与回归断言，不是具体测试值。
- **已覆盖的历史边界**：本轮当时暂缓的是 Energy trend 内嵌 Cell / Module balance
  图表能力；后续独立的 Cell balance / Module balance 任务中心已分别接入
  `*_read / *_set` 测试权限。生产 API、正式权限、真实设备控制、真实标签写入和
  二进制导出成功态仍不可宣称完成。
- **已确认**：Energy trend 读数指标名以当前前端为准，统一使用
  `--plant-overview-ink-secondary` 次级灰 `12/510`，不随折线颜色改变。

## 2026-12-01 Energy trend 再对线上

- 上一次线上比对仍有遗漏，必须重新按线上组件和真实测试 DTO 全盘核对，不能只
  复查已经完成的视觉项。
- Battery `Max/Min Cell` 与 `Max/Min Temp.` 必须保留并显示对应设备 ID；接口
  同时返回数值数组和 `*DeviceNo` 数组时，不得丢弃设备号或把对象值当成空值。
- Battery / Heater 的指标名称和顺序以线上硬编码图例为准，不能只使用接口短名；
  未知字段才回退 `legendName`。
- 删除当前选中的趋势标签后，应恢复应用标签前的指标并重新查询。
- 折线图需要兼顾高密度数据性能：打开 / 关闭 Metrics 不应产生无效请求；高序列
  数只播放轻量整组入场；刷新失败必须清掉旧折线、事件层、Cell 快照和拆分卡。
- Energy trend 内的 Cell 默认仅 Cell voltage + Cluster SOC、图表权限暂缓、单簇只
  显示 System 等已确认本地规则继续有效，不因本次线上补对而回退；该边界不覆盖
  后续独立的 Cell balance / Module balance 任务中心权限。

## 2026-12-01 Energy trend / Statistics 全幅分隔线

- Energy trend 顶部与 Statistics 顶部两条分割线必须左右通开，从内容列各向
  左右外扩到内容面板边缘；桌面各外扩 `32px`，窄屏各 `16px`，移动端全屏
  `18px`，不得改变图表或 Statistics 布局。
- 两条线最终高度统一为 `1px`，是原 `2px` 的一半。颜色使用不透明
  `--plant-overview-separator-color`，当前深色值约 `rgb(67,67,68)`；不能直接叠
  半透明线 token，避免纵向渐变背景导致上方线看起来更粗。
- 原 `2px` border 必须保留为透明布局占位，可见 `1px` 线用 `top:-2px` 的伪元素
  的 `border-top:1px solid` 绘制，确保分割线减半时不改变图表和 Statistics 的
  内容位置，也不会因 DPR 像素落点产生一粗一细。当前 DPR 1.5 下两条线的实际
  used value 都是 `0.666667 CSS px`，即各占 1 个物理像素。

## 2026-12-01 Cell / 簇 / Statistics 收尾

- Cell chart 数据类别最终为 `Module voltage / Cell voltage / Balance status /
  Cluster SOC / Module balance`。`Balance status` 使用
  `POST /tsd/bat/cell/balance`，选中后显示在主图上方，不覆盖主图。状态轨
  不显示左侧标题，只用一个个水平线段表示连续均衡区间，不使用 0/1 折线。
- Cell 电压浮窗不要再列出独立 balancing cells。参考图 2，顶部显示时间与
  Cluster SOC，下面按模块卡展示 Module Voltage 和两列 24 节 Cell；正在均衡的
  Cell 只在原行使用柔和红色底高亮。Balance 状态浮窗参考图 3，保留固定标题
  `Balance Function`，但不再显示 `CELL / FROM / TO` 表头；每行左侧为 Cell 名，
  右侧显示 metadata 起止时间合并后的单一范围。
- 电芯模块大卡不能有任何外描边、边框或边缘光影，只保留卡片背景；底部圆角
  与上方 Cluster SOC 的 `7px` 一致。描边移到单独的 Cell 小矩形底部。Cell 两列
  均分，中间只留约 `10px`，纵向不要行间空白；均衡背景必须四角都圆，不能只圆
  上方两角。浮窗宽度仍按模块数量使用 `520 / 620 / 720px`。Balance Function
  浮窗按内容自适应宽度，`440px` 只是上限，不能留下右侧空白；body 最大高
  `285px` 并内部滚动，底部贴近当前状态矩形顶部上方约 `8px`，浮窗层级必须高于
  System / Cell / Cells。
- Balance 浮窗第一次出现时不能先画在上方再跳到最终位置；必须先隐藏测量尺寸，
  完成最终坐标后再一起显示。
- Balance Function 不显示 `CELL / FROM / TO` 表头；开始和结束时间合成一段，
  规则与 Fault & warning 一致：开始为完整日期时间，同日结束仅显示时间，跨日
  结束显示完整日期时间，中间使用 `–`。
- Energy trend 要关注轴与曲线的数据密度和加载性能。SVG 绘制点不得随接口原始
  点数无限增长，应按有效像素预算采样并保留尖峰和 null 断线；原始数据继续用于
  hover、浮窗和导出。轴标签按实际宽度自动增减且不能重叠。Realtime 刷新不重播
  折线入场动画，hover 浮窗更新要按帧合并，预取与辅助数据不应增加重复渲染。
- Energy trend 固定读数右上角关闭按钮要做成整体玻璃圆钮，不再是灰色实底；
  X 图标要比原来小一点，当前为 `20px` 按钮内 `10px` 图形。点击关闭必须真正移除
  固定状态，不能被图表拖动捕获重新打开。
- Cell chart 导出使用 `BATTERY_MODULE + bmuSns`，不能按普通 Battery 或 Inverter
  导出。普通 Battery 选中簇时导出附当前 `bcuSn`。
- 多簇 Battery 的簇选择收进左侧 `System / Cell` 切换：默认 System，System
  文字右侧显示小三角，点击后使用系统共享菜单样式，选项至少包含
  `System / Cluster #1 / Cluster #2...`，不得出现大块菜单留白。选中簇后
  上方 System 段直接显示簇名；重新选择 System 后恢复 System。普通模式选择
  System 时不带 `bcuSn`，选择具体簇时才携带该簇。Cell 模式在 Cell 菜单选择簇，
  所有 Cell 与 Cell balance 请求使用同一选中簇；不得单独显示 Cluster Select。
  簇菜单中的当前选中项使用圆形对勾图标，不使用普通勾线。菜单宽于按钮时必须
  由共享 `registerPanel()` 自动向左外移一个 `30px` 圆角，调用处不得传
  `offsetX:0` 关闭自动外移。只有多个簇时才显示簇菜单；0 或 1 个簇时只显示
  System，不出现 Cluster 选项或下拉箭头。
- Cell + Realtime 需要显示最新模块电压、模块均衡状态和全部电芯值，并随 4 秒
  轮询原位更新。
- Statistics 的月 / 年 Grid 必须区分 `Grid purchase` 与 `Grid injection` 两组
  方向柱；Combined 的图例和 hover 读数对应 3 条线 + 2 组柱，共 5 项。
- Statistics 的周期或布局刷新失败时保留上一次成功图表，并显示
  `Update failed · Retry`，不能静默展示旧周期数据。
- 本轮用户明确暂缓的是 Energy trend 内嵌 Cell / Module balance 图表权限；后续
  独立任务中心分别使用 `Cell_balance_read / Cell_balance_set` 与
  `Module_balance_read / Module_balance_set`，两者不得混为一谈。

## 2026-12-01 Battery / Heater Statistics 与固定高度

- Battery 与 Heater 的 Overview Statistics 必须按线上实现补齐，不能只保留旧的 5 项摘要。Battery 使用
  `/tsd/bat/statistic/{subSysId}`，保留总充电、总放电、最近 30 天趋势、节煤、CO2 减排和树木数量；
  Heater 使用 `/tsd/wattmate/statistic/{subSysId}`，保留今日 / 累计的 Solar energy、Grid energy
  与两个 Consumption ratio。
- Statistics 只放与统计相关的信息。软件版本、型号、运行状态、加热功率、系统数量、SOC、
  装机容量等不属于当前统计卡片的数据不要放进底部摘要；删除旧摘要带，不能为了“保留字段”
  重新塞回这些信息。
- 两种设备的外层标题、分隔线、字号层级、透明表面和四组布局与逆变器 Statistics 统一，不新增
  Glass 卡片，也不复用旧的 `plant-overview-device-stats` 摘要样式。
- Battery 使用严格 `1 / 1` 双列，左侧总充放电 / 趋势，右侧三项环保数据横排并配实心图标；
  不能继续使用约三分之二宽度的左栏，也不能让右侧下半区留空。Heater 的 Today / Total
  各自拥有一组圆环和对应数据，左右并列，不共用圆环，也不放在灰色卡片中。
- Battery 左侧再分为“两行数据 / 右侧折线”，不能把数值和趋势上下堆叠。折线末端必须使用
  7px HTML 圆点，保留 `1px` 主题背景色描边；不得让 SVG 非等比缩放把圆点拉成椭圆。
  Battery 右侧三项环保信息保持横向三列，每项内部让 icon 在上、数值和标签在下。
- Statistics 高度必须由布局固定。Inverter 保持 `>1320px / 224px`、`901–1320px / 300px`；
  Battery 与 Heater 内容较少，统一降为 `>1320px / 160px`、`901–1320px / 220px`，同时压缩
  统计标题与内容之间的留白，释放高度
  给上方 Energy trend。逆变器在 1400px 级宽度必须保持四组单行；`≤900px` 才进入顺序流。
- Battery / Heater 的子系统选择继续复用当前实际产品轨与 `subsystem` 深链接；统计请求按当前
  `subSysId` 发出，不能请求或展示其他同类设备的数据。无数据、请求失败与 Retry 必须在固定统计区内可见，
  不改变板块高度。
- Heater 接口能量单位以 Wh 返回，显示前统一换算为 kWh；Battery 接口的总充放电直接按 kWh 展示，
  环保质量使用 kg / t 自适应单位。百分比不写成带空格的 `0 %`。
- Battery 的三项环保图标必须使用用户提供的 `coal.svg`、`co2.svg`、`tree.svg` 几何，不能继续使用
  手绘近似图标。素材按主题色遮罩渲染，保持深色 / 浅色可读。
- Battery 统计中的所有大数值按右侧环保值统一为 `18px / 590`，所有小标签统一为
  `12px / 400`；左侧累计充放电不能继续使用更大的独立字号。
- Battery 的中缝留白要进一步扩大，左半区累计数据与趋势之间的留白要略小；右侧环保信息整体
  左侧内距保持略大。Heater 每个圆环到右侧文字块的间距要明显大于文字内部间距，文字块内部
  标题 / 值 / 标签的间距要更紧，Today / Total 标题顶部必须与圆环顶部对齐。三项指标不能
  使用三个等宽单元格把内容间空白放大，应改为内容宽度轨道并均匀分布，让实际可见列间距
  更小且相等。
- 以上微调只作用于 Battery / Heater；逆变器 Statistics 保持不变。

## 2026-12-01 工作区标签刷新恢复

- 打开多个标签后普通刷新必须保留全部标签、顺序、活动标签和 URL；live 电站 / 工单标题异步加载
  不能作为删除标签的理由。
- 冷启动暂时解析不到标题时，先使用 `sessionStorage` 中保存的标题与稳定标签 ID；不得把当前 URL
  重新创建成新的 `route-N`，否则会出现旧标签丢失、ID 跳号或活动标签变化。
- 只有路由未知、标题从未记录，或已明确标记为 `Plant not found` / `Ticket not found` 的资源才剔除。

## 2026-12-01 Devices 设备排序

- 电站设备顺序是电站级共享数据，Devices 列表和 Overview 设备轨必须使用同一顺序，
  不能再按 Inverter / Battery / Heater 类型自动分组排序。
- Devices 页面允许拖动产品排序；hover 时在产品图片左侧显示拖动手柄。交互参考
  线上 `.handle`，但图标使用 WattDesk 实心面状资源，不使用线上灰色线性图标。
  手柄位置需要下移并与产品图垂直中心对齐，不能贴卡片顶部。
- 排序提交参考线上 `PUT /plant/subSys/sort`，覆盖全部产品的
  `{subSysId, sorted}`，其中 `sorted` 从 `0` 连续递增。成功后保持当前已挂载的
  卡片顺序并同步详情缓存 / Overview，不得整页重绘或用可能滞后的列表响应短暂
  回滚；失败才恢复旧顺序。
- 共享测试电站的真实顺序不得被自动化修改；写请求使用 route mock。
- 比触发按钮更宽的浮窗不能只做边缘齐平：共享 `registerPanel()` 必须先按
  start / end 对齐，再向对应外侧移动面板实际圆角距离；超过视口时再按共享
  `12px` 安全边距夹取。历史、通知、日期、设备更多、账户等浮窗不能用逐页固定
  偏移重复特殊处理；只有显式 `offsetX`、`alignRight` 或已确认特殊定位才能覆盖。
- 设备拖动不能被 DOM 高频换位拖慢：拖动中的卡片留在列表内使用绝对定位和
  `translate3d()` 跟随指针，列表只移动同高占位符；松手后一次性落位并提交。
- 拖动卡片不能在经过变换的祖先中使用 `fixed`，否则提交时会重复计算坐标并向
  右下跳动。松手吸附只允许纵向变化；拖动卡片与占位符必须使用不透明面板背景，
  卡片重叠时不能透出下方内容。
- 排序换位必须有平滑的渐入渐出：当占位符跨过卡片中线时，邻居卡片从旧位置
  以共享 `280ms` FLIP 位移移动到新位置，并从约 `.72` 透明度柔和恢复到 `1`；
  源卡松手后也平滑吸附到最终槽位，不能瞬跳或硬切。
- 源卡松手后到落位动画结束前，必须保持绝对定位、拖动态和占位符；不能提前
  恢复文档流，否则源卡与占位符会同时占高，并让关联设备先跳到列表底部再回弹。
- 设备行分割线在拖动和换位过程中不能突然消失或出现。每张卡片常驻绘制边界线，
  首行与占位符邻接状态只切换透明度，并复用共享 `wd-edge-opacity` 的 `220ms`
  过渡；拖动的浮动卡片不绘制随自身移动的分割线。
- 拖动性能要求拖动开始时缓存卡片集合与中线位置；每帧只更新源卡 `transform`，
  不重复查询列表或读取所有卡片布局。只有实际跨过卡片中线时才测量一次并启动
  邻居 FLIP，避免大量设备时出现卡顿。

## 2026-12-01 Energy trend 拆分布局与浮窗

- 全屏拆分图必须按数量自适应：1 张占满整行，2 张等宽均分，更多图使用两列，
  奇数最后一张跨整行；纵向可用高度在行间均分，卡片高度一致并撑满到底部，
  不能保留基础 `244px` 高度造成底部空白。
- 拆分卡读数浮窗必须保持共享玻璃材质，不能透明；内容更新不得删除材质宿主。
- 全屏浮窗要留在 hover 竖线旁边，不能跑到图表外缘，也不能吸到底部。纵向在图表 /
  拆分卡内居中；横向根据曲线走向选择另一侧，主图和多指标拆分卡约 `10–12px`、
  单指标拆分卡 `6px` 安全间距。
- 拆分卡 hover 不能出现黑色边框。
- 主图与拆分图的数据线统一使用较细的 `1.6px` 非缩放描边。
- Battery / Heater 的 Metrics 浮窗不要分组，使用一个窄的单列列表向下排列；
  指标名称和顺序参考线上，Inverter 的四列分组规则保持不变。这两类设备的折线
  读数也不分组，使用同一顺序的单个纵列。
- Battery / Heater 的折线读数要按内容自适应，不能沿用 Metrics 菜单的固定
  `340px`；目标宽度约为 `220–280px`，中间只保留必要间距，所有指标名完整。
- 首屏只显示接口 `defaultShow` 指定的指标。菜单默认勾选与实际折线必须一致，
  不能先画出接口返回的全部序列，再等下一次交互才收敛。
- 较长标签在选中、取消或快速连续切换时，文字必须始终保持单行，不能因为宽度
  动画的中间帧折成两行，也不能与右侧设置图标重叠。
- 电池 Metrics 窗口不要再全部单列：重要或独立指标占整行；相邻同类指标两两
  等宽排列，例如 CCL / DCL、Max / Min Cell、Current / Voltage、
  Max / Min Temp、Total Charged / Total Discharged。
- 电池还要提供线上已有的电芯图表：系统选择进入带 `(Cell)` 的条件后显示逐节
  电芯曲线，可选择模块、模块电压、电芯电压、模块均衡状态和簇 SOC；单次最多
  选择 3 个模块，默认为 Cell voltage + Cluster SOC。
- Energy trend 的系统选择放在指标按钮左侧。只有 System / Cell 两个条件时
  使用共享切换组件，超过两个条件才使用共享下拉；宽度自适应，不能使用页面私有
  按钮或浮窗样式。
- 系统切换应放在最左侧，指标按钮紧随其后；切换时控件不能重建或闪烁，
  `Metrics / Cells` 文案和宽度需要自然过渡。Cell 菜单上下选择框样式统一，
  模块固定三列，并始终保留最后点击的三个。
- Energy trend 系统 Select 必须使用共享 compact 字体，不能出现浏览器默认大字；
  总览下拉默认左缘与 trigger 对齐。通用浮窗按语义选择左缘、右缘、外侧圆角
  偏移、居中 tooltip 或同宽布局，页面不要继续写零散像素修正。
- Overview 的设备和 Energy trend 选择必须按实际产品实例组织，不按
  Inverter / Battery / Heater 类目聚合。当前电站有多台电池时，每台 Battery
  单独出现在设备轨中；选中某台后只允许它自己的 System / Cell 切换，并同步
  `subsystem` 深链接。Devices 页中的产品列表就是同一组独立产品。
- 电芯图表和其他趋势表格没有数据时，占位内容必须在完整图表区域上下居中；
  Cell、普通趋势和拆分图空态统一使用共享内距和垂直偏移参数。

## 2026-11-30 日终规则索引

- **归档依据**：仅使用当前可访问对话、当前工作树差分、运行代码、专项测试和现有
  文档；未访问到的并行对话不补写、不推断。
- **今日新增 / 修改的长期规则**：Energy trend 的 Metrics / 读数 / 时间轴 / Fault /
  全屏 / 分图 / 空态；共享 popover 的 Esc 层级消费；共享滚动轨道外槽与上下回弹；
  Statistics 零值显示；以及当前文档中已确认的认证、账户、API、Plants / Devices、
  Site details、Service Ticket、Cell balance 和通知边界。
- **今日最终覆盖**：分图只属于全屏；退出全屏清空分图；主图与所有有数据的拆分卡
  共享时间轴和 hover 索引；Fault 固定 `28px` 并让多泳道变细；成功空态与清空全部
  指标使用 Reset，真实请求失败才用 Retry；读数自适应 1–4 列且完整显示。
- **明确禁止恢复**：Energy trend 假分段 / 隐藏折线、读数截断或 `+N more selected`、
  Fault 轨道随报错数量增高、普通 Overview 常驻拆分卡、全屏硬切、再次点击标签不
  取消、清空指标后没有 Reset、popover 的 Esc 同时关闭下层全屏。
- **未决边界**：生产 API、正式权限、真实设备控制、真实标签写入与二进制导出成功态
  仍不可宣称完成；这些边界继续以 [API-INTEGRATION-PLAN.md](./API-INTEGRATION-PLAN.md)
  和 [ENERGY-TREND.md](./ENERGY-TREND.md) 为准。

## 2026-11-30 Energy trend 最终交互

- 删除可见的 `Energy trend` 标题和标题旁全部参数色点 / 文字。
- 该控制行的最终顺序由 `2026-12-01` 覆盖：系统切换存在时固定在最前，
  `Metrics / Cells` 紧随其后；指标按钮使用折线图图标和右侧下箭头，不显示数量。
- 导出与全屏按钮不再使用同一内部分数：下载 / 导出使用 `20px`，全屏使用 `13px`，通过不同图形盒补偿 SVG 内边距后达到一致光学大小。
- 标签新增入口必须是纯加号，不能再显示带实底方块的 add-tag 图形。
- 标签胶囊与新增按钮默认使用共享玻璃，按钮之间固定 `8px` 间距。选中态改用
  共享灰色实底按钮，参照蓝色 / 红色实底按钮的光学与阴影规则；标签文字和设置
  图标固定为白色。选中标签内的设置按钮使用 `16px`、更简洁的实心设置图标。
  未选中标签与新增按钮文字必须使用 `--wd-label-secondary`，并与当前未选中的
  `Overview / Devices / Site details` 页签文字颜色一致，不能继续使用 72% 主墨。
  点击已选中的标签再次点击必须取消选择，并恢复套用标签前的指标；保存编辑时
  继续保持选中。标签滚动容器上下各预留 `16px`，不能裁切实底按钮阴影。标签
  宽度变化必须平滑动画，不能瞬跳。该规则覆盖此前灰玻璃底、`4px` / `10px`
  间距、64% 主墨实底和 12px 细节设置图标，以及 2026-11-27“标题旁保留参数
  标签”的旧要求。
- 标签新增按钮必须与标签胶囊同高，当前统一为 `28×28px`；新增按钮与标签之间
  继续使用 `8px` 间距。
- 标签切换必须一次点击生效；整颗胶囊（含 padding、选中底色和玻璃边缘）都是
  点击命中区，不能只有内部文字按钮可点。
- 标签切换时不能抖动：标签条目、玻璃材质和新增按钮必须保持原 DOM，只原位切换
  选中状态与编辑按钮；宽度变化才使用共享动画，不能每次点击重建整排标签。
  标签不能叠加共享玻璃的 hover / press 缩放，否则会出现先变长再收缩。
- `Metrics` 菜单必须还原线上截图中的四列卡片布局：卡片等高，直接指标整行，
  相电压 / 相电流等子项按线上原分组并排；行内不再重复显示序列色点和单位。
  `Clear / Select all` 两个动作统一使用共享中性玻璃按钮，不能保留页面私有
  实底样式。菜单只显示共享滚动轨道，不得同时出现第二条原生滚动条。
- `Metrics` 菜单的指标行文字使用线上 `defaultInverterLegends.ts` 定义的
  alias / name；序列颜色也使用该文件的原始颜色，不能继续按本地哈希从色板
  取值。每组标题恢复线上语义图标，组顺序为 PV、Genset、Grid(Meter)、
  Backup Load、Status、Battery、Inverter AC、Grid Load、Grid-Tied Inverter。
- Metrics 与 Tag 选择器中的已选指标复用页面页签的选中样式：`Fills/Primary`
  填充、主文字色和 1px `Labels/Quaternary` 内描边，不再使用旧的 `#606060`
  深灰底白字。
- 指标卡片必须按机型和能力条件显示：PV 按 `pvList`，Genset 仅
  `tsdType=5/6/7`，Battery 按机型单双电池规则，Grid-Tied Inverter 仅在
  六 CT 计量模式且图例存在时显示；不能因为接口返回字段就默认全部展示。
- 单电池时标题固定为 `Battery`，不显示重复的 `Power` 行；双电池
  `tsdType=7/12` 时才拆分 `Battery #1 / Battery #2` 并保留各自的 Power 行。
  多电池重复字段必须同步同一字段下的所有可见行。
- Metrics 菜单桌面宽度上限收敛为 `1150px`，从 Metrics 触发点向右展开，再按通用浮窗规则向左收一个 `30px` 圆角距离并保持在工作区内，不能贴视口左缘或接近工作区全宽。卡片不画描边，底色使用 5.5% 中性墨以保留可见底界；`Clear / Select all` 左侧与首张卡片内容左缘对齐。组标签与
  组头图标统一使用 `Labels/Secondary` 色，不得使用更浅的 Tertiary。组标签使用
  `11px / 590`，右侧选项使用 `13px / 510`；所有 `Power / Voltage / Current`
  和 `Inverter_GridL1/L2/L3` 等文字必须完整显示，不得出现省略号。
- 图例分组必须优先使用接口 `groupName`，不能被旧本地字段规则覆盖：
  `Inverter Frequency` 属于 `Backup Load` 第二行，`Grid Frequency` 才属于
  `Inverter AC` 第三行。Genset 在 `dgLight=0` 时必须隐藏；单电池
  `bat2PowerTotal` 必须命名为 `Battery Total Power` 并位于 Battery 卡首行。
- Tag Add / Edit 弹窗统一使用 `640px` 共享窄版宽度；窄视口以
  `calc(100vw - 40px)` 收边。两者删除说明副标题；Edit
  左侧标题图标改为编辑铅笔，Add 使用
  加号，统一标准中性标题图标底托；Tag 标题内 glyph 要比普通 Modal 小，固定
  `18px`，不能继续使用 `22px`。Tag name 使用共享 Adaptive 字段，打开弹窗
  不自动聚焦。选择卡片与 Metrics 菜单共用无描边卡片、图标、字号和选中态；
  滚动条占用卡片外部的独立右侧槽位，不能压进 host 或 viewport；该位置必须由
  `createScrollFeedback({railGutter:4})` 统一计算为 `right:-14px`，不得每次在
  页面写局部负偏移。选择区必须启用共享顶部 / 底部回弹，不能仅保留静态滑块。
  选择区最多展示
  两整行卡片，并按其真实行高裁切，底部不得默认露出被截断的半张卡，也不要在
  卡片结束后再增加额外底部留白。弹窗内卡片必须按自身内容高度贴合，不能被同排
  较高卡拉伸出一块空白底面。Edit 的
  `Delete` 放在标题栏右侧关闭按钮前，底部只保留整体居中的 `Cancel / Save`。
- 日期选择器日历下方必须保留 `10px` 净距，不能与下方分割线贴在一起。
- Energy trend 的底部时间缩放条按 Inverter settings 的 SOC 双端范围条复用：
  `24px` 透明命中区、默认 `4px` / hover 或 focus `8px` 线高、`16px` 共享玻璃
  双端手柄、点击最近端点、连续拖动、松手提交、SOC 式键盘步进和跟随时间浮窗。
  唯一色彩调整是选中区间使用中性灰，不得使用 SOC 的蓝色填充。
- 下载图标视觉偏小、全屏图标偏大：分别使用 `20px` 与 `13px` 图形盒，使二者
  光学尺寸一致。绘图区下移 `7px`，让图表框上下留白约 `7 / 8px`；缩放条保持
  `top:8px`，时间标签回提到 `top:14px`，缩放条到时间约 `5px`。标签行下外边距
  `4px`，胶囊与新增按钮横向间距 `8px`。
- 时间范围条 hover 放大不能瞬时完成：`4px → 8px` 与圆角变化统一使用共享
  `360ms` ease-in-out；SOC 范围条也复用同一共享节奏。
- 图表读数浮窗不能随鼠标上下移动；完整列出所有选中指标，不能截断或显示
  `+N more selected`。读数按 Metrics 卡片分组，组顺序和组内字段顺序与 Metrics
  保持一致。列数按数据量自适应：少量数据 1–2 列、中等 3 列、全选等密集数据
  最多 4 列；同一组数据过长时允许跨列续排并重复组头，不能留下参差空白。浮窗优先放在图表上方、横向限制在
  绘图区内，避免被左侧内容裁切；高度上限为视口可用高度，不能遮住当前时刻竖线。
  时间使用站点格式 `YYYY/MM/DD HH:mm:ss`，指标名使用线上完整 `name`，必须
  单行显示且不得省略。
- 主折线保留线上字段语义色；深色模式使用
  `oklch(from 原色 max(l, 0.64) c h)` 和 `.82` 不透明度，对每个语义色单独
  保证最低亮度并保留原色相、饱和度，不能统一混白、整体提亮或降低为灰色。浅色
  模式直接使用原色并保持 `.72` 不透明度。交点色点保持完整颜色。
- 左侧指标名使用共享 `--plant-overview-ink-secondary` 灰阶 `12px / 510`，
  不能使用纯黑/纯白或过浅的 Tertiary。读数十字竖线
  使用 `1px` 主文字色实线、透明度约 `.72`，不能用虚线；鼠标离开绘图区后立即
  隐藏，不能残留在最左侧。左侧序列色点 `8px`、无阴影、只保留 `1px` 细描边。
  图表几何使用非等比 SVG 缩放时，折线交点的屏幕形状必须仍为正圆，不能出现椭圆。
- 全屏图标切换时共享玻璃圆底不能消失；图标状态只替换 glyph，不得清空按钮宿主里的 Glass Surface 材质节点。
- Energy trend 的 Fault 叠加删除可见标题和灰色底部，只保留真实红 / 橙事件区间
  条；没有可见事件时不保留空白行。时间重叠的多个报错要分到不同泳道并向下展开，
  不重叠事件复用空余行；同一时刻、时长为零的多个报错也必须逐条分行，不能叠成
  一条，每行有轻量虚线引导。Fault 区域总高度固定 `28px`，多条报错只能在原高度
  内变细，不能让轨道增高或推动折线和 Statistics。
  Fault 事件浮窗左侧的 `Started / Ended /
  Device` 等字段名与右侧值统一使用主文字色，不能使用灰色。事件浮窗必须放在
  线图上方；打开时折线读数、十字线和固定状态必须消失，悬停事件条期间不得重新出现。
- 点击任意分图图标时必须直接进入全屏，同时创建对应拆分图。所有拆分图与主图
  共享同一时间域和唯一时间轴；hover / focus 任意一张有数据的图时，全部有数据的
  图都要同步到同一时刻并显示各自的浮窗。拆分卡不能再各自维护独立时间状态。
  时间轴标签与拆分卡之间必须留出净距，不能压住卡片标题。
- 拆分卡右上放大 / 关闭图标需要比原来略粗，组指标浮窗继续收紧；Status 图中的
  报错区域需要与主图一致保持固定总高度，多条报错在内部变细，不能在拆分视图里
  重新撑高或退化成一条。
- Energy trend 退出全屏的动画卡顿、不自然、不连贯。进入可保留约 `200ms`
  轻缩放与 `7px` 模糊；退出不得再缩小，只允许在 `120–160ms` 内原地交叉淡出，
  真实 section 先恢复进原布局。不得对大画布逐帧 blur、位移、非等比压缩或等动画
  结束才切换布局；减少动态效果模式下直接切换。用户已确认当前“只淡出、不缩小”
  方案通过，后续不得恢复退出缩放。
- 导出请求期间，下载图标与转圈必须使用蓝色高亮且保持完整不透明度，不能继承
  disabled 的浅灰。
- 统计曲线的所有设备类型都要避免数据重合：同单位指标共享缩放；相近曲线自动
  分配不同竖向位置并适度压缩振幅；Cell 的 24 条电压线也必须各有层次。折线需
  平滑，Inverter、Battery、Heater、Cell 使用同一规则，读数仍显示原始值。
- 非全屏 Overview 不保留拆分图。点击分图图标直接进入全屏拆分查看；关闭全屏后
  必须回到只有一张主图的普通视图，不能继续显示拆分卡或保留分图操作状态。
- 周期按钮不得把同一天显示成起止两天：完整日显示 `Today / Yesterday / Nov 29`，
  完整月显示 `Nov 2026`，完整年显示 `2026`。前后切换必须按日、月、年日历单位
  计算，不能按毫秒跨度平移。时间轴首尾必须取查询区间的精确边界，日内显示
  `HH:mm:ss`；年和月等跨日范围的首尾标签也显示秒，右端必须是真实最后时刻。
- 设备换机标记的图标放在折线绘图区垂直中心，竖线贯穿绘图区。
- 时间缩放条手柄被选择或移动后不能出现黑色外圈；焦点反馈使用既有玻璃态、轨道
  高度与时间浮窗。
- 页面刷新加载不能先显示一条位于错误位置的缩放条，再在折线出现或 Fault / 换机
  数据返回时整体跳一次。标签行、时间轴和图表占位必须从首帧保留；加载期间不显示
  可交互时间轴；主时序与辅助数据合并后首次提交图表；Fault 事件条必须使用不参与
  布局的叠加层，不能改变图表、缩放条、标签或 Statistics 几何。
- 使用详情缓存刷新时，后台接口校验不能再次替换整个 Overview。Energy trend 和
  Statistics 已显示后不得先消失再出现；无结构变化时原位更新，只有设备结构或
  Plant 身份变化时才重建页面。
- 趋势首次加载超过 `700ms` 必须出现可读加载文案；Fault / 换机辅助请求最多等待
  `1200ms`，不能因为它们响应慢而让已经返回的主折线一直藏在 skeleton 后。
  请求失败必须显示错误文案和 `Retry`，不能只显示空白绘图区。

## 2026-11-30 Statistics 零值显示

- Savings 四项金额全部为 `0` 时，不显示任何实心最大值端点；四行都保持普通空心端点。只有真实最大金额大于零时才显示实心端点。
- Current state 在格式化前将绝对值小于 `0.05` 的功率归一化为零，显示 `0.0 kW`；不得出现 `−0.0 kW`。正负号只用于格式化后仍为非零的值。
- Statistics 的 Today 周期触发区 hover / focus 时不再出现内部灰色小胶囊底；只保留外层 36px 共享玻璃控件和文字、图标颜色变化。左右翻页按钮的反馈不受影响。

阅读优先级：本文件顶部的 `2026-12-01` 日终规则索引及同日专题章节优先，其次是
`2026-11-30` 的 Energy trend 最终交互与 Statistics 零值显示；再往前是
`2026-11-26–27` 两日最终规则。账户、通知、API 能力和已实现范围如与早期基线
冲突，分别以 `AGENTS.md`、`DESIGN-SYSTEM.md`、`PROJECT-STATUS.md` 与
`API-INTEGRATION-PLAN.md` 的当前章节为准。

## 2026-11-26–27 两日最终规则归档（当前有效）

本节是 2026-11-26 与 2026-11-27 两日规则的总索引，只记录最终确认方案。未在本次可访问对话、当前工作树、
运行代码、专项测试或已落盘文档中出现的要求不补写、不推断。

- **全局工作流**：按线上版优化必须先读 [线上版对照与接口核查](./ONLINE-PARITY-AUDIT.md)；线上源码只看 `Source online/desk-v4`，不得修改或据此操作正式环境。默认仍是 local-only 和测试 API；生产 API 只有用户明确执行 API-10 后才可访问，发布仍只在用户明确要求时执行。
- **2026-11-26 基础设施与共享控件**：`.wd-edit-field--adaptive` 是 Inverter settings 风格共享文本 / 数字字段；`.wd-dialog-actions` 是设置式弹窗唯一底部操作栏。Primary / `danger-solid` disabled 固定 `.48`，不响应 hover / focus 的 tint 或缩放；浅色可用态使用 `4px / 10px / .18` 抬升投影和 `.08` contact shadow。普通标题弹窗使用 `22px` 业务图标，确认弹窗使用顶部 `64px` 图标位。
- **2026-11-26 账户与认证基础**：账户浮窗固定约 `272px`、左对齐并只显示 `48px` 头像 / 姓名 / 邮箱；`Edit Profile / Download APP / Modify Password / Logout` 使用用户提供的语义图标。资料、头像上传、密码和 Logout 按测试 API 流程实现；职称只读 `position`。认证覆盖登录、找回密码、注册、法律弹窗和移动端，输入统一 Adaptive 字段 / Select；公开认证请求不得先自动登录。
- **2026-11-26 测试 API 与 Plants 稳定性**：继续使用现有 `preview-start.cmd / 4173`，不为本地测试另起第二套服务。测试会话与最近 Plants 数据跨刷新恢复；首次无缓存才使用表格内骨架，重载不得先清空表格或闪整页 Loading。Overview、Devices、Plant info、统计和 Operations 按测试接口逐项接入，失败时保留既有成功快照。
- **2026-11-26 Site details 编辑与地图**：六类下拉统一 Adaptive Select；Address、Grid price、Plant name 复用 Inverter settings 字段语言。Select 浮层默认 `200px`、右缘外扩 `30px`、顶部 `8px`；标题输入外壳 `44px / 22px`、textarea `42px` 透明。地图为单响应分区模糊、方括号 bbox、zoom `13`、隐藏道路名，浅深主题独立预加载并 `620ms` 交叉淡变；浅色定位点保留共享玻璃盘、蓝芯、呼吸、aura 与双波纹。
- **共享组件与交互**：继续优先复用共享页头、Adaptive 字段 / Select、分段控件、switch、Modal、Glass Surface、图片预览、时间标签和滚动反馈。二值设置不得用 On / Off 分段代替 switch；自定义 Glass 浮层必须登记 `panel._wdFade`；可浏览列表默认启用共享上下回弹。标准 Modal 内容增高 / 收缩统一使用共享 `280ms` 可中断高度动效，普通标题弹窗使用 `22px` 语义图标；法律弹窗继续使用共享标准标题图标，不设特殊规则。所有共享滚动 viewport 都必须添加 `.wd-scroll-feedback-viewport` 以启用 `overscroll-behavior:contain`，即使 `elastic:false` 只关闭回弹也不能漏掉滚动链隔离。视觉修改必须在用户实际打开的预览标签中复核。
- **Home 与 Plants**：Home 的 Following 必须读取测试 `/v2/plant/focus` 收藏集合；Sites online / Needs attention 使用真实状态计数并进入对应 Plants 筛选。Plants 默认排序固定为“收藏组在前、普通组在后”，两组内部都按 `Last update` 从近到远；官方 Company 树与 Company 列能力必须保留，但 Company 列默认隐藏，只允许用户从 Columns 菜单临时显示。空名称或字面量 `?` 只显示单一 22px 圆形问号按钮，不得追加 info 图标，hover/focus 仍打开可移入说明浮层。列表刷新先恢复最近成功数据再后台校验，不能先显示整页 Loading 或让表格跳变。
- **Devices 与设置入口**：Devices 的 Add / Rename / Replace / Unbind / Firmware 走测试流程，破坏性操作先确认。Add 的有效 SN 自动带入设备名与 Check code 要求，错误紧贴 SN 字段并触发共享红色 invalid 状态。Inverter settings 处于本地配置预览，不接配置写入 API，但设备页设置按钮必须真实打开 route-backed 设置页面，不能只显示提示。
- Inverter / Heater 在 Devices 行内的 `Check code` 默认直接显示真实四位明文，
  不再使用圆点遮罩；Add / Replace 校验和 Inverter settings 门禁继续读取同一值。
- **Plants Overview**：Energy flow 保持透明空舞台；Energy trend 使用真实测试时序和完整加载 / 空 / 错 / 刷新状态，不再恢复假模式或隐藏折线；Statistics 保持 `Day / Month / Year / Total` 与月 / 年 `Separate / Combined`。完整边界见 [Energy trend 功能契约](./ENERGY-TREND.md) 与 Plants 页面 README。
- **Statistics / Self-powered**：来源、扇区、百分比、标签、引导线和热区共享同一降序槽位；直接来源电量读取 `solarToHomeKwh / batToHomeKwh / gridToHomeKwh`。三项直接字段都存在且总和为零时必须全部显示 `0%`，不得把 100% 余量补给 Grid。Self-powered 指标只计入 Solar + Battery，Grid 始终排除；本地合成拆分只在没有直接来源明细且家庭用电大于零时兜底。
- **Fault & warning**：Overview 与 route-backed 弹窗共用事件 DTO 和代码徽章；Overview 显示全部 Ongoing 事件，以自适应高度、通栏直角 hover 和底部渐变遮罩呈现，不再使用内部滚动；弹窗默认 `All systems`、Ongoing 在前、Closed 月份默认折叠。完整弹窗、排序、键盘和接口边界见 [Fault & warning 功能需求](./FAULT-WARNING.md)。
- **Cell balance**：`/cell-balance` 使用同一列模板的 Ongoing / Finished 可折叠任务组；标题 `36px` 高、左侧实心三角，正文无表头、默认透明并在 hover / focus 时显示 10px 圆角。BMS SN 完整显示，Plant 右留白 `36px`，Actions 左对齐且操作按钮统一 `80px`，状态文字 `12 / 590`。标题保持原全宽位置，只有任务内容区固定最大 `1180px` 并居中。不得恢复顶部三项汇总、独立 Ongoing 卡或表头；End 必须危险确认，写后静默刷新。[Cell balance 页面 README](../design-preview/src/pages/cell-balance/README.md) 是该页布局与交互的权威入口。
- **通知中心**：铃铛使用真实未读 / 列表 / 已读测试接口，支持三类筛选、全部已读、稳定 500px 列表视口、空 / 错 / Retry、已读明暗区分和共享玻璃退场。蓝色未读角标内数字始终为白色；`Mark all as read` 跟随共享中性按钮默认文字色，不得单独变蓝。工单通知进工单详情，固件通知进对应设备；自动化不修改共享通知数据。
- **Service Ticket**：列表、详情、权限、工单 / 回复写入及附件上传使用测试 API；所有写后刷新必须保留旧内容和滚动位置，不得闪回整页骨架。图片附件在当前页打开共享预览，左右与上下方向键都必须循环切换，关闭预览时移除 document 级键盘监听；安全文本 / PDF 新页打开，Office、ZIP、HTML 和未知二进制下载。列表骨架必须使用共享 `service-card` profile，占位按真实卡片 `18px` 内距、标题 / 摘要 / 分隔线 / Footer 坐标绘制，不能复用从 `0,0` 开始的通用 `text` profile。完整行为以 [Service Ticket 页面 README](../design-preview/src/pages/service-ticket/README.md) 为准。
- **Site details**：当前可见页是 `/plants/:id/site-v2`，旧 `/site` 仅为隐藏兼容路由。桌面左右列独立向上堆叠，移动端顺序为 `Energy → Installer → Owner → Picture → Visitor`；Plant picture 使用共享图库 / 预览与 hover 删除按钮，Add / Remove owner 使用测试接口并在弹窗内给出真实成功或错误反馈。完整契约见 [Site details 页面规格](./SITE-DETAILS.md)。
- **认证与账户**：认证页面共用无登录壳层和单一状态机；输入、Select、按钮、Modal、法律弹层和移动端布局继续使用共享组件。登录、验证码、重置密码、注册、公司 / 国家查询只经受控测试 API；密码不得进入工作区快照。密码规则至少 6 位且含大小写字母和数字；公司 ID 六位后自动查询，成功直接下一步；Country 触发框自身可输入搜索；法律弹窗 Agree 勾选、Disagree 清除协议。测试会话以 `localStorage` 为主，仅在 localhost / 127.0.0.1 镜像同源 Cookie；刷新、改代码刷新和同一浏览器新标签不得重新登录，登出、切换样例或鉴权失效时两处同时清理，正式域名不得启用本地自动会话入口。自动化不得随机建号、发送真实验证码或重置真实密码；详细最终交互见 `design-preview/src/pages/auth/README.md`。
- **明确废弃**：扫码登录与 `/login/qr`；Energy trend 的隐藏折线 / 假模式切换；Cell balance 顶部三项汇总和原版表格直译；通知旧浮层；Site details 第四个页签与 `Site details 2` 名称；Service Ticket 写后清空详情；按固定来源 ID 绑定 Self-powered 标签；Site details 旧 `variant:"form"` / `.site-details-input`；设备弹窗右对齐操作栏和固定不可增长按钮；`.68` disabled；浅色地图定位点“无玻璃、无动画”旧终态。上述方案不得从旧代码、历史文档或备份恢复。
- **未决边界**：Energy trend 已完成标签读取 / mock 写入、二进制导出、全屏、换机标记、Fault 叠加、实时轮询和分图交互；Cell balance 真实写操作仍只经 mock 验证；生产 API、正式权限、未经单独验收的设备控制和硬件状态仍不可宣称完成。本次未访问的其他并行对话不在归档范围。

## 2026-11-27 登录注册最终收口

- 登录与密码兼容页始终同时显示邮箱、密码、协议和提交按钮；找回密码始终完整显示邮箱、验证码、双密码及底部操作。密码至少 6 位并同时包含大小写字母和数字；邮箱失焦校验格式；确认密码必须一致。
- 公司 ID 输入满 6 位后自动查询一次，成功直接进入下一步；失败只显示一条内联错误，修改后自动重试或手动 Next。不得在字段和表单状态区重复报错。
- Country 等长列表使用共享 `searchable` Select：默认淡色 `Select country` placeholder，focus 后 placeholder 消失并直接成为输入框；输入即时过滤。浮层内不得再放第二个搜索框，宽度与触发框一致、左缘对齐，最大高度约 `320px`，使用共享滚动反馈。
- 三个专业注册步骤标题顶部基线一致；Company ID / Company info 可固定底部操作区。管理员资料页不得产生内部字段滚动，应优先一屏放下并允许按钮下移；`Position` 与 `Telephone` 同一行等宽。
- 登录协议行到主按钮使用 `--auth-consent-action-gap:16px`，不得退回 8px。管理员资料页成对短字段使用等宽两列；其余过长字段用整行。
- 法律弹窗继续使用共享标准标题图标，右侧关闭按钮必须可见。正文滚动轨道占用独立右侧槽位，不覆盖正文；Agree / Disagree 固定在弹窗内，Agree 同步勾选、Disagree 清除触发页面的协议。
- 登录 footer 全部文案统一字号和较深次级色，版本固定 `Cloud Version 2.0.1`；Download APP 弹窗同时显示 WattDesk logo 与文字，并使用原始二维码。
- 本轮废弃：协议后额外 `8px`；所有专业步骤固定同一按钮底边、管理员资料内部字段滚动；浮层中的第二个 Country 搜索框；公司 ID 双处重复报错；滚动条覆盖正文；公开认证请求自动登录测试账号。

## 2026-11-27 Energy trend 线上功能本地化

- Plants Overview 的 `Energy trend` 不能再保留“后续统计阶段接入”的占位文案；
  必须参考线上真实折线模块，并保持当前 WattDesk 的画布、排版、玻璃、语义颜色、
  动效和深浅主题。
- 需要真实呈现所选设备的时间序列，支持默认指标、多指标图例选择、系统选择、
 线上 12 个时间预设 / 自定义时间范围、Realtime 4 秒轮询、前后周期、
 hover / focus / 点击固定读数、键盘检查、拖动缩放、Reset、全屏和二进制导出。
- 首次加载、空数据、接口失败与重试必须有真实可见状态；接口成功但当前范围没有
  读数时使用 Reset，回到 Today、清空缩放和当前标签、恢复默认指标后重新查询；
  指标全部取消时也必须提供 Reset。接口失败才使用 Retry。已显示数据后的刷新保留
  旧图并静默更新，不能闪回整页骨架。
- 测试 API 的 Inverter `{time, series}` 与 Battery `{xaxis, yaxis}` 两种 DTO
  必须由 adapter 统一，页面不得直接依赖原始字段。
- 线上标签方案必须支持读取、选择、新增、编辑和删除；设备换机标记、Fault
  叠加与实时轮询必须接入页面。测试环境标签写入、导出成功态和异常态通过 mock
  验证，不得为验收修改共享测试数据或伪造成生产能力。
- 本条覆盖此前 Energy trend“只保留假模式切换并隐藏数据折线”的历史要求；旧
  `All / Default / Battery / Frequency` 与数据线隐藏状态不得恢复。
- 标题旁的设备名 / 时区来源文字必须删除。该条中的“参数标签保留在标题旁”已由
  2026-11-30 最终规则覆盖：标题和标题旁参数行全部删除，当前指标由 Metrics /
  Cells 控件与图表读数表达。
- `Metrics` 弹层必须按线上原始分组和样式实现，不能只是一列平铺选项；需要查看
  `ChartsHeaderNew.vue` 的组卡片、组图标、选中实底和批量操作。
- 图表下方必须有可拖拽的缩放条及其交互，不能仅依赖图表区域刷选。
- 图表 hover 浮窗使用当前 WattDesk 静态 Glass Surface、语义字色、固定图表内
  垂直位置、自动多列和站点日期时间格式；不得复用旧 `e-tooltip` 灰色底板。
- 隐藏的 `plant-overview-trend-status` 状态句必须删除。
- 当前用户补充要求：Energy trend 功能不完整、样式与交互未对齐、全屏样式遗漏。
  因此本次必须同步补齐所有可确认线上能力，并按 WattDesk 共享控件、深浅主题、
  语义色、Modal、滚动和响应式规则重新收口，不能只补按钮或静态样式。
- 逆变器分组小图需要支持指标菜单、整卡放大 / 还原、关闭和拖拽排序；Fault
  轨道按真实事件区间显示 Fault / Warning 色，换机记录使用线上原始标记资源。

## 2026-11-27 Cell balance 本地化

- `Cell balance` 页必须参考线上任务中心的功能需求，但不能照搬线上旧视觉；最终界面要符合当前 WattDesk 的共享页头、字体、语义颜色、按钮、Modal、滚动与深浅主题。
- 用户明确否定了首版“原版表格直译”和后续独立 Ongoing 卡片。最终 Ongoing 与 Finished 共用同一套可折叠分组、列模板与对齐线；正文不显示表头，空 Ongoing 显示简洁空态。
- 顶部 Ongoing / Finished / Latest activity 三项汇总条已经由用户明确要求删除，不得恢复。
- Ongoing 和 Finished 都采用参考图的折叠分组样式：标题有浅色圆角背景，高度保持紧凑的 `36px`，左侧实心三角表示展开状态，右侧显示数量，点击标题可以折叠 / 展开。
- 分组下任务列表默认没有背景，不显示表头；每个任务是一行透明列表项，hover / focus 时才出现圆角矩形背景，点击整行打开详情。
- Ongoing 不得使用独立卡片或特殊样式；它必须与 Finished 使用同一套列宽和同一对齐线，唯一区别是最后一列显示 Pause / Continue / End 操作，而不是 Ended 时间。
- Ongoing 与 Finished 都必须保留清楚的 Plant 列，不能因为强调 SN 或操作而丢失电站信息。
- 列比例必须优先保证 BMS SN 完整显示；BMS 与 Plant 之间的无效空白不能过大，Plant 列后保留明确空白；Cycle、Status、Created、Ended 等后续列适当收窄，保持整行可扫描。
- Actions 列中的 Pause / Continue / End 必须从该列左侧开始对齐，不能继续贴最右侧。
- Actions 列内同一行的 Pause / Continue 与 End 必须宽度一致，当前固定 `80px`，不能因文案长度不同形成大小不一的按钮。
- 状态胶囊内的文字要在现有基础上缩小，当前固定为 `12 / 590`，胶囊高度和语义色不变。
- 页面标题必须保持共享全宽页头的原位置和原 `24px` 内距；固定最大宽度只作用于标题下方任务内容，内容区最大 `1180px` 并在工作区居中，宽屏左右留白。
- 页面需要覆盖线上任务列表、Ongoing / Finished 分组、任务详情、电芯进度和循环历史。
- 有写权限时保留 Pause / Continue / End；End 必须使用本地危险确认，成功后静默刷新列表和已打开详情。
- 没有 `Cell_balance_set` 时保持只读；加载失败必须提供 Retry，不能用静态 Coming soon 或伪造成功状态。

## 2026-11-27 Self-powered 来源与引导线

- Self-powered 的来源、数据扇区、百分比、来源名、引导线和交互热区必须共同按占比降序排序；标签位置必须使用排序后的扇区槽位，不得按 Battery / Solar / Grid 的固定来源 ID 绑定。
- 当 Grid 为 100%、Battery / Solar 为 0% 时，排序后的标签顺序为 `Grid → Solar → Battery`，分别对应右上、右下、左上三个槽位；Battery 与 Grid 不得交换。
- 任意两根三节点引导线都不得交叉；标签仍须位于扇区外侧，并与对应花瓣保持清楚距离。
- 直接来源明细必须读取 `solarToHomeKwh`、`batToHomeKwh`、`gridToHomeKwh`，不得把 Grid 总交换量或其他代理值当作家庭来源明细。
- 当以上三个字段都存在但总和为 `0 kWh` 时，Solar / Battery / Grid 三项百分比必须全部是 `0%`；不得为了凑满 100% 把余量分配给 Grid。
- `Self-powered` 指标的计算口径是 `(Solar to home + Battery to home) / (Solar to home + Battery to home + Grid to home)`，Grid 始终不计入自供比例，也不参与自供电量分子的计算。
- 只有在接口没有直接来源明细、且家庭用电大于零时，才允许使用本地合成来源拆分；存在直接明细时不得再用合成数据覆盖真实结果。

## 2026-11-27 Service Ticket 附件打开规则

- 图片附件点击后必须在当前页面直接打开全屏图片预览，不得再新开浏览器标签；样式和交互复用 Plant picture：透明无卡片、大图 `30px` 圆角、双图层交叉淡入、下方 Previous / Next、左右或上下方向键、Escape 和点击图片外空白关闭。多张图片需要支持连续前后切换。
- 可以在浏览器内直接查看的非图片文件，在新标签页打开，不替换当前工单页：PDF 和纯文本类只读文件，包括 `PDF / TXT / LOG / CSV / TSV / JSON / XML / YAML / YML / MD`。
- 无法可靠内嵌查看、或可能执行主动内容的文件直接下载，不打开浏览器预览：Office 文档、ZIP 等压缩包、安装包、未知二进制和 HTML。下载不能导致当前工单页刷新或跳走。
- 附件分类优先看明确 MIME，再按扩展名兜底；图片扩展名包括 `PNG / JPG / JPEG / GIF / WEBP / AVIF / BMP / SVG`。缺少 URL 的附件保持不可点击。
- 点击与键盘 Enter / Space 必须执行同一分流；图片、可浏览文件和下载文件分别提供 `Preview image / Open … in a new page / Download …` 的无障碍名称。

## 2026-11-27 通知中心

- 按线上 `Notify.vue` 接入铃铛通知，但外观继续复用当前 WattDesk 的 Glass Surface、头像、分段控件、时间、滚动和主题，不照搬线上旧视觉。
- 铃铛显示真实未读角标；浮窗支持 All / Service ticket / Firmware update、Mark all as read、未读状态、空态、错误与重试。
- 铃铛蓝色未读角标内的数字必须始终为白色；hover、键盘 focus 或打开浮窗时都不能继承主文字色变成黑色。
- `Mark all as read` 的文字使用共享中性玻璃按钮的默认颜色，不得单独显示为蓝色。
- 工单通知进入对应工单详情，固件升级通知进入对应电站设备；点击未读通知后同步标记已读并刷新角标。
- 通知列表使用固定视口高度和内部滚动，不能因异步数据加载导致浮窗增高并覆盖铃铛。
- 通知浮窗在现有基础上再收窄并增高，当前目标约 380px 宽、500px 列表高度；顶部 `Mark all as read` 使用共享玻璃按钮，分段筛选铺满浮窗内容宽度，列表头像缩为约 32px。
- 已读与未读通知需要通过整体明暗区分：未读保持完整对比度并显示蓝点，已读整体降低透明度；hover / 键盘 focus 时已读行需要适度恢复可读性。
- 通知列表和其他可浏览数据列表必须使用共享滚动组件的顶部/底部越界回弹效果，不能只显示滚动条；仅固定选项浮层和明确不可回弹的编辑器可以关闭弹性。
- 通知浮窗的列表滚动区和末行 hover 背景必须被浮窗底部圆角裁切，不得在底部两侧露出方角或额外底板。
- 通知类型切换不要三列等宽：All 使用更窄宽度，Service ticket 与 Firmware update 平分剩余空间，保证长文案不拥挤。
- 通知浮窗退场时，玻璃背景和全部内容必须同步淡出；不能先消失背景后残留正文，也不能提前清空内容只留下空玻璃。

## 2026-11-27 线上版对照全局规则

- 本地线上版唯一参考代码为 `E:\OneDrive\Design files sync\AI\Proj. WattDesk\Source online\desk-v4`，只读、不修改、不部署。
- 用户要求按线上版优化时，必须先定位线上页面、子组件、路由和接口，再对照本地页面、adapter、repository 与页面状态。
- 接口必须核对 endpoint、HTTP method、query/body、响应 DTO、业务错误、权限、写后刷新和相关弹窗。
- 必须把线上模块功能、本地缺失项、接口差异、已修复项和待确认项返回给用户；明确可修的问题继续修复，不能停在分析。
- 正式环境仍禁止访问和操作，除非用户明确执行 API-10。

## 2026-11-27 Site details 资料卡独立堆叠

- 桌面左右两列各自独立向上堆叠，不能继续共用会互相撑高的 grid 行。
- 左列固定为 `Energy & tariff / Owner information / Visitor access`；右列固定为 `Installer & support / Plant picture`。
- 每列卡片之间和左右列之间都保持固定 `16px` 间距，卡片必须撑满列宽，不允许因 `align-self:start` 收缩成内容宽度而让中间空白变大。
- 窄屏合并为单列时保持 `Energy → Installer → Owner → Picture → Visitor` 的阅读顺序。

## 2026-11-27 Site details 图片交互

- Installer 卡片中 Contact 内容与 Alarm email 行之间的间距需要收紧，当前只保留 `2px` 顶部内距。
- Plant picture 只有一张图时保持当前满宽横向图片；多图时改为两列瀑布流，按图片原始比例自然形成不同高度。
- 图片卡片随内容自适应增高，但最高高度提高到 `440px`；只有确实溢出时才使用 hover-only 的共享滚动组件。滚动条默认隐藏、hover 后出现，并放在卡片现有右侧留白，不能增加内容 padding、压缩图片列宽、覆盖图片内容或在未溢出时显示。有图时滚到底必须直接抵达卡片下缘，不能再出现底部白色横带。
- 点击任意图片打开无卡片、无标题栏、无序号、无关闭按钮的全屏预览，只显示一张四角均引用 `--wd-radius-large`（与共享弹窗一致的 `30px`）且无投影和灰底的大图和固定在预览最底部操作区的左右切换按钮；支持左右方向键与 Escape。点击图片本身不能退出；点击图片外的舞台边距、预览容器空白或遮罩必须关闭。切换图片必须预加载并交叉淡入，不能闪灰黑底或让按钮上下移动。固定预览不得启用共享 Modal 的内容高度动画。
- Installer 的邮箱与电话联系方式需要整体上移 `4px`，不改变卡片高度、字号、颜色、分隔线和复制交互。
- 删除入口不再放在卡片标题行；每张图片 hover / focus 时在右上角显示原来的共享中性玻璃圆钮，保留更大的 `20px` 红色删除图标，触屏设备保持可见。点击后必须出现危险确认弹窗，只有确认才调用对应 `picId` 的删除回调。
- 图片需要 lazy loading、async decode、可访问 alt、加载失败占位和清晰键盘焦点，避免多图加载造成明显布局跳动。
- 页头只保留 Add picture；不得恢复旧 Replace picture / Remove picture 整卡操作。
- Add picture 必须直接打开多文件选择器，不显示 Picture URL 表单。仅接受 JPEG / PNG，单文件必须严格小于 `10MB`；类型或大小不合格时明确提示，并阻止进入新增回调。
- 图片上传按线上逻辑使用测试环境 STS：`GET /oss/token` 后，本地预览经同源 `/dev/plant-picture-upload` 代理完成 OSS `public-read` 上传，再调用 `POST /plant/pic { plantId, picUrls }`。浏览器直连 OSS 出现 `Failed to fetch` 时不能显示成功；stub 只允许当前会话的对象 URL 预览，不能伪造成已保存。
- 图片新增成功和删除成功都只显示共享顶部 toast，不得再打开全屏成功弹窗；“删除确认”仍保留，取消不能调用删除接口。

## 2026-11-27 Add owner 校验与绑定

- 已绑定/已注册提示必须显示在 Add owner 弹窗内部，不能只在弹窗外 toast；不要再出现用户看不到结果的提交。
- 输入邮箱后按线上流程检查账号：已注册账号自动回填姓名、手机号和性别；姓名与手机号锁定，并显示“已注册，资料已回填”的弹窗内状态。
- 当前电站已有的 owner 必须阻止重复添加；公司员工邮箱也不能添加为 owner。字段专属错误放在 Email 输入框下。
- 新邮箱允许填写 Name、Email、Mobile，提交时带默认密码并实际产生 `PUT /owner/bind`；绑定成功后必须刷新 owner 列表并给出成功提示。
- 后端拒绝或网络失败时保留弹窗、字段和输入内容，并在弹窗内显示错误，不关闭、不清空、不伪造成功。
- Owner 列表必须显示全部账号，不能只显示前三个；新 owner 绑定成功后要立即出现在列表中，不能依赖用户刷新或后台缓慢回包。
- 新增 owner、重置密码及账号/权限/访客等后续操作完成后都必须有明确的成功弹窗。新账号和重置密码弹窗还要展示姓名、邮箱、默认密码和登录地址，并允许一次复制全部信息。
- 重置密码成功弹窗标题固定为 `Password reset successful`，成功后应立即显示，不得再增加额外延时。
- Reset password 确认按钮必须使用共享 `danger-solid` 红色实底样式，不能继续使用蓝色主按钮。
- `Remove owner` 必须先打开危险确认弹窗；Cancel、Escape、遮罩或关闭详情都不调用解绑接口，只有确认 `Remove owner` 后才执行解绑并显示成功弹窗。
- Owner 凭据弹窗底部不能出现容器 padding 与共享操作栏叠加的额外留白；操作栏必须横跨弹窗全宽，按钮下缘到弹窗底边只保留共享 `.wd-dialog-actions` 的标准内距。
- 所有弹窗在内容增加、减少、报错或异步状态变化导致高度改变时，必须使用统一的缓入缓出高度生长/收缩动画；不能直接跳高或跳低，快速连续变化要从当前高度平滑续接。
- Add owner 标题必须使用新增用户头像图标；Reset password 菜单必须使用个人中心同款的“锁 + 旋转箭头”图标 `icons/account/modify-password.svg`，不能只显示普通锁。
- 字段级错误只能在对应输入框下显示一次；邮箱格式、重复 owner、员工邮箱和邮箱检查失败都归 Email 字段，表单状态区不得重复同一句话。

## 2026-11-27 Manage access 权限图标

- 权限接口能返回每组权限的 `icon`；`Manage access` 的每个权限项必须显示出对应图标。
- 图标放在权限名称左侧，并位于当前圆角权限行的内部，不能显示在行外、行尾或只保留默认锁图标。
- 图标只作装饰，不使用独立可访问名称；权限名称文本仍需完整可读。

## 2026-11-26 全站弹窗图标

- 本条描述普通业务弹窗；认证 Terms of Use / Privacy Policy 同样使用共享标准标题图标。
- 所有普通业务弹窗都必须有 icon，位置可以是标题左侧或确认内容的顶部；标准标题弹窗使用左侧 `40px` 图标位，确认弹窗使用顶部居中 `64px` 图标位。
- 标准弹窗标题内的 icon 当前统一放大到 `22px`；Devices、Site details、认证、ToU、Inverter settings 与初始化弹窗不得小于该尺寸。
- Add owner、Add visitor、Plant picture、Manage access、Reset password、下载 App、IPS Check Record 等页面必须使用对应业务语义图标；不能只修当前 Site details 的单个弹窗。法律条款与普通 Modal 一样使用共享标准标题图标。
- 共享弹窗必须为未来新增弹窗兜底，不能依赖每个调用方记得传图标。普通标题弹窗默认信息图标，普通确认默认信息图标，危险确认默认删除图标。
- 图标样式属于共享 modal surface，不得继续依赖 Devices 页面 CSS 才能显示；独立模板页和任何新业务页也必须直接获得完整图标尺寸与主题状态。

## 2026-11-26–27 账户浮窗（最终规则）

- 点击左下角账户入口时，在按钮上方打开共享 Glass Surface 浮窗。浮窗约 `272px` 宽、24px 圆角，与触发按钮左缘对齐，内容整体左对齐；不得恢复全居中版式、旧的 `288px / 56px / 角色行` 版本或旧上下文 / 通知内容。
- 身份区只显示姓名、邮箱和头像，不显示角色行。头像 `48px`，姓名 `17px`，邮箱 `13px`；底部账户按钮中的职称继续显示。浮层头像必须复用通用 Avatar 结构，并使用 `.wd-avatar--elevated` 的轻阴影。
- 姓名、邮箱、头像和底部职称读取 `/user/current` 的 `name / email / avatar / position`。职称只使用 `position`，不得再把 `roleNameList[0]` 当作职称。有头像图片时直接显示图片 + 1px 描边 + 外阴影并隐藏英文首字母；字段缺失或图片加载失败时才回退共享填色 Avatar + 英文首字母。
- 条目固定为 `Edit Profile / Download APP / Modify Password / Logout`。使用用户提供的账户语义实心图标；菜单文字 `13px`、左侧图标盒 `20px`、行高与点击区域保持共享 36px。不能通过缩小行高或命中区实现视觉收紧。底部账户按钮内 `CW` 必须保持原字号。
- Edit Profile 与 Modify Password 已接入测试 API，不再只显示“未接入”提示。资料弹窗包含头像、称谓、姓名、职位、只读邮箱和手机；保存调用 `PUT /user/current` 后重新读取用户。密码弹窗提供旧密码、新密码、确认密码和显隐，至少 `6` 位且同时包含大小写字母和数字，成功后重新登录。
- 资料和密码弹窗使用桌面约 `520px` 的共享 `.wd-modal-panel--narrow`。头像与 Change photo 必须居中上下排列；删除头像上传说明文字；Gender 与 Name 间距约 `8px`；Gender Select 必须撑满自身列、可点击展开并位于 Modal 之上；操作栏分隔线左右通栏，操作区贴齐弹窗底边。
- Change photo 必须真实接入测试 OSS：`GET /oss/token`，本地预览经同源 `/dev/avatar-upload` 完成 OSS V4 `public-read` 上传，成功后才更新预览并随资料保存提交 URL；不得保留占位提示或伪造上传成功。
- Download APP 复用登录页二维码弹窗。Logout 必须先打开共享危险确认弹窗；Cancel、Escape、遮罩或程序关闭都保留会话，只有确认 Logout 才调用 `GET /logout`、清理测试会话并进入 `/login`。
- Language 只在右上角显示，使用 `Aa` 图标，图标盒约 `22px`，但按钮外框和其他顶栏工具尺寸不变；账户浮窗不重复语言切换。

## 2026-11-26 登录注册页面

- 参考 Figma `WattDesk_web_redesign_240409` 中 `登录注册相关页面` 画板的功能和页面交互，但不照搬其中的旧界面质感；最终页面必须沿用当前 WattDesk 已确认的 UI、共享组件、字体、token、玻璃、按钮状态和主题行为。
- 覆盖邮箱登录、密码确认、找回密码、账户类型选择、个人注册、专业账户三步注册与完成态；相关路径必须可直接打开和刷新。
- 认证页面属于未登录壳层，显示时不展示已登录侧栏、工作区标签和顶栏；不得把登录/注册做成普通数据页标签。
- 表单校验、步骤切换、密码显隐、返回、验证码倒计时、Select、法律弹层、移动端布局和深浅主题必须真实可用；登录、找回密码、个人注册和专业注册的认证动作使用 WattDesk 测试接口。
- 登录、密码确认与找回密码不显示左侧插画，使用无外层卡片边界的居中单列表单；注册流程保留左侧品牌与插画区。认证页整体背景使用纯中性画布，不再使用蓝色渐变。
- 顶栏 `WattDesk` 品牌文字放大到 `Title3/Emphasized`（20px / 590），删除 `Preview environment` 标签。
- 文本输入统一使用共享 `.wd-edit-field--adaptive`，Select 统一使用 `variant:"adaptive"`；主按钮与操作按钮均保持两侧全圆端的胶囊轮廓。
- 登录内容整体垂直居中并继续上移，表单列收窄到约 `360px`，标题水平居中；不再保留外层圆角卡片、边框或底部空白。登录流程顶栏在视口两侧正常撑开。`/login` 必须默认显示 Email、Password、协议选择和提交按钮，密码不能藏在第二步；`/login/password` 保留同一表单作为兼容直达页。两者标题固定为 `Sign in to WattDesk`，删除 `WATTDESK ACCOUNT`、说明段落和表单内 `Sign in by QR code` 入口；
- 登录与找回密码的桌面舞台统一使用 `620px` 外层宽度、`360px` 内容列和 `472px` 最小高度；所有页面只通过 `--auth-content-shift:-104px` 在垂直居中后统一上移，不得逐页调整距离。短表单不再下坠，较长表单按内容自然增高并保持整体居中。`/forgot-password` 默认完整展示 Email、Code、New password、Confirm password、`Get code` 以及 `Back to sign in / Reset password` 两项底部操作；`Get code` 使用共享 Primary Glass 紧凑按钮并放在 Email 输入框右侧，空邮箱、未完成邮箱或错误格式必须禁用，合法后才可调用测试接口并启动倒计时。邮箱失焦必须立即显示格式错误；找回密码、个人注册和专业注册的新密码必须按线上规则校验，至少 `6` 位且同时包含大小写字母和数字，确认密码必须一致。`/forgot-password/verify` 保留为复用同一完整表单的兼容直达路由。找回密码删除 `ACCOUNT RECOVERY`、说明段和 preview note，完成态也不恢复被删除的 kicker 或说明。
- 登录协议行与 `Continue` 之间、找回密码最后字段与底部操作之间都需要更舒展的间距；最终认证表单使用协议后 `16px` 额外间距，使操作按钮前保持舒展间距。
- 登录注册专项必须覆盖共享定位 token、邮箱行验证码按钮及启用/倒计时禁用/恢复态、邮箱失焦错误、密码显隐、协议弹层、个人/专业注册错误态、兼容直达路由和 420px 响应式。
- 注册页按用户提供样式改为左侧小卡片、右侧操作区。左侧卡片的素材使用用户导出的透明 Figma 插画，卡片的中性灰渐变背景、标题和蓝色 WattDesk 文字由代码实现；卡片内不再放置 logo，站点 logo 必须回到登录页相同的全局左上角位置。标题字号降低为 `22px / 30px`，底部不得出现蓝色渐变。右侧表单复用登录页的内容宽度、字体、控件、垂直位置和留白。删除营销 kicker、说明段、占位提示和重复 footer，保持简约。账号类型、字段内容和底部操作之间统一放大间距。桌面左卡小于右侧操作区，移动端隐藏左卡。
- 注册左卡需要再调高并上移一点，桌面高度以 `700px`、相对舞台上移 `32px` 为目标；深色模式必须同步切换卡片渐变和文字颜色，插画保持原色。账号类型默认无描边，选中态不使用蓝色，改为更深的中性填充。专业注册标题不得换行，步骤区以设计稿为准：使用人物、信息、账户图标和 `Superior Company / Your Company Info / Your Info` 标签；到了第二步，前两步都高亮且进度线延伸到三分之二，第三步全部高亮并铺满全宽，superior company ID 说明在各步保留。三个步骤标题顶部基线一致；Company ID / Company info 的底部操作可固定，管理员资料页取消内部字段滚动并允许按钮下移，`Position + Telephone` 同行等宽。`Use WATT01...` 提示删除，步骤区到字段的间距放大。公司资料页删除 Logo 上传入口。
- 登录协议选择必须使用项目现有圆形选择图标，不再显示浏览器原生方形复选框。
- 插画和图标优先使用 Figma 原始导出资产或项目已确认的原始资源，不以近似的 Unicode 或手绘线性图标代替；本次计算机操作被用户中止时，不得臆造导出结果，可继续复用现有确认资源。
- 认证功能使用 WattDesk 测试环境接口，不接正式环境：登录 `POST /login`，验证码 `POST /user/password/reset/sendVerifyCode`，重置密码 `PUT /user/password/reset`，个人注册 `POST /user/end/register`，组织注册 `POST /company/register`，公司查询 `GET /company/queryByCode/{6-digit-code}`，国家列表 `GET /countryMap/list`。公开认证请求不得为了复用测试会话而先自动登录；登录只保存 Token，密码不进入工作区快照。自动化不得随机建号、发送真实验证码或重置真实密码。
- Terms of Use 采用 Wattsonic Legal Statement 的真实公开内容，Privacy Policy 采用 Wattsonic 官网 2025-04-27 版本；两处弹层显示真实章节和更新时间。两个法律弹窗继续使用共享标准标题图标，右侧关闭按钮必须始终可见；正文使用共享滚动样式，内容左右边距一致，Disagree / Agree 始终位于弹窗内。点击 Agree 后，触发弹层的页面协议勾选应同步为选中。登录页 footer 的所有文字统一为同一字号，并比原三级文字略深。登录页底部必须保留版权、Download APP、Cloud Version 2.0.1、公安备案与 ICP 链接，Download APP 使用原始二维码资源并在 logo 旁显示 WattDesk 文字。
- 法律弹窗滚动条必须占用独立右侧槽位，不能覆盖或与正文重合；点击 Disagree 必须清除触发页面的协议勾选。认证表单的错误外轮廓和 focus 轮廓不得被内部滚动容器左右裁切。公司 ID 查询失败只能显示一处内联错误。
- Country 等长选项列表使用共享可搜索 Select：触发框本身必须直接可输入；未选择时使用与其他字段一致的淡色占位文字，focus 后占位立即消失并进入纯输入状态；用户输入时即时过滤，浮层内不得再增加第二个搜索框。弹层最大高度约 `320px`，内部使用共享滚动反馈，宽度和左边缘必须与触发器一致。公司 ID 六位输入完成后必须自动校验，成功直接进入下一步。管理员资料步骤不得产生内部字段滚动，应优先一屏放下，允许底部按钮相对前两步下移，同时标题保持各步骤基线一致；`Position` 与 `Telephone` 必须放在同一行并等宽。

## 2026-11-26 测试 API 与 Plants 刷新

- 在自有网站 `design-preview` 中读取 WattDesk 测试 API，不改 `desk-v4` 代码、不操作线上环境；正式 API 只有在用户未来明确命令后才能接入。
- 继续复用用户本地已运行的 `preview-start.cmd` 与 `4173`，不要求为了测试 API 另起第二套服务。
- 浏览器刷新必须保留测试登录状态；Token 和数据源保存在浏览器本地存储中，同一浏览器刷新或打开新标签不得重复登录。
- 测试登录持久化必须以 `localStorage` 为主，并仅在本地 `127.0.0.1 / localhost` 镜像到同源 Cookie 作为刷新兜底；不得因为嵌入浏览器丢弃标签存储而再次要求登录。退出、切换样例或鉴权失效时两处同时清除。
- 改代码后刷新不得要求重新登录。仅本地测试预览允许通过绑定 `127.0.0.1` 的 `/dev/api-session`，使用 `.env.local` 已有测试凭据自动恢复无 Token、过期 Token 或刷新失败的测试会话；正式域名不得提供该入口。
- `?` 未命名电站只显示单一圆形问号控件；按钮内不得再添加 info 图标，hover / focus 仍打开说明浮窗。
- 电站详情按页面逐项接入测试数据：优先 Overview、Devices 与 Plant info；只读阶段必须展示真实 Plant / Owner / Visitor / Device / Weather 数据，隐藏尚未授权的写入入口，不伪造统计历史。
- 详情刷新不得先出现“Plant details could not be loaded”错误页。成功过的电站先恢复详情快照并后台校验；首次无快照显示详情骨架。最终错误若无法避免，标题和说明必须在正文内容区水平、垂直居中。
- Overview 右侧 Operations 不能继续显示占位文案：Fault & warning、System log 与 Service tickets 必须接入测试只读数据；接口为空时显示真实空态，工单写入仍等待单独授权。
- Overview Operations 必须保留此前确认的整卡 hover、按压和点击进入子页交互；无告警仅显示单行 `No ongoing faults`，删除 `All monitored systems are normal`。文案沿用 Service tickets `No service tickets yet` 的三级灰和 `Footnote/Regular` 字阶；圆形对号使用更淡的 Quaternary 灰，图文间距 `8px`，整组水平、垂直居中并上移 `6px`。
- Overview 统计必须接官方 Daily / Total 接口；当天发电为 0 时如实显示 0，不得用本地模拟值；累计值和成本读取 Total 接口。
- 逆变器统计必须保留 `Day / Month / Year / Total` 四视图、日期导航与月 / 年 `Separate / Combined` 布局；Month / Year 数据使用 Aggregate 接口，不能替换成五张简表。
- Devices 页按钮必须按官方流程工作：Add 先校验 SN / Check code 再绑定，Rename、Replace precheck / replace、Unbind 和固件升级调用测试接口；破坏性操作必须有确认，且不得在自动回归中真的执行。
- Plant 收藏必须调用 focus 接口。Add 的有效 SN 自动带入设备名和 Check code 要求；校验错误紧贴 SN 输入框下方，并让输入框进入共享 `.wd-edit-field` 红色 invalid 状态。Inverter settings 不接入配置 API，但按钮必须打开现有共享设置页面，不能只弹提示。
- Site details 的测试环境必须保留整页 `Edit`，基础资料通过 `PUT /v2/plant`
  保存；国家显示以地址末段为准，不能把 `regionName` 当作地址国家。当前测试站
  应显示 `China`，保存时提交 `region: "CN"`。
- Site details 的国家、时区、电价区域、货币、公司和联系人下拉必须使用完整测试
  数据，并允许直接键入搜索；国家变化后电价区域和联系人选项必须同步刷新。
- Plants 整页刷新时不能先显示居中的整页 Loading 或先清空列表再跳回数据。最近一次成功列表和公司树应先行恢复，再后台校验测试 API；已有数据期间保持布局稳定。
- 首次无缓存加载只能使用现有表格结构内的骨架行；请求失败但会话仍有效时保留最近成功数据。登出、切换样例数据或鉴权明确失效时清除缓存。

## 2026-11-26–27 Fault & warning 列表与详情

- 该板块默认使用电站视图，包含电站内所有系统；用户可以点击系统筛选，不把默认范围缩成当前设备。
- 事件必须有 `Fault / Warning` 两种类型和四位数字代码，并区分 `Ongoing / Closed`，同时给出开始时间与结束时间。
- 排序必须是进行中事件在前、已结束事件在后；已结束事件可以按月份分组查看。
- 每个事件都要能查看完整详情，包含报错原因和解决方式；这些字段最终都应由后端接口回传，不能由前端猜测。
- 参考用户提供的旧页面截图，保留列表状态、详情状态、系统筛选、Ongoing / Closed、月份记录数、事件类型与代码、设备信息和完整事件字段。
- 完整页面契约、排序和接口 DTO 见 [FAULT-WARNING.md](./FAULT-WARNING.md)。
- 页面必须是整页工作区，不能做成居中的小卡片。首轮双栏大卡片方案被明确否决：不能再用观感很重的卡片嵌套、无意义横线和字段网格线。
- 列表信息必须收敛，只保留事件标题、类型与代码、系统名与设备 SN、时间；完整说明和设备类型放到详情，不在列表中重复。
- 系统必须是事件的上级信息。月份摘要行和详情元信息可以各使用一层克制卡片，但必须通过字体层级、留白和少量语义图标组织，不能靠大量边框或分隔线制造层级。
- 宽屏下内容要居中；标题、系统筛选和下方事件卡必须左对齐，筛选宽度与事件卡一致。
- Ongoing 的多条事件合并为一张卡，Closed 的月份摘要与当月事件也合并为一张卡，卡片内部使用分割线区分记录。
- Ongoing 状态标题右侧不显示重复数量。Closed 事件必须显示开始和结束时间，时间与设备信息同色，并与开始时间直接拼在同一行。
- 事件标题需要比设备与时间信息更大；详情的 Device、Status、Started、Ended 使用同一字体字号。
- `Closed` 分组与 `Corrective measures` 的完成图标使用实心圆对勾。
- Ongoing/Closed 分组标题到事件卡的间距需要收紧；事件行内部四周需要更充足的留白；相邻月份卡之间需要明确间距。
- Fault & warning 的左侧分组卡和右侧详情卡必须复用 Service Ticket 线程卡的 `.wd-discussion-card` 材质，不得再维护一套页面私有底色。
- 页头删除重复事件图标和说明小字，并增加顶部、底部留白；分组标题与卡片、Ongoing 与 Closed 两组都需要恢复更充足的垂直间距；右侧详情卡四周留白需要加大。
- 系统筛选器下方也需要增加留白，不能与 Ongoing 分组贴得过近。
- 页头需要更大的顶部留白，并与下面卡片内容使用同一左侧留白；系统筛选器外框与卡片等宽，内部文字与卡片内容同左基线，展开菜单与筛选器同宽同左缘。
- 详情卡内距要舒适；每个字段标签和内容区标题都统一成“同色图标 + 全大写文字”，不得遗漏事件类型或状态图标。
- `Fault & warning` 与 `Event {code}` 使用 `590` 字重；Ongoing 组标题使用深灰色。
- 分组内分割线颜色与选中行底色一致；月份折叠箭头必须有平滑旋转动画。
- 同一天的事件时间范围只显示一次日期，结束时间直接跟在短横线后；跨日时两端保留完整日期。
- Explanation 正文与 Corrective measures 列表文字都使用主文字色，不能继续使用偏浅的次级灰。
- Closed 状态下的所有月份默认折叠，进入页面不自动展开任何月份；用户主动展开后才显示当月事件。
- 列表事件标题需要比设备与时间醒目，但字重需克制为 `510`；页面标题与 `Event {code}` 继续保持 `590`。
- 详情列顶部不保留额外留白，详情卡从内容区顶边开始；底部保留 `12px` 间距。
- Explanation 与 Corrective measures 正文使用 `15px / 22px`，比上方 `14px / 20px` 的时间与字段值大一档。
- 月份折叠箭头在收起时朝右、展开时朝下，并在两种状态间平滑旋转。
- Ongoing 与 Closed 的分组图标必须看起来同样大；Closed 的完整实心圆对勾需要按图形外接面积单独缩小绘制盒。
- 详情标题和简要说明左侧的强调线必须连续贯穿两项，中间不能断成两段。
- 详情字段左侧图标必须与对应标签文字同色，不能因原素材透明度而更浅。
- Ongoing 状态图标需要更优雅且更明显：使用 `16px` 三柱错峰活动指示器，加粗柱体、提高对比，并把周期缩短到约 `1.1s`。
- Ongoing 状态的文字与活动柱使用与事件类型一致的颜色，Fault 为红色、Warning 为橙色；Closed 详情状态只显示文字，不需要任何前置图标。
- 详情字段的图标、标签和 `Not ended` 占位说明使用同一色彩层级；只有存在真实结束时间时，Ended 时间才使用黑色主文字色。
- 列表、详情和 Overview 的事件代码徽章都不显示 `F/W` 字母前缀，只保留类型图标与四位代码。
- 折叠月份中的事件不能进入方向键焦点序列；方向键应在可见事件与月份按钮之间移动。首次进入或筛选时只自动选中第一条 Ongoing；没有 Ongoing 时不选中任何 Closed，全部月份保持折叠，右侧居中提示暂无 Ongoing。已有月份索引时不得显示列表空态。
- 窄屏选择事件后应让详情自动进入可视区域，避免用户误以为点击没有反馈。
- Plants Overview 的 Fault & warning 卡标题与数量之间不要留下过大横向空白，卡头到首条事件也需要收紧；活动告警行不显示左侧重复图标，代码徽章复用内部列表材质但不要显示 `F/W` 字母，并与事件标题顶部对齐。两条事件时不得出现底部空带或被裁切行。
- Fault & warning Overview 卡不使用内部滚动、滚动条或果冻条；超过卡片高度的事件由底部透明渐变遮罩裁切。0 条保持 `80px` 空态，1–2 条按内容收紧并在末行下保留 `10px`，3 条以上才与 System log 分配剩余高度。
- 事件列表中的设备与时间图标第一次进入页面时就必须与文字同色，不能要刷新后才正常。
- `p25` 需要保留多条 Ongoing 样例，用于验证 Overview 的底部渐变裁切；Fault Modal 则用真实历史验证共享滚动和月份惰性加载。
- Fault & warning Overview 卡需要展示全部进行中事件。无告警空状态使用更淡的 Quaternary 灰圆形对号、`8px` 图文间距和整组居中。
- stub 模式下 Overview 与 Fault route-backed Modal 使用本地样例；test / live 模式已接入真实 Ongoing、Closed 月份索引和按需月份详情。生产确认 / 清除写操作仍未接入，接口边界以 [FAULT-WARNING.md](./FAULT-WARNING.md) 为准。
- Fault & warning 的所有可见时间、同日结束范围和月份分组必须使用电站时区，不能受用户浏览器时区影响；live 数据必须先按已知地址 / 国家校正接口时区，未知地点才采用显式 DTO 时区；stub 从站点国家时区映射派生。

## 2026-11-26 Devices 弹窗与共享操作按钮

- Devices 的 Add、Rename、Replace、Heater settings 与相关表单弹窗统一复用 Inverter settings 风格：`.wd-edit-field.wd-edit-field--adaptive`、36px 高、18px 圆角、1px 描边、13/510 字体及共享深浅主题 hover / focus 状态。
- 所有设置式弹窗底部使用共享 `.wd-dialog-actions`，不再由 Devices 维护第二套操作栏材质或按钮尺寸。`Cancel` 与主按钮居中、间距 `8px`、默认最小宽度 `100px`，文字更长时按内容扩展；窄屏等分可用宽度。
- Primary / `danger-solid` 必须直接复用 Inverter settings 的共享按钮与玻璃交互：可用态深蓝实底、白色文字，hover 会按共享玻璃规则轻微放大并提亮。
- 浅色模式主按钮必须像相邻中性按钮一样有清楚但更紧凑的悬浮阴影，不能只贴一层接触阴影。当前共享参数为纵向 `4px`、模糊 `10px`、主投影 `.18`，并叠加 `.08` contact shadow；页面不得自行补阴影。
- disabled 主按钮必须在视觉上明显更淡，统一使用 `opacity .48`；disabled 状态 hover 时不得提亮、放大、显示玻璃状态或改变 tint，避免让用户误以为可以点击。
- 修改 Devices 弹窗前先保存可恢复快照；本轮快照位于 `Backups/WattDesk-devices-dialogs-pre-inverter-style-20261126-095327`，对应 ZIP 保留在同一 Backups 目录。

## 2026-11-26 Site details 编辑选择器

- Country、Timezone、Price area、Currency、Installer company 与 Contact 必须统一复用 Inverter settings 的共享 Adaptive Select（`variant:"adaptive"`）。
- 六处选择器保持同一内容自适应宽度、36px 高、18px 圆角、1px 描边、14/510 字体、轻阴影、共享 hover / focus / 展开状态和 30px Glass 浮层。
- 页面类只允许控制左右对齐和网格位置，不得覆盖背景、边框、字体、箭头、圆角、阴影或状态，也不得回退旧 `form` 变体。
- Address 必须直接复用 Inverter settings 的 `.isw-wifi-field`；Grid price 必须直接复用 `.isw-number` 与 `.isw-number-unit`，不得再自建外观。
- Plant name 使用 44px 高自适应输入壳、22px 左右半圆端、14px 左右内距，并保持文字垂直居中；字段状态复用共享 Inverter settings 风格。
- 选择浮层使用共享 `200px` 宽度，右侧从触发按钮布局右缘向外 `30px`，顶部间距 `8px`；不得按触发按钮宽度生成菜单。标题输入聚焦时 textarea 保持透明，只显示 Adaptive 外壳的灰色焦点面与轮廓。

## 2026-11-26 归档边界

- 归档依据为当前对话、当前工作树 `git diff`、运行代码、专项测试与已落盘文档；没有访问到的其他并行对话不做推断。
- 长期有效：Adaptive 字段 / Select 的共享入口、Site details 当前编辑组件、地图与定位规则、共享弹窗操作栏、primary / `danger-solid` 的 disabled 与阴影规则。
- 一次性记录：设备弹窗改版前的备份路径、单个截图的临时对比结果和调试过程不升级为长期 UI 约束。
- 今日废弃：Site details 旧 `variant:"form"` / `.site-details-input` 选择器视觉；标题外壳左右 `14px` 外扩的旧值；设备弹窗右对齐操作栏和固定 `100px` 不可增长按钮；primary / `danger-solid` 的 `.68` disabled 透明度；浅色定位点“无玻璃、无动画”的旧最终态。
- 未明确：生产环境保存、正式权限、未登记的设备控制、文件上传、访客邀请和硬件完成态仍未接入；测试环境的设备管理读写与详情收藏已按接口计划接入，不能把测试能力写成生产能力。

## 2026-11-25 初始化页面独立域名入口

- Inverter settings 已有独立域名 `https://inverter.carlwang.cn/settings`；初始化页面也必须在该域名下提供可直达链接。
- 20 kW 入口固定为 `https://inverter.carlwang.cn/setup/20kw`，50 kW 入口固定为 `https://inverter.carlwang.cn/setup/50kw`。
- 独立域名不得因此开放整个 WattDesk 或整个 `/setup/*`；只允许这两个初始化精确路径与 `/settings`，其他路径继续返回 404。
- 初始化页面继续复用主站同一实现，不为独立域名复制第二套页面或资源。

## 2026-11-25 固定标题分隔线粗细

- 初始化页面固定标题背景下方的横线必须与下方卡片行分隔线同粗细、同颜色；不得在非整数显示缩放下看起来更粗。

## 2026-11-25 设置页滚动跟手

- 设置页滚动必须以浏览器原生滚动为主，不能因为共享回弹或滚动条监听让滚轮输入等待主线程；普通滚动和页面边界都不得通过 `preventDefault()` 吞掉 wheel。
- 到达顶部或底部后，第一格滚轮就应有约 `3–4px` 的可见回弹反馈，不能再连续滚很多格几乎不动。
- 正文与左侧导航使用同一套滚动体验；滚动不得穿透到外层页面。
- 后续共享页面同样保持 passive 滚轮与 `overscroll-behavior:contain`；只有覆盖在视口上的视觉轨道可以消费滚轮。

## 2026-11-25 初始化完成对勾锐度

- 左侧已完成步骤的圆形对勾在深色下不能发糊或出现锯齿；使用 16px 整数像素 SVG 盒适配当前显示缩放，不能靠加粗或过度放大掩盖。

## 2026-11-25 初始化深色导航与接线插画

- 未到达、不可点击的初始化步骤，左侧图标必须与文字一样清楚；不能沿用共享 disabled 的过淡 Quaternary 色。
- Battery / MPPT 接线卡在深色模式下必须与同页其他设置卡使用相同底色、描边和阴影，不得保留单独白色卡面。
- 接线插画不要用白色矩形垫底；白色背景应透明，使图片直接落在卡片材质上，同时保留设备产品本身的白色面。

## 2026-11-25 初始化与设置共享逻辑优化

- 完成页倒计时到 `0` 自动关闭，同时用户可以随时点击 `Close (3s)` 立即关闭；两者都是有效退出方式。
- 同类设置必须优先复用现有共享规则，不继续维护初始化页专属业务分支。计划校验、排序、时间轴分段和 Economic Discharge 的电池上网确认统一进入 `schedule-editor.js`；电池字段契约进入 `battery-editor.js`；Grid profile 状态与过滤进入 `grid-profile-editor.js`。
- MPPT 开启并联但没有至少一个有效分组时，初始化流程必须阻止 `Next`，错误由 MPPT 分组组件原位显示。
- Economic / ToU 计划为空时，`Add at least one schedule period.` 必须显示在计划表内部，不使用页首错误条。
- Power limits 同时包含 `Import Permissions` 与 `Export Permissions`；Export 从 `Solar and Battery` 切到禁止电池上网且 Economic Mode 存在 Discharge 时段时必须确认。取消、Escape、遮罩关闭都保持旧值，只有 Continue 才提交。
- Battery 配置不得显示重复的 `Battery Protocol`；每个输入只保留 `Battery Brand`、`BMS Communication` 和电流字段。取消并联后，每个 `Battery #1 / #2` 卡片顶部必须提供独立 `Battery Enabled` 开关；关闭某一簇后，该卡只保留使能行，其他字段收起，另一簇保持原状态，重新开启后恢复配置。并联开启时只显示一套共享配置，不显示逐簇使能。
- Running Mode 必须保留显式点位值映射 `General 0 / Peak Load Shifting 1 / Economic 2 / UPS 3 / ToU 4 / Off-Grid 6`；Forecast Mode 当前不展示，不能把 Off-Grid 错写成 `5`。
- 设置和初始化必须共用同一份选项、日志标签、字段校验和确认分支，不允许后续只修其中一页。

## 2026-11-25 Grid Connection 输入右对齐

- `Reconnection delay` 与 `Start-up delay` 等 Grid Connection mini 数字字段不能只把字段盒放到右侧；字段内部的数值和单位也必须整体贴右。
- 该页所有同类 mini 数字字段统一 `flex-end` 布局与右对齐文本，避免只修两个截图位置造成其它字段继续左起。

## 2026-11-25 深色共享按钮高光

- 深色模式下的蓝色 primary 与红色 `danger-solid` 默认高光不能消失，也不能回到过亮白团；当前最终参数为 rim `0.38 / 0.24`、inner `0.21 / 0.11`、optical `0.15 / 0.075`。
- 深色按钮 hover / 键盘 focus 必须在默认高光基础上继续增强共享 hover 光场与内侧边缘，内发光要明显高于默认态，但不能洗白按钮主体。
- 用户已确认当前深色默认与 hover 效果；浅色参数保持原样。Inverter settings 的 `Save` 与 `Discard Changes` 只能消费共享实现，页面不得局部覆盖。

## 2026-11-25 初始化页面双机型预览

- 需要两个可直接查看的初始化页面链接，分别覆盖 20 kW 和 50 kW 系列。
- 20 kW：4 路 MPPT、1 路电池，同样提供 MPPT 并联与分组设置。
- 50 kW：4 路 MPPT、2 路电池。
- Battery 与 MPPT 接线插画按机型系列切换，不能由当前 MPPT 数量或电池并联
  开关反推；使用用户提供的 20 kW LCD 与 50 kW 无屏系列素材。
- 当前先交付本地独立预览，不伪造真实设备初始化或 `Device_Init_Flag` 写入。
- 顶部只保留 `Parameter Setup Wizard` 标题，删除 `Initialization`、说明文案和
  右侧机型摘要；header 不画底部分隔线。
- 左侧步骤轨必须复用 Inverter settings 的导航行样式，行高与 36px 设置导航一致，
  选中态使用两侧半圆的连续胶囊；右侧内容区复用设置页的主面板、固定标题层、
  滚动模糊、正文留白、内层圆角和底部操作栏。
- 删除底部 `Step N of M` 进度文案；`Back / Next / Apply` 使用设置页同一按钮
  尺寸和居中布局。步骤切换不得让整个设置窗发生位移或抖动。
- 保留右上角关闭按钮；未来步骤仍不可点击，但文字和图标必须保持清晰可读，
  不通过整体降低 opacity 表达不可用。
- Grid code 搜索必须使用站点共享搜索框，不再使用普通编辑字段；删除该页
  搜索框上方的重复说明和 `Certified grid profile` 标题。
- 右侧内容滚动后，固定标题下方显示与 Inverter settings 相同的 1px 分割线
  和标题背景模糊。
- Profile 与 Running mode 的选中标记必须使用共享 check-circle 对勾图标，
  不能使用圆点。内容面板和底部操作栏的四个下角必须被面板圆角完整裁切，
  不得露出直角。
- 搜索框默认图标为次级灰色，hover / focus 才到主文字色；搜索框整体复用共享
  Glass 的 hover 放大与 press 按压反馈。
- 导航步骤右侧不再显示数字。Battery、MPPT、Limits、Running mode 与 Schedule
  的页面头部说明删除，后续内容直接使用 Inverter settings 的页面、group title、
  panel、row、form 和间距；不得再出现外层卡包内层卡。
- MPPT 与 Economic / ToU schedule 的表单直接采用设置页共享结构。20 kW 与
  50 kW 都提供 4 路 MPPT 和并行分组设置。
- 初始化页不允许再维护缩水版 MPPT 分组、ToU 时间或行操作。MPPT 必须直接
  复用设置页的双选分组弹层、占用禁用、加组和危险删除组；Economic / ToU 必须
  复用 24h Overview、功率信息、时间范围、圆形加号、删除、自动排序和行内错误。
- 计划时间输入在点击 `Next` 前必须先提交；非法或重叠的时间范围只能停留在
  当前计划行内报错，不能因为旧模型仍有效而离开当前步骤或执行 Apply。
- 顶部标题和底部按钮栏滚动时必须保留真实高斯模糊；设置窗四个下角由同一个
  圆角容器裁切，不得用局部直角或 `clip-path` 破坏 blur。
- 点击 Grid Code 档案只能替换现有列表，不得在下方再追加一组搜索框和档案。
  MPPT 来源分段控件按内容宽度显示，不能被固定宽度撑出多余右侧留白。
- 删除独立 `Review` 页面和侧栏入口；General 模式由 Running mode 直接 Apply，
  Economic / ToU 由计划页直接 Apply。完成状态按用户截图重做，不显示左上
  `Initialization Complete` 标题、机型说明、本地模拟长文案或白色底矩形；只显示
  居中的黑色圆形对勾、`Initialization Complete`、
  `Your inverter has been successfully configured and started.` 和默认共享玻璃
  `Close (3s)` 倒计时按钮。对勾图标保留黑色圆底，不叠加白色圆环或倒影；文字
  字号略增并整体上移，底部操作栏删除分隔线，按钮位置上移。最终再收紧为
  `52px` 图标，并把顶部内容向下回调一点；深色模式不得出现内容区顶部内描边。
- 计划表错误文字必须紧贴对应时间字段的左下方；不能横跨整行后再右对齐到
  远离该字段的位置。
- 初始化页标题到首个分组内容的空白缩小为原设置页基准的一半。
- Battery / MPPT 插画卡与普通设置卡同宽、同左缘，并直接复用 `.isw-panel`
  的当前主题表面、描边和阴影；不得因 `<figure>` 默认外边距产生偏移。
- MPPT Tracker 必须是设置页同构的一张卡：标题、说明、开关、所有 MPPT Group
  和加号都在同一 `isw-panel` 内，开关与标题首行居中对齐。
- 切换步骤必须清除上一页滚动位置，新步骤从顶部开始；同页局部更新仍保留位置。
- 初始化侧栏右侧空白略收窄，每行之间增加参考设置页的间距；尚未到达步骤
  必须保持可读，不能使用过淡的次级色。
- Battery / MPPT 插画本身不得保留白色矩形底；白底 JPG 必须转换为透明 PNG，
  图片直接透出卡片材质，同时保留产品自身轮廓内部的白色面。
- Battery parallel、Import / Export limits、MPPT parallel 等开关控制的区域
  都必须复用共享内容生长动画，不能瞬时显隐。
- 内容区和操作栏下角不得露出直角。
- 初始化左侧步骤切换必须复用 Inverter settings 的共享页面 crossfade，不得
  使用无转场的直接替换。
- ToU 表的 `PV forbidden` 开关要和同列表头左对齐。

## 2026-11-25 IPS Check

- `Grid & Protection` 下新增意大利 `IT CEI 0-21` 的 `IPS Check` 自检页面；其他 Grid Code 不显示该入口。
- 选择意大利但尚未保存时入口可见但不可点击，悬停提示先保存 Grid Code；保存后才允许进入。
- `IPS_Selfcheck_Require=1` 时，未通过自检的入口使用红色强调；每次打开设置窗都要提示逆变器必须先通过 IPS Check 才能并网。
- 自检页显示整体运行状态和八项保护结果；检查中禁止重复触发，失败时明确禁止并网，离线状态优先于所有结果。
- 自检记录按完成时间展示，并可从 `IPS Check Record` 查看八项结果。
- 删除 `Last self-check / Click to view the last self-check record.` 说明行；`IPS Check Record` 按钮放到页面标题行右侧。
- 意大利预览下必须继续展示全部 Grid 二级页，不能只剩 Grid Code 与 IPS Check；IPS Check 固定在最后。
- IPS 自检记录弹窗必须沿用设置页的结果卡、分组和八项卡片视觉，使用共享滚动反馈，不显示原生滚动条。
- `IPS Check Record` 的滚动视口必须铺到弹窗底边，不能出现卡片下方的固定空带；轨道单独保留安全 inset，内容尾部单独保留最后一次底部留白。滚到最底时最后两张卡完整可见，轨道与滑块不得越过弹窗圆角，窄屏也不能因分组标题横向 margin 产生左右滚动。
- IPS 未通过时，包括 P(U) Characteristics 在内的其他 Grid 页面也必须正常显示内容；不得把它们替换成“无认证参数集”空态。当前本地预览使用完整的 Preview-only 工作基线，生产环境再替换为真实意大利参数。
- 本轮目的是先完成可评审的本地 IPS 功能与组件样式，不伪造真实固件写入、认证参数或云端持久化。

## 2026-11-25 Adaptive Select states

- Economic Schedule 与 ToU 计划行的 Mode Select 在深色模式下 hover 必须有清晰且与共享组件一致的填充、描边和阴影变化；按下与展开态不能停留在 hover 外观。
- 深色阴影使用中性黑色，不得继续呈现发白的灰色阴影。
- 浅色模式原有交互配色正确，不应跟随本次深色修正改变。

## 2026-11-25 Circular check rendering

- Settings 内所有圆形选中对勾（Running Mode、Grid Profile、MPPT picker、Select option 和 Battery option）不得出现发毛或锯齿边缘。
- 对勾图标必须只经过一次 SVG mask 抗锯齿；移除选中元素自身的圆形裁切、边框和内阴影。

## 2026-11-24 共享样式与动效优化

- 用户要求针对反复出现的样式和动效问题做结构优化，而不是继续逐张截图补丁。
- 同类问题必须按共享语义统一修复，再检查全部消费方。不能在全局文件中维护页面专项类名白名单，也不能只修当前截图中的单个元素。
- 共享编辑字段的默认、hover、focus、invalid、disabled、placeholder、深浅主题、减少动态效果和动效中间帧必须由同一状态矩阵覆盖；新增字段类型应自动继承。
- 动效验收必须检查真实的中间帧和快速状态变化，不能只断言最终颜色或存在某个 duration。
- 已完成的落地要求：`npm run audit:motion` 纳入共享字段专项；数据页 toast 按当前可见页面标题的真实几何垂直居中。
- toast 全站统一使用同一个 Glass Surface 实例和同一套定位、尺寸、材质、文字与出入场动效；Inverter settings 不得保留特殊 toast 样式。首次出现时玻璃与高斯模糊必须第一帧就存在，不能先透明再下一帧出现；退场时文字与背景必须同步消失，不能文字先消失、空玻璃后消失。上下内距统一收紧为 `8px`。

## 2026-11-24 Steady-state power points and effective values

- Active Power Dispatch、Output Capability 和 DI Port 必须明确映射真实点位；`DRM_SET` 固定为 `0=Off / 1=DRM / 2=RCR`。
- Active Power Dispatch 四点固定为 `ActivePower_Dispatch_Enable / Mode / Setpoint / Timeout`；Mode 支持 `%Pn / kW`，Timeout `0` 表示不超时。
- `Output_Capability_Mode` 的候选值为 `Rated / Overload / Underload`，但是否正式新增、数值枚举和发布条件仍待固件确认，不能把当前 preview 当成生产契约。
- 顶部状态和 `Currently effective` 的最终功率限值、限制来源和 PV 弃光只显示设备上报的 RO 点，不由云端自行推导。
- 生效值对应的三个点固定为 `ActivePower_Effective_Limit`、`ActivePower_Limit_Source`、`ActivePower_PV_Curtailed`；点位缺失时显示不可用，不使用本地公式回退。
- Effective chain 只显示三个设备 RO 值，顺序固定为 `Effective power limit → Limit source → PV curtailed`；不再重复上方 Dispatch setpoint。`Limit source` 不加中间比例横线，右侧源标签必须单行显示，以状态点 + 文本跨过轨道区右对齐。卡片到下方说明必须使用共享 note gap，不能显得过远。

## 2026-11-23 ToU Mode Manual / Dynamic

- Inverter settings 的左侧 `Operating strategy` 分组需要新增两个同名 `ToU Mode` 页面入口，放在 `Economic Schedule` 下方，右侧小字分别为 `Manual` / `Dynamic`。
- 图标使用现有 ToU 模式图标 `icons/settings/time-of-use-mode.svg`。
- 本轮只要求加入口；页面设置内容稍后提供。不得提前编造字段、默认值、设备点位、保存行为或硬件能力。
- ToU 包含 Manual Mode 与 Dynamic Price Mode 两种不同页面；Manual 为默认，Dynamic Price 用于支持动态电价的国家/地区。
- 原型阶段先把两个模式作为两个独立侧栏入口同时展示，便于检查样式；暂不实现侧栏资格判断、隐藏或自动切换。
- 功能需求已完成确认并据此实现；线上冲突按线上为准，Intelligent Mode 纳入且由云端判断每个时间段并下发设备上的完整计划。
- ToU 页面删除 “Manual/Dynamic + 说明” 的模式介绍行；24h Overview 与时间范围选择器直接复用 Economic Schedule 的组件和样式，时间滚轮只显示当前 Time Interval 允许的时间。
- Manual 默认展示六个时间段，分别对应六种模式；时间范围列收窄，换算 kW 使用更小字号，新增按钮与行尾更多按钮右侧对齐。
- ToU 删除菜单和确认按钮使用共享危险操作红色主题，确认按钮 hover 后文字必须保持白色。
- ToU 表格继续收紧中间列留白，`PV forbidden` 与行操作保持在右侧；`Add time range` 所在行上方必须有与表格行一致的分隔线，加号与行尾更多按钮右缘对齐。
- 当 Time Interval 为 `1 h` 时，开始/结束分钟都固定为静态 `00`，不可滚动、不可产生滚轮动画；`30 mins / 15 mins` 才提供对应的分钟滚动选项。
- 浅色模式下，`danger-solid` 红色按钮即使未 hover 也必须保留可见的白色顶部/底部 rim、inner highlight 和 optical highlight，不能被纯红实底压成无玻璃质感；深色模式只减淡、不能清零，仍需保留克制的白色 inner / optical 发光。
- ToU 删除确认后必须真实减少时间段，不能立即以 General Mode 空档自动补回；全部删空时也保持空计划，直到用户新增时间段或 Cancel 回滚。
- `15 mins / 30 mins` 的分钟轮必须只包含各自允许的一次值列表，不能复制多组循环后通过回中跳转；滚动、吸附、选中值和输入预览需连续一致。
- ToU 时间段必须校验同一时间、反序时间、步长、重叠与 24 段上限；有效时间段按开始时间升序排列，非法行在对应行下方显示错误并由 Save 再次拦截。
- `PV forbidden` 表头必须保持单行，不能因列宽不足换成两行。
- 浅色 `danger-solid` 的内高光和光学高光需要比上一版更明显，默认态即可看出玻璃层次，不依赖 hover；深色不沿用这组高亮值。
- 蓝色 primary 与红色 `danger-solid` 必须使用同一套按主题分流的 rim、内高光和光学高光；浅色高亮、深色默认可见且 hover / 键盘 focus 再增强内发光，不能只有红色按钮有玻璃层次。
- ToU 行内错误不得按每次输入或滚动值累积；同一字段只显示一条当前错误，错误横跨时间与模式两列并保持单行，避免把表格撑得过高。
- ToU 时间段卡片的左右内容内距必须一致并增大到 `24px`；时间字段可以在 `136px` 左右收窄，但完整时间值不能截断。
- Battery power limit 与 PV forbidden 开关之间必须保留清晰净距，kW 文字不能与开关靠在一起。
- Battery power limit info 浮窗必须复用共享浮动定位并居中对齐 info 图标，不能向右偏移或越过卡片内容边界。
- ToU 计划表内所有模式名称必须完整显示，包括 `Battery Charge` 与 `Battery Discharge`；不得用省略号或裁切替代。
- ToU 时间选择器的下拉箭头默认与 hover 状态必须和 Mode Select 箭头一致，包括 `14px` 大小、右侧位置、颜色与透明度。
- Economic Schedule 中换算后的 kW 辅助值必须使用 ToU 计划表同款 `Labels/Secondary` 颜色，不能继续使用更深的 status ink。
- Economic Schedule 的 Power limit info 浮窗也必须沿用共享居中定位，中心与 info 图标误差不超过 `1px`。
- 2026-11-24 Dynamic ToU 图表最终规则：图题为 `24h Overview`，标题使用 `13px / 18px`，相对计划表内容线做右 `2px` / 下 `3px` 光学校正。Buy / Sell 各保留 96 个 15 分钟点；Buy 使用 2px 主题蓝主曲线和 `14% → 0` 轻面积，Sell 使用 1.5px、`84%` 主题橙次级曲线。六种主题色模式回到绘图区底色并使用 `8%` 不透明度，不增加独立模式轨道；未覆盖时段回退 General Mode，内部边界保持清晰，只允许绘图区最外侧边缘渐隐。横轴上方显示当日最低 / 最高 Buy 价格及连续时间范围，摘要内容左缘与 `24h Overview` 对齐，标题到摘要净距约 `16–18px`。轴和图例文字为 `11px`，用户标注的原图例结构保持不变；绘图区高 `250px`，不增加当前时刻线。图表 hover / focus 显示当前模式 `16%` 的 15 分钟列高亮和共享信息浮窗，不显示竖向虚线。
- 2026-11-24 ToU 页面布局最终规则：Manual / Dynamic 使用标准 `640px` 内容列和紧凑 Advanced Settings；Today / Tomorrow 撑满 Refresh 左侧并保留 `12px` 间距。Advanced 子页 Back 左缘对齐内容区、标签 `15px`、18px 箭头视觉右移累计 `4px`；滚动时 72% 背景承接层覆盖整个内容窗宽并位于标题下方，Back 保持可见。Time Settings 使用独立表格式卡片，Control Mode 使用共享紧凑说明型 Select，Dynamic Price Source 统一 `220px`，Extra Charge 信息使用完整共享 Modal，Intelligent Mode 使用标准设置卡。

## 2026-11-23 Limit basis 增量

- 后续更新默认仅限本地。完成修改、测试和构建后不得自动推送 GitHub 或发布 Cloudflare；必须等用户明确说“发布 / 上线”后再执行远端更新。未发布期间线上继续保留上一个版本。
- 1120 只在 1119 上新增 `Limit basis`，按 1120 原型和更新说明实现；其余页面与档案继续以 1119 为基础。
- 当前 `p25` 设备在预览中设为三相机型且固件支持按相。`Total` 为默认，`Per phase` 可实际切换，两个选项都要保留。
- `Limit basis` 只控制 Export limit，不影响 Import limit；单相机型不显示，Export limit 关闭时隐藏并保留原值。
- 固件不支持按相时，`Per phase` 不能隐藏，必须可见但禁用，并保留“Current firmware does not support per-phase limiting”的能力说明。
- 用户允许按项目英文规范整理文案，但不得丢失 1120 中的任何含义：按相闭环固件要求、三相平衡机型按最轻相限功率、弃光可能增加、只在电网公司或电表要求时使用。
- 本次先做可演示、可保存、可回退的 preview；生产点位、固件能力位和按相闭环排期等 11 月 26 日前的回复，不提前固化为生产规则。

## 2026-11-23 Backup Output

- Device Features 的 `Operating envelope` 增加 `Backup Output` 开关，用于开启 / 关闭 backup 侧能量输出；位置放在 `Allow grid / off-grid switching` 与 `Unbalanced output` 之间。
- 切换 `Backup Output` 前必须先让逆变器关机。运行状态下尝试关闭时显示 `Cannot Disable Backup Output`；尝试开启时显示 `Cannot Enable Backup Output`，并保留“逆变器关机、确认 backup 负载在铭牌额定功率内且连接可靠”的安全要求。
- 安全提示使用单按钮 `OK` 的通知层，`OK` 使用共享蓝色主按钮。点击只确认提示，不提供绕过操作；逆变器仍运行时每次尝试切换都继续显示提醒，确实关机后开关才可正常切换。

## 2026-11-23 Parallel MPPT

- MPPT 数量不是单个数量点位；设备有 5 个 MPPT inventory 点位，分别传对应状态，硬件没有接口时传 `5`，云端通过统计非 `5` 点位得到实际 MPPT 数量。该数量决定顶部 MPPT Input 行数、并联可选数量和分组上限。
- 并联分组点位与表示 MPPT 数量的点位完全分开。分组使用另外 4 个点位，默认 `[1, 2, 3, 4]`，并联两路写相同值，例如 `[1, 1, 3, 4]`；分组操作不得修改 inventory 点位。
- 并联关闭只显示开关和标题下短说明，不使用 info 浮窗。只有 2 路时开启直接自动成组；超过 2 路时开启先显示 `MPPT Group 1` 占位，再从该组选择按钮下方自动打开选择浮窗。每组严格两路。
- 组值复用 Scan interval 同款 Adaptive Select 和共同浮窗样式，宽度随内容、右侧下箭头，与 option 按钮间距 `8px`；占位组也保留右侧 disabled option。选择列表为左文字、右 Running Mode 18px 选择标记的紧凑横向行，不加原生 checkbox、不做上下堆叠。浮窗宽 220px，右缘按共享规则在组按钮布局右缘外扩一个 30px 浮层圆角距离。
- 第一组确认后显示可再次点击编辑的组选择按钮和右对齐加号；4 路设备添加第二组时直接补全剩余两路。无论新建第二组还是编辑已有组，其他组已选择的 MPPT 都保持置灰不可选，必须先删除占用它的组；禁用项不显示 `Already assigned` 文案。
- 双选弹窗可以继续点击第三、第四项；选中超过两项时自动取消最早选择，始终保留最后选择的两个。
- `Delete group` 使用共享危险菜单状态，图标、文字和 hover 底泛红。组支持删除；删空后错误文字上下留白相等，显示 `At least one MPPT Group must be created`，保留 Group 1 占位并阻止 Save。
- 取消未选择任何 MPPT 的选择器、错误提示出现，或创建首个组后错误消失时，卡片高度变化都必须使用共享生长动画，不能瞬间跳变。
- 数据展示只展示每组的并联主机，不重复展示从机；当前 preview 没有真实遥测，不能伪造逐 MPPT 数据。

## 2026-11-23 Shadow scan

- Shadow scan 提供 `All MPPTs Control` 与 `Individual Control` 两种模式。统一模式只有一个总开关和选择间隔；分开模式下，每一路实际 MPPT 都有一个开关和选择间隔。
- Individual 模式的 MPPT 数量与前面 5 个 inventory 状态点位计算出的实际数量一致；不得用固定 4 路或单独数量字段替代。
- Shadow scan 展开并位于底部时切回 All MPPTs Control，不得因内容变短先被夹到底再跳回。两种模式必须在同一页面预渲染，切换只原位显隐目标区域，不能重建整页或中断分段胶囊；必须保留旧滚动范围并以平滑 ease-in-out 跟随到新的底部。

## 2026-11-23 Battery 新设置

- Battery 页面增加并网/离网 SOC 上下限、电池并联、电池品牌与最大充/放电电流、电池加热。卡片顺序为配置 → SOC → 加热，避免用户在拓扑未确定时先看到错误数量的设置组。
- 硬件可能只有一路或两路电池。单路时所有设置只显示一套；双路且未并联时，品牌、最大充/放电电流和加热按 Battery #1 / #2 分开；双路并联后只保留一套共同配置和一次读写。
- `Grid-tied SOC` 与 `Off-grid SOC` 是设备级共享设置，不跟随 Battery #1 / #2 拆分。无论单路、双路分置还是并联，都只能出现一套 SOC 上下限。
- 必须先读取设备是否支持并联。当前 demo 按双路、支持并联制作；不支持并联的设备不显示开关，直接显示两路独立设置。
- `Parallel Battery Operation` 使用共享开关，切换后 SOC、配置和加热的数量立即同步变化。并联值、两路分置值和加热值都在同一页面作用域内保存、取消、判断 dirty 和写日志。
- 并联开启后必须读取主通讯电池点位；识别成功时后续点位读写路由到该主通讯电池，页面仍显示一套共同配置及完整的 Battery Brand / 最大充放电电流。若点位异常、无法判断哪一路是主通讯电池，则在原并联卡内显示 `Battery Parallel Mode is enabled. The system cannot detect which battery string is active. Please verify the battery power and communication cable connections to ensure proper configuration.`，并隐藏 Battery Brand、Max. Charge Current、Max. Discharge Current；SOC 和电池加热仍显示。关闭并联或识别成功时不得显示该警告，并恢复配置字段。
- SOC 参考值为 Grid-tied `10–80%`、Off-grid `20–90%`。点击或拖动轨道时，最近端点移动到指针位置；两个端点允许相互越过，结束后按数值重新排序，较小值自动成为 Start。Start 与 End 相等时必须报错并阻止 Save；数值输入反向时也自动排序。未填充轨道为中性灰，填充使用主题蓝；默认线宽 `4px`，只有轨道线区或端点 hover / focus 时增为 `8px`，整张卡片 hover 不能触发。hover 到轨道区域时两个端点都要 spring 放大，释放必须带共享 `420ms` spring 回落，不能瞬间恢复。端点没有内部小点，默认尺寸较小，通过增强局部边缘与内外高光保持明确玻璃质感，并与线条起止点对齐。hover 端点时显示跟随的 Glass `SOC <value>%` 小浮窗，离开端点立即消失；点击不能决定显隐，拖拽期间保持显示。浮窗绝对覆盖在内容层上方，不占卡片高度，距手柄 `2–4px`，并直接复用共享 `wd-glass--surface wd-glass-popup` 材质和样式；宿主必须 `isolation:auto` 以确保 backdrop blur 实际采样。进入时玻璃材质与模糊立即达到终态，禁止对 backdrop-filter 做过渡，正文延后 `70ms`；退出时先退正文，背景延后 `70ms`。拖拽必须始终按指针连续移动手柄、填充条和浮窗，不能按整数或整十跳动，也不保留磁性吸附；数值、ARIA 值和模型只回传最近整数。键盘方向键保持逐点移动。刻度文字使用 `12px`、次一级深度的中性色，并按真实百分比定位；刻度下卡片留白保持紧凑。
- Battery Brand 使用标准字段宽度，并与下方 Max. Charge Current / Max. Discharge Current 对齐。
- 同一个大标题下连续相邻的卡片，卡片间距统一为常规 `30px` 的一半 `15px`；该规则适用于全部设置页，不仅是 SOC 双卡。
- 原 Device Features 中的全局 `Battery heating` 不再保留，电池加热只属于当前单路、并联或具体电池输入。

## 2026-11-20 当日最终规则（历史基线；2026-11-23 规则优先）

- 归档依据：本次仅使用当前可访问的对话记录、当前工作树 `git status` / `git diff`、运行代码、专项测试和现有项目文档。其他并行对话的原始内容无法直接访问，因此没有把未出现在当前记录或当前代码/文档中的要求补写成既定事实。
- 本轮整合要求：先存档当前 Inverter settings 版本，再在不改变现有视觉和交互的前提下清理无用资源、错误嵌套和重复逻辑；颜色、字体、效果、按钮、搜索、玻璃、卡片等只做共享标准化，不把原稿已经写死的视觉值强行改成抽象 token；所有结果和注意事项写入文档，保证新对话能直接继续。
- Inverter settings 当前文案按本轮标注统一：限制页使用 `Import & Export Limits`、`Export limit` 和 `Import limit`；Running Mode 选项使用 `General Mode / Peak Load Shifting Mode / Economic Mode / UPS Mode / ToU mode / Off-Grid Mode`；Economic Schedule 使用 `Charge by PV Only`；MPPT 字段使用 `MPPT Input`、`MPPT #1–#4` 和 `Parallel MPPT Operation`。Grid & Protection 门禁使用 Devices 同一个 4 位 `Check code`，不再使用六位 `safety code`。纯日期值统一通过共享 `formatAbsoluteDate()` 输出 `YYYY/MM/DD`。
- 独立发布链接必须简洁，不得带 `wattdesk-preview` 前缀；拿到链接的人不能通过同域名访问整体 WattDesk 设计。当前唯一公开入口固定为 `https://inverter.carlwang.cn/`。
- 独立预览必须复用同一 Inverter settings 页面代码和数据，设置页更新后同一链接自动更新，不维护第二份页面。旧的 `wattdesk-preview` 长分享链接、`/inverter` 别名和 `www.carlwang.cn/inverter` 备用入口均已明确删除，不得恢复。
- 独立预览底部提供主题切换按钮，使用共享标准按钮和玻璃材质；按钮距视口底边 `32px`，不能贴边或遮挡设置窗口。
- 独立预览每个新标签首次打开默认浅色，不继承主站深色偏好；用户切换后的主题只作为当前标签页会话偏好保存。该行为只属于 standalone，不得把主站默认主题改为浅色。
- 设置窗口首次打开必须从设备当前运行模式初始化，不能在设备显示 `ToU mode` 时默认打开 `General`；任何非 Running Mode 页面保存都不得改写设备行的模式。
- Active Power Dispatch 的 `Command timeout` 允许 `0`，表示不超时。固定功率因数与 cos φ 曲线字段允许 `-1–1`，负数代表 under-excited，不能被本地校验拦截。
- 普通设置页面点击 Save 后必须新增一条 Operation Log：同一页面的所有字段变化合并为一条记录，每个字段独立一行并显示保存前/后的值；Grid Code 切档和 Reload 的即时日志不得在 Save 时重复添加。
- Operation Log 中的操作人必须与通过 Check code 操作这台设备的登录账户关联并持久化。Check code 只标识设备，不能单独证明操作人身份。
- 设置点位最终必须由后端返回 `label / unit / min / max / step / enumList`，前端不得把本地 preview 范围当成固件元数据。当前本地范围只作为未接后端时的 fallback。
- CT Detection 的 `Run check` 必须使用共享蓝色玻璃主按钮，不能继续使用页面私有按钮。Inverter settings 内同类普通命令按钮一并收口：主操作使用共享 primary，`Power off / Restart` 使用共享 warning 橙红玻璃，`Reset all settings` 使用共享 danger 红色玻璃，安全或次要操作使用 shared neutral。Operation Control 的 `Power off / Clear faults / Restart` 与 `Reset all settings` 同宽 `144px`。特殊色按钮必须共用轻量默认描边和阴影，默认保留橙红 / 红色文字；hover / focus 使用同 hue 的高饱和叠加层，不得混黑，文字在深浅主题都变白，并且叠加层必须渐入渐出。异步文案不能清空整个按钮，必须只改 `.wd-control-label` 与 `aria-label`。
- CT Detection 的 `CT Self-check` 分组位于 `Self-check status / Self-check history` 之前。`Current Mode` 对应 `Grid_Current_Mode_Set`，只提供 `Meter Current / CT Current`（`0 / 1`），不得把 `100 A CT / 50 A CT` 做成选项；`Run check` 对应独立的 `CT_SCAN_ENABLE`。Current Mode 进入 Save / Cancel、dirty 和 Operation Log，运行检查状态与检测结果继续保持瞬态。
- Operation Control 的 Factory reset 入口改为 `Reset & Recovery` 嵌套浮窗。浮窗提供 `Reset by category` 与 `Clear all settings & reset setup` 两条路径；分类路径下保留 Operation Settings / Safety-Locked Parameters / Network Recovery 三个独立入口，分别映射 `Reset_operation`、`Reset_gridparameters`、`Reset_network`，不得合并。Full reset 映射 `Reset_allcustomersettings`，业务效果覆盖前三类恢复并回到初始 Setup，说明和最终确认必须与交互稿一致。每次恢复先显示具体影响说明，再使用共享最终确认；当前不增加关机前置或额外 Check code。
- Reset & Recovery 底部按钮组居中并压缩操作页底部留白；Landing 页面的左右和底部统一为 `22px`。按钮不得自定义尺寸或材质，Cancel 直接复用共享 neutral 玻璃，Continue / Reset 复用共享 `danger-solid` 实心红玻璃，沿用蓝按钮结构并保持白色文字。分类选择页保留风险提示；详情 Warning 图标与标题垂直居中且收紧间距；分类箭头增大到 `18px`，默认保留浅色层级，普通和危险行 hover 都必须有明显变化，危险行 hover 不得把红色文字变成黑色，箭头在 hover / focus 时必须变为完全不透明的实心当前语义色。
- Networking 增加 `Wi-Fi` 分组，顺序为 `Connection → Wi-Fi → Address → Modbus TCP`。热点开关、SSID、Password 分别对应 `WIFI_Mode_AP_Switch`、`Wifi_Mode_Open_AP_SSID`、`Wifi_Mode_Open_AP_Password`；热点关闭仍保留配置。SSID/Password 必须复用设置页通用编辑字段的填充、描边、阴影、hover 与 focus，仅把宽度收紧为 `220px`；密码默认隐藏并支持眼睛按钮显隐，眼睛图标为 `16px`，闭合态向下校正 `0.5px`。热点说明直接作为标题下标准 hint，不使用 info 图标或浮窗。三个字段进入 Save / Cancel、dirty 与 Operation Log，日志中的密码必须脱敏。
- Operation Log 的表头必须复用 Economic Schedule 的安静表头样式，行内所有文字使用同一 `12px` 字号。三列比例最终为 `112px / minmax(0,1fr) / 112px`，让中间 Change 获得更多宽度，Change 表头随正文列一起移动。时间使用全站共享时间逻辑：近期显示多久之前，达到 7 天后显示具体本地时间。右侧显示账户名，hover / focus 浮窗显示账户邮箱；浮窗宽度按内容自适应，并与被悬停的账户名水平居中。邮箱可点击复制，hover / focus 只显示下划线；浮窗内部和邮箱 hover 都不能出现灰色圆角矩形、暗角或阴影。一次操作可包含多个参数，每个参数独立一行，长内容自然换行；样例数据需要覆盖多参数提交和长文本。
- Grid & Protection 的锁页必须和所有设置页一样使用共享渐入渐出，不能突然出现或消失。进入门禁、离开门禁和 Check code 解锁都使用页面切换同一 duration/easing；退场门禁立即不接收鼠标，动画完成后再隐藏，快速切换从当前透明度续接。
- Grid & Protection 输入正确 Check code 后，右侧二级栏展开不能让门禁卡片先向右跳位。解锁前记录卡片屏幕中心，布局变化后仅在退场动画期间补偿位置，使卡片保持原位置淡出；动画完成后清除临时位移。
- Networking 的 Address 表标签和值必须与上方卡片标题使用相同的字体、字号和字重，行高适当增加到 `46px`；左侧标签使用次级文字色，右侧值使用主文字色。IP address、Subnet mask、Gateway、MAC 的右侧值在 hover / 键盘 focus 时显示下划线，点击复制原值并显示 toast，不使用不可聚焦文本或外部跳转。
- MPPT & Strings 的 `Shadow scan → Scan interval` 必须是可选项而不是输入框，固定提供 `5 mins / 15 mins / 30 mins / 1 h`，当前值自动选中；触发器和浮层都必须使用共享 `createSelectControl()`，不能由页面自行拼一套选择器。参考图只作为功能依据，视觉继续使用项目组件体系。
- Scan interval 触发器不能保留页面私有固定宽度或局部内距，必须使用 Economic Mode 同一 Select 变体的内容宽度、左右 `12px`、文字与箭头 `6px` 间距和 `14px` 箭头。
- MPPT Scan interval 必须与 Economic Schedule Mode 使用完全相同的共享 `variant:"adaptive"` 触发器，不能出现两套视觉。页面不再叠用 `.isw-eco-field.isw-eco-select`。
- Economic Schedule 的 Mode 选择也必须复用共享 `createSelectControl()`；选择框按当前模式文案自适应宽度，浮层使用共享组件并完整显示所有模式名称，不能截断 `Charge by PV and Grid`。
- 共享 Select 菜单右侧的空心/实心选中标记统一缩小到 `18px`，与项目内其他单选圆环尺寸一致。
- 所有共享 Select 浮窗都要与触发器右侧统一：先对齐按钮布局右缘，再向右移动一个浮窗圆角距离；Economic Mode、MPPT、Reactive Power 和 Site details 不得各自定义位置。
- 共享 Select 必须支持完整的键盘使用和动态选项更新：方向键、Home / End、typeahead、Escape / Tab、打开聚焦当前项；通过 `setOptions()` / `updateOption()` 更新异步数据和多语言文案。新页面只选择 `default / form / compact / table / adaptive` 变体，不复制内部样式。
- 设置页的纯展示数据行左右文字必须使用标题字体；左侧纯展示标签使用次级浅色，右侧展示值使用主文字色。Last scan、Active profile、认证标准寄存器与 profile 变更数都按这个层级处理，不能把只读标签改成可编辑设置项的主标题色。
- CT Detection 的最新页面契约覆盖旧的 L1 / L2 / L3 / Last check 结果表：保留上方 Current Mode 与 Direction check；下方固定按上下顺序展示最近一次成功和最近一次失败的结果卡，再显示 5 条一页、最多 50 条的自检历史。不得恢复旧结果表或把两张结果卡横排。
- CT 成功与失败结果卡都必须内容自适应，`min-height: 0`，不能为了对齐制造固定高度或中间留白；卡片无描边，统一使用 CT 检查图标和成功 / 降级 / 异常语义色。成功卡固定显示完成时间，失败卡展示全部错误标签；结果与历史 Reason 都必须在空间不足时换行，历史标签保留完整 `title`。历史列为 `Start Time / Finish Time / Status / Running / Derating / Reason`，状态使用 `Finished / Timeout / Error / Checking`，无记录显示 `No records`。
- Grid & Protection Check code 卡必须改用共享玻璃材质与阴影，外层圆角加大到 `30px`；内部四个 Check code 输入格和 Continue 按钮要与卡面圆角形成协调的内外关系，不得保留页面私有的实底卡样式。
- MPPT Last scan 与 CT Last check 获取回传时间后，必须按全站统一时间逻辑显示：相对时间、7 天后绝对时间，并保留 `<time datetime>` 与完整绝对时间 `title`；禁止硬编码 `11:02 today`。
- 用户明确纠正此前“已解决切换卡顿和跳动”的结论：Inverter settings 左栏切页后，右侧内容仍会在中间帧闪回旧页面。最终要求旧页和旧标题淡出时保持动画终态，结束时才移除，不得因动画填充撤销回到可见状态。
- 用户随后明确反馈内容包括下部内容看不到渐出渐入、切换中间有明显空白、动画过快且死板、标题闪烁跳动；最终改为同步交叉淡变：旧、新正文和标题从第一帧同时开始，共用 `260ms` 与同一条平滑曲线，透明度互补，新页位于旧页上方。标题必须与正文使用完全相同的时间逻辑，旧、新标题文字共用同一坐标。
- 用户同时指出切页后顶部标题的高斯模糊消失。最终固定 `.isw-title-layer` 本身不得动画 `opacity` 或 `filter`，只允许内部 `.isw-title-label` 文字淡变；旧标题 ghost 也只作为文字层叠，必须移除整层透明动画，确保滚动时 `blur(18px) saturate(1.2)` 始终有效。
- 用户明确要求切页时不能先继承来源页的滚动距离再瞬移。最终每个主页面与 Grid 二级页各记录自己的位置：首次进入或没有记录时，替换 DOM 的同一任务内设为 `scrollTop:0`；返回已访问页面时在同一任务内恢复该页记录。退场旧页节点直接移出内容列，并按切换前 viewport rect 固定 left/top/width，避免滚动跳动和 Grid 布局推动。局部设置刷新仍保留当前滚动位置。
- 用户明确反馈 DI Port 等分段控件连续点击时，灰色胶囊会卡顿乱跳。最终组件必须在取消旧动画前读取胶囊当前可见位置，再从该中间位置续接下一次位移；页面重绘、ResizeObserver 和快速连续点击都不得让指示层先跳回上一次端点。
- 用户明确反馈从其他设置页进入 Grid & Protection 时，原页面会先向右移动再切换，原因是 Grid 子导航展开改变了右侧内容列宽度。最终退场旧页必须做成固定在原 `getBoundingClientRect()` left/top/width 的 `inert` 快照层，新页直接使用目标宽度布局并交叉淡入；父布局的展开或收起不得推动旧页。
- 用户指出 Grid & Protection 二级导航在进入时会先单独入场。最终该二级栏必须与右侧正文、标题共用同一交叉淡变：进入时从透明同步渐入；离开时使用固定位置快照同步渐出，不能提前完整显示或延后消失。
- 用户指出开关背景色看起来是突然变化。最终轨道颜色必须使用 `480ms` 可中断 WAAPI，从当前计算色过渡到目标色，不能只依赖 `color-mix()` 的 CSS transition；页面重绘产生的同值同步不得取消正在运行的轨道或滑块动画。
- 用户指出 `Device Features` 的卡片宽度与其他设置页不一致。最终该页三个面板必须撑满标准 `640px` 内容列，不得使用 `isw-panel--narrow`；`560px` 窄列只保留给 Grid & Protection 子页。
- 快速连续切换不同左栏页面时，必须从当前页面与标题的实际透明度继续淡出，不能先瞬回全亮再重新开始；整个过程仍禁止方向位移、缩放、模糊和两页同时清晰的重影。
- Inverter settings 上方状态卡片每次打开设置窗时，都要与卡片出现同步做一次从下方约 `20px` 往上归位的上浮效果；曲线要更灵动，并复用共享 modal-content duration 与 spring easing。用户刷新后必须实际看得到，因此只能在应用 `data-ready` 后经过两个动画帧再启动，不能在页面可交互前已经播放完。该动画只能属于上层状态窗，不能改写共享弹窗入场、不能带动下层设置窗，也不能在页面切换或局部状态更新时重播；减少动态效果时关闭。
- Inverter settings 左右两栏的滚动必须始终跟手，不能因弹性回弹而延迟、停顿或丢失快速反向输入。滑块在普通滚动和回弹阶段都要跟最新 `scrollTop` 更新；从边界反向滚动时立即结束 pull 并让当前滚轮继续滚动内容。轨道上的行/页滚轮必须换算成像素距离，不能出现每格只移动几像素的迟缓感。该修复位于共享滚动组件，其他使用同类滚动反馈的页面同步生效。

## Inverter settings 当前用户要求

- 本地资料包 逆变器设置更新 261119 是功能基线；不得删除页面、字段、条件、国别档案、门禁或本地状态逻辑。
- 保留既有页面视觉和交互，用共享组件和语义 token 做渐进式标准化；Figma 原稿明确写死的尺寸、几何和光学值可以保留。
- 每次整理前先建立可恢复快照；整理后记录删除了什么、为什么删除、验证了哪些功能。
- 设置窗口按当前主页面或当前 Grid 二级页保存、取消和判断 dirty；只有右上 X 关闭。
- 文案按用户最终决定：Import & Export Limits、Export limit、Import limit；Running Mode、MPPT、Charge by PV Only、日期格式和四位 Check code 以本文顶部及页面契约为准。
- Command timeout 0 合法；固定功率因数与 cos φ 允许 -1–1；普通 Save 生成含全部变化字段的 Operation Log。
- 生产必须把日志关联到通过 Check code 操作设备的认证账户；Check code 只标识设备。
- 生产点位必须由后端提供 label、unit、min、max、step、enumList；本地范围只作 fallback。
- 详细实现、组件选择、防回归和未决边界统一见 [INVERTER-SETTINGS.md](./INVERTER-SETTINGS.md)，不在本文件复制第二套页面规格。

## 2026-11-18 最终规则归档（历史有效范围）

本节的优先级高于本文件后续同日期的逐轮批注记录。若后文出现旧版本描述，以本节、当前运行代码和对应专项测试为准；后文仅保留为迭代历史。

- **验证与进程**：页面局部 CSS / DOM / 视觉微调默认运行 `npm run check`、对应页面专项和真实浏览器截图，不自动运行 54 套件 `npm test`。共享基础、通用组件、玻璃、动效和主题改动按受影响页面的多个专项、构建和截图验证；只有用户明确要求完整回归时才运行全量。连续批注先完成，再做一次最终验证；全量运行后代码变化时旧结果作废。
- **设置 / 确认弹窗**：统一使用 `createModalDialog()` / `createConfirmDialog()` 与 **Depth Reveal（景深浮现）**。当前入场为遮罩 `220ms`、内容清晰化 `300ms`、窗口落位 `360ms`；最终 blur/tint 首帧固定，遮罩只淡入 `opacity`，禁止动画滤镜层。窗口从 `translateZ(64px)` 单调收拢，内容 blur 连续归零；退场窗口、内容与背景共用 `420ms` 且同时开始结束。Add / Rename / Replace `640px`，Settings `1160px`，确认层 `480px`；禁止原生 `confirm / alert / prompt`。
- Route-backed 设置窗需要再次确认时，确认层必须通过共享 modal 栈叠在上方，不得关闭或替换设置窗。父窗在子层打开时暂时 `inert`，子层关闭后恢复父窗与焦点。
- **浮层开合**：所有点击型锚定浮层使用共享 `toggle(anchor, open)`。同一触发器第一次打开、第二次只收起、第三次再打开，`aria-expanded` 与可见状态同步。Recent activity、顶栏菜单、日期/图表菜单、Plants 筛选与列菜单、设备更多菜单、Site details 下拉与 Owner actions、Statistics 周期、Service Ticket 状态/电站/工单/回复均遵守。
- **图标默认规则**：除非用户明确要求线性图标，新做或返工的功能图标默认使用实心面状轮廓，内部细节通过负形表达。Hero 指标、Plant picture、账户命令菜单均在适用范围内；禁止继续提交 stroke-only 图标。
- **编辑字段**：所有 `.wd-edit-field` 使用浅灰半透明填充 + 背景高斯模糊，深色 `14px`、浅色 `16px`；不得使用完整 Glass Material，不得添加 rim、高光、内阴影或投影。Site details 标题 textarea 必须为块级元素，单行承托层与 44px 输入框等高，不能因 inline 基线在框下多出灰条；承托层左右各扩 `14px`、文本内距 `14px`，编辑文字与查看态标题保持同 X 和同一顶部基线，点击编辑后不得上浮。所有共享选择触发器使用同一表面，选项浮层继续使用共享 Glass Surface。
- **Site details 布局**：隐藏旧 `Site details` 页签，只保留 `Overview / Devices / Site details` 三项；可见的 `Site details` 继续使用 `/plants/:id/site-v2`，标签及页面标题删除数字 `2`，旧 `/site` 仅保留为隐藏兼容路由。桌面内容列 `1000px`，Hero 与资料卡共享 surface。Hero 增加 `1px var(--wd-separator-nonopaque)` 浅描边防止融入背景，但不加投影；下方资料卡仍无描边、无阴影。Hero 必须依靠 `border-radius + overflow:hidden` 裁切四角，不能再使用 `clip-path`，否则描边在圆角处不可见。Hero 最小高约 `264px`，地图铺满内容区并继承 `26px` 圆角，不显示 Plant type / Normal 胶囊。
- **当前地图实现**：只请求一张 Mapbox Static Images `dark-v11 / light-v11` 图片，方括号 bbox、`720x440@2x`、站点 zoom `13`。同一响应渲染清晰底图和 `blur(10px)` 上层，按标注区域分层：红线内保持 0 模糊，红线到绿线之间通过 `28deg` 渐变蒙版在 `42%–78%` 范围连续增强，绿线外固定 `10px`；模糊层向外 overscan `10px` 防止四边透明软边。通过 `setfilter=["boolean",false]` 与 `layer_id=road-label-simple` 隐藏道路文字。不得恢复旧的双 URL 地图、`navigation-*` 样式或占位底图。
- **地图动效**：深浅主题使用独立 map bank，另一主题在首次地图显示后空闲预加载；切换时使用 `--wd-motion-theme` 620ms 与 `--wd-ease-theme` 交叉淡变，旧图在新图就绪前保持可见。同一文档只在首次真正显示地图时播放一次入场淡入，离开再进入不重播；完整刷新后才重新播放。
- **地图文字**：使用 `setfilter=["boolean",false]` 与 `layer_id=road-label-simple` 隐藏道路名称，其他地图要素保持不变；不能通过模糊整张地图伪造隐藏文字。
- **地图交互与布局**：保留定位点、地址显示与浮窗、点击复制。定位点位于全 Hero 约 `75% / 39%`，保留共享 36px 按钮命中区；深色使用玻璃圆钮与两圈波纹。浅色恢复 36px 共享玻璃圆盘，blur `18px` / tint `rgba(238,238,238,.64)`，并保留 8px 纯色 `--wd-accent-blue` 蓝芯、蓝色光晕、核心呼吸与两圈 `1.3s` 错峰波纹；波纹使用深蓝灰描边和克制蓝色 glow。浅色 `::after` 白点、hover 指针白高光与额外外描边/阴影继续隐藏。减少动态效果时只保留静态蓝点。地址直接落图、无背景或遮罩，国家与完整地址可换行，右侧 `24px`、底部 `28px` 内距。
- **信息卡内容**：Hero/Company/Contact 使用 `createInfoGroup()`，图标在左、标签与值在右，无卡片底和描边；图标用 Labels/Secondary 加 `opacity:.78`。`Energy & tariff` 行序固定为 `Timezone / Price area / Currency / Grid price`，44px 行高、20px 内距、卡头 Calendar 图标、无行前图标；查看态与编辑态行序和卡高一致。
- **Installer / Owner**：邮箱、电话统一 `13px / 18px / 400`、1px 竖线、点击复制和 toast，不使用 mailto/tel。Owner 账户行分隔线全宽贯穿卡片，内容仍保持 20px 内距，首行无线；Plant picture 空态行高 20px，与 Visitor 卡等高。
- **页签裁切**：Plants 范围页签的横向滚动容器为 hover/focus 预留上下各 `8px`；高度 `calc(100% + 16px)`、`padding:8px`，通过 `top:-8px` 与左右 `margin:0 -8px` 抵消，页签位置和 66px 行高保持不变。
- **共享开关**：浅色模式保留蓝色开启轨道与白色滑块，但收弱 24px 轨道内部白色反射：顶部约 `.18`、底部 `.08`，rim `.48/.24`，内部亮边 `.16/.08`；深色参数不变。
- **Devices 当前规则**：Battery 产品图使用用户提供的 `R13_list_dark.png`，运行图保持自然尺寸与 `object-fit:contain`；Replace 使用 `640px` 窄版单列表单，字段仍为 2×2；Battery 不提供设置入口。设备连接状态复用 Plants 信号图标，Online 四柱循环生长，Offline 四柱淡入并显示旋转归位的红 X，周期 `3200ms`、柱间错峰 `180ms`；减少动态效果时只显示静态终态。Battery Cluster 展开/收起使用共享高度动画，SN 复制不触发折叠。
- **Mapbox 配置**：Token 只从 `WATTDESK_MAPBOX_TOKEN` 注入 meta；允许 localhost 的 `?mapboxToken=...` 一次性引导并在读取后立即从 URL 移除，正式域名不接受查询参数。加载前保持空白；无 Token 或失败时不得显示道路/水域占位底图，也不伪造真实地图。
- **今日废弃**：`Site details 2` 名称、旧 Site details 页签、双 URL 地图、清晰/模糊双层地图、弧形径向遮罩、无分区的整图统一模糊、`navigation-*` 样式、旧 `15.2` 缩放和道路/水域占位图均已废弃；Hero 不得用 `clip-path` 裁切自身描边，标题编辑器不得继续使用 inline 排布。当前有效地图使用一张响应配合 `0 → 10px` 分区渐进模糊，并保留定位点、地址浮窗与复制交互。

## 依据与工作方式

- 使用 Figma `7hGGOqflIMGWTYQMm9tce0` 的 **Home-主画板** `14434:3261` 和 **Home-主画板 - 浅色模式** `14704:3871`，不能读错画板或使用旧稿。
- 还原静态、hover、选中和基础交互。此处是早期页面基线；当前实际范围已由顶部 `2026-11-27` 总索引和 `PROJECT-MAP.md` 扩到认证、通知、Energy trend、Fault & warning、Cell balance、Service Ticket 与 Site details 测试接口。测试读取、权限、上传和部分写入已接入；production、正式权限与未登记设备控制仍不可宣称完成。
- Figma 的颜色、双主题、字体 styles、组件状态进入共享基础。原来确实写死的设计值可以保留，不为统一而改变视觉。
- 用用户的 Logo、原始图标和本地字体，不近似替代。缺少关键素材/业务信息应询问，能判断的直接执行。
- Liquid Glass、Linear / Cloudflare 作为风格和交互参考，最终以本稿及最新标注为准。
- 简单或明确的需求优先最小改动：先复述用户操作路径、直接目标和验收点；只改导致问题的共享路径，不扩大为页面重做、额外功能或替代性视觉调整。一次性的视觉微调不自动升级为全局规则。
- 验证范围必须与改动风险匹配。单个页面或板块的局部视觉微调默认使用 `npm run check`、对应专项脚本和浏览器截图；不得每轮运行 `npm test`。全量 54 套件只在共享基础 / 组件 / 玻璃 / 动效 / 主题、跨页面修改、发布合并或用户明确要求完整回归时执行。连续批注应先批量完成，再做一次最终验证。
- 规则归档以最终确认方案为准；已被后续反馈推翻的要求不保留为有效规则，临时需求不升级为全局约束。
- 未标注范围的条目为全站共享规则；标注“首页专用”的条目只影响当前首页，不自动扩展到其他页面。一次性视觉修正只记录已执行范围，不升级为全局约束。
- 新增组件或动态挂载的 DOM 应自动继承共享动效与玻璃反馈，不要求在每次新增控件时手工补动画；只有共享层无法识别的特殊交互，才在组件内声明并记录原因。

## 2026-11-10 当日最终规则归档（历史，仅保留未被后续规则覆盖的内容）

本节汇总当前可访问的对话、`codex/plantinfo` 工作树、Git Diff 与现有文档。无法访问的其他对话不做推断；其中 Devices、Statistics 等并行成果只按当前代码、测试和已写入文档的最终状态归档。下面按日期保留的旧条目用于追溯，若与本总表、`DESIGN-SYSTEM.md`、共享组件手册或页面 README 冲突，以最新总表和专项页面规格为准。

### 全局布局与层级

- Home 以外页面继续使用共享 40px 页头与独立滚动正文。密集表格、设备清单保持满宽；不需要占满全屏的设置、详情和资料页使用 `.wd-page-content`，最大宽度 `--wd-page-content-max`（当前 `1000px`）并水平居中，内部网格撑满该列。内容列在窄屏占满可用宽度，不产生整页横向滚动。
- Site details 已确认采用“页面内标题 + 两列等宽模块”的设置页结构。页面业务动作不放共享页头，页头只保留面包屑、电站名和收藏。
- 设置页每个业务模块一张卡；Site details 卡片最终无描边、无阴影，使用低对比行分隔。不要把设置页重新拆成多层嵌套卡片。
- 视图根节点和外层工作区材质不重复；页面只负责内部布局。Home 专属 `48px` shadow gutter 不进入 `.wd-page-content`。

### 按钮、字段、开关与滚动

- 标准主按钮继续使用蓝色玻璃；Home 日期选择器 `Apply` 是文本主按钮基准。Site details `Save changes` 与其使用完全相同的文本按钮类路径，不加图标并始终可用；无变更时点击直接退出编辑。设备 Settings / Rename 弹窗才按 dirty state 禁用。
- `Delete plant` 复用 Save changes 的玻璃胶囊几何和文本按钮路径，只将玻璃填充、描边替换为红色，文字固定白色；hover / focus 只在红色族内提亮，禁止回落到蓝色。
- 所有可编辑填充框使用 `.wd-edit-field`：深色默认 / hover / focus 为前景色 `8% / 11% / 13%`；浅色默认 `Fills/Quaternary`，hover / focus `Fills/Tertiary`；浅色 focus 不切纯白，所有主题都禁止浏览器蓝色 focus 框。页面标题编辑器是标题文字场景，保持 `Title3/Emphasized`，不按普通表单字段缩小。
- 原生数字输入隐藏上下步进器；保留直接输入和键盘方向键。
- 二值设置使用 `createToggleSwitch()`，不使用 On / Off 分段控件。轨道外部复用标准玻璃按钮材质：关闭态使用可见的共享中性填充，开启态仅替换为蓝色玻璃，滑块固定白色，内部反射与光晕克制。
- 可见滚动统一使用 `createScrollFeedback()`。原生滚动条必须隐藏；内容 DOM 或高度变化时滚动反馈同步更新，不能因滚动条出现/消失改变卡片宽度。已有列表仍按各自 `elastic` 规则使用。
- 自定义下拉选择按钮的选项浮层使用共享 Glass Surface；箭头复用 `asset-14.svg` 并按方向旋转，不使用三角形 disclosure 图或浏览器原生 select 弹层。

### Site details

- 路由为 `/plants/:id/site?device=`，保留当前设备并在当前工作区标签内切换。未保存修改阻止页签和父级返回静默丢弃。
- 顶部标题直接使用电站名，不显示副标题说明。编辑态在同一位置使用默认高 `44px`、最宽约 `760px` 的自动增高文本区；超长名称自然换行，Enter 不新增段落、粘贴换行归一为空格。短标题进入/退出编辑时标题行整体高度稳定。
- Basic information 不重复 Plant name，也不显示内部 Plant ID。字段为 Plant type、PV capacity、Battery installation capacity、Creation time、Timezone、Country、Price area、Address；创建时间只读。
- 左侧为 Basic information、Electricity price、Owner information；右侧为 Installer contact、Plant picture、Visitor management。模块标题 `15px / 590`；字段标签 `14px / 510`；查看值、编辑值、单位和下拉当前值统一 `14px / 400`，技术数字只保留 tabular numerals。
- 查看/编辑行默认 `52px`。切换编辑态时卡片、行和右侧控件边界不能移动或改变；实际内容导致行增高只允许发生在校验错误或标题换行等真实内容变化。
- `New owner` 位于 Owner information 标题行右侧；告警通知使用真实 switch；Plant picture、Visitor management、新属主和后端删除仍保持预览边界，不伪造成功。
- Danger zone 只在编辑态出现，背景淡红；Delete plant 使用红玻璃白字。
- 视图 `≤1000px` 转单列，`≤640px` 字段纵向；错误状态使用 `aria-invalid`、行内说明和汇总 alert，并聚焦首个错误。

### Devices（按当前工作树和文档归档）

- Devices 使用 `1130px` 居中内容列，设备条目为 Linear 式透明扁平行；条目无描边、无阴影，不使用讨论卡表面；相邻行以 `1px` 低对比分隔线连接并在两端渐隐。设备身份固定两行，产品图 `120×96`、`object-fit:contain`。技术字段顺序、Battery Cluster 默认收起、Battery 无 Settings、弹窗宽度和危险 Unbind hover 等细节以 `AGENTS.md`、`DESIGN-SYSTEM.md`、`COMPONENTS.md` 与页面测试为最终依据。
- 设备弹窗全屏遮罩、Glass Surface、圆角和 motion 与首页全屏搜索共用同一组实现；窄/宽弹窗围绕视口中心按固定档位偏上，不使用固定顶部。输入框复用 `.wd-edit-field`。
- 这些 Devices 细则是当前工作树中已写入的最终状态，不能因为本次归档重新推导或恢复早期参数。

### Statistics（当前最终规则）

- 逆变器 Statistics 默认 `Day / Today`，周期支持 `Day / Month / Year / Total`。标题右侧的 36px 玻璃周期控件包含前后导航和日期触发；Day 打开日历月，Month 打开 12 个月，Year 打开 9 年网格，Total 直接提交。切换周期粒度本身不刷新图表，只有确认日期、月份、年份或 Total 后才更新；Total 禁用前后导航。年月选择浮层里的左右按钮使用共享中性玻璃圆钮，并随浮层关闭释放嵌套玻璃材质。
- Month / Year 在时间控件左侧显示 36px `Separate / Combined` 共享玻璃分段开关；Day 与 Total 隐藏。Separate 保留 `Home Usage / Solar Energy / From iStorage / Grid Usage` 四张小多图，Grid 使用 Purchase / Injection 两组方向柱；Combined 合并到同一时间轴，月视图使用当月逐日数据，年视图使用完整年份逐日数据。平年 365 点、闰年 366 点；当前 2028 年必须是 366 点，不能退回 12 个聚合成月点。
- Combined 必须横向铺满 Statistics 内容列；SVG 可用 `preserveAspectRatio="none"` 拉伸几何，日期轴文字必须移入独立 HTML 层，不能随图变形。折线使用平滑三次贝塞尔路径；超过 120 点的全年序列可对可见路径做 7 天加权平滑，但 hover / focus、日期和 `aria-label` 必须继续对应原始当日值。年 Separate 的柱顶不再显示常驻峰值数字，所有精确值只通过浮窗出现。
- Statistics 图表字号统一：浮窗标签 `12px / 16px`、数值 `13px / 17px`；History 轴标签、Combined 图例与日期轴 `12px`；Self-powered 来源名 `11px / 600`、百分比 `14px / 600`；Savings 可见金额 `12px`。不得为了塞进卡片回退到 8–10px 文本。
- History 浮窗整体上移并尽量位于绘图区上方；Combined 五项读数使用两列摘要，浮窗底部停在绘图区上缘以上；Self-powered 浮窗跟随指针并保持不覆盖扇区、外置标签。浮窗统一复用共享静态 Glass Surface。
- 统计图表入场统一使用左到右 `clip-path`，共享 `--wd-motion-chart` 当前为 `900ms`。同一图表内部标记约 `3ms` 递增；四张并列小图只允许约 `28ms` 起始差，整体启动窗口不超过约 `110ms`，不得按整个视图 DOM 顺序把后一张图拖到前一张播放结束。该节奏复用于首次滚动揭示、周期切换、布局切换和点击重播，减少动态效果时全部关闭。
- Energy 继续使用 F6 Paired Rungs；Savings 使用 L3 横置 lollipop；Self-powered 使用 L10 Radial Patchwork；Current state 使用四行黑白灰状态条。Day 的宽屏列宽、组标题、Savings 轨道、Self-powered 扇区和 Current state 胶囊继续沿用下方已确认的专项规则与本页 README。
- 响应式：Month / Year Separate 宽屏四列，`901–1450px` 为 2×2，`≤900px` 为两列，`≤560px` 单列；Combined 始终保持单图并铺满内容列。页面不得出现整页横向滚动。
- stub 模式保留确定性本地样例；test 模式已接入 Inverter / Battery / Heater 的受控
  Statistics 读取，并以电站当地日期禁止未来选择。生产聚合时区、跨月缓存、
  失败恢复和设备控制仍未确认，不能把测试接口写成生产能力。

### 明确废弃或被覆盖的实现

- 废弃：设置页所有内容无限拉伸到工作区全宽；需使用共享内容列。
- 废弃：Site details 业务按钮放在共享页头；Savings 按钮禁用空胶囊、Save 带额外图标。
- 废弃：Site details 重复 Plant name、显示 Plant ID、标题下方说明文案、原生数字步进器。
- 废弃：原生 select 下拉、三角形 disclosure 箭头、On/Off 分段控件冒充 switch。
- 废弃：OFF switch 透明不可见、内部大块白光；开关现在复用标准玻璃并保留清楚 OFF 状态。
- 废弃：卡片描边/阴影、查看与编辑状态几何跳动、输入蓝框、编辑文字变大。
- 废弃：浏览器原生滚动条与页面私有滑块；只允许共享滚动反馈。
- 废弃：Delete plant 蓝色 hover、危险文字在 hover 时变白或变中性。
- 废弃：旧 Devices 的 `72px` 产品图、Cluster 首项默认展开、旧 Heater 字段顺序与危险菜单中性 hover；以当前 AGENTS / 页面 README 为准。

### 待明确或实现债

- Site details 的图片上传、访客邀请、真实属主权限、后端保存和删除接口尚未定义，不能推断接口行为。
- Site details 标题输入超长时当前只向下增长，没有确认最大高度或超出后的处理方式。
- Site details 卡片当前通过 `.wd-discussion-card` 宿主加页面材质覆盖实现“无边框无阴影”；是否需要抽成共享 SettingsCard 尚未确认。后续若调整共享讨论卡，必须重新核对本页覆盖。
- Site details 页面标题使用标题专用输入表面，普通行字段使用 `.wd-edit-field`；二者是不同语义。若未来要求所有可编辑框（包括页面标题）统一 `.wd-edit-field`，需重新确认标题排版。
- 本次未访问其他聊天记录；Devices / Statistics 只能确认当前代码、测试和文档记录的状态，不能确认未落盘的讨论。
- 年 Combined 的口述要求是“365 天”，但当前实现按日历正确处理闰年：2026 为 365 点，2028 为 366 点。若产品以后要求所有年份都固定 365 点，需要另行明确“如何处理闰日”，不得静默丢弃 12 月 31 日。
- Statistics stub 继续使用页面内确定性样例；test 模式已读取受控 Statistics 接口，
  并以电站当地日期禁止未来选择。生产聚合时区、未来日期的服务端策略、跨月缓存与
  失败恢复仍需后端契约确认。

## 2026-10-30 项目整合要求

- 完整回顾项目并合并重复的工作记录、实现入口和规范说明；不再保留用不到的内容、错误逻辑嵌套或只为旧实现服务的兼容层。
- 整理前必须先存档当前网站，确保可恢复；整理过程中页面视觉、布局、主题、路由和用户交互保持不变。
- 能由 Figma 明确确定的颜色、字体和效果必须走共享标准与双主题 token；原稿确实写死的设计值可以保留，不为“统一”强行改视觉。
- 按钮、搜索框、玻璃、大/小卡片、头像、时间、菜单、滚动和动效等应复用共享组件；页面只保留自身布局和业务装配。
- 整理结果必须写入项目文档，并记录明确需求、注意事项、归档位置、验证方式和后续新对话的阅读入口。
- 新对话可通过 `AGENTS.md` → `docs/PROJECT-MAP.md` → `DESIGN-SYSTEM.md` → `docs/PROJECT-STATUS.md` 恢复完整上下文，对话记录不能成为唯一依据。

## 玻璃与 hover 高光

以下为当前有效方向；早期较弱的白边、浅色中间值以及界面中的材质对比开关均已被后续反馈替换，不再恢复。

- 正式方向只用 `figma` 双层玻璃：Fill + Shadow 底层与 Glass Effect 高光层；暗色外轮廓和窄白色内亮边分开绘制。光学参数集中在 `glass-material.css`，组件只提供尺寸与圆角，不能各写一套。
- 深色已确认，不因调整浅色而回退。浅色使用独立主题参数：压灰的中性底、细白亮边、柔和悬浮投影和短接触阴影；修改浅色不得改变深色。
- hover 与键盘 focus 都增强表面和底缘亮度，并在指针附近显示克制的跟随光晕；离开后淡出。不整圈发白、不倾斜、不移动、不改变尺寸，也不重做材质。
- 局部指针弧与整圈基准分开：深色普通表面白色 `.72`、圆钮/面板 `.62`，宽度 `1px`、`inset:0`；浅色普通表面近黑 `.42`、圆钮 `.72`、面板 `.46`，宽度 `0.5px`、`inset:-0.5px`。整圈基准为浅色普通玻璃上下 `.09`、左右 `.38`（纵向渐变），hover `.11/.42`；浮层为 `.16/.20`（外圈 / 侧缘），全屏搜索结果面板使用搜索专用 `.08/.10`。浅色反射层另有白色 `.62`，不是局部弧，不能与 `.42` 互换。浅色轮廓必须贴齐宿主真实外轮廓，不能留下亮缝，也不能向内挤占表面；圆钮内部光斑 `.40`，普通表面与面板分别为 `.58` / `.80`。
- 正圆玻璃控件由共享材质自动识别并加 `.wd-glass--disc`：正方形且半径达到短边一半即可，使用更窄的边缘高光和短半径光晕；调用方不手写该类，也不改半径或布局。
- 触屏和减少动态效果关闭光照跟随；禁用控件不响应。未选中 tab 保留正常材质，不能看起来像 disabled。
- `2026-10-21` Glass Surface 是网站所有浮窗的默认材质：工作区标签 tooltip、图表 `Chart options`、顶栏 `Language` / `WattDesk` / `Appearance` 菜单、toast，以及图表数据浮签（如 `08 Oct, 12:00-13:00 / Energy generated`）都必须复用它；后续新增浮窗同样默认套用，不另写模糊、底色或投影。
- `2026-10-21` 浮层玻璃不能读成实心：深浅主题都要能辨出背后页面，浅色尤其不能靠加不透明度换干净。所有可交互浮层和只读浮签共享同一材质分支；tooltip、toast、数据浮签不响应缩放，只保留材质与指针光晕。
- `2026-10-21` 浅色玻璃不要显眼的黑细线；`2026-10-22` 最终校准为普通玻璃上下 `.09`、左右 `.38`、hover `.11/.42`，浮层保持 `.16/.20`，全屏搜索结果面板按搜索专用 `.08/.10`；深色已确认，不为本次调整改动。
- `2026-10-22` 浅色玻璃描边最终校准：要能看出玻璃的上下厚度和纵向渐变。上下保留细黑灰线，左右比上下更深但不读成黑框；线宽按真实浏览器逐档调到用户认可的细度。侧边浓度经过“近黑 → 过淡 → 中间值”两轮修正，最终为上下 `.09`、左右 `.38`，hover 仅小幅增强。描边不能整体变成均匀灰色。
- `2026-10-22` 浅色玻璃底部厚度保持 `14px`，过渡要自然，不能有一段明显纯白的大面积台面；保留上下白色厚度感，但纯白占比要低，底缘从玻璃底色连续缓入。深色不变。
- `2026-10-22` 浅色全屏搜索要保留背景可辨：遮罩用 `10%` 黑底与 `16px` 模糊，不能沿用深色的 `29% + 28px` 密集遮罩；结果卡片使用轻投影与外沿（`.055 / 16px / 34px`、`.08/.10` 外沿、`.02` 接触阴影），不能出现黑色重底。该规则只覆盖浅色全屏搜索，深色与其他玻璃浮层保持原参数。

## 动效与投影

- 动效必须是组件级共享契约：`shared.css` 自动加载 `foundations/motion.css`；新页面、新组件和动态 DOM 自动继承，禁止逐页补 `transition` 时长或缓动。组件只声明默认与激活视觉值，唯一已记录的单向例外可以覆盖单项属性。
- `2026-10-21` hover 颜色节奏改为“弹性灵动”并整体拉长：进入 `240ms`（`cubic-bezier(.16,1,.3,1)`，快起缓收），离开 `360ms`（`cubic-bezier(.3,0,.2,1)`，柔和退场）；侧栏 `Cell balance`、`Module balance`、`Device track`、`Add tab` 等按钮和 tab 统一放缓，用户要求“丝滑一点”。宿主 hover / 键盘 focus 时切换共享变量，背景、文字与图标叶节点继承同一节奏，不再统一为单一 `260ms`。本轮只改颜色/背景/下划线/微光；玻璃缩放仍为 hover `300ms`、按下 `110ms`、回落 `420ms`。
- 一般 hover 只改变颜色、背景、下划线和光晕，控件与文字不位移、不缩放、不旋转、不改尺寸。首页专用：唯一位移例外是首页前两张可点击状态卡内部箭头向右上移动 `2px`，卡片本体不动。
- 点击展开/收起允许高度、透明度或轻微浮层缩放，须可中断、可反向，不能等动画结束才响应。折叠使用原稿实心箭头平滑旋转 `90°`，不能通过换图假装旋转。`2026-10-20`：侧栏 `Teams` 默认收起，`Device tool` 保持默认展开；`Teams` 首次点击展开，之后可正常收起。
- 玻璃是全站唯一允许按压缩放的体系，由共享材质自动继承：普通宿主 hover `1.025` / 按下 `1.065`，正圆宿主 hover `1.07` / 按下 `1.18`。按下 `110ms` 快速起步，松开 `420ms` 缓慢回落，并带极小的非等比液态拉伸；按下差必须肉眼可辨，36px 圆钮快速点击也不能只闪一下。
- 缩放原点必须是组件自身物理中心，不能是左上方或页面节点原点；只改变视觉矩阵，`offsetWidth` / `offsetHeight`、布局槽位和命中区不变。减少动态效果与粗指针设备直接复位。
- 复合容器不整体缩放：顶部 `.wd-glass-chrome` 整组、`.wd-glass--surface` 弹窗/浮层保持静止，只有内部独立玻璃控件响应。日期/时间弹窗里点击日期框或 Apply，只让对应控件反馈；该语义在共享层实现，不逐页补禁用规则。
- `2026-10-20` 纯展示玻璃卡不缩放：`Connected devices` 与 `Self-consumption` 没有点击目标，不得因 hover 或按下放大；材质和指针光晕保留。`Sites online` 与 `Needs attention` 可点击，继续保留 hover / 按下缩放。该区分由共享材质 `interactive:false` 实现，不在页面或单卡补 `transform` 例外。
- 刷新只让图标转一圈并防重复触发，容器不旋转。图表首次可见轻量载入，标题、数值和坐标轴保持稳定，不循环、不伪装实时数据。
- 搜索与状态卡阴影不被裁切。页面底部留白由单独的布局文档负责，本规范只约束组件和动效，不在规则文件中改该几何值。

- 2026-10-20：载入效果只放在右侧大卡片内部，左侧边栏不做 Loading；工具站优先效率，真实等待超过 `140ms` 才显示骨架，快速加载绝不闪骨架。骨架必须像组件共享能力一样统一挂载，避免逐卡补动画或漏加；单次柔光扫过、内容随后淡入，不循环，不伪造进度。该要求适用于首页状态卡与图表卡的真实载入，不扩展为全屏 Loading。

## 文本、图标与控件状态

- 饼图右上区域、太阳中心是原稿实心字形；账户是原双箭头；分类折叠是原稿实心箭头。不得近似替换、用 Unicode 图标代替或重画字形。
- 侧栏 hover 文字统一为主文字色，深色纯白；禁止变彩色。中性图标也要实际变主文字色，不能被 SVG 内置透明度留灰；原始彩色图标保留原色。嵌套的图标与文字必须同时高亮。
- 账户名称默认 Labels/Primary；双箭头默认 Labels/Secondary；账户 hover / 键盘 focus 时姓名、头像和双箭头一起变 Labels/Primary。
- 未选中 tab 默认 Labels/Tertiary，仍可操作；hover 恢复原始图标和主文字色，不按 disabled 处理。选中侧栏导航无额外描边和投影。
- 主题切换按钮鼠标点击后不得残留 hover 主色；普通 DOM 焦点回 Labels/Secondary，只有键盘 `:focus-visible` 保持 Labels/Primary。
- 前进/后退图标视觉居中：可用默认 Labels/Secondary、hover / focus 为 Primary；不可用为 Labels/Quaternary，并用真实 `disabled` 或 `aria-disabled` 阻止鼠标、Enter 和 Space。 侧栏顶部三个历史按钮按设计稿保持 `36px` 圆形与 `8px` 间距；最右前进按钮的右缘与 Quick search 对齐，侧栏收窄后也要满足，不能使用固定 `left` 导致整体偏右。
- 2026-10-20 前进/后退行为：用户要求按钮必须有实际作用，不能只弹提示。历史属于**当前标签**，用于在当前标签内恢复侧栏页面，不切换标签；端点处真实禁用。每个标签各存一份历史，关闭标签时清理。
- `2026-10-26` URL 与刷新：地址栏必须反映当前激活标签的页面，Home 为 `/home`、Plants 为 `/plants`、电站详情为 `/plants/电站编号`。刷新、复制链接和浏览器前进/后退必须还原对应页面，不能刷新后统一回首页；未知路径不静默回首页。各标签仍保留自己的路由和标签内历史，切换标签时地址栏跟随。
- `2026-10-28` Home 返回不重叠：无论初次直接从 Plants、电站详情或其他页面进入，还是之后切回 Home，快捷入口、状态卡和统计区都必须在首次绘制前按当前可见尺寸重新布局，不能依赖刷新恢复，也不能出现区块重叠。
- 旧的账户上下文/通知浮层不得恢复；账户与通知入口已分别按后续确认的共享组件方案重做。
- 工具栏组内图标和图表三点菜单使用圆形 hover 底；扩大命中区时保持原图标视觉中心，不用整格矩形色块。

## 布局、数据与展示

- 2026-10-20 响应式布局纠正：用户明确不要“局部横向滚动”，横排卡片不能靠滚动查看；状态卡与业务卡在大屏一行四张，收窄后改为两行各两张，继续收窄后每行一张。区块与侧栏不要整体缩放，内容内区需要真实居中。侧栏可适度收窄，窄屏参考 Cloudflare 改为图标轨；状态卡右上箭头和玻璃底板不得越界。该要求优先于旧“内容画布固定 1000px + 区域缩放”的实现。
- `2026-10-30` 新页面外壳：除 Home 外，新页面统一按照 Plants 列表页面的结构开发。右侧工作区内的页面根视图透明并占满可用空间，顶部固定共享 40px 页头，页头放面包屑导航及同一行页面动作；正文在页头下方独立滚动。页面主体、主卡片、列表和网格默认横向铺满内容区，页面级内距使用共享 `--wd-page-inset`（当前基准 `24px`），不得套用 Home 专用 `1000px` 最大画布或 `48px` 阴影留白。只有长正文阅读列、对话框或组件已确认的可读宽度可以局部限宽，不能将整页统一收成居中窄栏。

- 页面级大标题（含首页）：semibold `590`，保留原 style 的字号、行高与字距；通用 `Large Title/Emphasized` 保持 700。首页专用：状态/图表卡片 `30px`、右侧整体底板 `10px`，保留原半径。
- `2026-10-30` 右侧内容区只能有一个共享投影，行为以 Statistics 页为基准。背景、`inset` 淡灰内描边、圆角和投影统一由 Home 外层 `#home-workspace-panel` 提供；Plants、Service Ticket 及后续页面根节点必须透明且不得再写背景或 `box-shadow`，不能在共用外层上叠加第二层更深的投影。
- `2026-10-30` **历史要求（页面可达性已被 12 月 3 日真实页面规则覆盖）**：Home 以外的所有页面必须使用共享数据页头，包括当时的 Statistics、Cell balance、Module balance、Device track、Wattsonic Technology、Your teams、End users 等 Coming soon 路由。不得新建头部样式；页头调用 `createPageHeader()`，标题随路由变化。当前 Cell balance、Module balance、Device track、Wattsonic Technology 与 Your teams 已是真实页面，不再使用 Coming soon 内容。
- 首页专用：统计周期胶囊使用共享日期选择组件：文字与日历图标默认 Labels/Secondary，hover / 键盘 focus 同步变 Primary；宽度按实际文字自动测量，不能固定宽度或裁切。刷新按钮右缘与下方图表卡片右缘固定对齐，胶囊只向左增长，间距 `10px`。
- 日期选择语义固定为 `Today`、`Yesterday`、`Last 24 hours`、`Last 7 days`、`Last 30 days`、`This month`、`Custom range`；输入 `Start date` / `End date`，通过 `Apply` 提交。选择预设只更新草稿，点击 `Apply` 才改变主周期标签；旧 `Custom date range…` 入口已废弃。
- 2026-10-20 日期输入纠正：输入框格式固定为 `YYYY/MM/DD HH:mm`，中间 `/` 和 `:` 固定显示、不可输入，只能按位填数字。格式错误时整框变红提示（含描边与图标），不能只让文字变红；错误态必须保持到用户改正，不能一获焦就消失。
- 2026-10-20 日期选择器 `Apply` 纠正：按设计稿使用饱和实心蓝，不接受被玻璃反射洗白的浅蓝；`Cancel` 保持中性玻璃。
- 2026-10-21 标准按钮组件：`Cancel` / `Apply` 一类胶囊按钮属于全站通用组件，浅色中性按钮与蓝色主按钮都必须使用共享样式，不能只服务日期选择器。后续面板、菜单、表单直接复用，禁止各自复制材质。
- `2026-10-30` 实心蓝主按钮在浅色模式 hover 时文字仍必须是白色，不能因共享控件 hover 规则变成黑色；默认、hover 和键盘 focus 状态都保持蓝底白字。该修正属于共享按钮状态，适用于 Publish / Apply / Save 等所有主按钮。
- `2026-10-30` 36px 圆形图标按钮 hover / 键盘 focus 时，不能只有玻璃边框放大而内部图标保持原尺寸。内部图标也应轻微同步放大，hover 使用 `1.06`、按下使用 `1.12`，并复用共享玻璃进入、按压和释放节奏；只改变视觉缩放，不改变图标布局盒、按钮尺寸或周边排版。
- 2026-10-20 日期选择器错误行纠正：报错文字放在两个时间框下方、收尾分割线上方，不能放在分割线下的 footer。出错时卡片不能一帧跳高，需从 433px 生长到 460px、报错行 0 到 30px 展开并渐入；改正后按同节奏收回。同一文案的重复报错不能重播入场导致闪跳。
- 2026-10-20 日期选择器标题与月份切换纠正：月份标题右移到与星期 “M” 字形左对齐，字号/字重为 14px / 510。切月时左右按钮与星期行固定，日期网格同方向滑动，月份标题交叉淡入淡出；选中区域不得在切换中消失。
- 2026-10-20 日期选择器退出纠正：关闭时内容与模糊底板必须同步淡出，最后整体消失；不得出现“只剩模糊底、没有内容”的空壳中间态。点击弹窗外或提交关闭都适用。
- 2026-10-21 浮层生命周期纠正：日期弹窗或其他页面级浮层打开时，点击侧栏、切换工作区标签或通过其他导航离开当前页面，必须关闭该浮层，不能把弹窗留在新页面上。该关闭与其他关闭入口共用同一退出动画，由共享浮层/路由生命周期处理，不在日期组件内单独写死。

- 首页专用：`Sites online` 与 `Needs attention` 点击后在当前标签跳转 Plants，不再弹摘要浮窗。Plants 自 2026-10-28 起已在本地示例数据上接入真实可操作的筛选；不能把它描述为服务端查询或权限过滤。
- 首页专用：`Period statistics` 底部的时区与 `As of` 文案永久删除，不隐藏、不恢复。
- 首页专用：`Newly commissioned sites` 与 `New devices added` 的柱状图使用 Figma 原稿 `15.24px` 柱宽，不压缩成细线，也不放大右侧原始 SVG 图表。
- 首页专用：浅色主题前两张状态卡右上箭头使用 `brightness(0) opacity(.55)`，不得纯黑；深色保持原稿。
- 首页专用：快捷入口与 `View all` 在 hover / focus 显示下划线；快捷入口区左右各内收 `20px`；行间分隔线 `1px`，分组末尾不追加分隔线。
- 首页专用 `2026-10-20`：`Recently visited` 列表每一行左侧始终使用上一版的中性时钟图标，不能换成页面彩色图标；页面图标只用于历史浮窗。两条 `View all`（Following 与 Recently visited）必须使用同一套下划线 hover / focus 反馈，hover 时文字转为主题主文字色（深色纯白、浅色主墨色）。点击目标不同：Following 的 `View all` 在当前标签跳转 Plants，Recently visited 的 `View all` 打开锚定侧栏历史图标的历史浮窗；两者都不能只弹提示、切换或新增标签。
- `2026-10-22` 历史浮窗图标：浮窗内每一行直接复用侧栏同路由图标，不另做统一化或特殊处理。Home 为灰色，Plants 保持黄色、Service ticket 保持蓝色，Cell balance、Device track、Wattsonic、Your teams、End users 等保持侧栏同款中性灰；hover 时文字与图标一起变为主题主文字色。不能把所有图标压成同一种灰，也不能用白色原图替换 Home。
- 首页专用 `2026-10-20`：最近访问需要在重新加载后仍有记录，并限制为最多 8 条；当前实现是本地 `localStorage` 预览归档，不能宣称已接云端。
- 2026-10-20 搜索与快捷键确认：侧栏 `Quick search`、首页内联搜索框中的 `Ctrl K` 必须与全屏/结果区共用同一套键帽样式，不能一处偏白、一处偏暗；两枚键帽之间保留 `4px` 间距，字体统一使用样式库中的 `Footnote/Regular` 与 SF Pro，禁止使用默认等宽字体。搜索底部操作提示改用英文动作名（`Navigate`、`Open`、`Close`），按键同样使用键帽外观；方向导航是一枚合并的 `↑ ↓` 键帽，不能拆成两枚。提示文字和空结果提示保持 `Footnote/Regular`，不能放大。全屏搜索框不再显示 `Ctrl K`。
- 2026-10-20 搜索浮层与形态：首页内联结果浮窗直接复用时间选择器的玻璃材质，不新建第二套材质；全屏搜索采用全页高斯模糊，点击空白区域或按 Esc 退出。两处搜索框始终保持固定高度的胶囊，结果面板独立出现在下方，不能与搜索框连成一块，也不能因结果内容向下延伸。搜索框点击/hover 不放大；需要与首页时间选择器一致，只保留材质高光。内联键帽组的右缘固定距搜索框右缘 `20px`，向左按实际键宽生长。
- 2026-10-21 全屏搜索退场：入场与退场互为反向，结果面板和搜索框依次向下位移消失，不另编一套复杂时序；背景模糊要完整保留到内容走完，再以较长的尾段平滑化开，不能比内容先消失。用户补充：退场与背景配合不好时，优先修背景收尾节奏——模糊不能过快变清晰，也不能到最后整层突然消失，必须和内容错落配合、末帧平滑归零。
- 2026-10-22 全屏搜索退场提速与背景缓释：进场节奏保持现状；内容退场要快，不能让用户等。结果面板、搜索框和遮罩保持反向错落，玻璃退场为 `180ms`、错落为 `40ms`。背景不能比内容先清晰，也不能在后段一下消失；遮罩延后 `70ms`、在 `490ms` 内按 `75% / 46% / 18%` 的模糊与底色比例分段化开，总退出约 `560ms`。提速不得变成硬切；退场 stagger 必须独立于进场 stagger，背景缓释只能在遮罩自身的时间轴上调整，不能拖慢内容、改变已认可的 `980ms` 入场或硬编码到组件局部。
- 2026-10-21 全屏搜索字段：全屏搜索框的材质、颜色、尺寸和图标必须直接复用首页右侧内联搜索框，外观保持一致，只隐藏右侧 `Ctrl K`；不能为全屏另写一套字段材质。`2026-10-22` 补充：可见占位文字也必须复用同一份共享字符串，全屏不能再单独写 `Search WattDesk`；无障碍名称可保持独立。共享字段的清除按钮必须在清空后刷新结果区，而不是留下旧查询结果。
- 2026-10-22 浅色全屏搜索再次确认：背景必须能看见后方页面轮廓，不能因追加不透明度或更大模糊变成平整灰面；结果卡片的黑色阴影要克制，不能读成黑色底板。上述偏好属于浅色搜索专用，不得扩散到深色搜索或其他浮层。
- 2026-10-21 搜索提示与结果行：底部 `↑ ↓ Navigate`、`Enter Open`、`Esc Close` 不能只是展示，必须分别执行推进选中、打开选中和关闭当前面板；鼠标点击后仍可直接继续输入与方向键操作。结果项不再上下两行，标题和分类同行为 `Plants - Pages`，标题用主文字色、`- Pages` 用次级灰色；保留原有 40px 行高、图标、回车提示和圆角，不通过改字号或行高换取紧凑。
- 2026-10-20 搜索历史：在首页内联搜索框有焦点或全屏搜索打开且查询为空时，结果面板展示本地保存的“Recent searches”，与左上角时钟按钮的最近访问页面是两套记录。历史搜索最多 8 条、可逐条删除、刷新后保留；历史项是查询词，点击后回填到搜索框，不当作路由跳转。
- 所有暂无真实内容的页面统一使用“图标 + Coming soon”：图标 `64px`，文字 `18px` / `510`，间距 `10px`；整组水平居中，并相对面板垂直中心上移 `119px`。彩色路由图标保留彩色，中性图标灰色；进入时 `4px` 淡入，减少动态效果直接显示。
- 空状态是内容层保底，不创建卡片、不拦截指针、不覆盖未来真实内容；有真实内容后移除占位。

- `2026-10-26` 电站列表（Plants）：桌面端占满右侧内容面板并随面板自适应，不套用首页 `1000px` 上限；窄桌面允许表体自身横向滚动，不能整页横滚。不做行多选、批量操作、行尾菜单或行内按钮组，整行点击进入 `/plants/电站编号`；详情视觉未立项前使用明确的预览占位，不虚构设备数据或控制能力。搜索覆盖电站名、公司、安装商 / 分销商与 SN；筛选统一在一处（类目和筛选条已由 `2026-10-28` 条目更新），排序只覆盖名称、功率、状态、固件版本、最后更新。状态用彩色圆点 + 文字表达五态（正常、注意、部分离线、离线、未绑定）。自动新建的电站名显示 `?`，hover 或键盘聚焦时给出解释浮层。空状态区分“无电站”与“搜索 / 筛选无结果”。`New plant` 是唯一主操作，点击只给出透明的预览气泡提示，不假装已创建。
- `2026-10-27` 电站列表改为 Linear 式横向信息列：收藏在最左、与页面标题 `Plants` 左对齐，未收藏时保留位置但不显示按钮；在线状态图标紧贴电站名左侧、只显示图标（在线 / 离线 / 部分在线 / 未绑定），名称右侧接 Device、Power，再接 Status；Status 显示 `Normal / Attention / Unbound` 的图标 + 同色文字；最后是 SN、软件版本、更新时间。电站名字号较大、主文字色，其余内容统一更小并保持灰色或对应语义色；表头与各行共用同一组左对齐列线。整行 hover / 键盘焦点用 10px 圆角高亮块，动效沿用共享节奏；焦点离开后背景淡出期间四角仍须保持圆角，不能先变成直角；收藏点击不得触发行跳转。补充确认：在线状态图标按原稿配色实现（`ink` 跟随主文字色，浅色模式由白改黑；`muted` 保持 30% 透明；警示红保留 `#FF4245`），四份原稿归档在 `design-preview/design/figma/plants/` 并以行内 SVG 渲染；Power 左对齐且列宽最终收窄至 60px。
- `2026-10-27` 电站列表第二轮微调（列宽与拉伸权重已由 2026-10-28 宽屏条目覆盖）：收藏按钮不使用灰色底，hover / 键盘 focus 只把图标提为主文字色；收藏列 32px，图标左内缩 8px、不贴表格左缘，收藏图标、信号图标与电站名的可见间隔统一为 10px。表格最小宽度 916px；Device 左内缩 20px。软件版本列头显示 `Firmware`，完整 `Software version` 保留在 Columns 菜单和无障碍名称中。列表正文（Device、Power、SN、软件版本）统一改用更深的 `Vibrant Labels/Secondary`，更新时间仍为 `Labels/Tertiary`。Status 的 `Unbound` 复用在线状态列未绑定的信号图标（14px），颜色继续用当前中性文字色，不转红。表体顶部内距必须放在滚动区之外，滚动时表头以上不能漏出上一行文字。Plants 的紧凑搜索框使用共享玻璃 hover / 按下缩放；首页内联与全屏搜索仍保持固定胶囊，不放大。
- `2026-10-27` 电站列表收藏置顶：收藏后该电站要自动移到列表最上方，收藏项组成置顶组；组内保持当前列排序，未收藏项保持普通排序。取消收藏后立即回到普通位置，不留在顶部。刷新后置顶状态仍需保留。置顶 / 取消时行位移使用共享动效，优雅自然；减少动态效果时直接到位。这是列表排序规则，不是额外新增“收藏”分区或第二个列表。
- `2026-10-29` Plants 详情标签与未关联设备提示：点击电站列表任一行必须**新建并激活**一个以电站名命名的标签进入 `/plants/:id`，原 Plants 列表标签继续保留；`Back to Plants` 关闭当前详情标签并返回来源列表标签。若直接刷新进入详情、没有来源列表标签，则在当前标签内返回 Plants，不能把唯一标签关空。列表名称为 `?` 的电站仍是可点击、可进入的电站；其标签名和详情主标题都显示 `?`，不得显示 `Unassigned device`。`?` 提示固定为 `This device is not currently associated with any plant. Please proceed with the setup.`，并允许鼠标从触发按钮移入浮窗且保持打开；提示中的 `setup.` 加下划线、可点击，不显示按钮底色或外框、不从原说明段落换到独立一行，hover 只把文字提为主题主色；点击后新建并激活 `?` 详情标签。侧栏与首页快捷入口仍按原规则在当前标签内导航。
- `2026-10-29` 电站列表 Status 行内间距：状态图标与文字需要比旧值更紧凑，最终间距为 `4px`；图标与文字继续同色、垂直居中，筛选浮窗中的条件间距不随表格一起改变。
- `2026-11-04` Plants Status 列必须显示状态图标 + 同色文字：Normal 为绿色勾选、Attention 为红色警示、Unbound 为灰色状态符号。所有遮罩图标节点必须同时包含 `.plants-icon` 基础绘制类和 `--icon-mask`，不能只设置颜色和尺寸。
- `2026-11-04` Plants Overview 视觉精修：页签必须使用胶囊形并取消标签组底部横线；详情页左右内容需要与工作区边缘留出 `32px` 安全距。收益统计与下方趋势图和图例必须从左侧内容线横向撑到右侧内容线，不能只占中央列；整张 Overview 画布必须填满页头与页签以下的可用高度，不能在上半屏结束并留下大块空面板。
- `2026-11-05` Statistics 与 Energy trend 只需要两条与标注一致的横向分隔线：每块顶部一条，移除四周描边、圆角外框和底部线，不使用实底或底部填充拼接。两块现统一为 `1px` 全幅不透明分隔线，左右外扩与颜色以 2026-12-01 最新规则为准；块间保留统一间距，内部内容必须对齐、整齐，窄屏也不能溢出。
- `2026-11-05` Plants Overview 的非必要文字继续删除：`Energy flow` 标题与 `LIVE` 最终全部删除；Energy trend 删除图例、纵轴刻度与底部 `00:00 · 24h` 时间范围。趋势模块、模式切换与 Today 周期按钮继续保留。
- `2026-11-04` Plants Overview 的 `Energy flow` 内容暂缓：当前只保留透明布局占位，内部设备、PV / Battery / Grid / Home、连线、读数和所有装饰圆环全部删除；渐变、背景、边框、圆角与阴影也必须移除，后续设计明确后再加入，不得从旧实现恢复。
- `2026-11-04` 逆变器统计默认天视图：`Statistics` 使用一个连续面板，默认进入 `Today`，用竖向分隔线分成 Energy、Savings、Self-powered、Current state 四组；展示购售电、电池充放、光伏/家庭用电、节省拆分、自给来源与当前状态。当前最终版本已支持 Day / Month / Year / Total；不得再用同一组数据伪装成其他周期。
- `2026-11-04` Plants Overview 顶部状态条只占中间主列，右缘停在 Operations rail 左侧；Operations rail 从下一行开始并与 `Energy flow` 对齐。运行状态、通信、天气、地点与本地时间使用图标 + 值显示，不恢复空泛的 System / Updated 文案。`2026-12-02` 最终规则覆盖旧中宽断点：桌面四项保持单行，空间不足时只收窄地点文字，`≤900px` 才顺序展开。
- `2026-11-04` Plants Overview 页头收藏：收藏按钮与电站标题间距收紧到约 `4px`，图标必须与标题文字垂直居中。收藏不使用玻璃材质，尤其不能出现玻璃底部高光。外层按钮命中区与布局盒不得移动，只让内部图标在自身中心整体放大；hover / focus `1.28`、按压 `1.38`，使用共享动效节奏，不能产生向右或向左的位移。
- `2026-11-04` Plants Overview 页签必须按 Service Ticket 的 `All / Mentioned me / Created by me` 完整结构重写：使用共享 `.wd-scope-control` 容器与 `.wd-scope-button` 按钮，标签为 `Footnote/Medium`（13px / 510）。未选中必须是无描边的实体 `Fills/Quaternary` 胶囊，选中使用 `Fills/Primary` 与共享 1px 内描边，不再使用透明底加外描边。页签高度与 Service 范围控件一致为 36px，按钮间距统一为 4px，标签行也必须复用 Service 工具栏的上 `16px` / 下 `14px` 留白。两个页面共用同一状态与 hover 规则。
- `2026-11-04` Plants Overview 三个范围页签必须使用同一套尺寸、字体、实体填充和 hover 颜色节奏；`Devices / Site details` 即使仍是禁用占位，也需要有 hover 反馈，但不能触发跳转或改变页面。
- `2026-11-04` Plants Overview 页签的 hover 必须明显可感知：与 Ticket 范围按钮共用整体放大 `1.045`、按压 `1.09` 的共享节奏；禁用页签同样放大并提亮，但保持不可点击。禁止通过单独降低透明度表现禁用，因为文字会再次变成看不清的灰色。
- `2026-11-04` Plants Overview 的 `Energy trend` 控件：把 `Power / Energy` 改为玻璃背景的分段切换，并增加两个仅用于查看效果的占位项；外层整体和内部选项都要有 hover 放大与光效，选中胶囊在切换时平滑移动到目标选项，高度统一 36px。`Today` 是时间按钮，不能并入模式切换，必须完整复用 Home 的周期按钮样式、日历浮窗、预设选择和 Apply 提交。
- `2026-11-05` `Energy trend` 切换精修：选项文字必须与 36px 胶囊垂直居中，不得产生基线下沉感；使用 flex 居中，并允许共享组件对当前字体施加 `-0.5px` 的字形墨迹校正。选项 hover 不能出现第二层圆角矩形底，只保留文字提亮、选项缩放和轨道光效；选中胶囊不得加描边。选中胶囊上下各内缩 `4px`，左右必须铺满当前选项并贴合相邻选项边界，不能因左右额外内缩在选项之间保留空隙；外框左右 `4px` 内距负责首尾留白。占位文字改为参考图的 `All / Default / Battery / Frequency`。每个选项宽度必须随文字内容自适应，不能等分撑满，左右内距最终定为 `18px`，相邻项间距 `0px`。切换胶囊必须只播放一次平滑位移动画，外框总高度固定 36px。
- `2026-11-05` 分段切换的所有通用规则必须收束到共享组件：页面不得保留专属尺寸 class、局部间距或宽度覆盖；组件自身管理默认几何、文字光学居中、移动胶囊、hover、键盘、响应式宽度与销毁逻辑。
- `2026-11-05` Operations 卡内距继续按统一网格收口：卡片标题顶部与左侧留白相等，标题和下方内容之间增加留白；18px 卡片圆角与圆钮曲率协调。Ticket 加号保持 `36×36`，位置可在右上角调整，但上/右边缘间距一致，并尽量与左侧标题垂直居中。
- `2026-11-05` 电站 Operations 子页不再显示 Overview / Devices / Site details 标签行；占位内容必须在页头以下的完整正文区域中居中对齐。子页中收藏按钮必须保留并紧贴电站名；电站面包屑 hover 胶囊必须保留与 Plants 一致的左右对称内距，不能用删掉右侧内距的方式让文字贴边。
- `2026-11-05` Operations 三卡标题不再使用放大的 `14px`，统一回调到 `13px / 590`；正文和日志仍保持至少 `12px`，保持标题与内容的层级差异。
- `2026-11-05` Energy flow 顶部标题和 LIVE 区域全部移除，空流动舞台向上扩展并铺满容器；Plant context 保留状态、通信、天气和地点时间，但删除背景底板与圆角。
- `2026-11-05` 无故障状态不要重排图标与文字的内部关系，保持原来的左右排列，只把整组在卡片剩余区域居中并轻微上移。无工单提示同样轻微上移，视觉中心不要偏下。
- `2026-11-05` Statistics 与 Energy trend 之间的纵向节奏需要重新分配：上半部分增加间距，趋势图底部的大块空白回收。模块之间的横向分隔线必须比图表基线更粗、更明显。
- `2026-11-05` Energy trend 的三条横向网格线需要调细；最终使用 `0.6px` 非缩放描边，保留现有颜色与透明度，数据曲线和模块分隔线不得同步变细。
- `2026-11-05` Plants Overview 主视觉内容区继续留空，等待后续填充；其他区域由实现方统一优化，但不新增真实设备、后端或控制能力。站点信息按系统状态与环境信息分组；Statistics 减少图表形式，Savings 使用总额加比例条，Self-powered 显示中心百分比，设备单行摘要不得留下大块空白；Trend 建立主次曲线层级；Operations 三卡使用统一的标题行与正文结构，并补齐浅色内容可读性。
- `2026-11-05` Statistics 四组内容必须真正对齐，而不只是视觉接近：四组使用相同宽度和高度，组与组之间保留清晰间距；组标题略大于普通标签，四个标题同顶同基线；每组正文从同一位置开始，组内同属性标签、状态和值分别对齐。等宽后 Savings 来源名称不得被截断，必要时改为单列列表。
- `2026-11-05` 重新按原设计核对 Statistics 四个部分的含义：Energy 是购售电、电池充放、光伏和家庭用电；Savings 是各来源产生的金额与总额；Self-powered 是家庭用电来源的占比与对应电量；Current state 是实时状态和瞬时功率。新样式必须同时表达这些语义：Energy 使用标签在上、数值在下的方向化指标；Self-powered 每行同时显示 kWh 与百分比；Current state 将状态和功率合并为黑白灰语义胶囊。中窄桌面改用 2×2 等宽组，避免为了维持四列而截断内容。
- `2026-11-05` Statistics 使用 lieflat-charts 重做为网页图表。选型必须先比较 Lupi Editorial 与 Lupi Basics，且同一批模板不重复；最终锁定 Energy = F6 Paired Rungs、Savings = L3 Barcode Lollipop 横置版、Self-powered = L10 Radial Patchwork。Current state 不再绘制图表，改为四行状态条。图表只使用黑白灰，不使用品牌彩色；Energy / Savings / Self-powered 通过 hover / 键盘 focus 显示局部读数；Current state 必须默认显示文字状态与功率。
- `2026-11-05` Statistics 不能只剩细线：Energy、Savings 和 Self-powered 的梯档、刻度与图标必须保留可辨认的实体重量。Energy / Savings / Self-powered 可以继续通过 hover / focus 展示详细值，但 Current state 必须默认展示 Battery / Grid / Home / Solar 的文字状态和对应 kW，不能只画无文本图形。
- `2026-11-05` Savings 的 L3 Barcode Lollipop 横置版不要再绘制整块纵向网格；每一根水平收益线都要有独立浅灰底轨。最长收益的右端使用实心圆点，其余右端使用空心圆点，所有端点放大，金额继续通过 hover / focus 查看。
- `2026-11-05` Savings 左侧来源文字不要全大写，改为句首大写并使用 `11px`；文字必须与对应横线垂直居中，同时整列文字左缘与 Savings 标题左缘对齐。行底轨需要在深色和浅色主题中都清楚可见。四行数据需要适度拉开，当前最终行距为 `26` 个 viewBox 单位，1519px 视口实测约 `23px`。
- `2026-11-05` Statistics 图表 hover 浮窗必须使用共享玻璃材质，不能用页面私有半透明底。浮窗要根据当前行线条动态放在线条上方，与线条保留 `6px` 且左缘与线条起点对齐，不能与线条重合；Savings 用单行标签 + 金额，不能覆盖左侧标题或右侧总额。
- `2026-10-29` Plants 多设备与筛选并集：电站可同时包含 Inverter、BMS、Heater 三种设备；Device 筛选选项顺序固定为 `Inverter / BMS / Heater`，表格按同一顺序组合显示，例如 `Inverter/BMS/Heater`。Device、Connection、Running status 多选时必须采用“任一选中值命中即可”的并集逻辑，不能要求电站同时满足所有选中值。Running status 的未绑定态统一显示为 `Unbound`。
- `2026-10-29` Plants Device 列间距：短设备名右侧的留白过大，Device 列需要收窄但保留 `20px` 左内距；剩余宽度交给电站名和其他指标列，不通过挤压文字或改变行高解决。
- `2026-10-29` 电站列表刷新：点击刷新按钮要在现有图标旋转反馈和防重复触发之外，清空全部筛选、恢复默认列显隐，并把排序恢复为默认 `Last update` 降序。三项配置需一次恢复，不能逐项闪烁；搜索词与收藏状态保持不清除。
- `2026-10-29` 全局 toast 位置：收藏、刷新、周期和预览操作等短提示统一显示在视口顶部，不再放到底部；垂直中心与数据页共享面包屑当前项中心对齐，实际位置以共享 `top:70px` 为基准。`2026-11-19` 清除旧的 `calc(50% + 140px)` 固定偏移：页面级 toast 一律使用视口中心；只有真正限定在局部内容区的 toast 才按目标容器实时居中。Inverter settings 的保存、恢复和校验提示属于页面级顶部反馈，要求视口居中，不能偏移到右侧内容面板。
- `2026-10-29` 共享动效审计与补充：toast 必须有统一的轻微下落淡入、上浮淡出，位移各 `4px`，使用浮层进入/退出 token，减少动态效果时立即切换；筛选条件文字按钮的 hover 底色沿用共享 `240ms` 进入 / `360ms` 离开，不允许局部另写时长。筛选条件中的状态图标与文字间距收紧为 `4px`。筛选条加号打开的面板在新增条件导致加号位置变化时保持初始视口位置。Attention 图标必须使用完全透明 alpha 归一化后的掩码，实际以完整 `#FF4245` 红色显示，不能再被导出透明度削淡。
- `2026-10-29` 二级筛选浮窗纵向对齐：二级浮窗整体上移，使第一个选项与一级类目行对齐，例如 `Online` 与 `Connection` 同一水平线；Company 的搜索框高度计入偏移。页面顶部没有足够空间时允许安全夹紧，不对齐到视口外。
- `2026-10-29` 电站筛选与可视性（最终交互）：筛选主浮窗只保留 Company / Device / Connection / Running status 四类；主筛选浮窗为 `260px`，Company 条件浮窗为 `288px`，Device / Connection / Running status 条件浮窗统一收窄为 `208px`，选项不换行。工具栏筛选入口右缘与列可视性浮窗右对齐；已应用筛选条中的加号复用同一筛选内容和交互，但必须在加号下方展开并与加号左缘对齐，不再回落到工具栏位置。默认高度贴合内容、hover 类目不位移，二级用独立 Glass Surface 并稍微覆盖一级内缘。Company 必须在最上方，搜索框复用共享玻璃组件；共享搜索清除按钮必须为 `18px × 18px`、垂直居中，不能被浮层通用按钮样式加上内距。公司树需要更多多层假数据、行距紧凑，名称使用较小字号，仅在确实超长时换行，不出现横向滚动条，复选框与第一行文字垂直居中；超过弹窗上限时滚动，滚动条贴卡片右缘。展开按钮与复选框同为 `16px` 方形，箭头为 `12px`，两者垂直中心对齐。Company 专用的紧凑缩进不得影响 Device / Connection / Running status，后者必须保留标准内容内缩，不能贴边。若选择顶层公司，筛选条只显示该顶层公司，不展开所有子公司 chip。Company / Device 不显示条件图标，Connection / Running status 保留状态图标，且表格与筛选条件中的图标都必须使用不透明颜色；Attention 从详情页返回后仍保持红色。所有条件不显示关联数量。一级和二级内容使用共享内胆规范，标题距顶部和左右约 20px，公司列表通过减少左右空隙释放更多内容宽度；列菜单沿用同一标准。类目 hover 需要意图延迟，鼠标斜穿其他类目前往二级时不能误切换，参考 Windows 上下文菜单。点复选框立即筛选且浮层都不关闭；点条件文字或主体则筛选并关闭。已应用筛选条使用 `Backgrounds/Tertiary` 实底，浅色为纯白并用于强调当前条件；chip 使用 `Fills/Secondary`，不得呈现偏粉/偏紫的透明叠色。每个具体条件一个短 tab、只写条件文字；唯一 `Clear` 固定在右侧并在多行时垂直居中。工具栏本身透明；浅色固定表头使用与主面板相同的底色，避免第二条白带且继续遮挡滚动内容。搜索字段绘制层级高于筛选条与固定表头，玻璃投影必须完整覆盖下方表面，不能在交界处形成浅边。工具栏有筛选或列修改时右上蓝点放大为 `7px`。删除 `Plant type` 列选项，筛选 / 列按钮改用本次提供的 Filter / Tuning 图标。
- `2026-10-30` Plants 深色表面修正：已应用筛选条改为 `Backgrounds/Tertiary Elevated`（深色 `#3A3A3C`、浅色纯白），不能继续使用与面板渐变左端相同的普通 Tertiary；表头不能出现实色矩形或滚动内容的模糊带，必须与数据滚动区分成两个层，表头透明显示父面板背景并与表体列宽、横向位置同步。浅色筛选条纯白和表头主面板底色保持不变。
- `2026-10-29` 公司筛选滚动条（最终交互）：Company 条件浮窗必须直接复用 Plants 表格的共享滚动反馈样式，默认 `6px`、hover `8px`、圆角、hover 颜色和拖动一致。公司名称与滑块必须留出清晰间距，左侧不保留多余空白：列表容器内距约 `4px`，层级每级 `12px`，名称与默认滑块至少留约 `8px`。Company 列表必须启用共享上下弹性：顶部继续下拉、底部继续上拉时只有列表内容位移，标题与搜索框固定，回弹产生的空白必须透出同一 Glass Surface，不能出现更暗或更亮的色块接缝；滑块随回弹缩短并在松手后恢复。轨道在选项视口上下各留约 `4px`，右侧距卡片边缘约 `4px`。后续所有可见滚动条只能通过共享 `createScrollFeedback()` 接入，不得另造视觉或复制回弹逻辑。
- `2026-10-29` 小筛选浮窗内容留白：Device、Connection、Running status 的选项内容整体右移到约 `20px` 左内缩，选项按钮内的文字再向右保留 `8px`，复选框、文字与 hover 背景四周不贴边。只调整水平布局，浮窗原宽度和底部位置不得变化；Company 的紧凑树规则继续独立。
- `2026-10-26` 电站列表修订（按钮于 2026-10-30 更新）：`New plant` 使用共享 `createPageHeaderAction()` / `.wd-page-action`，高 28px、左右 10px 内距、6px 图文间距、14px 图标和 13px / 510 文字；默认透明且无描边 / 阴影，hover / focus 只出现 `Fills/Tertiary` 浅灰胶囊并转主文字色。工具栏第二行左侧只放搜索，复用 `createSearchField({...,size:"compact"})` 的 36px 字段（与侧栏 Quick search 同高、同 18px 圆角、同内距与字号），仅为内容宽度设页面参数；筛选 / 列展示 / 刷新继续使用共享 36px 圆形玻璃按钮。`Plant type` 默认隐藏；`Plant name` 左移到与页面标题 `Plants` 同一左缘；功率与状态文字统一为 13px（`Footnote/Regular`），不继承浏览器默认字号。
- `2026-10-26` 电站列表工具栏留白：工具栏控件不得贴住页头底部 1px 分割线；搜索与右侧图标按钮组保留 `12px` 上方内距，下方继续与筛选 chips / 表格保持 `8px` 间距。该留白只属于 Plants 页面。
- `2026-10-26` 电站列表左右留白：页面内容左右内距要明显大于面板默认贴边，与页头上下留白协调；用户先确认 16px 仍偏小，再要求加大，最终采用 **24px**。标题、搜索、表格左缘保持同一条线，`New plant` 与表格右缘对齐。该调整只作用于 Plants 页面，不升级为全站内容内距规则。
- `2026-10-26` 电站列表分割线：页头 `.plants-header` 底部的 1px 分割线要通到面板两侧（`::after`，按 `--plants-page-inset` 外扩到面板两侧），同时**删除表体顶部线与表头底线**，整页只留页头这一条线，行与行之间也不画线。标题使用 `Subheadline/Emphasized`（15 / 590），页头不再显示电站数量。
- `2026-10-28` 电站列表宽屏间距（最终值）：宽屏下右侧指标区不要过度拥挤；面板内容宽度在 `1100–1500px` 间平滑过渡到 `Plant name 0.7 / Device 0.1 / Power 0.04 / Status 0.16 / SN 0.2 / Firmware 0.08 / Last update 0.12` 的拉伸权重，避免电站名列吞掉几乎全部余量。表格内容保留左右 24px 内距；所有列随面板宽度自适应，不产生横向滚动。
- `2026-10-28` 电站列表示例数据：在原有 26 条基础上再增加 20 条演示电站，总数 46 条，只用于让长列表和滚动条长度更接近真实使用状态；数据仍是本地假数据，不接后端。
- `2026-10-28` 电站列表滚动条与回弹：右侧滚动条使用与侧栏控件一致的纤细圆角滑块，默认 `6px`，hover 时在同一轨道内平滑增至 `8px` 并提亮，进入使用 `240ms`、离开使用 `360ms` 的共享 hover 节奏；滑块可直接拖动。轨道顶部从固定表头下方的数据内容起始线开始，不能侵入栏头；底部必须留出约 `10px` 安全空白，使滑块圆头和内容底板都清晰可辨，任何滚动位置都不得伸出内容区。滚动条与面板右缘保留 `10px` 空隙，宽窄屏保持一致。列表位于顶部或底部时继续向外滚动，需先经过约 `4px` 粘滞区，再逐步显示不超过 `16px` 的主题背景空白；回弹过程中滑块应同步收缩，松手后使用 `640ms` 共享弹性缓动恢复位置与长度，减少动态效果时直接复位。该交互属于可复用长列表能力，已抽为共享组件；Home 主画布、搜索面板和菜单现有滚动区不因统一样式而自动替换。

- `2026-11-18` Site details 2 地图左侧泛白需要去掉：Hero 不叠加径向蓝光或白色装饰层，地图左缘使用同色暗化渐变并向左延伸约 `52px`。Hero 四个指标卡保持两行结构并整体垂直居中，标签和主值分别对齐；Commissioned 的日期与时间写在同一行，主值使用中等字重 `510`。地图信息国家在上、地址在下；编辑态国家可选择、地址可输入并使用共享编辑字段样式。Edit / Cancel / Save changes 放在 Hero 地图侧右上角。

## 工作区标签与导航

- `2026-12-01` 工作区标签不得因刷新竞态或重复打开产生完全相同的页面。Plants 列表只保留一个标签；已有 Home 时点击 Add 只激活原 Home，没有 Home 时才新开临时 Home，临时 Home 导航到已有标签后关闭。同一电站的 Overview、Devices、Site details、设置或不同选中的子系统属于不同页面，可以分别保留为不同标签；同名标签必须显示页面上下文。带业务参数的入口激活已有 Plants 时还要应用新筛选。刷新恢复时相同规范页面只保留第一个标签，并把活动重复项的最新视图合并到保留标签。
- `2026-12-01` 切换、键盘切换或关闭工作区标签时，如果 Site details、Service Ticket 编辑或回复草稿等页面存在未保存修改，必须显示统一 `Discard / Stay` 确认。Stay 保持原标签、内容、滚动和焦点；Discard 后才切换或关闭。重新打开已有标签使用轻量 toast 提示，不额外创建重复标签。
- `2026-10-29` 工作区标签拖拽排序：标签主体可按住后水平拖动，跨过其他标签时即时换位，释放后吸附到最终槽位；拖拽本身不得切换或关闭标签，当前活动标签、页面内容和 URL 保持不变。触控设备同样支持，溢出时拖到左右边缘自动滚动。键盘必须有等价重排方式，并且换位后焦点不丢失；最终顺序按 2026-10-30 的会话持久化规则保存。
- `2026-10-30` 工作区标签刷新恢复：多个标签必须在同一浏览器标签页内刷新后保留，包括顺序、活动标签、各标签 `{route, params}` 和页面滚动位置。状态存 `sessionStorage`，普通刷新保留、关闭浏览器标签页清空；当前 URL 优先。标签内前进/后退栈、来源标签关系和未提交业务草稿不恢复。失效路由或不存在的电站/内存工单应剔除，不能阻塞启动。
- `2026-10-30` 最近访问与历史层级：`Recently visited` 和左上角历史浮窗共享同一份跨标签归档。`/` 左右必须各有一个可见空格，首页与浮窗一致；不能靠原始空白字符，使用共享内距保证。路径必须保持单行、不溢出；空间不足时优先让紧邻末级的父路径露出来，再缩短单页标题并在中间使用 `…`，例如 `Service ticket / MPPT charge reduc…or no reason`。只有父级加最小可读末级仍放不下时，才丢弃较早层级并在最前显示 `… /`。完整标题保留在 `aria-label` 和 `title`。父级与分隔符使用 Labels/Secondary，末级使用 Labels/Primary；首页整条路径的 hover / focus 下划线必须连续。
- `2026-11-13` 所有可点击的锚定浮层都必须支持同一触发器二次点击收起，不只 Recent activity：第一次打开，再次点击关闭，第三次重新打开，`aria-expanded` 与可见状态同步。当前范围包括顶栏 Language / Appearance / WattDesk、Home 图表菜单与日期选择、Plants 筛选 / 列 / 追加筛选、设备更多操作、Site details 自定义下拉与 Owner actions、Statistics 周期，以及 Service Ticket 的状态 / 电站 / 工单 / 回复菜单。共享层必须统一实现，不能逐页复制“先全关再重开”的逻辑。
- `2026-11-17` Devices 每个收起状态的 Battery Cluster 在箭头左侧增加模块数量（例如 `6 modules`），文字使用更淡的次级层级。
- `2026-11-17` Site details 桌面布局调整为：左列 Basic information / Electricity price / Installer contact，右列 Owner information / Visitor management / Plant picture。Installer company、Contact email、Alarm email recipient 与 Address 使用更宽值列；Visitor 空态压缩；未连接说明只在本地开发预览显示；Danger zone 只在编辑态出现并横跨两列，位于全部资料模块下方。
- `2026-11-17` 新增 `Site details 2` 页签用于新旧布局对比，原 Site details 保留。Hero 与资料卡不描边、不投影；Hero 使用更高一级实色表面和页面区分，不能依赖阴影，也不能与背景融成一片。Hero 不重复公司/SN；地址只放地图内，并分为地址与国家两行；定位图使用单个面性图标，不要圆形底盘或多层光环，删除浮动徽标、经纬度和 token 占位文案。下方卡片统一调整：标题、标题图标和右上角加号（如有）放回卡片内部；所有卡统一 16px 标题-to-正文间距，并去掉标题下方横线。第一行 Energy & tariff、Installer & support 需要更紧凑等高，左侧不能留下大块底部空白；Installer 改为整行公司/联系人摘要 + 底部邮箱/电话双列信息块，不做列表。编辑态 Company 和 Contact 可选择，Email / Phone 关联联系人自动带入且不可编辑，Alarm email 为仅编辑态可操作的开关。第二行标题恢复为 `Owner information`，放三个信息完整的示例账户，每个都有头像、姓名、邮箱、电话和三点操作菜单；上下行间距略收紧，邮箱和电话字号一致。Plant picture 使用面性标题图标、紧凑空态和右上角小圆形加号，无图矮、有图随图片增高。Visitor 独立放在 Owner 下方左列，空态文字颜色与 Plant picture 一致且不要大块底部留白。正文统一 14px / 20px。Mapbox 未配置 Token 时使用无文案预览，不能伪造真实地图。
- `2026-11-18` Site details 2 最终覆盖上方同名规则：地图信息按“国家在上、地址在下”显示，地址允许更长；编辑态国家为下拉、地址为共享编辑字段样式的输入框。Edit / Cancel / Save changes 固定在 Hero 地图侧右上角。地图左缘渐隐向内容列左移约 `52px`；Hero 指标为两行布局，标题和主值对齐、整组垂直居中，Commissioned 日期时间同一行。
- `2026-11-18` Site details 2 编辑态隐藏地图定位图标；Country、Installer company、Contact 使用同一套共享选择触发器与 Glass 选项浮窗，不能出现样式不一致的下拉。地址默认展示完整街道地址并支持较长输入。浅色模式下地图信息层用白色渐隐底和深色文字。地图渐隐向内容区扩展时，Hero 文案层必须在最上方，不能遮住指标卡。
- `2026-11-18` Site details 2 地图卡继续向左扩展 `84px`；地图国家/地址信息与左侧指标卡底边基本对齐并再上提约 `6px`；定位图标移动到地图约 `64% / 41%` 的上右空白区域。
- `2026-11-18` Site details 2 Hero 底色必须与下方资料卡一致，不能更深或接近页面背景；Hero、资料卡与地图桥接统一使用同一 surface token。
- `2026-11-18` Site details 2 地图信息文字需要与左侧卡片底边对齐，但底部遮罩必须贴齐 Hero 底边，不能因为上提文字而让地图底部漏出。
- `2026-11-18` Site details 2 删除 Hero 的 Plant type 与 Normal 两个胶囊；Hero、下方卡片和地图桥接使用同一提高对比后的 surface，不能让多个卡片看不清或融入背景。
- `2026-11-18` Site details 2 Hero 要更高、更平衡：标题区增加上下留白并支持共享标题编辑；四个指标改为 2×2 透明、无描边图标信息组并略微降低高度，右侧地图比例放大，整体高度约 `264px`。
- `2026-11-18` Site details 2 所有卡片内容左右留白统一加大到 `20px`，Energy 的标题和四行数据也必须同步，不再保留 `16px`。
- `2026-11-18` Site details 2 卡片颜色参考 Service Ticket，深色主题统一使用其 `Backgrounds/Secondary`；不要比页面背景更深，也不要保留 Energy 独立填充。
- `2026-11-18` Site details 2 页面内分隔线和描边必须遵循全局规则，统一为 1px `Separators/Non-opaque`，不能出现不同颜色或粗细。
- `2026-11-18` Site details 共享下拉选择组件的箭头最终调整为 `14px`，所有页面一起生效。
- `2026-11-18` Site details 2 的 `Energy & tariff` 参考旧版 `Electricity price` 板块样式，但标题继续保持在新版卡内。行序固定为 `Timezone / Price area / Currency / Grid price`，查看态和 Edit 态不得改变。每一行不能再沿用旧版 `52px` 高度，压缩为 `44px`，并使用下方资料卡共享的左右 `20px` 内距；标签使用 `14px / 510`，值使用常规字重标准界面字体。卡体需要与下方卡片参数一致，在上、下各保留 `16px` 内距，不能紧贴最后一行。该卡按自身内容高度顶对齐，不能为了和 Installer 等高而被拉伸；进入 Edit 后卡高必须与查看态一致，标题和四行标签位置不得移动。四项都属于可编辑项目，进入 Edit 后必须分别切换为数字输入与共享 Glass 选择器，而不是继续显示只读文字；Currency 变化时 Grid price 单位同步更新。
- `2026-11-18` Site details 2 的 `Installer & support` 标题保持不动。Installer company 与 Contact 采用完全相同的上下排版，`12px` 次级标签在上、`14px / 510` 信息值在下；每组最左侧使用 organisation / user 原始图标，联系人不再显示头像。邮箱和电话在联系人下方直接拼接为 `邮箱 | 电话`，不显示 `Email / Phone` 标题；两者统一为 `13px / 18px / 400` 次级色，并分别点击复制，不能使用 `mailto:`、`tel:` 或跳转。Alarm email 作为底部设置行，其分隔线必须左右贯穿卡片；Alarm email 文案右侧增加 14px 圆形 info 按钮，hover / keyboard focus 时显示共享 Glass Surface 说明：“Alarm emails will be sent to the installer contact email when selected critical device alarms occur.”。info 按钮使用普通 pointer 光标，不显示系统 help 问号光标。该卡最终与左侧 `Energy & tariff` 等高。Company / Contact 的编辑选择、联系人联动邮箱电话、Email / Phone 在编辑态仍可点击复制、Alarm email 仅编辑态可切换这些功能必须保留。
- `2026-11-18` Site details 2 最新覆盖：Hero 四张指标卡与 Company / Contact 复用同一套“左侧图标 + 右侧信息组”组件，移除 1px 外框、圆角和卡片底色。图标相对完整信息组垂直居中，不贴小标题顶线。排列顺序为 `Plant type / PV capacity`、`Commissioned / Battery storage`；分别使用 organisation、module-balance、calendar、cell-balance 图标，列宽随内容自适应并使用 `40px` 中心列距。图标与小标签采用与 Grid price 相同的 Labels/Secondary 色。Company / Contact 编辑选择框左对齐并随内容自适应；Energy 保持原卡面与行结构。Alarm email 的 info 按钮保持 14px、普通 pointer 光标和共享 Glass 说明浮层。
- `2026-11-18` Site details 2 定位与标题最终覆盖此前规则：左下地址图标放大到 `20px`，改为实心面性定位图形，相对整段国家/地址信息垂直居中，继续使用淡色且不加阴影。地图中心定位点向左下移动到约 `62% / 44%`，直接做成 `createStandardButton({iconOnly:true})` 的共享 `36px` 玻璃圆钮，不能继续自绘玻璃材质；按钮内部只用 `6px` 中性发光芯和克制冷光，蓝色实心点不能成为主体。外层两圈错峰扩散波纹继续循环，扩散范围放大到基础 `24px`、最终约 `72px`，描边回到 `1px`。Mapbox 静态图不带 pin。地址国家与地址之间的间距缩小到 `3px`；地址在卡片内单行显示，超长时以省略号截断。hover / focus 使用可移入的共享玻璃浮窗，浮窗只显示完整地址，不重复国家、不显示辅助提示，左右内距统一 `16px`；地址 hover / focus 只用文字下划线，不使用高亮底，点击复制完整文本并提示成功。演示地址使用更长内容。电站标题继续复用共享标题输入，编辑框铺满标题区域、与区域左缘对齐，左右内距至少 `14px`，长标题自动换行且文字不能贴边。
- `2026-11-18` Site details 2 删除 Energy & tariff 信息组左侧多余图标，Card 标题 Calendar 图标保留。Alarm email 的 info 图标改用用户提供的 `info2.svg`，只使用图标形态，尺寸 `14px`，不附加圆底和描边；默认颜色必须与同一行 `Alarm email` 标签完全一致，直接继承语义 token Labels/Secondary，hover / focus 才切换到 Labels/Primary。
- `2026-11-18` Site details 2 的 Hero 指标图标需要语义准确且为实心面状：PV capacity 使用实心太阳板图标，Battery storage 使用实心电池图标，内部细节用负形表达，不能使用线性描边，也不能继续复用 Module balance / Cell balance。其余 Plant type 使用组织图标、Commissioned 使用日历图标，全部继承统一的次级文字色。
- `2026-11-18` Site details 2 的 Plant picture 标题图标改为 16px 单一连续实心面状图片符号，内部细节用负形表达；无图片时卡片与 Visitor access 使用同一紧凑高度，不再保留较高占位区。账户三点操作浮窗属于命令型菜单，`Edit account`、`Manage access` 等功能项都必须在文字左侧配对应的 16px 语义图标，并随菜单文字同步响应 hover / focus。
- `2026-11-18` Site details 2 的 Owner information 邮箱与电话必须与 Installer 联系方式完全一致：13px / 18px / 400 次级文字、主色 hover / 下划线、中间 1px 竖线、`cursor:copy`，点击后复制并显示 toast；不得保留 mailto / tel 跳转。
- `2026-11-18` Site details 2 的 Hero 指标图标和 Installer company / Contact 图标看起来比旁边小标签更深，需要保持 Labels/Secondary 语义色并通过 `0.78` 光学不透明度减淡；相邻标签颜色不变。
- `2026-11-18` 图标默认必须使用实心面状，除非明确要求线性图标。Site details 2 的 `Edit account`、`Manage access` 等命令菜单图标也要采用填充主体与负形细节，不能只画描边。
- `2026-11-18` Site details 2 的编辑标题和所有选择器不要完整玻璃材质，改为类似 Grid price 输入框的浅灰半透明底 + 背景高斯模糊；深色 blur 14px、浅色 blur 16px，不要 rim、高光、内阴影或投影。标题编辑文字不得向右移动，必须与查看态标题同 X。
- `2026-11-18` Owner information 账户行之间的横向分隔线要像上方板块一样左右撑满卡片；文字、头像和三点按钮位置保持不变。
- `2026-11-18` Plants 页面顶部的范围页签在 hover / press 放大时不能被上下容器裁掉描边；横向滚动要保留，页签原位置和 66px 行高不能变化。
- `2026-11-18` 共享开关组件的浅色模式要收弱白色内发光，当前 24px 轨道上的白色反射/shelf 太突兀；保留蓝色开启轨道和白色滑块，深色模式不改。
- `2026-11-18` Site details 2 地图应接入 Mapbox 公开 API 的黑白主题样式；公开 Token 不写进仓库，通过部署环境注入。浅色模式下定位中心的白色点需要增加深色外缘和适当尺寸，确保在浅色地图上清晰可见。
- `2026-11-18` Site details 2 地图定位圆点必须使用共同玻璃材质，重点是背景要真实且明显模糊；深色 blur 14px / tint `.24`，浅色 blur 18px / tint `.64`。必须移除定位宿主自身的 backdrop 隔离，确保模糊实际生效；浅色蓝点的 `::after` 白色光点、白色环形描边、白色短晕、中央呼吸光晕和 hover 指针白高光全部隐藏，中心只用亮蓝到深蓝渐变。
- `2026-11-18` 本地可临时通过 `?mapboxToken=pk...` 注入公开 Token，读取后必须立即从 URL 移除；该入口只能用于 localhost，正式域名不接受查询参数中的 Token。
- `2026-11-18` Site details 2 地图需要比原城市级视图更拉近，使用街区级 zoom `13.2`；最终地图使用 `dark-v11 / light-v11` 矢量样式，不使用卫星图。Hero 左右四角必须由地图层继承圆角并通过 `clip-path` 锁定，不能露出方形内角。
- `2026-11-18` Site details 2 地图分为两层：全幅模糊底图负责左侧文字背景，右半约一半为清晰地图焦点层，中部逐渐过渡，不能整块都糊。定位点放在清晰地图焦点层中心和底部地址遮罩上方空白区的垂直中心，即全 Hero 约 `75% / 34%`，视觉位置应对应 Mapbox 中心坐标。
- `2026-11-18` Site details 2 地址文字不使用独立玻璃、卡片底色或底部渐变遮罩；在左侧轻模糊地图已经提供可读性的前提下，地址直接落在底图上，同时保留国家、完整具体地址、自然换行和复制交互。
- `2026-10-30` 历史路径不能按固定字符数提前截断。右侧仍有可用宽度时必须继续展示：完整路径能放下就完整显示；必须省略时也要按实际字体和容器宽度用满空间，只允许因下一个完整层级或字符无法放入而留下自然尾隙。首页最近访问和左上角历史浮窗都必须遵守，并在容器或字体尺寸变化后重算。
- 2026-10-22：首页三列快捷入口的每一行都应可点击跳转，而不是只是 hover 下划线。Workspace 的 Plants、Service ticket、Statistics 打开对应路由；Following 的电站在真实详情页接入前统一进入 Plants，不能凭空命名或伪造站点详情。跳转发生在当前标签内，不新建标签，保留鼠标与键盘操作。
- 侧栏导航只在当前激活标签内切换内容，不新建或切换标签；每个标签保留自己的路由、搜索、周期和滚动状态。现行 `Add` 规则只允许一个 Home：已有 Home 时激活原 Home，没有 Home 时才创建临时 Home；Plants 列表行与自动建站 `?` 提示中的 `setup` 创建对应详情标签。侧栏导航与其他页面内跳转必须同步更新地址栏；不能只切换内容而留下旧 URL。
- `2026-10-30` 侧栏导航必须记忆当前工作区标签中每个页面的最近位置和滚动状态。Plants 列表进入电站详情后切到 Home，首次点回 Plants 应恢复原电站详情；已经在 Plants 分组内再次点击 Plants，则回到规范 Plants 列表。Service Ticket 和其他页面同样适用。第二次点击不能删除记忆，下次从其他分组进入仍先恢复详情。多个顶部工作区标签各存一份记忆，不能互相覆盖；关闭标签时清理对应记忆。
- 顶部默认只打开一个 Home，不自动创建 Plants 占位；标签宽度在 `58–180px` 内按可用空间自适应，空间不足才横向滚动。已有 Home 时再次点击 Add 只激活原 Home，不创建第二个同名标签；标签标题过长时优先保留页面上下文，hover 显示完整文字。
- 2026-10-21：只剩一个标签时不再显示关闭 X，这个标签不可关闭；关闭入口必须同步失效，不能靠关闭后再补一个 Home。
- 顶部标签高亮时，彩色素材保留原色；Cell balance、Module balance、Device track 等中性素材使用当前主文字色遮罩，深色为纯白，浅色为主墨色。不能显示灰色导出图或保留原稿 `0.7` 遮罩透明度。
- 关闭 X 默认随 hover / focus 淡入；hover 到 X 时背景变主文字色、字形变画布色（深色白底深字，浅色黑底白字），背景和字形都使用共享 hover 进入 `240ms` / 离开 `360ms` 渐变，不能瞬间换色，也不得出现异常描边。
- Add 与相邻标签在新增、关闭时必须连续移动；关闭中的标签不能卡在 `58px` 后瞬移。压缩或横向溢出时，指针留在标签条内关闭标签，要冻结剩余标签宽度和 `scrollLeft`，让后一个 X 落到原指针位置，支持原位连续关闭；指针离开标签条后才恢复自适应。宽标签未压缩时保留正常关闭动画。
- 2026-10-20 确认：顶部标签已占满宽度时，Add 固定在标签条最右侧，点击 Add 后不得先左移再回弹；标签未占满时 Add 仍随内容增长自然右移。验收必须逐帧读取按钮真实横坐标，不能只看最终布局。
- 标签切换路由时文字与图标渐出再渐入，快速连续操作以最后一次为准。上述标签修改不改变圆角、组件尺寸或玻璃材质。

## 字体与圆角纠正

- 全部已有字体 styles 按原稿，侧栏 `14/14 medium` 为 14px / 510，不能随意换 400 / 500；行高/字距一起绑定。
- 连续圆角优化曲率连接，**不是统一圆角大小**。保留原稿半径、尺寸及布局。
- 顶栏圆按钮、胶囊不能变方；大卡片仍 30px，右侧大底 10px。
- 2026-10-22：连续圆角共享值最终采用 `superellipse(1.2)`。这是在真实 30px `Energy generated` 卡片对比后由用户确认的视觉结果，保留全部原稿半径、尺寸、间距、描边和投影；它**不是** Figma Corner Smoothing 60% 的数值换算，二者不能逐点精确匹配。
- 完整 Squircle 曾令视觉圆角变小，已放弃直接套用；不加大半径补偿，也不把大卡片单独退回 round。正圆与胶囊形保持原形，旧浏览器自然回退普通圆角。

## 浮层玻璃（Glass Surface）

- 2026-10-22：深色玻璃的白色内发光要再淡一档，不能读成亮白描边；保留上下厚度、外侧黑轮廓和底部渐隐，只收敛白光。普通玻璃与浮层玻璃分别微调，浅色已确认的普通玻璃与浅色浮层外轮廓不回退。
- 2026-10-22：深色和浅色浮层都不能再使用整面斜向反光；改用独立的上下短厚度带，顶部窄、底部略长，强度低于普通卡片的确认值。深色白内沿 `.15/.118`，浅色 `.94/.80`。
- 2026-10-21：日期/时间弹窗底部使用的是共享 **Glass Surface**（`.wd-glass--surface` + `.wd-glass-popup`），不是单独一套材质；其他弹窗、菜单直接复用这一分支，名称与参数见 `DESIGN-SYSTEM.md`。
- 浮层玻璃鼠标 hover 必须有可见白光，亮在指针附近的一段边缘和内部光斑，不能整圈发白；此前 surface 分支亮度远低于卡片，等同不可见，已修正。
- 2026-10-21：深浅主题下浮层都不能太实，要能透出背后页面。深色 `18px / 30%`；浅色改为 `9px / 44%`，因为更大的模糊会把背后卡片抹平。浅色不得为了“干净”再加高不透明度。
- 2026-10-21：浅色玻璃仍不明显时，不能再靠单纯加大白色边缘；浅色指针边缘使用深色弧，内部保留白光斑。普通玻璃与浮层共用同一套浅色语言。
- 嵌套玻璃（日期输入框、Cancel/Apply、月份圆钮）hover 必须自己发光，不能被外层浮层抢走；该规则属于共享材质，新组件自动继承。
- 2026-10-22：所有浮窗都必须跟随自己的触发元素，页面滚动时不能留在原地；日期选择、`Chart options`、工作区标签 tooltip 不能例外，内联搜索结果和后续新浮窗同样适用。滚动、窗口缩放与视口变化要实时重算，触发元素滚出视口后关闭。
- 2026-10-21 / 2026-10-22 修订：浮层圆角不能各写一套。紧凑 tooltip / 图表数据浮签统一 `12px`（`--wd-radius-compact`），通用 popover / 图表菜单 `18px`，标准浮层菜单与日期 / 搜索 / 历史等大面板 `30px`；图表数据浮签原稿 `8px` 太小，按新规则提高到 `12px`。
- 2026-10-22：文本型浮层菜单统一按“共享内胆 + 外壳宽度”执行。`Language`、`Appearance`、`WattDesk` 等顶栏紧凑菜单固定 `200px` 宽；历史浮窗因需要展示完整层级路径，于 `2026-10-29` 调整为最多 `380px`。外壳统一 `30px` 圆角，内部共用 20px 顶距、10px 侧/底距、36px 高行、14/14 medium 文字、固定 20px 勾选槽和 10px 尾距。不得为单个菜单另写宽度、行样式或勾选样式。语言列表可放占位语言，但只是视觉勾选，不接本地化或持久化。

## 项目与交接

- 删除不用的资源、原型、依赖和重复/失效逻辑，保留恢复备份和来源。
- token、组件、玻璃、字体、动效有统一入口和实际用法，为复杂项目保持清晰边界，不预建虚假业务能力。
- 新对话读文档即可继续；当前实现与未完成项分别记录，计划不能冒充已实现功能。

## Service Ticket

- `2026-10-30` 滚动回弹空白是通用问题：共享 `scroll-feedback` 的顶部和底部回弹面必须默认透明，Plants 表格、Service Ticket 列表、Company 筛选树及其他使用方都应透出各自母表面，不能逐页出现通栏白色或 `Backgrounds/Tertiary` 实底条。滑块、回弹距离、内容位移和底部安全留白保持不变；只有确有独立表面需求的调用方才能显式覆盖。
- `2026-10-29` Service Ticket 是客户提交反馈、问题和需求的售后服务工单。每张工单必须关联一个电站；只有能查看该电站的用户才能查看工单。工单发布后，售后和相关用户可在帖子下回复，发帖和回复都支持图片与附件。
- 状态只保留 `Ongoing` / `Closed`。工单由作者或有服务权限的人员在处理完成后手动关闭，不自动关闭；关闭后默认只读，需要继续沟通时先显式重开。当前预览已实现本地关闭 / 重开，真实权限仍由后端校验。
- 被回复的楼层作者应收到提示，工单作者也应收到该工单的新回复提示；用户被 `@` 提及时也应收到提示。提示必须遵守电站权限；当前已删除的旧顶栏通知浮层不得恢复，通知中心需要独立重做。
- 列表要与 Plants 列表形成明确的视觉差异，采用状态混排的等高卡片网格，不使用高低错落的瀑布流，也不使用只有两个状态的 Kanban。
- 页头复用 Plants 样式；筛选参考 Linear `My issues` 的单行胶囊形态，并提供 `Mentioned me`、`Created by me`。范围筛选互斥，状态、范围和搜索可组合。
- 编辑工单和新建/编辑回复在最终展示位置原位输入，不使用弹窗。新建工单改为新开一个工作区页面，直接进入工单详情同构编辑态，不先插入列表草稿卡；提交前后仍复用同一套字段、附件和按钮样式。
- `2026-10-30` 编辑 Service Ticket 时必须与展示态使用同一标题、正文排版，不显示输入框边框或蓝色焦点矩形。正文不能出现拖拽手柄，正常输入并随内容自动增高。底部不得再出现文字型 `Add image or file`、`Mention` 或上传说明；附件入口改为与评论框一致的圆形回形针按钮，并与 Cancel / Save 放在同一行，`@` 提及仍保留。
- `2026-10-30` 进入工单编辑态时整体内容不能突然下沉，标题行和正文必须保持展示态原坐标；标题自动获得焦点，光标必须位于标题末尾并正常闪烁。附件、Cancel、Save 从左到右依次原位渐显，不能带横向或纵向位移，Activity 分隔线和讨论卡平滑向下让出编辑区高度；保存或取消时按钮反向原位渐隐、下方内容回到原位，但标题和正文不能先消失再出现。动效使用共享 token，减少动态效果时直接切换。
- `2026-10-30` 编辑工单时附件 chip 也必须保持展示态原位，进入和保存都不能上下跳动；正文与附件之间保持展示态的 16px 间距，不能受 textarea 基线空隙或 margin 合并影响。
- `2026-10-30` 编辑工单时 Activity 和下方全部回复必须继续显示，不能因为进入工单编辑态而消失；一级讨论卡底部的 `Reply to this thread…` 仍可操作。工单编辑与楼内回复编辑可以同时存在，关闭回复只退出回复编辑器，不能连带退出工单编辑。
- 详情结构参考 Linear 的“正文在左、属性在右”；回复参考常见论坛，保留一层楼中楼和清晰的时间排序。
- `2026-10-29` Service Ticket 整体按 Linear 的留白与轻量信息层级重排：`New ticket` 与 Plants `New plant` 共用页头轻量文字动作，默认透明，hover / focus 才出现浅灰胶囊；不再用 Ongoing / Closed 区块分组，所有状态混排。
- 列表卡片改为更简洁的窄竖卡，桌面一行 3–4 张；左上显示票号胶囊，右上显示状态，中部只显示标题与两行摘要，分隔线下仅显示作者和时间。卡片删除电站、附件数、回复数和 Mentioned 标记，作者与元信息字号更小。
- 详情删除顶部票号和重复的作者/发布时间行；正文改为更小更细的 `Subheadline/Regular`。Activity 标题下需要分隔线；一级回复各自是一张简洁讨论卡，所有二级回复收在同一卡内用分隔线区分，每张一级讨论卡底部提供回复框，样式参考 Linear；附件改为短标签并隐藏文件大小。
- 范围筛选 pill 默认使用 `Fills/Quaternary`，选中使用稍亮的 `Fills/Primary`、主文字色和 1px `Labels/Quaternary` 内描边；默认与选中必须一眼可区分，不引入彩色胶囊。
- `2026-10-29` 修正：`All` 范围 tab 保留，不能删除；工单状态筛选放到所有筛选最左侧，与 All / Mentioned me / Created by me 之间放一条约 30px 高的竖分隔线。表头必须通过同一个共享组件与 Plants 完全一致，后续页面也沿用该组件。
- 卡片 hover 不再改变背景高亮，阴影也暂时隐藏；反馈只来自像素纹理、倾斜和跟随反光。编号放在左上角胶囊中并使用等宽编码字体，状态放在右上角。标题下方不能出现异常空白，摘要后分隔线横向通到卡片左右边缘；底部作者头像缩写字号收小，账号名与发布时间中心对齐。
- 卡片网格右缘必须与 `New ticket` 右缘对齐；出现滚动时使用共享滚动组件，并把轨道放在右侧页面空隙中，不能压缩卡片可用宽度。
- 工单详情顶部使用与 Plants 相同的共享页头，标题位置改为 `Service ticket > ticket id` 面包屑；非当前目录 hover / focus 时显示圆角浅灰底并可点击返回。
- `2026-10-29` 共享数据页头固定 40px 高，顶部页面空档由 12px 收到 4px；不再保留单独页面标题，单级页面也使用面包屑当前项，面包屑与右侧主按钮必须使用同一条垂直中心线。所有层级文字统一为 14px / 510；路径分隔使用顶栏前进/后退按钮的 `asset-14.svg` 箭头，不使用 `>` 文本。父级 hover / focus 显示两端半圆的浅灰胶囊底，不出现文字下划线。
- 详情正文不再使用独立卡片底色，直接铺在页面中；右侧 Properties 顶部与工单标题顶部对齐并从滚动第一帧固定，Author 属性带共享头像。
- Activity 使用共享讨论表面组织：深色主题沿用 `wd-discussion-card`，浅色主题下顶部回复框、一级讨论卡与 Properties 统一为纯白、无描边、无投影平面。发起新回复的编辑器固定在 Activity 顶部，已有讨论卡各自保留回复入口。
- Service Ticket 内的小头像统一使用更细内描边并移除外阴影；头像缩写字号按尺寸下调。
- Service Ticket 已完成本地交互预览；所有颜色、文字、按钮、头像、菜单、玻璃、滚动和动效继续复用现有共享库，不新建页面私有视觉体系。后端权限、上传、持久化和通知仍需后续接入。
- `2026-10-29` Service Ticket 卡片质感以 PixelCard 为参考：默认卡片不得有描边、重投影或静态点点；只有在鼠标 hover 时才显示少量像素和光标微光，使用附件给定参数，离开后不能残留。卡片编号底色改成低对比中性填充；标题与顶部行略微拉开，分割线在深色主题下必须可见；头像缩写改为更小、更细的字重，头像与姓名间距略微收紧。
- `2026-10-30` Service Ticket 卡片 hover 的亮色像素点需要清晰可辨，但不能升级为整卡高亮或常驻纹理；通过提高点阵总体不透明度和指针附近聚光即可，点径、间距、展开时长和离开清理逻辑保持不变。
- `2026-10-30` Service Ticket 小卡片 hover 点阵按主题取色：深色继续使用白色；浅色因白色与浅灰表面仍难以辨认，改用共享 `Labels/Secondary` 深色 ink，确保整卡及底部都清晰。FlipCard 跟随反光和编号胶囊扫光继续使用白色光效。默认态仍不得显示静态点阵或反光。
- `2026-10-29` Service Ticket 卡片继续参考 FlipCard 增加手感：指针移动时轻微倾斜并产生跟随反光，hover 只轻微抬升，拖动后回弹；参数采用 `tiltMax 12 / glareOpacity .22 / hoverScale 1.03 / perspective 1100 / stiffness 170 / damping 20`。卡片仍保持无描边、无重投影。由于点击必须打开工单，不采用会阻断该动作的 flip-on-click；拖动超过阈值时也不能误触跳转。
- `2026-10-29` Service Ticket 卡片 hover 轻阴影暂缓使用，当前默认和 hover 都不得显示投影；`--wd-card-hover-shadow` 保留为后续显式启用入口，不能按旧记录自行加回。
- `2026-10-29` hover 缩放不得被列表滚动框架从左、上边缘裁切。可见卡片内容线、右侧对位与滚动条位置不能因为留出绘制空间而改变。
- `2026-10-29` Service Ticket 卡片 hover 时，编号文字上要有一道扫光，从左上方向右下方经过，只播放一次，不能循环或常驻。扫光结束后回到透明，不改变编号底色、文本、胶囊尺寸或卡片底色；下一次重新 hover 时可以再次播放一次。
- `2026-10-30` Service Ticket 详情 Properties 最终表面：背景与一级讨论卡一致；深色沿用共享讨论卡，浅色为纯白 `Backgrounds/Primary` 且无内描边、无投影。卡片顶部与工单标题顶部对齐，并在桌面滚动详情时从第一帧保持固定。
- `2026-10-29` Service Ticket 详情操作入口移到工单标题同一行，靠标题右侧并与主内容列最右缘对齐；内容由 `More` 文本改为三点省略号图标。按钮使用共享 36px 中性玻璃圆钮和 `asset-70.svg`，18px 图标的水平、垂直中心都要与圆钮中心重合。
- `2026-10-29` `All / Mentioned me / Created by me` 三个范围按钮在 hover 和按压时必须复用统一的轻微缩放与弹性回落反馈，不能只改变颜色。
- `2026-10-29` Breadcrumb 的分隔箭头两侧视觉间距必须一致。原左侧因“链接右内距 + 列表 gap”大于右侧，现改为列表 `gap:0`，父级链接右内距和当前项左内距统一为 8px。
- `2026-10-29` Breadcrumb 分隔箭头的最终灰色必须与左侧 `Service ticket` 文字一致；刷新后的首帧也必须是这个浅灰色，不能先绘制深色或 30% 导出透明度，再异步变浅。
- `2026-10-30` `All / Mentioned me / Created by me` 的默认与选中态必须一眼可区分：未选中底色进一步减淡为 `Fills/Quaternary`，选中使用稍亮的 `Fills/Primary`、主文字色和 1px `Labels/Quaternary` 内描边，不引入彩色胶囊。Service Ticket 卡片保持 184px 高，压缩 Footer 与分隔线上下间距，把释放空间给标题和正文区。
- `2026-10-29` `All / Mentioned me / Created by me` 的三个 pill 高度必须与左侧 `All status` 一致，统一为 36px。
- `2026-10-29` Service Ticket 回复编辑器最终收敛：Activity 顶部独立编辑器直接是一个轻量输入框，不再显示姓名标题行或大块工具栏；右下只保留回形针附件与发送两个玻璃圆钮，空内容时发送禁用，有正文或附件后才高亮为共享主按钮。一级讨论卡内的回复编辑器复用同一纹理与动作，但只保留 28px 头像和透明输入列，不再额外亮起；多行内容只在原输入框内纵向增长。讨论卡内部的分隔线必须比常规 `Separators/Non-opaque` 更轻，Status 属性行去掉多余底部空白。
- `2026-10-29` Service Ticket 详情正文区的顶部留白增加到原来的三倍，即 `24px → 72px`；该调整只作用于详情内容区，不改共享页头、列表页或右侧属性栏与标题的动态对齐。
- `2026-10-29` Service Ticket Properties 的 Status 行下方不显示分割线；属性之间只使用既有间距组织层级。
- `2026-10-30` Service Ticket 顶部评论输入框必须固定展示：打开或编辑其他回复时不能隐藏，也不能丢失当前评论草稿。它与首张讨论卡之间不能重叠。顶部评论框、全部一级回复卡和 Properties 必须共用 `wd-discussion-card` 共享表面，使用 18px 连续曲率圆角 `superellipse(1.2)`；深色主题保留 1px 内描边和零位移双层阴影，浅色主题下三者统一使用纯白背景，并移除内描边和全部外侧投影。输入框的占位与编辑文字要使用和下方回复正文一致的 `Subheadline/Regular` 字体样式。
- `2026-10-30` Service Ticket 评论框内距为 `14px / 16px`，文字与按钮不能贴边；独立评论框占位文字在 hover / focus 时转主文字色。楼内回复的占位与编辑文字使用与回复正文一致的 `Subheadline/Regular`，展示态与编辑态统一使用 `0px` 头像行到正文间距、`12px` 楼中楼组间距和 `10px` 楼中楼内部上下内距。回复入口与内联编辑器行高为 `49px`，外距 `8px`、上下内距 `10px`，头像实际上下留白为 `11px / 10px`；两个操作按钮仍相对整行绝对居中并渐显，不参与行高，只有正文换行后才增高。POSTER / YOU 标签使用 `Caption2/Regular` 与 15px 高胶囊。
- `2026-10-30` Service Ticket 回复输入的字体系列统一为 SF Pro / `Subheadline/Regular`（15px / 400 / 20px / -0.23px）。段落必须与普通换行区分：Enter 新建独立段落，Shift + Enter 保留段内换行，段落之间额外增加 `6px` 上距；发送后的回复正文也按同一段落间距渲染，不能再让段间距等于 20px 行距。
- `2026-10-30` Service Ticket 回复输入粘贴时必须去除来源格式，只接收纯文本；不得带颜色、字重、字号、字体、链接或复制内容的布局。粘贴文本仍按空行分段并沿用 6px 段间距，只有剪贴板没有纯文本时才从 HTML 提取文字。
- `2026-10-30` 浅色模式下 Service Ticket 的正文、属性标签、时间、回复上下文和中性操作文字必须更清晰，不能因 Secondary / Tertiary 过淡而难以阅读。只在 `.service-board`、`.service-empty`、`.service-detail-content` 内容范围内提高到约 70% / 55% 主文字黑，保证关键文字至少 4.5:1 对比度；页头、工具栏和共享搜索框必须继续使用全局 label token。`Reply to this thread…` 的默认提示使用约 45% 主文字黑，hover / focus 再转为主文字黑。不得改动其他页面或深色主题。
- `2026-10-30` Service Ticket 评论占位文字的颜色变化必须使用共享缓动，进入 `240ms`、离开 `360ms`，不能瞬时切换；楼内回复收起和展开时，文字中心都要与左侧 28px 头像中心严格对齐。
- `2026-10-30` Service Ticket 一级讨论卡内的内联回复编辑器，hover / focus 只高亮 `Leave a reply…` 占位文字；左侧当前用户头像的填充、缩写颜色、描边和阴影不得变化。
- `2026-10-30` Service Ticket 评论区顺序改为：正文后的分割线、常驻回复框、Activity 标题与排序按钮、回复卡列表。排序按钮必须增加向下箭头，让用户明确知道可以点击。
- `2026-10-30` Service Ticket 一级回复卡底部 `Reply to this thread…` 入口以头像为视觉基准做光学居中：头像上方留白略多于下方，并移除卡片在回复入口之后的额外底部内距；进入楼内编辑态后保持同样的上下比例，不能再次出现大块底部空白。
- `2026-10-30` Service Ticket 的排序按钮文字底部要与 Activity 标题文字底部对齐；文字位置保持不变，文字、向下箭头和 hover 灰色背景必须共用同一垂直中心线，`Oldest first / Newest first` 与箭头之间保留约 6px 空隙，箭头继续复用 `asset-14.svg`。
- `2026-10-30` Service Ticket 回复楼层不再显示独立 `Reply` 操作，回复统一使用卡片底部常驻入口。自己的回复仅在卡片 hover / 键盘 focus 时渐显一个与 Ticket actions 相同的 36px 三点玻璃圆钮，菜单只包含 `Edit / Delete`；编辑原位进入，删除使用确认弹窗，鼠标离开且菜单关闭后圆钮渐隐。楼内编辑文字需相对几何中心上移约 1px，避免视觉上下沉。
- `2026-10-30` Service Ticket 回复发布圆钮使用独立 16px 向上箭头，不再旋转导航箭头；36px 圆钮、玻璃材质与中心线保持不变，所有回复编辑器中的发送按钮同步使用同一图形。
- `2026-10-30` 共享文本菜单没有标题时，顶部留白必须与底部一致，均为 10px；该规则由 `mountMenu()` 自动识别 `.wd-menu-heading` 并施加 `.wd-menu--no-heading`，组件使用方不得逐个菜单写局部内距。
- `2026-10-30` Service Ticket 正文与评论区之间的分割线上下留白都增加到原来的两倍：上方 `42px → 84px`，下方到常驻回复框 `20px → 40px`。
- `2026-10-30` Service Ticket 自己的回复右侧三点操作容器必须使用共享渐入渐出：卡片 hover / 键盘 focus 时 `240ms` 进入，指针离开且菜单关闭后 `360ms` 退出。透明度和过渡属于容器，不能因为内部按钮已有共享状态就让父容器瞬间切换。
- `2026-10-30` 点击 Service Ticket 本人回复的 `Edit` 进入原位编辑时，卡片内作者行、正文、底部分隔线与回复入口都不能发生位移。展示态与编辑态作者行高度保持一致，单行正文和单行编辑器共用同一行盒；只有输入实际换行后才允许卡片增高。
- `2026-10-30` Service Ticket 本人回复进入编辑态时，要在附件与发送之间增加 `Cancel` 按钮；点击后清除当前编辑内容并回到刚才的展示态。Cancel 使用共享 36px 玻璃圆钮，X 图标盒缩小为 10px，与 16px 发布箭头保持接近的笔画和视觉体量；三枚按钮同一垂直中心，不能额外改变卡片高度。其他位置复用的回复取消与发布图标也要同步这套比例。
- `2026-10-30` Service Ticket 标题行三点按钮打开的菜单不需要可见的 `Ticket actions` 标题，标题应删除；按钮和菜单继续保留 `Ticket actions` 无障碍名称，并使用共享无标题菜单的对称内距。
- `2026-10-30` 头像缩写文字不能上浮，应在圆形头像内视觉垂直居中。该修正属于共享头像组件，不能只针对 Service Ticket 的 28px 头像单独打补丁；头像尺寸、描边、阴影和布局保持不变。
- `2026-10-30` Service Ticket 的 `POSTER / YOU` 徽标内文字需要再缩小：保留现有字族和字重，字号使用 `10px`、行盒 `12px`，外部徽标高度继续为 `15px`，不能连带缩小作者行或改变头像对齐。
- `2026-10-30` 点击 Service Ticket 的 `New ticket` 必须新建并激活一个 `/service/new` 工作区标签，原列表标签保留。新页面打开后直接聚焦标题输入，布局与字段视觉复用工单详情编辑态，并保留关联电站、附件、Cancel 与发布操作；发布成功后当前新标签原地进入新工单详情，不额外再开标签，取消则关闭新标签回到来源列表。
- `2026-10-30` 已发布工单详情的 Properties 必须把票号作为列表第一项展示：`Ticket ID` 标签在上，票号胶囊在下，其他属性从下一项继续；不再放在 Properties 标题行右侧。直接复用列表卡片 `NO.25638663` 编号胶囊的字体、填充与圆角，只按属性栏上下文收紧为 `20px` 高和 `7px` 左右内距；未发布草稿不显示虚假编号。
- `2026-10-30` Service Ticket 新建页必须与详情保持同一双栏布局，不能把正文区和操作区单独居中。左侧标题、正文、附件和右对齐的 Cancel / Publish 共用一条内容右缘；右侧必须显示 Properties 卡，并与标题顶部对齐。Properties 正常展示 Status / Plant / Author / Created / Last activity / Replies，关联电站改在 Plant 行选择。点击 Plant 打开的浮窗必须复用 Plants 公司筛选二级浮窗的 288px 玻璃、搜索框、行样式、选中标记和滚动反馈，支持搜索并在单选后回显电站名称。
- `2026-10-30` 多行输入和内容驱动容器的自动增高统一使用共享 `animateContentHeight()`、`--wd-motion-content-grow` 与 `--wd-ease-content-grow`（当前 `280ms`）；动画可被下一次输入中断并从当前可见高度继续，首次渲染和减少动态效果直接落位。该规则后续用于全站同类增长，不在页面内另写时长或缓动。
- `2026-10-30` Service Ticket 回复输入超过 `180px` 后必须显示共享 `10px` 滚动轨道，不再显示原生滚动条。滚轮位于输入框内时先上下滚动文本，只有文本到达对应边界后才允许外层页面继续滚动；独立回复框和楼内编辑器一致，输入文本滚动时上方固定编辑器不能移动。
- `2026-10-30` Service Ticket 标题超长时必须换行，不能像单行输入框一样横向隐藏。新建与编辑态都改为自动增高的标题输入，宽度上限与展示标题一致为 `760px`，超长后按内容自然换行并向下生长；展示态使用同一字体、行高和换行规则，保存或发布前后保持一致。标题仍按单段处理，Enter 不新增段落，粘贴文本中的换行转成空格。
- `2026-10-30` Service Ticket 的 `POSTER` 徽标不能再使用亮黄底白字，改为共享 Brown 与 Black 混合出的深琥珀底，白字对比度至少 `4.5:1`；`YOU` 保持蓝色实底白字。白色文字在浅色与深色主题下都固定，不能继承主题主文字色。现有 15px 胶囊高度和 `10px / 12px` 文字行盒不变。
- `2026-10-30` Service Ticket Properties 的 22px 作者头像内缩写文字太大，需要缩小到 `9px / 10px`；头像本体、描边、阴影和视觉居中不变，且不能连带修改评论区的 28px 头像。
- `2026-10-30` Service Ticket 列表卡片的 24px 通用头像内缩写仍偏大，需要缩小。共享头像按直径统一档位：22–24px 使用 `9px / 10px`，25–32px 使用 `11px / 13px`，33px+ 使用 14px；头像尺寸、描边、阴影和 `0.5px` 光学下移不变，28px 评论头像与 36px 账户头像不得受影响。
- `2026-10-30` Service Ticket 回复输入内部的滚动条颜色必须与页面其他共享滚动条一致，不能因为输入框位于内容可读性覆盖区域而继承更深的文字色；深浅主题及 hover 状态都使用同一组全局滚动条语义色。
- `2026-11-27` Service Ticket 必须完成测试环境真实读写，而不是停在只读页面。列表、
  详情和回复读取 `POST /workOrder/list`、`GET /workOrder/{id}`、
  `GET /workOrder/reply/list/{id}`；新增、编辑、删除、状态、评论、回复评论、
  回复楼内回复、编辑/删除回复按线上 `serviceTicket.ts` 和 modal payload 接入。
  新建工单必须读取真实可访问电站、`@` 用户、`#` 公司和权限，并支持图片/附件上传。
  线上参考固定为 `Source online/desk-v4` 的 `ticket_v4` 与 `serviceTicket.ts`。
  自动化对写操作只使用 route mock，不修改共享测试工单；正式环境仍禁止访问。
- `2026-11-27` 工单编辑、回复、编辑/删除回复、关闭/重开后不得先清空页面或显示
  整页加载骨架再刷新；必须保持当前内容和滚动位置，后台读取完成后静默替换。

## Plants 详情

- `2026-10-30` `/plants/:id` 顶部必须复用其他数据页相同的共享 40px 页头，面包屑为 `Plants / 电站名`，不能继续只显示无页头的居中占位内容。父级 `Plants` 使用共享面包屑交互并执行与 `Back to Plants` 相同的返回逻辑；未知 ID 的末级显示 `Plant not found`。页头固定，原有电站名、公司、SN、说明和 `Back to Plants` 内容继续保留在下方滚动区。
- `2026-11-09` Plants 的 Devices 页签必须做成真实页面而不是禁用占位，并参考侧边工作区中的 WattDesk 设备列表：按 Inverter / Battery / Heater 类型展示设备条目，先呈现设备身份，再显示型号、硬件/固件/启动版本、SN、检查码、安装容量及 Battery Cluster 等类型专属字段。行右上提供固件检查、设置和更多菜单；更多菜单支持系统测试、替换设备、重命名与解绑。Add Device 使用 Device SN 与 Device name，设备设置按设备类型提供对应分组。视觉沿用 WattDesk 当前共享页头、胶囊页签、玻璃圆钮和深浅主题，不复制参考站点的视觉；所有后端、固件、权限和硬件控制未接入部分必须明确标注为本地预览。
- `2026-11-09` Devices 页的每个设备条目不要描边和阴影，不能继续套用带内描边与投影的讨论卡材质。参考 Linear 产品界面后改为紧凑扁平列表，而不是大圆角色块：常态使用透明背景、紧凑设备名与元信息、标准界面字体技术值；不同设备之间保留低对比分隔线。顶部 Add Device 和行内固件 / 设置 / 更多操作属于重要按钮，必须使用 36px 共享玻璃材质。Battery Cluster 数据不能只显示容量、SOC、SOH 和温度；还必须显示 Sub-master BMS 与至少 6 个电池模块的明细。产品图尺寸、Cluster 默认状态和最终字段顺序以 `2026-11-10` 条目为准。
- `2026-11-09` 设备行左上方的名称、类型和运行状态信息必须收紧为两行：第一行只显示设备名，第二行以在线状态开头，再合并类型、产品名与运行摘要；不能继续拆成三行堆叠。技术字段仍从下一行开始，操作按钮保持在右侧。
- `2026-11-09` Battery Cluster 展开内容按原参考页收敛，只保留 Sub-master BMS 与 Batteries 明细；删除额外增加的 Capacity、SOC、SOH、Temperature 摘要。Cluster 区域顶部和每个 Cluster 之间必须有低对比分隔线，并通过现有箭头与 hover 状态明确这些行可以点击展开。
- `2026-11-09` Cluster 展开区的小节标题与展开内容顶部对齐；正文与 Cluster 文字使用同一左缘，不能再增加额外缩进。Batteries 表头下第一条电池记录增加约 `5px` 上内距，避免贴得太紧；电池数据行本身不得出现 hover 变亮背景。
- `2026-11-09` 设备两行身份区统一由 `createDeviceIdentity()` 组件生成，Inverter / Battery / Heater 全部复用，两行间距 `10px`。Battery 的设备字段与 Inverter 共用六列网格，Cluster 正文内容与 Sub-master BMS 使用同一网格起点。
- `2026-11-09` Devices 的文字层级最终调整为：设备名 `16px / 590` 且独占第一行；在线状态移到第二行最前，再接类型与运行摘要；第二行 `13px`。Cluster 行高增加到 `40px`，标签与箭头同步放大到 `14px / 590` 和 `18px`。Sub-master BMS / Batteries 小节标题为 `14px / 590`，必须大于下方 `13px` 的型号与字段值；Batteries 表头文字 `13px` 与上方 ID 等字段标签一致。
- `2026-11-09` Cluster 行与 Sub-master BMS 之间增加 `8px` 顶部留白；Sub-master BMS 与 Batteries 两部分之间的间距增加到 `18px`，其余列对齐、字号和行内间距保持现有规则。
- `2026-11-09` Cluster hover 高亮底左右外扩过多，收回为文字两侧各 `10px`，继续使用 `12px` 圆角和 `40px` 行高，文字与箭头位置不变。
- `2026-11-09` Battery Cluster 的可点击收起范围扩大到整个展开块：hover / focus 时整块使用圆角高亮，点击任意非 SN 内容都会收起 Cluster。所有 SN 是可独立点击的复制目标，hover / focus 显示下划线，点击复制后必须阻止 Cluster 折叠。标题行仍保留键盘开合入口。
- `2026-11-09` Devices 设备行顶部显示的所有 SN 也必须复用复制交互，hover / focus 显示下划线并可点击复制。Battery Cluster 的右侧字段组需要整体左移，使 Sub-master BMS 的 Firmware version 与 Batteries 的 Hardware version 和上方 Installation capacity 同一条左缘；Batteries 记录统一使用标准界面字体，不再使用等宽代码字体。
- `2026-11-09` Devices 设备行顶部的普通技术字段必须恢复原有 `Footnote/Medium` 类型绑定，不能因为 SN 改成复制按钮而变成代码字体；复制按钮本身继承所在字段的字体、字号和字重。
- `2026-11-09` Devices 页面删除 `Local interaction preview` 常驻提示行；设备内容区最大宽度控制在约 `1130px` 并在右侧工作区内水平居中，不再横向铺满。BMS 技术字段底缘到首个 Cluster 分隔线的间距为 `16px`。
- `2026-11-09` Devices 设备顶部字段、Sub-master BMS 和 Batteries 必须整体共用同一套六列网格：Sub-master 五项依次占第 1–5 列，Batteries 四项依次占第 1–4 列，各列起点必须纵向对齐；展开内容右侧不得保留额外内距导致轻微偏移。
- `2026-11-09` Devices 的 Cluster 展开箭头默认使用更淡的 `Labels/Tertiary`，整块 Cluster hover 或键盘 focus 时提升为主文字色 `Labels/Primary`；Cluster 标题文字本身不随箭头一起变淡。
- `2026-11-09` Devices 顶部设备技术字段标签在浅色模式下必须使用 `Labels/Secondary`，不能继续沿用难以辨认的 `Labels/Tertiary`；深色模式保持现有 Tertiary 层级。
- `2026-11-09` Devices 设备行右侧固件检查、设置、更多菜单三枚 36px 玻璃按钮使用全站通用控件组的 `8px` 间距，不使用原先过紧的 `4px`；按钮尺寸与右缘对齐不变。
- `2026-11-10` Devices 受限宽度的设备内容列必须在右侧工作区中水平居中，不能贴左。桌面左侧产品图区域进一步扩展到 `120px` 宽，并使用居中裁切去掉素材透明边距，使可见产品明显放大；与内容列继续保持 `16px` 间距。
- `2026-11-10` Devices 产品图不得裁切，必须直接完整显示原始素材；保留 `120px` 图片区域与 `16px` 内容间距，使用 `object-fit:contain`。
- `2026-11-10` Devices 不同设备之间的横向分割线必须左右延伸到工作区两侧；Battery Cluster 的每条横向分割线必须从设备内容左缘延伸到工作区右缘，不能被居中内容列截断。
- `2026-11-10` Battery Cluster 的横向分割线恢复内容列原宽，不再向工作区右侧延伸；设备之间分割线左右通开的效果保留。
- `2026-11-10` Battery Cluster 进入 Devices 页面时全部默认收起，`Cluster #1` 也不再自动展开；展开与收起交互保持现有规则。
- `2026-11-12` Battery Cluster 点击展开和收起时需要有自然的高度变化动画，不能瞬间显示或消失；箭头旋转使用同一节奏，整块 Cluster 的收起入口和 SN 独立复制行为保持不变，减少动态效果时直接切换。收起过程不能因高度变化触发逐帧列宽重算而卡顿，也不能因详情上下 padding 残留而停在中途高度。鼠标点击展开再折叠后，指针移开时整块高亮必须消失，不能因按钮保留普通 `:focus-within` 而锁住；键盘 `focus-visible` 状态仍保留。
- `2026-11-12` Devices 设备身份行中的连接状态不能继续使用自定义圆点，也不使用 Plants 列表 Status 列的绿色勾选；必须复用 Plants 列表 Connection 列的内联信号图标，设备行内尺寸收至 `16px` 并上移 `1px` 与文字光学对齐。单一设备只允许 `Online / Offline` 两态：Online 显示四根主墨色信号柱，Offline 显示 `55%` 不透明信号柱和红色 X，图文间距 `4px`，不再出现 `Attention`。动画 opacity 不得再次乘低静音柱填充透明度；当前 `p25` 的 BMS 示例设备固定为 Offline。
- `2026-11-12` Devices 连接图标需要持续循环展示，不能只播放一次。Online 四根信号柱从左到右依次弹性生长、渐入、停留并渐出；Offline 信号柱淡入后，红色 X 旋转归位并在本轮末尾淡出。循环节奏要缓慢优雅，使用共享 `3200ms` 周期与 `180ms` 柱间错峰；Plants 列表图标保持静态，减少动态效果时取消循环并直接显示静态终态。
- `2026-11-12` Battery 设备产品图替换为用户提供的 `R13_list_dark.png`，来源位于 `E:/OneDrive/! Wattsonic 2022/网站 WattDesk/设计 模块/web 图片 OPS产品图存档/R13/`；保留旧图作回退，新图按原始透明 PNG 复制，不重画、不裁切、不伪造处理步骤。
- `2026-11-10` Devices 不同设备之间的全幅分隔线两端不能生硬截断，需要各用约 `64px` 渐变由品牌中性分隔色过渡到背景透明；Cluster 自身分割线保持原样。
- `2026-11-10` Devices 字段顺序最终固定为：Inverter `Model / Hardware / Firmware / Boot / SN / Check code`；Sub-master BMS `ID / Model / Hardware / Firmware / SN`；Batteries `ID / Hardware / Firmware / SN`；Heater `Model / Hardware / Firmware / SN / Check code`。表头、值列和相关复制入口必须同步换序。
- `2026-11-10` Devices 中操作按钮或行内控件获得 hover / focus 时，不得给整个设备组、卡片或 Cluster 底部绘制背景高亮；只保留控件自身的状态反馈。
- `2026-11-10` Devices 页面删除顶部的设备数量与在线/离线分布摘要，只保留右对齐的 `Add device` 操作。
- `2026-11-05` 逆变器 Statistics 内容带的四个组标题 `Energy / Savings / Self-powered / Current state` 不再使用纯白主文字色，统一淡一档到共享 `Labels/Secondary`；`Statistics` 总标题、周期按钮和图表正文层级保持不变。
- `2026-11-05` Savings 图左侧来源文字调大到 `12px`；白色值线、端点与灰色底轨必须在同一垂直中心，不能出现灰色底轨下沉；四行行距从 `26` 增至 `28` 个 viewBox 单位，保持轻微透气感。
- `2026-11-05` Savings 右侧总额的右缘必须与下方四条轨道共同的右端点对齐，不能只按组标题行右缘对齐。
- `2026-11-05` Savings 灰色底轨使用与白色值线相同的 `2.2px` 粗细，但颜色必须更淡，透明度使用 `.45`；不能再通过更细的底轨区分层级。
- `2026-11-05` Current state 按原设计改为四行可读状态条，不使用图表。每行左侧为 `Battery / Grid / Home / Solar`，右侧胶囊左端放状态、右端放 kW；胶囊只使用黑白灰四档，最亮一档放在顶部 Battery 并向下逐级变深。框内文字使用 `12px / 400`，不得加粗或使用彩色。内容列表顶部保留 `8px` 留白，让第一行与左侧统计首行在视觉中心上对齐。
- `2026-11-05` Energy 按原始数据源拆为四个点阵分组：Grid、Storage 各有 Supply 与 Demand 双列；Solar 只保留 Supply，Site 只保留 Demand。Supply 深色用白色、浅色用中性深灰 `#73726d`，Demand 用橙色。每个圆点代表 1 kWh，列顶显示直接截断小数后的整数，分类与图例使用句首大写。顶部点需要比普通点更大，约 `3.35` 半径，但不能与下一点重叠；浅色 Supply 辉光应低透明且中性，不能发黑。分类和顶部数值使用 `12px / 600`；画布顶部不保留 letterbox。hover / focus 继续显示未截断的精确 kWh。
- `2026-11-05` Self-powered 使用 L10 Radial Patchwork 径向扇区图：按占比从大到小排列三个等角花瓣，每项先有浅色全长底扇区，再叠加半径按 `百分比 / 100` 变化的数据扇区，不能把最大来源归一化为满长。底扇区和数据扇区都使用低强度中性细描边与短距离辉光，相邻扇区在内圈到外圈保持同一 `5` 单位空隙。来源名称和百分比全部外置并保持可读，圆心不显示文字；hover / focus 时对应扇区小幅外扩，侧边共享静态玻璃浮窗显示来源、百分比与 kWh。
- `2026-11-05` Self-powered 的来源标签全部外置，并与扇区保持明显距离；引导线不能画成一根斜直线，必须先从花瓣外缘斜向引出，到标签高度后再转成水平尾段指向文字。
- `2026-11-06` Savings 按 Figma“统计”画板继续精修：行框描边加粗到 `2px` 并提高可见度；框内来源文字提高到 `12px / 400`。轨道与右侧端点圆放大到同为 `16px` 高，左侧状态点为整数尺寸 `12px` 并完整包在轨道内部、略偏向轨道起点；两个端点均改用内联 SVG circle 绘制，避免小尺寸 HTML 圆的锯齿。轨道使用低透明颗粒与可见渐变。右端描边必须在 SVG 圆内绘制，不能使用阴影、投影或超出轨道高度的外描边；轨道右端平切并藏在端点下方，深色轨道与空心内部统一为 `#4d4d4d` 以消除线帽接缝。最短线条设置 `24px` 最小轨道宽度，让两个端点接近但不重叠；最长值实心端点与模块边缘的留空需和轨道上下留空一致，轨道尾部为此预留 `6px` 净空。
- `2026-11-06` Savings 行框描边继续调淡：默认与 hover 均使用前景色 12% 透明度，hover 不得切到更亮颜色；键盘 focus 的 1px 外轮廓改用 `Labels/Secondary` 级灰色。鼠标 hover 或键盘 focus 的玻璃浮窗只展示两位小数金额，不显示来源名称或 `kr` 前缀；完整来源和金额仍通过行级 `aria-label` 提供给辅助技术。
- `2026-11-06` Savings hover 浮窗改为展示金额和单位（例如 `kr 5.99`）；来源名称仍不进入可见浮窗，完整语义保留在 `aria-label`。
- `2026-11-06` Energy 宽屏模块需要略窄，图例和第一组数据向左贴近标题但保留约 `8px` 内缩；删掉柱下横线。成对方向 hover 时保留分类标题，标题缩小到 `10px`，Supply 与 Demand 的 kWh 数值以 `11px` 分两行展示；浮窗固定在对应柱组上方，并在靠近模块边缘时向内夹取。
- `2026-11-06` Energy 图例左侧圆形要与柱状图顶部数据点同半径；右侧 `Supply / Demand` 文字提高到 `12px / 600`，圆点相对文字做少量视觉上移以抵消字体下沉，并与其上下居中对齐。两个图例组之间至少保留 `6px` 净空；图例放大后仍需与柱顶浮窗保持至少 `4px` 净空，不能重新挤贴。
- `2026-11-06` Energy 柱状图顶部整数必须直接舍去小数，不做四舍五入；精确一位小数继续保留在 hover / focus 的 `aria-label` 与浮窗中。浮窗以整组最高柱顶数值为纵向锚点并再上移，底部与数值保持至少 `5px`；浮窗必须回到当前柱组正上方，不能为了避让图例而横向漂到其他柱组。
- `2026-11-06` Statistics 宽屏不得在首列左侧留下空轨道：Energy 必须从内容区最左缘开始，Current state 在内容区右缘结束。四组使用窄 / 宽 / 窄 / 宽的内容宽度，三个可见模块间距必须等分并在超宽屏同步扩大；`901–1450px` 与更窄断点继续使用等宽响应式网格。
- `2026-11-06` Energy 与 Self-powered 的可见内容区共用同一窄宽度，标题必须与下方实际图形内容的最左边缘对齐，不能保留 SVG viewBox 的大块左右空白。宽屏下三个可见模块间距必须等宽，不能出现首列空块或中间间距明显偏小。
- `2026-11-06` Self-powered 外置百分比使用模块标题级的 `14px / 600`，来源名缩小到 `10px / 600`，两行之间增加纵向间距，颜色不要纯白。底扇区在深色主题降为 16%、浅色降为 8%；浅色数据扇区使用三级更深的灰阶。完整底扇区均作为 hover 热区；浮窗仅展示数值和单位并跟随鼠标，位于指针上方。
- `2026-11-06` Savings 深色主题的左端点需要比轨道明显更亮，避免与模块背景融合；固定使用 `#a6a6a6`，轨道继续为 `#4d4d4d`，尺寸和圆形几何不变。
- `2026-11-09` Plants Overview 将 Energy trend 放到 Statistics 上方，桌面、2×2 和窄屏顺序一致。Energy trend 只隐藏内部全部数据折线，保留标题、模式切换、Today 控件与图表网格；不得隐藏或删除整个趋势模块。
- `2026-11-09` Statistics 需要有参考图中的光感、渐变和磨砂噪点，但不能增加矩形底色、背板、边框、圆角或投影，也不能在页面底部再放一份存档模块。所有优化只作用于图表本身，Statistics 内容继续直接铺在页面背景上。
- `2026-11-09` Statistics 时间控件必须支持 `Day / Month / Year / Total`，并保留左右周期导航。点击当前周期打开玻璃选择浮层；Day 选具体日期，Month 选具体月份，Year 选具体年份，Total 直接提交。切换选择器粒度时不得提前改变当前数据视图。月视图与年视图沿用当前黑白灰 Mono 语言，分别使用逐日 F2 Hairline Line 与月度 Rungs 聚合，固定展示 `Home use / Solar energy / From iStorage / Grid exchange`；Total 使用累计指标、Savings 和 Self-powered 汇总。新增视图需要精致、统一，并以共享 panel/chart token 做轻量错峰入场，减少动态效果时关闭。数据仍是本地确定性样例，不得虚构后端聚合。
- `2026-11-09` 月视图与年视图在时间控件左侧增加 `Separate / Combined` 开关：Separate 分开显示四张图，Combined 将四项数据合并在同一时间轴；Day 和 Total 不显示该开关。月 Combined 使用当月逐日数据，年 Combined 必须使用完整年份的每日数据，平年 365 点、闰年 366 点，不能只聚合为 12 个月。图表需要拉伸到内容区左右两侧；Combined 的 SVG 几何可以非等比铺满，但日期轴标签必须保留在独立 HTML 层，不能跟着文字变形。折线改为平滑连续曲线，不使用硬折角；全年密集路径可用 7 天加权平滑美化，但悬浮与无障碍读数必须保持当天原始值。选择器中的左右年月切换按钮使用通用玻璃按钮。统计图表入场不要按整个视图逐点串行：四张图需要几乎同时开始，每张图自身从左到右揭示，内部只留约 `3ms` 的微错峰，图与图之间只留约 `28ms` 起始差，整体启动窗口控制在约 `110ms` 内；共享 chart duration 为 `900ms`。该节奏必须复用于周期切换、布局切换、滚动首次揭示和点击重播，减少动态效果时关闭。
- `2026-11-09` Statistics 几个图表的浮窗和小字需要按正常产品字号显示，不能继续使用 8–10px 的缩略字号。浮窗标签至少 `12px / 16px`、数值至少 `13px / 17px`；History 轴标签、Combined 图例和日期轴使用 `12px`；Self-powered 来源名至少 `11px`，百分比保持 14px；Savings 可见金额至少 12px。年图不要再显示柱顶常驻峰值数字，数值只放在 hover / focus 浮窗中。浮窗位置整体上移，Combined 使用两列摘要并停在绘图区上方，尽量不与图表本体重合。放大后必须重新检查浮窗不遮挡标题、扇区和图例，不能靠再次缩小字体解决。
- `2026-11-09` Self-powered 圆环光必须是无色相的中性白光且不能超过内容边界被裁切；默认底扇区需要中性径向材质渐变。Energy 顶点外发光要清晰可见，Savings 轨道与颗粒、Current state 胶囊材质都要有可感知的层次。现有玻璃浮窗样式保持不变，并位于图表噪点层上方。
- `2026-11-09` Current state 胶囊的高光必须是覆盖范围更大的从左到右水平光感，向右自然衰减，并叠加清晰但不过度的磨砂颗粒；不能继续使用纵向高光或看起来仍是纯色块。
- `2026-11-09` Current state 胶囊不要描边，也不要任何内阴影、外投影或发光阴影；材质只通过底色、水平高光和颗粒表达。
- `2026-11-09` Self-powered 的底环和上方高亮数据环都需要同一套淡淡的发光描边；描边本身必须是中性渐变，左上更亮、右下更暗，不能是纯色。底环更弱、数据环略清晰，不能形成硬边或彩色光。
- `2026-11-09` Site details 按 Linear 式设置页重构：正文顶部放页面内标题和玻璃 Edit / Cancel / Save changes，不把业务按钮放共享页头；桌面两列等宽，一个模块一张卡，卡片无描边无阴影，行分隔低对比，字段字号统一。Alarm email notification 必须是正确状态的玻璃 switch，New owner 放在 Owner 模块标题行。页面级 Save changes 始终可用，无变更时安全退出编辑；只有设备 Settings / Rename 弹窗按 dirty state 禁用。字段校验失败定位首个错误。图片、属主、访客、删除和后端权限未接入时必须保持明确预览边界。完整字段和验收见 `docs/SITE-DETAILS.md`。
- `2026-11-09` Site details 查看态切编辑态时卡片和行右侧控件不得发生位置或宽度变化，默认行高保持 `52px`；编辑值不能比查看值更大。输入 focus 去掉蓝色描边，改用更亮中性填充和浅中性轮廓；`2026-11-10` 最新要求覆盖此前白底描述，浅色编辑框必须使用与 Site details 填充框一致的中性灰底。
- `2026-11-09` Site details 模块标题略放大到 `15px`；Plant ID 不显示；数字输入去掉浏览器上下步进器；Plant type、Timezone、Country、Price area、Currency 改为自定义选择按钮与共享 Glass Surface 浮层。编辑态产生滚动时必须使用共享滚动条，隐藏原生滚动条，不得让卡片横移。Save changes 恢复共享蓝色主按钮，Danger zone 增加淡红色背景。
- `2026-11-09` Site details 的 Save changes 必须与 Home 日期选择器 Apply 共用完全相同的文本按钮类路径，去掉额外图标并保持可用；无修改时点击直接退出编辑。自定义下拉箭头复用顶栏 `asset-14.svg` 并旋转向下；Delete plant 使用轻微红色玻璃底；编辑填充框内的值、单位和下拉当前值必须与展示值同为 `14px`。
- `2026-11-09` Delete plant 的 hover / focus 必须保持红色玻璃体系并只提亮红色，不能回落到共享 primary 按钮的蓝色 hover；白色文字保持不动。
- `2026-11-09` 宽屏下不需要占满全屏的设置、详情和资料页面统一使用共享 `.wd-page-content` 内容列，最大宽度 `1000px` 并水平居中；内部卡片和双列网格撑满该内容列，不随超宽工作区无限拉伸。Plants 列表、Devices 等需要横向浏览大量内容的页面继续满宽。
- `2026-11-10` Devices 固件检查/升级按钮改用 Figma `ICON/update` 原始图标，但可见图标需要小于 36px 玻璃按钮内芯，不得撑满。更多菜单中的 System test、Replace、Rename、Unbind 全部增加对应图标，统一视觉高度并放在文字左侧；解绑图标保持红色语义色。
- `2026-11-10` Devices 更多操作浮窗的圆角必须与 Appearance 标准菜单一致，当前为 `30px`；浮窗右缘对齐更多操作按钮，不能因视口夹取而贴近页面最右侧。
- `2026-11-10` Battery 设备不提供设置入口，设备行只保留固件检查/升级与更多菜单；Inverter 和 Heater 的设置按钮继续保留。
- `2026-11-10` Heater 等设备设置弹窗继续复用 dirty-state 保存逻辑：未修改时 `Save changes` 不可点击；草稿产生真实变化后启用；若修改又恢复为初始值则重新禁用。Inverter 自 2026-11-19 起使用独立设置窗口和原型基线，不再沿用这条弹窗规则。
- `2026-11-10` Rename 弹窗的 `Save name` 也必须复用“无真实修改即禁用”规则：名称与初始值相同或为空时不可点击，输入真实新名称后才启用，改回原名后再次禁用。Add / Replace 等其他表单仍按必填字段有效性决定主按钮状态。
- `2026-11-10` 需要用户确认是/否的弹窗改为居中的简化结构：顶部不放关闭 X，使用 `64px` 大图标底托与 `28px` 图标，下面是居中标题和解释，再下面并排两个操作按钮；宽度收至约 `480px`。内容水平居中，整体不单独取消窄弹窗的 `80px` 上移规则。
- `2026-11-10` 所有页面级全屏弹窗的遮罩模糊、Glass Surface 材质与反射、`30px` 圆角及入场/退场动画必须与首页全屏搜索完全统一，并直接复用同一组样式与共享时长函数，不能复制后维护第二套参数。不同高度弹窗必须围绕视口中心偏上：窄版上移 `80px`，宽设置/替换弹窗上移 `24px`，不得使用固定顶部位置。
- `2026-11-10` Devices 弹窗宽度：Add / Rename `640px`，Settings `1160px` 左右双栏，Unbind 确认弹窗 `480px`。标准标题栏左侧使用匹配场景的 `40px` 图标底托，图标、标题、关闭按钮上下居中；关闭图标收为 `14px`；标题下的解释副标题全部删除。确认弹窗无标题栏与 X，使用 `64px` 图标底托和并排两个操作按钮。
- `2026-11-12` Replace device 浮窗过宽，改为与 Add / Rename 相同的 `640px` 窄版；旧设备信息与替换表单按单列纵向排列，替换字段保持 2×2，沿用窄版 `80px` 上移。Settings 仍保留 `1160px` 宽版双栏。
- `2026-11-12` Add / Rename / Replace / Unbind / Settings 这类全屏设置或确认弹窗不再复用首页搜索的出现动效：背景模糊保持与搜索同一等级，但作为独立层处理；弹窗入场需要从屏幕近端轻微放大的状态单调收拢到实际尺寸，窗口保持模糊并逐步清晰，不得穿过目标平面产生反向或生硬回弹。退场反向轻微放大、模糊并淡出。该动效必须抽成新的共享实现，搜索自身的底部纵向错峰动画保持不变。
- `2026-11-12` 设置 / 确认弹窗退场时，窗口、内容和背景使用统一的 `420ms` 时间轴，同时开始并结束。背景不能保留满模糊滞后段，tint 与 blur 从第一帧同步开始下降；前半段应完成主要模糊消退，后半段继续连续小幅缓释，不能在最后尾声突然消失。
- `2026-11-12` 设置 / 确认弹窗的入场背景模糊前段要略慢一点，避免开场瞬间就接近满模糊；总时长仍与弹窗入场一起结束。
- `2026-12-03` 设置 / 确认弹窗的入场上限已从 `520ms` 收紧为窗口 `360ms`、内容 `300ms`、遮罩 `220ms`；内容 blur 继续单调归零，不能恢复旧的半秒整屏模糊等待。
- `2026-11-12` 设置 / 确认弹窗完成入场时背景不得在最后一两帧突然变暗；不得因移除入场状态或合成提示触发 `backdrop-filter` 重新合成。
- `2026-12-03` Add device 等 Depth Reveal 弹窗入场不得动画背景 blur/tint。最终滤镜与底色首帧固定，只允许整层 opacity 线性淡入；旧的 `0 → blur` 和 `520ms` 同步结束方案已废弃。
- `2026-11-12` 设置 / 确认弹窗共享效果命名为 **Depth Reveal（景深浮现）**；Add、Rename、Replace、Settings、Unbind 及后续同类弹窗统一复用，不得各自维护动画。
- `2026-11-12` Site details 的 `Delete plant` 不能使用浏览器原生 `confirm()`；必须使用与设备 `Unbind device` 相同的 `480px` 居中共享确认弹窗、危险图标底托和 Depth Reveal 动效。
- `2026-11-12` 全站所有是 / 否确认统一为共享 `createConfirmDialog()`：包括 Delete plant、丢弃未保存资料、Service Ticket 删除工单、删除回复、关闭或重开工单。禁止 `confirm / alert / prompt` 等浏览器原生对话框。
- `2026-11-10` 所有设备弹窗输入框复用共享 `.wd-edit-field`：默认无描边，hover 提亮填充，focus/focus-within 只使用中性轮廓，不得出现浏览器蓝色输入框框。Primary 主按钮即使在禁用态也保留白色文字和蓝色材质，与其他弹窗中的主按钮一致。
- `2026-11-10` 浅色主题的可编辑填充框不能使用白色：默认使用中性灰 `Fills/Quaternary`，hover 与 focus 使用 `Fills/Tertiary`，与 Site details 填充框保持同一套共享样式；focus 仍需保留中性轮廓且不能出现蓝框。
- `2026-11-10` Glass Surface 鼠标 hover 的跟随光晕需要明显收敛并平滑过渡：不得出现大面积白雾或生硬亮起。深色内部光斑 `.035`、指针边缘 `.38`、半径 `140px / 90px`；浅色内部 `.42`、深色边缘弧 `black .25`、半径 `120px / 90px`；延续共享 `240ms` 进入 / `360ms` 离开节奏。
- `2026-11-10` 设备更多操作菜单中的 `Unbind device` 属于危险项，hover 与键盘 focus-visible 时整行使用淡红色底，图标和文字都保持纯红语义色；不能沿用普通菜单的中性 hover，也不能让图标在 hover 时变白或变灰。
- `2026-11-09` Site details 顶部左侧标题直接使用电站名。编辑时在同一标题位置原位修改，标题行高度保持稳定；Basic information 中的 Plant name 行删除，避免重复。
- `2026-11-09` 玻璃开关外部材质直接复用标准玻璃按钮。关闭态使用清晰可见的共享中性控制填充，不能淡到看不出开关；开启态仅把玻璃填充和轮廓替换为蓝色，白色滑块仍是状态主体，内部反射和指针光晕不能形成大块白团。
- `2026-11-09` Delete plant 复用 Save changes 的标准玻璃胶囊按钮结构，尺寸和文字按钮路径一致；玻璃底色与描边改成纯红色，中央文字在深浅主题下始终为白色。

## 主题与面板

- `2026-10-30` 全站时间统一使用共享 `foundations/time.js`：10 秒内 `Just now`，10–59 秒为秒前，1–59 分钟为分钟前，1–23 小时为小时前，1–6 天为天前；达到 7 天后显示本地 `YYYY/MM/DD HH:mm`。未来时间按 `Just now`，单复数正确；所有展示保留完整绝对时间作为 `title` 和 `<time datetime>`，排序仍使用原始时间。
- `2026-10-30` 页面头部右侧的图标+文字动作统一使用共享 `createPageHeaderAction()` / `.wd-page-action`：28px 高、左右 10px、6px 图文间距、14px 图标、13px / 510。默认透明且无玻璃、描边或阴影，hover / focus 才显示 `Fills/Tertiary` 浅灰胶囊并转主文字色。不得继续使用 36px 中性玻璃标准按钮，也不得为 Plants / Service Ticket 分别手写按钮。
- `2026-10-30` 所有搜索框必须直接复用共享 `createSearchField()`，放大镜默认使用 `Labels/Secondary`，hover / focus-within 才转 `Labels/Primary`；Plants 不得单独覆盖搜索图标，浅色和深色都与侧栏 Quick search 保持一致。
- `2026-10-30` 浅色主题整体使用中性灰，不能带当前 Figma 中性变量里的冷蓝色偏；页面画布最终为 `#EDEDED`，右侧工作区主面板为 `#F7F7F7` 平面灰，比参考工具右侧约 `#F9F9FA` 的底色略深，不使用纯白到浅灰的渐变。浮层和普通玻璃的中性 tint、次要文字、控件填充与分隔线同步去掉蓝通道，语义 Accent 继续保留原色。
- `2026-10-30` 浅色模式下 Home 的 Period statistics 两组统计 / 业务数据卡改用纯白底；上方四张玻璃状态卡保持中性玻璃，不跟着变纯白。深色主题的卡片与面板均保持原样。
- `2026-10-30` 浅色主面板隐藏内外描边；在上一版基础上把阴影位移再收紧并略加深，最终为 `0 2px 3px rgba(0,0,0,.035) + 0 4px 9px -3px rgba(0,0,0,.05)`，保持轻量但比位移较大的上一版更清晰。深色阴影与 1px 内描边、圆角和所有页面共用同一份材质的结构不变。

## 发布与仓库

- `2026-10-21`：所有发布由维护者手动触发；GitHub Desktop 提交并 Push 后由 Cloudflare 自动构建，不做自动发布。
- `2026-10-21`：本地一次性产物不入库——根 `tests/`、根 `output/`、测试截图、`_*.cjs` / `_*.py` 调试探针、`*.patch`、部署日志与本地预览服务；规则写入根 `.gitignore`，已入库的用 `git rm --cached` 取消跟踪。
- `2026-10-21`：`dist/`、`dist-public/` 都不入库。Cloudflare 从 `src` 构建 `dist`，仓库里的 `dist-public` 是过期残留，已删除。
- `2026-10-21`：构建、部署、域名与发布后验证必须记录在 `docs/DEPLOYMENT.md`；配置变更时同步该文件，不能只留在对话里。
