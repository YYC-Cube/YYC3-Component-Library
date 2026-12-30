/**
 * @file w37-pages-residual.test.tsx
 * @description 批次③W37 波长——W36 输入清单四目标甄别后补采（poster-result
 *   残区经 W36 源清+深驱后仅余 4 渲染门恒真守卫——登记维持零新测；本文件
 *   主攻 ppt-result 分支余臂 + history 死档翻转 + gen-poster 重订阅触发臂）：
 *   【ppt-result】①id miss 无 q→恒 spinner 面（L80 params.q false 臂——
 *   console.warn 后无回退路径，isLoading 恒 true 锁）；②空 content 幻灯片
 *   「0 字符」单页/网格双显（L494/L509 `||0` false 臂）；③下载失败非 Error
 *   reject→「下载失败: 未知错误」（L176 cond false 臂）；④AI 建议失败非
 *   Error reject→「获取建议失败: 未知错误」（L238 cond false 臂）；⑤无 q
 *   id 命中→分享钮 no-op（L185 shareLink false 臂——shareLink 仅 q 挂载链
 *   置位）；⑥系统深色偏好→spinner/空态 bg-gray-900 双臂（L257/L274 cond
 *   dark 臂——matchMedia(true) 桩翻转）；⑦翻页边界+prev 非零位+网格非选中
 *   卡（jsdom 实证 disabled 钮点击不触发——L146 index 越界臂改判防御性死臂
 *   登记：UI 面 disabled 先验阻断与浏览器一致）。
 *   【history】⑧idle 点卡不选中（L414 false 臂）；⑨pointermove 未按下
 *   no-op（L167 true 臂）+左滑 120 落窗不进选择（L177 |dx|≤150 fall-through
 *   臂）；⑩onend 接线红标熄（L218 anonymous——W36 仅采 transcript/onstart，
 *   onStopped 位首采）；⑪时钟推移 +8 天→formatTime ≥7d toLocaleDateString
 *   档（L280 false→L281——W36「数据级不可达」登记翻转：mock 数据锚定挂载
 *   时刻，fake now 推移即数据臂，零源改）。
 *   【generate/poster】⑫无 q→query 空串+标题回退「标题文字」（L28/L71 ||
 *   false 双臂）；⑬小幅滑动 no-op（L125 |dx|>100 false 臂）+未按下 move
 *   早退（L125 !isPointerDown true 臂）；⑭左滑末张
 *   边界（L137 currentIndex<length-1 false 臂）+右滑首张边界（L133
 *   currentIndex>0 false 臂）；⑮语音边界：末张「下一个模板」no-op（L181
 *   false）/首张「上一个模板」no-op（L186 false）/未识别命令全链 miss
 *   （L195 false 臂）；⑯中性 q 手势监听不挂载登记面锁定+模板卡点击重订阅
 *   触发臂（W36 结构登记翻转：中性 q 挂载期 container null 早退+模板恒等
 *   无重订阅→监听恒缺；点击模板→effect 重订阅→监听挂载→pointerdown 生效
 *   ——补重订阅触发臂，维持「监听依赖模板变更」结构登记）。
 *   【登记维持（甄别死臂，不攻坚）】poster-result L43/L67/L73/L90/L103
 *   !query/!poster 渲染门恒真守卫（W35 已登记维持——按钮仅 poster 存在时
 *   渲染）；ppt-result L103「未命名演示文稿」默认臂（双调用点均 params.q
 *   先验守卫，组件内不可达）/L146 index 越界双臂（disabled 先验阻断）/
 *   L150 slidesContainerRef null 臂/L152
 *   slideElement null 臂（缩略图全量渲染，防御性死臂）/L161 downloadPPT
 *   !ppt 臂+L224 generateSuggestion !ppt 臂（渲染门恒真——W36 输入清单
 *   L161/224 守卫甄别结论：真死臂登记）/L248 regeneratePPT 无 q 臂（按钮
 *   仅 q 存在时渲染）；history L153 container null 臂（ref 先于 effect 挂
 *   ——挂载即真）/L249/L265 getTypeIcon/Color default 档（五条记录 type 全
 *   有名值，数据级 fallback——W36 登记维持）；gen-poster L111 container
 *   null 臂（挂载期 isGenerating 早退面实证——中性 q 登记的结构根因本身）。
 *   手法库复用：next/navigation 稳定单例（W25）+ppt-generator 断链单厂
 *   mock（w36-ppt-result-d 同厂）+SpeechRecognition 类桩全链（W32/W33——
 *   真 voiceUtils 服务层驱动）+navigator.vibrate 桩（w34-ppt-b 同式）+
 *   fake timers 固定 now（W36 同式）+setSystemTime 时钟推移（history 数据
 *   臂新用法）+fireEvent.pointer 三件套（w34-ppt-b）+模板变更重取末位活动
 *   实例（w36 重订阅铁律）。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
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
  usePathname: () => '/w37-pages-residual',
  useSearchParams: () => navCtl.params,
}));

/* ── ppt-generator 断链单厂 mock（w36-ppt-result-d 同厂） ── */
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

/* ── SpeechRecognition 类桩（W32/W33 全链式——真 voiceUtils 服务层驱动） ── */
interface RecognitionStub {
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  started: number;
  stopped: number;
  start: () => void;
  stop: () => void;
}

function installSpeechRecognition() {
  const instances: RecognitionStub[] = [];
  class MockRecognition implements RecognitionStub {
    lang = '';
    continuous = false;
    interimResults = true;
    onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null = null;
    onerror: ((e: unknown) => void) | null = null;
    onstart: (() => void) | null = null;
    onend: (() => void) | null = null;
    started = 0;
    stopped = 0;
    constructor() {
      instances.push(this);
    }
    start() {
      this.started++;
      this.onstart?.();
    }
    stop() {
      this.stopped++;
      this.onend?.();
    }
  }
  vi.stubGlobal('SpeechRecognition', MockRecognition);
  (window as unknown as Record<string, unknown>).webkitSpeechRecognition = MockRecognition;
  return instances;
}

async function sayCommand(rec: RecognitionStub, transcript: string) {
  await act(async () => {
    rec.onresult?.({ results: [[{ transcript }]] });
  });
}

function micBadge() {
  return document.querySelector('.fixed.bottom-8.right-8 svg.lucide-mic') ?? null;
}

function handBadge() {
  return document.querySelector('.fixed.bottom-8.right-8 svg.lucide-hand') ?? null;
}

function stubVibrate() {
  const vibrate = vi.fn();
  vi.stubGlobal('navigator', Object.create(navigator, { vibrate: { value: vibrate, writable: true, configurable: true } }));
  return vibrate;
}

/* ══════════════ ppt-result ══════════════ */

import PPTResultPage from '../ppt-result/page';

function makePPT(id: string, slideContent = '欢迎来到量子世界') {
  return {
    id,
    title: '量子计算入门',
    theme: 'business',
    createdAt: '2026-12-01T10:00:00.000Z',
    slides: [
      { title: '封面', content: slideContent },
      { title: '原理', content: '叠加与纠缠' },
      { title: '应用', content: '量子优越性实践' },
    ],
  };
}

async function mountFound(id = 'ppt-1', q = '量子计算', slideContent?: string) {
  const ppt = makePPT(id, slideContent);
  const params: Record<string, string> = { id };
  if (q) params.q = q;
  navCtl.params = new URLSearchParams(params);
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

function navBtn(icon: 'chevron-left' | 'chevron-right') {
  const btns = document.querySelectorAll('main button');
  return Array.from(btns).find((b) => b.querySelector(`svg.lucide-${icon}`)) as HTMLButtonElement;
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
  vi.useFakeTimers({ now: new Date('2026-12-17T12:00:00'), shouldAdvanceTime: true });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
});

describe('PPTResultPage W37 分支余臂', () => {
  it('id miss 无 q→恒 spinner 面：warn 后无回退路径（L80 params.q false 臂）', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    navCtl.params = new URLSearchParams({ id: 'ghost' });
    pptCtl.getPPTs = vi.fn(() => []);
    pptCtl.generateAISlides = vi.fn(async () => []);
    pptCtl.createPPT = vi.fn(async () => makePPT('ppt-new'));
    render(<PPTResultPage />);
    await act(async () => {});
    expect(warnSpy).toHaveBeenCalledWith('未找到PPT ID:', 'ghost');
    // params.q false 臂：不回退生成链，isLoading 恒 true → spinner 面驻留
    expect(screen.getByText('正在智能生成PPT...')).toBeInTheDocument();
    expect(pptCtl.generateAISlides).not.toHaveBeenCalled();
    expect(navCtl.push).not.toHaveBeenCalled();
  });

  it('空 content 幻灯片：单页/网格双「0 字符」（L494/L509 ||0 false 臂）', async () => {
    stubScroll();
    await mountFound('ppt-1', '量子计算', '');
    // 单页视图首张 content 空 → `content?.length || 0` false 臂
    expect(document.body.textContent).toContain('幻灯片 #1');
    expect(document.body.textContent).toContain('0 字符');
    // 切网格视图 → 网格卡 footer 同式 false 臂
    const gridBtn = document.querySelector('button[title="网格视图"]') as HTMLButtonElement;
    fireEvent.click(gridBtn);
    expect(document.querySelectorAll('h3.text-lg.font-bold').length).toBe(3);
    expect(document.body.textContent).toContain('0 字符');
  });

  it('下载失败非 Error reject→「下载失败: 未知错误」（L176 cond false 臂）', async () => {
    await mountFound();
    const logSpy = console.log as ReturnType<typeof vi.spyOn>;
    pptCtl.downloadPPT = vi.fn(async () => {
      throw 'plain-string-failure'; // 非 Error → 「未知错误」兜底臂
    });
    fireEvent.click(screen.getByText('下载'));
    await act(async () => {});
    expect(logSpy).toHaveBeenCalledWith('ERROR: 下载失败: 未知错误');
  });

  it('AI 建议失败非 Error reject→「获取建议失败: 未知错误」（L238 cond false 臂）', async () => {
    await mountFound();
    const logSpy = console.log as ReturnType<typeof vi.spyOn>;
    pptCtl.analyzePPT = vi.fn(async () => {
      throw 42; // 非 Error → 「未知错误」兜底臂
    });
    fireEvent.click(document.querySelector('button[title="AI优化建议"]') as HTMLButtonElement);
    await act(async () => {});
    expect(logSpy).toHaveBeenCalledWith('ERROR: 获取建议失败: 未知错误');
  });

  it('无 q id 命中→分享钮 no-op（L185 shareLink false 臂）', async () => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: vi.fn(async () => {}) }, configurable: true });
    await mountFound('ppt-1', ''); // 仅 id：挂载链 q 缺席 → shareLink 恒空串
    const writeSpy = navigator.clipboard.writeText as ReturnType<typeof vi.fn>;
    fireEvent.click(screen.getByText('分享'));
    expect(writeSpy).not.toHaveBeenCalled();
    expect(screen.queryByText('已复制')).not.toBeInTheDocument();
  });

  it('系统深色偏好→spinner/空态 dark 双臂（L257/L274 cond dark 臂）', async () => {
    stubMatchMedia(true); // prefers-color-scheme: dark
    navCtl.params = new URLSearchParams();
    pptCtl.getPPTs = vi.fn(() => []);
    pptCtl.generateAISlides = vi.fn(async () => []);
    render(<PPTResultPage />);
    await act(async () => {});
    // 空 id 空 q：spinner（挂载期 dark 臂）→ setIsLoading(false) → 空态 dark 臂
    expect(screen.getByText('未找到PPT')).toBeInTheDocument();
    const emptyWrap = screen.getByText('未找到PPT').closest('.min-h-screen')!;
    expect(emptyWrap.className).toContain('bg-gray-900');
  });

  it('翻页边界守卫+prev 非零位样式臂+网格非选中卡臂（L146/L257/L274）', async () => {
    stubScroll();
    await mountFound();
    expect(document.body.textContent).toContain('1 / 3');
    const prevBtn = navBtn('chevron-left');
    const nextBtn = navBtn('chevron-right');
    // 越界守卫臂 A：首张 prev 禁用位点击 → index<0 false 臂 → 不变页
    fireEvent.click(prevBtn);
    expect(document.body.textContent).toContain('1 / 3');
    // prev 非零位样式臂（L257 cond 非 0 臂）
    fireEvent.click(nextBtn);
    expect(document.body.textContent).toContain('2 / 3');
    expect(prevBtn.disabled).toBe(false);
    fireEvent.click(prevBtn);
    expect(document.body.textContent).toContain('1 / 3');
    // 越界守卫臂 B：末张 next 禁用位点击 → index>=length false 臂 → 不变页
    fireEvent.click(nextBtn);
    fireEvent.click(nextBtn);
    expect(document.body.textContent).toContain('3 / 3');
    fireEvent.click(nextBtn);
    expect(document.body.textContent).toContain('3 / 3');
    // 网格非选中卡臂（L274 cond false 臂）：非活动卡无 ring，点选迁移
    const gridBtn = document.querySelector('button[title="网格视图"]') as HTMLButtonElement;
    fireEvent.click(gridBtn);
    const gridCards = document.querySelectorAll('.ring-offset-2');
    expect(gridCards.length).toBe(1); // 仅活动卡带 ring
    const card2 = Array.from(document.querySelectorAll('main .grid h3')).find(
      (h) => h.textContent === '原理',
    )!.closest('.transform') as HTMLElement;
    expect((card2 as HTMLElement).className).not.toContain('ring-2');
    fireEvent.click(card2);
    expect((card2 as HTMLElement).className).toContain('ring-2');
  });
});

/* ══════════════ history ══════════════ */

import HistoryPage from '../history/page';

async function mountHistory(recs?: RecognitionStub[]) {
  render(<HistoryPage />);
  await act(async () => {});
  expect(screen.getByText('历史记录')).toBeInTheDocument();
  return recs ?? [];
}

describe('HistoryPage W37 死档翻转+余臂', () => {
  it('idle 点卡不选中（L414 false 臂）：无 ring 无删除钮', async () => {
    stubVibrate();
    await mountHistory();
    const card = screen.getByText('人工智能发展趋势').closest('.rounded-2xl')!;
    fireEvent.click(card);
    expect(card.className).not.toContain('ring-2');
    expect(screen.queryByText(/^删除 \(/)).not.toBeInTheDocument();
  });

  it('pointermove 未按下 no-op+左滑 120 落窗不进选择（L167/L177 fall-through 臂）', async () => {
    stubVibrate();
    await mountHistory();
    const container = screen.getByText('历史记录').closest('.min-h-screen')!;
    // 未按下直接 move：isPointerDown false 早退臂 → 无任何副作用
    fireEvent.pointerMove(container, { pointerId: 1, clientX: 240, clientY: 300 });
    expect(navCtl.back).not.toHaveBeenCalled();
    expect(handBadge()).toBeNull();
    // 左滑 120（>100 但 ≤150）：进外层不进内层 fall-through 臂 → 不进选择模式
    fireEvent.pointerDown(container, { pointerId: 1, clientX: 400, clientY: 300 });
    fireEvent.pointerMove(container, { pointerId: 1, clientX: 280, clientY: 300 });
    expect(handBadge()).not.toBeNull(); // swipe 蓝标在（down 置位）
    fireEvent.pointerUp(container, { pointerId: 1, clientX: 280, clientY: 300 });
    const card = screen.getByText('人工智能发展趋势').closest('.rounded-2xl')!;
    fireEvent.click(card);
    expect(card.className).not.toContain('ring-2');
    expect(screen.queryByText(/^删除 \(/)).not.toBeInTheDocument();
  });

  it('onend 接线红标熄（L218 onStopped 位首采）', async () => {
    stubVibrate();
    const recs = installSpeechRecognition();
    await mountHistory(recs);
    fireEvent.click(document.querySelector('.lucide-mic')!.closest('button')!);
    expect(recs[0].started).toBe(1);
    expect(micBadge()).not.toBeNull(); // onstart → 红标显
    await act(async () => {
      recs[0].onend?.(); // onend → onStopped → setIsListening(false)
    });
    expect(micBadge()).toBeNull(); // 红标熄
    expect(document.querySelectorAll('.animate-voice-wave').length).toBe(0);
  });

  it('时钟推移 +8 天→formatTime ≥7d toLocaleDateString 档（L280 false→L281 数据臂翻转）', async () => {
    stubVibrate();
    await mountHistory();
    // 挂载锚定 fake now：最老条目（2 天前）落 days<7 臂
    expect(document.body.textContent).toContain('2天前');
    expect(document.body.textContent).not.toContain('10天前');
    // 推移 +8 天：2 天前条目龄变 10 天 ≥7 → toLocaleDateString 档
    vi.setSystemTime(new Date('2026-12-25T12:00:00'));
    const input = document.querySelector('input[type="text"]') as HTMLInputElement;
    await act(async () => {
      fireEvent.change(input, { target: { value: 'PPT' } }); // 状态变更驱动重渲染（过滤命中最老条目）
    });
    const oldestCard = screen.getByText('技术分享PPT').closest('.rounded-2xl')!;
    const text = oldestCard.textContent ?? '';
    expect(text).toContain('2026'); // 绝对日期态（zh/en locale 均含年份）
    expect(text).not.toMatch(/分钟前|小时前|天前/);
    // 搜索过滤联动正常（标题/标签含 PPT 的条目 1 条）
    expect(screen.getByText('1 条记录')).toBeInTheDocument();
  });
});

/* ══════════════ generate/poster ══════════════ */

import PosterGeneratorPage from '../generate/poster/page';

function posterBg() {
  return (document.querySelector('.shadow-2xl') as HTMLElement | null)?.style.background ?? '';
}

function selectedCard(name: string) {
  const el = Array.from(screen.getAllByText(name)).find((n) => n.closest('.cursor-pointer'));
  if (!el) throw new Error(`selectedCard: ${name} 无模板卡命中`);
  return el.closest('.cursor-pointer')!;
}

async function mountPoster(q?: string) {
  navCtl.params = q ? new URLSearchParams({ q }) : new URLSearchParams();
  installSpeechRecognition();
  render(<PosterGeneratorPage />);
  await act(async () => {
    await vi.advanceTimersByTimeAsync(2100);
  });
}

describe('PosterGeneratorPage W37 余臂+重订阅触发臂', () => {
  it('无 q→query 空串+标题回退「标题文字」+默认模板（L28/L71 || false 双臂）', async () => {
    stubVibrate();
    await mountPoster(); // 无 q 参数
    expect(screen.getByText('海报设计器')).toBeInTheDocument();
    // 预览标题 = query || "标题文字" false 臂回退值
    const previewH1 = document.querySelector('.shadow-2xl h1')!;
    expect(previewH1.textContent).toBe('标题文字');
    // 中性（无 q）→ 不命中关键词 → 默认模板[0]
    expect(posterBg()).toBe('linear-gradient(135deg, rgb(102, 126, 234) 0%, rgb(118, 75, 162) 100%)');
  });

  it('小幅滑动 no-op（L125 |dx|>100 false 臂）+未按下 move 早退（L125 !isPointerDown true 臂）', async () => {
    const vibrate = stubVibrate();
    await mountPoster('商务专业'); // 模板变更触发 gesture effect 重订阅挂监听
    expect(posterBg()).toBe('linear-gradient(135deg, rgb(79, 172, 254) 0%, rgb(0, 242, 254) 100%)');
    const container = screen.getByText('海报设计器').closest('.min-h-screen')!;
    // 未按下直接 move：!isPointerDown true 早退臂 → 无副作用
    fireEvent.pointerMove(container, { pointerId: 1, clientX: 450, clientY: 300 });
    expect(vibrate).not.toHaveBeenCalled();
    // |dx|=50 ≤100：外层 false 臂 → 模板不变+无触感
    fireEvent.pointerDown(container, { pointerId: 1, clientX: 400, clientY: 300 });
    fireEvent.pointerMove(container, { pointerId: 1, clientX: 450, clientY: 300 });
    expect(posterBg()).toBe('linear-gradient(135deg, rgb(79, 172, 254) 0%, rgb(0, 242, 254) 100%)');
    expect(vibrate).not.toHaveBeenCalled();
    fireEvent.pointerUp(container, { pointerId: 1, clientX: 450, clientY: 300 });
  });

  it('左滑末张边界+右滑首张边界（L137/L133 currentIndex 边界 false 臂）', async () => {
    const vibrate = stubVibrate();
    await mountPoster('商务专业'); // 初始模板[2] 商务专业
    const container = screen.getByText('海报设计器').closest('.min-h-screen')!;
    // 左滑 -120：商务专业(2)→活动宣传(3)
    fireEvent.pointerDown(container, { pointerId: 1, clientX: 400, clientY: 300 });
    fireEvent.pointerMove(container, { pointerId: 1, clientX: 280, clientY: 300 });
    expect(posterBg()).toBe('linear-gradient(135deg, rgb(67, 233, 123) 0%, rgb(56, 249, 215) 100%)');
    expect(vibrate).toHaveBeenCalledWith(100);
    // 左滑再 -120：已末张(3) → currentIndex<length-1 false 臂 → 不变+无触感
    fireEvent.pointerDown(container, { pointerId: 1, clientX: 400, clientY: 300 });
    fireEvent.pointerMove(container, { pointerId: 1, clientX: 280, clientY: 300 });
    expect(posterBg()).toBe('linear-gradient(135deg, rgb(67, 233, 123) 0%, rgb(56, 249, 215) 100%)');
    expect(vibrate).toHaveBeenCalledTimes(1);
    // 直点首卡 现代简约(0) → 右滑 +120：currentIndex>0 false 臂 → 不变+无触感
    fireEvent.click(selectedCard('现代简约'));
    expect(posterBg()).toBe('linear-gradient(135deg, rgb(102, 126, 234) 0%, rgb(118, 75, 162) 100%)');
    fireEvent.pointerDown(container, { pointerId: 1, clientX: 400, clientY: 300 });
    fireEvent.pointerMove(container, { pointerId: 1, clientX: 520, clientY: 300 });
    expect(posterBg()).toBe('linear-gradient(135deg, rgb(102, 126, 234) 0%, rgb(118, 75, 162) 100%)');
    expect(vibrate).toHaveBeenCalledTimes(1);
    fireEvent.pointerUp(container, { pointerId: 1, clientX: 520, clientY: 300 });
  });

  it('语音边界：末张「下一个」no-op+首张「上一个」no-op+未识别命令全链 miss（L181/L186/L195 false 臂）', async () => {
    stubVibrate();
    const recs = installSpeechRecognition();
    navCtl.params = new URLSearchParams({ q: '商务专业' });
    render(<PosterGeneratorPage />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2100);
    });
    expect(posterBg()).toBe('linear-gradient(135deg, rgb(79, 172, 254) 0%, rgb(0, 242, 254) 100%)');
    let rec = recs[recs.length - 1];
    await sayCommand(rec, '下一个模板'); // (2)→(3)
    expect(posterBg()).toBe('linear-gradient(135deg, rgb(67, 233, 123) 0%, rgb(56, 249, 215) 100%)');
    rec = recs[recs.length - 1]; // 模板变更即重订阅（W36 铁律）
    await sayCommand(rec, '下一个模板'); // 已末张 → L181 false 臂 → 不变
    expect(posterBg()).toBe('linear-gradient(135deg, rgb(67, 233, 123) 0%, rgb(56, 249, 215) 100%)');
    // 直点首卡(0) → 再验证首张「上一个模板」no-op
    fireEvent.click(selectedCard('现代简约'));
    rec = recs[recs.length - 1];
    await sayCommand(rec, '上一个模板'); // 已首张 → L186 false 臂 → 不变
    expect(posterBg()).toBe('linear-gradient(135deg, rgb(102, 126, 234) 0%, rgb(118, 75, 162) 100%)');
    // 未识别命令：全链 includes miss → 恒不变（L195 false 臂在链内）
    rec = recs[recs.length - 1];
    await sayCommand(rec, '今天天气不错');
    expect(posterBg()).toBe('linear-gradient(135deg, rgb(102, 126, 234) 0%, rgb(118, 75, 162) 100%)');
    expect(navCtl.back).not.toHaveBeenCalled();
  });

  it('中性 q 手势监听不挂载登记面锁定+模板卡点击重订阅触发臂（W36 结构登记翻转）', async () => {
    stubVibrate();
    await mountPoster('量子计算'); // 中性 q → 模板恒等无重订阅
    const container = screen.getByText('海报设计器').closest('.min-h-screen')!;
    // 登记面：监听未挂载 → pointerdown 不触发任何手势态
    fireEvent.pointerDown(container, { pointerId: 1, clientX: 400, clientY: 300 });
    expect(handBadge()).toBeNull(); // 监听缺位 → gestureMode 不置位
    fireEvent.pointerUp(container, { pointerId: 1, clientX: 400, clientY: 300 });
    // 模板卡点击 → selectedTemplate 变更 → gesture effect 重订阅 → 监听挂载
    fireEvent.click(selectedCard('创意艺术'));
    expect(posterBg()).toBe('linear-gradient(135deg, rgb(240, 147, 251) 0%, rgb(245, 87, 108) 100%)');
    // 重订阅触发臂：pointerdown 生效 → swipe 态 → Hand 蓝标显
    fireEvent.pointerDown(container, { pointerId: 1, clientX: 400, clientY: 300 });
    expect(handBadge()).not.toBeNull();
    // 左滑 -120 → 创意艺术(1)→商务专业(2)+触感（左滑=下一张）
    fireEvent.pointerMove(container, { pointerId: 1, clientX: 280, clientY: 300 });
    expect(posterBg()).toBe('linear-gradient(135deg, rgb(79, 172, 254) 0%, rgb(0, 242, 254) 100%)');
    fireEvent.pointerUp(container, { pointerId: 1, clientX: 280, clientY: 300 });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(310);
    });
    expect(handBadge()).toBeNull(); // up→300ms idle 复位
  });
});
