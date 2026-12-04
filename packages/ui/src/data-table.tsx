'use client'

// ============================================================
// YYC³ · S3 入库件（KB-UI 素材管线 · 2026-12-01）
// 源：KB-UI ui-components/data-table（通用列配置表格）
// 修复：① 源件 render (row: any) 与 data: any[] 双 any → 泛型化 + rowKey 契约；
//       ② 索引 key → rowKey 行键；③ 基座重建于 @yyc3/ui Table 族。
// ============================================================
import * as React from 'react'

import { cn } from '../lib/utils'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './table'

export interface DataTableColumn<T> {
  key: string
  header: string
  align?: 'left' | 'center' | 'right'
  width?: string
  /** 自定义单元格渲染；缺省渲染 String(row[key]) */
  render?: (row: T) => React.ReactNode
}

export interface DataTableProps<T> {
  data: readonly T[]
  columns: readonly DataTableColumn<T>[]
  /** 行键（React key）；缺省取数组索引 */
  rowKey?: (row: T, index: number) => string
  emptyMessage?: string
  className?: string
  ref?: React.Ref<HTMLTableElement>
}

function fieldText<T extends object>(row: T, key: string): string {
  const v = (row as Record<string, unknown>)[key]
  return v == null ? '' : String(v)
}

export function DataTable<T extends object>({ data, columns, rowKey, emptyMessage = '暂无数据', className, ref }: DataTableProps<T>) {
  const getKey = rowKey ?? ((_row: T, index: number) => String(index))

  return (
    <div className={cn('overflow-hidden rounded-md border', className)}>
      <Table ref={ref}>
        <TableHeader>
          <TableRow>
            {columns.map((col) => (
              <TableHead
                key={col.key}
                style={col.width ? { width: col.width } : undefined}
                className={cn(col.align === 'right' && 'text-right', col.align === 'center' && 'text-center')}
              >
                {col.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.length === 0 ? (
            <TableRow>
              <TableCell colSpan={columns.length} className="py-8 text-center text-muted-foreground">
                {emptyMessage}
              </TableCell>
            </TableRow>
          ) : (
            data.map((row, index) => (
              <TableRow key={getKey(row, index)}>
                {columns.map((col) => (
                  <TableCell
                    key={col.key}
                    className={cn(col.align === 'right' && 'text-right', col.align === 'center' && 'text-center')}
                  >
                    {col.render ? col.render(row) : fieldText(row, col.key)}
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  )
}

DataTable.displayName = 'DataTable'

/**
 * 用法示例（契约先行：行数据先过 zod，再进表）：
 * ```tsx
 * const columns: DataTableColumn<User>[] = [
 *   { key: 'name', header: '用户' },
 *   { key: 'amount', header: '金额', align: 'right', render: (u) => `¥${u.amount}` },
 * ]
 * <DataTable data={users} columns={columns} rowKey={(u) => u.id} />
 * ```
 */
