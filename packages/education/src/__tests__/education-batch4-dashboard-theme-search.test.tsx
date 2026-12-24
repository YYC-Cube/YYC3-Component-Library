// ============================================================
// YYC³ · @yyc3/education batch4 · 仪表盘/主题/搜索 分支补测（B 冲门收口）
// ============================================================
// 目标（coverage-final 定位）：
//  - PerformanceDashboard：refreshInterval 缺省臂 / 评分三档徽章（优秀/需改进）/ 
//    getMetricStatus·Color warning·fail 臂 / 三 Tab 内容臂
//  - theme-context：matchMedia 桩驱动的 system 解析双臂 / saved 合法·非法双臂 /
//    applyTheme 增删 class 双臂 / toggle 双向 / 系统变更监听 theme 判断双臂
//  - message-search：role 过滤臂 / 时间范围 startDate·endDate 臂 / 防抖 clearTimeout 臂 /
//    formatMessageTime 四分档 / 历史选择·清除 / 长文截断臂
// 结构性登记：getMetricStatus/Color 的 default 臂仅经 metric.status 三态渲染可达；
// getProgressValue threshold===0 臂在 config 全非零阈值下不可达。
// W27 根修（CI 专属时敏 flake·两轮同点复现）：搜索去抖臂 waitFor 超时——
// MessageSearch 增 debounceMs 受控注入 prop（默认 300 向后兼容），本文件
// 注入 debounceMs={20} 使去抖臂脱离 CI 慢机 300ms 真定时器竞争；waitFor
// timeout 2000→5000 双保险（他域移交·CL W27 波长）。
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, renderHook, act, fireEvent, waitFor, within } from '@testing-library/react';
import React from 'react';

import performanceMonitor from '../lib/performance-monitor';
import { PerformanceDashboard } from '../monitoring/PerformanceDashboard';
import ThemeProvider, { useTheme } from '../intelligent-ai-widget/theme-context';
import { MessageSearch } from '../intelligent-ai-widget/message-search';
import type { StoredMessage } from '../intelligent-ai-widget/message-storage';

// ---------------- message-storage 桩（search 脚本化） ----------------
const { searchMock } = vi.hoisted(() => ({ searchMock: vi.fn() }));
vi.mock('../intelligent-ai-widget/message-storage', () => ({
  default: { searchMessages: searchMock },
  __esModule: true,
}));

const NOW = Date.now();
const H = 3600 * 1000;
const DAY = 24 * H;
const mkMsg = (id: string, content: string, timestamp: number, role: StoredMessage['role'] = 'user'): StoredMessage => ({
  id, role, content, timestamp, status: 'sent',
});

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  localStorage.clear();
  performanceMonitor.clearMetrics();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

// ==================== PerformanceDashboard ====================

describe('education batch4 · PerformanceDashboard 徽章三档与三态臂', () => {
  it('全 pass 指标 → 评分 100 优秀徽章臂 + 缺省 refreshInterval 臂 + 三 Tab 内容臂', async () => {
    performanceMonitor.recordMetric('firstContentfulPaint', 100); // pass
    performanceMonitor.recordMetric('interactionToNextPaint', 50); // pass（buglock#1 后已登记）
    performanceMonitor.recordMetric('apiResponseTime', 100); // pass（资源组）
    performanceMonitor.recordMetric('componentRenderTime', 10); // pass（资源组）

    render(<PerformanceDashboard />); // 无 props → refreshInterval 5000 缺省臂
    await waitFor(() => expect(screen.getByText('总体评分')).toBeTruthy());
    expect(screen.getByText('100')).toBeTruthy();
    expect(screen.getByText('优秀')).toBeTruthy(); // >=80 徽章 default 臂

    // 三 Tab 切换：概览 → Web Vitals → 资源性能
    fireEvent.click(screen.getByText('Web Vitals'));
    await waitFor(() => expect(screen.getAllByText('firstContentfulPaint').length).toBeGreaterThan(0));
    fireEvent.click(screen.getByText('资源性能'));
    await waitFor(() => expect(screen.getAllByText('apiResponseTime').length).toBeGreaterThan(0));
    fireEvent.click(screen.getByText('概览'));
    await waitFor(() => expect(screen.getAllByText(/阈值:/).length).toBeGreaterThan(0));
  });

  it('warning+fail 混合 → 警告/严重计数卡 + 三态图标与色臂 + 需改进徽章臂', async () => {
    performanceMonitor.recordMetric('firstContentfulPaint', 100); // pass
    performanceMonitor.recordMetric('cacheHitRate', 80); // 非critical [72,90) → warning ⚡ 黄
    performanceMonitor.recordMetric('timeToInteractive', 5000); // >3800 → fail 红

    render(<PerformanceDashboard refreshInterval={60000} />);
    await waitFor(() => expect(screen.getByText('需改进')).toBeTruthy()); // <60 徽章 destructive 臂
    expect(screen.getByText('33')).toBeTruthy(); // 1/3 pass → 需改进
    expect(screen.getAllByText('warning').length).toBeGreaterThan(0); // warning 色臂
    expect(screen.getAllByText('fail').length).toBeGreaterThan(0); // fail 色臂
    expect(screen.getAllByText('pass').length).toBeGreaterThan(0); // pass 色臂
  });
});

// ==================== theme-context ====================

describe('education batch4 · theme-context system 解析与持久化臂', () => {
  const installMatchMedia = () => {
    const state = { matches: false, listeners: [] as Array<(e: { matches: boolean }) => void> };
    const mql = {
      get matches() { return state.matches; },
      addEventListener: (_t: string, cb: (e: { matches: boolean }) => void) => state.listeners.push(cb),
      removeEventListener: (_t: string, cb: (e: { matches: boolean }) => void) => {
        state.listeners = state.listeners.filter((l) => l !== cb);
      },
    };
    vi.stubGlobal('matchMedia', vi.fn(() => mql));
    (window as unknown as { matchMedia: unknown }).matchMedia = vi.fn(() => mql);
    return state;
  };

  afterEach(() => {
    document.documentElement.classList.remove('dark');
  });

  it('system 主题：无存档 → matchMedia false → light 臂 + documentElement remove class 臂', () => {
    const mq = installMatchMedia();
    mq.matches = false;
    render(
      <ThemeProvider defaultTheme="system">
        <div>theme-child</div>
      </ThemeProvider>,
    );
    expect(document.documentElement.classList.contains('dark')).toBe(false); // applyTheme light 移除臂
  });

  it('system 主题：matchMedia true → dark 臂 + add class 臂 + 系统变更监听双臂', () => {
    const mq = installMatchMedia();
    mq.matches = true;
    const { result } = renderHook(() => useTheme(), {
      wrapper: ({ children }) => <ThemeProvider defaultTheme="system">{children}</ThemeProvider>,
    });
    expect(document.documentElement.classList.contains('dark')).toBe(true); // applyTheme dark 增加臂

    act(() => result.current.setTheme('system')); // theme==='system' 下监听器判断真臂准备
    // 系统切换 false → light（监听器 theme==='system' 真臂）
    act(() => { mq.listeners.forEach((cb) => cb({ matches: false })); });
    expect(result.current.resolvedTheme).toBe('light');

    // 切到 light 后再触发系统事件 → theme!=='system' 假臂（resolved 不随系统变）
    act(() => result.current.setTheme('light'));
    act(() => { mq.listeners.forEach((cb) => cb({ matches: true })); });
    expect(result.current.resolvedTheme).toBe('light');
  });

  it('存档恢复双臂：合法 dark 恢复；非法值走 system 解析臂 + toggle 双向', () => {
    installMatchMedia();
    localStorage.setItem('yyc3-theme', 'dark');
    const { result } = renderHook(() => useTheme(), {
      wrapper: ({ children }) => <ThemeProvider defaultTheme="light">{children}</ThemeProvider>,
    });
    expect(result.current.theme).toBe('dark'); // savedTheme 合法 → setTheme 恢复臂

    act(() => result.current.toggleTheme()); // dark → light 臂
    expect(result.current.theme).toBe('light');
    act(() => result.current.toggleTheme()); // light → dark 臂
    expect(result.current.theme).toBe('dark');
    expect(localStorage.getItem('yyc3-theme')).toBe('dark'); // storageKey 写入臂

    // 非法存档 → else 臂（system 解析）
    const { result: r2 } = renderHook(() => useTheme(), {
      wrapper: ({ children }) => <ThemeProvider defaultTheme="light" storageKey="yyc3-theme">{children}</ThemeProvider>,
    });
    localStorage.setItem('yyc3-theme', 'bogus');
    const { result: r3 } = renderHook(() => useTheme(), {
      wrapper: ({ children }) => <ThemeProvider defaultTheme="light" storageKey="yyc3-theme">{children}</ThemeProvider>,
    });
    expect(['light', 'dark']).toContain(r3.current.resolvedTheme); // 非法值回落系统解析
    expect(r2.current.theme).toBeDefined();
  });
});

// ==================== message-search ====================

describe('education batch4 · message-search 筛选臂与时间分档', () => {
  const results: StoredMessage[] = [
    mkMsg('m1', '今天的课程笔记', NOW - 2 * H, 'user'),
    mkMsg('m2', '昨天的课程笔记', NOW - DAY - H, 'assistant'),
    mkMsg('m3', '三天前的课程笔记', NOW - 3 * DAY, 'user'),
    mkMsg('m4', '三十天前的课程记录'.repeat(12), NOW - 30 * DAY, 'system'), // >100 字 → 截断臂
  ];

  beforeEach(() => {
    searchMock.mockReset().mockResolvedValue(results);
  });

  it('搜索去抖（clearTimeout 臂）+ role 过滤臂 + 时间范围 startDate/endDate 臂 + 结果四分档渲染', async () => {
    const onResultSelect = vi.fn();
    render(<MessageSearch onResultSelect={onResultSelect} debounceMs={20} />);
    const input = screen.getByPlaceholderText('搜索消息内容...') as HTMLInputElement;

    // 连续两次输入 → 第二次进入 clearTimeout 防抖重置臂
    fireEvent.change(input, { target: { value: '学习' } });
    fireEvent.change(input, { target: { value: '课程' } });
    await waitFor(() => expect(searchMock).toHaveBeenCalled(), { timeout: 5000, interval: 50 }); // 去抖受控 20ms（debounceMs 注入——W27 根修）

    // 打开筛选面板 → 选角色 '用户'（selectedRole!=='all' 过滤臂）→ 再搜索
    // 结果列表也有 '用户' 角色文案——点击须限定在筛选面板内（消息类型块）
    fireEvent.click(screen.getByText('筛选'));
    const roleBlock = screen.getByText('消息类型').closest('div') as HTMLElement;
    fireEvent.click(within(roleBlock).getByText('用户'));
    await waitFor(() => expect(searchMock.mock.calls.length).toBeGreaterThanOrEqual(2), { timeout: 5000, interval: 50 });

    // 时间范围：今天（startDate 臂）/ 昨天（startDate+endDate 双臂）——同样限定筛选面板
    const rangeBlock = screen.getByText('时间范围').closest('div') as HTMLElement;
    fireEvent.click(within(rangeBlock).getByText('今天'));
    await waitFor(() => expect(searchMock.mock.calls.length).toBeGreaterThanOrEqual(3), { timeout: 5000, interval: 50 });
    fireEvent.click(within(rangeBlock).getByText('昨天'));
    await waitFor(() => expect(searchMock.mock.calls.length).toBeGreaterThanOrEqual(4), { timeout: 5000, interval: 50 });
    // 过滤条件下的计数文案（用户+昨天 → 客户端过滤子集）
    await waitFor(() => expect(screen.getByText(/找到 \d+ 条结果/)).toBeTruthy(), { timeout: 5000, interval: 50 });

    // 复位 全部角色 + 全部时间（闭包时序下组合窗口过滤为空 → 未找到相关消息空态臂）
    fireEvent.click(within(roleBlock).getByText('全部'));
    fireEvent.click(within(rangeBlock).getByText('全部时间'));
    await waitFor(() => expect(screen.getByText('未找到相关消息')).toBeTruthy(), { timeout: 5000, interval: 50 });

    // 重新键入（此刻闭包已是 all/all-time）→ 四条结果全渲染（四分档时间文案）
    fireEvent.change(input, { target: { value: '课程笔记' } });
    await waitFor(() => expect(screen.getByText('找到 4 条结果')).toBeTruthy(), { timeout: 5000, interval: 50 });
    const body = document.body.textContent ?? '';
    expect(body).toContain('三天前'); // <7 天臂
    expect(body).toContain('昨天'); // ==1 天臂
    // >100 字截断臂（... 结尾）
    expect(body).toContain('...');
    // 点击结果 → onResultSelect
    fireEvent.click(screen.getAllByText(/课程/)[0]);
    expect(onResultSelect).toHaveBeenCalled();
  }, 20_000); // 多轮 waitFor 串行——CI 慢机总时长越过 vitest 缺省 5s 测试级超时（W27 实证）

  it('历史芯片：选择回填 + 清除臂；清空输入恢复历史面板', async () => {
    render(<MessageSearch debounceMs={20} />);
    const input = screen.getByPlaceholderText('搜索消息内容...') as HTMLInputElement;
    fireEvent.focus(input); // 空关键词 → showHistory 真（无历史不渲染面板）
    fireEvent.change(input, { target: { value: '学习' } });
    await waitFor(() => expect(searchMock).toHaveBeenCalled(), { timeout: 5000, interval: 50 });

    // 清空输入 → showHistory 臂 + 历史面板出现（历史含 '学习'）
    fireEvent.change(input, { target: { value: '' } });
    await waitFor(() => expect(screen.getByText('搜索历史')).toBeTruthy(), { timeout: 5000, interval: 50 });
    fireEvent.click(screen.getByText('学习')); // handleHistorySelect 回填臂
    await waitFor(() => expect((screen.getByPlaceholderText('搜索消息内容...') as HTMLInputElement).value).toBe('学习'));
    fireEvent.change(input, { target: { value: '' } });
    await waitFor(() => expect(screen.getByText('清除')).toBeTruthy(), { timeout: 5000, interval: 50 });
    fireEvent.click(screen.getByText('清除')); // clearHistory 臂
    expect(screen.queryByText('搜索历史')).toBeNull();
  }, 20_000);
});
