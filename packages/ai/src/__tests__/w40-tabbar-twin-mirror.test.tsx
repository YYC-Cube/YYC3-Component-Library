/**
 * @file w40-tabbar-twin-mirror.test.tsx
 * @description 批次③W40 波长——TabBar 孪生交互镜像主战场（W39 输入清单
 *   目标①明细全落）+LayoutTemplates 孪生 build 2-5 落仓镜像+LayoutSwitcher
 *   孪生恢复默认布局钮 hover：
 *   【TabBar 孪生 67.36B——W39 末值】W38 app 侧存量交互用例全量镜像到
 *   components 孪生副本（W39 孪生仅采 dropSide/fallback/旗标 dnd spec 面，
 *   交互臂未镜像）：①click switchTab 真链（active 高亮底缘双臂
 *   +activePanelId 联动）；②close 钮 stopPropagation 真删链（非 active 关
 *   闭不动 activeTabId+!isPinned 条件显隐）；③双击 pinTab 真链（Pin 徽标显
 *   +close 钮退场）；④三徽标 JSX 臂（isModified Circle/hasError
 *   TriangleAlert/isPinned Pin 三真臂）+hover 进/出底色臂（L234 !isActive
 *   真臂+L235 leave 复原）；⑤同 tab drop 早退（L192 return 臂）+跨面板
 *   moveTab 真链（TabItem drop L203 入口）；⑥容器 bar drop（同面板 no-op
 *   臂+跨面板 L298 入口+panel 缺席 null 防御 L290）；⑦end 广播四缘矩阵
 *   （L93-95 x<30/x>W-30/y<30/y>H-30 四真臂全广播+中域不广播+didDrop 短路
 *   ——W38 app 仅采左右双缘，上下双缘首采）；⑧editor+chat 快照注入链
 *   （L117 code-editor meta 五字段收集→L164 非空 defined+L130 ai-chat→
 *   L132 快照真值→L142-true snapIdx 命中→L146 meta._chatContext 注入；
 *   L142 false 侧=快照同源自构恒命中死臂维持登记不攻坚）；⑨L201 false 臂
 *   首采（right+fromIdx>index 落右侧 toIdx=fromIdx 恒等跳过 reorder）。
 *   【LayoutTemplates 孪生 build 2-5】W39 孪生仅采保存流+模板[0] apply，
 *   孪生模块自持 build 函数副本 2/3/4/5 未驱动——孪生组件点击全落仓
 *   （调试五面板/设计三面板/极简单面板 L356 ‖ arm#1/AI 三面板）。
 *   【LayoutSwitcher 孪生 F59/60】恢复默认布局钮 hover 进/出色臂（W39 仅
 *   app 侧补位，孪生对称残量）。
 *   死臂登记维持（W39 九组不重复攻坚）：TabBar composedRef guard L212+
 *   snapIdx L142 false 侧；PanelContextMenu disabled 双臂；LayoutSwitcher
 *   L84 绿臂；LayoutTemplates uid L29+colorMap L331 fallback；environments
 *   L267/L308；ppt L103/L161/L224。
 *   手法库复用：union 锚厂五键单桩（W38/W39 铁律——stores/layoutStore 并
 *   真 app store+i18nStore+services 两件+react-dnd bare import 同桩）+
 *   react-dnd spec 捕获直驱 act 冲刷（W38/W39 同式）+framer-motion proxy
 *   mock（panels-w6 同厂）+fake timers advance（W34 同式）+i18n 真链断言
 *   （W38 手法）。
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
/* ── app 副本真件同厂受控（广播实参断言不跑真广播；真解析路径独占注册） ── */
vi.mock('../app/services/crossWindowDragService', () => xw.makeXwMock());
vi.mock('../app/services/chatPanelRegistry', () => xw.makeXwMock());

/* ── framer-motion proxy mock（panels-w6/W38/W39 同厂） ── */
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

/* ── react-dnd 受控捕获池（由上方 union mock 注入——不得单独注册） ── */
const dnd = vi.hoisted(() => ({
  dragSpecs: [] as Array<Record<string, any>>,
  itemDropSpecs: [] as Array<Record<string, any>>, // TabItem 放置目标（有 hover）
  barDropSpecs: [] as Array<Record<string, any>>, // 容器面板级（无 hover）
}));

import { TabBar as SrcTabBar } from '../components/panels/TabBar';
import { LayoutSwitcher as SrcSwitcher } from '../components/panels/LayoutSwitcher';
import { LayoutTemplateSelector as SrcTemplates } from '../components/panels/LayoutTemplates';
import { layoutTemplates } from '../app/components/panels/LayoutTemplates';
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

/* y 可选参——end 四缘矩阵上下缘需 y 维触发（jsdom 视口 1024×768）；
 * x undefined → getClientOffset undefined（L90 if(offset) false 臂/L186 ?. null 臂） */
const mon = (x: number | undefined, didDrop = false, y = 300) => ({
  didDrop: () => didDrop,
  getClientOffset: () => (x === undefined ? undefined : { x, y }),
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

/* ══════════ TabBar 孪生交互镜像主战场（W38 app 存量用例镜像） ══════════ */

describe('TabBar 孪生交互镜像（W40 主战场）', () => {
  it('click switchTab 真链：active 高亮底缘双臂+activePanelId 联动', () => {
    seedStore(
      { p1: makePanel('p1', { tabs: ['t1', 't2'], activeTabId: 't1' }) },
      { t1: makeTab('t1'), t2: makeTab('t2') },
    );
    render(<SrcTabBar panelId="p1" />);
    const t1 = () => screen.getByText('标签t1').closest('div')!;
    const t2 = () => screen.getByText('标签t2').closest('div')!;
    expect(t1().style.borderBottom).toBe('2px solid rgb(0, 255, 135)'); // active 臂
    expect(t2().style.borderBottom).toBe('2px solid transparent'); // 非 active 臂
    fireEvent.click(t2());
    const st = useLayoutStore.getState();
    expect(st.panels.p1.activeTabId).toBe('t2'); // switchTab 真链
    expect(st.activePanelId).toBe('p1');
    // 状态翻转后 active 底缘随仓迁移（孪生响应性锁）
    expect(t2().style.borderBottom).toBe('2px solid rgb(0, 255, 135)');
    expect(t1().style.borderBottom).toBe('2px solid transparent');
  });

  it('close 钮 stopPropagation 真删链：非 active 关闭不动 activeTabId', () => {
    seedStore(
      { p1: makePanel('p1', { tabs: ['t1', 't2'], activeTabId: 't1' }) },
      { t1: makeTab('t1'), t2: makeTab('t2') },
    );
    render(<SrcTabBar panelId="p1" />);
    const t2 = screen.getByText('标签t2').closest('div')!;
    const closeBtn = t2.querySelector('button')!;
    fireEvent.click(closeBtn); // stopPropagation → switchTab 不触发
    const st = useLayoutStore.getState();
    expect(st.tabs.t2).toBeUndefined(); // closeTab 真删
    expect(st.panels.p1.tabs).toEqual(['t1']);
    expect(st.panels.p1.activeTabId).toBe('t1'); // 关闭非 active → 不变
    expect(st.activePanelId).toBe('p1');
    expect(screen.queryByText('标签t2')).not.toBeInTheDocument();
  });

  it('双击 pinTab 真链：Pin 徽标显+close 钮退场（!isPinned false 臂）', () => {
    seedStore(
      { p1: makePanel('p1', { tabs: ['t1'], activeTabId: 't1' }) },
      { t1: makeTab('t1') },
    );
    render(<SrcTabBar panelId="p1" />);
    const t1 = screen.getByText('标签t1').closest('div')!;
    expect(t1.querySelector('button')).not.toBeNull(); // 未 pinned → close 显
    fireEvent.dblClick(t1);
    expect(useLayoutStore.getState().tabs.t1.isPinned).toBe(true); // pinTab 真链
    expect(t1.querySelector('.lucide-pin')).not.toBeNull(); // Pin 徽标
    expect(t1.querySelector('button')).toBeNull(); // pinned → close 退场
  });

  it('三徽标 JSX 臂（isModified/hasError/isPinned）+hover 进/出底色臂', () => {
    seedStore(
      { p1: makePanel('p1', { tabs: ['t1', 't2', 't3'], activeTabId: 't1' }) },
      {
        t1: makeTab('t1', { isModified: true }),
        t2: makeTab('t2', { hasError: true }),
        t3: makeTab('t3', { isPinned: true }),
      },
    );
    render(<SrcTabBar panelId="p1" />);
    expect(document.querySelector('.lucide-circle')).not.toBeNull(); // 修改标记 L261
    expect(document.querySelector('.lucide-triangle-alert')).not.toBeNull(); // 错误警示 L264
    const t3 = screen.getByText('标签t3').closest('div')!;
    expect(t3.querySelector('.lucide-pin')).not.toBeNull(); // pinned 徽标 L267
    expect(t3.querySelector('button')).toBeNull(); // pinned → 无 close 钮（L272 false 臂）
    // 非 active hover 进/出底色臂（L234 !isActive 真臂+L235-237 leave 复原）
    const t2 = screen.getByText('标签t2').closest('div')!;
    expect(t2.style.background).toBe('transparent');
    fireEvent.mouseEnter(t2);
    expect(t2.style.background).toBe('rgba(255, 255, 255, 0.03)'); // hover 置色
    fireEvent.mouseLeave(t2);
    expect(t2.style.background).toBe('transparent'); // leave 复原
  });

  it('同 tab drop 早退（L192）+跨面板 moveTab 真链（TabItem L203 入口）', () => {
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
    render(<SrcTabBar panelId="p1" />);
    // 同 tab drop → 早退臂（item.tabId === tab.id return）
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

  it('L201 恒等跳过臂首采：right+fromIdx>index → toIdx=fromIdx 不重排', () => {
    seedStore(
      { p1: makePanel('p1', { tabs: ['t1', 't2'], activeTabId: 't1' }) },
      { t1: makeTab('t1'), t2: makeTab('t2') },
    );
    render(<SrcTabBar panelId="p1" />);
    // t2(idx1) 落 t1(idx0) 右半：right → toIdx = 0+(1<0?0:1) = 1 = fromIdx
    // → fromIdx===toIdx → 跳过 reorder（L201 false 臂——W38/W39 未采）
    act(() => {
      dnd.itemDropSpecs[0].hover({ tabId: 't2', panelId: 'p1', index: 1 }, mon(999));
    });
    last(dnd.itemDropSpecs).drop({ tabId: 't2', panelId: 'p1', index: 1 });
    expect(useLayoutStore.getState().panels.p1.tabs).toEqual(['t1', 't2']); // 无序变
  });

  it('容器 bar drop：同面板 no-op+跨面板 L298 入口+panel 缺席 null 防御（L290）', () => {
    seedStore(
      {
        p1: makePanel('p1', { tabs: ['t1'], activeTabId: 't1' }),
        p2: makePanel('p2', { tabs: ['t3'], activeTabId: 't3' }),
      },
      { t1: makeTab('t1'), t3: makeTab('t3', { panelId: 'p2' }) },
    );
    render(<SrcTabBar panelId="p1" />);
    // 容器 drop：同面板 → no-op 臂
    last(dnd.barDropSpecs).drop({ tabId: 't1', panelId: 'p1' });
    expect(useLayoutStore.getState().panels.p1.tabs).toEqual(['t1']);
    // 跨面板 → moveTab（L298 入口）；源面板清空 → 整面板删除（moveTab 空源分支真链）
    last(dnd.barDropSpecs).drop({ tabId: 't3', panelId: 'p2' });
    const stAfterBar = useLayoutStore.getState();
    expect(stAfterBar.panels.p1.tabs).toEqual(['t1', 't3']);
    expect(stAfterBar.panels.p2).toBeUndefined(); // 空源面板删除语义锁
    // panel 缺席 → null 防御臂
    cleanup();
    const empty = render(<SrcTabBar panelId="ghost" />);
    expect(empty.container.querySelector('.flex.items-stretch')).toBeNull();
  });

  it('end 广播四缘矩阵：x<30/x>W-30/y<30/y>H-30 全广播+中域不广播+didDrop 短路', () => {
    seedStore(
      { p1: makePanel('p1', { type: 'code-editor', title: '编辑器', tabs: ['t1'], activeTabId: 't1' }) },
      { t1: makeTab('t1', { type: 'terminal' }) },
    );
    render(<SrcTabBar panelId="p1" />);
    const drag0 = dnd.dragSpecs[0]; // t1 拖拽源 spec
    // 左缘（x=10 <30）→ 广播（L92 臂）
    drag0.end({ tabId: 't1', panelId: 'p1', index: 0 }, mon(10));
    expect(xwCtl.startDrag).toHaveBeenCalledTimes(1);
    const [panelId, type, tabInfo, snapshot] = xwCtl.startDrag.mock.calls[0];
    expect(panelId).toBe('p1');
    expect(type).toBe('terminal');
    expect(tabInfo).toEqual({ tabId: 't1', title: '标签t1' });
    expect(snapshot.panelId).toBe('p1');
    expect(snapshot.panelTitle).toBe('编辑器');
    expect(snapshot.activeTabId).toBe('t1');
    // 右缘（x=1020 >1024-30）→ 广播（L93 臂）
    drag0.end({ tabId: 't1', panelId: 'p1', index: 0 }, mon(1020));
    // 上缘（y=10 <30）→ 广播（L94 臂——W38 app 仅左右双缘，上下缘首采）
    drag0.end({ tabId: 't1', panelId: 'p1', index: 0 }, mon(512, false, 10));
    // 下缘（y=760 >768-30）→ 广播（L95 臂首采）
    drag0.end({ tabId: 't1', panelId: 'p1', index: 0 }, mon(512, false, 760));
    expect(xwCtl.startDrag).toHaveBeenCalledTimes(4); // 四缘全广播
    // 中域（didDrop false 非近缘）→ 不广播
    drag0.end({ tabId: 't1', panelId: 'p1', index: 0 }, mon(512));
    // didDrop true → 短路不广播
    drag0.end({ tabId: 't1', panelId: 'p1', index: 0 }, mon(10, true));
    expect(xwCtl.startDrag).toHaveBeenCalledTimes(4);
  });

  it('残臂补采：offset 缺席静默+chat 快照 null 不注入+卸载陈旧 hover 早退+active guard+right ?0 臂', () => {
    seedStore(
      { p1: makePanel('p1', { tabs: ['t1', 't2'], activeTabId: 't1' }) },
      { t1: makeTab('t1'), t2: makeTab('t2') },
    );
    render(<SrcTabBar panelId="p1" />);
    const drag0 = dnd.dragSpecs[0];
    // (a) didDrop false+offset undefined → L90 if(offset) false 臂：不广播不抛
    expect(() =>
      drag0.end({ tabId: 't1', panelId: 'p1', index: 0 }, mon(undefined)),
    ).not.toThrow();
    expect(xwCtl.startDrag).not.toHaveBeenCalled();
    // (e) right+fromIdx<index → L198 ?0 臂：toIdx=index → reorder(0→1) 真排
    act(() => {
      dnd.itemDropSpecs[1].hover({ tabId: 't1', panelId: 'p1', index: 0 }, mon(999));
    });
    last(dnd.itemDropSpecs).drop({ tabId: 't1', panelId: 'p1', index: 0 });
    expect(useLayoutStore.getState().panels.p1.tabs).toEqual(['t2', 't1']);
    // (c1) 活体 hover + offset undefined → L186 ?. null 臂（?? 0 → clientX 0=midX → right）
    act(() => {
      dnd.itemDropSpecs[0].hover({ tabId: 't2', panelId: 'p1', index: 1 }, mon(undefined));
    });
    // (d) active 行 mouseEnter/mouseLeave guard false 臂（L234/L236 !isActive false——背景不动）
    const t1 = screen.getByText('标签t1').closest('div')!;
    expect(t1.style.background).toBe('rgba(255, 255, 255, 0.06)'); // active 常态
    fireEvent.mouseEnter(t1);
    expect(t1.style.background).toBe('rgba(255, 255, 255, 0.06)'); // guard 拦截不置色
    fireEvent.mouseLeave(t1);
    expect(t1.style.background).toBe('rgba(255, 255, 255, 0.06)'); // guard 拦截不复原
    // (c2) 卸载后陈旧 spec hover → L184 !ref.current 早退臂（不抛）
    cleanup();
    expect(() =>
      dnd.itemDropSpecs[0].hover({ tabId: 't2', panelId: 'p1', index: 1 }, mon(5)),
    ).not.toThrow();
  });

  it('chat 快照 null → chatContext 缺席（L132 false 臂）+快照仍全量广播', () => {
    seedStore(
      { p1: makePanel('p1', { type: 'code-editor', title: '编辑器', tabs: ['t1', 't2'], activeTabId: 't1' }) },
      {
        t1: makeTab('t1', { type: 'terminal' }),
        t2: makeTab('t2', { type: 'ai-chat' }),
      },
    );
    // getSnapshot 维持 beforeEach 默认 null → L132 if(chatSnapshot) false 臂
    render(<SrcTabBar panelId="p1" />);
    dnd.dragSpecs[0].end({ tabId: 't1', panelId: 'p1', index: 0 }, mon(10));
    expect(xwCtl.startDrag).toHaveBeenCalledTimes(1);
    const snapshot = xwCtl.startDrag.mock.calls[0][3] as Record<string, any>;
    expect(snapshot.tabs).toHaveLength(2); // 快照广播不受影响
    expect(snapshot.chatContext).toBeUndefined(); // null 快照 → chatContext 不注入
  });

  it('L39 死臂登记：typeIcons 19 键 ⊇ PanelType 全集——|| Code 兜底数据级不可达', () => {
    // 语义锁用例（非攻坚）：合法类型逐一键命中自体图标，兜底臂维持 W39 colorMap
    // L331 同族登记（panelTypes 全集 ⊂ 映射键，fallback 仅非法 cast 可达）
    seedStore(
      { p1: makePanel('p1', { tabs: ['t1'], activeTabId: 't1' }) },
      { t1: makeTab('t1', { type: 'task-board' }) }, // 字典序末位键真渲染
    );
    const { container } = render(<SrcTabBar panelId="p1" />);
    expect(container.querySelector('.lucide-list-todo')).not.toBeNull(); // 命中自体图标
  });

  it('editor+chat 快照注入链：meta 五字段收集+ai-chat 实时快照+meta._chatContext 注入', () => {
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
    render(<SrcTabBar panelId="p1" />);
    const drag0 = dnd.dragSpecs[0]; // t1 拖拽源 spec
    // 左缘广播 → 全量快照
    drag0.end({ tabId: 't1', panelId: 'p1', index: 0 }, mon(10));
    expect(xwCtl.startDrag).toHaveBeenCalledTimes(1);
    const snapshot = xwCtl.startDrag.mock.calls[0][3] as Record<string, any>;
    expect(snapshot.tabs).toHaveLength(3); // 全量 Tab 快照
    expect(snapshot.editorStates.t2.filePath).toBe('/src/a.ts'); // L117-126 meta 五字段收集
    expect(snapshot.editorStates.t2.language).toBe('ts');
    expect(snapshot.editorStates).not.toBeUndefined(); // L164 非空 defined 臂
    expect(snapshot.chatContext.conversations).toEqual([{ id: 'c1' }]); // L130-139 ai-chat 实时快照
    expect(snapshot.chatContext.input).toBe('hello');
    const t3snap = snapshot.tabs.find((s: { tabId: string }) => s.tabId === 't3');
    expect(t3snap.meta._chatContext.conversations).toEqual([{ id: 'c1' }]); // L142-true/L146 meta 注入
  });
});

/* ══════════ LayoutTemplates 孪生 build 2-5 落仓镜像（W40） ══════════ */

describe('LayoutTemplates 孪生 build 2-5 落仓镜像（W40）', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  it('孪生点击模板 2/3/4/5 落仓：调试五面板/设计三面板/极简单面板 ‖ 兜底/AI 三面板', async () => {
    const onClose = vi.fn();
    // 极简（idx4 单面板）走孪生 L356 arm#1：Object.keys(panels)[1] undefined → [0] 兜底
    for (const idx of [2, 3, 4, 5]) {
      cleanup();
      seedStore({}, {});
      render(<SrcTemplates visible onClose={onClose} />);
      const t = useI18nStore.getState().t;
      fireEvent.click(screen.getByText(t(layoutTemplates[idx].nameKey)));
      const st = useLayoutStore.getState();
      const built = layoutTemplates[idx].build();
      expect(Object.keys(st.panels)).toEqual(Object.keys(built.panels)); // 孪生 build 副本全量落仓
      expect(Object.keys(st.tabs)).toEqual(Object.keys(built.tabs));
      expect(st.layoutTree).toEqual(built.tree); // tree 全落
      if (idx === 4) {
        // 极简单面板 → activePanelId = [0]（孪生 L356 ‖ arm#1）
        expect(st.activePanelId).toBe(Object.keys(built.panels)[0]);
        expect(Object.keys(built.panels)).toHaveLength(1);
      } else {
        expect(st.activePanelId).toBe(Object.keys(built.panels)[1]); // arm#0 直取
      }
      await act(async () => {
        vi.advanceTimersByTime(350); // setTimeout(onClose,300)
      });
    }
    expect(onClose).toHaveBeenCalledTimes(4);
  });
});

/* ══════════ LayoutSwitcher 孪生恢复默认布局钮 hover F59/60（W40） ══════════ */

describe('LayoutSwitcher 孪生恢复默认布局钮 hover（W40）', () => {
  it('恢复默认布局钮 hover 进/出色臂（孪生 F59/60 对称补）', () => {
    useLayoutStore.setState({ savedLayouts: [], activeLayoutId: null });
    render(<SrcSwitcher isOpen onClose={vi.fn()} />);
    const btn = screen.getByText('恢复默认布局').closest('button') as HTMLElement;
    expect(btn.style.background).toBe('');
    fireEvent.mouseEnter(btn);
    expect(btn.style.background).toBe('rgba(255, 255, 255, 0.04)'); // 孪生 F59 进
    fireEvent.mouseLeave(btn);
    expect(btn.style.background).toBe('transparent'); // 孪生 F60 出
  });
});
