// ============================================================
// YYC³ · @yyc3/design 批次② 第二波 · 弱区精打（sweep1 残余）
// GlobalSearch cmdk-input 直接驱动（六类 icon/color 分支）
// NotificationReminderSystem 圆标图标钮 + 提醒设置下拉/开关 + 报告页签
// NotificationCenterEnhanced Check/X/Trash 图标钮 + 清空/全部已读
// AdvancedBIDashboard 重新分析链 + 模型管理页签
// SystemStatusMonitor 1.6s 刷新链 + 四页签逐个扫 + 服务卡点击
// AIAssistant textarea 直驱发送 + 快捷操作链
// Communication textarea + Send · Header 退出登录下拉链
// TeamCollaboration 评论/分享 · RealTimeThreatDetection 威胁动作钮
// TaskManagement · PerformanceMonitoringDashboard
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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
  stubElementFromPoint,
  silenceConsole,
} from '../../../ui/src/__tests__/helpers';

import {
  GlobalSearch,
  AIAssistant,
  NotificationReminderSystem,
  NotificationCenterEnhanced,
  AdvancedBIDashboard,
  SystemStatusMonitor,
  TaskManagement,
  TeamCollaboration,
  RealTimeThreatDetection,
  Communication,
  Header,
  PerformanceMonitoringDashboard,
  AuthProvider,
} from '../index';

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  stubResizeObserver();
  stubMatchMedia();
  stubPointerCapture();
  stubIntersectionObserver();
  stubElementFromPoint();
  vi.stubGlobal('confirm', vi.fn(() => true));
  vi.stubGlobal('alert', vi.fn());
  vi.stubGlobal('open', vi.fn());
  silenceConsole();
});

afterEach(() => {
  if (vi.isFakeTimers()) {
    vi.runOnlyPendingTimers();
  }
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

/** 逐页签切换并在每页签内点全部可用按钮（覆盖条件渲染分支） */
function sweepPerTab(container: HTMLElement, extra?: () => void) {
  const tabs = screen.queryAllByRole('tab');
  if (tabs.length === 0) {
    act(() => {
      document.body.querySelectorAll('[role="switch"]').forEach((s) => fireEvent.click(s));
      container.querySelectorAll('button:not([disabled])').forEach((b) => fireEvent.click(b));
      extra?.();
    });
    return;
  }
  tabs.forEach((t) => {
    act(() => {
      fireEvent.mouseDown(t);
      fireEvent.click(t);
      document.body.querySelectorAll('[role="switch"]').forEach((s) => fireEvent.click(s));
      container.querySelectorAll('button:not([disabled])').forEach((b) => fireEvent.click(b));
      extra?.();
    });
  });
}

describe('@yyc3/design 批次② sweep2 · GlobalSearch 六类分支', () => {
  it('逐关键词检索命中 customer/task/finance/okr/schedule/document + 结果点选', async () => {
    // cmdk 输入状态刷帧依赖真实调度——本用例脱离假定时器（组件自身无定时器）
    vi.useRealTimers();
    render(React.createElement(AuthProvider, null, React.createElement(GlobalSearch)));
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
      await new Promise((r) => setTimeout(r, 0));
    });
    const input = document.body.querySelector('[cmdk-input]') as HTMLInputElement;
    expect(input).not.toBeNull();
    // 六类关键词逐个过滤 → getIcon/getTypeColor 各 case 分支（只渲染不点选，防快速操作项关面板）
    for (const kw of ['客户', '任务', '财务', 'OKR', '会议', '文档', '数据']) {
      await act(async () => {
        fireEvent.change(input, { target: { value: kw } });
        await new Promise((r) => setTimeout(r, 0));
      });
      if (kw === '客户') {
        // 命中期断言：搜索结果组渲染（getIcon/getTypeColor 分支落地）
        // 命中期断言：搜索结果组渲染（getIcon/getTypeColor 分支落地；cmdk 模糊过滤不保证具体条目）
        expect(document.body.textContent).toContain('搜索结果');
      }
      if (kw === '数据') {
        // 全未命中 → CommandEmpty 分支
        expect(document.body.textContent).toContain('未找到相关结果');
      }
    }
    // 空查询 → setResults([]) 分支 + CommandEmpty
    await act(async () => {
      fireEvent.change(input, { target: { value: '' } });
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(document.body.textContent).toContain('快速操作');
    // 最后统一点选全部项（含快速操作 onSelect setOpen(false) 分支 → 面板关闭）
    act(() => {
      document.body
        .querySelectorAll('[cmdk-item]')
        .forEach((el) => fireEvent.click(el));
    });
    expect(document.body.querySelector('[cmdk-input]')).toBeNull();
  });
});

describe('@yyc3/design 批次② sweep2 · NotificationReminderSystem', () => {
  it('单条已读/删除圆标钮 + 全部已读 + 提醒设置开关/下拉 + 报告页签', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(React.createElement(NotificationReminderSystem));
    // 未读条目 CheckCircle 已读钮（.lucide-circle-check）逐个点
    act(() => {
      Array.from(container.querySelectorAll('button'))
        .filter((b) => b.querySelector('.lucide-circle-check'))
        .forEach((b) => fireEvent.click(b));
    });
    // 全部已读
    const markAll = screen
      .getAllByRole('button')
      .find((b) => /全部已读|全部标记/.test(b.textContent ?? ''));
    if (markAll) fireEvent.click(markAll);
    // 删除钮（.lucide-circle-x）逐个点（含删除后重查）
    for (let i = 0; i < 12; i++) {
      const del = container.querySelector('button .lucide-circle-x');
      if (!del) break;
      fireEvent.click((del.parentElement as HTMLElement) ?? del);
    }
    // 提醒设置页签：五开关 + 两个数值下拉（updateSettings parseInt 分支）
    expect(activateTab('提醒')).toBe(true);
    act(() => {
      document.body.querySelectorAll('[role="switch"]').forEach((s) => fireEvent.click(s));
    });
    const combos = document.body.querySelectorAll('[role="combobox"]');
    for (const c of Array.from(combos)) {
      await act(async () => {
        await user.click(c as HTMLElement);
      });
      const opt = document.body.querySelectorAll('[role="option"]')[1];
      if (opt) {
        await act(async () => {
          await user.click(opt);
        });
      }
    }
    // 报告页签渲染 + 按钮泛点
    expect(activateTab('报告')).toBe(true);
    act(() => {
      container.querySelectorAll('button:not([disabled])').forEach((b) => fireEvent.click(b));
    });
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/design 批次② sweep2 · NotificationCenterEnhanced', () => {
  it('unread/all 页签 + Check/X/Trash 图标钮 + 查看详情 + 全部已读/清空', () => {
    const { container } = render(React.createElement(NotificationCenterEnhanced));
    sweepPerTab(container, () => {
      Array.from(container.querySelectorAll('button'))
        .filter((b) => b.querySelector('.lucide-check, .lucide-x, .lucide-trash-2'))
        .forEach((b) => fireEvent.click(b));
    });
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/design 批次② sweep2 · AdvancedBIDashboard 重新分析链', () => {
  it('初始分析（2s）→ NaN% 锁（空洞察期置信度不显示 NaN）→ 重新分析 → 五页签逐扫', async () => {
    const { container } = render(React.createElement(AdvancedBIDashboard));
    // 真 bug 锁：分析进行中（aiInsights 空）时置信度不得出现 NaN%
    expect(container.textContent).not.toContain('NaN%');
    expect(container.textContent).not.toContain('NaN');
    // 初始 loadAIInsights 2s 链走完 → 洞察渲染
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2100);
    });
    // 重新分析按钮出现 → 再走一轮
    const analyzeBtn = screen
      .getAllByRole('button')
      .find((b) => b.textContent?.includes('重新分析'));
    expect(analyzeBtn).toBeTruthy();
    await act(async () => {
      fireEvent.click(analyzeBtn!);
      await vi.advanceTimersByTimeAsync(2100);
    });
    sweepPerTab(container, () => {
      const slider = document.body.querySelector('[role="slider"]');
      if (slider) {
        (slider as HTMLElement).focus();
        fireEvent.keyDown(slider, { key: 'ArrowRight' });
      }
    });
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/design 批次② sweep2 · SystemStatusMonitor 逐页签', () => {
  it('刷新 1.6s 链 + 四页签逐个扫 + 服务卡点击 + 快捷入口', async () => {
    const { container } = render(React.createElement(SystemStatusMonitor));
    const refreshBtn = screen
      .getAllByRole('button')
      .find((b) => b.textContent?.includes('刷新'));
    await act(async () => {
      fireEvent.click(refreshBtn!);
      await vi.advanceTimersByTimeAsync(1700);
    });
    sweepPerTab(container, () => {
      // 服务卡（cursor-pointer div onClick → router.push 三分支）
      container
        .querySelectorAll('[class*="cursor-pointer"]')
        .forEach((el) => fireEvent.click(el));
    });
    expect(routerPush.mock.calls.length).toBeGreaterThan(2);
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/design 批次② sweep2 · AIAssistant textarea 直驱', () => {
  it('发送消息流（streamText 失败分支）+ 快捷操作四链 + 模型设置滑杆', async () => {
    const { container } = render(React.createElement(AIAssistant));
    const input = document.body.querySelector(
      'input[placeholder*="问题"], textarea',
    ) as HTMLInputElement;
    expect(input).not.toBeNull();
    await act(async () => {
      fireEvent.change(input, { target: { value: '分析一下销售数据' } });
      await vi.advanceTimersByTimeAsync(50);
    });
    const sendBtn = screen
      .getAllByRole('button')
      .find((b) => b.querySelector('.lucide-send'));
    await act(async () => {
      fireEvent.click(sendBtn ?? container.querySelector('button')!);
      await vi.advanceTimersByTimeAsync(400);
    });
    // 语音输入 toggle
    const micBtn = screen
      .getAllByRole('button')
      .find((b) => b.querySelector('.lucide-mic'));
    if (micBtn) fireEvent.click(micBtn);
    // 快捷操作页签：四个 action 链
    expect(activateTab('快捷操作')).toBe(true);
    await act(async () => {
      container
        .querySelectorAll('button:not([disabled])')
        .forEach((b) => fireEvent.click(b));
      await vi.advanceTimersByTimeAsync(400);
    });
    // 业务洞察页签
    expect(activateTab('业务洞察')).toBe(true);
    await act(async () => {
      container
        .querySelectorAll('button:not([disabled])')
        .forEach((b) => fireEvent.click(b));
      await vi.advanceTimersByTimeAsync(100);
    });
    // 模型设置页签：滑杆 + 流式开关 + 模型下拉
    expect(activateTab('模型设置')).toBe(true);
    document.body.querySelectorAll('[role="slider"]').forEach((s) => {
      (s as HTMLElement).focus();
      fireEvent.keyDown(s, { key: 'ArrowRight' });
      fireEvent.keyDown(s, { key: 'ArrowLeft' });
    });
    document.body.querySelectorAll('[role="switch"]').forEach((s) => fireEvent.click(s));
    expect(container.textContent.length).toBeGreaterThan(0);
  });
});

describe('@yyc3/design 批次② sweep2 · Communication textarea 链', () => {
  it('选会话 + textarea 输入 + Send 按钮 + 附件/表情/电话按钮泛点', () => {
    const { container } = render(React.createElement(Communication));
    // 左侧会话列表逐个选中
    Array.from(container.querySelectorAll('[class*="cursor-pointer"]')).forEach((el) =>
      fireEvent.click(el),
    );
    const ta = document.body.querySelector('textarea');
    expect(ta).not.toBeNull();
    fireEvent.change(ta!, { target: { value: '确认交付细节' } });
    const sendBtn = screen
      .getAllByRole('button')
      .find((b) => b.querySelector('.lucide-send'));
    expect(sendBtn).toBeTruthy();
    fireEvent.click(sendBtn!);
    // 输入回车发送分支
    fireEvent.change(ta!, { target: { value: '再确认一次' } });
    fireEvent.keyDown(ta!, { key: 'Enter' });
    sweepPerTab(container);
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/design 批次② sweep2 · Header 退出登录链', () => {
  it('菜单钮 + 通知铃铛 + 用户下拉（个人资料/设置/退出登录）+ 搜索提交', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onMenuClick = vi.fn();
    const { container } = render(
      React.createElement(
        AuthProvider,
        null,
        React.createElement(Header, { onMenuClick }),
      ),
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20);
    });
    // 搜索框输入 + 提交（handleSearch push 分支）
    const searchInput = container.querySelector('input[type="search"], input[placeholder*="搜索"]');
    if (searchInput) {
      fireEvent.change(searchInput, { target: { value: '客户' } });
      const form = searchInput.closest('form');
      if (form) fireEvent.submit(form);
    }
    // 菜单按钮（aria-label 切换侧边栏）→ onMenuClick
    const menuBtn = screen
      .getAllByRole('button')
      .find((b) => b.getAttribute('aria-label')?.includes('侧边栏'));
    if (menuBtn) fireEvent.click(menuBtn);
    expect(onMenuClick).toHaveBeenCalled();
    // 用户下拉（DropdownMenuTrigger）→ 菜单项全点（含退出登录）
    const trigger = screen
      .getAllByRole('button')
      .find((b) => b.closest('[data-slot="dropdown-menu-trigger"]') || b.getAttribute('aria-haspopup') === 'menu');
    if (trigger) {
      await act(async () => {
        await user.click(trigger);
      });
      const items = document.body.querySelectorAll('[role="menuitem"]');
      for (const item of Array.from(items)) {
        await act(async () => {
          fireEvent.click(item);
          await vi.advanceTimersByTimeAsync(30);
        });
      }
    }
  });
});

describe('@yyc3/design 批次② sweep2 · TeamCollaboration 评论链', () => {
  it('输入评论 → 发布（toast）→ 分享 → 页签/成员卡泛点', async () => {
    const { container } = render(React.createElement(TeamCollaboration));
    const ta = document.body.querySelector('textarea');
    if (ta) fireEvent.change(ta, { target: { value: '本周进展正常' } });
    await act(async () => {
      container
        .querySelectorAll('button:not([disabled])')
        .forEach((b) => fireEvent.click(b));
      await vi.advanceTimersByTimeAsync(100);
    });
    sweepPerTab(container);
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/design 批次② sweep2 · RealTimeThreatDetection', () => {
  it('威胁行动作钮（block/allow/investigate）+ 开关 + 页签逐扫', () => {
    const { container } = render(React.createElement(RealTimeThreatDetection));
    sweepPerTab(container, () => {
      const slider = document.body.querySelector('[role="slider"]');
      if (slider) {
        (slider as HTMLElement).focus();
        fireEvent.keyDown(slider, { key: 'ArrowRight' });
      }
    });
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/design 批次② sweep2 · TaskManagement / PerformanceMonitoringDashboard', () => {
  it('TaskManagement：页签逐扫 + 任务卡按钮 + 下拉', () => {
    const { container } = render(React.createElement(TaskManagement));
    sweepPerTab(container, () => {
      document.body
        .querySelectorAll('[role="combobox"]')
        .forEach((c) => fireEvent.click(c));
    });
    expect(container.firstElementChild).not.toBeNull();
  });

  it('PerformanceMonitoringDashboard：页签逐扫 + 时间范围 + 开关', () => {
    const { container } = render(React.createElement(PerformanceMonitoringDashboard));
    sweepPerTab(container);
    expect(container.firstElementChild).not.toBeNull();
  });
});
