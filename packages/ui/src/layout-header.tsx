'use client'

// ============================================================
// YYC³ · S3 入库件（KB-UI 素材管线 · 2026-12-01）
// 源：KB-UI ui-components/layout-header（顶栏：Logo/菜单/通知/用户区）
// 修复：通知角标数量源件硬编码"3" → notificationCount 契约化；移除未使用导入。
// ============================================================
import * as React from 'react'
import { Bell, Menu } from 'lucide-react'

import { cn } from '../lib/utils'
import { Avatar, AvatarFallback, AvatarImage } from './avatar'
import { Badge } from './badge'
import { Button } from './button'

export interface LayoutHeaderProps {
  title?: string
  onMenuClick?: () => void
  onNotificationClick?: () => void
  /** 通知角标数量；缺省/0 不显示角标 */
  notificationCount?: number
  userName?: string
  userAvatarUrl?: string
  className?: string
}

export function LayoutHeader({
  title,
  onMenuClick,
  onNotificationClick,
  notificationCount,
  userName,
  userAvatarUrl,
  className,
}: LayoutHeaderProps) {
  return (
    <header
      className={cn(
        'sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60',
        className,
      )}
    >
      <div className="flex h-14 items-center justify-between px-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={onMenuClick} aria-label="打开菜单">
            <Menu className="h-5 w-5" />
          </Button>
          {title ? <span className="text-lg font-semibold tracking-tight">{title}</span> : null}
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={onNotificationClick} aria-label={notificationCount ? `通知（${notificationCount} 条未读）` : '通知'}>
            <Bell className="h-5 w-5" />
            {notificationCount ? (
              <Badge variant="destructive" className="-mr-1 -mt-1 h-4 min-w-4 rounded-full px-1 text-[10px] leading-4">
                {notificationCount}
              </Badge>
            ) : null}
          </Button>
          <div className="flex items-center gap-2">
            {userName ? (
              <>
                <span className="hidden text-sm font-medium sm:block">{userName}</span>
                <Avatar className="h-7 w-7">
                  {userAvatarUrl ? <AvatarImage src={userAvatarUrl} alt={userName} /> : null}
                  <AvatarFallback>{userName.slice(0, 1)}</AvatarFallback>
                </Avatar>
              </>
            ) : (
              <Button variant="outline" size="sm">
                登录
              </Button>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}

LayoutHeader.displayName = 'LayoutHeader'
