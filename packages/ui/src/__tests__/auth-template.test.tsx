// ============================================================
// YYC³ · S3 入库件测试 AuthTemplate（2026-12-01）
// ============================================================
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { AuthTemplate } from '../auth-template'

describe('AuthTemplate', () => {
  it('渲染标题与副标题', () => {
    render(<AuthTemplate title="登录 YYC³" subtitle="统一身份认证" />)
    expect(screen.getByText('登录 YYC³')).toBeTruthy()
    expect(screen.getByText('统一身份认证')).toBeTruthy()
  })

  it('children 作为表单插槽渲染', () => {
    render(
      <AuthTemplate>
        <input placeholder="账号" />
      </AuthTemplate>,
    )
    expect(screen.getByPlaceholderText('账号')).toBeTruthy()
  })

  it('提交按钮缺省文案"提交"，form 提交触发 onSubmit 且不刷新页面', async () => {
    const onSubmit = vi.fn((e: Event) => e.preventDefault())
    render(
      <AuthTemplate onSubmit={onSubmit}>
        <input />
      </AuthTemplate>,
    )
    await userEvent.click(screen.getByText('提交'))
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('submitLabel 自定义文案', () => {
    render(<AuthTemplate submitLabel="登录" />)
    expect(screen.getByText('登录')).toBeTruthy()
    expect(screen.queryByText('提交')).toBeNull()
  })

  it('title/subtitle 缺省不渲染', () => {
    render(<AuthTemplate submitLabel="提交" />)
    expect(screen.queryByText('登录 YYC³')).toBeNull()
  })

  it('className 透传外层容器', () => {
    render(<AuthTemplate className="bg-zinc-950" />)
    expect(document.querySelector('.bg-zinc-950')).not.toBeNull()
  })
})
