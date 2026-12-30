/**
 * @file w39-tabbar-dnd-deep.test.tsx
 * @description 批次③W39 波长目标①②——TabBar 双副本 dnd spec 残臂深驱+
 *   PanelContextMenu 双副本 93.54B 残臂对称补（W38 输入清单）：
 *   【TabBar app 75.78B+孪生 50.52B】①dropSide 真置位深驱：W38 实证 jsdom
 *   getBoundingClientRect 全零（midX=0）——clientX 常规正数永落 'right' 臂、
 *   'left' 臂结构性未采；本批负坐标 clientX（拖出视口左缘合法位）触发 'left'
 *   真置位，且 drop 必须打在 hover 冲刷后的新 spec 闭包（mount 旧闭包
 *   dropSide 恒 null——W38 左右双侧用例实走 null 兜底路径的甄别结论）：
 *   left+fromIdx<index（L199 ? 1 臂）与 right+fromIdx>index（L198 : 1 臂）
 *   双真排；②getClientOffset undefined → ?? 0 兜底臂；③卸载后陈旧 spec
 *   hover → !ref.current 早退臂；④卸载+空仓 end → sourcePanel 缺席全量
 *   fallback 臂（panelTabs []/panelType·panelTitle tab 兜底/activeTabId
 *   null/editorStates undefined——L102/157/158/160/164 五臂）+item 工厂直驱
 *   （F79 首采：TabDragItem 五键 payload 锁）；⑤isOver/isDragging 受控旗标
 *   重渲染：左/右插入指示线（L243/250 isOver&&dropSide 双真臂）+bar 底色
 *   isOver 臂（L308）+isDragging 半透明（L229）+collect 直驱三函数首采
 *   （F177/F206/F300）；⑥app 右键 onContextMenu 链首采（F321——孪生 W38
 *   已采对称补 app 正身）。
 *   【PanelContextMenu 双副本 93.54B】底缘溢出翻位（L219 y 臂——W38 仅右缘
 *   x 臂）+Escape 键非 Escape 字符 false 臂（L98）+close-others pinned 非
 *   自身排除臂（L137 二操作数 false——W38 仅采 self 短路与非 pinned 关闭），
 *   app 正身经 TabBar 右键链真驱动、孪生直挂镜像。
 *   手法库复用：union 锚厂五键单桩（W38 铁律——stores/layoutStore 并真
 *   app store+i18nStore+services 两件+react-dnd bare import 同桩）+react-dnd
 *   spec 捕获直驱 act 冲刷（W38 同式推至旗标受控重渲染）+framer-motion
 *   proxy mock（panels-w6 同厂）+clipboard 桩（W33 同式）。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import React from 'react';

import { stubResizeObserver, silenceConsole } from '../../../ui/src/__tests__/helpers';

stubResizeObserver();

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

/* ── components 副本断链 union 锚厂（铁律：五键共享同一虚拟桩 ID——
 *   stores/layoutStore+stores/i18nStore+services 两件+bare import react-dnd
 *   并入唯一 union mock，拆分注册互覆盖【W5 登记约束】） ── */
vi.mock('../stores/layoutStore', async () => {
  const layout = await import('../app/stores/layoutStore');
  const i18n = await import('../app/stores/i18nStore');
  return {
    useLayoutStore: layout.useLayoutStore,
    useTranslation: i18n.useTranslation,
    crossWindowDragService: { startDrag: (...a: unknown[]) => xwCtl.startDrag(...(a as [])) },
    chatPanelRegistry: { getSnapshot: (...a: unknown[]) => xwCtl.getSnapshot(...(a as [])) },
    // react-dnd 面（spec 捕获+旗标受控——collect 返回值随旗标重渲染读取）
    useDrag: (spec: Record<string, any>) => {
      dnd.dragSpecs.push(spec);
      return [{ isDragging: dnd.flags.isDragging }, vi.fn()];
    },
    useDrop: (spec: Record<string, any>) => {
      if (spec.hover) dnd.itemDropSpecs.push(spec);
      else dnd.barDropSpecs.push(spec);
      return [{ isOver: spec.hover ? dnd.flags.itemOver : dnd.flags.barOver }, vi.fn()];
    },
  };
});
/* ── app 副本真件同厂受控（真解析路径独占注册） ── */
vi.mock('../app/services/crossWindowDragService', () => xw.makeXwMock());
vi.mock('../app/services/chatPanelRegistry', () => xw.makeXwMock());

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

/* ── react-dnd 受控捕获池+旗标（由上方 union mock 注入——react-dnd 未声明
 *   依赖 bare import，与断链共享虚拟桩 ID，不得单独注册） ── */
const dnd = vi.hoisted(() => ({
  dragSpecs: [] as Array<Record<string, any>>,
  itemDropSpecs: [] as Array<Record<string, any>>, // TabItem 放置目标（有 hover）
  barDropSpecs: [] as Array<Record<string, any>>, // 容器面板级（无 hover）
  flags: { isDragging: false, itemOver: false, barOver: false },
}));

import { TabBar as AppTabBar } from '../app/components/panels/TabBar';
import { TabBar as SrcTabBar } from '../components/panels/TabBar';
import { useLayoutStore } from '../app/stores/layoutStore';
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

const mon = (x: number | undefined, didDrop = false) => ({
  didDrop: () => didDrop,
  getClientOffset: () => (x === undefined ? undefined : { x, y: 300 }),
});

beforeEach(() => {
  silenceConsole();
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: vi.fn(async () => {}) }, configurable: true });
  xwCtl.startDrag = vi.fn();
  xwCtl.getSnapshot = vi.fn(() => null);
  dnd.dragSpecs.length = 0;
  dnd.itemDropSpecs.length = 0;
  dnd.barDropSpecs.length = 0;
  dnd.flags.isDragging = false;
  dnd.flags.itemOver = false;
  dnd.flags.barOver = false;
});

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
});

/* ══════════════ TabBar app 副本：dropSide 真置位+fallback 深驱 ══════════════ */

describe('TabBar app dropSide 真臂+fallback 深驱（W39）', () => {
  it('负坐标 hover → dropSide left 真置位：新闭包 drop 走 L199 ? 1 臂（no-op 语义锁）', () => {
    seedStore(
      { p1: makePanel('p1', { tabs: ['t1', 't2'], activeTabId: 't1' }) },
      { t1: makeTab('t1'), t2: makeTab('t2') },
    );
    render(<AppTabBar panelId="p1" />);
    // jsdom rect 全零 → midX=0；clientX=-10（拖出视口左缘）→ -10<0 → 'left'
    act(() => {
      dnd.itemDropSpecs[1].hover({ tabId: 't1', panelId: 'p1', index: 0 }, mon(-10)); // t2 mount spec
    });
    // 冲刷后新闭包：t2 的最新 spec（每次 render push 序 t1→t2→bar）
    last(dnd.itemDropSpecs).drop({ tabId: 't1', panelId: 'p1', index: 0 });
    // left + fromIdx(0)<index(1) → toIdx = 1-1 = 0 = fromIdx → 无序变（语义锁：
    // 落点即原位左侧不重排——分支已评测，W38 首采未达此臂）
    expect(useLayoutStore.getState().panels.p1.tabs).toEqual(['t1', 't2']);
  });

  it('right + fromIdx>index：L198 : 1 臂真排 t4→t2 右半（[t1,t2,t4,t3]）', () => {
    seedStore(
      { p1: makePanel('p1', { tabs: ['t1', 't2', 't3', 't4'], activeTabId: 't1' }) },
      {
        t1: makeTab('t1'),
        t2: makeTab('t2'),
        t3: makeTab('t3'),
        t4: makeTab('t4'),
      },
    );
    render(<AppTabBar panelId="p1" />);
    act(() => {
      dnd.itemDropSpecs[1].hover({ tabId: 't4', panelId: 'p1', index: 3 }, mon(999)); // t2 右半 → 'right'
    });
    last(dnd.itemDropSpecs).drop({ tabId: 't4', panelId: 'p1', index: 3 });
    // right + fromIdx(3)>index(1) → toIdx = 1+1 = 2 → reorder(3→2) 真排
    expect(useLayoutStore.getState().panels.p1.tabs).toEqual(['t1', 't2', 't4', 't3']);
  });

  it('getClientOffset undefined → ?? 0 兜底臂（hover 不抛+右臂落定）', () => {
    seedStore(
      { p1: makePanel('p1', { tabs: ['t1'], activeTabId: 't1' }) },
      { t1: makeTab('t1') },
    );
    render(<AppTabBar panelId="p1" />);
    expect(() =>
      act(() => {
        dnd.itemDropSpecs[0].hover({ tabId: 't1', panelId: 'p1', index: 0 }, mon(undefined));
      }),
    ).not.toThrow(); // clientX = undefined ?? 0 = 0；0<0 false → 'right' 臂
    // 卸载后陈旧 spec hover → !ref.current 早退臂（L184）
    cleanup();
    expect(() =>
      dnd.itemDropSpecs[0].hover({ tabId: 't1', panelId: 'p1', index: 0 }, mon(5)),
    ).not.toThrow();
  });

  it('卸载+空仓 end → sourcePanel 缺席全量 fallback 臂（L102/157/158/160/164）+item 工厂直驱', () => {
    seedStore(
      {
        p1: makePanel('p1', {
          type: 'code-editor',
          title: '编辑器',
          tabs: ['t1', 't2'],
          activeTabId: 't1',
        }),
      },
      {
        t1: makeTab('t1', { type: 'terminal' }),
        t2: makeTab('t2', { type: 'ai-chat' }),
      },
    );
    render(<AppTabBar panelId="p1" />);
    const drag0 = dnd.dragSpecs[0]; // t1 拖拽源 mount spec
    // item 工厂直驱（F79 首采）：TabDragItem+type/title 五键 payload
    expect(
      drag0.item({ tabId: 't1', panelId: 'p1', index: 0 }),
    ).toEqual({ tabId: 't1', panelId: 'p1', index: 0, type: 'terminal', title: '标签t1' });
    // 卸载+面板清空 → end 近缘广播走 fallback（sourcePanel undefined）
    cleanup();
    useLayoutStore.setState({ panels: {}, tabs: {} });
    drag0.end({ tabId: 't1', panelId: 'p1', index: 0 }, mon(10));
    expect(xwCtl.startDrag).toHaveBeenCalledTimes(1);
    const [panelId, type, tabInfo, snapshot] = xwCtl.startDrag.mock.calls[0];
    expect(panelId).toBe('p1');
    expect(type).toBe('terminal'); // panelType: sourcePanel?.type || tab.type 兜底
    expect(tabInfo).toEqual({ tabId: 't1', title: '标签t1' });
    expect(snapshot.panelTitle).toBe('标签t1'); // sourcePanel?.title || tab.title 兜底
    expect(snapshot.tabs).toEqual([]); // sourcePanel 缺席 → [] 臂
    expect(snapshot.activeTabId).toBeNull(); // || null 兜底臂
    expect(snapshot.editorStates).toBeUndefined(); // 空对象 → undefined 臂
    expect(snapshot.chatContext).toBeUndefined();
  });

  it('isOver/isDragging 旗标重渲染：左/右指示线+bar isOver 底色+isDragging 半透明+collect 直驱', () => {
    seedStore(
      { p1: makePanel('p1', { tabs: ['t1', 't2'], activeTabId: 't1' }) },
      { t1: makeTab('t1'), t2: makeTab('t2') },
    );
    const { container } = render(<AppTabBar panelId="p1" />);
    dnd.flags.isDragging = true;
    dnd.flags.itemOver = true;
    dnd.flags.barOver = true;
    const t1 = () => screen.getByText('标签t1').closest('div')!;
    const t2 = () => screen.getByText('标签t2').closest('div')!;
    // 拖拽中半透明（L229 true 臂）
    act(() => {
      useLayoutStore.setState({ activePanelId: 'p1' }); // 强制重渲染读旗标
    });
    expect(t1().style.opacity).toBe('0.3');
    // 左缘 hover → t1 dropSide left + isOver → 左指示线（L243 双真臂）
    act(() => {
      dnd.itemDropSpecs[0].hover({ tabId: 't2', panelId: 'p1', index: 1 }, mon(-10));
    });
    expect(t1().querySelector('.absolute')).not.toBeNull(); // 左指示线
    expect(t1().style.opacity).toBe('0.3'); // 旗标保持
    // 右缘 hover t2 → 右指示线（L250 双真臂）+bar 底色 isOver 臂（L308）
    act(() => {
      dnd.itemDropSpecs[1].hover({ tabId: 't1', panelId: 'p1', index: 0 }, mon(999));
    });
    expect(t2().querySelector('.absolute')).not.toBeNull(); // 右指示线
    const bar = container.querySelector('.flex.items-stretch') as HTMLElement;
    expect(bar.style.background).toBe('rgba(0, 255, 135, 0.03)'); // isOver true 臂
    // collect 直驱三函数首采（F177/F206/F300——mock 不调 collect，直驱补函数覆盖）
    expect(dnd.dragSpecs[0].collect({ isDragging: () => true })).toEqual({ isDragging: true });
    expect(last(dnd.itemDropSpecs).collect({ isOver: () => true })).toEqual({ isOver: true });
    expect(last(dnd.barDropSpecs).collect({ isOver: () => false })).toEqual({ isOver: false });
    // mouseLeave → dropSide 复位 + 指示线退场（leave 链在 isOver 态下的语义锁）
    dnd.flags.itemOver = false;
    fireEvent.mouseLeave(t1());
    expect(t1().querySelector('.absolute')).toBeNull();
  });

  it('app 右键 onContextMenu 链首采（F321）+孪生 PanelContextMenu 联动底翻/非 Escape/pinned 排除', () => {
    seedStore(
      { p1: makePanel('p1', { tabs: ['t1', 't2', 't3'], activeTabId: 't1' }) },
      {
        t1: makeTab('t1', { isPinned: true }),
        t2: makeTab('t2'),
        t3: makeTab('t3'),
      },
    );
    render(<AppTabBar panelId="p1" />);
    // 右键 t2（y=700 → tab 菜单 4 项 menuH=144 → 700+144>768 → 底翻 L219 true 臂）
    fireEvent.contextMenu(screen.getByText('标签t2').closest('div')!, { clientX: 500, clientY: 700 });
    expect(screen.getByText('关闭标签页')).toBeInTheDocument();
    const menuEl = document.querySelector('.z-\\[901\\]') as HTMLElement;
    expect(menuEl.style.top).toBe('386px'); // tab 菜单 9 项（4 tab+5 面板）menuH=314 → 700-314 底翻
    // 非 Escape 键 → 菜单不关（L98 false 臂）
    fireEvent.keyDown(document, { key: 'Enter' });
    expect(screen.getByText('关闭标签页')).toBeInTheDocument();
    // close-others：pinned 非 self 排除臂（t1 pinned 保留）——菜单在 t2 上
    fireEvent.click(screen.getByText('关闭其他标签页'));
    const st = useLayoutStore.getState();
    expect(st.panels.p1.tabs).toEqual(['t1', 't2']); // t3 关，pinned t1 排除保留
    expect(screen.queryByText('关闭标签页')).not.toBeInTheDocument();
  });
});

/* ══════════════ TabBar components 孪生副本镜像 ══════════════ */

describe('TabBar 孪生副本 dropSide/fallback/旗标镜像（W39）', () => {
  it('负坐标 left 臂+right fromIdx>index 真排（union 锚厂同池）', () => {
    seedStore(
      { p1: makePanel('p1', { tabs: ['t1', 't2', 't3', 't4'], activeTabId: 't1' }) },
      { t1: makeTab('t1'), t2: makeTab('t2'), t3: makeTab('t3'), t4: makeTab('t4') },
    );
    render(<SrcTabBar panelId="p1" />);
    // left + fromIdx<index → L199 ? 1 臂（no-op 语义锁）
    act(() => {
      dnd.itemDropSpecs[1].hover({ tabId: 't1', panelId: 'p1', index: 0 }, mon(-10));
    });
    last(dnd.itemDropSpecs).drop({ tabId: 't1', panelId: 'p1', index: 0 });
    expect(useLayoutStore.getState().panels.p1.tabs).toEqual(['t1', 't2', 't3', 't4']);
    // right + fromIdx>index → L198 : 1 臂真排
    act(() => {
      dnd.itemDropSpecs[1].hover({ tabId: 't4', panelId: 'p1', index: 3 }, mon(999));
    });
    last(dnd.itemDropSpecs).drop({ tabId: 't4', panelId: 'p1', index: 3 });
    expect(useLayoutStore.getState().panels.p1.tabs).toEqual(['t1', 't2', 't4', 't3']);
  });

  it('卸载空仓 end fallback 臂+item 工厂+collect 直驱（孪生对称）', () => {
    seedStore(
      { p1: makePanel('p1', { type: 'code-editor', title: '编辑器', tabs: ['t1'], activeTabId: 't1' }) },
      { t1: makeTab('t1', { type: 'code-editor' }) },
    );
    render(<SrcTabBar panelId="p1" />);
    const drag0 = dnd.dragSpecs[0];
    expect(drag0.item({ tabId: 't1', panelId: 'p1', index: 0 })).toMatchObject({
      tabId: 't1',
      panelId: 'p1',
      type: 'code-editor',
    });
    cleanup();
    useLayoutStore.setState({ panels: {}, tabs: {} });
    drag0.end({ tabId: 't1', panelId: 'p1', index: 0 }, mon(8));
    expect(xwCtl.startDrag).toHaveBeenCalledTimes(1);
    const snapshot = xwCtl.startDrag.mock.calls[0][3] as Record<string, unknown>;
    expect(snapshot.tabs).toEqual([]);
    expect(snapshot.panelTitle).toBe('标签t1'); // 兜底臂
    expect(snapshot.activeTabId).toBeNull();
    // collect 直驱（孪生 F177/F206/F300 对称）
    expect(dnd.dragSpecs[0].collect({ isDragging: () => false })).toEqual({ isDragging: false });
    expect(last(dnd.itemDropSpecs).collect({ isOver: () => false })).toEqual({ isOver: false });
    expect(last(dnd.barDropSpecs).collect({ isOver: () => true })).toEqual({ isOver: true });
  });

  it('isOver 指示线+bar 底色+isDragging 旗标镜像（孪生对称）', () => {
    seedStore(
      { p1: makePanel('p1', { tabs: ['t1', 't2'], activeTabId: 't1' }) },
      { t1: makeTab('t1'), t2: makeTab('t2') },
    );
    const { container } = render(<SrcTabBar panelId="p1" />);
    dnd.flags.isDragging = true;
    dnd.flags.itemOver = true;
    dnd.flags.barOver = true;
    const t1 = () => screen.getByText('标签t1').closest('div')!;
    const t2 = () => screen.getByText('标签t2').closest('div')!;
    act(() => {
      dnd.itemDropSpecs[0].hover({ tabId: 't2', panelId: 'p1', index: 1 }, mon(-10));
    });
    expect(t1().querySelector('.absolute')).not.toBeNull(); // 左指示线
    expect(t1().style.opacity).toBe('0.3'); // isDragging
    act(() => {
      dnd.itemDropSpecs[1].hover({ tabId: 't1', panelId: 'p1', index: 0 }, mon(999));
    });
    expect(t2().querySelector('.absolute')).not.toBeNull(); // 右指示线
    // bar isOver 读数须父级重渲染（TabItem setDropSide 只重渲染自身——app 用例
    // 的 setState 前置冲刷在此补位）
    act(() => {
      useLayoutStore.setState({ activePanelId: 'p1' });
    });
    const bar = container.querySelector('.flex.items-stretch') as HTMLElement;
    expect(bar.style.background).toBe('rgba(0, 255, 135, 0.03)');
    dnd.flags.itemOver = false;
    fireEvent.mouseLeave(t2());
    expect(t2().querySelector('.absolute')).toBeNull();
  });
});

/* ══════════════ PanelContextMenu 孪生副本直挂残臂镜像（W39） ══════════════ */

import { PanelContextMenu as SrcMenu } from '../components/panels/PanelContextMenu';

describe('PanelContextMenu 孪生直挂残臂镜像（W39）', () => {
  it('底缘溢出翻位+非 Escape 键不关+close-others pinned 排除（孪生三臂对称）', () => {
    // 孪生菜单与 TabBar 同 union 锚厂——useLayoutStore 即真 app store，
    // 动作用 spy 经 setState 注入（W38 ActivityBar 同式）
    const closeTab = vi.fn();
    useLayoutStore.setState({
      panels: { p1: makePanel('p1', { tabs: ['t1', 't2', 't3'] }) },
      tabs: {
        t1: makeTab('t1', { isPinned: true }),
        t2: makeTab('t2'),
        t3: makeTab('t3'),
      },
      closeTab,
      pinTab: vi.fn(),
      moveTab: vi.fn(),
      removePanel: vi.fn(),
      splitPanel: vi.fn(),
      lockPanel: vi.fn(),
      maximizePanel: vi.fn(),
    } as never);
    render(<SrcMenu menu={{ visible: true, x: 500, y: 700, tabId: 't2', panelId: 'p1' }} onClose={vi.fn()} />);
    // y=700+menuH314>768 → 底翻 L219 true 臂（孪生对称 app TabBar 链）
    const menuEl = document.querySelector('.z-\\[901\\]') as HTMLElement;
    expect(menuEl.style.top).toBe('386px');
    // 非 Escape 键 → escHandler false 臂 → 菜单不关
    fireEvent.keyDown(document, { key: 'Enter' });
    expect(screen.getByText('关闭其他标签页')).toBeInTheDocument();
    // close-others：pinned 非 self（t1）排除臂
    fireEvent.click(screen.getByText('关闭其他标签页'));
    expect(closeTab).toHaveBeenCalledWith('t3'); // 仅非 pinned 非 self 的 t3
    expect(closeTab).not.toHaveBeenCalledWith('t1'); // pinned 排除
    expect(closeTab).not.toHaveBeenCalledWith('t2'); // self 排除
  });
});
