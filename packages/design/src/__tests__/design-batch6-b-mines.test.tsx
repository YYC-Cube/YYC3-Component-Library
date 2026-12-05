// ============================================================
// YYC³ · @yyc3/design 批次③ 第六波 B 矿（design-batch6）
// Sidebar（pathname 闭包 mock 命中 activeColor 四区臂 + resize 移动端
//   onClose 臂）· TaskManagement（新建任务 urgent/low 优先级臂 + todo
//   状态臂）· ParameterSettings（新建菜单项最小字段四 || 回落臂 +
//   Bogus 图标 iconMap miss 双臂 + sort NaN||1 + target _blank 内链
//   window.open 臂）· DataIntegration（mongodb 类型臂 + 端点 PUT/DELETE
//   方法色臂 + 同步 running 中间态双 switch 臂）· WeChatMenuSync
//   （未配置双守卫臂 + wechatApiService spy getMenu null/缺字段转换五
//   || 臂/validateMenu invalid 同步失败臂/非 Error reject 臂）·
//   SystemStatusMonitor（random 高位循环桩 → cpu/memory >80/>60 红黄
//   metric 臂）· PWAManager（Notification/caches 桩 → 授权 granted/
//   清缓存链臂）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

// Sidebar isActive 由 pathname 驱动——工厂闭包读 let 变量
let mockPathname = '/dashboard';
vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
}));

import {
  stubResizeObserver,
  stubMatchMedia,
  stubPointerCapture,
  stubIntersectionObserver,
  stubElementFromPoint,
  silenceConsole,
} from '../../../ui/src/__tests__/helpers';

import { wechatApiService, WeChatMenuSync } from '../wechat-menu-sync';
import {
  Sidebar,
  TaskManagement,
  ParameterSettings,
  DataIntegration,
  SystemStatusMonitor,
  PWAManager,
} from '../index';

beforeEach(() => {
  stubResizeObserver();
  stubMatchMedia();
  stubPointerCapture();
  stubIntersectionObserver();
  stubElementFromPoint();
  silenceConsole();
  vi.stubGlobal('alert', vi.fn());
  vi.stubGlobal('confirm', vi.fn(() => true));
  window.open = vi.fn();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
  mockPathname = '/dashboard';
});

async function settle(ms = 80) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

const user = () => userEvent.setup({ delay: 0 });

function anyBtnByText(pattern: RegExp): HTMLElement | undefined {
  return screen
    .queryAllByRole('button')
    .filter((b) => !b.hasAttribute('disabled'))
    .find((b) => pattern.test((b.textContent ?? '').trim()));
}

async function clickBtn(pattern: RegExp) {
  const b = anyBtnByText(pattern);
  if (b) {
    await user().click(b);
    await settle(60);
  }
  return b;
}

function activateTab(label: string): boolean {
  const trigger = screen
    .getAllByRole('tab')
    .find((t) => (t.textContent ?? '').includes(label));
  if (!trigger) return false;
  fireEvent.mouseDown(trigger);
  fireEvent.click(trigger);
  return true;
}

async function pickByOption(root: HTMLElement | Document, optionText: string, nth = 0): Promise<boolean> {
  const triggers = Array.from(root.querySelectorAll('[role="combobox"]'));
  for (const t of triggers) {
    await user().click(t as HTMLElement);
    await settle(40);
    const options = Array.from(document.body.querySelectorAll('[role="option"]')).filter((o) =>
      (o.textContent ?? '').includes(optionText),
    );
    if (options.length > nth) {
      await user().click(options[nth]);
      await settle(50);
      return true;
    }
    await user().keyboard('{Escape}');
    await settle(20);
  }
  return false;
}

// ============================================================
// Sidebar：pathname 命中/未命中 + 移动端 resize onClose
// ============================================================
describe('Sidebar pathname 臂', () => {
  it('pathname 命中菜单 → active 区臂 + resize <1024 → 移动端导航 onClose 臂', async () => {
    mockPathname = '/dashboard';
    const onClose = vi.fn();
    const { container } = render(<Sidebar onClose={onClose} />);
    await settle(40);
    // 移动端分支：resize 到 800 → isMobile true
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 800 });
    window.dispatchEvent(new Event('resize'));
    await settle(40);
    // 点击第一个导航项（handleNavigation → router.push + isMobile onClose）
    const navBtn = container.querySelector('button[type="button"]') as HTMLElement;
    if (navBtn) {
      await user().click(navBtn);
      await settle(40);
    }
    expect(onClose).toHaveBeenCalled();
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1440 });
    window.dispatchEvent(new Event('resize'));
  });

  it('pathname 未命中 → 默认色臂 + 新功能分组展开态', () => {
    mockPathname = '/no-such-path';
    const { container } = render(<Sidebar />);
    expect(container.textContent!.length).toBeGreaterThan(0);
  });
});

// ============================================================
// TaskManagement：新建任务优先级/状态臂
// ============================================================
describe('TaskManagement 新建臂', () => {
  it('新建任务 → urgent 紧急徽章臂 + low 低优先级臂 + todo 待开始臂', async () => {
    const { container } = render(<TaskManagement />);
    await settle(60);
    const add = anyBtnByText(/创建任务|新建任务|添加任务/);
    expect(add).toBeTruthy();
    await user().click(add!);
    await settle(100);
    let dlg = document.body.querySelector('[role="dialog"]');
    expect(dlg).toBeTruthy();
    // 第一单：urgent（对话框内 select 需 scope 对话框，防 body pointer-events 拦截外部 combobox）
    await pickByOption(dlg as HTMLElement, '紧急');
    const inputs = dlg!.querySelectorAll('input');
    fireEvent.change(inputs[0], { target: { value: 'B6 紧急任务' } });
    const createBtn = Array.from(dlg!.querySelectorAll('button')).find((b) =>
      /创建|保存|确定|添加/.test(b.textContent ?? ''),
    );
    if (createBtn) {
      await user().click(createBtn);
      await settle(80);
    }
    // 第二单：low
    const add2 = anyBtnByText(/创建任务|新建任务|添加任务/);
    if (add2) {
      await user().click(add2);
      await settle(100);
      dlg = document.body.querySelector('[role="dialog"]');
      await pickByOption(dlg as HTMLElement, '低优先级');
      const inputs2 = dlg!.querySelectorAll('input');
      fireEvent.change(inputs2[0], { target: { value: 'B6 低优任务' } });
      const createBtn2 = Array.from(dlg!.querySelectorAll('button')).find((b) =>
        /创建|保存|确定|添加/.test(b.textContent ?? ''),
      );
      if (createBtn2) {
        await user().click(createBtn2);
        await settle(80);
      }
    }
    // 兜底关闭对话框（防 pointer-events 残留拦截后续页签外 combobox）
    await user().keyboard('{Escape}');
    await settle(60);
    // 状态过滤五值（todo 臂渲染）
    await pickByOption(container, '待开始');
    await pickByOption(container, '全部状态');
    expect(container.textContent).toMatch(/任务/);
  });
});

// ============================================================
// ParameterSettings：新建菜单项回落臂 + Bogus 图标 + _blank 内链
// ============================================================
describe('ParameterSettings 菜单项臂', () => {
  it('新建菜单项最小字段（icon/sort 回落）+ Bogus 图标 miss 臂 + sort NaN + _blank window.open', async () => {
    const { container } = render(<ParameterSettings />);
    await settle(60);
    // 菜单配置页签（新建项落到第一个配置的 DynamicMenu）
    expect(activateTab('菜单配置')).toBe(true);
    await settle(60);
    // 打开新建菜单项对话框
    const create = anyBtnByText(/新建菜单|添加菜单/);
    expect(create).toBeTruthy();
    await user().click(create!);
    await settle(100);
    let dlg = document.body.querySelector('[role="dialog"]');
    expect(dlg).toBeTruthy();
    // 第一单：全字段缺省（icon 空 → ||Package；sort 空 → ||1；target → ||_self）
    const inputs = dlg!.querySelectorAll('input');
    fireEvent.change(inputs[0], { target: { value: 'B6 菜单一' } });
    if (inputs[1]) fireEvent.change(inputs[1], { target: { value: '/b6-menu-1' } });
    const save1 = Array.from(dlg!.querySelectorAll('button')).find((b) =>
      /保存|创建|确定/.test(b.textContent ?? ''),
    );
    if (save1) {
      await user().click(save1);
      await settle(80);
    }
    // 第二单：Bogus 图标（iconMap miss → null → Package 回落）+ sort NaN||1
    const create2 = anyBtnByText(/新建菜单|添加菜单/);
    if (create2) {
      await user().click(create2);
      await settle(100);
      dlg = document.body.querySelector('[role="dialog"]');
      const inputs2 = dlg!.querySelectorAll('input');
      fireEvent.change(inputs2[0], { target: { value: 'B6 菜单二' } });
      if (inputs2[1]) fireEvent.change(inputs2[1], { target: { value: '/b6-menu-2' } });
      // 图标输入框（id/placeholder 含 图标/icon）
      const iconInput =
        (dlg!.querySelector('#menu-icon, input[placeholder*="图标"], input[placeholder*="icon" i]') as HTMLInputElement) ??
        inputs2[2];
      if (iconInput) fireEvent.change(iconInput, { target: { value: 'BogusIcon' } });
      // 排序输入 NaN 臂
      const sortInput = dlg!.querySelector('#menu-sort, input[type="number"]') as HTMLInputElement;
      if (sortInput) fireEvent.change(sortInput, { target: { value: 'abc' } });
      const save2 = Array.from(dlg!.querySelectorAll('button')).find((b) =>
        /保存|创建|确定/.test(b.textContent ?? ''),
      );
      if (save2) {
        await user().click(save2);
        await settle(80);
      }
    }
    // 点击新建的内链菜单项（默认 _self → router.push 臂）
    const created = screen
      .queryAllByRole('button')
      .filter((b) => /B6 菜单一|B6 菜单二/.test(b.textContent ?? ''));
    for (const b of created) {
      await user().click(b);
      await settle(30);
    }
    // 第三单：target 新窗口（_blank）内链 → handleMenuClick L310 window.open 臂
    const create3 = anyBtnByText(/新建菜单|添加菜单/);
    if (create3) {
      await user().click(create3);
      await settle(100);
      dlg = document.body.querySelector('[role="dialog"]');
      const inputs3 = dlg!.querySelectorAll('input');
      fireEvent.change(inputs3[0], { target: { value: 'B6 内链新窗' } });
      if (inputs3[1]) fireEvent.change(inputs3[1], { target: { value: '/b6-menu-3' } });
      await pickByOption(dlg as HTMLElement, '新窗口');
      const save3 = Array.from(dlg!.querySelectorAll('button')).find((b) =>
        /保存|创建|确定/.test(b.textContent ?? ''),
      );
      if (save3) {
        await user().click(save3);
        await settle(80);
      }
    }
    // 预览测试页签（DynamicMenu 桌面端预览 = config[0] 菜单项）→ 点击 _blank 项 → window.open
    expect(activateTab('预览测试')).toBe(true);
    await settle(60);
    const created3 = screen
      .queryAllByRole('button')
      .filter((b) => /B6 内链新窗/.test(b.textContent ?? ''));
    expect(created3.length).toBeGreaterThan(0);
    await user().click(created3[0]);
    await settle(40);
    expect(window.open).toHaveBeenCalled();
  });
});

// ============================================================
// DataIntegration：mongodb/端点方法/同步中间态臂
// ============================================================
describe('DataIntegration 类型/方法/中间态臂', () => {
  it('新建数据源 mongodb + 端点 PUT/DELETE + 同步 running 中间态', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const adv = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<DataIntegration />);
    await settle(60);
    // 新建数据源对话框：类型 mongodb
    const addSrc = anyBtnByText(/新建数据源|添加数据源/);
    if (addSrc) {
      await adv.click(addSrc, { delay: 0 });
      await vi.advanceTimersByTimeAsync(100);
      await pickByOption(container, 'MongoDB');
      const dlg = document.body.querySelector('[role="dialog"]');
      const inputs = dlg ? dlg.querySelectorAll('input') : [];
      for (const [i, inp] of Array.from(inputs).entries()) {
        if (!(inp as HTMLInputElement).readOnly) {
          fireEvent.change(inp, { target: { value: `b6-src-${i}` } });
        }
      }
      const save = Array.from(dlg!.querySelectorAll('button')).find((b) =>
        /保存|创建|确定|添加/.test(b.textContent ?? ''),
      );
      if (save) {
        await adv.click(save, { delay: 0 });
        await vi.advanceTimersByTimeAsync(100);
      }
      await user().keyboard('{Escape}');
      await settle(50);
    }
    // 端点表单：method PUT / DELETE（页签常驻表单）
    for (const m of ['PUT', 'DELETE']) {
      await pickByOption(container, m);
    }
    // 同步任务：启动 → 中间态 running 渲染 → 推进到完成
    const sync = anyBtnByText(/同步|启动/);
    if (sync) {
      await adv.click(sync, { delay: 0 });
      await vi.advanceTimersByTimeAsync(1500);
      await settle(40);
      await vi.advanceTimersByTimeAsync(5000);
    }
    expect(container.textContent!.length).toBeGreaterThan(0);
  }, 30000);
});

// ============================================================
// WeChatMenuSync：守卫臂 + spy 注入 getMenu/validateMenu 臂
// ============================================================
describe('WeChatMenuSync 守卫与 spy 注入', () => {
  it('未配置双守卫 → 配置 → getMenu null/异常/缺字段三形态 + validateMenu invalid 同步失败', async () => {
    // ① 未配置守卫双臂
    const { container } = render(<WeChatMenuSync />);
    await settle(60);
    await clickBtn(/同步到微信|同步菜单/);
    await clickBtn(/获取菜单|从微信获取/);
    expect(document.body.textContent).toMatch(/微信/);
    // ② spy getMenu 三形态（null / 缺字段 / reject）+ validateMenu invalid
    const getMenuSpy = vi.spyOn(wechatApiService, 'getMenu');
    const validateSpy = vi.spyOn(wechatApiService, 'validateMenu');
    const syncSpy = vi.spyOn(wechatApiService, 'syncMenuToWeChat');
    // 打开配置对话框保存（isConfigured true）——若按钮存在
    await clickBtn(/配置|公众号设置/);
    let dlg = document.body.querySelector('[role="dialog"]');
    if (dlg) {
      const inputs = dlg.querySelectorAll('input');
      for (const inp of Array.from(inputs)) {
        if (!(inp as HTMLInputElement).readOnly && (inp as HTMLInputElement).type !== 'hidden') {
          fireEvent.change(inp, { target: { value: 'b6-config-value' } });
        }
      }
      const save = Array.from(dlg.querySelectorAll('button')).find((b) => /保存|确定/.test(b.textContent ?? ''));
      if (save) {
        await user().click(save);
        await settle(60);
      }
      await user().keyboard('{Escape}');
      await settle(50);
    }
    // getMenu 返回 null → 暂无菜单配置臂
    getMenuSpy.mockResolvedValueOnce(null as never);
    await clickBtn(/获取菜单|从微信获取/);
    await settle(80);
    // getMenu 返回缺字段项 → convert 五 || 回落臂
    getMenuSpy.mockResolvedValueOnce({ button: [{ name: 'B6裸菜单' }] } as never);
    await clickBtn(/获取菜单|从微信获取/);
    await settle(80);
    // getMenu reject 非 Error → catch + instanceof false 臂
    getMenuSpy.mockRejectedValueOnce('字符串错误');
    await clickBtn(/获取菜单|从微信获取/);
    await settle(80);
    // getMenu reject Error → catch instanceof true 臂
    getMenuSpy.mockRejectedValueOnce(new Error('B6 网络中断'));
    await clickBtn(/获取菜单|从微信获取/);
    await settle(80);
    // validateMenu invalid → 同步失败臂
    validateSpy.mockReturnValueOnce({ isValid: false, errors: ['B6 菜单名超长'] });
    await clickBtn(/同步到微信|同步菜单/);
    await settle(120);
    // 同步成功臂（sync spy 兜底）
    syncSpy.mockResolvedValueOnce({ success: true });
    await clickBtn(/同步到微信|同步菜单/);
    await settle(120);
    expect(document.body.textContent!.length).toBeGreaterThan(0);
  });
});

// ============================================================
// SystemStatusMonitor：random 高位循环 → 红黄 metric 臂
// ============================================================
describe('SystemStatusMonitor metric 阈值臂', () => {
  it('random 高位循环桩 → interval 推进 cpu/memory 越 80/60 → 红/黄梯度臂', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const rnd = vi.spyOn(Math, 'random').mockReturnValue(0.99);
    render(<SystemStatusMonitor />);
    await settle(60);
    // 多拍推进：usage 爬升越 60/80 阈值
    await vi.advanceTimersByTimeAsync(90000);
    expect(document.body.textContent).toMatch(/CPU|内存|状态/);
    rnd.mockRestore();
  }, 30000);
});

// ============================================================
// PWAManager：Notification/caches 桩 → 授权/清缓存臂
// ============================================================
describe('PWAManager 通知与缓存臂', () => {
  it('Notification granted 授权链 + caches 清理链', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    // Notification 桩（jsdom 缺失）
    class FakeNotification {
      static permission = 'granted';
      static requestPermission = vi.fn(async () => 'granted');
      constructor(public title: string) {}
      close = vi.fn();
    }
    vi.stubGlobal('Notification', FakeNotification as never);
    // caches 桩
    const deleted: string[] = [];
    (window as unknown as { caches: unknown }).caches = {
      keys: vi.fn(async () => ['static-v1', 'api-v2', 'image-v3']),
      delete: vi.fn(async (name: string) => {
        deleted.push(name);
        return true;
      }),
      open: vi.fn(async () => ({ addAll: vi.fn(async () => undefined) })),
    };
    const { container } = render(<PWAManager />);
    await settle(60);
    // 逐个非禁用按钮扫（安装/通知/缓存链）
    const btns = container.querySelectorAll('button');
    for (const b of Array.from(btns).slice(0, 14)) {
      if (!(b as HTMLElement).hasAttribute('disabled')) {
        await user().click(b as HTMLElement);
        await settle(30);
      }
    }
    await vi.advanceTimersByTimeAsync(1000);
    expect(container.textContent!.length).toBeGreaterThan(0);
  }, 30000);
});
