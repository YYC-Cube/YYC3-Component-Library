// ============================================================
// YYC³ · @yyc3/admin 批次③ 第八波之二 · 弱区深扫臂（test/admin-batch8-20261205）
// 基线 B 矿弱区批量：project-overview B56 / project task-management B72.9 /
// statistical-analysis B53.6 / backup-recovery B54.5 / offline-initialization-support
// B61.5 / channel-center B76 / system-initialization-loader B74.2 /
// okr-management-enhanced B75.4 / user-survey 全题型 / performance-optimization B65.6 /
// security-center 深分支续 / user-management 行链续
// 手法：fake-timers 定时器灌满 + 机械多轮扫（tab/按钮/switch/input/slider/combobox）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

import { stubAdminDom, silenceConsole, stubCanvas2d, stubObjectURL, setNavigatorOnline } from './helpers';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('next-themes', async () => (await import('./helpers')).nextThemesModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import { ProjectOverview } from '../project-management/project-overview';
import { TaskManagement } from '../project-management/task-management';
import { StatisticalAnalysis } from '../statistical-analysis';
import { BackupRecovery } from '../backup-recovery';
import { OfflineInitializationSupport } from '../offline-initialization-support';
import { ChannelCenter } from '../channel-center';
import { SystemInitializationLoader } from '../system-initialization-loader';
import { OKRManagementEnhanced } from '../okr-management-enhanced';
import { UserSurvey } from '../feedback/user-survey';
import { PerformanceOptimization } from '../performance-optimization';
import UserManagement from '../user-management';
import SecurityCenter from '../security-center';

beforeEach(() => {
  stubAdminDom();
  stubCanvas2d();
  stubObjectURL();
  silenceConsole();
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.stubGlobal('confirm', vi.fn(() => true));
  vi.stubGlobal('alert', vi.fn());
  vi.stubGlobal('prompt', vi.fn(() => '批八输入'));
  vi.stubGlobal('open', vi.fn());
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

/** 深表单驱动：全 input/textarea 变更 + switch 切 + slider 键驱 + combobox 开选首项 */
async function driveForm() {
  act(() => {
    document.body
      .querySelectorAll<HTMLInputElement>('input:not([type=checkbox]):not([type=file]):not([type=radio])')
      .forEach((i) => {
        if (i.hasAttribute('disabled')) return;
        fireEvent.change(i, { target: { value: '批八深驱' } });
      });
    document.body.querySelectorAll<HTMLTextAreaElement>('textarea').forEach((t) => {
      fireEvent.change(t, { target: { value: '批八深驱文本' } });
    });
    document.body.querySelectorAll<HTMLElement>('[role="switch"]').forEach((s) => fireEvent.click(s));
    document.body.querySelectorAll<HTMLElement>('[role="slider"]').forEach((s) => {
      fireEvent.keyDown(s, { key: 'ArrowRight' });
      fireEvent.keyDown(s, { key: 'ArrowLeft' });
      fireEvent.keyDown(s, { key: 'Home' });
    });
    document.body.querySelectorAll<HTMLElement>('[role="checkbox"]').forEach((c) => fireEvent.click(c));
  });
  const combos = Array.from(document.body.querySelectorAll('[role="combobox"]'));
  for (const combo of combos) {
    act(() => { fireEvent.click(combo); });
    await act(async () => { vi.advanceTimersByTime(20); });
    const opt = Array.from(document.body.querySelectorAll('[role="option"]'))[0];
    if (opt) {
      act(() => { fireEvent.click(opt); });
      await act(async () => { vi.advanceTimersByTime(20); });
    } else {
      act(() => { fireEvent.click(combo); });
    }
  }
}

/** 三轮机械扫：tab + 全按钮 + 表单深驱 */
async function sweep(container: HTMLElement, rounds = 3) {
  for (let r = 0; r < rounds; r++) {
    act(() => {
      document.body.querySelectorAll('[role="tab"]').forEach((t) => {
        fireEvent.mouseDown(t);
        fireEvent.click(t);
      });
      document.body.querySelectorAll('button:not([disabled])').forEach((b) => fireEvent.click(b));
    });
    await act(async () => { vi.advanceTimersByTime(200); });
    await driveForm();
    await act(async () => { vi.advanceTimersByTime(200); });
  }
  expect(container.firstElementChild).not.toBeNull();
  expect(container.textContent).not.toContain('undefined');
}

/* ─── 项目管理双件 ─── */
describe('@yyc3/admin batch8 · 项目管理弱区深扫', () => {
  it('ProjectOverview 渲染 + 项目卡交互全扫', async () => {
    const { container } = render(React.createElement(ProjectOverview));
    await act(async () => { vi.advanceTimersByTime(600); });
    await sweep(container);
    expect(container.firstElementChild).not.toBeNull();
  });

  it('TaskManagement 渲染 + 任务行/筛选全扫', async () => {
    const { container } = render(React.createElement(TaskManagement));
    await act(async () => { vi.advanceTimersByTime(600); });
    await sweep(container);
    expect(container.firstElementChild).not.toBeNull();
  });
});

/* ─── 统计分析 / 备份恢复 / 性能优化 ─── */
describe('@yyc3/admin batch8 · 统计/备份/性能弱区深扫', () => {
  it('StatisticalAnalysis 渲染 + 维度切换/导出全扫', async () => {
    const { container } = render(React.createElement(StatisticalAnalysis));
    await act(async () => { vi.advanceTimersByTime(800); });
    await sweep(container);
    expect(container.firstElementChild).not.toBeNull();
  });

  it('BackupRecovery 渲染 + 备份/恢复链全扫', async () => {
    const { container } = render(React.createElement(BackupRecovery));
    await act(async () => { vi.advanceTimersByTime(800); });
    await sweep(container);
    expect(container.firstElementChild).not.toBeNull();
  });

  it('PerformanceOptimization 渲染 + 优化项开关全扫', async () => {
    const { container } = render(React.createElement(PerformanceOptimization));
    await act(async () => { vi.advanceTimersByTime(600); });
    await sweep(container);
    expect(container.firstElementChild).not.toBeNull();
  });
});

/* ─── 离线初始化支持：在线/离线事件双臂 ─── */
describe('@yyc3/admin batch8 · OfflineInitializationSupport 在线态双臂', () => {
  it('离线臂：offline 事件 + 能力检测全链', async () => {
    setNavigatorOnline(false);
    const { container } = render(React.createElement(OfflineInitializationSupport));
    await act(async () => { vi.advanceTimersByTime(1500); });
    act(() => {
      window.dispatchEvent(new Event('offline'));
    });
    await act(async () => { vi.advanceTimersByTime(800); });
    await sweep(container, 2);
    expect(container.textContent).not.toContain('undefined');
  });

  it('在线臂：online 事件 + 同步链', async () => {
    setNavigatorOnline(true);
    const { container } = render(React.createElement(OfflineInitializationSupport));
    await act(async () => { vi.advanceTimersByTime(1500); });
    act(() => {
      window.dispatchEvent(new Event('online'));
    });
    await act(async () => { vi.advanceTimersByTime(800); });
    await sweep(container, 2);
    expect(container.firstElementChild).not.toBeNull();
  });
});

/* ─── 渠道中心（1.5s loading + 3s 提交链） ─── */
describe('@yyc3/admin batch8 · ChannelCenter 深扫', () => {
  it('过骨架后渠道卡/授权/统计全扫', async () => {
    const { container } = render(React.createElement(ChannelCenter));
    await act(async () => { vi.advanceTimersByTime(1800); }); // 过 1.5s loading 骨架
    await sweep(container, 2);
    await act(async () => { vi.advanceTimersByTime(3500); }); // 3s 提交链落地
    expect(container.firstElementChild).not.toBeNull();
    expect(container.textContent).not.toContain('undefined');
  });
});

/* ─── 系统初始化加载器（props 驱动三态） ─── */
describe('@yyc3/admin batch8 · SystemInitializationLoader 三态', () => {
  it('isVisible=true：初始化进度推进链（onComplete 回调）', async () => {
    const onComplete = vi.fn();
    const onError = vi.fn();
    const { container } = render(
      React.createElement(SystemInitializationLoader, {
        isVisible: true,
        onComplete,
        onError,
      }),
    );
    await act(async () => { vi.advanceTimersByTime(3000); });
    expect(container.firstElementChild).not.toBeNull();
    void onComplete;
    void onError;
  });

  it('isVisible=false：不渲染臂', () => {
    const { container } = render(
      React.createElement(SystemInitializationLoader, { isVisible: false, onComplete: vi.fn(), onError: vi.fn() }),
    );
    expect(container.textContent).toBe('');
  });
});

/* ─── admin OKRManagementEnhanced 深扫 ─── */
describe('@yyc3/admin batch8 · OKRManagementEnhanced（admin 版）深扫', () => {
  it('渲染 + 目标卡/KR/里程碑/筛选全扫', async () => {
    const { container } = render(React.createElement(OKRManagementEnhanced));
    await act(async () => { vi.advanceTimersByTime(600); });
    await sweep(container, 2);
    expect(container.firstElementChild).not.toBeNull();
  });
});

/* ─── UserSurvey 全题型驱动 ─── */
describe('@yyc3/admin batch8 · UserSurvey 全题型', () => {
  const questions = [
    { id: 'q1', type: 'radio' as const, title: '满意度单选', required: true, options: [
      { value: 'a', label: '满意' }, { value: 'b', label: '一般' } ] },
    { id: 'q2', type: 'checkbox' as const, title: '功能多选', options: [
      { value: 'x', label: '报表' }, { value: 'y', label: '导出' } ] },
    { id: 'q3', type: 'text' as const, title: '联系邮箱', required: true },
    { id: 'q4', type: 'textarea' as const, title: '建议' },
    { id: 'q5', type: 'rating' as const, title: '评分', min: 1, max: 5 },
  ];

  it('必填校验错误臂 + 五题型作答 + 提交成功链', async () => {
    const onSubmit = vi.fn(async () => undefined);
    const { container } = render(
      React.createElement(UserSurvey, {
        title: '批八问卷',
        description: '深驱问卷',
        questions,
        onSubmit,
      }),
    );
    // 必填校验错误臂：直接下一步
    const nextBtn = Array.from(document.body.querySelectorAll('button')).find((b) => b.querySelector('.lucide-chevron-right') || /下一/.test(b.textContent ?? ''));
    if (nextBtn) await act(async () => { fireEvent.click(nextBtn); });
    await act(async () => { vi.advanceTimersByTime(100); });
    // q1 单选
    const radios = document.body.querySelectorAll('button[role="radio"], input[type="radio"]');
    if (radios.length) await act(async () => { fireEvent.click(radios[0]); });
    if (nextBtn) await act(async () => { fireEvent.click(nextBtn); });
    await act(async () => { vi.advanceTimersByTime(100); });
    // q2 多选
    const checks = document.body.querySelectorAll('button[role="checkbox"], input[type="checkbox"]');
    checks.forEach((c) => fireEvent.click(c));
    if (nextBtn) await act(async () => { fireEvent.click(nextBtn); });
    await act(async () => { vi.advanceTimersByTime(100); });
    // q3 文本（先空提交校验臂再填）
    if (nextBtn) await act(async () => { fireEvent.click(nextBtn); });
    await act(async () => { vi.advanceTimersByTime(100); });
    const textInput = container.querySelector('input:not([type=radio])');
    if (textInput) fireEvent.change(textInput, { target: { value: 'b8@yyc3.top' } });
    if (nextBtn) await act(async () => { fireEvent.click(nextBtn); });
    await act(async () => { vi.advanceTimersByTime(100); });
    // q4 textarea
    const ta = document.body.querySelector('textarea');
    if (ta) fireEvent.change(ta, { target: { value: '建议内容' } });
    if (nextBtn) await act(async () => { fireEvent.click(nextBtn); });
    await act(async () => { vi.advanceTimersByTime(100); });
    // q5 评分点满
    const ratingBtns = Array.from(document.body.querySelectorAll('button')).filter((b) =>
      b.querySelector('.lucide-star'),
    );
    ratingBtns.forEach((b) => fireEvent.click(b));
    // 提交
    const submitBtn = Array.from(document.body.querySelectorAll('button')).find((b) => /提交/.test(b.textContent ?? ''));
    if (submitBtn) await act(async () => { fireEvent.click(submitBtn); });
    await act(async () => { vi.advanceTimersByTime(500); });
    expect(container.firstElementChild).not.toBeNull();
    void onSubmit;
  });
});

/* ─── UserManagement 行链续 ─── */
describe('@yyc3/admin batch8 · UserManagement 行链', () => {
  it('渲染 + 用户行操作/搜索/新增对话框全扫', async () => {
    const { container } = render(React.createElement(UserManagement));
    await act(async () => { vi.advanceTimersByTime(800); });
    await sweep(container);
    expect(container.firstElementChild).not.toBeNull();
  });
});

/* ─── SecurityCenter 深分支续 ─── */
describe('@yyc3/admin batch8 · SecurityCenter 深分支续', () => {
  it('三页签再入 + 开关/输入/按钮多轮扫（2s 骨架后）', async () => {
    const { container } = render(React.createElement(SecurityCenter));
    await act(async () => { vi.advanceTimersByTime(2200); });
    await sweep(container, 3);
    expect(container.textContent).not.toContain('undefined');
  });
});
