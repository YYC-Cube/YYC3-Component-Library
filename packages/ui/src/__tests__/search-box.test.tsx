// ============================================================
// YYC³ · S3 入库件测试 SearchBox（2026-11-30）
// ============================================================
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { SearchBox } from '../search-box'

describe('SearchBox', () => {
  it('渲染输入框与搜索按钮', () => {
    render(<SearchBox />)
    expect(screen.getByLabelText('搜索输入')).toBeTruthy()
    expect(screen.getByRole('button', { name: '搜索' })).toBeTruthy()
  })

  it('输入后点按钮触发 onSearch 携带输入值', async () => {
    const onSearch = vi.fn()
    render(<SearchBox onSearch={onSearch} placeholder="搜点什么" />)
    await userEvent.type(screen.getByLabelText('搜索输入'), '虚拟列表')
    await userEvent.click(screen.getByRole('button', { name: '搜索' }))
    expect(onSearch).toHaveBeenCalledWith('虚拟列表')
  })

  it('Enter 键同样触发 onSearch', async () => {
    const onSearch = vi.fn()
    render(<SearchBox onSearch={onSearch} />)
    const input = screen.getByLabelText('搜索输入')
    await userEvent.type(input, '蓝图{Enter}')
    expect(onSearch).toHaveBeenCalledWith('蓝图')
  })

  it('defaultValue 作为初始值', async () => {
    const onSearch = vi.fn()
    render(<SearchBox onSearch={onSearch} defaultValue="初始词" />)
    await userEvent.click(screen.getByRole('button', { name: '搜索' }))
    expect(onSearch).toHaveBeenCalledWith('初始词')
  })

  it('自定义 inputLabel / searchLabel 更新可访问名', () => {
    render(<SearchBox inputLabel="全局检索输入" searchLabel="检索" />)
    expect(screen.getByLabelText('全局检索输入')).toBeTruthy()
    expect(screen.getByRole('button', { name: '检索' })).toBeTruthy()
  })
})
