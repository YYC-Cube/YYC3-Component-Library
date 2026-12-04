// ============================================================
// YYC³ · S3 入库件测试 ConfirmDialog（2026-11-30）
// ============================================================
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { ConfirmDialog } from '../confirm-dialog'

describe('ConfirmDialog', () => {
  const PROPS = { open: true, onConfirm: vi.fn(), onCancel: vi.fn() }

  it('open=false 时不渲染', () => {
    render(<ConfirmDialog {...PROPS} open={false} />)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('open=true 渲染 dialog 与默认标题/按钮', () => {
    render(<ConfirmDialog {...PROPS} content="确定删除？" />)
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(screen.getByText('确认操作')).toBeTruthy()
    expect(screen.getByText('确定删除？')).toBeTruthy()
    expect(screen.getByText('确认')).toBeTruthy()
    expect(screen.getByText('取消')).toBeTruthy()
  })

  it('danger 变体：确认按钮走 destructive 色', () => {
    render(<ConfirmDialog {...PROPS} variant="danger" />)
    expect(screen.getByText('确认').className).toContain('bg-destructive')
  })

  it('warning 变体：确认按钮走 amber 色', () => {
    render(<ConfirmDialog {...PROPS} variant="warning" />)
    expect(screen.getByText('确认').className).toContain('bg-amber-600')
  })

  it('onConfirm / onCancel 分别触发', async () => {
    const onConfirm = vi.fn()
    const onCancel = vi.fn()
    render(<ConfirmDialog open onConfirm={onConfirm} onCancel={onCancel} />)
    await userEvent.click(screen.getByText('确认'))
    await userEvent.click(screen.getByText('取消'))
    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('点击遮罩触发 onCancel', async () => {
    const onCancel = vi.fn()
    render(<ConfirmDialog open onConfirm={vi.fn()} onCancel={onCancel} />)
    // 遮罩是 dialog 容器内第一个 div 子节点
    await userEvent.click(screen.getByRole('dialog').firstElementChild as HTMLElement)
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('自定义按钮文案', () => {
    render(<ConfirmDialog {...PROPS} confirmLabel="删除" cancelLabel="再想想" />)
    expect(screen.getByText('删除')).toBeTruthy()
    expect(screen.getByText('再想想')).toBeTruthy()
  })
})
