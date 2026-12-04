// ============================================================
// YYC³ · S3 入库件（KB-UI 素材管线 · 2026-11-30）
// 源：KB-UI ui-components/theme-switcher（纯受控主题切换分段控件）
// 泛化：主题档位由 options 注入（缺省 light/dark，与 @yyc3/theme 明暗模式对齐），
//       不在基座内固化具体主题名；受控 value / onValueChange 驱动。
// ============================================================
import * as React from 'react'

import { cn } from '../lib/utils'

export interface ThemeOption {
  id: string
  label: string
}

export interface ThemeSwitcherProps {
  options?: ThemeOption[]
  value?: string
  onValueChange?: (id: string) => void
  compact?: boolean
  className?: string
}

const DEFAULT_OPTIONS: ThemeOption[] = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
]

export const ThemeSwitcher = React.forwardRef<HTMLDivElement, ThemeSwitcherProps>(
  ({ options = DEFAULT_OPTIONS, value, onValueChange, compact = false, className }, ref) => {
    return (
      <div
        ref={ref}
        role="radiogroup"
        aria-label="主题切换"
        className={cn('inline-flex items-center gap-1', compact ? 'text-sm' : 'text-base', className)}
      >
        {options.map((option) => {
          const isActive = option.id === value
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={isActive}
              onClick={() => onValueChange?.(option.id)}
              className={cn(
                'rounded px-2 py-1 hover:bg-muted',
                isActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground',
              )}
            >
              {option.label}
            </button>
          )
        })}
      </div>
    )
  },
)

ThemeSwitcher.displayName = 'ThemeSwitcher'
