// ============================================================
// YYC³ · S3 入库件（KB-UI 素材管线 · 2026-11-30）
// 源：KB-UI ui-components/search-box（Input + Button 搜索组合，Enter 与按钮双触发）
// ============================================================
import * as React from 'react'

import { cn } from '../lib/utils'
import { Button } from './button'
import { Input } from './input'

export interface SearchBoxProps {
  placeholder?: string
  defaultValue?: string
  onSearch?: (value: string) => void
  searchLabel?: string
  inputLabel?: string
  className?: string
}

export const SearchBox = React.forwardRef<HTMLDivElement, SearchBoxProps>(
  ({ placeholder, defaultValue = '', onSearch, searchLabel = '搜索', inputLabel = '搜索输入', className }, ref) => {
    const [inputValue, setInputValue] = React.useState(defaultValue)

    const handleSearch = () => {
      onSearch?.(inputValue)
    }

    return (
      <div ref={ref} className={cn('flex w-full max-w-sm', className)}>
        <Input
          placeholder={placeholder}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onSearch?.(inputValue)
          }}
          aria-label={inputLabel}
          className="flex-1 rounded-r-none"
        />
        <Button onClick={handleSearch} className="rounded-l-none" aria-label={searchLabel}>
          {searchLabel}
        </Button>
      </div>
    )
  },
)

SearchBox.displayName = 'SearchBox'
