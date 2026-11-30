// ============================================================
// YYC³ · S3 入库件测试 VirtualList（2026-11-30）
// jsdom 无布局引擎（scrollTop 恒 0），滚动行为分两层测：
//   ① 窗口数学 → 纯函数 calcWindow 直测（确定性）
//   ② 组件行为 → act 包裹 ref 调用 + defineProperty 覆盖 scrollTop 读数
// ============================================================
import { describe, expect, it } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'

import { calcWindow, VirtualList, type VirtualListRef } from '../virtual-list'

const ITEMS = Array.from({ length: 100 }, (_, i) => ({ id: `item-${i}`, label: `条目 ${i}` }))

describe('calcWindow 窗口数学', () => {
  it('起点 0：可见 [0, ceil(高/行高)+1)', () => {
    const w = calcWindow(0, 40, 400, 100)
    expect(w.startIndex).toBe(0)
    expect(w.endIndex).toBe(11)
  })
  it('滚动推进窗口起点', () => {
    const w = calcWindow(40 * 90, 40, 400, 100)
    expect(w.startIndex).toBe(89) // maxStart = 100 - 11 = 89，末窗钳制生效
    expect(w.endIndex).toBe(100)
  })
  it('末尾钳制：不越过 count', () => {
    const w = calcWindow(40 * 99, 40, 400, 100)
    expect(w.startIndex).toBe(89)
    expect(w.endIndex).toBe(100)
  })
  it('空列表：零窗口', () => {
    const w = calcWindow(0, 40, 400, 0)
    expect(w.startIndex).toBe(0)
    expect(w.endIndex).toBe(0)
  })
  it('负 scrollTop 视为 0', () => {
    expect(calcWindow(-500, 40, 400, 100).startIndex).toBe(0)
  })
})

describe('VirtualList 组件', () => {
  it('仅渲染视口窗口内的条目（100 条只出 ~11 个 DOM 行）', () => {
    render(<VirtualList items={ITEMS} height={400} itemHeight={40} renderItem={(item) => <div>{item.label}</div>} />)
    expect(screen.getByRole('list', { name: '虚拟滚动列表' })).toBeTruthy()
    const rows = screen.getAllByRole('listitem')
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.length).toBeLessThanOrEqual(14)
  })

  it('首行是第一条数据', () => {
    render(<VirtualList items={ITEMS} height={400} itemHeight={40} renderItem={(item) => <div>{item.label}</div>} />)
    expect(screen.getByText('条目 0')).toBeTruthy()
  })

  it('scroll 事件推进窗口起点（defineProperty 覆盖 scrollTop 读数）', () => {
    const { container } = render(
      <VirtualList items={ITEMS} height={400} itemHeight={40} renderItem={(item) => <div>{item.label}</div>} />,
    )
    const scroller = container.firstElementChild as HTMLElement
    Object.defineProperty(scroller, 'scrollTop', { value: 40 * 90, configurable: true })
    fireEvent.scroll(scroller)
    expect(screen.queryByText('条目 0')).toBeNull()
    expect(screen.getByText('条目 95')).toBeTruthy()
  })

  it('ref.scrollToIndex 滚动到指定索引（act 包裹状态更新）', () => {
    let refObj: VirtualListRef | null = null
    render(
      <VirtualList
        ref={(r) => { refObj = r }}
        items={ITEMS}
        height={400}
        itemHeight={40}
        renderItem={(item) => <div>{item.label}</div>}
      />,
    )
    act(() => { refObj!.scrollToIndex(90) })
    expect(screen.queryByText('条目 0')).toBeNull()
    expect(screen.getByText('条目 92')).toBeTruthy()
  })

  it('空 items 渲染空列表不抛错', () => {
    render(<VirtualList items={[]} height={400} itemHeight={40} renderItem={(item) => <div>{String(item)}</div>} />)
    expect(screen.getByRole('list', { name: '虚拟滚动列表' })).toBeTruthy()
  })
})
