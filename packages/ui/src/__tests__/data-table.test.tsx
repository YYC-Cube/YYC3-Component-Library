// ============================================================
// YYC³ · S3 入库件测试 DataTable（2026-12-01）
// ============================================================
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'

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
})
