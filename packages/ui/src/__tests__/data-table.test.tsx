// ============================================================
// YYC³ · S3 入库件测试 DataTable（2026-12-01）
// 增强（2026-12-06 反向增强批）：搜索/排序/分页/行点击新 props 分支用例
// ============================================================
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'

import { DataTable, type DataTableColumn } from '../data-table'

interface User {
  id: string
  name: string
  email: string
}

const USERS: User[] = [
  { id: 'u1', name: '张三', email: 'zhangsan@example.com' },
  { id: 'u2', name: '李四', email: 'lisi@example.com' },
]

const COLUMNS: DataTableColumn<User>[] = [
  { key: 'name', header: '姓名' },
  { key: 'email', header: '邮箱', align: 'right' },
]

describe('DataTable', () => {
  it('渲染列头与数据行（默认取值 String(field)）', () => {
    render(<DataTable data={USERS} columns={COLUMNS} rowKey={(u) => u.id} />)
    expect(screen.getByText('姓名')).toBeTruthy()
    expect(screen.getByText('张三')).toBeTruthy()
    expect(screen.getByText('lisi@example.com')).toBeTruthy()
  })

  it('render 覆盖默认单元格', () => {
    const cols: DataTableColumn<User>[] = [
      { key: 'name', header: '姓名', render: (u) => `${u.name}（${u.role ?? '成员'}）` },
    ]
    render(<DataTable data={USERS} columns={cols} rowKey={(u) => u.id} />)
    expect(screen.getByText('张三（成员）')).toBeTruthy()
  })

  it('rowKey 缺省走索引键', () => {
    render(<DataTable data={USERS} columns={COLUMNS} />)
    // 索引键：0 / 1（不抛 duplicate key）
    expect(screen.getByText('张三')).toBeTruthy()
    expect(screen.getByText('李四')).toBeTruthy()
  })

  it('空数据渲染 emptyMessage', () => {
    render(<DataTable data={[]} columns={COLUMNS} emptyMessage="没有用户" />)
    expect(screen.getByText('没有用户')).toBeTruthy()
  })

  it('align 与 width 透传列头', () => {
    const cols: DataTableColumn<User>[] = [
      { key: 'name', header: '姓名', width: '120px' },
      { key: 'email', header: '邮箱', align: 'center' },
    ]
    const { container } = render(<DataTable data={USERS} columns={cols} />)
    expect(container.querySelector('th[style*="width"]')).not.toBeNull()
    expect(container.querySelector('th.text-center')).not.toBeNull()
  })

  it('null/undefined 字段渲染空串（而非 "null"/"undefined"）', () => {
    const rows = [{ name: '张三', email: null as unknown as string }]
    const { container } = render(<DataTable data={rows} columns={[{ key: 'email', header: '邮箱' }]} />)
    const tds = container.querySelectorAll('td')
    expect(tds.length).toBe(1)
    expect(tds[0].textContent).toBe('')
  })

  // ---- 反向增强批新增分支（缺省关：不传新 props 时既有行为不变）----

  it('缺省关：不传 searchable/paginated 时无搜索条无分页脚注', () => {
    render(<DataTable data={USERS} columns={COLUMNS} rowKey={(u) => u.id} />)
    expect(screen.queryByLabelText('搜索表格内容')).toBeNull()
    expect(screen.queryByLabelText('上一页')).toBeNull()
  })

  it('searchable：关键词过滤行 + 清空恢复', () => {
    render(
      <DataTable data={USERS} columns={COLUMNS} rowKey={(u) => u.id} searchable searchPlaceholder="搜索用户…" />,
    )
    const input = screen.getByLabelText('搜索表格内容') as HTMLInputElement
    expect(input.placeholder).toBe('搜索用户…')

    fireEvent.change(input, { target: { value: '张三' } })
    expect(screen.getByText('张三')).toBeTruthy()
    expect(screen.queryByText('李四')).toBeNull()

    fireEvent.change(input, { target: { value: '不存在词' } })
    expect(screen.getByText('暂无数据')).toBeTruthy()

    fireEvent.change(input, { target: { value: '  ' } })
    expect(screen.getByText('李四')).toBeTruthy()
  })

  it('sortable：点列头三轮切换 asc→desc→取消', () => {
    const rows = [
      { id: 'a', name: '甲', score: 3 },
      { id: 'b', name: '乙', score: 1 },
      { id: 'c', name: '丙', score: 2 },
    ]
    const cols: DataTableColumn<(typeof rows)[number]>[] = [
      { key: 'name', header: '姓名' },
      { key: 'score', header: '分数', label: '分数字段', sortable: true },
    ]
    render(<DataTable data={rows} columns={cols} rowKey={(r) => r.id} />)

    const headBtn = screen.getByLabelText('按 分数字段 排序')
    fireEvent.click(headBtn) // asc
    let tds = screen.getAllByText(/^\d+$/)
    expect(tds.map((t) => t.textContent)).toEqual(['1', '2', '3'])

    fireEvent.click(headBtn) // desc
    tds = screen.getAllByText(/^\d+$/)
    expect(tds.map((t) => t.textContent)).toEqual(['3', '2', '1'])

    fireEvent.click(headBtn) // 取消
    tds = screen.getAllByText(/^\d+$/)
    expect(tds.map((t) => t.textContent)).toEqual(['3', '1', '2']) // 原序
  })

  it('paginated：pageSize 切页 + 页脚总数 + 边界 disabled', () => {
    const rows = Array.from({ length: 12 }, (_, i) => ({ id: `r${i}`, name: `行${i}` }))
    const cols: DataTableColumn<(typeof rows)[number]>[] = [{ key: 'name', header: '名称' }]
    render(<DataTable data={rows} columns={cols} rowKey={(r) => r.id} paginated pageSize={10} />)

    expect(screen.getByText('第 1 / 2 页 · 共 12 条')).toBeTruthy()
    expect(screen.getByText('行0')).toBeTruthy()
    expect(screen.queryByText('行11')).toBeNull()
    expect((screen.getByLabelText('上一页') as HTMLButtonElement).disabled).toBe(true)

    fireEvent.click(screen.getByLabelText('下一页'))
    expect(screen.getByText('第 2 / 2 页 · 共 12 条')).toBeTruthy()
    expect(screen.getByText('行11')).toBeTruthy()
    expect(screen.queryByText('行0')).toBeNull()
    expect((screen.getByLabelText('下一页') as HTMLButtonElement).disabled).toBe(true)
  })

  it('onRowClick：行点击回调 + cursor-pointer 类', () => {
    const onClick = vi.fn()
    const { container } = render(<DataTable data={USERS} columns={COLUMNS} rowKey={(u) => u.id} onRowClick={onClick} />)
    const row = screen.getByText('张三').closest('tr')!
    expect(row.className).toContain('cursor-pointer')
    fireEvent.click(row)
    expect(onClick).toHaveBeenCalledWith(USERS[0])
    expect(container).toBeTruthy()
  })
})
