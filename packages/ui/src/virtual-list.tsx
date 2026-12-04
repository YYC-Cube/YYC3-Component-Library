// ============================================================
// YYC³ · S3 入库件（KB-UI 素材管线 · 2026-11-30）
// 源：KB-UI ui-components/virtual-list（虚拟滚动列表，零依赖窗口化渲染）
// 修复：① 源件 useImperativeHandle 箭头函数体多一个右括号（冻结卷已知缺陷①）；
//       ② 源件行元素 flow + translateY 双重偏移导致窗口外行错位 → 改绝对定位行。
// ============================================================
import * as React from 'react'

import { cn } from '../lib/utils'

export interface VirtualListItem {
  id: string
  [key: string]: unknown
}

export interface VirtualListProps {
  items: VirtualListItem[]
  /** 视口高度（px） */
  height?: number
  /** 单行高度（px） */
  itemHeight?: number
  renderItem: (item: VirtualListItem, index: number) => React.ReactNode
  className?: string
}

export interface VirtualListRef {
  scrollToIndex: (index: number) => void
}

/** 窗口化数学（纯函数，便于单测）：由滚动位置推导可见区间 */
export function calcWindow(scrollTop: number, itemHeight: number, viewportHeight: number, count: number) {
  const visibleCount = Math.ceil(viewportHeight / itemHeight) + 1
  const maxStart = Math.max(0, count - visibleCount)
  const startIndex = Math.min(Math.floor(Math.max(0, scrollTop) / itemHeight), maxStart)
  const endIndex = Math.min(startIndex + visibleCount, count)
  return { startIndex, endIndex, visibleCount }
}

export const VirtualList = React.forwardRef<VirtualListRef, VirtualListProps>(
  ({ items, height = 400, itemHeight = 40, renderItem, className }, ref) => {
    const containerRef = React.useRef<HTMLDivElement>(null)
    const [scrollTop, setScrollTop] = React.useState(0)

    const { startIndex, endIndex } = calcWindow(scrollTop, itemHeight, height, items.length)

    const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
      setScrollTop(e.currentTarget.scrollTop)
    }

    React.useImperativeHandle(ref, () => ({
      scrollToIndex: (index: number) => {
        const top = Math.max(0, index * itemHeight)
        // ignore-if：containerRef 在组件挂载后恒存在，false 分支经渲染路径不可达（istanbul 豁免附理由）
        if (containerRef.current) containerRef.current.scrollTop = top
        setScrollTop(top)
      },
    }))

    const visibleItems = items.slice(startIndex, endIndex)

    return (
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className={cn('relative overflow-auto', className)}
        style={{ height }}
        role="list"
        aria-label="虚拟滚动列表"
      >
        <div style={{ height: items.length * itemHeight, position: 'relative' }}>
          {visibleItems.map((item, offset) => {
            const index = startIndex + offset
            return (
              <div
                key={item.id}
                role="listitem"
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  height: itemHeight,
                  transform: `translateY(${index * itemHeight}px)`,
                }}
              >
                {renderItem(item, index)}
              </div>
            )
          })}
        </div>
      </div>
    )
  },
)

VirtualList.displayName = 'VirtualList'
