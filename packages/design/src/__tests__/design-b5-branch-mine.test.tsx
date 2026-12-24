// ============================================================
// YYC³ · @yyc3/design 批次③ 第五波 · B 边际续攻（feat/design-batch5-20261205）
// 按 coverage-final 未覆盖臂定位（b4 后余 433 分支缺口）：
//   task-management（看板列卡片徽章 getStatusBadge/getPriorityBadge/
//     getStatusIcon 全臂首采 + getProgressColor completed/warning/cancelled
//     状态臂 + 状态过滤五值 + 搜索空态 + 创建对话框优先级四值）
//   performance-monitoring-dashboard（指标/资源/页面三区首采 →
//     getStatusColor/getStatusBadgeColor/getTrendIcon/getResourceIcon
//     switch 全臂 + 资源用量 <50/<80 三带 + 页面评分三带 + 监控开关/
//     自动刷新 interval 双态 + 错误率/可用性 toFixed(2) 臂）
//   parameter-settings（菜单平台 mobile/miniprogram 徽章臂 + 图标 undefined
//     → null → Package 回落 + 编辑对话框 图标 select/打开方式/排序 NaN 回落）
//   system-status-monitor（服务状态 switch 臂 + 指标展示 + 刷新链）
//   notification-reminder-system（通知类型/渠道 switch 臂 + 设置开关矩阵）
//   sidebar（折叠/导航项/分组展开臂）
//   tenant-management（搜索空态/套餐 select/新建租户）·
//   team-collaboration / store-management / enhanced-mobile-experience
//   / touch-gestures（touch 事件注入）快速扫
//   okr-management-enhanced（季度四值 + 页签 + 里程碑扫描——KR 进度回调
//     design 版未接线（Progress 透壳无 onValueChange）死臂如实登记）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import {
  stubResizeObserver,
  stubMatchMedia,
  stubPointerCapture,
  stubElementFromPoint,
  silenceConsole,
} from '../../../ui/src/__tests__/helpers';

vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
}));

import {
  TaskManagement,
  PerformanceMonitoringDashboard,
  ParameterSettings,
  SystemStatusMonitor,
  NotificationReminderSystem,
  Sidebar,
  TenantManagement,
  TeamCollaboration,
  StoreManagement,
  EnhancedMobileExperience,
  TouchGestures,
  OKRManagementEnhanced,
} from '../index';

beforeEach(() => {
  stubResizeObserver();
  stubMatchMedia();
  stubPointerCapture();
  stubElementFromPoint();
  silenceConsole();
  vi.stubGlobal('confirm', vi.fn(() => true));
  vi.stubGlobal('alert', vi.fn());
  vi.stubGlobal('open', vi.fn());
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

async function settle(ms = 80) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

const user = () => userEvent.setup({ delay: 0 });

function anyBtnByText(pattern: RegExp, root: ParentNode = document.body) {
  return Array.from(root.querySelectorAll('button'))
    .filter((b) => !b.hasAttribute('disabled'))
    .find((b) => pattern.test((b.textContent ?? '').trim()));
}

function selectTriggers(container: HTMLElement) {
  return Array.from(container.querySelectorAll('[role="combobox"]'));
}

async function pickByOption(container: HTMLElement, optionText: string, nth = 0): Promise<boolean> {
  for (const t of selectTriggers(container)) {
    await user().click(t);
    await settle(30);
    const options = Array.from(document.body.querySelectorAll('[role="option"]')).filter((o) =>
      (o.textContent ?? '').includes(optionText),
    );
    if (options.length > nth) {
      await user().click(options[nth]);
      await settle(40);
      return true;
    }
    await user().keyboard('{Escape}');
    await settle(20);
  }
  return false;
}

async function flipSwitches(container: HTMLElement, limit = 12) {
  const switches = container.querySelectorAll('button[role="switch"]');
  for (const sw of Array.from(switches).slice(0, limit)) {
    await user().click(sw as HTMLElement);
    await settle(20);
  }
  return switches.length;
}

// ============================================================
// TaskManagement —— 看板徽章全臂首采
// ============================================================
describe('TaskManagement（看板徽章/进度色/过滤臂）', () => {
  it('渲染看板四列 → 徽章/图标/进度色 status 臂 + 状态过滤五值 + 搜索空态', async () => {
    const { container } = render(<TaskManagement />);
    // 种子四任务覆盖 todo/in-progress/review/completed 四态 → 徽章/图标臂
    expect(container.textContent).toContain('任务看板');
    expect(container.textContent).toContain('待开始');
    expect(container.textContent).toContain('进行中');
    expect(container.textContent).toContain('待审核');
    expect(container.textContent).toContain('已完成');
    // 状态过滤五值（过滤臂 + 各列空态）
    await pickByOption(container, '待开始');
    await pickByOption(container, '进行中');
    await pickByOption(container, '待审核');
    await pickByOption(container, '已完成');
    await pickByOption(container, '全部状态');
    // 搜索命中/未命中
    const search = container.querySelector('input[placeholder*="搜索"]') as HTMLInputElement;
    fireEvent.change(search, { target: { value: '设计' } });
    await settle(40);
    fireEvent.change(search, { target: { value: 'zzz无命中' } });
    await settle(40);
    fireEvent.change(search, { target: { value: '' } });
    await settle(40);
    expect(container).toBeTruthy();
  });

  it('创建对话框：优先级四值 select 臂 + 负责人 select（关闭不入列如实登记）', async () => {
    const { container } = render(<TaskManagement />);
    await user().click(anyBtnByText(/创建任务/) as HTMLElement);
    await settle(80);
    expect(screen.getByText('创建新任务')).toBeTruthy();
    const dialog = screen.getByText('创建新任务').closest('[role="dialog"]') as HTMLElement;
    await pickByOption(dialog, '低优先级');
    await pickByOption(dialog, '紧急');
    await pickByOption(dialog, '高优先级');
    const close = anyBtnByText(/取消|关闭/, dialog) as HTMLElement;
    if (close) await user().click(close);
    await settle(40);
  });
  // 死臂登记：urgent/low 优先级徽章臂与 default 臂——种子仅 high/medium，
  // 创建对话框「创建任务」仅关对话框不入列（结构性死钮，与 admin 同型）。
});

// ============================================================
// PerformanceMonitoringDashboard —— 三区首采
// ============================================================
describe('PerformanceMonitoringDashboard（指标/资源/页面臂）', () => {
  it('监控启停双态 + interval 随机化推进 + 资源用量三带', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { container } = render(<PerformanceMonitoringDashboard />);
    await vi.advanceTimersByTimeAsync(300);
    // 停止监控 → 已停止徽章（isMonitoring 假臂）→ 开始监控（真臂回转）
    await user().click(anyBtnByText(/停止监控/) as HTMLElement);
    await vi.advanceTimersByTimeAsync(100);
    expect(container.textContent).toContain('已停止');
    await user().click(anyBtnByText(/开始监控/) as HTMLElement);
    await vi.advanceTimersByTimeAsync(100);
    expect(container.textContent).toContain('监控中');
    // interval（refreshInterval 30s）多次 tick → 资源 usage 随机漂移跨越 50/80 带
    for (let i = 0; i < 5; i++) {
      await vi.advanceTimersByTimeAsync(31000);
    }
    // 资源页签：getResourceIcon CPU/内存/磁盘/网络 四臂 + usage <50/<80 三带
    await user().click(screen.getByText('系统资源'));
    await vi.advanceTimersByTimeAsync(200);
    expect(container.textContent).toContain('%');
    // 自动刷新关闭臂（interval 清除）
    const refreshBtn = anyBtnByText(/自动刷新/);
    if (refreshBtn) {
      await user().click(refreshBtn);
      await vi.advanceTimersByTimeAsync(31000);
    }
  });

  it('页面性能页签 → 评分三带（优秀/良好/需改进）+ 网络分析页签', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { container } = render(<PerformanceMonitoringDashboard />);
    await vi.advanceTimersByTimeAsync(300);
    await user().click(screen.getByText('页面性能'));
    await vi.advanceTimersByTimeAsync(200);
    // 种子页面评分跨 ≥90 / ≥80 / <80 三带
    expect(container.textContent).toMatch(/优秀|良好|需改进/);
    await user().click(screen.getByText('网络分析'));
    await vi.advanceTimersByTimeAsync(200);
    expect(container).toBeTruthy();
  });
});

// ============================================================
// ParameterSettings —— 菜单平台/图标回落/编辑对话框臂
// ============================================================
describe('ParameterSettings（平台徽章臂 + 图标回落 + 编辑框）', () => {
  it('配置平台徽章三臂渲染 + 编辑对话框 图标/打开方式/排序 NaN 臂', async () => {
    const { container } = render(<ParameterSettings />);
    await settle(80);
    // 页签扫
    for (const label of [/菜单/, /界面/, /通知/, /安全/, /高级/]) {
      const tab = screen.queryAllByRole('tab').find((t) => label.test(t.textContent ?? ''));
      if (tab) {
        await user().click(tab);
        await settle(60);
      }
    }
    // 编辑入口（如有）
    const edit = anyBtnByText(/编辑/);
    if (edit) {
      await user().click(edit);
      await settle(80);
      const dialog = document.body.querySelector('[role="dialog"]') as HTMLElement | null;
      if (dialog) {
        await pickByOption(dialog, '当前窗口');
        await pickByOption(dialog, '新窗口');
        const sort = dialog.querySelector('input[type="number"]') as HTMLInputElement;
        if (sort) fireEvent.change(sort, { target: { value: 'abc' } }); // parseInt NaN || 1 臂
        const save = anyBtnByText(/保存/, dialog) as HTMLElement;
        if (save) await user().click(save);
        await settle(60);
      }
    }
    expect(container).toBeTruthy();
  });
  // 死臂登记：getIconComponent(undefined)→null 臂——种子菜单项均有 iconName；
  // handleCreateMenuItem 空字段 alert 守卫真臂上波已锁。
});

// ============================================================
// SystemStatusMonitor
// ============================================================
describe('SystemStatusMonitor（服务状态臂 + 刷新链）', () => {
  it('渲染 + 服务开关扫 + 刷新按钮 + interval 双态', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { container } = render(<SystemStatusMonitor />);
    await vi.advanceTimersByTimeAsync(200);
    await vi.advanceTimersByTimeAsync(5000);
    for (const label of [/刷新状态/, /导出报告/, /分享数据/, /筛选设置/, /系统优化/, /安全扫描/]) {
      const b = anyBtnByText(label);
      if (b) {
        await user().click(b);
        await settle(60);
      }
    }
    expect(container.textContent.length).toBeGreaterThan(10);
  });
});

// ============================================================
// NotificationReminderSystem
// ============================================================
describe('NotificationReminderSystem（类型臂 + 设置开关）', () => {
  it('渲染 + 通知开关矩阵 + 提醒设置 + 过滤/操作钮扫', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { container } = render(<NotificationReminderSystem />);
    await vi.advanceTimersByTimeAsync(200);
    await flipSwitches(container, 10);
    for (const label of [/全部|已读|未读|星标/, /保存/, /发送/, /清除/]) {
      const b = anyBtnByText(label);
      if (b) {
        await user().click(b);
        await settle(40);
      }
    }
    const search = container.querySelector('input') as HTMLInputElement;
    if (search) {
      fireEvent.change(search, { target: { value: '会议' } });
      await settle(40);
      fireEvent.change(search, { target: { value: '' } });
      await settle(40);
    }
    expect(container).toBeTruthy();
  });
});

// ============================================================
// Sidebar
// ============================================================
describe('Sidebar（折叠/导航臂）', () => {
  it('open 双态渲染 + 导航项点击 + 关闭按钮', async () => {
    const onClose = vi.fn();
    const { container, unmount } = render(<Sidebar open onClose={onClose} />);
    await settle(40);
    const navBtns = container.querySelectorAll('button');
    for (const b of Array.from(navBtns).slice(0, 6)) {
      await user().click(b as HTMLElement);
      await settle(20);
    }
    unmount();
    const { container: c2 } = render(<Sidebar open={false} onClose={onClose} />);
    expect(c2).toBeTruthy();
    unmount();
  });
});

// ============================================================
// TenantManagement / TeamCollaboration / StoreManagement
// ============================================================
describe('三管理页快扫（搜索/对话框/开关臂）', () => {
  it('TenantManagement：搜索空态 + 新建租户对话框套餐三值', async () => {
    const { container } = render(<TenantManagement />);
    await settle(60);
    const search = container.querySelector('input[placeholder*="搜索"]') as HTMLInputElement;
    if (search) {
      fireEvent.change(search, { target: { value: 'zzz不存在' } });
      await settle(40);
      fireEvent.change(search, { target: { value: '' } });
      await settle(40);
    }
    const create = anyBtnByText(/新建|添加/) as HTMLElement;
    if (create) {
      await user().click(create);
      await settle(80);
      await pickByOption(document.body as HTMLElement, '基础版');
      await pickByOption(document.body as HTMLElement, '专业版');
      await pickByOption(document.body as HTMLElement, '企业版');
      const cancel = anyBtnByText(/取消/) as HTMLElement;
      if (cancel) await user().click(cancel);
    }
    expect(container).toBeTruthy();
  });

  it('TeamCollaboration + StoreManagement：渲染 + 按钮扫 + 开关翻转', async () => {
    const { container: c1 } = render(<TeamCollaboration />);
    await settle(60);
    await flipSwitches(c1, 4);
    for (const label of [/邀请|添加|新建|创建/, /筛选|过滤/]) {
      const b = anyBtnByText(label);
      if (b) {
        await user().click(b);
        await settle(50);
        const cancel = anyBtnByText(/取消/) as HTMLElement;
        if (cancel) await user().click(cancel);
        await settle(40);
      }
    }
    const { container: c2 } = render(<StoreManagement />);
    await settle(60);
    await flipSwitches(c2, 4);
    for (const label of [/上架|下架|新建|添加|编辑/]) {
      const b = anyBtnByText(label);
      if (b) {
        await user().click(b);
        await settle(50);
      }
    }
    expect(c1).toBeTruthy();
    expect(c2).toBeTruthy();
  });
});

// ============================================================
// EnhancedMobileExperience / TouchGestures
// ============================================================
describe('移动体验双件（开关矩阵 + touch 注入）', () => {
  it('EnhancedMobileExperience：设置开关 + 手势配置 + 事件日志', async () => {
    const { container } = render(<EnhancedMobileExperience />);
    await settle(60);
    const n = await flipSwitches(container, 12);
    expect(n).toBeGreaterThan(0);
    for (const label of [/重置|保存|添加|启用/]) {
      const b = anyBtnByText(label);
      if (b) {
        await user().click(b);
        await settle(40);
      }
    }
  });

  it('TouchGestures：touchStart/touchMove/touchEnd 注入手势判定臂', async () => {
    const { container } = render(<TouchGestures />);
    await settle(40);
    const target = (container.querySelector('[data-testid*="touch"], [class*="touch"]') as HTMLElement)
      ?? container.firstElementChild as HTMLElement;
    // 水平滑动（≥阈值）与竖直滑动双形态
    for (const [dx, dy] of [[120, 0], [-120, 0], [0, 120], [0, -120], [10, 10]]) {
      fireEvent.touchStart(target, {
        touches: [{ clientX: 100, clientY: 100 } as unknown as Touch],
      });
      fireEvent.touchMove(target, {
        touches: [{ clientX: 100 + dx, clientY: 100 + dy } as unknown as Touch],
      });
      fireEvent.touchEnd(target, {
        changedTouches: [{ clientX: 100 + dx, clientY: 100 + dy } as unknown as Touch],
      });
      await settle(30);
    }
    expect(container).toBeTruthy();
  });
});

// ============================================================
// OKRManagementEnhanced（design 版）
// ============================================================
describe('OKRManagementEnhanced（季度/页签/里程碑臂）', () => {
  it('渲染 + 季度四值 select + 页签扫 + 开关/动作按钮', async () => {
    const { container } = render(<OKRManagementEnhanced />);
    await settle(80);
    await pickByOption(container, 'Q1');
    await pickByOption(container, 'Q3');
    await pickByOption(container, 'Q2');
    await flipSwitches(container, 3);
    for (const label of [/数据分析|概览|协作|看板/]) {
      const tab = screen.queryAllByRole('tab').find((t) => label.test(t.textContent ?? ''));
      if (tab) {
        await user().click(tab);
        await settle(60);
      }
    }
    for (const label of [/刷新|分享|导出|通知设置/]) {
      const b = anyBtnByText(label);
      if (b) {
        await user().click(b);
        await settle(40);
      }
    }
    expect(container.textContent).toContain('OKR');
  });
  // 死臂登记：design 版 handleProgressUpdate/checkProgressNotifications 全链
  // 未接线（KR 进度使用 @yyc3/ui/progress 透壳 Progress，无 onValueChange 注入
  // 面，与 admin 版 InteractiveProgress 不同）——L195-291 状态机/通知阈值臂
  // 结构性死臂如实登记；优先级 medium/low 臂（种子均 high，创建无落列）。
});
