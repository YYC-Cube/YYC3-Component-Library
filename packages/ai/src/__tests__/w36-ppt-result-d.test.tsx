/**
 * @file w36-ppt-result-d.test.tsx
 * @description 批次③W36 波长臂二——ppt-result 47.1S 大面深驱首采（W35 输入
 *   清单②：w24 冒烟仅模块面+加载 spinner 面，页面组件主体 266-526 未触——
 *   本批渲染+交互臂纵向首采）：
 *   ①无 PPT 态全臂：无 id 无 q→「未找到PPT」+关键词输入+生成钮 push（空值
 *   no-op 双臂）；带 q→「重新生成」钮显（L298 条件渲染）+regeneratePPT push。
 *   ②q 生成链：generateAISlides/createPPT 受控→setPPT+push(/ppt-result?id=)
 *   +shareLink 置位；失败臂→alert(`生成失败: ${Error.message}`)+错误屏回退。
 *   ③id miss+q 回退链（L72-77 console.warn→generatePPTFromParams）。
 *   ④id 命中主渲染面（L313-541 首采）：header 双导航栏（标题/日期/主题
 *   chip/张数/分享钮）+单页预览+缩略图导航+翻页双向+末张禁用+缩略图直点
 *   scrollIntoView+网格/单页切换+网格卡直点+主题明暗切换+代码面板（JSON
 *   pre+复制+关闭）+全屏双向（header/导航 hidden+代码区隐藏互斥）+下载
 *   成功/失败双通知+分享链接复制（已复制 3s 自复位）+AI 建议成功/失败双
 *   臂+ArrowLeft 返回。
 *   【W36 真修登记】loadPPT id 命中分支缺 setIsLoading(false)——分享链直链
 *   冷进入（/ppt-result?id=X 首屏 isLoading=true）恒挂 spinner，主 return 永
 *   不可达（仅生成链路径可出主面）。源修后 id 命中/生成双路均可达主面，
 *   本文件 ④ 组即锁（首采断言「AI PPT Generator」可见性=修复回归门）。
 *   手法库复用：next/navigation 稳定单例（W25）+ppt-generator 断链单厂
 *   mock（w34-ppt-b 同族）+stubMatchMedia（ui helpers）+scrollIntoView 全局
 *   桩（w33-zero-b）+alert 桩+fake timers advanceTimersByTimeAsync+console.log
 *   通知 spy（showNotification 直通面）。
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
  usePathname: () => '/w36-ppt-result-d',
  useSearchParams: () => navCtl.params,
}));

/* ── ppt-generator 断链单厂 mock ── */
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

async function mountFound(id = 'ppt-1', q = '量子计算') {
  const ppt = makePPT(id);
  navCtl.params = new URLSearchParams({ id, q });
  pptCtl.getPPTs = vi.fn(() => [ppt]);
  pptCtl.generateAISlides = vi.fn(async () => []);
  pptCtl.createPPT = vi.fn(async () => makePPT('ppt-new'));
  pptCtl.downloadPPT = vi.fn(async () => {});
  pptCtl.analyzePPT = vi.fn(async () => '优化动画过渡');
  render(<PPTResultPage />);
  await act(async () => {});
  expect(screen.getByText('AI PPT Generator')).toBeInTheDocument();
  return ppt;
}

function stubScroll() {
  const scrollSpy = vi.fn();
  Element.prototype.scrollIntoView = scrollSpy as unknown as typeof Element.prototype.scrollIntoView;
  return scrollSpy;
}

function navBtn(title: string) {
  return document.querySelector(`button[title="${title}"]`) as HTMLButtonElement;
}

beforeEach(() => {
  silenceConsole();
  stubMatchMedia(false);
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
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('PPTResultPage 无 PPT 态（W36 首采）', () => {
  it('无 id 无 q→「未找到PPT」+空输入生成 no-op+输入值生成 push（L84-86/L287-292）', async () => {
    pptCtl.getPPTs = vi.fn(() => []);
    pptCtl.generateAISlides = vi.fn(async () => []);
    pptCtl.createPPT = vi.fn(async () => makePPT('ppt-new'));
    render(<PPTResultPage />);
    await act(async () => {});
    expect(screen.getByText('未找到PPT')).toBeInTheDocument();
    expect(screen.queryByText('重新生成')).not.toBeInTheDocument();
    // 空输入点生成：input.value 空值臂 → 不 push
    fireEvent.click(screen.getByText('生成'));
    expect(navCtl.push).not.toHaveBeenCalled();
    // 输入值点生成 → push q 编码链
    const input = document.querySelector('input') as HTMLInputElement;
    await act(async () => {
      fireEvent.change(input, { target: { value: '深度学习' } });
    });
    fireEvent.click(screen.getByText('生成'));
    expect(navCtl.push).toHaveBeenCalledWith('/ppt-result?q=%E6%B7%B1%E5%BA%A6%E5%AD%A6%E4%B9%A0');
  });

  it('带 q 生成失败（非 Error）→未找到PPT+「重新生成」条件钮+regeneratePPT push（L133/L298-306/L241-246）', async () => {
    navCtl.params = new URLSearchParams({ q: '量子计算' });
    pptCtl.getPPTs = vi.fn(() => []);
    pptCtl.generateAISlides = vi.fn(async () => {
      throw 'plain-string-failure'; // 非 Error→「未知错误」兜底臂（L133 cond false）
    });
    render(<PPTResultPage />);
    await act(async () => {});
    expect(window.alert).toHaveBeenCalledWith('生成失败: 未知错误');
    expect(screen.getByText('未找到PPT')).toBeInTheDocument();
    const regen = screen.getByText('重新生成');
    navCtl.push.mockClear();
    fireEvent.click(regen);
    expect(navCtl.push).toHaveBeenCalledWith('/ppt-result?q=%E9%87%8F%E5%AD%90%E8%AE%A1%E7%AE%97');
  });
});

describe('PPTResultPage 生成链（W36 首采）', () => {
  it('q 生成链：generateAISlides/createPPT→push(/ppt-result?id=)+shareLink 置位（L91-129）', async () => {
    navCtl.params = new URLSearchParams({ q: '机器学习' });
    pptCtl.getPPTs = vi.fn(() => []);
    pptCtl.generateAISlides = vi.fn(async () => [{ title: 't', content: 'c' }]);
    pptCtl.createPPT = vi.fn(async () => makePPT('ppt-new'));
    render(<PPTResultPage />);
    await act(async () => {});
    expect(pptCtl.generateAISlides).toHaveBeenCalledWith('机器学习', 10, 'business');
    expect(pptCtl.createPPT).toHaveBeenCalled();
    // 双 useEffect（[]+[searchParams]）各跑一次 loadPPT→push 至少一次
    expect(navCtl.push).toHaveBeenCalledWith('/ppt-result?id=ppt-new');
  });

  it('id miss+q 回退链：console.warn→generatePPTFromParams（L72-77）', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    navCtl.params = new URLSearchParams({ id: 'missing', q: '量子计算' });
    pptCtl.getPPTs = vi.fn(() => []);
    pptCtl.generateAISlides = vi.fn(async () => []);
    pptCtl.createPPT = vi.fn(async () => makePPT('ppt-new'));
    render(<PPTResultPage />);
    await act(async () => {});
    expect(warnSpy).toHaveBeenCalledWith('未找到PPT ID:', 'missing');
    expect(navCtl.push).toHaveBeenCalledWith('/ppt-result?id=ppt-new');
  });

  it('生成失败臂：generateAISlides reject Error→alert「生成失败: boom」（L130-136）', async () => {
    navCtl.params = new URLSearchParams({ q: '量子计算' });
    pptCtl.getPPTs = vi.fn(() => []);
    pptCtl.generateAISlides = vi.fn(async () => {
      throw new Error('boom');
    });
    render(<PPTResultPage />);
    await act(async () => {});
    expect(window.alert).toHaveBeenCalledWith('生成失败: boom');
  });
});

describe('PPTResultPage 主渲染面（W36 id 命中首采 L313-541）', () => {
  it('header 双导航栏+单页预览+翻页双向+末张禁用+缩略图直点 scrollIntoView', async () => {
    const scrollSpy = stubScroll();
    await mountFound();
    // 第一导航栏
    expect(screen.getByText('量子计算入门')).toBeInTheDocument();
    expect(screen.getByText('business')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument(); // 张数
    // 单页预览首张（单视图 h3.text-2xl——缩略图同名 h4 共存，须域化定位）
    const previewTitle = () => document.querySelector('h3.text-2xl')!.textContent;
    expect(previewTitle()).toBe('封面');
    expect(document.body.textContent).toContain('幻灯片 #1');
    // 翻页：next→2/3→3/3（末张 next 禁用）→prev 回 2/3
    expect(document.body.textContent).toContain('1 / 3');
    // next 钮=ChevronRight，prev=ChevronLeft
    const navBtns = document.querySelectorAll('main button');
    const prevBtn = Array.from(navBtns).find((b) => b.querySelector('svg.lucide-chevron-left')) as HTMLButtonElement;
    const nextBtn = Array.from(navBtns).find((b) => b.querySelector('svg.lucide-chevron-right')) as HTMLButtonElement;
    expect((prevBtn as HTMLButtonElement).disabled).toBe(true); // 首张 prev 禁用
    fireEvent.click(nextBtn);
    expect(document.body.textContent).toContain('2 / 3');
    expect(previewTitle()).toBe('原理');
    fireEvent.click(nextBtn);
    expect(document.body.textContent).toContain('3 / 3');
    expect(previewTitle()).toBe('应用');
    expect(nextBtn.disabled).toBe(true); // 末张 next 禁用
    fireEvent.click(prevBtn);
    expect(document.body.textContent).toContain('2 / 3');
    // 缩略图直点第 3 张→scrollIntoView
    fireEvent.click(document.querySelector('[data-index="2"]')!);
    expect(document.body.textContent).toContain('3 / 3');
    expect(scrollSpy).toHaveBeenCalledWith({ behavior: 'smooth', block: 'center' });
  });

  it('网格/单页切换+网格卡直点 goToSlide（L333/L472-507）', async () => {
    stubScroll();
    await mountFound();
    fireEvent.click(navBtn('网格视图'));
    // 网格视图：三张全显（幻灯片 #1/#2/#3）+网格卡 h3.text-lg 域化
    expect(screen.getByText('幻灯片 #1')).toBeInTheDocument();
    expect(screen.getByText('幻灯片 #2')).toBeInTheDocument();
    expect(screen.getByText('幻灯片 #3')).toBeInTheDocument();
    // title 随 previewMode 翻转：切换后原钮 title 变「单页视图」
    const modeBtn = navBtn('单页视图');
    expect(modeBtn).not.toBeNull();
    // 网格卡直点第 2 张（网格卡 wrapper=rounded-lg shadow-md onClick）
    const gridCell2 = Array.from(document.querySelectorAll('main h3.text-lg')).find(
      (h) => h.textContent === '原理',
    )!.closest('.shadow-md')!;
    fireEvent.click(gridCell2);
    expect(gridCell2.className).toContain('ring-2'); // activeSlideIndex 高亮迁移
    // 切回单页：单视图预览定位到第 2 张
    fireEvent.click(modeBtn);
    expect(document.querySelector('h3.text-2xl')!.textContent).toBe('原理');
    expect(navBtn('网格视图')).not.toBeNull(); // title 复原
  });

  it('主题明暗切换+代码面板 JSON/复制/关闭+全屏双向互斥（L203-215/L512-538/L316）', async () => {
    const writeText = navigator.clipboard.writeText as ReturnType<typeof vi.fn>;
    // prefers-dark 系统面首采（L47 setTheme('dark') 臂）——重桩 matchMedia
    stubMatchMedia(true);
    await mountFound();
    expect(document.querySelector('.min-h-screen')!.className).toContain('bg-gray-900');
    // 主题切换：dark→light→dark（根 class 翻转+Sun/Moon 图标对偶）
    fireEvent.click(navBtn('切换主题'));
    expect(document.querySelector('.min-h-screen')!.className).toContain('bg-gray-50');
    expect(document.querySelector('svg.lucide-moon')).not.toBeNull();
    fireEvent.click(navBtn('切换主题'));
    expect(document.querySelector('.min-h-screen')!.className).toContain('bg-gray-900');
    expect(document.querySelector('svg.lucide-sun')).not.toBeNull();
    // 代码面板：开→JSON pre→复制→关闭
    fireEvent.click(navBtn('查看代码'));
    expect(screen.getByText('PPT数据结构')).toBeInTheDocument();
    expect(document.querySelector('pre')!.textContent).toContain('"id": "ppt-1"');
    fireEvent.click(screen.getByText('复制'));
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText.mock.calls[0][0]).toContain('"id": "ppt-1"');
    fireEvent.click(screen.getByText('关闭'));
    expect(screen.queryByText('PPT数据结构')).not.toBeInTheDocument();
    // 全屏：header hidden+代码区互斥隐藏（先开代码再全屏）
    fireEvent.click(navBtn('查看代码'));
    expect(screen.getByText('PPT数据结构')).toBeInTheDocument();
    fireEvent.click(navBtn('全屏查看'));
    const header = document.querySelector('header')!;
    expect(header.className).toContain('hidden');
    expect(screen.queryByText('PPT数据结构')).not.toBeInTheDocument(); // showCode && !isFullscreen
    expect(navBtn('退出全屏')).not.toBeNull();
    fireEvent.click(navBtn('退出全屏'));
    expect(document.querySelector('header')!.className).not.toContain('hidden');
  });

  it('下载成功/失败双通知（console.log 直通 spy）+ArrowLeft 返回（L155-176/L320）', async () => {
    const ppt = await mountFound();
    const logSpy = console.log as ReturnType<typeof vi.spyOn>;
    // 成功
    fireEvent.click(screen.getByText('下载'));
    await act(async () => {});
    expect(pptCtl.downloadPPT).toHaveBeenCalledWith(ppt.id);
    expect(logSpy).toHaveBeenCalledWith('SUCCESS: PPT下载成功！');
    // 失败
    pptCtl.downloadPPT = vi.fn(async () => {
      throw new Error('磁盘满');
    });
    fireEvent.click(screen.getByText('下载'));
    await act(async () => {});
    expect(logSpy).toHaveBeenCalledWith('ERROR: 下载失败: 磁盘满');
    // ArrowLeft 返回
    const backBtn = document.querySelector('header button') as HTMLButtonElement;
    fireEvent.click(backBtn);
    expect(navCtl.back).toHaveBeenCalled();
  });

  it('分享链接复制：已复制 3s 自复位（L179-194/L41-43 shareLink 置位）', async () => {
    navCtl.params = new URLSearchParams({ id: 'ppt-1', q: '量子计算' });
    await mountFound();
    const writeText = navigator.clipboard.writeText as ReturnType<typeof vi.fn>;
    expect(screen.getByText('分享')).toBeInTheDocument();
    fireEvent.click(screen.getByText('分享'));
    expect(writeText).toHaveBeenCalledWith(window.location.href);
    expect(screen.getByText('已复制')).toBeInTheDocument();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3100);
    });
    expect(screen.getByText('分享')).toBeInTheDocument();
  });

  it('AI 建议成功/失败双臂 alert/console.log（L218-238）', async () => {
    await mountFound();
    const logSpy = console.log as ReturnType<typeof vi.spyOn>;
    // 成功：alert AI建议
    fireEvent.click(navBtn('AI优化建议'));
    await act(async () => {});
    expect(pptCtl.analyzePPT).toHaveBeenCalledWith('ppt-1');
    expect(window.alert).toHaveBeenCalledWith('AI建议: 优化动画过渡');
    // 失败：console.log ERROR
    pptCtl.analyzePPT = vi.fn(async () => {
      throw new Error('分析超时');
    });
    fireEvent.click(navBtn('AI优化建议'));
    await act(async () => {});
    expect(logSpy).toHaveBeenCalledWith('ERROR: 获取建议失败: 分析超时');
  });
});
