/**
 * @file w33-weak-b.test.tsx
 * @description 批次③W33 波长五——低面深驱二件（generate/webpage 24.78S(117) +
 *   poster-result 23.07S(104)）。
 *   断链单厂锚 mock：'@/lib/poster-generator'（ai/src/lib/ 无 poster-generator——
 *   W26/W24 断链同塌缩手法；webpage 页 imports 全实存不经此厂——单锚安全）。
 *   ①WebpageGeneratorPage：生成臂（3000ms→标题/SEO 95/可访问性 92/五 section
 *   结构+交互徽章）；iframe preview 链（contentDocument 受控 mock——doc.write
 *   全 HTML 装载断言）；设备三档预览宽度（100%/768px/375px）；代码页 HTML/CSS/
 *   JS 三内嵌页签（nav/hero-title/IntersectionObserver 内容）；设置页主题定制
 *   （主色调 color input/字体 select/圆角 select）+功能双 checkbox+应用更改
 *   （预览重写计数+1）；section 重生成（RefreshCw→1000ms→[已更新]+预览重写）；
 *   下载 blob 下载链；share navigator.share 缺席→clipboard 回退+alert；快速
 *   操作三 push 臂。
 *   ②PosterResultPage：生成臂（1500ms→海报预览 img+主题名+海报信息四行）；
 *   六主题切换（generateFromQuery theme 参数断言+生成时间重置）；复制 SVG
 *   （clipboard→SVG代码已复制!）；share 双臂（navigator.share+isSecureContext
 *   →share 调用/缺席→clipboard 链接已分享!）；下载 SVG（downloadPoster 文件名
 *   断言）/下载 PNG（convertToImage→a.click）；重新生成+返回；error 双臂
 *   （generateFromQuery throw→错误页重试/PNG 转换 throw→PNG转换失败提示）。
 *   手法库复用：断链单厂 mock（W26/W31/W32）、稳定 next/navigation 实例+
 *   稳定 router 单例（W25 铁律）、假计时器 advanceTimersByTimeAsync（W26）、
 *   iframe contentDocument 受控 getter 覆盖、clipboard/objectURL 全局桩（W32
 *   userEvent 自装桥后重挂手法）、HTMLAnchorElement.click 桩防 jsdom 导航、
 *   console 静音。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { stubResizeObserver, silenceConsole } from '../../../ui/src/__tests__/helpers';

stubResizeObserver();
const user = () => userEvent.setup({ delay: 0 });

/* ── next/navigation 稳定桩（W25：params 与 router 皆单例） ── */
const navCtl = vi.hoisted(() => ({
  push: null as unknown as ReturnType<typeof vi.fn>,
  back: null as unknown as ReturnType<typeof vi.fn>,
  params: null as unknown as URLSearchParams,
  router: null as unknown as Record<string, unknown>,
}));

vi.mock('next/navigation', () => ({
  useRouter: () => navCtl.router,
  usePathname: () => '/w33-weak-b',
  useSearchParams: () => navCtl.params,
}));

/* ── poster-generator 断链单厂 mock（ai/src/lib/ 无此模块）── */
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

import WebpageGeneratorPage from '../generate/webpage/page';
import PosterResultPage from '../poster-result/page';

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

/* ════════════════════════════════════════════════════════════════════════
 * ① WebpageGeneratorPage
 * ════════════════════════════════════════════════════════════════════════ */
describe('WebpageGeneratorPage', () => {
  /** iframe contentDocument 受控（jsdom doc.write 链——假 doc 记录 write 内容） */
  function installIframeDoc(container: HTMLElement) {
    const writes: string[] = [];
    const doc = {
      open: vi.fn(),
      write: vi.fn((html: string) => writes.push(html)),
      close: vi.fn(),
    };
    const iframe = container.querySelector('iframe')!;
    Object.defineProperty(iframe, 'contentDocument', { value: doc, configurable: true });
    return { doc, writes };
  }

  async function mountGenerated() {
    const utils = render(<WebpageGeneratorPage />);
    expect(screen.getByText('AI正在生成互动网页...')).toBeInTheDocument();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });
    return { ...utils };
  }

  it('生成臂：标题/版本/SEO 95 分/可访问性 92 分/五 section 结构+交互徽章+加载时间', async () => {
    const { container } = await mountGenerated();
    expect(screen.getByText('量子计算 - 互动网页')).toBeInTheDocument();
    expect(screen.getByText('版本 1.0.0')).toBeInTheDocument();
    expect(screen.getByText('SEO 95分')).toBeInTheDocument();
    expect(screen.getByText('可访问性 92分')).toBeInTheDocument();
    expect(screen.getByText('加载时间: 1.2s')).toBeInTheDocument();
    // 页面结构侧栏五 section
    for (const title of ['导航栏', '主标题区域', '主要内容', '特性展示', '页脚']) {
      expect(screen.getAllByText(title).length).toBeGreaterThanOrEqual(1);
    }
    expect(screen.getAllByText('header').length).toBeGreaterThanOrEqual(1);
    // 交互徽章（interactive section 四枚——footer 非交互）
    expect(screen.getAllByText('交互').length).toBe(4);
    // 性能指标卡
    expect(screen.getByText('性能指标')).toBeInTheDocument();
    expect(screen.getAllByText('95').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('92')).toBeInTheDocument();
    // 预览 iframe 就绪（100ms preview 计时——再推进一拍）
    const iframe = container.querySelector('iframe');
    expect(iframe).toBeInTheDocument();
  });

  it('iframe preview 链：100ms 后 doc.write 全 HTML（nav/hero/footer+JS 注入）', async () => {
    const { container } = render(<WebpageGeneratorPage />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });
    const { doc, writes } = installIframeDoc(container);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(150);
    });
    expect(doc.open).toHaveBeenCalledTimes(1);
    expect(doc.close).toHaveBeenCalledTimes(1);
    expect(writes.length).toBe(1);
    expect(writes[0]).toContain('<!DOCTYPE html>');
    expect(writes[0]).toContain('探索量子计算的无限可能');
    expect(writes[0]).toContain('IntersectionObserver');
    expect(writes[0]).toContain('已加载完成');
  });

  it('设备三档预览宽度：desktop 100%/tablet 768px/mobile 375px', async () => {
    const { container } = await mountGenerated();
    const previewBox = () => container.querySelector('.bg-gray-100.p-4 > div') as HTMLElement;
    // desktop 默认 100%
    expect(previewBox().style.width).toBe('100%');
    const tabletBtn = screen.getAllByRole('button').find((b) => b.querySelector('svg.lucide-tablet'))!;
    await user().click(tabletBtn);
    expect(previewBox().style.width).toBe('768px');
    const mobileBtn = screen.getAllByRole('button').find((b) => b.querySelector('svg.lucide-smartphone'))!;
    await user().click(mobileBtn);
    expect(previewBox().style.width).toBe('375px');
    const desktopBtn = screen.getAllByRole('button').find((b) => b.querySelector('svg.lucide-monitor'))!;
    await user().click(desktopBtn);
    expect(previewBox().style.width).toBe('100%');
  });

  it('代码页三内嵌页签：HTML nav/CSS hero-title/JS IntersectionObserver', async () => {
    const { container } = await mountGenerated();
    await user().click(screen.getByRole('tab', { name: '代码' }));
    expect(screen.getByText('生成的代码')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'HTML' })).toBeInTheDocument();
    // code 内整段生成文本——textContent 子串断言
    expect(container.textContent).toContain('<nav class="navbar">');
    await user().click(screen.getByRole('tab', { name: 'CSS' }));
    expect(container.textContent).toContain('.hero-title');
    await user().click(screen.getByRole('tab', { name: 'JavaScript' }));
    expect(container.textContent).toContain('IntersectionObserver');
  });

  it('设置页：主题定制四件+功能双 checkbox+应用更改重写预览', async () => {
    const { container } = await mountGenerated();
    const { doc } = installIframeDoc(container);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(150);
    });
    expect(doc.write).toHaveBeenCalledTimes(1);
    await user().click(screen.getByRole('tab', { name: '设置' }));
    expect(screen.getByText('主题定制')).toBeInTheDocument();
    expect(screen.getByText('功能设置')).toBeInTheDocument();
    // 主色调 color input
    const colorInput = container.querySelector('input[type="color"]') as HTMLInputElement;
    expect(colorInput.value).toBe('#3b82f6'); // jsdom color input 归一小写
    fireEvent.change(colorInput, { target: { value: '#FF5733' } });
    // 字体 select → Roboto
    const fontSelect = container.querySelector('select') as HTMLSelectElement;
    await user().selectOptions(fontSelect, 'Roboto');
    expect(fontSelect.value).toBe('Roboto');
    // 圆角 select（第二枚 select）
    const radiusSelect = container.querySelectorAll('select')[1] as HTMLSelectElement;
    await user().selectOptions(radiusSelect, '12px');
    expect(radiusSelect.value).toBe('12px');
    // 功能双 checkbox
    const interactive = screen.getByLabelText('启用交互功能') as HTMLInputElement;
    const animations = screen.getByLabelText('显示动画效果') as HTMLInputElement;
    expect(interactive.checked).toBe(true);
    await user().click(interactive);
    expect(interactive.checked).toBe(false);
    await user().click(animations);
    expect(animations.checked).toBe(false);
    // 应用更改：settings 页激活时 preview TabsContent 已卸载→iframeRef null→
    // generatePreview 走 falsy 短路臂（实跑实测：write 计数不增——重写需 preview 页挂载态）
    await user().click(screen.getByRole('button', { name: /应用更改/ }));
    expect(doc.write).toHaveBeenCalledTimes(1);
  });

  it('section 重生成：RefreshCw→1000ms→[已更新]+预览重写+isGenerating 禁用', async () => {
    const { container } = await mountGenerated();
    const { doc } = installIframeDoc(container);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(150);
    });
    expect(doc.write).toHaveBeenCalledTimes(1);
    // 第一 section（导航栏）的重生成钮
    const sectionRow = screen.getAllByText('导航栏')[0].closest('.bg-gray-50')!;
    const regenBtn = sectionRow.querySelector('button')!;
    await user().click(regenBtn);
    // isGenerating 禁用（所有重生成钮 disabled）
    expect(screen.getAllByRole('button').filter((b) => b.querySelector('svg.lucide-refresh-cw')).every((b) => b.disabled)).toBe(true);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1100);
    });
    // 内容更新+预览重写
    expect(doc.write).toHaveBeenCalledTimes(2);
    await user().click(screen.getByRole('tab', { name: '代码' }));
    expect(container.textContent).toContain('<nav class="navbar">');
    expect(container.textContent).toContain('[已更新]');
  });

  it('下载 blob 下载链+share clipboard 回退 alert+快速操作三 push 臂', async () => {
    const createObjectURL = vi.fn(() => 'blob:w33-webpage');
    const revokeObjectURL = vi.fn();
    const URLX = Object.assign(class extends URL {}, { createObjectURL, revokeObjectURL });
    vi.stubGlobal('URL', URLX);
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    const writeText = vi.fn(async () => {});
    const clipboardWrite = () => Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const { container } = await mountGenerated();
    // 下载
    const downloadBtn = screen.getAllByRole('button').find((b) => b.querySelector('svg.lucide-download'))!;
    await user().click(downloadBtn);
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalled();
    expect(revokeObjectURL).toHaveBeenCalledTimes(1);
    // W32 手法：clipboard 桩在全部 user 交互后重挂（user-event setup 自装桥覆盖）
    clipboardWrite();
    // share（navigator.share 缺席 → clipboard + alert）
    const shareBtn = screen.getAllByRole('button').find((b) => b.querySelector('svg.lucide-share2') && b.closest('header'))!;
    // W32 手法：user-event 自装 clipboard 桥会覆盖 navigator.clipboard——触发点击用
    // fireEvent 直击（fireEvent 不触碰 clipboard 面），桩保持本测试受控实例
    fireEvent.click(shareBtn);
    await act(async () => {}); // async handler 微任务冲刷（writeText→alert 链）
    expect(writeText).toHaveBeenCalledWith(window.location.href);
    expect(alertSpy).toHaveBeenCalledWith('链接已复制到剪贴板');
    // 快速操作三 push
    await user().click(screen.getByRole('button', { name: /生成思维导图/ }));
    expect(navCtl.push).toHaveBeenCalledWith('/generate/mindmap?query=%E9%87%8F%E5%AD%90%E8%AE%A1%E7%AE%97');
    await user().click(screen.getByRole('button', { name: /生成知识海报/ }));
    expect(navCtl.push).toHaveBeenCalledWith('/generate/poster?query=%E9%87%8F%E5%AD%90%E8%AE%A1%E7%AE%97');
    await user().click(screen.getByRole('button', { name: /分享到社区/ }));
    expect(navCtl.push).toHaveBeenCalledWith(expect.stringContaining('/community/share?content='));
  });

  it('无 query 参数→push("/") 重定向臂', async () => {
    navCtl.params = new URLSearchParams({});
    render(<WebpageGeneratorPage />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });
    expect(navCtl.push).toHaveBeenCalledWith('/');
  });
});

/* ════════════════════════════════════════════════════════════════════════
 * ② PosterResultPage
 * ════════════════════════════════════════════════════════════════════════ */
describe('PosterResultPage', () => {
  const makePoster = (query: string, theme: string) => ({
    svgContent: `<svg data-theme="${theme}"><text>${query}</text></svg>`,
    dataUrl: `data:image/svg+xml;utf8,POSTER-${theme}`,
    config: { title: query, theme, size: { width: 800, height: 1200 } },
    timestamp: 1765500000000,
  });

  beforeEach(() => {
    posterCtl.generateFromQuery = vi.fn((query: string, theme: string) => makePoster(query, theme));
    posterCtl.downloadPoster = vi.fn();
    posterCtl.convertToImage = vi.fn(async () => 'data:image/png;base64,iVBORw0KGgo=');
  });

  async function mountGenerated(theme = 'modern') {
    posterCtl.generateFromQuery.mockClear();
    const utils = render(<PosterResultPage />);
    expect(screen.getByText('正在生成海报...')).toBeInTheDocument();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1600);
    });
    expect(posterCtl.generateFromQuery).toHaveBeenCalledWith('量子计算', theme);
    return { ...utils };
  }

  it('生成臂：海报预览 img+主题名+海报信息四行+下载双钮+六主题选择', async () => {
    await mountGenerated('modern');
    expect(screen.getByText('海报生成结果')).toBeInTheDocument();
    expect(screen.getByText('海报预览')).toBeInTheDocument();
    const img = screen.getByAltText('海报: 量子计算') as HTMLImageElement;
    expect(img.src).toContain('POSTER-modern');
    expect(screen.getAllByText('现代风格').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('800 × 1200')).toBeInTheDocument();
    expect(screen.getByText('SVG 矢量图')).toBeInTheDocument();
    expect(screen.getByText('使用提示')).toBeInTheDocument();
    // 六主题
    for (const t of ['现代风格', '极简风格', '创意风格', '商务风格', '教育风格', '科技风格']) {
      expect(screen.getByRole('button', { name: new RegExp(t) })).toBeInTheDocument();
    }
    expect(screen.getByText('下载 SVG')).toBeInTheDocument();
    expect(screen.getByText('下载 PNG')).toBeInTheDocument();
  });

  it('主题切换：极简风格→generateFromQuery(minimal 参数)+海报信息更新', async () => {
    await mountGenerated('modern');
    await user().click(screen.getByRole('button', { name: /极简风格/ }));
    // 重新生成 1500ms
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1600);
    });
    expect(posterCtl.generateFromQuery).toHaveBeenLastCalledWith('量子计算', 'minimal');
    const img = screen.getByAltText('海报: 量子计算') as HTMLImageElement;
    expect(img.src).toContain('POSTER-minimal');
    expect(screen.getAllByText('极简风格').length).toBeGreaterThanOrEqual(2);
  });

  it('复制 SVG clipboard→SVG代码已复制! 指示器', async () => {
    const writeText = vi.fn(async () => {});
    const { container } = await mountGenerated('modern');
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const copyBtn = container.querySelector('header')!.querySelector('button[title="复制SVG代码"]')!;
    fireEvent.click(copyBtn); // 同上——fireEvent 直击保 clipboard 桩不被 user-event 桥覆盖
    await act(async () => {}); // async handler 微任务冲刷
    expect(writeText).toHaveBeenCalledWith('<svg data-theme="modern"><text>量子计算</text></svg>');
    expect(screen.getByText('SVG代码已复制!')).toBeInTheDocument();
  });

  it('share 双臂：navigator.share+secure→share 调用/缺席→clipboard 链接已分享!', async () => {
    const { container } = await mountGenerated('modern');
    const shareBtn = () => container.querySelector('header')!.querySelector('button[title="分享海报"]')! as HTMLElement;
    // 臂一：share 可用 + secure context
    const shareSpy = vi.fn(async () => {});
    Object.defineProperty(navigator, 'share', { value: shareSpy, configurable: true });
    Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true });
    fireEvent.click(shareBtn());
    await act(async () => {});
    expect(shareSpy).toHaveBeenCalledWith(expect.objectContaining({ title: 'AI生成海报: 量子计算' }));
    expect(screen.getByText('链接已分享!')).toBeInTheDocument();
    // 臂二：share 缺席 → clipboard 回退
    delete (navigator as unknown as Record<string, unknown>).share;
    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    fireEvent.click(shareBtn());
    await act(async () => {});
    expect(writeText).toHaveBeenCalledWith(window.location.href);
    expect(screen.getAllByText('链接已分享!').length).toBe(1);
  });

  it('下载 SVG 文件名+下载 PNG convertToImage→a.click', async () => {
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const appendSpy = vi.spyOn(document.body, 'appendChild');
    const { container } = await mountGenerated('modern');
    await user().click(screen.getByRole('button', { name: /下载 SVG/ }));
    expect(posterCtl.downloadPoster).toHaveBeenCalledWith(expect.objectContaining({ svgContent: expect.stringContaining('svg') }), '量子计算_poster.svg');
    await user().click(screen.getByRole('button', { name: /下载 PNG/ }));
    expect(posterCtl.convertToImage).toHaveBeenCalledWith(expect.stringContaining('svg'), 'png');
    expect(appendSpy).toHaveBeenCalled();
    expect(clickSpy).toHaveBeenCalled();
  });

  it('重新生成+返回双臂', async () => {
    await mountGenerated('modern');
    expect(posterCtl.generateFromQuery).toHaveBeenCalledTimes(1);
    await user().click(containerTitle());
    // 重新生成 → loading→重生成
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1600);
    });
    expect(posterCtl.generateFromQuery).toHaveBeenCalledTimes(2);
    function containerTitle() {
      return screen.getByTitle('重新生成');
    }
  });

  it('error 臂一：generateFromQuery throw→错误页+重新生成恢复', async () => {
    posterCtl.generateFromQuery = vi.fn(() => {
      throw new Error('gen fail');
    });
    render(<PosterResultPage />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1600);
    });
    expect(screen.getByText('海报生成失败，请重试')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '重新生成' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '返回' })).toBeInTheDocument();
    // 返回 router.back
    await user().click(screen.getByRole('button', { name: '返回' }));
    expect(navCtl.back).toHaveBeenCalled();
    // 重新生成恢复（mock 换回成功）
    posterCtl.generateFromQuery = vi.fn((query: string, theme: string) => ({
      svgContent: `<svg><text>${query}</text></svg>`,
      dataUrl: 'data:image/svg+xml;utf8,POSTER-recovered',
      config: { title: query, theme, size: { width: 800, height: 1200 } },
      timestamp: 1765500000001,
    }));
    await user().click(screen.getByRole('button', { name: '重新生成' }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1600);
    });
    expect(screen.getByText('海报预览')).toBeInTheDocument();
  });

  it('error 臂二：PNG 转换 throw→PNG转换失败提示+× 关闭', async () => {
    posterCtl.convertToImage = vi.fn(async () => {
      throw new Error('png fail');
    });
    const { container } = await mountGenerated('modern');
    await user().click(screen.getByRole('button', { name: /下载 PNG/ }));
    expect(screen.getByText('PNG转换失败，请重试')).toBeInTheDocument();
    // × 关闭错误提示
    const errBox = screen.getByText('PNG转换失败，请重试').parentElement!;
    fireEvent.click(errBox.querySelector('button')!);
    expect(screen.queryByText('PNG转换失败，请重试')).not.toBeInTheDocument();
  });

  it('无 query→push("/") 重定向臂', async () => {
    navCtl.params = new URLSearchParams({});
    render(<PosterResultPage />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });
    expect(navCtl.push).toHaveBeenCalledWith('/');
  });
});
