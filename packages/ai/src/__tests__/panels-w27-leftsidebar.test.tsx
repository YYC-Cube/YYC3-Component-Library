/**
 * @file panels-w27-leftsidebar.test.tsx
 * @description W27 LeftSidebar 深驱臂（coverage-ai-w26 基线：src 副本
 *   components/panels/LeftSidebar 0S——134S layoutStore/sidebarStore/
 *   taskStore/useFsWatch 五断链 union；app 副本 29.85S 残余）。
 * 手法（全量复用）：W22/W25 STUB_ID 单键 union 锚厂（六断链 specifier 同
 *   塌缩唯一 STUB_ID——单厂静态全量逐名列出，真 zustand 仓 spread）+
 *   app 副本真仓三 store 直驱（sidebarStore/layoutStore/taskStore 真链——
 *   W25 dropzone 先例复用）+ 真 bug 修复锁：双副本 QuickAccessSection
 *   store.favorites 缺件崩溃 → favoriteFiles 派生名渲染（本文件锁）。
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-13
 * @updated 2026-12-13
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, panels, leftsidebar, stores, union-mock, w27
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';
import React from 'react';

import {
  stubResizeObserver,
  stubMatchMedia,
  stubIntersectionObserver,
  stubPointerCapture,
  stubElementFromPoint,
  silenceConsole,
} from '../../../ui/src/__tests__/helpers';

/* ── src 副本五断链 union 锚厂（单键注册——同塌缩唯一 STUB_ID）：
 *    sidebarStore/taskStore/layoutStore/useFsWatch/searchService/gitBridgeService
 *    真 zustand 仓 spread + 受控 hook 面。─── */
const lsCtl = vi.hoisted(() => ({
  searchCalls: [] as string[],
  widthSeen: [] as number[],
  lastEvent: { changeType: 'modify', paths: ['/src/app/App.tsx'], watchId: 'w27-watch', timestamp: Date.now() } as Record<string, unknown> | null,
  store: null as null | {
    getState: () => Record<string, unknown>;
    setState: (p: Record<string, unknown>) => void;
  },
}));

vi.mock('../stores/sidebarStore', async () => {
  const { create } = await import('zustand');
  const mkNode = (id: string, type: 'file' | 'directory', name: string, path: string, over: Record<string, unknown> = {}) => ({
    id, type, name, path, isExpanded: false, isSelected: false, isIgnored: false, ...over,
  });
  const tree = [
    mkNode('s-root', 'directory', 'src', '/src', {
      isExpanded: true,
      children: [
        mkNode('s-app-tsx', 'file', 'App.tsx', '/src/App.tsx', { language: 'tsx', gitStatus: 'modified' }),
        mkNode('s-utils', 'directory', 'utils', '/src/utils', {
          children: [mkNode('s-idx', 'file', 'index.ts', '/src/utils/index.ts', { language: 'ts' })],
        }),
      ],
    }),
    mkNode('s-pkg', 'file', 'package.json', '/package.json', { language: 'json' }),
  ];
  const useSidebar = create<{
    activeSection: string;
    width: number;
    fileTree: Array<Record<string, unknown>>;
    selectedNodeId: string | null;
    searchQuery: string;
    searchResults: Array<Record<string, unknown>>;
    recentFiles: Array<Record<string, unknown>>;
    favoriteFiles: string[];
    setActiveSection: (s: string) => void;
    setWidth: (w: number) => void;
    toggleNode: (id: string) => void;
    selectNode: (id: string) => void;
    addRecentFile: (f: Record<string, unknown>) => void;
    createFileNode: (p: string, n: string, t: string) => void;
    refreshFileTree: () => void;
    setSearchQuery: (q: string) => void;
    renameFileNode: (id: string, n: string) => void;
    deleteFileNode: (id: string) => void;
  }>()((set) => ({
    activeSection: 'explorer',
    width: 260,
    fileTree: tree,
    selectedNodeId: null,
    searchQuery: '',
    searchResults: [],
    recentFiles: [{ path: '/src/App.tsx', name: 'App.tsx', language: 'tsx', openedAt: Date.now(), isPinned: false }],
    favoriteFiles: ['/src/App.tsx', '/package.json'],
    setActiveSection: (s) => set({ activeSection: s }),
    setWidth: (w) => {
      set({ width: w });
      lsCtl.widthSeen.push(w);
    },
    toggleNode: (id) =>
      set((state) => {
        const walk = (nodes: Array<Record<string, unknown>>): Array<Record<string, unknown>> =>
          nodes.map((n) => {
            if (n.id === id) return { ...n, isExpanded: !n.isExpanded };
            if (n.children) return { ...n, children: walk(n.children as Array<Record<string, unknown>>) };
            return n;
          });
        return { fileTree: walk(state.fileTree) };
      }),
    selectNode: (id) => set({ selectedNodeId: id }),
    addRecentFile: (f) =>
      set((state) => ({
        recentFiles: [...state.recentFiles, { ...f, openedAt: Date.now(), isPinned: false }],
      })),
    createFileNode: (p, n, t) =>
      set((state) => ({
        fileTree: [
          ...state.fileTree,
          mkNode(`new-${Date.now()}`, t as 'file' | 'directory', n, `${p}/${n}`),
        ],
      })),
    refreshFileTree: () => set({ fileTree: tree }),
    setSearchQuery: (q) => {
      lsCtl.searchCalls.push(q);
      if (q.trim()) {
        set({
          searchQuery: q,
          searchResults: [
            { id: 'r1', title: 'App.tsx', preview: `匹配 ${q}`, filePath: '/src/App.tsx', score: 1 },
          ],
        });
      } else {
        set({ searchQuery: q, searchResults: [] });
      }
    },
    renameFileNode: (id, n) =>
      set((state) => {
        const walk = (nodes: Array<Record<string, unknown>>): Array<Record<string, unknown>> =>
          nodes.map((n2) => {
            if (n2.id === id) return { ...n2, name: n };
            if (n2.children) return { ...n2, children: walk(n2.children as Array<Record<string, unknown>>) };
            return n2;
          });
        return { fileTree: walk(state.fileTree) };
      }),
    deleteFileNode: (id) =>
      set((state) => ({
        fileTree: state.fileTree.filter((n) => n.id !== id),
      })),
  }));
  lsCtl.store = useSidebar as unknown as typeof lsCtl.store;
  const useTask = create<{ tasks: Array<Record<string, unknown>> }>(() => ({
    tasks: [
      { id: 'tk1', title: 'W27 任务甲', status: 'done' },
      { id: 'tk2', title: 'W27 任务乙', status: 'pending' },
    ],
  }));
  const useLayout = create<{
    sidebarCollapsed: boolean;
    panels: Record<string, { type: string; tabs: string[]; activeTabId: string | null }>;
    createPanel: (type: string, title?: string) => string;
    createTab: (panelId: string, type: string, title?: string) => string;
  }>((set) => ({
    sidebarCollapsed: false,
    panels: {},
    createPanel: (type, title) => {
      const id = `panel-${Date.now()}`;
      const tabId = `tab-${Date.now()}`;
      set((state) => ({
        panels: {
          ...state.panels,
          [id]: { type, title: title ?? type, tabs: [tabId], activeTabId: tabId },
        },
      }));
      return id;
    },
    createTab: (panelId, type, title) => {
      const tabId = `tab-${Date.now()}`;
      set((state) => ({
        panels: {
          ...state.panels,
          [panelId]: {
            ...state.panels[panelId],
            tabs: [...state.panels[panelId].tabs, tabId],
            activeTabId: tabId,
          },
        },
      }));
      void type; void title;
      return tabId;
    },
  }));
  return {
    useSidebarStore: useSidebar,
    useSidebarSectionTypes: undefined,
    SidebarSection: undefined,
    FileNode: undefined,
    GitFileStatus: undefined,
    useTaskStore: useTask,
    useLayoutStore: useLayout,
    useFsWatch: () => ({ isWatching: true, lastEvent: lsCtl.lastEvent, files: [], loading: false, error: null, watchId: 'w27', refresh: async () => {}, startWatch: async () => {}, stopWatch: async () => {} }),
    searchService: { search: vi.fn(async () => []), quickSearch: vi.fn(async () => []) },
    gitBridgeService: { status: vi.fn(async () => []), log: vi.fn(async () => []) },
  };
});

import { LeftSidebar as SrcLeftSidebar } from '../components/panels/LeftSidebar';
import { LeftSidebar as AppLeftSidebar } from '../app/components/panels/LeftSidebar';
import { useSidebarStore } from '../app/stores/sidebarStore';
import { useLayoutStore } from '../app/stores/layoutStore';
import { useTaskStore } from '../app/stores/taskStore';

beforeEach(() => {
  stubResizeObserver();
  stubMatchMedia();
  stubIntersectionObserver();
  stubPointerCapture();
  stubElementFromPoint();
  silenceConsole();
  lsCtl.searchCalls = [];
  lsCtl.widthSeen = [];
  lsCtl.store?.setState({ activeSection: 'explorer', width: 260, searchQuery: '', searchResults: [] });
  useSidebarStore.setState({
    activeSection: 'explorer',
    width: 260,
    selectedNodeId: null,
    searchQuery: '',
    searchResults: [],
  });
  useLayoutStore.setState({ sidebarCollapsed: false });
});

afterEach(() => {
  vi.restoreAllMocks();
});

async function settle(ms = 50) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

function tabButton(root: HTMLElement, title: string): HTMLButtonElement | undefined {
  return Array.from(root.querySelectorAll('button')).find(
    (b) => b.getAttribute('title') === title,
  );
}

// ============================================================
// app 副本——真仓三 store 直驱（W25 真仓单厂手法）
// ============================================================
describe('LeftSidebar app 副本真仓深驱（W27）', () => {
  it('explorer 默认树渲染 + 单击选中 + 目录折叠展开 + 文件双击（createPanel 真链 + addRecentFile）+ fs-watch 绿点指示', async () => {
    const { container, unmount } = render(<AppLeftSidebar />);
    await settle(20);
    // 默认树：App.tsx（root-src/src-app 均默认展开）
    expect(document.body.textContent).toContain('App.tsx');
    expect(document.body.textContent).toContain('资源管理器');
    // fs-watch 绿点（tauri simulate 回退 isWatching=true）
    expect(container.querySelector('[title*="实时监听中"]')).toBeTruthy();

    // 单击文件 → selectNode 真链（选中高亮由 isSelected 驱动——断 store）
    const appRow = Array.from(container.querySelectorAll('.group\\/node')).find((n) =>
      (n.textContent ?? '').includes('App.tsx'),
    ) as HTMLElement;
    expect(appRow).toBeTruthy();
    fireEvent.click(appRow);
    await settle(20);
    expect(useSidebarStore.getState().selectedNodeId).toBe('app-tsx');

    // 目录折叠/展开（components 目录默认折叠 → 单击展开 → StatusBar.tsx 现身）
    const compRow = Array.from(container.querySelectorAll('.group\\/node')).find((n) =>
      (n.textContent ?? '').includes('components'),
    ) as HTMLElement;
    fireEvent.click(compRow);
    await settle(20);
    expect(document.body.textContent).toContain('StatusBar.tsx');

    // 文件双击 → createPanel/createTab 双臂（默认布局已含 code-editor → 复用臂）：
    // App.tsx 已在最近文件种子 → addRecentFile 去重置顶（length 不变——dedupe 语义锁）
    const panelsBefore = Object.keys(useLayoutStore.getState().panels).length;
    const hadEditor = Object.values(useLayoutStore.getState().panels).some((p) => p.type === 'code-editor');
    const recentBefore = useSidebarStore.getState().recentFiles.length;
    const tabsBefore = Object.values(useLayoutStore.getState().panels).reduce(
      (acc, p) => acc + (p as { tabs: string[] }).tabs.length, 0,
    );
    fireEvent.doubleClick(appRow);
    await settle(20);
    expect(Object.keys(useLayoutStore.getState().panels).length).toBe(
      hadEditor ? panelsBefore : panelsBefore + 1,
    );
    expect(
      Object.values(useLayoutStore.getState().panels).reduce(
        (acc, p) => acc + (p as { tabs: string[] }).tabs.length, 0,
      ),
    ).toBe(tabsBefore + 1); // tab 恒增（复用或新建面板均收 tab）
    expect(useSidebarStore.getState().recentFiles.length).toBe(recentBefore); // dedupe
    expect(useSidebarStore.getState().recentFiles[0].name).toBe('App.tsx'); // 置顶臂

    // 二次双击非最近文件 → addRecentFile 真增臂
    const routesRow = Array.from(container.querySelectorAll('.group\\/node')).find((n) =>
      (n.textContent ?? '').includes('routes.ts'),
    ) as HTMLElement;
    expect(routesRow).toBeTruthy();
    fireEvent.doubleClick(routesRow);
    await settle(20);
    expect(useSidebarStore.getState().recentFiles.length).toBe(recentBefore + 1);
    expect(useSidebarStore.getState().recentFiles[0].name).toBe('routes.ts');

    // 头部三钮：新建文件/新建文件夹/刷新（真链）
    const mkFile = tabButton(container, '新建文件');
    const mkDir = tabButton(container, '新建文件夹');
    const refresh = tabButton(container, '刷新');
    fireEvent.click(mkFile!);
    await settle(20);
    expect(document.body.textContent).toContain('untitled.tsx');
    fireEvent.click(mkDir!);
    await settle(20);
    expect(document.body.textContent).toContain('new-folder');
    fireEvent.click(refresh!);
    await settle(20);
    unmount();
  }, 15_000);

  it('右键菜单四臂：新建文件/新建文件夹/重命名（prompt 桩）/删除（confirm 双桩）+ 遮罩关闭臂', async () => {
    const promptSpy = vi.spyOn(window, 'prompt').mockReturnValue('renamed-file.tsx');
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const { container, unmount } = render(<AppLeftSidebar />);
    await settle(20);
    const pkgRow = Array.from(container.querySelectorAll('.group\\/node')).find((n) =>
      (n.textContent ?? '').includes('package.json'),
    ) as HTMLElement;
    expect(pkgRow).toBeTruthy();
    fireEvent.contextMenu(pkgRow);
    await settle(20);
    expect(document.body.textContent).toContain('重命名');

    // 重命名臂（prompt 桩真值 → renameFileNode）
    const renameBtn = Array.from(document.body.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('重命名'),
    );
    fireEvent.click(renameBtn!);
    await settle(20);
    expect(promptSpy).toHaveBeenCalled();
    expect(document.body.textContent).toContain('renamed-file.tsx');

    // 删除臂（confirm true → deleteFileNode → 树移除）——重命名已改行名，重查活行
    const renamedRow = Array.from(container.querySelectorAll('.group\\/node')).find((n) =>
      (n.textContent ?? '').includes('renamed-file.tsx'),
    ) as HTMLElement;
    fireEvent.contextMenu(renamedRow);
    await settle(20);
    const delBtn = Array.from(document.body.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('删除'),
    );
    fireEvent.click(delBtn!);
    await settle(20);
    expect(confirmSpy).toHaveBeenCalled();
    expect(document.body.textContent).not.toContain('renamed-file.tsx');

    // 新建文件夹臂（菜单内）——createFileNode 仅匹配 directory 父（文件路径
    // 父级 no-op——W27 语义登记），故锚定 src 目录行
    const liveRow = Array.from(container.querySelectorAll('.group\\/node')).find((n) =>
      (n.textContent ?? '').trim() === 'src',
    ) as HTMLElement;
    fireEvent.contextMenu(liveRow);
    await settle(20);
    const mkDirBtn = Array.from(document.body.querySelectorAll('button')).find(
      (b) => (b.textContent ?? '').includes('新建文件夹'),
    );
    fireEvent.click(mkDirBtn!);
    await settle(20);
    expect(document.body.textContent).toContain('new-folder');
    // 遮罩关闭臂（fixed 遮罩点击 → setContextMenu(null) → 菜单消失）
    const mask = document.querySelector('.fixed.inset-0') as HTMLElement;
    if (mask) {
      fireEvent.click(mask);
      await settle(20);
      expect(document.body.textContent).not.toContain('重命名');
    }
    unmount();
  }, 15_000);

  it('六 Tab 全扫：搜索真链 fuzzySearch + 任务真仓 seed + Git 变更行 + 快速访问（favoriteFiles 派生名——W27 bug 修复锁）+ AI 助手', async () => {
    useTaskStore.setState({
      tasks: [
        { id: 'a1', title: '真仓任务完成态', status: 'done' },
        { id: 'a2', title: '真仓任务待办态', status: 'todo' },
      ],
    });
    const { container, unmount } = render(<AppLeftSidebar />);
    await settle(20);

    // 搜索 Tab：输入 → performSearch 真链 fuzzySearch
    fireEvent.click(tabButton(container, '搜索')!);
    await settle(20);
    const input = container.querySelector('input') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'layout' } });
    await settle(30);
    expect(document.body.textContent).toContain('layoutStore.ts'); // 命中行
    const clearBtn = container.querySelector('input')!.nextElementSibling as HTMLButtonElement;
    if (clearBtn) {
      fireEvent.click(clearBtn!); // 清除钮臂
      await settle(20);
    }
    // 空态文案双臂
    fireEvent.change(input, { target: { value: 'zzz-no-hit-xyz' } });
    await settle(30);
    expect(document.body.textContent).toContain('无匹配结果');
    fireEvent.change(input, { target: { value: '' } });
    await settle(30);
    expect(document.body.textContent).toContain('输入关键词开始搜索');

    // 任务 Tab：done 划线 + CircleCheck / Circle 双图标臂
    fireEvent.click(tabButton(container, '任务')!);
    await settle(20);
    expect(document.body.textContent).toContain('真仓任务完成态');
    expect(document.body.textContent).toContain('真仓任务待办态');
    expect(document.body.textContent).toContain('2 项');

    // Git Tab：顶层过滤语义（W27 登记：filter 不递归——默认顶层无 gitStatus 文件
    // → 工作区干净臂；种子顶层 modified 文件 → M 徽章臂）
    fireEvent.click(tabButton(container, 'Git')!);
    await settle(20);
    expect(document.body.textContent).toContain('版本控制');
    expect(document.body.textContent).toContain('工作区干净'); // 默认干净臂
    useSidebarStore.setState({
      fileTree: [
        {
          id: 'w27-dirty', type: 'file', name: 'dirty.ts', path: '/dirty.ts',
          isExpanded: false, isSelected: false, isIgnored: false, gitStatus: 'modified',
        },
      ],
    });
    await settle(20);
    expect(document.body.textContent).toContain('dirty.ts'); // M 徽章臂

    // 快速访问 Tab：recentFiles 渲染 + favoriteFiles 派生名（W27 bug 修复锁——
    // 修复前 store.favorites 缺件崩溃，快速访问 Tab 必崩）
    fireEvent.click(tabButton(container, '快速访问')!);
    await settle(20);
    expect(document.body.textContent).toContain('App.tsx'); // 最近文件 + 收藏派生名
    expect(document.body.textContent).not.toContain('右键文件可添加收藏'); // 收藏非空

    // AI 助手 Tab
    fireEvent.click(tabButton(container, 'AI')!);
    await settle(20);
    expect(document.body.textContent).toContain('打开 AI 聊天面板获取编程帮助');
    unmount();
  }, 15_000);

  it('拖宽真链（setWidth clamp 180-480）+ sidebarCollapsed 折叠卸载臂', async () => {
    const { container, unmount } = render(<AppLeftSidebar />);
    await settle(20);
    const handle = container.querySelector('.cursor-col-resize') as HTMLElement;
    expect(handle).toBeTruthy();
    fireEvent.mouseDown(handle, { clientX: 260, button: 0 });
    fireEvent.mouseMove(window, { clientX: 360 });
    await settle(20);
    expect(useSidebarStore.getState().width).toBe(360);
    fireEvent.mouseMove(window, { clientX: 600 }); // clamp 480
    await settle(20);
    expect(useSidebarStore.getState().width).toBe(480);
    fireEvent.mouseUp(window, { clientX: 600 });
    await settle(20);
    fireEvent.mouseMove(window, { clientX: 100 }); // 松手后不再跟踪
    await settle(20);
    expect(useSidebarStore.getState().width).toBe(480);

    // 折叠臂：sidebarCollapsed=true → null
    useLayoutStore.setState({ sidebarCollapsed: true });
    const { container: c2 } = render(<AppLeftSidebar />);
    await settle(20);
    expect(c2.firstElementChild).toBeNull();
    useLayoutStore.setState({ sidebarCollapsed: false });
    unmount();
  }, 15_000);
});

// ============================================================
// src 副本——0S 全量首采（union 锚厂真 zustand 仓）
// ============================================================
describe('LeftSidebar src 副本 union 深驱（W27）', () => {
  it('六 Tab 全扫 + explorer 树交互 + 右键菜单（prompt/confirm 桩）+ 搜索受控链 + 快速访问 + 拖宽链', async () => {
    const promptSpy = vi.spyOn(window, 'prompt').mockReturnValue('union-renamed.ts');
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false); // 删除取消臂
    const { container, unmount } = render(<SrcLeftSidebar />);
    await settle(20);
    expect(document.body.textContent).toContain('App.tsx'); // union 仓树渲染
    expect(container.querySelector('[title*="实时监听中"]')).toBeTruthy(); // useFsWatch 受控真值（title-only span）

    // explorer：单击选中 + 目录展开（utils → index.ts）
    const appRow = Array.from(container.querySelectorAll('.group\\/node')).find((n) =>
      (n.textContent ?? '').includes('App.tsx'),
    ) as HTMLElement;
    fireEvent.click(appRow);
    await settle(20);
    expect((lsCtl.store!.getState() as Record<string, unknown>).selectedNodeId).toBe('s-app-tsx');
    const utilsRow = Array.from(container.querySelectorAll('.group\\/node')).find((n) =>
      (n.textContent ?? '').includes('utils'),
    ) as HTMLElement;
    fireEvent.click(utilsRow);
    await settle(20);
    expect(document.body.textContent).toContain('index.ts');

    // 文件双击 → addRecentFile（union 仓 recentFiles 增）
    const recentBefore = ((lsCtl.store!.getState() as Record<string, unknown>).recentFiles as unknown[]).length;
    fireEvent.doubleClick(appRow);
    await settle(20);
    expect(((lsCtl.store!.getState() as Record<string, unknown>).recentFiles as unknown[]).length).toBe(recentBefore + 1);

    // 右键菜单：重命名（prompt 桩）+ 删除取消（confirm false 早退臂）
    fireEvent.contextMenu(appRow);
    await settle(20);
    const renameBtn = Array.from(document.body.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('重命名'),
    );
    fireEvent.click(renameBtn!);
    await settle(20);
    expect(promptSpy).toHaveBeenCalled();
    expect(document.body.textContent).toContain('union-renamed.ts');
    fireEvent.contextMenu(appRow);
    await settle(20);
    const delBtn = Array.from(document.body.querySelectorAll('button')).find(
      (b) => (b.textContent ?? '').includes('删除'),
    );
    fireEvent.click(delBtn!);
    await settle(20);
    expect(confirmSpy).toHaveBeenCalledWith('确定删除 "union-renamed.ts"?');
    // confirm false → 节点仍在
    expect(document.body.textContent).toContain('union-renamed.ts');

    // 搜索 Tab：受控 setSearchQuery 链（结果注入 + 空态双臂）
    fireEvent.click(tabButton(container, '搜索')!);
    await settle(20);
    const input = container.querySelector('input') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'app' } });
    await settle(20);
    expect(lsCtl.searchCalls).toContain('app');
    expect(document.body.textContent).toContain('匹配 app'); // 结果行 preview
    fireEvent.change(input, { target: { value: '' } });
    await settle(20);
    expect(document.body.textContent).toContain('输入关键词开始搜索');

    // 任务 Tab（union taskStore 双态）
    fireEvent.click(tabButton(container, '任务')!);
    await settle(20);
    expect(document.body.textContent).toContain('W27 任务甲');
    expect(document.body.textContent).toContain('2 项');

    // Git Tab（union 仓 gitStatus modified → M 行）
    fireEvent.click(tabButton(container, 'Git')!);
    await settle(20);
    expect(document.body.textContent).toContain('main');

    // 快速访问 Tab（favoriteFiles 派生名——修复锁同源验证）
    fireEvent.click(tabButton(container, '快速访问')!);
    await settle(20);
    expect(document.body.textContent).toContain('App.tsx');
    expect(document.body.textContent).toContain('package.json');

    // AI 助手 Tab
    fireEvent.click(tabButton(container, 'AI')!);
    await settle(20);
    expect(document.body.textContent).toContain('打开 AI 聊天面板获取编程帮助');

    // 拖宽链（union 仓 setWidth → widthSeen 采证）
    fireEvent.click(tabButton(container, '资源管理器')!);
    await settle(20);
    const handle = container.querySelector('.cursor-col-resize') as HTMLElement;
    fireEvent.mouseDown(handle, { clientX: 260, button: 0 });
    fireEvent.mouseMove(window, { clientX: 320 });
    fireEvent.mouseUp(window, { clientX: 320 });
    await settle(20);
    expect(lsCtl.widthSeen).toContain(320);
    unmount();
  }, 15_000);
});
