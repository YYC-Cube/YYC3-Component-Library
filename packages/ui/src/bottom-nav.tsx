// ============================================================
// YYC³ · S3 入库件（KB-UI 素材管线 · 2026-11-30）
// 源：KB-UI ui-components/bottom-nav（移动端底部导航，纯受控 activeId / onItemClick）
// 修复：角标 Badge 的 absolute 定位补 button relative 锚点。
// ============================================================
import * as React from 'react'

import { cn } from '../lib/utils'
import { Badge } from './badge'

export interface BottomNavItem {
  id: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  badge?: number
}

export interface BottomNavProps {
  items: BottomNavItem[]
  activeId: string
  onItemClick: (id: string) => void
  className?: string
}

export function BottomNav({ items, activeId, onItemClick, className }: BottomNavProps) {
  return (
    <nav
      className={cn(
        'fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-background/90 px-4 pb-4 backdrop-blur',
        className,
      )}
      role="navigation"
      aria-label="底部导航"
    >
      <div className="flex h-14 items-center justify-around gap-2">
        {items.map((item) => {
          const isActive = item.id === activeId
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onItemClick(item.id)}
              aria-pressed={isActive}
              aria-label={item.label}
              className={cn(
                'relative flex flex-col items-center justify-center gap-1 rounded-lg px-3 py-2 transition-colors',
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
              )}
            >
              <item.icon className={cn('h-5 w-5', isActive ? 'text-primary' : 'text-muted')} />
              <span className="text-xs font-medium">{item.label}</span>
              {item.badge ? (
                <Badge variant="destructive" className="absolute right-0 top-0 mr-1 mt-1 h-3 w-3 p-0 text-[8px] leading-3">
                  {item.badge}
                </Badge>
              ) : null}
            </button>
          )
        })}
      </div>
    </nav>
  )
}

BottomNav.displayName = 'BottomNav'
