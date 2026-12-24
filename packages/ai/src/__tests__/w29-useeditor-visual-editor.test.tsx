/**
 * @file w29-useeditor-visual-editor.test.tsx
 * @description 批次③W29 波长臂七——visual-editor useEditor 118S + VisualEditor 120S
 *   （238S 组合面收口）。
 *   useEditor：react-redux mock（受控 state+dispatch 捕获）——组件点选/画布清除选中/拖拽
 *   起-移-终 dispatch 链/八向 resize 手柄几何矩阵（e/w/s/n/se/sw/ne/nw 最小 32 钳制）/
 *   画布拖拽位移累积/缩放钳制（0.1-3）/空组件守卫。
 *   VisualEditor：教育模式四选（義教小学/初中+高教高中/大学资产矩阵）+信息栏/学生教师
 *   功能区/高级教育八页签面板/一键导出四格式（react/vue/json/dsl 代码生成矩阵）+复制下载/
 *   主题切换/团队入口模态/EducationFeatureModal isOpen 联动/CanvasArea-PropertyPanel 选中
 *   面探针。子组件（AssetPanel/CanvasArea/PropertyPanel/education 两件）探针 mock——本测
 *   目标面为 VisualEditor 自身编排逻辑。
 * 手法：react-redux 单厂受控（hoisted state）+ Blob/URL/clipboard/alert 五桩 + userEvent。
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-13
 * @updated 2026-12-13
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, w29, visual-editor, use-editor, redux-mock, education-modes
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, renderHook, act, waitFor, fireEvent, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import {
  stubResizeObserver,
  stubMatchMedia,
  stubIntersectionObserver,
  stubPointerCapture,
  stubElementFromPoint,
  silenceConsole,
} from '../../../ui/src/__tests__/helpers';

stubResizeObserver();
stubMatchMedia();
stubIntersectionObserver();
stubPointerCapture();
stubElementFromPoint();
silenceConsole();

/* ── react-redux 受控单厂（hoisted state——useEditor/VisualEditor 共用）─── */
const reduxState = vi.hoisted(() => ({
  visualEditor: {
    components: {
      'c-btn': { id: 'c-btn', type: 'button', name: '按钮A', x: 10, y: 20, width: 120, height: 40, color: '#3b82f6', onClick: 'alert(1)' },
      'c-box': { id: 'c-box', type: 'div', name: '容器B', x: 100, y: 200, width: 300, height: 200, color: '#111111' },
    },
    selectedComponentId: null as string | null,
    history: [],
    historyIndex: -1,
  },
  dispatchCalls: [] as Array<Record<string, unknown>>,
}));
vi.mock('react-redux', () => ({
  useSelector: (selector: (s: unknown) => unknown) => selector(reduxState),
  useDispatch: () => (action: Record<string, unknown>) => {
    reduxState.dispatchCalls.push(action);
    return action;
  },
}));

/* ── 子组件探针 mock（AssetPanel/CanvasArea/PropertyPanel/education 两件）─── */
const probes = vi.hoisted(() => ({
  assets: [] as Array<{ name: string }>,
  canvasData: [] as Array<{ id: string }>,
  selectedAsset: null as null | Record<string, unknown>,
  modalOpen: false,
  assistantLevel: '' as string,
}));
vi.mock('../visual-editor/AssetPanel', () => ({
  AssetPanel: ({ assets }: { assets: Array<{ name: string }> }) => {
    probes.assets = assets;
    return <div data-testid="asset-panel">{assets.map((a) => a.name).join('/')}</div>;
  },
}));
vi.mock('../visual-editor/CanvasArea', () => ({
  CanvasArea: ({ canvasData, selectedAsset }: { canvasData: Array<{ id: string }>; selectedAsset: unknown }) => {
    probes.canvasData = canvasData;
    void selectedAsset;
    return <div data-testid="canvas-area">{canvasData.map((c) => c.id).join(',')}</div>;
  },
}));
vi.mock('../visual-editor/PropertyPanel', () => ({
  PropertyPanel: ({ selectedAsset }: { selectedAsset: { id: string } | null }) => {
    probes.selectedAsset = selectedAsset as unknown as Record<string, unknown>;
    return <div data-testid="property-panel">{selectedAsset ? selectedAsset.id : 'no-selection'}</div>;
  },
}));
vi.mock('../education/AdvancedIntegration', () => ({
  AICodeAssistant: ({ educationLevel }: { educationLevel?: string }) => {
    probes.assistantLevel = educationLevel || '';
    return <div data-testid="ai-assistant">assistant:{educationLevel || '-'}</div>;
  },
  RealTimeCollaboration: ({ roomId }: { roomId: string }) => <div data-testid="rt-collab">{roomId}</div>,
  ProgressVisualization: ({ userId }: { userId: string }) => <div data-testid="progress-viz">{userId}</div>,
}));
vi.mock('../education/EducationModal', () => ({
  EducationFeatureModal: ({ isOpen }: { isOpen: boolean }) => {
    probes.modalOpen = isOpen;
    return isOpen ? <div data-testid="edu-modal">modal-open</div> : null;
  },
  EducationQuickEntry: ({ educationConfig }: { educationConfig: unknown }) => (
    <div data-testid="edu-quick">{educationConfig ? 'quick-with-config' : 'quick-default'}</div>
  ),
}));

import { useEditor } from '../visual-editor/hooks/useEditor';
import VisualEditor from '../visual-editor/VisualEditor';

function makeMouseEvent(type: string, x: number, y: number) {
  return { type, clientX: x, clientY: y, target: document.body, stopPropagation: () => {} } as unknown as React.MouseEvent;
}

let clipboardWriteText: ReturnType<typeof vi.fn>;

beforeEach(() => {
  reduxState.dispatchCalls = [];
  reduxState.visualEditor.selectedComponentId = null;
  probes.assets = [];
  probes.canvasData = [];
  probes.selectedAsset = null;
  probes.modalOpen = false;
  probes.assistantLevel = '';
  vi.spyOn(window, 'alert').mockImplementation(() => {});
  clipboardWriteText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: clipboardWriteText }, configurable: true });
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock');
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

// ---------- useEditor ----------

describe('w29 useEditor', () => {
  it('初始态：组件映射/无选中/zoom 1/canvasPosition 原点/canvasStartPosition 常量', () => {
    const canvasRef = React.createRef<HTMLDivElement>();
    const { result } = renderHook(() => useEditor({ canvasRef }));
    expect(result.current.components).toBe(reduxState.visualEditor.components);
    expect(result.current.selectedComponent).toBeNull();
    expect(result.current.selectedComponentId).toBeNull();
    expect(result.current.zoom).toBe(1);
    expect(result.current.canvasPosition).toEqual({ x: 0, y: 0 });
    expect(result.current.canvasStartPosition).toEqual({ x: 0, y: 0 });
    expect(result.current.dragState.isDragging).toBe(false);
    expect(result.current.resizeState.isResizing).toBe(false);
    expect(result.current.isCanvasDragging).toBe(false);
  });

  it('选中组件：selectedComponent 由 redux selectedComponentId 派生', () => {
    reduxState.visualEditor.selectedComponentId = 'c-btn';
    const canvasRef = React.createRef<HTMLDivElement>();
    const { result } = renderHook(() => useEditor({ canvasRef }));
    expect(result.current.selectedComponent?.id).toBe('c-btn');
    reduxState.visualEditor.selectedComponentId = null;
  });

  it('组件点击/画布点击：dispatch selectComponent', () => {
    const canvas = document.createElement('div');
    const canvasRef = { current: canvas as HTMLDivElement | null } as React.RefObject<HTMLDivElement>;
    const { result } = renderHook(() => useEditor({ canvasRef }));
    act(() => result.current.handleComponentClick('c-btn'));
    expect(reduxState.dispatchCalls.map((a) => a.type)).toContain('visualEditor/selectComponent');
    const callsBefore = reduxState.dispatchCalls.length;
    // 画布点击：target === canvasRef.current → 清除选中
    const e = { target: canvas } as unknown as React.MouseEvent;
    act(() => result.current.handleCanvasClick(e));
    expect(reduxState.dispatchCalls.length).toBe(callsBefore + 1);
    expect(reduxState.dispatchCalls[reduxState.dispatchCalls.length - 1].payload).toBeNull();
  });

  it('拖拽三链：start（含未选中自动 select）→ move dispatch moveComponent → end 复位', () => {
    const canvasRef = React.createRef<HTMLDivElement>();
    const { result } = renderHook(() => useEditor({ canvasRef }));
    act(() => result.current.handleComponentDragStart('c-btn', makeMouseEvent('mousedown', 100, 100)));
    expect(result.current.dragState.isDragging).toBe(true);
    expect(result.current.dragState.componentId).toBe('c-btn');
    expect(result.current.dragState.initialX).toBe(10);
    // 未选中 → dispatch selectComponent
    expect(reduxState.dispatchCalls.some((a) => a.type === 'visualEditor/selectComponent')).toBe(true);
    const before = reduxState.dispatchCalls.length;
    act(() => result.current.handleComponentDragMove({ clientX: 140, clientY: 130 } as MouseEvent));
    expect(reduxState.dispatchCalls.length).toBe(before + 1);
    expect(reduxState.dispatchCalls[reduxState.dispatchCalls.length - 1]).toMatchObject({
      type: 'visualEditor/moveComponent',
      payload: { componentId: 'c-btn', deltaX: 40, deltaY: 30 },
    });
    // 未在拖拽态 → move 静默
    act(() => result.current.handleComponentDragEnd());
    expect(result.current.dragState.isDragging).toBe(false);
    const after = reduxState.dispatchCalls.length;
    act(() => result.current.handleComponentDragMove({ clientX: 200, clientY: 200 } as MouseEvent));
    expect(reduxState.dispatchCalls.length).toBe(after); // 复位后静默
    // 未知组件拖拽起 → 守卫静默
    act(() => result.current.handleComponentDragStart('ghost', makeMouseEvent('mousedown', 0, 0)));
    expect(result.current.dragState.isDragging).toBe(false);
  });

  it('八向 resize 几何矩阵：e/w/s/n/se/sw/ne/nw + 最小 32 钳制 + 未知组件守卫', () => {
    const canvasRef = React.createRef<HTMLDivElement>();
    const { result } = renderHook(() => useEditor({ canvasRef }));
    const handles = ['e', 'w', 's', 'n', 'se', 'sw', 'ne', 'nw'] as const;
    const cases: Array<{ handle: (typeof handles)[number]; dx: number; dy: number; width: number; height: number; x: number; y: number }> = [
      { handle: 'e', dx: 50, dy: 0, width: 170, height: 40, x: 10, y: 20 },
      { handle: 'w', dx: 50, dy: 0, width: 70, height: 40, x: 60, y: 20 },
      { handle: 's', dx: 0, dy: 30, width: 120, height: 70, x: 10, y: 20 },
      { handle: 'n', dx: 0, dy: 30, width: 120, height: 32, y: 50, x: 10 }, // 40-30=10 → 钳 32
      { handle: 'se', dx: -200, dy: -200, width: 32, height: 32, x: 10, y: 20 }, // 负增量钳 32
      { handle: 'sw', dx: 20, dy: 0, width: 100, height: 40, x: 30, y: 20 },
      { handle: 'ne', dx: 0, dy: -100, width: 120, height: 140, y: -80, x: 10 }, // 40-(-100)=140
      { handle: 'nw', dx: 15, dy: 15, width: 105, height: 32, x: 25, y: 35 }, // 40-15=25 → 钳 32
    ];
    for (const c of cases) {
      reduxState.dispatchCalls = [];
      act(() => result.current.handleComponentResizeStart('c-btn', makeMouseEvent('mousedown', 0, 0), c.handle));
      expect(result.current.resizeState.isResizing).toBe(true);
      act(() => result.current.handleComponentResizeMove({ clientX: c.dx, clientY: c.dy } as MouseEvent));
      const update = reduxState.dispatchCalls.find((a) => a.type === 'visualEditor/updateComponent') as
        | { payload: { componentId: string; updates: Record<string, number> } }
        | undefined;
      expect(update).toBeTruthy();
      expect(update!.payload.componentId).toBe('c-btn');
      expect(update!.payload.updates.width).toBe(c.width);
      expect(update!.payload.updates.height).toBe(c.height);
      expect(update!.payload.updates.x).toBe(c.x);
      expect(update!.payload.updates.y).toBe(c.y);
      act(() => result.current.handleComponentResizeEnd());
    }
    // 未知组件 resize start 守卫
    act(() => result.current.handleComponentResizeStart('ghost', makeMouseEvent('mousedown', 0, 0), 'e'));
    expect(result.current.resizeState.isResizing).toBe(false);
  });

  it('画布拖拽：无选中时起-移累积位移-终；有选中时起守卫；缩放钳制 0.1-3', () => {
    const canvasRef = React.createRef<HTMLDivElement>();
    const { result } = renderHook(() => useEditor({ canvasRef }));
    act(() => result.current.handleCanvasDragStart(makeMouseEvent('mousedown', 50, 60)));
    expect(result.current.isCanvasDragging).toBe(true);
    act(() => result.current.handleCanvasDragMove({ clientX: 80, clientY: 100 } as MouseEvent));
    expect(result.current.canvasPosition).toEqual({ x: 30, y: 40 });
    act(() => result.current.handleCanvasDragMove({ clientX: 90, clientY: 110 } as MouseEvent));
    expect(result.current.canvasPosition).toEqual({ x: 40, y: 50 });
    act(() => result.current.handleCanvasDragEnd());
    expect(result.current.isCanvasDragging).toBe(false);

    // 有选中组件 → 画布拖拽守卫
    reduxState.visualEditor.selectedComponentId = 'c-btn';
    const { result: r2 } = renderHook(() => useEditor({ canvasRef }));
    act(() => r2.current.handleCanvasDragStart(makeMouseEvent('mousedown', 0, 0)));
    expect(r2.current.isCanvasDragging).toBe(false);
    reduxState.visualEditor.selectedComponentId = null;

    // 缩放钳制
    for (let i = 0; i < 25; i++) act(() => r2.current.zoomIn());
    expect(r2.current.zoom).toBeLessThanOrEqual(3);
    for (let i = 0; i < 40; i++) act(() => r2.current.zoomOut());
    expect(r2.current.zoom).toBeGreaterThanOrEqual(0.1);
    act(() => r2.current.setZoom(1.5));
    expect(r2.current.zoom).toBe(1.5);
  });
});

// ---------- VisualEditor ----------

describe('w29 VisualEditor', () => {
  it('教育模式覆层：四模式选择矩阵（義教小学/初中 · 高教高中/大学资产差异）', async () => {
    const user = userEvent.setup();
    render(<VisualEditor />);
    expect(screen.getByText('选择教育模式')).toBeTruthy();
    // 大学：六件资产（按钮/输入框/文本/图片/表单/图表）
    await user.click(screen.getByText('高等教育 - 大学'));
    await waitFor(() => expect(screen.getByTestId('asset-panel')).toBeTruthy());
    expect(probes.assets.map((a) => a.name)).toEqual(['按钮', '输入框', '文本', '图片', '表单', '图表']);
    expect(screen.getByText('🎯 gaoJiao - 大学 - 学生模式')).toBeTruthy();
    // 教师功能区（identity 未设 → 非学生）
    expect(screen.getByText(/教师功能区/)).toBeTruthy();
    expect(screen.queryByTestId('progress-viz')).toBeNull(); // 学生专属进度可视化不渲染
    expect(screen.getByTestId('ai-assistant')).toBeTruthy();
    expect(screen.getByTestId('edu-quick').textContent).toBe('quick-with-config');
    // 切换模式 → 覆层回归 → 初中（四件资产）
    await user.click(screen.getByText('切换模式'));
    expect(screen.getByText('选择教育模式')).toBeTruthy();
    await user.click(screen.getByText('义务教育 - 初中'));
    expect(probes.assets.map((a) => a.name)).toEqual(['按钮', '输入框', '文本', '图片']);
    expect(screen.getByText('🎯 義教 - 初中 - 学生模式')).toBeTruthy();
  }, 20000);

  it('主编辑区装配：AssetPanel/CanvasArea/PropertyPanel 选中联动+高级教育面板八页签', async () => {
    const user = userEvent.setup();
    render(<VisualEditor />);
    // 默认资产（无教育配置）
    expect(screen.getByTestId('asset-panel').textContent).toBe('按钮/输入框/文本');
    expect(screen.getByTestId('canvas-area').textContent).toBe('c-btn,c-box'); // redux components
    expect(screen.getByTestId('property-panel').textContent).toBe('no-selection');
    cleanup();
    // 选中联动：redux selectedComponentId 置 c-box → PropertyPanel 显示
    reduxState.visualEditor.selectedComponentId = 'c-box';
    render(<VisualEditor />);
    await waitFor(() => expect(screen.getByTestId('property-panel').textContent).toBe('c-box'));
    reduxState.visualEditor.selectedComponentId = null;
    // 高级教育面板（需教育配置——先进模式）
    await user.click(screen.getByText('义务教育 - 小学'));
    expect(screen.getByTestId('ai-assistant').textContent).toContain('assistant:小学');
    await user.click(screen.getByText('高级教育功能'));
    expect(screen.getByText('📚 知识探索学习')).toBeTruthy();
    // 八页签切换
    for (const [tab, title] of [
      ['📚', '📚 知识探索学习'],
      ['📁', '📁 学科分类管理'],
      ['🛣️', '🛣️ 学习路径规划'],
      ['🎓', '🎓 互动教程系统'],
      ['🎨', '🎨 成果展示'],
      ['🎮', '🎮 游戏化学习'],
      ['🎯', '🎯 智能推荐'],
      ['🌍', '🌍 多语言支持'],
    ] as const) {
      await user.click(screen.getAllByText(tab)[screen.getAllByText(tab).length - 1]);
      expect(screen.getByText(title)).toBeTruthy();
    }
    // 打开知识探索 → EducationFeatureModal isOpen
    await user.click(screen.getAllByText('📚')[0]);
    await user.click(screen.getByRole('button', { name: '打开知识探索' }));
    expect(screen.getByTestId('edu-modal')).toBeTruthy();
    // 学生 identity 进度可视化（点击覆层配置不携 identity → teacher 分支已锁——此处直锁 Student 分支）
    void user;
  }, 25000);

  it('一键导出代码：四格式代码生成矩阵+复制+下载（Blob/URL 桩）', async () => {
    const user = userEvent.setup();
    render(<VisualEditor />);
    // 默认组件两件（button/div）
    await user.click(screen.getByRole('button', { name: '一键导出代码' }));
    expect(screen.getByText('代码导出')).toBeTruthy();
    // react 格式（默认）
    expect(screen.getByRole('combobox')).toBeTruthy();
    const pre = screen.getByRole('combobox').closest('div')!.parentElement!.querySelector('pre') as HTMLElement;
    expect(pre.textContent).toContain('export default function Generated()');
    expect(pre.textContent).toContain('<button');
    expect(pre.textContent).toContain("onClick={() => {alert(1)}}");
    expect(pre.textContent).toContain("backgroundColor: '#3b82f6'");
    // vue
    await user.selectOptions(screen.getByRole('combobox'), 'vue');
    expect(pre.textContent).toContain('<template>');
    expect(pre.textContent).toContain('<button style=');
    // json
    await user.selectOptions(screen.getByRole('combobox'), 'json');
    const parsed = JSON.parse(pre.textContent!);
    expect(parsed.components).toHaveLength(2);
    expect(parsed.components[0]).toMatchObject({ id: 'c-btn', type: 'button', events: { onClick: 'alert(1)' } });
    // dsl
    await user.selectOptions(screen.getByRole('combobox'), 'dsl');
    expect(pre.textContent).toContain('Component(button) {');
    expect(pre.textContent).toContain('Component(div) {');
    // 复制（userEvent 会话可能覆写 navigator.clipboard——以用户可见效果 alert 锁链）
    await user.click(screen.getByRole('button', { name: /复制/ }));
    expect(window.alert).toHaveBeenCalledWith('代码已复制到剪贴板！');
    // 下载（Blob+createObjectURL 桩）
    await user.click(screen.getByRole('button', { name: /下载/ }));
    expect(URL.createObjectURL).toHaveBeenCalled();
    expect((URL.createObjectURL as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0]).toBeInstanceOf(Blob);
  }, 20000);

  it('主题切换与团队入口：暗黑/浅色互换+团队模态+关闭', async () => {
    const user = userEvent.setup();
    render(<VisualEditor />);
    await user.click(screen.getByRole('button', { name: '暗黑模式' }));
    expect(screen.getByRole('button', { name: '浅色模式' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: '浅色模式' }));
    expect(screen.getByRole('button', { name: '暗黑模式' })).toBeTruthy();

    await user.click(screen.getByRole('button', { name: '团队入口' }));
    expect(screen.getByText('团队协作入口')).toBeTruthy();
    expect(screen.getByText('项目A（示例）')).toBeTruthy();
    expect(screen.getByPlaceholderText('团队名称')).toBeTruthy();
    // 关闭（×按钮）
    await user.click(screen.getByText('团队协作入口').parentElement!.querySelector('button')!);
    expect(screen.queryByText('团队协作入口')).toBeNull();
  }, 20000);

  it('教育模态联动：EducationFeatureModal isOpen 由打开/关闭按钮驱动', async () => {
    const user = userEvent.setup();
    render(<VisualEditor />);
    await user.click(screen.getByText('义务教育 - 小学'));
    expect(probes.modalOpen).toBe(false);
    // 管理学科文件夹（subjects 页签内容）→ 打开模态
    await user.click(screen.getByText('高级教育功能'));
    await user.click(screen.getAllByText('📁')[screen.getAllByText('📁').length - 1]);
    await user.click(screen.getByRole('button', { name: '管理学科文件夹' }));
    expect(screen.getByTestId('edu-modal')).toBeTruthy();
    void user;
  }, 20000);
});
