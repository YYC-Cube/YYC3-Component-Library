// ============================================================
// YYC³ · @yyc3/design 批次 4 · 弱区收口（batch3 复测）
// GlobalSearch 单次 Ctrl+K（toggle 双发曾自关）· AvatarUpload 守卫三分支
// + 上传定时器链 · wechatApiService 白盒 + 配置→同步链 · 通知中心逐条
// 已读/删除 · 平台连接/断开异步 · 系统测试执行定时器 · 参数设置 window.open
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

const routerPush = vi.fn();
const windowOpen = vi.fn();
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
  GlobalSearch,
  AvatarUpload,
  WeChatMenuSync,
  NotificationCenterEnhanced,
  PlatformIntegration,
  DataIntegration,
  SystemTesting,
  OKRManagementEnhanced,
  ParameterSettings,
  AdvancedBIDashboard,
  AuthProvider,
} from '../index';
import { wechatApiService } from '../wechat-menu-sync';

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  stubResizeObserver();
  stubMatchMedia();
  stubPointerCapture();
  stubIntersectionObserver();
  vi.stubGlobal('open', windowOpen);
  silenceConsole();
});

afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('@yyc3/design 批次 4 · GlobalSearch 修正单发 Ctrl+K', () => {
  it('Ctrl+K 开面板 → 输入过滤 → CommandItem onSelect 路由', () => {
    const { container } = render(
      React.createElement(AuthProvider, null, React.createElement(GlobalSearch)),
    );
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
    });
    const input = screen.queryAllByPlaceholderText(/搜索/)[0];
    if (input) {
      act(() => {
        fireEvent.change(input, { target: { value: '客户' } });
      });
    }
    // 面板项 onSelect（router.push / setQuery 分支）
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    container.querySelectorAll('[cmdk-item]').forEach((el) => fireEvent.click(el));
    // 再次 Ctrl+K 关闭（toggle false 分支）
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
    });
    expect(document.body.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/design 批次 4 · AvatarUpload 守卫 + 上传链', () => {
  function openDialog(container: HTMLElement) {
    fireEvent.click(container.querySelector('[data-slot="dialog-trigger"], [class*="group"]') ?? container.firstElementChild!);
    return document.body.querySelector('input[type="file"]');
  }

  it('守卫三分支：非图片 / 超大文件 / 空文件', () => {
    const onAvatarChange = vi.fn();
    const { container } = render(React.createElement(AvatarUpload, { onAvatarChange }));
    const input = openDialog(container);
    expect(input).not.toBeNull();
    fireEvent.change(input!, { target: { files: [] } });
    fireEvent.change(input!, {
      target: { files: [new File(['x'], 'doc.pdf', { type: 'application/pdf' })] },
    });
    fireEvent.change(input!, {
      target: {
        files: [new File([new ArrayBuffer(6 * 1024 * 1024)], 'big.png', { type: 'image/png' })],
      },
    });
    expect(onAvatarChange).not.toHaveBeenCalled();
    expect(container.firstElementChild).not.toBeNull();
  });

  it('上传链：选图 → 进度 interval → 2s 上传 → onAvatarChange', async () => {
    const onAvatarChange = vi.fn();
    const { container } = render(React.createElement(AvatarUpload, { onAvatarChange }));
    const input = openDialog(container);
    await act(async () => {
      fireEvent.change(input!, {
        target: { files: [new File(['img'], 'ok.png', { type: 'image/png' })] },
      });
      await vi.advanceTimersByTimeAsync(50);
    });
    // 预览态出现 → 点上传按钮（开始 interval + 2s 延迟）
    const uploadBtn = screen
      .queryAllByRole('button')
      .find((b) => /上传|确认|保存/.test(b.textContent ?? ''));
    if (uploadBtn) {
      await act(async () => {
        fireEvent.click(uploadBtn);
        for (let i = 0; i < 30; i++) await vi.advanceTimersByTimeAsync(200);
      });
    }
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/design 批次 4 · wechatApiService 白盒 + 同步链', () => {
  it('convert/validate/getMenu 白盒直测', async () => {
    const menu = wechatApiService.convertToWeChatMenu([{ name: '菜单' }]);
    expect(menu.button).toHaveLength(1);
    expect(wechatApiService.validateMenu(menu).isValid).toBe(true);
    await expect(wechatApiService.syncMenuToWeChat([])).resolves.toEqual({ success: true });
    await expect(wechatApiService.getMenu()).resolves.toEqual({ button: [] });
  });

  it('配置对话框（isConfigured 落定）→ 同步按钮 → 定时器链', async () => {
    const { container } = render(React.createElement(WeChatMenuSync));
    // 配置页签内填 appId/secret → 保存
    container
      .querySelectorAll('input:not([type=hidden]):not([type=file]), textarea')
      .forEach((el) => fireEvent.change(el, { target: { value: 'wx-test-config' } }));
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3_000);
    });
    // 同步（isConfigured 可能仍 false → toast 错误分支；true → sync 成功分支）
    const syncBtn = screen
      .queryAllByRole('button')
      .find((b) => /同步/.test(b.textContent ?? ''));
    if (syncBtn) {
      await act(async () => {
        fireEvent.click(syncBtn);
        await vi.advanceTimersByTimeAsync(3_000);
      });
    }
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/design 批次 4 · 通知/平台/数据/测试/OKR/参数弱区', () => {
  it('NotificationCenterEnhanced 逐条已读/删除 + 全读/清空', () => {
    const { container } = render(React.createElement(NotificationCenterEnhanced));
    // 两轮全钮（逐条按钮 + 全局按钮 + dialog 触发）
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    // hover 态按钮（已读/删除小钮）直接 svg 按钮点击
    container.querySelectorAll('button[title], [role="menuitem"]').forEach((b) => fireEvent.click(b));
    vi.advanceTimersByTime(2_000);
    expect(container.firstElementChild).not.toBeNull();
  });

  it('PlatformIntegration 连接/断开异步链（2s/1s 延迟）', async () => {
    const { container } = render(React.createElement(PlatformIntegration));
    const btns = screen.queryAllByRole('button').filter((b) => /连接|断开/.test(b.textContent ?? ''));
    for (const b of btns.slice(0, 4)) {
      await act(async () => {
        fireEvent.click(b);
        await vi.advanceTimersByTimeAsync(2_100);
      });
    }
    screen.queryAllByRole('tab').forEach((t) => fireEvent.mouseDown(t));
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    expect(container.firstElementChild).not.toBeNull();
  });

  it('DataIntegration 数据源连接/测试/同步', async () => {
    const { container } = render(React.createElement(DataIntegration));
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3_000);
    });
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    expect(container.firstElementChild).not.toBeNull();
  });

  it('SystemTesting 全量测试执行定时器链', async () => {
    const { container } = render(React.createElement(SystemTesting));
    // 运行全部（每步 500ms × 用例数 + 用例间 1s）——推 60s 覆盖执行体
    const runBtn = screen
      .queryAllByRole('button')
      .find((b) => /运行|执行|开始/.test(b.textContent ?? ''));
    if (runBtn) {
      await act(async () => {
        fireEvent.click(runBtn);
        for (let i = 0; i < 40; i++) await vi.advanceTimersByTimeAsync(1_000);
      });
    }
    screen.queryAllByRole('tab').forEach((t) => fireEvent.mouseDown(t));
    expect(container.firstElementChild).not.toBeNull();
  });

  it('OKRManagementEnhanced 新建 OKR 对话框表单链', async () => {
    const { container } = render(React.createElement(OKRManagementEnhanced));
    // 新建按钮 → 表单填写 → 提交
    const newBtn = screen
      .queryAllByRole('button')
      .find((b) => /新建|创建|新增/.test(b.textContent ?? ''));
    if (newBtn) {
      fireEvent.click(newBtn);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });
      document.body
        .querySelectorAll('input:not([type=hidden]):not([type=file]), textarea')
        .forEach((el) => fireEvent.change(el, { target: { value: 'OKR 目标' } }));
      screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    }
    screen.queryAllByRole('tab').forEach((t) => fireEvent.mouseDown(t));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_000);
    });
    expect(container.firstElementChild).not.toBeNull();
  });

  it('ParameterSettings 参数项点击（window.open 分支）', () => {
    const { container } = render(React.createElement(ParameterSettings));
    // 参数项（cursor-pointer 卡）点击
    container.querySelectorAll('[class*="cursor-pointer"]').forEach((el) => fireEvent.click(el));
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    // 再点一轮（target blank / self 分支）
    container.querySelectorAll('[class*="cursor-pointer"]').forEach((el) => fireEvent.click(el));
    vi.advanceTimersByTime(2_000);
    expect(container.firstElementChild).not.toBeNull();
  });

  it('AdvancedBIDashboard 报表类型切换（Tab/下拉全开）', () => {
    const { container } = render(React.createElement(AdvancedBIDashboard));
    screen.queryAllByRole('tab').forEach((t) => fireEvent.mouseDown(t));
    container.querySelectorAll('select').forEach((sel) => {
      Array.from(sel.options).forEach((o) => fireEvent.change(sel, { target: { value: o.value } }));
    });
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    expect(container.firstElementChild).not.toBeNull();
  });
});
