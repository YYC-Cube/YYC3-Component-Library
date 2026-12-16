/**
 * @file w33-weak-c.test.tsx
 * @description 批次③W33 波长六——低面深驱 QuickActionsToolbar 双副本
 *   （app 副本 19.09S(110) 深驱 + components 副本 0S(110) 首采）。
 *   双副本分治（W27 LeftSidebar 先例复用）：
 *   · app 副本真仓直驱：quickActionsStore/i18nStore/notificationStore 真
 *     zustand 仓（setState/showToolbar 驱动+notifications 真仓断言），
 *     quickActionsService 清仓 mock（可解析 specifier 独立 mock 不塌缩）。
 *   · components 副本四断链 union 锚厂（'../stores/quickActionsStore' 单键
 *     注册——同塌缩唯一 STUB_ID 供 '../../stores/quickActionsStore'+'../
 *     services/quickActionsService'+'../stores/i18nStore'+'../stores/
 *     notificationStore' 四断链面——真仓 spread + executeAction 受控 spy）。
 *   app 副本臂：标题栏+chars 计数；五分组页签过滤（18/6/5/4/2 项）；copy
 *   类即执行（copiedId Check 1.5s 退场+notifications.success）；AI 操作
 *   （explain→showResult 结果面板+copy 钮 clipboard+hideResult）；执行失败
 *   notifications.error；processing 态（Loader+底栏+钮禁用）；Escape 关；
 *   外点 mousedown 关（100ms 后挂 listener）；剪贴板面板（空态/条目面
 *   slice 80+语言+时间+size B/KB/remove/clear/paste）；QuickActionsInlineBar
 *   （6 快捷钮/copy copied 态/AI 臂/compact 4 钮/null context 隐/无选区隐/
 *   展开更多 showToolbar）。
 *   手法库复用：双副本真仓 spread+断链 union 单键锚厂（W27）、清仓 mock 与
 *   塌缩 mock 分注册（W24 互覆盖教训——单文件仅一个 unresolved 注册）、
 *   clipboard 桩 fireEvent 直击（W32 user-event 自装桥覆盖手法）、
 *   notifications 真仓断言、Escape/外点全局事件、console 静音。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { stubResizeObserver, silenceConsole } from '../../../ui/src/__tests__/helpers';

stubResizeObserver();
const user = () => userEvent.setup({ delay: 0 });

/* ── shared hoisted：executeAction 受控 spy（app 清仓 mock 与 components
 *    塌缩 union 厂共用同一实例——双副本执行面统一断言） ── */
const qaExecute = vi.hoisted(() => vi.fn());
const clipboardWrite = vi.hoisted(() => vi.fn(async () => {}));
const installClipboard = () =>
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: clipboardWrite }, configurable: true });

/* ── app 副本 quickActionsService 清仓 mock（可解析 specifier——独立注册） ── */
vi.mock('../app/services/quickActionsService', () => ({
  executeAction: (...args: unknown[]) => qaExecute(...(args as [])),
}));

/* ── components 副本四断链 union 锚厂（单键注册 '../stores/quickActionsStore'
 *    ——包 src/stores/ 目录不存在→同塌缩唯一 STUB_ID；真仓 spread+受控面） ── */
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

import { QuickActionsToolbar, QuickActionsInlineBar } from '../app/components/panels/QuickActionsToolbar';
import { QuickActionsToolbar as ComponentsCopyToolbar } from '../components/panels/QuickActionsToolbar';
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
});

function showToolbar(position: { x: number; y: number } = { x: 40, y: 40 }) {
  act(() => {
    useQuickActionsStore.getState().showToolbar(position, CTX);
  });
}

/* ════════════════════════════════════════════════════════════════════════
 * app 副本
 * ════════════════════════════════════════════════════════════════════════ */
describe('QuickActionsToolbar（app 副本）', () => {
  it('工具栏渲染：标题+chars 计数+五分组页签+18 操作项+图标钮', () => {
    showToolbar();
    render(<QuickActionsToolbar />);
    // 标题（t('qa.title')——真 i18n 翻译或键回退）
    const title = document.querySelector('.text-\\[11px\\]')!;
    expect(title.textContent?.length).toBeGreaterThan(0);
    // 选区 chars 计数
    expect(screen.getByText('18 chars')).toBeInTheDocument();
    // 五分组页签（真 i18n 译文——zhCN languagePack）
    for (const tab of ['全部', '代码', 'AI 辅助', '文本', '文档']) {
      expect(screen.getByText(tab)).toBeInTheDocument();
    }
    // 17 操作项（ACTION_DEFINITIONS 实况：code 6+ai 5+text 4+document 2）+AI 徽章 13
    const items = document.querySelectorAll('.max-h-\\[240px\\] > button');
    expect(items.length).toBe(17);
    expect(screen.getAllByText('AI').length).toBe(13);
    // 标题栏剪贴板+关闭钮
    expect(document.querySelector('button[title="剪贴板"]')).toBeInTheDocument();
  });

  it('分组页签过滤：code 6/ai 5/text 4/document 2/all 18', async () => {
    showToolbar();
    render(<QuickActionsToolbar />);
    const count = () => document.querySelectorAll('.max-h-\\[240px\\] > button').length;
    await user().click(screen.getByText('代码'));
    expect(count()).toBe(6);
    await user().click(screen.getByText('AI 辅助'));
    expect(count()).toBe(5);
    await user().click(screen.getByText('文本'));
    expect(count()).toBe(4);
    await user().click(screen.getByText('文档'));
    expect(count()).toBe(2);
    await user().click(screen.getByText('全部'));
    expect(count()).toBe(17);
  });

  it('copy 类操作：executeAction 即执行→Check 图标 1.5s 退场+notifications.success', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    qaExecute.mockResolvedValue('copied content');
    showToolbar();
    render(<QuickActionsToolbar />);
    const copyBtn = document.querySelectorAll('.max-h-\\[240px\\] > button')[0] as HTMLButtonElement;
    await act(async () => {
      fireEvent.click(copyBtn);
    });
    expect(qaExecute).toHaveBeenCalledWith('copy', CTX);
    // copied 态 Check 图标（text-green-400）
    expect(document.querySelector('.text-green-400')).toBeInTheDocument();
    // notifications 真仓断言
    const lastTitle = useNotificationStore.getState().notifications.at(-1)?.title;
    expect(lastTitle).toBe('已复制'); // t('qa.copied') 真译文
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1600);
    });
    expect(document.querySelector('.text-green-400')).not.toBeInTheDocument();
  });

  it('copy 类操作失败：notifications.error（真仓断言）', async () => {
    qaExecute.mockRejectedValue(new Error('copy failed'));
    showToolbar();
    render(<QuickActionsToolbar />);
    const copyBtn = document.querySelectorAll('.max-h-\\[240px\\] > button')[1] as HTMLButtonElement; // copy-markdown
    await act(async () => {
      fireEvent.click(copyBtn);
    });
    expect(useNotificationStore.getState().notifications.at(-1)?.type).toBe('error');
  });

  it('AI 操作：explain→结果面板（resultTitle+内容）+结果 copy→clipboard+hideResult', async () => {
    qaExecute.mockResolvedValue('AI 分析结果文本');
    showToolbar();
    render(<QuickActionsToolbar />);
    const explainBtn = document.querySelectorAll('.max-h-\\[240px\\] > button')[6] as HTMLButtonElement;
    await act(async () => {
      fireEvent.click(explainBtn);
    });
    // 结果面板（结果标题 t('qa.explain') 或键回退+内容 pre）
    expect(document.querySelector('pre')?.textContent).toBe('AI 分析结果文本');
    expect(useQuickActionsStore.getState().isResultPanelOpen).toBe(true);
    // 结果 copy 钮（title=t('common.copy')='复制'；fireEvent 直击——clipboard 桩保
    // 不被 user-event 桥覆盖）
    fireEvent.click(document.querySelector('header button[title="复制"]') ?? document.querySelector('button[title="复制"]')!);
    await act(async () => {});
    expect(clipboardWrite).toHaveBeenCalledWith('AI 分析结果文本');
    // 隐藏结果
    fireEvent.click(document.querySelectorAll('.mt-2 button')[1]);
    expect(useQuickActionsStore.getState().isResultPanelOpen).toBe(false);
  });

  it('processing 态：Loader 转圈+底部状态栏+对应钮禁用', () => {
    showToolbar();
    act(() => {
      useQuickActionsStore.setState({
        currentExecution: { id: 'exec-1', actionType: 'explain', status: 'processing', input: '', startedAt: Date.now() },
      });
    });
    render(<QuickActionsToolbar />);
    expect(screen.getByText('处理中...')).toBeInTheDocument();
    // processing 项禁用
    const items = Array.from(document.querySelectorAll('.max-h-\\[240px\\] > button')) as HTMLButtonElement[];
    const disabledItems = items.filter((b) => b.disabled);
    expect(disabledItems.length).toBe(1);
  });

  it('Escape 键关闭+外点 mousedown 关闭（100ms 后挂 listener）', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    showToolbar();
    render(<QuickActionsToolbar />);
    // Escape
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(useQuickActionsStore.getState().isToolbarVisible).toBe(false);
    // 外点：先重开+推进 100ms（listener 挂载）
    showToolbar();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(120);
    });
    fireEvent.mouseDown(document.body);
    expect(useQuickActionsStore.getState().isToolbarVisible).toBe(false);
    // 内点不关：重开+推进+点击工具栏内部分组页签
    showToolbar();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(120);
    });
    fireEvent.mouseDown(screen.getByText('代码'));
    expect(useQuickActionsStore.getState().isToolbarVisible).toBe(true);
  });

  it('剪贴板面板：空态+条目面（slice 80/语言/时间/size B/KB）+remove/clear/paste', async () => {
    showToolbar();
    render(<QuickActionsToolbar />);
    // 空态
    fireEvent.click(document.querySelector('button[title="剪贴板"]')!);
    expect(screen.getByText('剪贴板历史')).toBeInTheDocument();
    expect(screen.getByText('暂无剪贴板记录')).toBeInTheDocument();
    // 种两条历史
    act(() => {
      useQuickActionsStore.setState({
        clipboardHistory: [
          { id: 'c1', content: 'const short = 1;', type: 'code', copiedAt: Date.now() - 30_000, language: 'ts', size: 16 },
          { id: 'c2', content: 'x'.repeat(200), type: 'text', copiedAt: Date.now() - 7_200_000, size: 2048 },
        ],
      });
    });
    // 条目面：短条目原文+长条目 slice(0,80)+KB 换算+时间档（刚刚/小时前）
    expect(screen.getByText('const short = 1;')).toBeInTheDocument();
    expect(screen.getByText('ts')).toBeInTheDocument();
    expect(document.body.textContent).toContain('刚刚');
    expect(document.body.textContent).toContain('2小时前');
    expect(document.body.textContent).toContain('2.0KB');
    // paste（点击条目→clipboard.writeText+success）
    fireEvent.click(screen.getByText('const short = 1;'));
    await act(async () => {});
    expect(clipboardWrite).toHaveBeenCalledWith('const short = 1;');
    expect(useNotificationStore.getState().notifications.at(-1)?.title).toBe('已复制');
    // remove（hover 显现的 X 钮——stopPropagation）
    const removeBtns = document.querySelectorAll('.mt-2 button');
    fireEvent.click(removeBtns[removeBtns.length - 1]);
    expect(useQuickActionsStore.getState().clipboardHistory.length).toBe(1);
    // clear
    fireEvent.click(screen.getByTitle('清除历史'));
    expect(useQuickActionsStore.getState().clipboardHistory.length).toBe(0);
    expect(screen.getByText('暂无剪贴板记录')).toBeInTheDocument();
  });
});

/* ════════════════════════════════════════════════════════════════════════
 * QuickActionsInlineBar（app 副本）
 * ════════════════════════════════════════════════════════════════════════ */
describe('QuickActionsInlineBar（app 副本）', () => {
  it('渲染 6 快捷钮（copy/MD/explain/refactor/find-issues/translate）+copy copied 态', async () => {
    qaExecute.mockResolvedValue('ok');
    render(<QuickActionsInlineBar context={CTX} />);
    const bar = document.querySelector('.bg-black\\/20')!;
    expect(bar.querySelectorAll('button').length).toBe(7); // 6 快捷钮+展开更多
    // copy 钮（首枚）→ copiedAction Check
    await act(async () => {
      fireEvent.click(bar.querySelectorAll('button')[0]);
    });
    expect(qaExecute).toHaveBeenCalledWith('copy', CTX);
    expect(bar.querySelector('.text-green-400')).toBeInTheDocument();
  });

  it('AI 操作臂：explain→showResult（真仓 showToolbar/showResult 联动）', async () => {
    qaExecute.mockResolvedValue('内联 AI 结果');
    render(<QuickActionsInlineBar context={CTX} />);
    const bar = document.querySelector('.bg-black\\/20')!;
    // explain 钮（第 3 枚）
    await act(async () => {
      fireEvent.click(bar.querySelectorAll('button')[2]);
    });
    expect(qaExecute).toHaveBeenCalledWith('explain', CTX);
    expect(useQuickActionsStore.getState().isResultPanelOpen).toBe(true);
    expect(useQuickActionsStore.getState().resultContent).toBe('内联 AI 结果');
  });

  it('compact 模式 4 钮+展开更多 showToolbar+null/无选区隐藏臂', () => {
    const compactView = render(<QuickActionsInlineBar context={CTX} compact />);
    expect(document.querySelector('.bg-black\\/20')!.querySelectorAll('button').length).toBe(5); // 4+展开
    // 展开更多（title='更多操作'）→ showToolbar（居中位置）
    fireEvent.click(document.querySelector('.bg-black\\/20')!.querySelector('button[title="更多操作"]')!);
    expect(useQuickActionsStore.getState().isToolbarVisible).toBe(true);
    compactView.unmount();
    // null context → 不渲染
    const nullView = render(<QuickActionsInlineBar context={null} />);
    expect(document.querySelector('.bg-black\\/20')).not.toBeInTheDocument();
    nullView.unmount();
    // 无选区文本 → 不渲染
    const emptyView = render(<QuickActionsInlineBar context={{ selection: { text: '' } } as never} />);
    expect(document.querySelector('.bg-black\\/20')).not.toBeInTheDocument();
    emptyView.unmount();
  });
});

/* ════════════════════════════════════════════════════════════════════════
 * components 副本（0% 首采——union 锚厂真仓 spread 直驱）
 * ════════════════════════════════════════════════════════════════════════ */
describe('QuickActionsToolbar（components 副本）', () => {
  it('渲染+copy 操作臂（真仓 spread——store 联动与 app 副本同源）', async () => {
    qaExecute.mockResolvedValue('src copy ok');
    showToolbar({ x: 10, y: 10 });
    render(<ComponentsCopyToolbar />);
    const title = document.querySelector('.text-\\[11px\\]')!;
    expect(title.textContent?.length).toBeGreaterThan(0);
    const items = document.querySelectorAll('.max-h-\\[240px\\] > button');
    expect(items.length).toBe(17);
    // copy 操作（collapse 厂 executeAction spy）
    await act(async () => {
      fireEvent.click(items[0]);
    });
    expect(qaExecute).toHaveBeenCalledWith('copy', CTX);
    expect(useNotificationStore.getState().notifications.at(-1)?.title).toBe('已复制');
    // Escape 关（components 副本同链）
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(useQuickActionsStore.getState().isToolbarVisible).toBe(false);
  });
});
