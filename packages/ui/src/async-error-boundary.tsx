'use client'

// ============================================================
// YYC³ · S3 入库件（KB-UI 素材管线 · 2026-12-01）
// 源：KB-UI ui-components/async-error-boundary（异步错误边界，重试 + 降级 UI）
// 修复：① 移除源件非 React 生命周期的死代码静态方法；
//       ② maxRetries 源件声明未实现 → 本版实现重试上限（超限隐藏重试入口）。
// ============================================================
import * as React from 'react'

import { cn } from '../lib/utils'

export interface AsyncErrorInfo {
  componentStack?: string | null
  error: Error
  errorId?: string
  timestamp?: number
}

export interface AsyncErrorFallbackProps {
  error: Error
  onRetry: () => void
  onDismiss: () => void
  /** 剩余可重试次数内为 true（maxRetries 上限控制） */
  canRetry: boolean
}

export interface AsyncErrorBoundaryProps {
  children: React.ReactNode
  onError?: (error: Error, info: AsyncErrorInfo) => void
  onRetry?: () => void
  maxRetries?: number
  fallback?: (props: AsyncErrorFallbackProps) => React.ReactNode
  className?: string
}

interface AsyncErrorBoundaryState {
  hasError: boolean
  error: Error | null
  componentStack: string | null
  retryCount: number
}

function DefaultFallback({ error, onRetry, onDismiss, canRetry }: AsyncErrorFallbackProps) {
  return (
    <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4" role="alert">
      <h3 className="text-sm font-medium text-destructive">出错了</h3>
      <p className="mt-1 text-xs text-muted-foreground">{error.message}</p>
      <div className="mt-2 flex items-center gap-2">
        {canRetry ? (
          <button type="button" onClick={onRetry} className="text-sm text-primary hover:underline">
            重试
          </button>
        ) : null}
        <button type="button" onClick={onDismiss} className="text-sm text-muted-foreground hover:underline">
          关闭
        </button>
      </div>
    </div>
  )
}

export class AsyncErrorBoundary extends React.Component<AsyncErrorBoundaryProps, AsyncErrorBoundaryState> {
  static displayName = 'AsyncErrorBoundary'

  state: AsyncErrorBoundaryState = {
    hasError: false,
    error: null,
    componentStack: null,
    retryCount: 0,
  }

  static getDerivedStateFromError(error: Error): AsyncErrorBoundaryState {
    return { hasError: true, error, componentStack: null, retryCount: 0 }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    const info: AsyncErrorInfo = {
      error,
      errorId: `err-${Date.now()}`,
      timestamp: Date.now(),
      ...(errorInfo.componentStack ? { componentStack: errorInfo.componentStack } : {}),
    }
    this.props.onError?.(error, info)
    this.setState({ hasError: true, error, componentStack: info.componentStack ?? null, retryCount: 0 })
  }

  handleRetry = () => {
    this.setState((prev) => ({
      hasError: false,
      error: null,
      componentStack: null,
      retryCount: prev.retryCount + 1,
    }))
    this.props.onRetry?.()
  }

  handleDismiss = () => {
    this.setState({ hasError: false, error: null, componentStack: null, retryCount: 0 })
  }

  render() {
    const { children, fallback, maxRetries = 3, className } = this.props
    const { hasError, error, retryCount } = this.state

    if (hasError && error) {
      const canRetry = retryCount < maxRetries
      const renderFallback = fallback ?? DefaultFallback
      return (
        <div className={className}>
          {renderFallback({ error, onRetry: this.handleRetry, onDismiss: this.handleDismiss, canRetry })}
        </div>
      )
    }

    return <>{children}</>
  }
}