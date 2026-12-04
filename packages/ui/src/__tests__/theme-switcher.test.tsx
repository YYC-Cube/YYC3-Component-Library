// ============================================================
// YYC³ · S3 入库件测试 ThemeSwitcher（2026-11-30）
// ============================================================
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { ThemeSwitcher } from '../theme-switcher'

describe('ThemeSwitcher', () => {
  it('缺省渲染 light/dark 两档', () => {
    render(<ThemeSwitcher value="light" />)
    expect(screen.getByText('Light')).toBeTruthy()
    expect(screen.getByText('Dark')).toBeTruthy()
    expect(screen.getByRole('radiogroup', { name: '主题切换' })).toBeTruthy()
  })

  it('当前档 aria-checked=true', () => {
    render(<ThemeSwitcher value="dark" />)
    expect(screen.getByText('Dark').getAttribute('aria-checked')).toBe('true')
    expect(screen.getByText('Light').getAttribute('aria-checked')).toBe('false')
  })

  it('点击档位触发 onValueChange', async () => {
    const onValueChange = vi.fn()
    render(<ThemeSwitcher value="light" onValueChange={onValueChange} />)
    await userEvent.click(screen.getByText('Dark'))
    expect(onValueChange).toHaveBeenCalledWith('dark')
  })

  it('options 注入自定义档位（如 cyberpunk）', async () => {
    const onValueChange = vi.fn()
    render(
      <ThemeSwitcher
        value="cyberpunk"
        options={[
          { id: 'cyberpunk', label: 'Cyber' },
          { id: 'liquid-glass', label: 'Glass' },
        ]}
        onValueChange={onValueChange}
      />,
    )
    expect(screen.getByText('Cyber').getAttribute('aria-checked')).toBe('true')
    await userEvent.click(screen.getByText('Glass'))
    expect(onValueChange).toHaveBeenCalledWith('liquid-glass')
    expect(screen.queryByText('Light')).toBeNull()
  })

  it('compact 缩小字号', () => {
    render(<ThemeSwitcher value="light" compact />)
    expect(screen.getByRole('radiogroup').className).toContain('text-sm')
  })
})
