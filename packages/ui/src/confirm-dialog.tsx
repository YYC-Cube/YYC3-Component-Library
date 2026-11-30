// ============================================================
// YYC³ · S3 入库件（KB-UI 素材管线 · 2026-11-30）
// 源：KB-UI ui-components/confirm-dialog（AST 抽取 → 剥离业务耦合 → 基座 Card/Button 族重建）
// 纯受控确认对话框：open / onConfirm / onCancel 驱动，default / warning / danger 三变体
// ============================================================
import * as React from 'react'
import { AlertTriangle, ShieldAlert, Trash2 } from 'lucide-react'

import { cn } from '../lib/utils'
import { Button } from './button'
import { Card, CardContent, CardHeader, CardTitle } from './card'

export type ConfirmVariant = 'default' | 'warning' | 'danger'

export interface ConfirmDialogProps {
  open: boolean
  title?: string
  content?: string
  variant?: ConfirmVariant
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: () => void
  onCancel: () => void
  className?: string
}

const VARIANT_CONFIG: Record<ConfirmVariant, { icon: React.ReactNode; confirmClass: string }> = {
  default: {
    icon: <ShieldAlert className="h-5 w-5 text-blue-400" />,
    confirmClass: 'bg-primary text-primary-foreground hover:bg-primary/90',
  },
  warning: {
    icon: <AlertTriangle className="h-5 w-5 text-amber-400" />,
    confirmClass: 'bg-amber-600 text-white hover:bg-amber-500',
  },
  danger: {
    icon: <Trash2 className="h-5 w-5 text-red-400" />,
    confirmClass: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
  },
}

export function ConfirmDialog({
  open = false,
  title = '确认操作',
  content,
  variant = 'default',
  confirmLabel = '确认',
  cancelLabel = '取消',
  onConfirm,
  onCancel,
  className,
}: ConfirmDialogProps) {
  if (!open) return null

  const config = VARIANT_CONFIG[variant]

  return (
    <div
      className={cn('fixed inset-0 z-50 flex items-center justify-center', className)}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={onCancel} aria-hidden="true" />
      <Card className="mx-4 w-full max-w-md p-4 shadow-lg duration-200 animate-in fade-in zoom-in">
        <CardHeader className="flex flex-row items-center gap-2 space-y-0">
          {config.icon}
          <CardTitle className="text-lg">{title}</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          {content ? <p className="mb-4 text-sm text-muted-foreground">{content}</p> : null}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={onCancel}>
              {cancelLabel}
            </Button>
            <Button size="sm" className={config.confirmClass} onClick={onConfirm}>
              {confirmLabel}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

ConfirmDialog.displayName = 'ConfirmDialog'
