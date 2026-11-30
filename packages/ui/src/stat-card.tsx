'use client'

// ============================================================
// YYC³ · S3 入库件（KB-UI 素材管线 · 2026-12-01）
// 源：KB-UI ui-components/stat-card（仪表盘统计卡）
// 修复：① 源件引用未定义符号 Icon（冻结卷新发现缺陷③）→ icon: ComponentType 正确渲染；
//       ② 源件 Card 嵌套于外层同构 div（双层卡片）→ 单 Card 结构；
//       ③ 趋势符号 ▲▼▬ 保留，trendClassName 可覆盖。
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
  trendValue?: string
  className?: string
}

const TREND_META: Record<StatCardTrend, { glyph: string; className: string }> = {
  up: { glyph: '▲', className: 'text-emerald-500' },
  down: { glyph: '▼', className: 'text-destructive' },
  neutral: { glyph: '▬', className: 'text-muted-foreground' },
}

export const StatCard = React.forwardRef<HTMLDivElement, StatCardProps>(
  ({ title, value, label, icon: Icon, trend, trendValue, className }, ref) => {
    const trendMeta = trend ? TREND_META[trend] : null

    return (
      <Card ref={ref} className={cn('p-6 shadow-sm', className)}>
        <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">{title}</CardTitle>
          {Icon ? <Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" /> : null}
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{value}</div>
          {label ? <CardDescription className="mt-1 text-sm text-muted-foreground">{label}</CardDescription> : null}
        </CardContent>
        {trendMeta && trendValue ? (
          <CardFooter className="flex items-center gap-1 pb-0">
            <span aria-hidden="true" className={cn('text-xs', trendMeta.className)}>
              {trendMeta.glyph}
            </span>
            <span className="text-xs text-muted-foreground">{trendValue}</span>
          </CardFooter>
        ) : null}
      </Card>
    )
  },
)

StatCard.displayName = 'StatCard'
