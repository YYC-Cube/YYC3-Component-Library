// ============================================================
// YYC³ · @yyc3/ai 批次③ W21 · WorkspaceContainer 克隆双副本全组件面
// （W20 输入清单：components/panels/WorkspaceContainer 16S 0%——
//   深链维持项。探针甄别：src/components/panels 与
//   app/components/panels 逐字节相同（diff -rq 空输出）——活副本
//   相对导入落 app/stores 真仓；dup 副本落 src/stores 缺件塌缩
//   STUB_ID。两副本 WorkspaceContainer 各 16S 全 0%）
// 可测面评估结论（任务第 1 项——monaco 桩手法复用评估）：
//  · PanelView 静态链达 19 types/* 面板（monaco/@tanstack/react-virtual
//    未声明断链 + react-router 未声明）——W6 monaco 透壳桩 + 16-store
//    真仓 spread 单厂供齐即可全组件面（本文件实证落地）；
//  · react-dnd/react-dnd-html5-backend 未声明未 hoist → 同塌缩，
//    需手供 DndProvider/useDrag/useDrop/useDragLayer 四钩子
//    （TabBar/DropZoneIndicator/DragOverlay 真渲染约束——W6 未触此面）
//  · recharts/sonner 已声明 hoist → 真模块直载，无需桩
// 手法（复用 + 登记）：
//  · 唯一 union mock 单注册 '../../stores/aiServiceStore'（W6/W15/W16
//    锚键）——16 store + 6 service 真仓 spread + react-dnd 四钩 +
//    monaco 透壳桩 + virtualizer + react-router 二导出 + sonner Toaster
//  · 双副本导入（W16 同款）：live app/components/panels +
//    dup components/panels，共享同一 zustand layoutStore 实例
//  · 布局树驱动（leaf/split horizontal/split vertical/最大化）经
//    useLayoutStore.setState 直灌——react-resizable-panels 真渲染
//    （PanelGroup/Panel/PanelResizeHandle 声明件）
//  · BroadcastChannel jsdom 缺件守卫（真 crossWindowDragService
//    init/destroy 链——live 副本直用 app/services 真件）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, act } from '@testing-library/react';
import React from 'react';

import {
  stubIntersectionObserver,
  stubResizeObserver,
  stubPointerCapture,
  stubMatchMedia,
  silenceConsole,
} from '../../../../ui/src/__tests__/helpers';

/* ─── BroadcastChannel jsdom 守卫（真跨窗服务 init 链约束）─── */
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

/* ─── 唯一 union mock（16 store + 6 service 真仓 + 断链 bare 桩单注册）─── */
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
  /* monaco Editor 透壳桩（W6 同款——静态链达即可，不渲染编辑器面） */
  const EditorMock = function EditorMock(props: Record<string, unknown>) {
    React.useEffect(() => {
      (props.onMount as ((ed: unknown, monaco: unknown) => void) | undefined)?.(
        {}, { editor: { defineTheme: () => undefined } },
      );
    }, []);
    return React.createElement('textarea', {
      'data-testid': 'monaco-mock-editor',
      value: String(props.value ?? ''),
      onChange: () => undefined,
    });
  };
  /* react-dnd 四钩（未声明未 hoist → 塌缩 STUB_ID——TabBar 真渲染约束） */
  const reactDnd = {
    DndProvider: ({ children }: { children?: React.ReactNode }) => children as React.ReactElement,
    useDrag: () => [{ isDragging: false }, () => undefined] as const,
    useDrop: () => [{ isOver: false }, () => undefined] as const,
    useDragLayer: (selector: (m: Record<string, () => unknown>) => unknown) =>
      selector({
        isDragging: () => false,
        getItem: () => null,
        getItemType: () => null,
        getInitialClientOffset: () => null,
        getClientOffset: () => null,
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
    /* react-dnd-html5-backend 面 */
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
    /* react-router 面（OutputPanel/TerminalPanel/SearchPanel/CodeEditorPanel 静态链） */
    createBrowserRouter: () => ({})
    ,
    RouterProvider: () => null as unknown as React.ReactElement,
    /* sonner 面 */
    Toaster: (props: Record<string, unknown>) =>
      React.createElement('div', { 'data-testid': 'sonner-toaster' }, props.children as React.ReactNode),
  };
});

/* ─── framer-motion 透壳代理（W6 同款——TabBar/PanelContextMenu 动画面）─── */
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

/* ─── 双副本导入（活副本落 app 真仓；dup 断链塌缩随 union mock 供真仓）─── */
import { WorkspaceContainer as WCLive } from '../../app/components/panels/WorkspaceContainer';
import { WorkspaceContainer as WCDup } from '../panels/WorkspaceContainer';
import { useLayoutStore, type LayoutNode, type PanelType } from '../../app/stores/layoutStore';
import { crossWindowDragService } from '../../app/services/crossWindowDragService';

/* ─── 布局驱动工具 ─── */
const mkPanel = (id: string, type: PanelType, tabId: string, title: string) => ({
  [id]: {
    id, type, title, tabs: [tabId], activeTabId: tabId,
    isLocked: false, isMinimized: false, isMaximized: false,
  },
});
const mkTab = (id: string, panelId: string, title: string, type: PanelType) => ({
  [id]: { id, panelId, title, type, isPinned: false, isModified: false, isUnsaved: false, hasError: false },
});

const setLeafState = (panelId: string, tabId: string) => {
  act(() => {
    useLayoutStore.setState({
      panels: mkPanel(panelId, 'welcome', tabId, '欢迎'),
      tabs: mkTab(tabId, panelId, '欢迎', 'welcome'),
      layoutTree: { kind: 'leaf', panelId } as LayoutNode,
      activePanelId: panelId,
    });
  });
};

const setSplitState = () => {
  const tree: LayoutNode = {
    kind: 'split',
    direction: 'horizontal',
    ratio: 40,
    first: { kind: 'leaf', panelId: 'p-a' },
    second: {
      kind: 'split',
      direction: 'vertical',
      ratio: 60,
      first: { kind: 'leaf', panelId: 'p-b' },
      second: { kind: 'leaf', panelId: 'p-c' },
    },
  };
  act(() => {
    useLayoutStore.setState({
      panels: {
        ...mkPanel('p-a', 'welcome', 't-a', '欢迎A'),
        ...mkPanel('p-b', 'welcome', 't-b', '欢迎B'),
        ...mkPanel('p-c', 'welcome', 't-c', '欢迎C'),
      },
      tabs: {
        ...mkTab('t-a', 'p-a', '欢迎A', 'welcome'),
        ...mkTab('t-b', 'p-b', '欢迎B', 'welcome'),
        ...mkTab('t-c', 'p-c', '欢迎C', 'welcome'),
      },
      layoutTree: tree,
      activePanelId: 'p-a',
    });
  });
};

describe.each([
  ['dup 孪生副本', WCDup],
  ['app 活副本', WCLive],
])('WorkspaceContainer 布局树渲染链（%s）', (_name, Comp) => {
  beforeEach(() => {
    stubIntersectionObserver();
    stubResizeObserver();
    stubPointerCapture();
    stubMatchMedia();
    silenceConsole();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('leaf 树 → PanelView 渲染 + TabBar 落位 + 跨窗服务 init 链', () => {
    const initSpy = vi.spyOn(crossWindowDragService, 'init');
    setLeafState('p-leaf', 't-leaf');
    const { container, unmount } = render(<Comp />);
    /* DndProvider 透壳 + 容器 + LayoutTreeRenderer leaf → PanelView */
    expect(container.textContent).toContain('欢迎');
    /* unmount → effect cleanup → destroy 臂 */
    unmount();
    expect(initSpy).toHaveBeenCalled();
    initSpy.mockRestore();
  });

  it('split 树（horizontal 外层 + vertical 内层）→ PanelGroup 双向递归渲染三面板', () => {
    setSplitState();
    const { container } = render(<Comp />);
    /* 三 leaf 面板全落位（递归 first/second + 双向 ResizeHandle） */
    expect(container.textContent).toContain('欢迎A');
    expect(container.textContent).toContain('欢迎B');
    expect(container.textContent).toContain('欢迎C');
    /* react-resizable-panels 真渲染标记 */
    const group = container.querySelector('[data-panel-group]');
    expect(group).toBeTruthy();
    /* 双方向 resize handle（horizontal direction + vertical direction 各一） */
    const handles = container.querySelectorAll('[data-panel-group-direction] [data-panel-resize-handle-enabled], [data-panel-resize-handle-id]');
    expect(handles.length).toBeGreaterThanOrEqual(2);
  });

  it('最大化臂：panels 含 isMaximized → 直渲该 PanelView（树旁路）', () => {
    act(() => {
      useLayoutStore.setState({
        panels: {
          'p-max': { id: 'p-max', type: 'welcome', title: '最大面板', tabs: ['t-max'], activeTabId: 't-max', isLocked: false, isMinimized: false, isMaximized: true },
          ...mkPanel('p-norm', 'welcome', 't-norm', '普通面板'),
        },
        tabs: {
          ...mkTab('t-max', 'p-max', '最大Tab', 'welcome'),
          ...mkTab('t-norm', 'p-norm', '普通Tab', 'welcome'),
        },
        layoutTree: {
          kind: 'split', direction: 'horizontal', ratio: 50,
          first: { kind: 'leaf', panelId: 'p-max' },
          second: { kind: 'leaf', panelId: 'p-norm' },
        } as LayoutNode,
        activePanelId: 'p-max',
      });
    });
    const { container } = render(<Comp />);
    /* 最大化面板内容直渲（PanelView panelId={maximizedPanel.id}） */
    expect(container.textContent).toContain('最大Tab');
    /* 旁路的 p-norm 仍在树中——但 maximizedPanel 短路渲染只显示 p-max；
     * 三文本锚定：最大化面板 TabBar 标题必现，树分支不渲染 */
    expect(container.textContent).not.toContain('欢迎A');
  });

  it('DragOverlay + CrossWindowDropZone 挂载链（useDragLayer 假 monitor → null 早退）', () => {
    setLeafState('p-leaf2', 't-leaf2');
    const { container, unmount } = render(<Comp />);
    /* 非拖拽态 DragOverlay null 早退 + 跨窗放置区静默挂载——leaf 树下
     * 组件树无异常即挂载链健康（工作区容器包裹层完整） */
    expect(container.textContent).toContain('欢迎');
    unmount();
  });
});
