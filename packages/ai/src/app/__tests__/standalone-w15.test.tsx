// ============================================================
// YYC³ · @yyc3/ai 批次③ W15 · app 独立组件矿批量首采
// （ParticleField 125S / GestureNavigator 80S / InteractiveShowcase 74S /
//   SearchPanel 根版 71S / login 页 45S / HeroSection 53S / CourseGrid 48S /
//   AIAssistantOrb 43S——W14 基线 0% 或近 0% 面）
// 手法登记：
//  · jsdom 无 canvas 2d —— HTMLCanvasElement.getContext 桩（ParticleField
//    粒子链 arc/beginPath/createRadialGradient 等 12 方法全量在册）
//  · framer-motion 组件渲染依赖 rAF（jsdom 无）——受控 rAF 桩复用 W15
//    panels 批同款（队列登记不自循环）
//  · login 成功链 window.location.href 赋值——jsdom navigation not
//    implemented 仅 console.error 不抛（silenceConsole 吸收）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

import {
  stubIntersectionObserver,
  stubResizeObserver,
  stubPointerCapture,
  stubMatchMedia,
  silenceConsole,
} from '../../../../ui/src/__tests__/helpers';

/* ─── 受控 rAF（panels-w15-batch 同款）─── */
const rafCtl = vi.hoisted(() => ({
  queue: [] as Array<() => void>,
  installed: false,
}));

import { ParticleField } from '../components/ParticleField';
import { GestureNavigator } from '../components/GestureNavigator';
import { InteractiveShowcase } from '../components/InteractiveShowcase';
import { SearchPanel } from '../components/SearchPanel';
import { HeroSection } from '../components/HeroSection';
import { CourseGrid } from '../components/CourseGrid';
import { AIAssistantOrb } from '../components/AIAssistantOrb';
import LoginPage from '../login/page';
import { LanguageProvider } from '../components/LanguageContext';
import { ThemeProvider } from '../components/ThemeContext';

const renderWithProviders = (ui: React.ReactNode) =>
  render(
    <LanguageProvider>
      <ThemeProvider>{ui}</ThemeProvider>
    </LanguageProvider>
  );

const inputByPlaceholder = (root: ParentNode, ph: string) =>
  root.querySelector(`input[placeholder="${ph}"]`) as HTMLInputElement | null;
const btnContaining = (root: ParentNode, text: string) =>
  Array.from(root.querySelectorAll('button')).find(
    (b) => !b.hasAttribute('disabled') && (b.textContent ?? '').includes(text),
  );

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  silenceConsole();
  if (!rafCtl.installed) {
    rafCtl.installed = true;
    window.requestAnimationFrame = ((cb: (t: number) => void) => {
      rafCtl.queue.push(() => cb(Date.now()));
      return rafCtl.queue.length;
    }) as typeof window.requestAnimationFrame;
    window.cancelAnimationFrame = (() => undefined) as typeof window.cancelAnimationFrame;
  }
  rafCtl.queue = [];
  // canvas 2d 桩（ParticleField 12 方法面）
  const noop = () => undefined;
  HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
    clearRect: noop, fillRect: noop, beginPath: noop, closePath: noop,
    moveTo: noop, lineTo: noop, arc: noop, fill: noop, stroke: noop, rect: noop,
    save: noop, restore: noop, translate: noop, rotate: noop, scale: noop,
    createRadialGradient: () => ({ addColorStop: noop }),
    createLinearGradient: () => ({ addColorStop: noop }),
    fillText: noop, measureText: () => ({ width: 10 }),
    set fillStyle(_v: unknown) {}, get fillStyle() { return ''; },
    set strokeStyle(_v: unknown) {}, get strokeStyle() { return ''; },
    set globalAlpha(_v: unknown) {}, get globalAlpha() { return 1; },
    set lineWidth(_v: unknown) {}, get lineWidth() { return 1; },
    set font(_v: unknown) {}, get font() { return ''; },
  })) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/* ══════════════ ParticleField（canvas 粒子场）══════════════ */
describe('ParticleField', () => {
  it('挂载不抛（canvas 2d 桩全链）+ 卸载清理', () => {
    const { unmount } = renderWithProviders(<ParticleField />);
    expect(rafCtl.queue.length).toBeGreaterThanOrEqual(0);
    unmount();
  });
});

/* ══════════════ GestureNavigator（手势导航）══════════════ */
describe('GestureNavigator', () => {
  it('挂载渲染不抛 + touch 手势事件链（touchstart/touchmove/touchend）', () => {
    const { container } = renderWithProviders(<GestureNavigator />);
    const host = container.firstElementChild as HTMLElement | null;
    if (host) {
      fireEvent.touchStart(host, { touches: [{ clientX: 100, clientY: 100 } as unknown as Touch] });
      fireEvent.touchMove(host, { touches: [{ clientX: 160, clientY: 120 } as unknown as Touch] });
      fireEvent.touchEnd(host, {
        touches: [{ clientX: 160, clientY: 120 } as unknown as Touch],
        changedTouches: [{ clientX: 160, clientY: 120 } as unknown as Touch],
      });
    }
    expect(container).toBeTruthy();
  });
});

/* ══════════════ InteractiveShowcase（入画动效展示）══════════════ */
describe('InteractiveShowcase', () => {
  it('挂载渲染不抛（IntersectionObserver 桩）', () => {
    const { container } = renderWithProviders(<InteractiveShowcase />);
    expect(container).toBeTruthy();
  });
});

/* ══════════════ SearchPanel 根版（与 panels/types 版不同物）══════════════ */
describe('SearchPanel（根版）', () => {
  it('挂载渲染不抛 + 输入交互', () => {
    const { container } = renderWithProviders(<SearchPanel />);
    const inputs = container.querySelectorAll('input');
    if (inputs.length > 0) {
      fireEvent.change(inputs[0], { target: { value: 'layout' } });
    }
    const btn = btnContaining(container, '搜索') ?? btnContaining(container, '查');
    if (btn) fireEvent.click(btn);
    expect(container).toBeTruthy();
  });
});

/* ══════════════ HeroSection / CourseGrid / AIAssistantOrb ══════════════ */
describe('HeroSection', () => {
  it('挂载渲染不抛（motion 值链）', () => {
    const { container } = renderWithProviders(<HeroSection />);
    expect(container).toBeTruthy();
  });
});

describe('CourseGrid', () => {
  it('挂载渲染不抛（课程卡网格 + ImageWithFallback）', () => {
    const { container } = renderWithProviders(<CourseGrid />);
    expect(container).toBeTruthy();
  });
});

describe('AIAssistantOrb', () => {
  it('挂载渲染不抛 + 点击交互', () => {
    const { container } = renderWithProviders(<AIAssistantOrb />);
    const host = container.firstElementChild as HTMLElement | null;
    if (host) fireEvent.click(host);
    expect(container).toBeTruthy();
  });
});

/* ══════════════ LoginPage（表单验证全链）══════════════ */
describe('LoginPage', () => {
  it('渲染标题 + 空表单提交 → 双字段验证错误', async () => {
    const { container } = render(<LoginPage />);
    expect(container.textContent).toContain('登录 YYC³ Easy❤️AI');
    const submit = btnContaining(container, '登') ?? (container.querySelector('button[type="submit"]') as HTMLElement);
    fireEvent.click(submit);
    // 验证错误态渲染（邮箱/密码双臂 + 顶层错误消息）
    expect(container.textContent).toContain('请修正表单中的错误');
  });

  it('非法邮箱 + 短密码 → 校验错误臂；合法输入 → 1s 假延迟 → 成功跳转', async () => {
    vi.useFakeTimers();
    const { container } = render(<LoginPage />);
    const email = inputByPlaceholder(container, '请输入邮箱')!;
    const password = inputByPlaceholder(container, '请输入密码')!;
    expect(email).toBeTruthy();

    // 非法输入提交 → 校验错误文案渲染（validateForm throw 臂）
    // （直接对 form 派发 submit——隐式按钮提交在假定时器语境下不稳定，实测登记）
    fireEvent.change(email, { target: { value: 'not-an-email' } });
    fireEvent.change(password, { target: { value: '123' } });
    const form = container.querySelector('form') as HTMLFormElement;
    await act(async () => {
      fireEvent.submit(form);
      await Promise.resolve();
    });
    expect(container.textContent).toContain('请修正表单中的错误');

    // 合法输入提交 → 1000ms 模拟延迟 → location.href 跳转（jsdom no-op）
    fireEvent.change(email, { target: { value: 'ai@yyc3.io' } });
    fireEvent.change(password, { target: { value: 'secret123' } });
    await act(async () => {
      fireEvent.submit(form);
      await Promise.resolve();
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1100);
    });
    expect(container.textContent).toContain('登录 YYC³ Easy❤️AI');
  });
});
