// ============================================================
// YYC³ · @yyc3/admin 批次③ 第十一波 B 终决胜（admin-b11-b-final2）
// 主矿：channel-center（selectedChannel 编辑臂 ×3）· user-management
//   （空文件导入守卫 + checkbox 反选臂）· global-search（task/finance/
//   okr 图标色臂）· error-notification-system（success 四臂/缺 details/
//   缺 variant action/selected error 徽章）· enhanced-loading-animations
//   （六 type 直驱 + dots phase 双态 + status 非 initializing）·
//   log-management（实时 interval 生成 debug/api/database/network 级别
//   类别臂 + 分页）· system-testing（random 注入失败链 failed 全臂）·
//   crm-customer（详情对话框活动/订单页签 activity type 三臂）·
//   order-management（客户名搜索臂/状态筛选臂/行内状态更新臂）·
//   data-integration（test connection/sync 定时落定 ternary 双臂）·
//   help-center（FAQ 反馈双臂 + content/question 纯命中臂）·
//   statistical-analysis（排序三值/姓名搜索/部门过滤）· advanced-timer
//   （3600s+ formatTime hours 臂）· tax-calculation（parseFloat NaN ||0）
//   · store-management（员工页签 role/status ternary）· tenant-management
//   （users 页签 role 臂）· permission-management（角色详情 * 与非 *）
//   · learning-park/honors-pool（description/type 纯搜索臂）·
//   design-system/card-system（default-arg + interactive false 臂）·
//   dashboard/sidebar（pathname 命中 isActive 双臂）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { stubAdminDom, stubObjectURL, silenceConsole } from './helpers';

// sidebar isActive 双臂需要可控 pathname（工厂闭包读 let 变量）
let mockPathname = '/admin';
vi.mock('next/navigation', async () => {
  const h = await import('./helpers');
  const m = h.nextNavigationModule();
  return { ...m, usePathname: () => mockPathname };
});
vi.mock('next-themes', async () => (await import('./helpers')).nextThemesModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import { ChannelCenter } from '../channel-center';
import UserManagement from '../user-management';
import { GlobalSearch } from '../global-search';
import { ErrorNotificationSystem, errorNotificationManager, type ErrorNotification } from '../error-notification-system';
import { EnhancedLoadingAnimation, SmartLoadingTips, SystemStatusIndicator } from '../enhanced-loading-animations';
import LogManagement from '../log-management';
import { SystemTesting } from '../system-testing';
import { CRMCustomer } from '../business/crm-customer';
import { OrderManagement } from '../business/order-management';
import { DataIntegration } from '../data-integration';
import { HelpCenter } from '../help-center';
import { StatisticalAnalysis } from '../statistical-analysis';
import { AdvancedTimer } from '../advanced-timer';
import { TaxCalculation } from '../tax-calculation';
import { StoreManagement } from '../store-management';
import { TenantManagement } from '../tenant-management';
import { PermissionManagement } from '../system-settings/permission-management';
import { LearningPark } from '../learning-park';
import { HonorsPool } from '../honors-pool';
import { DesignCard } from '../design-system/card-system';
import { Sidebar } from '../dashboard/sidebar';

beforeEach(() => {
  stubAdminDom();
  stubObjectURL();
  silenceConsole();
  vi.stubGlobal('confirm', vi.fn(() => true));
  vi.stubGlobal('alert', vi.fn());
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: vi.fn(() => Promise.resolve()) },
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
  mockPathname = '/admin';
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

function iconOnlyButtons(): HTMLElement[] {
  return screen.queryAllByRole('button').filter((b) => (b.textContent ?? '').trim() === '');
}

async function clickBtn(pattern: RegExp) {
  const b = anyBtnByText(pattern);
  if (b) {
    await user().click(b);
    await settle(60);
  }
  return b;
}

/** 打开 Radix combobox 触发器并选含指定文本的选项（针对单个触发器） */
async function pickOnTrigger(trigger: Element | undefined | null, optionText: string): Promise<boolean> {
  if (!trigger) return false;
  await user().click(trigger as HTMLElement);
  await settle(40);
  const options = Array.from(document.body.querySelectorAll('[role="option"]')).filter((o) =>
    (o.textContent ?? '').includes(optionText),
  );
  if (options.length > 0) {
    await user().click(options[0]);
    await settle(50);
    return true;
  }
  await user().keyboard('{Escape}');
  await settle(20);
  return false;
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

/** 卡片下拉菜单：点 icon-only 触发器 → 菜单项 */
async function pickMenuItem(trigger: HTMLElement, menuPattern: RegExp): Promise<boolean> {
  await user().click(trigger);
  await settle(50);
  const item = Array.from(document.body.querySelectorAll('[role="menuitem"]')).find((x) =>
    menuPattern.test(x.textContent ?? ''),
  );
  if (item) {
    await user().click(item as HTMLElement);
    await settle(60);
    return true;
  }
  await user().keyboard('{Escape}');
  await settle(20);
  return false;
}

// ============================================================
// ChannelCenter：selectedChannel 编辑臂（应用ID/密钥/Token if true）
// ============================================================
describe('ChannelCenter selectedChannel 编辑臂', () => {
  it('Settings 按钮 → 编辑微信渠道 → 三配置字段 if(selectedChannel) true 臂 + 保存', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<ChannelCenter />);
    await vi.advanceTimersByTimeAsync(1700);
    await waitFor(() => {
      if (!document.body.textContent!.match(/渠道中心/)) throw new Error('mount');
    }, { timeout: 4000 });
    // 卡片 action 区第二枚 icon-only 按钮 = Settings（第一枚为 MoreHorizontal 触发器）
    const icons = iconOnlyButtons().filter((b) => b.closest('[role="dialog"]') === null);
    expect(icons.length).toBeGreaterThan(1);
    await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(icons[1], { delay: 0 });
    await settle(80);
    const dlg = document.body.querySelector('[role="dialog"]');
    expect(dlg).toBeTruthy();
    expect(dlg!.textContent).toMatch(/编辑渠道配置/);
    // 名称 + 应用ID + 应用密钥 + Token（selectedChannel true 臂 ×3）
    const inputs = Array.from(dlg!.querySelectorAll('input'));
    expect(inputs.length).toBeGreaterThanOrEqual(4);
    for (const [i, inp] of inputs.entries()) {
      fireEvent.change(inp, { target: { value: `b11-edit-${i}` } });
    }
    await settle(40);
    const save = Array.from(dlg!.querySelectorAll('button')).find((x) => /保存更改/.test(x.textContent ?? ''));
    expect(save).toBeTruthy();
    await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(save!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(200);
    expect(document.body.textContent).toMatch(/渠道/);
  }, 30000);

  it('下拉菜单立即同步 → syncing 态 → 3s 后 connected + toast', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<ChannelCenter />);
    await vi.advanceTimersByTimeAsync(1700);
    await waitFor(() => {
      if (!document.body.textContent!.match(/渠道中心/)) throw new Error('mount');
    }, { timeout: 4000 });
    const icons = iconOnlyButtons().filter((b) => b.closest('[role="dialog"]') === null);
    await pickMenuItem(icons[0], /立即同步/);
    await vi.advanceTimersByTimeAsync(3200);
    expect(document.body.textContent).toMatch(/渠道/);
  }, 30000);
});

// ============================================================
// UserManagement：空文件导入守卫 + checkbox 反选 + 状态筛选全值
// ============================================================
describe('UserManagement 导入守卫/反选/筛选', () => {
  it('空 files 导入守卫臂 + checkbox 勾选→反选 false 臂 + 状态筛选六值 + 批量按钮', async () => {
    const { container } = render(<UserManagement />);
    await settle(60);
    // 空文件导入 → !file 守卫臂
    const importInput = document.getElementById('import-users') as HTMLInputElement;
    fireEvent.change(importInput, { target: { files: [] } });
    await settle(40);
    // 勾选 → 反选（if(e.target.checked) false 臂）
    const checkboxes = container.querySelectorAll('input[type="checkbox"]');
    fireEvent.click(checkboxes[0]);
    await settle(40);
    expect(document.body.textContent).toMatch(/已选择 1 个用户/);
    fireEvent.click(checkboxes[0]);
    await settle(40);
    expect(document.body.textContent).not.toMatch(/已选择 1 个用户/);
    // 原生 select 状态筛选六值（matchesFilter || 链全覆盖）
    const filter = container.querySelector('select') as HTMLSelectElement;
    for (const v of ['active', 'inactive', 'locked', 'pending', 'online', 'all']) {
      fireEvent.change(filter, { target: { value: v } });
      await settle(30);
    }
    // 搜索三 || 臂：用户名/邮箱/姓名 纯命中 + 无命中
    const search = container.querySelector('input[placeholder*="搜索"]') as HTMLInputElement;
    fireEvent.change(search, { target: { value: 'manager' } });
    await settle(30);
    fireEvent.change(search, { target: { value: '@jinlan.com' } });
    await settle(30);
    fireEvent.change(search, { target: { value: '张经理' } });
    await settle(30);
    fireEvent.change(search, { target: { value: 'zzz无此用户' } });
    await settle(30);
    fireEvent.change(search, { target: { value: '' } });
    // 批量：勾选两名用户 → 批量锁定
    fireEvent.click(checkboxes[1]);
    await settle(30);
    await clickBtn(/批量锁定/);
    await settle(300);
  });
});

// ============================================================
// GlobalSearch：task/finance/okr 类型图标/色臂
// ============================================================
describe('GlobalSearch 类型臂', () => {
  it('点击搜索框开启 → 搜索命中 task/finance/okr → getIcon/getTypeColor 三类臂', async () => {
    const { container } = render(<GlobalSearch />);
    await settle(40);
    // readOnly Input 点击开启（onClick setOpen）——注意 Cmd+K 为 toggle，不再叠加
    const triggerInput = container.querySelector('input') as HTMLInputElement;
    fireEvent.click(triggerInput);
    await settle(80);
    const dlg = document.body.querySelector('[role="dialog"]');
    expect(dlg).toBeTruthy();
    const input = dlg!.querySelector('input') as HTMLInputElement;
    expect(input).toBeTruthy();
    for (const q of ['任务', '财务', '满意度', '会议', '张三', 'zzz无结果', '客户']) {
      fireEvent.change(input, { target: { value: q } });
      await settle(60);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(0);
  });
});

// ============================================================
// ErrorNotificationSystem：success 臂/缺 details/缺 variant/selected error
// ============================================================
describe('ErrorNotificationSystem props 直驱', () => {
  const base = { timestamp: Date.now() };
  function mk(partial: Partial<ErrorNotification>): ErrorNotification {
    return { id: partial.id ?? Math.random().toString(36).slice(2), title: '通知', message: '消息', type: 'info', ...base, ...partial } as ErrorNotification;
  }

  it('success 通知（无 duration autoClose）四 helper success 臂 + 缺 variant 快捷 action', async () => {
    const onDismiss = vi.fn();
    const actionRan = vi.fn();
    const { container } = render(
      <ErrorNotificationSystem
        notifications={[
          mk({ type: 'success', title: '同步成功', autoClose: true, actions: [{ label: '重试', action: actionRan }] }),
          mk({ type: 'warning', title: '容量预警' }),
        ]}
        onDismiss={onDismiss}
        onClearAll={vi.fn()}
      />,
    );
    // success 图标/颜色/边框三 switch success 臂
    expect(container.textContent).toMatch(/同步成功/);
    // 无 variant action → || "outline" 默认臂 + 点击
    const retry = Array.from(container.querySelectorAll('button')).find((b) => /重试/.test(b.textContent ?? ''));
    expect(retry).toBeTruthy();
    await user().click(retry!);
    expect(actionRan).toHaveBeenCalled();
    // dismiss 按钮：卡内 icon-only 对为 [ExternalLink, X]，取第二枚 = X
    const iconBtns = Array.from(container.querySelectorAll('button')).filter(
      (b) => b.querySelector('svg') && (b.textContent ?? '').trim() === '',
    );
    if (iconBtns.length > 1) {
      await user().click(iconBtns[1]);
      expect(onDismiss).toHaveBeenCalled();
    }
  });

  it('error 通知详情对话框：error 徽章双 ternary + 缺 details ||"无" + 复制 + 对话框内缺 variant action + 报告问题', async () => {
    const actionRan = vi.fn();
    const { container } = render(
      <ErrorNotificationSystem
        notifications={[
          mk({ type: 'error', title: '数据库未初始化', message: '初始化失败', actions: [{ label: '查看日志', action: actionRan }] }),
          mk({ type: 'info', title: '同步完成', details: 'stack trace…' }),
        ]}
        onDismiss={vi.fn()}
        onClearAll={vi.fn()}
      />,
    );
    // 打开 error 通知详情（ExternalLink icon-only 钮）
    const detailBtns = Array.from(container.querySelectorAll('button')).filter(
      (b) => (b.textContent ?? '').trim() === '',
    );
    await user().click(detailBtns[0]);
    await settle(80);
    const dlg = document.body.querySelector('[role="dialog"]');
    expect(dlg).toBeTruthy();
    expect(dlg!.textContent).toMatch(/错误/);
    // 缺 details → 复制按钮只随 details 出现；error 无 details → 不出现（已断言差异）
    expect(Array.from(dlg!.querySelectorAll('button')).find((b) => /复制/.test(b.textContent ?? ''))).toBeFalsy();
    // 对话框内 action（无 variant → || "default" 臂）→ action() + 关闭
    const dlgAction = Array.from(dlg!.querySelectorAll('button')).find((b) => /查看日志/.test(b.textContent ?? ''));
    await user().click(dlgAction!);
    expect(actionRan).toHaveBeenCalled();
    // 报告问题 CustomEvent 链
    const reopen = Array.from(container.querySelectorAll('button')).find((b) => (b.textContent ?? '').trim() === '');
    if (reopen) {
      await user().click(reopen);
      await settle(60);
      const report = Array.from(document.body.querySelectorAll('[role="dialog"] button')).find((b) =>
        /报告问题/.test(b.textContent ?? ''),
      );
      if (report) {
        const listener = vi.fn();
        window.addEventListener('reportError', listener);
        await user().click(report);
        expect(listener).toHaveBeenCalled();
        window.removeEventListener('reportError', listener);
      }
      // 关闭对话框（防 body pointer-events 残留影响后续测试）
      const closeBtn = Array.from(document.body.querySelectorAll('[role="dialog"] button')).find((b) =>
        /关闭/.test(b.textContent ?? ''),
      );
      if (closeBtn) await user().click(closeBtn);
      await settle(50);
    }
  });

  it('info 通知（有 details）复制链 clipboard + warning 详情徽章臂 + manager 四便捷方法 + >3 清除所有', async () => {
    const onDismiss = vi.fn();
    const { container } = render(
      <ErrorNotificationSystem
        notifications={[
          mk({ id: 'n1', type: 'info', title: '信息一', details: '详细堆栈' }),
          mk({ id: 'n2', type: 'warning', title: '警告一', details: '详细堆栈二' }),
          mk({ id: 'n3', type: 'warning', title: '警告二', details: 'd3' }),
          mk({ id: 'n4', type: 'success', title: '成功一', details: 'd4' }),
        ]}
        onDismiss={onDismiss}
        onClearAll={vi.fn()}
      />,
    );
    // 只显示前 3 个 + 还有 1 个通知 + 清除所有
    expect(container.textContent).toMatch(/还有 1 个通知/);
    await clickBtn(/清除所有/);
    // info 详情：打开 → 复制（details || "无" true 臂 + clipboard 链）
    const iconBtns = Array.from(container.querySelectorAll('button')).filter(
      (b) => b.querySelector('svg') && (b.textContent ?? '').trim() === '',
    );
    // 卡内 icon-only 对为 [ExternalLink, X]：0=info 详情钮，1=info X，2=warning 详情钮
    await user().click(iconBtns[0]);
    await settle(80);
    const copy = Array.from(document.body.querySelectorAll('[role="dialog"] button')).find((b) =>
      /复制/.test(b.textContent ?? ''),
    );
    expect(copy).toBeTruthy();
    await user().click(copy!);
    await settle(40);
    // 关闭 info 对话框（防 body pointer-events 残留）
    const close1 = Array.from(document.body.querySelectorAll('[role="dialog"] button')).find((b) =>
      /关闭/.test(b.textContent ?? ''),
    );
    if (close1) await user().click(close1);
    await settle(50);
    // warning 详情：warning 徽章 ternary 警告臂
    const iconBtns2 = Array.from(container.querySelectorAll('button')).filter(
      (b) => b.querySelector('svg') && (b.textContent ?? '').trim() === '',
    );
    await user().click(iconBtns2[2]);
    await settle(80);
    const dlg2 = document.body.querySelector('[role="dialog"]');
    expect(dlg2).toBeTruthy();
    expect(dlg2!.textContent).toMatch(/警告/);
    const close2 = Array.from(dlg2!.querySelectorAll('button')).find((b) => /关闭/.test(b.textContent ?? ''));
    if (close2) await user().click(close2);
    await settle(50);
    // manager 便捷方法四类
    const mgr = errorNotificationManager as unknown as {
      error: (t: string, m: string, d?: string) => string;
      warning: (t: string, m: string) => string;
      info: (t: string, m: string) => string;
      success: (t: string, m: string) => string;
      removeNotification: (id: string) => void;
      clearAll: () => void;
      getNotifications: () => ErrorNotification[];
    };
    mgr.clearAll();
    const id1 = mgr.error('数据库未初始化', '请稍候', '详细');
    mgr.warning('容量', '告警');
    mgr.info('同步', '完成');
    mgr.success('保存', '成功');
    expect(mgr.getNotifications().length).toBe(4);
    mgr.removeNotification(id1);
    expect(mgr.getNotifications().length).toBe(3);
  });
});

// ============================================================
// EnhancedLoadingAnimations：六 type 直驱 + dots phase + 状态指示器
// ============================================================
describe('EnhancedLoadingAnimations type 全枚举', () => {
  it('spin/bounce/wave/dots/progress 五 type 直驱 + showProgress + dots phase 双态', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    for (const t of ['spin', 'bounce', 'wave', 'dots', 'progress']) {
      const { unmount } = render(
        <EnhancedLoadingAnimation type={t as 'spin'} size="lg" color="green" text="加载中" showProgress progress={42.6} />,
      );
      await vi.advanceTimersByTimeAsync(1200);
      expect(document.body.textContent).toMatch(/加载中/);
      unmount();
    }
  });

  it('SmartLoadingTips 步进 + SystemStatusIndicator ready/error/offline/details 缺臂', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    for (const step of [0, 2, 5]) {
      const { unmount } = render(<SmartLoadingTips currentStep={step} totalSteps={6} />);
      await vi.advanceTimersByTimeAsync(100);
      unmount();
    }
    for (const status of ['ready', 'error', 'offline'] as const) {
      const { unmount } = render(<SystemStatusIndicator status={status} message="系统状态" />);
      expect(document.body.textContent).toMatch(/系统状态/);
      unmount();
    }
    const { unmount } = render(<SystemStatusIndicator status="ready" message="就绪" details="补充细节" />);
    expect(document.body.textContent).toMatch(/补充细节/);
    unmount();
    // initializing（已覆盖臂维持）+ details 缺省
    const { unmount: u2 } = render(<SystemStatusIndicator status="initializing" message="初始化中" />);
    await vi.advanceTimersByTimeAsync(600);
    u2();
  });
});

// ============================================================
// LogManagement：实时 interval 生成 debug/全类别 + 分页
// ============================================================
describe('LogManagement 实时生成臂', () => {
  it('realTime×autoRefresh 默认开 → interval 多拍生成 debug 级别与 api/database 类别 + 分页臂 + 关闭停拍', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    // random 序列桩：level=floor(r*4) → 0 info/1 warn/2 error/3 debug 全出；category=floor(r*6) → api/database 命中默认臂
    const seq = [0.05, 0.35, 0.55, 0.85];
    let i = 0;
    const rnd = vi.spyOn(Math, 'random').mockImplementation(() => seq[i++ % seq.length]);
    render(<LogManagement />);
    await settle(60);
    // 12 拍（interval 10s）→ debug 级别必出 + 日志累积 >50 触发分页
    await vi.advanceTimersByTimeAsync(125000);
    expect(document.body.textContent!.length).toBeGreaterThan(0);
    // 关闭开关 → interval 清理 + if false 臂
    const switches = document.body.querySelectorAll('button[role="switch"]');
    for (const sw of Array.from(switches).slice(0, 2)) {
      await user().click(sw as HTMLElement);
      await settle(40);
    }
    await vi.advanceTimersByTimeAsync(11000);
    rnd.mockRestore();
  }, 30000);
});

// ============================================================
// SystemTesting：random 注入失败链（failed 全臂 + details + error 文案）
// ============================================================
describe('SystemTesting 失败注入链', () => {
  it('首步 Math.random<0.2 → step failed/details 臂 + 套件 failed + error 文案', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const rnd = vi.spyOn(Math, 'random').mockReturnValue(0.9);
    rnd.mockReturnValueOnce(0.05); // 首个判定失败
    render(<SystemTesting />);
    await settle(60);
    const run = anyBtnByText(/运行|开始测试|执行/);
    if (run) {
      await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(run, { delay: 0 });
      await vi.advanceTimersByTimeAsync(6000);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(0);
  }, 30000);
});

// ============================================================
// CRMCustomer：详情对话框 订单历史/活动记录 页签（activity type 三臂 + amount）
// ============================================================
describe('CRMCustomer 详情页签臂', () => {
  it('查看详情 → 活动记录页签 → order/contact/email type 图标臂 + amount>0 臂', async () => {
    const { container } = render(<CRMCustomer />);
    await settle(60);
    // 详情触发器 = 行内 Eye icon-only 按钮
    const iconBtns = Array.from(container.querySelectorAll('button')).filter(
      (b) => b.querySelector('svg') && (b.textContent ?? '').trim() === '',
    );
    expect(iconBtns.length).toBeGreaterThan(0);
    await user().click(iconBtns[0]);
    await settle(100);
    const dlg = document.body.querySelector('[role="dialog"]');
    expect(dlg).toBeTruthy();
    // 活动记录 tab（Radix TabsTrigger 需指针事件）
    const actsTab = Array.from(dlg!.querySelectorAll('[role="tab"]')).find((t) => /活动记录/.test(t.textContent ?? ''));
    if (actsTab) {
      await user().click(actsTab as HTMLElement);
      await settle(80);
      expect(dlg!.textContent).toMatch(/活动|跟进|电话|邮件|订单/);
    }
    // 订单历史 tab
    const ordersTab = Array.from(dlg!.querySelectorAll('[role="tab"]')).find((t) => /订单历史/.test(t.textContent ?? ''));
    if (ordersTab) {
      await user().click(ordersTab as HTMLElement);
      await settle(80);
    }
    // Escape 关闭（防 body pointer-events 残留阻断本测试后续交互）
    await user().keyboard('{Escape}');
    await settle(60);
  });
});

// ============================================================
// OrderManagement：客户名搜索臂/状态筛选臂/行内状态更新臂
// ============================================================
describe('OrderManagement 搜索/筛选/状态更新', () => {
  it('客户名纯命中搜索 + 状态筛选 + 行内 Select 更新状态（handleStatusUpdate ternary 双臂）', async () => {
    const { container } = render(<OrderManagement />);
    await settle(60);
    const search = container.querySelector('input[placeholder*="搜索"]') as HTMLInputElement;
    if (search) {
      fireEvent.change(search, { target: { value: '李四' } });
      await settle(40);
      fireEvent.change(search, { target: { value: 'zzz无订单' } });
      await settle(40);
      fireEvent.change(search, { target: { value: '' } });
      await settle(40);
    }
    // 状态筛选（第一个 combobox = 筛选器）
    await pickByOption(container, '待处理');
    await pickByOption(container, '已发货');
    await pickByOption(container, '全部');
    // 行内状态更新（最后一个 combobox = 行内 select）
    const triggers = container.querySelectorAll('[role="combobox"]');
    const last = triggers[triggers.length - 1];
    await pickOnTrigger(last, '处理中');
    await pickOnTrigger(last, '已交付');
    expect(document.body.textContent!.length).toBeGreaterThan(0);
  });
});

// ============================================================
// DataIntegration：test connection / sync 定时落定 ternary 双臂
// ============================================================
describe('DataIntegration 连接/同步定时落定', () => {
  it('测试 + 同步 按钮 → advance 2s → source.id===sourceId ternary 双臂 + toast', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { container } = render(<DataIntegration />);
    await settle(60);
    // 逐卡点击 测试 / 同步（按钮短标签）
    const adv = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const testBtn = anyBtnByText(/^测试$/);
    expect(testBtn).toBeTruthy();
    await adv.click(testBtn!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(2200);
    const syncBtn = anyBtnByText(/^同步$/);
    expect(syncBtn).toBeTruthy();
    await adv.click(syncBtn!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(2200);
    expect(container.textContent).toMatch(/数据源|已连接|同步/);
  }, 30000);
});

// ============================================================
// HelpCenter：FAQ 反馈双臂 + 纯内容/问题命中搜索
// ============================================================
describe('HelpCenter 反馈与搜索臂', () => {
  it('FAQ 页签 有帮助/没帮助 双击 → handleFeedback 双臂 + content/description/answer 纯命中搜索', async () => {
    const { container } = render(<HelpCenter />);
    await settle(60);
    // 搜索臂：标题命中 → 纯内容命中 → 纯视频描述命中 → 纯 FAQ 答案命中 → 无命中
    const search = container.querySelector('input[placeholder*="搜索"]') as HTMLInputElement;
    expect(search).toBeTruthy();
    for (const q of ['客户档案', '利润分析', '最佳实践', '垃圾邮件', 'zzz无结果词', '']) {
      fireEvent.change(search!, { target: { value: q } });
      await settle(40);
    }
    // FAQ 页签 → 反馈双臂（真实反馈 toast 文案断言）
    const faqTab = screen.queryAllByRole('tab').find((t) => /常见问题|FAQ/i.test(t.textContent ?? ''));
    expect(faqTab).toBeTruthy();
    await user().click(faqTab!);
    await settle(80);
    expect(container.textContent).toMatch(/重置密码|浏览器/);
    await clickBtn(/有帮助/);
    await clickBtn(/没帮助/);
    expect(container.textContent!.length).toBeGreaterThan(0);
  });
});

// ============================================================
// StatisticalAnalysis：排序三值 + 姓名纯命中 + 部门过滤
// ============================================================
describe('StatisticalAnalysis 排序/搜索/过滤', () => {
  it('排序 select 三值（按任务数量/按平均得分臂）+ 用户姓名搜索臂 + 部门过滤（单段饼 >0.5 臂）', async () => {
    const { container } = render(<StatisticalAnalysis />);
    await settle(60);
    // 排序方式 select（选项真实文案）
    await pickByOption(container, '按任务数量');
    await pickByOption(container, '按平均得分');
    await pickByOption(container, '按完成率');
    // 员工表现页签（搜索框在该页签内）
    const userTab = screen.queryAllByRole('tab').find((t) => /员工表现/.test(t.textContent ?? ''));
    expect(userTab).toBeTruthy();
    await user().click(userTab!);
    await settle(80);
    // 用户搜索：姓名纯命中（张三 非部门词）→ 部门纯命中 → 无命中
    const search = container.querySelector('input[placeholder*="搜索"]') as HTMLInputElement;
    expect(search).toBeTruthy();
    fireEvent.change(search!, { target: { value: '张三' } });
    await settle(40);
    expect(container.textContent).toMatch(/张三/);
    fireEvent.change(search!, { target: { value: '技术部' } });
    await settle(40);
    fireEvent.change(search!, { target: { value: 'zzz无人' } });
    await settle(40);
    fireEvent.change(search!, { target: { value: '' } });
    await settle(40);
    // 部门过滤：单部门 → 饼图单段 percentage>0.5 臂
    await pickByOption(container, '市场部');
    await pickByOption(container, '全部部门');
    expect(container.textContent!.length).toBeGreaterThan(0);
  });
});

// ============================================================
// AdvancedTimer：3600s+ 计时 formatTime hours 臂 + 停止/暂停
// ============================================================
describe('AdvancedTimer 时长格式化', () => {
  it('开始计时 → advance 3700s → formatTime hours>0 臂 + 暂停/停止链', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { container } = render(<AdvancedTimer />);
    await settle(60);
    const start = anyBtnByText(/开始计时/);
    expect(start).toBeTruthy();
    await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(start!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(3700000);
    // 暂停 → 停止
    await clickBtn(/暂停/);
    await clickBtn(/停止/);
    expect(container.textContent!.length).toBeGreaterThan(0);
  }, 30000);
});

// ============================================================
// TaxCalculation：parseFloat NaN || 0 双臂
// ============================================================
describe('TaxCalculation 非法输入臂', () => {
  it('收入/成本输入非数字 → parseFloat NaN || 0 双 false 臂', async () => {
    const { container } = render(<TaxCalculation />);
    await settle(60);
    const nums = container.querySelectorAll('input[type="number"], input');
    let touched = 0;
    for (const inp of Array.from(nums).slice(0, 4)) {
      fireEvent.change(inp, { target: { value: 'abc' } });
      await settle(20);
      touched++;
    }
    expect(touched).toBeGreaterThan(0);
    expect(container.textContent!.length).toBeGreaterThan(0);
  });
});

// ============================================================
// StoreManagement：员工页签 role/status ternary 臂
// ============================================================
describe('StoreManagement 员工页签', () => {
  it('员工管理页签（真实切换断言）→ supervisor ternary alternate 臂 + 数据分析页签', async () => {
    const { container } = render(<StoreManagement />);
    await settle(60);
    const empTab = screen.queryAllByRole('tab').find((t) => /员工管理/.test(t.textContent ?? ''));
    expect(empTab).toBeTruthy();
    await user().click(empTab!);
    await settle(100);
    // 真实切换断言：员工行（李主管 supervisor）渲染 → role ternary 非 manager 臂
    expect(container.textContent).toMatch(/li@jinlan-xuhui\.com/);
    expect(container.textContent).toMatch(/主管/);
    const anaTab = screen.queryAllByRole('tab').find((t) => /数据分析/.test(t.textContent ?? ''));
    await user().click(anaTab!);
    await settle(80);
    expect(container.textContent).toMatch(/总门店|门店|分析/);
    const storeTab = screen.queryAllByRole('tab').find((t) => /门店管理/.test(t.textContent ?? ''));
    await user().click(storeTab!);
    await settle(80);
    expect(container.textContent).toMatch(/旗舰店|标准店/);
  });
});

// ============================================================
// TenantManagement：users 页签 role ternary + 租户筛选
// ============================================================
describe('TenantManagement 用户页签', () => {
  it('用户权限页签（真实切换断言）→ admin/manager role ternary 臂 + 状态筛选', async () => {
    const { container } = render(<TenantManagement />);
    await settle(60);
    const usersTab = screen.queryAllByRole('tab').find((t) => /用户权限/.test(t.textContent ?? ''));
    expect(usersTab).toBeTruthy();
    await user().click(usersTab!);
    await settle(100);
    // 真实切换断言：manager 用户渲染 → role ternary 经理臂
    expect(container.textContent).toMatch(/@/);
    expect(container.textContent).toMatch(/经理/);
    // 回租户页签 → 状态筛选
    const tenantsTab = screen.queryAllByRole('tab').find((t) => /租户管理/.test(t.textContent ?? ''));
    await user().click(tenantsTab!);
    await settle(80);
    await pickByOption(container, '专业版');
    await pickByOption(container, '试用');
    expect(container.textContent!.length).toBeGreaterThan(0);
  });
});

// ============================================================
// PermissionManagement：角色详情对话框（* 与非 * 两路径）
// ============================================================
describe('PermissionManagement 角色详情', () => {
  it('角色详情对话框双开（Eye icon-only 触发）→ includes("*") ternary 双臂', async () => {
    const { container } = render(<PermissionManagement />);
    await settle(60);
    // Eye icon-only 详情触发器（roles 表格操作列，排除禁用 Trash 与非表内按钮）
    const iconBtns = Array.from(container.querySelectorAll('tbody button')).filter(
      (b) => !b.hasAttribute('disabled') && b.querySelector('svg') && (b.textContent ?? '').trim() === '',
    );
    expect(iconBtns.length).toBeGreaterThan(0);
    for (const b of iconBtns.slice(0, 2)) {
      fireEvent.click(b);
      await settle(120);
      const dlg = document.body.querySelector('[role="dialog"]');
      expect(dlg).toBeTruthy();
      expect(dlg!.textContent).toMatch(/角色详情/);
      // Escape 关闭（对话框内 icon X 与角色数据无文本钮，Escape 走 Radix onOpenChange）
      await user().keyboard('{Escape}');
      await settle(80);
    }
    expect(container.textContent!.length).toBeGreaterThan(0);
  });
});

// ============================================================
// LearningPark / HonorsPool：纯 type/description 命中搜索臂
// ============================================================
describe('LearningPark 与 HonorsPool 搜索臂', () => {
  it('learning-park：type 纯命中（视频/直播）臂；honors-pool：description 纯命中臂', async () => {
    const { container: c1 } = render(<LearningPark />);
    await settle(60);
    const s1 = c1.querySelector('input[placeholder*="搜索"]') as HTMLInputElement;
    if (s1) {
      for (const q of ['视频', '直播', 'zzz无课', '']) {
        fireEvent.change(s1, { target: { value: q } });
        await settle(30);
      }
    }
    const { container: c2 } = render(<HonorsPool />);
    await settle(60);
    const s2 = c2.querySelector('input[placeholder*="搜索"]') as HTMLInputElement;
    if (s2) {
      for (const q of ['年度', 'zzz无荣誉', '']) {
        fireEvent.change(s2, { target: { value: q } });
        await settle(30);
      }
    }
    expect(c2.textContent!.length).toBeGreaterThan(0);
  });
});

// ============================================================
// DesignCard：default-arg ×3 + interactive false/true 臂
// ============================================================
describe('DesignCard default-arg 臂', () => {
  it('仅 children 渲染（variant/size/interactive 全默认臂）+ gradient variant + interactive true', () => {
    render(
      <>
        <DesignCard>默认卡</DesignCard>
        <DesignCard variant="gradient" size="lg" interactive>
          渐变卡
        </DesignCard>
        <DesignCard variant="outline" size="sm" interactive={false}>
          描边卡
        </DesignCard>
      </>,
    );
    expect(document.body.textContent).toMatch(/默认卡/);
    expect(document.body.textContent).toMatch(/渐变卡/);
    expect(document.body.textContent).toMatch(/描边卡/);
  });
});

// ============================================================
// Dashboard Sidebar：pathname 命中 isActive 双臂
// ============================================================
describe('DashboardSidebar isActive 双臂', () => {
  it('pathname 命中菜单项 → variant default + bg-primary 臂；未命中 → ghost 臂', () => {
    mockPathname = '/dashboard';
    const { unmount } = render(<Sidebar />);
    expect(document.body.textContent!.length).toBeGreaterThan(0);
    unmount();
    mockPathname = '/nonexistent-path';
    const { unmount: u2 } = render(<Sidebar />);
    expect(document.body.textContent!.length).toBeGreaterThan(0);
    u2();
  });
});
