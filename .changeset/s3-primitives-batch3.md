---
'@yyc3/ui': minor
---

新增 2 个 S3 页面模板（KB-UI 素材管线 · 批次三，12 纯新增原语至此全部入库）：

- **DashboardTemplate**：仪表盘页面模板（LayoutHeader + StatCard 指标行 + SearchBox + DataTable），泛型列配置 + rowKey，stats 契约对齐 StatCard props（trend/trendValue 平面化）
- **AuthTemplate**：认证页卡片模板（标题/副标题/表单插槽/提交），submitLabel 契约化，删除源件未使用的 FormField 死导入

质量：新件测试 12 用例，istanbul 定向覆盖率 S100/B94.73/F100/L100（>85% 铁律达标）；依赖批一/批二入库件；全 ui 包回归 454/454（46 文件）；typecheck 0 错。

**12/12 纯新增原语至此全部入库**（form-field 因 rhf FormField 符号正本已存在而拦截，不计入）。
