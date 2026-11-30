---
'@yyc3/ui': minor
---

新增 4 个 S3 入库件（KB-UI 素材管线 · 批次二）：

- **AsyncErrorBoundary**：错误边界，onError 回调 + 重试/关闭 + maxRetries 上限（超限隐藏重试入口）+ 自定义降级 UI（透传 canRetry）
- **DataTable**：泛型列配置表格（基于 Table 族），rowKey 契约、对齐/宽度透传、空态
- **LayoutHeader**：顶栏（菜单/通知/用户区），notificationCount 契约化（源件硬编码"3"已修）
- **StatCard**：仪表盘统计卡（修复源件引用未定义符号 Icon 的缺陷③；单 Card 结构替代源件双层卡片嵌套）

质量：新件测试 28 用例，istanbul 定向覆盖率 S100/B92.3/F100/L100（三项 >85% 铁律达标）；typecheck 0 错。与批次一（PR#90 五件）互补，合计 9/12 纯新增原语入库（form-field 符号碰撞拦截、dashboard/auth 模板属批次三）。
