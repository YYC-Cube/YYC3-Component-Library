/**
 * @file w35-poster-c.test.tsx
 * @description 批次③W35 波长臂三——poster-result 残 6.7S 真值驱动清（W34 后
 *   定向实测残线 L114-117/L296/L410）：
 *   ①share 无 API 回退臂（else 分支 L114-118——W34 已采 catch 回退（share
 *   reject→clipboard）与原生成功臂，本臂= navigator.share 缺席→clipboard
 *   回退+「链接已分享!」+2s 自复位（L117 setTimeout）——W34 未采）。
 *   ②settings 齿轮精确锚定（L296——W34 按图标定位实未命中（覆盖实证 L296
 *   未采），本批按「主题选择」卡片容器精确定位补采）。
 *   【真发现登记】showSettings 只写不读死状态：L17 声明+L205/L296 双写点，
 *   JSX 零读点（设置面板无对应渲染分支）——toggle 无可观察效果，状态机死态
 *   登记（两 onClick 副作用=纯 state 写）。
 *   【登记维持·不攻坚】L410 页底错误横幅+× 关闭钮死代码（W34 登记：error
 *   置位即 L148 早退换错误屏，主 return 永不可达）；L40/71/88/101 !query/
 *   !poster 早退守卫（渲染门恒真——W34 登记维持）。
 *   手法库复用：next/navigation 稳定单例（W25）+poster-generator 断链单厂
 *   mock（W33 weak-b 同厂）+fake timers advanceTimersByTimeAsync+fireEvent
 *   直击保 clipboard 桩（W33/W34）。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import React from 'react'

import { stubResizeObserver, silenceConsole } from '../../../ui/src/__tests__/helpers'

stubResizeObserver()

/* ── next/navigation 稳定桩（W25 单例铁律） ── */
const navCtl = vi.hoisted(() => ({
  push: null as unknown as ReturnType<typeof vi.fn>,
  back: null as unknown as ReturnType<typeof vi.fn>,
  params: null as unknown as URLSearchParams,
  router: null as unknown as Record<string, unknown>,
}));

vi.mock('next/navigation', () => ({
  useRouter: () => navCtl.router,
  usePathname: () => '/w35-poster-c',
  useSearchParams: () => navCtl.params,
}));

/* ── poster-generator 断链单厂 mock（W33 weak-b 同厂） ── */
const posterCtl = vi.hoisted(() => {
  return {
    generateFromQuery: null as unknown as ReturnType<typeof vi.fn>,
    downloadPoster: null as unknown as ReturnType<typeof vi.fn>,
    convertToImage: null as unknown as ReturnType<typeof vi.fn>,
  };
});

vi.mock('@/lib/poster-generator', () => ({
  PosterGenerator: {
    generateFromQuery: (...args: unknown[]) => posterCtl.generateFromQuery(...(args as [])),
    downloadPoster: (...args: unknown[]) => posterCtl.downloadPoster(...(args as [])),
    convertToImage: (...args: unknown[]) => posterCtl.convertToImage(...(args as [])),
  },
}));

import PosterResultPage from '../poster-result/page';

function makePoster(query: string, theme: string) {
  return {
    svgContent: `<svg data-theme="${theme}"><text>${query}</text></svg>`,
    dataUrl: `data:image/svg+xml;utf8,POSTER-${theme}`,
    config: { title: query, theme, size: { width: 800, height: 1200 } },
    timestamp: 1765500000000,
  };
}

async function mountGenerated() {
  posterCtl.generateFromQuery = vi.fn((query: string, theme: string) => makePoster(query, theme));
  posterCtl.downloadPoster = vi.fn();
  posterCtl.convertToImage = vi.fn(async () => 'data:image/png;base64,iVBORw0KGgo=');
  render(<PosterResultPage />);
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1600);
  });
  expect(screen.getByText('海报预览')).toBeInTheDocument();
}

function installClipboard(writeText: ReturnType<typeof vi.fn>) {
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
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
  navCtl.params = new URLSearchParams({ query: '量子计算', theme: 'modern' });
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('PosterResultPage 残点清（W35）', () => {
  it('share 无 API 回退臂：navigator.share 缺席→clipboard 写 URL+「链接已分享!」+2s 自复位（L114-118）', async () => {
    const writeText = vi.fn(async () => {});
    installClipboard(writeText);
    // share API 缺席面（jsdom 默认无 share——显式置 undefined 防他测桩泄漏）
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    await mountGenerated();
    fireEvent.click(document.querySelector('header button[title="分享海报"]')!);
    await act(async () => {});
    expect(writeText).toHaveBeenCalledWith(window.location.href);
    expect(screen.getByText('链接已分享!')).toBeInTheDocument();
    // 2s 自复位（L117——W34 未采的残线）
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2100);
    });
    expect(screen.queryByText('链接已分享!')).not.toBeInTheDocument();
  });

  it('settings 齿轮精确锚定（L296）+Palette 双 toggle 点复锁——showSettings 只写不读死状态登记', async () => {
    await mountGenerated();
    // 精确锚定：sidebar「主题选择」卡片头部的齿轮钮（页内 lucide-settings
    // 共两枚——另一枚在快速操作「生成思维导图」行，本选择器限定主题卡片内）
    const themeCard = screen.getByText('主题选择').closest('div.bg-white')!;
    const gearBtn = themeCard.querySelector('button')!;
    expect(gearBtn.querySelector('svg.lucide-settings')).not.toBeNull();
    expect(() => fireEvent.click(gearBtn)).not.toThrow();
    // showSettings 只写不读（真发现登记）：toggle 无渲染分支可观察——断言
    // 页面结构恒稳（主题列表/海报预览不受 toggle 影响）
    expect(screen.getByText('主题选择')).toBeInTheDocument();
    expect(screen.getByText('海报预览')).toBeInTheDocument();
    // header Palette toggle 点（L205——W34 已采，双点复锁对偶）
    fireEvent.click(document.querySelector('header button[title="主题设置"]')!);
    expect(screen.getByText('海报预览')).toBeInTheDocument();
  });
});
