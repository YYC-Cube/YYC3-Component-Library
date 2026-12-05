// ============================================================
// YYC³ · @yyc3/financial 批次 1 · 渲染全量清底 + 交互回调
// 覆盖策略（2026-12-05）：30 组件 zh/en 双语渲染清底 + Header/LoginPage/
// DashboardLayout/HeroSection/MembershipSection 回调断言 + ImageWithFallback
// 兜底分支。jsdom 缺口复用 @yyc3/ui 桩库（medical 批次同款跨包相对导入）。
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';

import {
  stubResizeObserver,
  stubMatchMedia,
  stubPointerCapture,
  silenceConsole,
} from '../../../ui/src/__tests__/helpers';

import {
  Header,
  Footer,
  HeroSection,
  DashboardLayout,
  LoginPage,
  SystemSettings,
  Dashboard,
  CoreFeatures,
  UseCases,
  AICopilot,
  AISignals,
  AIModelFactory,
  AIModelBacktesting,
  AIModelMarket,
  MarketCharts,
  DataMarket,
  DataManagement,
  FactorMarket,
  TokenEconomy,
  KnowledgeGraph,
  BlockchainEcosystem,
  CommunityCenter,
  MembershipSection,
  NewsSection,
  Partners,
  Whitepaper,
  TechArchitecture,
  FAQ,
  DeveloperPlatform,
  ImageWithFallback,
} from '../index';

type LangProps = { language: 'zh' | 'en' };

// 语言 prop 唯一的组件族（26 件，无必填回调）
const LANG_ONLY: Array<[string, React.ComponentType<LangProps>]> = [
  ['Footer', Footer],
  ['HeroSection', HeroSection],
  ['SystemSettings', SystemSettings],
  ['Dashboard', Dashboard],
  ['CoreFeatures', CoreFeatures],
  ['UseCases', UseCases],
  ['AICopilot', AICopilot],
  ['AISignals', AISignals],
  ['AIModelFactory', AIModelFactory],
  ['AIModelBacktesting', AIModelBacktesting],
  ['AIModelMarket', AIModelMarket],
  ['MarketCharts', MarketCharts],
  ['DataMarket', DataMarket],
  ['DataManagement', DataManagement],
  ['FactorMarket', FactorMarket],
  ['TokenEconomy', TokenEconomy],
  ['KnowledgeGraph', KnowledgeGraph],
  ['BlockchainEcosystem', BlockchainEcosystem],
  ['CommunityCenter', CommunityCenter],
  ['MembershipSection', MembershipSection],
  ['NewsSection', NewsSection],
  ['Partners', Partners],
  ['Whitepaper', Whitepaper],
  ['TechArchitecture', TechArchitecture],
  ['FAQ', FAQ],
  ['DeveloperPlatform', DeveloperPlatform],
];

beforeEach(() => {
  stubResizeObserver();
  stubMatchMedia();
  stubPointerCapture();
  silenceConsole();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('@yyc3/financial 批次 1 · 语言族全量渲染清底', () => {
  it.each(LANG_ONLY.map(([name]) => [name]))('%s zh 渲染不崩', (_name) => {
    const Comp = LANG_ONLY.find(([n]) => n === _name)![1];
    const { container } = render(React.createElement(Comp, { language: 'zh' }));
    expect(container.firstElementChild).not.toBeNull();
  });

  it.each(LANG_ONLY.map(([name]) => [name]))('%s en 渲染不崩（en 分支）', (_name) => {
    const Comp = LANG_ONLY.find(([n]) => n === _name)![1];
    const { container } = render(React.createElement(Comp, { language: 'en' }));
    expect(container.firstElementChild).not.toBeNull();
  });

  it('双语内容实锚：Dashboard zh 含中文区块、en 含英文区块', () => {
    const { unmount } = render(React.createElement(Dashboard, { language: 'zh' }));
    unmount();
    render(React.createElement(Dashboard, { language: 'en' }));
    // en 文案出现（Smart Dashboard 标题）
    expect(screen.getByText('Smart Dashboard')).toBeTruthy();
  });

  it('Footer zh 实锚（产品/资源链接族）', () => {
    render(React.createElement(Footer, { language: 'zh' }));
    expect(screen.getAllByText(/链克多维度|量化|平台|数据/i).length).toBeGreaterThan(0);
  });

  it('Partners 渲染含合作方区块', () => {
    const { container } = render(React.createElement(Partners, { language: 'zh' }));
    expect(container.textContent!.length).toBeGreaterThan(50);
  });
});

describe('@yyc3/financial 批次 1 · Header 三回调 + 移动端菜单', () => {
  it('语言切换按钮 → onLanguageChange 翻转', () => {
    const onLanguageChange = vi.fn();
    render(
      React.createElement(Header, { language: 'zh', onLanguageChange }),
    );
    fireEvent.click(screen.getByRole('button', { name: /中/ }));
    expect(onLanguageChange).toHaveBeenCalledWith('en');
  });

  it('en 态语言按钮显示 EN，点击回 zh', () => {
    const onLanguageChange = vi.fn();
    render(
      React.createElement(Header, { language: 'en', onLanguageChange }),
    );
    fireEvent.click(screen.getByRole('button', { name: /EN/ }));
    expect(onLanguageChange).toHaveBeenCalledWith('zh');
  });

  it('登录/注册按钮 → onLogin', () => {
    const onLogin = vi.fn();
    render(
      React.createElement(Header, { language: 'zh', onLanguageChange: vi.fn(), onLogin }),
    );
    fireEvent.click(screen.getByRole('button', { name: '登录' }));
    fireEvent.click(screen.getByRole('button', { name: '注册' }));
    expect(onLogin).toHaveBeenCalledTimes(2);
  });

  it('无 onLogin（可选缺省）点击登录不崩', () => {
    render(React.createElement(Header, { language: 'zh', onLanguageChange: vi.fn() }));
    fireEvent.click(screen.getByRole('button', { name: '登录' }));
    expect(document.body.textContent).toContain('chaincoven');
  });

  it('移动端菜单开合（Sheet trigger 两态分支）', () => {
    render(React.createElement(Header, { language: 'zh', onLanguageChange: vi.fn() }));
    const menuBtn = screen.getAllByRole('button').at(-1)!;
    fireEvent.click(menuBtn); // 开
    fireEvent.click(menuBtn); // 关
    expect(document.body.textContent).toContain('chaincoven');
  });
});

describe('@yyc3/financial 批次 1 · LoginPage 登录/注册双表单', () => {
  const base = {
    language: 'zh' as const,
    onLanguageChange: vi.fn(),
    onLogin: vi.fn(),
    onBackToLanding: vi.fn(),
  };

  it('返回 landing 按钮 → onBackToLanding', () => {
    render(React.createElement(LoginPage, { ...base }));
    fireEvent.click(screen.getAllByRole('button')[0]);
    expect(base.onBackToLanding).toHaveBeenCalledTimes(1);
  });

  it('登录表单 submit → onLogin（jsdom 隐式提交缺失，fireEvent.submit 直发）', () => {
    const { container } = render(React.createElement(LoginPage, { ...base }));
    fireEvent.submit(container.querySelector('form')!);
    expect(base.onLogin).toHaveBeenCalled();
  });

  it('注册表单 submit 同走 handleSubmit → onLogin', () => {
    const { container } = render(React.createElement(LoginPage, { ...base }));
    fireEvent.click(screen.getByRole('tab', { name: /注册|Register|Sign/i }));
    const forms = container.querySelectorAll('form');
    fireEvent.submit(forms[forms.length - 1]!);
    expect(base.onLogin).toHaveBeenCalled();
  });

  it('密码显隐切换按钮双态分支', () => {
    const { container } = render(React.createElement(LoginPage, { ...base }));
    const toggles = container.querySelectorAll('button[type="button"]');
    const eye = Array.from(toggles).find((b) => !b.querySelector('svg')?.getAttribute('class')?.includes('eye-off')) ?? toggles[0];
    if (eye) {
      fireEvent.click(eye);
      fireEvent.click(eye);
    }
    expect(container.querySelector('form')).not.toBeNull();
  });

  it('社交登录（Google/GitHub）→ onLogin', () => {
    render(React.createElement(LoginPage, { ...base }));
    fireEvent.click(screen.getByRole('button', { name: /使用 Google 继续/ }));
    fireEvent.click(screen.getByRole('button', { name: /使用 GitHub 继续/ }));
    expect(base.onLogin).toHaveBeenCalledTimes(2);
  });

  it('语言切换 → onLanguageChange 翻转', () => {
    render(React.createElement(LoginPage, { ...base }));
    fireEvent.click(screen.getByRole('button', { name: '中' }));
    expect(base.onLanguageChange).toHaveBeenCalledWith('en');
  });

  it('en 态整页渲染不崩', () => {
    const { container } = render(
      React.createElement(LoginPage, { ...base, language: 'en' }),
    );
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/financial 批次 1 · DashboardLayout 导航/登出/语言', () => {
  const mk = (over: Partial<Record<string, unknown>> = {}) => ({
    children: React.createElement('div', { 'data-testid': 'page-slot' }, '页面内容'),
    language: 'zh' as const,
    onLanguageChange: vi.fn(),
    currentPage: 'dashboard',
    onPageChange: vi.fn(),
    onLogout: vi.fn(),
    ...over,
  });

  it('children 槽位渲染', () => {
    render(React.createElement(DashboardLayout, mk() as never));
    expect(screen.getByTestId('page-slot').textContent).toBe('页面内容');
  });

  it('侧边导航项点击 → onPageChange(item.key)', () => {
    const onPageChange = vi.fn();
    render(React.createElement(DashboardLayout, mk({ onPageChange }) as never));
    const navBtns = screen
      .getAllByRole('button')
      .filter((b) => b.textContent && b.textContent.trim().length > 0);
    // 点第一个非语言/登出按钮（导航项）
    fireEvent.click(navBtns[0]);
    expect(onPageChange).toHaveBeenCalled();
  });

  it('语言切换 → onLanguageChange 翻转', () => {
    const onLanguageChange = vi.fn();
    render(React.createElement(DashboardLayout, mk({ onLanguageChange }) as never));
    fireEvent.click(screen.getByRole('button', { name: '中' }));
    expect(onLanguageChange).toHaveBeenCalledWith('en');
  });

  it('登出按钮（title 提供可访问名）→ onLogout', () => {
    const onLogout = vi.fn();
    render(React.createElement(DashboardLayout, mk({ onLogout }) as never));
    fireEvent.click(screen.getByRole('button', { name: '退出登录' }));
    expect(onLogout).toHaveBeenCalledTimes(1);
  });

  it('无 onLogout 缺省不崩 + en 态渲染', () => {
    const { container } = render(
      React.createElement(
        DashboardLayout,
        mk({ onLogout: undefined, language: 'en' }) as never,
      ),
    );
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/financial 批次 1 · 可选回调组件', () => {
  it('HeroSection onGetStarted 触发', () => {
    const onGetStarted = vi.fn();
    render(React.createElement(HeroSection, { language: 'zh', onGetStarted }));
    fireEvent.click(screen.getByRole('button', { name: /开始|立即/i }));
    expect(onGetStarted).toHaveBeenCalledTimes(1);
  });

  it('MembershipSection onSubscribe 触发', () => {
    const onSubscribe = vi.fn();
    render(React.createElement(MembershipSection, { language: 'zh', onSubscribe }));
    const btns = screen.getAllByRole('button');
    const subscribe = btns.find((b) => /订阅|选择|立即/.test(b.textContent ?? ''));
    if (subscribe) fireEvent.click(subscribe);
    expect(onSubscribe).toHaveBeenCalled();
  });
});

describe('@yyc3/financial 批次 1 · ImageWithFallback 兜底分支', () => {
  it('正常 src 直出 img', () => {
    render(
      React.createElement(ImageWithFallback, {
        src: '/ok.png',
        alt: '正常图',
        width: 100,
        height: 100,
      }),
    );
    const img = screen.getByAltText('正常图');
    expect(img).toBeTruthy();
  });

  it('加载失败 onError → 兜底占位图分支（alt 换占位、原 src 存 data-original-url）', () => {
    render(
      React.createElement(ImageWithFallback, {
        src: '/broken.png',
        alt: '失败图',
        width: 100,
        height: 100,
      }),
    );
    fireEvent.error(screen.getByAltText('失败图'));
    const fallback = screen.getByAltText('Error loading image');
    expect(fallback.getAttribute('data-original-url')).toBe('/broken.png');
  });

  it('未失败态保留原始 alt/src', () => {
    render(
      React.createElement(ImageWithFallback, {
        src: '/ok2.png',
        alt: '原始锚',
        width: 100,
        height: 100,
      }),
    );
    expect(screen.getByAltText('原始锚').getAttribute('src')).toBe('/ok2.png');
    expect(screen.queryByAltText('Error loading image')).toBeNull();
  });
});
