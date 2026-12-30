/**
 * @file w39-ppt-spinner-dark.test.tsx
 * @description 批次③W39 波长目标③——ppt-result 92.59B 持平项甄别后新臂
 *   补采（W38 输入清单「theme 臂并入既有分支计」的落实）：W38 主面 dark
 *   全套已采 L319/L350；本批甄别出 spinner 面 dark 臂未采（L257 cond
 *   arm#0——W37 spinner 面仅 light 态）→ 生成链挂起期 matchMedia(true)
 *   深驱；+生成链 newPPT.id 缺席臂（L131——无 id 不 push 不刷新 shareLink）
 *   +空态面生成钮空输入 no-op 臂（L294 false）+空态面 q 挂载重生成钮臂
 *   （L303 true——生成失败 catch→finally 出空态而 q 仍在）。持平项登记：
 *   history 95.94B 残臂全死（L153 ref 恒置/L249·L265 switch default 类型
 *   四联全覆盖后不可达）——维持不采；ppt L103·L161·L224 死臂登记（q 兜底
 *   被 loadPPT 前置守卫短路/!ppt 早退守卫按钮仅主面渲染）。
 *   手法库复用：next/navigation 稳定单例（W25）+ppt-generator 断链单厂
 *   mock（w36 同厂）+stubMatchMedia(true)（W37/W38 同式）+never-resolve
 *   promise 挂起态（生成链 spinner 停留）+fake timers 固定 now（W36 同式）。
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
  usePathname: () => '/w39-ppt-spinner-dark',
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

import PPTResultPage from '../ppt-result/page';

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
  pptCtl.getPPTs = vi.fn(() => []);
  pptCtl.generateAISlides = vi.fn(async () => []);
  pptCtl.createPPT = vi.fn(async () => ({ id: 'ppt-new', title: 'x', theme: 'business', createdAt: '2026-12-01', slides: [] }));
  pptCtl.downloadPPT = vi.fn(async () => {});
  pptCtl.analyzePPT = vi.fn(async () => 'ok');
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('PPTResultPage spinner 面 dark 臂+生成链残臂（W39）', () => {
  it('生成链挂起期 matchMedia(true)：spinner 面 bg-gray-900（L257 dark arm#0 首采）', async () => {
    navCtl.params = new URLSearchParams({ q: '量子计算' });
    let neverResolve: ((v: unknown) => void) | undefined;
    pptCtl.generateAISlides = vi.fn(
      () =>
        new Promise(() => {
          neverResolve = () => {};
        }), // 挂起——spinner 停留
    );
    stubMatchMedia(true); // 系统深色偏好
    render(<PPTResultPage />);
    await act(async () => {});
    expect(screen.getByText('正在智能生成PPT...')).toBeInTheDocument(); // spinner 面
    const root = document.querySelector('.min-h-screen') as HTMLElement;
    expect(root.className).toContain('bg-gray-900'); // L257 dark 臂（W37 仅 light）
    expect(root.className).not.toContain('bg-gray-50');
    expect(neverResolve).toBeDefined(); // 挂起态实证
  });

  it('生成链 newPPT.id 缺席：不 push 不刷 shareLink，主面直出（L131 false 臂）', async () => {
    navCtl.params = new URLSearchParams({ q: '量子计算' });
    pptCtl.getPPTs = vi.fn(() => []);
    pptCtl.generateAISlides = vi.fn(async () => [{ title: '封面', content: 'x' }]);
    pptCtl.createPPT = vi.fn(async () => ({
      // 无 id 字段——L131 if 短路
      title: '无 id 演示',
      theme: 'business',
      createdAt: '2026-12-01',
      slides: [{ title: '封面', content: '内容' }],
    }));
    render(<PPTResultPage />);
    await act(async () => {});
    expect(navCtl.push).not.toHaveBeenCalled(); // id 缺席 → 不 push（L131 false 臂）
    expect(screen.getByText('无 id 演示')).toBeInTheDocument(); // 主面直出
  });

  it('空态面生成钮空输入 no-op（L294 false 臂）', async () => {
    render(<PPTResultPage />);
    await act(async () => {});
    expect(screen.getByText('未找到PPT')).toBeInTheDocument(); // 空态面（无 id 无 q）
    const genBtn = screen.getByText('生成').closest('button')!;
    fireEvent.click(genBtn); // input.value 空 → 不 push
    expect(navCtl.push).not.toHaveBeenCalled();
    expect(screen.queryByText('重新生成')).not.toBeInTheDocument(); // 无 q → 重生成钮缺席
  });

  it('生成失败→空态面带 q：重生成钮显+点击回生成链（L303 true 臂）', async () => {
    navCtl.params = new URLSearchParams({ q: '量子计算' });
    pptCtl.getPPTs = vi.fn(() => []);
    pptCtl.generateAISlides = vi.fn(async () => {
      throw new Error('模型超时');
    });
    render(<PPTResultPage />);
    await act(async () => {});
    expect(screen.getByText('未找到PPT')).toBeInTheDocument(); // catch→finally 出空态
    expect(navCtl.push).not.toHaveBeenCalled();
    // q 仍在 → 重新生成钮显（L303 true 臂——W36/W37 未采）
    const again = screen.getByText('重新生成');
    fireEvent.click(again);
    expect(navCtl.push).toHaveBeenCalledWith(`/ppt-result?q=${encodeURIComponent('量子计算')}`);
  });
});
