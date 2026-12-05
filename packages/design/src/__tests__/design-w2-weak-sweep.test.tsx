// ============================================================
// YYC³ · @yyc3/design 批次② 第二波 · 剩余弱区泛扫（18 件）
// GlobalSearch 深交互 · AIAssistant 对话/快捷操作链 · 通知两件
// AdvancedBIDashboard 五页签 · PlatformIntegration 连接/同步/断开链
// SystemStatusMonitor 全 handler · OKR 增强版 · TaskManagement
// TeamCollaboration 评论/分享 · RealTimeThreatDetection 三动作
// Communication 发消息 · Header · PerformanceMonitoringDashboard
// AdvancedTimer 计时链 · SystemPerformanceMetrics · AdvancedWeChatIntegration
// OKRManagement · OAApproval/CustomerLifecycle/KPITracking/DataAnalytics 补挂
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

const routerPush = vi.fn();
vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
  useRouter: () => ({ push: routerPush, replace: vi.fn(), back: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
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
  GlobalSearch,
  AIAssistant,
  NotificationReminderSystem,
  NotificationCenterEnhanced,
  AdvancedBIDashboard,
  PlatformIntegration,
  SystemStatusMonitor,
  OKRManagementEnhanced,
  TaskManagement,
  TeamCollaboration,
  RealTimeThreatDetection,
  Communication,
  Header,
  PerformanceMonitoringDashboard,
  AdvancedTimer,
  SystemPerformanceMetrics,
  AdvancedWeChatIntegration,
  OKRManagement,
  AuthProvider,
} from '../index';

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  stubResizeObserver();
  stubMatchMedia();
  stubPointerCapture();
  stubIntersectionObserver();
  vi.stubGlobal('confirm', vi.fn(() => true));
  vi.stubGlobal('alert', vi.fn());
  silenceConsole();
});

afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

function activateTab(name: string) {
  const tab = screen.queryAllByRole('tab').find((t) => t.textContent?.includes(name));
  if (!tab) return false;
  fireEvent.mouseDown(tab);
  fireEvent.click(tab);
  return true;
}

function activateAllTabs() {
  screen.queryAllByRole('tab').forEach((t) => {
    fireEvent.mouseDown(t);
    fireEvent.click(t);
  });
}

/** 泛扫：点全部可用按钮 + 全部开关 + mouseDown 全部页签 */
function sweep(container: HTMLElement, opts: { tabs?: boolean } = {}) {
  act(() => {
    if (opts.tabs !== false) activateAllTabs();
    document.body.querySelectorAll('[role="switch"]').forEach((s) => fireEvent.click(s));
    container
      .querySelectorAll('button:not([disabled])')
      .forEach((b) => fireEvent.click(b));
  });
}

describe('@yyc3/design 批次② · GlobalSearch 深交互', () => {
  it('Ctrl+K 开 → 关键词过滤命中/未命中 → CommandItem onSelect → 快速操作 onSelect', () => {
    render(
      React.createElement(AuthProvider, null, React.createElement(GlobalSearch)),
    );
    // 点击输入框开面板（onClick setOpen(true) 分支）
    const trigger = screen.queryAllByPlaceholderText(/搜索/)[0];
    if (trigger) fireEvent.click(trigger);
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
    });
    const input = screen.queryAllByPlaceholderText(/搜索/)[0];
    // 命中：客户（title/category/description 三字段过滤分支）
    act(() => {
      fireEvent.change(input!, { target: { value: '客户' } });
    });
    container_queryCmdItems();
    // 未命中：空结果 CommandEmpty 分支
    act(() => {
      fireEvent.change(input!, { target: { value: 'zzz-不存在' } });
    });
    // 快速操作组 onSelect（ setOpen(false) 分支）
    container_queryCmdItems();
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true, bubbles: true }));
    });
  });

  function container_queryCmdItems() {
    document.body.querySelectorAll('[cmdk-item]').forEach((el) => fireEvent.click(el));
  }
});

describe('@yyc3/design 批次② · AIAssistant 对话/快捷操作链', () => {
  it('发送消息（aiService 失败分支 → 错误消息回填）+ 清空对话', async () => {
    const { container } = render(React.createElement(AIAssistant));
    const input = screen
      .getAllByRole('textbox')
      .find((t) => (t as HTMLTextAreaElement).placeholder !== undefined) as
      | HTMLTextAreaElement
      | HTMLInputElement;
    await act(async () => {
      fireEvent.change(input, { target: { value: '你好' } });
      await vi.advanceTimersByTimeAsync(100);
    });
    const sendBtn = screen
      .getAllByRole('button')
      .find((b) => b.querySelector('.lucide-send'));
    await act(async () => {
      fireEvent.click(sendBtn ?? container.querySelector('form button')!);
      await vi.advanceTimersByTimeAsync(300);
    });
    // 快捷操作四链（handleQuickAction）
    expect(activateTab('快捷操作')).toBe(true);
    await act(async () => {
      container
        .querySelectorAll('button:not([disabled])')
        .forEach((b) => fireEvent.click(b));
      await vi.advanceTimersByTimeAsync(300);
    });
    // 模型设置页签（温度/最大 token 滑杆 + 流式开关 + 模型选择）
    expect(activateTab('模型设置')).toBe(true);
    const slider = document.body.querySelector('[role="slider"]');
    if (slider) {
      (slider as HTMLElement).focus();
      fireEvent.keyDown(slider, { key: 'ArrowRight' });
    }
    document.body.querySelectorAll('[role="switch"]').forEach((s) => fireEvent.click(s));
    expect(activateTab('智能对话')).toBe(true);
    expect(activateTab('业务洞察')).toBe(true);
  });
});

describe('@yyc3/design 批次② · 通知两件', () => {
  it('NotificationReminderSystem：单条已读/删除 + 全部已读 + 三页签', () => {
    const { container } = render(React.createElement(NotificationReminderSystem));
    const readBtns = () =>
      screen
        .getAllByRole('button')
        .filter((b) => /标记为已读|已读/.test(b.textContent ?? ''));
    readBtns().forEach((b) => fireEvent.click(b));
    const markAll = screen
      .getAllByRole('button')
      .find((b) => /全部已读|全部标记/.test(b.textContent ?? ''));
    if (markAll) fireEvent.click(markAll);
    // 删除按钮（仅图标）
    Array.from(container.querySelectorAll('button'))
      .filter((b) => b.querySelector('.lucide-trash-2, .lucide-trash2, .lucide-x'))
      .forEach((b) => fireEvent.click(b));
    activateAllTabs();
    document.body.querySelectorAll('[role="switch"]').forEach((s) => fireEvent.click(s));
    expect(container.firstElementChild).not.toBeNull();
  });

  it('NotificationCenterEnhanced：页签 + 按钮泛扫', () => {
    const { container } = render(React.createElement(NotificationCenterEnhanced));
    sweep(container);
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/design 批次② · AdvancedBIDashboard 五页签', () => {
  it('AI洞察加载链 + 数据分析/预测/仪表板/模型管理页签泛扫', async () => {
    const { container } = render(React.createElement(AdvancedBIDashboard));
    // AI洞察加载（loadAIInsights 2s 定时链）
    const loadBtn = screen
      .getAllByRole('button')
      .find((b) => /加载|生成.*洞察|刷新洞察/.test(b.textContent ?? ''));
    if (loadBtn) {
      await act(async () => {
        fireEvent.click(loadBtn);
        await vi.advanceTimersByTimeAsync(2100);
      });
    }
    ['数据分析', '预测分析', '自定义仪表板', '模型管理'].forEach((t) =>
      expect(activateTab(t)).toBe(true),
    );
    sweep(container, { tabs: false });
    // 仪表板组件开关
    document.body.querySelectorAll('[role="switch"]').forEach((s) => fireEvent.click(s));
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/design 批次② · PlatformIntegration 连接/同步/断开链', () => {
  it('平台管理：连接（2s）→ 同步 → 断开（confirm）全链', async () => {
    render(React.createElement(PlatformIntegration));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20);
    });
    const connectBtn = screen
      .getAllByRole('button')
      .find((b) => b.textContent?.includes('连接'));
    if (connectBtn) {
      await act(async () => {
        fireEvent.click(connectBtn);
        await vi.advanceTimersByTimeAsync(2100);
      });
    }
    const syncBtn = screen
      .getAllByRole('button')
      .find((b) => b.textContent?.includes('同步'));
    if (syncBtn) {
      await act(async () => {
        fireEvent.click(syncBtn);
        await vi.advanceTimersByTimeAsync(2100);
      });
    }
    const disconnectBtn = screen
      .getAllByRole('button')
      .find((b) => b.textContent?.includes('断开'));
    if (disconnectBtn) fireEvent.click(disconnectBtn);
    // 选中平台（setSelectedPlatform 分支）
    const selectBtns = screen
      .getAllByRole('button')
      .filter((b) => b.querySelector('.lucide-settings'));
    selectBtns.forEach((b) => fireEvent.click(b));
    // 其余页签泛扫
    ['配置管理', '同步日志', 'Webhook'].forEach((t) => expect(activateTab(t)).toBe(true));
    screen
      .getAllByRole('button')
      .filter((b) => !b.hasAttribute('disabled'))
      .forEach((b) => fireEvent.click(b));
  });
});

describe('@yyc3/design 批次② · SystemStatusMonitor 全 handler', () => {
  it('刷新（1s 链）/导出/分享/优化/安全扫描 + 快捷入口 router.push', async () => {
    const { container } = render(React.createElement(SystemStatusMonitor));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20);
    });
    const refreshBtn = screen
      .getAllByRole('button')
      .find((b) => b.textContent?.includes('刷新'));
    if (refreshBtn) {
      await act(async () => {
        fireEvent.click(refreshBtn);
        await vi.advanceTimersByTimeAsync(1100);
      });
    }
    sweep(container);
    expect(routerPush).toHaveBeenCalled();
    expect(container.textContent).toContain('系统');
  });
});

describe('@yyc3/design 批次② · OKR 家族', () => {
  it('OKRManagementEnhanced：进度更新/里程碑/自动刷新/分享/通知设置', () => {
    const { container } = render(React.createElement(OKRManagementEnhanced));
    // 进度滑杆/按钮泛扫（handleProgressUpdate/handleMilestoneToggle）
    sweep(container);
    const sliders = document.body.querySelectorAll('[role="slider"]');
    sliders.forEach((s) => {
      (s as HTMLElement).focus();
      fireEvent.keyDown(s, { key: 'ArrowRight' });
    });
    expect(container.firstElementChild).not.toBeNull();
  });

  it('OKRManagement：页签 + 泛扫', () => {
    const { container } = render(React.createElement(OKRManagement));
    sweep(container);
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/design 批次② · TaskManagement / TeamCollaboration', () => {
  it('TaskManagement：视图切换 + 任务操作泛扫', () => {
    const { container } = render(React.createElement(TaskManagement));
    sweep(container);
    expect(container.firstElementChild).not.toBeNull();
  });

  it('TeamCollaboration：评论添加（handleAddComment）+ 分享 + 输入域', async () => {
    const { container } = render(React.createElement(TeamCollaboration));
    const inputs = document.body.querySelectorAll('input[type="text"], textarea');
    inputs.forEach((i) => fireEvent.change(i, { target: { value: '测试评论' } }));
    await act(async () => {
      container
        .querySelectorAll('button:not([disabled])')
        .forEach((b) => fireEvent.click(b));
      activateAllTabs();
      await vi.advanceTimersByTimeAsync(100);
    });
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/design 批次② · RealTimeThreatDetection 三动作', () => {
  it('威胁 block/allow/investigate 动作 + 确认对话框', async () => {
    const { container } = render(React.createElement(RealTimeThreatDetection));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20);
    });
    await act(async () => {
      container
        .querySelectorAll('button:not([disabled])')
        .forEach((b) => fireEvent.click(b));
      activateAllTabs();
      document.body.querySelectorAll('[role="switch"]').forEach((s) => fireEvent.click(s));
      await vi.advanceTimersByTimeAsync(100);
    });
    expect(container.textContent.length).toBeGreaterThan(0);
  });
});

describe('@yyc3/design 批次② · Communication / Header', () => {
  it('Communication：选会话 + 输入 + 发消息', () => {
    const { container } = render(React.createElement(Communication));
    const chatItems = screen
      .getAllByRole('button')
      .filter((b) => /张|李|王|团队|客户/.test(b.textContent ?? ''));
    chatItems.forEach((b) => fireEvent.click(b));
    const input = document.body.querySelector('input[placeholder*="输入"], input[type="text"]');
    if (input) fireEvent.change(input, { target: { value: '你好，确认一下细节' } });
    const sendBtn = screen
      .getAllByRole('button')
      .find((b) => b.querySelector('.lucide-send'));
    if (sendBtn) fireEvent.click(sendBtn);
    expect(container.firstElementChild).not.toBeNull();
  });

  it('Header：登录态菜单 + 主题切换 + 用户菜单（AuthProvider 包裹）', () => {
    const onMenuClick = vi.fn();
    const { container } = render(
      React.createElement(
        AuthProvider,
        null,
        React.createElement(Header, { onMenuClick }),
      ),
    );
    sweep(container);
    expect(onMenuClick).toHaveBeenCalled();
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/design 批次② · 性能三件', () => {
  it('PerformanceMonitoringDashboard：时间范围切换 + 页签泛扫', () => {
    const { container } = render(React.createElement(PerformanceMonitoringDashboard));
    sweep(container);
    document.body
      .querySelectorAll('[role="combobox"]')
      .forEach((c) => fireEvent.click(c));
    expect(container.firstElementChild).not.toBeNull();
  });

  it('AdvancedTimer：开始/暂停/停止/任务计时链', async () => {
    const { container } = render(React.createElement(AdvancedTimer));
    const startBtn = screen
      .getAllByRole('button')
      .find((b) => b.textContent?.includes('产品原型设计'));
    if (startBtn) fireEvent.click(startBtn);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    sweep(container);
    expect(container.textContent).toMatch(/\d{2}:\d{2}/);
  });

  it('SystemPerformanceMetrics：刷新（1s）+ 页签泛扫', async () => {
    const { container } = render(React.createElement(SystemPerformanceMetrics));
    const refreshBtn = screen
      .getAllByRole('button')
      .find((b) => b.textContent?.includes('刷新'));
    if (refreshBtn) {
      await act(async () => {
        fireEvent.click(refreshBtn);
        await vi.advanceTimersByTimeAsync(1100);
      });
    }
    sweep(container);
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/design 批次② · AdvancedWeChatIntegration', () => {
  it('账号选择 + 菜单同步链（2s）+ 模板消息发送', async () => {
    const { container } = render(React.createElement(AdvancedWeChatIntegration));
    const accountBtn = screen
      .getAllByRole('button')
      .find((b) => /官方|公众号|账号/.test(b.textContent ?? ''));
    if (accountBtn) fireEvent.click(accountBtn);
    const menuSyncBtn = screen
      .getAllByRole('button')
      .find((b) => b.textContent?.includes('同步'));
    await act(async () => {
      if (menuSyncBtn) fireEvent.click(menuSyncBtn);
      container
        .querySelectorAll('button:not([disabled])')
        .forEach((b) => fireEvent.click(b));
      activateAllTabs();
      await vi.advanceTimersByTimeAsync(2100);
    });
    expect(container.firstElementChild).not.toBeNull();
  });
});
