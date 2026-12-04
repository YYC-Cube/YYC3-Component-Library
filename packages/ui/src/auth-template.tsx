'use client'

// ============================================================
// YYC³ · S3 入库件（KB-UI 素材管线 · 2026-12-01 · 批次三）
// 源：KB-UI ui-components/auth-template（认证页卡片模板：标题/副标题/表单插槽/提交）
// 修复：删源件未使用的 FormField 导入（CL 侧该符号归 rhf 版 FormField 正本）；
//       提交按钮文案契约化（submitLabel）；children 即表单插槽。
// ============================================================
import * as React from 'react'

import { cn } from '../lib/utils'
import { Button } from './button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './card'

export interface AuthTemplateProps {
  title?: string
  subtitle?: string
  submitLabel?: string
  onSubmit?: (event: React.FormEvent<HTMLFormElement>) => void
  children?: React.ReactNode
  className?: string
}

export const AuthTemplate = React.forwardRef<HTMLDivElement, AuthTemplateProps>(
  ({ title, subtitle, submitLabel = '提交', onSubmit, children, className }, ref) => {
    return (
      <div
        ref={ref}
        className={cn('flex min-h-screen flex-col items-center justify-center bg-background px-4', className)}
      >
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            {title ? <CardTitle className="text-lg">{title}</CardTitle> : null}
            {subtitle ? <CardDescription>{subtitle}</CardDescription> : null}
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                onSubmit?.(e)
              }}
              className="space-y-4"
            >
              {children}
              <Button type="submit" className="w-full">
                {submitLabel}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    )
  },
)

AuthTemplate.displayName = 'AuthTemplate'
