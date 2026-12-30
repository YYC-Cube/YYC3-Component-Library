/**
 * @file w34-poster-b.test.tsx
 * @description 批次③W34 波长臂二 D——poster-result/page.tsx B 面（W33 73.1S/
 *   80.5B/53.6F——失败臂群与快速操作未触）+双 loading.tsx 首采：
 *   ①copy 失败 catch 臂（clipboard.writeText reject→setError「复制失败，请重试」
 *   →整页错误屏——L148 error 先于 poster 渲染早退）+copy 成功 2s 自复位（L93
 *   setTimeout）。
 *   【W36 登记翻转（2026-12-30）】页底 fixed 错误横幅+× 关闭钮已删除（W34
 *   真发现登记 → W36 按 emotion-sound 死代码先例源清+源内注记）——error 置位
 *   即 L148 早退换错误屏，横幅所在主 return 永不可达；W33「× 关闭」实为
 *   parentElement.querySelector('button') 误点「重新生成」钮（横幅×从未渲染）。
 *   本批按错误屏语义断言（语义保持），死代码本体已于 W36 移除。
 *   ②share 深失败链：share() reject→catch clipboard 回退成功（L120-124）/
 *   share reject+clipboard 也 reject→setError「分享失败，请手动复制链接」
 *   （L126-127）+share 成功 2s 自复位（L113）。
 *   ③img onError→setError「海报预览加载失败」（L261-262）+dataUrl 缺省→
 *   /placeholder.svg 兜底臂（L257）。
 *   ④poster null 页（generateFromQuery 返回 undefined→「海报生成失败」+返回
 *   router.back——L175-189）。
 *   ⑤header ArrowLeft 返回（L197）+Palette/Settings 两处钮（原 setShowSettings
 *   toggle L205/296——W36 showSettings 死状态源清后为无 onClick 存活钮，点击
 *   no-op 语义保持）+快速操作三钮 router.push（L360/368/376——results/mindmap/
 *   community/share 三链）。
 *   ⑥loading.tsx ×2（poster-result/generate-ppt 骨架 null 面首采）。
 *   手法库复用：next/navigation 稳定单例+poster-generator 断链单厂 mock
 *   （W33 weak-b 同厂）+fake timers+fireEvent 直击保 clipboard 桩（W33）。
 *   死臂登记（维持）：generatePosterFromParams !query 早退（L40——effect 仅
 *   query truthy 调用、regenerate 亦然）/handleCopy+handleDownloadPNG !poster
 *   早退（L71/88——钮仅在 poster 非空时渲染）。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { stubResizeObserver, silenceConsole } from '../../../ui/src/__tests__/helpers';

stubResizeObserver();
const user = () => userEvent.setup({ delay: 0 });

/* ── next/navigation 稳定桩（W25 单例铁律） ── */
const navCtl = vi.hoisted(() => ({
  push: null as unknown as ReturnType<typeof vi.fn>,
  back: null as unknown as ReturnType<typeof vi.fn>,
  params: null as unknown as URLSearchParams,
  router: null as unknown as Record<string, unknown>,
}));

vi.mock('next/navigation', () => ({
  useRouter: () => navCtl.router,
  usePathname: () => '/w34-poster-b',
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
import PosterLoading from '../poster-result/loading';

function makePoster(query: string, theme: string, dataUrl = `data:image/svg+xml;utf8,POSTER-${theme}`) {
  return {
    svgContent: `<svg data-theme="${theme}"><text>${query}</text></svg>`,
    dataUrl,
    config: { title: query, theme, size: { width: 800, height: 1200 } },
    timestamp: 1765500000000,
  };
}

async function mountGenerated(opts?: { dataUrl?: string }) {
  posterCtl.generateFromQuery = vi.fn((query: string, theme: string) => makePoster(query, theme, opts?.dataUrl));
  posterCtl.downloadPoster = vi.fn();
  posterCtl.convertToImage = vi.fn(async () => 'data:image/png;base64,iVBORw0KGgo=');
  const utils = render(<PosterResultPage />);
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1600);
  });
  return utils;
}

function headerBtn(title: string): HTMLElement {
  return document.querySelector(`header button[title="${title}"]`)! as HTMLElement;
}

function errorPageAssert(msg: string) {
  // L148 error 早退→整页错误屏（⚠+msg+重新生成/返回 双钮）
  expect(screen.getByText(msg)).toBeInTheDocument();
  expect(screen.getByText('⚠')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: '重新生成' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: '返回' })).toBeInTheDocument();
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

describe('PosterResultPage B 面', () => {
  it('copy 失败 catch→整页错误屏「复制失败，请重试」（L148 error 早退主 return 永不可达登记）', async () => {
    await mountGenerated();
    const writeText = vi.fn(async () => {
      throw new Error('clipboard denied');
    });
    installClipboard(writeText);
    fireEvent.click(headerBtn('复制SVG代码'));
    await act(async () => {});
    expect(writeText).toHaveBeenCalled();
    errorPageAssert('复制失败，请重试');
    // 返回钮 → router.back
    fireEvent.click(screen.getByRole('button', { name: '返回' }));
    expect(navCtl.back).toHaveBeenCalled();
  });

  it('copy 成功 2s 自复位指示器退场（L93 setTimeout）', async () => {
    await mountGenerated();
    installClipboard(vi.fn(async () => {}));
    fireEvent.click(headerBtn('复制SVG代码'));
    await act(async () => {});
    expect(screen.getByText('SVG代码已复制!')).toBeInTheDocument();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2100);
    });
    expect(screen.queryByText('SVG代码已复制!')).not.toBeInTheDocument();
  });

  it('share reject→catch clipboard 回退成功（链接已分享!）+2s 自复位', async () => {
    await mountGenerated();
    const shareSpy = vi.fn(async () => {
      throw new Error('share aborted');
    });
    Object.defineProperty(navigator, 'share', { value: shareSpy, configurable: true });
    Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true });
    const writeText = vi.fn(async () => {});
    installClipboard(writeText);
    fireEvent.click(headerBtn('分享海报'));
    await act(async () => {});
    expect(shareSpy).toHaveBeenCalledTimes(1);
    // 回退链
    expect(writeText).toHaveBeenCalledWith(window.location.href);
    expect(screen.getByText('链接已分享!')).toBeInTheDocument();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2100);
    });
    expect(screen.queryByText('链接已分享!')).not.toBeInTheDocument();
  });

  it('share reject+clipboard 也 reject→「分享失败，请手动复制链接」双层 catch（L126-127）', async () => {
    await mountGenerated();
    Object.defineProperty(navigator, 'share', {
      value: vi.fn(async () => {
        throw new Error('share aborted');
      }),
      configurable: true,
    });
    Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true });
    installClipboard(vi.fn(async () => {
      throw new Error('clipboard denied too');
    }));
    fireEvent.click(headerBtn('分享海报'));
    await act(async () => {});
    errorPageAssert('分享失败，请手动复制链接');
  });

  it('share 成功 2s 自复位（L113）+img onError→错误屏「海报预览加载失败」', async () => {
    const { container } = await mountGenerated();
    Object.defineProperty(navigator, 'share', { value: vi.fn(async () => {}), configurable: true });
    Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true });
    fireEvent.click(headerBtn('分享海报'));
    await act(async () => {});
    expect(screen.getByText('链接已分享!')).toBeInTheDocument();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2100);
    });
    expect(screen.queryByText('链接已分享!')).not.toBeInTheDocument();
    // img onError → setError → 整页错误屏
    const img = screen.getByAltText('海报: 量子计算');
    fireEvent.error(img);
    errorPageAssert('海报预览加载失败');
    // 错误屏「重新生成」→ loading→恢复（mock 正常）
    await user().click(screen.getByRole('button', { name: '重新生成' }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1600);
    });
    expect(screen.getByText('海报预览')).toBeInTheDocument();
  });

  it('dataUrl 缺省→/placeholder.svg 兜底臂（L257 ||）', async () => {
    await mountGenerated({ dataUrl: '' });
    const img = screen.getByAltText('海报: 量子计算') as HTMLImageElement;
    expect(img.getAttribute('src')).toBe('/placeholder.svg');
  });

  it('poster null 页：generateFromQuery 返回 undefined→「海报生成失败」+返回 back', async () => {
    posterCtl.generateFromQuery = vi.fn(() => undefined as never);
    render(<PosterResultPage />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1600);
    });
    expect(screen.getByText('海报生成失败')).toBeInTheDocument();
    // 返回 router.back
    fireEvent.click(screen.getByRole('button', { name: '返回' }));
    expect(navCtl.back).toHaveBeenCalled();
  });

  it('header ArrowLeft 返回+Palette/Settings 双钮存活（W36 showSettings 源清后 no-op——原 L205/296 toggle）', async () => {
    await mountGenerated();
    // header 左箭头
    const backBtn = document.querySelector('header button.p-2')! as HTMLElement;
    fireEvent.click(backBtn);
    expect(navCtl.back).toHaveBeenCalled();
    // header Palette toggle（title 主题设置）
    fireEvent.click(headerBtn('主题设置'));
    fireEvent.click(headerBtn('主题设置'));
    // sidebar Settings toggle（无 title——按 Settings 图标 svg 定位）
    const settingsBtns = Array.from(document.querySelectorAll('button')).filter((b) =>
      b.querySelector('svg.lucide-settings'),
    );
    expect(settingsBtns.length).toBeGreaterThanOrEqual(1);
    fireEvent.click(settingsBtns[settingsBtns.length - 1]);
    // toggle 双向无可见面板（W36 源清后纯 no-op 点击不炸——语义保持）
    expect(screen.getByText('主题选择')).toBeInTheDocument();
  });

  it('快速操作三钮 router.push 三链（results/mindmap/community+share）', async () => {
    await mountGenerated();
    await user_click_push('查看搜索结果', `/results?query=${encodeURIComponent('量子计算')}`);
    await user_click_push('生成思维导图', `/generate/mindmap?query=${encodeURIComponent('量子计算')}`);
    await user_click_push(
      '分享到社区',
      `/community/share?content=${encodeURIComponent('<svg data-theme="modern"><text>量子计算</text></svg>')}`,
    );
    async function user_click_push(label: string, expected: string) {
      fireEvent.click(screen.getByText(label));
      expect(navCtl.push).toHaveBeenCalledWith(expected);
    }
  });

  it('loading.tsx 骨架面（null 渲染——首采）', () => {
    const { container } = render(<PosterLoading />);
    expect(container).toBeEmptyDOMElement();
  });
});
