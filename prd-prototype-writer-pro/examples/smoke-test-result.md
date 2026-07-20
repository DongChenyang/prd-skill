# Smoke Test · prd-prototype-writer-pro v0.1.0

日期：2026-07-17

## ① 无 active → init 门禁

| 检查 | 结果 |
|------|------|
| 初始无 `profiles/active` | PASS |
| Hub 要求读 init-guide、停止写业务 PRD | 由 SKILL.md 门禁条款覆盖 |

## ② 快速初始化（都用默认）

| 检查 | 结果 |
|------|------|
| 生成 `profiles/default/` | PASS |
| `profiles/active` = `default` | PASS |
| 作者兜底「产品团队」、状态「待审核」 | PASS |

### 用 default profile 生成的范围表示例

| 项目 | 内容 |
|------|------|
| **作者** | 产品团队 |
| **状态** | 待审核 |

| 纳入（本期） |
|--------------|
| 示例模块·列表页：展示与筛选 |
| 示例模块·详情页：关键字段只读展示 |
| HTML 原型：`prototype/demo` + `prototype/admin`（handoff 全开） |

## ③ 残缺 profile 运行时兜底

| 检查 | 结果 |
|------|------|
| 规则：缺字段读 `templates/defaults.yaml` 并提示 | 已写入 init-guide + SKILL.md |
| 不中断写 PRD | 约定 PASS |

## 隔离

| 检查 | 结果 |
|------|------|
| `prd-writer` 仍存在且含原角色内容 | PASS |
| 通用层 references/templates/SKILL 无「董晨阳/无人车/营销柜」 | PASS |
| 行业词仅在 `_examples/smart-community` | PASS |

## 结论

Hub + profile + defaults 可用；首次真实用户若希望再走问答，可删 `profiles/active` 或说「重新初始化」。当前冒烟后留下 `active=default` 便于直接试用。
