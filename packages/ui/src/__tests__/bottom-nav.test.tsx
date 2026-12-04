// ============================================================
// YYC³ · S3 入库件测试 BottomNav（2026-11-30）
// ============================================================
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { BottomNav, type BottomNavItem } from '../bottom-nav'

const Home = ({ className }: { className?: string }) => <svg className={className} aria-hidden="true" />
const Search = ({ className }: { className?: string }) => <svg className={className} aria-hidden="true" />

const ITEMS: BottomNavItem[] = [
  { id: 'home', label: '首页', icon: Home },
  { id: 'search', label: '搜索', icon: Search, badge: 3 },
]

describe('BottomNav', () => {
  it('渲染全部导航项与角标', () => {
    render(<BottomNav items={ITEMS} activeId="home" onItemClick={vi.fn()} />)
    expect(screen.getByLabelText('首页')).toBeTruthy()
    expect(screen.getByLabelText('搜索')).toBeTruthy()
    expect(screen.getByText('3')).toBeTruthy()
  })

  it('activeId 项 aria-pressed=true 且高亮', () => {
    render(<BottomNav items={ITEMS} activeId="home" onItemClick={vi.fn()} />)
    expect(screen.getByLabelText('首页').getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByLabelText('搜索').getAttribute('aria-pressed')).toBe('false')
    expect(screen.getByLabelText('首页').className).toContain('bg-primary')
  })

  it('点击触发 onItemClick 携带 id', async () => {
    const onItemClick = vi.fn()
    render(<BottomNav items={ITEMS} activeId="home" onItemClick={onItemClick} />)
    await userEvent.click(screen.getByLabelText('搜索'))
    expect(onItemClick).toHaveBeenCalledWith('search')
  })

  it('空 items 渲染空导航', () => {
    render(<BottomNav items={[]} activeId="" onItemClick={vi.fn()} />)
    expect(screen.getByLabelText('底部导航').querySelectorAll('button').length).toBe(0)
  })
})
