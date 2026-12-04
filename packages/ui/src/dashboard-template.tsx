'use client'

// ============================================================
// YYC³ · S3 入库件（KB-UI 素材管线 · 2026-12-01 · 批次三）
// 源：KB-UI ui-components/dashboard-template（Header + 指标行 + 搜索 + 表格的页面模板）
// 契约对齐：stats 对齐 CL StatCard props（trend/trendValue 平面化，替代源件嵌套对象）；
// 表格列对齐 CL DataTableColumn<T>（泛型 + render + rowKey）；依赖本包批一/批二入库件。
// ============================================================
import * as React from 'react'

import { cn } from '../lib/utils'
import { DataTable, type DataTableColumn } from './data-table'
import { LayoutHeader } from './layout-header'
import { SearchBox } from './search-box'
import { StatCard } from './stat-card'
import type { StatCardTrend } from './stat-card'

export interface DashboardTemplateStat {
  title: string
  value: string | number
  trend?: StatCardTrend
  trendValue?: string
}

export interface DashboardTemplateProps<T extends object> {
  title?: string
  stats?: readonly DashboardTemplateStat[]
  tableColumns?: readonly DataTableColumn<T>[]
  tableData?: readonly T[]
  /** 行键（传给 DataTable） */
  rowKey?: (row: T, index: number) => string
  onSearch?: (value: string) => void
  searchPlaceholder?: string
  className?: string
}

export function DashboardTemplate<T extends object>({
  title = '仪表盘',
  stats,
  tableColumns,
  tableData,
  rowKey,
  onSearch,
  searchPlaceholder = '搜索…',
  className,
}: DashboardTemplateProps<T>) {
  return (
    <div className={cn('space-y-6', className)}>
      <LayoutHeader title={title} />

      {stats && stats.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {stats.map((s) => (
            <StatCard key={s.title} title={s.title} value={s.value} trend={s.trend} trendValue={s.trendValue} />
          ))}
        </div>
      ) : null}

      {tableColumns && tableData && tableColumns.length > 0 ? (
        <>
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">数据列表</h2>
            {onSearch ? <SearchBox onSearch={onSearch} placeholder={searchPlaceholder} /> : null}
          </div>
          <DataTable data={tableData} columns={tableColumns} rowKey={rowKey} />
        </>
      ) : null}
    </div>
  )
}

DashboardTemplate.displayName = 'DashboardTemplate'
