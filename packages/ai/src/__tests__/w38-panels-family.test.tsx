/**
 * @file w38-panels-family.test.tsx
 * @description 批次③W38 波长目标②——panels 族大面深驱（W37 输入清单）：
 *   【TabBar 双副本 29.88S】①真仓直驱 Tab 全项：click switchTab（active 高亮
 *   +activePanelId 联动）/close 钮 stopPropagation 真链/双击 pinTab（Pin 图标
 *   +close 钮退场）/isModified 圆点+hasError 警示；②同面板拖拽重排 drop 左/
 *   右双侧（hover mid 判侧→reorderTabs 真链断序）；③跨面板移动 moveTab 真链
 *   （TabItem drop+容器 bar drop 双入口）；④拖拽 end 跨窗口广播：nearEdge
 *   双缘判定+x 中域不广播+didDrop 短路三臂——面板全量快照（tabs/editorStates/
 *   chatContext 注入 meta._chatContext）实参锁；⑤panel 缺席 null 防御臂；
 *   ⑥components 孪生副本镜像（右键溢出菜单链→真仓 closeTab）。
 *   【LayoutSwitcher 17.64S 双副本】空态文案/恢复默认布局+onClose/active 项
 *   绿显+Check/load+onClose/delete stopPropagation/hover active 不变臂。
 *   【LayoutTemplates app 22.47S+孪生 0S】visible false null/六模板卡渲染/
 *   applyTemplate 真仓 setState（panels/tabs/tree/activePanelId）+300ms 关/
 *   保存流：空名 no-op+Enter 真链 savedLayouts 增+Escape 收起。
 *   【ActivityBar 36S 双副本】active 链：active 钮绿显+左指示条/tooltip 显
 *   熄/已有类型 setActivePanel 真链/缺类型 splitPanel 实参锁/无 active
 *   createPanel 臂/底部三钮（布局管理/保存布局/设置 noop）+hover 色臂。
 *   手法库复用：真仓三 store 直驱（panels-w27 同族——app layoutStore 真链
 *   断言不断 store）+components 副本断链 union 锚厂（W33/W35 同键注册——
 *   stores/layoutStore 并真 app store+services/crossWindowDragService+
 *   chatPanelRegistry 单桩双键）+react-dnd 双钩受控 mock（spec 捕获直驱
 *   hover/drop/end——jsdom 无 DndProvider 依赖）+fake timers advance
 *   （W34 同式）+framer-motion proxy mock（panels-w6 同厂）。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import React from 'react';

import { stubResizeObserver, stubMatchMedia, silenceConsole } from '../../../ui/src/__tests__/helpers';

stubResizeObserver();
stubMatchMedia(false);

/* ── 跨窗口拖拽服务受控单厂（components 断链+app 真件双注册同厂） ── */
const xw = vi.hoisted(() => {
  const ctl = {
    startDrag: null as unknown as ReturnType<typeof vi.fn>,
    getSnapshot: null as unknown as ReturnType<typeof vi.fn>,
  };
  const makeXwMock = () => ({
    crossWindowDragService: {
      startDrag: (...a: unknown[]) => ctl.startDrag(...(a as [])),
    },
    chatPanelRegistry: {
      getSnapshot: (...a: unknown[]) => ctl.getSnapshot(...(a as [])),
    },
  });
  return { ctl, makeXwMock };
});
const xwCtl = xw.ctl;

/* ── components 副本断链 union 锚厂（铁律：全部断链共享同一虚拟桩 ID——
 *   stores/layoutStore+stores/i18nStore+services/crossWindowDragService+
 *   services/chatPanelRegistry+未声明依赖 bare import react-dnd 五键并入
 *   唯一 union mock，拆分注册互覆盖【W5 登记约束】） ── */
vi.mock('../stores/layoutStore', async () => {
  const layout = await import('../app/stores/layoutStore');
  const i18n = await import('../app/stores/i18nStore');
  return {
    // layoutStore 面（真仓直驱）
    useLayoutStore: layout.useLayoutStore,
    // i18nStore 面
    useTranslation: i18n.useTranslation,
    // services 面（受控单厂）
    crossWindowDragService: { startDrag: (...a: unknown[]) => xwCtl.startDrag(...(a as [])) },
    chatPanelRegistry: { getSnapshot: (...a: unknown[]) => xwCtl.getSnapshot(...(a as [])) },
    // react-dnd 面（spec 捕获直驱——jsdom 无 DndProvider）
    useDrag: (spec: Record<string, any>) => {
      dnd.dragSpecs.push(spec);
      return [{ isDragging: false }, vi.fn()];
    },
    useDrop: (spec: Record<string, any>) => {
      if (spec.hover) dnd.itemDropSpecs.push(spec);
      else dnd.barDropSpecs.push(spec);
      return [{ isOver: false }, vi.fn()];
    },
  };
});
/* ── app 副本真件同厂受控（快照实参断言不跑真广播；真解析路径独占注册） ── */
vi.mock('../app/services/crossWindowDragService', () => xw.makeXwMock());
vi.mock('../app/services/chatPanelRegistry', () => xw.makeXwMock());

/* ── framer-motion proxy mock（panels-w6 同厂） ── */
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

/* ── react-dnd 受控捕获池（由上方 union mock 注入——react-dnd 未声明依赖
 *   bare import，与断链共享虚拟桩 ID，不得单独注册） ── */
const dnd = vi.hoisted(() => ({
  dragSpecs: [] as Array<Record<string, any>>,
  itemDropSpecs: [] as Array<Record<string, any>>, // TabItem 放置目标（有 hover）
  barDropSpecs: [] as Array<Record<string, any>>, // 容器面板级（无 hover）
}));

import { TabBar as AppTabBar } from '../app/components/panels/TabBar';
import { TabBar as SrcTabBar } from '../components/panels/TabBar';
import { LayoutSwitcher as AppSwitcher } from '../app/components/panels/LayoutSwitcher';
import { LayoutSwitcher as SrcSwitcher } from '../components/panels/LayoutSwitcher';
import { LayoutTemplateSelector as AppTemplates, layoutTemplates } from '../app/components/panels/LayoutTemplates';
import { LayoutTemplateSelector as SrcTemplates } from '../components/panels/LayoutTemplates';
import { ActivityBar as AppActivityBar } from '../app/components/panels/ActivityBar';
import { ActivityBar as SrcActivityBar } from '../components/panels/ActivityBar';
import { useLayoutStore } from '../app/stores/layoutStore';
import { useI18nStore } from '../app/stores/i18nStore';
import type { PanelState, Tab } from '../app/stores/layoutStore';

const last = <T,>(arr: T[]): T => arr[arr.length - 1];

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

const mon = (x: number, didDrop = false) => ({
  didDrop: () => didDrop,
  getClientOffset: () => ({ x, y: 300 }),
});

beforeEach(() => {
  silenceConsole();
  xwCtl.startDrag = vi.fn();
  xwCtl.getSnapshot = vi.fn(() => null);
  dnd.dragSpecs.length = 0;
  dnd.itemDropSpecs.length = 0;
  dnd.barDropSpecs.length = 0;
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  cleanup();
});

/* ══════════════ TabBar app 副本（真仓直驱） ══════════════ */

describe('TabBar app 副本 真仓直驱（W38 首采）', () => {
  it('渲染+click switchTab 真链：active 高亮底缘+activePanelId 联动', () => {
    seedStore(
      {
        p1: makePanel('p1', { tabs: ['t1', 't2'], activeTabId: 't1' }),
      },
      { t1: makeTab('t1'), t2: makeTab('t2') },
    );
    render(<AppTabBar panelId="p1" />);
    expect(screen.getByText('标签t1')).toBeInTheDocument();
    expect(screen.getByText('标签t2')).toBeInTheDocument();
    const t1 = screen.getByText('标签t1').closest('div')!;
    expect(t1.style.borderBottom).toBe('2px solid rgb(0, 255, 135)'); // active 臂（jsdom 色值规范化）
    const t2 = screen.getByText('标签t2').closest('div')!;
    expect(t2.style.borderBottom).toBe('2px solid transparent'); // 非 active 臂
    fireEvent.click(t2);
    const st = useLayoutStore.getState();
    expect(st.panels.p1.activeTabId).toBe('t2'); // switchTab 真链
    expect(st.activePanelId).toBe('p1');
  });

  it('close 钮 stopPropagation 真链：closeTab 真删+非 active 关闭不动 activeTabId', () => {
    seedStore(
      { p1: makePanel('p1', { tabs: ['t1', 't2'], activeTabId: 't1' }) },
      { t1: makeTab('t1'), t2: makeTab('t2') },
    );
    render(<AppTabBar panelId="p1" />);
    const t2 = screen.getByText('标签t2').closest('div')!;
    const closeBtn = t2.querySelector('button')!;
    fireEvent.click(closeBtn); // stopPropagation → switchTab 不触发
    const st = useLayoutStore.getState();
    expect(st.tabs.t2).toBeUndefined(); // closeTab 真删
    expect(st.panels.p1.tabs).toEqual(['t1']);
    expect(st.panels.p1.activeTabId).toBe('t1'); // 关闭非 active → 不变
    expect(screen.queryByText('标签t2')).not.toBeInTheDocument();
  });

  it('双击 pinTab 真链：Pin 图标显+close 钮退场（!isPinned false 臂）', () => {
    seedStore(
      { p1: makePanel('p1', { tabs: ['t1'], activeTabId: 't1' }) },
      { t1: makeTab('t1') },
    );
    render(<AppTabBar panelId="p1" />);
    const t1 = screen.getByText('标签t1').closest('div')!;
    expect(t1.querySelector('button')).not.toBeNull(); // 未 pinned → close 显
    fireEvent.dblClick(t1);
    expect(useLayoutStore.getState().tabs.t1.isPinned).toBe(true); // pinTab 真链
    expect(t1.querySelector('.lucide-pin')).not.toBeNull(); // Pin 图标
    expect(t1.querySelector('button')).toBeNull(); // pinned → close 退场
  });

  it('isModified 圆点+hasError 警示+hover 底色臂（非 active）', () => {
    seedStore(
      { p1: makePanel('p1', { tabs: ['t1', 't2'], activeTabId: 't1' }) },
      {
        t1: makeTab('t1', { isModified: true }),
        t2: makeTab('t2', { hasError: true }),
      },
    );
    render(<AppTabBar panelId="p1" />);
    expect(document.querySelector('.lucide-circle')).not.toBeNull(); // 修改标记
    expect(document.querySelector('.lucide-triangle-alert')).not.toBeNull(); // 错误警示
    const t2 = screen.getByText('标签t2').closest('div')!;
    expect(t2.style.background).toBe('transparent');
    fireEvent.mouseEnter(t2);
    expect(t2.style.background).toBe('rgba(255, 255, 255, 0.03)'); // hover true 臂
    fireEvent.mouseLeave(t2);
    expect(t2.style.background).toBe('transparent'); // leave 复原+dropSide 清
  });

  it('同面板拖拽重排 drop 左右双侧：reorderTabs 真链断序（L194-200）', () => {
    seedStore(
      { p1: makePanel('p1', { tabs: ['t1', 't2'], activeTabId: 't1' }) },
      { t1: makeTab('t1'), t2: makeTab('t2') },
    );
    render(<AppTabBar panelId="p1" />);
    // 左半：item t2(idx1) 落 t1(idx0) 左半 → dropSide 'left' → toIdx=0（act 内冲刷重渲染取新闭包）
    act(() => {
      dnd.itemDropSpecs[0].hover({ tabId: 't2', panelId: 'p1', index: 1 }, mon(5));
    });
    dnd.itemDropSpecs[0].drop({ tabId: 't2', panelId: 'p1', index: 1 });
    expect(useLayoutStore.getState().panels.p1.tabs).toEqual(['t2', 't1']); // reorder 真链

    // 右半：t2(idx0) 落 t1(idx1) 右半 → dropSide 'right' → toIdx = 1+1 = 2
    act(() => {
      last(dnd.itemDropSpecs).hover({ tabId: 't2', panelId: 'p1', index: 0 }, mon(999));
    });
    act(() => {
      last(dnd.itemDropSpecs).drop({ tabId: 't2', panelId: 'p1', index: 0 });
    });
    expect(useLayoutStore.getState().panels.p1.tabs).toEqual(['t1', 't2']);
  });

  it('同 tab drop 早退+跨面板移动 moveTab 真链（item.panelId 异臂）', () => {
    seedStore(
      {
        p1: makePanel('p1', { type: 'code-editor', tabs: ['t1'], activeTabId: 't1' }),
        p2: makePanel('p2', { type: 'terminal', tabs: ['t3', 't4'], activeTabId: 't3' }),
      },
      {
        t1: makeTab('t1', { type: 'code-editor' }),
        t3: makeTab('t3', { panelId: 'p2' }),
        t4: makeTab('t4', { panelId: 'p2' }),
      },
    );
    render(<AppTabBar panelId="p1" />);
    // 同 tab drop：早退臂（item.tabId === tab.id）
    last(dnd.itemDropSpecs).drop({ tabId: 't1', panelId: 'p1', index: 0 });
    expect(useLayoutStore.getState().panels.p1.tabs).toEqual(['t1']); // 无序变
    // 跨面板：t3(p2) 落 p1 的 TabItem → moveTab('t3','p1')
    last(dnd.itemDropSpecs).hover({ tabId: 't3', panelId: 'p2', index: 0 }, mon(5));
    last(dnd.itemDropSpecs).drop({ tabId: 't3', panelId: 'p2', index: 0 });
    const st = useLayoutStore.getState();
    expect(st.panels.p1.tabs).toEqual(['t1', 't3']); // moveTab 真链
    expect(st.panels.p2.tabs).toEqual(['t4']); // 源面板非空保活
    expect(st.tabs.t3.panelId).toBe('p1');
  });

  it('容器 bar drop 跨面板+panel 缺席 null 防御臂+isOver 底色（bar spec）', () => {
    seedStore(
      {
        p1: makePanel('p1', { tabs: ['t1'], activeTabId: 't1' }),
        p2: makePanel('p2', { tabs: ['t3'], activeTabId: 't3' }),
      },
      { t1: makeTab('t1'), t3: makeTab('t3', { panelId: 'p2' }) },
    );
    const { container } = render(<AppTabBar panelId="p1" />);
    // 容器 drop（无 hover 的 spec）：同面板 drop 无效臂+跨面板真链
    last(dnd.barDropSpecs).drop({ tabId: 't1', panelId: 'p1' }); // 同面板 → no-op
    expect(useLayoutStore.getState().panels.p1.tabs).toEqual(['t1']);
    last(dnd.barDropSpecs).drop({ tabId: 't3', panelId: 'p2' }); // 跨面板 → moveTab
    expect(useLayoutStore.getState().panels.p1.tabs).toEqual(['t1', 't3']);
    // panel 缺席 → null
    cleanup();
    const empty = render(<AppTabBar panelId="ghost" />);
    expect(empty.container.querySelector('.flex.items-stretch')).toBeNull();
    expect(container).toBeDefined();
  });

  it('拖拽 end 跨窗口广播三臂：nearEdge 左缘广播全量快照/中域不广播/didDrop 短路', () => {
    seedStore(
      {
        p1: makePanel('p1', {
          type: 'code-editor',
          title: '编辑器',
          tabs: ['t1', 't2', 't3'],
          activeTabId: 't1',
        }),
      },
      {
        t1: makeTab('t1', { type: 'terminal' }),
        t2: makeTab('t2', {
          type: 'code-editor',
          meta: { filePath: '/src/a.ts', language: 'ts', cursorPosition: 10, scrollPosition: 0, selections: [] },
        }),
        t3: makeTab('t3', { type: 'ai-chat' }),
      },
    );
    xwCtl.getSnapshot = vi.fn(() => ({
      conversations: [{ id: 'c1' }],
      activeConvId: 'c1',
      input: 'hello',
      attachments: [],
      snapshotAt: 1700000000000,
    }));
    render(<AppTabBar panelId="p1" />);
    const drag0 = dnd.dragSpecs[0]; // t1 的拖拽源 spec（三 Tab 依序注册）
    // 左缘（x=10 <30）→ 广播
    drag0.end({ tabId: 't1', panelId: 'p1', index: 0 }, mon(10));
    expect(xwCtl.startDrag).toHaveBeenCalledTimes(1);
    const [panelId, type, tabInfo, snapshot] = xwCtl.startDrag.mock.calls[0];
    expect(panelId).toBe('p1');
    expect(type).toBe('terminal');
    expect(tabInfo).toEqual({ tabId: 't1', title: '标签t1' });
    expect(snapshot.tabs).toHaveLength(3); // 全量 Tab 快照
    expect(snapshot.activeTabId).toBe('t1');
    expect(snapshot.panelTitle).toBe('编辑器');
    expect(snapshot.editorStates.t2.filePath).toBe('/src/a.ts'); // 编辑器态收集
    expect(snapshot.chatContext.conversations).toEqual([{ id: 'c1' }]); // ai-chat 实时快照
    const t3snap = snapshot.tabs.find((s: { tabId: string }) => s.tabId === 't3');
    expect(t3snap.meta._chatContext.conversations).toEqual([{ id: 'c1' }]); // meta 注入
    // 中域（didDrop false 但非 nearEdge）→ 不广播
    xwCtl.startDrag.mockClear();
    drag0.end({ tabId: 't1', panelId: 'p1', index: 0 }, mon(512));
    expect(xwCtl.startDrag).not.toHaveBeenCalled();
    // didDrop true → 短路不广播
    drag0.end({ tabId: 't1', panelId: 'p1', index: 0 }, mon(10, true));
    expect(xwCtl.startDrag).not.toHaveBeenCalled();
    // 右缘（x > innerWidth-30）→ 广播（右缘臂对称）
    drag0.end({ tabId: 't1', panelId: 'p1', index: 0 }, mon(1020));
    expect(xwCtl.startDrag).toHaveBeenCalledTimes(1);
  });
});

/* ══════════════ TabBar components 孪生副本 ══════════════ */

describe('TabBar components 孪生副本（union 锚厂镜像）', () => {
  it('渲染+右键溢出菜单链→真仓 closeTab（孪生 PanelContextMenu 联动）', () => {
    seedStore(
      { p1: makePanel('p1', { tabs: ['t1', 't2'], activeTabId: 't1' }) },
      { t1: makeTab('t1'), t2: makeTab('t2') },
    );
    render(<SrcTabBar panelId="p1" />);
    expect(screen.getByText('标签t1')).toBeInTheDocument();
    // 右键 t2 → 溢出菜单开（孪生 PanelContextMenu）
    fireEvent.contextMenu(screen.getByText('标签t2').closest('div')!);
    expect(screen.getByText('关闭标签页')).toBeInTheDocument();
    // 菜单项 → 真仓 closeTab
    fireEvent.click(screen.getByText('关闭标签页'));
    expect(useLayoutStore.getState().tabs.t2).toBeUndefined();
    expect(screen.queryByText('关闭标签页')).not.toBeInTheDocument();
    // click switchTab 同仓联动
    fireEvent.click(screen.getByText('标签t1').closest('div')!);
    expect(useLayoutStore.getState().activePanelId).toBe('p1');
  });

  it('孪生拖拽同面板重排（react-dnd 受控 mock 同厂）', () => {
    seedStore(
      { p1: makePanel('p1', { tabs: ['t1', 't2'], activeTabId: 't1' }) },
      { t1: makeTab('t1'), t2: makeTab('t2') },
    );
    render(<SrcTabBar panelId="p1" />);
    act(() => {
      dnd.itemDropSpecs[0].hover({ tabId: 't2', panelId: 'p1', index: 1 }, mon(5));
    });
    dnd.itemDropSpecs[0].drop({ tabId: 't2', panelId: 'p1', index: 1 });
    expect(useLayoutStore.getState().panels.p1.tabs).toEqual(['t2', 't1']);
    // 广播快照同厂断言（t1 spec 左缘）
    dnd.dragSpecs[0].end({ tabId: 't1', panelId: 'p1', index: 0 }, mon(8));
    expect(xwCtl.startDrag).toHaveBeenCalledTimes(1);
  });
});

/* ══════════════ LayoutSwitcher 双副本 ══════════════ */

describe('LayoutSwitcher 双副本（W38 首采）', () => {
  function seedSwitcher() {
    useLayoutStore.setState({
      savedLayouts: [
        { id: 'L1', name: '我的布局', icon: 'x', tree: null as never, panels: [], tabs: [], createdAt: 1 },
        { id: 'L2', name: '备用布局', icon: 'y', tree: null as never, panels: [], tabs: [], createdAt: 2 },
      ],
      activeLayoutId: 'L1',
    });
    return {
      loadLayout: vi.fn(),
      deleteLayout: vi.fn(),
      applyDefaultLayout: vi.fn(),
    };
  }

  it('app 副本：空态文案+恢复默认布局+onClose+X 收起', () => {
    useLayoutStore.setState({ savedLayouts: [], activeLayoutId: null });
    const onClose = vi.fn();
    render(<AppSwitcher isOpen onClose={onClose} />);
    expect(screen.getByText('布局管理')).toBeInTheDocument();
    expect(screen.getByText('尚无保存的布局')).toBeInTheDocument(); // 空态臂
    // 恢复默认布局 → applyDefaultLayout+onClose
    fireEvent.click(screen.getByText('恢复默认布局'));
    expect(useLayoutStore.getState().activeLayoutId).toBeNull(); // 真链置空
    expect(onClose).toHaveBeenCalledTimes(1);
    // X 钮 → 仅 onClose
    fireEvent.click(screen.getByText('布局管理').closest('div')!.querySelector('button')!);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('app 副本：active 项绿显+Check+load 真链+delete stopPropagation+hover active 不变臂', () => {
    const ctl = seedSwitcher();
    useLayoutStore.setState({
      loadLayout: ctl.loadLayout,
      deleteLayout: ctl.deleteLayout,
      applyDefaultLayout: ctl.applyDefaultLayout,
    });
    const onClose = vi.fn();
    render(<AppSwitcher isOpen onClose={onClose} />);
    const activeRow = screen.getByText('我的布局').closest('div')!;
    expect(activeRow.style.background).toBe('rgba(0, 255, 135, 0.06)'); // active 底
    expect(activeRow.querySelector('.lucide-check')).not.toBeNull(); // Check 臂
    expect(screen.queryByText('尚无保存的布局')).not.toBeInTheDocument();
    // hover active 项 → 背景不变（L83 false 臂）
    fireEvent.mouseEnter(activeRow);
    expect(activeRow.style.background).toBe('rgba(0, 255, 135, 0.06)');
    fireEvent.mouseLeave(activeRow);
    // load → loadLayout+onClose
    fireEvent.click(screen.getByText('我的布局'));
    expect(ctl.loadLayout).toHaveBeenCalledWith('L1');
    expect(onClose).toHaveBeenCalledTimes(1);
    // delete → deleteLayout 且 stopPropagation（load 不再触发）
    fireEvent.click(screen.getByText('备用布局').closest('div')!.querySelectorAll('button')[1]);
    expect(ctl.deleteLayout).toHaveBeenCalledWith('L2');
    expect(ctl.loadLayout).not.toHaveBeenCalledWith('L2');
    // 非 active hover → 底色置位+移出复原
    const idleRow = screen.getByText('备用布局').closest('div')!;
    fireEvent.mouseEnter(idleRow);
    expect(idleRow.style.background).toBe('rgba(255, 255, 255, 0.03)');
    fireEvent.mouseLeave(idleRow);
    expect(idleRow.style.background).toBe('transparent');
  });

  it('components 孪生副本镜像：load+delete+空态', () => {
    const ctl = seedSwitcher();
    useLayoutStore.setState({ loadLayout: ctl.loadLayout, deleteLayout: ctl.deleteLayout });
    const onClose = vi.fn();
    render(<SrcSwitcher isOpen onClose={onClose} />);
    fireEvent.click(screen.getByText('备用布局'));
    expect(ctl.loadLayout).toHaveBeenCalledWith('L2');
    fireEvent.click(screen.getByText('我的布局').closest('div')!.querySelectorAll('button')[1]);
    expect(ctl.deleteLayout).toHaveBeenCalledWith('L1');
    expect(onClose).toHaveBeenCalledTimes(1);
    cleanup();
    useLayoutStore.setState({ savedLayouts: [] });
    render(<SrcSwitcher isOpen onClose={vi.fn()} />);
    expect(screen.getByText('尚无保存的布局')).toBeInTheDocument();
  });

  it('isOpen false → AnimatePresence 内 null（开关门臂）', () => {
    render(<AppSwitcher isOpen={false} onClose={vi.fn()} />);
    expect(screen.queryByText('布局管理')).not.toBeInTheDocument();
  });
});

/* ══════════════ LayoutTemplates app+孪生 ══════════════ */

describe('LayoutTemplateSelector app+孪生（W38 首采）', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  it('visible false null+visible true 六模板卡渲染+面板色点', () => {
    const onClose = vi.fn();
    const { container: c0 } = render(<AppTemplates visible={false} onClose={onClose} />);
    expect(c0.innerHTML).toBe('');
    cleanup();
    render(<AppTemplates visible onClose={onClose} anchorY={40} />);
    const t = useI18nStore.getState().t;
    expect(screen.getByText(t('layout.title'))).toBeInTheDocument();
    // 六模板卡（i18n 真链翻译名）
    for (const tpl of layoutTemplates) {
      expect(screen.getByText(t(tpl.nameKey))).toBeInTheDocument();
    }
    expect(document.querySelectorAll('.rounded-full').length).toBeGreaterThan(0); // PanelDots
  });

  it('applyTemplate 真仓 setState：panels/tabs/tree/activePanelId 全落+300ms 自动关', async () => {
    const onClose = vi.fn();
    seedStore({}, {});
    render(<AppTemplates visible onClose={onClose} />);
    const t = useI18nStore.getState().t;
    fireEvent.click(screen.getByText(t(layoutTemplates[0].nameKey)));
    const st = useLayoutStore.getState();
    const built = layoutTemplates[0].build();
    expect(Object.keys(st.panels)).toEqual(Object.keys(built.panels)); // 模板面板全量落仓
    expect(Object.keys(st.tabs)).toEqual(Object.keys(built.tabs));
    expect(st.activePanelId).toBe(Object.keys(built.panels)[1] || Object.keys(built.panels)[0]);
    await act(async () => {
      vi.advanceTimersByTime(350); // setTimeout(onClose,300)
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('保存流：空名 no-op+Enter 真链 savedLayouts 增+Escape 收起', async () => {
    seedStore(
      { p1: makePanel('p1', { tabs: ['t1'], activeTabId: 't1' }) },
      { t1: makeTab('t1') },
    );
    const onClose = vi.fn();
    render(<AppTemplates visible onClose={onClose} />);
    const t = useI18nStore.getState().t;
    // 打开保存条
    fireEvent.click(screen.getByText(t('layout.saveAsCurrent')));
    const input = document.querySelector('input')! as HTMLInputElement;
    // 空名 Enter → no-op（trim false 臂）
    await act(async () => {
      fireEvent.keyDown(input, { key: 'Enter' });
    });
    expect(useLayoutStore.getState().savedLayouts).toHaveLength(0);
    // 输入名称 Enter → saveLayout 真链
    fireEvent.change(input, { target: { value: '我的布局' } });
    await act(async () => {
      fireEvent.keyDown(input, { key: 'Enter' });
    });
    const saved = useLayoutStore.getState().savedLayouts;
    expect(saved).toHaveLength(1);
    expect(saved[0].name).toBe('我的布局');
    expect(document.querySelector('input')).toBeNull(); // 保存条收起
    // 再开 → Escape 收起（不保存）
    fireEvent.click(screen.getByText(t('layout.saveAsCurrent')));
    const input2 = document.querySelector('input')! as HTMLInputElement;
    fireEvent.keyDown(input2, { key: 'Escape' });
    expect(document.querySelector('input')).toBeNull();
    expect(useLayoutStore.getState().savedLayouts).toHaveLength(1);
  });

  it('背景遮罩点击关+孪生副本 applyTemplate 同仓联动', async () => {
    seedStore({}, {});
    const onClose = vi.fn();
    render(<SrcTemplates visible onClose={onClose} />);
    const t = useI18nStore.getState().t;
    // 遮罩（fixed inset-0 z-[900]）点击 → onClose
    fireEvent.click(document.querySelector('.fixed.inset-0')!);
    expect(onClose).toHaveBeenCalledTimes(1);
    // 孪生 applyTemplate 真仓同落
    fireEvent.click(screen.getByText(t(layoutTemplates[1].nameKey)));
    const st = useLayoutStore.getState();
    expect(Object.keys(st.panels)).toEqual(Object.keys(layoutTemplates[1].build().panels));
    await act(async () => {
      vi.advanceTimersByTime(350);
    });
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

/* ══════════════ ActivityBar 双副本 ══════════════ */

describe('ActivityBar 双副本 active 链（W38 首采）', () => {
  function seedActivity() {
    seedStore(
      {
        p1: makePanel('p1', { type: 'terminal', tabs: ['t1'], activeTabId: 't1' }),
        p2: makePanel('p2', { type: 'code-editor', tabs: ['t2'], activeTabId: 't2' }),
      },
      { t1: makeTab('t1'), t2: makeTab('t2', { type: 'code-editor' }) },
    );
  }

  it('app 副本：active 钮绿显+左指示条+tooltip 显熄+已有类型 setActivePanel 真链', () => {
    seedActivity();
    const onSaveLayout = vi.fn();
    const onToggleLayoutSwitcher = vi.fn();
    render(<AppActivityBar onSaveLayout={onSaveLayout} onToggleLayoutSwitcher={onToggleLayoutSwitcher} />);
    // 19 顶组钮全渲染
    expect(document.querySelectorAll('button[title]').length).toBeGreaterThanOrEqual(22);
    const terminalBtn = document.querySelector('button[title="终端"]') as HTMLElement;
    expect(terminalBtn.style.background).toBe('rgba(0, 255, 135, 0.1)'); // active 臂
    expect(terminalBtn.style.color).toBe('rgb(0, 255, 135)');
    expect(terminalBtn.querySelector('.absolute')).not.toBeNull(); // 左指示条
    const debugBtn = document.querySelector('button[title="调试"]') as HTMLElement;
    expect(debugBtn.style.background).toBe('transparent'); // 非 active 臂
    expect(debugBtn.querySelector('.absolute')).toBeNull();
    // tooltip 显熄
    fireEvent.mouseEnter(debugBtn);
    expect(screen.getByText('调试')).toBeInTheDocument();
    fireEvent.mouseLeave(debugBtn);
    expect(document.querySelector('.pointer-events-none')).toBeNull();
    // 点击已有类型 → setActivePanel 真链
    fireEvent.click(document.querySelector('button[title="代码编辑器"]')!);
    expect(useLayoutStore.getState().activePanelId).toBe('p2');
  });

  it('app 副本：缺类型 splitPanel 实参锁+无 active createPanel 臂+底部三钮+hover 色臂', () => {
    useLayoutStore.setState({
      panels: { p1: makePanel('p1', { type: 'terminal', tabs: ['t1'], activeTabId: 't1' }) },
      tabs: { t1: makeTab('t1') },
      activePanelId: 'p1',
    });
    const splitPanel = vi.fn();
    const createPanel = vi.fn();
    useLayoutStore.setState({ splitPanel, createPanel } as never);
    const onSaveLayout = vi.fn();
    const onToggleLayoutSwitcher = vi.fn();
    render(<AppActivityBar onSaveLayout={onSaveLayout} onToggleLayoutSwitcher={onToggleLayoutSwitcher} />);
    // 缺类型 + 有 activePanelId → splitPanel('p1','horizontal','debug')
    fireEvent.click(document.querySelector('button[title="调试"]')!);
    expect(splitPanel).toHaveBeenCalledWith('p1', 'horizontal', 'debug');
    // 无 activePanelId → createPanel 臂（act 内置位保重渲染闭合）
    act(() => {
      useLayoutStore.setState({ activePanelId: null });
    });
    fireEvent.click(document.querySelector('button[title="数据库"]')!);
    expect(createPanel).toHaveBeenCalledWith('database');
    // 底部三钮：布局管理/保存布局/设置 noop
    fireEvent.click(document.querySelector('button[title="布局管理"]')!);
    expect(onToggleLayoutSwitcher).toHaveBeenCalledTimes(1);
    fireEvent.click(document.querySelector('button[title="保存布局"]')!);
    expect(onSaveLayout).toHaveBeenCalledTimes(1);
    fireEvent.click(document.querySelector('button[title="设置"]')!); // noop 不抛
    // hover 色臂
    const saveBtn = document.querySelector('button[title="保存布局"]') as HTMLElement;
    fireEvent.mouseEnter(saveBtn);
    expect(saveBtn.style.color).toBe('rgba(255, 255, 255, 0.7)');
    fireEvent.mouseLeave(saveBtn);
    expect(saveBtn.style.color).toBe('rgba(255, 255, 255, 0.3)');
  });

  it('components 孪生副本镜像：active 链+splitPanel 实参锁', () => {
    seedActivity();
    const splitPanel = vi.fn();
    useLayoutStore.setState({ splitPanel } as never);
    render(<SrcActivityBar onSaveLayout={vi.fn()} onToggleLayoutSwitcher={vi.fn()} />);
    const terminalBtn = document.querySelector('button[title="终端"]') as HTMLElement;
    expect(terminalBtn.style.color).toBe('rgb(0, 255, 135)');
    // 已有类型 → setActivePanel 真链
    fireEvent.click(document.querySelector('button[title="代码编辑器"]')!);
    expect(useLayoutStore.getState().activePanelId).toBe('p2');
    // 缺类型 → splitPanel
    fireEvent.click(document.querySelector('button[title="调试"]')!);
    expect(splitPanel).toHaveBeenCalledWith('p2', 'horizontal', 'debug');
    // tooltip
    fireEvent.mouseEnter(document.querySelector('button[title="调试"]')!);
    expect(screen.getByText('调试')).toBeInTheDocument();
  });
});
