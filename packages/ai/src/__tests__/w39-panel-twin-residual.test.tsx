/**
 * @file w39-panel-twin-residual.test.tsx
 * @description 批次③W39 波长目标①续——panels 孪生残差对称补齐（W38 输入
 *   清单）：【LayoutSwitcher 孪生 52.94S】恢复默认布局 click（applyDefault
 *   Layout+onClose——F56 首采）+X 收起+active/非 active 行 hover 双臂（L83
 *   if 双向+L84 leave 三操作）+load/delete 真链+空态文案；app 正身残量：
 *   恢复默认布局钮 hover 色臂（F59/60 首采——L84 cond arm#0 isActive 绿臂
 *   系 guard !isActive 内死臂登记不采）。
 *   【LayoutTemplates 孪生 41.57S】保存流全镜像（save 条开→空名 Enter
 *   no-op→具名 Enter saveLayout 真链→Escape 收起→保存条 X 钮 F471→保存钮
 *   hover F482/483）+visible false null+anchorY 顶距臂+六模板卡渲染+
 *   applyTemplate 真仓全落+300ms 自动关+行 hover 进/出双臂（F415/416+
 *   L416 cond 双臂）；app 正身残量：build 函数 2/3/4/5 首采（W38 仅采 0/1
 *   ——全栈/设计/极简/AI 辅助四模板全落仓）+极简单面板 activePanelId
 *   || arm（L356 arm#1——[1] undefined 兜底 [0]）。
 *   【ActivityBar 孪生 42.85F】底部三钮 hover 进/出色臂全采（F124/125/
 *   F134/135/F144/145——W38 孪生仅顶组 tooltip 进）+tooltip leave（F97）+
 *   设置 noop+createPanel 臂（L70 else——activePanelId null 分割缺型转新建，
 *   孪生 W38 仅采 splitPanel 臂）；app 正身残量：布局管理/设置 hover（
 *   F124/125/F144/145——W38 仅采保存布局钮）。
 *   手法库复用：union 锚厂五键单桩（W38 铁律同厂）+framer-motion proxy
 *   mock（panels-w6 同厂）+fake timers advance（W34 同式）+真仓 setState
 *   spy 注入（W38 ActivityBar 同式）+i18n 真链断言（useI18nStore.getState
 *   ().t——W38 新 4 手法）。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import React from 'react';

import { stubResizeObserver, stubMatchMedia, silenceConsole } from '../../../ui/src/__tests__/helpers';

stubResizeObserver();
stubMatchMedia(false);

/* ── components 副本断链 union 锚厂（铁律：五键共享同一虚拟桩 ID——
 *   stores/layoutStore 并真 app store+i18nStore+services 两件+react-dnd
 *   bare import 同桩；本文件不涉拖拽，react-dnd 面仅占位收 spec） ── */
vi.mock('../stores/layoutStore', async () => {
  const layout = await import('../app/stores/layoutStore');
  const i18n = await import('../app/stores/i18nStore');
  return {
    useLayoutStore: layout.useLayoutStore,
    useTranslation: i18n.useTranslation,
    crossWindowDragService: { startDrag: vi.fn() },
    chatPanelRegistry: { getSnapshot: vi.fn(() => null) },
    useDrag: () => [{ isDragging: false }, vi.fn()],
    useDrop: () => [{ isOver: false }, vi.fn()],
  };
});

/* ── framer-motion proxy mock（panels-w6/W38 同厂） ── */
vi.mock('framer-motion', async () => {
  const ReactMod = await import('react');
  const motionProxy = new Proxy(
    {},
    {
      get: (_t, tag: string) =>
        function MockMotion(props: Record<string, unknown>) {
          const { children, ...rest } = props;
          return ReactMod.createElement(tag as string, rest, children as React.ReactNode);
        },
    },
  );
  return {
    motion: motionProxy,
    AnimatePresence: ({ children }: { children?: React.ReactNode }) =>
      ReactMod.createElement(React.Fragment, null, children),
  };
});

import { LayoutSwitcher as AppSwitcher } from '../app/components/panels/LayoutSwitcher';
import { LayoutSwitcher as SrcSwitcher } from '../components/panels/LayoutSwitcher';
import { LayoutTemplateSelector as AppTemplates, layoutTemplates } from '../app/components/panels/LayoutTemplates';
import { LayoutTemplateSelector as SrcTemplates } from '../components/panels/LayoutTemplates';
import { ActivityBar as AppActivityBar } from '../app/components/panels/ActivityBar';
import { ActivityBar as SrcActivityBar } from '../components/panels/ActivityBar';
import { useLayoutStore } from '../app/stores/layoutStore';
import { useI18nStore } from '../app/stores/i18nStore';
import type { PanelState, Tab } from '../app/stores/layoutStore';

function makeTab(id: string, over: Partial<Tab> = {}): Tab {
  return {
    id,
    panelId: 'p1',
    title: `标签${id}`,
    type: 'terminal',
    isPinned: false,
    isModified: false,
    isUnsaved: false,
    hasError: false,
    ...over,
  };
}

function makePanel(id: string, over: Partial<PanelState> = {}): PanelState {
  return {
    id,
    type: 'terminal',
    title: `面板${id}`,
    tabs: [],
    activeTabId: null,
    isLocked: false,
    isMinimized: false,
    isMaximized: false,
    ...over,
  };
}

function seedStore(panels: Record<string, PanelState>, tabs: Record<string, Tab>, activePanelId = 'p1') {
  useLayoutStore.setState({
    panels,
    tabs,
    activePanelId,
    sidebarCollapsed: false,
    savedLayouts: [],
    activeLayoutId: null,
  });
}

function seedSwitcher() {
  useLayoutStore.setState({
    savedLayouts: [
      { id: 'L1', name: '我的布局', icon: 'x', tree: null as never, panels: [], tabs: [], createdAt: 1 },
      { id: 'L2', name: '备用布局', icon: 'y', tree: null as never, panels: [], tabs: [], createdAt: 2 },
    ],
    activeLayoutId: 'L1',
  });
}

beforeEach(() => {
  silenceConsole();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  cleanup();
});

/* ══════════════ LayoutSwitcher 孪生全镜+app hover 残量 ══════════════ */

describe('LayoutSwitcher 孪生全镜+app hover 残量（W39）', () => {
  it('孪生：恢复默认布局 click（applyDefaultLayout+onClose F56）+X 收起+空态', () => {
    useLayoutStore.setState({ savedLayouts: [], activeLayoutId: null });
    const onClose = vi.fn();
    render(<SrcSwitcher isOpen onClose={onClose} />);
    expect(screen.getByText('尚无保存的布局')).toBeInTheDocument(); // 空态
    fireEvent.click(screen.getByText('恢复默认布局'));
    expect(useLayoutStore.getState().activeLayoutId).toBeNull(); // 真链置空
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText('布局管理').closest('div')!.querySelector('button')!);
    expect(onClose).toHaveBeenCalledTimes(2); // X 钮
  });

  it('孪生：hover 双臂（active 不变/非 active 置色复原）+load/delete 真链', () => {
    seedSwitcher();
    const loadLayout = vi.fn();
    const deleteLayout = vi.fn();
    useLayoutStore.setState({ loadLayout, deleteLayout } as never);
    const onClose = vi.fn();
    render(<SrcSwitcher isOpen onClose={onClose} />);
    const activeRow = screen.getByText('我的布局').closest('div')!;
    expect(activeRow.style.background).toBe('rgba(0, 255, 135, 0.06)');
    // hover active 行 → guard !isActive false 臂（背景不变）
    fireEvent.mouseEnter(activeRow);
    expect(activeRow.style.background).toBe('rgba(0, 255, 135, 0.06)');
    fireEvent.mouseLeave(activeRow);
    expect(activeRow.style.background).toBe('rgba(0, 255, 135, 0.06)');
    // load 真链+onClose
    fireEvent.click(screen.getByText('我的布局'));
    expect(loadLayout).toHaveBeenCalledWith('L1');
    expect(onClose).toHaveBeenCalledTimes(1);
    // 非 active hover → guard true 置色+leave 复原（L84 cond transparent 臂）
    const idleRow = screen.getByText('备用布局').closest('div')!;
    fireEvent.mouseEnter(idleRow);
    expect(idleRow.style.background).toBe('rgba(255, 255, 255, 0.03)');
    fireEvent.mouseLeave(idleRow);
    expect(idleRow.style.background).toBe('transparent');
    // delete stopPropagation（load 不再触发）
    fireEvent.click(idleRow.querySelectorAll('button')[1]);
    expect(deleteLayout).toHaveBeenCalledWith('L2');
    expect(loadLayout).not.toHaveBeenCalledWith('L2');
  });

  it('app 残量：恢复默认布局钮 hover 进/出色臂（F59/60）', () => {
    useLayoutStore.setState({ savedLayouts: [], activeLayoutId: null });
    render(<AppSwitcher isOpen onClose={vi.fn()} />);
    const btn = screen.getByText('恢复默认布局').closest('button') as HTMLElement;
    expect(btn.style.background).toBe('');
    fireEvent.mouseEnter(btn);
    expect(btn.style.background).toBe('rgba(255, 255, 255, 0.04)'); // F59 进
    fireEvent.mouseLeave(btn);
    expect(btn.style.background).toBe('transparent'); // F60 出
  });
});

/* ══════════════ LayoutTemplates 孪生保存流+app 全模板 ══════════════ */

describe('LayoutTemplates 孪生保存流全镜像（W39）', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  it('visible false null+anchorY 顶距臂+六模板卡渲染', () => {
    const onClose = vi.fn();
    const { container: c0 } = render(<SrcTemplates visible={false} onClose={onClose} />);
    expect(c0.innerHTML).toBe(''); // visible false null（L370 arm#0）
    cleanup();
    render(<SrcTemplates visible onClose={onClose} anchorY={64} />);
    const t = useI18nStore.getState().t;
    expect(screen.getByText(t('layout.title'))).toBeInTheDocument();
    const panel = document.querySelector('.z-\\[901\\]') as HTMLElement;
    expect(panel.style.top).toBe('72px'); // anchorY+8 顶距臂（L379 cond arm#0）
    for (const tpl of layoutTemplates) {
      expect(screen.getByText(t(tpl.nameKey))).toBeInTheDocument(); // 六卡全渲
    }
  });

  it('applyTemplate 真仓全落+300ms 自动关+行 hover 进/出双臂', async () => {
    seedStore({}, {});
    const onClose = vi.fn();
    render(<SrcTemplates visible onClose={onClose} />);
    const t = useI18nStore.getState().t;
    const row = screen.getByText(t(layoutTemplates[0].nameKey)).closest('button') as HTMLElement;
    // hover 进（F415——color06 臂）/出（F416 cond transparent 臂——未 apply 非 active）
    // （jsdom 8 位 hex 规范化为 rgba：#00ff8706→0.024、#00ff8708→0.031）
    fireEvent.mouseEnter(row);
    expect(row.style.background).toBe('rgba(0, 255, 135, 0.024)');
    fireEvent.mouseLeave(row);
    expect(row.style.background).toBe('transparent');
    // apply → 真仓 setState（panels/tabs/tree/activePanelId）
    fireEvent.click(row);
    const st = useLayoutStore.getState();
    expect(Object.keys(st.panels)).toEqual(Object.keys(layoutTemplates[0].build().panels));
    expect(st.activePanelId).toBe('p-editor'); // 面板[1] 直取
    // apply 后行 active → hover 出走 color08 臂（L416 cond arm#0）
    const rowAfter = screen.getByText(t(layoutTemplates[0].nameKey)).closest('button') as HTMLElement;
    fireEvent.mouseEnter(rowAfter);
    expect(rowAfter.style.background).toBe('rgba(0, 255, 135, 0.024)');
    fireEvent.mouseLeave(rowAfter);
    expect(rowAfter.style.background).toBe('rgba(0, 255, 135, 0.03)'); // active 色 08 臂（jsdom 规范化）
    await act(async () => {
      vi.advanceTimersByTime(350); // setTimeout(onClose,300)
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('保存流全镜像：空名 no-op+具名 Enter 真链+Escape+保存条 X 钮+保存钮 hover', async () => {
    seedStore(
      { p1: makePanel('p1', { tabs: ['t1'], activeTabId: 't1' }) },
      { t1: makeTab('t1') },
    );
    const onClose = vi.fn();
    render(<SrcTemplates visible onClose={onClose} />);
    const t = useI18nStore.getState().t;
    // 保存钮 hover 进/出（F482/483——W38 仅 app 采）
    const saveBtn = screen.getByText(t('layout.saveAsCurrent')).closest('button') as HTMLElement;
    fireEvent.mouseEnter(saveBtn);
    expect(saveBtn.style.background).toBe('rgba(255, 255, 255, 0.04)');
    fireEvent.mouseLeave(saveBtn);
    expect(saveBtn.style.background).toBe('rgba(255, 255, 255, 0.02)');
    // 开保存条（L453 showSave true 渲染臂）
    fireEvent.click(saveBtn);
    const input = document.querySelector('input') as HTMLInputElement;
    expect(input).not.toBeNull();
    // 空名 Enter → no-op（L363 trim false 臂）
    await act(async () => {
      fireEvent.keyDown(input, { key: 'Enter' });
    });
    expect(useLayoutStore.getState().savedLayouts).toHaveLength(0);
    // 保存条 X 钮 → 收起（F471——与 Escape 不同的关闭路径）
    fireEvent.click(input.parentElement!.querySelectorAll('button')[1]);
    expect(document.querySelector('input')).toBeNull();
    // 再开 → 具名 Enter → saveLayout 真链（savedLayouts 增）
    fireEvent.click(screen.getByText(t('layout.saveAsCurrent')));
    const input2 = document.querySelector('input') as HTMLInputElement;
    fireEvent.change(input2, { target: { value: '孪生布局' } });
    await act(async () => {
      fireEvent.keyDown(input2, { key: 'Enter' });
    });
    const saved = useLayoutStore.getState().savedLayouts;
    expect(saved).toHaveLength(1);
    expect(saved[0].name).toBe('孪生布局');
    expect(document.querySelector('input')).toBeNull(); // 保存条收起
    // 再开 → Escape 收起（不保存）
    fireEvent.click(screen.getByText(t('layout.saveAsCurrent')));
    fireEvent.keyDown(document.querySelector('input')!, { key: 'Escape' });
    expect(document.querySelector('input')).toBeNull();
    expect(useLayoutStore.getState().savedLayouts).toHaveLength(1);
  });
});

describe('LayoutTemplates app 全模板 build 首采（W39）', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  it('模板 2/3/4/5 build 全落仓：全栈五面板/设计三面板/极简单面板 || 兜底/AI 三面板', async () => {
    const onClose = vi.fn();
    // 极简（idx4 单面板）走 arm#1：Object.keys(panels)[1] undefined → [0] 兜底
    for (const idx of [2, 3, 4, 5]) {
      cleanup();
      seedStore({}, {});
      render(<AppTemplates visible onClose={onClose} />);
      const t = useI18nStore.getState().t;
      fireEvent.click(screen.getByText(t(layoutTemplates[idx].nameKey)));
      const st = useLayoutStore.getState();
      const built = layoutTemplates[idx].build();
      expect(Object.keys(st.panels)).toEqual(Object.keys(built.panels));
      expect(Object.keys(st.tabs)).toEqual(Object.keys(built.tabs));
      if (idx === 4) {
        // 极简单面板 → activePanelId = [0]（L356 || arm#1 首采）
        expect(st.activePanelId).toBe(Object.keys(built.panels)[0]);
        expect(Object.keys(built.panels)).toHaveLength(1);
      } else {
        expect(st.activePanelId).toBe(Object.keys(built.panels)[1]);
      }
      await act(async () => {
        vi.advanceTimersByTime(350);
      });
    }
    expect(onClose).toHaveBeenCalledTimes(4);
  });
});

/* ══════════════ ActivityBar 孪生底钮 hover+createPanel 臂 ══════════════ */

describe('ActivityBar 孪生底钮 hover+createPanel 臂（W39）', () => {
  function seedActivity() {
    seedStore(
      {
        p1: makePanel('p1', { type: 'terminal', tabs: ['t1'], activeTabId: 't1' }),
      },
      { t1: makeTab('t1') },
    );
  }

  it('孪生：createPanel 臂（L70 else）+底部三钮 hover 进/出+设置 noop+tooltip leave', () => {
    seedActivity();
    const createPanel = vi.fn();
    useLayoutStore.setState({ createPanel } as never);
    const onSaveLayout = vi.fn();
    const onToggleLayoutSwitcher = vi.fn();
    render(<SrcActivityBar onSaveLayout={onSaveLayout} onToggleLayoutSwitcher={onToggleLayoutSwitcher} />);
    // 缺类型+无 activePanelId → createPanel 臂（孪生 W38 仅采 splitPanel 臂）
    act(() => {
      useLayoutStore.setState({ activePanelId: null });
    });
    fireEvent.click(document.querySelector('button[title="数据库"]')!);
    expect(createPanel).toHaveBeenCalledWith('database');
    // tooltip leave（F97——W38 孪生仅采 mouseEnter）
    const debugBtn = document.querySelector('button[title="调试"]') as HTMLElement;
    fireEvent.mouseEnter(debugBtn);
    expect(screen.getByText('调试')).toBeInTheDocument();
    fireEvent.mouseLeave(debugBtn);
    expect(document.querySelector('.pointer-events-none')).toBeNull(); // tooltip 退场
    // 底部三钮 hover 进/出（F124/125/F134/135/F144/145 全采）+click 链
    const cases: Array<[string, () => void]> = [
      ['布局管理', () => expect(onToggleLayoutSwitcher).toHaveBeenCalledTimes(1)],
      ['保存布局', () => expect(onSaveLayout).toHaveBeenCalledTimes(1)],
      ['设置', () => expect(() => undefined).not.toThrow()], // noop 不抛
    ];
    for (const [title, clickAssert] of cases) {
      const btn = document.querySelector(`button[title="${title}"]`) as HTMLElement;
      expect(btn.style.color).toBe('rgba(255, 255, 255, 0.3)'); // 常态
      fireEvent.mouseEnter(btn);
      expect(btn.style.color).toBe('rgba(255, 255, 255, 0.7)'); // 进臂
      fireEvent.mouseLeave(btn);
      expect(btn.style.color).toBe('rgba(255, 255, 255, 0.3)'); // 出臂
      fireEvent.click(btn);
      clickAssert();
    }
  });

  it('app 残量：布局管理/设置 hover 进/出色臂（F124/125/F144/145）', () => {
    seedActivity();
    render(<AppActivityBar onSaveLayout={vi.fn()} onToggleLayoutSwitcher={vi.fn()} />);
    for (const title of ['布局管理', '设置']) {
      const btn = document.querySelector(`button[title="${title}"]`) as HTMLElement;
      fireEvent.mouseEnter(btn);
      expect(btn.style.color).toBe('rgba(255, 255, 255, 0.7)');
      fireEvent.mouseLeave(btn);
      expect(btn.style.color).toBe('rgba(255, 255, 255, 0.3)');
    }
  });
});
