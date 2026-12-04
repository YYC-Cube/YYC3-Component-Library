---
'@yyc3/ui': minor
---

S3 批二/批三补登（与 s3-primitives-batch1 同链合并发布；KB-UI 素材管线）：

**批二（4 件，PR#91）**：
- **AsyncErrorBoundary**：异步错误边界，maxRetries 重试链 + 类内 static displayName（CL 严格模式惯例）
- **DataTable**：泛型列定义表格（源双 any 剥离为契约化泛型）
- **LayoutHeader**：页头（源硬编码徽标 "3" 剥离为 props）
- **StatCard**：统计卡（源未定义 Icon 符号修复；与 Clube 源内同件测试通过互证）

**批三（2 件，PR#92）**：
- **DashboardTemplate** / **AuthTemplate**：页面模板两件（本批收官 12/12 纯新增原语全入库）

质量：批二新件 istanbul S100/B92.3/F100/L100（411/411 全绿）；批三 S100/B94.73/F100/L100；堆叠线 #90→#91→#92 合并后 changesets 合流为 @yyc3/ui 一次 minor 发布。
