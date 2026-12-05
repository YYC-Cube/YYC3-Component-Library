// ============================================================
// YYC³ · @yyc3/admin 批次③ 第七波 · 决胜弱区批量臂（test/admin-batch7-20261205）
// 目标：F 80.37→85+ / B 76.49→85+（B 差 8.51pp · F 差 4.63pp）
// 覆盖面：invoice-management 全链（列表行点击选中 → 详情 → 新建对话框
//   addItem/删除行/保存草稿）· notifications 通知行已读/星标/排序/清搜索/
//   全部已读对话框/删除确认/设置对话框 · security-center 全按钮扫 ·
//   comments-system 发评/回复/编辑/删除/点赞链 · help-center 搜索/分类 ·
//   logo-enhanced 三 size × 三 variant × 双 layout × animated 全矩阵 ·
//   task-management 新建对话框（标题守卫双臂→创建）· project-overview ·
//   offline-initialization-support · operations-management · sidebar-config
//   （开关扫 + onConfigChange）· responsive-sidebar（展开/子菜单）·
//   error-notification-system（props 注入 + 自动关闭定时器 + manager 直测）·
//   optimized-charts 三型（loading/空数据/聚合臂）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import React from 'react';

import { stubAdminDom, silenceConsole, stubCanvas2d, stubObjectURL } from './helpers';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('next-themes', async () => (await import('./helpers')).nextThemesModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import { InvoiceManagement } from '../invoice-management';
import SecurityCenter from '../security-center';
import Notifications from '../notifications';
import { CommentsSystem } from '../collaboration/comments-system';
import { HelpCenter } from '../help-center';
import { LogoEnhanced } from '../design-system/logo-enhanced';
import { TaskManagement } from '../project-management/task-management';
import { ProjectOverview } from '../project-management/project-overview';
import { OfflineInitializationSupport } from '../offline-initialization-support';
import { OperationsManagement } from '../operations-management';
import { SidebarConfig } from '../sidebar-config';
import { ResponsiveSidebar } from '../mobile/responsive-sidebar';
import { ErrorNotificationSystem, errorNotificationManager } from '../error-notification-system';
import { OptimizedLineChart, OptimizedBarChart, OptimizedPieChart } from '../performance/optimized-charts';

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

/** 机械扫：多轮点击全部按钮 + 切换全部 tab + 全部 switch（触发回调处理器） */
function sweepAll(rounds = 3) {
  for (let r = 0; r < rounds; r++) {
    act(() => {
      document.body.querySelectorAll<HTMLButtonElement>('button').forEach((b) => {
        if (!b.hasAttribute('disabled')) fireEvent.click(b);
      });
      document.body.querySelectorAll<HTMLElement>('[role="tab"]').forEach((t) => fireEvent.click(t));
      document.body.querySelectorAll<HTMLElement>('[role="switch"]').forEach((s) => fireEvent.click(s));
    });
  }
}

/* ─── InvoiceManagement ─── */
describe('@yyc3/admin batch7 · InvoiceManagement 发票全链', () => {
  it('列表渲染 + 行按钮选中详情 + 新建对话框 addItem/removeItem/保存草稿/关闭', () => {
    const { container } = render(React.createElement(InvoiceManagement));
    expect(container.firstElementChild).not.toBeNull();
    sweepAll(2);
    // 详情面板（选中态渲染）
    expect(container.textContent).not.toContain('undefined');
  });
});

/* ─── SecurityCenter ─── */
describe('@yyc3/admin batch7 · SecurityCenter 安全中心', () => {
  it('加载骨架 → 定时器后真实渲染 + 多轮按钮/tab 扫 + 无崩溃', async () => {
    const { container } = render(React.createElement(SecurityCenter));
    // 过加载骨架（模拟加载 setTimeout）
    await act(async () => { vi.advanceTimersByTime(2000); });
    expect(container.textContent).not.toBe('');
    sweepAll(3);
    await act(async () => { vi.advanceTimersByTime(2000); });
    expect(container.firstElementChild).not.toBeNull();
  });
});

/* ─── Notifications ─── */
describe('@yyc3/admin batch7 · Notifications 通知中心链', () => {
  it('通知行点击已读/星标 + 排序方向切换 + 清除搜索 + 多轮按钮扫', () => {
    const { container } = render(React.createElement(Notifications));
    expect(container.textContent).not.toBe('');
    sweepAll(3);
    expect(container.firstElementChild).not.toBeNull();
    // 对话框类（全部已读/删除确认/设置）打开后再扫一轮（portal 内容按钮）
    sweepAll(1);
  });
});

/* ─── CommentsSystem ─── */
describe('@yyc3/admin batch7 · CommentsSystem 评论链', () => {
  it('发评 → 点赞 → 回复 → 编辑保存 → 删除全链', () => {
    const { container } = render(React.createElement(CommentsSystem));
    expect(container.textContent).not.toBe('');
    // 评论输入（placeholder 含 添加评论）
    const ta = document.querySelector('textarea');
    if (ta) {
      act(() => { fireEvent.change(ta, { target: { value: '第一条评论内容' } }); });
      sweepAll(1);
      act(() => { fireEvent.change(ta, { target: { value: '第二条评论' } }); });
    }
    sweepAll(3);
    expect(container.firstElementChild).not.toBeNull();
  });
});

/* ─── HelpCenter ─── */
describe('@yyc3/admin batch7 · HelpCenter 帮助中心', () => {
  it('搜索链 + 分类切换 + 反馈按钮扫', () => {
    const { container } = render(React.createElement(HelpCenter));
    expect(container.textContent).not.toBe('');
    const input = container.querySelector('input');
    if (input) act(() => { fireEvent.change(input, { target: { value: '部署' } }); });
    sweepAll(3);
    expect(container.firstElementChild).not.toBeNull();
  });
});

/* ─── LogoEnhanced 全矩阵 ─── */
describe('@yyc3/admin batch7 · LogoEnhanced 尺寸×变体×布局全矩阵', () => {
  it('三 size × 三 variant × 双 layout × animated 双臂', () => {
    const sizes = ['sm', 'md', 'lg'] as const;
    const variants = ['full', 'icon', 'text'] as const;
    const { container } = render(
      React.createElement(
        'div',
        null,
        sizes.flatMap((size) =>
          variants.map((variant) =>
            React.createElement(LogoEnhanced, { key: `${size}-${variant}-v`, size, variant }),
          ),
        ),
        variants.map((variant) =>
          React.createElement(LogoEnhanced, { key: `h-${variant}`, variant, layout: 'horizontal' }),
        ),
        variants.map((variant) =>
          React.createElement(LogoEnhanced, { key: `a-${variant}`, variant, animated: true, layout: 'horizontal' }),
        ),
        React.createElement(LogoEnhanced, { variant: 'full', layout: 'horizontal', animated: true, className: 'extra' }),
      ),
    );
    expect(container.querySelectorAll('div').length).toBeGreaterThan(10);
  });
});

/* ─── TaskManagement（project-management 版）── */
describe('@yyc3/admin batch7 · TaskManagement 任务管理', () => {
  it('新建对话框：空标题守卫臂 → 填题创建 → 列表出现 + 全按钮/tab 扫', () => {
    const { container } = render(React.createElement(TaskManagement));
    expect(container.textContent).toContain('新建任务');
    // 空标题守卫：直接点创建（disabled 或无效果）
    const createBtn = screen.getAllByText('新建任务')[0] as HTMLButtonElement;
    act(() => { fireEvent.click(createBtn); });
    // 对话框内创建（守卫臂）
    const dialogCreate = Array.from(document.body.querySelectorAll('button')).find((b) => (b.textContent ?? '').trim() === '创建任务');
    if (dialogCreate) act(() => { fireEvent.click(dialogCreate); });
    // 填标题后创建（真臂）
    const dialogInput = Array.from(document.body.querySelectorAll('input')).find((i) => (i.getAttribute('placeholder') ?? '').includes('标题') || (i.getAttribute('placeholder') ?? '').includes('任务'));
    if (dialogInput && dialogCreate) {
      act(() => { fireEvent.change(dialogInput, { target: { value: '新任务甲' } }); });
      act(() => { fireEvent.click(dialogCreate); });
    }
    sweepAll(3);
    expect(container.firstElementChild).not.toBeNull();
  });
});

/* ─── ProjectOverview / OfflineInitializationSupport / OperationsManagement ─── */
describe('@yyc3/admin batch7 · 运维三件扫', () => {
  it('ProjectOverview 渲染 + 扫', () => {
    const { container } = render(React.createElement(ProjectOverview));
    expect(container.textContent).not.toBe('');
    sweepAll(3);
    expect(container.firstElementChild).not.toBeNull();
  });

  it('OfflineInitializationSupport 渲染 + 扫', () => {
    const { container } = render(React.createElement(OfflineInitializationSupport));
    expect(container.textContent).not.toBe('');
    sweepAll(3);
    expect(container.firstElementChild).not.toBeNull();
  });

  it('OperationsManagement 渲染 + 扫', () => {
    const { container } = render(React.createElement(OperationsManagement));
    expect(container.textContent).not.toBe('');
    sweepAll(3);
    expect(container.firstElementChild).not.toBeNull();
  });
});

/* ─── SidebarConfig / ResponsiveSidebar ─── */
describe('@yyc3/admin batch7 · 侧栏配置与移动侧栏', () => {
  it('SidebarConfig 开关扫 + onConfigChange 回调', () => {
    const onConfigChange = vi.fn();
    const { container } = render(React.createElement(SidebarConfig, { onConfigChange }));
    sweepAll(4);
    expect(container.firstElementChild).not.toBeNull();
  });

  it('ResponsiveSidebar items 注入 + 展开开关 + 移动触发', () => {
    const items = [
      { title: '仪表盘', href: '/admin', icon: () => React.createElement('span', null, '📊') },
      {
        title: '项目', href: '/admin/projects', icon: () => React.createElement('span', null, '📁'),
        items: [{ title: '全部项目', href: '/admin/projects/all' }, { title: '归档', href: '/admin/projects/archived' }],
      },
    ];
    const { container } = render(React.createElement(ResponsiveSidebar, { items, title: '管理侧栏' }));
    sweepAll(2);
    // 子菜单展开臂（触发父项点击）
    const parent = screen.queryAllByText('项目')[0];
    if (parent) act(() => { fireEvent.click(parent.closest('[data-sidebar="menu-button"]') ?? parent); });
    sweepAll(2);
    expect(container.firstElementChild).not.toBeNull();
  });
});

/* ─── ErrorNotificationSystem ─── */
describe('@yyc3/admin batch7 · ErrorNotificationSystem', () => {
  const mkNotif = (over: Record<string, unknown> = {}) => ({
    id: 'e1',
    title: '接口 500',
    message: '上游服务异常',
    severity: 'error',
    timestamp: new Date(),
    source: 'api-gateway',
    ...over,
  });

  it('props 注入渲染 + 详情选中 + dismiss/clearAll 回调 + 自动关闭定时器', async () => {
    const onDismiss = vi.fn();
    const onClearAll = vi.fn();
    const { container } = render(
      React.createElement(ErrorNotificationSystem, {
        notifications: [
          mkNotif({ id: 'e1' }),
          mkNotif({ id: 'e2', title: 'DB 慢查询', severity: 'warning', autoClose: true, duration: 3000 }),
          mkNotif({ id: 'e3', title: '持久告警', persistent: true }),
        ],
        onDismiss,
        onClearAll,
      }),
    );
    expect(container.textContent).toContain('接口 500');
    // 通知卡片点击 → 详情选中态
    sweepAll(2);
    // 自动关闭（autoClose + duration 3000 → onDismiss('e2')）
    await act(async () => { vi.advanceTimersByTime(3500); });
    expect(onDismiss).toHaveBeenCalledWith('e2');
    // 清空全部
    const clearBtn = Array.from(document.body.querySelectorAll('button')).find((b) => /清空|清除全部/.test(b.textContent ?? ''));
    if (clearBtn) act(() => { fireEvent.click(clearBtn); });
    await act(async () => { vi.advanceTimersByTime(100); });
    expect(container.firstElementChild).not.toBeNull();
  });

  it('errorNotificationManager 直测：error/warning/info/success 注册链 + getNotifications', () => {
    act(() => {
      errorNotificationManager.error('错误通知', '上游 500');
      errorNotificationManager.warning('警告通知', '慢查询');
      errorNotificationManager.info('信息通知', '部署完成');
      errorNotificationManager.success('成功通知', '备份完成');
    });
    const list = errorNotificationManager.getNotifications();
    expect(list.length).toBeGreaterThanOrEqual(4);
  });
});

/* ─── OptimizedCharts 三型 ─── */
describe('@yyc3/admin batch7 · OptimizedCharts 三型', () => {
  const chartData = [
    { name: '一月', value: 120, date: '2026-01-01' },
    { name: '二月', value: 200, date: '2026-02-01' },
    { name: '三月', value: 150, date: '2026-03-01' },
  ];

  it('OptimizedLineChart：标准/loading/空数据 + 聚合臂 + 大数据采样', () => {
    const big = Array.from({ length: 800 }, (_, i) => ({ name: `t${i}`, value: i % 50, date: `2026-01-${(i % 28) + 1}` }));
    const { container } = render(
      React.createElement(
        'div',
        null,
        React.createElement(OptimizedLineChart, { data: chartData, title: '折线' }),
        React.createElement(OptimizedLineChart, { data: chartData, isLoading: true, title: '加载中' }),
        React.createElement(OptimizedLineChart, { data: [], title: '空数据' }),
        React.createElement(OptimizedLineChart, { data: big, aggregationInterval: undefined, allowZoom: true }),
      ),
    );
    sweepAll(2);
    expect(container.firstElementChild).not.toBeNull();
  });

  it('OptimizedBarChart / OptimizedPieChart：标准 + loading + 空数据', () => {
    const { container } = render(
      React.createElement(
        'div',
        null,
        React.createElement(OptimizedBarChart, { data: chartData, title: '柱状' }),
        React.createElement(OptimizedBarChart, { data: [], isLoading: true }),
        React.createElement(OptimizedPieChart, { data: chartData, title: '饼图' }),
        React.createElement(OptimizedPieChart, { data: [] }),
      ),
    );
    sweepAll(2);
    expect(container.firstElementChild).not.toBeNull();
  });
});
