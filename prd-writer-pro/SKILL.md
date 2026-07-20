---
name: prd-writer-pro
description: 通用产品需求（PRD）与 HTML 原型撰写 skill：首次须初始化行业/公司 profile（支持跳过并用内置兜底）；含范围表、Mermaid、功能点表、AC、Handoff、自我迭代。在用户提及 prd-writer-pro、初始化 PRD 配置、编写/修订 PRD、交互原型、接口契约或研发移交时使用。与个人定制 skill「prd-writer」相互独立。
---

# PRD Writer Pro

通用 Hub：**先检测 profile，再按需加载**。配置仅存本 skill 目录 `profiles/`，不写用户项目仓（除非用户明确要求）。

与智慧社区专用 skill `prd-writer` **互不修改、相互独立**。

---

## 门禁：Profile

1. 读取 `profiles/active`（若存在，内容为 **中文配置名称**）
2. **若不存在** → 只执行 [references/init-guide.md](references/init-guide.md)，**停止写业务 PRD**
3. 若存在 → 加载 `profiles/{配置名称}/`；缺字段用 [templates/defaults.yaml](templates/defaults.yaml) 补齐并提示

用户说「都用默认 / 快速初始化」→ 按 defaults 生成 `profiles/默认产品配置/` 并写入 `active`。

---

## 工作流（已初始化）

1. 读 `profiles/{active}/profile.yaml` + `role.md`
2. 读 `domain-glossary.md`（按业务域；可为空骨架）
3. **写/改 PRD** → 优先 `profiles/{active}/prd-template.md`（若无则 [templates/prd-skeleton.md](templates/prd-skeleton.md)）+ [references/prd-style.md](references/prd-style.md) + `prd-overrides.md`
4. **原型** → [references/prototype-style.md](references/prototype-style.md) + `prototype-overrides.md`（第 4 轮约定）+ [templates/handoff-bundle.md](templates/handoff-bundle.md)
5. **结束** → [references/iteration.md](references/iteration.md)；术语/流程候选写入当前配置或 [references/corrections-log.md](references/corrections-log.md)

未跑完第 3/4 轮时：用户说「补充 PRD 模板」「补充原型规范」→ 只执行 [init-guide](references/init-guide.md) 对应轮次。

---

## 按需加载

| 任务 | 读取 |
|------|------|
| 无 active / 初始化 | init-guide.md + defaults.yaml |
| 身份与交付物 | profiles/{active}/role.md + profile.yaml |
| 行业术语 | profiles/{active}/domain-glossary.md |
| 写 PRD | prd-template.md（优先）+ prd-style.md + prd-overrides.md |
| 做原型 | prototype-style.md + prototype-overrides.md |
| 补充模板/原型规范 | init-guide 第 3 / 第 4 轮 |
| 纠正与沉淀 | iteration.md → corrections-log / profile glossary |

---

## 硬性规则（摘要）

- 作者 → **配置**；状态固定兜底 **待审核**（init 不问）；handoff / 路径缺省 → **defaults.yaml**
- 配置用 **中文名称**（目录名 = 配置名称，一眼能看懂）
- 范围章 **仅单列纳入**
- §4 多步骤 → 表格内 HTML `<ol>`
- 冲突：**Swagger/契约 > 接口 PRD > 业务 PRD**
- 异步告知类：**可关闭、不影响已成立业务事实**
- 流程图中状态枚举与核心字段须 **中英双语**
- `_examples/` 只读；勿直接设为 active（应先复制）

---

## 输出自检

- [ ] 已有 active profile（或本回合刚完成 init）
- [ ] prd-style 自检通过；作者/状态来自 profile 或 defaults
- [ ] 原型与 handoff 开关一致
- [ ] iteration：是否有新名词/流程待写入当前 profile glossary

---

## 附加资源

| 文件 | 用途 |
|------|------|
| [templates/defaults.yaml](templates/defaults.yaml) | 全局兜底 |
| [templates/profile/](templates/profile/) | init 复制源 |
| [profiles/_examples/smart-community/](profiles/_examples/smart-community/) | 形态示例（只读） |
| [CHANGELOG.md](CHANGELOG.md) | Skill 版本 |
