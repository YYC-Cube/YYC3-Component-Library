// ============================================================
// YYC³ · @yyc3/ai 批次③ W25 · DropZoneIndicator 克隆双副本深采
// （W24 输入清单任务③：dropZone 快照预览/SnapLines 余臂——
//   components 副本 22.22S/3.23B（W22 只走了 collect false 短路面）→
//   本波 useDrop spec 白盒捕获全臂：五区 hover 检测 + drop 分派链
//   （无 offset 早退/center 同面板 no-op/center 异面板 moveTab/
//    四向 splitPanel before/after + setTimeout(30) 新面板 moveTab/
//    panel 缺失守卫）+ mouseLeave 清除 + active 高亮双色）
// 手法（全量复用）：W22 react-dnd 四钩可变供面升级（spec 捕获直驱
//   hover/drop）+ W21 真仓单厂（app 副本 real layoutStore
//   setState 布景——mkPanel/mkTab/setLeafState 同款）+
//   jsdom getBoundingClientRect 全零实证 → 实例级 rect mock
//   （100×100 锚定 detectZone relX/relY 五区可达）+
//   fake timers 30ms 延迟臂（components 副本）。
// 布景差分：components 副本 '../../stores/layoutStore' 为 ghost 断链
//   （src/stores/ 目录不存在）→ STUB_ID 单键 mock 受控供面；
//   app 副本 '../../stores/layoutStore' 落 app/stores 真仓 →
//   真实 splitPanel/moveTab 链状态断言（W22 先例）。
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, act, fireEvent } from '@testing-library/react';
import React from 'react';

import { useLayoutStore, type LayoutNode, type PanelType } from '../../app/stores/layoutStore';

/* ── react-dnd useDrop spec 白盒捕获 + collect 可变供面 ── */
const dropCtl = vi.hoisted(() => ({
  spec: null as null | {
    accept?: string;
    hover?: (item: unknown, monitor: { getClientOffset: () => { x: number; y: number } | null }) => void;
    drop?: (
      item: { tabId: string; panelId: string },
      monitor: { getClientOffset: () => { x: number; y: number } | null },
    ) => unknown;
  },
  collect: { isOver: false, canDrop: false },
}));

/* ── components 副本 ghost store（src/stores/layoutStore 断链 → STUB_ID）受控供面 ── */
const ghostStore = vi.hoisted(() => {
  const state: {
    panels: Record<string, unknown>;
    splitCalls: unknown[][];
    moveCalls: unknown[][];
  } = { panels: {}, splitCalls: [], moveCalls: [] };
  return state;
});

/* ── STUB_ID 单键 union 锚厂（W22 实证先例复用）：react-dnd 未在
   packages/ai 声明（pnpm 隔离不可解析）+ '../../stores/layoutStore'
   ghost 断链——双 specifier 同塌缩一厂，具名导出并集供给。
   逐 id 分厂必互相覆盖（本波 me-search 片实证第三复现）。─── */
vi.mock('../../stores/layoutStore', () => ({
  /* ghost store 面（components 副本消费） */
  useLayoutStore: Object.assign(
    () => ({
      panels: ghostStore.panels,
      splitPanel: (...a: unknown[]) => {
        ghostStore.splitCalls.push(a);
      },
      moveTab: (...a: unknown[]) => {
        ghostStore.moveCalls.push(a);
      },
    }),
    {
      getState: () => ({
        panels: ghostStore.panels,
        splitPanel: vi.fn(),
        moveTab: vi.fn(),
      }),
    },
  ),
  /* react-dnd 面（useDrop spec 捕获直驱 hover/drop 白盒） */
  DndProvider: ({ children }: { children?: React.ReactNode }) => children as React.ReactElement,
  useDrag: () => [{ isDragging: false }, vi.fn()] as const,
  useDragLayer: () => ({}),
  useDrop: (spec: NonNullable<typeof dropCtl.spec>) => {
    dropCtl.spec = spec;
    return [dropCtl.collect, vi.fn()] as const;
  },
  HTML5Backend: () => 'html5-backend-stub',
}));

import { DropZoneIndicator as DZDup } from '../panels/DropZoneIndicator';
import { DropZoneIndicator as DZLive } from '../../app/components/panels/DropZoneIndicator';

/* ── 布局驱动工具（W22 同款——app 副本真仓布景）─── */
const mkPanel = (id: string, type: PanelType, tabId: string, title: string) => ({
  [id]: {
    id, type, title, tabs: [tabId], activeTabId: tabId,
    isLocked: false, isMinimized: false, isMaximized: false,
  },
});
const mkTab = (id: string, panelId: string, title: string, type: PanelType) => ({
  [id]: { id, panelId, title, type, isPinned: false, isModified: false, isUnsaved: false, hasError: false },
});

beforeEach(() => {
  dropCtl.spec = null;
  dropCtl.collect = { isOver: false, canDrop: false };
  ghostStore.panels = { p1: { id: 'p1', type: 'welcome' } };
  ghostStore.splitCalls = [];
  ghostStore.moveCalls = [];
  vi.clearAllMocks();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/* rect 实例级 mock：jsdom getBoundingClientRect 全零 → detectZone 除零
   relX=Infinity 恒落 right 区——100×100 锚定五区可达 */
function mockRect(root: HTMLElement) {
  root.getBoundingClientRect = () =>
    ({
      left: 0, top: 0, width: 100, height: 100, right: 100, bottom: 100, x: 0, y: 0,
      toJSON: () => ({}),
    } as DOMRect);
}

type Offset = { x: number; y: number } | null;
const OFF: Record<string, Offset> = {
  left: { x: 5, y: 50 },
  right: { x: 95, y: 50 },
  top: { x: 50, y: 5 },
  bottom: { x: 50, y: 95 },
  center: { x: 50, y: 50 },
  none: null,
};

async function mountDZ(
  Comp: React.ComponentType<{ panelId: string; children?: React.ReactNode }>,
  panelId = 'p1',
) {
  let utils!: ReturnType<typeof render>;
  await act(async () => {
    utils = render(<Comp panelId={panelId}><div>W25 内容体</div></Comp>);
  });
  const root = utils.container.firstElementChild as HTMLElement;
  mockRect(root);
  expect(dropCtl.spec).toBeTruthy();
  return { ...utils, root, spec: dropCtl.spec! };
}

function hover(spec: NonNullable<typeof dropCtl.spec>, zone: keyof typeof OFF) {
  act(() => {
    spec.hover?.({}, { getClientOffset: () => OFF[zone] });
  });
}

function drop(spec: NonNullable<typeof dropCtl.spec>, item: { tabId: string; panelId: string }, zone: keyof typeof OFF) {
  act(() => {
    spec.drop?.(item, { getClientOffset: () => OFF[zone] });
  });
}

describe('DropZoneIndicator·components 副本（ghost store 受控供面）——W25 余臂深采', () => {
  it('渲染冒烟：children 透传 + isOver false 无遮罩', async () => {
    const { container } = await mountDZ(DZDup);
    expect(container.textContent).toContain('W25 内容体');
    expect(container.textContent).not.toContain('合并');
  });

  it('hover 五区检测：active 高亮渲染（四向绿/合并青）', async () => {
    const { container, rerender } = await mountDZ(DZDup);
    dropCtl.collect = { isOver: true, canDrop: true };
    rerender(<DZDup panelId="p1"><div>W25 内容体</div></DZDup>);
    hover(dropCtl.spec!, 'left');
    let html = container.innerHTML;
    expect(html).toContain('rgba(0, 255, 135, 0.08)'); // 非 merge active 绿
    hover(dropCtl.spec!, 'center');
    html = container.innerHTML;
    expect(html).toContain('rgba(96, 239, 255, 0.08)'); // merge active 青
  });

  it('drop 无 offset 早退：splitPanel/moveTab 零调用', async () => {
    const { spec } = await mountDZ(DZDup);
    drop(spec, { tabId: 't1', panelId: 'p2' }, 'none');
    expect(ghostStore.splitCalls).toHaveLength(0);
    expect(ghostStore.moveCalls).toHaveLength(0);
  });

  it('drop center 同面板 no-op：零调用', async () => {
    const { spec } = await mountDZ(DZDup);
    drop(spec, { tabId: 't1', panelId: 'p1' }, 'center');
    expect(ghostStore.splitCalls).toHaveLength(0);
    expect(ghostStore.moveCalls).toHaveLength(0);
  });

  it('drop center 异面板 → merge moveTab(tabId, panelId)', async () => {
    const { spec } = await mountDZ(DZDup);
    // item.panelId = 拖拽源面板（≠ 本面板）——同面板 center 由 no-op 守卫拦截
    drop(spec, { tabId: 't2', panelId: 'p2' }, 'center');
    expect(ghostStore.moveCalls).toEqual([['t2', 'p1']]);
    expect(ghostStore.splitCalls).toHaveLength(0);
  });

  it('drop left → splitPanel(horizontal, before) + 30ms 新面板 moveTab', async () => {
    vi.useFakeTimers();
    const { spec } = await mountDZ(DZDup);
    drop(spec, { tabId: 't1', panelId: 'p1' }, 'left');
    expect(ghostStore.splitCalls).toEqual([['p1', 'horizontal', 'welcome', 'before']]);
    // setTimeout(30) 臂：getState().panels 找新增面板 id → moveTab
    ghostStore.panels = { p1: { id: 'p1' }, 'p-new': { id: 'p-new' } };
    act(() => {
      vi.advanceTimersByTime(35);
    });
    expect(ghostStore.moveCalls).toEqual([['t1', 'p-new']]);
  });

  it('drop top/bottom → splitPanel(vertical) before/after 分型', async () => {
    vi.useFakeTimers();
    const { spec } = await mountDZ(DZDup);
    drop(spec, { tabId: 't1', panelId: 'p1' }, 'top');
    expect(ghostStore.splitCalls[0]).toEqual(['p1', 'vertical', 'welcome', 'before']);
    drop(spec, { tabId: 't1', panelId: 'p1' }, 'bottom');
    expect(ghostStore.splitCalls[1]).toEqual(['p1', 'vertical', 'welcome', 'after']);
    // right → horizontal after（第四向）
    drop(spec, { tabId: 't1', panelId: 'p1' }, 'right');
    expect(ghostStore.splitCalls[2]).toEqual(['p1', 'horizontal', 'welcome', 'after']);
  });

  it('drop panel 缺失守卫：panels[panelId] undefined → splitPanel 不调', async () => {
    vi.useFakeTimers();
    ghostStore.panels = {};
    const { spec } = await mountDZ(DZDup);
    drop(spec, { tabId: 't1', panelId: 'p1' }, 'left');
    expect(ghostStore.splitCalls).toHaveLength(0);
  });

  it('drop 后 activeZone 清除：新面板未现 → 30ms 后 moveTab 零调用（prevPanelKeys 全等守卫）', async () => {
    vi.useFakeTimers();
    const { spec } = await mountDZ(DZDup);
    drop(spec, { tabId: 't1', panelId: 'p1' }, 'left');
    // panels 不更新（无新增面板）→ 30ms 后 find 不中 → moveTab 不调
    act(() => {
      vi.advanceTimersByTime(35);
    });
    expect(ghostStore.moveCalls).toHaveLength(0);
  });

  it('mouseLeave 双臂：isOver true 守卫保留 activeZone；isOver false → 清除（再入无高亮）', async () => {
    const utils = await mountDZ(DZDup);
    const { container, root, spec, rerender } = utils;
    // 臂一：isOver true → handleMouseLeave 守卫（!isOver false）不动作
    dropCtl.collect = { isOver: true, canDrop: true };
    rerender(<DZDup panelId="p1"><div>W25 内容体</div></DZDup>);
    hover(spec, 'center');
    expect(container.innerHTML).toContain('rgba(96, 239, 255, 0.08)');
    fireEvent.mouseLeave(root);
    // isOver true 时 mouseLeave 后 activeZone 保留（遮罩仍在）
    expect(container.innerHTML).toContain('rgba(96, 239, 255, 0.08)');
    // 臂二：isOver 供面回落 + 重渲染 → mouseLeave 清 activeZone →
    // 再恢复 collect 重渲染：遮罩回现但无 active 高亮（证明已清）
    dropCtl.collect = { isOver: false, canDrop: true };
    rerender(<DZDup panelId="p1"><div>W25 内容体</div></DZDup>);
    fireEvent.mouseLeave(root);
    dropCtl.collect = { isOver: true, canDrop: true };
    rerender(<DZDup panelId="p1"><div>W25 内容体</div></DZDup>);
    // activeZone 已被 mouseLeave 清除 → 无 active 高亮（仅未激活区渲染）
    expect(container.innerHTML).not.toContain('rgba(96, 239, 255, 0.08)');
    expect(container.innerHTML).not.toContain('rgba(0, 255, 135, 0.08)');
    // 遮罩本体仍在（五区标签）
    expect(container.textContent).toContain('合并');
  });
});

describe('DropZoneIndicator·app 副本（real layoutStore 真链）——W25 余臂深采', () => {
  it('drop center 异面板 → 真实 moveTab：tab 迁入目标面板', async () => {
    act(() => {
      useLayoutStore.setState({
        panels: { ...mkPanel('p1', 'welcome', 't1', '欢迎'), ...mkPanel('p2', 'code-editor', 't2', '编辑器') },
        tabs: { ...mkTab('t1', 'p1', '欢迎', 'welcome'), ...mkTab('t2', 'p2', '编辑器', 'code-editor') },
        layoutTree: { kind: 'leaf', panelId: 'p1' } as LayoutNode,
        activePanelId: 'p1',
      });
    });
    const { spec } = await mountDZ(DZLive);
    drop(spec, { tabId: 't2', panelId: 'p2' }, 'center');
    const st = useLayoutStore.getState();
    expect(st.tabs['t2'].panelId).toBe('p1');
    expect(st.panels['p1'].tabs).toContain('t2');
  });

  it('drop left → 真实 splitPanel + 30ms moveTab：layoutTree 分裂 + tab 迁入新面板', async () => {
    vi.useFakeTimers();
    act(() => {
      useLayoutStore.setState({
        panels: mkPanel('p1', 'welcome', 't1', '欢迎'),
        tabs: mkTab('t1', 'p1', '欢迎', 'welcome'),
        layoutTree: { kind: 'leaf', panelId: 'p1' } as LayoutNode,
        activePanelId: 'p1',
      });
    });
    const { spec } = await mountDZ(DZLive);
    drop(spec, { tabId: 't1', panelId: 'p1' }, 'left');
    let st = useLayoutStore.getState();
    expect(st.layoutTree?.kind).toBe('split');
    const newPanelId = Object.keys(st.panels).find((id) => id !== 'p1');
    expect(newPanelId).toBeTruthy();
    // 30ms 延迟臂：t1 迁入新面板
    act(() => {
      vi.advanceTimersByTime(35);
    });
    st = useLayoutStore.getState();
    expect(st.tabs['t1'].panelId).toBe(newPanelId);
  });

  it('drop panel 缺失（ghost panelId）→ 真链守卫零状态变更', async () => {
    vi.useFakeTimers();
    act(() => {
      useLayoutStore.setState({
        panels: mkPanel('p1', 'welcome', 't1', '欢迎'),
        tabs: mkTab('t1', 'p1', '欢迎', 'welcome'),
        layoutTree: { kind: 'leaf', panelId: 'p1' } as LayoutNode,
        activePanelId: 'p1',
      });
    });
    // 组件自身 panelId = ghost：panels[panelId] undefined → splitPanel 守卫
    const { spec } = await mountDZ(DZLive, 'p-ghost');
    const before = JSON.stringify(useLayoutStore.getState().panels);
    drop(spec, { tabId: 't1', panelId: 'p1' }, 'left');
    expect(JSON.stringify(useLayoutStore.getState().panels)).toBe(before);
  });

  it('渲染冒烟：children 透传（真仓布景）', async () => {
    act(() => {
      useLayoutStore.setState({
        panels: mkPanel('p1', 'welcome', 't1', '欢迎'),
        tabs: mkTab('t1', 'p1', '欢迎', 'welcome'),
        layoutTree: { kind: 'leaf', panelId: 'p1' } as LayoutNode,
        activePanelId: 'p1',
      });
    });
    const { container } = await mountDZ(DZLive);
    expect(container.textContent).toContain('W25 内容体');
  });
});
