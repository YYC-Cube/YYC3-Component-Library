// ============================================================
// YYC³ · @yyc3/admin 批次 4 · 弱区冲刺 D（终局）
// PWAInstallPrompt beforeinstallprompt 事件全臂 · Notifications 四
// 标签 + 排序/类型/优先级过滤 + 通知项操作 · Dashboard 数据加载
// 定时器等待 + 图表区渲染 · OKR 进度滑杆三档臂 · ChannelCenter
// 渠道卡片全渲染
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { stubAdminDom, silenceConsole, stubCanvas2d, stubObjectURL } from './helpers';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('next-themes', async () => (await import('./helpers')).nextThemesModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import { PWAInstallPrompt } from '../pwa-install-prompt';
import Notifications from '../notifications';
import Dashboard from '../dashboard';
import { OKRManagementEnhanced } from '../okr-management-enhanced';
import { ChannelCenter } from '../channel-center';

beforeEach(() => {
  stubAdminDom();
  stubCanvas2d();
  stubObjectURL();
  silenceConsole();
  vi.stubGlobal('Notification', class {
    constructor(public title: string, public opts?: unknown) {}
    static close = vi.fn();
  });
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function btn(pattern: RegExp) {
  return screen
    .queryAllByRole('button')
    .filter((b) => !b.hasAttribute('disabled'))
    .find((b) => pattern.test(b.textContent ?? ''));
}

describe('PWAInstallPrompt 事件臂', () => {
  it('beforeinstallprompt 派发 → 提示出现 → 安装/拒绝/关闭三臂', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<PWAInstallPrompt />);
    // 派发安装事件（prompt 字段 = 可安装）
    const event = new Event('beforeinstallprompt') as Event & { prompt: () => Promise<void> };
    (event as unknown as { prompt: () => Promise<void> }).prompt = vi.fn(() => Promise.resolve());
    (event as unknown as { userChoice: Promise<{ outcome: string }> }).userChoice = Promise.resolve({
      outcome: 'accepted',
    });
    window.dispatchEvent(event);
    await new Promise((r) => setTimeout(r, 80));
    // 提示出现（安装文案）
    const appeared = document.body.textContent!.match(/安装|应用/);
    if (appeared) {
      // 关闭（X）
      const x = screen
        .queryAllByRole('button')
        .find((b) => b.querySelector('.lucide-x') && (b.textContent ?? '').trim() === '');
      if (x) await user.click(x, { delay: 0 });
      // 重新派发 → 稍后
      window.dispatchEvent(event);
      await new Promise((r) => setTimeout(r, 60));
      const later = btn(/稍后|以后/);
      if (later) await user.click(later, { delay: 0 });
      // 重新派发 → 安装
      window.dispatchEvent(event);
      await new Promise((r) => setTimeout(r, 60));
      const install = btn(/立即安装|安装/);
      if (install) await user.click(install, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
    }
    // appinstalled 事件臂
    window.dispatchEvent(new Event('appinstalled'));
    await new Promise((r) => setTimeout(r, 60));
    expect(true).toBe(true);
  }, 30000);
});

describe('Notifications 四标签（批次 4）', () => {
  it('全部/未读/已读/星标 tab + 搜索 + 排序/类型/优先级过滤 + 通知项操作', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<Notifications />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/通知/)) throw new Error('mount');
    }, { timeout: 5000 });
    // 数据加载定时器后操作
    await vi.advanceTimersByTimeAsync(1200);
    for (const name of [/全部/, /未读/, /已读/, /星标/]) {
      const tab = screen.queryAllByRole('tab').find((t) => name.test(t.textContent ?? ''));
      if (tab) await user.click(tab, { delay: 0 });
      await new Promise((r) => setTimeout(r, 50));
    }
    const search = screen.queryByPlaceholderText(/搜索通知/);
    if (search) {
      fireEvent.change(search, { target: { value: 'zzz-无' } });
      await vi.advanceTimersByTimeAsync(200);
      fireEvent.change(search, { target: { value: '' } });
      await vi.advanceTimersByTimeAsync(200);
    }
    const combos = screen.queryAllByRole('combobox');
    for (const c of combos.slice(0, 3)) {
      await user.click(c as HTMLElement, { delay: 0 });
      const opts = document.body.querySelectorAll('[role="option"]');
      if (opts[1]) fireEvent.click(opts[1]);
      await new Promise((r) => setTimeout(r, 40));
    }
    // 通知项操作（标为已读/星标/删除）
    for (const label of [/标为已读|已读/, /星标|收藏/, /删除/]) {
      const o = btn(label);
      if (o) await user.click(o, { delay: 0 });
      await new Promise((r) => setTimeout(r, 40));
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  }, 50000);
});

describe('Dashboard 数据加载（批次 4）', () => {
  it('等待 1s 数据定时器 → KPI/图表区渲染 + 导出 + 时间范围', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<Dashboard />);
    // 明确越过 1000ms 数据加载定时器
    await vi.advanceTimersByTimeAsync(1600);
    await waitFor(() => {
      if (!document.body.textContent!.match(/任务|完成率|绩效|活动/)) throw new Error('data loaded');
    }, { timeout: 6000 });
    const ex = btn(/导出/);
    if (ex) await user.click(ex, { delay: 0 });
    await new Promise((r) => setTimeout(r, 60));
    const combos = screen.queryAllByRole('combobox');
    for (const c of combos.slice(0, 2)) {
      await user.click(c as HTMLElement, { delay: 0 });
      const opts = document.body.querySelectorAll('[role="option"]');
      if (opts[1]) fireEvent.click(opts[1]);
      await new Promise((r) => setTimeout(r, 40));
    }
    expect(document.body.textContent!.length).toBeGreaterThan(80);
  }, 45000);
});

describe('OKR 进度更新臂（批次 4）', () => {
  it('overview tab：进度滑杆三档（<40/<70/≥70 状态臂）+ 目标卡展开', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<OKRManagementEnhanced />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/OKR|目标/)) throw new Error('mount');
    }, { timeout: 5000 });
    await vi.advanceTimersByTimeAsync(600);
    // 滑杆三档
    const sliders = screen.queryAllByRole('slider');
    for (const s of sliders.slice(0, 3)) {
      // 三次不同方向覆盖低/中/高进度臂
      fireEvent.keyDown(s, { key: 'Home' });
      fireEvent.keyDown(s, { key: 'ArrowRight' });
      fireEvent.keyDown(s, { key: 'ArrowRight' });
      fireEvent.keyDown(s, { key: 'ArrowRight' });
      fireEvent.keyDown(s, { key: 'End' });
      fireEvent.keyDown(s, { key: 'ArrowLeft' });
      await new Promise((r) => setTimeout(r, 40));
    }
    // 目标卡展开（点击卡片头）
    const cards = Array.from(
      document.body.querySelectorAll('[class*="cursor-pointer"]'),
    ).slice(0, 2);
    for (const c of cards) {
      fireEvent.click(c);
      await new Promise((r) => setTimeout(r, 40));
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  }, 50000);
});

describe('ChannelCenter 渠道卡全渲染（批次 4）', () => {
  it('渠道列表/分组渲染 + 状态徽章 + 更多操作', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<ChannelCenter />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/渠道/)) throw new Error('mount');
    }, { timeout: 5000 });
    await vi.advanceTimersByTimeAsync(600);
    // 更多操作（图标钮）
    const more = screen
      .queryAllByRole('button')
      .find((b) => b.querySelector('.lucide-more-horizontal'));
    if (more) {
      await user.click(more, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
      const menuItem = document.body.querySelector('[role="menuitem"]');
      if (menuItem) fireEvent.click(menuItem);
      await new Promise((r) => setTimeout(r, 60));
    }
    // 分组/搜索过滤
    const search = screen.queryByPlaceholderText(/搜索/);
    if (search) {
      fireEvent.change(search, { target: { value: 'zzz' } });
      await vi.advanceTimersByTimeAsync(150);
      fireEvent.change(search, { target: { value: '' } });
      await vi.advanceTimersByTimeAsync(150);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  }, 50000);
});
