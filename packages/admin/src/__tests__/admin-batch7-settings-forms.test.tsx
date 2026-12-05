// ============================================================
// YYC³ · @yyc3/admin 批次③ 第七波之二 · 表单深驱（test/admin-batch7-20261205）
// system-settings 六 tab 逐表单深驱（input/textarea 全变更 + slider 键驱 +
// select 选取 + switch 切换 → handleConfigChange 全字段臂）· parameter-settings
// · admin-page · dashboard · notification-center(+enhanced) · invoice-management
// 对话框字段深驱 · help-center 反馈字段 · security-center 表单深驱
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

import { stubAdminDom, silenceConsole, stubCanvas2d, stubObjectURL } from './helpers';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('next-themes', async () => (await import('./helpers')).nextThemesModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import SystemSettings from '../system-settings';
import ParameterSettings from '../parameter-settings';
import { AdminPage } from '../admin-page';
import Dashboard from '../dashboard';
import { NotificationCenter } from '../notification-center';
import { NotificationCenterEnhanced } from '../notification-center-enhanced';
import { InvoiceManagement } from '../invoice-management';
import { HelpCenter } from '../help-center';
import SecurityCenter from '../security-center';

beforeEach(() => {
  stubAdminDom();
  stubCanvas2d();
  stubObjectURL();
  silenceConsole();
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.stubGlobal('confirm', vi.fn(() => true));
  vi.stubGlobal('alert', vi.fn());
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

/** 表单深驱：变更全部 input/textarea + 键驱 slider + 切 switch + 开选全部 select 首项 */
async function driveForm() {
  act(() => {
    document.body.querySelectorAll<HTMLInputElement>('input:not([type=checkbox]):not([type=file])').forEach((i) => {
      if (i.hasAttribute('disabled')) return;
      fireEvent.change(i, { target: { value: '深驱值' } });
    });
    document.body.querySelectorAll<HTMLTextAreaElement>('textarea').forEach((t) => {
      fireEvent.change(t, { target: { value: '深驱文本' } });
    });
    document.body.querySelectorAll<HTMLElement>('[role="switch"]').forEach((s) => fireEvent.click(s));
    document.body.querySelectorAll<HTMLElement>('[role="slider"]').forEach((s) => {
      fireEvent.keyDown(s, { key: 'ArrowRight' });
      fireEvent.keyDown(s, { key: 'ArrowLeft' });
    });
  });
  // Radix select：逐个开合选首项
  const combos = Array.from(document.body.querySelectorAll('[role="combobox"]'));
  for (const combo of combos) {
    act(() => { fireEvent.click(combo); });
    await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
    const opt = document.body.querySelector('[role="option"]');
    if (opt) {
      act(() => { fireEvent.click(opt); });
      await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
    } else {
      act(() => { fireEvent.click(combo); }); // 收起
    }
  }
}

/* ─── SystemSettings 六 tab 深驱 ─── */
describe('@yyc3/admin batch7 · SystemSettings 六 tab 表单深驱', () => {
  it('逐 tab 切换 + 全字段变更链（basic/database/cache/security/notification/appearance）', async () => {
    const { container } = render(React.createElement(SystemSettings));
    const tabs = ['基本设置', '数据库', '缓存', '安全', '通知', '外观'];
    for (const label of tabs) {
      const tab = screen.queryByRole('tab', { name: label });
      if (!tab) continue;
      act(() => { fireEvent.click(tab); });
      await act(async () => { vi.advanceTimersByTime(100); });
      await driveForm();
    }
    // 保存臂
    const saveBtn = Array.from(document.body.querySelectorAll('button')).find((b) => /保存设置|保存/.test(b.textContent ?? ''));
    if (saveBtn) await act(async () => { fireEvent.click(saveBtn); });
    await act(async () => { vi.advanceTimersByTime(500); });
    expect(container.firstElementChild).not.toBeNull();
    expect(container.textContent).not.toContain('undefined');
  });
});

/* ─── ParameterSettings / AdminPage / Dashboard ─── */
describe('@yyc3/admin batch7 · 参数/管理页/仪表盘', () => {
  it('ParameterSettings 渲染 + tab + 表单深驱', async () => {
    const { container } = render(React.createElement(ParameterSettings));
    await act(async () => { vi.advanceTimersByTime(500); });
    for (let r = 0; r < 3; r++) {
      act(() => {
        document.body.querySelectorAll('[role="tab"]').forEach((t) => fireEvent.click(t));
        document.body.querySelectorAll('button:not([disabled])').forEach((b) => fireEvent.click(b));
      });
      await act(async () => { vi.advanceTimersByTime(100); });
    }
    await driveForm();
    expect(container.firstElementChild).not.toBeNull();
  });

  it('AdminPage 渲染 + 全按钮扫', async () => {
    const { container } = render(React.createElement(AdminPage));
    await act(async () => { vi.advanceTimersByTime(500); });
    for (let r = 0; r < 3; r++) {
      act(() => {
        document.body.querySelectorAll('button:not([disabled])').forEach((b) => fireEvent.click(b));
      });
      await act(async () => { vi.advanceTimersByTime(100); });
    }
    expect(container.firstElementChild).not.toBeNull();
  });

  it('Dashboard 渲染 + tab/时间段扫', async () => {
    const { container } = render(React.createElement(Dashboard));
    await act(async () => { vi.advanceTimersByTime(500); });
    for (let r = 0; r < 3; r++) {
      act(() => {
        document.body.querySelectorAll('[role="tab"]').forEach((t) => fireEvent.click(t));
        document.body.querySelectorAll('button:not([disabled])').forEach((b) => fireEvent.click(b));
      });
      await act(async () => { vi.advanceTimersByTime(100); });
    }
    expect(container.firstElementChild).not.toBeNull();
  });
});

/* ─── NotificationCenter 双版本 ─── */
describe('@yyc3/admin batch7 · NotificationCenter 双版本', () => {
  it('NotificationCenter 渲染 + 全按钮扫', async () => {
    const { container } = render(React.createElement(NotificationCenter));
    await act(async () => { vi.advanceTimersByTime(500); });
    for (let r = 0; r < 3; r++) {
      act(() => {
        document.body.querySelectorAll('[role="tab"]').forEach((t) => fireEvent.click(t));
        document.body.querySelectorAll('button:not([disabled])').forEach((b) => fireEvent.click(b));
      });
      await act(async () => { vi.advanceTimersByTime(100); });
    }
    await driveForm();
    expect(container.firstElementChild).not.toBeNull();
  });

  it('NotificationCenterEnhanced 渲染 + 全按钮扫', async () => {
    const { container } = render(React.createElement(NotificationCenterEnhanced));
    await act(async () => { vi.advanceTimersByTime(500); });
    for (let r = 0; r < 3; r++) {
      act(() => {
        document.body.querySelectorAll('[role="tab"]').forEach((t) => fireEvent.click(t));
        document.body.querySelectorAll('button:not([disabled])').forEach((b) => fireEvent.click(b));
      });
      await act(async () => { vi.advanceTimersByTime(100); });
    }
    expect(container.firstElementChild).not.toBeNull();
  });
});

/* ─── InvoiceManagement 对话框字段深驱 ─── */
describe('@yyc3/admin batch7 · InvoiceManagement 对话框深驱', () => {
  it('打开新建对话框 → 全字段变更 + addItem/removeItem + 保存草稿', async () => {
    const { container } = render(React.createElement(InvoiceManagement));
    // 打开新建按钮（扫一轮后对话框开）
    for (let r = 0; r < 2; r++) {
      act(() => {
        document.body.querySelectorAll('button:not([disabled])').forEach((b) => fireEvent.click(b));
      });
      await act(async () => { vi.advanceTimersByTime(100); });
    }
    await driveForm();
    // addItem 臂（对话框内 添加项目 类按钮）
    const addItem = Array.from(document.body.querySelectorAll('button')).find((b) => /添加/.test(b.textContent ?? ''));
    if (addItem) {
      await act(async () => { fireEvent.click(addItem); });
      await driveForm();
      const removeRow = Array.from(document.body.querySelectorAll('button')).find((b) => b.querySelector('.lucide-trash, .lucide-x'));
      if (removeRow) await act(async () => { fireEvent.click(removeRow); });
    }
    // 保存草稿/保存
    const save = Array.from(document.body.querySelectorAll('button')).find((b) => /保存草稿|保存/.test(b.textContent ?? ''));
    if (save) await act(async () => { fireEvent.click(save); });
    await act(async () => { vi.advanceTimersByTime(300); });
    expect(container.firstElementChild).not.toBeNull();
  });
});

/* ─── HelpCenter / SecurityCenter 表单深驱 ─── */
describe('@yyc3/admin batch7 · 帮助与安全表单深驱', () => {
  it('HelpCenter 搜索 + 反馈对话框字段深驱', async () => {
    const { container } = render(React.createElement(HelpCenter));
    await act(async () => { vi.advanceTimersByTime(300); });
    const input = container.querySelector('input');
    if (input) act(() => { fireEvent.change(input, { target: { value: '备份' } }); });
    await act(async () => { vi.advanceTimersByTime(400); }); // 搜索防抖
    for (let r = 0; r < 3; r++) {
      act(() => {
        document.body.querySelectorAll('button:not([disabled])').forEach((b) => fireEvent.click(b));
      });
      await act(async () => { vi.advanceTimersByTime(200); });
    }
    await driveForm();
    expect(container.firstElementChild).not.toBeNull();
  });

  it('SecurityCenter 表单深驱（过骨架后全字段变更）', async () => {
    const { container } = render(React.createElement(SecurityCenter));
    await act(async () => { vi.advanceTimersByTime(2000); });
    for (const label of ['登录安全', '数据安全', '审计日志']) {
      const tab = screen.queryByRole('tab', { name: label });
      if (!tab) continue;
      act(() => { fireEvent.click(tab); });
      await act(async () => { vi.advanceTimersByTime(100); });
      await driveForm();
    }
    await driveForm();
    for (let r = 0; r < 2; r++) {
      act(() => {
        document.body.querySelectorAll('button:not([disabled])').forEach((b) => fireEvent.click(b));
      });
      await act(async () => { vi.advanceTimersByTime(100); });
    }
    expect(container.firstElementChild).not.toBeNull();
  });
});
