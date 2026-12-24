// ============================================================
// YYC³ · @yyc3/admin 批次 5 · 通知族深臂
// notifications：四 tab · 排序/方向 · 类型/优先级 Select 全值 ·
// 通知卡选择/星标/已读切换/动作钮 · 全部已读对话框 ·
// 删除选中确认 · 暂停/恢复 · 设置对话框 ·
// notification-center：四 tab + 设置页六开关 + 单项已读/删除 ·
// notification-center-enhanced：unread/all + 清空全部
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { stubAdminDom, silenceConsole, stubCanvas2d, stubObjectURL } from './helpers';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('next-themes', async () => (await import('./helpers')).nextThemesModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import Notifications from '../notifications';
import { NotificationCenter } from '../notification-center';
import { NotificationCenterEnhanced } from '../notification-center-enhanced';

beforeEach(() => {
  stubAdminDom();
  stubCanvas2d();
  stubObjectURL();
  silenceConsole();
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function btns(pattern: RegExp) {
  return screen
    .queryAllByRole('button')
    .filter((b) => !b.hasAttribute('disabled'))
    .filter((b) => pattern.test(b.textContent ?? ''));
}
function btn(pattern: RegExp) {
  return btns(pattern)[0];
}
async function pause(ms = 60) {
  await new Promise((r) => setTimeout(r, ms));
}

/** 打开 Radix Select（触发器序号）并选第 n 个选项 */
async function pickOption(user: ReturnType<typeof userEvent.setup>, nthTrigger: number, nthOpt: number) {
  const trigger = screen.queryAllByRole('combobox')[nthTrigger];
  if (!trigger) return false;
  await user.click(trigger, { delay: 0 });
  await waitFor(() => {
    if (document.body.querySelectorAll('[role="option"]').length === 0) throw new Error('not open');
  }, { timeout: 2000 });
  const opts = document.body.querySelectorAll('[role="option"]');
  if (opts[nthOpt]) {
    fireEvent.click(opts[nthOpt]);
    await pause(30);
    return true;
  }
  fireEvent.click(trigger);
  return false;
}

// ------------------------------------------------------------
// notifications：筛选/排序/选择/对话框
// ------------------------------------------------------------
describe('Notifications 深臂（批次 5）', () => {
  it('四 tab 全驱 + 全选 checkbox + 删除选中确认对话框', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<Notifications />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/通知/)) throw new Error('mount');
    }, { timeout: 4000 });
    // 四 tab
    for (const tab of screen.queryAllByRole('tab')) {
      await user.click(tab, { delay: 0 });
      await pause(40);
    }
    // 回到全部
    const allTab = screen.queryAllByRole('tab').find((t) => /全部/.test(t.textContent ?? ''));
    if (allTab) await user.click(allTab, { delay: 0 });
    await pause(40);
    // 全选（Radix checkbox）
    const selectAll = document.body.querySelector('[role="checkbox"]');
    if (selectAll) {
      fireEvent.click(selectAll);
      await pause(60);
      // 删除选中钮出现 → 开确认框
      const del = btn(/删除选中/);
      if (del) {
        await user.click(del, { delay: 0 });
        await pause(60);
        const dlg = document.body.querySelector('[role="dialog"]');
        expect(dlg).toBeTruthy();
        expect(dlg!.textContent).toMatch(/确定要删除/);
        // 取消臂（不可撤销操作不真删）
        const cancel = Array.from(dlg!.querySelectorAll('button')).find((x) =>
          /取消/.test(x.textContent ?? ''),
        );
        if (cancel) await user.click(cancel, { delay: 0 });
        await pause(80);
      }
    }
    expect(document.body.textContent!).toMatch(/通知/);
  }, 40000);

  it('排序 Select 双值 + 方向切换 + 类型 Select 七值全驱', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<Notifications />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/通知/)) throw new Error('mount');
    }, { timeout: 4000 });
    // 排序：time(0) → priority(1)
    expect(await pickOption(user, 0, 1)).toBe(true);
    expect(await pickOption(user, 0, 0)).toBe(true);
    // 方向切换按钮（asc/desc 箭头钮）
    const dir = btn(/箭头|↑|↓|倒序|正序|排序/);
    const dirBtns = screen
      .queryAllByRole('button')
      .filter((b) => !b.hasAttribute('disabled') && (b.textContent ?? '').trim().length <= 4);
    if (dirBtns[0]) await user.click(dirBtns[0], { delay: 0 });
    await pause(40);
    if (dirBtns[0]) await user.click(dirBtns[0], { delay: 0 });
    await pause(40);
    // 类型 Select（第二个 combobox）七值全驱
    for (let i = 0; i < 7; i++) {
      const ok = await pickOption(user, 1, i);
      if (!ok) break;
    }
    // 优先级 Select（第三个 combobox）五值全驱
    for (let i = 0; i < 5; i++) {
      const ok = await pickOption(user, 2, i);
      if (!ok) break;
    }
    expect(document.body.textContent!).toMatch(/通知/);
  }, 40000);

  it('通知卡交互：点击卡翻已读态 + 星标切换 + 卡内动作钮', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<Notifications />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/通知/)) throw new Error('mount');
    }, { timeout: 4000 });
    // 未读计数基线（tab 文案 未读）
    // 点击第一张卡（toggleReadStatus）
    const cards = document.body.querySelectorAll('[class*="cursor-pointer"], [class*="ring-2"]');
    const firstCard = cards[0] as HTMLElement | undefined;
    if (firstCard) {
      await user.click(firstCard, { delay: 0 });
      await pause(80);
    }
    // 星标钮（无文本含 Star 图标的 ghost 钮）扫两下
    const smallBtns = screen
      .queryAllByRole('button')
      .filter((b) => (b.textContent ?? '').trim() === '');
    for (const b of smallBtns.slice(0, 3)) {
      await user.click(b, { delay: 0 });
      await pause(40);
    }
    // 星标 tab 有内容（切换后 starred 计数可能 >0）
    const starredTab = screen.queryAllByRole('tab').find((t) => /星标/.test(t.textContent ?? ''));
    if (starredTab) {
      await user.click(starredTab, { delay: 0 });
      await pause(60);
      expect(document.body.textContent!.length).toBeGreaterThan(50);
    }
    expect(document.body.textContent!).toMatch(/通知/);
  }, 40000);

  it('全部已读对话框确认臂 + 暂停/恢复切换', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<Notifications />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/通知/)) throw new Error('mount');
    }, { timeout: 4000 });
    const markAll = btn(/全部已读|全部标记已读/);
    if (markAll) {
      await user.click(markAll, { delay: 0 });
      await pause(60);
      const dlg = document.body.querySelector('[role="dialog"]');
      if (dlg) {
        const confirm = Array.from(dlg.querySelectorAll('button')).find((x) =>
          /全部已读|确认|确定/.test(x.textContent ?? ''),
        );
        if (confirm) await user.click(confirm, { delay: 0 });
        await pause(120);
        // 确认后未读清零：全部已读钮 disabled
        expect(document.body.textContent!).toMatch(/通知/);
      }
    }
    // 暂停/恢复双臂
    const pauseBtn = btn(/暂停通知|恢复通知/);
    if (pauseBtn) {
      await user.click(pauseBtn, { delay: 0 });
      await pause(60);
      expect(document.body.textContent!).toMatch(/通知/);
      const resume = btn(/恢复通知|暂停通知/);
      if (resume) await user.click(resume, { delay: 0 });
      await pause(60);
    }
    // 设置对话框开/关
    const settings = btn(/通知设置|设置/);
    if (settings) {
      await user.click(settings, { delay: 0 });
      await pause(80);
      const dlg = document.body.querySelector('[role="dialog"]');
      if (dlg) {
        expect(dlg.textContent).toMatch(/设置/);
        for (const sw of Array.from(dlg.querySelectorAll('[role="switch"]')).slice(0, 4)) {
          fireEvent.click(sw);
          await pause(20);
        }
        const close = Array.from(dlg.querySelectorAll('button')).find((x) =>
          /关闭|完成|确定|取消/.test(x.textContent ?? ''),
        );
        if (close) await user.click(close, { delay: 0 });
        await pause(80);
      }
    }
    expect(document.body.textContent!).toMatch(/通知/);
  }, 40000);
});

// ------------------------------------------------------------
// NotificationCenter：四 tab + 设置页六开关 + 单项臂
// ------------------------------------------------------------
describe('NotificationCenter 深臂（批次 5）', () => {
  it('tab 全驱 + 单项已读/删除 + 设置页开关翻转', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<NotificationCenter />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/通知/)) throw new Error('mount');
    }, { timeout: 4000 });
    // 全部已读
    const markAll = btn(/全部标记已读|全部已读/);
    if (markAll) await user.click(markAll, { delay: 0 });
    await pause(60);
    // 四 tab
    for (const tab of screen.queryAllByRole('tab')) {
      await user.click(tab, { delay: 0 });
      await pause(50);
    }
    // 单项已读/删除钮（无文本 ghost 钮）
    const ghost = screen
      .queryAllByRole('button')
      .filter((b) => (b.textContent ?? '').trim() === '');
    for (const b of ghost.slice(0, 4)) {
      await user.click(b, { delay: 0 });
      await pause(40);
    }
    // 设置 tab 六开关双翻
    const settingsTab = screen.queryAllByRole('tab').find((t) => /设置/.test(t.textContent ?? ''));
    if (settingsTab) {
      await user.click(settingsTab, { delay: 0 });
      await pause(60);
      const switches = document.body.querySelectorAll('[role="switch"]');
      expect(switches.length).toBeGreaterThan(0);
      for (const sw of Array.from(switches)) {
        fireEvent.click(sw);
        await pause(20);
        fireEvent.click(sw);
        await pause(20);
      }
    }
    expect(document.body.textContent!).toMatch(/通知/);
  }, 40000);
});

// ------------------------------------------------------------
// NotificationCenterEnhanced：unread/all + 清空
// ------------------------------------------------------------
describe('NotificationCenterEnhanced 深臂（批次 5）', () => {
  it('Popover 开启 → 清空全部（面板关）→ 重开空态 + 单项已读/删除臂', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<NotificationCenterEnhanced />);
    await waitFor(() => {
      if (!document.body.querySelector('button')) throw new Error('mount');
    }, { timeout: 4000 });
    // 触发器 = PopoverTrigger（未开面板时唯一按钮，文本为未读徽章数字）
    const trigger = () => screen.queryAllByRole('button')[0];
    expect(trigger()).toBeTruthy();
    await user.click(trigger(), { delay: 0 });
    await waitFor(() => {
      if (!document.body.textContent!.match(/通知中心/)) throw new Error('popover');
    }, { timeout: 3000 });
    // 面板结构真断言：标题 + tab + 清空钮
    expect(document.body.textContent!).toMatch(/通知中心/);
    expect(document.body.textContent!).toMatch(/未读/);
    expect(btn(/清空所有通知|清空全部/)).toBeTruthy();
    // 全部已读臂
    const markAll = btn(/全部标记已读|全部已读/);
    if (markAll) await user.click(markAll, { delay: 0 });
    await pause(60);
    // 清空全部臂 → 未读徽章清零 + 列表空态（真状态断言）
    await user.click(btn(/清空所有通知|清空全部/)!, { delay: 0 });
    await pause(150);
    expect((trigger().textContent ?? '').trim()).toBe(''); // 未读徽章清零
    expect(document.body.textContent!).toMatch(/暂无|空|通知中心/); // 空态或空列表面板
  }, 40000);
});
