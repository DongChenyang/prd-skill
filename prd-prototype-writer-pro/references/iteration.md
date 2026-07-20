# Skill 自我迭代机制（prd-prototype-writer-pro）

Scope 限定本 skill。术语/流程晋升写入 **当前 active profile** 的 `domain-glossary.md`，不写死行业。

---

## 1. 流程概览

```mermaid
flowchart LR
  subgraph triggers [触发]
    T1[用户纠正]
    T2[PRD 修订记录]
    T3[重复 3 次]
    T4[新名词或新流程]
  end
  subgraph log [记录]
    L1[corrections-log.md]
    L2[CHANGELOG.md]
  end
  subgraph promote [晋升]
    P1[prd-style / prototype-style]
    P2[profiles/active/domain-glossary]
    P3[SKILL.md]
  end
  T1 --> L1
  T2 --> L1
  T3 --> L1
  T4 --> L1
  L1 --> P1
  L1 --> P2
  P1 --> L2
  P2 --> L2
```

---

## 2. 事件与动作

| 事件 | 动作 |
|------|------|
| 用户纠正写法 | 记入 [corrections-log.md](corrections-log.md) |
| 定稿 PRD **规则级** 变更 | 同步通用 `prd-style` / `prototype-style`（仅方法论） |
| **新增专业名词** | 术语候选 → 晋升至 **`profiles/{active}/domain-glossary.md`** |
| **新增/变更专业流程** | 流程候选 → 同上 **标准流程摘要** |
| 同一项 ≥3 次 | 晋升正文 + [CHANGELOG.md](../CHANGELOG.md) |
| 一次性指令 | 不写入 |
| 公司模板变更 | 写入当前 profile 的 `prd-overrides` / `prototype-overrides` / `profile.yaml` |

---

## 3. 晋升判定

| 判定 | 条件 |
|------|------|
| **应晋升** | ≥2 次复现；或用户确认「标准叫法 / 固定流程」 |
| **暂不晋升** | 单次临时命名、未定稿 |
| **冲突** | 以最新定稿 PRD 为准；旧条目标废弃 |

名词表字段：名称 | 英文码 | 一句话 | 来源  
流程：Mermaid 简图 + 指向项目文档

---

## 4. Session 结束自检

1. 可复用 **写法规则**？→ 通用 references  
2. **新名词/流程**？→ 当前 profile `domain-glossary.md`  
3. 先写 corrections-log；晋升正文前可征求确认  

---

## 5. 版本

Skill 版本见 CHANGELOG，与单份 PRD、与 profile id **无关**。
