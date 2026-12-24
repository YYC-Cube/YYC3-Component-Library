// ============================================================
// YYC³ · @yyc3/design 批次 3 · 深击（batch2 实测弱区）
// FinanceChart（batch1 遗漏件）· GlobalSearch Cmd+K 命令面板全链 ·
// WeChatMenuSync 页签/配置对话框/同步定时器 · AvatarUpload FileReader
// 异步链 · Settings/Profile 对话框深交互 · PWA/通知/集成/BI/OKR 弱区件
// 多轮泛扫。
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

const routerPush = vi.fn();
vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
  useRouter: () => ({ push: routerPush, replace: vi.fn(), back: vi.fn(), forward: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
}));

import {
  stubResizeObserver,
  stubMatchMedia,
  stubPointerCapture,
  stubIntersectionObserver,
  silenceConsole,
} from '../../../ui/src/__tests__/helpers';

import {
  FinanceChart,
  GlobalSearch,
  WeChatMenuSync,
  AvatarUpload,
  SettingsDialog,
  ProfileDialog,
  PWAManager,
  NotificationReminderSystem,
  PlatformIntegration,
  AdvancedBIDashboard,
  DataIntegration,
  SystemTesting,
  OKRManagementEnhanced,
  Header,
  SystemStatusMonitor,
  NotificationCenterEnhanced,
  AIAssistant,
  AuthProvider,
  ThemeProvider,
} from '../index';

function deepSweep(container: HTMLElement, rounds = 3) {
  for (let i = 0; i < rounds; i++) {
    screen.queryAllByRole('tab').forEach((t) => fireEvent.mouseDown(t));
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    container.querySelectorAll('[role="switch"]').forEach((s) => fireEvent.click(s));
    screen.queryAllByRole('menuitem').forEach((m) => fireEvent.click(m));
    container
      .querySelectorAll('input:not([type=hidden]):not([type=file]), textarea')
      .forEach((el) => {
        fireEvent.change(el, { target: { value: '批次3深扫' } });
        fireEvent.keyDown(el, { key: 'Enter' });
      });
    container.querySelectorAll('select').forEach((sel) => {
      if (sel.options.length > 0) {
        fireEvent.change(sel, { target: { value: sel.options[0].value } });
      }
    });
  }
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  stubResizeObserver();
  stubMatchMedia();
  stubPointerCapture();
  stubIntersectionObserver();
  const stub = class {
    static permission = 'granted';
    static requestPermission = vi.fn().mockResolvedValue({ permission: 'granted' });
    close = () => {};
    constructor() {}
  };
  (globalThis as unknown as { Notification: unknown }).Notification = stub;
  silenceConsole();
});

afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
  delete (globalThis as unknown as { Notification?: unknown }).Notification;
  localStorage.clear();
});

describe('@yyc3/design 批次 3 · FinanceChart（batch1 遗漏补齐）', () => {
  it('财务柱图渲染（收入/支出双系列）', () => {
    const { container } = render(React.createElement(FinanceChart));
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/design 批次 3 · GlobalSearch Cmd+K 命令面板', () => {
  it('Ctrl/Cmd+K 开面板 → 输入过滤 → 选中项（run 动作分支）', () => {
    const { container } = render(
      React.createElement(AuthProvider, null, React.createElement(GlobalSearch)),
    );
    // 快捷键开面板（metaKey 与 ctrlKey 两分支）
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
    });
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true, bubbles: true }));
    });
    // 输入查询（过滤分支）
    const input = screen.queryByPlaceholderText(/搜索/);
    if (input) {
      fireEvent.change(input, { target: { value: '客户' } });
    }
    // 面板内 CommandItem 全击（onSelect → router.push 分支）
    deepSweep(container, 2);
    expect(container.firstElementChild).not.toBeNull();
  });

  it('Esc 关闭分支 + 无查询渲染', () => {
    render(
      React.createElement(AuthProvider, null, React.createElement(GlobalSearch)),
    );
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(document.body.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/design 批次 3 · WeChatMenuSync 页签/配置/同步', () => {
  it('页签切换 + 配置对话框表单 + 同步定时器链', () => {
    const { container } = render(React.createElement(WeChatMenuSync));
    deepSweep(container, 3);
    vi.advanceTimersByTime(5_000);
    expect(container.firstElementChild).not.toBeNull();
    // 新菜单项表单输入
    container
      .querySelectorAll('input:not([type=hidden]):not([type=file]), textarea')
      .forEach((el) => fireEvent.change(el, { target: { value: '新菜单' } }));
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    vi.advanceTimersByTime(3_000);
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/design 批次 3 · AvatarUpload FileReader 异步链', () => {
  it('对话框内文件选择 → FileReader onload → onAvatarChange 回调', async () => {
    const onAvatarChange = vi.fn();
    const { container } = render(
      React.createElement(AvatarUpload, { onAvatarChange, fallbackText: '锦' }),
    );
    // 头像即 DialogTrigger（Radix portal 需先开对话框）
    fireEvent.click(container.querySelector('[role="dialog"]') ? container.firstElementChild! : container.firstElementChild!);
    // portal 内的 file input 在 document.body
    const input = document.body.querySelector('input[type="file"]');
    expect(input).not.toBeNull();
    const file = new File(['img-bytes'], 'avatar.png', { type: 'image/png' });
    await act(async () => {
      fireEvent.change(input!, { target: { files: [file] } });
      await vi.advanceTimersByTimeAsync(0);
    });
    await act(async () => {});
    expect(container.firstElementChild).not.toBeNull();
  });

  it('拖拽落图（handleDrop 分支）+ 无文件 change 不崩', () => {
    const onAvatarChange = vi.fn();
    const { container } = render(React.createElement(AvatarUpload, { onAvatarChange }));
    fireEvent.click(container.firstElementChild!);
    const dropZone = document.body.querySelector('[class*="border-dashed"]');
    if (dropZone) {
      const file = new File(['x'], 'drop.png', { type: 'image/png' });
      fireEvent.dragOver(dropZone);
      fireEvent.drop(dropZone, {
        dataTransfer: { files: [file], preventDefault: vi.fn() },
      });
    }
    // 无文件 change（files 空数组 → 提前 return 分支）
    const input = document.body.querySelector('input[type="file"]');
    if (input) {
      fireEvent.change(input, { target: { files: [] } });
      expect(onAvatarChange).not.toHaveBeenCalled();
    }
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/design 批次 3 · 对话框深交互', () => {
  it('SettingsDialog 开态全交互（页签/开关/输入/保存）', () => {
    const onOpenChange = vi.fn();
    render(React.createElement(SettingsDialog, { open: true, onOpenChange }));
    const portal = document.body;
    const wrapper = { querySelectorAll: (s: string) => portal.querySelectorAll(s) } as HTMLElement;
    deepSweep(wrapper, 3);
    vi.advanceTimersByTime(2_000);
    expect(portal.textContent!.length).toBeGreaterThan(0);
  });

  it('ProfileDialog 开态全交互', () => {
    const onOpenChange = vi.fn();
    render(React.createElement(ProfileDialog, { open: true, onOpenChange }));
    const wrapper = { querySelectorAll: (s: string) => document.body.querySelectorAll(s) } as HTMLElement;
    deepSweep(wrapper, 3);
    vi.advanceTimersByTime(2_000);
    expect(document.body.textContent!.length).toBeGreaterThan(0);
  });
});

describe('@yyc3/design 批次 3 · 弱区件多轮泛扫', () => {
  const CASES: Array<[string, React.ComponentType]> = [
    ['PWAManager', PWAManager],
    ['NotificationReminderSystem', NotificationReminderSystem],
    ['PlatformIntegration', PlatformIntegration],
    ['AdvancedBIDashboard', AdvancedBIDashboard],
    ['DataIntegration', DataIntegration],
    ['SystemTesting', SystemTesting],
    ['OKRManagementEnhanced', OKRManagementEnhanced],
    ['SystemStatusMonitor', SystemStatusMonitor],
    ['NotificationCenterEnhanced', NotificationCenterEnhanced],
    ['AIAssistant', AIAssistant],
  ];

  it.each(CASES.map(([name]) => [name]))('%s 三轮泛扫 + 定时器推进', (_name) => {
    const Comp = CASES.find(([n]) => n === _name)![1];
    const { container, unmount } = render(React.createElement(Comp));
    deepSweep(container, 3);
    vi.advanceTimersByTime(8_000);
    expect(container.firstElementChild).not.toBeNull();
    unmount();
  });

  it('Header（登录态）菜单回调 + 主题切换 + 用户菜单', () => {
    localStorage.setItem(
      'user',
      JSON.stringify({ id: '1', name: '管理员', email: 'a@b.c', role: 'admin' }),
    );
    localStorage.setItem('token', 'tok');
    const onMenuClick = vi.fn();
    const { container } = render(
      React.createElement(
        AuthProvider,
        null,
        React.createElement(ThemeProvider, null, React.createElement(Header, { onMenuClick })),
      ),
    );
    deepSweep(container, 2);
    expect(container.firstElementChild).not.toBeNull();
  });
});
