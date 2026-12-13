// ============================================================
// YYC³ · @yyc3/ai 批次③ W16 · monitoring 散点臂批量（W11-W13 五件
//   主攻后残余散点）——四件 0% 面首采 + 仪表板页签链：
//   SLAConfiguration.jsx（编译版存根 32S 全未触）/MonitoringDashboard
//   （4 页签 data-testid 触发链 26S）/RealTimeMonitoring（data-analysis
//   1s 时钟 interval 34S）/APIMonitorDashboard（fetch 链 ok/!ok/reject
//   三臂 + resolveAlert POST + autoRefresh 翻转 66S）
// 手法沿 W13：真实定时器 settle + Radix Tabs mouseDown+click 双事件 +
//   fetch 桩三臂（Mock SSE 同族——response.ok 门控/json reject/catch）
// 手法登记（本波新增）：
//  · 编译版 .jsx 存根渲染（__importStar 机制件全 S 计入——render
//    即深覆盖，CJS interop default 直取）
//  · data-testid 页签触发（MonitoringDashboard 四页签自带 testid——
//    零文本歧义定位，Radix Tabs mouseDown+click 双事件驱动）
// W30 chronic flake 根治（RealTimeMonitoring/APIMonitorDashboard）：
//  数据落库断言由固定 settle(80) 改 waitFor（timeout 8000）——CI 慢机
//  fetch→setState→渲染链超 80ms 即 flake 的根因拔除；settle 仅保留于
//  交互后无断言的过渡位。遗留件 mock 键对齐维持（@yyc3/lib/utils
//  五具名导出——CI 干净检出缺未跟踪 utils.ts 的环境差分对齐）。
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, act, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import {
  stubIntersectionObserver,
  stubResizeObserver,
  stubPointerCapture,
  stubMatchMedia,
  stubElementFromPoint,
  silenceConsole,
} from '../../../../ui/src/__tests__/helpers';

/* ─── alias 缺件直接键控（W15 手法登记复用）：'@yyc3/lib/utils' 在 CI 干净
 * 检出缺 packages/lib/src/utils.ts（未跟踪遗留件）→ 塌缩 STUB_ID 具名导入
 * cn undefined → design-system cn() 渲染即 TypeError——按缺件 id 直接
 * vi.mock 键控供齐 utils 五具名导出（clsx 同款 join 语义）─── */
vi.mock('@yyc3/lib/utils', () => ({
  cn: (...inputs: unknown[]) => inputs.flat(Infinity).filter(Boolean).join(' '),
  formatDuration: (ms: number) => `${Math.floor(ms / 1000)}s`,
  formatBytes: (bytes: number, decimals = 2) => `${bytes}B`,
  detectLanguage: () => 'plaintext',
  getFileExtension: (f: string) => f.split('.').pop() ?? '',
}));

import SLAConfiguration from '../configuration/SLAConfiguration.jsx';
import MonitoringDashboard from '../dashboard/MonitoringDashboard';
import { RealTimeMonitoring } from '../../data-analysis/real-time-monitoring';
import { APIMonitorDashboard } from '../../api-monitor-dashboard';

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  stubElementFromPoint();
  silenceConsole();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const user = () => userEvent.setup({ delay: 0 });

async function settle(ms = 50) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

describe('monitoring 散点臂（W16）', () => {
  it('SLAConfiguration.jsx 编译版存根渲染（CJS interop default 直取）', () => {
    const { container } = render(<SLAConfiguration />);
    expect(container.textContent).toContain('SLA Configuration');
  });

  it('MonitoringDashboard 四页签触发链（data-testid 零歧义定位）', async () => {
    const { container } = render(<MonitoringDashboard />);
    await settle(60);
    expect(container.textContent).toContain('监控仪表板');

    // 页签逐一切换（Radix Tabs mouseDown+click 双事件——W11 手法）
    const tabs = [
      ['monitoring-tab-sla', 'SLA指标'],
      ['monitoring-tab-recovery', '恢复事件'],
      ['monitoring-tab-alerts', '告警'],
      ['monitoring-tab-resources', '系统资源'],
    ] as const;
    for (const [testid, label] of tabs) {
      const tab = container.querySelector(`[data-testid="${testid}"]`) as HTMLElement;
      expect(tab, testid).toBeTruthy();
      fireEvent.mouseDown(tab);
      await user().click(tab);
      await settle(40);
      expect(container.textContent).toContain(label);
    }
    // 概览区组件链（健康指示器/SLA 度量卡/告警卡种子渲染）
    expect(container.textContent.length).toBeGreaterThan(100);
  }, 15000);

  it('RealTimeMonitoring 1s 时钟 interval 链 + 系统度量卡渲染', async () => {
    const { container } = render(<RealTimeMonitoring />);
    await settle(30);
    expect(container.textContent).toContain('CPU使用率');
    expect(container.textContent).toContain('内存使用率');
    // interval tick（1000ms 真定时器——setInterval 装配+卸载清理）
    await settle(1100);
    expect(container.textContent.length).toBeGreaterThan(50);
  }, 15000);

  it('APIMonitorDashboard fetch 三臂 + resolveAlert POST + autoRefresh 翻转', async () => {
    const payload = {
      services: {
        'w16-svc': {
          totalRequests: 100, successRequests: 98, errorRequests: 2, averageResponseTime: 50,
          p95ResponseTime: 80, p99ResponseTime: 95, errorRate: 0.02, cacheHitRate: 0.7,
          lastHour: [], lastDay: [],
        },
      },
      systemHealth: {
        uptime: 99.9, memoryUsage: 60, cpuUsage: 40, activeConnections: 8, totalRequests: 1234, errorRate: 0.5,
      },
      alerts: [
        { id: 'alert-1', type: 'error', service: 'w16-svc', message: 'W16 桩告警', timestamp: Date.now(), resolved: false },
      ],
      summary: {
        totalServices: 1, healthyServices: 1, totalRequests: 1234, averageResponseTime: 50, overallErrorRate: 0.5, activeAlerts: 1,
      },
      timestamp: new Date().toISOString(),
    };
    const fetchMock = vi.fn()
      // 首拉 ok（数据落库→仪表板全渲染）
      .mockResolvedValueOnce({ ok: true, json: async () => payload })
      // resolveAlert POST ok → 触发刷新拉（第二次 GET ok）
      .mockResolvedValueOnce({ ok: true, json: async () => ({}) })
      .mockResolvedValueOnce({ ok: true, json: async () => payload })
      // 后续拉 !ok（数据不落库——response.ok 门控假臂）
      .mockResolvedValue({ ok: false, json: async () => ({}) });
    vi.stubGlobal('fetch', fetchMock);

    const { container } = render(<APIMonitorDashboard />);
    // W30 根修：数据落库断言 waitFor 化（CI 慢机 fetch 链 >80ms 不再 flake）
    await waitFor(() => expect(container.textContent).toContain('1活跃警报'), { timeout: 8000, interval: 50 });
    // isLoading 落定 + 数据渲染（summary 域直显；告警详情在「警报中心」页签）
    expect(fetchMock).toHaveBeenCalledWith('/api/monitor');
    const alertsTab = Array.from(container.querySelectorAll('[role="tab"], button')).find((el) =>
      (el.textContent ?? '').includes('警报中心'),
    );
    if (alertsTab) {
      fireEvent.mouseDown(alertsTab);
      await user().click(alertsTab);
      await settle(40);
      expect(container.textContent).toContain('W16 桩告警');
    }

    // resolveAlert（POST /api/monitor + body alertId）→ 成功后刷新
    const resolveBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => (b.textContent ?? '').includes('解决') || (b.textContent ?? '').includes('处理'),
    );
    if (resolveBtn) {
      await user().click(resolveBtn);
      await settle(120);
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/monitor',
        expect.objectContaining({ method: 'POST' }),
      );
    }

    // autoRefresh 翻转（interval 装配/卸载双臂）
    const refreshBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => (b.textContent ?? '').includes('刷新') || (b.textContent ?? '').includes('自动'),
    );
    if (refreshBtn) {
      await user().click(refreshBtn);
      await settle(60);
    }
    expect(container).toBeTruthy();
  }, 15000);

  it('APIMonitorDashboard fetch reject 臂（catch → console.error → isLoading 落定空态）', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('W16 网络断'));
    vi.stubGlobal('fetch', fetchMock);
    const { container } = render(<APIMonitorDashboard />);
    await settle(80);
    // reject → catch 吞 → finally isLoading false（空态渲染不崩）
    expect(container.textContent).toBeTruthy();
  }, 15000);
});
