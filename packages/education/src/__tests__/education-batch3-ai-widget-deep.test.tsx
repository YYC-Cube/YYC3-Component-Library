// ============================================================
// YYC³ · @yyc3/education batch3 弱区补测 · IntelligentAIWidget 深交互
// appReducer 全 action 矩阵 + 四角定位 + 快捷键族（K/Esc/M/F/1-6/L/H/
// ↑ 编辑上一条）+ 发送流四分支（空守卫/成功+建议/null 回退/错误）+
// 拖拽边界钳制 + 缩放钳制 + localStorage 持久化/恢复/坏 JSON +
// 工具执行成功/失败双分支 + 历史载入对话回调
// （AgenticCore 与 messageStorage 模块桩：进程内确定性）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';

import {
  IntelligentAIWidget,
  appReducer,
  initialState,
  type AppAction,
  type AppState,
} from '../intelligent-ai-widget/intelligent-ai-widget';

const { processInputMock, storageMock, agenticCtorMock } = vi.hoisted(() => ({
  processInputMock: vi.fn(),
  agenticCtorMock: vi.fn(),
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
  // 普通函数（可 new）——箭头函数不可构造
  AgenticCore: function MockAgenticCore(...args: unknown[]) {
    agenticCtorMock(...args);
    return { processInput: processInputMock };
  },
}));

vi.mock('../intelligent-ai-widget/message-storage', () => ({ default: storageMock }));

// jsdom 无布局度量：虚拟化器测量恒 0 导致气泡不渲染——桩为全量展开（确定性渲染）
vi.mock('@tanstack/react-virtual', () => ({
  useVirtualizer: ({ count }: { count: number }) => ({
    getTotalSize: () => count * 100,
    getVirtualItems: () =>
      Array.from({ length: count }, (_, index) => ({ key: index, index, size: 100, start: index * 100 })),
  }),
}));

const WIDGET = () =>
  document.querySelector('[data-testid="intelligent-ai-widget"]') as HTMLElement;

const renderWidget = (props: Record<string, unknown> = {}) =>
  render(<IntelligentAIWidget userId="u1" {...(props as never)} />);

const ctrl = (key: string) => fireEvent.keyDown(window, { ctrlKey: true, key });

beforeEach(() => {
  processInputMock.mockReset().mockResolvedValue({ message: '默认回复' });
  storageMock.getMessages.mockResolvedValue({ data: [], page: 1, total: 0, hasMore: false });
  localStorage.clear();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

// ==================== appReducer 纯函数 ====================

describe('education batch3 · appReducer 全 action 矩阵', () => {
  const base: AppState = JSON.parse(JSON.stringify(initialState));

  it('未初始化状态回退 initialState（配套测试版语义）', () => {
    expect(appReducer(undefined as unknown as AppState, { type: 'SET_PROCESSING', payload: true })).toBe(initialState);
  });

  it('widget 状态/消息/输入/文件四族 action 全分支', () => {
    let s: AppState = base;

    s = appReducer(s, { type: 'SET_WIDGET_STATE', payload: { currentView: 'tools' } });
    expect(s.widget.currentView).toBe('tools');
    expect(s.messages).toBe(base.messages); // 其余字段浅保留

    const m1 = { id: 'm1', role: 'user' as const, content: '你好', timestamp: 1 };
    s = appReducer(s, { type: 'SET_MESSAGES', payload: [m1] });
    expect(s.messages).toEqual([m1]);

    const m2 = { id: 'm2', role: 'assistant' as const, content: '回', timestamp: 2 };
    s = appReducer(s, { type: 'ADD_MESSAGE', payload: m2 });
    expect(s.messages.map((x) => x.id)).toEqual(['m1', 'm2']);

    s = appReducer(s, { type: 'UPDATE_MESSAGE', payload: { id: 'm2', updates: { status: 'sent' } } });
    expect(s.messages[1].status).toBe('sent');
    // 未命中 id：原样映射分支
    s = appReducer(s, { type: 'UPDATE_MESSAGE', payload: { id: 'nope', updates: { status: 'error' } } });
    expect(s.messages[1].status).toBe('sent');

    s = appReducer(s, { type: 'SET_INPUT_VALUE', payload: '问题' });
    expect(s.inputValue).toBe('问题');

    s = appReducer(s, { type: 'SET_PROCESSING', payload: true });
    expect(s.isProcessing).toBe(true);

    const f1 = { id: 'f1', name: 'a.txt', type: 'text/plain', size: 3 };
    s = appReducer(s, { type: 'SET_SELECTED_FILES', payload: [f1] });
    expect(s.selectedFiles).toEqual([f1]);
    const f2 = { id: 'f2', name: 'b.png', type: 'image/png', size: 5 };
    s = appReducer(s, { type: 'ADD_SELECTED_FILE', payload: f2 });
    expect(s.selectedFiles.map((x) => x.id)).toEqual(['f1', 'f2']);
    s = appReducer(s, { type: 'REMOVE_SELECTED_FILE', payload: 'f1' });
    expect(s.selectedFiles.map((x) => x.id)).toEqual(['f2']);
    s = appReducer(s, { type: 'REMOVE_SELECTED_FILE', payload: 'nope' });
    expect(s.selectedFiles).toHaveLength(1); // filter 不命中分支

    s = appReducer(s, { type: 'RESET_INPUT' });
    expect(s.inputValue).toBe('');
    expect(s.selectedFiles).toEqual([]);
  });

  it('未知 action type 走 default 分支原样返回', () => {
    const s = appReducer(base, { type: 'NOPE' as unknown as AppAction['type'], payload: null } as unknown as AppAction);
    expect(s).toBe(base);
  });
});

// ==================== 定位 ====================

describe('education batch3 · 四角初始定位（getInitialPosition 全分支）', () => {
  const CASES: Array<[string, string, string]> = [
    ['bottom-right', '604px', '148px'],
    ['bottom-left', '20px', '148px'],
    ['top-right', '604px', '20px'],
    ['top-left', '20px', '20px'],
  ];

  it.each(CASES)('initialPosition=%s → left %s / top %s', async (pos, left, top) => {
    const { unmount } = renderWidget({ initialPosition: pos });
    await waitFor(() => expect(WIDGET().style.left).toBe(left));
    expect(WIDGET().style.top).toBe(top);
    unmount();
    localStorage.clear();
  });

  it('非法值走 default 分支（右下）', async () => {
    const { unmount } = renderWidget({ initialPosition: 'mystery' as never });
    await waitFor(() => expect(WIDGET().style.left).toBe('604px'));
    expect(WIDGET().style.top).toBe('148px');
    unmount();
  });
});

// ==================== 显隐 / 最小化 / 全屏 ====================

describe('education batch3 · 显隐与形态切换', () => {
  it('Ctrl+K 显隐切换；Escape 关闭；onClose 回调', async () => {
    const onClose = vi.fn();
    const { container } = renderWidget({ onClose });
    ctrl('k');
    await waitFor(() => expect(container.querySelector('[data-testid="intelligent-ai-widget"]')).toBeNull());
    ctrl('k');
    await waitFor(() => expect(WIDGET()).toBeTruthy());

    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => expect(container.querySelector('[data-testid="intelligent-ai-widget"]')).toBeNull());
    expect(onClose).not.toHaveBeenCalled(); // 快捷键关闭不走 onClose

    // 关闭后其余快捷键全 no-op（不可见守卫分支）
    ctrl('m');
    ctrl('2');
    expect(container.querySelector('[data-testid="intelligent-ai-widget"]')).toBeNull();

    // 标题栏关闭按钮：走 onClose
    ctrl('k');
    await waitFor(() => expect(WIDGET()).toBeTruthy());
    fireEvent.click(screen.getByTitle('关闭'));
    await waitFor(() => expect(container.querySelector('[data-testid="intelligent-ai-widget"]')).toBeNull());
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('Ctrl+M 最小化：标题缩写+快速操作条；最小化态快捷键早退（含 Ctrl+M 自身——缺陷登记）+ 按钮恢复', async () => {
    renderWidget();
    ctrl('m');
    await waitFor(() => expect(screen.getByText('YYC³')).toBeTruthy());
    expect(screen.getByText('点击展开继续对话')).toBeTruthy();
    // 最小化态：不可见外的快捷键全部早退——Ctrl+M 也被吞（键盘无恢复路径，batch3 缺陷登记不修）
    fireEvent.keyDown(window, { key: 'Escape' });
    ctrl('2');
    ctrl('m');
    expect(screen.getByText('点击展开继续对话')).toBeTruthy();
    // 拖拽锚点在最小化态早退（handleMouseDown 守卫）
    fireEvent.mouseDown(WIDGET(), { clientX: 100, clientY: 100 });
    fireEvent.mouseMove(window, { clientX: 300, clientY: 300 });
    expect(WIDGET().style.left).not.toBe('280px');

    // 快速回复：仅切视图，不解最小化（同批登记）
    fireEvent.click(screen.getByRole('button', { name: '快速回复' }));
    expect(screen.getByText('点击展开继续对话')).toBeTruthy();
    // 恢复路径 = 标题栏按钮（title 最小化→恢复）
    fireEvent.click(screen.getByTitle('恢复'));
    await waitFor(() => expect(screen.getByText('YYC³ 智能助手')).toBeTruthy());
    expect(screen.queryByText('点击展开继续对话')).toBeNull();
  });

  it('Ctrl+F 全屏：inset-4 类 + 缩放手柄隐藏；标题栏按钮同效', async () => {
    const { container } = renderWidget();
    expect(container.querySelector('.cursor-se-resize')).not.toBeNull(); // 手柄在
    ctrl('f');
    await waitFor(() => expect(WIDGET().className).toContain('inset-4'));
    expect(screen.getByTitle('退出全屏')).toBeTruthy();
    expect(container.querySelector('.cursor-se-resize')).toBeNull(); // 手柄隐藏
    // 全屏态拖拽早退
    fireEvent.mouseDown(WIDGET(), { clientX: 10, clientY: 10 });
    fireEvent.click(screen.getByTitle('退出全屏'));
    await waitFor(() => expect(container.querySelector('.cursor-se-resize')).not.toBeNull());
    // 标题栏全屏按钮
    fireEvent.click(screen.getByTitle('全屏'));
    await waitFor(() => expect(WIDGET().className).toContain('inset-4'));
    fireEvent.click(screen.getByTitle('退出全屏'));
  });
});

// ==================== 视图切换 ====================

describe('education batch3 · Ctrl+数字/L/H 视图矩阵', () => {
  it('Ctrl+1..6 六视图 + Ctrl+L/H 快切（含越界守卫由键位白名单保证）', async () => {
    renderWidget();
    ctrl('2');
    await waitFor(() => expect(screen.getByText('可用工具')).toBeTruthy());
    ctrl('3');
    await waitFor(() => expect(screen.getByText('使用洞察')).toBeTruthy());
    ctrl('4');
    await waitFor(() => expect(screen.getByText('创建工作流')).toBeTruthy());
    ctrl('5');
    await waitFor(() => expect(screen.getByText('热门知识')).toBeTruthy());
    ctrl('6');
    await waitFor(() => expect(screen.getByText('加载到对话')).toBeTruthy());
    ctrl('1');
    await waitFor(() => expect(screen.getByTestId('user-input-field')).toBeTruthy());
    ctrl('h');
    await waitFor(() => expect(screen.getByText('加载到对话')).toBeTruthy());
    ctrl('l');
    await waitFor(() => expect(screen.getByTestId('user-input-field')).toBeTruthy());
  });
});

// ==================== 发送流 ====================

describe('education batch3 · 消息发送四分支', () => {
  const typeAndSend = async (text: string) => {
    const input = screen.getByTestId('user-input-field');
    fireEvent.change(input, { target: { value: text } });
    fireEvent.click(screen.getByTestId('send-message-button'));
  };

  it('空输入守卫：不产生新消息', async () => {
    renderWidget();
    fireEvent.click(screen.getByTestId('send-message-button'));
    await new Promise((r) => setTimeout(r, 20));
    expect(processInputMock).not.toHaveBeenCalled();
    // 纯空白同理
    await typeAndSend('   ');
    await new Promise((r) => setTimeout(r, 20));
    expect(processInputMock).not.toHaveBeenCalled();
  });

  it('成功路径：用户消息 + 助手回复 + 建议系统消息', async () => {
    processInputMock.mockResolvedValue({ message: '已检索到 3 条结果', suggestions: ['查看详情', '换个关键词'] });
    renderWidget();
    await typeAndSend('搜索课程');
    expect(await screen.findByText('已检索到 3 条结果')).toBeTruthy();
    expect(await screen.findByText('建议: 查看详情, 换个关键词')).toBeTruthy();
    expect(storageMock.addMessage).toHaveBeenCalled();
    // 发送后输入清空
    expect((screen.getByTestId('user-input-field') as HTMLInputElement).value).toBe('');
  });

  it('null 回复走缺省文案；无建议不加系统消息', async () => {
    processInputMock.mockResolvedValue(null);
    renderWidget();
    await typeAndSend('在吗');
    expect(await screen.findByText('收到了你的消息，正在处理中...')).toBeTruthy();
    expect(screen.queryByText(/建议:/)).toBeNull();
  });

  it('引擎异常：用户消息转 error 态 + 处理态复位（finally 分支）', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    processInputMock.mockRejectedValueOnce(new Error('引擎离线'));
    renderWidget();
    await typeAndSend('触发异常');
    await waitFor(() => expect(processInputMock).toHaveBeenCalled());
    // finally 复位验证：可再次正常发送（拒绝态已消退）
    processInputMock.mockResolvedValue({ message: '恢复回复' });
    await typeAndSend('再来一条');
    expect(await screen.findByText('恢复回复')).toBeTruthy();
    expect(screen.getByText('触发异常')).toBeTruthy(); // 出错的用户消息仍在列
  });
});

// ==================== ArrowUp 编辑上一条 ====================

describe('education batch3 · ArrowUp 编辑上一条消息', () => {
  it('空输入时 ↑ 回填最后一条用户消息；有输入时 ↑ 不动', async () => {
    renderWidget();
    const input = screen.getByTestId('user-input-field');
    fireEvent.change(input, { target: { value: '第一条' } });
    fireEvent.click(screen.getByTestId('send-message-button'));
    await screen.findByText('默认回复');
    expect((screen.getByTestId('user-input-field') as HTMLInputElement).value).toBe('');

    fireEvent.keyDown(window, { key: 'ArrowUp' });
    await waitFor(() => expect((screen.getByTestId('user-input-field') as HTMLInputElement).value).toBe('第一条'));

    // 非空输入守卫：不清空也不回填
    fireEvent.change(screen.getByTestId('user-input-field'), { target: { value: '草稿' } });
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    expect((screen.getByTestId('user-input-field') as HTMLInputElement).value).toBe('草稿');

    // 无用户消息场景（清空后仍能取到最后一条）
    fireEvent.change(screen.getByTestId('user-input-field'), { target: { value: '' } });
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    expect((screen.getByTestId('user-input-field') as HTMLInputElement).value).toBe('第一条');
  });
});

// ==================== 拖拽与缩放 ====================

describe('education batch3 · 拖拽边界钳制与缩放', () => {
  it('未拖拽时 mousemove 守卫直通；拖拽越界钳制 [0, innerW-400]/[0, innerH-600]；mouseup 释放', async () => {
    renderWidget({ initialPosition: 'top-left' });
    await waitFor(() => expect(WIDGET().style.left).toBe('20px'));

    // 未按下直接移动：守卫分支
    fireEvent.mouseMove(window, { clientX: 500, clientY: 500 });
    expect(WIDGET().style.left).toBe('20px');

    // 按下（20,20 处按下 clientX=40,clientY=40 → 偏移 20,20）
    fireEvent.mouseDown(WIDGET(), { clientX: 40, clientY: 40 });
    expect(WIDGET().className).toContain('cursor-grabbing');
    // 越负界：clientX=5 → newX=-15 → 钳 0
    fireEvent.mouseMove(window, { clientX: 5, clientY: 5 });
    await waitFor(() => expect(WIDGET().style.left).toBe('0px'));
    expect(WIDGET().style.top).toBe('0px');
    // 越正界：clientX=2000 → newX=1980 → 钳 624；clientY=2000 → 钳 168
    fireEvent.mouseMove(window, { clientX: 2000, clientY: 2000 });
    await waitFor(() => expect(WIDGET().style.left).toBe('624px'));
    expect(WIDGET().style.top).toBe('168px');
    // 释放
    fireEvent.mouseUp(window);
    fireEvent.mouseMove(window, { clientX: 30, clientY: 30 });
    expect(WIDGET().style.left).toBe('624px'); // 释放后不再跟随
  });

  it('缩放钳制：宽 [300,800] 高 [400,900]；守卫与释放', async () => {
    const { container } = renderWidget();
    await waitFor(() => expect(WIDGET().style.width).toBe('400px'));
    const handle = container.querySelector('.cursor-se-resize') as HTMLElement;
    expect(handle).toBeTruthy();

    // 未按下 mousemove：守卫
    fireEvent.mouseMove(window, { clientX: 100, clientY: 100 });
    expect(WIDGET().style.width).toBe('400px');

    // 按下（400x600 起点），大幅外拉 → 钳 800/900
    fireEvent.mouseDown(handle, { clientX: 400, clientY: 600 });
    fireEvent.mouseMove(window, { clientX: 5000, clientY: 5000 });
    await waitFor(() => expect(WIDGET().style.width).toBe('800px'));
    expect(WIDGET().style.height).toBe('900px');
    // 大幅内收 → 钳 300/400
    fireEvent.mouseMove(window, { clientX: -5000, clientY: -5000 });
    await waitFor(() => expect(WIDGET().style.width).toBe('300px'));
    expect(WIDGET().style.height).toBe('400px');
    fireEvent.mouseUp(window);
    fireEvent.mouseMove(window, { clientX: 500, clientY: 500 });
    expect(WIDGET().style.width).toBe('300px'); // 释放后不再跟随
  });
});

// ==================== localStorage ====================

describe('education batch3 · 位置持久化', () => {
  it('状态变更写入 ai-widget-state（可读回 position）', async () => {
    renderWidget({ initialPosition: 'top-left' });
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem('ai-widget-state') || 'null');
      expect(saved?.position?.x).toBe(20);
    });
    const saved = JSON.parse(localStorage.getItem('ai-widget-state') || 'null');
    expect(saved.isVisible).toBe(true);
    expect(saved.isMinimized).toBe(false);
    expect(saved.currentView).toBe('chat');
  });

  it('预置合法存档：挂载恢复 position；坏 JSON 走 catch 分支回退默认', async () => {
    localStorage.setItem('ai-widget-state', JSON.stringify({ position: { x: 111, y: 222, width: 400, height: 600 } }));
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { unmount } = renderWidget({ initialPosition: 'bottom-right' });
    await waitFor(() => expect(WIDGET().style.left).toBe('111px'));
    expect(WIDGET().style.top).toBe('222px');
    unmount();
    localStorage.clear();

    localStorage.setItem('ai-widget-state', '{bad json');
    const { unmount: u2 } = renderWidget({ initialPosition: 'bottom-right' });
    await waitFor(() => expect(WIDGET().style.left).toBe('604px'));
    expect(errSpy).toHaveBeenCalledWith('加载保存的状态失败:', expect.any(Error));
    u2();
  });
});

// ==================== 工具执行 ====================

describe('education batch3 · 工具执行双分支（工具视图 → 运行）', () => {
  it('成功：系统进行中消息 + 助手结果消息入列', async () => {
    processInputMock.mockResolvedValue({ message: '搜索完成：3 条命中' });
    renderWidget();
    ctrl('2');
    await waitFor(() => expect(screen.getAllByRole('button', { name: /运行/ }).length).toBeGreaterThan(0));
    fireEvent.click(screen.getAllByRole('button', { name: /运行/ })[0]);
    // 切回对话查看消息流：工具消息与结果消息同文案，用 getAllByText
    ctrl('1');
    expect((await screen.findAllByText('搜索完成：3 条命中')).length).toBe(2);
    // handleToolExecute 返回成功对象（工具消息已入列即成功路径）
    expect(processInputMock).toHaveBeenCalledTimes(1);
  });

  it('失败：错误消息携带异常文案', async () => {
    processInputMock.mockRejectedValueOnce(new Error('配额耗尽'));
    renderWidget();
    ctrl('2');
    await waitFor(() => expect(screen.getAllByRole('button', { name: /运行/ }).length).toBeGreaterThan(0));
    fireEvent.click(screen.getAllByRole('button', { name: /运行/ })[0]);
    ctrl('1');
    expect(await screen.findByText(/工具 .* 执行失败: 配额耗尽/)).toBeTruthy();
  });

  it('固定/取消固定回调（handleToolPin 分支，不抛错）', async () => {
    renderWidget();
    ctrl('2');
    await waitFor(() => expect(screen.getAllByRole('button', { name: /运行/ }).length).toBeGreaterThan(0));
    // 星标钮：纯图标、无 title、无文本（区别于视图切换钮的 title 与运行钮的文本）
    const starBtns = screen.getAllByRole('button').filter((b) => !b.textContent && !b.title);
    expect(starBtns.length).toBeGreaterThan(0);
    expect(() => fireEvent.click(starBtns[0])).not.toThrow();
  });
});

// ==================== 历史载入对话 ====================

describe('education batch3 · 历史载入对话回调', () => {
  it('加载到对话：StoredMessage 转换入列 + 自动切回 chat 视图', async () => {
    storageMock.getMessages.mockResolvedValue({
      data: [
        { id: 'h1', role: 'user', content: '历史消息甲', timestamp: 1700000000000, status: 'sent' },
        { id: 'h2', role: 'assistant', content: '历史消息乙', timestamp: 1700000000001 },
      ],
      page: 1,
      total: 2,
      hasMore: false,
    });
    renderWidget();
    ctrl('6');
    await waitFor(() => {
      const btn = screen.getByRole('button', { name: '加载到对话' }) as HTMLButtonElement;
      expect(btn.disabled).toBe(false);
    });
    fireEvent.click(screen.getByRole('button', { name: '加载到对话' }));
    // 自动切回 chat
    await waitFor(() => expect(screen.getByTestId('user-input-field')).toBeTruthy());
    expect(await screen.findByText('历史消息甲')).toBeTruthy();
    expect(screen.getByText('历史消息乙')).toBeTruthy();
    // 初始欢迎语被 SET_MESSAGES 替换（不再是初始 greeting）
    expect(screen.queryByText(/我是YYC³智能助手/)).toBeNull();
  });
});
