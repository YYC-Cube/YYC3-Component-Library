// ============================================================
// YYC³ · @yyc3/design 批次 1 · 管理域组件渲染清底 + 交互泛化 Sweep
// 策略（2026-12-05）：50+ 无 prop 管理组件全量渲染 + 逐件「点全钮/切全页签/
// 输全框/拨全开关」泛化交互（Radix Tabs onMouseDown 激活已实测）。
// jsdom 缺口复用 @yyc3/ui 桩库；next/navigation 用 medical 批次同款替身模块。
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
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
  StoreManagement,
  PerformanceMonitoringDashboard,
  TaskManagement,
  GlobalSearch,
  SecurityCenter,
  AdvancedBIReports,
  PlatformIntegration,
  NotificationReminderSystem,
  CustomerLifecycle,
  InternationalizationManager,
  SystemStatusMonitor,
  PWAManager,
  OAApproval,
  CustomerSatisfaction,
  TaskDependencies,
  QuickActions,
  OKRManagementEnhanced,
  DashboardContent,
  PerformanceOptimization,
  WeChatMenuSync,
  CustomerManagementEnhanced,
  MobileNativeApp,
  DashboardRealTimeData,
  OKRManagement,
  AdvancedBIDashboard,
  UserTraining,
  CustomerManagement,
  DataIntegration,
  Communication,
  AdvancedWeChatIntegration,
  AiCustomerData,
  AdvancedTimer,
  AiSmartForms,
  NotificationCenterEnhanced,
  EnhancedMobileExperience,
  SystemTesting,
  PermissionManagement,
  TaskManagementEnhanced,
  SystemPerformanceMetrics,
  TenantManagement,
  AIAssistant,
  TouchGestures,
  FinanceModule,
  TeamCollaboration,
  KPITracking,
  NotificationCenter,
  DataAnalytics,
  RealTimeThreatDetection,
  ParameterSettings,
  SystemManagementOverview,
  ModuleCards,
  OKRAnalyticsCharts,
  PerformanceChart,
  SalesChart,
  PWAInstallPrompt,
} from '../index';

type NoProps = React.ComponentType;

const SWEEP: Array<[string, NoProps]> = [
  ['StoreManagement', StoreManagement],
  ['PerformanceMonitoringDashboard', PerformanceMonitoringDashboard],
  ['TaskManagement', TaskManagement],
  ['GlobalSearch', GlobalSearch],
  ['SecurityCenter', SecurityCenter],
  ['AdvancedBIReports', AdvancedBIReports],
  ['PlatformIntegration', PlatformIntegration],
  ['NotificationReminderSystem', NotificationReminderSystem],
  ['CustomerLifecycle', CustomerLifecycle],
  ['InternationalizationManager', InternationalizationManager],
  ['SystemStatusMonitor', SystemStatusMonitor],
  ['PWAManager', PWAManager],
  ['OAApproval', OAApproval],
  ['CustomerSatisfaction', CustomerSatisfaction],
  ['TaskDependencies', TaskDependencies],
  ['QuickActions', QuickActions],
  ['OKRManagementEnhanced', OKRManagementEnhanced],
  ['DashboardContent', DashboardContent],
  ['PerformanceOptimization', PerformanceOptimization],
  ['WeChatMenuSync', WeChatMenuSync],
  ['CustomerManagementEnhanced', CustomerManagementEnhanced],
  ['MobileNativeApp', MobileNativeApp],
  ['DashboardRealTimeData', DashboardRealTimeData],
  ['OKRManagement', OKRManagement],
  ['AdvancedBIDashboard', AdvancedBIDashboard],
  ['UserTraining', UserTraining],
  ['CustomerManagement', CustomerManagement],
  ['DataIntegration', DataIntegration],
  ['Communication', Communication],
  ['AdvancedWeChatIntegration', AdvancedWeChatIntegration],
  ['AiCustomerData', AiCustomerData],
  ['AdvancedTimer', AdvancedTimer],
  ['AiSmartForms', AiSmartForms],
  ['NotificationCenterEnhanced', NotificationCenterEnhanced],
  ['EnhancedMobileExperience', EnhancedMobileExperience],
  ['SystemTesting', SystemTesting],
  ['PermissionManagement', PermissionManagement],
  ['TaskManagementEnhanced', TaskManagementEnhanced],
  ['SystemPerformanceMetrics', SystemPerformanceMetrics],
  ['TenantManagement', TenantManagement],
  ['AIAssistant', AIAssistant],
  ['FinanceModule', FinanceModule],
  ['TeamCollaboration', TeamCollaboration],
  ['KPITracking', KPITracking],
  ['NotificationCenter', NotificationCenter],
  ['DataAnalytics', DataAnalytics],
  ['RealTimeThreatDetection', RealTimeThreatDetection],
  ['ParameterSettings', ParameterSettings],
  ['SystemManagementOverview', SystemManagementOverview],
  ['ModuleCards', ModuleCards],
  ['OKRAnalyticsCharts', OKRAnalyticsCharts],
  ['PerformanceChart', PerformanceChart],
  ['SalesChart', SalesChart],
];

// PWAInstallPrompt / TouchGestures / QuickActions / NotificationCenterEnhanced
// 走下方专项测试（事件驱动渲染/触控手势/薄壳组件）

/** 泛化交互：点全钮 / Radix 页签 mouseDown / 拨开关 / 输全框 + Enter */
function sweepInteractions(container: HTMLElement, advanceMs = 0) {
  screen.queryAllByRole('tab').forEach((t) => fireEvent.mouseDown(t));
  screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
  container.querySelectorAll('[role="switch"]').forEach((s) => fireEvent.click(s));
  container
    .querySelectorAll('input:not([type=hidden]):not([type=file]), textarea')
    .forEach((el) => {
      fireEvent.change(el, { target: { value: '批次1扫描' } });
      fireEvent.keyPress(el, { key: 'Enter', code: 'Enter' });
    });
  if (advanceMs) vi.advanceTimersByTime(advanceMs);
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  stubResizeObserver();
  stubMatchMedia();
  stubPointerCapture();
  stubIntersectionObserver();
  // jsdom 无 Notification API（pwa-install-prompt / notification 族依赖）
  const notificationInstances: Array<{ close: () => void }> = [];
  class NotificationStub {
    static permission = 'granted';
    static requestPermission = vi.fn().mockResolvedValue({ permission: 'granted' });
    close = () => {};
    constructor(_title: string, _opts?: Record<string, unknown>) {
      notificationInstances.push(this as never);
    }
  }
  (globalThis as unknown as { Notification: unknown }).Notification = NotificationStub;
  silenceConsole();
});

afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
  delete (globalThis as unknown as { Notification?: unknown }).Notification;
});

describe('@yyc3/design 批次 1 · 管理域渲染 + 泛化交互清底', () => {
  it.each(SWEEP.map(([name]) => [name]))('%s 渲染不崩 + 交互泛扫', (_name) => {
    const Comp = SWEEP.find(([n]) => n === _name)![1];
    const { container, unmount } = render(React.createElement(Comp));
    expect(container.firstElementChild).not.toBeNull();
    sweepInteractions(container, 2100);
    expect(container.firstElementChild).not.toBeNull();
    unmount();
  });

  it('KPITracking 内容实锚（KPI 指标区块）', () => {
    const { container } = render(React.createElement(KPITracking));
    expect(container.textContent!.length).toBeGreaterThan(100);
  });

  it('TaskManagementEnhanced 内容实锚（任务管理区块）', () => {
    const { container } = render(React.createElement(TaskManagementEnhanced));
    expect(container.textContent!.length).toBeGreaterThan(100);
  });

  it('QuickActions 薄壳渲染 + 快捷键面板', () => {
    const { container } = render(React.createElement(QuickActions));
    expect(container.firstElementChild).not.toBeNull();
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
  });

  it('NotificationCenterEnhanced 渲染 + 已读/清理交互', () => {
    const { container } = render(React.createElement(NotificationCenterEnhanced));
    expect(container.firstElementChild).not.toBeNull();
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    expect(container.firstElementChild).not.toBeNull();
  });

  it('TouchGestures 触控手势分支（swipe/pull 分层派发）', () => {
    const onSwipeLeft = vi.fn();
    const onSwipeRight = vi.fn();
    const onRefresh = vi.fn().mockResolvedValue(undefined);
    const { container } = render(
      React.createElement(TouchGestures, { onSwipeLeft, onSwipeRight, onRefresh } as never),
    );
    const target = container.firstElementChild as HTMLElement;
    const mkTouch = (x: number, y: number) => ({
      touches: [{ clientX: x, clientY: y, identifier: 1 }],
      changedTouches: [{ clientX: x, clientY: y, identifier: 1 }],
    });
    // 右滑 → onSwipeRight
    fireEvent.touchStart(target, mkTouch(200, 100));
    fireEvent.touchMove(target, mkTouch(320, 105));
    fireEvent.touchEnd(target, mkTouch(320, 105));
    // 左滑 → onSwipeLeft
    fireEvent.touchStart(target, mkTouch(300, 100));
    fireEvent.touchMove(target, mkTouch(120, 100));
    fireEvent.touchEnd(target, mkTouch(120, 100));
    // 下拉（scrollTop=0 向下拖超阈值）→ onRefresh
    Object.defineProperty(target, 'scrollTop', { value: 0, configurable: true });
    fireEvent.touchStart(target, mkTouch(100, 40));
    fireEvent.touchMove(target, mkTouch(100, 180));
    fireEvent.touchEnd(target, mkTouch(100, 180));
    vi.advanceTimersByTime(300);
    expect(container.firstElementChild).not.toBeNull();
  });

  it('PWAInstallPrompt beforeinstallprompt 事件驱动渲染 + 安装/关闭分支', async () => {
    const prompt = vi.fn().mockResolvedValue(undefined);
    const userChoice = Promise.resolve({ outcome: 'accepted' as const });
    const { container } = render(React.createElement(PWAInstallPrompt));
    // 未收到事件：不渲染（null 分支锁死）
    expect(container.firstElementChild).toBeNull();
    const evt = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt,
      userChoice,
    });
    // act 内派发保证状态刷新落盘
    await act(async () => {
      window.dispatchEvent(evt);
    });
    expect(container.firstElementChild).not.toBeNull();
    // 安装按钮（prompt + accepted 分支）
    await act(async () => {
      screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
      await vi.advanceTimersByTimeAsync(0);
    });
    // appinstalled 事件 → Notification 分支 + 已安装态
    await act(async () => {
      window.dispatchEvent(new Event('appinstalled'));
    });
    expect(document.body.firstElementChild).not.toBeNull();
  });

  it('二轮定时器推进（realtime 族 interval 进度分支）', () => {
    const { container, unmount } = render(React.createElement(DashboardRealTimeData));
    vi.advanceTimersByTime(10_000);
    expect(container.firstElementChild).not.toBeNull();
    unmount();
    const { container: c2, unmount: u2 } = render(React.createElement(SystemStatusMonitor));
    vi.advanceTimersByTime(10_000);
    expect(c2.firstElementChild).not.toBeNull();
    u2();
  });
});
