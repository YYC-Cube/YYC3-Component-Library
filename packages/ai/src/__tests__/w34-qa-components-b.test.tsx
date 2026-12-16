/**
 * @file w34-qa-components-b.test.tsx
 * @description 批次③W34 波长臂二 E——QuickActionsToolbar components 副本 B 面
 *   （W33 45.5S/31.1B/36.7F 单用例首采——本批 app 副本八面双副本对称镜像）：
 *   ①分组页签过滤全链（code 6/ai 5/text 4/document 2/all 17——activeGroup 真
 *   store 联动）②copy 类成功（Check 1.5s 退场+notifications.success 真仓）/
 *   失败（notifications.error）③AI 操作 explain→结果面板（resultTitle+pre+
 *   结果 copy clipboard+hideResult）④processing 态（Loader+底部状态栏+钮禁用）
 *   ⑤Escape+外点 mousedown 双关闭（100ms 延迟挂 listener——内点不关对偶）
 *   ⑥剪贴板面板全链（空态/条目 slice80/语言徽章/时间四档（刚刚·分钟前·小时前
 *   ·天前）/size B·KB/paste/remove stopPropagation/clear）⑦InlineBar components
 *   副本（6 钮+copy copied Check/AI explain showResult/compact 4 钮+展开更多
 *   showToolbar/null+空选区隐藏臂）。
 *   手法库复用：断链 union 锚厂单键注册（W33——'../stores/quickActionsStore'
 *   塌缩 STUB_ID 真仓 spread 供四面）+app services 清仓 mock（qaExecute 共享
 *   spy——双副本执行面统一断言）+fireEvent 直击保 clipboard 桩（W33）+fake
 *   timers（copiedId 1.5s 退场）。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import React from 'react';

import { stubResizeObserver, silenceConsole } from '../../../ui/src/__tests__/helpers';

stubResizeObserver();

/* ── shared hoisted：executeAction 受控 spy（W33 同实例双面共享） ── */
const qaExecute = vi.hoisted(() => vi.fn());
const clipboardWrite = vi.hoisted(() => vi.fn(async () => {}));
const installClipboard = () =>
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: clipboardWrite }, configurable: true });

vi.mock('../app/services/quickActionsService', () => ({
  executeAction: (...args: unknown[]) => qaExecute(...(args as [])),
}));

/* ── components 副本四断链 union 锚厂（W33 weak-c 同键注册） ── */
vi.mock('../stores/quickActionsStore', async () => {
  const qa = await import('../app/stores/quickActionsStore');
  const i18n = await import('../app/stores/i18nStore');
  const notif = await import('../app/stores/notificationStore');
  return {
    useQuickActionsStore: qa.useQuickActionsStore,
    ACTION_DEFINITIONS: qa.ACTION_DEFINITIONS,
    executeAction: (...args: unknown[]) => qaExecute(...(args as [])),
    useI18nStore: i18n.useI18nStore,
    useNotificationStore: notif.useNotificationStore,
  };
});

import { QuickActionsToolbar as ComponentsCopyToolbar, QuickActionsInlineBar as ComponentsCopyInlineBar } from '../components/panels/QuickActionsToolbar';
import { useQuickActionsStore } from '../app/stores/quickActionsStore';
import { useNotificationStore } from '../app/stores/notificationStore';

const CTX = {
  selection: { text: 'const answer = 42;', startLine: 1, endLine: 1 },
  file: { path: '/src/answer.ts', name: 'answer.ts', language: 'typescript', content: 'const answer = 42;' },
};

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

function showToolbar(position: { x: number; y: number } = { x: 40, y: 40 }) {
  act(() => {
    useQuickActionsStore.getState().showToolbar(position, CTX);
  });
}

describe('QuickActionsToolbar（components 副本 B 面——双副本对称镜像）', () => {
  it('分组页签过滤全链：code 6/ai 5/text 4/document 2/all 17（activeGroup 真仓联动）', async () => {
    showToolbar();
    render(<ComponentsCopyToolbar />);
    const count = () => document.querySelectorAll('.max-h-\\[240px\\] > button').length;
    expect(count()).toBe(17);
    await act(async () => {
      fireEvent.click(screen.getByText('代码'));
    });
    expect(count()).toBe(6);
    expect(useQuickActionsStore.getState().activeGroup).toBe('code');
    await act(async () => {
      fireEvent.click(screen.getByText('AI 辅助'));
    });
    expect(count()).toBe(5);
    await act(async () => {
      fireEvent.click(screen.getByText('文本'));
    });
    expect(count()).toBe(4);
    await act(async () => {
      fireEvent.click(screen.getByText('文档'));
    });
    expect(count()).toBe(2);
    await act(async () => {
      fireEvent.click(screen.getByText('全部'));
    });
    expect(count()).toBe(17);
    expect(useQuickActionsStore.getState().activeGroup).toBe('all');
  });

  it('copy 成功：Check 图标 1.5s 退场+notifications.success 真仓断言', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    qaExecute.mockResolvedValue('copied content');
    showToolbar();
    render(<ComponentsCopyToolbar />);
    const copyBtn = document.querySelectorAll('.max-h-\\[240px\\] > button')[0] as HTMLButtonElement;
    await act(async () => {
      fireEvent.click(copyBtn);
    });
    expect(qaExecute).toHaveBeenCalledWith('copy', CTX);
    expect(document.querySelector('.text-green-400')).toBeInTheDocument();
    expect(useNotificationStore.getState().notifications.at(-1)?.title).toBe('已复制');
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1600);
    });
    expect(document.querySelector('.text-green-400')).not.toBeInTheDocument();
  });

  it('copy 失败：notifications.error 真仓断言（err.message 传递）', async () => {
    qaExecute.mockRejectedValue(new Error('copy failed hard'));
    showToolbar();
    render(<ComponentsCopyToolbar />);
    const copyBtn = document.querySelectorAll('.max-h-\\[240px\\] > button')[1] as HTMLButtonElement;
    await act(async () => {
      fireEvent.click(copyBtn);
    });
    const last = useNotificationStore.getState().notifications.at(-1);
    expect(last?.type).toBe('error');
    expect(last?.message).toBe('copy failed hard');
  });

  it('AI 操作 explain→结果面板（title+pre）+结果 copy→clipboard+hideResult', async () => {
    qaExecute.mockResolvedValue('AI 分析结果文本');
    showToolbar();
    render(<ComponentsCopyToolbar />);
    const explainBtn = document.querySelectorAll('.max-h-\\[240px\\] > button')[6] as HTMLButtonElement;
    await act(async () => {
      fireEvent.click(explainBtn);
    });
    expect(qaExecute).toHaveBeenCalledWith('explain', CTX);
    expect(document.querySelector('pre')?.textContent).toBe('AI 分析结果文本');
    expect(useQuickActionsStore.getState().isResultPanelOpen).toBe(true);
    // 结果 copy（fireEvent 直击保 clipboard 桩）
    fireEvent.click(document.querySelector('button[title="复制"]')!);
    await act(async () => {});
    expect(clipboardWrite).toHaveBeenCalledWith('AI 分析结果文本');
    // hideResult
    const panelBtns = document.querySelectorAll('.mt-2 button');
    fireEvent.click(panelBtns[panelBtns.length - 1]);
    expect(useQuickActionsStore.getState().isResultPanelOpen).toBe(false);
  });

  it('processing 态：底部状态栏「处理中...」+对应钮禁用+Loader 图标', () => {
    showToolbar();
    act(() => {
      useQuickActionsStore.setState({
        currentExecution: { id: 'exec-1', actionType: 'explain', status: 'processing', input: '', startedAt: Date.now() },
      });
    });
    render(<ComponentsCopyToolbar />);
    expect(screen.getByText('处理中...')).toBeInTheDocument();
    const items = Array.from(document.querySelectorAll('.max-h-\\[240px\\] > button')) as HTMLButtonElement[];
    const disabled = items.filter((b) => b.disabled);
    expect(disabled.length).toBe(1);
    expect(disabled[0].className).toContain('cursor-wait');
  });

  it('Escape 关+外点 mousedown 关（100ms 延挂 listener）+内点不关对偶', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    showToolbar();
    render(<ComponentsCopyToolbar />);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(useQuickActionsStore.getState().isToolbarVisible).toBe(false);
    // 外点（先重开+推进 100ms 挂 listener）
    showToolbar();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(120);
    });
    fireEvent.mouseDown(document.body);
    expect(useQuickActionsStore.getState().isToolbarVisible).toBe(false);
    // 内点不关
    showToolbar();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(120);
    });
    fireEvent.mouseDown(screen.getByText('代码'));
    expect(useQuickActionsStore.getState().isToolbarVisible).toBe(true);
  });

  it('剪贴板面板全链：空态/条目 slice80/语言/时间四档/size B·KB/paste/remove/clear', async () => {
    showToolbar();
    render(<ComponentsCopyToolbar />);
    // 空态
    fireEvent.click(document.querySelector('button[title="剪贴板"]')!);
    expect(screen.getByText('剪贴板历史')).toBeInTheDocument();
    expect(screen.getByText('暂无剪贴板记录')).toBeInTheDocument();
    // 种四条历史（时间四档+size 双形态）
    act(() => {
      useQuickActionsStore.setState({
        clipboardHistory: [
          { id: 'c1', content: 'const short = 1;', type: 'code', copiedAt: Date.now() - 30_000, language: 'ts', size: 16 },
          { id: 'c2', content: 'y'.repeat(200), type: 'text', copiedAt: Date.now() - 90_000, size: 512 },
          { id: 'c3', content: 'z'.repeat(200), type: 'text', copiedAt: Date.now() - 7_200_000, size: 2048 },
          { id: 'c4', content: 'w'.repeat(200), type: 'text', copiedAt: Date.now() - 172_800_000, size: 4096 },
        ],
      });
    });
    // 条目面
    expect(screen.getByText('const short = 1;')).toBeInTheDocument();
    expect(screen.getByText('ts')).toBeInTheDocument();
    expect(document.body.textContent).toContain('刚刚');
    expect(document.body.textContent).toContain('1分钟前');
    expect(document.body.textContent).toContain('2小时前');
    expect(document.body.textContent).toContain('2天前');
    expect(document.body.textContent).toContain('2.0KB');
    expect(document.body.textContent).toContain('512B');
    // paste（点击条目→clipboard+success）
    fireEvent.click(screen.getByText('const short = 1;'));
    await act(async () => {});
    expect(clipboardWrite).toHaveBeenCalledWith('const short = 1;');
    expect(useNotificationStore.getState().notifications.at(-1)?.title).toBe('已复制');
    // remove（面板内 X 钮 stopPropagation）
    const panelBtns = document.querySelectorAll('.mt-2 button');
    fireEvent.click(panelBtns[panelBtns.length - 1]);
    expect(useQuickActionsStore.getState().clipboardHistory.length).toBe(3);
    // clear
    fireEvent.click(screen.getByTitle('清除历史'));
    expect(useQuickActionsStore.getState().clipboardHistory.length).toBe(0);
    expect(screen.getByText('暂无剪贴板记录')).toBeInTheDocument();
  });
});

describe('QuickActionsInlineBar（components 副本——对称镜像）', () => {
  it('渲染 6 快捷钮+copy copied Check+AI explain showResult 真仓联动', async () => {
    qaExecute.mockResolvedValue('内联 AI 结果');
    render(<ComponentsCopyInlineBar context={CTX} />);
    const bar = document.querySelector('.bg-black\\/20')!;
    expect(bar.querySelectorAll('button').length).toBe(7); // 6 快捷+展开
    // copy 钮
    await act(async () => {
      fireEvent.click(bar.querySelectorAll('button')[0]);
    });
    expect(qaExecute).toHaveBeenCalledWith('copy', CTX);
    expect(bar.querySelector('.text-green-400')).toBeInTheDocument();
    // AI explain（第 3 枚）
    await act(async () => {
      fireEvent.click(bar.querySelectorAll('button')[2]);
    });
    expect(qaExecute).toHaveBeenCalledWith('explain', CTX);
    expect(useQuickActionsStore.getState().isResultPanelOpen).toBe(true);
    expect(useQuickActionsStore.getState().resultContent).toBe('内联 AI 结果');
  });

  it('AI 失败 error 通知+compact 4 钮+展开更多 showToolbar+null/空选区隐藏', async () => {
    qaExecute.mockRejectedValue(new Error('inline failed'));
    const v1 = render(<ComponentsCopyInlineBar context={CTX} />);
    const bar = document.querySelector('.bg-black\\/20')!;
    await act(async () => {
      fireEvent.click(bar.querySelectorAll('button')[2]); // explain AI 失败
    });
    const last = useNotificationStore.getState().notifications.at(-1);
    expect(last?.type).toBe('error');
    expect(last?.message).toBe('inline failed');
    v1.unmount();
    cleanup();
    // compact 模式
    render(<ComponentsCopyInlineBar context={CTX} compact />);
    expect(document.querySelector('.bg-black\\/20')!.querySelectorAll('button').length).toBe(5);
    // 展开更多 → showToolbar 居中
    fireEvent.click(document.querySelector('.bg-black\\/20')!.querySelector('button[title="更多操作"]')!);
    expect(useQuickActionsStore.getState().isToolbarVisible).toBe(true);
    cleanup();
    // null context → 不渲染
    render(<ComponentsCopyInlineBar context={null} />);
    expect(document.querySelector('.bg-black\\/20')).not.toBeInTheDocument();
    cleanup();
    // 空选区 → 不渲染
    render(<ComponentsCopyInlineBar context={{ selection: { text: '' } } as never} />);
    expect(document.querySelector('.bg-black\\/20')).not.toBeInTheDocument();
  });
});
