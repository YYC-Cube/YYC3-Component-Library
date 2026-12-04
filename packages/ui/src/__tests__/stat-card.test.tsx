// ============================================================
// YYC³ · S3 入库件测试 StatCard（2026-12-01）
// ============================================================
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'

import { StatCard } from '../stat-card'

const Icon = ({ className }: { className?: string }) => (
  <svg className={className} aria-hidden="true" data-testid="icon" />
)

describe('StatCard', () => {
  it('渲染标题、数值与描述', () => {
    render(<StatCard title="总用户数" value="12,847" label="累计注册" />)
    expect(screen.getByText('总用户数')).toBeTruthy()
    expect(screen.getByText('12,847')).toBeTruthy()
    expect(screen.getByText('累计注册')).toBeTruthy()
  })

  it('数值支持 number', () => {
    render(<StatCard title="调用量" value={2845000} />)
    expect(screen.getByText('2845000')).toBeTruthy()
  })

  it('icon 渲染于卡头', () => {
    render(<StatCard title="A" value="1" icon={Icon} />)
    expect(screen.getByTestId('icon')).toBeTruthy()
  })

  it('icon 缺省不渲染图标节点', () => {
    render(<StatCard title="A" value="1" />)
    expect(screen.queryByTestId('icon')).toBeNull()
  })

  it('up 趋势：▲ 字形带 emerald 色类', () => {
    render(<StatCard title="A" value="1" trend="up" trendValue="+12.5%" />)
    expect(screen.getByText('▲').className).toContain('text-emerald-500')
    expect(screen.getByText('+12.5%')).toBeTruthy()
  })

  it('down 趋势：▼ 字形带 destructive 色类', () => {
    render(<StatCard title="A" value="1" trend="down" trendValue="-3%" />)
    expect(screen.getByText('▼').className).toContain('text-destructive')
    expect(screen.getByText('-3%')).toBeTruthy()
  })

  it('neutral 趋势：▬ 字形带 muted 色类', () => {
    render(<StatCard title="A" value="1" trend="neutral" trendValue="持平" />)
    expect(screen.getByText('▬').className).toContain('text-muted-foreground')
    expect(screen.getByText('持平')).toBeTruthy()
  })

  it('trend 缺省不渲染趋势脚注', () => {
    render(<StatCard title="A" value="1" />)
    expect(screen.queryByText('▲')).toBeNull()
    expect(screen.queryByText('▼')).toBeNull()
  })

  it('className 透传到卡片根', () => {
    render(<StatCard title="A" value="1" className="border-zinc-800" />)
    expect(document.querySelector('.border-zinc-800')).not.toBeNull()
  })
})
