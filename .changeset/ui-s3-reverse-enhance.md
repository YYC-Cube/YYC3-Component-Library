---
'@yyc3/ui': minor
---

S3 反向增强批（#7 蓝图消费切换前置）：`DataTable` 超集化补齐 `searchable`/`searchPlaceholder`/`paginated`/`pageSize`/`onRowClick` 五 props 与列级 `label`/`sortable`（排序含数值比较与 localeCompare 两分支；全部可选且**缺省关**——ui 既有消费方零行为变化；图标消费既有 lucide-react 零新增依赖）；`StatCard` 补 `change`（trendValue 别名并存）/`changeLabel`/`description`/`loading`（骨架占位）/`trendClassName`（配色覆盖）。两件 istanbul 96.15S/97.56B/90F+/97.82L（stat-card 满格）；ui 全包 465/465；增强后蓝图 T02 即 drop-in 切换（消同源不同形）。
