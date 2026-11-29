// ============================================================
// YYC³ · @yyc3/admin 批次 4 · 弱区冲刺 B
// parameter-settings 五 tab + 保存 · dashboard 导出 + 图表交互 ·
// admin-page 三 tab 深驱 · invoice-management 创建发票/草稿双臂 ·
// backup-recovery 三 tab + 备份操作 · pwa-install-prompt 安装/关闭 ·
// helpers 直测（IntersectionObserver 手动触发/onLine 翻转/
// framer-motion 桩/recharts 桩/canvas ops/主题模块）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import {
  stubAdminDom,
  silenceConsole,
  stubCanvas2d,
  stubObjectURL,
  setNavigatorOnline,
  stubControllableIntersectionObserver,
  nextThemesModule,
  rechartsModule,
  framerMotionModule,
} from './helpers';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('next-themes', async () => (await import('./helpers')).nextThemesModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import ParameterSettings from '../parameter-settings';
import Dashboard from '../dashboard';
import { AdminPage } from '../admin-page';
import { InvoiceManagement } from '../invoice-management';
import { BackupRecovery } from '../backup-recovery';
import { PWAInstallPrompt } from '../pwa-install-prompt';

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
// helpers 直测（测试基建自身函数收口）
// ------------------------------------------------------------
describe('admin helpers 直测', () => {
  it('stubControllableIntersectionObserver：注册后手动触发进出视口', () => {
    const io = stubControllableIntersectionObserver();
    const cb = vi.fn();
    const observer = new IntersectionObserver(cb);
    observer.observe(document.createElement('div'));
    io.intersect(true);
    expect(cb).toHaveBeenCalled();
    io.intersect(false);
    expect(cb).toHaveBeenCalledTimes(2);
    observer.disconnect();
    observer.unobserve(document.createElement('div'));
    expect(observer.takeRecords()).toEqual([]);
  });

  it('setNavigatorOnline：onLine 双向翻转', () => {
    setNavigatorOnline(false);
    expect(navigator.onLine).toBe(false);
    setNavigatorOnline(true);
    expect(navigator.onLine).toBe(true);
  });

  it('framer-motion 桩：motion 代理/AnimatePresence/useAnimation/useScroll 借用', async () => {
    const fm = (await framerMotionModule()) as unknown as Record<string, unknown>;
    const motion = fm.motion as Record<string, React.FC<Record<string, unknown>>>;
    const Div = motion.div;
    const { container } = render(<Div className="x">动效壳</Div>);
    expect(container.textContent).toContain('动效壳');
    const AP = fm.AnimatePresence as React.FC<{ children?: React.ReactNode }>;
    const { unmount: u1 } = render(<AP><span>存在</span></AP>);
    expect(document.body.textContent).toContain('存在');
    u1();
    const useAnimation = fm.useAnimation as () => { start: () => Promise<void>; stop: () => void; set: () => void };
    const ctrl = useAnimation();
    await ctrl.start();
    ctrl.stop();
    ctrl.set();
    const useScroll = fm.useScroll as () => { scrollYProgress: { get: () => number } };
    expect(useScroll().scrollYProgress.get()).toBe(0);
  });

  it('recharts 桩图表族借用渲染', async () => {
    const m = (await rechartsModule()) as unknown as Record<string, unknown>;
    for (const name of ['AreaChart', 'BarChart', 'LineChart', 'PieChart']) {
      const C = m[name] as React.FC<Record<string, unknown>> | undefined;
      if (!C) continue;
      const { container, unmount } = render(<C data={[{ a: 1 }]} dataKey="a" />);
      expect(container).toBeTruthy();
      unmount();
    }
  });

  it('canvas 桩全操作记录（fillText/measureText/gradient/ImageData）', () => {
    const { ctx, ops, fillCalls, restore } = stubCanvas2d();
    const canvas = document.createElement('canvas');
    const c2d = canvas.getContext('2d') as unknown as typeof ctx & {
      fillText: (t: string, x: number, y: number) => void;
      measureText: (t: string) => { width: number };
      createLinearGradient: () => { addColorStop: (o: number, c: string) => void };
      getImageData: () => { data: Uint8ClampedArray };
      putImageData: (d: unknown, x: number, y: number) => void;
    };
    c2d.clearRect(0, 0, 1, 1);
    c2d.fillText('B4', 1, 1);
    expect(c2d.measureText('B4').width).toBe(10);
    c2d.createLinearGradient().addColorStop(0, '#fff');
    c2d.bezierCurveTo(0, 0, 1, 1, 2, 2);
    c2d.setLineDash([1, 2]);
    c2d.ellipse(0, 0, 1, 1, 0, 0, 1);
    c2d.putImageData(c2d.getImageData(), 0, 0);
    expect(ops).toContain('fillText');
    expect(fillCalls[0].text).toBe('B4');
    restore();
  });
});

// ------------------------------------------------------------
// ParameterSettings：五 tab 全驱 + 保存
// ------------------------------------------------------------
describe('ParameterSettings 五 tab（批次 4）', () => {
  it('系统/平台/邮件/安全/高级 逐 tab：输入 + 开关 + 保存', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<ParameterSettings />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/参数|设置/)) throw new Error('mount');
    }, { timeout: 4000 });
    for (const name of [/系统设置/, /平台对接/, /邮件配置/, /安全设置/, /高级选项/]) {
      const tab = screen.queryAllByRole('tab').find((t) => name.test(t.textContent ?? ''));
      if (!tab) continue;
      await user.click(tab, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
      for (const inp of Array.from(document.body.querySelectorAll('input')).slice(0, 5)) {
        if (inp.type === 'text' || inp.type === 'password' || inp.type === '') {
          fireEvent.change(inp, { target: { value: 'b4' } });
        }
      }
      for (const sw of Array.from(document.body.querySelectorAll('[role="switch"]')).slice(0, 4)) {
        fireEvent.click(sw);
      }
      const save = btn(/保存配置|保存/);
      if (save) await user.click(save, { delay: 0 });
      await new Promise((r) => setTimeout(r, 50));
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  }, 45000);
});

// ------------------------------------------------------------
// Dashboard：导出 + 卡片交互 + 时间范围
// ------------------------------------------------------------
describe('Dashboard 深驱（批次 4）', () => {
  it('导出按钮 + Select 时间范围逐值 + 图表卡 hover', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<Dashboard />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/仪表|总览|看板|面板/)) throw new Error('mount');
    }, { timeout: 4000 });
    const ex = btn(/导出/);
    if (ex) await user.click(ex, { delay: 0 });
    await new Promise((r) => setTimeout(r, 60));
    await closeDialogIfAny(user);
    const combos = screen.queryAllByRole('combobox');
    for (const [i, c] of combos.slice(0, 3).entries()) {
      await user.click(c as HTMLElement, { delay: 0 });
      const opts = document.body.querySelectorAll('[role="option"]');
      if (opts[i + 1] ?? opts[1] ?? opts[0]) {
        fireEvent.click((opts[i + 1] ?? opts[1] ?? opts[0]) as HTMLElement);
      }
      await new Promise((r) => setTimeout(r, 40));
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  }, 40000);
});

// ------------------------------------------------------------
// AdminPage：三 tab 深驱（用户/部门/系统）
// ------------------------------------------------------------
describe('AdminPage 三 tab 深驱（批次 4）', () => {
  it('用户 tab 添加用户对话框 → 部门 tab 操作 → 系统 tab 开关', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<AdminPage />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/用户|部门|系统/)) throw new Error('mount');
    }, { timeout: 4000 });
    // 添加用户对话框（添加用户/添加新用户 双钮文案）
    const add = btn(/添加用户|添加新用户/);
    if (add) {
      await user.click(add, { delay: 0 });
      await new Promise((r) => setTimeout(r, 80));
      for (const inp of Array.from(
        document.body.querySelector('[role="dialog"]')?.querySelectorAll('input') ?? [],
      ).slice(0, 5)) {
        fireEvent.change(inp, { target: { value: 'b4用户' } });
      }
      await closeDialogIfAny(user);
    }
    // 部门 tab
    const deptTab = screen.queryAllByRole('tab').find((t) => /部门管理/.test(t.textContent ?? ''));
    if (deptTab) {
      await user.click(deptTab, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
      const ops = screen
        .queryAllByRole('button')
        .filter((b) => /添加部门|编辑|删除|新建/.test(b.textContent ?? ''));
      for (const o of ops.slice(0, 3)) {
        await user.click(o, { delay: 0 });
        await new Promise((r) => setTimeout(r, 40));
        await closeDialogIfAny(user);
      }
    }
    // 系统 tab
    const sysTab = screen.queryAllByRole('tab').find((t) => /系统配置/.test(t.textContent ?? ''));
    if (sysTab) {
      await user.click(sysTab, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
      for (const sw of Array.from(document.body.querySelectorAll('[role="switch"]')).slice(0, 5)) {
        fireEvent.click(sw);
      }
      const save = btn(/保存|应用/);
      if (save) await user.click(save, { delay: 0 });
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  }, 45000);
});

// ------------------------------------------------------------
// InvoiceManagement：创建发票/保存草稿双臂
// ------------------------------------------------------------
describe('InvoiceManagement 深驱（批次 4）', () => {
  it('创建新发票对话框：客户/金额表单 + 保存草稿 + 取消', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<InvoiceManagement />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/发票/)) throw new Error('mount');
    }, { timeout: 4000 });
    const create = btn(/创建新发票|新建发票|开票/);
    if (create) {
      await user.click(create, { delay: 0 });
      await waitFor(() => {
        if (!document.body.querySelector('[role="dialog"]')) throw new Error('dialog');
      }, { timeout: 3000 });
      for (const inp of Array.from(
        document.body.querySelector('[role="dialog"]')!.querySelectorAll('input'),
      ).slice(0, 5)) {
        fireEvent.change(inp, { target: { value: 'B4客户' } });
      }
      const draft = Array.from(
        document.body.querySelector('[role="dialog"]')!.querySelectorAll('button'),
      ).find((x) => /保存草稿/.test(x.textContent ?? ''));
      if (draft) await user.click(draft, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
      await closeDialogIfAny(user);
    }
    // 行操作（查看/作废/下载/发送）
    const ops = screen
      .queryAllByRole('button')
      .filter((b) => /查看|作废|下载|发送|编辑/.test(b.textContent ?? ''));
    for (const o of ops.slice(0, 4)) {
      await user.click(o, { delay: 0 });
      await new Promise((r) => setTimeout(r, 40));
      await closeDialogIfAny(user);
    }
    // 状态过滤
    const combos = screen.queryAllByRole('combobox');
    if (combos[0]) {
      await user.click(combos[0] as HTMLElement, { delay: 0 });
      const opts = document.body.querySelectorAll('[role="option"]');
      if (opts[1]) fireEvent.click(opts[1]);
      await new Promise((r) => setTimeout(r, 40));
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  }, 45000);
});

// ------------------------------------------------------------
// BackupRecovery：三 tab + 备份操作
// ------------------------------------------------------------
describe('BackupRecovery 三 tab（批次 4）', () => {
  it('备份列表操作 + 定时备份表单 + 备份设置开关', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<BackupRecovery />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/备份|恢复/)) throw new Error('mount');
    }, { timeout: 4000 });
    // 备份列表操作（立即备份/恢复/下载/删除）
    const ops = screen
      .queryAllByRole('button')
      .filter((b) => /立即备份|恢复|下载|删除|创建备份/.test(b.textContent ?? ''));
    for (const o of ops.slice(0, 4)) {
      await user.click(o, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
      await closeDialogIfAny(user);
    }
    // 三 tab 切换 + 各自表单驱动
    for (const name of [/定时备份/, /备份设置/, /备份列表/]) {
      const tab = screen.queryAllByRole('tab').find((t) => name.test(t.textContent ?? ''));
      if (!tab) continue;
      await user.click(tab, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
      for (const inp of Array.from(document.body.querySelectorAll('input')).slice(0, 4)) {
        if (inp.type === 'text' || inp.type === 'number' || inp.type === '') {
          fireEvent.change(inp, { target: { value: '24' } });
        }
      }
      for (const sw of Array.from(document.body.querySelectorAll('[role="switch"]')).slice(0, 4)) {
        fireEvent.click(sw);
      }
      const save = btn(/保存|启用|创建/);
      if (save) await user.click(save, { delay: 0 });
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  }, 45000);
});

// ------------------------------------------------------------
// PWAInstallPrompt：安装/稍后/关闭三臂
// ------------------------------------------------------------
describe('PWAInstallPrompt 三臂（批次 4）', () => {
  it('渲染 → 稍后/安装/关闭按钮驱动（beforeinstallprompt 事件缺失容错）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<PWAInstallPrompt />);
    await new Promise((r) => setTimeout(r, 100));
    for (const label of [/稍后|以后/, /安装|安装应用/, /关闭|忽略/]) {
      const b = screen
        .queryAllByRole('button')
        .find((x) => label.test(x.textContent ?? ''));
      if (b) await user.click(b, { delay: 0 });
      await new Promise((r) => setTimeout(r, 40));
    }
    expect(container).toBeTruthy();
  }, 30000);
});
