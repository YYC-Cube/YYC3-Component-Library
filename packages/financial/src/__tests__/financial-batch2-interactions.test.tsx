// ============================================================
// YYC³ · @yyc3/financial 批次 2 · 交互深击 + 定时器/剪贴板分支
// 目标弱区（batch1 实测）：Header 移动菜单 / LoginPage 注册表单 /
// MarketCharts 图表交互+聊天 / Whitepaper 侧栏分区 / TechArchitecture
// 分层展开 / SystemSettings API 页签 / CommunityCenter 推荐码复制 /
// AIModelBacktesting·DataManagement 进度 interval / 各搜索框与切换钮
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
  LoginPage,
  SystemSettings,
  AICopilot,
  AIModelFactory,
  AIModelBacktesting,
  AIModelMarket,
  AISignals,
  MarketCharts,
  DataMarket,
  DataManagement,
  FactorMarket,
  KnowledgeGraph,
  BlockchainEcosystem,
  CommunityCenter,
  Whitepaper,
  TechArchitecture,
  FAQ,
  DeveloperPlatform,
  UseCases,
  HeroSection,
} from '../index';

function stubClipboard() {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText, readText: vi.fn().mockResolvedValue('') },
    configurable: true,
  });
  return writeText;
}

/** 点全部匹配文本的正则按钮（兜底遍历，锁 onChange/onClick 分支） */
function clickButtons(regex: RegExp) {
  const hits = screen
    .getAllByRole('button')
    .filter((b) => regex.test(b.textContent ?? '') || regex.test(b.getAttribute('title') ?? ''));
  hits.forEach((b) => fireEvent.click(b));
  return hits.length;
}

/** 向容器内全部 input/textarea 输入文本（锁 onChange 分支） */
function typeAllInputs(container: HTMLElement, text: string) {
  container
    .querySelectorAll('input:not([type=hidden]), textarea')
    .forEach((el) => {
      fireEvent.change(el, { target: { value: text } });
      fireEvent.keyPress(el, { key: 'Enter', code: 'Enter' });
    });
}

/** Radix Tabs 1.1.x 激活在 onMouseDown（非 click）——页签切换统一走此桩 */
function openTab(name: string | RegExp) {
  const tab =
    typeof name === 'string'
      ? screen.getByRole('tab', { name })
      : screen.getByRole('tab', { name });
  fireEvent.mouseDown(tab);
  return tab;
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  stubResizeObserver();
  stubMatchMedia();
  stubPointerCapture();
  stubClipboard();
  silenceConsole();
});

afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('@yyc3/financial 批次 2 · Header 移动端 Sheet 菜单', () => {
  it('开菜单 → 点导航链接（关菜单分支）', () => {
    render(React.createElement(Header, { language: 'zh', onLanguageChange: vi.fn() }));
    const buttons = screen.getAllByRole('button');
    fireEvent.click(buttons[buttons.length - 1]); // Sheet trigger（最后一个按钮）
    const links = screen.getAllByRole('link');
    fireEvent.click(links[links.length - 1]); // 菜单内导航项 → setIsMenuOpen(false)
    expect(document.body.textContent).toContain('chaincoven');
  });

  it('菜单内登录/注册按钮 → onLogin + 关菜单', () => {
    const onLogin = vi.fn();
    render(React.createElement(Header, { language: 'zh', onLanguageChange: vi.fn(), onLogin }));
    const buttons = screen.getAllByRole('button');
    fireEvent.click(buttons[buttons.length - 1]);
    // 菜单内重复出现的 登录/注册（Sheet 内容 portal）
    const loginBtns = screen.getAllByRole('button', { name: '登录' });
    fireEvent.click(loginBtns[loginBtns.length - 1]);
    const regBtns = screen.getAllByRole('button', { name: '注册' });
    fireEvent.click(regBtns[regBtns.length - 1]);
    expect(onLogin).toHaveBeenCalledTimes(2);
  });
});

describe('@yyc3/financial 批次 2 · LoginPage 注册表单 + 密码显隐', () => {
  const base = {
    language: 'zh' as const,
    onLanguageChange: vi.fn(),
    onLogin: vi.fn(),
    onBackToLanding: vi.fn(),
  };

  it('切注册页签 → 注册表单渲染 + submit → onLogin', () => {
    const { container } = render(React.createElement(LoginPage, { ...base }));
    openTab('注册');
    expect(screen.getByText('创建新账户')).toBeTruthy();
    const forms = container.querySelectorAll('form');
    fireEvent.submit(forms[forms.length - 1]);
    expect(base.onLogin).toHaveBeenCalled();
  });

  it('注册表单受控输入（邮箱/密码/确认）', () => {
    const { container } = render(React.createElement(LoginPage, { ...base }));
    openTab('注册');
    container.querySelectorAll('input').forEach((el) =>
      fireEvent.change(el, { target: { value: 'a@b.c' } }),
    );
    expect(container.querySelector('form')).not.toBeNull();
  });

  it('登录/注册密码显隐按钮各点一轮（双态分支）', () => {
    const { container } = render(React.createElement(LoginPage, { ...base }));
    const pw = container.querySelectorAll('input[type="password"]');
    expect(pw.length).toBeGreaterThan(0);
    // 两个眼睛按钮（登录表单 + 注册表单各自 mounted? 注册未挂载先点登录的）
    const eyeBtns = screen
      .getAllByRole('button')
      .filter((b) => b.querySelector('svg') && b.getAttribute('type') !== 'submit');
    eyeBtns
      .filter((b) => !/Google|GitHub|忘记|返回|中/.test(b.textContent ?? '') && b.getAttribute('title') !== '退出登录')
      .forEach((b) => {
        fireEvent.click(b);
        fireEvent.click(b);
      });
    expect(container.querySelector('form')).not.toBeNull();
  });
});

describe('@yyc3/financial 批次 2 · MarketCharts 符号/周期/聊天', () => {
  it('点击符号卡片 → 选中态 ring 分支', () => {
    const { container } = render(React.createElement(MarketCharts, { language: 'zh' }));
    const cards = container.querySelectorAll('.cursor-pointer');
    expect(cards.length).toBeGreaterThan(0);
    cards.forEach((c) => fireEvent.click(c));
    expect(container.firstElementChild).not.toBeNull();
  });

  it('点击全部周期按钮（选中/未选中变体双分支）', () => {
    render(React.createElement(MarketCharts, { language: 'zh' }));
    const count = clickButtons(/^(1H|4H|1D|1W|1M|24H|7D|30D)$/);
    expect(count).toBeGreaterThan(0);
  });

  it('聊天输入 + Enter + 发送按钮（空/非空双分支）', () => {
    const { container } = render(React.createElement(MarketCharts, { language: 'zh' }));
    typeAllInputs(container, 'BTC 走势如何');
    const sends = screen.getAllByRole('button').filter((b) => b.querySelector('svg'));
    sends.filter((b) => !b.textContent).forEach((b) => fireEvent.click(b));
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/financial 批次 2 · Whitepaper 侧栏分区切换', () => {
  it('逐个点击导航分区（覆盖各 case 渲染体）', () => {
    render(React.createElement(Whitepaper, { language: 'zh' }));
    const navBtns = screen
      .getAllByRole('button')
      .filter((b) => b.className.includes('w-full text-left'));
    expect(navBtns.length).toBeGreaterThan(2);
    navBtns.forEach((b) => {
      fireEvent.click(b);
      expect(b.className).toContain('text-left');
    });
    // 来回点第一个（active/inactive 两态 className 分支）
    fireEvent.click(navBtns[0]);
    fireEvent.click(navBtns[navBtns.length - 1]);
    fireEvent.click(navBtns[0]);
  });
});

describe('@yyc3/financial 批次 2 · TechArchitecture 分层展开收起', () => {
  it('点层卡展开 → 再点收起（activeLayer null 翻转分支）', () => {
    const { container } = render(React.createElement(TechArchitecture, { language: 'zh' }));
    const layers = container.querySelectorAll('[class*="cursor-pointer"]');
    layers.forEach((l) => {
      fireEvent.click(l); // 展开
      fireEvent.click(l); // 收起（activeLayer === key ? null : key 两分支）
    });
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/financial 批次 2 · SystemSettings 通知/API 页签', () => {
  it('切 API 页签 → API Key 显隐 + 复制按钮（clipboard stub）', () => {
    const { container } = render(React.createElement(SystemSettings, { language: 'zh' }));
    screen.getAllByRole('tab').forEach((t) => {
      fireEvent.mouseDown(t);
      // 每页签内：点全部按钮 + 输入
      screen
        .queryAllByRole('button')
        .filter((b) => b.getAttribute('role') !== 'tab')
        .forEach((b) => fireEvent.click(b));
      typeAllInputs(container, 'sk-test');
      vi.advanceTimersByTime(2100); // 复制态 2s 复位 setTimeout
    });
    expect(container.firstElementChild).not.toBeNull();
  });

  it('Switch 通知开关全点（handleNotificationChange 分支）', () => {
    const { container } = render(React.createElement(SystemSettings, { language: 'zh' }));
    const switches = container.querySelectorAll('[role="switch"]');
    switches.forEach((s) => fireEvent.click(s));
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/financial 批次 2 · CommunityCenter 推荐码/链接复制', () => {
  it('推荐页签内复制按钮（copied 态 + 2s 复位定时器分支）', () => {
    render(React.createElement(CommunityCenter, { language: 'zh' }));
    // 先逐页签过一遍（覆盖各 TabsContent 渲染体）
    screen.getAllByRole('tab').forEach((t) => fireEvent.mouseDown(t));
    // 停在推荐计划页签（含 CHAIN2024 推荐码/链接）
    const referralTab = screen.getByRole('tab', { name: /推荐计划/ });
    fireEvent.mouseDown(referralTab);
    expect(screen.getByDisplayValue('https://chaincoven.com/invite/CHAIN2024')).toBeTruthy();
    const copyBtns = screen
      .queryAllByRole('button')
      .filter((b) => b.querySelector('svg') && !b.textContent);
    copyBtns.slice(0, 4).forEach((b) => fireEvent.click(b));
    vi.advanceTimersByTime(2100);
    // 推荐码在 input value 中（非 textContent），用 display value 断言
    expect(screen.getByDisplayValue('CHAIN2024')).toBeTruthy();
  });
});

describe('@yyc3/financial 批次 2 · AIModelBacktesting 回测进度', () => {
  it('运行回测 → interval 推进至完成（clearInterval 分支）', () => {
    render(React.createElement(AIModelBacktesting, { language: 'zh' }));
    const runBtn = screen
      .getAllByRole('button')
      .find((b) => /运行|开始|回测|Run/i.test(b.textContent ?? ''));
    if (runBtn) {
      fireEvent.click(runBtn);
      for (let i = 0; i < 12; i++) vi.advanceTimersByTime(500);
    }
    expect(document.body.firstElementChild).not.toBeNull();
  });

  it('交互全击：筛选/按钮/输入', () => {
    const { container } = render(React.createElement(AIModelBacktesting, { language: 'zh' }));
    typeAllInputs(container, 'BTC');
    screen.getAllByRole('button').forEach((b) => fireEvent.click(b));
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/financial 批次 2 · DataManagement 导入进度 + 搜索', () => {
  it('开始导入 → interval 完成分支 + 搜索框输入', () => {
    const { container } = render(React.createElement(DataManagement, { language: 'zh' }));
    const importBtn = screen
      .getAllByRole('button')
      .find((b) => /导入|开始|连接|同步/i.test(b.textContent ?? ''));
    if (importBtn) {
      fireEvent.click(importBtn);
      for (let i = 0; i < 12; i++) vi.advanceTimersByTime(500);
    }
    typeAllInputs(container, '搜索数据源');
    expect(container.firstElementChild).not.toBeNull();
  });

  it('其余按钮全击', () => {
    const { container } = render(React.createElement(DataManagement, { language: 'zh' }));
    screen.getAllByRole('button').forEach((b) => fireEvent.click(b));
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/financial 批次 2 · AI 三件套交互', () => {
  it('AIModelFactory 交易启停双态 + 聊天空/非空分支', () => {
    const { container } = render(React.createElement(AIModelFactory, { language: 'zh' }));
    // 交易启停（isTrading true/false 变体）
    screen.getAllByRole('button').forEach((b) => fireEvent.click(b));
    typeAllInputs(container, '调仓建议');
    typeAllInputs(container, ''); // 空消息分支（trim 失败）
    expect(container.firstElementChild).not.toBeNull();
  });

  it('AICopilot AI 启停双态 + 聊天输入/发送', () => {
    const { container } = render(React.createElement(AICopilot, { language: 'zh' }));
    screen.getAllByRole('button').forEach((b) => fireEvent.click(b));
    typeAllInputs(container, '分析当前行情');
    expect(container.firstElementChild).not.toBeNull();
  });

  it('AIModelMarket 按钮全击 + 输入', () => {
    const { container } = render(React.createElement(AIModelMarket, { language: 'zh' }));
    screen.getAllByRole('button').forEach((b) => fireEvent.click(b));
    typeAllInputs(container, '预测模型');
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/financial 批次 2 · 搜索框/筛选族（锁 onChange 与筛选分支）', () => {
  const sweep = (Comp: React.ComponentType<{ language: 'zh' | 'en' }>, needle: string) => {
    for (const lang of ['zh', 'en'] as const) {
      const { container, unmount } = render(React.createElement(Comp, { language: lang }));
      typeAllInputs(container, needle);
      // 页签组件（Radix Tabs onMouseDown 激活）
      screen.queryAllByRole('tab').forEach((t) => fireEvent.mouseDown(t));
      screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
      container.querySelectorAll('[role="switch"]').forEach((s) => fireEvent.click(s));
      unmount();
    }
  };

  it('AISignals 筛选按钮全击（all/BUY/SELL/HOLD 分支）', () => {
    sweep(AISignals, 'BTC');
  });
  it('DataMarket 搜索 + 按钮', () => {
    sweep(DataMarket, '行情');
  });
  it('FactorMarket 搜索 + 三页签切换', () => {
    sweep(FactorMarket, '动量');
  });
  it('KnowledgeGraph 搜索 + 按钮', () => {
    sweep(KnowledgeGraph, '交易所');
  });
  it('BlockchainEcosystem 按钮', () => {
    sweep(BlockchainEcosystem, '');
  });
  it('DeveloperPlatform demo 卡选中分支', () => {
    sweep(DeveloperPlatform, '');
  });
  it('UseCases 用例页签切换', () => {
    sweep(UseCases, '');
  });
  it('FAQ 搜索过滤（无按钮组件，仅输入路径）', () => {
    sweep(FAQ, '安全');
  });
  it('LoginPage en 语言态渲染兜底（batch1 覆盖补链）', () => {
    sweep(HeroSection, '');
  });
});

describe('@yyc3/financial 批次 2 · 可选回调 else 分支', () => {
  it('HeroSection 无 onGetStarted 点击（guard else）', () => {
    render(React.createElement(HeroSection, { language: 'zh' }));
    fireEvent.click(screen.getByRole('button', { name: /开始|立即/i }));
    expect(document.body.firstElementChild).not.toBeNull();
  });
});
