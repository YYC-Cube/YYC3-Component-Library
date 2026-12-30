/**
 * @file w35-qa-components-c.test.tsx
 * @description 批次③W35 波长臂二——QuickActionsToolbar components 副本残点清
 *   （W34 残 3.6S/14.6B 真值驱动）：
 *   ①InlineBar copiedAction 1.5s 复位对称补（W34 仅断言 copied 绿显未断复位
 *   ——主 toolbar copiedId 1.5s 退场已锁（w34 L135 advance 1600），InlineBar
 *   setTimeout reset（L468）未执行到。本批 advance 1600 对称补+图标复原断言）。
 *   ②InlineBar AI 拒绝非 Error 值→error 通知 message ''（L477 cond false 侧）。
 *   ③toolbar AI 拒绝非 Error 值→error 通知（L125 语句+err instanceof Error
 *   cond false 侧——W34 仅 Error 型拒绝）。
 *   【W36 甄别翻转（2026-12-30）】L102/L463 !context 早退死守卫——W35 登记
 *   维持项经 W36 甄别裁决「保留留矿」，三据见 w36-qa-app-d 头注（TS 窄化
 *   承载/store API 原子性但 setState 公开可变/双副本孪生同步约束）。ICON_MAP
 *   fallback（L226）与 find miss 兜底（L121/L472）登记维持不重复攻坚。
 *   手法库复用：components 副本四断链 union 锚厂（W33 weak-c/W34 同键注册）+
 *   fake timers advanceTimersByTimeAsync（W34 toolbar 复位同式）+fireEvent
 *   直击保 clipboard 桩（W33）。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react'
import React from 'react'

import { stubResizeObserver, silenceConsole } from '../../../ui/src/__tests__/helpers'

stubResizeObserver()

/* ── qaExecute 断链单厂 ── */
const qaExecute = vi.hoisted(() => vi.fn())
const clipboardWrite = vi.hoisted(() => vi.fn(async () => {}))

const installClipboard = () =>
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: clipboardWrite }, configurable: true })

vi.mock('../app/services/quickActionsService', () => ({
  executeAction: (...args: unknown[]) => qaExecute(...(args as [])),
}))

/* ── components 副本四断链 union 锚厂（W33 weak-c/W34 同键注册） ── */
vi.mock('../stores/quickActionsStore', async () => {
  const qa = await import('../app/stores/quickActionsStore')
  const i18n = await import('../app/stores/i18nStore')
  const notif = await import('../app/stores/notificationStore')
  return {
    useQuickActionsStore: qa.useQuickActionsStore,
    ACTION_DEFINITIONS: qa.ACTION_DEFINITIONS,
    executeAction: (...args: unknown[]) => qaExecute(...(args as [])),
    useI18nStore: i18n.useI18nStore,
    useNotificationStore: notif.useNotificationStore,
  }
})

import { QuickActionsToolbar as ComponentsCopyToolbar, QuickActionsInlineBar as ComponentsCopyInlineBar } from '../components/panels/QuickActionsToolbar'
import { useQuickActionsStore } from '../app/stores/quickActionsStore'
import { useNotificationStore } from '../app/stores/notificationStore'

const CTX = {
  selection: { text: 'const answer = 42;', startLine: 1, endLine: 1 },
  file: { path: '/src/answer.ts', name: 'answer.ts', language: 'typescript', content: 'const answer = 42;' },
}

beforeEach(() => {
  silenceConsole()
  qaExecute.mockReset()
  clipboardWrite.mockClear()
  installClipboard()
  useQuickActionsStore.setState({
    isToolbarVisible: false,
    activeGroup: 'all',
    context: null,
    currentExecution: null,
    clipboardHistory: [],
    isClipboardPanelOpen: false,
    resultContent: null,
    resultTitle: null,
    isResultPanelOpen: false,
  })
  useNotificationStore.setState({ notifications: [] })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  cleanup()
})

describe('W35 QuickActionsInlineBar components 副本（copiedAction 复位对称补）', () => {
  it('copy→绿显→1.5s 复位：setTimeout reset 执行+Check 图标复原（L468 对称补）', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    qaExecute.mockResolvedValue('copied')
    render(<ComponentsCopyInlineBar context={CTX} />)
    const bar = () => document.querySelector('.bg-black\\/20')!
    const copyBtn = bar().querySelectorAll('button')[0]
    await act(async () => {
      fireEvent.click(copyBtn)
    })
    expect(qaExecute).toHaveBeenCalledWith('copy', CTX)
    // copied 态：绿字+Check 图标
    expect(bar().querySelector('.text-green-400')).toBeInTheDocument()
    expect(bar().querySelector('.lucide-check')).not.toBeNull()
    // 1.5s 复位（W35 对称补——W34 未 advance）：绿退+图标复原
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1600)
    })
    expect(bar().querySelector('.text-green-400')).not.toBeInTheDocument()
    expect(bar().querySelector('.lucide-check')).toBeNull()
  })

  it('AI 拒绝非 Error 值→error 通知 message 空（L477 cond false 侧）', async () => {
    qaExecute.mockRejectedValue('plain string rejection')
    render(<ComponentsCopyInlineBar context={CTX} />)
    const bar = document.querySelector('.bg-black\\/20')!
    await act(async () => {
      fireEvent.click(bar.querySelectorAll('button')[2]) // explain
    })
    const last = useNotificationStore.getState().notifications.at(-1)
    expect(last?.type).toBe('error')
    expect(last?.message).toBe('')
  })
})

describe('W35 QuickActionsToolbar components 副本（AI 非 Error catch 臂）', () => {
  it('AI explain 拒绝非 Error 值→error 通知 message 空（L125+cond false 侧）', async () => {
    qaExecute.mockRejectedValue(42)
    act(() => {
      useQuickActionsStore.getState().showToolbar({ x: 40, y: 40 }, CTX)
    })
    render(<ComponentsCopyToolbar />)
    const explainBtn = document.querySelectorAll('.max-h-\\[240px\\] > button')[6] as HTMLButtonElement
    await act(async () => {
      fireEvent.click(explainBtn)
    })
    const last = useNotificationStore.getState().notifications.at(-1)
    expect(last?.type).toBe('error')
    expect(last?.title).toBe('错误')
    expect(last?.message).toBe('')
  })
})
