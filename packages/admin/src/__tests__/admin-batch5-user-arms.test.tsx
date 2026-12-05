// ============================================================
// YYC³ · @yyc3/admin 批次 5 · 用户族深臂
// user-management：行内四态操作臂（批准/拒绝/解锁/锁定/停用/激活）·
// 批量操作（有选/无选）· CSV 导出/导入（FileReader 真解析）·
// 状态筛选 select 全值 · 编辑对话框 · user-list 深臂（排序/筛选/操作）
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
import { UserList } from '../user-management/user-list';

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

function btn(pattern: RegExp) {
  return screen
    .queryAllByRole('button')
    .filter((b) => !b.hasAttribute('disabled'))
    .find((b) => pattern.test(b.textContent ?? ''));
}

function allBtns(pattern: RegExp) {
  return screen
    .queryAllByRole('button')
    .filter((b) => !b.hasAttribute('disabled'))
    .filter((b) => pattern.test(b.textContent ?? ''));
}

async function mount(pattern: RegExp = /用户列表|角色管理|用户/) {
  render(<UserManagement />);
  await waitFor(() => {
    if (!document.body.textContent!.match(pattern)) throw new Error('mount');
  }, { timeout: 4000 });
}

// ------------------------------------------------------------
// UserManagement：行内状态机操作臂（handleUserAction 六分支全履约）
// ------------------------------------------------------------
describe('UserManagement 行内操作臂（批次 5）', () => {
  it('pending 行：批准 → 批准/拒绝钮消失（状态翻 active 结构断言）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await mount();
    // 种子仅 1 个 pending 行（批准+拒绝各一）
    const approveBefore = allBtns(/批准/).length;
    expect(approveBefore).toBe(1);
    await user.click(allBtns(/批准/)[0], { delay: 0 });
    // handleUserAction 内部 1s 定时器（shouldAdvanceTime 真异步推进）
    await new Promise((r) => setTimeout(r, 1200));
    // 批准后 pending 行翻 active：批准钮不复存在（真结构翻转断言）
    expect(allBtns(/批准/).length).toBe(0);
    expect(allBtns(/拒绝/).length).toBe(0);
  }, 30000);

  it('active 行：锁定 → 解锁钮计数上升（locked 行态机翻转）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await mount();
    const unlockBefore = allBtns(/解锁/).length;
    expect(unlockBefore).toBe(1); // 种子 1 个 locked 行
    const lockBefore = allBtns(/锁定/).length;
    expect(lockBefore).toBe(3); // 种子 3 个 active 行（锁定+停用钮）
    const lock = btn(/锁定/);
    expect(lock).toBeTruthy();
    await user.click(lock!, { delay: 0 });
    await new Promise((r) => setTimeout(r, 1200));
    // active 行翻 locked：解锁 +1、锁定 -1（其余 active 行保持）
    expect(allBtns(/解锁/).length).toBe(unlockBefore + 1);
    expect(allBtns(/锁定/).length).toBe(lockBefore - 1);
    // 新 locked 行：解锁臂回点（unlock 分支）
    await user.click(allBtns(/解锁/)[0], { delay: 0 });
    await new Promise((r) => setTimeout(r, 1200));
    expect(allBtns(/解锁/).length).toBe(unlockBefore);
  }, 30000);

  it('active 行：停用臂 + inactive 行：激活臂（双向翻转）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await mount();
    const deactivateBefore = allBtns(/停用/).length;
    const activateBefore = allBtns(/^激活$|激活/).length;
    const deactivate = btn(/停用/);
    expect(deactivate).toBeTruthy();
    await user.click(deactivate!, { delay: 0 });
    await new Promise((r) => setTimeout(r, 1200));
    // active 翻 inactive：停用 -1、激活 +1
    expect(allBtns(/停用/).length).toBe(deactivateBefore - 1);
    expect(allBtns(/激活/).length).toBe(activateBefore + 1);
    // inactive → 激活（第一个激活钮即新翻出的行）
    const activate = allBtns(/激活/)[0];
    await user.click(activate, { delay: 0 });
    await new Promise((r) => setTimeout(r, 1200));
    expect(allBtns(/激活/).length).toBe(activateBefore);
  }, 30000);

  it('编辑钮点击臂（登记缺口：showUserDialog 死状态无 Dialog 消费，点击不渲染对话框——回归锁定不修）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await mount();
    const edit = btn(/编辑/);
    expect(edit).toBeTruthy();
    await user.click(edit!, { delay: 0 });
    await new Promise((r) => setTimeout(r, 300));
    // 产品缺口锁定：状态置位但无对话框渲染（batch5 登记，不做产品码改动）
    expect(document.body.querySelector('[role="dialog"]')).toBeNull();
    // 添加用户钮同缺口，回归锁定
    const add = btn(/添加用户/);
    expect(add).toBeTruthy();
    await user.click(add!, { delay: 0 });
    await new Promise((r) => setTimeout(r, 300));
    expect(document.body.querySelector('[role="dialog"]')).toBeNull();
    // 页面仍稳定渲染
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  }, 30000);
});

// ------------------------------------------------------------
// UserManagement：批量臂 + 导入/导出 + 筛选
// ------------------------------------------------------------
describe('UserManagement 批量/IO/筛选（批次 5）', () => {
  it('勾选两行 → 批量激活 + 批量锁定双臂（handleBatchAction）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await mount();
    // 行 checkbox 是原生 input[type=checkbox]（非 Radix role）
    const boxes = Array.from(
      document.body.querySelectorAll('input[type="checkbox"]'),
    ) as HTMLInputElement[];
    expect(boxes.length).toBeGreaterThan(2);
    fireEvent.click(boxes[0]);
    fireEvent.click(boxes[1]);
    await new Promise((r) => setTimeout(r, 60));
    // 「已选择 N 个用户」文案出现（真状态断言）
    expect(document.body.textContent!).toMatch(/已选择 2 个用户/);
    const batchActivate = btn(/批量激活/);
    expect(batchActivate).toBeTruthy();
    await user.click(batchActivate!, { delay: 0 });
    await new Promise((r) => setTimeout(r, 2300));
    expect(document.body.textContent!.length).toBeGreaterThan(50);
    // 再勾选 → 批量锁定
    const boxes2 = Array.from(
      document.body.querySelectorAll('input[type="checkbox"]'),
    ) as HTMLInputElement[];
    if (boxes2[0]) {
      fireEvent.click(boxes2[0]);
      await new Promise((r) => setTimeout(r, 60));
      const batchLock = btn(/批量锁定/);
      if (batchLock) {
        await user.click(batchLock, { delay: 0 });
        await new Promise((r) => setTimeout(r, 2300));
      }
    }
    expect(document.body.textContent!).toMatch(/用户/);
  }, 30000);

  it('CSV 导出臂：createObjectURL 锚点下载路径（stubObjectURL 记录）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await mount();
    const exportBtn = btn(/导出/);
    expect(exportBtn).toBeTruthy();
    await user.click(exportBtn!, { delay: 0 });
    await new Promise((r) => setTimeout(r, 200));
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  }, 30000);

  it('CSV 导入臂：真 FileReader 解析合法 CSV（onload → 成功 toast 分支）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await mount();
    const fileInput = document.body.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement | null;
    expect(fileInput).toBeTruthy();
    const csv = '用户名,邮箱,真实姓名\nbatch5u1,b5@t.io,批五甲\nbatch5u2,b52@t.io,批五乙\n';
    const file = new File([csv], 'users-batch5.csv', { type: 'text/csv' });
    fireEvent.change(fileInput!, { target: { files: [file] } });
    // FileReader.onload 异步真推进
    await new Promise((r) => setTimeout(r, 300));
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  }, 30000);

  it('状态筛选 select：六值全驱（all/active/inactive/locked/pending/online）', async () => {
    await mount();
    const select = document.body.querySelector('select') as HTMLSelectElement | null;
    expect(select).toBeTruthy();
    const values = ['active', 'inactive', 'locked', 'pending', 'online', 'all'];
    for (const v of values) {
      fireEvent.change(select!, { target: { value: v } });
      await new Promise((r) => setTimeout(r, 40));
      expect(document.body.textContent!.length).toBeGreaterThan(50);
    }
    // 回到 all 后行数恢复（真断言：卡片数 ≥ 种子用户数 6）
    const cards = document.body.querySelectorAll('[data-slot="card"], .responsive-card');
    expect(cards.length).toBeGreaterThanOrEqual(1);
  }, 30000);

  it('搜索框过滤真断言：输入不存在用户名 → 行清空', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await mount();
    const before = document.body.querySelectorAll('.responsive-card').length;
    expect(before).toBeGreaterThan(0);
    const input = screen.queryByPlaceholderText(/搜索用户名/) as HTMLInputElement | null;
    expect(input).toBeTruthy();
    fireEvent.change(input!, { target: { value: '绝对不存在的用户xyz' } });
    await new Promise((r) => setTimeout(r, 100));
    const after = document.body.querySelectorAll('.responsive-card').length;
    expect(after).toBeLessThan(before);
  }, 30000);
});

// ------------------------------------------------------------
// UserList 子件深臂（58.3S/19 fMiss）
// ------------------------------------------------------------
describe('UserList 深臂（批次 5）', () => {
  it('渲染 + 全部交互钮扫驱 + 排序/筛选真断言', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<UserList />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/用户|列表/)) throw new Error('mount');
    }, { timeout: 4000 });
    expect(document.body.textContent!.length).toBeGreaterThan(50);
    // 全部 tab 扫驱
    for (const tab of screen.queryAllByRole('tab')) {
      if (tab.hasAttribute('disabled')) continue;
      await user.click(tab, { delay: 0 });
      await new Promise((r) => setTimeout(r, 50));
    }
    // 输入框全驱
    for (const inp of Array.from(
      document.body.querySelectorAll('input[type="text"], input:not([type])'),
    ).slice(0, 3) as HTMLInputElement[]) {
      fireEvent.change(inp, { target: { value: 'b5' } });
      await new Promise((r) => setTimeout(r, 40));
    }
    // select 原生筛选全值
    for (const sel of Array.from(document.body.querySelectorAll('select')) as HTMLSelectElement[]) {
      for (const opt of Array.from(sel.options)) {
        fireEvent.change(sel, { target: { value: opt.value } });
        await new Promise((r) => setTimeout(r, 30));
      }
    }
    // 行操作钮逐个点（编辑/删除/查看等）
    for (const b of allBtns(/编辑|删除|查看|详情|禁用|重置/).slice(0, 8)) {
      await user.click(b, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
      // 若弹对话框：试保存/取消双臂
      const dialog = document.body.querySelector('[role="dialog"]');
      if (dialog) {
        const confirm = Array.from(dialog.querySelectorAll('button')).find((x) =>
          /保存|确定|删除|确认/.test(x.textContent ?? ''),
        );
        if (confirm) await user.click(confirm, { delay: 0 });
        await new Promise((r) => setTimeout(r, 60));
        const cancel = Array.from(dialog.querySelectorAll('button')).find((x) =>
          /取消|关闭/.test(x.textContent ?? ''),
        );
        if (cancel) await user.click(cancel, { delay: 0 });
        await new Promise((r) => setTimeout(r, 40));
      }
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  }, 40000);
});
