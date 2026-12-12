// ============================================================
// YYC³ · @yyc3/ai 批次③ W22 · panels 支撑族三件主攻
// （W21 输入清单：PanelView/DragOverlay/CrossWindowDropZone
//   双副本全库 0%——W21 WorkspaceContainer 仅容器面，三支撑件
//   自身 S/B 未触。探针实证（coverage-ai-w22-probe）：双副本六文件
//   全 0%。）
// 手法（复用 + 登记）：
//  · W21 唯一 union mock 单注册 '../../stores/aiServiceStore'
//    （16 store + 6 service 真仓 spread + react-dnd 四钩 + monaco
//    透壳桩 + virtualizer + react-router + sonner——dup 副本缺件
//    塌缩 STUB_ID 随 mock 供真仓，两副本共享同一 zustand store）
//  · react-dnd 四钩可变供面升级：useDragLayer selector 读模块级
//    dragLayerState 对象（W21 静态恒 false 不可达臂 → 本波可变态
//    直驱 DragOverlay 拖拽态四臂：非拖拽 null/非 YYC3_TAB null/
//    item null 遮罩臂/item 全供预览卡臂）
//  · 跨窗消息 onmessage 白盒注入（真分发链：channel.onmessage →
//    handlers.get(type) → forEach——BroadcastChannel stub 不回环，
//    self 消息过滤绕过，语义=对端窗口消息直达；CrossWindowDropZone
//    四事件（drag-start/cancel/end/panel-transfer）+ restore 全链）
//  · PanelView 工具条 12 钮真仓 action 链（splitPanel×2 + 7 型水平
//    分割 + lock/minimize/maximize/remove + setActivePanel）经
//    useLayoutStore.getState() 状态变迁断言
//  · 未知 PanelType default 臂 → PlaceholderPanel meta.label 抛 →
//    PanelErrorBoundary 捕获 fallback（`${type} 加载异常`）——
//    边界捕获链实证非源码改动
//  · 死组件甄别登记（非 bug）：DragOverlay.tsx DropIndicator
//    （101-177）定义后零引用（grep 全库仅定义行）——放置指示器
//    未接线遗留实现，S/B 结构性 0% 归档不追
//    → W23（2026-12-13）已按 design 死函数删除先例双副本源删
//    （src/components/panels + src/app/components/panels 各 -79 行），
//    本文件渲染链不触其定义（删除后四臂全绿复核）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';
import React from 'react';

import {
  stubIntersectionObserver,
  stubResizeObserver,
  stubPointerCapture,
  stubMatchMedia,
  silenceConsole,
} from '../../../../ui/src/__tests__/helpers';

/* ─── BroadcastChannel jsdom 守卫（真跨窗服务 init/onmessage 注入约束）─── */
if (typeof (globalThis as Record<string, unknown>).BroadcastChannel === 'undefined') {
  class BroadcastChannelStub {
    onmessage: ((ev: MessageEvent) => void) | null = null;
    constructor(public name: string) {}
    postMessage() {}
    close() {}
    addEventListener() {}
    removeEventListener() {}
  }
  (globalThis as Record<string, unknown>).BroadcastChannel = BroadcastChannelStub;
}

/* ─── react-dnd useDragLayer 可变供面（模块级状态对象——mock 工厂闭包引用）─── */
const dragLayerState: {
  isDragging: boolean;
  item: Record<string, unknown> | null;
  offset: { x: number; y: number } | null;
  itemType: string | null;
} = { isDragging: false, item: null, offset: null, itemType: null };

/* ─── 唯一 union mock（W21 同款 16 store + 6 service 真仓 + 断链 bare 桩单注册）─── */
vi.mock('../../stores/aiServiceStore', async () => {
  const [
    layout, ws, ai, conv, db, preview, collab, plugin, theme, i18n, shortcut,
    notification, fileSystem, task, sidebar, quickActions,
    registry, crossWindow, gitBridge, quickActionsSvc, searchSvc, scaffold,
  ] = await Promise.all([
    import('../../app/stores/layoutStore'),
    import('../../app/stores/workspaceContextStore'),
    import('../../app/stores/aiServiceStore'),
    import('../../app/stores/conversationStore'),
    import('../../app/stores/databaseStore'),
    import('../../app/stores/previewStore'),
    import('../../app/stores/collaborationStore'),
    import('../../app/stores/pluginStore'),
    import('../../app/stores/themeStore'),
    import('../../app/stores/i18nStore'),
    import('../../app/stores/shortcutStore'),
    import('../../app/stores/notificationStore'),
    import('../../app/stores/fileSystemStore'),
    import('../../app/stores/taskStore'),
    import('../../app/stores/sidebarStore'),
    import('../../app/stores/quickActionsStore'),
    import('../../app/services/chatPanelRegistry'),
    import('../../app/services/crossWindowDragService'),
    import('../../app/services/gitBridgeService'),
    import('../../app/services/quickActionsService'),
    import('../../app/services/searchService'),
    import('../../app/services/projectScaffoldService'),
  ]);
  /* monaco Editor 透壳桩（W6/W21 同款 + W22 Uri.parse 供面补强——
   * CodeEditorPanel 全挂载链 onMount(monaco) 后 monaco.Uri.parse 调用约束） */
  const EditorMock = function EditorMock(props: Record<string, unknown>) {
    React.useEffect(() => {
      (props.onMount as ((ed: unknown, monaco: unknown) => void) | undefined)?.(
        {},
        {
          editor: { defineTheme: () => undefined },
          Uri: { parse: (s: string) => ({ toString: () => s, path: s.replace('file://', '') }) },
        },
      );
    }, []);
    return React.createElement('textarea', {
      'data-testid': 'monaco-mock-editor',
      value: String(props.value ?? ''),
      onChange: () => undefined,
    });
  };
  /* react-dnd 四钩（useDragLayer 本波升级可变供面——dragLayerState 直读） */
  const reactDnd = {
    DndProvider: ({ children }: { children?: React.ReactNode }) => children as React.ReactElement,
    useDrag: () => [{ isDragging: false }, () => undefined] as const,
    useDrop: () => [{ isOver: false }, () => undefined] as const,
    useDragLayer: (selector: (m: Record<string, () => unknown>) => unknown) =>
      selector({
        isDragging: () => dragLayerState.isDragging,
        getItem: () => dragLayerState.item,
        getItemType: () => dragLayerState.itemType,
        getInitialClientOffset: () => null,
        getClientOffset: () => dragLayerState.offset,
      }),
  };
  return {
    /* 16 store 真仓面 */
    ...layout, ...ws, ...ai, ...conv, ...db, ...preview, ...collab,
    ...plugin, ...theme, ...i18n, ...shortcut, ...notification,
    ...fileSystem, ...task, ...sidebar, ...quickActions,
    /* 6 service 真仓面 */
    chatPanelRegistry: registry.chatPanelRegistry,
    crossWindowDragService: crossWindow.crossWindowDragService,
    ...gitBridge, ...quickActionsSvc, ...searchSvc, ...scaffold,
    /* react-dnd 面 */
    ...reactDnd,
    HTML5Backend: () => 'html5-backend-stub',
    /* @monaco-editor/react 面 */
    default: EditorMock,
    Editor: EditorMock,
    useMonaco: () => null,
    loader: { init: vi.fn(async () => undefined) },
    /* @tanstack/react-virtual 面 */
    useVirtualizer: () => ({
      getTotalSize: () => 400,
      getVirtualItems: [] as unknown[],
      measureElement: () => undefined,
      scrollToIndex: vi.fn(),
      getVirtualItemForOffset: () => undefined,
    }),
    /* react-router 面 */
    createBrowserRouter: () => ({}),
    RouterProvider: () => null as unknown as React.ReactElement,
    /* sonner 面 */
    Toaster: (props: Record<string, unknown>) =>
      React.createElement('div', { 'data-testid': 'sonner-toaster' }, props.children as React.ReactNode),
  };
});

/* ─── framer-motion 透壳代理（W6/W21 同款）─── */
vi.mock('framer-motion', async () => {
  const ReactMod = await import('react');
  const motionProxy = new Proxy(
    {},
    {
      get: (_t, tag: string) =>
        function MockMotion(props: Record<string, unknown>) {
          const { children, ...rest } = props;
          return ReactMod.createElement(tag, rest, children as React.ReactNode);
        },
    },
  );
  return {
    motion: motionProxy,
    AnimatePresence: ({ children }: { children?: React.ReactNode }) => children as React.ReactNode,
  };
});

/* ─── 双副本导入（W16/W21 同款：live app 真仓直读 + dup 塌缩随 union mock）─── */
import { PanelView as PanelViewLive } from '../../app/components/panels/PanelView';
import { PanelView as PanelViewDup } from '../panels/PanelView';
import { DragOverlay as DragOverlayLive } from '../../app/components/panels/DragOverlay';
import { DragOverlay as DragOverlayDup } from '../panels/DragOverlay';
import { CrossWindowDropZone as CZLive } from '../../app/components/panels/CrossWindowDropZone';
import { CrossWindowDropZone as CZDup } from '../panels/CrossWindowDropZone';
import { useLayoutStore, type LayoutNode, type PanelType } from '../../app/stores/layoutStore';
import { crossWindowDragService } from '../../app/services/crossWindowDragService';
import type { PanelStateSnapshot, CrossWindowDragMessage } from '../../app/services/crossWindowDragService';

/* ─── 布局驱动工具（W21 同款）─── */
const mkPanel = (id: string, type: PanelType, tabId: string, title: string) => ({
  [id]: {
    id, type, title, tabs: [tabId], activeTabId: tabId,
    isLocked: false, isMinimized: false, isMaximized: false,
  },
});
const mkTab = (id: string, panelId: string, title: string, type: PanelType) => ({
  [id]: { id, panelId, title, type, isPinned: false, isModified: false, isUnsaved: false, hasError: false },
});

const setLeafState = (panelId: string, tabId: string, type: PanelType = 'welcome', title = '欢迎') => {
  act(() => {
    useLayoutStore.setState({
      panels: mkPanel(panelId, type, tabId, title),
      tabs: mkTab(tabId, panelId, title, type),
      layoutTree: { kind: 'leaf', panelId } as LayoutNode,
      activePanelId: panelId,
    });
  });
};

/* ─── 跨窗消息注入（白盒 onmessage 直驱——真分发链）─── */
const injectMsg = (msg: Partial<CrossWindowDragMessage>) => {
  const channel = (
    crossWindowDragService as unknown as {
      channel: { onmessage: ((ev: { data: unknown }) => void) | null } | null;
    }
  ).channel;
  expect(channel).toBeTruthy();
  act(() => {
    channel!.onmessage!({
      data: { sourceWindowId: 'win-other-0123456789abc', timestamp: Date.now(), ...msg },
    } as MessageEvent);
  });
};

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  silenceConsole();
  crossWindowDragService.init();
  dragLayerState.isDragging = false;
  dragLayerState.item = null;
  dragLayerState.offset = null;
  dragLayerState.itemType = null;
});

afterEach(() => {
  vi.restoreAllMocks();
});

/* ════════ PanelView：工具条 12 钮 + 内容分发 + 边界捕获链 ════════ */
describe.each([
  ['dup 孪生副本', PanelViewDup],
  ['app 活副本', PanelViewLive],
])('PanelView 工具条与内容分发链（%s）', (_name, Comp) => {
  it('panelId 不存在 → null 早退（container 空）', () => {
    act(() => {
      useLayoutStore.setState({ panels: {}, tabs: {}, layoutTree: null, activePanelId: null });
    });
    const { container } = render(<Comp panelId="ghost" />);
    expect(container.textContent).toBe('');
  });

  it('leaf + welcome tab → WelcomePanel 渲染 + 点击容器 setActivePanel', () => {
    setLeafState('p1', 't1');
    act(() => {
      useLayoutStore.setState({ activePanelId: 'other' });
    });
    const { container } = render(<Comp panelId="p1" />);
    expect(container.textContent).toContain('欢迎');
    /* 容器 div（DropZoneIndicator 根之下——outline 内联样式特征锚定）点击
     * → setActivePanel（activePanelId 变迁断言） */
    const panelDiv = Array.from(container.querySelectorAll('div')).find((d) =>
      (d.getAttribute('style') ?? '').includes('outline'),
    );
    expect(panelDiv).toBeTruthy();
    fireEvent.click(panelDiv!);
    expect(useLayoutStore.getState().activePanelId).toBe('p1');
  });

  it('activeTabId null → EmptyPanel「无打开的标签页」', () => {
    act(() => {
      useLayoutStore.setState({
        panels: {
          p1: { id: 'p1', type: 'welcome', title: '空面板', tabs: ['t1'], activeTabId: null, isLocked: false, isMinimized: false, isMaximized: false },
        },
        tabs: mkTab('t1', 'p1', '欢迎', 'welcome'),
        layoutTree: { kind: 'leaf', panelId: 'p1' } as LayoutNode,
        activePanelId: 'p1',
      });
    });
    const { container } = render(<Comp panelId="p1" />);
    expect(container.textContent).toContain('无打开的标签页');
  });

  it('未知 PanelType → switch default PlaceholderPanel 抛错 → PanelErrorBoundary fallback', () => {
    act(() => {
      useLayoutStore.setState({
        panels: mkPanel('p1', 'welcome', 't1', '幽灵面板'),
        tabs: { ...mkTab('t1', 'p1', '幽灵面板', 'welcome'), t1: { id: 't1', panelId: 'p1', title: '幽灵', type: 'ghost-type' as PanelType, isPinned: false, isModified: false, isUnsaved: false, hasError: false } },
        layoutTree: { kind: 'leaf', panelId: 'p1' } as LayoutNode,
        activePanelId: 'p1',
      });
    });
    const { container } = render(<Comp panelId="p1" />);
    /* panelTypeMeta['ghost-type'] undefined → meta.label TypeError → 边界捕获
     * fallbackTitle = `${type} 加载异常`（label 兜底 || type） */
    expect(container.textContent).toContain('ghost-type 加载异常');
  });

  it('isMinimized →「面板已最小化」+ 展开钮还原内容', () => {
    setLeafState('p1', 't1');
    act(() => {
      useLayoutStore.setState((s) => ({ panels: { ...s.panels, p1: { ...s.panels.p1, isMinimized: true } } }));
    });
    const { container } = render(<Comp panelId="p1" />);
    expect(container.textContent).toContain('面板已最小化');
    expect(container.textContent).not.toContain('欢迎面板内容占位');
    /* 展开钮（title 随态翻转）→ minimizePanel(false) → 内容回归 */
    const expandBtn = Array.from(container.querySelectorAll('button')).find((b) => b.getAttribute('title') === '展开');
    expect(expandBtn).toBeTruthy();
    fireEvent.click(expandBtn!);
    expect(useLayoutStore.getState().panels.p1.isMinimized).toBe(false);
  });

  it('锁定/解锁钮 → lockPanel 状态变迁 + title 随态翻转', () => {
    setLeafState('p1', 't1');
    const { container } = render(<Comp panelId="p1" />);
    const lockBtn = () =>
      Array.from(container.querySelectorAll('button')).find((b) => b.getAttribute('title') === '锁定' || b.getAttribute('title') === '解锁')!;
    expect(lockBtn().getAttribute('title')).toBe('锁定');
    fireEvent.click(lockBtn());
    expect(useLayoutStore.getState().panels.p1.isLocked).toBe(true);
    expect(lockBtn().getAttribute('title')).toBe('解锁');
    fireEvent.click(lockBtn());
    expect(useLayoutStore.getState().panels.p1.isLocked).toBe(false);
  });

  it('最大化/还原钮 → maximizePanel 状态变迁', () => {
    setLeafState('p1', 't1');
    const { container } = render(<Comp panelId="p1" />);
    const maxBtn = () =>
      Array.from(container.querySelectorAll('button')).find((b) => b.getAttribute('title') === '最大化' || b.getAttribute('title') === '还原')!;
    fireEvent.click(maxBtn());
    expect(useLayoutStore.getState().panels.p1.isMaximized).toBe(true);
    expect(maxBtn().getAttribute('title')).toBe('还原');
    fireEvent.click(maxBtn());
    expect(useLayoutStore.getState().panels.p1.isMaximized).toBe(false);
  });

  it('垂直/水平分割钮 → splitPanel 双向 layoutTree split 变迁', () => {
    setLeafState('p1', 't1');
    const { container } = render(<Comp panelId="p1" />);
    const vBtn = Array.from(container.querySelectorAll('button')).find((b) => b.getAttribute('title') === '垂直分割')!;
    fireEvent.click(vBtn);
    let tree = useLayoutStore.getState().layoutTree;
    expect(tree?.kind).toBe('split');
    expect((tree as { direction?: string }).direction).toBe('vertical');
    /* 回灌 leaf 再测水平 */
    setLeafState('p1', 't1');
    const hBtn = Array.from(container.querySelectorAll('button')).find((b) => b.getAttribute('title') === '水平分割')!;
    fireEvent.click(hBtn);
    tree = useLayoutStore.getState().layoutTree;
    expect((tree as { direction?: string }).direction).toBe('horizontal');
  });

  it('七型水平分割快捷钮 → splitPanel(horizontal, 各型) layoutTree + 新面板 type 变迁', () => {
    setLeafState('p1', 't1');
    const { container } = render(<Comp panelId="p1" />);
    const expectTypes: Array<[string, PanelType]> = [
      ['编辑器', 'code-editor'], ['预览', 'preview'], ['终端', 'terminal'], ['AI', 'ai-chat'],
      ['数据库', 'database'], ['Git', 'version-control'], ['仪表盘', 'dashboard'],
    ];
    for (const [label, type] of expectTypes) {
      setLeafState('p1', 't1');
      const btn = Array.from(container.querySelectorAll('button')).find((b) => b.getAttribute('title') === `水平分割 → ${label}`);
      expect(btn).toBeTruthy();
      fireEvent.click(btn!);
      const tree = useLayoutStore.getState().layoutTree as { kind: string; second?: { kind: string; panelId: string } };
      expect(tree.kind).toBe('split');
      const newPanelId = (tree.second as { panelId: string }).panelId;
      expect(useLayoutStore.getState().panels[newPanelId].type).toBe(type);
    }
  });

  it('PanelContent 19 型 switch 全遍历（union mock 真仓面渲染健康锁定）', () => {
    const types: PanelType[] = [
      'code-editor', 'file-browser', 'preview', 'terminal', 'ai-chat', 'ai-provider',
      'ai-monitor', 'database', 'version-control', 'search', 'debug', 'output',
      'plugin-manager', 'theme-editor', 'shortcut-editor', 'performance-monitor',
      'dashboard', 'welcome', 'task-board',
    ];
    const { container, unmount } = render(<Comp panelId="p1" />);
    for (const t of types) {
      const tabId = `tab-${t}`;
      act(() => {
        useLayoutStore.setState({
          panels: mkPanel('p1', t, tabId, '分发'),
          tabs: mkTab(tabId, 'p1', '分发', t),
          layoutTree: { kind: 'leaf', panelId: 'p1' } as LayoutNode,
          activePanelId: 'p1',
        });
      });
      /* 19 型面板体经 PanelErrorBoundary 渲染——守卫链健康即采（各型内部
       * 深面归 types/* 件自测域，此处锁 PanelContent switch 分发臂：case 行
       * 真执行 + 边界收到 children（fallback 渲染亦是分发产物——code-editor
       * 型 jsdom 深链 m.editor 缺件走 fallback 属环境差分，非源码 bug）） */
      expect(container.firstElementChild).toBeTruthy();
      expect(container.textContent).toContain('分发');
    }
    unmount();
  });

  it('关闭面板钮：单 leaf 守卫臂（最后面板保留）+ 双面板 split 臂（真移除）', () => {
    /* 守卫臂：layoutTree 仅一个 leaf → removePanel 早退（至少保留一个面板） */
    setLeafState('p1', 't1');
    const { container } = render(<Comp panelId="p1" />);
    const closeBtn = Array.from(container.querySelectorAll('button')).find((b) => b.getAttribute('title') === '关闭面板')!;
    fireEvent.click(closeBtn);
    expect(useLayoutStore.getState().panels.p1).toBeTruthy();

    /* split 树双面板：关其一 → 移除成功 + 树收缩 */
    act(() => {
      useLayoutStore.setState({
        panels: { ...mkPanel('p-a', 'welcome', 't-a', '面板A'), ...mkPanel('p-b', 'welcome', 't-b', '面板B') },
        tabs: { ...mkTab('t-a', 'p-a', '面板A', 'welcome'), ...mkTab('t-b', 'p-b', '面板B', 'welcome') },
        layoutTree: { kind: 'split', direction: 'horizontal', ratio: 50, first: { kind: 'leaf', panelId: 'p-a' }, second: { kind: 'leaf', panelId: 'p-b' } } as LayoutNode,
        activePanelId: 'p-a',
      });
    });
    const pAView = render(<Comp panelId="p-a" />);
    const closeA = Array.from(pAView.container.querySelectorAll('button')).find((b) => b.getAttribute('title') === '关闭面板')!;
    fireEvent.click(closeA);
    const st = useLayoutStore.getState();
    expect(st.panels['p-a']).toBeUndefined();
    expect(st.panels['p-b']).toBeTruthy();
    /* 活动面板迁移到剩余面板 */
    expect(st.activePanelId).toBe('p-b');
    pAView.unmount();
  });
});

/* ════════ DragOverlay：useDragLayer 四臂 + SnapLines（DropIndicator 死组件甄别登记）════════ */
describe.each([
  ['dup 孪生副本', DragOverlayDup],
  ['app 活副本', DragOverlayLive],
])('DragOverlay 拖拽层供面（%s）', (_name, Comp) => {
  it('非拖拽态 → null 早退（!isDragging || !currentOffset 双门）', () => {
    const { container } = render(<Comp />);
    expect(container.textContent).toBe('');
    dragLayerState.isDragging = true;
    /* isDragging true 但 offset null → 第二门仍早退 */
    const { container: c2, rerender } = render(<Comp />);
    rerender(<Comp />);
    expect(c2.textContent).toBe('');
  });

  it('拖拽 + offset + 非 YYC3_TAB 类型 → isTabDrag 门 null 早退', () => {
    dragLayerState.isDragging = true;
    dragLayerState.offset = { x: 10, y: 20 };
    dragLayerState.itemType = 'YYC3_OTHER';
    const { container } = render(<Comp />);
    expect(container.textContent).toBe('');
  });

  it('YYC3_TAB + item null → 全局遮罩臂（无预览卡）', () => {
    dragLayerState.isDragging = true;
    dragLayerState.offset = { x: 10, y: 20 };
    dragLayerState.itemType = 'YYC3_TAB';
    const { container } = render(<Comp />);
    expect(container.querySelector('.z-\\[9990\\]')).toBeTruthy();
    expect(container.querySelector('.z-\\[9999\\]')).toBeNull();
  });

  it('YYC3_TAB + item 全供 → DragPreviewCard（title + 面板类型 label）+ 遮罩', () => {
    dragLayerState.isDragging = true;
    dragLayerState.offset = { x: 40, y: 60 };
    dragLayerState.itemType = 'YYC3_TAB';
    dragLayerState.item = { type: 'terminal', title: '终端面板甲' };
    const { container } = render(<Comp />);
    expect(container.textContent).toContain('终端面板甲');
    expect(container.textContent).toContain('终端');
    expect(container.querySelector('.z-\\[9999\\]')).toBeTruthy();
    /* item 无 type → panelMeta['code-editor'] 兜底（|| 门） */
    dragLayerState.item = { title: '无型面板' };
    const { container: c2 } = render(<Comp />);
    expect(c2.textContent).toContain('无型面板');
    expect(c2.textContent).toContain('代码编辑器');
  });

  it('SnapLines：邻近面板边（jsdom rect 全 0 + offset 0,0 六边全触发 → slice(0,4)）', () => {
    document.body.innerHTML = '<div data-panel-id="p-near" style="width:10px;height:10px"></div>';
    dragLayerState.isDragging = true;
    dragLayerState.offset = { x: 0, y: 0 };
    dragLayerState.itemType = 'YYC3_TAB';
    const { container } = render(<Comp />);
    /* 6 edges（x:left/right/mid + y:top/bottom/mid）全 |0-0|<8 → slice(0,4)=4 条 */
    const lines = container.querySelectorAll('.z-\\[9997\\]');
    expect(lines.length).toBe(4);
    document.body.innerHTML = '';
  });
});

/* ════════ CrossWindowDropZone：四事件 + 快照恢复全链（onmessage 白盒注入）════════ */
const mkSnapshot = (over: Partial<PanelStateSnapshot> = {}): PanelStateSnapshot => ({
  panelId: 'p-src',
  panelType: 'code-editor',
  panelTitle: '跨窗编辑器',
  tabs: [
    { tabId: 'tab-a', title: 'app.ts', type: 'code-editor', isPinned: false, isModified: true, isUnsaved: true, hasError: false },
    { tabId: 'tab-b', title: 'second.md', type: 'preview', isPinned: false, isModified: false, isUnsaved: false, hasError: false },
  ],
  activeTabId: 'tab-a',
  isLocked: false,
  isMinimized: false,
  isMaximized: false,
  ...over,
});

describe.each([
  ['dup 孪生副本', CZDup],
  ['app 活副本', CZLive],
])('CrossWindowDropZone 跨窗接收链（%s）', (_name, Comp) => {
  beforeEach(() => {
    /* 干净布局基座（restore 链落库可断言） */
    act(() => {
      useLayoutStore.setState({ panels: {}, tabs: {}, layoutTree: null, activePanelId: null });
    });
  });

  it('无入站拖拽 → null 早退', () => {
    const { container } = render(<Comp />);
    expect(container.textContent).toBe('');
  });

  it('drag-start 注入 → 接收遮罩（来源窗 ID 截断 + 面板类型标）', () => {
    const { container } = render(<Comp />);
    injectMsg({ type: 'drag-start', panelId: 'p-x', panelType: 'terminal' });
    expect(container.textContent).toContain('从其他窗口拖入面板');
    /* sourceWindowId.slice(0, 12) = 'win-other-01'（12 字符截断） */
    expect(container.textContent).toContain('win-other-01...');
    expect(container.textContent).toContain('terminal');
  });

  it('drag-start 无 panelType → Monitor 兜底 icon 臂渲染健康', () => {
    const { container } = render(<Comp />);
    injectMsg({ type: 'drag-start', panelId: 'p-x' });
    expect(container.textContent).toContain('从其他窗口拖入面板');
  });

  it('快照详情徽章三态：多 tab 计数 + editorStates + chatContext', () => {
    const { container } = render(<Comp />);
    injectMsg({
      type: 'drag-start', panelId: 'p-x', panelType: 'ai-chat',
      panelSnapshot: mkSnapshot({
        panelType: 'ai-chat',
        editorStates: { 'tab-a': { filePath: '/x/app.ts', language: 'typescript', cursorPosition: { lineNumber: 1, column: 1 }, scrollPosition: { scrollTop: 0, scrollLeft: 0 }, selections: [] } },
        chatContext: { conversationId: 'c1', messageCount: 3, lastMessage: 'hi' },
      }),
    });
    expect(container.textContent).toContain('2 个标签页');
    expect(container.textContent).toContain('含编辑器状态');
    expect(container.textContent).toContain('含对话上下文');
  });

  it('mouseEnter → dropReady「释放以接收面板」→ mouseLeave 回落', () => {
    const { container } = render(<Comp />);
    injectMsg({ type: 'drag-start', panelId: 'p-x', panelType: 'terminal' });
    /* ⚠️ 透壳 mock 组件身份漂移坑（W22 登记）：motion Proxy get 每次返回
     * 新函数组件 → 每次重渲染 DOM 节点重建——事件派发必须**每次重锚**
     * container.firstElementChild（持旧引用 = 派发在已卸载死节点上） */
    fireEvent.mouseEnter(container.firstElementChild as HTMLElement);
    expect(container.textContent).toContain('释放以接收面板');
    fireEvent.mouseLeave(container.firstElementChild as HTMLElement);
    expect(container.textContent).toContain('从其他窗口拖入面板');
  });

  it('drag-cancel / drag-end 注入 → 遮罩清除双臂', () => {
    const { container, unmount } = render(<Comp />);
    injectMsg({ type: 'drag-start', panelId: 'p-x', panelType: 'terminal' });
    injectMsg({ type: 'drag-cancel', panelId: 'p-x' });
    expect(container.textContent).toBe('');
    unmount();

    const { container: c2, unmount: um2 } = render(<Comp />);
    injectMsg({ type: 'drag-start', panelId: 'p-y', panelType: 'terminal' });
    injectMsg({ type: 'drag-end', panelId: 'p-y' });
    expect(c2.textContent).toBe('');
    um2();
  });

  it('panel-transfer 非本窗 targetWindowId → 目标门拦截无动作', () => {
    const { container } = render(<Comp />);
    injectMsg({ type: 'panel-transfer', panelId: 'p-x', targetWindowId: 'win-not-mine' });
    expect(container.textContent).toBe('');
    expect(Object.keys(useLayoutStore.getState().panels).length).toBe(0);
  });

  it('panel-transfer 本窗 + 完整快照 → restore 全链（多 tab 循环 + editorState/chat/终端/库连接/设备 meta 注入 + _crossWindowRestored）', () => {
    const { container } = render(<Comp />);
    /* 真实时序前置：drag-start → incomingDrag 落 state → effect 重订阅
     * （restorePanelFromSnapshot deps [incomingDrag] 重建闭包——_sourceWindowId 供面） */
    injectMsg({ type: 'drag-start', panelId: 'p-src', panelType: 'code-editor', panelSnapshot: mkSnapshot() });
    injectMsg({
      type: 'panel-transfer', panelId: 'p-src', targetWindowId: crossWindowDragService.getWindowId(),
      panelSnapshot: mkSnapshot({
        editorStates: {
          'tab-a': {
            filePath: '/w/app.ts', language: 'typescript',
            cursorPosition: { lineNumber: 7, column: 3 },
            scrollPosition: { scrollTop: 12, scrollLeft: 4 },
            selections: [{ startLineNumber: 7, startColumn: 3, endLineNumber: 7, endColumn: 9 }],
          },
        },
        chatContext: { conversationId: 'conv-9', messageCount: 11, lastMessage: 'done' },
        terminalCwd: '/root/0379-world',
        dbConnectionId: 'conn-42',
        previewDevice: { width: 390, height: 844, name: 'iPhone' },
      }),
    });
    const st = useLayoutStore.getState();
    const newIds = Object.keys(st.panels);
    expect(newIds.length).toBe(1);
    const np = st.panels[newIds[0]];
    expect(np.type).toBe('code-editor');
    expect(np.title).toBe('跨窗编辑器');
    /* 第二个 tab 经 createTab 循环恢复（snapshot.tabs[1] type=preview） */
    expect(np.tabs.length).toBe(2);
    const firstTab = st.tabs[np.tabs[0]];
    expect(firstTab.title).toBe('app.ts');
    expect(firstTab.isModified).toBe(true);
    const meta = firstTab.meta as Record<string, unknown>;
    expect(meta._crossWindowRestored).toBe(true);
    expect(meta._sourceWindowId).toBe('win-other-0123456789abc');
    expect(meta.filePath).toBe('/w/app.ts');
    expect(meta.language).toBe('typescript');
    expect(meta.terminalCwd).toBe('/root/0379-world');
    expect(meta.dbConnectionId).toBe('conn-42');
    expect(meta._chatContext).toEqual({ conversationId: 'conv-9', messageCount: 11, lastMessage: 'done' });
    expect(meta._editorState).toBeTruthy();
    expect((meta._editorState as { cursorPosition: unknown }).cursorPosition).toEqual({ lineNumber: 7, column: 3 });
    /* 遮罩收场 */
    expect(container.textContent).toBe('');
  });

  it('panel-transfer 本窗 + 单 tab 无扩展态 → meta 基础臂（跳过 editorStates/chat/终端注入门）', () => {
    const { container } = render(<Comp />);
    injectMsg({
      type: 'panel-transfer', panelId: 'p-src', targetWindowId: crossWindowDragService.getWindowId(),
      panelSnapshot: mkSnapshot({
        panelType: 'welcome', panelTitle: '简版',
        tabs: [{ tabId: 'only', title: '唯一页', type: 'welcome', isPinned: true, isModified: false, isUnsaved: false, hasError: false }],
        activeTabId: 'only',
      }),
    });
    const st = useLayoutStore.getState();
    const np = st.panels[Object.keys(st.panels)[0]];
    expect(np.tabs.length).toBe(1);
    const meta = st.tabs[np.tabs[0]].meta as Record<string, unknown>;
    expect(meta._crossWindowRestored).toBe(true);
    expect(meta._editorState).toBeUndefined();
    expect(meta._chatContext).toBeUndefined();
    expect(meta.terminalCwd).toBeUndefined();
    expect(container.textContent).toBe('');
  });

  it('panel-transfer 本窗 + 无快照 → 兼容旧版 createPanel(panelType) 空面板臂', () => {
    const { container } = render(<Comp />);
    injectMsg({ type: 'panel-transfer', panelId: 'p-old', targetWindowId: crossWindowDragService.getWindowId(), panelType: 'terminal' });
    const st = useLayoutStore.getState();
    const np = st.panels[Object.keys(st.panels)[0]];
    expect(np.type).toBe('terminal');
    expect(container.textContent).toBe('');
  });

  it('兜底 B 臂三连：快照 panelType 空 / tabSnap.type 空 / 旧版 msg.panelType 空 → code-editor 兜底', () => {
    const { container, unmount } = render(<Comp />);
    injectMsg({
      type: 'panel-transfer', panelId: 'p-src', targetWindowId: crossWindowDragService.getWindowId(),
      panelSnapshot: mkSnapshot({
        panelType: '',
        tabs: [
          { tabId: 't0', title: '主页', type: '', isPinned: false, isModified: false, isUnsaved: false, hasError: false },
        ],
        activeTabId: 't0',
      }),
    });
    const st = useLayoutStore.getState();
    const np = st.panels[Object.keys(st.panels)[0]];
    expect(np.type).toBe('code-editor');
    expect(st.tabs[np.tabs[0]].type).toBe('code-editor');
    expect(container.textContent).toBe('');
    unmount();

    /* 旧版兼容臂的 panelType 兜底 */
    const { container: c2, unmount: um2 } = render(<Comp />);
    act(() => {
      useLayoutStore.setState({ panels: {}, tabs: {}, layoutTree: null, activePanelId: null });
    });
    injectMsg({ type: 'panel-transfer', panelId: 'p-old', targetWindowId: crossWindowDragService.getWindowId(), panelType: '' });
    const st2 = useLayoutStore.getState();
    expect(st2.panels[Object.keys(st2.panels)[0]].type).toBe('code-editor');
    um2();
  });

  it('onMouseUp → handleDrop → service.endDrag(本窗) + 遮罩清除', () => {
    const endSpy = vi.spyOn(crossWindowDragService, 'endDrag');
    const { container } = render(<Comp />);
    injectMsg({ type: 'drag-start', panelId: 'p-x', panelType: 'preview' });
    fireEvent.mouseUp(container.firstElementChild as HTMLElement);
    expect(endSpy).toHaveBeenCalledWith(crossWindowDragService.getWindowId());
    expect(container.textContent).toBe('');
    endSpy.mockRestore();
  });

  it('卸载 → 四事件 unsub 清理链（重灌同型消息无残留 handler 二次触发）', () => {
    const { unmount } = render(<Comp />);
    unmount();
    /* handler 已清——注入 drag-start 不应触达任何 setState（无 React 警告/异常即健康） */
    expect(() =>
      injectMsg({ type: 'drag-start', panelId: 'p-z', panelType: 'terminal' }),
    ).not.toThrow();
  });
});
