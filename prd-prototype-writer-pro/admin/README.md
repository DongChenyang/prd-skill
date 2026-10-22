# PRD Writer Pro · 配置管理台

本地 Web 工具，用于可视化管理 `prd-prototype-writer-pro` Skill 的 Profile 配置。直接读写 `profiles/` 目录，与 Cursor Agent 零协议改动。

## 功能

- **Dashboard**：当前激活配置、初始化完成度、快捷操作
- **配置列表**：激活 / 复制 / 重命名 / 删除；「新建配置」内嵌四轮初始化
- **Profile 编辑器**：YAML 表单 + Markdown 预览 + PRD/术语文件上传 + 术语流程表 CRUD
- **预览中心**：Handoff 清单、PRD 模板预览、视口模拟
- **规范沉淀**：Agent 纠正与术语候选的记录（高级，日常可忽略）

## 启动

```bash
cd prd-prototype-writer-pro/admin
npm install
npm run dev
```

浏览器打开 **http://127.0.0.1:5173**

- 前端：Vite (5173)
- API：Hono (3847，仅 localhost)

## 与 Agent 的边界

| 操作 | 管理台 | Agent |
|------|--------|-------|
| 初始化 / 编辑 Profile | ✓ | ✓ |
| PRD 智能提取 | 规则辅助 + 指令 | 主力 |
| 编写 PRD / 原型 | ✗ | ✓ |

配置完成后，在 Cursor 中使用：

```text
@prd-prototype-writer-pro 按当前配置编写 XXX 的 PRD
```

## 安全

API 绑定 `127.0.0.1`，文件访问限制在 skill 目录内，禁止路径穿越。
