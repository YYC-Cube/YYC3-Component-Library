// ============================================================
// YYC³ · S3 入库件测试 LayoutHeader（2026-12-01）
// ============================================================
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { LayoutHeader } from '../layout-header'

describe('LayoutHeader', () => {
  it('渲染标题与通知按钮', () => {
    render(<LayoutHeader title="运营总览" />)
    expect(screen.getByText('运营总览')).toBeTruthy()
    expect(screen.getByLabelText('通知')).toBeTruthy()
    expect(screen.getByLabelText('打开菜单')).toBeTruthy()
  })

  it('菜单点击触发 onMenuClick', async () => {
    const onMenuClick = vi.fn()
    render(<LayoutHeader onMenuClick={onMenuClick} />)
    await userEvent.click(screen.getByLabelText('打开菜单'))
    expect(onMenuClick).toHaveBeenCalledTimes(1)
  })

  it('notificationCount 渲染未读角标并更新可访问名', () => {
    render(<LayoutHeader notificationCount={5} />)
    expect(screen.getByText('5')).toBeTruthy()
    expect(screen.getByLabelText('通知（5 条未读）')).toBeTruthy()
  })

  it('notificationCount 缺省不显示角标', () => {
    render(<LayoutHeader />)
    expect(screen.getByLabelText('通知')).toBeTruthy()
    expect(screen.queryByText(/条未读/)).toBeNull()
  })

  it('userName 渲染用户区（fallback 首字符 + 图片位）', () => {
    render(<LayoutHeader userName="管理员" userAvatarUrl="https://example.com/a.png" />)
    expect(screen.getByText('管理员')).toBeTruthy()
    // jsdom 不加载图片：CL AvatarImage 懒加载不渲染 img，断言 fallback 首字符
    expect(screen.getByText('管')).toBeTruthy()
  })

  it('userName 缺省渲染登录按钮', () => {
    render(<LayoutHeader />)
    expect(screen.getByText('登录')).toBeTruthy()
  })
})
