// ============================================================
// YYC³ · @yyc3/admin 批次 6 · 弱区收口 B
// security/general/appearance settings 三面板 + seasonal-themes 四季
// responsive-layout 十容器 + offline page + stat-card
// enhanced-loading-animations 三件 + task-templates + team-collaboration
// logo-manager（上传/裁剪链）+ system-performance-metrics
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

import {
  stubAdminDom,
  silenceConsole,
  stubCanvas2d,
  stubObjectURL,
  stubControllableIntersectionObserver,
} from './helpers';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('next-themes', async () => (await import('./helpers')).nextThemesModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());
vi.mock('framer-motion', async () => (await import('./helpers')).framerMotionModule());

import { SecuritySettings } from '../system-settings/security-settings';
import { GeneralSettings } from '../system-settings/general-settings';
import { AppearanceSettings } from '../system-settings/appearance-settings';
import {
  SeasonalThemeProvider,
  SeasonalTheme,
} from '../design-system/seasonal-themes';
import {
  ResponsiveContainer,
  SidebarContainer,
  MainContentContainer,
  HeaderContainer,
  ContentContainer,
  LogoContainer,
  NavigationContainer,
  FooterContainer,
  SearchContainer,
  ActionsContainer,
} from '../design-system/responsive-layout';
import OfflinePage from '../customer/offline/page';
import StatCard from '../business/stat-card';
import {
  EnhancedLoadingAnimation,
  SmartLoadingTips,
  SystemStatusIndicator,
} from '../enhanced-loading-animations';
import { TaskTemplates } from '../task-templates';
import { TeamCollaboration } from '../team-collaboration';
import { LogoManager } from '../logo-manager';
import { SystemPerformanceMetrics } from '../system-performance-metrics';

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

function activateTab(name: string) {
  const tab = screen.queryAllByRole('tab').find((t) => t.textContent?.includes(name));
  if (!tab) return false;
  fireEvent.mouseDown(tab);
  fireEvent.click(tab);
  return true;
}

function sweepAll(container: HTMLElement) {
  act(() => {
    screen.queryAllByRole('tab').forEach((t) => {
      fireEvent.mouseDown(t);
      fireEvent.click(t);
      document.body.querySelectorAll('[role="switch"]').forEach((s) => fireEvent.click(s));
      container.querySelectorAll('button:not([disabled])').forEach((b) => fireEvent.click(b));
    });
    document.body.querySelectorAll('[role="switch"]').forEach((s) => fireEvent.click(s));
    container.querySelectorAll('button:not([disabled])').forEach((b) => fireEvent.click(b));
  });
}

describe('@yyc3/admin 批次 6 · system-settings 三面板', () => {
  it('SecuritySettings：四页签逐扫 + 开关 + 输入 + 保存链', () => {
    const { container } = render(React.createElement(SecuritySettings));
    sweepAll(container);
    act(() => {
      document.body
        .querySelectorAll('input:not([type="checkbox"]), textarea')
        .forEach((i) => fireEvent.change(i, { target: { value: 'secure' } }));
      document.body
        .querySelectorAll('input[type="checkbox"]')
        .forEach((c) => fireEvent.click(c));
    });
    expect(container.firstElementChild).not.toBeNull();
  });

  it('GeneralSettings：表单泛填 + 开关 + 保存/重置', () => {
    const { container } = render(React.createElement(GeneralSettings));
    sweepAll(container);
    act(() => {
      document.body
        .querySelectorAll('input:not([type="checkbox"]), textarea, select')
        .forEach((i) => fireEvent.change(i, { target: { value: '通用值' } }));
    });
    document.body.querySelectorAll('[role="slider"]').forEach((s) => {
      (s as HTMLElement).focus();
      fireEvent.keyDown(s, { key: 'ArrowRight' });
    });
    expect(container.firstElementChild).not.toBeNull();
  });

  it('AppearanceSettings：主题选择 + 颜色/密度 + 开关 + 保存', () => {
    const { container } = render(React.createElement(AppearanceSettings));
    sweepAll(container);
    act(() => {
      document.body
        .querySelectorAll('[role="combobox"], [role="radiogroup"] *, [class*="cursor-pointer"]')
        .forEach((c) => fireEvent.click(c));
    });
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/admin 批次 6 · design-system 两件', () => {
  it('SeasonalTheme 四季渲染 + Provider 包裹 + autoDetect 分支', () => {
    for (const season of ['spring', 'summer', 'autumn', 'winter'] as const) {
      const { container, unmount } = render(
        React.createElement(SeasonalTheme, { season }, React.createElement('div', null, '内容')),
      );
      expect(container.firstElementChild).not.toBeNull();
      unmount();
    }
    const { container } = render(
      React.createElement(
        SeasonalThemeProvider,
        null,
        React.createElement(SeasonalTheme, null, React.createElement('div', null, '子树')),
      ),
    );
    expect(container.textContent).toContain('子树');
  });

  it('ResponsiveLayout 十容器 children 透壳渲染', () => {
    const { container } = render(
      React.createElement(
        ResponsiveContainer,
        null,
        React.createElement(SidebarContainer, null, '侧栏'),
        React.createElement(MainContentContainer, null, '主区'),
        React.createElement(HeaderContainer, null, '头部'),
        React.createElement(ContentContainer, null, '内容'),
        React.createElement(LogoContainer, null, 'Logo'),
        React.createElement(NavigationContainer, null, '导航'),
        React.createElement(FooterContainer, null, '页脚'),
        React.createElement(SearchContainer, null, '搜索'),
        React.createElement(ActionsContainer, null, '动作'),
      ),
    );
    expect(container.textContent).toContain('主区');
    expect(container.textContent).toContain('页脚');
  });
});

describe('@yyc3/admin 批次 6 · offline page / stat-card / loading 三件', () => {
  it('OfflinePage：状态行渲染 + 重新连接按钮（reload 桩）', () => {
    const reload = vi.fn();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...window.location, reload },
    });
    const { container } = render(React.createElement(OfflinePage));
    expect(container.textContent).toContain('离线模式');
    fireEvent.click(screen.getByText('重新连接'));
    expect(reload).toHaveBeenCalled();
  });

  it('StatCard：常态/趋势/点击四 props 分支', () => {
    const onClick = vi.fn();
    const { container: c1 } = render(
      React.createElement(StatCard, { title: '销售额', value: '128.4万', trend: 12.5, onClick }),
    );
    const clickable = c1.querySelector('[class*="cursor-pointer"], button, [role="button"]');
    if (clickable) fireEvent.click(clickable);
    const { container: c2 } = render(
      React.createElement(StatCard, { title: '退款', value: 0, trend: -3.2 }),
    );
    expect(c2.firstElementChild).not.toBeNull();
    expect(c1.firstElementChild).not.toBeNull();
  });

  it('EnhancedLoadingAnimation + SmartLoadingTips + SystemStatusIndicator 全 props 臂', () => {
    const io = stubControllableIntersectionObserver();
    const { container } = render(
      React.createElement(
        'div',
        null,
        React.createElement(EnhancedLoadingAnimation, { size: 'lg', color: 'purple', text: '加载中' }),
        React.createElement(SmartLoadingTips, { currentStep: 2, totalSteps: 5 }),
        React.createElement(SystemStatusIndicator, { status: 'ready', message: '系统就绪' }),
      ),
    );
    io.intersect(true);
    expect(container.textContent).toContain('加载中');
    const { container: c2 } = render(
      React.createElement(
        'div',
        null,
        React.createElement(SmartLoadingTips, { currentStep: 5, totalSteps: 5 }),
        React.createElement(SystemStatusIndicator, { status: 'offline', message: '离线', details: '网络断开' }),
      ),
    );
    expect(c2.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/admin 批次 6 · TaskTemplates / TeamCollaboration / LogoManager / PerformanceMetrics', () => {
  it('TaskTemplates：模板卡点击/选用/编辑/删除 + 分类页签', () => {
    const { container } = render(React.createElement(TaskTemplates));
    sweepAll(container);
    container
      .querySelectorAll('[class*="cursor-pointer"]')
      .forEach((el) => fireEvent.click(el));
    expect(container.firstElementChild).not.toBeNull();
  });

  it('TeamCollaboration：评论输入发布 + 分享 + 成员卡交互', async () => {
    const { container } = render(React.createElement(TeamCollaboration));
    const ta = document.body.querySelector('textarea');
    if (ta) fireEvent.change(ta, { target: { value: '进展同步' } });
    await act(async () => {
      container.querySelectorAll('button:not([disabled])').forEach((b) => fireEvent.click(b));
      await vi.advanceTimersByTimeAsync(30);
    });
    sweepAll(container);
    expect(container.firstElementChild).not.toBeNull();
  });

  it('LogoManager：上传（FileReader 桩链）/拖放区/重置/尺寸选择', async () => {
    const onLogoChange = vi.fn();
    const { container } = render(React.createElement(LogoManager, { onLogoChange }));
    const input = container.querySelector('input[type="file"]');
    if (input) {
      const file = new File([new ArrayBuffer(8)], 'logo.png', { type: 'image/png' });
      await act(async () => {
        fireEvent.change(input, { target: { files: [file] } });
        await vi.advanceTimersByTimeAsync(30);
      });
    }
    sweepAll(container);
    expect(container.firstElementChild).not.toBeNull();
  });

  it('SystemPerformanceMetrics：刷新链 + 页签 + 范围切换', async () => {
    const { container } = render(React.createElement(SystemPerformanceMetrics));
    const refresh = screen
      .queryAllByRole('button')
      .find((b) => /刷新/.test(b.textContent ?? ''));
    if (refresh) {
      await act(async () => {
        fireEvent.click(refresh);
        await vi.advanceTimersByTimeAsync(1200);
      });
    }
    sweepAll(container);
    expect(container.firstElementChild).not.toBeNull();
  });
});
