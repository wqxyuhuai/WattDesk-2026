# WattDesk 登录 / 注册预览

## 入口

| 页面 | URL |
|---|---|
| 邮箱登录 | `/login` |
| 密码确认 | `/login/password` |
| 找回密码 | `/forgot-password` |
| 找回密码兼容直达 | `/forgot-password/verify` |
| 密码重置完成 | `/forgot-password/complete` |
| 账户类型选择 | `/register` |
| 个人账户资料 | `/register/private` |
| 专业账户 · 公司 ID | `/register/professional` |
| 专业账户 · 公司信息 | `/register/professional/company` |
| 专业账户 · 管理员资料 | `/register/professional/profile` |
| 注册完成 | `/register/complete` |

## 结构与复用

- `screens.js` 是认证路径与标题的唯一映射，`pages/home/routes.js` 和路由专项测试共同消费。
- `index.js` 是一个共享认证状态机；各步骤只复用同一套表单、按钮、选择器、弹窗和页面转场。
- 视觉使用全站 token、`createStandardButton()`、`.wd-edit-field`、`createSelectControl()`、`createModalDialog()`、`createScrollFeedback()`、共享玻璃和原 Figma 导出 logo / 图标。
- 认证页位于同一 SPA 外壳中，但显示时隐藏主工作区和侧栏/顶栏，避免把已登录工作区状态带入未登录页面。
- 登录、密码确认与找回密码使用无外层卡片的居中单列表单，不显示左侧插画；注册相关页面保留左侧品牌与插画区。页面背景为纯 `--wd-canvas`，不使用蓝色渐变。
- 注册页左侧卡片使用用户导出的透明 Figma 插画 `home-assets/auth/register-art.png`；中性灰渐变、`22px / 30px` 标题和蓝色 WattDesk 强调文字由 CSS / DOM 生成。卡片内不重复 logo，站点 logo 保持在登录页相同的全局左上角位置。卡片桌面最大宽 `500px`，右侧表单保持登录页的 `360px`；注册页不显示营销说明、占位 note、分栏线或 preview footer，内容到按钮统一保留更宽间距，移动端隐藏左卡。
- 桌面左卡高度上限为 `700px` 并上移 `32px`；浅色使用中性灰渐变，深色切换深灰卡片、浅色文字和更深投影，插画不反色。账号类型默认无描边，选中态使用更深的中性填充；步骤条按设计稿使用人物、信息、账户图标及三步标签，当前与前序步骤均高亮，连续强调线按 `1/3 → 2/3 → 全宽` 增长，说明文案各步保留。专业注册三个步骤的标题顶部基线一致；Company ID 和 Company info 可固定底部操作区，管理员资料步骤不使用内部字段滚动，优先一屏展示并允许按钮下移。管理员资料页 `Position + Telephone` 使用等宽两列，其他过长字段用整行。`Use WATT01...` 提示和公司 Logo 上传入口已移除。
- 桌面居中认证页统一使用 `620px` 舞台、约 `360px` 表单列和 `472px` 最小舞台高度；`--auth-content-shift:-104px` 是唯一定位入口，所有页面先垂直居中再统一上移。顶栏在视口内左右撑开，品牌字使用 `Title3/Emphasized`，不显示 Preview environment 标签。输入框使用 `.wd-edit-field--adaptive`，Select 使用 `variant:"adaptive"`，按钮保持全圆端胶囊。
- `/login` 默认显示 Email、Password、协议选择与提交按钮，登录成功后只保存测试 Token 并进入 Home；`/login/password` 复用同一表单作为兼容直达页。两者标题均为 `Sign in to WattDesk`，不显示 `WATTDESK ACCOUNT`、说明段；`/forgot-password` 默认完整展示 Email、Code、New password、Confirm password、`Get code` 与 `Back to sign in / Reset password`；`Get code` 使用共享 Primary Glass 紧凑按钮并固定在 Email 输入框右侧，空邮箱或错误格式时禁用，合法后调用测试接口并启动倒计时，`/forgot-password/verify` 复用同一表单作为兼容直达页。邮箱在失焦时显示格式错误；新密码与确认密码按线上规则校验。找回密码删除 kicker、说明段和 preview note，完成态也不恢复 kicker 或说明。协议选择使用共享 `selection/check-circle.svg` 圆形选择图标。
- Terms of Use 使用 Wattsonic Legal Statement 的真实公开内容（2026-03-30），Privacy Policy 使用 Wattsonic 官网 2025-04-27 版本。两个弹窗继续使用共享标准标题图标，默认关闭按钮使用共享 `tab-close.svg`；正文使用 `createScrollFeedback({elastic:false})`，底部操作固定在弹窗内，`Agree` 会同步勾选触发它的协议行。登录页底部包含版权、Download APP、Cloud Version 2.0.1、公安备案与 ICP 链接；footer 统一字号与较深次级色，Download APP 使用原始二维码资产并显示 WattDesk 文字。
- 法律弹窗的滚动轨道位于正文之外；`Disagree` 会清除触发页面的协议勾选。认证字段滚动区预留左右轮廓空间；公司 ID 输入满六位后自动查询一次，成功直接进入下一步，失败只显示一处内联错误。Country Select 使用共享 `searchable` 模式：默认以淡色 placeholder 显示 `Select country`，focus 后占位消失、触发框直接进入输入状态并即时过滤；浮层内不再放第二个搜索框。弹层与触发框同宽左对齐，并以约 `320px` 的固定最大高度和共享滚动反馈展示国家列表。管理员资料页不使用内部字段滚动，按钮允许下移以保持一屏展示，`Position` 与 `Telephone` 同一行等宽。

## 行为边界

- 所有字段校验、步骤切换、密码显隐、验证码倒计时、法律弹层与完成状态都真实执行；认证动作只经 `services/repositories/auth.js` 调用 WattDesk 测试 API。`tests/verify-auth.cjs` 使用 mock API 覆盖登录、找回密码、个人/专业注册、请求 payload、错误态、协议弹层和窄屏布局。
- 线上校验规则：邮箱必须符合格式；新密码至少 `6` 位并同时包含大小写字母和数字；确认密码必须一致；公司 ID 固定 `6` 位数字；性别 wire value 为 `Mr.=1 / Ms.=2 / Mx.=0`。
- 公共认证请求使用 `skipBootstrap:true` 与 `retryAuth:false`。公司查询、国家列表、验证码、重置和注册都不会为了复用测试会话而先自动登录。
-
- 登录只保存 Access / Refresh Token，不保存密码；密码、验证码和其他表单值不进入工作区快照。
- 自动化不得随机创建账户、发送真实验证码或重置真实密码；真实测试接口只做必要的无副作用只读验证。
