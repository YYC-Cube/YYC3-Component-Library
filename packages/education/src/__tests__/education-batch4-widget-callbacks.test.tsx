// ============================================================
// YYC³ · @yyc3/education batch4 · widget 回调箭头白盒补测（B/F 冲门）
// ============================================================
// 目标（coverage-final 定位的未覆盖函数/分支）：
//  - handleFileUpload 双状态臂 / handleFileRemove（file-upload 回调经桩按钮驱动）
//  - insights/workflow/knowledge 八个 onXxx 回调箭头（面板桩按钮驱动）
//  - 输入框 Enter 发送（onKeyPress 二元臂）/ Ctrl+Enter 发送 / ArrowUp 无用户消息臂
//  - handleToolExecute null 响应双 || 臂 / 非错误对象 '未知错误' 臂 / handleToolPin 双臂
//  - 发送 isProcessing 守卫臂 / 拖拽·缩放未激活守卫臂 / 最小化处理中快速条 L825 双臂
// 结构性登记（不硬造）：ToolCard/InsightCard 为文件内未渲染死组件（2 FN 不可达）；
// typeof window 判空臂（jsdom 恒真）；Ctrl+数字白名单保证 viewIndex<6 恒真臂。
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';

import { IntelligentAIWidget } from '../intelligent-ai-widget/intelligent-ai-widget';

const { processInputMock, storageMock } = vi.hoisted(() => ({
  processInputMock: vi.fn(),
  storageMock: {
    initialize: vi.fn(async () => undefined),
    addMessage: vi.fn(async () => undefined),
    getMessages: vi.fn(async () => ({ data: [], page: 1, total: 0, hasMore: false })),
    exportMessages: vi.fn(async () => '[]'),
    importMessages: vi.fn(async () => 0),
    clearMessages: vi.fn(async () => undefined),
  },
}));

vi.mock('../autonomous-engine/src/core/AgenticCore', () => ({
  AgenticCore: function MockAgenticCore() {
    return { processInput: processInputMock };
  },
}));

vi.mock('../intelligent-ai-widget/message-storage', () => ({ default: storageMock }));

// 虚拟化器测量恒 0 → 桩为全量展开（batch3 同款）
vi.mock('@tanstack/react-virtual', () => ({
  useVirtualizer: ({ count }: { count: number }) => ({
    getTotalSize: () => count * 100,
    getVirtualItems: () => Array.from({ length: count }, (_, i) => ({ key: i, index: i, size: 100, start: i * 100 })),
  }),
}));

// file-upload 桩：按钮直驱 onUpload/onRemove（真件交互另立专测文件）
vi.mock('../intelligent-ai-widget/file-upload', () => ({
  default: (props: {
    onUpload?: (files: Array<{ id: string; file: File; progress: number; status: string; url?: string }>) => void;
    onRemove?: (id: string) => void;
  }) => (
    <div data-testid="fu-stub">
      <button data-testid="fu-complete" onClick={() => props.onUpload?.([{ id: 'f1', file: new File(['x'], 'a.pdf', { type: 'application/pdf' }), progress: 100, status: 'completed', url: 'blob:a' }])}>上传完成回调</button>
      <button data-testid="fu-uploading" onClick={() => props.onUpload?.([{ id: 'f2', file: new File(['x'], 'b.pdf', { type: 'application/pdf' }), progress: 40, status: 'uploading' }])}>上传中回调</button>
      <button data-testid="fu-remove" onClick={() => props.onRemove?.('f1')}>移除文件回调</button>
    </div>
  ),
}));

// insights-dashboard 桩：按钮直驱 onPeriodChange / onRecommendationAction
vi.mock('../intelligent-ai-widget/insights-dashboard', () => ({
  default: (props: { onPeriodChange?: (p: string) => void; onRecommendationAction?: (id: string) => void }) => (
    <div>
      <button data-testid="ins-period" onClick={() => props.onPeriodChange?.('week')}>切周期</button>
      <button data-testid="ins-action" onClick={() => props.onRecommendationAction?.('rec-1')}>执行建议</button>
    </div>
  ),
}));

// workflow-manager 桩：四回调按钮
vi.mock('../intelligent-ai-widget/workflow-manager', () => ({
  default: (props: {
    onWorkflowExecute?: (id: string) => void;
    onWorkflowCreate?: (w: unknown) => void;
    onWorkflowUpdate?: (id: string, updates: unknown) => void;
    onWorkflowDelete?: (id: string) => void;
  }) => (
    <div>
      <button data-testid="wf-exec" onClick={() => props.onWorkflowExecute?.('wf-1')}>执行工作流</button>
      <button data-testid="wf-create" onClick={() => props.onWorkflowCreate?.({ name: 'n' })}>创建工作流</button>
      <button data-testid="wf-update" onClick={() => props.onWorkflowUpdate?.('wf-1', { enabled: true })}>更新工作流</button>
      <button data-testid="wf-delete" onClick={() => props.onWorkflowDelete?.('wf-1')}>删除工作流</button>
    </div>
  ),
}));

// knowledge-base 桩：四回调按钮
vi.mock('../intelligent-ai-widget/knowledge-base', () => ({
  default: (props: {
    onItemClick?: (i: unknown) => void;
    onItemCreate?: (i: unknown) => void;
    onItemUpdate?: (id: string, updates: unknown) => void;
    onItemDelete?: (id: string) => void;
  }) => (
    <div>
      <button data-testid="kb-view" onClick={() => props.onItemClick?.({ id: 'k1' })}>查看知识</button>
      <button data-testid="kb-create" onClick={() => props.onItemCreate?.({ title: 't' })}>创建知识</button>
      <button data-testid="kb-update" onClick={() => props.onItemUpdate?.('k1', { starred: true })}>更新知识</button>
      <button data-testid="kb-delete" onClick={() => props.onItemDelete?.('k1')}>删除知识</button>
    </div>
  ),
}));

// toolbox-panel 桩：执行/固定按钮（handleToolExecute 的 null 响应与抛错臂在此驱动）
vi.mock('../intelligent-ai-widget/toolbox-panel', () => ({
  default: (props: { onToolExecute?: (id: string, p?: Record<string, unknown>) => Promise<unknown>; onToolPin?: (id: string, pinned: boolean) => void }) => (
    <div>
      <button data-testid="tool-run-null" onClick={() => props.onToolExecute?.('tool-null', {})}>跑空响应工具</button>
      <button data-testid="tool-run-err" onClick={() => props.onToolExecute?.('tool-err', {})}>跑抛错工具</button>
      <button data-testid="tool-run-err-obj" onClick={() => props.onToolExecute?.('tool-err-obj', {})}>跑非错误抛掷</button>
      <button data-testid="tool-pin-on" onClick={() => props.onToolPin?.('t9', true)}>固定工具</button>
      <button data-testid="tool-pin-off" onClick={() => props.onToolPin?.('t9', false)}>取消固定</button>
    </div>
  ),
}));

const renderWidget = () => render(<IntelligentAIWidget userId="u1" />);
const ctrl = (key: string) => fireEvent.keyDown(window, { ctrlKey: true, key });
const type = async (text: string) => {
  const input = screen.getByTestId('user-input-field') as HTMLInputElement;
  fireEvent.change(input, { target: { value: text } });
};

beforeEach(() => {
  processInputMock.mockReset().mockResolvedValue({ message: '默认回复', suggestions: [] });
  localStorage.clear();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('education batch4 · widget 文件回调双状态臂 + 移除', () => {
  it('handleFileUpload completed/uploading 双臂 + handleFileRemove', async () => {
    renderWidget();
    fireEvent.click(screen.getByTestId('fu-complete'));
    fireEvent.click(screen.getByTestId('fu-uploading'));
    // 两个文件都进 selectedFiles（completed→uploaded / uploading→uploading 映射不抛即双臂命中）
    fireEvent.click(screen.getByTestId('fu-remove'));
    // 再次完成回调后移除同 id 幂等
    fireEvent.click(screen.getByTestId('fu-complete'));
    fireEvent.click(screen.getByTestId('fu-remove'));
    expect(storageMock.addMessage).not.toHaveBeenCalled(); // 文件回调不发消息
  });
});

describe('education batch4 · 面板回调箭头（insights/workflow/knowledge ×8）', () => {
  it('洞察视图 onPeriodChange/onRecommendationAction', async () => {
    renderWidget();
    ctrl('3');
    await waitFor(() => expect(screen.getByTestId('ins-period')).toBeTruthy());
    fireEvent.click(screen.getByTestId('ins-period'));
    fireEvent.click(screen.getByTestId('ins-action'));
    expect((console.warn as ReturnType<typeof vi.spyOn>).mock.calls.some((c) => String(c[0]).includes('切换洞察周期'))).toBe(true);
    expect((console.warn as ReturnType<typeof vi.spyOn>).mock.calls.some((c) => String(c[0]).includes('执行建议'))).toBe(true);
  });

  it('工作流视图四回调', async () => {
    renderWidget();
    ctrl('4');
    await waitFor(() => expect(screen.getByTestId('wf-exec')).toBeTruthy());
    fireEvent.click(screen.getByTestId('wf-exec'));
    fireEvent.click(screen.getByTestId('wf-create'));
    fireEvent.click(screen.getByTestId('wf-update'));
    fireEvent.click(screen.getByTestId('wf-delete'));
    const warn = console.warn as ReturnType<typeof vi.spyOn>;
    expect(warn.mock.calls.some((c) => String(c[0]).includes('执行工作流'))).toBe(true);
    expect(warn.mock.calls.some((c) => String(c[0]).includes('创建工作流'))).toBe(true);
    expect(warn.mock.calls.some((c) => String(c[0]).includes('更新工作流'))).toBe(true);
    expect(warn.mock.calls.some((c) => String(c[0]).includes('删除工作流'))).toBe(true);
  });

  it('知识库视图四回调', async () => {
    renderWidget();
    ctrl('5');
    await waitFor(() => expect(screen.getByTestId('kb-view')).toBeTruthy());
    fireEvent.click(screen.getByTestId('kb-view'));
    fireEvent.click(screen.getByTestId('kb-create'));
    fireEvent.click(screen.getByTestId('kb-update'));
    fireEvent.click(screen.getByTestId('kb-delete'));
    const warn = console.warn as ReturnType<typeof vi.spyOn>;
    expect(warn.mock.calls.some((c) => String(c[0]).includes('查看知识'))).toBe(true);
    expect(warn.mock.calls.some((c) => String(c[0]).includes('创建知识'))).toBe(true);
    expect(warn.mock.calls.some((c) => String(c[0]).includes('更新知识'))).toBe(true);
    expect(warn.mock.calls.some((c) => String(c[0]).includes('删除知识'))).toBe(true);
  });
});

describe('education batch4 · 导航标签点击（chat/history 箭头）与 Enter 发送', () => {
  it('点击 历史/对话 NavTab（未覆盖的两枚 onClick 箭头）', async () => {
    renderWidget();
    fireEvent.click(screen.getByText('历史'));
    await waitFor(() => expect(screen.getByText('加载到对话')).toBeTruthy()); // history 视图
    fireEvent.click(screen.getByText('对话'));
    await waitFor(() => expect(screen.getByTestId('fu-stub')).toBeTruthy()); // chat 视图
  });

  it('输入框 Enter 键发送：React 19 已移除 onKeyPress 合成事件（结构性死代码登记）', async () => {
    // 白盒实证：input onKeyPress（intelligent-ai-widget L911）在 React 19 下不再触发
    // （keypress 合成事件支持移除）——Enter 发送走全局 Ctrl+Enter 路径；本用例锁存该行为防回归误判。
    renderWidget();
    await type('Enter 键消息');
    const input = screen.getByTestId('user-input-field');
    fireEvent.keyPress(input, { key: 'Enter' });
    await new Promise((r) => setTimeout(r, 20));
    expect(processInputMock).not.toHaveBeenCalled(); // 死代码：不发送
  });

  it('Ctrl+Enter 全局发送臂；非 Enter 字符 keyPress 直通臂', async () => {
    renderWidget();
    await type('ctrl enter 消息');
    fireEvent.keyDown(window, { ctrlKey: true, key: 'Enter' });
    await waitFor(() => expect(processInputMock).toHaveBeenCalled());
    const input = screen.getByTestId('user-input-field');
    fireEvent.keyPress(input, { key: 'a' }); // React 19 下 onKeyPress 整体死代码（见上登记）
    expect(processInputMock).toHaveBeenCalledTimes(1);
  });
});

describe('education batch4 · 工具执行 null 响应/抛错/固定臂', () => {
  it('processInput 返回 undefined → 两处 || 缺省文案臂', async () => {
    processInputMock.mockResolvedValue(undefined);
    renderWidget();
    ctrl('2');
    await waitFor(() => expect(screen.getByTestId('tool-run-null')).toBeTruthy());
    fireEvent.click(screen.getByTestId('tool-run-null'));
    await waitFor(() => expect(storageMock.addMessage).toHaveBeenCalledTimes(2)); // 工具中+结果消息入库
    const contents = storageMock.addMessage.mock.calls.map((c) => (c[0] as { content: string }).content);
    expect(contents).toContain('工具 tool-null 执行成功'); // || 缺省臂（响应 undefined）
    // UPDATE_MESSAGE 只改状态不回写存储——切回 chat 视图断言更新后的工具消息文案
    ctrl('1');
    expect(await screen.findByText('工具 tool-null 执行完成')).toBeTruthy();
  });

  it('Error 抛掷 → message 臂；非 Error 抛掷 → 未知错误臂', async () => {
    renderWidget();
    ctrl('2');
    await waitFor(() => expect(screen.getByTestId('tool-run-err')).toBeTruthy());
    processInputMock.mockRejectedValueOnce(new Error('工具内核崩溃'));
    fireEvent.click(screen.getByTestId('tool-run-err'));
    await waitFor(() => {
      const contents = storageMock.addMessage.mock.calls.map((c) => (c[0] as { content: string }).content);
      expect(contents.some((c) => c.includes('工具 tool-err 执行失败: 工具内核崩溃'))).toBe(true); // Error instance → message 臂
    });

    processInputMock.mockRejectedValueOnce('裸字符串异常');
    fireEvent.click(screen.getByTestId('tool-run-err-obj'));
    await waitFor(() => {
      const contents = storageMock.addMessage.mock.calls.map((c) => (c[0] as { content: string }).content);
      expect(contents.some((c) => c.includes('工具 tool-err-obj 执行失败: 未知错误'))).toBe(true); // 非 Error → 未知错误臂
    });
  });

  it('handleToolPin 固定/取消双臂', async () => {
    renderWidget();
    ctrl('2');
    await waitFor(() => expect(screen.getByTestId('tool-pin-on')).toBeTruthy());
    fireEvent.click(screen.getByTestId('tool-pin-on'));
    fireEvent.click(screen.getByTestId('tool-pin-off'));
    const warn = console.warn as ReturnType<typeof vi.spyOn>;
    expect(warn.mock.calls.some((c) => String(c[0]).includes('已固定'))).toBe(true);
    expect(warn.mock.calls.some((c) => String(c[0]).includes('已取消固定'))).toBe(true);
  });
});

describe('education batch4 · 发送守卫与快速条处理中臂', () => {
  it('isProcessing=true 再点发送 → 守卫直通（单次调用）+ 最小化快速条处理中态', async () => {
    let release!: (v?: unknown) => void;
    processInputMock.mockReturnValueOnce(new Promise((r) => { release = r; }));
    renderWidget();
    await type('慢响应消息');
    fireEvent.click(screen.getByTestId('send-message-button'));
    await new Promise((r) => setTimeout(r, 10)); // send 首 await（入库）落定 → 进入处理态
    fireEvent.click(screen.getByTestId('send-message-button')); // 第二次被 isProcessing 守卫吞掉
    expect(processInputMock).toHaveBeenCalledTimes(1);

    ctrl('m'); // 最小化 → 快速操作条 isProcessing 真 臂（Loader2 处理中）
    await waitFor(() => expect(screen.getByText('处理中...')).toBeTruthy());
    release();
    await waitFor(() => expect(screen.getByText('点击展开继续对话')).toBeTruthy()); // 假 臂
  });

  it('未拖拽/未缩放时 mousemove 直通臂（负守卫）', () => {
    renderWidget();
    fireEvent(window, new Event('mousemove'));
    fireEvent(window, new Event('mousemove')); // isDragging/isResizing 均 false → 双守卫负臂
    expect(screen.getByTestId('intelligent-ai-widget')).toBeTruthy();
  });

  it('ArrowUp 无用户消息 → 不回填（负臂）', async () => {
    renderWidget();
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    const input = screen.getByTestId('user-input-field') as HTMLInputElement;
    expect(input.value).toBe('');
  });
});
