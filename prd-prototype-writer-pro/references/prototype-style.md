# HTML 原型输出风格与要求（通用层）

目录名、是否必出 C 端/后台、viewport **以当前 active profile**（`profile.yaml` + `prototype-overrides.md`）为准；缺项回退 [templates/defaults.yaml](../templates/defaults.yaml)。

原型是否必选由 `handoff.prototype_mobile` / `handoff.prototype_admin` 决定。须与 PRD §4 / AC 及研发移交映射一致。

---

## 1. 仓库目录（读 profile）

**兜底约定**（`paths` + `layout.versioning: flat_module`）：

```
{模块或版本}/
├── docs/                    # PRD、接口契约、研发移交映射、配图
└── prototype/               # HTML 原型
    ├── index.html           # 导航入口（必选，若交付原型）
    ├── demo/                # 移动端 / C 端（若 handoff.prototype_mobile）
    └── admin/               # 后台宽屏（若 handoff.prototype_admin）
```

若 profile 指定 `layout.versioning: version_folder`：最外层每个文件夹 = 一个版本快照；跨版本须 **整包复制** 再改，禁止直接改旧版源文件。

| 规则 | 说明 |
|------|------|
| `docs/` / `prototype/` | 名称可被 `paths.*` 覆盖 |
| `prototype/index.html` | 本包导航入口 |
| 相对路径 | PRD 截图列写相对本模块/版本的路径 |

### 1.1 原型子结构（通则）

```
prototype/
├── index.html
├── demo/
│   ├── index.html
│   ├── css/common.css
│   ├── js/demo-nav.js, mock-data.js, storage.js, …
│   └── …
├── admin/
└── scripts/take-screenshots.mjs   # 可选
```

Handoff 见 [templates/handoff-bundle.md](../templates/handoff-bundle.md)。

---

## 2. 移动端 / C 端 demo

### 2.1 视口与布局

| 项 | 约定（可被 profile 覆盖） |
|----|---------------------------|
| 视口 meta | `width=device-width, maximum-scale=1.0, viewport-fit=cover` |
| 手机框 | `.phone-shell`；默认宽 **390**、min-height **780** |
| 页面 | `.page`；有 Tab 时含 safe-area |

### 2.2 设计 Token

用 CSS 变量集中定义主色/文字/分割线；**禁止**页面内散落硬编码色值。具体色值可由项目主题或 profile 指定；无指定时可用中性示例：`--primary`、`--text`、`--sub`、`--line`、`--bg`。

### 2.3 图标与导航

- 图标：Iconify 或项目统一图标库
- 演示侧边栏：`data-demo-nav` + 分组注册全部状态页
- **每个 PRD 功能点 / 关键状态** 应有 nav 项或 query 变体 URL

### 2.4 状态变体（URL query）

示例：`?status=pending_pay`、`?login=out`。详情页 JS 读 query 渲染。

### 2.5 Mock

| 文件 | 职责 |
|------|------|
| `mock-data.js` | 初始数据 |
| `storage.js` | localStorage |
| body `data-seed-*` | 自动灌数 |

---

## 3. 后台 / 宽屏原型

当 `handoff.prototype_admin: true` 时 **必须** 交付 `admin/`（或 profile 指定路径）。

| 项 | 约定 |
|----|------|
| 视口 | 默认 **1440×900** |
| 截图 | 导航上下文 + 完整表格 |
| 列表 | 筛选 + 表格 + 分页占位 |

---

## 4. 弹窗与 Sheet

重要弹窗：独立 HTML 或默认可打开；截图场景可默认打开态。

---

## 5. 与 PRD 对齐

- 文案、状态枚举与 PRD §4 一致
- 研发移交映射：`demo/*.html` → 客户端 pagePath；`admin/*.html` → 后台路由

---

## 6. 截图

命名：`PRD-配图-{模块}-{页面}.png`  
`screenshots/README.md`：AC 映射 + 生成命令。可选 Playwright 脚本。

---

## 7. 原型自检

- [ ] `prototype/index.html` 可导航到全部需验收页
- [ ] 按 handoff：移动端 / 后台原型已交付
- [ ] 关键状态有 query 变体（若适用）
- [ ] 文案与 PRD 一致；移交映射已更新
