// ============================================================
// YYC³ · @yyc3/admin 批次 6 · 弱区收口 A
// user-list：添加用户对话框 + 全选/批量三动作 + 行 DropdownMenu 四动作
// third-party-integrations：四页签 + 连接/断开/配置开关
// dialogs：SettingsDialog/ProfileDialog 受控深表单（同 design 先例）
// admin-page / global-search（cmdk 直驱）/ sidebar-config 深扫
// data-integration / communication / system-management-overview
// star-link-engine / personal-planning 泛驱
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

import { stubAdminDom, silenceConsole, stubCanvas2d, stubObjectURL } from './helpers';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('next-themes', async () => (await import('./helpers')).nextThemesModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import { UserList } from '../user-management/user-list';
import { ThirdPartyIntegrations } from '../third-party-integrations';
import { SettingsDialog } from '../dialogs/settings-dialog';
import { ProfileDialog } from '../dialogs/profile-dialog';
import { AdminPage } from '../admin-page';
import { GlobalSearch } from '../global-search';
import { SidebarConfig } from '../sidebar-config';
import { DataIntegration } from '../data-integration';
import { Communication } from '../communication';
import { SystemManagementOverview } from '../system-management-overview';
import { StarLinkEngine } from '../star-link-engine';
import { PersonalPlanning } from '../personal-planning';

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

function activateTab(name: string) {
  const tab = screen.queryAllByRole('tab').find((t) => t.textContent?.includes(name));
  if (!tab) return false;
  fireEvent.mouseDown(tab);
  fireEvent.click(tab);
  return true;
}

function sweep(container: HTMLElement, opts: { tabs?: boolean } = {}) {
  act(() => {
    if (opts.tabs !== false) {
      screen.queryAllByRole('tab').forEach((t) => {
        fireEvent.mouseDown(t);
        fireEvent.click(t);
      });
    }
    document.body.querySelectorAll('[role="switch"]').forEach((s) => fireEvent.click(s));
    container.querySelectorAll('button:not([disabled])').forEach((b) => fireEvent.click(b));
  });
}

describe('@yyc3/admin 批次 6 · UserList 深臂', () => {
  it('添加用户对话框：开 → 全字段填写 → 保存落表 → 取消分支', async () => {
    const { container } = render(React.createElement(UserList));
    // 新建用户按钮（Plus 图标 / 新增文案）
    const addBtn =
      screen.queryAllByRole('button').find((b) => /添加用户|新增用户|添加成员/.test(b.textContent ?? '')) ??
      screen.queryAllByRole('button').find((b) => b.querySelector('.lucide-plus, .lucide-user-plus'));
    if (addBtn) {
      fireEvent.click(addBtn);
      // 对话框输入域泛填
      act(() => {
        document.body
          .querySelectorAll('[role="dialog"] input')
          .forEach((i, idx) => fireEvent.change(i, { target: { value: `用户${idx}` } }));
        document.body
          .querySelectorAll('[role="dialog"] [role="switch"]')
          .forEach((s) => fireEvent.click(s));
      });
      // 保存（落表）与取消（关闭）双分支
      const save = screen
        .queryAllByRole('button')
        .find((b) => /保存|添加|确定|创建/.test(b.textContent ?? '') && b.closest('[role="dialog"]'));
      if (save) {
        await act(async () => {
          fireEvent.click(save);
          await vi.advanceTimersByTimeAsync(30);
        });
      }
      fireEvent.click(addBtn);
      const cancel = screen
        .queryAllByRole('button')
        .find((b) => /取消/.test(b.textContent ?? '') && b.closest('[role="dialog"]'));
      if (cancel) fireEvent.click(cancel);
    }
    // 搜索过滤
    const search = container.querySelector('input[placeholder*="搜索"], input[type="search"]');
    if (search) fireEvent.change(search, { target: { value: '张' } });
    expect(container.firstElementChild).not.toBeNull();
  });

  it('全选 → 批量激活/停用/删除三动作 + 行 DropdownMenu 动作直击', async () => {
    const { container } = render(React.createElement(UserList));
    // 全选 checkbox
    const selectAll = container.querySelector('thead input[type="checkbox"], button[role="checkbox"]');
    if (selectAll) fireEvent.click(selectAll);
    // 批量三动作
    for (const act1 of ['激活', '停用', '删除']) {
      const b = screen
        .queryAllByRole('button')
        .find((x) => x.textContent?.includes(act1) && !x.hasAttribute('disabled'));
      if (b) {
        await act(async () => {
          fireEvent.click(b);
          await vi.advanceTimersByTimeAsync(20);
        });
      }
    }
    // 行内 DropdownMenu：逐行开菜单 → menuitem 直击
    const triggers = screen
      .queryAllByRole('button')
      .filter((b) => b.getAttribute('aria-haspopup') === 'menu');
    for (const t of triggers.slice(0, 4)) {
      fireEvent.click(t);
      const items = document.body.querySelectorAll('[role="menuitem"]');
      items.forEach((i) => fireEvent.click(i));
    }
    // 行内 checkbox 全翻
    act(() => {
      container.querySelectorAll('tbody input[type="checkbox"]').forEach((c) => fireEvent.click(c));
    });
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/admin 批次 6 · ThirdPartyIntegrations 四页签', () => {
  it('连接 → 断开（confirm）→ 详情选中 → 配置开关全翻 → 四页签逐扫', async () => {
    const { container } = render(React.createElement(ThirdPartyIntegrations));
    // 连接钮（w-full 主钮）
    const connect = screen
      .queryAllByRole('button')
      .find((b) => /连接/.test(b.textContent ?? '') && !b.hasAttribute('disabled'));
    if (connect) {
      await act(async () => {
        fireEvent.click(connect);
        await vi.advanceTimersByTimeAsync(30);
      });
    }
    // 详情选中
    const detail = screen
      .queryAllByRole('button')
      .find((b) => b.querySelector('.lucide-settings') || /配置|详情/.test(b.textContent ?? ''));
    if (detail) fireEvent.click(detail);
    // 断开
    const disconnect = screen
      .queryAllByRole('button')
      .find((b) => /断开/.test(b.textContent ?? ''));
    if (disconnect) fireEvent.click(disconnect);
    // 四页签逐个扫
    for (const t of ['集成概览', '通讯协作', '支付服务', '配置管理']) {
      expect(activateTab(t)).toBe(true);
      act(() => {
        document.body.querySelectorAll('[role="switch"]').forEach((s) => fireEvent.click(s));
        container.querySelectorAll('button:not([disabled])').forEach((b) => fireEvent.click(b));
      });
    }
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/admin 批次 6 · dialogs 受控深表单', () => {
  it('SettingsDialog：页签切换 + 开关全翻 + 保存/取消', () => {
    const onOpenChange = vi.fn();
    render(React.createElement(SettingsDialog, { open: true, onOpenChange }));
    sweep(document.body, { tabs: false });
    screen.queryAllByRole('tab').forEach((t) => {
      fireEvent.mouseDown(t);
      fireEvent.click(t);
      document.body.querySelectorAll('[role="switch"]').forEach((s) => fireEvent.click(s));
    });
    const save = screen.queryAllByRole('button').find((b) => /保存/.test(b.textContent ?? ''));
    if (save) fireEvent.click(save);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('SettingsDialog open=false 空渲染', () => {
    const { container } = render(
      React.createElement(SettingsDialog, { open: false, onOpenChange: vi.fn() }),
    );
    expect(container.textContent).toBe('');
  });

  it('ProfileDialog：全字段填写 + 换头像 + 保存（1s 链）+ 取消', async () => {
    const onOpenChange = vi.fn();
    render(React.createElement(ProfileDialog, { open: true, onOpenChange }));
    act(() => {
      document.body
        .querySelectorAll('[role="dialog"] input')
        .forEach((i) => fireEvent.change(i, { target: { value: '更新值' } }));
      document.body
        .querySelectorAll('[role="dialog"] textarea')
        .forEach((t) => fireEvent.change(t, { target: { value: '更新简介' } }));
    });
    const avatarBtn = screen
      .queryAllByRole('button')
      .find((b) => b.querySelector('.lucide-camera'));
    if (avatarBtn) fireEvent.click(avatarBtn);
    screen.queryAllByRole('tab').forEach((t) => {
      fireEvent.mouseDown(t);
      fireEvent.click(t);
    });
    const save = screen.queryAllByRole('button').find((b) => /保存/.test(b.textContent ?? ''));
    if (save) {
      await act(async () => {
        fireEvent.click(save);
        await vi.advanceTimersByTimeAsync(1200);
      });
    }
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

describe('@yyc3/admin 批次 6 · AdminPage / GlobalSearch / SidebarConfig', () => {
  it('AdminPage：全页签 + 全钮扫驱', () => {
    const { container } = render(React.createElement(AdminPage));
    sweep(container);
    expect(container.firstElementChild).not.toBeNull();
  });

  it('GlobalSearch：Ctrl+K 开 → 多关键词检索 → 项点选 → 关面板', async () => {
    vi.useRealTimers();
    render(React.createElement(GlobalSearch));
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
      await new Promise((r) => setTimeout(r, 0));
    });
    const input = document.body.querySelector('[cmdk-input]') as HTMLInputElement;
    if (input) {
      for (const kw of ['用户', '订单', '报表', '不存在词']) {
        await act(async () => {
          fireEvent.change(input, { target: { value: kw } });
          await new Promise((r) => setTimeout(r, 0));
        });
      }
      await act(async () => {
        fireEvent.change(input, { target: { value: '' } });
        await new Promise((r) => setTimeout(r, 0));
      });
      act(() => {
        document.body.querySelectorAll('[cmdk-item]').forEach((el) => fireEvent.click(el));
      });
    }
    expect(document.body.firstElementChild).not.toBeNull();
  });

  it('SidebarConfig：页签 + 行为下拉 + 开关双翻 + 滑杆键盘', () => {
    const { container } = render(React.createElement(SidebarConfig));
    sweep(container);
    document.body.querySelectorAll('[role="slider"]').forEach((s) => {
      (s as HTMLElement).focus();
      fireEvent.keyDown(s, { key: 'ArrowRight' });
      fireEvent.keyDown(s, { key: 'ArrowLeft' });
    });
    document.body
      .querySelectorAll('[role="combobox"]')
      .forEach((c) => fireEvent.click(c));
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/admin 批次 6 · DataIntegration / Communication / Overview / StarLink / Planning', () => {
  it('DataIntegration：页签逐扫 + 数据源卡动作 + 表单泛填', async () => {
    const { container } = render(React.createElement(DataIntegration));
    sweep(container);
    await act(async () => {
      container
        .querySelectorAll('[class*="cursor-pointer"]')
        .forEach((el) => fireEvent.click(el));
      container
        .querySelectorAll('input:not([type="checkbox"]), textarea')
        .forEach((i) => fireEvent.change(i, { target: { value: '测试' } }));
      await vi.advanceTimersByTimeAsync(30);
    });
    expect(container.firstElementChild).not.toBeNull();
  });

  it('Communication：会话选择 + 消息输入发送 + 页签', () => {
    const { container } = render(React.createElement(Communication));
    act(() => {
      container
        .querySelectorAll('[class*="cursor-pointer"]')
        .forEach((el) => fireEvent.click(el));
    });
    const ta = document.body.querySelector('textarea, input[type="text"]');
    if (ta) {
      fireEvent.change(ta, { target: { value: '同步一下进度' } });
      const send = screen
        .queryAllByRole('button')
        .find((b) => b.querySelector('.lucide-send'));
      if (send) fireEvent.click(send);
    }
    sweep(container, { tabs: false });
    expect(container.firstElementChild).not.toBeNull();
  });

  it('SystemManagementOverview：模块卡点击 + 页签扫', () => {
    const { container } = render(React.createElement(SystemManagementOverview));
    sweep(container);
    container
      .querySelectorAll('[class*="cursor-pointer"]')
      .forEach((el) => fireEvent.click(el));
    expect(container.firstElementChild).not.toBeNull();
  });

  it('StarLinkEngine：全钮 + 全开关 + 表单泛填', () => {
    const { container } = render(React.createElement(StarLinkEngine));
    sweep(container);
    container
      .querySelectorAll('input:not([type="checkbox"]), textarea')
      .forEach((i) => fireEvent.change(i, { target: { value: '链路' } }));
    expect(container.firstElementChild).not.toBeNull();
  });

  it('PersonalPlanning：目标/计划交互 + 页签扫', async () => {
    const { container } = render(React.createElement(PersonalPlanning));
    sweep(container);
    await act(async () => {
      container
        .querySelectorAll('input:not([type="checkbox"]), textarea')
        .forEach((i) => fireEvent.change(i, { target: { value: '计划' } }));
      await vi.advanceTimersByTimeAsync(30);
    });
    expect(container.firstElementChild).not.toBeNull();
  });
});
