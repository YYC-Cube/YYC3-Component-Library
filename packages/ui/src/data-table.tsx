'use client'

// ============================================================
// YYC³ · S3 入库件（KB-UI 素材管线 · 2026-12-01）
// 源：KB-UI ui-components/data-table（通用列配置表格）
// 修复：① 源件 render (row: any) 与 data: any[] 双 any → 泛型化 + rowKey 契约；
//       ② 索引 key → rowKey 行键；③ 基座重建于 @yyc3/ui Table 族。
// 增强（2026-12-06 · 反向增强批 #7 消费切换前置 · 蓝图 T02 版功能面反向补齐）：
//   ④ searchable/searchPlaceholder/paginated/pageSize/onRowClick 五 props 超集化
//      （全部可选且缺省关——ui 既有消费方零行为变化；蓝图 T02 drop-in 兼容）
//   ⑤ 列级 label?/sortable?（排序按钮 aria 用 label ?? header；排序含数值比较与 localeCompare 分支）
//   ⑥ 图标消费 lucide-react（既有依赖，零新增）
// ============================================================
import * as React from 'react'

import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Search } from 'lucide-react'

import { cn } from '../lib/utils'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './table'

export interface DataTableColumn<T> {
  key: string
  header: string
  /** 列显示名（排序按钮 aria-label 用 label ?? header；与 header 并存不破坏既有面） */
  label?: string
  /** 列排序开关（缺省关；排序含数值比较与 localeCompare 文本比较两分支） */
  sortable?: boolean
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
  /** 搜索条开关（缺省关；全列字段小写包含匹配） */
  searchable?: boolean
  searchPlaceholder?: string
  /** 分页开关（缺省关；页脚含页码/总数/上下页按钮） */
  paginated?: boolean
  pageSize?: number
  emptyMessage?: string
  /** 行点击回调（启用时行加 cursor-pointer） */
  onRowClick?: (row: T) => void
  className?: string
  ref?: React.Ref<HTMLTableElement>
}

function fieldText<T extends object>(row: T, key: string): string {
  const v = (row as Record<string, unknown>)[key]
  return v == null ? '' : String(v)
}

export function DataTable<T extends object>({
  data,
  columns,
  rowKey,
  searchable = false,
  searchPlaceholder = '搜索…',
  paginated = false,
  pageSize = 10,
  emptyMessage = '暂无数据',
  onRowClick,
  className,
  ref,
}: DataTableProps<T>) {
  const getKey = rowKey ?? ((_row: T, index: number) => String(index))

  const [search, setSearch] = React.useState('')
  const [sort, setSort] = React.useState<{ key: string; dir: 'asc' | 'desc' } | null>(null)
  const [page, setPage] = React.useState(1)

  // 搜索：全列字段小写包含匹配
  const filtered = React.useMemo(() => {
    const kw = search.trim().toLowerCase()
    if (!kw) return data
    return data.filter((row) =>
      columns.some((c) => fieldText(row, c.key).toLowerCase().includes(kw)),
    )
  }, [data, columns, search])

  // 排序：数值两分支（数值差 / localeCompare）；desc 取反
  const sorted = React.useMemo(() => {
    if (!sort) return filtered
    const rows = [...filtered]
    rows.sort((a, b) => {
      const va = fieldText(a, sort.key)
      const vb = fieldText(b, sort.key)
      const na = Number(va)
      const nb = Number(vb)
      const cmp =
        !Number.isNaN(na) && !Number.isNaN(nb) && va !== '' && vb !== '' ? na - nb : va.localeCompare(vb)
      return sort.dir === 'asc' ? cmp : -cmp
    })
    return rows
  }, [filtered, sort])

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const pageRows = paginated ? sorted.slice((safePage - 1) * pageSize, safePage * pageSize) : sorted

  const toggleSort = (key: string) => {
    setSort((prev) =>
      prev && prev.key === key ? (prev.dir === 'asc' ? { key, dir: 'desc' } : null) : { key, dir: 'asc' },
    )
    setPage(1)
  }

  return (
    <div className={cn('space-y-3', className)}>
      {searchable ? (
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder={searchPlaceholder}
            className="h-9 w-full rounded-md border border-input bg-transparent pl-8 pr-3 text-sm placeholder:text-muted-foreground"
            aria-label="搜索表格内容"
          />
        </div>
      ) : null}

      <div className="overflow-hidden rounded-md border">
        <Table ref={ref}>
          <TableHeader>
            <TableRow>
              {columns.map((col) => (
                <TableHead
                  key={col.key}
                  style={col.width ? { width: col.width } : undefined}
                  className={cn(col.align === 'right' && 'text-right', col.align === 'center' && 'text-center')}
                >
                  {col.sortable ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      className="inline-flex items-center gap-1 font-medium"
                      aria-label={`按 ${col.label ?? col.header} 排序`}
                    >
                      {col.header}
                      {sort?.key === col.key ? (
                        sort.dir === 'asc' ? (
                          <ArrowUp className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <ArrowDown className="h-3 w-3" aria-hidden="true" />
                        )
                      ) : null}
                    </button>
                  ) : (
                    col.header
                  )}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageRows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="py-8 text-center text-muted-foreground">
                  {emptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              pageRows.map((row, index) => (
                <TableRow
                  key={getKey(row, index)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(onRowClick && 'cursor-pointer')}
                >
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

      {paginated && sorted.length > 0 ? (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            第 {safePage} / {totalPages} 页 · 共 {sorted.length} 条
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage <= 1}
              className="inline-flex items-center gap-1 disabled:opacity-50"
              aria-label="上一页"
            >
              <ChevronLeft className="h-3 w-3" aria-hidden="true" /> 上一页
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
              className="inline-flex items-center gap-1 disabled:opacity-50"
              aria-label="下一页"
            >
              下一页 <ChevronRight className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}

DataTable.displayName = 'DataTable'

/**
 * 用法示例（契约先行：行数据先过 zod，再进表）：
 * ```tsx
 * const columns: DataTableColumn<User>[] = [
 *   { key: 'name', header: '用户', sortable: true, label: '用户名' },
 *   { key: 'amount', header: '金额', align: 'right', render: (u) => `¥${u.amount}` },
 * ]
 * <DataTable data={users} columns={columns} rowKey={(u) => u.id}
 *   searchable searchPlaceholder="搜索用户…" paginated pageSize={10}
 *   onRowClick={(u) => open(u.id)} />
 * ```
 */
