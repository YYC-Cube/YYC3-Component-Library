---
'@yyc3/ui': minor
---

新增 5 个 S3 入库件（KB-UI 素材管线 · AST 抽取 → 剥离 → 契约化 → 基座重建）：

- **ConfirmDialog**：纯受控确认对话框，default/warning/danger 三变体（替代 window.confirm）
- **SearchBox**：Input+Button 搜索组合，Enter 与按钮双触发
- **BottomNav**：移动端底部导航，纯受控 activeId/onItemClick，角标支持
- **VirtualList**：零依赖虚拟滚动列表（含冻结卷已知缺陷修复：句法括号、窗口行绝对定位），暴露 calcWindow 纯函数
- **ThemeSwitcher**：受控主题分段切换，options 可注入（缺省 light/dark 与 @yyc3/theme 明暗模式对齐）

质量：新件测试 31 用例，istanbul 定向覆盖率 S100/B86.66/F100/L100（三项 >85% 达标）；全 ui 包回归 414/414；typecheck 0 错。
注：KB-UI 版 form-field 不在本批——@yyc3/ui 已有 rhf 版 FormField 正本，符号级对撞拦截（去重第三层生效实证）。
