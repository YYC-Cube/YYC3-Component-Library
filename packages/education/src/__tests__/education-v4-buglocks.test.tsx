// ============================================================
// YYC³ · @yyc3/education V4 三 bug 修复锁用例（2026-12-05 batch3）
// ① knowledge-card onClick 未挂载（根 div cursor-pointer 却无绑定）
// ② startCleanupTask setInterval 句柄丢弃（stop/shutdown 后泄漏）
// ③ adaptStrategy 吞 0（effectiveness/confidence 为 0 是合法值）
// ============================================================
import { describe, expect, it, vi, afterEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';

import { KnowledgeBase } from '../intelligent-ai-widget/knowledge-base';
import { EnhancedLearningSystem } from '../autonomous-engine/src/core/EnhancedLearningSystem';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('V4 bug#1 · KnowledgeCard onClick 挂载', () => {
  it('点击知识卡根区 → onItemClick 携带条目（修复前根 div 无绑定点击无响应）', async () => {
    const onItemClick = vi.fn();
    render(<KnowledgeBase onItemClick={onItemClick} onItemCreate={vi.fn()} onItemUpdate={vi.fn()} />);
    await waitFor(() => expect(screen.getByText('热门知识')).toBeTruthy(), { timeout: 2000 });

    // 热门区第一张卡：卡片根节点 role=button（修复补挂）；条目在热门+最新两区各一份取首个
    const card = screen.getAllByText('如何使用AI助手')[0].closest('[role="button"]') as HTMLElement;
    expect(card).not.toBeNull();
    fireEvent.click(card);
    expect(onItemClick).toHaveBeenCalledTimes(1);
    const clicked = onItemClick.mock.calls[0][0] as Record<string, unknown>;
    expect(clicked.title).toBe('如何使用AI助手');
  });

  it('键盘 Enter 在卡片根区同样触发 onItemClick（a11y 补挂）', async () => {
    const onItemClick = vi.fn();
    render(<KnowledgeBase onItemClick={onItemClick} onItemCreate={vi.fn()} onItemUpdate={vi.fn()} />);
    await waitFor(() => expect(screen.getByText('热门知识')).toBeTruthy(), { timeout: 2000 });
    const card = screen.getAllByText('如何使用AI助手')[0].closest('[role="button"]') as HTMLElement;
    fireEvent.keyDown(card, { key: 'Enter' });
    expect(onItemClick).toHaveBeenCalledTimes(1);
  });
});

describe('V4 bug#2 · startCleanupTask 定时器停机清理', () => {
  it('shutdown() 后清理定时器（vi.getTimerCount 归零）', async () => {
    vi.useFakeTimers();
    expect(vi.getTimerCount()).toBe(0);
    const system = new EnhancedLearningSystem({});
    expect(vi.getTimerCount()).toBe(1); // 构造即启动 cleanup 定时器
    await system.shutdown();
    expect(vi.getTimerCount()).toBe(0); // 修复前：句柄丢弃，永远 1 → 泄漏
  });

  it('stop() 同样清理定时器且幂等', async () => {
    vi.useFakeTimers();
    const system = new EnhancedLearningSystem({});
    await system.stop();
    expect(vi.getTimerCount()).toBe(0);
    await system.stop(); // 幂等重入不炸
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('V4 bug#3 · adaptStrategy 吞 0', () => {
  it('新建策略显式传 0：effectiveness/confidence 尊重 0 不落 0.5 缺省', async () => {
    const system = new EnhancedLearningSystem({ enableLearning: true });
    await system.adaptStrategy({ id: 'zero-strat', name: '零效策略', effectiveness: 0, confidence: 0 });
    const s = system.getStrategy('zero-strat');
    expect(s?.effectiveness).toBe(0); // 修复前 || 0.5 吞 0
    expect(s?.confidence).toBe(0);
  });

  it('更新已有策略传 0：生效（显式降效/清置信场景）', async () => {
    const system = new EnhancedLearningSystem({ enableLearning: true });
    await system.adaptStrategy({ id: 's1', name: '基线', effectiveness: 0.8, confidence: 0.9 });
    await system.adaptStrategy({ id: 's1', effectiveness: 0, confidence: 0 });
    const s = system.getStrategy('s1');
    expect(s?.effectiveness).toBe(0); // 修复前 if(x) 吞 0 保留 0.8
    expect(s?.confidence).toBe(0);
  });

  it('不传字段维持缺省 0.5 / 原值（?? 语义不误伤）', async () => {
    const system = new EnhancedLearningSystem({ enableLearning: true });
    await system.adaptStrategy({ id: 's2', name: '缺省' });
    expect(system.getStrategy('s2')?.effectiveness).toBe(0.5);

    await system.adaptStrategy({ id: 's3', name: '原值', effectiveness: 0.7 });
    await system.adaptStrategy({ id: 's3' }); // 仅触碰，不带数值
    expect(system.getStrategy('s3')?.effectiveness).toBe(0.7);
  });
});
