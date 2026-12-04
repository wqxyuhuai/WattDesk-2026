# WattDesk 项目开发入口规则

适用于本目录及全部子目录。新对话先读本文件；需要快速恢复项目全貌、标准选择、归档和交接入口时再读 [项目地图](./docs/PROJECT-MAP.md)。每次新增页面、修改组件或调整视觉前，还必须读 [全站设计与交互规范](./DESIGN-SYSTEM.md) 和 [项目当前状态](./docs/PROJECT-STATUS.md)。新增页面再读 [架构](./docs/ARCHITECTURE.md) 与 [组件手册](./docs/COMPONENTS.md)；既往反馈见 [用户要求记录](./docs/USER-REQUIREMENTS.md)。涉及 Inverter settings 时，页面行为、组件选择和防回归要求统一读 [逆变器设置页面契约](./docs/INVERTER-SETTINGS.md)；涉及两个 `ToU Mode` 页面、动态电价、Manual 计划或 Intelligent Mode 时，还必须读 [ToU Mode Settings 功能需求](./docs/TOU-MODE-SETTINGS.md)；涉及 Operations 的 `Fault & warning` 卡片、事件列表或详情时，必须读 [Fault & warning 功能需求](./docs/FAULT-WARNING.md)；涉及 Operations `System log` 卡片、列表、筛选或手动日志详情时，必须读 [System log 功能契约](./docs/SYSTEM-LOG.md)；涉及 Plants Overview 的 `Energy trend` 时必须读 [Energy trend 功能契约](./docs/ENERGY-TREND.md)。涉及 Service Ticket、Cell balance、Module balance 或 Your teams / Wattsonic Technology 时，还必须分别读对应页面 README。

## 按线上版优化的强制流程

- 当用户要求“按线上版优化 / 对齐线上 / 参考官网版本”，或需要补齐线上已有功能、交互和接口时，必须先读 [线上版对照与接口核查](./docs/ONLINE-PARITY-AUDIT.md)。
- 唯一线上版只读代码入口是 `E:\OneDrive\Design files sync\AI\Proj. WattDesk\Source online\desk-v4`。不得修改该目录，不得据此推断可以操作正式环境。
- 必须从线上 `src/router/`、`src/views/` 定位真实页面和子组件，从 `src/api/wattspace/`、`src/api/wattspace/model/` 定位 API 函数、endpoint、method、请求体、响应 DTO 和错误态，再映射到本地 `services/adapters`、`services/repositories` 与页面。
- 按线上优化不能只做视觉模仿。必须同时核查数据读取、写后刷新、校验、loading、空态、错误恢复、确认/成功弹窗、权限、排序筛选、返回关闭和接口错误文案。
- 实施前或实施中必须向用户返回“线上页面/组件位置、对应接口、本地缺口、已修复项、待确认项”。可确认的问题继续优化到完成，不能只返回分析报告。
- 线上源码与测试响应冲突时，先用测试环境只读响应或已保存 fixture 校准 DTO；仍无法确认时明确标为待确认，不得猜字段、枚举或写操作。
- 默认仍只接测试环境。生产 API 只有用户明确执行 API-10 后才能访问；线上参考代码、测试接口和本地实现都不构成正式环境授权。

## 2026-12-04 日终规则归档

本节只依据当前可访问对话、当前 worktree、运行代码、专项测试和已落盘文档整理；
无法访问的并行对话未纳入。发生冲突时，本节优先于下方 2026-12-03 及更早的
Organisation / Your teams 中间状态；页面完整细节继续以 Organisation README 为准。

本节只把跨任务仍适用的最终约束升格为长期规则。`214px / 226px / 338px` 等中间
邮箱宽度、`20px / 32px` 等中间联系方式内留白、按组 hover、状态列、创建时间列、
Own company 内层详情滚动与 `1090px` 断点都只是一次性或已撤回试验，不得从
CHANGELOG、历史章节或旧代码恢复。当前有效值统一为：联系方式内留白 `52px`、邮箱
`190px` 且整体右移 `16px`、电话 `112px`、邮箱/电话列间距 `58px`、视觉间隔约
`75px`、响应式主从切换断点 `1359px`。

### 路由、主从布局与响应式

- `/organisation` 展示当前登录公司自身，不显示公司树；`/teams` 展示下级公司。
  两页都排除当前公司根节点的列表选择语义，不得恢复 Coming soon、卡片式 Hero 或
  线上旧表格外观。
- `/teams` 未选择公司时，公司列表占满与 `/organisation` 相同的 `800px` 页面列，
  不自动选公司、不请求或渲染右侧详情。首次选择后，索引贴工作区左缘并使用
  `clamp(272px, 18vw, 320px)`；右侧详情固定 `800px`，在索引后的剩余空间中居中。
  `1359px` 以下改为上下布局，`760px` 以下人员行两列堆叠。
- 公司索引与详情各自滚动并延伸到工作区底部。索引越过搜索标题后启用共享 `24px`
  顶部渐隐；详情滚动条固定在整页最右侧，滚动视口左右保留 `24px` 阴影槽位。
  索引末尾不得保留多余空带。
- 公司行点击同时展开直接下级，选中行使用左右全圆角胶囊底。后续切换公司保留旧详情
  直到新数据返回，再用共享 `animateSettingsPageTransition()` 做 `260ms` 同层透明度
  交叉淡变；首次详情使用共享 `animateSettingsPageEnter()`。旧页绝对定位，不得造成
  纵向回流；晚到旧响应或旧地图不得覆盖当前公司。
- Own company 只能由外层页面滚动。不得创建内层详情纵向滚动，也不得在成员行 hover
  时由内层 `overscroll-behavior:contain` 截获滚轮；详情内层需保持
  `height:auto / overflow:visible / overscroll-behavior:auto`。

### Hero、目录与人员行

- 页面保持 Linear 式无容器结构：Hero 与 Team / Visitor 目录透明，不使用明显卡面、
  外描边、容器圆角或投影。桌面 Hero 顶部 / 底部留白 `100 / 80px`，Hero 与目录共用
  `12px` 横向内距，Company ID 到信息组 `40px`。
- Hero 复用 `createMapboxStaticMap()` 的深浅 map bank、定位玻璃点和地址复制；
  地图向左右底融入页面，地址移入两列三行信息组的右列第三行。信息组固定
  `Plants / Parent`、`Users / Website`、`Created / Address`，列距 `24px`、行距
  `12px`，每项使用 16px 图标和 Secondary 单行文字。
- Team / Visitor 没有人员列标题行和成员行分隔线，section 间距 `24px`。标题和
  hover 面同宽、同内距、`10px` 圆角；折叠箭头紧接标题，向下基准 `1px`、右向再
  上移 `1px`，使用共享 disclosure glyph transition。
- 人员头像 `32px`、描边 `.5px`；姓名 `14/510`，Gender 称谓与完整姓名正常大小写，
  ADMIN 同线，职位在姓名下方且空值隐藏。超长姓名在身份列内省略，hover / focus
  使用内容自适应 Glass 浮层，最大宽度 `360px`，文本排版直接继承触发姓名。
- Team / Visitor 行不渲染 Active / Disabled 状态列，也不渲染成员 / 访客创建时间列；
  排序仍用原始时间戳。稳定排序固定为 ADMIN、本人、Active、Disabled，同等级保持接口
  原顺序。
- 桌面姓名列固定 `210px`。Team 联系方式左侧内留白 `52px`，与列间距共同让邮箱列
  起点距姓名列 `60px`；邮箱列固定 `190px`，文本保持统一左缘并整体右移 `16px`；
  电话固定 `112px` 子列并从列首左对齐。邮箱与电话列间距 `58px`，文本视觉间隔约
  `75px`。无电话时隐藏电话，不显示 `--`，邮箱仍保持 `190px` 区域并省略超长地址。
- 邮箱和电话默认字体、字号、字重、行高、字距、颜色一致；hover / focus 必须独立，
  只能高亮当前触发的邮箱或电话，不得整组同时变深。电话复制失败不得影响邮箱。
- Visitor Plant access 数量列为 `64px`，`white-space:nowrap`，数量与单位必须单行。
  无 Plant access 显示 `--`；有电站时 hover 或键盘 focus 直接打开浮层，不要求点击。
  浮层隐藏 `Plant access` 标题，只显示电站列表；指针从触发文字进入浮层时保持打开，
  离开后短暂延迟关闭。

### 操作、弹窗与写后同步

- Options 默认只显示 18px 三点图标，整行 hover / keyboard focus 时才挂载 36px 共享
  Glass Surface。自己的菜单只有 `Edit profile / Modify password`；Modify password
  必须复用左下角账户中心同一密码弹窗。其他成员按权限提供 Edit account、
  Manage access、Reset password、Disable/Recover。
- 成员删除入口按线上源码保持隐藏，不得恢复被注释掉的删除调用、UI、代理白名单或
  测试。Visitor 的 Edit / Reset password / Disable-Recover / Delete 仍按四项权限
  提供。
- 成员新增、访客新增 / 编辑和账户资料编辑的称谓字段统一使用 `Gender` 标签与
  `Choose gender` 可访问名称，不得继续显示 `Title`。Title 字段的旧描述全部废弃。
- Edit profile 成功后，Account Center 返回的最新姓名、Gender、职位、手机和头像必须
  合并到 `/organisation` 与 `/teams` 已加载的成员数据并立即重绘对应行，不需要手动刷新。
  若返回对象没有 userId，使用当前登录用户 ID 匹配；不得整页 reload。
- Manage access 复用 Site details Owner 权限弹窗与 currentColor 图标，图标颜色和
  透明度与文字一致。密码重置成功后打开 Account / Email / Default password / Login
  凭据弹窗并支持 Copy all。
- 公司编辑复用共享 640px 表单和 `.wd-dialog-actions`。Company name 必填 / ≤128，
  Address 必填 / ≤300，Website 可选 / ≤200 且必须为 HTTP(S) 或带域名地址。Logo
  使用 72px 圆角矩形、缩写回退和居中上传区，不显示冗余标签；`PUT /company` 保存
  名称、Website、地址、`avatar` 并保留经纬度。
- Visitor 新增从 `POST /v2/plant/available/list/{companyId}` 读取电站，选项用 18px
  圆形勾选，不渲染原生 checkbox。列表视口固定 `210px`，Loading / 空态 / 错误 /
  Retry 在内部覆盖，异步返回不得改变弹窗高度或造成跳卡。提交 `POST /visitor/save`，
  成功后刷新并打开可复制凭据弹窗。

### 共享骨架、时间与验证

- 共享 skeleton profile 集合必须保留 `chart / status / links / text / service-card /
  table / organisation / organisation-tree`。Organisation 详情与公司树必须使用后两者，
  不得回退通用 `status` / `text`。
- `organisation` 骨架对齐 64px Logo、标题 / Company ID、三项两列元数据、Team 标题、
  56px 人员行、190px 邮箱区、电话、Plant access 和 Options；`organisation-tree`
  对齐 34px 树行。骨架不得改变页面尺寸、圆角、材质或滚动范围。
- Company Hero 的 Created 使用共享 `formatRelativeTime()` 输出
  `Created N ... ago`，绝对时间保留在 `<time title>`；通用 `formatTimestamp()` 的
  7 天后绝对时间规则不变。页面不得私写日 / 月 / 年换算。成员和访客创建时间不显示。
- 默认只接测试环境。公司、成员、访客、权限、密码和 Logo 写入只在受控测试链路或
  stub / mock 验证；生产 API、正式权限与真实共享账户 / 访客写操作未授权。
- 页面局部调整默认运行 `npm run check`、`npm run verify:organisation`、相关共享
  消费方专项、`npm run build:site:public`、`git diff --check`，并提供真实浏览器截图。
  若其他并行套件因独立布局改动失败，不得表述为本次通过，也不得在无法确认时修改
  其业务规则。

### 明确废弃，不得恢复

- 明显卡片式公司 Hero、卡片容器边界、旧线上表格列头、成员分割线。
- `1090px` 上下布局断点、Own company 内层详情滚动、成员行 hover 截获滚轮。
- Active / Disabled 列、成员 / 访客创建时间列、无电话时的 `--` 占位。
- 邮箱列 338px / 214px 等中间值、邮箱整组随 hover 一起变色、右侧参差对齐。
- `No plant access`、Plant access 浮窗标题、必须点击才展开的电站浮层。
- `Title / Choose title` 称谓、成员删除入口、成员新增表单右侧空白。
- 通用 `status / text` Organisation 骨架、需要手动刷新的本人资料编辑。

## 2026-12-01 Fault & warning 弹窗入口

- 从 Plants Overview 的 `Fault & warning` 卡进入时，必须保留当前 Overview 并在其上打开 route-backed Modal；不得替换成独立整页。点击具体事件时规范 URL 为 `/plants/:id/faults?faultId=...` 并直接恢复该详情，点击卡片背景时为无 `faultId` 的列表。刷新恢复同一状态，关闭、Escape 或点击遮罩后返回原 Overview 并清除 `faultId`，同时保留 `device / subsystem`。
- 弹窗复用共享 `createModalDialog()`、Depth Reveal、Glass Surface、焦点管理和关闭逻辑。桌面宽 `1364px`、高最多 `900px`，内容列维持 `1320px`，左右使用 `22px` 内距；详情卡右缘和底部留白与标题栏关闭按钮的 `22px` 边距一致。
- 左侧列表填满弹窗底部，并在最后约 `14px` 渐隐进 Glass Surface 底缘高光；右侧详情保留正常 `22px` 底部留白。列表和详情滚动轨道使用共享 `railGutter:4` 放入外侧槽位，不得压住内容，也不得重新制造整列底部空带。
- 本节覆盖下方历史条目中“Fault 子页增加第三层面包屑、隐藏范围页签、整页铺满工作区”的旧描述；System log / Service tickets 的入口仍按各自现有规则，不因 Fault 弹窗改动。

## 2026-12-02 Service tickets 弹窗入口

- 从 Plants Overview 的 `Service tickets` 卡进入时，保留当前 Overview，并在其上
  打开 route-backed Modal；不得新开工作区标签或替换成独立整页。规范 URL 为
  `/plants/:id/tickets`，可继续携带 `device / subsystem`。
- 无 `ticketId` 时显示当前电站的 Service Ticket 卡片列表；点击列表卡在同一个
  弹窗内进入详情，URL 增加 `?ticketId=`，刷新或复制链接恢复该详情。关闭按钮、
  Escape、遮罩和详情面包屑返回列表 / Overview，并保留当前设备上下文。
- Overview 卡内的具体工单行直接进入该工单详情；点击卡片标题栏或卡片其余区域
  进入列表。Plant 列表请求必须固定当前 `plantId`，默认状态为 `Ongoing`。
- 工单列表、详情、筛选、回复、附件和权限继续复用全局 `/service` 的
  `createServiceTicketPage()` 与真实测试接口，不得为 Plants 复制第二套工单 UI
  或数据层。弹窗使用共享 `createModalDialog()`，桌面宽 `1364px`、高最多 `900px`。

## 2026-12-02 System log route-backed Modal

- 从 Plants Overview 的 `System log` 卡进入时，保留当前 Overview，并在其上打开
  route-backed Modal；规范 URL 为 `/plants/:id/logs`，继续携带
  `device / subsystem`。不得跳转到占位子页或新工作区标签。
- 初始列表与 Overview 卡共用 `POST /plant/log/page` 数据。Modal 读取 `size=50`
  分页，支持系统、类型（Running / Warning / Fault / Manual input）、具体日期、
  搜索、分页和页码跳转；底部分页与编辑操作栏复用 Add device 的共享
  `.wd-dialog-actions`，高 `68px`、按钮上下各约 `16px`，分隔线横贯弹窗左右边缘。
  日期按电站时区生成当天起点，请求失败显示 Retry。日志消息必须保留接口原文换行
  并允许超长行自然折行，不得把多段故障说明压成一条空格分隔文本。
- 日期筛选复用共享单日 `createDatePicker`，单日模式只显示日历并在点击日期时
  立即应用；日历内部四周统一 `20px`，月份切换只在原位淡入标题。月份标题可进入
  月份 / 年份选择。系统菜单按最长系统名自适应宽度。
  三个筛选已有值时，hover / focus-within 将尾部图标切为清除 X。列表类型、系统、
  消息使用 `14px / 20px`，时间单列不换行。
- 手动日志在列表内展示标题和正文，超长折叠后整行可展开全文，不得再进入次级
  详情页。标题与左侧时间顶部对齐，标题 / 正文间距紧凑。行 hover / focus-within
  显示 36px 玻璃更多按钮，提供 Edit / Delete；`PUT /plant/log/manual` 与
  `DELETE /plant/log/manual/{id}` 的自动化只写 stub。
- 分类图标统一 18px 槽位：Running 使用运行符号，Warning / Fault 使用告警符号，
  Manual 使用日志符号；分类菜单 All 项保留同样空白槽。
- 新建时未选系统的错误紧贴选择器，选择器同时变红；选定后错误同步清除。
- 新建或编辑有未保存内容时，Back / Cancel / X / Escape / 遮罩和页面级切换统一
  弹出 `Stay / Discard`，不得静默丢弃草稿。
- `type=0` 手动日志可在同一 Modal 内打开详情，URL 增加 `?logId=`；刷新或复制
  链接恢复详情，`Back to logs` 移除 `logId` 并返回列表。
- 手动详情先使用列表 DTO，再读取 `GET /plant/log/manual/{logId}`。测试环境该接口
  可能返回 `null`，不能因此清空已有标题、正文或附件。
- 工具栏右侧新增按钮在同一 Modal 内打开新建视图。该视图隐藏列表工具栏和重复
  页面标题，保留玻璃 `Back to logs`、自适应系统菜单与 Service Ticket 风格编辑
  卡；卡片内恢复无外框标题输入，并直接衔接正文。Cancel / Create 居中固定在
  底部并复用 Add device 的共享操作栏：高 `68px`、按钮上下各约 `16px`，上方
  分隔线横贯弹窗左右边缘；编辑区不得产生横向滚动，返回按钮阴影不得裁切。
  新建时只有当前电站仅有一个系统才自动带入该系统；多个系统保持空值并要求手动
  选择，编辑已有日志不得覆盖其原系统。
  进入视图不得自动聚焦标题或出现蓝色焦点框。提交调用 `POST /plant/log/manual`；
  自动化只写 stub，正式新增权限和附件 / 提及仍需确认。
- 编辑、删除继续依赖 `Edit_system_log` 与单独写操作确认，不得伪造入口。
- 已加载 Overview 时，Fault & warning、System log 与 Service tickets 卡片必须直接在
  当前 Overview DOM 上打开对应 Modal，不得为了路由变化销毁并重建 Overview、图表、
  统计和设备轨。只有刷新或首次深链接没有可复用 Overview 时才完整渲染；关闭 Modal
  同样只移除弹层并保留原 Overview，数据校验在弹窗打开后异步进行。
- 默认 `Ongoing` 是入口预设，不等于用户筛选。当前电站没有任何工单时显示
  `No service tickets yet` 和电站无关联工单说明，隐藏 `Clear filters`；只有用户
  实际输入搜索或选择状态 / scope 后才显示筛选空态。
- 列表已经显示卡片或空态时，筛选、搜索和状态切换必须静默刷新并保留当前内容，
  新响应返回后一次性替换；只有首次进入或没有旧结果时才能显示骨架。禁止在空态与
  新空态之间闪出 `service-card--loading`。
- 从 Overview 打开 live Service tickets 弹窗时，必须使用详情 bundle 中已读取的
  `serviceTickets.items / total` 作为首帧卡片或空态，再静默请求当前电站的完整
  列表；没有工单时首帧直接显示空态，不得先闪 6 张骨架卡。

## 2026-12-02 Fault 真实数据与电站时间统一

- Fault & warning Modal 在 test/live 模式必须使用真实告警接口：`GET /plant/alarm/record/ongoing/list` 读取 Ongoing，`GET /plant/alarm/record/complete/group` 读取月份索引，`GET /plant/alarm/record/complete/month/list` 在展开月份时按需读取该月记录。禁止一次请求所有月份后把数千条事件全部挂入 DOM。
- 系统筛选变化时按当前 `subSysId` 重新读取 Ongoing 与月份索引；月份事件的请求也必须携带当前 `subSysId`。加载、失败和 Retry 状态必须真实可见；重试后不得叠加旧列表或重复事件。每次系统级 load 与月份请求必须带代际 token，晚到的旧响应只能丢弃，不能覆盖当前筛选结果。
- 告警类型映射以线上为准：`logType === 3` 为 Fault，其他为 Warning。`alarmCode` 按四位代码显示，`startTime / endTime` 为 13 位毫秒时间戳，详情原因和解决方式使用 `cause / solution`，不得继续让 live 模式读取 `fault-data.js` 样例。
- 所有具有明确电站上下文的时间必须使用该电站 IANA 时区，包括 Fault 列表 / 详情 / 同日判断 / 月份 key、Overview System log、Energy trend 的查询边界和标签、Site details 创建时间、嵌入式 Service Ticket 时间、设备固件日期以及 Plants 列表超过相对时间窗口后的绝对时间。原始 timestamp 只用于排序和查询，不直接按浏览器时区格式化。
- `2026-12-02` Plants Overview Plant context 的最终规则：桌面优先把状态、通信、天气、地点与本地时间排在同一行，只有 `≤900px` 才顺序展开；状态和通信必须直接复用 Plants 列表的 `HEALTH_META / CONNECTION_META`、图标与语义色，文案固定为 `Attention / Normal / Unbound` 与 `Online / Partially online / Offline / Unbound`，不得另写 `Plant partially offline / Comms ...`。天气与定位使用实心图标；天气图标保持简洁的实心云日形体，不使用小尺寸下容易发碎的多根短射线。天气读取真实 `weatherCurrent.temperature + weatherDesc` 并去掉 `(Day) / (Night)`；本地时间首帧读取 `runtime.now`，随后按校正后的站点时区在每分钟边界原位刷新，并在标签页重新可见时立即校准，不能重建整条 context。时区解析必须先按已知地址国家校正，再回退显式接口时区；`live-detail` 将同一解析结果写回 `info / runtime / plant`，供 Overview、Statistics、Energy trend、Fault、Site details 和固件日期共同使用。
- Plant context 的顶部间距保留现有 `16px` 页签上内距、`14px` 页签下内距与 `8px` detail viewport 上内距，内容垂直居中；用户已明确撤回“页签下方只留 `5px`”的试改，不得把它升格为规则或再次压缩到贴住页签。
- 共享 `time.js` 按 `timeZone` 缓存 formatter；页面不得自行实现第二套时区格式。纯用户或系统事件若不绑定具体电站，可继续使用用户本地时区，但不得把电站数据混入该分支。
- Energy trend 和 Statistics 的日期选择不得进入未来日期；`createDatePicker({maxDate})` 同时约束月份翻页、日期格和手动输入。Statistics 缓存键必须包含电站时区；时区保存后清除旧详情与统计缓存，避免继续显示变更前的 Today / 月份结果。
- 共享 Modal 的 Escape 在 document capture 阶段只关闭最上层弹窗；内容重绘导致焦点回到 `body` 时仍必须有效。只有真正可见的 `#overlays .popover` 可以先消费 Escape，隐藏或淡出的旧浮层不得阻止 Modal 关闭。

## 2026-12-02 日终规则归档

- 本节是 `2026-12-02` 当前有效规则的最近确认入口；仅依据当前可访问对话、当前
  worktree diff、运行代码和现行文档整理。无法访问的并行对话未纳入，也不推断。
- Operations 三卡的统一材质、`8px` 间距、整卡 hover / 键盘行为和 route-backed
  Modal 入口继续有效；历史“三卡永远等高”“Fault 使用内部滚动”“Service
  tickets 只显示第一条”等描述均被覆盖。
- Fault & warning Overview 显示全部 Ongoing 事件，`{count} alerts` 位于标题栏
  右侧；活动行仅保留标题和不带 `F/W` 的四位代码徽章。每行固定 `30px` 高、上下
  `0`、左右 `16px`、列表 `row-gap:0`。无告警固定 `80px`；1–2 条按内容收紧且末行
  下保留 `10px`；3 条以上才与 System log 分配剩余高度。超过两条以 `26px` 底部
  渐变裁切，不使用内部滚动；hover / focus 灰面通栏直角，空态无 hover。
- Service tickets Overview 展示全部 Ongoing 工单，Closed 不混入；卡头使用
  `20px + 6px`，1–2 条按内容增高，3 条以上参与剩余高度分配，溢出使用同一
  `26px` 渐变。无 Ongoing 时使用单行 `No ongoing service tickets`，卡片与 Fault
  空态同为 `80px`，标题顶部 `12px`、标题行 `20px`、到正文 `6px`，提示文字在剩余
  正文区域居中后再以 `translateY(-6px)` 做光学上移；`64px` 卡片与 `4px` /
  `10px` 等历史偏移均为废弃中间态。
- System log Overview 卡使用固定深色终端材质，卡头 `20px + 6px`、行高 `18px`，
  时间左列与设备 / 消息右列固定分层；不创建内部滚动，超出内容以 `26px` 渐变
  裁到卡片底缘。同一时间戳与同一设备合并，`•` 分段各占右列一行；状态标记固定为
  Running 绿、Warning 橙、Fault 红、Manual 蓝。`LIVE` 圆点为 `1100ms` 透明度
  心跳，减少动态效果时静止。
- 三个 Operations 卡片点击后均保留已挂载 Overview 并打开 route-backed Modal；
  不得先销毁图表、Statistics 或设备区。Fault 具体事件行追加 `faultId` 直接进入
  对应详情，卡片背景进入列表；Service Ticket 使用 `ticketId`，System log 手动详情
  使用 `logId`。关闭、Escape、遮罩和返回均清除详情参数并恢复原 `device / subsystem`。
- 所有绑定电站的可见时间继续统一使用电站 IANA 时区。已知地址 / 国家优先校正
  错误或默认接口时区，未知地点才回退显式 DTO；Fault、Overview System log、
  Energy trend、Site details、嵌入式 Service Ticket、固件日期和 Plants 绝对时间
  不得各写一套格式化。
- 测试数据边界仍为当前有效范围：Fault 使用 Ongoing、Closed 月份索引和按需月份
  接口；生产 API、正式权限、告警确认 / 清除、真实设备控制、真实标签写入和二进制
  导出成功态未确认，测试通过不得表述为生产能力已接通。

## 2026-12-01 日终归档

- 工作区标签按 `pathForRoute()` 的规范页面位置识别；Plants 列表单例，同一电站的
  Overview / Devices / Site details / 设置 / 不同 `subsystem` 分别保留。刷新恢复
  以 URL 优先、重复页去重并合并活动快照。`Add` 在已有 Home 时只激活原 Home，
  没有 Home 时才创建临时 Home；该临时 Home 导航到已有页面后关闭。同名但不同页面的
  tab 必须显示 `Overview / Devices / Site details` 等上下文；切换或关闭带未保存
  修改的 tab 必须显示统一 `Discard / Stay` 确认。带筛选参数的入口激活已有 Plants
  后仍应用新参数；命中已有标签时用轻量 `Already open` toast 反馈，不新增重复标签。
- Plants 列表的 Company 列默认隐藏，`Refresh plants` 和 live 数据回包都不得自动
  重新显示；仍允许用户从 Columns 菜单临时显示。
- Plants 设备轨按实际产品实例生成；`subsystem` 是统计、趋势和 Cell 的共同作用域。
  Devices 与 Overview 共用产品顺序，禁止按 Inverter / Battery / Heater 类型重排；
  排序提交完整 `{subSysId, sorted}`，成功后保留当前 DOM 顺序并同步详情缓存 /
  Overview，失败回滚。设备排序开始后缓存卡片集合与中线，每帧只更新源卡
  `transform`；只在跨过卡片中线时读取布局并启动邻居 FLIP，禁止逐帧查询 DOM。
- Plants Devices 的 Inverter / Heater `Check code` 默认直接显示四位明文，不再用
  圆点遮罩；该值仍只用于 Add / Replace 校验与 Inverter settings 门禁，不得修改
  这些写入和安全流程。
- 设备排序松手后，源卡在 `220ms` 落位动画结束前必须继续保持绝对定位和
  `.is-reordering`，占位符也必须保留；不能在动画开始前提前恢复文档流，否则源卡会
  与占位符同时占高并推动关联设备。只有动画完成、源卡替换占位符后才能移除拖动态。
  Devices 行分割线必须常驻每张卡片并以共享 `wd-edge-opacity` 的 `220ms` opacity
  过渡交接；不得恢复会随占位符插入而断开的多卡片相邻选择器。
- Sub-master BMS 的 Model 等长值必须在六列网格的自身列内自然换行，不得用
  `white-space:nowrap` 覆盖 Hardware version。
- Energy trend 的 Tag Add / Edit 都使用共享窄版 `640px` 弹窗，窄视口用
  `calc(100vw - 40px)` 收边。
- Energy trend 的唯一功能与视觉契约是
  [docs/ENERGY-TREND.md](./docs/ENERGY-TREND.md)。最终状态包括真实线上名称 /
  设备号、Battery / Heater 扁平指标、Battery Cell 与 Balance status、多簇
  `bcuSn`、采样性能、完整读数、全屏拆分、Fault 固定高度和失败清理。
- Energy trend 退出全屏只允许 `120–160ms` 原地快照淡出，禁止缩小、位移和逐帧
  blur；主图上下留白约 `7 / 8px`，缩放条 `top:8px`，时间标签 `top:14px`。
- Energy trend / Statistics 顶部线以 `border-top:1px solid` 绘制，桌面左右各
  外扩 `32px`、窄屏 `16px`、移动端全屏 `18px`；原 `2px` border 保留为透明布局
  轨，颜色使用不透明 `--plant-overview-separator-color`，禁止改回透明背景线。
- Battery / Heater Statistics 的最终布局、字号、图标、固定高度和错误恢复以
  `DESIGN-SYSTEM.md` 与 Plants README 为准；Inverter Month / Year Grid 区分
  Purchase / Injection，Combined 为 3 线 + 2 组柱。
- 共享浮窗外侧圆角偏移只由 `registerPanel()` 计算；SVG、readout 和采样路径统一
  复用 `components/chart-primitives.js`；设备拖动不得逐帧重排完整 DOM。
- 明确禁止恢复：可见 Energy trend 标题 / 来源行、假分段、隐藏折线、固定
  `340px` Battery/Heater 读数、`+N more selected`、半透明分隔线、Fault 标题 /
  灰底 / 动态高度、设备类别聚合与类型排序。
- 生产 API、正式权限、真实设备控制、真实标签写入和二进制导出成功态仍未确认；
  Energy trend 内的 Cell / Module balance 细粒度能力仍暂缓；独立 Cell balance 与
  Module balance 任务中心已按各自 `*_read / *_set` 接入测试边界。
- 本节与上方 2026-12-01 `Fault & warning` 专节共同构成之后新对话的最终优先级
  入口。下文较早的 2026-11-30、
  2026-11-27 及更早段落只用于追溯；任何与节点冲突的旧尺寸、旧组件、旧交互或
  未实现描述均不得据以开发。

## 2026-12-03 日终规则归档

本节只依据当前可访问对话、当前工作树、运行代码、专项测试和已落盘文档。无法访问
的其他并行对话未纳入，也不推断。今天多次迭代后，以下条目为当前最终状态。

### Shared Modal 背景

- 所有 `createModalDialog()` / `createConfirmDialog()` 的上层 `.wd-modal-backdrop`
  入场时，`backdrop-filter`、饱和度和 tint 必须首帧使用最终值，只让整层
  `opacity` 以 `linear` 淡入；不得逐帧动画 blur 半径。
- 开场时长固定为遮罩 `220ms`、内容清晰化 `300ms`、窗口落位 `360ms`；退场继续
  使用 `420ms`。`will-change` 只保留 `opacity`，不得用中间 blur 关键帧或拆层规避
  系统 Chrome 的合成跳变。

### 工作区标签与重复页面

- 标签唯一性继续按 `pathForRoute()` 的规范页面位置判断；Plants 列表与 Home 各自
  只能有一个标签。新开 Plants 命中已有 Plants 时直接激活原标签，不追加重复项。
- 已有 Home 时点击 `Add` 只激活原 Home；只有没有 Home 时才创建临时 Home。临时
  Home 导航到已有目标后必须关闭，最终只留下目标标签和原有 Home。
- 同一电站的 Overview、Devices、Site details、设置页和不同 `subsystem` 属于不同
  页面，可分别保留；同名标签必须显示 `Overview / Devices / Site details` 等可见
  上下文，长标题优先保留页面后缀，不得简单从尾部截断。
- 命中已有标签使用轻量 `Already open` toast；带明确筛选参数的入口在激活已有
  Plants 后继续应用新参数。刷新恢复以 URL 优先，重复规范页面只保留第一个并合并
  活动快照。切换或关闭未保存标签统一使用 `Discard / Stay`。

### 账户身份、职位与共享头像

- test/live 账户刷新必须先同步读取最近一次真实 `/user/current` 缓存；有缓存时
  首帧直接显示最终身份，无缓存时隐藏账户身份，等真实响应后一次显示。不得先画
  `Carl Wang / Organisation admin` 演示身份。stub 模式始终使用演示账户，不读取
  残留真实会话；重新登录、退出和修改密码时清除账户缓存。
- 左下角职位文字固定使用 `80% Labels/Tertiary + 20% Labels/Secondary`，比三级
  文字稍深但仍弱于 Secondary。职称只允许读取 `position`，不得把
  `roleNameList[0]` 当职位。
- 账户双箭头首帧必须是 `currentColor` 遮罩，不得先出现原始 `<img>` 或黑色方块。
- 图片头像统一走共享 `createAvatar()` / `updateAvatar()`：同 URL 复用当前图片，
  换图时旧图保持到新图 ready，没有旧图时显示中性圆形并隐藏字母，只有加载失败才
  回退字母。账户、账户菜单、资料编辑、Service Ticket、Notifications、System log
  与 Site details Owner 都不得自行实现另一套闪烁加载分支。

### Devices 分割线与排序

- Devices 行分割线固定为 2 个物理像素，使用每卡常驻 `2px border-top` 与两端
  `64px` 渐隐的 `mask-image`；不得恢复 `1px` 高背景层。首行隐藏、占位符交接和
  `220ms` opacity 过渡继续保留。DPR 1.5 下由 border 吸附为 2 个物理像素，用户已
  明确 1 个物理像素过细。
- 拖动松手后的 `220ms` 落位结束前，源卡继续绝对定位并保留 `.is-reordering` 和
  占位符；不得提前回流。拖动帧只写 `transform`，只在跨过卡片中线时读取布局；
  成功后保留当前顺序并同步缓存 / Overview，失败才回滚。

### Inverter settings 与 standalone 最终边界

- Inverter settings 的页面专属规则继续以
  [docs/INVERTER-SETTINGS.md](./docs/INVERTER-SETTINGS.md) 为唯一契约；本节只锁定
  2026-12-03 已确认且多次回归的最终状态。
- CT Self-check 保留 `Current Mode / Direction check`，删除旧
  `L1 / L2 / L3 / Last check` 表。其下按上下顺序显示最近成功和最近失败两张
  content-driven 结果卡，失败支持多个换行标签；历史每页 5 条、最多 50 条，
  `Status / Running / Derating` 列居中，其余列保持左对齐。真实 CT 历史和
  `CT_SCAN_ENABLE` 固件写入仍未接入。
- Battery 不显示重复的 `Battery Protocol`。并联开关必须读取 live
  `pcsVo.batParallelSwitch`，不能因列表 DTO 或旧详情缓存缺失而再次消失；
  Plant detail cache 当前版本为 v5。关闭并联后，Battery #1 / #2 各自提供
  `Battery Enabled`；关闭某一簇后只保留该使能行，另一簇与共享 SOC 不受影响，
  设置页和初始化向导共用该行为。
- `/settings`、`/setup/20kw`、`/setup/50kw` 必须强制使用 bundled stub 数据，
  并忽略同浏览器保存的 test 数据源与旧 workspace 状态，避免请求不存在的
  `p25` live 记录而空白。独立预览隐藏 WattDesk 外壳和侧栏；右上角共享关闭 X
  必须可见，并保留 hover / 按压 / 焦点反馈，但点击为 no-op，不关闭窗口、不触发
  unsaved 确认，也不跳回 Plants / Devices。底部主题按钮、浅色首开和标签页级主题
  记忆规则保持不变。

### 侧栏激活路由与折叠分组

- 当当前激活路由属于侧栏折叠分组时，首次恢复或刷新必须只展开该分组，确保激活
  tab 可见；`app-shell.js` 的 `revealRoute()` 与 workspace 的激活路由渲染共同负责。
- 该规则只修正“激活项属于折叠分组”的情况，不改变各分组的默认展开状态。Home 等
  不位于折叠分组的页面刷新后，Teams 仍按默认规则保持折叠。

### Your teams（2026-12-04 最终）

- 本节只依据当前可访问对话、worktree、运行代码和专项文档；不可访问的并行对话
  未纳入。页面唯一行为契约继续以
  [organisation/README.md](./design-preview/src/pages/organisation/README.md) 为准。
- `/organisation` 展示当前登录公司自身，不显示公司树；`/teams` 展示当前公司下级
  公司并排除根节点。两页都包含无容器公司 Hero、Mapbox、Team 与 Visitor 目录，
  不得恢复 Coming soon、明显卡片壳或线上旧表格外观。
- 默认 `/teams` 先显示占满 `800px` 内容列的公司列表，不自动选中、请求详情或渲染
  右侧内容。首次选择公司时列表移动到工作区左侧并变为
  `clamp(272px, 18vw, 320px)` 索引，右侧详情固定为 `800px` 内容列，并居中于索引
  后的剩余空间；`1359px` 以下改为上下布局。
- 点击公司同时选中并展开其直接下级。选中行使用左右完全半圆；索引和详情各自滚动，
  画板/索引延伸到工作区底部，末尾不留空带。索引越过搜索标题后使用 `24px` 顶部
  透明渐隐；详情滚动条固定在整页最右侧，不能在详情内容右缘。
- 首次布局切换要完成“整列列表左移收窄 + 详情出现”；后续换公司保留旧详情直到
  新数据返回，再复用 `animateSettingsPageTransition()` 的 `260ms` 透明度交叉淡变。
  新旧详情必须同层绝对覆盖，晚到旧响应、旧地图和旧滚动不得覆盖当前公司。
- 详情复用 `animateSettingsPageEnter()` 或同一共享 transition；滚动视口左右保留
  `24px` 阴影槽位。任何列表、搜索、字段或控件阴影不得被内容/索引边缘裁切。
- 公司 Hero 直接复用 `createMapboxStaticMap()`、深浅主题 bank、定位玻璃按钮和地址
  复制。Logo 独占上方一行，桌面顶/底留白 `100 / 80px`，Hero 与目录共用 `12px`
  横向内距，Company ID 到信息组 `40px`。公司信息为两列三行：
  `Plants / Parent`、`Users / Website`、`Created / Address`；Country 不单独显示。
  列距 `24px`、行距 `12px`，各值使用 16px 图标和 Secondary 单行文本。
- 公司编辑复用共享 640px 表单和 `.wd-dialog-actions`；名称必填且最多 128，地址
  必填且最多 300，Website 可选且必须为 HTTP(S)/带域名地址。Logo 使用 72px 圆角
  矩形、缩写回退和居中上传区，不显示冗余标签，Save 时通过 `PUT /company` 提交
  `avatar` 并保留经纬度。
- Team / Visitor 是无持久卡底、无表头、无行分隔线的连续目录；section 间用 `24px`
  留白，折叠箭头紧接标题，向下状态 `1px` 光学位置、右向净位置 `0`。折叠标题和
  行 hover 同宽、同内距、`10px` 圆角；浅色主题副标题和职称使用 Secondary。
- 人员行使用 32px、`.5px` 描边头像；姓名 14/510，正常大小写 Gender 称谓、完整
  姓名和 ADMIN 同线，职位在下方且空值隐藏。超长姓名单行省略，hover/focus 使用内容
  自适应 Glass 浮层并继承原姓名排版。状态列和创建时间列都不渲染。
- Team 联系方式使用 `52px` 内留白形成约 `60px` 姓名到邮箱起点间隔；邮箱固定
  `190px`、统一右移 `16px`，电话固定 `112px` 左对齐，列间距 `58px`，视觉间隔约
  `75px`。无电话时邮箱保持固定视口。邮箱与电话默认排版一致，但 hover/focus 只能
  高亮当前项。Visitor 的 Plant access 数量列 `64px` 且不换行；无电站显示 `--`，
  有电站时 hover/focus 直接打开无标题浮层，并能移入浮层继续浏览。
- Team / Visitor 稳定排序为 ADMIN、本人、Active、Disabled，同级保持接口顺序。
  Options 默认只有 18px 三点图标，整行 hover/focus 才挂载 36px Glass。本人菜单
  只有 Edit profile / Modify password；Modify password 复用账户中心弹窗。他人按
  权限提供 Edit account、Manage access、Reset password、Disable/Recover；成员删除
  继续隐藏。Manage access 复用电站 Owner 权限行，图标与文字同色。
- `Add_company_account` 且满足线上角色时显示成员新增按钮，提交 `POST /user`；
  `Add_visitor` 时显示访客新增按钮，通过
  `POST /v2/plant/available/list/{companyId}` 读取电站并提交
  `POST /visitor/save`。新增/编辑/重置/启停/删除访客分别使用测试仓库中
  `POST /visitor/update`、`POST /visitor/password/reset/{id}`、
  `PUT /visitor/status/update`、`POST /visitor/delete/{id}`。成功后的凭据弹窗必须
  显示 Account / Email / Default password / Login，并支持 Copy all。
- Visitor 表单 Gender / Name / Email 必填，称谓统一标签 `Gender`、可访问名称
  `Choose gender`；Plant access 使用 18px 圆形勾选，不显示原生 checkbox。列表
  视口固定 `210px`，Loading/空态/错误/Retry 都在内部覆盖，异步返回不得改变弹窗
  高度。Visitor 列表为空时保留 section 标题和数量副标题，不显示解释性空句。
- Edit profile 成功后，Account Center 返回的最新姓名、Gender、职位、手机和头像
  必须同步到 `/organisation`、`/teams` 已加载成员数据并立即原位重绘，不需要刷新。
- Team / Visitor 的创建时间不显示，但排序仍使用原始 timestamp。Company Hero 的
  Created 使用共享 `formatRelativeTime()` 输出 `Created N ... ago`，原文绝对时间
  放入 `<time title>`；不得页面私写月份/年份换算。
- 公司/成员/访客加载失败必须局部 Retry；一个接口失败不能清空已成功的 Hero、
  地图或另一个列表。公司索引搜索保留命中节点及祖先并高亮命中文本；方向键、
  Enter/Space、折叠状态和无障碍名称必须持续可用。
- 长列表禁用 `content-visibility` 高度估算和整页弹性 transform；Own company
  只能由外层页面滚动，内层详情不得截获滚轮。Options Glass 只在视口附近挂载。
  `/organisation` 的 Quick search 必须打开可聚焦全屏搜索并在 Escape 后完整卸载。
- `page → adapter → repository → client` 分层不得绕过；页面不得直接请求测试 API。
  默认只接测试环境，生产 API、正式权限和真实共享账户/访客写操作未授权。
- 专项至少运行 `npm run verify:organisation`、`npm run check`；共享动效变化再运行
  `npm run audit:motion`，发布构建变化使用 `npm run build:site:public`。

### Cell balance 任务中心

- Cell balance 继续参考线上任务中心的功能范围，但视觉以 WattDesk 共享页头、
  字体、语义色、玻璃按钮、Modal、滚动与双主题为准，不得复刻线上旧表格外观。
- 不得恢复顶部三项汇总条。Ongoing / Finished 不使用两套结构，两组的折叠标题、
  列模板、行交互和对齐线必须完全一致；唯一差异是末列显示 Actions 或 Ended 时间。
- 分组标题固定 `36px` 高和浅色圆角背景，左侧使用实心三角，右侧显示数量；点击
  标题折叠 / 展开，内容同时维护 `hidden / inert` 与 `aria-expanded / aria-controls`。
- 分组正文不使用表头或持久卡片底。任务行默认透明，只有 hover / 键盘 focus 才出现
  `10px` 圆角填充；点击整行或 Enter / Space 打开详情。列模板固定为
  `21% / 19% / 15% / 12% / 16% / 17%`，Ongoing 与 Finished 逐列同轴。
- BMS SN 必须完整显示；Plant 必须保留，单元格右侧留 `36px`。Actions 从末列左侧
  起排，Pause / Continue 与 End 使用相同 `80px` 宽度；状态胶囊高 `22px`，文字
  使用 `12 / 590`。
- 页面标题继续使用共享全宽页头和原 `24px` 内距；只有页头下方任务内容最大
  `1180px` 并水平居中。`≤1180px` 改为两列字段布局，BMS / Plant 跨整行，操作
  保持左对齐；不得删 Plant、缩小关键字号或恢复横向溢出。
- 首次加载骨架必须与真实列表共用 `cell-balance-group-content`，分组标题与骨架
  之间固定 `4px` 间距，不得把骨架直接贴在标题下方。
- 列表 `End` 与详情 `End task` 使用共享 `danger-solid` 红底白字，与 Logout 危险
  确认一致；不得恢复浅红描边的 `danger` 或页面私有红色样式。
- Cell balance 的创建入口位于 Battery 设备行，入口条件为 `Cell_balance_read` 且
  `isBalanceBtnDisplay === true`。按钮复用 Devices 的 `36px` 共享玻璃圆钮，不得
  照搬线上 28px 灰色按钮。
- 创建 Modal 使用共享 Modal、Adaptive cycles 字段、讨论卡、滚动和 Primary 按钮，
  支持多 BMS 簇切换、逐 Cell 选择、当前簇与 BMU 行全选 / 重置。提交要求
  `Cell_balance_set`；只为有选中 Cell 的簇发送
  `{bcuSn,nestedBalanceList,targetCount}`，空簇跳过，全部未选时禁止提交。
- Cell balance 创建 Modal 与 Module balance plan Modal 使用同一 `760 × 680px`
  尺寸。Balance cycles 复用 Module balance `Balance time` 的纵向
  `plants-device-field` 板式，`cycles` 单位内嵌且数字左对齐；簇级和 BMU 行的计数、
  `Select all`、`Reset` 使用同一固定三列网格右对齐，按钮为内容自适应灰色背景。
  摘要、簇 SN 和计数使用 Labels/Secondary，保证深浅主题可读。
- 共享弹窗外壳固定使用 `.wd-balance-dialog` / `.wd-balance-dialog-content`。Cell
  balance 与 Module balance 顶部均使用 `Create plan / Task history`；本体均
  `36px` 高、全宽等分、内层灰色选中
  胶囊，所有视图均保持 `680px` 高，不按内容缩短。hover / press 使用外层整体
  `1.018 / 1.055`、`360 / 160ms`，内部选项不得二次 transform，也不能用
  `wd-glass--no-scale` 取消反馈。
- Cell Device Task history 列表与空态底部只放居中 `Close`；详情保留
  `Create plan / Task history`
  切换、
  移除顶部返回，底部只放 `Back to tasks`。点击已选中的 `Task history` 返回列表。
  详情摘要与操作按钮左右内收 `18px`，下方 Cell progress / Cycle history 卡与分段
  控件等宽；摘要固定 `40px` 紧凑左排，面板下方保留约 `16px`。
- Cell Device Task history 和 Module Task history 使用 `36px` 折叠头和无表头透明行，
  行内列间距 `18px`。Created /
  Ended 合并为时间范围；状态文字使用 Labels/Secondary。Cycle history 用两行显示
  序号 / 状态和完整起止时间，状态胶囊使用 `Caption2/Emphasized`。Cell progress
  左右内距对称，rails 不得向右溢出。按钮阴影不得被行级绘制 containment 裁切。
- Task history 滚动条位于独立右侧 `18px` gutter，轨道上下各内缩 `8px`，不得进入
  底部操作栏；列表滚动后在切换控件下使用共享 `createScrollFeedback({topFade:24})`，
  回顶后移除。详情外层、Cell progress、Cycle history 使用同一 top fade。
- Module balance `Balance time` 必须与 Cell balance `Balance cycles` 使用同一
  `132 × 36px` 输入框，`hours / cycles` 都内嵌且数字左对齐。
- 配置读取使用 `GET /balance/task/multi/cell/info/{subSysId}`，创建使用
  `POST /balance/task/multi`。当前只允许 stub / mock 验证写操作，不得修改共享测试
  设备。
- `/cell-balance` 和创建弹窗都必须先校验权限并 fail-closed。任务操作、写后刷新和
  外部创建刷新通过 `createSerialQueue()` 串行执行；状态与创建接口只有 truthy 回包
  才算成功。Ongoing / Finished 独立加载，一个失败不得清空另一组。
- Cell / Module balance 创建弹窗的未保存保护跨页签生效，提交进行中禁止关闭。
  Module 历史 End 成功必须通知已打开的 Module balance 页面刷新。按钮忙碌文案统一
  使用共享 `setControlLabel()`。
- 明确禁止恢复：`Balance / Tasks` 文案、下划线页签、详情隐藏切换、按内容变化的
  `560 / 600px` 弹窗高度、Device Task 行的 `content-visibility` 裁切、详情内层
  左右 gutter、`wd-glass--no-scale`、分段的双层 transform，以及未跨页签生效的
  未保存保护。主任务中心长列表仍可按性能规则使用离屏优化。
- 当前网络不可达行为仍显示 `Balance tasks unavailable` 与 Retry。用户已明确说明
  先前出现 unavailable 是其网络问题；本次只修加载骨架，不因此新增 Cell balance
  本地样例回退，除非后续另行明确要求。

### Device track

- `/device-track` 使用 `pages/device-track/`、`services/adapters/device-track.js` 与
  `services/repositories/device-track.js`，读取
  `GET /plant/product/search/{sn}`，不得恢复 Coming soon 或复制线上 Vue 页面。
- 搜索同时匹配 product / logger SN，输入防抖 `300ms`；查询变化必须中止旧请求并用
  代际 token 丢弃迟到响应。初始页不自动搜索。
- 结果固定显示 subtype、可用的通信状态、Product SN、Logger SN、Model、Firmware、
  Hardware 与 Related plant。双 SN 点击复制；当前账号电站进入既有 plant-tab
  流程，外部或未关联电站只显示说明。
- 空查询不显示额外说明卡、标题下说明或搜索框下提示；搜索框使用共享默认
  `46px` 高度。搜索列可见宽度为 `600px`，外层滚动容器留到 `648px`，左右各
  约 `24px` 用于玻璃阴影。搜索区以 `clamp(176px,22vh,280px)` 的视口比例置于
  纵向中间偏上；窄屏使用 `clamp(96px,16vh,180px)`，结果从同一位置向下展开。
- 清除 X 必须清空输入、取消旧请求并收起结果。卡片通信状态复用
  `createConnectionGlyph(...,{animate:true})`；关联电站 hover 使用实线下划线，
  SN hover 保留虚线，卡片头部与字段行纵向间距使用 `14px`。
- 清除必须同时覆盖普通 click、只触发 pointerdown 而没有 click 的嵌入浏览器路径，
  以及键盘 Enter；清除在捕获阶段同步完成，不能依赖下一帧或事件冒泡。
- 搜索区第一次点击必须聚焦输入并显示光标；点击标题或空白同样有效。聚焦时清空
  placeholder，失焦且为空时恢复。权限加载期间保持输入框可聚焦，只延后请求。
- 页面首次进入或刷新时不得自动聚焦搜索框；空输入 placeholder 必须保持
  Labels/Secondary。只有主动点击后才清空 placeholder 并显示光标。
- 共享搜索框 hover / focus-within 时 placeholder 与搜索图标同步提升到主文字色，
  不得保留次级灰；浅色主题为黑色，深色主题为白色。
- `Find a device` 标题左内距固定 `23px`，对齐搜索框胶囊半径；不得通过移动整个
  搜索区或结果列实现。
- Device track 搜索框使用局部玻璃变量：hover `1.012/.003`、press `1.032/.006`，
  有效比例约 `1.015×1.009 / 1.038×1.026`；不得修改全站共享玻璃缩放 token。
- `Device_track` 沿用线上语义：权限完全未配置时允许，显式
  `isGranted:false` 才显示 Access restricted。加载、无结果、错误 Retry、深浅主题和
  窄屏都必须有真实状态。
- 权限检查失败显示 Retry，不得 fail-open；显式拒绝隐藏侧栏入口。关联电站按
  Overview → Devices → Site details 权限落点。已有结果刷新时显示搜索图标 loading；
  Unreported 使用独立中性信号动画；长字段单行省略。搜索使用 `searchbox` 语义并
  通过视觉隐藏 live region 播报 loading、结果数、空态和错误。
- 该页只读。生产 API、正式权限、设备绑定 / 替换 / 控制不得因测试搜索通过而宣称
  已接入。

### Module balance detail, creation and history

- `/module-balance` 详情不得显示标题下的 BMS 副标题；Mode、Balance time、Plant、
  Created、Ended、Operator 必须使用左右内收 `20px` 的单行六列系统式摘要，不能恢复额外状态行。Mode 复用列表胶囊。
- Plant 必须继承列表 DTO 的 `plantId / plantName`，详情缺少该字段时不得覆盖成
  `?`；Plant 默认使用主文字色，点击电站名进入对应电站标签。
- Ongoing 模块区使用 `Balancing n/total`，Finished 使用 `Balanced n/total`，并配
  线性进度条；不得让已完成任务继续使用进行时，也不使用无含义蓝点。每行状态图标与
  Balancing / Idle 文案固定左对齐，所有行同轴。Modules 卡填满剩余正文高度，
  底部只保留约 `22px` 后衔接操作栏。
- 加载骨架与真实任务列表复用同一 group-content 顶部间距，分组标题与骨架卡之间
  保留 `4px`，不得在加载态贴合。
- 详情摘要按固定 `20px` 间距左排列，Mode 胶囊按文字收紧，不把六项字段等分拉满；
  使用上下对称 `16px` 内距并整组垂直居中；摘要下不画分割线。无模块文案在 Modules
  卡剩余区域水平、垂直居中。
- Modules 卡头复用电压/状态列网格，并用 `Range` 按下方电压的真实可见字形左缘
  校准 `Balancing / Balanced n/total`；文字同色，进度条紧邻文字右侧 `8px`。
- 左侧文字位置固定不变；比例条为 `44px` 且右缘至少保留 `24px`。有数据时标题、
  隐藏基准和状态组必须固定同一 Grid 行；无数据时整组隐藏，不得显示 `0/0`。
- 首次 test 加载不可达时显示明确标注的本地样例并禁用写操作；已有数据后的失败
  保留旧内容，不能整页清空为 unavailable。
- Module balance 的列表 `End` 与详情 `End task` 统一使用共享 `danger-solid`，与 Logout
  危险确认按钮一致；不得恢复浅红描边样式。
- 降级提示提供 `Reconnect`；End 写入必须串行，任务与模块列表使用 `list / listitem`
  语义，长任务列表可启用 `content-visibility:auto`。
- Plants → Devices 的 Battery 卡在 `Module_balance_read` 与
  `canModuleBalance` 同时满足时显示共享 36px Module balance 操作。创建弹窗通过
  `GET /ops/autoBalancePlan/module/info/{sn}` 读取簇 / BMU，其中 `sn` 必须优先使用
  Battery `productSn`，不能使用显示用 serial；通过
  `POST /ops/autoBalancePlan/multi/manual` 按簇提交选择；默认 `1` 小时，每簇最多
  选择 2 个模块，第三个选择会淘汰该簇最早选择项。创建动作按钮固定为
  `Start balancing`，顶部页签仍为 `Create plan`；未选择模块、加载中、只读或
  提交中时按钮禁用，选中第一个模块后立即启用。
  创建成功后保留 Devices 标签，并按当前 Battery `productSn` 过滤打开 task center。
- 设备行操作从右到左固定为
  `Option → Upgrade → Settings → Module balance → Cell balance`；不适用入口不渲染。
- Module / Cell balance 权限返回时只更新自身按钮的透明、禁用和可见状态，不得重绘
  设备行。权限未知时按钮占位透明，允许后渐显，拒绝后移除，避免刷新时反复跳动。
- 创建弹窗的 Balance time 复用设置页纵向字段；模块选择说明默认隐藏。若校验文案
  出现必须单行显示，不受 `132px` 字段宽度影响。选中行灰底左右通开且选中前后保持
  固定行高，Cluster SN 紧邻 BMS 并加深，Voltage 表头与数值左缘对齐，滚动卡与
  操作栏分割线之间保留约 `10px` 白位。BMU 当前 `isBalance` 状态以蓝色图标显示；
  提交期间所有选择控件锁定。
- Battery Module balance 弹窗必须在同一 Modal 内保留 `Create plan / Task history`
  两个视图。顶部使用共享 `.wd-segmented-control--dialog-tabs`：本体 `36px` 高、
  全宽等分、上下 margin `10 / 14px`；Cell balance 与 Module balance 弹窗同为
  `760 × 680px`，不得各写一套位置或尺寸。
- Module balance 使用共享 `.wd-balance-dialog` 外壳；分段切换的 hover / press
  与 Cell balance 完全共用 `1.018 / 1.055`、`360 / 160ms`，只在控件外层缩放。
  Create plan、Task history、空态和详情始终为 `680px`。
- Task history 首次切换时按当前 Battery `productSn` 请求，可分为 Ongoing /
  Finished；直接复用任务中心分组头、Mode 胶囊、时间列、hover 与共享 End 样式。
  弹窗内隐藏 Plant 列，六列收为 Mode / BMS SN / Balance time / Created / Ended
  五列，侧边栏任务中心仍保留 Plant。
- 历史列表与空态底部使用共享操作栏并只显示 `Close`；详情保留分段切换，底部显示
  `Back to tasks` 和适用的 End task，不重复顶部返回。再次点击当前 `Task history`
  必须返回列表。详情摘要左右各内收 `18px`，Balanced modules 卡与内容区等宽；
  End 只对 `ACTIVE` 且具备 `Module_balance_set` 的任务显示，成功写后刷新列表与详情。
- Module balance 弹窗的创建列表、任务历史列表、任务详情都使用共享
  `createScrollFeedback({topFade:24})`；滚动轨道通过 `railGutter:4` 位于右侧
  外槽。创建历史/详情时必须保留已有内容直到新响应返回，不能用空 DOM 闪白。
- 已选择模块或修改 Balance time 后，Create plan / Task history 两个页签下关闭
  弹窗都显示 `Discard / Stay`；提交中禁止关闭。历史 End 成功后必须调用外部
  `onTasksChanged` 刷新已打开的 Module balance 页面。所有 End 写入使用共享
  `createSerialQueue()`，falsy 回包按失败处理。
- Automatic plan 缺少 Operator 时固定显示 `System`，Manual plan 缺值才显示
  `--`。任务页先校验页面 / 读取权限再请求数据，权限失败 fail-closed。Ongoing 列表
  每 `30s`、Active 详情每 `10s` 静默刷新；任务时间按 plant timezone 解析，失败显示
  `--`，不得用浏览器时区或 `plantName` 猜测。`stop / multi/manual` 只有 truthy 响应
  才算成功。

### 本地预览、验证与发布边界

- 默认工作模式仍是 local-only；只有用户明确说“发布 / 上线 / 推送”后才允许推送
  `master` 或更新 Cloudflare / 独立 Worker。发布完成后必须核对 GitHub check 与
  目标地址，不能把 `Build command completed` 当成部署成功。
- 本地固定 stub 预览使用 `http://127.0.0.1:4175`，由计划任务
  `WattDesk Preview Stub 4175` 管理；登录后自动启动，服务退出后每 2 秒重启。
  不得用一次性的后台进程替代常驻任务。
- `design-preview/tests/output/` 是可删除的生成截图 / 视频目录；`verify-*`、
  `run.cjs`、`runtime.cjs` 与 `fixtures/` 是回归资产，不得随输出清理。测试中断后
  释放前应检查并清理明确的残留 Playwright / Chrome / Node 子进程，避免端口和
  浏览器资源被占用。
- 历史恢复快照放 Source 外的 `Backups/`，不进入站点仓库。当前 `tests/run.cjs`
  注册 54 个 Playwright 套件；页面局部改动仍只跑 `npm run check`、相关专项和必要
  截图，只有用户明确要求完整回归时才运行 `npm test`。

## 结构与记录

- 当前运行代码按 `design-preview/src/foundations`、`components`、`layouts`、`pages` 分层，所有页面加载 `src/shared.css`；不复制一套新的基础。页面依赖组件，组件依赖基础，共享层不得反向依赖首页节点 ID。
- 项目总索引、唯一标准入口、记录职责、清理架构和交接流程见 [项目地图](./docs/PROJECT-MAP.md)；具体视觉参数仍以设计规范为准，不能把总索引当成第二套规范。
- 原始 Figma 来源在 `design-preview/design/figma/`，运行资产在 `home-assets/`，生成场景在 `src/pages/home/data/`。完整同步用 `npm run sync`。生成文件不手改；原稿写死的几何值可保留。
- Inverter settings 与初始化向导的完整有效契约只在 [docs/INVERTER-SETTINGS.md](./docs/INVERTER-SETTINGS.md) 维护；涉及 `/setup/20kw`、`/setup/50kw` 时还必须运行 `tests/verify-initialization.cjs`。其他文档只记录全局共享规则、用户明确要求、历史变更和防回归经验，不再复制页面参数。
- Inverter settings 与初始化向导的唯一对外独立预览域名是 `https://inverter.carlwang.cn/`，内部精确路径固定为 `/settings`、`/setup/20kw` 和 `/setup/50kw`。根 `/` 只能 `302` 到 `/settings`。`wattdesk-inverter-preview` Worker 只允许这三个精确页面路径、`/src/*`、`/home-assets/*` 与独立 `robots.txt`；其他 WattDesk 路径必须返回 404，禁止用 `/setup/*` 通配或全站 SPA 回退。不得重新公开 `wattdesk-preview` 长链接、`/inverter` 或 `www.carlwang.cn/inverter` 备用路由。独立预览必须复用主站同一设置与初始化模块，禁止复制页面。底部主题按钮固定 `createStandardButton()`，距视口底边 `32px`，每个新标签默认浅色，主题选择仅存当前标签页 `sessionStorage`；不得把它改成主站默认浅色。
- 新页面使用语义布局，参考 `templates/page.html`，不复制首页绝对坐标 scene。除 Home 外，新页面统一沿用 Plants 数据页外壳：页面根视图透明并占满右侧工作区，共享 40px 页头固定在正文上方且只承载面包屑与同一行页面动作；正文在页头下方独立滚动。需要横向浏览大量数据、表格或设备的页面继续铺满工作区；不需要占满全屏的设置、详情和资料页使用共享 `.wd-page-content`，内容列最大宽度为 `--wd-page-content-max`（当前 `1000px`）并水平居中，内部卡片和网格撑满该内容列。页面级内距仍使用 `--wd-page-inset`（当前基准 `24px`）；不要把内容列固定成不可响应的小卡片，也不在画布外重复阴影 gutter。URL、深链接与刷新规则见 [站点路由](./docs/ROUTING.md)；新页面必须同时登记规范路径、服务端回退和回归断言。测试 API 的已确认读写范围见 [接口接入计划](./docs/API-INTEGRATION-PLAN.md)；生产后端、正式权限和未登记能力仍未接入，不能虚构。
- 完成需求后同步当前状态；共享规则更新设计规范；用户明确纠正更新要求记录。对话不能成为唯一记录。清理资产先检查引用与来源，保留可恢复路径。
- 运行 stub 视觉、路由和固定样例回归时必须启动独立的 `WATTDESK_DATA_SOURCE=stub` 预览服务；`dev:test` 只用于测试 API 场景，不能用来判断 stub 标题、样例数据或视觉断言。读取过渡后的精确计算颜色前必须等待动画完成，异步共享控件先用可见性条件等待首帧。
- 每日或阶段性规则归档只依据当前可访问对话、当前工作树 diff、运行代码、专项测试和已落盘文档；不得推断或假装检查过其他并行对话。迁移前先搜索并合并冲突的旧规则，区分长期规则、已废弃中间态、一次性操作和待确认项；归档任务默认只改规则文档，不夹带功能或 UI 代码改动。已经由最终方案取代的具体旧数值、旧组件或旧交互应从规则正文删除；确需追溯的实现过程只保留在 `CHANGELOG.md`，不得继续在长期规范中并列陈列。
- 开始改动前阅读 [经验与防回归清单](./docs/LESSONS-LEARNED.md)；涉及顶部工作区标签时同时阅读 [顶栏标签规范](./docs/TOP-BAR-TABS.md)。
- 构建与发布配置见 [发布与部署](./docs/DEPLOYMENT.md)：默认工作模式是 **local-only**。完成修改、测试和构建后只保留在本地，不执行 `git push`，不触发 Cloudflare 重建；只有用户明确说“发布 / 上线 / 推送”时才可以更新远端和线上。线上由 Cloudflare 从 `master` 构建，构建产物不入库。

## 设计依据与优先顺序

- `2026-12-01` Cell 读数浮窗按选中模块数使用 `520 / 620 / 720px` 宽度。模块大卡取消全部边框、inset 边缘光影和全包围描边，只保留中性背景与圆角；顶部圆角 `12px`、底部圆角 `7px`。每行以两列均分，Cell 小矩形填满自身列宽，列间只保留约 `10px`，纵向 `row-gap:0`，不得恢复大块中缝或行间空白；每个小矩形保留 `1px` 底边。非均衡态只使用上方圆角，均衡态背景必须四角均为 `5px` 圆角。紧凑宽度下仍必须完整显示 `Cell #1…Cell #24`。Balance Function 浮窗宽度使用 `max-content` 并按内容收紧，`440px` 只是上限；body 最大高度 `285px` 并在内部滚动。浮窗底部贴近当前 hover 状态矩形顶部上方约 `8px`，并通过提高状态轨层级绘制在 System / Cell / Cells 按钮之上。浮窗首次出现时必须先 `visibility:hidden` 完成尺寸和最终坐标测量，再切为 visible；CSS 不得保留会先绘制在上方的默认 `bottom`。以上为当前明确覆盖值。
- `2026-12-01` System / Cluster 菜单的选中标记必须使用共享 `selection/check-circle.svg` 圆形对勾，不得继续使用普通 `tickle.svg` 勾线。圆形图标只作为单一 CSS mask，不叠加圆角、边框或内阴影。
- `2026-12-01` System / Cluster 菜单只在 Battery 条件 `clusters.length > 1` 时显示，对齐线上 `ChartsHeaderNew.vue`。0 或 1 个簇时隐藏 caret 和菜单，普通 Battery 保持未过滤的 System，`bcuSn` 为空；不得显示只有一个簇的二级选项。Cell chart 的簇切换继续只存在于 Cell 数据菜单，并且同样仅在有多个簇时显示。
- `2026-12-01` Energy trend 固定读数的关闭按钮是 `20×20px` 共享圆形玻璃控件，内部 `tab-close.svg` X 图形盒为 `10px`；不再使用 Quaternary 实底。图表 `pointerdown` 必须跳过 `.plant-overview-trend-readout` 内部交互，否则拖动捕获会把关闭点击重新解析成固定读数。
- `2026-12-01` System / Cluster 菜单的 `registerPanel()` 只传 `align:"start"`、`radius:30` 和宽度，不得传 `offsetX:0`。共享层把任何有限 `offsetX` 视为显式覆盖，会关闭 `_autoOutside`；当面板宽于触发按钮时，应让共享层自动把左缘再向左移动一个实际圆角半径。
- `2026-12-01` Balance Function 表格不再显示 `CELL / FROM / TO` 表头。每行只显示 Cell 名称和合并后的时间范围：开始时间使用完整日期 `YYYY/MM/DD HH:mm`；结束时间与开始同一天时只显示 `HH:mm`，跨天时显示完整日期时间；中间使用 `–`，无结束时显示 `--`。该规则必须与 Fault & warning 的事件时间一致。
- 用户当前明确要求优先；同一事项按最新反馈执行，并同步规范。
- 图标交付默认使用实心面状。除非用户明确要求线性图标，新做或返工的功能性图标必须使用填充轮廓表达主体，内部细节用负形挖空，不能再用仅描边的线性图标；这条规则优先于从旧稿或旧组件继承的图标风格。圆形选中对勾必须使用单一 `fill-rule="evenodd"` 路径；作为 CSS mask 时不得再叠加元素圆角、边框或内阴影。小尺寸步骤完成标记若要避免 mask 亚像素发糊，可内联同一路径并使用 `currentColor` / `geometricPrecision`，但不能重画近似图形。
- Plants Overview 页头收藏按钮紧跟电站标题，视觉间距约 `4px`，图标与标题垂直居中；收藏不挂玻璃材质，避免出现玻璃底缘。外层按钮命中区和布局盒保持不动，只让内部图标以自身中心放大：hover / focus `1.28`，按下 `1.38`，时长与缓动复用共享 motion token，禁止横向位移。
- 共享 `.wd-scope-button` 的页签和 Ticket 范围为同构控件：hover / focus `1.045`，按压 `1.09`，使用共享 motion token。Plants 的禁用页签也保留这一 hover 视觉，但不执行跳转。
- Plants 详情的范围页签使用横向滚动容器，但滚动容器必须为 hover 放大与 focus 描边预留上下各 `8px`：列表总高取 `calc(100% + 16px)`，`padding:8px`，并用 `top:-8px`、左右 `margin:0 -8px` 抵消，使页签位置和横向滚动起点不变，同时避免 `overflow-y:hidden` 裁切上下描边。
- `Energy trend` 使用 `pages/plants/energy-trend.js` 和真实测试时序，不保留假分段或隐藏折线。可见标题和标题旁参数行已删除；左侧动作组固定为系统切换（存在时）→ `Cells / Metrics`，右侧为时间导航、日期、Reset、导出和全屏，全部复用共享控件。当前交互、指标来源、完整读数、标签、Fault、换机、全屏、导出、错误边界，以及 2026-12-01 的 Cell / Cluster / Balance / 性能规则，只以 [Energy trend 功能契约](./docs/ENERGY-TREND.md) 和下方同日最终规则为准；旧“Metrics 永远最左、系统 Select 在指标之后”的描述不得恢复。
- `2026-11-30` `Metrics` 最终布局按线上截图恢复：桌面最多四列、卡片等高；直接指标整行，PV / Genset / Grid(Meter) / Backup Load / Inverter AC 的相数据保留原始 label 宽度和等宽子项，Battery / Grid Load / Grid-Tied Inverter 的无标题子组也保留并排关系。组顺序固定为 PV、Genset、Grid(Meter)、Backup Load、Status、Battery、Inverter AC、Grid Load、Grid-Tied Inverter。指标行使用线上 alias / name，不显示行首色点或单位；选中态必须复用页面页签的 `.wd-scope-button.is-selected` 视觉：`--wd-fill-primary` 底、`--wd-label-primary` 文字和 `1px` `--wd-label-quaternary` 内描边，不再使用旧的 `#606060` 深灰底白字。`Clear / Select all` 都使用共享中性玻璃。菜单隐藏原生滚动条，只保留一个共享滚动轨道。新增标签按钮为 `28×28px`，与标签同高。指标元数据与原始颜色以 `pages/plants/trend-field-meta.js` 为准；Genset、单 / 双电池、PV list 和六 CT Grid-Tied Inverter 必须先按 `tsdType / pvList / meterCtChannelMode` 过滤，单电池标题固定 `Battery`，双电池才使用 `Battery #1 / Battery #2`。
- `2026-11-30` Metrics 宽度上限为 `1150px`，浮窗使用共享 `offsetX:-30` 从触发点左移一个圆角距离并落在工作区内，不贴视口左缘。组头图标、组标题、子组标签统一 `Labels/Secondary`；子组标签 `11px / 590`，选项 `13px / 510`，所有文字必须完整显示。`Clear / Select all` 左侧与首张卡片内容左缘对齐；卡片本身无描边、底色使用 `5.5%` 中性墨。接口 `groupName` 优先决定指标所在卡片；`Inverter Frequency` 属于 Backup Load，`Grid Frequency` 属于 Inverter AC，单电池 `bat2PowerTotal` 命名为 Battery Total Power 并排首行。`dgLight=0` 时隐藏 Genset。
- `2026-11-30` Energy trend 的加载和错误态必须可见：初次加载超过 `700ms` 显示 `Loading Energy trend` 文案；Fault / 换机辅助请求最多等待 `1200ms`，超时后先提交主时序，晚到数据只更新绝对叠加层。主时序失败必须在绘图区内显示错误文案和共享 `Retry`，错误面板必须真实挂载；禁止只设置 `data-trend-state="error"` 后留下空白。
- `2026-12-01` Tag Add / Edit 弹窗宽度统一使用共享窄版 `640px`；视口较窄时以 `calc(100vw - 40px)` 收边。弹窗不显示说明副标题；Add / Edit 标题图标分别使用加号和编辑铅笔，继续使用共享标准 `40px` 标题图标底托与中性色，但 Tag 专用 glyph 收为 `18px`，不能直接使用普通 Modal 的 `22px`。Tag name 使用外置标签和 `36px` Adaptive 字段，打开时不自动聚焦。选择卡片必须复用 Metrics 菜单的无描边卡片、组图标、字号和条件过滤；指标选中态统一复用页面页签的 `--wd-fill-primary / --wd-label-primary / --wd-label-quaternary` 组合。内容区左右 `22px`、底部无额外留白，滚动轨道用共享 `railGutter:4` 定位到正文右槽。选择区按真实卡片行高最多显示两整行，不能默认露出半卡；第三行起滚动查看并使用共享上下回弹。弹窗内卡片按自身内容高度贴合，不因同一行存在更高卡而拉伸出一整块空白底面；Metrics 菜单仍保持同排等高。Edit 的 Delete 放在标题栏右侧关闭按钮前，底部只保留居中的 Cancel / Save。
- `2026-11-30` Energy trend 的读数浮窗不随指针 Y 上下移动；按 Metrics 卡片分组，组序沿用 PV / Genset / Grid(Meter) / Backup Load / Status / Battery / Inverter AC / Grid Load / Grid-Tied Inverter，组内沿用既定字段顺序。列数按数据量自适应：少量数据 1–2 列，中等 3 列，全选等密集数据最多 4 列；同组可在列尾续排并在下一列重复组头，不能留下参差空白，也不再显示 `+N more selected`。浮窗优先放在图表上方、横向限制在绘图区内，避免左侧裁切并保证十字线可见；高度上限为视口可用高度，必要时作为整体向上避让。时间格式为 `YYYY/MM/DD HH:mm:ss`；名称使用线上完整 `name`、共享 `--plant-overview-ink-secondary` 灰阶、`12px / 510`，必须单行显示，禁止纯黑/纯白、换行和 ellipsis。深色模式主折线保留线上字段语义色，显示色必须使用 `oklch(from 原色 max(l, 0.64) c h)` 和 `.82` 透明度，对每个语义色单独保证最低亮度；不能统一混白、整体提亮或降低为灰色。浅色模式继续直接使用原色和 `.72` 透明度。交点、图例和浮窗色点仍使用完整原色。竖线 `1px` 主文字色实线，离开图表立即隐藏；色点 8px、无阴影、1px 细描边。非等比 SVG 的交点必须补偿 `rx / ry`，屏幕几何保持正圆。范围条 4/8px 高度与圆角使用共享 360ms ease-in-out；标签整颗胶囊可点；日期日历底部保留 10px 净距。
- `2026-12-01` Energy trend 全屏拆分图采用数量自适应网格：1 张占满整行，2 张等宽均分，更多卡片固定两列，奇数最后一张跨整行；行高在可用高度内等分，卡片默认等高并撑满拆分区域到底部，不能留下右侧或底部大块空白。全屏读数浮窗在绘图区或拆分卡内垂直居中，横向按曲线走向选择十字线左侧或右侧并紧邻数据点；主图和多指标拆分卡保持约 `10–12px` 安全间距，单指标拆分卡当前 `6px`。浮窗不能跑到底部、图表外缘或覆盖竖线。浮窗必须保持共享 Glass Surface 材质，更新内容时只能替换内部 `.plant-trend-split-readout-body`，不能重写浮窗宿主；宿主使用匹配特异性的 `isolation:auto`。拆分卡片 hover / focus-within 不得改变边框颜色或出现黑边。主图与拆分图数据折线统一使用 `1.6px` 非缩放描边。
- `2026-12-01` Energy trend 的 Battery / Heater 设备不沿用 Inverter 的 Metrics 分组卡：Battery（`deviceType=bms`）与 Heater（`deviceType=heater`）的 Metrics 菜单必须是约 `340px` 的窄浮窗，只渲染一个无组头、无组图标、无分图入口的单列纵向列表；行顺序严格按 `/seq/chart/config/legend/list` 返回顺序。已知指标使用 `trend-field-meta.js` 中线上硬编码的完整名称、单位和语义色，例如 `SOC(%)`、`Max. Cell(V)(ID)`、`Power(W)`、`Heating Power(W)`；未知字段才回退接口 `legendName`。Battery 极值读数必须保留并显示 `deviceNumbers`。这两类设备的折线读数也只使用同一单列无分组列表，并保持与 Metrics 相同顺序。Inverter 及分组小图继续沿用组卡规则。首屏必须按 `defaultShow` / `defaultFieldIds` 过滤接口返回序列后再渲染，不能让菜单勾选为默认子集而首帧折线仍显示全部字段。
- `2026-12-01` Battery / Heater 的 Metrics 菜单与折线读数宽度分开管理：菜单保持约 `340px`；读数浮窗使用 `max-content`，最小约 `220px`、最大约 `280px`，不能继续固定 `340px` 而在标签和值之间留下大块空白。所有指标名必须完整可读。
- `2026-12-01` Battery 的扁平 Metrics 在保持接口顺序的前提下使用混合行布局：`SOC`、`Voltage difference`、`SOH`、`Power`、`Fault & Warnings` 等重要或独立指标占整行；相邻且语义成对的 `CCL / DCL`、`Max. Cell / Min. Cell`、`Current / Voltage`、`Max. Temp. / Min. Temp.`、`Total Charged / Total Discharged` 使用等宽两列。只有相邻同类字段可以配对，不得为了凑双列打乱接口顺序；配对行文字必须完整可读。Heater 继续全部单行，Inverter 继续使用原分组卡。
- `2026-12-01` Battery 的 `dataType=2` 条件必须作为独立 Cell chart 系统进入系统选择，不能继续从 Battery 条件中过滤掉。Cell chart 默认读取首个模块，调用 `POST /tsd/bat/cell`，请求体为 `{startTime, endTime, bmuSns}`，最多同时显示 3 个模块；新增第四个模块时按点击先后淘汰最早点击项，只保留最后点击的三个。数据类别和模块选择框复用同一 `.plant-trend-metric-row` 样式，模块区固定三列。最终类别与顺序见下一节；默认显示 Cell voltage + Cluster SOC。Cell 读数显示顶部时间、Cluster SOC 摘要和当前模块卡，每卡包含模块电压、可选均衡状态和两列 24 节电芯，不另列 balancing cells。均衡 Cell 只在原行使用柔和红色底高亮。Cell 模式隐藏普通 Battery 标签，不加载日志 / 换机辅助层；空模块和取消全部类别使用 Reset 恢复默认模块与类别。
- `2026-12-01` Cell chart 数据类别最终顺序为 `Module voltage / Cell voltage / Balance status / Cluster SOC / Module balance`。`Balance status` 通过 `POST /tsd/bat/cell/balance` 读取，body 为 `{startTime,endTime,bmuSns}`；选中后在主图上方显示独立 `64px` 状态轨。状态轨不显示左侧标题，只用一个个水平线段表示连续“均衡中”的区间，不能把 0/1 状态连接成折线；每个模块占一条 lane。Balance 状态浮窗标题固定 `Balance Function`，不显示 `CELL / FROM / TO` 表头；每行左侧为 Cell 名，右侧为 `metadata.startTime / endTime` 合并后的单一范围，同日结束只显示 `HH:mm`，跨日显示完整日期时间，无结束时间显示 `--`。关闭类别后状态轨隐藏并恢复主图行号。多簇 Battery 的系统视图不再额外放 Cluster Select：左侧 `System / Cell` 分段控件默认选中真正未过滤的 `System`，不得自动落到第一个簇；System 文字右侧显示小三角，点击后使用共享 `.wd-menu-list / .wd-menu-row` 菜单依次列出 `System / Cluster #1 / Cluster #2...`，不得把行直接挂在 `.wd-menu` 下造成大段空白。选择簇后分段按钮显示该簇名并让普通时序与 Battery 导出携带当前 `bcuSn`；重新选择 System 时清空 `bcuSn` 并恢复 System 文案。Cell 模式在当前 Cell 菜单选择簇，并把同一簇用于 Cell 与 Cell balance 请求。Cell 导出必须发送 `downloadType:"BATTERY_MODULE"` 与当前 `bmuSns`，不能使用普通 `BATTERY` payload。Cell + Realtime 必须在图表右上显示最新模块电压、模块均衡状态和全部电芯值，并随 4 秒轮询原位更新。这里暂缓的仅是 Energy trend 内嵌 Cell 图表的权限接入；独立的 Cell balance / Module balance 任务中心按各自 `*_read / *_set` 执行。
- `2026-12-01` Energy trend 的交互、配色与失败态最终规则：删除当前标签后恢复应用前指标并重新查询；打开 Metrics 未修改指标就关闭时不得重新请求，新的周期 / 系统 / Retry 请求取消尚未执行的旧指标查询；超过 `24` 条线只播放一次 line-group 揭示，不能逐线启动大量裁剪动画；按站点时区缓存时间格式化器。主图与拆分图统一 `1.6px` 描边；浅色线保持 `.72`，深色语义色使用最低亮度 `0.64` 的 oklch 显示色与 `.82` 透明度。刷新失败必须清除旧 SVG、读数 Glass Surface、Fault / 换机层、Cell 快照和拆分卡，隐藏旧 Balance 轨并禁用导出。`deviceNumbers` 与 Battery / Heater 完整名称、单位和语义色继续按 [Energy trend 功能契约](./docs/ENERGY-TREND.md) 执行。
- `2026-12-02` Energy trend 读数指标名以当前前端实现为准，统一使用共享 `--plant-overview-ink-secondary` 次级灰 `12px / 510`；不得继承各条折线的语义色。
- `2026-12-01` Energy trend 的系统控件放在左侧动作组最前方，后面才是 `System / Cell` 或 `Cells / Metrics` 指标按钮；右侧单独保留时间导航、日期、导出和全屏。系统条件恰好为两个且包含普通 System 与 Cell 时，必须使用共享 `createSegmentedControl()` 显示 `System / Cell`；超过两个条件才使用共享 `createSelectControl()` 下拉。两条路径的按钮和浮窗只能复用共享组件，宽度按标签内容自适应并受工作区宽度约束。切换系统时必须保留同一 Segmented Control DOM，`Metrics` / `Cells` 文案变化使用共享 `280ms` 内容生长与淡变过渡，不能瞬切或重建控件造成闪烁。
- `2026-12-01` Energy trend 图表必须显式占用主绘图网格行，不能依赖自动排布。Cell 模式隐藏 Tags 时，图表仍要占据 `1fr` 主行；无数据 / 错误 / 加载态必须在该行内上下居中。空态统一使用 `.plant-overview` 上的 `--plant-overview-state-padding`（当前 `24px`）和 `--plant-overview-state-offset-y`（当前 `20px`）控制内容安全区和图表整体中心补偿；拆分图空态使用同一 padding 但垂直偏移为 `0`。Operations 小卡继续使用各自的标题 / 空态间距，不套用图表居中参数。禁止各图表另写固定 padding 或依靠上一行 auto 高度居中。
- Plants Overview 的 live 设备轨必须按实际产品实例生成，一台 Inverter、每条 Battery、每台 Heater 各占一个按钮，不能把同类 Battery 聚合成一个 `iStorage-G3` 类目。每个按钮同时携带设备类型与唯一 `subSysId`，选中后 URL 写入 `device=<type>&subsystem=<subSysId>`；刷新、面包屑和 Operations 子页返回都必须恢复同一产品。Energy trend 的条件列表必须再按当前产品 `subSysId` 收窄，因此单个 Battery 只显示自己的 `System / Cell` 切换，不能把其他 Battery 混入下拉。产品切换同步更新统计摘要、趋势和深链接；Devices 页继续平铺同一批实际产品。
- Devices 与 Overview 必须共同遵循电站级产品排序，不得在详情中再次按 Inverter / Battery / Heater 类型归组。Devices 的产品图左侧在卡片 hover / focus-within 时显示实心拖动手柄，手柄垂直中心对齐产品图中心；拖动提交完整顺序 `PUT /plant/subSys/sort`，payload 为全部 `{subSysId, sorted}` 且 `sorted` 从 `0` 连续递增。成功后必须保留当前已挂载的 DOM 顺序，并把新顺序同步到详情缓存与 Overview；禁止再通过整页 `renderDetail` 或立即读取可能滞后的 `/plant/subSys/list/flat` 把顺序短暂回滚，失败才恢复原顺序。指针 / 触屏拖动和键盘 `Alt + ↑ / ↓` 都必须提供等价重排；拖动源卡必须留在列表内使用 `position:absolute` 和 GPU transform 跟随指针，不能在经过变换的祖先中使用 `fixed`，否则会重复计算坐标并向右下跳动。跨过目标中线时邻居卡片用共享 `280ms` FLIP 位移和 `.72 → 1` 柔和淡入过渡，源卡松手后仅在纵向平滑吸附到最终槽位，禁止横向位移和逐帧重排完整 DOM。拖动卡片与占位符必须使用不透明面板背景，不能透出重叠卡片内容。不允许多写一套仅本地生效的 live 顺序。自动化不得修改共享测试电站真实排序，浏览器写请求必须使用 route mock。
- `2026-12-01` Energy trend 标签在选中、取消、改名和编辑入口显隐导致的宽度动画期间必须始终保持单行。玻璃宿主会被共享 `.wd-glass { overflow:visible!important }` 控制，不能通过在标签胶囊宿主上设置 `overflow:hidden` 解决；文字按钮必须 `white-space:nowrap`、可横向收缩并使用自身 `overflow:hidden` / `text-overflow:clip`，保证快速连续切换时文字不会折成两行或压到设置图标。
- Energy trend 标签切换必须原位更新现有 DOM：选中类、`aria-pressed` 和编辑按钮只在当前节点增删，禁止重建整排标签、卸载重挂玻璃材质或替换新增按钮。标签宿主必须带 `wd-glass--no-scale`，不能叠加共享玻璃的 hover `1.025` / press `1.065` 缩放，否则会和宽度动画形成“变长再收缩”。只有实际宽度变化允许使用共享 280ms 宽度动画；重新拉取趋势数据不得再次 `renderTags()` 覆盖已更新的标签。
- Energy trend 底部时间范围条必须复用 Inverter settings SOC 双端范围条的细节：`24px` 透明命中区，默认 `4px`、轨道 hover 或手柄 focus-visible 时 `8px`；`16px` 共享玻璃手柄无内部小点并同步 spring 放大；点击移动最近端点、连续拖动、松手提交，方向键逐点、Page/Shift 粗调、Home/End 到边界；hover / focus / 拖动显示跟随的 Glass 时间浮窗。手柄 focus-visible 只保留玻璃态与轨道 / 浮窗反馈，不得绘制黑色外圈 outline。选中区间和手柄载体一律使用中性灰，不得复用 SOC 的蓝色填充。
- Energy trend 的 Fault 叠加只渲染真实事件区间条，轨道背景透明、无标题、无空态文案；没有可见事件时整个 Fault 行折叠，不保留灰色底板或空占位。时间区间重叠的多个报错必须分配到不同泳道并向下展开多行，不重叠事件复用空余泳道；Fault 区域高度固定为 `28px`，泳道增加时只把事件条变细并继续为每行绘制轻量虚线引导，不能撑高轨道；仍保持绝对叠加，不改变图表、缩放条、标签或 Statistics 布局。Fault / 换机事件浮窗挂在 portal 中，左侧字段名与右侧值统一使用主文字色；浮窗使用 `placement:"above"` 放在线图上方。事件浮窗打开时必须清除折线读数、十字线和固定状态，且悬停事件条期间图表读数不得因 pointermove 再次出现。
- Energy trend 的周期标签按范围结构显示：完整单日显示 `Today` / `Yesterday` / `Nov 29`，不把同一天写成起止两天；完整月显示 `Nov 2026`，完整年显示 `2026`。Previous / Next 必须按日、月、年单位移动，跨 DST、月长与闰年时用日历运算，不能按毫秒时长平移。时间轴首尾必须直接取查询区间起止时间，不能取最近采样点；日内视图显示 `HH:mm:ss`，多日视图的首尾标签也必须显示秒并准确落在 `00:00:00` / `23:59:59` 等真实边界。设备换机标记图标放在绘图区垂直中心，竖线保持贯穿绘图区。
- Energy trend 的光学尺寸最终值：下载 / 导出 icon `20px`，全屏 icon `13px`，不得恢复两者同为 `16px`；绘图区下移 `7px`，使图表框上 / 下留白约 `7 / 8px`；缩放条下移 `8px`，时间标签位于 `top:14px`，缩放条到时间约 `5px`。标签行保留 `4px` 下外边距，标签胶囊间距为 `8px`。Fault 使用不参与布局的叠加层，显示与隐藏不得移动图表、缩放条、标签或 Statistics。
- Energy trend 未选中标签和新增按钮的文字使用共享 `--wd-label-secondary`，必须与当前未选中的 `Overview / Devices / Site details` 页签文字完全一致，不能继续使用 72% 主墨页面灰。hover / focus 仍提升为主文字色，选中标签继续使用灰实底白字。
- `2026-12-01` Energy trend 退出全屏必须先捕获当前全屏视觉快照，再立即把真实 section 恢复进原 grid 占位；快照只做原地 opacity 交叉淡出，`120–160ms` 后移除，不得再缩小、位移、做逐帧 blur 或非等比压缩。真实 section 已在快照下方就位，因此淡出过程不得露出白屏。快照必须 `inert`、`aria-hidden`、无指针事件；焦点在快照移除后恢复，减少动态效果模式直接切换。进入全屏的既有轻放大 / `7px` 模糊保持不变。导出 busy 时下载图标与转圈统一使用 `Accents/Blue` 且 opacity `1`，覆盖 disabled 的 Quaternary 灰。
- Energy trend 多序列曲线必须使用共享缩放布局，不允许每条线独立拉满图表：先按单位分组（Power / Voltage / Current / Temperature / Percent / Energy / Frequency 等）共享同一 min/span；检测近似重合后按组内序号分配对称竖向 lane，并根据数量自适应压缩振幅。组内 1–2、3–6、7–12、13+ 条曲线分别控制 lane span；24 节电芯必须各有不同 center，但振幅保持克制。折线使用平滑 cubic 段，null 处断开。Inverter、Battery、Heater 与 Cell 全部复用同一布局函数；readout 和拆分图使用同一套 y 映射，但浮窗仍显示原始值。
- 已挂共享玻璃材质的按钮切换图标时，只能替换 `.plant-overview-trend-action-icon` 等 glyph 节点；不得使用 `textContent`、`innerHTML` 或 `replaceChildren()` 清空宿主，否则会删除 `.wd-glass-material` 并导致玻璃底消失。
- 通用分段切换统一使用 `components/segmented-control.js` / `.css` 的 `createSegmentedControl({items,value,label,className,glass,radius,onChange})`；组件负责轨道尺寸、`max-width:100%`、移动胶囊、键盘方向键、ResizeObserver、快速连续点击的动画续接与 `destroy()`。连续点击时必须在取消旧动画前读取胶囊当前可见位置，把该中间位置写回后作为下一段动画起点；ResizeObserver 在动画进行中也不得强制跳到语义终点。`className` / `radius` 只保留既有兼容入口，页面不得借其传专属尺寸或几何覆盖。默认几何由组件级 CSS 变量提供：高度 `36px`、外框内缩 `4px`、选项左右内距 `18px`、选项圆角 `16px`，标签使用 flex 几何居中，偏移固定为 `0px`，不得恢复旧的 `translateY(-0.5px)`。选中胶囊使用独立 `--wd-segmented-control-indicator-fill`：浅色保持共享 `20%` 主填充，深色必须提升为 `rgba(120,120,128,.56)`，确保选中底与轨道清楚分离；不得回到原先 `36%` 的弱对比，也不得靠描边制造选中态。胶囊复用共享 switch 的 `600ms` soft-spring 与缓动；页面切换后若需重绘，必须保留并重新挂回同一分段控件 DOM，依赖内容立即更新，不得延迟内容或替换正在运动的指示层。页面只提供选项、无障碍名称、现有 glass 和业务回调。
- 二值设置统一使用 `createToggleSwitch()`。滑块从当前渲染位置出发，以 `600ms` soft-spring 做可中断多段位移；轨道 `background-color` 由可中断 WAAPI 从当前计算颜色过渡到目标颜色，时长 `480ms`，不得只依赖 `color-mix()` 的 CSS property transition，因为浏览器会离散切换。轮廓与阴影跟随滑块节奏。快速连点必须从当前滑块位置和当前轨道中间色反向。消费页面重绘时保留同一 switch DOM；同值 `setValue(...,{notify:false})` 必须无副作用，不能取消正在运行的滑块或轨道动画。语义值、dirty 状态和依赖内容立即更新，不得延迟业务内容等待动画结束。
- 需要真实背景模糊的 Glass Surface 如果自身带 `.wd-glass`，必须用与宿主规则匹配的特异性覆盖 `isolation:auto`；共享材质的默认 `isolation:isolate` 会让 `backdrop-filter` 只有计算值而没有实际采样。不得对 `backdrop-filter` 本身做入场过渡：材质和模糊先立即到位，内容可延后出现，退场反向处理；hover tooltip 由目标 hover / leave 控制，不靠点击持久化，且绝对覆盖、不占布局高度。信息型 hover / focus tooltip 统一使用共享 `bindHoverPanel()`，采用 `align:"center"`，面板中心与触发图标中心误差不超过 `1px`；页面不得自行向右偏移。
- 浮窗水平定位统一由共享 `registerPanel()` 执行，不允许页面重复写圆角偏移。普通 `start / end` 菜单先按触发按钮对应边缘对齐；当面板实际宽度大于触发按钮时，共享层自动读取面板实际圆角，并向对应外侧偏移该半径。只有显式 `offsetX`、`alignRight`、`alignAnchor` 或既有特殊定位的面板才保留覆盖值。历史、日期、通知、设备更多、账户等宽浮窗因此不需要逐页传 `offsetX` 或 `menuEndAlign`。`align:"center"` 只用于信息 tooltip 或单点锚定，不用于列表菜单。短选项且内容不会溢出的表单 Select 使用 `matchTriggerWidth:true` 与触发框同宽；长名称、分组或帮助说明使用内容宽度并靠共享视口 `12px` 边距夹取。所有水平方案都必须在局部滚动、窗口 resize 后重新定位，并以布局尺寸而非 hover 缩放尺寸计算。
- 自定义 Glass Surface 浮层即使不复用 `mountMenu()`，也必须把实际内容根节点赋给 `panel._wdFade`。退场时内容、`.wd-glass-fill` 与 `.wd-glass-optics` 必须在同一时间轴淡出；不得只让玻璃先消失而正文继续停留在清晰页面之上。
- 设置式弹窗底部统一使用共享 `.wd-dialog-actions`，Inverter settings、初始化向导与 Devices 弹窗只保留业务按钮和必要定位。操作区居中、按钮间距 `8px`、主按钮最小宽 `100px`，长文案按内容扩展；窄屏两个按钮等分可用宽度。Primary / `danger-solid` 在可用态使用共享实底玻璃与白字，浅色使用 `4px / 10px / .18` 的抬升投影与 `.08` contact shadow，不能用贴底的小阴影；disabled 透明度为 `.48`，且 hover / focus 不得提亮、缩放或显示玻璃状态。页面不得再写局部按钮材质、宽度、阴影或 disabled 覆盖。
- 当前首页设计来源是同一 Figma 文件 `7hGGOqflIMGWTYQMm9tce0` 中的深色 **Home-主画板**（`14434:3261`）和浅色 **Home-主画板 - 浅色模式**（`14704:3871`）。修改前核对对应主题画板、组件状态与分层，不使用同名旧稿代替。
- 当前首页入口：`/home?glass=figma`；`/`、`/home.html` 会规范到 `/home`。Plants 为 `/plants`，电站详情为 `/plants/:id`，Devices 为 `/plants/:id/devices`，Inverter settings 为 `/plants/:id/devices/inverter-settings`，可见的 Site details 为 `/plants/:id/site-v2`，旧 `/plants/:id/site` 只保留为隐藏兼容路由，Operations 子页为 `/plants/:id/faults|logs|tickets`，以上详情路径均保留可选 `device`。完整 URL 表见 [站点路由](./docs/ROUTING.md)。历史 glass / linear / workspace 原型已在整理时移除，恢复快照在 Source 外的 Backups；业务规划在 `docs/history/`，不能用其旧视觉值覆盖当前规范。
- 测试会话必须跨代码修改后的普通刷新和同一浏览器新标签保持：Token 与 data source 以浏览器 `localStorage` 为主，仅在 `127.0.0.1 / localhost` 镜像为同源 Cookie 作为嵌入浏览器存储丢失时的兜底；页面启动优先读 localStorage，缺失时从 Cookie 恢复。仅本地开发允许 `/dev/api-session` 使用 `.env.local` 测试凭据恢复无 Token / 过期 Token / 刷新失败会话；正式域名不得提供该入口。退出、切换 sample data 或鉴权明确失效时同时清理两处。不得把重新登录当作代码改动的正常副作用。
- Plants Overview 命中详情缓存时必须先显示缓存内容，但后台强制校验返回后不得重新替换整棵 Detail / Overview DOM。Energy trend、Statistics 已挂载时应原位更新统计与上下文，只有 Plant 身份、名称或设备结构真正变化时才重建 Overview；否则会把两张图先移除再挂回，形成刷新后的二次闪现。
- 登录与注册使用独立认证状态机：`/login`、`/login/password`、`/forgot-password`、`/forgot-password/verify`、`/forgot-password/complete`、`/register`、`/register/private`、`/register/professional`、`/register/professional/company`、`/register/professional/profile`、`/register/complete`。登录、密码确认与找回密码使用纯中性画布上的无卡片边框居中单列表单，桌面共享 `620px` 外层舞台、`360px` 内容列和 `472px` 最小舞台高度；`--auth-content-shift:-104px` 是唯一定位入口，先在工作区垂直居中，再由该 token 统一上移，页面不得逐页写偏移。登录流程不显示左侧插画，注册流程才保留左侧品牌与插画区。认证背景不得使用蓝色径向渐变，认证顶栏在视口两侧撑开，品牌使用 `Title3/Emphasized`，不显示 `Preview environment` 标签。`/login` 默认同时显示 Email、Password、协议选择与提交按钮，登录成功后只保存测试 Token 并进入 Home，失败时展示测试 API 的业务错误；`/login/password` 保留同一表单作为兼容直达页。两者标题固定为 `Sign in to WattDesk`，不显示 `WATTDESK ACCOUNT`、说明段落；`/forgot-password` 默认完整展示 Email、Code、New password、Confirm password、`Get code` 与 `Back to sign in / Reset password`；`Get code` 使用共享 Primary Glass 紧凑尺寸，位于 Email 输入框右侧，邮箱为空、未完成或格式错误时必须禁用，失焦后显示对应错误，合法后才启用；请求验证码调用测试接口后启动倒计时并保持当前表单，`/forgot-password/verify` 复用同一完整表单作为兼容直达页。表单协议行到登录主按钮使用 `--auth-consent-action-gap:16px`，最后字段到操作行由 `--auth-actions-gap` 保持更舒展的总间距；不得退回 `8px`。找回密码不显示 kicker、说明段或 preview note。认证视图显示时隐藏已登录侧栏和工作区 chrome；输入统一使用 `.wd-edit-field--adaptive`，Select 使用 `variant:"adaptive"`，协议选择使用共享圆形 `selection/check-circle.svg` 图标，按钮保持全圆端胶囊。邮箱必须校验格式；找回密码、个人注册和专业注册的新密码必须与线上一致，至少 `6` 位并同时包含大小写字母和数字，确认密码必须一致。所有步骤、密码显隐、验证码倒计时、法律弹层和完成态都必须有真实错误态；密码不得进入工作区快照；`tests/verify-auth.cjs` 必须覆盖共享定位、按钮位置和状态、邮箱失焦错误、密码显隐、线上密码规则、协议弹层、个人/专业注册、兼容路由和 420px 响应式。
- 注册页桌面采用“左侧小卡片 + 右侧操作区”：左侧为 `500px` 上限的中性灰渐变卡片，使用用户导出的透明 Figma 插画 `home-assets/auth/register-art.png`，标题和蓝色 WattDesk 强调文字由 HTML/CSS 生成，卡片保留圆角、浅描边和双层阴影；卡片内不得重复显示 logo，站点 logo 继续固定在与登录页相同的全局左上角位置。右侧表单复用登录页的 `360px` 内容列、居中上移位置、输入框、Select 和胶囊按钮。注册页不保留营销 kicker、说明段、账号类型说明或全局 preview footer；短字段按组并使用等宽两列：`Title + Name`、管理员资料页 `Position + Telephone`，其余注册字段使用整行宽度。账号类型区到主按钮、最后字段到操作行统一使用约 `30px` 的内容到操作间距。移动端隐藏左侧卡片并恢复单列表单，成对字段也回落为单列。任何注册素材、占位文案或分隔线不得重新固化进背景图。
- 注册页左侧卡片桌面高度上限 `700px`，相对舞台中心上移 `32px`，标题固定 `22px / 30px`。浅色使用中性灰渐变，深色必须切换为深灰渐变、浅色文字和更深投影，插画本身不反色。账号类型卡默认无描边，鼠标 hover 只改变中性填充；选中态使用更深的共享中性填充和圆形对勾，不得使用蓝色边界、蓝色底或额外 focus 外框。专业注册标题使用 `Connect your company` 并保持单行；步骤条按设计稿使用 `Superior Company / Your Company Info / Your Info` 三个图标与文字标签，当前及此前步骤都使用主文字高亮，连续底部强调线按 `1/3 → 2/3 → 全宽` 增长；说明文案在三个步骤中保留。三个专业步骤的标题顶部基线保持一致。Company ID 和 Company info 可保留固定底部操作区；管理员资料步骤不使用内部字段滚动，应优先在一屏内展示，底部按钮允许相对前两步下移。进度区到首个字段额外保留 `14px` 间距。公司 ID 的 `Use WATT01...` 提示、公司 Logo 上传按钮均不得恢复。
- 认证页只通过 `services/repositories/auth.js` 调用受控测试 API：登录 `POST /login`；验证码 `POST /user/password/reset/sendVerifyCode`；重置 `PUT /user/password/reset`；个人注册 `POST /user/end/register`；组织注册 `POST /company/register`；公司 ID 查询 `GET /company/queryByCode/{6-digit-code}`；国家列表 `GET /countryMap/list`。公开认证请求必须 `skipBootstrap:true` 与 `retryAuth:false`，不得为了调用注册或找回接口先自动登录测试账号。密码规则与线上一致：至少 6 位、同时包含大小写字母和数字；公司号为 6 位数字；输入满 6 位后必须自动查询一次，成功直接进入下一步，失败只保留一处内联错误并允许手动重试；性别 wire value 固定为 `Mr.=1 / Ms.=2 / Mx.=0`。登录只保存 Token，不保存密码。Terms of Use 使用 Wattsonic Legal Statement 真实内容，Privacy Policy 使用官网 2025-04-27 版本；两处弹层继续使用共享标准标题图标，共享关闭按钮必须默认使用 `tab-close.svg` 并保持可见。正文使用固定弹窗内的共享滚动反馈且滚动轨道占用独立右侧槽位；`Agree` 必须同步勾选触发页面的协议，`Disagree` 必须清除勾选，底部按钮始终位于弹窗内。认证字段滚动容器必须为 focus / invalid 轮廓预留左右空间；Country 等长列表必须使用共享 `createSelectControl({searchable:true})`：触发框本身是可输入 input，默认空值只显示较淡的占位文字，focus 后占位立即消失并进入直接输入状态；用户输入时即时过滤，浮层不得再重复放搜索框。弹层与触发框同宽左对齐，选项区约 `320px` 最大高度并使用共享滚动反馈。管理员资料步骤不得产生内部字段滚动，标题基线保持不变，底部按钮可下移以优先一屏展示；`Position` 与 `Telephone` 固定同一行等宽。登录页底部包含版权、Download APP、Cloud Version 2.0.1、公安备案与 ICP 链接，footer 文案统一字号与颜色，Download APP 使用原始二维码资产并同时显示 WattDesk 文字。本地自动化只能调用 mock API；真实测试 API 仅可执行无副作用的只读或明确无效输入查询，禁止随机建号、发送真实验证码或重置真实密码。
- Initialization 预览固定为 `/setup/20kw` 与 `/setup/50kw`：两者都是 4 路 MPPT，20 kW 为单电池路径，50 kW 为双电池路径；共用同一向导、MPPT 分组、Running Mode 动效、设置页切换和计划规则。最后一个设置页直接 Apply，不得恢复 Review 页或伪造设备写入。设置和初始化共享 `schedule-editor.js`、`battery-editor.js`、`grid-profile-editor.js`、`settings-page-transition.js`、`settings-mode-motion.js`、`mppt-group-editor.js` 与 `hover-panel.js`；不得在任一页面复制第二套业务判断。
- 初始化完成页倒计时归零后自动关闭，同时允许用户随时点击共享玻璃 `Close (3s)` 立即关闭。Battery / MPPT 白底插画必须转换为边缘连通背景透明的 PNG，并直接铺在共享 `.isw-panel` 卡面上；未来步骤保持可读，图标与文字同用 `72%` 主文字 ink。已完成步骤的 16px 圆形对勾使用与原素材同路径的内联 SVG、`currentColor` 和 `geometricPrecision`，不得把完整圆形路径再作为小尺寸 CSS mask 栅格化。
- 能从设计和现有实现确定的事项直接执行；缺少关键设计或业务信息时询问，不能编造素材、数据或后端能力。
- 扫码登录不属于当前产品范围：不得新增或恢复 `/login/qr`、二维码登录入口、占位页、专项或后续接入项。历史实现若暂存在代码中，只能作为清理对象，不能被描述为现有功能或待接能力。
- Terms of Use、Privacy Policy 等法律弹窗继续使用共享 Modal 的标准标题图标，不设“标题左侧无图标”的特殊规则。
- Inverter settings 是明确保留的本地设置预览，不接配置读取 / 写入 API，也不把“未接后端配置”列为待办；Save 只作用于本地预览状态。
- `.wd-discussion-card` 的最终材质由共享组件统一：深色为 `Backgrounds/Secondary`、1px 内描边和零位移双层阴影；浅色为纯白 `Backgrounds/Primary`、无内描边、无投影。Service Ticket 与 Plants Operations 不得复制第二套深浅主题覆盖。
- Service tickets 摘要卡展示全部 Ongoing 工单，不固定只取第一条。卡头同样压缩为 `20px + 6px`，1–2 条按内容自适应高度，3 条以上才参与剩余高度分配；内容溢出时裁到卡片底边并复用 Fault 卡的 `26px` 渐隐蒙版。工单行左右各 `16px`，行间 `2px`；hover / focus 灰面从卡片左缘贯通到右缘且四角为 `0`，`ONGOING` 保持橙色状态色，不得被父级 hover 改成主文字色。空态卡与 Fault 同为 `80px`，标题顶部 `12px`、标题行 `20px`、到正文 `6px`，文案在剩余正文区域居中后以 `translateY(-6px)` 光学上移。
- Overview 的 `LIVE` 绿点使用 `1100ms` 单次透明度心跳：只让 opacity 在 `0–1` 之间平滑变化，不缩放、不回弹，采用 content-settle 缓动；减少动态效果时保持静态。
- Overview 的 System log 卡在 2026-12-02 黑色终端改版前已存档到 `Backups/WattDesk-overview-log-pre-terminal-20261202-145553/`。现行卡面固定使用黑色终端语境，填充复用 Current state 的 Solar / Generating `#3A3A3A` 并叠加 `blur(18px) saturate(1.12)` 磨砂层，不受站点主题切换；只使用内侧描边与高光，不使用向下外投影，避免遮住下方 Service tickets。每行使用“固定时间列 + 右侧内容列”网格，时间位置保持固定，设备与消息只在右列换行；所有日志文字统一使用全站 SF Pro 通用字体，不再使用等宽字体。初次载入逐字显示。每 `8s` 静默读取最新 8 条日志，只有日志集合变化才重绘，并仅让新增记录播放逐字写入；减少动态效果时直接显示全文。
- Overview Fault & warning 显示全部 Ongoing 事件；数量放在标题栏右侧，Fault 卡头使用 `20px + 6px` 紧凑节奏。活动行不显示左侧类型图标，也不显示系统名 / 类型说明，只保留事件标题和不含 `F/W` 字母的共用代码徽章；每行固定 `30px` 行高、仅保留左右 `16px` 内距，上下内距和内容列额外 `row-gap` 均为 `0`，不得恢复 `36px + 2px` 的旧节奏。具体事件行是按钮，点击时路由追加 `faultId` 并直接打开对应详情；点击卡片其余区域才进入列表。活动行 hover / focus 背景必须从卡片左内缘贯通到右内缘且无圆角，空态行不得出现 hover 背景。Fault 卡不得出现滚动条或果冻条；超过两条事件时以底部渐变遮罩裁切隐入背景。Operations 三卡保持 `8px` 间距：0 条保持 `80px` 空态，1–2 条 Fault 卡按真实内容高度收紧并在最后一行下保留 `10px` 内距，不得贴底，释放高度给 System log；3 条以上才与 System log 大致均分剩余高度，Service tickets 始终按自身内容保持紧凑。无告警空态使用 Quaternary 灰圆形对号，字号 / 颜色与 `No ongoing service tickets` 文案同级的 `Footnote/Regular` 三级灰，图标与文案间距 `8px`，整组水平、垂直居中并保留上移 `6px` 的光学修正。
- Fault Modal 的月份展开/收起只更新当前月份内容，不得重建整列月份卡。月份在 pointerenter `80ms`、pointerdown 或 focus 时预取，加载期间不得显示 Loading 文案；事件使用 DocumentFragment 一次挂载，并启用 `content-visibility:auto` 跳过屏外行绘制。大月份展开使用透明度 / 短位移；收起同时动画高度、顶部边线、透明度和短位移，前半段保持内容可见、后半段完成淡出。两者统一使用 `--wd-motion-disclosure-compact:280ms` 与标准 `cubic-bezier(.4,0,.2,1)`，不得先淡出内容再滞后收背景。右侧占位标题使用共享 `Title3/Emphasized`，整体在详情区居中后上移 `20px`。
- 共享滚动轨道需要落在内容区外侧的右侧空槽时，统一调用 `createScrollFeedback({railGutter:4,...})`：组件以默认 `10px` lane 加 `4px` 间隔自动得到 `right:-14px`，页面不得再写 `--wd-scroll-feedback-right`。`railGutter:0` 表示 lane 紧贴宿主外缘；其他卡片内距场景仍只在轨道元素上覆盖右缘变量，不得用 viewport padding 伪造槽位。可浏览的内容列表默认启用共享上下回弹；只有固定高度编辑器、无需回弹的控件才传 `elastic:false`。Tag 选择、Service Ticket 列表与 Site picture 已使用 `railGutter:4`，回归必须验证滚道不占内容宽度、顶部和底部 pull surface 均存在。
- Fault & warning 的列表时间、详情时间和 Closed 月份 key 必须使用电站时区，不得使用浏览器本地时区。live plant 经 `plant-timezone.js` 解析：已知地址 / 国家优先校正错误或默认接口时区，未知地点才回退 `info.timezone / runtime.timezone`；stub 继续从站点地址国家派生。共享 `time.js` 的格式化函数必须接受 `timeZone`，页面不得自行实现时区格式化。

- 当前 `Site details` 的 Hero 不叠加径向蓝光、模糊遮罩或白色装饰渐变；地图按单张原图展示。Hero 四张指标卡使用两行网格（标签 / 主值），整组垂直居中；Commissioned 的日期和时间显示在同一行，主值字重固定 `510`。

- 底部内容变短时的滚动稳定统一由 `components/bottom-scroll-guard.js` 提供，通过 `createScrollFeedback({preserveBottomOnShrink:true})` 接入；当前启用方为 Inverter settings、Plants 列表与详情、Plants Devices 设置区和 Service Ticket 列表 / 详情。视口在底部且最终内容变短时，用临时 `.wd-scroll-shrink-spacer` 保留旧滚动范围，再以 `--wd-motion-content-grow` 的时长和独立的 `--wd-ease-content-settle` 标准 ease-in-out 平滑回落；不得复用快速起步的 `--wd-ease-content-grow`。内容增长只更新基线，不得触发缓冲或上移。连续收缩从当前位置续接，用户滚轮 / 触控优先；页面切换、回到顶部和非底部状态不触发。页面不得复制这套监听、缓冲和动画逻辑。
- 共享滚动必须优先使用浏览器原生滚动：`createScrollFeedback()` 在实际 `viewport` 上的 wheel 监听必须为 passive，普通滚动与边界回弹都不得调用 `preventDefault()`；通过 `.wd-scroll-feedback-viewport { overscroll-behavior:contain }` 阻止滚动链，而不是主线程拦截。该 class 必须无论 `elastic:true` 还是 `elastic:false` 都添加；关闭回弹只能关闭 pull surface 和边界位移，不能同时失去滚动链隔离。只有覆盖在视口上的视觉轨道可以用 `deltaMode` 归一化后消费滚轮，`Ctrl/Cmd + 滚轮` 始终交还浏览器缩放。Inverter settings 的主内容和左侧导航使用 `wheelDeadZone:1.5`、`wheelPullRatio:.08`，保证到达边界后的第一格滚轮已有可见反馈；不得恢复全局 `*.035` 强阻尼或非 passive 监听。可浏览的数据列表、通知/消息列表、菜单长列表和页面内容默认传入真实 `content` 并启用共享上下回弹；只有下拉选项、固定高度编辑器或明确不支持回弹的控件才允许 `elastic:false`，不得仅接入轨道而漏掉边界回弹。
- 圆角面板、弹窗或抽屉内的滚动视口应铺到面板内边界，不得靠 host 的固定底部 `padding` 伪装成滚动安全区。`createScrollFeedback()` 的 `topInset` / `bottomInset` 只裁轨道和滑块，内容尾部留白由内容节点的 padding 单独提供；两者可以使用同一个局部变量，但不得叠加成双倍空带。验收必须同时覆盖初始态无固定空白、滚到底最后一行完整可见、轨道不越过圆角边界和窄屏无横向溢出。
- 所有“触发器 + 选项浮层”型单选字段统一使用 `components/select-control.js` / `.css` 的 `createSelectControl()`；页面不得自行拼触发器、箭头、菜单列表、选中圆点或退出/焦点逻辑。组件统一生成 `.wd-select-trigger`、`.wd-select-value`、`.wd-select-chevron`、`.wd-select-popover`、`.wd-select-option` 和 `.wd-select-check`，右侧单选标记固定 `18px`。展开时聚焦当前值，方向键循环可用项、Home / End 跳首尾、可打印字符执行 typeahead，Escape / Tab 关闭并回到触发器。动态数据通过 `setOptions()` / `updateOption()` 更新，不得销毁重建。Option 可传 `description`，共享菜单自动生成 14px 标签与 11px / 14px 说明的双行紧凑结构，并合并进可访问名称；说明型菜单使用 288px 宽、共享 10px 内距和 1px 行距，页面不得自拼双行行结构。正式样式变体为 `variant="default|form|compact|table|adaptive"`；`adaptive` 使用 `select-control.css` 的统一状态：深色默认 / hover / active 填充 `8% / 15% / 20%`、描边 `10% / 26% / 46%`、黑色阴影 `20% / 30% / 36%`，浅色保持原透明 / `Fills/Quaternary` 基线；按下、键盘 focus 和展开共用 active。页面 `className` 只保留布局兼容，不得覆盖材质、字体、箭头、状态或关闭逻辑。普通选择浮层默认按 `align:"end"` 定位，并在按钮布局右缘基础上向右外扩一个浮层圆角距离；不得只让浮层右缘等于按钮右缘，也不得逐页手写定位。认证等表单需要“输入框即搜索框”时，必须启用 `searchable:true`，触发框本身成为可输入 combobox，浮层不再重复搜索框；此时按业务要求使用 `align:"start"`、`alignOffset:0` 与 `menuWidth:field=>field.offsetWidth` 使浮层与触发框同宽左对齐。
- 时间范围编辑统一使用 `components/time-range-control.js` 的 `createTimeRangeControl()`；Economic Schedule 与 ToU 共用八位时间掩码、时间滚轮、键盘定位、关闭提交和清理逻辑。调用方只传当前时间、`stepMinutes`、重叠/范围校验与提交回调，不得重新拼第二套时间选择器。`1 h` 的分钟列必须是单个居中静态 `00`；`15 / 30 mins` 的稀疏分钟列每个允许值只渲染一次，不复制循环组，也不通过隐藏重复组回中。点击滚轮值时，程序化平滑滚动期间必须暂停滚动同步，避免输入被中间值覆盖。独立打开箭头与共享 Select 箭头一致：14px、右侧内距约 12px、垂直居中、默认 `currentColor` / `.72`，hover、focus、展开为 `1`。


## 工作方式与边界

- 简单或明确的需求按最小改动执行：先确认用户的操作路径、直接目标与验收点，只改导致问题的共享实现；不借机重做页面、增加未要求功能，或用替代指标冒充真实结果。
- 视觉修改后的真实浏览器验收必须覆盖用户当前实际打开的预览标签，不能只验证另一个测试标签。若 DOM 中缺少本次新增的类、token 或计算样式，先刷新实际标签并重新进入对应页面；在确认页面已加载最新实现前，不得宣告“已落地”。代码存在、测试页通过和用户当前窗口已更新是三个不同证据。
- 一次性视觉微调默认只影响当前范围；只有用户明确表达长期偏好或同类问题复现时，才升级为全局规则。规则只保留最终确认方案，已推翻的旧要求不再作为有效规则。
- `Cell balance` 的固定规则以页面 README 和 `2026-12-03` 日终归档为准：Ongoing / Finished 使用同一列的 36px 可折叠浅色分组标题，正文无表头、默认透明，任务行 hover / focus 才显示 10px 圆角填充；Ongoing 不得单独卡片化，唯一差异是末列操作。内容区最大 `1180px` 并居中，但页面标题保持原全宽 `24px` 内距；BMS SN 完整显示，Plant 右侧保留 `36px`，Actions 左对齐且 Pause / Continue / End 统一 `80px`；状态胶囊文字为 `12 / 590`。加载骨架与真实列表共用 group-content 并保留 `4px` 间距；End 使用共享 `danger-solid` 与危险确认。不得恢复三项汇总、空表头、原版视觉直译或网络失败时未经确认的本地样例回退。
- 账户入口使用左下角向上展开的 Glass Surface 浮窗：宽约 `272px`、24px 圆角，与触发按钮左缘对齐，内容整体左对齐。身份区只显示 `48px` 头像、`17px` 姓名与 `13px` 邮箱，不显示角色行；姓名、邮箱、头像和底部职称读取 `/user/current` 的 `name / email / avatar / position`，职称只取 `position`，不得再用 `roleNameList[0]`。有头像图片时直接显示圆形 `<img>`、1px 描边和外阴影并隐藏首字母；无图片或加载失败时才回退共享填色 Avatar 与英文首字母。浮层头像使用共享 `.wd-avatar--elevated`；底部账户按钮内缩写保持原字号。条目固定为 `Edit Profile / Download APP / Modify Password / Logout`，使用 36px 共享菜单行、13px 文字和 20px 左侧实心语义图标盒。Edit Profile 与 Modify Password 使用 `520px` 共享 `.wd-modal-panel--narrow`；资料弹窗包含头像、Gender、姓名、职位、只读邮箱和手机，Gender Select 必须可用，Gender 与姓名间距约 8px，头像与 Change photo 居中上下排列，保存调用 `PUT /user/current` 后重新读取用户。头像经测试 `GET /oss/token` + 同源 `/dev/avatar-upload` 完成 OSS V4 `public-read` 上传。密码弹窗校验至少 6 位且含大小写字母和数字，保存 `PUT /user/password` 成功后退出重登。Download APP 复用二维码弹窗；Logout 必须先打开共享危险确认，Cancel / Escape / 遮罩关闭均保留会话，只有确认后调用测试 `GET /logout` 并清理会话。Language 只在右上角，使用 22px `Aa` 图标盒，不重复放进账户浮窗；弹窗内 Select 等浮层由 `#overlays` 的 1300 层级承接，必须显示在 1200 层级 Modal 之上，toast 为 1310。
- `2026-12-04` 覆盖账户资料与组织表单中的旧 `Title`：Account Center、新增成员、新增/编辑访客统一使用 `Gender` 标签和 `Choose gender` 可访问名称。资料保存成功后，最新本人字段还须同步到已加载的 Organisation / Your teams 成员行。
- 通知入口使用左下角铃铛：未读数来自 `GET /plant/messageCenter/unread`，列表来自 `POST /plant/messageCenter/page`，已读使用 `PUT /plant/messageCenter/read`（空数组表示全部已读）。点击打开约 380px 宽、列表视口 500px 的共享 Glass Surface，固定高度避免异步内容增高后覆盖触发按钮。`Mark all as read` 使用共享中性玻璃按钮；类型筛选使用 `64px + 1fr + 1fr`，`All` 紧凑，`Service ticket` 与 `Firmware update` 平分剩余宽度，不能三列等宽。行头像为 32px；未读行保持完整对比度并显示蓝点，已读行整体透明度 `.68`、hover / keyboard focus `.88`。通知是可浏览列表，必须用 `createScrollFeedback({host,viewport,content,visibility:"hover"})` 默认弹性模式，验证顶部和底部 pull surface；只有固定选项区与非列表编辑器可关闭弹性。列表宿主 `overflow:hidden` 并使用 24px 底角，视口 / 内容使用 23px 内圆角，末行 hover 不得露出直角。自定义内容根节点必须赋给 `panel._wdFade`，关闭时正文、玻璃 fill 与 optics 同步退场。RelationType 固定为 `0 Mentioned / 1 Reply ticket / 2 Reply comment / 3 Update success / 4 Update failure / 5 Publish ticket`；工单通知进入 `/service/:id`，固件通知进入对应 Plants Devices，操作后刷新列表和未读角标。
- 铃铛蓝色未读角标内的数字在默认、hover、focus 和展开状态都必须保持白色；不能让共享 `.wd-control-label` 的 hover 主文字色把数字改成黑色。
- `Mark all as read` 使用共享中性玻璃按钮及其默认文字色，不得单独写成蓝色；hover / focus 继续由共享中性按钮状态控制。
- 只修改需求范围内文件；规则归档或文档整理任务不得夹带功能、视觉、资源和测试变更。
- 用户可用本地批注模式（`/home?glass=figma&annotate=1`）在具体元素上留言；最近一次批注保存在 `design-preview/annotations.json`（按页面分组，已 gitignore）。开始视觉修改前先读该文件，完成后按需清理，避免把旧批注当成新需求。
- 当前真实页面为 Home、认证流程、Plants 列表、Plants Overview 详情、Fault & warning、Plants Devices、Inverter settings、Site details、Service Ticket、Cell balance、Module balance、Device track、Wattsonic Technology 与 Your teams。`/plants/:id` 直接进入设备顺序中的第一台设备，设备总览使用连续画布，不提供 Whole plant 聚合视角。只有一台设备时隐藏设备切换轨，多台时显示并同步 `?device=` URL 参数。详情页只显示 `Overview / Devices / Site details` 三个页签；可见的 Site details 使用 `/plants/:id/site-v2`，旧 `/plants/:id/site` 仅保留为隐藏兼容路由。Inverter settings 从 Devices 的逆变器设置按钮进入，使用独立 route-backed modal，不增加详情页签。Plants 列表行在新标签打开并激活对应详情，原列表标签保留；名称为 `?` 的行表示设备上线时已自动建站、只是资料未补全，仍然可点击进入详情，标签和详情主标题都显示 `?`，不得写成 Unassigned device。`?` 提示解释自动建站和资料未全，提示中的 `setup` 也可打开详情。面包屑 `Plants` 关闭当前详情标签并返回来源列表标签，直接刷新进入且没有来源标签时才在当前标签内返回。侧栏与首页快捷入口仍在当前标签内导航。`/cell-balance` 与 `/module-balance` 使用线上任务中心信息架构并复用本地页头、表格、Modal、滚动和主题；`/device-track` 使用共享数据页外壳接入线上 product / logger SN 查询，读取只有只读接口；`/organisation` 直接展示当前公司详情；`/teams` 默认只显示排除当前公司根节点的公司列表，点击后才显示对应详情。两页共用共享页头、Plant info 同款 Mapbox、成员与访客，读取测试接口且写入未接入。读取、详情、搜索和写入边界分别见对应页面 README。Statistics 等尚未注册 route view 的页面继续使用 Coming soon。搜索、菜单、示例数据、状态卡跳转和筛选均按现有实现如实描述，不虚构权限、持久化、筛选结果或后端能力；接入真实业务时另立规则并验收。
- Plants 页面的按钮行为、筛选并集、列结构、数据契约、键盘交互和组件依赖以 `design-preview/src/pages/plants/README.md` 为准；修改该页功能、视觉规则或验收断言时同步更新该文件。
- Plants Overview 使用 `pages/plants/detail.js` / `detail.css`，保留一张连续画布：`Overview / Devices / Site details` 直接复用共享 `.wd-scope-button`，36px 胶囊与 4px 组内间距，未选中使用无描边的 `Fills/Quaternary` 实体填充，选中使用 `Fills/Primary` 与共享内描边，标签组采用与 Service Ticket 工具栏相同的上 `16px` / `下 14px` 留白且不画底部分隔线，页面左右内距为 `32px`，窄屏标签行允许横向滚动。设备轨只在多设备时出现，单设备时整轨隐藏并回收画布。Plant context 在桌面保持同一行，空间不足时优先让地点文字收窄，不得恢复 `901–1450px` 两行布局；只有 `≤900px` 进入顺序流。玻璃材质只用于可操作控件，静态状态条、Statistics 与 Operations 卡不得挂玻璃；Energy trend 的系统、周期、Metrics 和 Reset 操作使用共享玻璃。Statistics 与 Energy trend 只在各自顶部绘制一条 `1px` 横向全幅不透明 `--plant-overview-separator-color` 分隔线，桌面左右各外扩 `32px`、窄屏各 `16px`、移动端全屏 `18px`，无卡片底、圆角外框或底部线；模块内四边不保留额外内距。Energy trend 使用真实多序列、参数标签、独立时间轴、读数、底部缩放条和分组指标选择，不得恢复假分段、隐藏折线、系统 / 时区来源行或屏幕阅读器状态句；具体图例 / 轴 / 交互边界只以 [Energy trend 功能契约](./docs/ENERGY-TREND.md) 为准。`Energy flow` 删除标题与 LIVE，只保留透明空容器。逆变器默认进入 `Statistics / Today`，分 Energy、Savings、Self-powered、Current state 四组；周期支持 `Day / Month / Year / Total`，月 / 年视图同时支持 `Separate / Combined`。Operations rail 使用内容权重自适应高度并保持 `8px` 间距，三卡直接复用 `.wd-discussion-card`，整卡支持 hover 放大并进入当前标签内的子页；Fault 不显示 `Clear` 或内部滚动，System Log 不嵌套终端框，Service Tickets 的 Overview 标题行不显示 linked 计数或 New ticket 按钮。设备切换同步更新统计、日志和趋势，并写入 `?device=`；无后端或真实控制能力。
- Plants Devices 使用 `pages/plants/devices.js` / `devices.css`，沿用详情页头和独立滚动正文。内容列宽 `1130px` 并在工作区水平居中；设备采用 Linear 式扁平行，常态透明、无描边、无阴影，不复用 `.wd-discussion-card` 或大圆角色块。操作按钮或行内控件的 hover / focus 只改变控件自身，不得给整条设备行或整组底部铺高亮。相邻设备使用 `1px` `Separators/Non-opaque` 分隔线，左右延伸到工作区边缘，两端各用约 `64px` 渐变融入背景。设备身份区统一由 `device-identity.js` 的 `createDeviceIdentity()` 生成并供三种设备共用，严格两行：第一行只放设备名，第二行以在线状态开头，随后是类型、产品名和运行摘要，两行间距 `10px`；设备名 `16px / 590`，第二行 `13px`，技术字段 `12px` 且使用标准界面字体，不用特殊代码字体。桌面产品图区域固定 `120px × 96px`、`object-fit:contain`，必须完整显示且不得裁切，再以 `16px` 间距接内容列；顶部 Add Device 和右上操作按钮使用共享玻璃，行内按钮组间距 `8px`。所有技术字段共用六列网格；最终顺序固定为 Inverter `Model / Hardware / Firmware / Boot / SN / Check code`、Sub-master BMS `ID / Model / Hardware / Firmware / SN`、Batteries `ID / Hardware / Firmware / SN`、Heater `Model / Hardware / Firmware / SN / Check code`。Battery 不提供设置入口；所有 Cluster 进入页面时默认收起，包括 `Cluster #1`；每个收起行的箭头左侧显示淡色模块数量（例如 `6 modules`），使用 Caption1/Regular 与 Labels/Tertiary。Cluster 横线保持内容列原宽，行高 `40px`、标签 `14px / 590`、箭头 `18px`，hover 面左右各外扩 `10px`、圆角 `12px`；整块 Cluster 都可点击开合，所有 SN 复制按钮独立响应且点击复制不得触发折叠。展开区顶部 `8px`，Sub-master BMS / Batteries 小节标题 `14px / 590`、正文 `13px`，两组间距 `18px`；Batteries 四列对齐 Sub-master BMS 前四列，表头下首行增加 `5px` 上内距，电池行不得有 hover 背景。更多菜单四项带 Figma 图标并置于文字左侧，菜单圆角 `30px` 且右缘对齐更多按钮；危险项 `Unbind device` 的默认、hover、focus-visible 图标与文字都使用纯红，hover 底为红色 `11%` 淡红层。stub 模式下新增、重命名、替换和解绑只作用于当前页面会话并明确提示刷新恢复样例；live 测试模式按接口计划调用 SN 校验、绑定、命名、替换、解绑、固件包读取和用户确认后的升级请求，操作后重新读取设备。生产硬件控制、真实上传、正式权限和未登记能力不得伪造成功结果。来源页三个设备的产品图保存在 `design/figma/plants/devices/`，运行副本在 `home-assets/plants/devices/`，来源和去白底处理记录在 `design/figma/plants/devices-source.json`。
- `2026-12-01` Sub-master BMS 的 Model 等长值必须在所属六列网格列内自然换行，禁止 `white-space:nowrap` 溢出到 Hardware version；该网格行随最长值增高，前后列的纵向起点和 Batteries 表头对齐保持不变。
- `2026-12-01` Devices 行间分割线不能依赖“前一个兄弟必须是卡片”的相邻选择器。每张卡片常驻持有上边界线，首行通过 `.is-flow-first` 隐藏；占位符前的边界由前一张卡片 `::after` 绘制。首行切换和占位符换位只允许通过共享 `wd-edge-opacity` 的 `220ms` opacity 过渡淡入淡出，拖动的浮动卡片不得携带移动分割线，避免占位符插入时多条线突然消失或出现。
- Devices 拖动循环必须缓存本次拖动的卡片集合和卡片中线槽位；`pointermove` 每帧只写源卡 `transform`，不得每帧重新查询全部卡片或读取所有 `getBoundingClientRect()`。只有指针跨过缓存中线、需要实际移动占位符时才做一次前后布局测量并启动邻居 FLIP；首个移动帧也不能同步调用一次后再由 rAF 重复调用。
- 旧 `/site` 隐藏兼容页使用 `pages/plants/site-details.js` / `.css`（历史实现，不作为当前可见入口），沿用共享页头、收藏按钮与范围页签。正文顶部直接以电站名作为标题，右侧为玻璃操作区且不显示额外页面说明：查看态为 `Edit`，编辑态为 `Cancel / Save changes`，动作不得放回共享页头；编辑时电站名在原标题位置直接修改，使用默认高 `44px`、最宽约 `760px` 的自动增高文本区，超长名称自然换行向下生长，短标题进入编辑时标题行高度不变，Basic information 不再重复 Plant name。`Save changes` 与 Home 日期选择器的 `Apply` 共用完全相同的文本按钮类路径，不使用额外图标且始终可用，无变更时点击直接退出编辑，校验失败定位首个错误字段。桌面内容使用共享 `.wd-page-content` 最大 `1000px` 居中内容列和两列等宽设置页布局：左列 Basic information、Electricity price、Installer contact，右列 Owner information、Visitor management、Plant picture；每个模块一张卡，卡片无描边、无阴影，行分隔线保持低对比，模块标题使用略大的 `15px` 名称样式。Installer company、Contact email、Alarm email recipient 与 Address 使用加宽值列；Visitor 空态保持紧凑，未接入说明只在本地开发预览显示。编辑态不得移动或重排模块，每行右侧控件边界与查看态一致，行高默认 `52px`；编辑值、单位、文本输入和下拉当前值统一 `14px`，focus 只用更亮中性填充与浅中性轮廓，不使用蓝色描边。详情隐藏原生滚动条，只显示共享 `createScrollFeedback()`；数字输入隐藏原生步进器。Plant ID 不展示给用户；Plant type、Timezone、Country、Price area 和 Currency 使用自定义选择按钮与共享 Glass Surface 浮层，箭头复用 `asset-14.svg` 并旋转 90°。告警通知必须使用共享 `createToggleSwitch()` 的真实 switch，不得再用 On / Off 分段控件。Danger zone 只在编辑态出现并横跨两列，位于全部资料模块下方；使用淡红背景，Delete plant 复用 Save changes 的标准玻璃胶囊结构，仅将玻璃底色和描边替换为纯红色，文字始终白色，hover / focus 也只在红色族内提亮。资料只保留在当前 Plants 页面会话，刷新恢复样例；图片上传、新属主、访客邀请、删除与后端权限未接入时不得伪造成功状态。完整字段、校验、响应式和验收以 [Site details 页面规格](./docs/SITE-DETAILS.md) 与 `design-preview/src/pages/plants/README.md` 为准。
### Site details 当前最终规则（2026-11-27）

- `/plants/:id/site-v2` 是当前可见的 `Site details` 页面；原 `/site` 仅保留为隐藏兼容路由，不再出现在页签中。全部详情导航固定为 `Overview / Devices / Site details` 三个按钮，标签与详情页隐藏标题都不得出现 `2` 或 `Site details 2`。桌面内容列最大 `1000px`；Hero 使用 `1px var(--wd-separator-nonopaque)` 浅描边与相同 surface token，避免地图卡片融入背景，但仍不使用投影；下方资料卡保持无描边、无阴影。Hero 圆角裁切只使用 `border-radius + overflow:hidden`，不得再叠加 `clip-path`，否则自身四角描边会被裁掉。Hero 不显示 Plant type / Normal 胶囊，桌面最小高约 `264px`，地图铺满内容区并继承 `26px` 圆角。
- 当前地图实现以工作树为准：`components/mapbox-static-map.js` 只请求一张 Mapbox Static Images API 的 `dark-v11 / light-v11` 图片，方括号 bbox、`720x440@2x`、站点 zoom `13`。同一响应渲染清晰底图与 `blur(10px)` 上层：标注红线内保持 0 模糊，红线到绿线之间通过 `28deg` 渐变蒙版从 `42%` 到 `78%` 连续增强，绿线外固定 `10px`；模糊层向外 overscan `10px` 防止四边透明软边。深浅主题各保留一个预加载 map bank，主题变化时以 `--wd-motion-theme` / `--wd-ease-theme` 做 620ms 交叉淡变；新主题未就绪时继续显示旧图，就绪后再淡入。每个文档只在第一次真正显示地图时播放一次入场淡入，离开再进入不重播；完整刷新后重新播放。通过 `setfilter=["boolean",false]` 与 `layer_id=road-label-simple` 隐藏道路名称。地址直接落在地图上，显示国家与完整地址，可自然换行，点击复制并通过共享 Glass Surface 浮窗显示完整地址；地图底图简化不得删除定位点或地址交互。
- 页面定位点仍以全 Hero 约 `75% / 39%` 的 36px `createStandardButton` 为命中区。深色模式使用共享玻璃圆钮与两圈错峰波纹：blur `14px`、tint `rgba(153,153,153,.24)`。浅色模式恢复 36px 共享玻璃圆盘，blur `18px`、tint `rgba(238,238,238,.64)`，保留 8px 纯色 `--wd-accent-blue` 蓝芯、蓝色光晕、核心呼吸与两圈 `1.3s` 错峰波纹；波纹使用深蓝灰 `currentColor` 和克制蓝色 glow。两种主题宿主均使用 `isolation:auto`。浅色 `::after` 白点、hover 指针白高光与额外外描边/阴影继续隐藏。`prefers-reduced-motion` 时停止呼吸、光晕与波纹并保留静态蓝点。
- Hero 四张指标卡/Company/Contact 共用 `createInfoGroup()`：16px 图标在左、标签和值在右，无外框、圆角、底色；桌面按 `Plant type / PV capacity`、`Commissioned / Battery storage` 排列，中心列距 `40px`。图标默认使用语义实心面状素材，Plant type=`organisation.svg`、PV=`solar-panel.svg`、Commissioned=`imgBoldTimeCalendar.svg`、Battery=`battery-storage.svg`；图标引用 Labels/Secondary 并使用 `opacity:.78` 做光学减淡。
- 编辑字段不是完整 Glass Material。普通 `.wd-edit-field` 保留共享浅灰半透明填充与背景模糊；Adaptive 文本 / 数字字段统一使用 `.wd-edit-field.wd-edit-field--adaptive`：深色默认 / hover / focus 为主文字色 `8% / 15% / 20%`，描边 `10% / 26% / 46%`，黑色阴影 `20% / 30% / 36%`；浅色默认透明，hover / focus 为 `6% / 12%`，描边 `16% / 32%`，阴影 `.08 / .14 / .16`。字段高度 `36px`、圆角 `18px`、1px 描边、13/510 字阶。Site details 标题外壳高 `44px`、圆角 `22px`、textarea 高 `42px` 并保持透明；左右视觉外扩 `15px`（`14px` 文本内距 + `1px` 边框），查看态与编辑态文字保持同 X、同顶部基线，进入编辑不得上浮或出现灰色底条。长标题自动换行增高。Country / Timezone / Price area / Currency / Installer / Contact 选择器继续使用共享 Adaptive Select，选项浮窗继续使用共享 Glass Surface。
- Site details 编辑态的 Country、Timezone、Price area、Currency、Installer company 与 Contact 六类选择器必须统一使用共享 `createSelectControl({variant:"adaptive"})`，即 Inverter settings 同一 Adaptive Select：内容自适应宽度、36px 高、18px 胶囊圆角、1px 描边、14px / 510 字体、轻阴影、共享 30px Glass Surface 浮层及同一 hover / focus / 展开状态。页面 `className` 只允许控制左/右对齐与网格位置，不得覆盖背景、边框、字体、箭头、圆角、阴影或状态；不得回退 `variant:"form"`、`.site-details-input` 或页面私有 Select 视觉。
- Site details 的其余编辑组件直接复用 Inverter settings：Address 使用 `.isw-wifi-field`，Grid price 使用 `.isw-number + .isw-number-unit`，必须保持同一 36px 高、18px 胶囊、1px 描边、轻阴影、13/510 字段字阶与共享状态。Plant name 使用 44px 高自适应胶囊，圆角 `22px`，左右内距 `14px`，文字垂直居中；不得再用页面自建的普通灰框替代这些现有组件样式。
- Site details 的 Select 浮层不得传页面自算的 `menuWidth`；使用共享菜单默认 `200px` 宽度，保留 `align:"end"` 和 `menuEndAlign(...,30)`。浮层右缘必须为触发按钮布局右缘再加 `30px`，顶部间距 `8px`，不得按触发器当前宽度扩成另一套浮窗。
- Site details 桌面资料区必须使用左右两个独立纵向流，而不是共用 grid 行：左列固定为 `Energy & tariff → Owner information → Visitor access`，右列固定为 `Installer & support → Plant picture`。列内与列间间距均为 `16px`，所有卡片撑满所在列宽；任一卡片高度变化只能推动本列后续卡片，不能改变另一列位置。`≤760px` 时两列容器使用 `display:contents` 合并为单列，并按 `Energy → Installer → Owner → Picture → Visitor` 的视觉顺序排列。
- `Installer & support` 的 Contact 内容与 Alarm email 行之间只保留 `2px` 顶部内距；Alarm 行分割线仍贴住 Contact 内容底缘，不得恢复旧 `6px` 空白。
- `Plant picture` 单图必须满列宽；多图使用两列独立瀑布列并保持 `12px` 图文间隔。卡片高度随内容自然增长，但图片区最大高 `440px`；只有内容实际溢出时才使用共享 `createScrollFeedback({visibility:"hover"})`。轨道默认隐藏、hover 后出现，并通过负右侧偏移放到卡片现有的 `20px` 右留白中，不能增加滚动视口 padding、压缩图片列宽或覆盖内容。有图时媒体卡取消底部 `16px` 内距，滚到底后图片区必须直接抵达卡片下缘，不能出现白色横带。图片采用 lazy loading、async decode、稳定最小高度与失败占位，并提供有序 alt 文本。
- 点击图片使用共享 `createImagePreview()` 放大查看；全屏预览不显示标题栏、卡片/底栏、`1 / N` 序号或关闭按钮，只保留一张四角均引用 `--wd-radius-large`（与共享弹窗一致的 `30px`）且无投影和灰底的大图，以及固定在预览最底部操作区的 Previous / Next。多图必须支持左右和上下方向键循环切换；预览存续期间由共享层在 document capture 阶段监听键盘，焦点仍停在缩略图上时也不能失效，关闭时立即移除监听。Escape、焦点循环和点击图片外空白关闭继续保留。点击图片本身不能退出；图片切换使用两层 `.wd-crossfade-layer` 预加载后交叉淡入，旧图保留到新图可显示，禁止清空 `src`、显示灰底占位或在按钮区域闪出灰黑色；切换不同高度图片时左右按钮位置不能移动。固定预览必须关闭共享 Modal 的内容高度动画，避免底部按钮聚焦时整体上滚。每张图 hover / focus 时在右上角恢复共享中性玻璃圆钮，图标约 `20px` 并保持红色危险语义，移动端无 hover 时保持可见；删除必须先使用共享危险确认弹窗，确认后才调用该图片的 `onRemovePicture(picId)`。图片新增或删除成功后只使用共享顶部 toast，不再打开全屏成功弹窗。页头只保留 Add picture，不得恢复旧的 Replace / Remove picture 整卡操作。
- Add picture 点击后必须直接打开文件选择器，不得再弹 Picture URL 表单。选择器允许多图，只接受 JPEG / PNG，单文件必须严格小于 `10MB`，非法类型和超限文件需要提示且不得进入新增回调。测试模式先 `GET /oss/token`，本地预览必须经同源 `/dev/plant-picture-upload` 代理完成 OSS V4 `public-read` 上传，避免浏览器直连 OSS 的 CORS `Failed to fetch`；随后以 `POST /plant/pic { plantId, picUrls }` 一次提交本批 URL。只有 OSS 返回成功 URL 后才可显示保存成功。stub 模式只使用对象 URL 在当前会话预览，不能伪造后端成功。
- `Energy & tariff` 固定行序 `Timezone → Price area → Currency → Grid price`，查看/编辑态一致；44px 行高、20px 行内距、卡头 Calendar 图标保留，行前无额外图标。`Installer & support` 标题不动，Company/Contact 使用相同上下排版；邮箱/电话与 Owner 联系方式统一为 `13px/18px/400` 次级色、1px 竖线、点击复制并 toast，不使用 mailto/tel。
- `Owner information` 固定三个完整账户；账户间的 1px 分隔线必须全宽贯穿卡片，通过行盒左右 `-20px` 与等量内距保持内容坐标；首行无分隔线。账户菜单属于命令型菜单，`Edit account`、`Manage access` 在文字左侧使用 16px 实心语义图标：填充铅笔/底线与填充锁体/锁梁，不得退回线性描边。
- `Manage access` 权限行必须使用接口返回的 `permission.icon`，按“图标 → 权限名称 → 勾选状态”排列。图标在圆角权限行内部、文字左侧，建议 `18px` 固定盒与 `object-fit:contain`；接口无图时省略图标，不产生破图。图标使用空 `alt` 并标记为装饰内容，保存 payload 仍只包含 `userId / permitGroupId / displayStatus`。
- `Plant picture` 标题图标为 16px 单一连续实心面状图片符号，内部细节用负形；无图时占位行 `20px`，卡片与 `Visitor access` 等高，有图时随图片增长。Owner、Visitor、图片增删已接测试 API；stub 模式仍只保留当前会话预览，不能把对象 URL 或本地状态宣称为已持久化。
- 全局图标规则：除非用户明确要求线性图标，新做或返工的功能图标默认实心面状，内部细节用负形表达。Alarm email 的 `info2.svg` 保持 14px 单色遮罩、无圆底和描边，默认颜色直接继承同行 `Alarm email` 的 Labels/Secondary，hover/focus 才到 Labels/Primary。
- 共享 `createToggleSwitch()` 的浅色主题保持蓝色开启轨道与白色滑块，但必须收弱 24px 轨道内部的白色反射：顶部约 `.18`、底部约 `.08`，rim 顶/底 `.48 / .24`，内部亮边 `.16 / .08`；深色主题参数不变。
- 地图 Token 只通过 `WATTDESK_MAPBOX_TOKEN` 注入 `mapbox-access-token` meta；本地允许 `?mapboxToken=...` 一次性引导，读取后立即从 URL 移除，正式域名不接受查询参数。Token 缺失或地图失败时只保留空白地图区域，不得显示占位地图或伪造真实地图。

### Site details 2 历史迭代记录（仅追溯，不作为实现依据）

- 本节保留下方中间态用于理解演进；其中与上方“当前最终规则”相同或相近的内容一律以上方为准，已废弃值不得重新写回代码。

- Site details 2 使用独立 `pages/plants/site-details-v2.js` / `.css` 和稳定 slug `site-v2`，在原 Site details 旁增加第四个页签，便于新旧布局直接对比；原 `/site` 不得被替换或删除。新版使用 `1000px` 最大内容列：顶部一张无描边、无阴影 Hero 卡承载类型、状态、电站名、PV、储能和投运日期，不再重复公司/SN 副标题；Hero 必须使用比页面高一级的实色表面与页面区分，不能靠投影，也不能融成不可辨识的背景。地址只显示在右侧地图内，并拆成国家与完整地址两行；地图直接贴齐 Hero 的上、右、下边，自身无描边和圆角，左缘与底部地址层左缘都渐隐入 Hero。定位由页面在约 `62% / 44%` 叠加 `12px` 发光中心点与两圈错峰扩散的细描边波纹，不能写进 Mapbox 静态图；使用克制的青蓝辉光和呼吸光晕形成科技感，不能变成刺眼霓虹。波纹循环周期 `2600ms`，第二圈延迟 `1300ms`，减少动态效果时停止扩散和呼吸并保留静态发光中心点。Hero 与正文都不要保留无意义的底部空白。下方全部卡片无描边、无阴影，标题和右上角加号放在卡片内部：所有卡统一 `16px` 的标题到正文间距，标题下不再画独立横线。第一行 Energy & tariff 与 Installer & support 同列宽、顶对齐且最终等高；第二行 Owner information + Plant picture，第三行 Visitor access 放在左列、直接位于 Owner information 下方，宽度与 Owner 相同。Owner information 固定展示三个信息完整的示例账户，每个都有头像、姓名、邮箱、电话和三点操作菜单；标题右侧使用小圆形玻璃加号新增账户。Visitor 使用独立卡，空态文字颜色与 Plant picture 一致，并去掉多余底部留白。Plant picture 使用紧凑空态，标题左侧使用与其他卡一致的面性图片图标，标题右侧只放小圆形加号；空态较矮居中，有图时高度跟随图片自然增长。Installer & support 标题保持不动，公司/联系人采用相同的上下排版：`12px` 次级标签在上，`14px / 510` 信息值在下；每组最左侧使用 organisation / user 原始图标，Contact 不放头像。邮箱和电话在联系人下方直接拼接为 `邮箱 | 电话`，不再重复 `Email / Phone` 标题；两个字段都是可键盘操作的点击复制按钮，不得使用 `mailto:`、`tel:` 或跳转。两个联系方式使用统一的 `13px / 18px / 400` 次级色。所有信息部分都不得添加独立矩形底块；Alarm email 为底部独立设置行，其分隔线贯穿卡片左右边缘。Alarm email 文案右侧必须有 14px 圆形 info 按钮，hover / 键盘 focus 打开共享 Glass Surface 说明浮层，文案为 “Alarm emails will be sent to the installer contact email when selected critical device alarms occur.”；按钮使用普通 pointer 光标，不得显示系统 `help` 问号光标。编辑态下 company / contact 可选择，Email / Phone 随联系人自动带入但仍可点击复制，Alarm email 使用真实开关且仅编辑态可切换。定位卡使用 `components/mapbox-static-map.js` 调 Mapbox Static Images API，按深浅主题请求 `dark-v11` / `light-v11`；不显示 Site location / Preview 浮动徽标、经纬度或 token 占位文案，合法地图归属由 Static Images API 的 attribution 参数随图输出。公共 Token 优先从 `window.WATTDESK_MAPBOX_TOKEN`、其次 `home.html` 的 `mapbox-access-token` meta、再次 `localStorage["wattdesk.mapbox.token"]` 读取，未配置或失败时使用只含地址的无文案预览态。V2 保存到当前 Site details 会话数据；窄屏 Hero 改为单列，资料卡单列，页签行允许横向滚动。
- Site details 2 当前最终覆盖上方同名规则：地图铺满 Hero 四周并继承圆角，通过 `clip-path: inset(0 round 26px)` 锁住四角。地图只请求一张原图，不应用模糊、灰度、透明度、蒙版、地址渐变或加载占位底图；Mapbox Static Images API 的 bbox 使用方括号语法，当前站点 zoom `13`，通过 `setfilter` 隐藏道路文字。
- Site details 2 地图与 Installer 的所有选择控件必须复用同一套共享选择触发器与 Glass 选项浮窗，不使用浏览器原生 select。编辑态隐藏地图定位图标；浅色模式下地图信息层改为白色渐隐底和深色文字。默认地址使用完整街道地址示例，并允许在输入框内显示更长内容；Hero 文案层必须位于地图之上，扩大地图渐隐区时不能遮住最后一列指标卡。
- Site details 2 定位最终覆盖上方规则：定位层使用全 Hero 约 `75% / 34%` 的坐标，即右半清晰地图水平中心与地址遮罩上方空白区垂直中心；直接使用 `createStandardButton({iconOnly:true})` 的 `36px` 共享玻璃圆钮并经 `glass.addSurface({radius:18})` 挂载材质，外层叠加两圈错峰扩散波纹。按钮内部保留 `6px` 中性发光芯和克制冷光；波纹基础直径 `24px`、最终约 `72px`、描边 `1px`。地址区使用 `20px` 实心面性 `plants/detail/location-solid.svg`，国家与完整地址两行展示；hover / focus 打开可移入的共享 Glass Surface，点击复制完整地址并提示 `Address copied`。长地址示例固定为 `Untere Königsstraße 52, 34117 Kassel, Gebäude Nord, Eingang B, 2. Obergeschoss, Raum 2.14`。
- Site details 2 电站标题编辑态必须复用 `.site-details-page-title-input`：编辑框铺满标题区域宽度、与区域左缘对齐，左右内距至少 `14px`，长标题自动换行增高，文字不得贴边。
- Site details 2 地址浮窗最终覆盖上方规则：浮窗只显示完整地址，不再重复国家，也不显示 `Click the address to copy` 之类辅助文案；浮窗左右内距统一 `16px`，地址内容与这条内容线对齐。地址 hover / focus 只显示文字下划线，不使用底部高亮面；点击仍复制完整地址并提示 `Address copied`。
- Site details 2 的 Energy & tariff 信息组不显示额外前缀图标，卡头保留唯一的 Calendar 标题图标即可。Alarm email 信息按钮使用用户提供的 `info2.svg` 单色遮罩图形，尺寸 `14px`，不额外绘制圆底或描边；默认颜色必须直接继承同一行 `Alarm email` 标签的 `Labels/Secondary`，hover / focus 才提升到 `Labels/Primary`。颜色由主题 token 决定，不能硬编码源文件灰度。
- Site details 2 的四个 Hero 指标图标必须语义准确并共用现有中性遮罩色：Plant type 使用 `organisation.svg`，PV capacity 使用 `solar-panel.svg`，Commissioned 使用 `imgBoldTimeCalendar.svg`，Battery storage 使用 `battery-storage.svg`。PV 与电池必须是实心面状图形，不得改成线性描边，也不得再用 Module balance / Cell balance 充当对应指标图标。
- Site details 2 使用 Mapbox Static Images API 的真实 `dark-v11 / light-v11` 底图，当前站点 zoom 为 `13`，bbox 必须使用方括号语法。组件只请求并显示一张全幅原图，不加模糊层、遮罩或占位底图；道路文字通过 `setfilter` 隐藏。公开 Token 通过本地或 Cloudflare 构建环境的 `WATTDESK_MAPBOX_TOKEN` 注入 meta，不得硬编码。
- Site details 2 地图定位圆点必须继续使用 `createStandardButton({iconOnly:true})` + `glass.addSurface({radius:18})` 的共享玻璃材质，并通过共享 `--wd-glass-blur / --wd-glass-tint` 变量呈现明确的毛玻璃：深色 blur `14px`、tint `rgba(153,153,153,.24)`；浅色 blur `18px`、tint `rgba(238,238,238,.64)`。定位宿主必须用 `.site-v2-map-pin.wd-glass { isolation:auto }` 取消 backdrop 隔离，否则计算出的 `backdrop-filter` 不会作用于地图。浅色蓝点内部不得出现白色光点：关闭 `::after`，中心仅用更亮的蓝色过渡。
- 本地开发允许 `?mapboxToken=pk...` 一次性引导，但只接受 `localhost / 127.0.0.1`；读取后必须立即从地址栏移除并尝试写入本地存储。正式域名不读取查询 Token。
- 共享 `createToggleSwitch()` 在浅色主题必须收弱 24px 轨道内部的白色反射：顶部反射最高约 `.18`、底部反射约 `.08`，rim 顶/底约 `.48 / .24`，内部上下亮边约 `.16 / .08`；不得沿用大尺寸 Glass Surface 的高亮 shelf。开启态仍保持共享蓝色玻璃与白色滑块，深色主题参数不变。
- Site details 2 的 Hero 与除 `Energy & tariff` 外的资料卡统一使用 `--site-v2-card-surface`，不得让 Hero 使用更深或另一套背景色；地图左侧桥接也必须引用同一个 surface token。
- Site details 2 地图信息内容通过底部内距上提，信息层容器本身必须继续贴齐 Hero 底边，不能把整块遮罩上移而露出地图底边。
- Site details 2 Hero 删除 Plant type 与 Normal 状态两个胶囊，只保留电站标题、四个指标和地图信息；Hero 与常规资料卡 surface 提升到主文字色约 `10%` 与页面背景混合。`Energy & tariff` 按旧版 `Electricity price` 参考卡使用主文字色 `4%` 透明卡面、`16px` 圆角，标题仍保留在卡内；卡体上下各保留 `16px` 内距，四项设置行按 `Timezone / Price area / Currency / Grid price` 排列，使用 `44px` 高、共享左右 `20px` 内距、`14px / 510` 标签和常规字重标准字体值。该卡不得被同行 Installer 拉伸，只按自身内容高度；查看态与编辑态必须共用同一卡高、行序，标题和四行标签位置不得移动。四项在编辑态都必须切换为可用控件，选择项继续复用共享选择触发器与 Glass 浮层，数字输入隐藏原生步进器。
- Site details 2 Hero 的四张指标卡使用与 Company / Contact 共用的 `createInfoGroup()`：左侧 16px 图标、右侧小标签和值，完全移除原有 1px 外框、圆角和卡片底色；图标相对完整标签/值信息组垂直居中，不贴小标题顶线。指标顺序为第一行 `Plant type / PV capacity`，第二行 `Commissioned / Battery storage`，分别复用 organisation、module-balance、calendar、cell-balance 图标；网格列按内容宽度排列，中间列距 `40px`，兼顾紧凑与分组辨识。指标图标与小标签和 `Grid price` 标签统一使用 Labels/Secondary。Company / Contact 编辑态选择框保持左对齐和内容自适应宽度；Alarm email 的 14px info 按钮保持普通 pointer 光标和共享 Glass 说明浮层。`Energy & tariff` 保持自身卡面与行结构，不新增前缀图标。
- Site details 2 Hero 最终采用桌面最小高约 `264px`、左右约 `1.1 / 0.9` 的平衡双栏；标题区增加上下留白，编辑态复用共享标题输入组件并支持长标题自动换行。四个指标改为 2×2 紧凑布局，右侧地图随之放大。指标卡保持透明底、无描边、无卡片填充，只保留左侧图标与文本信息组。
- Site details 2 所有资料卡内容使用统一 `20px` 左右内距；Energy 标题行和四项数据行也必须为 `20px`，不能继续保留旧版 `16px` 例外。
- Site details 2 的 `Plant picture` 标题图标必须使用 `16px` 单一连续实心面状图片符号，内部太阳与山形以负形表达；无图时卡片高度与 `Visitor access` 完全一致，不能保留 `76px` 高占位区。账户操作等命令型菜单的每个功能项都必须在文字左侧显示语义图标，并与菜单文字同步响应 hover / focus。
- Site details 2 的 `Owner information` 中每个账户的邮箱与电话必须和 Installer 联系方式共用同一套复制控件：`13px / 18px / 400` 次级色、普通页面内 hover / focus、1px 竖线分隔、点击复制并 toast，不得使用 `mailto:`、`tel:` 或离开当前页面。
- Site details 2 中 Hero 指标与 Installer company / Contact 的信息组图标保持 `Labels/Secondary` 语义色，同时使用 `0.78` 光学不透明度，避免实心图形因面积密度看起来比旁边小标签更黑；标签本身不得改变。
- Site details 2 的编辑标题与所有共享选择触发器使用“浅灰半透明 + 背景模糊”，不是完整 Glass Material：共享 `.wd-edit-field` 负责 `backdrop-filter`（深色 `14px`、浅色 `16px`），保持无发光、无内阴影、无投影。标题玻璃承托层向左右各扩 `14px`，文本区内距同步 `14px`，使编辑文字与查看态标题保持同一 X 坐标。
- Site details 2 的 `Owner information` 账户行分隔线必须与上下资料板块一致，从卡片左缘贯穿到右缘。通过行容器左右负外边距抵消卡片 `20px` 内距，再用等量左右内距恢复头像、文本和菜单按钮位置；首行不画线。
- Site details 2 深色主题卡片最终采用 Service Ticket 同级 `Backgrounds/Secondary`，不再使用加深黑混合或独立 4% 白色填充；Hero、全部资料卡和地图桥接共用这一颜色。
- Site details 2 页面内所有分隔线与描边统一使用全局 `1px var(--wd-separator-nonopaque)`；四个指标卡外框、Energy 数据行、账户行和 Alarm 分隔线不得再定义私有颜色或线宽。
- Site details 与 Site details 2 共用的自定义下拉箭头统一使用 `14px`，继续复用 `asset-14.svg` 并旋转 90°；不得为单个页面另写箭头尺寸。
- Service Ticket 使用 `/service` 卡片列表、`/service/new` 新建编辑页与 `/service/:ticketId` 详情；Ongoing / Closed 混排为桌面 3–4 列等高窄卡，页头必须调用共享 `createPageHeader()` 与 Plants 完全一致，`New ticket` 使用共享 `createPageHeaderAction()` 轻量文字动作。共享页头只渲染面包屑，不再保留单独页面标题分支；固定 40px 高，面包屑与右侧动作同轴垂直居中。所有层级统一使用 14px / 510，路径分隔复用顶栏 `asset-14.svg` 前进箭头，父级 hover / focus 为两端半圆的胶囊浅灰底而不是文字下划线。工具栏最左为状态筛选、短竖线后为 All / Mentioned me / Created by me。卡片左上为等宽编号胶囊、右上为状态，只保留标题、两行摘要及分隔线下的作者/时间；卡片默认无描边、无投影，PixelCard 像素和 FlipCard 倾斜/反光只用于指针交互，hover 背景高亮与阴影暂时都关闭；每次指针进入时编号胶囊播放一次左上至右下的 `680ms` 扫光，使用共享 token 且不循环，`--wd-card-hover-shadow` 仅保留作后续显式启用。减少动态效果时关闭像素、倾斜、反光和扫光。点击始终打开工单，拖动不得误触跳转。首屏列表骨架必须使用共享 `service-card` profile：编号从 `18px / 18px` 内容内距开始，右侧状态、标题 / 摘要、`133px` 通栏分隔线、`144px` 头像与 `150px` Footer 均按真实 184px 卡片坐标绘制，不得使用从 `0,0` 开始的通用 `text` profile。`New ticket` 必须在新工作区标签打开 `/service/new`，直接显示与详情一致的双栏编辑页并聚焦标题；电站选择放在 Properties 的 Plant 行，使用共享可搜索浮层。列表、详情、树形回复、工单与回复写入、电站 / 用户 / 公司候选和附件上传使用受控测试 API 与真实权限；写后必须静默刷新当前详情并保留滚动，不能先清空正文或闪 skeleton。图片附件在当前页打开共享图片预览，安全文本 / PDF 新标签打开，Office、ZIP、HTML 和未知二进制下载。行为、接口与验收以 `design-preview/src/pages/service-ticket/README.md` 为准；正式 API 仍需单独授权。
- Plants Overview 的 Operations 卡统一使用共享 `.wd-discussion-card` 的 `18px` 圆角，上下 `12px` / 左右 `16px` 内距；标题 `13px / 510`，三卡标题到卡片顶端的相对位置必须一致。Fault & warning、System log、Service tickets 使用 sentence case。Overview 的 Service tickets 卡展示全部 Ongoing 工单，Closed 不得混入；没有 Ongoing 时不显示 `None`，固定单行显示 `No ongoing service tickets`（`white-space:nowrap`），只使用文字、不添加图标；空态卡与 Fault 空态同为 `80px`，标题顶部 `12px`、标题行 `20px`、到正文 `6px`，文案在剩余正文区域内居中后以 `translateY(-6px)` 光学上移。完整的 Plant Service tickets Modal 仍可展示默认 Ongoing 筛选与 Closed 状态，其零工单空态继续使用 `No service tickets yet`。无 Fault 空态使用更淡的 Quaternary 灰圆形对号，图标与文字垂直中心必须重合，文案使用 Overview Ticket 空态同级的三级灰，间距 `8px`，整组居中并上移 `6px`。System Log 使用可换行的 SF Pro 通用字体且无省略号。Statistics 与 Energy trend 左右内距为 `0`；Energy trend 的 `Today` 继续复用 Home 日期选择器，Statistics 使用独立的 `Day / Month / Year / Total` 玻璃周期控件，两者不得混并。Energy flow 无标题/LIVE 行，空舞台铺满；Plant context 透明无底板。
- `2026-12-02` Plant Service tickets Modal 的 `New ticket` 必须在工具栏首帧就占据最终位置。live 权限尚未返回时显示为禁用但保持最终视觉重量；权限确认后原位启用，拒绝时才移除，不能先少一个按钮再异步插入造成工具栏跳动。继续复用共享玻璃圆钮与 `26px` 加号图形盒。
- Energy trend 必须位于 Statistics 上方，桌面、`901–1450px` 和 `≤900px` 保持同一信息顺序。Statistics 高度固定：Inverter `>1320px / 224px`、`901–1320px / 300px`；Battery / Heater `>1320px / 160px`、`901–1320px / 220px`；`≤900px` 进入顺序流。Energy trend 顶部内距 `20px`、底部 `0`，使用 `1px` 全幅不透明分隔线。趋势模块必须展示默认指标的真实多序列折线、时间轴、指标色点和 hover / focus 读数；不得恢复隐藏折线、假模式切换或删除图表区。完整交互与未实现边界只看 [Energy trend 功能契约](./docs/ENERGY-TREND.md)。
- `2026-12-01` Statistics / Energy trend 的全幅线必须保留原 `2px` 透明宿主 `border-top` 作为布局占位，绝对定位 `::before` 再使用 `border-top:1px solid` 绘制可见线；不能直接移除布局轨，否则内容会上移，也不能改回 `height:1px + background`，否则非整数 DPR 会吸附成不同厚度。DPR 1.5 下浏览器会把可见 border 吸附为 `0.666667 CSS px`，即同一物理像素。颜色固定 `--plant-overview-separator-color`，桌面左右各外扩 `32px`、窄屏各 `16px`、移动端全屏 `18px`。
- Plants Overview 的最新页面结构覆盖上方同名旧值：Energy flow 只保留完全透明的空舞台；站点上下文按 `System status` / `Site environment` 分组。Inverter Statistics 宽屏为 `Energy / Self-powered` 窄列和 `Savings / Current state` 宽列，`901–1320px` 使用现有等宽组网格；组标题 `14px / 510`。Energy 为 F6 Paired Rungs，Savings 为 L3 Barcode Lollipop 横置版，Self-powered 为 L10 Radial Patchwork，Current state 为四行 Battery / Grid / Home / Solar 状态条。Self-powered 优先使用真实 `solarToHomeKwh / batToHomeKwh / gridToHomeKwh`，全零时所有来源显示 `0%`。Operations 三卡继续复用共享讨论卡，Fault & warning 的例外规则见 [Fault & warning 功能契约](./docs/FAULT-WARNING.md)。Battery / Heater 固定高度、透明表面与最终字号 / 间距见下方 2026-12-01 Statistics 条目；旧 `224 / 370 / 136px` 和 `2.4 / 1.5px` 折线参数均废弃。
- 上方历史段落中“Energy trend 隐藏全部折线 / 假模式切换”“Operations 三卡全部 36px 标题行”“Fault code 使用中性小胶囊”和“Self-powered kWh 由家庭用电量乘占比派生”均已被当前覆盖规则替代：Energy trend 以 [ENERGY-TREND.md](./docs/ENERGY-TREND.md) 为准；Fault & warning 以 [FAULT-WARNING.md](./docs/FAULT-WARNING.md) 与本节 `Overview Fault & warning` 规则为准，代码徽章使用红 / 橙事件类型色且不显示 `F/W`；Self-powered 直接来源字段、零总量和兜底规则以本节紧随其后的专用条目为准。
- `2026-12-01` 上方历史段落中的 “BMS / Heater 单行摘要 136px”和 “Trend 第一系列 2.4px、比较线 1.5px”均已废弃。Battery / Heater Statistics 使用 `>1320px / 160px`、`901–1320px / 220px` 固定高度；Energy trend 主图和所有拆分图统一使用 `1.6px` 非缩放描边。
- Energy F6 Paired Rungs 采用四组点阵：`Grid / Storage` 各含 Supply 与 Demand 双列，`Solar` 只有 Supply，`Site` 只有 Demand；每点 = `1 kWh`。Supply 深色主题为前景白，浅色主题使用中性深灰 `#73726d` 而不是纯黑；Demand 使用共享橙色。列顶显示直接舍去小数后的整数，图例与分类名句首大写，hover / focus 显示精确 kWh。
- Statistics 宽屏使用七列结构：`窄内容 / 弹性间隙 / 宽内容 / 弹性间隙 / 窄内容 / 弹性间隙 / 宽内容`。窄内容宽度为 `clamp(176px,11.8vw,205px)`，宽内容宽度为 `clamp(289px,calc(27.2vw - 119px),720px)`，三条 `minmax(32px,1fr)` 间隙必须等宽。Energy 从内容区最左缘开始，Current state 在内容区最右缘结束，不能通过居中窄组留下首列左侧空白；`901–1450px` 的 2×2 和各窄屏断点继续使用等宽网格。
- Energy SVG 使用裁去右侧无效留白的 `0 0 228 116`，Self-powered 使用 `34 0 206 116`；标题与图形实际内容左缘对齐。配对方向浮窗固定在当前柱组正上方并在模块边界内夹取，浮窗底部必须高于最高柱顶数值文字；分类标签 `12px / 16px`，Supply / Demand 数值 `13px / 17px` 分两行。不能为了避让图例把浮窗横向漂到其他柱组。
- Statistics 的质感优化只能作用在具体图表元素上：颗粒分别裁切在 Self-powered 底扇区、Savings `16px` 轨道和 Current state 胶囊上，不增加覆盖整块图表的矩形噪点层。Self-powered 使用中性白光、中性径向底盘渐变，以及底环/数据环共享的左上亮、右下暗中性渐变描边；Savings 使用 `16px` 轨道渐变与颗粒、`12px` 左点和 `16px` 右点；Energy 使用双层顶点辉光；Current state 使用从左向右自然衰减的大范围水平高光，且不得有描边或任何内/外阴影。Self-powered 圆环光不得被边界裁切且不得带色相，共享玻璃浮窗保持原材质并位于图表材质层上方。Statistics 外层保持透明、无底色、无边框、无圆角和 `box-shadow:none`，不能增加矩形底板、背板或底部副本；原始版本文件备份位于 Source 外 `Backups/plants-statistics-pre-material-2026-11-09/`。
- Statistics 周期最终支持 `Day / Month / Year / Total`：标题右侧使用独立 36px 共享玻璃周期控件，左右箭头按当前粒度前后移动，标签依次显示 `Today / Nov 8`、`November 2026`、`2026`、`Total`。触发控件打开共享玻璃选择浮层，顶部直接复用 `createSegmentedControl()`；切换粒度只改变选择器，选定日期、月份或年份后才提交，`Total` 提交后关闭且两侧箭头禁用。四种视图一次挂载，仅激活视图可见，切换使用共享 panel/chart motion token 的淡入上移和错峰入场，减少动态效果时完全关闭。月视图使用 F2 Hairline Line 的逐日发丝线与日历底刻；年视图使用月度聚合 Rungs；两者固定四项 `Home Usage / Solar Energy / From iStorage / Grid Usage` 小多图，Grid 使用 Purchase / Injection 双方向柱，不在图内常驻额外峰值数字，具体值只在 hover / focus 的玻璃浮窗中出现。Total 使用八项累计指标、带可见金额的 L3 Savings 与独立 ID 的 L10 Self-powered，避免与 Day 视图 SVG defs 冲突。所有数值仍是基于当前样例的确定性本地派生数据，不得宣称后端聚合能力。
- 月、年视图在时间控件左侧提供独立 `Separate / Combined` 36px 共享玻璃分段开关；Day 与 Total 隐藏该开关。`Separate` 保持 F2（月）/ F1（年）四项小多图，`Combined` 将 Home Usage、Solar Energy、From iStorage 三条折线与 Grid Purchase / Grid Injection 两组方向柱叠加到共享时间轴；月 Combined 为逐日序列，年 Combined 必须展开为完整年份的每日序列（平年 365 点、闰年 366 点），不能只画 12 个聚合成月点。Combined 绘图区必须横向铺满 Statistics 内容列，SVG 使用 `preserveAspectRatio="none"` 拉伸几何，水平轴标签放在不变形的 HTML 覆盖层。所有历史折线使用平滑三次贝塞尔路径，不使用硬折角；超过 120 点的全年密集序列允许对可见路径使用 7 天加权平滑，但每个 hover / focus 与 `aria-label` 仍必须返回当天原始值。共享轴使用主墨色、两级中性灰与橙色、线型与点形双重区分，并提供包含五项数值的玻璃悬浮读数。选择器内的年月切换箭头使用共享中性玻璃圆钮。切换布局不改变周期。所有统计图表入场统一采用从左到右的 `clip-path` 揭示：共享 `--wd-motion-chart` 为 `900ms`，同一张图内部的记录点仅做约 `3ms` 微错峰，四个并列小图初始启动差约 `28ms`、总计不超过约 `110ms`，不得再按全视图 DOM 顺序把后一张图拖到前一张结束后才出现；减少动态效果时关闭。
- Statistics 图表文字可读性最终统一：Glass readout 的标签使用 `12px / 16px`、值使用 `13px / 17px`，Energy、History、Combined 和 Self-powered 不再保留 10–11px 浮窗字号。History 轴标签、Combined 图例与日期轴使用 `12px`；年图柱顶不再常驻 `417.9 kWh` 一类峰值标签，避免与浮窗重复。Self-powered 外置来源名提升到 `11px / 600`，百分比保持 `14px / 600`。Savings 可见金额提升到 `12px`。History 浮窗整体上移，并确保浮窗底部位于绘图区上缘之上；中文/英文文字不得为塞进小图回退到 8–10px，空间不足时优先增加行高、图例换行或通过 hover 展示。Statistics 术语统一为 `Home Usage / Solar Energy / From iStorage / Grid Usage`；Grid 在 Separate 和 Combined 中都拆成 Purchase / Injection 两组方向明确的柱形，不能压成一条净交换线。Combined 图例和 hover 读数因此包含 3 条线 + 2 组 Grid 柱，共 5 项。周期或布局切换请求失败时必须保留上一次成功图表，同时显示 `Update failed · Retry`，不能静默把旧数据当作当前周期。
- Self-powered 采用 L10 Radial Patchwork：三个等角花瓣按 `share / 100` 的绝对比例改变半径，每项先有浅色全长底扇区，再叠加数据扇区。底扇区与数据扇区使用同一套中性、低透明度细描边和短距离辉光，底环更弱、数据环略清晰；圆角与内外圈 `5` 单位空隙保持不变。来源先按占比降序进入扇区，标签与引导线必须按扇区槽位分配，不能按来源 ID 固定位置；例如 `Grid 100% / Solar 0% / Battery 0%` 时，必须按 `Grid → Solar → Battery` 的槽位顺序使用右上、右下、左侧标签。名称和百分比全部放在底盘外侧，与扇区保持距离，中心留空；每根引导线使用三节点折线，先斜向引出，到标签高度后转为水平尾段指向文字，任意两根引导线不得交叉。深色底扇区 16%、浅色 8%；浅色花瓣使用 `#BEBDB7 / #91908A / #666560`。外置百分比 `14px / 600`、来源名 `11px / 600`，使用次级灰且基线间距 `15`。完整底扇区为热区；hover / focus 仅对应花瓣外扩 `2.5` 单位，共享静态玻璃浮窗只显示数值和单位，跟随鼠标并位于指针上方约 `13px`，不得覆盖扇区或外置标签。
- Self-powered 的来源明细必须优先读取测试 DTO 的 `solarToHomeKwh`、`batToHomeKwh`、`gridToHomeKwh`。三项字段均存在时，占比只由这三个 kWh 计算；总和为 `0` 时三项百分比必须全部为 `0%`，不能把 100% 余量补给 Grid。`Self-powered` 指标固定为 `(Solar to home + Battery to home) / 三项总和`，Grid 始终排除。只有直接来源明细缺失且家庭用电大于零时，才能使用本地合成拆分兜底；不得用兜底值覆盖真实来源字段。
- Self-powered 底盘不能压成深色块：深色主题使用前景色 28% 的浅灰，浅色主题使用 12% 的浅灰。
- Savings 的最终规则覆盖上方旧版 L3 线条：使用铺满内容宽度的响应式 DOM 胶囊轨道，标题与 `total: kr 12.48` 同级同色。四行文案固定为 `iStorage > home / iStorage > Grid / Solar > home / Solar > grid`，标签在框内并使用 `12px / 400`；行框描边 `2px`。轨道与右端圆点同为 `16px`，左端 `12px` 状态点以整数位置完整包在轨道内部；两个端点都用内联 SVG circle 绘制抗锯齿。轨道使用低透明颗粒与可见渐变，右端圆点在 SVG 内绘制描边，禁止阴影、投影或外扩尺寸，最长值用实心端点，其余空心，深色轨道与空心内部统一为 `#4d4d4d`，浅色按主题派生。轨道右端平切并藏在端点下方，最短轨道保留 `24px` 宽度，避免两端点过近或重叠。轨道尾部预留 `6px`，使最长值端点右侧留空与轨道上下留空一致。轨道长度按真实 kr 相对最大值的比例计算，不得照抄 Figma 示意位置；总金额右缘与行容器右缘对齐。
- Savings 行框默认与 hover 使用前景色 12% 透明度，不得在 hover 时单独提亮；键盘 focus 只用 `Labels/Secondary` 级 1px 外轮廓。共享玻璃浮窗只显示两位小数金额，不显示来源名称或 `kr` 前缀；完整标签和金额保留在行的 `aria-label`。
- Savings 的可见浮窗显示金额与单位（例如 `kr 5.99`），但继续隐藏来源名称；完整语义保留在 `aria-label`。
- Savings 深色主题左端点使用 `#a6a6a6`，与 `#4d4d4d` 轨道保持明确亮度差，同时弱于主文字和右端主体；浅色继续按主题派生，不改变端点尺寸与位置。
- Energy F6 画布必须与内容区同高并使用 `270×116` 比例，顶部不保留 letterbox；分类、顶部整数与图例文字统一使用 `12px / 600`。图例圆复用柱顶数据圆的半径，圆点相对文字做少量视觉上移并共用垂直中线，两组图例之间至少保留 `6px` 净空。双列点阵撑满剩余高度，普通点半径上限 `1.8`，顶部点按步距放大到约 `3.35` 且不得与下一点重叠；浅色 Supply 辉光降为低透明中性灰，不能发黑发脏。
- Service Ticket 响应式固定为：列表桌面 `3–4 → 2 → 1` 列，详情桌面“正文 + Properties”双栏，窄屏收为单列且 Properties 不得与正文重叠；回复与附件操作不能只依赖 hover。至少核对 `1545×1252`、`1920×1080` 和 420px 单列，页面不得出现整页横向滚动。
- Service Ticket 详情的 Properties 必须与一级讨论卡同背景、顶部与工单标题对齐，并从滚动第一帧固定；桌面操作入口位于工单标题行，使用 36px 中性玻璃圆钮与 18px `asset-70.svg` 三点图标，图标必须水平、垂直居中，右缘与主内容列一致。点击后的 Ticket actions 菜单不显示可见标题，仅以 `aria-label="Ticket actions"` 保留无障碍名称，并自动使用共享 `.wd-menu--no-heading` 的上下各 `10px` 内距。范围筛选按钮复用共享 `.wd-press-scale`，不能另写局部缩放时长。
- 已发布工单详情的 Properties 必须把票号作为列表第一项：`Ticket ID` 标签在上，票号胶囊在下，其他属性随后排列，不再放在标题行右侧。票号复用列表卡片 `.service-card-number` 的字体、填充、圆角和等宽数字；属性栏只允许用修饰类收紧到 `20px` 高、`7px` 水平内距。新建草稿尚未产生稳定票号，不显示伪造占位。
- Service Ticket 作者徽标固定为实底白字：`POSTER` 使用共享 `Accents/Brown` 64% 与 `Grays/Black` 36% 混合出的深琥珀底，不能恢复亮黄底；`YOU` 使用共享 `Accents/Blue`。文字在深浅主题下都必须保持 `#fff`，POSTER 与白字的对比度至少为 `4.5:1`，不能继承 Labels 语义色。保留 15px 胶囊高度与现有 10px / 12px 文字行盒。
- 共享头像缩写按直径使用统一档位：`22–24px` 使用 `9px / 10px`，`25–32px` 使用 `11px / 13px`，`33px+` 使用 `14px`；`.wd-avatar-label` 继续做 `0.5px` 光学下移。Service Ticket 列表卡片的 24px 作者头像与 Properties 的 22px 作者头像都属于 compact 档，不得在页面单独覆盖；不得改变头像本体尺寸、描边和阴影。
- Service Ticket 评论区顺序固定为：正文下方分割线 → 常驻回复框 → Activity 标题与排序按钮 → 回复卡列表。分割线上方保留 84px、下方到回复框保留 40px。排序按钮必须显示向下箭头，复用 `asset-14.svg` 并旋转 90°，箭头与文字同步继承共享 hover / focus 状态；排序文字底部与 Activity 标题底部对齐，文字、箭头和 hover 背景必须共用同一垂直中心线，文字和箭头之间保留 6px。
- Service Ticket 回复楼层不再显示独立 `Reply` 操作，楼层底部常驻回复入口就是回复动作。自己的回复只在卡片 hover / 键盘 focus 时渐显一个 36px 中性玻璃三点圆钮，复用 `asset-70.svg`；点击后的共享菜单浮层仅包含 `Edit / Delete`。编辑原位进入编辑器，删除使用确认弹窗；鼠标离开且菜单关闭后圆钮渐隐。操作容器必须使用共享 `.wd-hover-reveal-host` / `.wd-hover-reveal` 透明度节奏，进入 `240ms`、离开 `360ms`，不得在页面局部另写动画。其他用户的回复不渲染空操作区。
- Service Ticket 一级讨论卡内的内联回复编辑器，hover / focus 只将 `Leave a reply…` 占位文字提升到主文字色；左侧当前用户头像保持不变，不参与文字高亮、缩放、描边或阴影反馈。
- Service Ticket 回复编辑器分两种同构状态：Activity 顶部独立区是约 100px 高的轻量输入卡，四边内距为 14px / 16px，无姓名标题行，右下仅保留 36px 玻璃回形针与发送圆钮；空内容时发送禁用，有正文或附件后转共享蓝色主按钮，占位文字在 hover / focus-within 时转 Labels/Primary，并继承共享进入 `240ms` / 离开 `360ms` 的颜色节奏。所有回复发送圆钮共用 16px 向上箭头 `home-assets/service-ticket/send-up.svg`，不再旋转导航箭头。一级讨论卡内部回复区直接使用 28px 当前用户头像、7px 间距与透明输入列；展示态和编辑态统一使用 `0px` 头像行到正文间距，楼中楼组间距为 `12px`、内部上下内距为 `10px`。回复入口与内联编辑器行高 `49px`、外距 `8px`、上下内距 `10px`，头像实际上下留白为 `11px / 10px`；操作按钮相对整行绝对居中并通过透明度渐变出现，只有内容换行后才增高。本人回复的原位编辑必须固定作者行 `36px` 高，并让正文与单行编辑器共用同一个 `20px` 行盒起点和高度；进入编辑时卡片顶边、作者行、正文位置、分隔线和回复入口均不能跳动，只有实际换行后才增高。编辑态在附件与发送之间增加 36px 中性玻璃 X 圆钮，图标盒为 10px、`aria-label="Cancel"`；点击后丢弃当前编辑草稿并恢复原评论。新建回复仍只显示附件与发送。顶部评论框在 Ongoing 工单中始终展示，使用独立 `commentDraft`，打开或编辑其他回复时不得隐藏或丢失草稿；它与讨论列表之间保持至少 16px 间距。顶部评论框、一级回复卡和 Properties 统一使用共享 `wd-discussion-card` 表面；深色主题保留 1px `Separators/Non-opaque` 内描边和零位移双层阴影，浅色主题下三者统一为纯白 `Backgrounds/Primary` 底、无内描边、无投影的平面表面。`18px` 圆角必须继续命中共享 `geometry.js` 的 `superellipse(1.2)` 连续曲率。输入框随多行内容增高至 180px 上限；Esc 取消，`Ctrl/Cmd + Enter` 提交。POSTER / YOU 标签保留 `Caption2/Regular` 的字族与字重绑定，但文字覆盖为 `10px / 12px` 行盒，外层胶囊高度仍为 15px，避免比正文更抢眼。
- Service Ticket 回复输入使用 `contenteditable` 语义文本盒而不是原生 textarea，以便区分段间距和行距：基字体与回复正文一致为 SF Pro / `Subheadline/Regular`（15px / 400 / 20px / -0.23px），Enter 新建段落，Shift + Enter 保留段内换行；段落之间额外 `6px` 上距，视觉间距大于 20px 行距。输入态和发送后的展示态都按 `\n\n` 分段并共用该 6px 段落规则；空态占位仍使用共享 `240 / 360ms` 颜色过渡。
- Service Ticket 标题在新建和编辑态必须使用自动增高的多行文本输入，不得使用单行 `input` 横向隐藏超长内容。输入宽度上限与展示标题同为 `760px`，超长时按词和长串自然换行并向下生长；Enter 不产生段落，粘贴中的换行归一为空格。展示态继续使用同一宽度、字体、行高和 `overflow-wrap:anywhere`，保证发布或保存前后换行一致。
- 多行输入和其他需要随内容自动增高的布局统一调用 `design-preview/src/foundations/motion.js` 的 `animateContentHeight()`，使用 `--wd-motion-content-grow` / `--wd-ease-content-grow`（当前 `280ms`）。连续输入时从当前可见高度重新开始，初次测量和减少动态效果时立即落位；不得在页面内另写高度动画时长或缓动。
- Service Ticket 回复输入达到 `180px` 上限并溢出后，必须通过共享 `createScrollFeedback({elastic:false})` 显示 `10px` 滚动轨道，隐藏原生滚动条；滚轮位于输入框内时先滚动文本，只有编辑器已到对应边界后才允许外层页面继续滚动。独立回复框和楼内编辑器使用同一规则，外层固定编辑器不得因输入内容滚动而移动。
- Service Ticket 的 `contenteditable` 回复输入必须拦截 paste，只读取并清洗 `text/plain`；禁止把剪贴板 HTML 的颜色、字体、字号、粗体、链接或外层布局带入。纯文本无法提供时才从 HTML 降级提取文字。粘贴后仍按 `\n\n` 创建普通段落、单换行创建 `<br>`，并沿用 6px 段间距与系统文本样式。
- Service Ticket 浅色主题只能在 `.service-board`、`.service-empty`、`.service-detail-content` 内容范围内重设可读性语义色，不修改全局 token：Secondary 混入约 70% 主文字黑，Tertiary 混入约 55% 主文字黑。正文、属性标签、时间、回复上下文和底部中性按钮的文字对比度不得低于 4.5:1；楼内 `Reply to this thread…` 的默认提示单独使用约 45% 主文字黑以降低视觉权重，hover / focus 回到主文字黑。页头、工具栏和共享搜索框必须继续使用全局 label token；禁用态仍使用 Quaternary。
- Breadcrumb 分隔箭头必须与父级文字同为 Labels/Secondary，并首帧使用 `masks/asset-14.svg` 不透明面具；箭头左右视觉间距各 8px，不能先显示原稿低透明度中间态。
- Service Ticket 范围按钮默认使用 Fills/Tertiary、选中使用更强的 Fills/Primary；卡片固定 184px，高优先级保留标题/正文阅读区，通过收紧 Footer 区上下间距腾出空间。
- Service Ticket 范围按钮固定 36px 高，与 `All status` 控制一致。

## 共享优先

- 新页面先复用 token、图标、材质和交互模式；不在页面局部另建颜色、玻璃或动效体系。
- 通用颜色、主题、字体、字号、间距、圆角和动效：`design-preview/src/foundations/tokens.css`。
- 全站时间显示统一使用 `design-preview/src/foundations/time.js`：`0–9s` 为 `Just now`，`10–59s`、`1–59m`、`1–23h`、`1–6d` 使用单复数正确的相对时间，达到 `7d` 后显示本地 `YYYY/MM/DD HH:mm`。工程日志需要精确时间时使用同文件的 `formatClockTime()` / `createTimeLabel(..., {clock:true})` 显示本地 `HH:mm:ss`；页面不得另写时间格式。排序继续读取原始时间值，所有时间节点保留绝对 `title` 与 `<time datetime>`。
- 浅色主题使用等 RGB 中性灰：页面画布 `#EDEDED`、共享工作区面板 `#F7F7F7`；中性变量、玻璃 tint、控件填充、分隔线和次级文字不得带冷蓝偏。Home 的统计 / 业务数据卡仅在浅色使用纯白底。主面板不绘制内外描边，阴影固定为 `0 2px 3px rgba(0,0,0,.035) + 0 4px 9px -3px rgba(0,0,0,.05)`；深色面板材质与 1px 内描边保持不变。
- 动效由 `design-preview/src/foundations/motion.css` 统一提供，`src/shared.css` 自动加载；新页面、新组件和动态 DOM 不逐个补 transition。组件只声明默认与激活视觉值，禁止在页面/组件另写时长或缓动；JS 动画使用 `motion.js` 的 `motionDuration()` / `motionEasing()`。
- Figma 文字 styles 和节点绑定存于 `design-preview/design/figma/figma-type-source.json`，运行 `npm run sync:type` 生成 `src/foundations/type.css`。用 `data-type-style` / `typography.js` 绑定完整样式；禁止按字号猜字重。侧栏、tab、周期选择等的 `14/14 medium` 是 14px / 510，保留原稿行高和字距。
- 全局连续圆角统一在 `design-preview/src/foundations/geometry.css`：普通圆角矩形使用共享的原生 `corner-shape:superellipse(1.2)` 连续曲线，不改已有 `border-radius`、尺寸或布局。完整 `squircle`（指数参数 2）会明显收小视觉圆角，不能直接套用。该值是在真实 30px 卡片上并经用户确认的视觉选择，不是 Figma 参数的数值换算；Figma 的平滑度会延长切线，原生 `superellipse()` 始终限制在半径盒内，二者不能逐点精确匹配。不支持原生连续曲线时自然退回普通圆角。必须保留原稿圆形和胶囊形（含顶栏圆按钮、tab、搜索、侧栏菜单）。`geometry.js` 的 `preserveCornerProfile` 按原始半径和短边分类，半径达到短边一半时保留 `round`；玻璃各层继承宿主轮廓。正圆/椭圆也可用 `.wd-shape-round`；新页面必须加载共享文件。
- 标准头像使用 `.wd-avatar` / `design-preview/src/components/avatar.css`：1px 内描边与内部填充同色；深色使用以中心向四周扩散的 4px 径向阴影、不向下偏移，浅色完全隐藏外投影。缩写必须由 `.wd-avatar-label` 包裹并做 `0.5px` 光学下移；`createAvatar()` 根据尺寸写 `data-avatar-size` 档位，22–24px 为 9/10、25–32px 为 11/13、33px+ 为 14px。头像尺寸、描边、阴影与布局不变，页面不得重复字号补丁。
- 首页全部状态/图表卡片（30px）及右侧整体底板（10px）同样使用共享连续曲线，禁止为修正视觉大小退回 `round` 或添加 `.wd-corners-original` 例外。验收同时检查真实轮廓与半径数值，不能只检查 `border-radius`。禁止靠加大半径补偿；默认、hover、描边、投影共用曲线。
- Figma 颜色的原始双主题绑定保存在 `design-preview/design/figma/figma-color-source.json`，生成文件为 `src/foundations/colors.css`。颜色按变量 ID 与语义引用，不能根据深色十六进制值猜浅色。更新源数据后运行 `npm run sync:themes`；首页提取场景由 `scene-theme.js` 适配，新增语义组件直接用 token。
- 玻璃参数与分层：`design-preview/src/components/glass-material.css`；挂载和微光：`design-preview/src/components/glass-material.js`。
- 操作按钮统一使用共享标准按钮：`design-preview/src/components/button.css` 的 `.wd-button--pill` 配 `.wd-button--neutral`（中性玻璃）、`.wd-button--primary`（实心 Accents/Blue）、`.wd-button--danger-solid`（实心 Accents/Red）或 `.wd-button--gray-solid`（选中态中性灰实底）；固定 36px 高、左右 16px 内距、13px / 510。面板、菜单、表单与页面不得另写按钮颜色、圆角、材质或光晕，每个视图只保留一个主按钮。蓝 / 红 / 灰实底按钮共用同一套按主题分流的玻璃光学层：浅色保留已确认的高亮白 rim `0.60 / 0.34`、inner `0.46 / 0.24`、optical `0.36 / 0.18`；深色默认不能关闭，保持 rim `0.38 / 0.24`、inner `0.21 / 0.11`、optical `0.15 / 0.075`，hover / 键盘 focus 再增强共享 hover 光场和内侧边缘。不能把浅色高光规则无主题限定地覆盖到深色；主题选择只能由共享组件作用域控制，页面不得局部覆盖。
- 页面级全屏表单 / 确认弹窗必须使用 `components/modal-surface.css` 的独立 modal motion，不能复用搜索的纵向位移。遮罩复用搜索同等级 tint 与 blur，但作为独立层处理；当前入场节奏为遮罩 `220ms`、内容清晰化 `300ms`、窗口 Z 轴落位 `360ms`，不再统一等待半秒。**不得动画遮罩自身的 `backdrop-filter`、blur 半径或 tint 色值**：Chrome 在逐帧重建滤镜层时可能先显示渐亮模糊、最后合成成突然更深的黑层。最终 blur 与 `background-color` 必须从首帧固定，只允许遮罩整层使用 `opacity: 0 → 1` 和 `linear` 节奏快速淡入；`will-change` 只声明 `opacity`。`--wd-ease-modal-blur-in` 固定为 `linear`，不得恢复历史 `0px → 28px` 或黑度插值。弹窗沿屏幕 Z 轴从轻微放大的近端单调收拢到实际尺寸，内容 blur 前段下降较快、后段每级变化量递减并连续归零。退场时弹窗与背景继续共用 `420ms` 时间轴、同时开始并结束；背景第一帧即开始下降，前半段完成主要模糊消退，后半段继续小幅缓释。Add / Rename / Replace 使用 `640px` 窄版，其中 Replace 将旧设备信息与替换表单纵向排列、字段保持 2×2；只有复杂 Settings 使用 `1160px` 双栏，布尔确认弹窗为 `480px` 例外。所有弹窗先视口居中，再按档位上移：窄版 `80px`、宽版 `24px`，不得使用固定顶部位置。
- `createModalDialog()` 维护活动 modal 栈，不允许再使用单活动弹窗覆盖。子确认层可叠在 route-backed 设置窗上；子层打开时父窗暂时 `inert`，关闭后恢复并归还焦点。页面不得为了“设置窗上再确认”自绘遮罩或复制 Depth Reveal。
- 上述共享弹窗动效统一命名为 **Depth Reveal（景深浮现）**。所有现有和后续设置 / 确认类页面弹窗必须复用该效果：Add、Rename、Replace、Settings、Unbind 等统一通过 `createDialog()` 装配，不允许各自复制关键帧或退回搜索的纵向入场。
- 是 / 否确认层统一使用 `components/confirm-dialog.js` 的 `createConfirmDialog()`：`480px` 居中、语义图标底托、Cancel / 确认双按钮、Glass Surface 与 Depth Reveal。设备 Unbind、Site details Delete plant 与丢弃未保存资料、Service Ticket 的删除工单 / 删除回复 / 关闭或重开工单全部复用该组件。未点击 Cancel / Confirm 而由 Escape、遮罩或程序关闭时按取消处理并调用 `onCancel`；依赖选择控件回滚的调用方必须使用该回调。页面不得调用浏览器原生 `confirm()`、`alert()` 或 `prompt()`；`npm run check` 会静态拦截。
- 弹窗入场动画结束后不得立即移除 `data-entering` 或遮罩的 `opacity` 合成提示；只增加 `data-entered`。遮罩 `will-change` 只能保留 `opacity`。关闭时在同一任务中移除 `data-entering` 并设置 `data-closing`，从入场终态无跳变地切入退场。
- 设备设置、Rename 等可编辑弹窗必须在草稿相对初始值产生真实变化后才启用 Primary 保存按钮，改回初始值立即重新禁用；Add / Replace 继续按必填字段有效性判断。Primary 按钮禁用态仍为蓝底白字，只降低不透明度。
- 所有普通可编辑填充框共用 `components/edit-field.css` 的 `.wd-edit-field`：默认无边框 / 内阴影；深色默认、hover、focus 分别为主文字色 `8% / 11% / 13%`，浅色为 `Fills/Quaternary 8% / Fills/Tertiary 12% / Fills/Tertiary 12%`，浅色 focus 不得切回白色。全部直接输入、复合输入和 Select 触发器自动继承全局 `380ms` disclosure 动效；`motion.css` 只匹配 `.wd-edit-field` 语义类，不得维护 `.isw-number / .isw-wifi-field` 等页面类名白名单。字段内 input / textarea、当前值、placeholder、箭头和单位使用同一节奏。默认保留 `1px` 透明 outline，focus 只动画颜色并固定 `1px`，禁止浏览器默认 `2px` 蓝框。错误态使用语义红；页面身份标题可使用标题专用编辑表面，但必须保持同一 focus 规则并明确记录例外。共享字段动效变化必须运行 `npm run audit:motion`。
- Inverter settings 的 `Effective active-power limit / Limit source / PV curtailed` 只显示设备上报的 `ActivePower_Effective_Limit / ActivePower_Limit_Source / ActivePower_PV_Curtailed`。Setpoint、Export limit、电池能力或 PV 可用量变化不得在云端触发本地推导；点位缺失时显示 unavailable。四个 Dispatch RW 点、`DRM_SET 0/1/2` 与 firmware-pending 的 `Output_Capability_Mode` 以 [页面契约](./docs/INVERTER-SETTINGS.md) 和 `settings-options.js` 的单一契约对象为准。
- 页面头部右侧的图标+文字动作例外使用共享 `createPageHeaderAction()` / `.wd-page-action`：28px 高、左右 10px 内距、6px 图文间距、14px 图标、13px / 510；默认透明且无玻璃 / 描边 / 投影，hover / focus 才显示 `Fills/Tertiary` 浅灰胶囊并转主文字色。Plants `New plant` 与 Service Ticket `New ticket` 共用该变体，不得回到 36px 玻璃按钮或逐页另写。
- 所有搜索框直接复用 `createSearchField()`；放大镜默认 `Labels/Secondary`，hover / focus-within 才转 `Labels/Primary`。页面不得单独覆盖搜索图标颜色；页面级文字可读性 token 不得覆盖工具栏和共享搜索控件。
- `.wd-button--primary`、`.wd-button--danger-solid` 与 `.wd-button--gray-solid` 的文字和图标在深浅主题的默认、hover 和键盘 focus 状态都保持白色。浅色主题的共享 hover 控件文字变主文字色规则必须显式排除这些实底变体，不能把白字覆盖成黑字。
- 共享 36px 圆钮 hover / focus 时，宿主按玻璃圆钮 `1.07` 缩放，内部 `.wd-control-icon` 或直接 `.target-icon-art` 同步额外放大到 `1.06`，按下到 `1.12`；图标只做视觉 transform，布局盒和按钮命中区不变，释放及减少动态效果沿用共享玻璃节奏。
- 文本型浮层菜单统一使用 `design-preview/src/components/menu-popover.js` 与 `popover.css` 的 `.wd-menu` 内胆：有标题时面板顶部内距 20px、左右/底部 10px；无标题时自动加 `.wd-menu--no-heading`，顶部与底部均为 10px。标题 Footnote/Emphasized（13px / 590、次级色、左右 14px），行高 36px、14/14 medium（14px / 510）、胶囊 hover 与固定 20px 尾随勾选槽。顶栏 `Language` / `Appearance` / `WattDesk` 等紧凑菜单统一 200px 宽、30px 圆角；历史浮窗因完整层级路径保留最多 380px 外壳，但内部结构相同。不得为单个菜单另写宽度、行样式、勾选样式或材质变体；选中、hover、图标和文字均走共享状态。
- Plants 筛选主浮窗只保留 Company / Device / Connection / Running status 四类。Device 的最终名称与筛选顺序固定为 `Inverter / BMS / Heater`；电站可包含多个设备，表格按同一顺序以 `Inverter/BMS/Heater` 组合展示。Running status 固定为 `Attention / Unbound / Normal`，表格和筛选不能使用旧长名称。所有筛选组内的多选均采用并集：电站只要包含任一选中 Device，或命中任一选中 Connection / Running status，就应展示。工具栏入口打开时右缘与列菜单对齐；筛选条加号打开同一内容和交互的面板，但锚定在加号下方并以加号左缘对齐。主筛选浮窗为 `260px`，Company 条件浮窗为 `288px`；Device / Connection / Running status 的独立条件浮窗统一为更紧凑的 `208px`，保证选项单行且三项同宽。主浮窗高度随内容自适应且 hover 不位移；条件浮窗覆盖主浮窗内缘。一级、二级共用 `.wd-filter-menu` 的 20px 内距；Company 长列表必须复用 `.wd-scroll-feedback`，通过默认弹性模式传入 `content: secondaryBody`，获得与表格列表相同的 6/8px 圆角滑块、hover、拖动、上下越界回弹和回弹缩短，标题与搜索框保持固定。浮层内回弹空白必须透明，直接透出母玻璃，不能复用普通数据表的 `Backgrounds/Tertiary` 实底色块。Company 专用的左侧回收、加宽和行内间距必须限制在 `.plants-filter-options.is-company` 与公司行范围内，不能改变 Device / Connection / Running status 的共享内容线；这些普通条件组继续保留标准内缩。Company 列表左侧只保留约 `4px` 容器内距，层级每级 `12px`；展开按钮与复选框同为 `16px` 方形，箭头为 `12px` 且两者垂直中心对齐，名称与默认滑块至少保留约 `8px` 间距。Company 支持玻璃搜索框和 15 节点三态公司树，名称使用 `Footnote/Medium`、可换行、无横向滚动，滚动条距卡片右缘约 `4px`；hover 有意图延迟。只有 Connection / Running status 条件显示 18px 不透明状态图标，表格 Status 同样使用不透明掩码，表格内 Status 图标与文字间距为 `4px`；Company / Device 不显示选项图标或数量。顶层公司选中后只显示一个汇总 chip。复选框只即时筛选、不关闭浮层；点击条件名称才应用并关闭。已应用筛选条使用 `Backgrounds/Tertiary Elevated` 实底，深色为 `#3A3A3C`，浅色为纯白，保证整条在斜向渐变面板上都有边界；chip 使用 `Fills/Secondary`，不得出现偏粉或偏紫的透明叠色；`Clear` 固定在右侧并跨多行垂直居中。表头与表体使用两个同步列宽的表；表头位于数据滚动区外并透明显示父面板背景，表体独立滚动，不得用实色底或 `backdrop-filter` 掩盖滚动内容。浅色表头继续使用与主面板相同的底色。工具栏本身保持透明。搜索字段的绘制层级必须高于筛选条与表头，让玻璃投影完整覆盖下方表面，不能在交界处形成浅边。工具栏筛选项 / 列修改蓝点为 `7px`。刷新按钮在转圈反馈的同时清除全部筛选、恢复默认列显隐与默认 `Last update` 降序排序；Company 列默认隐藏，live 数据加载不得自动显示它；搜索词与收藏状态不随刷新清除。列可视性使用 Eye / Eye Closed 图标，`Plant type` 不再列出。共享搜索框嵌入浮层时清除按钮必须保持 18px 并垂直居中，外层 `.popover` 的通用按钮样式只能作用于直接子按钮。实现与回归见 `src/pages/plants/index.js` / `plants.css`、`src/components/popover.css`、`tests/verify-plants-filters.cjs`。
- Plants 筛选条加号打开的面板会固定初始视口位置；新增条件导致加号重新排版时，主面板不得跟着移动，二级条件浮窗仍按当前类目行定位。
- Device / Connection / Running status 小浮窗的选项内容使用约 `20px` 标准左内缩；选项按钮内部再保留 `8px` 文字左内距，复选框、文字和 hover 背景均不得贴住左边缘。调整只改变水平内缩，保持浮窗原宽度和底部位置。
- Plants 二级筛选浮窗的垂直位置以第一个可选项对齐一级类目行，而不是让二级标题与类目对齐；Company 的搜索区高度也计入偏移，顶部空间不足时按共享 12px 视口边距夹紧。
- 状态图标必须同时挂基础绘制类 `.plants-icon` 和 `--icon-mask`；只设置状态色和尺寸不会产生图标。掩码生成必须把所有导出 `fill-opacity` / `stroke-opacity` 归一为 `1`，不能只替换常见的 `.7`，`asset-64.svg` 的 `.3` 也要处理，否则 Attention 红色会被削淡。
- 浮层开合与图表载入：`design-preview/src/foundations/motion.js`；首页装配：`design-preview/src/pages/home/home.css` / `src/pages/home/index.js`。
- 所有浮窗默认锚定触发元素（Glass Surface + 实时跟随）：菜单、popover、日期/时间、历史、图表菜单、tooltip 等统一走 `design-preview/src/components/popover.js` 的 `registerPanel()`，打开、滚动（document 捕获阶段，覆盖嵌套滚动区）、缩放和视口变化都重新测量；调用方不得缓存坐标或另写滚动监听。触发元素一半以上离开视口时关闭。全屏搜索等真正的模态层除外。
- 所有可点击的锚定浮层触发器统一使用共享 `toggle(anchor, open)`：同一触发器第一次点击打开，面板已经由该触发器打开时再次点击只调用共享 `close()` 收起，第三次点击重新打开。顶栏 Language / Appearance / WattDesk、Recent activity、Home 图表与日期、Plants 筛选 / 列 / 追加筛选、设备更多操作、Site details 自定义下拉 / Owner actions、Statistics 周期以及 Service Ticket 状态 / 电站 / 工单与回复操作都遵守该契约；不得在页面里先无条件 `close()` 再立即打开，也不得各自复制状态判断。由 hover / focus 驱动的 tooltip、输入 `@` 自动出现的选择器和面板内部控件不属于同一触发器开合，不强行改成点击关闭。
- 全局 toast（收藏、刷新、周期、预览操作等短反馈）统一固定在视口顶部。数据页显示时先排除隐藏的旧页面，再读取当前可见 `.wd-page-breadcrumb-current` 的真实 rect，以标题中心减 toast 实际高度一半写入 `top`；上下内距固定 `8px`、左右 `18px`。CSS `top:70px` 只作为没有页面面包屑时的回落，不得继续把它当作所有页面标题的固定中心。页面级 toast 以视口中心 `left:50%` 对齐；只属于某个局部内容区域的提示才通过 `toast(message,{centerWithin:element})` 按目标元素实时中心对齐。Inverter settings 的保存、恢复和校验提示使用同一个共享 toast，不得增加页面级尺寸或动效变体；不能偏移到右侧设置面板。不得再用 `calc(50% + 140px)` 或固定像素猜测中心，也不得在页面局部改回底部或另造通知浮层。文字使用共享 `Footnote/Medium`。Glass Surface 必须在控制器创建时预挂载。入场时宿主保持 `opacity:1`，只让 toast 从上方 `4px` 下落入位、内部文字淡入，使用 `--wd-motion-panel` / `--wd-ease-panel`；退场时不得只淡文字或等到最后才隐藏玻璃，必须让宿主连同文字从 `opacity:1` 同步淡到 `0`、整体上浮 `4px`，使用 `--wd-motion-panel-exit` / `--wd-ease-hover-out`，结束后才隐藏。不得单独对 `.wd-glass-fill` 的 opacity / backdrop-filter 做过渡。减少动态效果时立即切换。
- 工作区标签支持按住拖拽排序，统一由 `design-preview/src/components/workspace-tabs.js` 管理；拖动跨过邻居时即时重排并做 FLIP 过渡，释放后吸附到最终槽位，拖拽本身不得误触标签切换。键盘用 `Ctrl/Cmd + Shift + ←/→` 等价重排；键位、焦点、活动标签及路由在拖动中保持不变。标签集合、顺序、活动标签、路由参数和页面快照使用 `sessionStorage` 的 `wattdesk.workspace.v1` 恢复；URL 优先，关闭浏览器标签页后清空。标签去重按规范页面位置而不是标题或电站 ID：Plants 列表只允许一个；同一电站的 Overview、Devices、Site details 或不同子系统可分别存在；完全相同的页面只保留第一个并合并活动重复项的视图。`Add` 在已有 Home 时只激活原 Home，没有 Home 时才创建临时 Home；临时 Home 导航到已有目标后关闭。同名不同页面必须显示页面上下文；切换或关闭 dirty tab 使用统一 `Discard / Stay` 确认。标签内前进/后退栈、来源标签关系和业务草稿不持久化。
- `Recently visited` 与左上角历史浮窗共用同一份全局访问归档，各工作区标签的访问都写入这里；顶栏后退 / 前进仍是标签内独立历史，二者不能混为一体。条目必须保存 `{route, params}`，电站详情展示为 `Plants / <电站名>`，父级与分隔符用 Labels/Secondary，最后一级用 Labels/Primary；首页行和浮窗共用 `components/history-path.js`，整条路径必须可读，不能只显示父级或依赖 tooltip。`/` 左右必须通过共享内距保留可见空格，不能依赖会被 flex 吞掉的原始空白。空间不足时优先保留紧邻末级的父路径，先缩短单页标题；只有父级加最小可读末级仍放不下时才丢弃更早层级。首页历史行的 hover / 键盘 focus 必须在整条路径上绘制一条连续下划线，不能让各片段或分隔符形成断口。左上角 Recent activity 按钮是历史浮窗的同一开合触发器：浮窗已打开且 `aria-expanded="true"` 时再次点击必须调用共享 `close()` 收起，不能先关闭再重新打开；第三次点击再打开，并始终保持触发按钮状态与可见浮层一致。
- 可见滚动反馈统一使用 `design-preview/src/components/scroll-feedback.js` / `.css`：需要上下越界回弹的数据列表和浮层列表使用默认弹性模式，并传入实际滚动内容节点；无需回弹的固定滚动区显式传 `elastic:false`。页面只提供滚动宿主、视口、内容节点和内外距，不得复制 DOM、监听器、局部时长，也不得再新建 `.wd-scrollbar` 或原生 `::-webkit-scrollbar` 样式。列表轨道底部保留 `10px` 安全留白；浮层轨道按内容区留约 `4px`。回弹面默认透明，直接透出母面板或 Glass Surface，不能出现与宿主不连续的独立白色或 `Backgrounds/Tertiary` 实底条；只有确实需要独立表面的场景才通过 `--wd-scroll-pull-surface` 显式覆盖。普通滚动和滑块必须跟手：滑块在下一帧读取最新 `scrollTop`，回弹过程中也不得暂停同步；弹性状态下反向滚动必须立即清除 pull 并把当前滚轮事件交还 viewport，禁止继续 `preventDefault` 造成页面停住。轨道滚轮按 `deltaMode` 将行/页增量换算为像素，不能把每格滚轮固定当成 `1px`。当前使用方为 Plants 表格、Company 筛选树、Service Ticket 列表、两类 Service Ticket 回复输入和 Inverter settings 左右栏。
- 共享滚动滑块颜色使用 `--wd-scroll-feedback-thumb-color` / `--wd-scroll-feedback-thumb-hover-color`，默认分别映射 Labels/Tertiary 与 Secondary。嵌套在内容可读性覆盖中的滚动区若不应继承加深后的文字色，必须在宿主显式映射全局 `--wd-figma-labels-tertiary` / `--wd-figma-labels-secondary`；Service Ticket 回复输入按此处理，确保与详情主滚动条一致。
- Service Ticket 小卡片的像素点阵按主题取色：深色使用白色，浅色使用共享 `Labels/Secondary` 深色 ink，确保在 `#EDEDED` 表面和卡片底部都清晰可辨；FlipCard glare 与编号胶囊扫光继续使用白色光效。默认与离开后仍不得保留静态点阵、倾斜或反光，点间距、展开和清理逻辑不变。
- 全屏搜索的入场与退场互为反向：结果面先走、搜索框随后、背景遮罩最后；退场一律向下位移并淡出。遮罩的模糊必须比内容更晚收完，使用 `--wd-motion-search-veil-out` / `--wd-motion-search-veil-delay`，不能与内容共用短时长；遮罩只淡出颜色和模糊，不对元素自身做 `opacity` 退场。
- 控件文字与图标联动使用 `design-preview/src/components/control-states.css` / `control-states.js` 的共享状态；周期选择等控件 hover / focus 时图标和文字同时变主文字色，不能只改其中一个。
- 统计周期胶囊使用共享日期选择组件：文字与日历图标默认 Labels/Secondary，hover / 键盘 focus 同步变为 Labels/Primary；宽度随实际文字和预设/自定义范围自动调整，不能固定宽度或裁切。刷新按钮右缘与下方图表卡片右缘固定对齐，胶囊只向左增长，间距 10px。日期选择器的预设为 Today、Yesterday、Last 24 hours、Last 7 days、Last 30 days、This month、Custom range，输入 Start date / End date 并以 Apply 提交；不得恢复旧 `Custom date range…` 入口。
- 图标、Logo 和字体使用 Figma 原始导出素材，保留来源信息；禁止近似替换、Unicode 图标和重画字形。临时远程素材链接不得作为正式运行依赖。
- 修改共享参数前检查全部使用处、深浅主题和状态；同步 `DESIGN-SYSTEM.md`，不能只修一个截图。

## 玻璃与控件状态

- 正式玻璃方向用 `figma`：保留 **Fill + Shadow 底层 + Glass Effect 高光层**。暗色外轮廓与窄白色内亮边分开绘制，不能合并成整圈亮描边或大片白渐变。
- 光学参数共享，局部只决定形状与尺寸；禁止每个组件各写一套玻璃。弃用的 `liquid` 对比已从运行代码移除；正式统一为 `figma`，不得恢复组件级材质分叉。
- 浅色玻璃与深色共用分层，但有独立主题参数。浅色以原稿四层中性底色为基础，按最新反馈压灰底色、保留细白亮边，使用柔和悬浮投影与短距离接触阴影表现厚度；全部统一由材质 token 控制。修改浅色参数不能改变已确认的深色材质。
- 图表和普通数据卡片按设计使用普通表面，不自动玻璃化。原始材质参数见 `design-preview/design/figma/glass-source.json`。
- hover / focus 同时反馈文字与图标：侧栏文字统一用主题主文字色（深色下纯白），禁止变彩色；中性图标也变为主文字色，原始彩色图标保留彩色。通知及其他玻璃控件中的中性图标必须实际变白，不能因 SVG 内置透明度仍显灰；浅色主题使用对应主文字色。
- 未选中 tab 默认 Labels/Tertiary，仍可点击；hover 恢复原始图标与主文字色，不按 disabled 处理。选中侧栏导航无额外描边和阴影。
- 账户名称默认使用 Labels/Primary；双箭头默认 Labels/Secondary，账户 hover / 键盘 focus 时必须与姓名、头像一起切到 Labels/Primary。工具栏及图表三点菜单用圆形高亮。
- 主题切换按钮：鼠标点击后不得残留 hover / 主色；普通 DOM 焦点恢复 Labels/Secondary，只有键盘 `:focus-visible` 保持 Labels/Primary。
- 前进/后退等中性图标控件：可用默认 Labels/Secondary，hover / focus 为 Labels/Primary；不可用为 Labels/Quaternary，不响应高亮或激活。用真实 disabled 或 aria-disabled 表示，后者还须阻止点击及键盘激活。

## 动效边界

- hover 进入使用 `240ms`（快起缓收），离开使用 `360ms`（柔和退场），两者共用共享变量与缓动；一般只改变颜色、背景、下划线和光晕，不移动、缩放、旋转或改变控件及文字尺寸。禁止 `transition: all`。
- 带圆角背景的列表行如果使用颜色淡出，首末单元格的圆角必须从默认状态起持续存在；hover / focus 只切换背景，不能让圆角随状态提前撤销并在淡出期间露出直角。
- 图标状态遮罩的 `::before` / `::after` 和宿主文字、图标必须共用同一节奏，渐入渐出，不能瞬间切换、闪一下或出现黑灰中间态；伪元素选择器不能写进 `:is()` / `:where()` 的参数列表，否则整条规则会被丢弃。`Add tab` 等图标按钮不得再叠加 `filter: brightness()` 之类的局部提亮 hover。
- 明确例外：前两张可点击状态卡的内部箭头可在 hover 时向右上移动 2px 并平滑复位；卡片本体保持原位。不得扩展为全站 hover 位移。
- 玻璃 hover / focus 增强表面与底缘亮度，只让指针附近的一段边缘和内部跟随光斑变化，不能整圈发白；浅色与深色分别使用材质 token，圆钮由共享材质自动识别。黑色/白色 hover 边缘参数、贴边和圆钮细节以 `DESIGN-SYSTEM.md` 为准。
- 玻璃深层反馈只属于可交互宿主，由共享材质自动继承：普通玻璃宿主 hover `1.025` / 按下 `1.065`，正圆宿主 hover `1.07` / 按下 `1.18`，按下起点快速、松开缓慢回落；缩放锚定宿主物理中心。纯展示、无跳转的玻璃表面通过 `createGlassMaterial({surfaces:[{interactive:false}]})` 标记为 `.wd-glass--static`，保留材质与指针光晕但 hover / 按下都不缩放；不得在页面局部写 `transform:none`。按钮、tab、日期控件和可点击卡片默认继续缩放，不逐个声明。复合容器（`.wd-glass-chrome` 整组、`.wd-glass--surface` 弹窗/浮层）不整体缩放，只有内部独立玻璃控件响应，避免点击面板任意位置带动整块卡片。新组件不手写缩放值或延迟。
- 分类折叠使用高度与透明度，支持中途反向；原稿实心箭头随点击平滑旋转 90°，与折叠共用时长/缓动，不瞬间换图。维护 `aria-expanded`、`aria-controls`、隐藏和不可聚焦状态。
- 点击浮层可轻微缩放和淡入淡出，采用非线性缓动；不等待动画结束才响应输入。
- 刷新仅在点击后让图标转一圈，期间防重复触发，容器不旋转。图表首次进入可视区轻量载入，坐标轴、标题、数值不跳动，不循环或伪装成实时数据。
- CSS 和 JavaScript 动画均遵循 `prefers-reduced-motion`；不得留下不可见数据或阻塞操作。
- 载入占位是共享组件能力：只给真实等待的区域挂 `data-skeleton`，由 `components/skeleton.js` 统一挂载；侧栏、顶栏、标签与已可用内容直接显示。当前命名 profile 为 `chart / status / links / text / service-card / table / organisation / organisation-tree`；复杂卡片必须使用与真实内容坐标匹配的专用 profile，不能把零起点 `text` 直接覆盖到有内距和多种槽位的卡片。`140ms` 内就绪不得绘制骨架，超时后单次扫光并平滑换回内容；骨架不得改变圆角、描边、玻璃或布局，减少动态效果保留静态骨架但不扫光。禁止页面逐卡写骨架、循环 Loading 或伪造进度。
- 深浅主题统一通过 `theme-controller.js` 切换：620ms 非线性整页交叉淡入，包括 SVG、渐变和材质；首次载入不播放，连续切换以最后一次操作为准。减少动态效果时立即切换，旧引擎使用有限的颜色过渡；禁止全页反色或 `transition: all`。

## 交付检查

- 核对默认、hover、focus、选中、禁用/加载（适用时）及深浅主题。
- 快捷入口和 View all 在 hover / focus 显示下划线；快捷入口区左右各内收 20px；图表卡片用 Separators/Vibrant。
- 阴影不被裁切；滚动到底的底部留白以单独布局文档为准，不在本文件或组件规范里另定 32px；仍检查 1545×1252 与基准 1920×1080。
- 使用与改动匹配的检查和真实浏览器验证；共享视觉修改需截图。脚本和运行方法见 `DESIGN-SYSTEM.md`。
- 验证按影响范围分层。单个页面或单个板块的局部 CSS / DOM / 交互微调，默认只运行 `npm run check`、对应页面的专项测试和一次真实浏览器截图；使用 `npm run test:file -- tests/verify-<page>.cjs` 运行单套件，不默认执行 `npm test`。
- `npm test` 是串行启动全部 54 个 Playwright 套件的发布级检查，耗时较长，不自动执行。日常页面和共享视觉调整统一使用 `npm run check`、受影响的页面专项、必要的共享消费方专项、构建和截图；只有用户明确要求完整回归时才执行 `npm test`。用户已明确表示完整回归太耗时，不得再把它当作默认发布前步骤。
- 全量测试运行期间如果代码又发生变化，旧进程的结果已不代表当前工作树；应停止旧进程，先完成修改，再按分层规则选择最终检查，避免无意义地等待失效结果。
- 当前是设计预览：URL 路由、深链接和刷新已接入；Home、认证流程、Plants 列表 / Overview / Devices / Site details、Fault & warning、Service Ticket、Cell balance、Module balance、Device track、Your teams 与 Inverter settings 均有页面实现。受控测试 API 已覆盖多条真实读取、权限、上传和页面写操作；production、正式权限、未登记设备命令和硬件完成态仍未授权，反馈必须如实说明。
