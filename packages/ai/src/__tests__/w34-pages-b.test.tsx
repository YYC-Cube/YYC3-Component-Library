/**
 * @file w34-pages-b.test.tsx
 * @description 批次③W34 波长臂二 A/B 面——ExperimentsPage B 面（W33 91.6S/67.5B
 *   ——未覆盖分支主体=isDark/isRTL 三元暗臂群）+ enhanced-emotional-system B 面
 *   （W33 85.4S/63.4B）。
 *   ①ExperimentsPage：darkCtl/langCtl 受控双桩（W33 zero-b 固定面改可变面）——
 *   dark 全量渲染（isDark:true 暗臂群——统计卡/标题/搜索框/类目钮/实验卡五级
 *   text/border 三元暗侧）+dark↔light rerender 双向翻转+RTL 全量渲染
 *   （flex-row-reverse/rotate-180 臂）+实验区搜索框 onChange（L1595 W33 未触
 *   ——命中过滤+无结果空态）+all-grid like/bookmark 点击（L1698/1709 W33 未触
 *   ——featured 区外首采）+bookmark 双向 toggle-off（L925 delete 分支 W33 未采）。
 *   死臂登记（维持）：getStatusColor/getDifficultyColor/getComplexityColor/
 *   getCompanyColor 四 switch default 臂（数据联合恒有名值恒不落 default——
 *   L941/951/962/977）+complexity 'low'（20 重建卡数据无 low 档——L958 数据级
 *   死臂）；重组件 dark 三元对侧由 dark 渲染批量采。
 *   ②enhanced-emotional-system：suspended AudioContext→resume 臂（L46-47）+
 *   createOscillator 中途 throw→catch「Sound generation failed」（L88-89）+
 *   detectedEmotion===emotion skip 臂（L357 true 侧）。
 *   死臂登记（W35 翻转）：detectFromTime 全函数/playEnterSound——W35 已按
 *   DropIndicator 死代码先例源清删除（模块内零调用方实证，源内留删除登记
 *   注记）/quick_click+multiple_clicks 臂（组件仅派 hover/click 且 duration=
 *   Date.now() 恒>3000）/persona humor+encourage（setPersona 零调用恒 warm）/
 *   configs/themes/texts/animations 四 default 兜底（枚举恒全采）/L274+L354
 *   ref 守卫（mount effect 先于一切 feedback 路径）。
 *   手法库复用：AudioContext 可构造全链 instrument（W32/W33）、framer-motion
 *   exit jsdom 残留正向断言（W33）、受控 Provider 双桩（W33）。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { stubResizeObserver, stubIntersectionObserver, silenceConsole } from '../../../ui/src/__tests__/helpers';

stubResizeObserver();
stubIntersectionObserver();
const user = () => userEvent.setup({ delay: 0 });

/* ── dark/RTL 可变受控桩（W33 zero-b 固定 false 面 → 本批可翻转面） ── */
const darkCtl = vi.hoisted(() => ({ isDark: false }));
const langCtl = vi.hoisted(() => ({ isRTL: false }));

vi.mock('../DarkModeProvider', () => ({
  useDarkMode: () => ({ isDark: darkCtl.isDark, toggleDarkMode: vi.fn() }),
}));
vi.mock('../LanguageProvider', () => ({
  useLanguage: () => ({ t: (k: string) => k, language: 'en', setLanguage: vi.fn(), isRTL: langCtl.isRTL }),
}));

import { ExperimentsPage } from '../ExperimentsPage';
import EnhancedEmotionalSystem from '../enhanced-emotional-system';

/* ── AudioContext 全链 instrument（W32/W33 手法——可编程故障注入升级） ── */
function installAudioContext(opts?: { state?: string; failOscillatorFrom?: number }) {
  const created: unknown[] = [];
  let oscCount = 0;
  class MockAudioContext {
    state = opts?.state ?? 'running';
    currentTime = 0;
    destination = {};
    resume = vi.fn(async () => {});
    createOscillator() {
      oscCount++;
      if (opts?.failOscillatorFrom && oscCount >= opts.failOscillatorFrom) {
        throw new Error('oscillator factory blew');
      }
      const osc = {
        frequency: { setValueAtTime: vi.fn() },
        type: '',
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      };
      const gainN = {
        connect: vi.fn(),
        gain: {
          setValueAtTime: vi.fn(),
          linearRampToValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
      };
      created.push({ osc, gainN });
      // createGain 由最近一次 osc 配对（W33 同式）
      (osc as unknown as Record<string, unknown>).__gain = gainN;
      return osc;
    }
    createGain() {
      const last = created[created.length - 1] as { gainN?: unknown } | undefined;
      return (last?.gainN ?? {}) as never;
    }
  }
  vi.stubGlobal('AudioContext', MockAudioContext as unknown as typeof AudioContext);
  return created;
}

beforeEach(() => {
  silenceConsole();
  darkCtl.isDark = false;
  langCtl.isRTL = false;
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  cleanup();
});

/* ════════════════════════════════════════════════════════════════════════
 * ① ExperimentsPage B 面
 * ════════════════════════════════════════════════════════════════════════ */
describe('ExperimentsPage B 面（dark/RTL/搜索/点赞收藏 toggle）', () => {
  it('dark 模式全量渲染：暗臂群（统计卡 border/标题 text/搜索框/实验卡三级三元暗侧）', () => {
    darkCtl.isDark = true;
    render(<ExperimentsPage />);
    // 关键内容 sanity（暗渲染不炸）
    expect(screen.getByText('AI Experiments Lab')).toBeInTheDocument();
    expect(screen.getByText('Netflix Streaming Platform')).toBeInTheDocument();
    expect(screen.getAllByText('Neural Music Composer').length).toBe(2);
    // 暗侧类名实证：统计卡 border-blue-400/20（light 为 border-blue-200/50）
    expect(document.querySelectorAll('.border-blue-400\\/20').length).toBeGreaterThanOrEqual(3);
    // h1 暗侧 text-slate-100
    const h1 = screen.getByText((_, el) => el?.tagName === 'H1' && /AI Experiments/.test(el.textContent ?? ''));
    expect(h1.className).toContain('text-slate-100');
  });

  it('dark↔light rerender 双向翻转（同挂载双臂）', () => {
    darkCtl.isDark = true;
    const { rerender } = render(<ExperimentsPage />);
    expect(document.querySelectorAll('.border-blue-400\\/20').length).toBeGreaterThanOrEqual(3);
    darkCtl.isDark = false;
    rerender(<ExperimentsPage />);
    // light 侧
    expect(document.querySelectorAll('.border-blue-200\\/50').length).toBeGreaterThanOrEqual(3);
    expect(document.querySelectorAll('.border-blue-400\\/20').length).toBe(0);
  });

  it('RTL 全量渲染：badge flex-row-reverse+CTA row-reverse+ArrowRight rotate-180', () => {
    langCtl.isRTL = true;
    render(<ExperimentsPage />);
    expect(screen.getByText('AI Experiments Lab')).toBeInTheDocument();
    // hero badge flex-row-reverse
    expect(document.querySelector('.inline-flex.flex-row-reverse')).toBeInTheDocument();
    // CTA 容器 sm:flex-row-reverse（含 row-reverse 类）
    expect(document.querySelector('.sm\\:flex-row-reverse')).toBeInTheDocument();
    // ArrowRight rotate-180
    expect(document.querySelector('svg.lucide-arrow-right.rotate-180')).toBeInTheDocument();
  });

  it('实验区搜索框：命中过滤+无结果空态（L1595 onChange 臂——featured 区不参与过滤）', async () => {
    render(<ExperimentsPage />);
    const search = screen.getByPlaceholderText('Search experiments...');
    // all-grid 容器作用域（featured 区独立数组不受 search 过滤——行为登记）
    const grid = document.querySelectorAll('.grid.grid-cols-1.md\\:grid-cols-2.lg\\:grid-cols-3')[2] as HTMLElement;
    // 命中（title 路径）
    fireEvent.change(search, { target: { value: 'Voice Synthesis' } });
    expect(grid.querySelector('h3')?.textContent).toBe('Voice Synthesis Studio');
    expect(grid.textContent).not.toContain('Intelligent Code Assistant');
    // tags 命中（TTS）
    fireEvent.change(search, { target: { value: 'TTS' } });
    expect(grid.textContent).toContain('Voice Synthesis Studio');
    // 无结果空态
    fireEvent.change(search, { target: { value: 'zzz-no-match' } });
    expect(screen.getByText('No experiments found matching your criteria.')).toBeInTheDocument();
    expect(grid.querySelectorAll('h3').length).toBe(0);
    fireEvent.change(search, { target: { value: '' } });
    expect(grid.textContent).toContain('Voice Synthesis Studio');
  });

  it('all-grid like/bookmark 点击+双向 toggle-off（L1698/1709/926 delete 臂）', async () => {
    render(<ExperimentsPage />);
    // Voice Synthesis Studio 仅 all-grid 单现（非 featured）
    const card = screen.getByText('Voice Synthesis Studio').closest('.glass-heavy')!;
    const heart = card.querySelector('svg.lucide-heart') as SVGElement;
    const bookmark = card.querySelector('svg.lucide-bookmark') as SVGElement;
    expect(heart.getAttribute('class')).not.toContain('fill-current');
    // like on→off 双向
    fireEvent.click(heart);
    expect((card.querySelector('svg.lucide-heart') as SVGElement).getAttribute('class')).toContain('fill-current');
    fireEvent.click(card.querySelector('svg.lucide-heart') as SVGElement);
    expect((card.querySelector('svg.lucide-heart') as SVGElement).getAttribute('class')).not.toContain('fill-current');
    // bookmark on→off 双向（delete 分支 L925-926）
    fireEvent.click(bookmark);
    expect((card.querySelector('svg.lucide-bookmark') as SVGElement).getAttribute('class')).toContain('fill-current');
    fireEvent.click(card.querySelector('svg.lucide-bookmark') as SVGElement);
    expect((card.querySelector('svg.lucide-bookmark') as SVGElement).getAttribute('class')).not.toContain('fill-current');
  });
});

/* ════════════════════════════════════════════════════════════════════════
 * ② enhanced-emotional-system B 面
 * ════════════════════════════════════════════════════════════════════════ */
describe('enhanced-emotional-system B 面', () => {
  const CALM_TEXT = '感受到您内心的平静，让我们一起专注学习 🌙';
  const FOCUSED_TEXT = '您的专注力让我印象深刻，继续保持 🎯';

  it('suspended AudioContext→resume 臂（L46-47 暗分支真采）', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const created = installAudioContext({ state: 'suspended' });
    render(<EnhancedEmotionalSystem currentEmotion="calm" />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1400);
    });
    // initialize：state suspended → resume() 调用+isInitialized true（init 成功 log）
    expect(logSpy).toHaveBeenCalledWith('[v0] Advanced emotional sound system initialized');
    expect(created.length).toBeGreaterThanOrEqual(1);
    vi.useRealTimers();
  });

  it('createOscillator 中途 throw→catch「Sound generation failed」臂（L88-89）', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    // init 建上下文不建 osc；welcome calm(1)+happy(2)——情感切换第 3 次创建抛
    installAudioContext({ failOscillatorFrom: 3 });
    const { rerender } = render(<EnhancedEmotionalSystem currentEmotion="calm" />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1400);
    });
    rerender(<EnhancedEmotionalSystem currentEmotion="focused" />);
    await act(async () => {});
    expect(await screen.findByText(FOCUSED_TEXT)).toBeInTheDocument();
    expect(logSpy).toHaveBeenCalledWith('[v0] Sound generation failed:', expect.any(Error));
    // 面板照常渲染（catch 不打断反馈链）
    vi.useRealTimers();
  });

  it('detectedEmotion===emotion skip 臂（L357 true 侧——hover 后 prop 同步再 hover）', async () => {
    installAudioContext();
    const { rerender } = render(<EnhancedEmotionalSystem currentEmotion="calm" />);
    await act(async () => {});
    const trigger = document.querySelector('.fixed.inset-0.pointer-events-none')!;
    // hover → focused ≠ calm → feedback 生效
    fireEvent.mouseMove(trigger);
    expect(await screen.findByText(FOCUSED_TEXT)).toBeInTheDocument();
    // prop 同步 emotion → focused；再 hover → detected focused === emotion focused → skip
    rerender(<EnhancedEmotionalSystem currentEmotion="focused" />);
    await act(async () => {});
    const before = document.querySelectorAll('.rounded-2xl').length;
    fireEvent.mouseMove(trigger);
    await act(async () => {});
    // skip：无新反馈面板入场（计数不变）且 CALM 文案不出现
    expect(screen.queryByText(CALM_TEXT)).not.toBeInTheDocument();
    expect(document.querySelectorAll('.rounded-2xl').length).toBe(before);
  });
});
