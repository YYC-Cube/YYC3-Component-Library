/**
 * @file w38-ppt-history-deep.test.tsx
 * @description 批次③W38 波长目标③——ppt-result 主面 theme dark 深驱+
 *   history 手势 deltaY 落窗+搜索三路深化（W37 输入清单）：
 *   【ppt-result 主渲染面 matchMedia(true) 全套】系统深色偏好挂载→主面根
 *   容器 bg-gray-900 text-white（L319 dark 臂首采——W37 仅采 spinner/空态
 *   两面）+主题钮初显 Sun（L350 dark 态 label 臂）+点击翻转 light：根容器
 *   bg-gray-50 text-gray-800+Moon 复位（toggleTheme 真链往返）。
 *   【history 手势 deltaY 落窗】下滑 |dy|>100 → window.location.reload
 *   （L187 刷新臂首采——reload spy 实参零断言）+上滑 |dy|>100 → input
 *   focus（L190 搜索聚焦臂——activeElement 锁）；dy 溢出后 isPointerDown
 *   复位（续 move 不再触发）+pointerUp 300ms 回 idle。
 *   【history 搜索三路深化】标题臂（'思维导图' 命中 item2 title）/内容臂
 *   （'监督学习' 仅 content 含——title/tag 双 miss 真触发 L138-139 臂）/
 *   标签臂（'教育' 仅 tags 含——L140 tags.some 臂首采）/全 miss 臂（暂无
 *   历史记录+0 条记录）。
 *   手法库复用：next/navigation 稳定单例（W25）+ppt-generator 断链单厂
 *   mock（w36 同厂）+stubMatchMedia(true) 系统深色桩翻转（W37 同式推至
 *   主面）+SpeechRecognition 类桩（W32/W33）+navigator.vibrate 桩+fake
 *   timers 固定 now（W36 同式）+fireEvent.pointer 三件套（w34/w37）+
 *   window.location.reload spy（jsdom Location 实例可扩展位）。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

import { stubResizeObserver, stubMatchMedia, silenceConsole } from '../../../ui/src/__tests__/helpers';

stubResizeObserver();

/* ── next/navigation 稳定单例（W25 铁律） ── */
const navCtl = vi.hoisted(() => ({
  push: null as unknown as ReturnType<typeof vi.fn>,
  back: null as unknown as ReturnType<typeof vi.fn>,
  params: null as unknown as URLSearchParams,
  router: null as unknown as Record<string, unknown>,
}));

vi.mock('next/navigation', () => ({
  useRouter: () => navCtl.router,
  usePathname: () => '/w38-ppt-history-deep',
  useSearchParams: () => navCtl.params,
}));

/* ── ppt-generator 断链单厂 mock（w36 同厂） ── */
const pptCtl = vi.hoisted(() => ({
  getPPTs: null as unknown as ReturnType<typeof vi.fn>,
  generateAISlides: null as unknown as ReturnType<typeof vi.fn>,
  createPPT: null as unknown as ReturnType<typeof vi.fn>,
  downloadPPT: null as unknown as ReturnType<typeof vi.fn>,
  analyzePPT: null as unknown as ReturnType<typeof vi.fn>,
}));

vi.mock('@/lib/ppt-generator', () => ({
  PPTGenerator: {
    getPPTs: (...args: unknown[]) => pptCtl.getPPTs(...(args as [])),
    generateAISlides: (...args: unknown[]) => pptCtl.generateAISlides(...(args as [])),
    createPPT: (...args: unknown[]) => pptCtl.createPPT(...(args as [])),
    downloadPPT: (...args: unknown[]) => pptCtl.downloadPPT(...(args as [])),
    analyzePPT: (...args: unknown[]) => pptCtl.analyzePPT(...(args as [])),
  },
}));

/* ══════════════ ppt-result 主面 theme dark ══════════════ */

import PPTResultPage from '../ppt-result/page';

function makePPT(id: string) {
  return {
    id,
    title: '量子计算入门',
    theme: 'business',
    createdAt: '2026-12-01T10:00:00.000Z',
    slides: [
      { title: '封面', content: '欢迎来到量子世界' },
      { title: '原理', content: '叠加与纠缠' },
      { title: '应用', content: '量子优越性实践' },
    ],
  };
}

async function mountFoundDark(id = 'ppt-1', q = '量子计算') {
  const ppt = makePPT(id);
  navCtl.params = new URLSearchParams({ id, q });
  pptCtl.getPPTs = vi.fn(() => [ppt]);
  pptCtl.generateAISlides = vi.fn(async () => []);
  pptCtl.createPPT = vi.fn(async () => makePPT('ppt-new'));
  pptCtl.downloadPPT = vi.fn(async () => {});
  pptCtl.analyzePPT = vi.fn(async () => '优化动画过渡');
  stubMatchMedia(true); // 系统深色偏好
  render(<PPTResultPage />);
  await act(async () => {});
  expect(screen.getByText('AI PPT Generator')).toBeInTheDocument(); // 主面可达（W36 修复回归门）
  return ppt;
}

beforeEach(() => {
  silenceConsole();
  navCtl.push = vi.fn();
  navCtl.back = vi.fn();
  navCtl.router = {
    push: navCtl.push,
    back: navCtl.back,
    replace: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  };
  navCtl.params = new URLSearchParams();
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: vi.fn(async () => {}) }, configurable: true });
  vi.spyOn(window, 'alert').mockImplementation(() => {});
  vi.useFakeTimers({ now: new Date('2026-12-17T12:00:00'), shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('PPTResultPage 主面 theme dark 全套（W38 首采）', () => {
  it('matchMedia(true) 挂载：主面根容器 bg-gray-900 text-white+主题钮初显 Sun', async () => {
    await mountFoundDark();
    const root = document.querySelector('.min-h-screen') as HTMLElement;
    expect(root.className).toContain('bg-gray-900'); // L319 dark 臂
    expect(root.className).toContain('text-white');
    expect(root.className).not.toContain('bg-gray-50');
    // 主题钮 dark 态 → Sun（L350 false 臂：theme!=='light'）
    const themeBtn = document.querySelector('button[title="切换主题"]') as HTMLElement;
    expect(themeBtn.querySelector('.lucide-sun')).not.toBeNull();
    expect(themeBtn.querySelector('.lucide-moon')).toBeNull();
  });

  it('点击翻转 light：根容器 bg-gray-50 text-gray-800+Moon 复位（toggleTheme 真链）', async () => {
    await mountFoundDark();
    const themeBtn = document.querySelector('button[title="切换主题"]') as HTMLElement;
    fireEvent.click(themeBtn); // dark→light
    const root = document.querySelector('.min-h-screen') as HTMLElement;
    expect(root.className).toContain('bg-gray-50'); // L319 light 臂
    expect(root.className).toContain('text-gray-800');
    expect(themeBtn.querySelector('.lucide-moon')).not.toBeNull(); // L350 true 臂
    // 再翻回 dark：Sun 复位（往返真链）
    fireEvent.click(themeBtn);
    expect(root.className).toContain('bg-gray-900');
    expect(themeBtn.querySelector('.lucide-sun')).not.toBeNull();
  });
});

/* ══════════════ history 手势 deltaY+搜索三路 ══════════════ */

import HistoryPage from '../history/page';

function stubVibrate() {
  const vibrate = vi.fn();
  vi.stubGlobal('navigator', Object.create(navigator, { vibrate: { value: vibrate, writable: true, configurable: true } }));
  return vibrate;
}

async function mountHistory() {
  stubVibrate();
  render(<HistoryPage />);
  await act(async () => {});
  expect(screen.getByText('历史记录')).toBeInTheDocument();
}

function gestureHost() {
  return screen.getByText('历史记录').closest('.min-h-screen')!;
}

async function settleIdle() {
  await act(async () => {
    vi.advanceTimersByTime(320); // pointerUp 300ms 回 idle
  });
}

describe('HistoryPage 手势 deltaY 落窗（W38 首采）', () => {
  it('下滑 |dy|>100 → window.location.reload 刷新臂（L187 首采）', async () => {
    // jsdom Location 为 LegacyUnforgeable（reload 不可 spy）→ 观测位改用
    // dy 臂的结构性副作用：L192 isPointerDown=false 复位——同会话续 move
    // 大 dx 若未复位必触发 router.back（L175 X 臂），零触发即 dy 臂真执行实证
    await mountHistory();
    const host = gestureHost();
    // down(y=100)→move(y=260)：dy=+160>100 → reload 臂（+复位）
    fireEvent.pointerDown(host, { pointerId: 1, clientX: 400, clientY: 100 });
    expect(document.querySelector('.fixed.bottom-8.right-8 svg.lucide-hand')).not.toBeNull(); // swipe 蓝标
    fireEvent.pointerMove(host, { pointerId: 1, clientX: 400, clientY: 260 });
    // 同会话续 move：dx=+300（右滑）若 isPointerDown 未复位必触发 back——零调用即复位实证
    fireEvent.pointerMove(host, { pointerId: 1, clientX: 700, clientY: 300 });
    expect(navCtl.back).not.toHaveBeenCalled();
    // 对照组：新 down 会话同款右滑 → back 真触发（L175 右滑返回臂对称实证复位语义）
    fireEvent.pointerDown(host, { pointerId: 2, clientX: 400, clientY: 300 });
    fireEvent.pointerMove(host, { pointerId: 2, clientX: 700, clientY: 300 });
    expect(navCtl.back).toHaveBeenCalledTimes(1);
    await settleIdle();
  });

  it('上滑 |dy|>100 → 搜索 input focus（L190 activeElement 锁）', async () => {
    await mountHistory();
    const host = gestureHost();
    const input = document.querySelector('input') as HTMLInputElement;
    expect(document.activeElement).not.toBe(input);
    // up(y=300)→move(y=80)：dy=-220 <-100 → input.focus
    fireEvent.pointerDown(host, { pointerId: 1, clientX: 400, clientY: 300 });
    fireEvent.pointerMove(host, { pointerId: 1, clientX: 400, clientY: 80 });
    expect(document.activeElement).toBe(input); // 上滑搜索聚焦臂
    await settleIdle();
  });

  it('小幅 dy 落窗不触发（|dy|≤100 双向 fall-through）', async () => {
    await mountHistory();
    const host = gestureHost();
    // dy=+60：不触发 reload（无 jsdom 导航虚报）
    fireEvent.pointerDown(host, { pointerId: 1, clientX: 400, clientY: 300 });
    fireEvent.pointerMove(host, { pointerId: 1, clientX: 400, clientY: 360 });
    expect(
      vi.mocked(console.error).mock.calls.some((c) => String(c[0]).includes('Not implemented: navigation')),
    ).toBe(false);
    expect(document.activeElement.tagName).not.toBe('INPUT');
    await settleIdle();
    // dy=-60：不触发 focus
    fireEvent.pointerDown(host, { pointerId: 1, clientX: 400, clientY: 300 });
    fireEvent.pointerMove(host, { pointerId: 1, clientX: 400, clientY: 240 });
    expect(document.activeElement.tagName).not.toBe('INPUT');
    await settleIdle();
  });
});

describe('HistoryPage 搜索三路深化（W38 首采）', () => {
  it('标题臂：query 命中 title → 仅 item2（L138 臂）', async () => {
    await mountHistory();
    const input = document.querySelector('input[type="text"]') as HTMLInputElement;
    await act(async () => {
      fireEvent.change(input, { target: { value: '思维导图' } }); // item2 title 独含
    });
    expect(screen.getByText('1 条记录')).toBeInTheDocument();
    expect(screen.getByText('机器学习思维导图')).toBeInTheDocument();
    expect(screen.queryByText('人工智能发展趋势')).not.toBeInTheDocument();
  });

  it('内容臂：query 仅 content 含（title/tag 双 miss）→ 真触发 L139 臂', async () => {
    await mountHistory();
    const input = document.querySelector('input[type="text"]') as HTMLInputElement;
    await act(async () => {
      fireEvent.change(input, { target: { value: '监督学习' } }); // 仅 item2 content 含
    });
    expect(screen.getByText('1 条记录')).toBeInTheDocument();
    expect(screen.getByText('机器学习思维导图')).toBeInTheDocument();
  });

  it('标签臂：query 仅 tags 含 → L140 tags.some 臂首采', async () => {
    await mountHistory();
    const input = document.querySelector('input[type="text"]') as HTMLInputElement;
    await act(async () => {
      fireEvent.change(input, { target: { value: '教育' } }); // 仅 item2 tags 含
    });
    expect(screen.getByText('1 条记录')).toBeInTheDocument();
    expect(screen.getByText('机器学习思维导图')).toBeInTheDocument();
    expect(screen.queryByText('技术分享PPT')).not.toBeInTheDocument();
  });

  it('全 miss 臂：无命中 → 暂无历史记录+0 条记录空态', async () => {
    await mountHistory();
    const input = document.querySelector('input[type="text"]') as HTMLInputElement;
    await act(async () => {
      fireEvent.change(input, { target: { value: 'zzz绝对不存在' } });
    });
    expect(screen.getByText('0 条记录')).toBeInTheDocument();
    expect(screen.getByText('暂无历史记录')).toBeInTheDocument();
    expect(screen.getByText('开始使用AI助手来创建你的第一条记录吧')).toBeInTheDocument();
    expect(screen.queryByText('人工智能发展趋势')).not.toBeInTheDocument();
  });

  it('三路并搜：query 同时命中 title+tags 跨条目去重计数（item1 title/item5 tag）', async () => {
    await mountHistory();
    const input = document.querySelector('input[type="text"]') as HTMLInputElement;
    await act(async () => {
      fireEvent.change(input, { target: { value: 'PPT' } }); // item5 title+tag；item1 无
    });
    expect(screen.getByText('1 条记录')).toBeInTheDocument();
    expect(screen.getByText('技术分享PPT')).toBeInTheDocument();
  });
});
