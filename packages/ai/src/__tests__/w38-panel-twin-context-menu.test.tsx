/**
 * @file w38-panel-twin-context-menu.test.tsx
 * @description 批次③W38 波长目标①——components/panels PanelContextMenu 孪生
 *   副本 17.56S 对称补（app 正身 W37 已采 91.89S，本批同 7 用例结构镜像）：
 *   ①Tab 上下文菜单全项：关闭标签页（pinned disabled 双臂）/关闭其他
 *   （pinned 排除臂）/关闭全部（pinned 排除臂）/固定↔取消固定切换/复制文件
 *   路径（meta.filePath 条件臂+clipboard 桩）；②面板操作全项：向右/向下
 *   分割（direction+type 实参锁）/锁定↔解锁/最大化↔还原/关闭面板；③开关
 *   链：useContextMenu show（preventDefault+stopPropagation+坐标）→hide→
 *   背景遮罩点击关+Escape 键关+菜单内点击不关（stopPropagation 臂）；④右缘
 *   溢出翻位（x+220>innerWidth→左翻）；⑤防御臂：panelId 缺席 null/panel
 *   未知名 null/menu.visible false null/hover disabled 钮背景不变。
 *   手法库复用：W37 app 正身同构镜像（7 用例一一对应）+components 副本
 *   断链 union 锚厂（W33/W34/W35 同键注册——stores/layoutStore 断链并入
 *   真 app/stores/layoutStore）+framer-motion proxy mock（panels-w6 同厂）
 *   +clipboard 桩（W33/W34/W37 同式）+fireEvent mousedown 外点链。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import React from 'react';

import { stubResizeObserver, silenceConsole } from '../../../ui/src/__tests__/helpers';

stubResizeObserver();

/* ── layoutStore 受控直连（活副本 store mock——W37 app 正身同厂） ── */
const storeCtl = vi.hoisted(() => ({
  state: null as unknown as Record<string, unknown>,
}));

/* ── components 副本断链 union 锚厂：stores/layoutStore 并入真 app store ── */
vi.mock('../stores/layoutStore', () => ({
  useLayoutStore: () => storeCtl.state,
}));

/* ── framer-motion proxy mock（panels-w6/W37 同厂） ── */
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

import { PanelContextMenu, useContextMenu } from '../components/panels/PanelContextMenu';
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

function makePanel(over: Partial<PanelState> = {}): PanelState {
  return {
    id: 'p1',
    type: 'terminal',
    title: '终端',
    tabs: ['t1', 't2'],
    activeTabId: 't1',
    isLocked: false,
    isMinimized: false,
    isMaximized: false,
    ...over,
  };
}

function installStore(panels: Record<string, PanelState>, tabs: Record<string, Tab>) {
  storeCtl.state = {
    panels,
    tabs,
    closeTab: vi.fn(),
    pinTab: vi.fn(),
    moveTab: vi.fn(),
    removePanel: vi.fn(),
    splitPanel: vi.fn(),
    lockPanel: vi.fn(),
    maximizePanel: vi.fn(),
  };
  return storeCtl.state as unknown as Record<string, ReturnType<typeof vi.fn>>;
}

function mountMenu(menu: { visible: boolean; x: number; y: number; tabId: string | null; panelId: string | null }) {
  const onClose = vi.fn();
  render(<PanelContextMenu menu={menu} onClose={onClose} />);
  return onClose;
}

beforeEach(() => {
  silenceConsole();
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: vi.fn(async () => {}) }, configurable: true });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('PanelContextMenu 孪生 开关链（W38 对称补）', () => {
  it('useContextMenu show/hide：preventDefault+坐标置位+visible 面渲染+Escape/外点关/内点不关', async () => {
    const tabs = { t1: makeTab('t1') };
    const panels = { p1: makePanel({ tabs: ['t1'] }) };
    installStore(panels, tabs);

    function Harness() {
      const { menu, show, hide } = useContextMenu();
      return (
        <div>
          <div
            onContextMenu={(e) => show(e, 't1', 'p1')}
            style={{ width: 200, height: 200 }}
          />
          <PanelContextMenu menu={menu} onClose={hide} />
        </div>
      );
    }
    render(<Harness />);
    const host = document.querySelector('div[style]') as HTMLElement;
    fireEvent.contextMenu(host);
    // 菜单开：背景遮罩+菜单体+菜单项
    expect(screen.getByText('关闭标签页')).toBeInTheDocument();
    expect(screen.getByText('Ctrl+W')).toBeInTheDocument(); // shortcut 渲染
    // 菜单内点击 → action+关（非 disabled 项）
    fireEvent.click(screen.getByText('关闭标签页'));
    const st = storeCtl.state as unknown as Record<string, ReturnType<typeof vi.fn>>;
    expect(st.closeTab).toHaveBeenCalledWith('t1');
    expect(screen.queryByText('关闭标签页')).not.toBeInTheDocument();
    // 重开 → Escape 关
    fireEvent.contextMenu(host);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByText('关闭标签页')).not.toBeInTheDocument();
    // 重开 → 遮罩外点关（mousedown 于菜单体外）
    fireEvent.contextMenu(host);
    fireEvent.mouseDown(document.body);
    expect(screen.queryByText('关闭标签页')).not.toBeInTheDocument();
  });

  it('防御臂三连：visible false/panelId 缺席/panel 未知名→null（孪生对称）', () => {
    installStore({ p1: makePanel({ tabs: ['t1'] }) }, { t1: makeTab('t1') });
    const { container: c1 } = render(
      <PanelContextMenu menu={{ visible: false, x: 0, y: 0, tabId: 't1', panelId: 'p1' }} onClose={vi.fn()} />,
    );
    expect(c1.innerHTML).toBe('');
    cleanup();
    const { container: c2 } = render(
      <PanelContextMenu menu={{ visible: true, x: 0, y: 0, tabId: 't1', panelId: null }} onClose={vi.fn()} />,
    );
    expect(c2.innerHTML).toBe('');
    cleanup();
    const { container: c3 } = render(
      <PanelContextMenu menu={{ visible: true, x: 0, y: 0, tabId: 't1', panelId: 'ghost' }} onClose={vi.fn()} />,
    );
    expect(c3.innerHTML).toBe('');
  });
});

describe('PanelContextMenu 孪生 Tab 菜单全项（W38 对称补）', () => {
  it('pinned 关闭 disabled+关闭其他/全部排除 pinned+固定切换+复制路径', () => {
    const st = installStore(
      { p1: makePanel({ tabs: ['t1', 't2', 't3'] }) },
      {
        t1: makeTab('t1', { isPinned: true, meta: { filePath: '/repo/src/a.ts' } }),
        t2: makeTab('t2'),
        t3: makeTab('t3'),
      },
    );
    mountMenu({ visible: true, x: 10, y: 10, tabId: 't1', panelId: 'p1' });
    // pinned：关闭标签页 disabled → 点击 no-op（disabled 臂）
    fireEvent.click(screen.getByText('关闭标签页'));
    expect(st.closeTab).not.toHaveBeenCalled();
    // 关闭其他/关闭全部：pinned t1 排除臂 → 仅 t2/t3
    fireEvent.click(screen.getByText('关闭其他标签页'));
    expect(st.closeTab).toHaveBeenCalledWith('t2');
    expect(st.closeTab).toHaveBeenCalledWith('t3');
    expect(st.closeTab).not.toHaveBeenCalledWith('t1');
    // 固定标签页（pinned 态→取消固定）
    fireEvent.click(screen.getByText('取消固定'));
    expect(st.pinTab).toHaveBeenCalledWith('t1', false);
    // 复制文件路径（meta.filePath 条件臂）
    fireEvent.click(screen.getByText('复制文件路径'));
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('/repo/src/a.ts');
  });

  it('非 pinned 固定臂+单 Tab 关闭其他 disabled+无 filePath 条件臂', () => {
    const st = installStore(
      { p1: makePanel({ tabs: ['t1'] }) },
      { t1: makeTab('t1') }, // 无 meta.filePath
    );
    mountMenu({ visible: true, x: 10, y: 10, tabId: 't1', panelId: 'p1' });
    // 非 pinned → 「固定标签页」（label true 臂）
    fireEvent.click(screen.getByText('固定标签页'));
    expect(st.pinTab).toHaveBeenCalledWith('t1', true);
    // 单 Tab → 关闭其他 disabled
    const closeOthers = screen.getByText('关闭其他标签页').closest('button') as HTMLButtonElement;
    expect(closeOthers.disabled).toBe(true);
    // 无 filePath → 无复制项（条件渲染 false 臂）
    expect(screen.queryByText('复制文件路径')).not.toBeInTheDocument();
  });
});

describe('PanelContextMenu 孪生 面板操作全项+溢出翻位（W38 对称补）', () => {
  it('分割双向实参锁+锁定/解锁+最大化/还原+关闭面板', () => {
    const st = installStore(
      { p1: makePanel() },
      { t1: makeTab('t1'), t2: makeTab('t2') },
    );
    mountMenu({ visible: true, x: 10, y: 10, tabId: null, panelId: 'p1' }); // 面板级菜单（无 tabId）
    fireEvent.click(screen.getByText('向右分割'));
    expect(st.splitPanel).toHaveBeenCalledWith('p1', 'horizontal', 'terminal');
    fireEvent.click(screen.getByText('向下分割'));
    expect(st.splitPanel).toHaveBeenCalledWith('p1', 'vertical', 'terminal');
    fireEvent.click(screen.getByText('锁定面板'));
    expect(st.lockPanel).toHaveBeenCalledWith('p1', true);
    fireEvent.click(screen.getByText('最大化面板'));
    expect(st.maximizePanel).toHaveBeenCalledWith('p1', true);
    fireEvent.click(screen.getByText('关闭面板'));
    expect(st.removePanel).toHaveBeenCalledWith('p1');
  });

  it('关闭全部排除 pinned+菜单内 mousedown 不关+hover 三态', () => {
    const st = installStore(
      { p1: makePanel({ tabs: ['t1', 't2', 't3'] }) },
      {
        t1: makeTab('t1', { isPinned: true }),
        t2: makeTab('t2'),
        t3: makeTab('t3'),
      },
    );
    mountMenu({ visible: true, x: 10, y: 10, tabId: 't1', panelId: 'p1' });
    // 关闭全部：pinned t1 排除臂 → 仅 t2/t3
    fireEvent.click(screen.getByText('关闭全部标签页'));
    expect(st.closeTab).toHaveBeenCalledWith('t2');
    expect(st.closeTab).toHaveBeenCalledWith('t3');
    expect(st.closeTab).not.toHaveBeenCalledWith('t1');
    // 菜单内 mousedown：contains(target) true 臂 → 不关
    cleanup();
    mountMenu({ visible: true, x: 10, y: 10, tabId: 't1', panelId: 'p1' });
    const insideItem = screen.getByText('向右分割').closest('button')!;
    fireEvent.mouseDown(insideItem);
    expect(screen.getByText('向右分割')).toBeInTheDocument(); // 菜单仍在
    // hover 三态：普通项显浅底/danger 项显红底/移出复原
    fireEvent.mouseEnter(screen.getByText('向右分割').closest('button')!);
    expect((screen.getByText('向右分割').closest('button') as HTMLElement).style.background).toBe('rgba(255, 255, 255, 0.04)');
    fireEvent.mouseLeave(screen.getByText('向右分割').closest('button')!);
    expect((screen.getByText('向右分割').closest('button') as HTMLElement).style.background).toBe('transparent');
    fireEvent.mouseEnter(screen.getByText('关闭面板').closest('button')!); // danger → 红底臂
    expect((screen.getByText('关闭面板').closest('button') as HTMLElement).style.background).toBe('rgba(255, 107, 107, 0.08)');
    // disabled 项 hover：跳过背景（disabled false 臂对称）
    fireEvent.mouseEnter(screen.getByText('关闭标签页').closest('button')!);
    expect((screen.getByText('关闭标签页').closest('button') as HTMLElement).style.background).toBe('');
  });

  it('已锁/已最大化态标签翻转臂+右缘溢出左翻位', () => {
    const st = installStore(
      { p1: makePanel({ isLocked: true, isMaximized: true }) },
      { t1: makeTab('t1'), t2: makeTab('t2') },
    );
    // 右缘挂点：x+220>1024（jsdom innerWidth）→ 左翻 220
    const onClose = mountMenu({ visible: true, x: 900, y: 10, tabId: 't1', panelId: 'p1' });
    expect(screen.getByText('解锁面板')).toBeInTheDocument(); // isLocked→解锁 label
    expect(screen.getByText('还原面板')).toBeInTheDocument(); // isMaximized→还原 label
    fireEvent.click(screen.getByText('解锁面板'));
    expect(st.lockPanel).toHaveBeenCalledWith('p1', false);
    fireEvent.click(screen.getByText('还原面板'));
    expect(st.maximizePanel).toHaveBeenCalledWith('p1', false);
    const menuEl = document.querySelector('.z-\\[901\\]') as HTMLElement;
    expect(menuEl.style.left).toBe('680px'); // 900-220 翻位
    // 菜单项点击即 action+关闭（组件语义）
    expect(onClose).toHaveBeenCalled();
  });
});
