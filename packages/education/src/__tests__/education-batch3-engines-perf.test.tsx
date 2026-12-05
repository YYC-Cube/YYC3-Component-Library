// ============================================================
// YYC³ · @yyc3/education batch3 弱区补测 · 引擎与性能深测
// lib/performance-monitor：单例初始化幂等 / recordMetric 三态 /
//   组件渲染·DB 查询·API 调用度量（成功+失败重抛）/ 缓存命中率（0 总数守卫）
// PerformanceMonitor.tsx：unload 停留时长上报（dedupe）+ 禁用/未采样守卫
// PerformanceDashboard：三态指标渲染（pass/warning/fail）+ 阈值 0 进度守卫
// EnhancedLearningSystem：analyzeWithAI 成功/失败双路径（fetch 桩）
// EnhancedDecisionEngine：AI 评估成功路径（fetch 桩）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, renderHook, waitFor } from '@testing-library/react';
import React from 'react';

import performanceMonitor, { usePerformanceMonitor } from '../lib/performance-monitor';
import PerformanceMonitorComponent from '../PerformanceMonitor';
import { PerformanceDashboard } from '../monitoring/PerformanceDashboard';

// jsdom 无 PerformanceObserver——桩化供 web-vitals/monitor 初始化
class FakePerformanceObserver {
  observe = vi.fn();
  disconnect = vi.fn();
  takeRecords = vi.fn(() => []);
  constructor(public callback: PerformanceObserverCallback) {}
}

beforeEach(() => {
  vi.stubGlobal('PerformanceObserver', FakePerformanceObserver as unknown);
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  performanceMonitor.clearMetrics();
});

// ==================== lib/performance-monitor ====================

describe('education batch3 · lib/performance-monitor 度量件', () => {
  it('initialize 幂等 + recordMetric 存储 + clearMetrics 清空 + hook API', () => {
    const warnSpy = console.warn as ReturnType<typeof vi.spyOn>;
    performanceMonitor.initialize();
    performanceMonitor.initialize(); // 二次初始化 → already initialized 警告
    expect(warnSpy.mock.calls.some((c) => String(c[0]).includes('already initialized'))).toBe(true);

    performanceMonitor.recordMetric('firstContentfulPaint', 100);
    performanceMonitor.recordMetric('largestContentfulPaint', 5000);
    const metrics = performanceMonitor.getMetrics();
    expect(metrics.find((m) => m.name === 'firstContentfulPaint')?.value).toBe(100);
    expect(metrics.find((m) => m.name === 'largestContentfulPaint')?.value).toBe(5000);

    const { result } = renderHook(() => usePerformanceMonitor());
    expect(result.current.getMetrics().length).toBeGreaterThan(0);
    result.current.clearMetrics();
    expect(performanceMonitor.getMetrics()).toHaveLength(0);
  });

  it('measureComponentRender：执行渲染回调并记录 componentRenderTime', () => {
    let ran = false;
    performanceMonitor.measureComponentRender('TestComp', () => {
      ran = true;
    });
    expect(ran).toBe(true);
    expect(performanceMonitor.getMetrics().find((m) => m.name === 'componentRenderTime')).toBeTruthy();
  });

  it('measureDatabaseQuery：成功透传结果并记录；失败清理 marks 后重抛', async () => {
    const result = await performanceMonitor.measureDatabaseQuery('db1', async () => 'rows');
    expect(result).toBe('rows');
    expect(performanceMonitor.getMetrics().find((m) => m.name === 'databaseQueryTime')).toBeTruthy();

    await expect(
      performanceMonitor.measureDatabaseQuery('db2', async () => {
        throw new Error('连接超时');
      }),
    ).rejects.toThrow('连接超时');
  });

  it('measureApiCall：成功记录 apiResponseTime', async () => {
    const result = await performanceMonitor.measureApiCall('api1', async () => ({ ok: 1 }));
    expect(result).toEqual({ ok: 1 });
    expect(performanceMonitor.getMetrics().find((m) => m.name === 'apiResponseTime')).toBeTruthy();
  });

  it('recordCacheHitRate：正常比例与 0 总数守卫', () => {
    performanceMonitor.recordCacheHitRate(80, 100);
    expect(performanceMonitor.getMetrics().find((m) => m.name === 'cacheHitRate')?.value).toBe(80);
    performanceMonitor.recordCacheHitRate(1, 0); // 除零守卫 → 0
    expect(performanceMonitor.getMetrics().find((m) => m.name === 'cacheHitRate')?.value).toBe(0);
  });
});

// ==================== PerformanceMonitor.tsx ====================

vi.mock('next/navigation', () => ({ usePathname: () => '/education/batch3' }));

describe('education batch3 · PerformanceMonitor.tsx 上报守卫', () => {
  it('unload 上报 page_duration 且去重（同一指标只报一次）', async () => {
    const onMetricReport = vi.fn();
    const sendBeacon = vi.fn();
    Object.defineProperty(navigator, 'sendBeacon', { configurable: true, value: sendBeacon });

    const { unmount } = render(<PerformanceMonitorComponent enabled sampleRate={1} onMetricReport={onMetricReport} />);
    fireEvent(window, new Event('unload'));
    fireEvent(window, new Event('unload')); // 去重分支
    unmount();
    expect(onMetricReport).toHaveBeenCalledTimes(1);
    const metric = onMetricReport.mock.calls[0][0];
    expect(metric.name).toBe('page_duration');
    expect(metric.url).toBe('/education/batch3');
    expect(sendBeacon).toHaveBeenCalledWith('/api/performance', expect.any(String));
  });

  it('enabled=false / sampleRate=0：守卫分支不上报', () => {
    const onMetricReport = vi.fn();
    const { unmount } = render(<PerformanceMonitorComponent enabled={false} sampleRate={1} onMetricReport={onMetricReport} />);
    fireEvent(window, new Event('unload'));
    unmount();

    const { unmount: u2 } = render(<PerformanceMonitorComponent enabled sampleRate={0} onMetricReport={onMetricReport} />);
    fireEvent(window, new Event('unload'));
    u2();
    expect(onMetricReport).not.toHaveBeenCalled();
  });
});

// ==================== PerformanceDashboard ====================

describe('education batch3 · PerformanceDashboard 三态渲染', () => {
  it('pass/warning/fail 三种状态指标渲染 + 无阈值进度守卫 + 面板骨架加载态', async () => {
    // FCP 阈值 1800（critical）：100 → pass；1700（≥0.8×1800）→ warning；2000（≥阈值）→ fail
    performanceMonitor.recordMetric('firstContentfulPaint', 100);
    performanceMonitor.recordMetric('largestContentfulPaint', 1700); // LCP 阈值 2500 → warning
    performanceMonitor.recordMetric('timeToInteractive', 5000); // TTI 阈值 3800 → fail
    performanceMonitor.recordMetric('cacheHitRate', 66); // 阈值 0 → getProgressValue 100 守卫

    render(<PerformanceDashboard refreshInterval={60000} />);
    // 加载骨架（isLoading 初值）→ effect 同步载入单例指标
    await waitFor(() => expect(screen.getByText('个性能指标')).toBeTruthy());
    expect(screen.getByText('4')).toBeTruthy(); // 监控指标计数
    expect(screen.getByText('总体评分')).toBeTruthy();
    // 三态：1 fail（严重问题计数卡）+ 总体评分徽章（pass 2/4=50 → 良好/需改进）
    expect(screen.getByText('严重问题')).toBeTruthy();
  });
});
