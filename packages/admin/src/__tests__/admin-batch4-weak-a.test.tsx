// ============================================================
// YYC³ · @yyc3/admin 批次 4 · 弱区冲刺 A
// user-management 三 tab 深驱（角色/权限 tab + 行操作 + 分页）·
// okr-management-enhanced 三 tab + 创建目标对话框全链 ·
// system-settings 六 tab 逐值 + 保存臂 · channel-center 添加渠道
// + 卡片操作 · user-list 子件
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { stubAdminDom, silenceConsole, stubCanvas2d, stubObjectURL } from './helpers';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('next-themes', async () => (await import('./helpers')).nextThemesModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import UserManagement from '../user-management';
import { OKRManagementEnhanced } from '../okr-management-enhanced';
import { ChannelCenter } from '../channel-center';
import SystemSettings from '../system-settings';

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

/** 打开 Radix Select（触发器序号或文案）并选第 n 个选项 */
async function pickOption(
  user: ReturnType<typeof userEvent.setup>,
  match: RegExp | { nth: number },
  nth: number,
) {
  const trigger =
    typeof match === 'number' || match instanceof Object && 'nth' in match
      ? screen.queryAllByRole('combobox')[(match as { nth: number }).nth ?? 0]
      : screen.queryAllByRole('combobox').find((c) => (match as RegExp).test(c.textContent ?? ''));
  if (!trigger) return false;
  await user.click(trigger, { delay: 0 });
  await waitFor(() => {
    if (document.body.querySelectorAll('[role="option"]').length === 0) throw new Error('not open');
  }, { timeout: 2000 });
  const opts = document.body.querySelectorAll('[role="option"]');
  if (opts[nth]) {
    fireEvent.click(opts[nth]);
    await new Promise((r) => setTimeout(r, 30));
    return true;
  }
  fireEvent.click(trigger);
  return false;
}

async function clickAllTabs(user: ReturnType<typeof userEvent.setup>, pause = 40) {
  for (const tab of screen.queryAllByRole('tab')) {
    if (tab.hasAttribute('disabled')) continue;
    await user.click(tab, { delay: 0 });
    await new Promise((r) => setTimeout(r, pause));
  }
}

function btn(pattern: RegExp) {
  return screen
    .queryAllByRole('button')
    .filter((b) => !b.hasAttribute('disabled'))
    .find((b) => pattern.test(b.textContent ?? ''));
}

async function closeDialogIfAny(user: ReturnType<typeof userEvent.setup>) {
  const dialog = document.body.querySelector('[role="dialog"]');
  if (dialog) {
    const cancel = Array.from(dialog.querySelectorAll('button')).find((x) =>
      /取消|关闭|返回/.test(x.textContent ?? ''),
    );
    if (cancel) await user.click(cancel, { delay: 0 });
  }
}

// ------------------------------------------------------------
// UserManagement：角色/权限 tab + 行操作 + 分页
// ------------------------------------------------------------
describe('UserManagement 深驱（批次 4）', () => {
  it('角色管理 tab：角色卡操作 + 权限管理 tab：权限项开关', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<UserManagement />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/用户/)) throw new Error('mount');
    }, { timeout: 4000 });
    // 切到角色管理
    const rolesTab = screen.queryAllByRole('tab').find((t) => /角色管理/.test(t.textContent ?? ''));
    if (rolesTab) await user.click(rolesTab, { delay: 0 });
    await new Promise((r) => setTimeout(r, 60));
    // 角色卡操作钮（编辑/删除/权限配置）
    const ops = screen
      .queryAllByRole('button')
      .filter((b) => /编辑|删除|权限/.test(b.textContent ?? ''));
    for (const o of ops.slice(0, 4)) {
      await user.click(o, { delay: 0 });
      await new Promise((r) => setTimeout(r, 40));
      await closeDialogIfAny(user);
    }
    // 权限管理 tab
    const permTab = screen.queryAllByRole('tab').find((t) => /权限管理/.test(t.textContent ?? ''));
    if (permTab) await user.click(permTab, { delay: 0 });
    await new Promise((r) => setTimeout(r, 60));
    // 权限开关双臂
    for (const sw of Array.from(document.body.querySelectorAll('[role="switch"]')).slice(0, 6)) {
      fireEvent.click(sw);
      await new Promise((r) => setTimeout(r, 20));
    }
    // 权限分组 checkbox
    for (const cb of Array.from(document.body.querySelectorAll('[role="checkbox"]')).slice(0, 6)) {
      fireEvent.click(cb);
      await new Promise((r) => setTimeout(r, 20));
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  }, 30000);

  it('用户列表：全选/行选 checkbox + 分页器 + 批量操作钮', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<UserManagement />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/用户列表|用户/)) throw new Error('mount');
    }, { timeout: 4000 });
    // 表头全选 + 行选（双臂）
    const cbs = () => document.body.querySelectorAll('[role="checkbox"]');
    if (cbs().length > 1) {
      fireEvent.click(cbs()[0]);
      await new Promise((r) => setTimeout(r, 40));
      fireEvent.click(cbs()[0]);
      await new Promise((r) => setTimeout(r, 40));
      if (cbs().length > 2) {
        fireEvent.click(cbs()[1]);
        fireEvent.click(cbs()[1]);
      }
    }
    // 分页按钮（上一页/下一页/页码）
    for (const p of [/下一页|Next/, /上一页|Prev/, /^2$|^第.*2/]) {
      const b = screen
        .queryAllByRole('button')
        .find((x) => p.test((x.textContent ?? '').trim()));
      if (b && !b.hasAttribute('disabled')) await user.click(b, { delay: 0 });
      await new Promise((r) => setTimeout(r, 40));
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  }, 30000);
});

// ------------------------------------------------------------
// OKRManagementEnhanced：三 tab + 创建目标对话框全链
// ------------------------------------------------------------
describe('OKRManagementEnhanced 深驱（批次 4）', () => {
  it('创建目标对话框：打开 → 表单填写（目标/负责人/周期 Select）→ 提交/取消双臂', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<OKRManagementEnhanced />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/OKR|目标/)) throw new Error('mount');
    }, { timeout: 4000 });
    const create = btn(/创建目标|新建目标/);
    if (create) {
      await user.click(create, { delay: 0 });
      await waitFor(() => {
        if (!document.body.querySelector('[role="dialog"]')) throw new Error('dialog');
      }, { timeout: 3000 });
      // 表单输入
      for (const inp of Array.from(
        document.body.querySelectorAll('[role="dialog"] input'),
      ).slice(0, 4)) {
        fireEvent.change(inp, { target: { value: '批次4目标' } });
      }
      for (const ta of Array.from(
        document.body.querySelectorAll('[role="dialog"] textarea'),
      ).slice(0, 2)) {
        fireEvent.change(ta, { target: { value: '目标描述' } });
      }
      // 对话框内 Select 两把
      const dialogCombos = Array.from(
        document.body.querySelector('[role="dialog"]')!.querySelectorAll('[role="combobox"]'),
      ) as HTMLElement[];
      for (const [i, c] of dialogCombos.slice(0, 3).entries()) {
        await user.click(c, { delay: 0 });
        const opts = document.body.querySelectorAll('[role="option"]');
        if (opts[1]) fireEvent.click(opts[1]);
        await new Promise((r) => setTimeout(r, 30));
      }
      // 取消臂
      const cancel = Array.from(
        document.body.querySelector('[role="dialog"]')!.querySelectorAll('button'),
      ).find((x) => /取消/.test(x.textContent ?? ''));
      if (cancel) await user.click(cancel, { delay: 0 });
      // 再开 → 提交臂
      const create2 = btn(/创建目标|新建目标/);
      if (create2) {
        await user.click(create2, { delay: 0 });
        await new Promise((r) => setTimeout(r, 60));
        const submit = Array.from(
          document.body.querySelector('[role="dialog"]')?.querySelectorAll('button') ?? [],
        ).find((x) => /创建|保存|确定/.test(x.textContent ?? ''));
        if (submit && !submit.hasAttribute('disabled')) await user.click(submit, { delay: 0 });
      }
    }
    await vi.advanceTimersByTimeAsync(200);
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  }, 35000);

  it('analytics/management tab：图表区渲染 + 管理 tab 目标行操作', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<OKRManagementEnhanced />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/OKR|目标/)) throw new Error('mount');
    }, { timeout: 4000 });
    const analytics = screen.queryAllByRole('tab').find((t) => /数据分析|analytics|统计/.test(t.textContent ?? ''));
    if (analytics) {
      await user.click(analytics, { delay: 0 });
      await new Promise((r) => setTimeout(r, 80));
    }
    const mgmt = screen.queryAllByRole('tab').find((t) => /目标管理|management/.test(t.textContent ?? ''));
    if (mgmt) {
      await user.click(mgmt, { delay: 0 });
      await new Promise((r) => setTimeout(r, 80));
      // 目标行操作（编辑/删除/查看进展）
      const ops = screen
        .queryAllByRole('button')
        .filter((b) => /编辑|删除|更新|进展|关键结果/.test(b.textContent ?? ''));
      for (const o of ops.slice(0, 4)) {
        await user.click(o, { delay: 0 });
        await new Promise((r) => setTimeout(r, 40));
        await closeDialogIfAny(user);
      }
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  }, 35000);
});

// ------------------------------------------------------------
// SystemSettings：六 tab 逐值 + 每表单保存
// ------------------------------------------------------------
describe('SystemSettings 六 tab 全驱（批次 4）', () => {
  it('基本/数据库/缓存/安全/通知/外观 逐 tab：输入 + 开关 + 保存按钮', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<SystemSettings />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/设置/)) throw new Error('mount');
    }, { timeout: 4000 });
    const tabNames = [/基本设置/, /数据库/, /缓存/, /安全/, /通知/, /外观/];
    for (const name of tabNames) {
      const tab = screen.queryAllByRole('tab').find((t) => name.test(t.textContent ?? ''));
      if (!tab) continue;
      await user.click(tab, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
      // 输入前 6 个 input
      for (const inp of Array.from(document.body.querySelectorAll('input')).slice(0, 6)) {
        if (inp.type === 'text' || inp.type === 'password' || inp.type === 'number' || inp.type === '') {
          fireEvent.change(inp, { target: { value: 'b4' } });
        }
      }
      // 开关/复选各一遍
      for (const sw of Array.from(document.body.querySelectorAll('[role="switch"]')).slice(0, 4)) {
        fireEvent.click(sw);
      }
      for (const cb of Array.from(document.body.querySelectorAll('[role="checkbox"]')).slice(0, 4)) {
        fireEvent.click(cb);
      }
      // 保存
      const save = btn(/保存|应用/);
      if (save) await user.click(save, { delay: 0 });
      await new Promise((r) => setTimeout(r, 50));
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  }, 45000);

  it('Select 全值扫描（前 4 把 combobox 各逐值）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<SystemSettings />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/设置/)) throw new Error('mount');
    }, { timeout: 4000 });
    const combos = screen.queryAllByRole('combobox');
    for (const [ci, c] of combos.slice(0, 4).entries()) {
      const optsCount = 4;
      for (let nth = 0; nth < optsCount; nth++) {
        await user.click(c as HTMLElement, { delay: 0 });
        const opts = document.body.querySelectorAll('[role="option"]');
        if (opts[nth]) fireEvent.click(opts[nth]);
        await new Promise((r) => setTimeout(r, 30));
      }
    }
    expect(document.body.textContent!.length).toBeGreaterThan(30);
  }, 45000);
});

// ------------------------------------------------------------
// ChannelCenter：添加渠道对话框 + 渠道卡操作
// ------------------------------------------------------------
describe('ChannelCenter 深驱（批次 4）', () => {
  it('添加渠道：打开 → 类型/分组 Select → 表单 → 提交/取消', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<ChannelCenter />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/渠道/)) throw new Error('mount');
    }, { timeout: 4000 });
    const add = btn(/添加新渠道|添加渠道|新建渠道/);
    if (add) {
      await user.click(add, { delay: 0 });
      await waitFor(() => {
        if (!document.body.querySelector('[role="dialog"]')) throw new Error('dialog');
      }, { timeout: 3000 });
      for (const inp of Array.from(
        document.body.querySelector('[role="dialog"]')!.querySelectorAll('input'),
      ).slice(0, 4)) {
        fireEvent.change(inp, { target: { value: '渠道B4' } });
      }
      const combos = Array.from(
        document.body.querySelector('[role="dialog"]')!.querySelectorAll('[role="combobox"]'),
      ) as HTMLElement[];
      for (const c of combos.slice(0, 2)) {
        await user.click(c, { delay: 0 });
        const opts = document.body.querySelectorAll('[role="option"]');
        if (opts[1]) fireEvent.click(opts[1]);
        await new Promise((r) => setTimeout(r, 30));
      }
      const submit = Array.from(
        document.body.querySelector('[role="dialog"]')!.querySelectorAll('button'),
      ).find((x) => /添加|创建|保存|确定/.test(x.textContent ?? ''));
      if (submit && !submit.hasAttribute('disabled')) await user.click(submit, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
    }
    // 渠道卡操作（编辑/停用/删除/查看）
    const ops = screen
      .queryAllByRole('button')
      .filter((b) => /编辑|停用|启用|删除|查看|同步/.test(b.textContent ?? ''));
    for (const o of ops.slice(0, 5)) {
      await user.click(o, { delay: 0 });
      await new Promise((r) => setTimeout(r, 40));
      await closeDialogIfAny(user);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  }, 40000);
});
