# Handoff Bundle 交付清单

路径名与是否交付各件以 **active profile** 的 `handoff` / `paths` 为准；下表为结构示意（defaults 全开时）。

```
{模块或版本}/
├── {docs_dir}/
│   ├── PRD-*.md
│   ├── 接口契约-*.md          # 若 handoff.api_contract
│   ├── 研发移交映射.md         # 若 handoff.handoff_map
│   └── screenshots/           # 可选
└── {prototype_dir}/
    ├── index.html             # 导航入口
    ├── demo/                  # 若 handoff.prototype_mobile
    └── admin/                 # 若 handoff.prototype_admin
```

## 交叉引用检查

- [ ] PRD **作者 / 状态** = profile（或缺省 defaults）
- [ ] 关联文档链到契约与移交映射（若启用）
- [ ] §4 截图列相对路径或 【待补充】
- [ ] 按 handoff 交付移动端 / 后台原型
- [ ] 移交映射覆盖原型页面与关键状态

## 文档职责

| 文档 | 写什么 | 不写什么 |
|------|--------|----------|
| PRD | 产品行为、流程、AC | 完整 REST 字段表 |
| 接口契约 | 路径、入参出参、枚举 | UI 文案 |
| 研发移交映射 | 原型 → 实现路径 | 业务规则重复粘贴 |
| prototype | 可点击交互 | 生产逻辑 |
