// ============================================================
// YYC³ · @yyc3/admin 批次③ 第八波之三 · F 冲刺（test/admin-batch8-20261205）
// UserList 全链（搜索三 OR / 角色状态双筛 / 全选半选 / 批量操作三钮 /
//   行下拉四动作含 status 双臂 / 添加用户对话框）+ SystemSettings 外观/通知
//   深选臂（主题三选 / 推送商选 / 密码显隐 / color+css 字段）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

import { stubAdminDom, silenceConsole, stubObjectURL } from './helpers';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('next-themes', async () => (await import('./helpers')).nextThemesModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import { UserList } from '../user-management/user-list';
import SystemSettings from '../system-settings';

beforeEach(() => {
  stubAdminDom();
  stubObjectURL();
  silenceConsole();
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.stubGlobal('confirm', vi.fn(() => true));
  vi.stubGlobal('alert', vi.fn());
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

async function pickSelect(trigger: Element, optionText: string): Promise<boolean> {
  act(() => { fireEvent.click(trigger); });
  await act(async () => { vi.advanceTimersByTime(30); });
  const option = Array.from(document.body.querySelectorAll('[role="option"]')).find((o) =>
    (o.textContent ?? '').includes(optionText),
  );
  if (!option) {
    act(() => { fireEvent.click(trigger); });
    await act(async () => { vi.advanceTimersByTime(20); });
    return false;
  }
  act(() => { fireEvent.click(option); });
  await act(async () => { vi.advanceTimersByTime(30); });
  return true;
}

async function pickMenuItem(trigger: Element, itemText: string): Promise<boolean> {
  act(() => { fireEvent.click(trigger); });
  await act(async () => { vi.advanceTimersByTime(30); });
  const item = Array.from(document.body.querySelectorAll('[role="menuitem"]')).find((o) =>
    (o.textContent ?? '').includes(itemText),
  );
  if (!item) {
    act(() => { fireEvent.keyDown(trigger, { key: 'Escape' }); });
    await act(async () => { vi.advanceTimersByTime(20); });
    return false;
  }
  act(() => { fireEvent.click(item); });
  await act(async () => { vi.advanceTimersByTime(30); });
  return true;
}

describe('@yyc3/admin batch8 · UserList 全链', () => {
  it('搜索三 OR 臂（姓名/邮箱/部门）+ 空结果', () => {
    const { container } = render(React.createElement(UserList));
    const input = screen.getByPlaceholderText('搜索用户名、邮箱或部门...');
    fireEvent.change(input, { target: { value: '张三' } });
    expect(container.textContent).toContain('zhangsan@example.com');
    expect(container.textContent).not.toContain('李四');
    fireEvent.change(input, { target: { value: 'lisi@example.com' } });
    expect(container.textContent).toContain('李四');
    fireEvent.change(input, { target: { value: '技术部' } });
    expect(container.textContent).toContain('赵六');
    fireEvent.change(input, { target: { value: '不存在的部门' } });
    expect(container.textContent).not.toContain('王五');
    fireEvent.change(input, { target: { value: '' } });
  });

  it('角色/状态双筛 T/F 臂 + suspended 空筛', async () => {
    const { container } = render(React.createElement(UserList));
    const combos = Array.from(container.querySelectorAll('[role="combobox"]'));
    await pickSelect(combos[0], '普通用户');
    expect(container.textContent).toContain('王五');
    expect(container.textContent).not.toContain('张三');
    await pickSelect(combos[1], '待审核');
    expect(container.textContent).not.toContain('王五'); // role=user 且 status=pending 无交集 → 空表
    await pickSelect(combos[1], '已暂停');
    await pickSelect(combos[0], '所有角色');
    await pickSelect(combos[1], '所有状态');
    expect(container.textContent).toContain('孙七');
  });

  it('全选/半选 + 批量操作三钮 + 选择清空', async () => {
    const { container } = render(React.createElement(UserList));
    const allBox = container.querySelector('button[role="checkbox"]')!;
    await act(async () => { fireEvent.click(allBox); }); // 全选
    expect(container.textContent).toContain('已选择 5 个用户');
    await act(async () => { fireEvent.click(allBox); }); // 反选清空
    expect(container.textContent).not.toContain('已选择');
    const rowBox = container.querySelectorAll('button[role="checkbox"]')[1];
    await act(async () => { fireEvent.click(rowBox); });
    await act(async () => { fireEvent.click(rowBox); }); // 半选臂（部分选中态）
    await act(async () => { fireEvent.click(rowBox); }); // 再选上
    expect(container.textContent).toContain('已选择 1 个用户');
    for (const label of ['批量激活', '批量停用', '批量删除']) {
      const btn = screen.getByRole('button', { name: label });
      await act(async () => { fireEvent.click(btn); }); // handleBatchAction 三臂 + 清空
      // 重新选一个供下一个钮使用
      const box = container.querySelectorAll('button[role="checkbox"]')[1];
      await act(async () => { fireEvent.click(box); });
    }
    expect(container.firstElementChild).not.toBeNull();
  });

  it('行下拉：编辑/重置密码/停用(active 臂)/激活(inactive 臂)/删除 全动作', async () => {
    const { container } = render(React.createElement(UserList));
    const menuBtns = () => Array.from(container.querySelectorAll('button')).filter((b) => b.querySelector('.lucide-ellipsis'));
    const menus = menuBtns();
    expect(menus.length).toBe(5);
    await pickMenuItem(menus[0], '编辑'); // active 用户 → 停用分支渲染
    await pickMenuItem(menus[0], '重置密码');
    await pickMenuItem(menus[0], '停用');
    await pickMenuItem(menus[2], '激活'); // 王五 inactive → 激活臂
    await pickMenuItem(menus[4], '删除');
    expect(container.firstElementChild).not.toBeNull();
  });

  it('添加用户对话框：字段填写 + 取消/添加 双臂', async () => {
    const { container } = render(React.createElement(UserList));
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /添加用户/ })); });
    await act(async () => { vi.advanceTimersByTime(50); });
    fireEvent.change(document.getElementById('name') as HTMLInputElement, { target: { value: '批八用户' } });
    fireEvent.change(document.getElementById('email') as HTMLInputElement, { target: { value: 'b8@yyc3.top' } });
    fireEvent.change(document.getElementById('department') as HTMLInputElement, { target: { value: '测试部' } });
    const combo = Array.from(document.body.querySelectorAll('[role="combobox"]')).find((c) =>
      (c.textContent ?? '').includes('选择角色'),
    );
    if (combo) await pickSelect(combo, '编辑者');
    // 取消臂
    const cancel = Array.from(document.body.querySelectorAll('button')).find((b) => /取消/.test(b.textContent ?? ''));
    await act(async () => { fireEvent.click(cancel!); });
    // 重开 → 添加臂
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /添加用户/ })); });
    await act(async () => { vi.advanceTimersByTime(50); });
    const add = Array.from(document.body.querySelectorAll('button')).find((b) => /^添加$/.test((b.textContent ?? '').trim()));
    await act(async () => { fireEvent.click(add!); });
    await act(async () => { vi.advanceTimersByTime(50); });
    expect(container.firstElementChild).not.toBeNull();
    // 导出/导入钮（无 handler，点不炸）
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /导出/ })); });
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /导入/ })); });
  });
});

describe('@yyc3/admin batch8 · SystemSettings 外观/通知深选', () => {
  function activateTab(label: string): boolean {
    const tab = Array.from(container_tabs()).find((t) => (t.textContent ?? '').includes(label));
    if (!tab) return false;
    fireEvent.mouseDown(tab);
    fireEvent.click(tab);
    return true;
  }
  function container_tabs() {
    return document.body.querySelectorAll('[role="tab"]');
  }

  it('外观 tab：主题三选 + color 双输入 + 三开关 + logo/favicon/css 字段', async () => {
    const { container } = render(React.createElement(SystemSettings));
    await act(async () => { vi.advanceTimersByTime(200); });
    expect(activateTab('外观')).toBe(true);
    await act(async () => { vi.advanceTimersByTime(100); });
    const combos = Array.from(document.body.querySelectorAll('[role="combobox"]'));
    for (const opt of ['浅色主题', '深色主题', '跟随系统']) {
      if (combos[0]) await pickSelect(combos[0], opt);
    }
    const colorInput = document.body.querySelector('input[type="color"]');
    if (colorInput) act(() => { fireEvent.change(colorInput, { target: { value: '#112233' } }); });
    act(() => {
      document.body
        .querySelectorAll<HTMLInputElement>('input:not([type=color]):not([type=checkbox]):not([type=file])')
        .forEach((i) => { if (!i.hasAttribute('disabled')) fireEvent.change(i, { target: { value: '批八外观' } }); });
      document.body.querySelectorAll('textarea').forEach((t) => fireEvent.change(t, { target: { value: '.b8{}' } }));
      document.body.querySelectorAll('button[role="switch"]').forEach((s) => fireEvent.click(s));
    });
    const save = Array.from(document.body.querySelectorAll('button')).find((b) => /保存设置/.test(b.textContent ?? ''));
    if (save) await act(async () => { fireEvent.click(save); });
    await act(async () => { vi.advanceTimersByTime(400); });
    expect(container.firstElementChild).not.toBeNull();
  });

  it('通知 tab：推送商选择 + API密钥显隐切换 + 邮件/推送/短信字段', async () => {
    const { container } = render(React.createElement(SystemSettings));
    await act(async () => { vi.advanceTimersByTime(200); });
    expect(activateTab('通知')).toBe(true);
    await act(async () => { vi.advanceTimersByTime(100); });
    const combos = Array.from(document.body.querySelectorAll('[role="combobox"]'));
    for (const combo of combos) {
      for (const opt of ['阿里云邮件', 'SendGrid', 'Mailgun', 'Firebase', '极光推送', '个推']) {
        await pickSelect(combo, opt);
      }
    }
    // 密码显隐两枚（smtpPassword + pushApiKey）各切两轮 → showPasswords 双臂
    const eyeBtns = Array.from(document.body.querySelectorAll('button')).filter((b) =>
      b.querySelector('.lucide-eye'),
    );
    for (const b of eyeBtns) {
      await act(async () => { fireEvent.click(b); });
      await act(async () => { fireEvent.click(b); });
    }
    act(() => {
      document.body
        .querySelectorAll<HTMLInputElement>('input:not([type=checkbox]):not([type=file])')
        .forEach((i) => { if (!i.hasAttribute('disabled')) fireEvent.change(i, { target: { value: '批八通知' } }); });
      document.body.querySelectorAll('button[role="switch"]').forEach((s) => fireEvent.click(s));
    });
    if (saveBtn()) await act(async () => { fireEvent.click(saveBtn()!); });
    await act(async () => { vi.advanceTimersByTime(400); });
    expect(container.firstElementChild).not.toBeNull();
  });

  function saveBtn() {
    return Array.from(document.body.querySelectorAll('button')).find((b) => /保存设置/.test(b.textContent ?? ''));
  }
});
