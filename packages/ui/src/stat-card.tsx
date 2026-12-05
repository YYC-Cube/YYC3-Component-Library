'use client'

// ============================================================
// YYC³ · S3 入库件（KB-UI 素材管线 · 2026-12-01）
// 源：KB-UI ui-components/stat-card（仪表盘统计卡）
// 修复：① 源件引用未定义符号 Icon（冻结卷新发现缺陷③）→ icon: ComponentType 正确渲染；
//       ② 源件 Card 嵌套于外层同构 div（双层卡片）→ 单 Card 结构；
//       ③ 趋势符号 ▲▼▬ 保留，trendClassName 可覆盖。
// 增强（2026-12-06 · 反向增强批 #7 消费切换前置 · 蓝图 T02 版功能面反向补齐）：
//   ④ change?（trendValue 别名并存，蓝图 drop-in）+ changeLabel?（趋势脚注后缀）
//   ⑤ description?（数值下补充说明行）+ loading?（骨架占位：值/趋势区 pulse，真实值不闪烁）
//   ⑥ trendClassName?（覆盖趋势字形配色）
// ============================================================
import * as React from 'react'

import { cn } from '../lib/utils'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './card'

export type StatCardTrend = 'up' | 'down' | 'neutral'

export interface StatCardProps {
  title: string
  value: string | number
  label?: string
  icon?: React.ComponentType<{ className?: string }>
  trend?: StatCardTrend
  /** 趋势值（change 的规范名，两者并存取 trendValue 优先） */
  trendValue?: string
  /** 趋势值别名（蓝图 T02 drop-in 兼容面） */
  change?: string
  /** 趋势脚注后缀（如「vs 上周」） */
  changeLabel?: string
  /** 数值下补充说明行 */
  description?: string
  /** 加载态：值/趋势区骨架 pulse 占位 */
  loading?: boolean
  /** 覆盖趋势字形配色 */
  trendClassName?: string
  className?: string
}

const TREND_META: Record<StatCardTrend, { glyph: string; className: string }> = {
  up: { glyph: '▲', className: 'text-emerald-500' },
  down: { glyph: '▼', className: 'text-destructive' },
  neutral: { glyph: '▬', className: 'text-muted-foreground' },
}

export const StatCard = React.forwardRef<HTMLDivElement, StatCardProps>(
  ({ title, value, label, icon: Icon, trend, trendValue, change, changeLabel, description, loading, trendClassName, className }, ref) => {
    const trendMeta = trend ? TREND_META[trend] : null
    const displayTrendValue = trendValue ?? change

    return (
      <Card ref={ref} className={cn('p-6 shadow-sm', className)}>
        <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">{title}</CardTitle>
          {Icon ? <Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" /> : null}
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="h-8 w-24 animate-pulse rounded bg-muted" aria-label="加载中" data-testid="stat-card-skeleton" />
          ) : (
            <div className="text-2xl font-bold">{value}</div>
          )}
          {label ? <CardDescription className="mt-1 text-sm text-muted-foreground">{label}</CardDescription> : null}
          {description ? <CardDescription className="mt-0.5 text-xs text-muted-foreground">{description}</CardDescription> : null}
        </CardContent>
        {!loading && trendMeta && displayTrendValue ? (
          <CardFooter className="flex items-center gap-1 pb-0">
            <span aria-hidden="true" className={cn('text-xs', trendClassName ?? trendMeta.className)}>
              {trendMeta.glyph}
            </span>
            <span className="text-xs text-muted-foreground">{displayTrendValue}</span>
            {changeLabel ? <span className="text-xs text-muted-foreground/70">{changeLabel}</span> : null}
          </CardFooter>
        ) : null}
      </Card>
    )
  },
)

StatCard.displayName = 'StatCard'
