// ============================================================
// YYC³ · @yyc3/ai 批次③ W24 · app/components 克隆矿区余量六件
// （coverage-ai-w23 基线：app/components 0% 残面 6 文件——ApiReference/
//   DesignSystem/FloatingNav/HolographicHUD/LearningPath/Modules；
//   W23 app-ui 42 件 + W15 静态件/工作台件之后本片收口）
// 手法（W23 零 mock 直采形态复用 + 本波实况登记）：
//  · 五件全真依赖链零 mock 直采：framer-motion/@radix-ui/react-tabs/
//    sonner/lucide-react + ./LanguageContext/./ThemeContext 实存实采
//    （W23「Radix 正本+克隆件对称采」形态滚动——本六件即 app 克隆
//    副本矿区最后的 0% 面）
//  · 断链同塌缩锚厂供给（W22 形态单件版）：ApiReference 裸 import
//    react-syntax-highlighter 三 specifier（主包 + hljs/javascript
//    语言件 + styles/hljs 样式件）均未声明依赖（package.json 实查）→
//    全部塌缩 STUB_ID 单键——单锚厂供给 Light/default/atomOneDark
//    三面（主件渲染透传 pre，语言/样式仅绑定量）
//  · Provider 真链包裹：useLanguage/useTheme 上下文缺省 undefined 即抛
//    （Context.tsx 实源守卫）——LanguageProvider+ThemeProvider 真件
//    包裹，非 mock（W23 LanguageThemeContext.test 同源件对照）
//  · 状态臂深采：FloatingNav scroll 监听可见性翻转 + 点位 scrollIntoView
//    导航链；LearningPath 非锁节点展开臂 + 锁定节点守卫臂（status!==
//    'locked' 短路）；Modules Radix Tabs 切换臂
//  · 全局桩：IntersectionObserver（framer useInView 链——W20 helper
//    复用）/ResizeObserver/matchMedia/scrollIntoView
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import {
  stubIntersectionObserver,
  stubResizeObserver,
  stubMatchMedia,
  silenceConsole,
} from '../../../../../ui/src/__tests__/helpers';

/* 断链同塌缩锚厂：react-syntax-highlighter 三 specifier 同塌缩单键 */
vi.mock('react-syntax-highlighter', () => ({
  // 主包面（Light 具名——ApiReference 模块顶 registerLanguage + CodeBlock 渲染透传）
  Light: Object.assign(
    (p: { children?: React.ReactNode }) => <pre data-testid="w24-stub-syntax">{p.children}</pre>,
    { registerLanguage: () => {} },
  ),
  // dist/esm/languages/hljs/javascript 面（default 绑定量）
  default: { hljs: 'w24' },
  // dist/esm/styles/hljs 面（atomOneDark 绑定量）
  atomOneDark: {},
}));

import { ApiReference } from '../../components/ApiReference';
import { DesignSystem } from '../../components/DesignSystem';
import { FloatingNav } from '../../components/FloatingNav';
import { HolographicHUD } from '../../components/HolographicHUD';
import { LearningPath } from '../../components/LearningPath';
import { Modules } from '../../components/Modules';
import { LanguageProvider } from '../../components/LanguageContext';
import { ThemeProvider } from '../../components/ThemeContext';

const withProviders = (ui: React.ReactElement) => (
  <LanguageProvider>
    <ThemeProvider>{ui}</ThemeProvider>
  </LanguageProvider>
);

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubMatchMedia();
  Element.prototype.scrollIntoView = vi.fn();
  silenceConsole();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('app/components 克隆矿区余量六件（W24 零 mock 直采）', () => {
  it('ApiReference 渲染冒烟（断链 react-syntax-highlighter 锚厂供给面）', () => {
    const { container } = render(<ApiReference />);
    expect(container).toBeTruthy();
    // CodeBlock → SyntaxHighlighter 桩透传（塌缩单键锚厂 Light 面）
    expect(screen.getAllByTestId('w24-stub-syntax').length).toBeGreaterThan(0);
  });

  it('DesignSystem 渲染冒烟（零 mock 全真依赖链）', () => {
    const { container } = render(<DesignSystem />);
    expect(container).toBeTruthy();
  });

  it('HolographicHUD 渲染冒烟（真 ThemeProvider 链 + interval 2.5s 清理链）', () => {
    const { container, unmount } = render(withProviders(<HolographicHUD />));
    expect(container).toBeTruthy();
    unmount(); // effect 清理臂：clearInterval 收链（interval 2.5s 不入测窗）
  });

  it('FloatingNav 初始不可见臂（scrollY=0 → AnimatePresence 空态）', () => {
    const { container } = render(withProviders(<FloatingNav />));
    expect(container.querySelector('.fixed.right-6')).toBeNull();
  });

  it('FloatingNav scroll 可见性翻转 + 点位 scrollIntoView 导航链', async () => {
    const user = userEvent.setup();
    // scroll 监听读 window.scrollY——jsdom getter 受控改写
    Object.defineProperty(window, 'scrollY', { value: 200, configurable: true });
    const { container } = render(withProviders(<FloatingNav />));

    window.dispatchEvent(new Event('scroll'));
    const nav = await waitFor(() => {
      const el = container.querySelector('.fixed.right-6');
      expect(el).toBeTruthy();
      return el as HTMLElement;
    });

    // 四点位（hero/courses/path/interactions）+ 点击走 scrollIntoView 链
    const heroTarget = document.createElement('div');
    heroTarget.id = 'hero';
    document.body.appendChild(heroTarget);
    const spy = vi.spyOn(Element.prototype, 'scrollIntoView');

    const dots = nav.querySelectorAll('.cursor-pointer');
    expect(dots.length).toBe(4);
    await user.click(dots[0]);
    expect(spy).toHaveBeenCalledWith({ behavior: 'smooth' });

    heroTarget.remove();
  });

  it('LearningPath 时间线渲染 + 非锁节点展开/锁定节点守卫双臂', async () => {
    const user = userEvent.setup();
    const { container } = render(withProviders(<LearningPath />));
    expect(container).toBeTruthy();

    // 三种状态标签全采（zh 默认语言臂）
    expect(screen.getAllByText('已完成').length).toBeGreaterThan(0);
    expect(screen.getAllByText('进行中').length).toBeGreaterThan(0);
    expect(screen.getAllByText('未解锁').length).toBeGreaterThan(0);

    // 非锁节点卡点击 → 展开臂（详情面板出现）
    const cards = container.querySelectorAll('.cursor-pointer.group');
    const unlockedCard = Array.from(cards).find(
      (c) => !c.className.includes('opacity-50'),
    ) as HTMLElement;
    expect(unlockedCard).toBeTruthy();
    await user.click(unlockedCard);

    // 锁定节点卡点击 → 守卫短路臂（opacity-50 卡不展开——DOM 结构稳定对照）
    const lockedCard = Array.from(cards).find((c) =>
      c.className.includes('opacity-50'),
    ) as HTMLElement;
    expect(lockedCard).toBeTruthy();
    const htmlBefore = lockedCard.outerHTML;
    await user.click(lockedCard);
    expect(lockedCard.outerHTML).toBe(htmlBefore);
  });

  it('Modules Radix Tabs 切换臂（@radix-ui/react-tabs 正本直采）', async () => {
    const user = userEvent.setup();
    render(<Modules />);
    // 首模块默认激活（trigger data-state=active——Radix Root 受控）
    const tabs = screen.getAllByRole('tab');
    expect(tabs.length).toBeGreaterThan(1);
    expect(tabs[0].getAttribute('data-state')).toBe('active');

    // 切换到第二模块「导航设计」→ 激活态迁移臂
    await user.click(tabs[1]);
    await waitFor(() => {
      expect(tabs[1].getAttribute('data-state')).toBe('active');
      expect(tabs[0].getAttribute('data-state')).toBe('inactive');
    });
  });
});
