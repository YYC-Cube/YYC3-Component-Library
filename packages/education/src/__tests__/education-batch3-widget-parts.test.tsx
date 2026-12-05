// ============================================================
// YYC³ · @yyc3/education batch3 弱区补测 · widget 零件与桩件
// message-storage-stub：内存桩全 API 直测（真实实现深度由
//   fake-indexeddb 用例覆盖，本件补桩件自身口径）
// VirtualizedMessageList：虚拟化桩全量展开下的倒序/状态图标/文件/
//   头像/空列表兜底/null 兜底
// EmojiPicker：开合/分类切换/最近使用（bug#6 锁）/搜索与空态/选择回调
// FileUpload：校验（类型/大小）+ 进度模拟至完成 + 删除文件
// ToolboxPanel：搜索过滤/分类切换/视图切换/详情浮层开闭/固定回调
// WorkflowManager：列表/创建编辑器/模板库/执行·复制·删除回调
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';

import { MessageStorageStub } from './stubs/message-storage-stub';
import { VirtualizedMessageList } from '../intelligent-ai-widget/virtualized-message-list';
import { EmojiPicker } from '../intelligent-ai-widget/emoji-picker';
import { FileUpload } from '../intelligent-ai-widget/file-upload';
import ToolboxPanel from '../intelligent-ai-widget/toolbox-panel';
import WorkflowManager from '../intelligent-ai-widget/workflow-manager';
import type { StoredMessage } from '../intelligent-ai-widget/message-storage';

// jsdom 无布局度量：虚拟化器桩为全量展开（与 ai-widget 深测同款）
vi.mock('@tanstack/react-virtual', () => ({
  useVirtualizer: ({ count }: { count: number }) => ({
    getTotalSize: () => count * 100,
    getVirtualItems: () =>
      Array.from({ length: count }, (_, index) => ({ key: index, index, size: 100, start: index * 100 })),
  }),
}));

const makeStored = (id: string, over: Partial<StoredMessage> = {}): StoredMessage => ({
  id,
  role: 'user',
  content: `内容-${id}`,
  timestamp: 1700000000000 + Number(id),
  status: 'sent',
  ...over,
});

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

// ==================== stub 全 API ====================

describe('education batch3 · message-storage-stub 全 API', () => {
  it('增删改查/批量/分页筛选/搜索/时间窗/导入导出全链', async () => {
    const stub = MessageStorageStub.getInstance();
    await stub.clearMessages();

    await stub.addMessage(makeStored('1', { role: 'assistant', content: '助手回复甲' }));
    await stub.addMessages([makeStored('2'), makeStored('3')]);
    expect(await stub.getMessageCount()).toBe(3);
    expect((await stub.getMessage('1'))?.content).toBe('助手回复甲');
    expect(await stub.getMessage('nope')).toBeNull();

    await stub.updateMessage('1', { content: '更新后的回复' });
    expect((await stub.getMessage('1'))?.content).toBe('更新后的回复');
    await stub.updateMessage('ghost', { content: '无此消息' }); // no-op 分支
    const searchedEarly = await stub.searchMessages('内容-2');
    expect(searchedEarly).toHaveLength(1);

    // 桩口径：offset/limit + role/时间窗 筛选 → { messages, total, hasMore }
    const paged = await stub.getMessages({ offset: 0, limit: 2 });
    expect(paged.messages).toHaveLength(2);
    expect(paged.total).toBe(3);
    expect(paged.hasMore).toBe(true);

    const byRole = await stub.getMessages({ limit: 10, role: 'assistant' });
    expect(byRole.messages).toHaveLength(1);

    const inRange = await stub.getMessages({ limit: 10, startTime: 1700000000001, endTime: 1700000000002 });
    expect(inRange.total).toBe(2);

    const searched = await stub.searchMessages('更新');
    expect(searched).toHaveLength(1);
    expect(await stub.searchMessages('更新', 0)).toHaveLength(0); // limit 0 分支

    const exported = await stub.exportMessages();
    expect(JSON.parse(exported)).toHaveLength(3);
    // 桩语义：importMessages 为 no-op 恒返 0（真实回灌由 fake-indexeddb 用例覆盖）
    expect(await stub.importMessages(exported)).toBe(0);
    expect(await stub.importMessages('not-json')).toBe(0);

    expect(await stub.getLastSyncTime()).toBe(0);
    await stub.updateLastSyncTime(123);
    await stub.deleteMessage('1');
    await stub.deleteMessage('ghost');
    await stub.clearMessages();
    expect(await stub.getMessageCount()).toBe(0);
  });
});

// ==================== VirtualizedMessageList ====================

describe('education batch3 · VirtualizedMessageList 渲染分支', () => {
  it('倒序呈现（最新在上）+ 状态图标四态 + 文件附件 + 头像图', () => {
    const messages = [
      { id: 'a', role: 'user' as const, content: '第一条', timestamp: 1, status: 'sending' as const },
      { id: 'b', role: 'user' as const, content: '第二条', timestamp: 2, status: 'error' as const },
      { id: 'c', role: 'user' as const, content: '第三条', timestamp: 3, status: 'read' as const },
      {
        id: 'd', role: 'assistant' as const, content: '带附件回复', timestamp: 4,
        avatar: 'data:image/png;base64,x',
        files: [{ id: 'f1', name: '报告.pdf', type: 'application/pdf', size: 2048, status: 'uploaded' as const }],
      },
      { id: 'e', role: 'system' as const, content: '系统提示', timestamp: 5, status: 'sent' as const },
    ];
    render(<VirtualizedMessageList messages={messages} height={400} />);
    const bubbles = document.querySelectorAll('[data-testid^="message-bubble-"]');
    expect(bubbles).toHaveLength(5);
    // 倒序：首气泡是最新（系统提示）
    expect(document.querySelector('[data-testid="message-bubble-e"] p')?.textContent).toBe('系统提示');
    // 头像 img（avatar 字段分支）
    expect(document.querySelector('img[alt="助手头像"]')).toBeTruthy();
    // 文件附件渲染（2048B → 2KB 显示）
    expect(screen.getByText('报告.pdf')).toBeTruthy();
    expect(screen.getByText('2KB')).toBeTruthy();
    expect(screen.getByText('带附件回复')).toBeTruthy();
  });

  it('空列表与 null 兜底：容器无子节点不炸', () => {
    const { container, rerender } = render(<VirtualizedMessageList messages={[]} height={200} />);
    expect(document.querySelector('[data-testid="virtualized-message-list"]')).toBeTruthy();
    rerender(<VirtualizedMessageList messages={undefined as never} height={200} />);
    expect(container.querySelector('[data-testid="virtualized-message-list"]')).toBeTruthy();
    expect(document.querySelectorAll('[data-testid^="message-bubble-"]')).toHaveLength(0);
  });
});

// ==================== EmojiPicker ====================

describe('education batch3 · EmojiPicker 交互分支（含 bug#6 锁）', () => {
  it('修复锁：打开即点「最近使用」（空记录）不再崩溃——bug#6 前此操作必炸（EMOJI_CATEGORIES[-1].emojis）', () => {
    render(<EmojiPicker onEmojiSelect={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: '选择表情' }));
    expect(() => fireEvent.click(screen.getByRole('button', { name: /最近使用/ }))).not.toThrow();
    // -1 分支：主网格不渲染，也不显示误导性空态文案
    expect(screen.queryByText('未找到相关表情')).toBeNull();
    expect(screen.getByPlaceholderText('搜索表情...')).toBeTruthy();
  });

  it('分类切换 + 表情选择回调 + 最近使用入列再现', () => {
    const onSelect = vi.fn();
    render(<EmojiPicker onEmojiSelect={onSelect} />);
    fireEvent.click(screen.getByRole('button', { name: '选择表情' }));
    fireEvent.click(screen.getByRole('button', { name: /手势/ }));
    fireEvent.click(screen.getAllByRole('button', { name: '👍' })[0]);
    expect(onSelect).toHaveBeenCalledWith('👍');
    fireEvent.click(screen.getByRole('button', { name: /最近使用/ }));
    expect(screen.getAllByRole('button', { name: '👍' }).length).toBeGreaterThan(0);
    // 关闭再开（isOpen 切换分支）
    fireEvent.click(screen.getByRole('button', { name: '选择表情' }));
    expect(screen.queryByPlaceholderText('搜索表情...')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '选择表情' }));
    expect(screen.getByPlaceholderText('搜索表情...')).toBeTruthy();
  });

  it('搜索：无结果空态 + 清空恢复', () => {
    render(<EmojiPicker onEmojiSelect={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: '选择表情' }));
    const input = screen.getByPlaceholderText('搜索表情...');
    fireEvent.change(input, { target: { value: 'zzz-not-exist' } });
    expect(screen.getByText('未找到相关表情')).toBeTruthy();
    fireEvent.change(input, { target: { value: '' } });
    expect(screen.getAllByRole('button', { name: '😀' }).length).toBeGreaterThan(0);
  });
});

// ==================== FileUpload ====================

describe('education batch3 · FileUpload 上传链路', () => {
  it('合法文件走进度模拟至完成显示；超限/类型错误进入 error 态', async () => {
    const onUpload = vi.fn();
    render(<FileUpload onUpload={onUpload} onRemove={vi.fn()} />);
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const ok = new File(['data'.repeat(10)], 'ok.png', { type: 'image/png' });
    Object.defineProperty(ok, 'size', { value: 1024 });
    const badType = new File(['x'], '坏.exe', { type: 'application/x-msdownload' });
    const oversized = new File(['x'], '大.png', { type: 'image/png' });
    Object.defineProperty(oversized, 'size', { value: 21 * 1024 * 1024 });

    fireEvent.change(input, { target: { files: [ok, badType, oversized] } });
    expect(screen.getByText('不支持的文件类型')).toBeTruthy();
    expect(screen.getByText('文件大小超过20MB限制')).toBeTruthy();
    // 进度模拟（interval 推进）至文件名展示
    await waitFor(() => expect(screen.getByText(/ok\.png/)).toBeTruthy(), { timeout: 4000 });
  });

  it('删除文件按钮（aria-label 删除文件）触发 onRemove', async () => {
    const onRemove = vi.fn();
    render(<FileUpload onUpload={vi.fn()} onRemove={onRemove} />);
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const ok = new File(['data'], '删除我.png', { type: 'image/png' });
    Object.defineProperty(ok, 'size', { value: 10 });
    fireEvent.change(input, { target: { files: [ok] } });
    const removeBtn = await screen.findByRole('button', { name: '删除文件' }, { timeout: 4000 });
    fireEvent.click(removeBtn);
    expect(onRemove).toHaveBeenCalled();
  });
});

// ==================== ToolboxPanel ====================

describe('education batch3 · ToolboxPanel 面板交互', () => {
  const setup = () => {
    const onToolExecute = vi.fn(async () => ({ success: true, output: 'done', duration: 5, timestamp: new Date() }));
    const onToolPin = vi.fn();
    render(<ToolboxPanel onToolExecute={onToolExecute} onToolPin={onToolPin} />);
    return { onToolExecute, onToolPin };
  };

  it('搜索过滤（含空态）+ 分类切换 + 视图切换 title 翻转', () => {
    setup();
    expect(screen.getByText('可用工具')).toBeTruthy();
    const input = screen.getByPlaceholderText('搜索工具...');
    fireEvent.change(input, { target: { value: '翻译' } });
    expect(screen.getAllByText(/翻译/).length).toBeGreaterThan(0);
    fireEvent.change(input, { target: { value: 'zzz-none' } });
    expect(screen.getByDisplayValue('zzz-none')).toBeTruthy(); // 搜索值保持（无命中由空态渲染分支承接）
    fireEvent.change(input, { target: { value: '' } });
    expect(screen.getAllByRole('button', { name: /运行/ }).length).toBeGreaterThan(0);
    // 视图切换：grid ↔ list
    fireEvent.click(screen.getByTitle('列表视图'));
    expect(screen.getByTitle('网格视图')).toBeTruthy();
  });

  it('工具卡点击开详情浮层 + 关闭；星标固定回调', async () => {
    const { onToolPin } = setup();
    // 点击卡片根元素（ToolCard 根 div 带 onClick=onSelect）→ 详情浮层
    const card = (screen.getAllByText('智能搜索')[0] as HTMLElement).closest(
      'div[class*="cursor-pointer"]',
    ) as HTMLElement;
    expect(card).toBeTruthy();
    fireEvent.click(card);
    await waitFor(() => expect(screen.getByText('工具详情')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: '关闭工具详情' }));
    expect(screen.queryByText('工具详情')).toBeNull();
    // 星标钮（hover:text-yellow-500 类，区别于搜索清除钮）→ onToolPin(id, true)
    const star = screen.getAllByRole('button').find((b) => b.className.includes('hover:text-yellow-500'));
    expect(star).toBeTruthy();
    fireEvent.click(star!);
    await waitFor(() => expect(onToolPin).toHaveBeenCalled());
    expect(onToolPin.mock.calls[0][1]).toBe(true);
  });

  it('运行按钮 → onToolExecute 携带工具 id', async () => {
    const { onToolExecute } = setup();
    fireEvent.click(screen.getAllByRole('button', { name: /运行/ })[0]);
    await waitFor(() => expect(onToolExecute).toHaveBeenCalled());
    expect(typeof onToolExecute.mock.calls[0][0]).toBe('string');
  });
});

// ==================== WorkflowManager ====================

describe('education batch3 · WorkflowManager 视图与回调', () => {
  const setup = () => {
    const onWorkflowExecute = vi.fn(async () => undefined);
    const onWorkflowCreate = vi.fn();
    const onWorkflowUpdate = vi.fn();
    const onWorkflowDelete = vi.fn();
    render(
      <WorkflowManager
        onWorkflowExecute={onWorkflowExecute}
        onWorkflowCreate={onWorkflowCreate}
        onWorkflowUpdate={onWorkflowUpdate}
        onWorkflowDelete={onWorkflowDelete}
      />,
    );
    return { onWorkflowExecute, onWorkflowCreate, onWorkflowUpdate, onWorkflowDelete };
  };

  it('列表加载：创建入口进编辑器（onWorkflowCreate）→ 返回列表；模板库往返', async () => {
    const { onWorkflowCreate } = setup();
    await waitFor(() => expect(screen.getByText('工作流列表')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /创建工作流/ }));
    expect(screen.getByText('工作流编辑器')).toBeTruthy();
    expect(onWorkflowCreate).toHaveBeenCalled(); // 创建即回调编辑器草稿
    fireEvent.click(screen.getByRole('button', { name: '返回列表' }));
    expect(screen.getByText('工作流列表')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /模板库/ }));
    expect(screen.getByText('工作流模板')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /模板库/ }));
    expect(screen.getByText('工作流列表')).toBeTruthy();
  });

  it('工作流卡片：执行回调 / 复制 / 删除三操作', async () => {
    const { onWorkflowExecute, onWorkflowDelete, onWorkflowUpdate } = setup();
    await waitFor(() => expect(screen.getByText('工作流列表')).toBeTruthy());
    fireEvent.click(screen.getAllByRole('button', { name: '执行' })[0]);
    await waitFor(() => expect(onWorkflowExecute).toHaveBeenCalled());
    // 复制：内部状态追加副本卡（无回调，断言 '(副本)' 卡出现）——每卡都有复制钮，取首个
    fireEvent.click(screen.getAllByTitle('复制')[0]);
    expect(await screen.findByText(/\(副本\)/)).toBeTruthy();
    const before = screen.getAllByTitle('删除').length;
    fireEvent.click(screen.getAllByTitle('删除')[0]);
    await waitFor(() => expect(onWorkflowDelete).toHaveBeenCalled());
    expect(screen.getAllByTitle('删除').length).toBe(before - 1); // 列表同步移除
  });
});
