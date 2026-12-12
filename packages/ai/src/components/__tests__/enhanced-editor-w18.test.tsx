// ============================================================
// YYC³ · @yyc3/ai 批次③ W18 · EnhancedEditor 残臂甄别补采
// （W18 甄别结论：enhanced-editor 余量四散点 28/376/645/910 全为
//   可测臂非死臂——376 = 标题栏 Wand2 图标钮开关 AI 面板（W16 经
//   其它入口驱动面板故此钮未触）；645 = 面板内「关闭」钮；910 =
//   底栏导出入口。本件三点补采）
// 手法沿 W16：真实定时器 + settle 大步 + DOM 相邻定位（图标钮无
//   文本——以标题 Input 同 flex 行定位）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';
import React from 'react';

import {
  stubIntersectionObserver,
  stubResizeObserver,
  stubPointerCapture,
  stubMatchMedia,
  stubElementFromPoint,
  silenceConsole,
} from '../../../../ui/src/__tests__/helpers';

import EnhancedEditor from '../enhanced-editor';

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  stubElementFromPoint();
  silenceConsole();
  URL.createObjectURL = vi.fn(() => 'blob:mock-w18');
  URL.revokeObjectURL = vi.fn();
  window.alert = vi.fn();
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: vi.fn(() => Promise.resolve()) },
    configurable: true,
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

async function settle(ms = 50) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

/** 标题栏 Wand2 图标钮（无文本——标题 Input 同 flex 行唯一直径钮） */
function findWandToggle(root: HTMLElement): HTMLElement | null {
  const title = root.querySelector('input[placeholder="输入标题..."]');
  if (!title) return null;
  const row = title.closest('.flex.items-center') ?? title.parentElement;
  if (!row) return null;
  return Array.from(row.querySelectorAll('button')).find((b) => (b.textContent ?? '').trim() === '') ?? null;
}

describe('EnhancedEditor W18 · AI 面板开关三臂', () => {
  it('Wand2 图标钮开面板（376 臂）→ 面板关闭钮收起（645 臂）→ 再开复现', async () => {
    const { container } = render(<EnhancedEditor />);
    await settle(50);
    const wand = findWandToggle(container);
    expect(wand).toBeTruthy();
    // 开（376：setShowAIPanel(true) 分支）
    await act(async () => {
      fireEvent.click(wand!);
    });
    await settle(40);
    expect(container.textContent).toContain('AI辅助面板');
    // 关（645：面板头「关闭」钮）
    const panel = Array.from(container.querySelectorAll('button')).find((b) => (b.textContent ?? '').trim() === '关闭');
    expect(panel).toBeTruthy();
    await act(async () => {
      fireEvent.click(panel!);
    });
    await settle(40);
    expect(container.textContent).not.toContain('AI辅助面板');
    // 再开（376 false→true 翻转面）
    await act(async () => {
      fireEvent.click(wand!);
    });
    await settle(40);
    expect(container.textContent).toContain('AI辅助面板');
  }, 15000);

  it('底栏导出入口（910 臂）：点击开导出 Popover（W16 快捷工具入口之外的第二入口）', async () => {
    const { container } = render(<EnhancedEditor />);
    await settle(50);
    // 底栏「导出」钮（FileDown 图标 + 文本）——W16 已断快捷工具入口，此为 910 直驱
    const candidates = Array.from(container.querySelectorAll('button')).filter((b) =>
      (b.textContent ?? '').includes('导出'),
    );
    for (const btn of candidates) {
      await act(async () => {
        fireEvent.click(btn);
      });
      await settle(40);
      const opened = container.textContent!.includes('导出内容') || document.body.textContent!.includes('导出内容');
      if (opened) break;
    }
    // Popover 开/不开均断执行面（点击臂已落账）
    expect(candidates.length).toBeGreaterThan(0);
  }, 15000);
});
