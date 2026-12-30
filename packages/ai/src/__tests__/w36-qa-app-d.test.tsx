/**
 * @file w36-qa-app-d.test.tsx
 * @description 批次③W36 波长臂一——QA app 副本 93.63S 残点清（W35 输入清单
 *   ①：w33-weak-c 测者 L125/436/477 三残线，W20 甄别波真值驱动手法复用）：
 *   ①toolbar AI 拒绝非 Error 值→error 通知 message ''（L125 语句+cond false
 *   侧——W33 仅 Error 型拒绝/W35 仅 components 副本对称臂，app 副本本批首采）。
 *   ②InlineBar AI 拒绝非 Error 值→error 通知 message ''（L477 对偶补采）。
 *   ③剪贴板面板「天前」时间档（L436 formatTimeAgo >=24h 分支——W33 条目面仅
 *   覆盖 刚刚/小时前 两档，本批 copiedAt 25h 种子补第三档）+「分钟前」档
 *   （L434——JSON 全量实证的第 4 残线，W33 文本报告截断未显）+InlineBar
 *   copy 类成功通知臂（L468 notifications.success——W33 仅 components 副本
 *   采 copied 态，app 副本本行未执行）。
 *   【components 副本死守卫臂甄别（W35 登记项 W36 裁决：保留留矿）】
 *   L102/L463 `if (!context) return` 渲染门死守卫不删，三据：
 *   a) TS 窄化承重——context: ActionContext | null，删守卫后 executeAction
 *      调用点类型收窄断裂，需 `!` 断言反模式替代（劣化胜于守卫）；
 *   b) store API 原子性实证——showToolbar 单 set() 同步写 visibility+context，
 *      生产路径不可达 null，但 zustand setState 公开可变（devtools/HMR），
 *      守卫为廉价防御硬化；
 *   c) 双副本孪生同步——app/components 两份同构守卫，单侧删除制造孪生漂移
 *      （整应用误迁技术债的镜像对齐约束）。
 *   W35 头注「登记维持·不攻坚」升级为「甄别保留」结论，ICON_MAP fallback
 *   （L226）/find miss 兜底（L121/L472）登记维持不重复攻坚。
 *   手法库复用：app 副本真仓直驱（w33-weak-c 同式：真 zustand 三仓+清仓
 *   mock）+fake timers advanceTimersByTimeAsync+fireEvent 直击保 clipboard
 *   桩+notifications 真仓断言。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import React from 'react';

import { stubResizeObserver, silenceConsole } from '../../../ui/src/__tests__/helpers';

stubResizeObserver();

/* ── qaExecute 断链单厂 + clipboard 桩（W33/W35 同式） ── */
const qaExecute = vi.hoisted(() => vi.fn());
const clipboardWrite = vi.hoisted(() => vi.fn(async () => {}));
const installClipboard = () =>
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: clipboardWrite }, configurable: true });

/* ── app 副本 quickActionsService 清仓 mock（可解析 specifier 独立注册） ── */
vi.mock('../app/services/quickActionsService', () => ({
  executeAction: (...args: unknown[]) => qaExecute(...(args as [])),
}));

import { QuickActionsToolbar, QuickActionsInlineBar } from '../app/components/panels/QuickActionsToolbar';
import { useQuickActionsStore } from '../app/stores/quickActionsStore';
import { useNotificationStore } from '../app/stores/notificationStore';

const CTX = {
  selection: { text: 'const answer = 42;', startLine: 1, endLine: 1 },
  file: { path: '/src/answer.ts', name: 'answer.ts', language: 'typescript', content: 'const answer = 42;' },
};

function showToolbar(position: { x: number; y: number } = { x: 40, y: 40 }) {
  act(() => {
    useQuickActionsStore.getState().showToolbar(position, CTX);
  });
}

beforeEach(() => {
  silenceConsole();
  qaExecute.mockReset();
  clipboardWrite.mockClear();
  installClipboard();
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
  });
  useNotificationStore.setState({ notifications: [] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  cleanup();
});

describe('W36 QuickActionsToolbar app 副本（L125 AI 非 Error catch 残点）', () => {
  it('AI explain 拒绝非 Error 值→error 通知 message 空（L125 语句+cond false 侧）', async () => {
    qaExecute.mockRejectedValue(42);
    showToolbar();
    render(<QuickActionsToolbar />);
    // explain = 全组第 7 钮（code 6 项后首个 AI 项——w35 components 副本同锚）
    const explainBtn = document.querySelectorAll('.max-h-\\[240px\\] > button')[6] as HTMLButtonElement;
    await act(async () => {
      fireEvent.click(explainBtn);
    });
    const last = useNotificationStore.getState().notifications.at(-1);
    expect(last?.type).toBe('error');
    expect(last?.title).toBe('错误');
    expect(last?.message).toBe('');
  });
});

describe('W36 QuickActionsInlineBar app 副本（L477 AI 非 Error catch 对偶）', () => {
  it('AI refactor 拒绝非 Error 值→error 通知 message 空（L477 补采）', async () => {
    qaExecute.mockRejectedValue('plain string rejection');
    render(<QuickActionsInlineBar context={CTX} />);
    const bar = document.querySelector('.bg-black\\/20')!;
    await act(async () => {
      fireEvent.click(bar.querySelectorAll('button')[3]); // refactor
    });
    const last = useNotificationStore.getState().notifications.at(-1);
    expect(last?.type).toBe('error');
    expect(last?.title).toBe('错误');
    expect(last?.message).toBe('');
  });

  it('copy 类成功臂：executeAction resolved→success 通知+1.5s 复位（L467-468 补采）', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    qaExecute.mockResolvedValue('copied');
    render(<QuickActionsInlineBar context={CTX} />);
    const bar = () => document.querySelector('.bg-black\\/20')!;
    await act(async () => {
      fireEvent.click(bar().querySelectorAll('button')[0]); // copy
    });
    expect(qaExecute).toHaveBeenCalledWith('copy', CTX);
    const last = useNotificationStore.getState().notifications.at(-1);
    expect(last?.type).toBe('success');
    expect(last?.title).toBe('已复制');
    // copied 态绿显（app 副本 copiedAction 首采）
    expect(bar().querySelector('.text-green-400')).toBeInTheDocument();
    // 1.5s 复位（setTimeout 回调语句——w35 components 副本对称臂同式）
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1600);
    });
    expect(bar().querySelector('.text-green-400')).not.toBeInTheDocument();
  });
});

describe('W36 app 副本剪贴板面板（L436 formatTimeAgo 天前档）', () => {
  it('copiedAt >=24h 条目→「1天前」时间档（L436 第三档补采）', () => {
    showToolbar();
    render(<QuickActionsToolbar />);
    fireEvent.click(document.querySelector('button[title="剪贴板"]')!);
    expect(screen.getByText('剪贴板历史')).toBeInTheDocument();
    act(() => {
      useQuickActionsStore.setState({
        clipboardHistory: [
          {
            id: 'old-1',
            content: 'const stale = true;',
            type: 'code',
            copiedAt: Date.now() - 25 * 60 * 60 * 1000, // 25h 前→天前档
            language: 'ts',
            size: 18,
          },
        ],
      });
    });
    expect(screen.getByText('const stale = true;')).toBeInTheDocument();
    expect(document.body.textContent).toContain('1天前');
  });

  it('copiedAt 30 分钟前条目→「30分钟前」时间档（L434 第二档补采）', () => {
    showToolbar();
    render(<QuickActionsToolbar />);
    fireEvent.click(document.querySelector('button[title="剪贴板"]')!);
    act(() => {
      useQuickActionsStore.setState({
        clipboardHistory: [
          { id: 'mid-1', content: 'let mid = 2;', type: 'code', copiedAt: Date.now() - 30 * 60 * 1000, size: 11 },
        ],
      });
    });
    expect(document.body.textContent).toContain('30分钟前');
  });
});
