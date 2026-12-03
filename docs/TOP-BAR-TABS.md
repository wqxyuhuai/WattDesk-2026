# 顶栏工作区标签：功能、交互与接入

更新：2026-12-02。适用入口 `/home?glass=figma`；`/home.html` 会规范到 `/home`。本文记录当前**设计预览**的真实能力与后续接入约束；交互与视觉规范以 [DESIGN-SYSTEM.md](../DESIGN-SYSTEM.md) 为准，URL 规则见 [ROUTING.md](./ROUTING.md)，组件 API 摘要见 [COMPONENTS.md](./COMPONENTS.md)。

## 1. 边界

- 已实现标签条本身：新增、关闭、切换、按住拖拽排序、标题截断、横向滚动、连续关闭、键盘操作、状态快照、深浅主题与减少动态效果；顶栏后退 / 前进可在各标签内恢复已访问的路由。
- 当前 Home、Plants 列表 / 详情 / Devices / Site details、Inverter settings、Service Ticket、Cell balance、Module balance、Device track 与认证流程有真实页面内容；test 模式可接入已登记的测试 API。`/plants/:id/faults`、`/plants/:id/logs` 与 `/plants/:id/tickets` 分别是 Fault & warning、System log 和 Service tickets 的真实 route-backed Modal，不是工作区标签，也不能被关闭标签逻辑当作独立页面；Statistics 等其余尚未注册 route view 的页面继续使用共享 Coming soon。
- 侧栏导航、首页快捷入口和详情内返回是在**当前激活标签内**切换内容；“Add tab”、Plants 列表行、Service Ticket 卡片和自动建站 `?` 提示中的 `setup` 可以新建标签，后者创建并激活对应详情标签。
- 标签唯一性按 `pathForRoute()` 的规范页面位置判断。Plants 列表无论筛选参数如何只有一个标签；同一电站的 Overview、Devices、Site details、设置和不同 `subsystem` 是不同页面，可以分别存在；完全相同的页面不再重复创建。
- 标签条至少保留一个标签：只剩一个时隐藏并禁用关闭按钮，`remove()` / `closeActive()` / 键盘路径都不能把它删空。
- URL 路由与深链接已接入：地址栏跟随当前激活标签，刷新/复制链接恢复当前页面；标签顺序、活动标签、路由参数和滚动快照在当前浏览器标签页的 `sessionStorage` 中恢复，关闭浏览器标签页后清空。认证、测试权限和部分读写已接入受控测试 API；production、正式权限与未登记设备能力仍未授权，不得把测试能力写成生产能力。

## 2. 代码入口

| 文件 | 职责 |
|---|---|
| `design-preview/src/components/workspace-tabs.js` | 标签状态、DOM、布局、增删切换、动画、键盘与焦点 |
| `design-preview/src/components/workspace-tabs.css` | 标签、关闭按钮、横向滚动、tooltip 的视觉结构 |
| `design-preview/src/foundations/motion.css` | 标签颜色、图标、X 显隐和布局槽位的共享动效 |
| `design-preview/src/components/icons.js` | 彩色图标与中性图标识别、原始素材和透明遮罩 |
| `design-preview/src/layouts/app-shell.js` | 组合顶栏容器、Add 按钮和标签组件 |
| `design-preview/src/pages/home/index.js` | 页面级业务装配：路由切换、快照保存/恢复、玻璃表面挂载 |
| `design-preview/tests/verify-home.cjs` | 默认状态、宽度、图标、连续关闭、主题等回归检查 |
| `design-preview/tests/verify-workspace-tabs.cjs` | 多标签鼠标拖拽、双向换位、活动标签/URL 保持与键盘等价操作 |
| `design-preview/tests/verify-workspace-tab-guard.cjs` | tab 切换 / 关闭的未保存拦截、Stay / Discard、临时 Home 与焦点恢复 |
| `design-preview/tests/verify-workspace-persistence.cjs` | 多标签刷新恢复、URL 优先、标签顺序、活动标签及 Plants / Service 滚动快照 |
| `design-preview/tests/verify-workspace-live-persistence.cjs` | 真实测试 API 电站标签冷启动标题竞态、稳定 ID、顺序、标题与活动标签恢复 |

依赖方向仍是页面 → 外壳/组件 → 基础，组件不引用首页节点 ID。外壳通过 `workspacePanelId` 把页面面板 ID 传给标签组件；标签只在收到 `panelId` 时输出 `aria-controls`。

## 3. 公共 API

```js
const tabs = createWorkspaceTabs({
  container,       // 标签条外部容器，需位于顶栏
  addButton,       // 已存在的 Add 按钮
  createIcon,      // 图标工厂，外壳传入共享 createIcon
  panelId,         // 标签控制的面板 ID；省略时不写 aria-controls
  onSelect,        // 切换完成后同步页面
  onBeforeSelect,  // 切换前处理
  onBeforeClose,   // 关闭前拦截，返回 false 可保留标签
  onClose,         // 标签关闭后清理业务状态
  onMount,         // 标签节点挂载后
  onUnmount,       // 标签移除前/后清理资源
  captureState,    // 为当前激活标签生成快照
  restoreState,    // 用快照恢复页面
  onStateChange,   // 标签增删、切换、更新、排序后通知页面持久化
  onEmpty,         // 异常空标签条时的防御兜底，不是正常关闭流程
  mountTab         // 每个标签节点的挂载钩子，用于玻璃等
});
```

回调也可在建后赋值，页面当前采用这种方式：

```js
tabs.captureState = () => ({route, home: homeSnapshot()});
tabs.restoreState = snapshot => restore(snapshot);
tabs.mountTab = tab => glass.addSurface({host: tab, radius: 18});
tabs.onUnmount = tab => glass.removeSurface(tab);
```

实例方法：

| 方法 / 属性 | 作用 |
|---|---|
| `add(state)` | 新建标签、插入 DOM、完成布局与入场动画，并激活 |
| `hydrate(states, activeId)` | 刷新启动时一次恢复多个标签；跳过入场动画与逐标签页面切换，由页面层随后渲染当前 URL |
| `find(route)` | 按 route 找标签，找不到返回 `null` |
| `update(tab, changes)` | 合并状态并更新 route、标题、图标；文字/图标做淡出淡入 |
| `updateTitle(tab, title)` | 只更新文本标题，仍受 28 字符上限 |
| `activate(tab)` | 激活标签；切换前保存当前快照，再恢复目标快照 |
| `move(tab, index)` | 将指定标签移动到新的零基索引；返回是否实际换位，可用于测试或程序化排序 |
| `remove(tab)` / `closeActive()` | 关闭指定标签或当前标签 |
| `captureCurrent()` | 保存当前激活标签的页面快照 |
| `layout()` | 按容器可用宽度重新计算标签槽位 |
| `active()` / `activeId` | 当前标签节点 / 当前标签 ID |
| `tabs` | 只读数组副本，顺序即界面顺序 |
| `destroy()` | 移除监听、tooltip 和标签列表 |

标签状态字段：

```js
{
  id: "home-2",       // 唯一、稳定；仅用于区分和测试
  title: "Home",      // 展示标题；产品层只保留一个 Home
  kind: "home",       // "home" | "route"
  route: "home",      // 当前内容路由标识
  iconFile: null,     // 原始图标文件名；null 使用 Home 图标
  snapshot: {...}     // 页面自行定义并负责恢复的内容快照
}
```

## 4. 当前交互规则

### 新增

- 初始只有一个 `home-1`，不预置 Plants、示例标签或其他占位。产品页面只允许一个 Home。
- 点击 Add 时若已有 Home，只激活原 Home 并提示 `Home tab is already open`；只有当前完全没有 Home 时才创建临时 Home。临时 Home 导航到已有页面后关闭。
- 新标签继承首页默认快照，不会复用前一个标签的编辑状态。
- 新增标签前先按“插入后”的标签数量算出最终平均槽位，再创建并插入节点；既有标签在首帧直接采用该槽位，不得先按旧平均宽度绘制、再补一次宽度过渡。新标签只做从 `0` 到最终槽位的展开动画，Add 按钮随槽位连续移动，不是整格瞬跳。
- 入场动画是本次操作中唯一的宽度动画。`is-entering` 只保留文字/背景反馈，`is-resizing` 让既有标签禁用 `flex-basis`、`width` 与内边距过渡；不能同时让新标签 WAAPI 与既有标签 CSS 宽度过渡各跑一条曲线。
- 入场开始前读取一次布局并固定零宽起点，避免某些视口先绘制一次完整槽位。验收读取 `getComputedStyle(tab).width` 判断布局，不用含玻璃按压缩放的 `getBoundingClientRect()` 冒充宽度回归。
- `--wd-motion-tab-in: 280ms`，曲线 `--wd-ease-tab-in`；减少动态效果时立即完成。

### 关闭

- **标签条至少保留一个标签。** 只剩一个标签时，关闭 X 不显示、不可聚焦，关闭按钮设为 disabled；`remove()`、`closeActive()`、Delete / Backspace 等所有关闭路径都不得删空标签条。不能一边允许关闭、一边用 `onEmpty` 再补一个 Home。
- 关闭 X 默认随标签 hover / focus 淡入；触控或键盘聚焦时同样可操作。
- X 的 18px 圆形底和 8px 图标共享 hover 进入 `240ms` / 离开 `360ms` 的颜色过渡；hover 时底色使用主文字色、字形使用画布色（深色白底深字，浅色黑底白字），背景与字形同时渐变，不能先换底色再换字色。
- X 是真实 `button`，不使用描边模拟；键盘 focus 只显示设计规定的 focus 样式，不应出现异常 outline。
- 关闭激活标签：优先激活右侧标签，没有右侧则选左侧；只剩一个时直接拒绝关闭，不进入关闭动画，也不触发 `onEmpty`。
- 关闭非激活标签不改变当前内容。
- 每个标签独立保存快照：路由、首页滚动位置、搜索文本和周期；切换后恢复。
- 宽标签且未压缩时，关闭节点做宽度、内边距、透明度和 5px 退场动画；关闭中的标签临时解除 58px 最小宽度，避免卡顿后瞬移。
- 压缩或溢出时，指针仍在标签条内关闭任意标签：冻结剩余标签的布局宽度与 `scrollLeft`，使下一个标签及其 X 移到原指针位置，支持同一位置连续关闭。移出标签条后才解除冻结并恢复自适应宽度。
- 溢出时为被关闭槽位保留尾部占位，防止滚动范围缩小时 `scrollLeft` 被浏览器夹紧导致整排跳动。
- 冻结布局宽度读取 `offsetWidth`，不是受页面缩放影响的 `getBoundingClientRect().width`。

### 切换与导航

- 点击标签、Enter 或 Space 激活标签。
- 左 / 右方向键在当前标签间循环切换；Home / End 跳到首 / 尾；Delete / Backspace 仅在有多个标签时关闭当前标签，只剩一个时不响应。
- 侧栏点击只调用 `update/activate` 更新**当前标签内容**，不调用 `add`；因此不会无端多出标签。
- Plants 列表行和自动建站 `?` 提示中的 `setup` 调用 `openRouteInNewTab()`：先保存当前标签，再创建并激活详情标签，原 Plants 标签保留；命名电站使用名称，自动建站但资料未全的电站标签标题为 `?`。`Back to Plants` 激活来源列表标签并关闭当前详情标签。直接刷新进入且没有来源标签时在当前标签内返回 Plants。
- `openRoute()` 与 `openRouteInNewTab()` 在创建前先按规范页面位置查找已有标签；命中时直接激活已有标签。若当前来源是通过 `Add` 新建的临时 Home，则激活目标后关闭该 Home，不能留下两个看似相同的标签。
- 命中已有标签时显示轻量 toast `Already open — switched to the existing tab`。若调用带业务参数（例如 Attention 筛选），激活后同时把已有标签更新到请求参数；普通侧栏点击且无参数时保留原标签状态。
- 同名但不同页面必须显示可见上下文，例如 `Battery Modules · Overview`、`Battery Modules · Devices`；同一上下文仍重复时补充设备或子系统短尾标。页面后缀优先保留，基础标题过长时在中间省略。
- 切换前先 `captureCurrent()`，目标标签有快照时先恢复，再触发 `onSelect` 同步外壳与面板。
- 标签内容切路由时，旧文字和图标先渐出（110ms），提交新内容后再渐入（220ms）；快速连续点击用 token 取消过期切换，避免旧路由覆盖新路由。
- 日期周期选择属于页面状态而不是标签切换：点击预设只更新日期面板草稿，必须点击 `Apply` 才提交主周期标签；测试和文档不能把“点预设即提交”当成最终交互。
- 侧栏顶部的后退 / 前进只作用于**当前激活标签**的页面历史，不新建或切换标签；通过 `replaceState` 同步地址栏到恢复后的路由。每个标签独立维护路由历史：新标签从 Home 开始；进入新路由会截断该标签的前进分支；后退 / 前进按当前位置恢复该标签的 Home 内容、当前标签标题与侧栏选中态。浏览器 Back/Forward 由 URL 驱动当前标签内容。
- 后退 / 前进没有可去记录时使用真实 `disabled`：按钮为 Labels/Quaternary、不响应鼠标和键盘、也不产生 hover 放大；离开端点和切换标签后必须即时重算。关闭标签时同时清理它的历史，不能把旧标签的记录带给剩余标签。
- 顶栏后退 / 前进是当前标签内的浏览位置；`Recently visited` 与左上角历史浮窗则是所有标签共享的访问归档。任一标签打开页面或电站详情都会更新公共归档，切换另一标签后仍能看到相同内容。公共归档条目带完整 `params`，详情显示为 `Plants / 电站名`，不能退化成只有 `Plants`。

### 排序

- 在任意标签主体按住鼠标或触控笔水平拖动超过 `4px` 后进入排序；按在关闭 X 上仍执行关闭，不启动拖拽。
- 指针跨过其他标签中心时立即交换位置，邻居以 FLIP 位移到新槽位；被拖标签保持在指针下方并提升层级，不能停在槽位中间或复制出第二个卡片。
- 拖动只改变顺序，不自动激活被拖标签；当前活动标签、页面内容、URL 和快照保持原样。释放后吸收到最终槽位，并抑制同一次手势尾随产生的 click，不能误切换或误关闭。
- 标签条溢出时，指针进入左右 `28px` 边缘区域会逐步横向滚动；释放后恢复常规自适应布局。
- 标签顺序、活动标签和标签快照变化后统一通知页面层做防抖持久化；拖拽过程中的中间顺序可以多次通知，但最终写入以最后一次顺序为准。
- 同一电站不同页面不按 `plantId` 粗暴合并。例如 Overview 与 Devices，或两个不同 `subsystem` 的 Overview，其规范 URL 不同，应各自保留标签；重复打开完全相同的规范页面时才切换已有标签。
- 键盘焦点在标签上时，`Ctrl/Cmd + Shift + ←/→` 将标签向左/右移动一位；焦点留在同一标签，polite live region 报出新位置。普通方向键继续只负责切换标签。

### 刷新与会话级持久化

- 存储键固定为 `wattdesk.workspace.v1`，使用 `sessionStorage`，并写入显式 `version: 1`。它只属于当前浏览器标签页；普通刷新、同标签同源导航会保留，关闭浏览器标签页后自动清空。
- 保存内容为有序标签数组、`activeId` 和 Home / Route ID 计数器。每个标签只保存稳定 `id`、`route`、`params`、展示标题、图标、页面快照；不序列化 DOM、监听器、动画、浮层或 Map。
- 快照保存当前页面已有能力：Home 滚动 / 搜索 / 周期，Plants 列表与详情滚动，Service Ticket 列表与详情滚动。滚动事件使用防抖写入；`pagehide`、`beforeunload` 和页面隐藏时再同步刷新当前标签快照。
- 切换标签、键盘切换、关闭标签、关闭当前标签以及带未保存内容的页面内跳转都必须先调用当前 route view 的 `hasUnsavedChanges()`。有未保存内容时使用共享确认弹窗，动作为 `Discard / Stay`；Stay 后保持原标签、原内容和焦点，Discard 后才执行目标动作。
- 当前 URL 是刷新后的最高优先级来源。若 URL 命中已保存标签，激活该标签；若 URL 指向未保存的可恢复页面，新增对应标签并激活；若 URL 无法识别，继续显示明确的 not-found，不能静默回 Home。恢复与再次持久化前按规范页面位置去重，保留第一个槽位；若被删除的是活动重复项，把其最新 `{route, params}` 和页面快照合并到保留项，并重映射 `activeId`。
- 恢复前必须校验路由、参数和资源：未知路由、不存在的电站 ID、刷新前仅存在内存中的本地工单 ID 会被剔除。`/service/new` 不持久化草稿；当前 URL 为 `/service/new` 时可以重新创建空白编辑页。
- live 电站、工单等需要异步加载标题的资源，冷启动时不能把“尚未解析完成”误判为无效并丢掉标签。已持久化的有效标题必须先保留原 `id`、顺序和 `activeId`，后台数据回来后再原位更新标题；只有标题缺失或明确记录为 `Plant not found` / `Ticket not found` 时才剔除。禁止因为 URL 先恢复而把原标签重建为新的 `route-N`。
- 标签内前进 / 后退栈、`newTabOrigins` 的来源标签关系和未提交业务草稿不持久化。刷新后保留页面集合、顺序、活动页面和滚动快照，但顶栏前进 / 后退从头开始。
- 标签 ID 计数在恢复后按已有最大编号校准；新增 Home 或 Route 标签不得重复 ID、跳号，也不得复用已关闭标签的身份。
- 存储不可用、内容损坏或无法解析时直接回退到当前 URL 的单标签启动；持久化失败不能阻塞页面、路由或标签操作。
## 5. 标题、宽度与滚动

- 标签外层高度 36px，文字使用 `14/14 medium`；标签内容左右内边距 14px。
- 单标签宽度按可用空间计算，范围为 **58–180px**；能放下时优先到 180px，而不是固定 120px。
- 标签之间及标签与 Add 之间的间距为 5px。
- 标题最多保留 28 个字符；超出容器时用省略号，hover 或键盘 focus 320ms 后显示完整标题 tooltip。
- 完整标题通过独立 `role="tooltip"` 浮层显示，超出视口时左右夹紧；标签同时关联 `aria-describedby`。
- tooltip 以标签为锚点，不在打开时缓存坐标：页面或标签条滚动、窗口与 `visualViewport` 变化时逐帧重测；标签超过一半离开视口或关闭时收起，不能停在原位置。
- 可用宽度不足以让每个标签保持 58px 时，标签条进入 `is-overflowing`，保持 58px 可读宽度并允许横向滚动，不继续压缩字号或内容。
- 横向滚动区隐藏滚动条但保留滚轮/触控板/键盘可访问性；滚动到激活标签时保证其可见。
- 标签宽度变化使用共享布局槽位过渡（当前 `--wd-motion-tab-out`，约 220ms），不是 `transition: all`；时长以 `motion.css` token 为准，不在组件层另写。

### 宽度接入原则

- 新页面若沿用本组件，保持 `58–180px` 和 5px gap；不要在页面层另写一套标签宽度。
- 若业务确需更大上限，先核对设计稿和全部状态，再改共享常量与测试，不能只改一个截图。
- 无论标签多少，Add 按钮始终在标签列表后方；容器剩余空间不足时可横向滚动。
- 标签总宽度已占满可用空间时，Add 按钮固定在标签条最右侧，不随新标签从 0 展开而左移回弹。实现为占满状态下让标签列表填满剩余宽度（`is-slot-filled`）；未占满时仍按内容自然增长，Add 随标签右移。
- 验收占满状态时逐帧记录 Add 的 `getBoundingClientRect().x`：点击前、入场首帧、动画结束必须一致；未占满状态则确认 Add 只单调右移，没有反向跳动。

## 6. 图标规则

- 彩色素材（Plants、Service ticket、Statistics 等）在默认、hover、选中时保留原色。
- 灰色中性素材（Cell balance、Module balance、Device track、Organisation、Teams、User 等）在选中 / hover 时改为当前主文字色遮罩；深色为纯白，浅色为主墨色。
- 原 SVG 可能带 `fill-opacity="0.7"`，直接当遮罩会把白色削成灰色。因此中性图标使用 `home-assets/masks/` 下的不透明同形副本，由 `npm run sync:masks` 生成，不能手改颜色或按截图猜值。
- 中性图标列表集中在 `icons.js` 的 `neutralIconFiles`；新增素材必须先判断是彩色还是中性，再入表。
- 图标尺寸 18×18px，不因状态改变大小、位置或旋转。
- 状态遮罩与文字必须同步渐入渐出，不能瞬间切换或闪一下；`Add tab` 也不得用 `filter: brightness()` 之类局部提亮，颜色状态统一交给共享遮罩和 token。

## 7. 玻璃、圆角与主题

- 每个标签挂载同一套 Figma 玻璃表面；新增时 `mountTab` 注册，移除时 `onUnmount` 注销，不能复制一套局部材质。
- 标签圆角沿用共享 `--wd-radius-medium`（18px），关闭圆钮是 50%。不因 Squircle 实现修改半径。
- 连续曲线由共享 `geometry.css` 处理，标签默认走原稿轮廓；不得为视觉补偿新增例外或改变尺寸。玻璃 hover、按压缩放、圆钮识别和复合容器静止均由共享材质继承，标签层不另写。
- 深色和浅色分别使用主题 token；图标、文字、X、玻璃和 tooltip 都需在两种主题下检查。
- 所有颜色与透明度过渡使用共享 hover 进入 `240ms` / 离开 `360ms` 与共享缓动；减少动态效果时立即切换，不留下不可见内容。

## 8. 可访问性

- 列表 `role="tablist"`，标签 `role="tab"`，选中态 `aria-selected="true"`。
- 标签通过 `aria-controls` 关联工作区面板；面板为 `role="tabpanel"`，并以标签 ID 关联。
- 仅激活标签可由 Tab 键进入（`tabIndex=0`），其余为 `-1`；方向键切换并把焦点移到新标签。
- 关闭按钮有 `aria-label="Close <title> tab"`，非激活标签的关闭按钮从 Tab 顺序移除。
- 标签有稳定可访问名称：Home 标签为 `Home tab`，不随重复标题或内部 ID 改变。
- 每个标签声明重排快捷键；标签条通过隐藏说明关联鼠标拖拽和键盘替代方式，换位结果由 polite live region 公布。
- tooltip 通过 `role="tooltip"` 和 `aria-describedby` 暴露，不替代可操作按钮的文本。

## 9. 真实项目接入清单

1. **先定语义**：侧栏是同一标签内的页面导航，还是新标签入口。默认按前者；已有 Home 时 `Add` 只激活原 Home，没有 Home 时才创建临时 Home；Plants 列表行与自动建站 `?` 提示中的 `setup` 是已确认的详情新标签入口。
2. **路由与内容绑定**：`route` 与 `params` 统一映射到页面组件和规范 URL；标签切换不能只换标题而内容或地址栏未同步。规则见 [ROUTING.md](./ROUTING.md)。
3. **每标签独立状态**：搜索、滚动、筛选、表单草稿、图表周期等都要进 `snapshot`；不能共享一个全局页面实例。
4. **唯一 ID**：由业务层生成稳定 ID，禁止重复；展示标题与内部 ID 分离。
5. **生命周期**：新增时注册玻璃/图表/事件；关闭或路由销毁时在 `onUnmount`、`onClose` 清理，防止监听器和 WebGL/图表实例泄漏。
6. **关闭策略**：关闭标签要同步清理缓存和异步请求，并让地址栏回到新的激活标签；`onBeforeSelect` / `onBeforeClose` 统一拦截未保存变更，使用共享 `Discard / Stay` 确认。
7. **最后一个标签**：标签条至少保留一个标签；只剩一个时关闭入口隐藏并禁用，所有关闭路径都返回且不进入动画，`onEmpty` 只在真正出现空标签条时作为防御兜底，不能被当作“关了再补一个”的正常流程。
8. **持久化**：按上述 `sessionStorage` 契约恢复标签集合、顺序、活动标签与安全快照。不得把权限数据、附件二进制、未提交草稿或标签内导航栈写入会话存储；接入云端工作区后再另定跨设备同步规则。
9. **权限与后端**：设备命令、统计查询、账户权限等必须有真实 API 契约；标签层只负责导航和状态，不伪造业务结果。
10. **回归**：保留现有 `node tests/verify-home.cjs`，并新增真实鼠标坐标的连续关闭、路由恢复、主题和键盘用例。

## 10. 推荐回归用例

- 初始只有 `home-1`，没有 Plants 占位。
- 已有 Home 时重复点击 Add 只激活原 Home；关闭 Home 后再次点击 Add 才创建一个新的 Home。
- 达到溢出阈值后标签条可横向滚动，Add 仍在最后。
- 标签已占满可用宽度时点击 Add，加号位置从首帧到动画结束不变；未占满时只向右连续移动，不得左移回弹。
- 侧栏点击不新增标签，只更新当前标签内容。
- Plants 行点击和自动建站 `?` 提示中的 `setup` 各新增一个详情标签；自动建站电站标签名为 `?`。返回列表关闭详情标签并恢复来源列表。无来源标签时在当前标签内返回，不创建额外标签。
- 关闭激活标签后优先选中右侧；只剩一个标签时关闭按钮不存在，尝试关闭不会改变标签数量。
- 压缩状态下，指针不动连续关闭两个标签，第二个 X 位于原指针位置。
- 指针移出后宽度恢复自适应，Add 位置连续。
- 长标题出现省略号，hover 320ms 后显示完整 tooltip。
- 用真实指针将首个标签拖过多个邻居到末尾、再拖回首位；顺序正确，活动标签和 URL 不变化，释放后无残留 `translate` 或拖拽 class。
- 拖动结束后同一次手势的 click 不切换标签；拖动中关闭按钮不响应为拖拽目标。
- 多标签刷新后顺序、活动标签、URL、Plants / Service 滚动位置保持一致；新增标签 ID 连续；当前 URL 与旧活动标签冲突时 URL 优先。
- 打开已有 Plants 列表时激活原标签；从 `Add` 新建的 Home 进入已有 Plants 后，目标标签激活且临时 Home 关闭。
- 完全相同的详情页重复打开不会增加标签；同一电站的 Overview 与 Devices 可以同时存在，刷新后不会被按电站 ID 合并。
- 同名不同页面的标签显示各自上下文；关闭其中一个后，剩余标签移除不再需要的上下文。
- 在 Site details 或工单中修改但未保存时，切换到其他标签或关闭当前标签均出现 `Discard / Stay`；Stay 保留当前 DOM 和焦点，Discard 后目标动作才执行。
- 已有标签被重新打开时显示轻量 `Already open` 提示；带筛选的业务入口在激活已有 Plants 后应用新的筛选 chip 与 URL。
- 旧会话含重复 Home 或重复完全同页标签时，刷新后只保留第一个并恢复正确的活动页面。
- `Ctrl/Cmd + Shift + ←/→` 可换位，焦点留在原标签，live region 更新位置。
- 中性图标选中时为纯白（深色）/主墨色（浅色），彩色图标不变灰。
- X hover 使用共享 hover 时长渐入渐出，无异常描边；focus 状态可见且符合主题。
- 浅色、深色、减少动态效果下均可用，阴影未被裁切。
