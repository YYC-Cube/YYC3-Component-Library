// ============================================================
// YYC³ · S3 入库件测试 AsyncErrorBoundary（2026-12-01）
// ============================================================
import { describe, expect, it, vi, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { AsyncErrorBoundary } from '../async-error-boundary'

// Flaky：抛错开关由测试外部控制（重试语义 = 复位后子树重渲染）
const flag = { throw: true }
function Flaky() {
  if (flag.throw) throw new Error('首次失败')
  return <div>恢复成功</div>
}

describe('AsyncErrorBoundary', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    flag.throw = true
  })

  it('子树正常时原样渲染', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    flag.throw = false
    render(
      <AsyncErrorBoundary>
        <Flaky />
      </AsyncErrorBoundary>,
    )
    expect(screen.getByText('恢复成功')).toBeTruthy()
    consoleSpy.mockRestore()
  })

  it('子树抛错时渲染默认降级 UI 并携带错误消息', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <AsyncErrorBoundary>
        <Flaky />
      </AsyncErrorBoundary>,
    )
    expect(screen.getByRole('alert')).toBeTruthy()
    expect(screen.getByText('爆炸了'.replace('爆炸了', '首次失败'))).toBeTruthy()
    consoleSpy.mockRestore()
  })

  it('onError 回调携带错误与组件栈', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const onError = vi.fn()
    render(
      <AsyncErrorBoundary onError={onError}>
        <Flaky />
      </AsyncErrorBoundary>,
    )
    expect(onError).toHaveBeenCalledTimes(1)
    const info = onError.mock.calls[0][1]
    expect(info.error.message).toBe('首次失败')
    expect(info.errorId).toMatch(/^err-/)
    consoleSpy.mockRestore()
  })

  it('重试：外部解除抛错开关后，复位错误态并触发 onRetry', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const onRetry = vi.fn()
    render(
      <AsyncErrorBoundary onRetry={onRetry}>
        <Flaky />
      </AsyncErrorBoundary>,
    )
    expect(screen.getByRole('alert')).toBeTruthy()
    flag.throw = false // 先解除故障（模拟瞬时错误已恢复），再点重试
    await userEvent.click(screen.getByText('重试'))
    expect(onRetry).toHaveBeenCalledTimes(1)
    expect(screen.getByText('恢复成功')).toBeTruthy()
    consoleSpy.mockRestore()
  })

  it('maxRetries 超限后 canRetry=false 透传自定义 fallback', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const fallback = vi.fn((p: { canRetry: boolean }) => <div>{p.canRetry ? '可重试' : '不可重试'}</div>)
    render(
      <AsyncErrorBoundary maxRetries={0} fallback={fallback}>
        <Flaky />
      </AsyncErrorBoundary>,
    )
    const lastArgs = fallback.mock.calls[fallback.mock.calls.length - 1][0]
    expect(lastArgs.canRetry).toBe(false)
    expect(screen.getByText('不可重试')).toBeTruthy()
    consoleSpy.mockRestore()
  })

  it('dismiss 复位边界（外部解除故障后子树恢复）', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <AsyncErrorBoundary>
        <Flaky />
      </AsyncErrorBoundary>,
    )
    expect(screen.getByRole('alert')).toBeTruthy()
    flag.throw = false
    await userEvent.click(screen.getByText('关闭'))
    expect(screen.getByText('恢复成功')).toBeTruthy()
    consoleSpy.mockRestore()
  })

  it('className 透传包裹层', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <AsyncErrorBoundary className="p-4 bg-destructive/10">
        <Flaky />
      </AsyncErrorBoundary>,
    )
    expect(document.querySelector('.bg-destructive\\/10')).not.toBeNull()
    consoleSpy.mockRestore()
  })
})
