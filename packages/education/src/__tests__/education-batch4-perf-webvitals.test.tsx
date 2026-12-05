// ============================================================
// YYC³ · @yyc3/education batch4 · web-vitals/性能件白盒补测（B/F 冲门）
// ============================================================
// jsdom 无原生 PerformanceObserver（仓内桩先例：batch3 engines-perf FakePerformanceObserver）。
// 本件升级两步：
//  1. vi.mock('web-vitals') 捕获 onCLS/onFCP/onINP/onLCP/onTTFB 注册的回调并主动驱动——
//     覆盖 lib/performance-monitor observeWebVitals 五个回调体 + PerformanceMonitor.tsx
//     组件侧五个 vitals 回调（batch3 仅注册不驱动，回调体全为 0 覆盖）；
//  2. PerformanceObserver 捕获桩驱动 measure/resource 条目回调（entryType 双臂）。
// 另覆盖：sendReport 四分支（无 url / 采样门 / 成功 / fetch 失败）、load 自定义指标
// （navigation 条目 + longtask 双臂）、hook 全 API 箭头、console 三态图标分支。
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, renderHook, fireEvent } from '@testing-library/react';
import React from 'react';

import performanceMonitor, { usePerformanceMonitor } from '../lib/performance-monitor';
import PerformanceMonitorComponent from '../PerformanceMonitor';

// ---------------- web-vitals 回调捕获桩 ----------------
const wv = vi.hoisted(() => ({
  cbs: {} as Record<string, (metric: { name: string; value: number }) => void>,
  reset: () => { wv.cbs = {}; },
}));
vi.mock('web-vitals', () => ({
  onCLS: (cb: never) => { wv.cbs.CLS = cb; },
  onFCP: (cb: never) => { wv.cbs.FCP = cb; },
  onINP: (cb: never) => { wv.cbs.INP = cb; },
  onLCP: (cb: never) => { wv.cbs.LCP = cb; },
  onTTFB: (cb: never) => { wv.cbs.TTFB = cb; },
}));

// ---------------- PerformanceObserver 捕获桩 ----------------
class CapturePerformanceObserver {
  static instances: CapturePerformanceObserver[] = [];
  observe = vi.fn();
  disconnect = vi.fn();
  takeRecords = vi.fn(() => []);
  constructor(public callback: PerformanceObserverCallback) {
    CapturePerformanceObserver.instances.push(this);
  }
}

// 原型构造新实例（类未导出，仓内白盒先例：Object.getPrototypeOf(...).constructor）
type Monitor = typeof performanceMonitor;
const makeMonitor = (opts: Record<string, unknown> = {}): Monitor => {
  const Ctor = Object.getPrototypeOf(performanceMonitor).constructor as new (
    o?: Record<string, unknown>,
  ) => Monitor;
  return new Ctor(opts);
};

const fireVitals = () => {
  wv.cbs.CLS?.({ name: 'CLS', value: 0.05 });
  wv.cbs.FCP?.({ name: 'FCP', value: 100 });
  wv.cbs.INP?.({ name: 'INP', value: 50 });
  wv.cbs.LCP?.({ name: 'LCP', value: 2600 });
  wv.cbs.TTFB?.({ name: 'TTFB', value: 80 });
};

beforeEach(() => {
  wv.reset();
  CapturePerformanceObserver.instances = [];
  vi.stubGlobal('PerformanceObserver', CapturePerformanceObserver as unknown);
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true }) as unknown as Response));
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'info').mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// ==================== lib/performance-monitor ====================

describe('education batch4 · lib/performance-monitor vitals 回调驱动', () => {
  it('initialize 注册五 vitals 回调 → 驱动入库 + PerformanceObserver measure 条目双臂', () => {
    const monitor = makeMonitor();
    monitor.initialize();
    expect(Object.keys(wv.cbs).sort()).toEqual(['CLS', 'FCP', 'INP', 'LCP', 'TTFB']);

    fireVitals();
    const names = monitor.getMetrics().map((m) => m.name);
    expect(names).toContain('cumulativeLayoutShift');
    expect(names).toContain('firstContentfulPaint');
    expect(names).toContain('interactionToNextPaint');
    expect(names).toContain('largestContentfulPaint');
    expect(names).toContain('timeToFirstByte');

    // PerformanceObserver 回调：measure 条目入库 + 非 measure 直通臂
    const po = CapturePerformanceObserver.instances.at(-1)!;
    po.callback(
      {
        getEntries: () => [
          { entryType: 'measure', name: 'componentRenderTime', duration: 12 },
          { entryType: 'measure', name: 'customMeasure', duration: 12 }, // 未知名 → buglock#2 跳过臂
          { entryType: 'paint', name: 'first-paint', duration: 5 },
        ],
      } as unknown as PerformanceObserverEntryList,
      po as unknown as PerformanceObserver,
    );
    expect(monitor.getMetrics().find((m) => m.name === 'componentRenderTime')?.value).toBe(12);
    monitor.clearMetrics();
  });

  it('无 PerformanceObserver 环境：setupPerformanceObserver 早退臂', () => {
    Reflect.deleteProperty(window, 'PerformanceObserver');
    const monitor = makeMonitor();
    expect(() => monitor.initialize()).not.toThrow();
    vi.stubGlobal('PerformanceObserver', CapturePerformanceObserver as unknown);
  });

  it('load 自定义指标：navigation 条目四指标 + longtask 双臂；无 navigation 条目守卫臂', async () => {
    const monitor = makeMonitor();
    const tbtSpy = vi.spyOn(performance, 'getEntriesByType').mockImplementation(((type: string) => {
      if (type === 'navigation') {
        return [{
          domContentLoadedEventStart: 100, domContentLoadedEventEnd: 400,
          loadEventStart: 400, loadEventEnd: 900, fetchStart: 0, domInteractive: 600,
        }];
      }
      if (type === 'longtask') {
        return [
          { startTime: 500, duration: 120 }, // ≥ domContentLoadedEventEnd(400) → 计入臂
          { startTime: 200, duration: 80 },  // < 400 → 跳过臂
        ];
      }
      return [];
    }) as unknown as typeof performance.getEntriesByType);

    monitor.initialize();
    fireEvent(window, new Event('load'));
    await new Promise((r) => setTimeout(r, 20));

    const names = monitor.getMetrics().map((m) => m.name);
    expect(names).toContain('domContentLoaded'); // buglock#1 修复后可入库
    expect(names).toContain('loadComplete'); // buglock#1 修复后可入库
    expect(names).toContain('timeToInteractive');
    expect(names).toContain('totalBlockingTime');
    // (120-50) + (80-50 跳过) = 70
    expect(monitor.getMetrics().find((m) => m.name === 'totalBlockingTime')?.value).toBe(70);
    tbtSpy.mockRestore();

    // 无 navigation 条目 → perfData 守卫臂
    const monitor2 = makeMonitor();
    vi.spyOn(performance, 'getEntriesByType').mockImplementation(() => [] as unknown as PerformanceEntry[]);
    monitor2.initialize();
    fireEvent(window, new Event('load'));
    await new Promise((r) => setTimeout(r, 20));
    expect(monitor2.getMetrics().find((m) => m.name === 'domContentLoaded')).toBeUndefined();
    vi.restoreAllMocks();
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true }) as unknown as Response));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  it('recordMetric console 三态图标（pass/warning/fail/无阈值）+ generateReport 控制台分支 + init 提示', () => {
    const monitor = makeMonitor({ enableConsoleLog: true });
    const warnSpy = console.warn as ReturnType<typeof vi.spyOn>;
    monitor.initialize(); // enableConsoleLog → 🚀 提示分支
    expect(warnSpy.mock.calls.some((c) => String(c[0]).includes('PerformanceMonitor initialized'))).toBe(true);

    monitor.recordMetric('firstContentfulPaint', 100); // pass ✅
    monitor.recordMetric('largestContentfulPaint', 6000); // fail ❌
    // 未登记名 → config 契约仍显式抛（buglock#1 修复范围 = 补登记 4 名，非改抛错契约）
    expect(() => monitor.recordMetric('unknownMetricXYZ', 1)).toThrow('Unknown performance metric');
    const pass = warnSpy.mock.calls.filter((c) => String(c[0]).includes('✅'));
    const fail = warnSpy.mock.calls.filter((c) => String(c[0]).includes('❌'));
    expect(pass.length).toBeGreaterThanOrEqual(1);
    expect(fail.length).toBeGreaterThanOrEqual(1);

    monitor.recordMetric('cacheHitRate', 80); // warning ⚡：非 critical 且位于 [0.8×90, 90) 区间臂
    expect(warnSpy.mock.calls.some((c) => String(c[0]).includes('⚡'))).toBe(true);

    const report = monitor.generateReport(); // enableConsoleLog → formatPerformanceReport 分支
    expect(report).toBeDefined();
    expect(warnSpy.mock.calls.length).toBeGreaterThan(4);
  });

  it('sendReport 四分支：无 reportUrl 早退 / 采样门外退 / 成功上报 / fetch 失败落 error', async () => {
    const noUrl = makeMonitor({ reportUrl: undefined, sampleRate: 1 });
    await expect(noUrl.sendReport()).resolves.toBeUndefined(); // 无 url 臂
    expect(fetch).not.toHaveBeenCalled();

    const unsampled = makeMonitor({ reportUrl: '/api/perf', sampleRate: 0 });
    await unsampled.sendReport(); // Math.random > 0 恒真 → 采样门外退臂
    expect(fetch).not.toHaveBeenCalled();

    const ok = makeMonitor({ reportUrl: '/api/perf', sampleRate: 1 });
    ok.recordMetric('firstContentfulPaint', 100);
    await ok.sendReport(); // 成功臂
    expect(fetch).toHaveBeenCalledWith('/api/perf', expect.objectContaining({ method: 'POST' }));

    const bad = makeMonitor({ reportUrl: '/api/perf', sampleRate: 1 });
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('网络断'); }));
    await expect(bad.sendReport()).resolves.toBeUndefined(); // catch 臂不外抛
    expect((console.error as ReturnType<typeof vi.spyOn>).mock.calls.some((c) => String(c[0]).includes('Failed to send performance report'))).toBe(true);
  });

  it('measureApiCall 失败臂：marks 清理后重抛（batch3 仅覆盖 DB 失败）', async () => {
    await expect(
      performanceMonitor.measureApiCall('api-fail', async () => { throw new Error('网关超时'); }),
    ).rejects.toThrow('网关超时');
    expect(performanceMonitor.getMetrics().find((m) => m.name === 'apiResponseTime')).toBeUndefined();
  });

  it('usePerformanceMonitor hook 全 API 箭头（9 个未覆盖函数体）', async () => {
    const { result } = renderHook(() => usePerformanceMonitor());
    result.current.recordMetric('firstContentfulPaint', 1); // buglock#1 前未登记名会抛，用登记名验 hook 链
    result.current.measureComponentRender('HookComp', () => {});
    await expect(result.current.measureDatabaseQuery('hookdb', async () => 1)).resolves.toBe(1);
    await expect(result.current.measureApiCall('hookapi', async () => 2)).resolves.toBe(2);
    result.current.recordCacheHitRate(90, 100);
    expect(result.current.getMetrics().length).toBeGreaterThan(0);
    expect(result.current.generateReport()).toBeDefined();
    await expect(result.current.sendReport()).resolves.toBeUndefined();
    result.current.clearMetrics();
    expect(performanceMonitor.getMetrics()).toHaveLength(0);
  });
});

describe('education batch4 · buglock#1 回归：web-vitals/load 全指标名登记', () => {
  it('observeWebVitals 五回调与 load 四指标名驱动不再抛 Unknown performance metric', async () => {
    const monitor = makeMonitor();
    monitor.initialize();
    expect(() => fireVitals()).not.toThrow(); // 修复前 INP/TTFB 名抛错
    vi.spyOn(performance, 'getEntriesByType').mockImplementation(((type: string) => {
      if (type === 'navigation') {
        return [{ domContentLoadedEventStart: 0, domContentLoadedEventEnd: 100, loadEventStart: 100, loadEventEnd: 200, fetchStart: 0, domInteractive: 80 }];
      }
      return [];
    }) as unknown as typeof performance.getEntriesByType);
    fireEvent(window, new Event('load'));
    await new Promise((r) => setTimeout(r, 10));
    const names = monitor.getMetrics().map((m) => m.name);
    for (const n of ['cumulativeLayoutShift', 'firstContentfulPaint', 'interactionToNextPaint', 'largestContentfulPaint', 'timeToFirstByte', 'domContentLoaded', 'loadComplete', 'timeToInteractive', 'totalBlockingTime']) {
      expect(names).toContain(n);
    }
    vi.restoreAllMocks();
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true }) as unknown as Response));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });
});

// ==================== PerformanceMonitor.tsx ====================

vi.mock('next/navigation', () => ({ usePathname: () => '/education/batch4' }));

describe('education batch4 · PerformanceMonitor.tsx vitals 回调与上报链', () => {
  it('五 vitals 回调驱动 evaluate + reportMetric（去重臂）+ TTFB 无阈值臂 + sendBeacon 成功', () => {
    const sendBeacon = vi.fn();
    Object.defineProperty(navigator, 'sendBeacon', { configurable: true, value: sendBeacon });
    const onMetricReport = vi.fn();
    const { unmount } = render(<PerformanceMonitorComponent enabled sampleRate={1} onMetricReport={onMetricReport} />);

    fireVitals();
    // CLS 0.05 ≤ 0.1 → critical pass 臂；LCP 2600 > 2500 → critical fail 臂
    const reported = onMetricReport.mock.calls.map((c) => c[0].name);
    expect(reported).toContain('cumulativeLayoutShift');
    expect(reported).toContain('firstContentfulPaint');
    expect(reported).toContain('interactionToNextPaint');
    expect(reported).toContain('largestContentfulPaint');
    expect(reported).toContain('timeToFirstByte'); // 组件内 TTFB 直报（无 evaluate）
    // 再驱动一次 → metricsReported 去重臂
    fireVitals();
    expect(onMetricReport.mock.calls.filter((c) => c[0].name === 'cumulativeLayoutShift')).toHaveLength(1);
    unmount();
  });

  it('resource observer：resource 条目上报 + 非 resource 直通臂；sendBeacon 缺失 → fetch keepalive 降级臂', async () => {
    Object.defineProperty(navigator, 'sendBeacon', { configurable: true, value: undefined });
    const fetchMock = vi.fn(async () => ({ ok: true }) as unknown as Response);
    vi.stubGlobal('fetch', fetchMock);
    const { unmount } = render(<PerformanceMonitorComponent />); // 默认 props → default-arg 双臂

    const po = CapturePerformanceObserver.instances.at(-1)!;
    po.callback(
      {
        getEntries: () => [
          { entryType: 'resource', initiatorType: 'img', duration: 88 },
          { entryType: 'measure', name: 'x', duration: 1 },
        ],
      } as unknown as PerformanceObserverEntryList,
      po as unknown as PerformanceObserver,
    );
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled(), { timeout: 2000, interval: 50 });
    expect(fetchMock).toHaveBeenCalledWith('/api/performance', expect.objectContaining({ keepalive: true }));
    unmount();
  });

  it('上报链 fetch 拒绝 → logger.error 静默臂', async () => {
    Object.defineProperty(navigator, 'sendBeacon', { configurable: true, value: undefined });
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('上报失败'); }));
    render(<PerformanceMonitorComponent />);
    fireVitals();
    await vi.waitFor(
      () => expect((console.error as ReturnType<typeof vi.spyOn>).mock.calls.some((c) => String(c[0]).includes('[PerformanceMonitor]'))).toBe(true),
      { timeout: 2000, interval: 50 },
    );
  });
});
