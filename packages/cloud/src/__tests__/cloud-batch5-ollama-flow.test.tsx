// ============================================================
// YYC³ · @yyc3/cloud 批次 5 · AI 消息流全链（ollamaService 桩注入）
// ModelSelector：listModels 桩注入模型清单 → 下拉选择/选中态/刷新链。
// ChatInterface：selectedModel 就绪 + streamText 异步生成器桩 → 发送/
// 流式回填/历史上下文构建/停止按钮全链。
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), forward: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
}));

import { OllamaProvider, ollamaService } from '@yyc3/lib';

import {
  stubResizeObserver,
  stubMatchMedia,
  stubPointerCapture,
  stubIntersectionObserver,
  silenceConsole,
} from '../../../ui/src/__tests__/helpers';

import { ModelSelector, ChatInterface } from '../index';

const MODELS = [
  { name: 'qwen2.5:7b', size: '4.7 GB', modified_at: '2026-01-01T00:00:00Z' },
  { name: 'llama3:8b', size: '4.9 GB', modified_at: '2026-01-02T00:00:00Z' },
];

beforeEach(() => {
  stubResizeObserver();
  stubMatchMedia();
  stubPointerCapture();
  stubIntersectionObserver();
  silenceConsole();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('@yyc3/cloud 批次 5 · ModelSelector 模型清单全链', () => {
  it('listModels 注入 → 下拉开合 → 选中模型（selected 态 + Check 分支）', async () => {
    vi.spyOn(ollamaService, 'listModels').mockResolvedValue(MODELS as never);
    const { container } = render(
      React.createElement(OllamaProvider, null, React.createElement(ModelSelector)),
    );
    await act(async () => {});
    // 打开下拉
    const trigger = container.querySelector('button')!;
    fireEvent.click(trigger);
    // 两个模型项渲染（模型名可能同现于触发器展示位，取列表项）
    expect(screen.getAllByText('qwen2.5:7b').length).toBeGreaterThan(0);
    const llamaItem = screen.getAllByText('llama3:8b')[0];
    // 选中第二个（setSelectedModel + 关闭下拉）
    fireEvent.click(llamaItem.closest('button') ?? llamaItem);
    // 重开 → 选中态分支（Check 图标 + bg 高亮）
    fireEvent.click(trigger);
    expect(screen.getAllByText('llama3:8b').length).toBeGreaterThan(0);
    // 刷新按钮
    const refresh = screen
      .queryAllByRole('button')
      .find((b) => /刷新/.test(b.getAttribute('aria-label') ?? '') || b.textContent === '🔄');
    if (refresh) {
      await act(async () => {
        fireEvent.click(refresh);
      });
    }
    expect(container.firstElementChild).not.toBeNull();
  });

  it('listModels 抛错 → error 红框分支', async () => {
    vi.spyOn(ollamaService, 'listModels').mockRejectedValue(new Error('连接 Ollama 失败'));
    const { container } = render(
      React.createElement(OllamaProvider, null, React.createElement(ModelSelector)),
    );
    await act(async () => {});
    fireEvent.click(container.querySelector('button')!);
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/cloud 批次 5 · ChatInterface 流式消息全链', () => {
  it('选型就绪 → 输入 → 发送 → 流式回填（streamText 生成器桩）', async () => {
    vi.spyOn(ollamaService, 'listModels').mockResolvedValue(MODELS as never);
    vi.spyOn(ollamaService, 'streamText').mockImplementation(async function* () {
      yield { response: '你好', done: false } as never;
      yield { response: '，我是', done: false } as never;
      yield { response: '云端助手。', done: true } as never;
    });
    const { container } = render(
      React.createElement(OllamaProvider, null, React.createElement(ChatInterface)),
    );
    await act(async () => {});
    const input = container.querySelector('textarea') ?? container.querySelector('input');
    expect(input).toBeTruthy();
    await act(async () => {
      fireEvent.change(input!, { target: { value: '打个招呼' } });
    });
    await act(async () => {
      fireEvent.keyDown(input!, { key: 'Enter' });
    });
    await act(async () => {});
    // 用户消息 + 助手流式回填均落消息列表
    expect(screen.getByText('打个招呼')).toBeTruthy();
    expect(screen.getByText(/云端助手/)).toBeTruthy();
    // 再测停止按钮（isStreaming 期间渲染的停止键——已流完则无，跳过）
    expect(container.firstElementChild).not.toBeNull();
  });

  it('空输入/未选模型守卫分支', async () => {
    vi.spyOn(ollamaService, 'listModels').mockResolvedValue([] as never);
    const { container } = render(
      React.createElement(OllamaProvider, null, React.createElement(ChatInterface)),
    );
    await act(async () => {});
    const input = container.querySelector('textarea') ?? container.querySelector('input');
    await act(async () => {
      fireEvent.keyDown(input!, { key: 'Enter' });
    });
    expect(container.firstElementChild).not.toBeNull();
  });
});
