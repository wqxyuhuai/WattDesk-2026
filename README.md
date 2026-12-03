# WattDesk

当前交付是 WattDesk 设计预览，使用原生 HTML、CSS 和 JavaScript。Home、认证、Plants、Service Ticket、Cell balance、Module balance 与 Device track 等页面均可直接打开和刷新；深浅主题、玻璃、字体、圆角及控件反馈共用一套基础。默认使用本地 stub，已登记的测试 API 可覆盖登录、Plants / 详情 / 设备 / Site details、通知、Energy trend、Service Ticket、Cell balance、Module balance 与 Device track 等已登记边界；生产 API、正式权限和未登记硬件能力仍未接入。

线上预览：<https://wattdesk-preview.carlwang.cn/>（Cloudflare 从 `master` 构建，发布流程见 [发布与部署](./docs/DEPLOYMENT.md)）。

```powershell
cd design-preview
npm run dev
```

打开 [本地首页](http://127.0.0.1:4173/home?glass=figma)。`/` 与 `/home.html` 会规范到 `/home`；Plants 为 `/plants`，电站详情为 `/plants/:id`。运行网页无需安装第三方依赖。检查环境见 [运行说明](./design-preview/README.md)。

## 开发与新对话阅读入口

先读 [AGENTS.md](./AGENTS.md) → [项目地图](./docs/PROJECT-MAP.md) → [全站设计与交互规范](./DESIGN-SYSTEM.md) → [项目当前状态](./docs/PROJECT-STATUS.md)。这些文件包含继续开发所需的规则与边界，不依赖聊天记录。

| 文档 | 用途 |
|---|---|
| [项目地图](./docs/PROJECT-MAP.md) | 总览、唯一标准入口、清理与交接流程 |
| [架构与扩展约定](./docs/ARCHITECTURE.md) | 目录职责、数据边界、增加页面的方法 |
| [站点路由与 URL](./docs/ROUTING.md) | 规范路径、刷新还原、深链接回退与新增路由步骤 |
| [组件手册](./docs/COMPONENTS.md) | 实际 API、颜色、文字、玻璃、卡片等的用法 |
| [用户要求记录](./docs/USER-REQUIREMENTS.md) | 明确要求、最新修正与不能回退的事项 |
| [顶栏标签规范](./docs/TOP-BAR-TABS.md) | 功能、API、交互、可访问性与真实接入清单 |
| [经验与防回归](./docs/LESSONS-LEARNED.md) | 已发生问题、根因、修复与开工检查 |
| [整理记录](./docs/CLEANUP.md) | 清理范围、备份与验证结果 |
| [更新记录](./CHANGELOG.md) | 面向发布的功能、动效与验证摘要 |
| [发布与部署](./docs/DEPLOYMENT.md) | 线上地址、Cloudflare 配置、手动发布与验证 |

历史业务规划在 `docs/history/`，不作为当前视觉值或已实现功能的依据。
