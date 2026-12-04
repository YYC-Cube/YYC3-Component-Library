// ============================================================
// YYC³ · S3 入库件测试 DashboardTemplate（2026-12-01）
// ============================================================
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { DashboardTemplate, type DashboardTemplateStat } from '../dashboard-template'

interface Row {
  id: string
  name: string
}

const STATS: DashboardTemplateStat[] = [
  { title: '总用户数', value: '12,847', trend: 'up', trendValue: '+12.5%' },
  { title: 'API调用量', value: '2.84M', trend: 'neutral', trendValue: '持平' },
]

const COLUMNS = [
  { key: 'name', header: '名称' },
  { key: 'count', header: '调用量', align: 'right' as const },
]

const ROWS: Row[] = [
  { id: 'a', name: 'AI智能中心', count: 45230 },
  { id: 'b', name: '管理后台', count: 38120 },
]

describe('DashboardTemplate', () => {
  it('渲染 LayoutHeader 标题', () => {
    render(<DashboardTemplate title="运营总览" />)
    expect(screen.getByText('运营总览')).toBeTruthy()
    expect(screen.getByLabelText('打开菜单')).toBeTruthy()
  })

  it('stats 渲染 StatCard 行', () => {
    render(<DashboardTemplate stats={STATS} />)
    expect(screen.getByText('总用户数')).toBeTruthy()
    expect(screen.getByText('12,847')).toBeTruthy()
    expect(screen.getByText('+12.5%')).toBeTruthy()
    expect(screen.getByText('持平')).toBeTruthy()
  })

  it('表格区：columns + data 渲染', () => {
    render(
      <DashboardTemplate
        stats={STATS}
        tableColumns={COLUMNS}
        tableData={ROWS}
        rowKey={(r) => r.id}
        onSearch={vi.fn()}
      />,
    )
    expect(screen.getByText('数据列表')).toBeTruthy()
    expect(screen.getByText('名称')).toBeTruthy()
    expect(screen.getByText('AI智能中心')).toBeTruthy()
    expect(screen.getByText('管理后台')).toBeTruthy()
  })

  it('onSearch 传入 SearchBox（输入 + 触发）', async () => {
    const onSearch = vi.fn()
    render(
      <DashboardTemplate tableColumns={COLUMNS} tableData={ROWS} onSearch={onSearch} />,
    )
    await userEvent.type(screen.getByLabelText('搜索输入'), 'AI')
    await userEvent.click(screen.getByRole('button', { name: '搜索' }))
    expect(onSearch).toHaveBeenCalledWith('AI')
  })

  it('无 stats / 无表格时不渲染对应区块', () => {
    render(<DashboardTemplate title="空模板" />)
    expect(screen.queryByText('数据列表')).toBeNull()
    expect(screen.queryByText('12,847')).toBeNull()
  })

  it('className 透传', () => {
    render(<DashboardTemplate className="p-4 max-w-3xl" />)
    expect(document.querySelector('.max-w-3xl')).not.toBeNull()
  })
})
