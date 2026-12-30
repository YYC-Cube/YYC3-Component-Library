/**
 * @file w36-pages-deep.test.tsx
 * @description 批次③W36 波长臂三——generate/poster 27.3S 与 history 46.9S
 *   深驱续采（W35 输入清单③：w24 冒烟仅 spinner/加载面——本批主渲染面+
 *   手势/语音/过滤交互臂首采）：
 *   【generate/poster】①q 智能选模板四臂（商务/活动/创意/中性默认——L94-99
 *   全分支）；②工具栏三模式切换+返回（template/content/preview+ArrowLeft）；
 *   ③模板卡直点 ring 迁移+内容四字段编辑联动海报预览（L208-213 updateContent
 *   全字段）；④手势链全臂（down→swipe 蓝标/右滑上一模板 hapticFeedback/
 *   左滑下一模板/下滑 content/上滑 preview/up→300ms idle——L113-164）；
 *   ⑤语音链全命令（下一个/上一个模板+预览/编辑/模板选择模式+返回 back+
 *   onstart 红标显+unmount stop——L174-205，W35 onend 接线新语义）。
 *   【history】⑥五条记录渲染+类型四色图标+排序+返回；⑦过滤矩阵（type 四档/
 *   timeRange 三档 today/week/month/收藏 toggle/搜索 title|content|tag 三路+
 *   空态——L106-148）；⑧语音搜索（mic 钮→start→红波纹→transcript→searchQuery
 *   联动——L213-222）；⑨收藏 toggle stopPropagation+hapticFeedback（L226-229）；
 *   ⑩左滑选择模式→卡片点选双向→删除（1→2→1→删除 4 条+hapticFeedback 数组
 *   pattern——L232-236/L413-423）；⑪手势（右滑 back/下滑 reload 桩/上滑聚焦
 *   搜索框/up idle——L151-210）。
 *   【登记维持·不攻坚】formatTime >=7d toLocaleDateString 档（L281——mock
 *   数据集最大 2 天，数据级不可达）；getTypeIcon/getTypeColor default 档
 *   （L250/L266——五条记录 type 全有名值，数据级 fallback 臂）；generate/
 *   poster 中性 q 手势监听不挂载（gesture effect 依赖 selectedTemplate 变更
 *   重订阅，中性模板恒等——结构登记，本批手势用例用商务 q 触发重订阅）。
 *   【W36 源清登记翻转】poster-result showSettings 死状态（W35 真发现）与
 *   页底死横幅（W34/W35 登记）本批删除+源内注记——w34-poster-b L237 toggle
 *   用例与 w35-poster-c L83 齿轮用例语义翻转（钮存 state 删，点击恒 no-op
 *   无渲染分支可观察）。
 *   手法库复用：next/navigation 稳定单例（W25）+SpeechRecognition 类桩全链
 *   （W32/W33——真 voiceUtils 服务层驱动，W35 onstart/onend 位语义）+
 *   navigator.vibrate 桩（w34-ppt-b 同式）+location.reload defineProperty 桩
 *   （pages-w24-deep-auth）+fake timers 固定 now（过滤时间档防午夜翻窗）+
 *   fireEvent.pointer 三件套（w34-ppt-b）。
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
  usePathname: () => '/w36-pages-deep',
  useSearchParams: () => navCtl.params,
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

function posterBg() {
  return (document.querySelector('.shadow-2xl') as HTMLElement | null)?.style.background ?? '';
}

function selectedCard(name: string) {
  // 海报预览 h1 文本=query（可能与模板卡同名）——取 cursor-pointer 侧唯一命中
  const el = Array.from(screen.getAllByText(name)).find((n) => n.closest('.cursor-pointer'));
  if (!el) throw new Error(`selectedCard: ${name} 无模板卡命中`);
  return el.closest('.cursor-pointer')!;
}

function stubVibrate() {
  const vibrate = vi.fn();
  vi.stubGlobal('navigator', Object.create(navigator, { vibrate: { value: vibrate, writable: true, configurable: true } }));
  return vibrate;
}

/* ══════════════ generate/poster ══════════════ */

import PosterGeneratorPage from '../generate/poster/page';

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
  // 固定 fake now（history 过滤时间档防午夜翻窗；poster init 2s 计时同链）
  vi.useFakeTimers({ now: new Date('2026-12-17T12:00:00'), shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
});

async function mountPoster(q: string, recs?: RecognitionStub[]) {
  navCtl.params = new URLSearchParams({ q });
  installSpeechRecognition();
  render(<PosterGeneratorPage />);
  await act(async () => {
    await vi.advanceTimersByTimeAsync(2100);
  });
  if (recs) return recs;
  return [];
}

describe('PosterGeneratorPage q 智能选模板四臂（W36 首采 L94-99）', () => {
  // jsdom 内联样式将 hex 色规范化为 rgb()——断言用规范化形态
  it.each([
    ['商务专业', 'linear-gradient(135deg, rgb(79, 172, 254) 0%, rgb(0, 242, 254) 100%)'],
    ['活动宣传', 'linear-gradient(135deg, rgb(67, 233, 123) 0%, rgb(56, 249, 215) 100%)'],
    ['创意艺术', 'linear-gradient(135deg, rgb(240, 147, 251) 0%, rgb(245, 87, 108) 100%)'],
    ['量子计算', 'linear-gradient(135deg, rgb(102, 126, 234) 0%, rgb(118, 75, 162) 100%)'], // 中性→默认模板[0]
  ])('q=%s→模板 bg=%s（L94-99 分支）', async (q, expectedBg) => {
    stubVibrate();
    await mountPoster(q);
    expect(screen.getByText('海报设计器')).toBeInTheDocument(); // 主面（非 spinner）
    expect(posterBg()).toBe(expectedBg);
  });
});

describe('PosterGeneratorPage 工具栏+模板卡+内容编辑（W36 首采）', () => {
  it('三模式切换+返回+模板卡 ring 迁移（L241/L251/L261/L269/L302）', async () => {
    stubVibrate();
    await mountPoster('商务专业');
    // 返回
    fireEvent.click(document.querySelector('.lucide-arrow-left')!.closest('button')!);
    expect(navCtl.back).toHaveBeenCalled();
    // content 模式
    fireEvent.click(document.querySelector('svg.lucide-type')!.closest('button')!);
    expect(screen.getByText('编辑内容')).toBeInTheDocument();
    // preview 模式：侧栏隐藏
    fireEvent.click(document.querySelector('main svg.lucide-eye, .lucide-eye')!.closest('button')!);
    expect(screen.queryByText('编辑内容')).not.toBeInTheDocument();
    // template 模式复原（lucide Layout 图标类=panels-top-left，实证非 layout）
    fireEvent.click(document.querySelector('svg.lucide-panels-top-left')!.closest('button')!);
    expect(screen.getByText('选择模板')).toBeInTheDocument();
    // 模板卡直点→ring 迁移
    fireEvent.click(selectedCard('创意艺术'));
    expect(selectedCard('创意艺术').className).toContain('ring-2');
    expect(selectedCard('商务专业').className).not.toContain('ring-2');
    expect(posterBg()).toBe('linear-gradient(135deg, rgb(240, 147, 251) 0%, rgb(245, 87, 108) 100%)');
  });

  it('内容四字段编辑联动海报预览（L208-213 updateContent 全字段）', async () => {
    stubVibrate();
    await mountPoster('商务专业');
    fireEvent.click(document.querySelector('svg.lucide-type')!.closest('button')!);
    const titleInput = screen.getByPlaceholderText('输入标题...');
    const subtitleInput = screen.getByPlaceholderText('输入副标题...');
    const descArea = screen.getByPlaceholderText('输入描述内容...');
    const ctaInput = screen.getByPlaceholderText('输入行动号召...');
    await act(async () => {
      fireEvent.change(titleInput, { target: { value: '量子海报' } });
      fireEvent.change(subtitleInput, { target: { value: '量子的世界' } });
      fireEvent.change(descArea, { target: { value: '叠加与纠缠的视觉化' } });
      fireEvent.change(ctaInput, { target: { value: '立即探索' } });
    });
    // 断言域化到海报预览容器（输入控件 value 同名文本并存，getByText 会多命中）
    const posterText = document.querySelector('.shadow-2xl')!.textContent;
    expect(posterText).toContain('量子海报');
    expect(posterText).toContain('量子的世界');
    expect(posterText).toContain('叠加与纠缠的视觉化');
    expect(posterText).toContain('立即探索');
  });
});

describe('PosterGeneratorPage 手势链+语音链（W36 首采）', () => {
  it('手势全臂：蓝标/右滑上一/左滑下一（hapticFeedback）/下滑 content/上滑 preview/up idle', async () => {
    const vibrate = stubVibrate();
    await mountPoster('商务专业'); // 模板变更触发 gesture effect 重订阅挂监听
    const container = screen.getByText('海报设计器').closest('.min-h-screen')!;
    // down→swipe 蓝标
    fireEvent.pointerDown(container, { pointerId: 1, clientX: 400, clientY: 300 });
    expect(handBadge()).not.toBeNull();
    // 右滑 +120：商务专业(2)→创意艺术(1)+hapticFeedback(100)
    fireEvent.pointerMove(container, { pointerId: 1, clientX: 520, clientY: 300 });
    expect(posterBg()).toBe('linear-gradient(135deg, rgb(240, 147, 251) 0%, rgb(245, 87, 108) 100%)');
    expect(vibrate).toHaveBeenCalledWith(100);
    // up→300ms idle
    fireEvent.pointerUp(container, { pointerId: 1, clientX: 520, clientY: 300 });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(310);
    });
    expect(handBadge()).toBeNull();
    // 左滑 -120：创意艺术(1)→商务专业(2)
    fireEvent.pointerDown(container, { pointerId: 1, clientX: 400, clientY: 300 });
    fireEvent.pointerMove(container, { pointerId: 1, clientX: 280, clientY: 300 });
    expect(posterBg()).toBe('linear-gradient(135deg, rgb(79, 172, 254) 0%, rgb(0, 242, 254) 100%)');
    fireEvent.pointerUp(container, { pointerId: 1, clientX: 280, clientY: 300 });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(310);
    });
    // 下滑 +120→content 模式
    fireEvent.pointerDown(container, { pointerId: 1, clientX: 400, clientY: 300 });
    fireEvent.pointerMove(container, { pointerId: 1, clientX: 400, clientY: 420 });
    expect(screen.getByText('编辑内容')).toBeInTheDocument();
    fireEvent.pointerUp(container, { pointerId: 1, clientX: 400, clientY: 420 });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(310);
    });
    // 上滑 -120→preview 模式（侧栏隐藏）
    fireEvent.pointerDown(container, { pointerId: 1, clientX: 400, clientY: 300 });
    fireEvent.pointerMove(container, { pointerId: 1, clientX: 400, clientY: 180 });
    expect(screen.queryByText('编辑内容')).not.toBeInTheDocument();
    fireEvent.pointerUp(container, { pointerId: 1, clientX: 400, clientY: 180 });
  });

  it('语音链全命令+onstart 红标显+unmount stop（W35 接线新语义锁）', async () => {
    const vibrate = stubVibrate();
    const recs = installSpeechRecognition();
    navCtl.params = new URLSearchParams({ q: '商务专业' });
    render(<PosterGeneratorPage />);
    // mount 即 start（spinner 态 effect 已注册）→onstart→红标显
    await act(async () => {});
    expect(recs.length).toBeGreaterThanOrEqual(1);
    expect(recs[0].started).toBe(1);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2100);
    });
    expect(micBadge()).not.toBeNull();
    const container = screen.getByText('海报设计器').closest('.min-h-screen')!;
    // 模板变更后语音 effect 重订阅：末位实例为活动实例
    let rec = recs[recs.length - 1];
    await sayCommand(rec, '下一个模板'); // 商务专业(2)→活动宣传(3)
    expect(posterBg()).toBe('linear-gradient(135deg, rgb(67, 233, 123) 0%, rgb(56, 249, 215) 100%)');
    // 模板命令相对实例闭包序——模板变更即重订阅，命令前须重取末位活动实例
    rec = recs[recs.length - 1];
    await sayCommand(rec, '上一个模板'); // 活动宣传(3)→商务专业(2)
    expect(posterBg()).toBe('linear-gradient(135deg, rgb(79, 172, 254) 0%, rgb(0, 242, 254) 100%)');
    rec = recs[recs.length - 1];
    await sayCommand(rec, '预览模式');
    expect(screen.queryByText('选择模板')).not.toBeInTheDocument();
    await sayCommand(rec, '编辑模式');
    expect(screen.getByText('编辑内容')).toBeInTheDocument();
    await sayCommand(rec, '模板选择');
    expect(screen.getByText('选择模板')).toBeInTheDocument();
    await sayCommand(rec, '返回');
    expect(navCtl.back).toHaveBeenCalled();
    // unmount→stop（W35 onend 接线：onStopped 落 onend 位）
    const active = recs[recs.length - 1];
    cleanup();
    expect(active.stopped).toBeGreaterThanOrEqual(1);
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

describe('HistoryPage 渲染+过滤矩阵（W36 首采）', () => {
  it('五条记录+类型四色图标+最新序+返回钮（L239-268/L291）', async () => {
    stubVibrate();
    await mountHistory();
    expect(screen.getByText('5 条记录')).toBeInTheDocument();
    // 最新优先：30 分钟前条目居首（1 天/2 天前条目居后）
    const cardTitles = Array.from(document.querySelectorAll('h3.text-lg')).map((h) => h.textContent);
    expect(cardTitles).toEqual([
      '人工智能发展趋势',
      '机器学习思维导图',
      '与AI助手讨论编程',
      '深度学习学习路径',
      '技术分享PPT',
    ]);
    // 类型四档图标（search/generate/chat/learn 各有名值档）
    expect(document.querySelector('svg.lucide-search')).not.toBeNull();
    expect(document.querySelector('svg.lucide-star')).not.toBeNull();
    expect(document.querySelector('svg.lucide-mic')).not.toBeNull();
    expect(document.querySelector('svg.lucide-calendar')).not.toBeNull();
    // 时间档：分钟前/小时前/天前（>=7d toLocaleDateString 档数据级不可达登记）
    expect(document.body.textContent).toContain('30分钟前');
    expect(document.body.textContent).toContain('2小时前');
    expect(document.body.textContent).toContain('1天前');
    // 返回
    fireEvent.click(document.querySelector('.lucide-arrow-left')!.closest('button')!);
    expect(navCtl.back).toHaveBeenCalled();
  });

  it('过滤矩阵：type 四档+timeRange 三档+收藏 toggle+搜索三路+空态（L106-148）', async () => {
    stubVibrate();
    await mountHistory();
    const selects = document.querySelectorAll('select');
    const typeSelect = selects[0];
    const timeSelect = selects[1];
    // type 过滤（L106-107）
    await act(async () => {
      fireEvent.change(typeSelect, { target: { value: 'chat' } });
    });
    expect(screen.getByText('1 条记录')).toBeInTheDocument();
    await act(async () => {
      fireEvent.change(typeSelect, { target: { value: 'generate' } });
    });
    expect(screen.getByText('2 条记录')).toBeInTheDocument();
    await act(async () => {
      fireEvent.change(typeSelect, { target: { value: 'all' } });
    });
    // timeRange 三档（L112-127；固定 fake now 12:00 防午夜翻窗）
    await act(async () => {
      fireEvent.change(timeSelect, { target: { value: 'today' } });
    });
    expect(screen.getByText('3 条记录')).toBeInTheDocument();
    await act(async () => {
      fireEvent.change(timeSelect, { target: { value: 'week' } });
    });
    expect(screen.getByText('5 条记录')).toBeInTheDocument();
    await act(async () => {
      fireEvent.change(timeSelect, { target: { value: 'month' } });
    });
    expect(screen.getByText('5 条记录')).toBeInTheDocument();
    await act(async () => {
      fireEvent.change(timeSelect, { target: { value: 'all' } });
    });
    // 收藏 toggle（L130-131/L384）——5 条中 isFavorite 3 条
    fireEvent.click(screen.getByText('收藏'));
    expect(screen.getByText('3 条记录')).toBeInTheDocument();
    fireEvent.click(screen.getByText('收藏'));
    expect(screen.getByText('5 条记录')).toBeInTheDocument();
    // 搜索三路：title 命中/tag 命中/content 命中/无命中空态（L135-142/L399-404）
    // （tag 路用「教育」——仅 item 2 tags 含有，title/content 不含，证 tag 路径）
    const searchInput = screen.getByPlaceholderText('搜索历史记录...');
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: '机器学习' } }); // title
    });
    expect(screen.getByText('1 条记录')).toBeInTheDocument();
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: '教育' } }); // tag（'AI' 会双中——item1/item3 均含 ai 子串，不取）
    });
    expect(screen.getByText('1 条记录')).toBeInTheDocument();
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: 'Python' } }); // content
    });
    expect(screen.getByText('1 条记录')).toBeInTheDocument();
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: '不存在的内容xyz' } });
    });
    expect(screen.getByText('暂无历史记录')).toBeInTheDocument();
  });

  it('语音搜索：mic 钮→start→红波纹+transcript→searchQuery 联动（L213-222）', async () => {
    stubVibrate();
    const recs = installSpeechRecognition();
    await mountHistory(recs);
    fireEvent.click(document.querySelector('.lucide-mic')!.closest('button')!);
    expect(recs[0].started).toBe(1); // start→onstart
    // 红波纹（isListening 搜索框内三柱）+角标红 mic
    expect(document.querySelectorAll('.animate-voice-wave').length).toBe(3);
    expect(micBadge()).not.toBeNull();
    await sayCommand(recs[0], '思维导图');
    expect(screen.getByText('1 条记录')).toBeInTheDocument();
  });

  it('收藏 toggle：stopPropagation+hapticFeedback(100)（L226-229/L431-433）', async () => {
    const vibrate = stubVibrate();
    await mountHistory();
    // 首卡（人工智能发展趋势，isFavorite=true）星钮点击→翻转 false
    const firstCard = screen.getByText('人工智能发展趋势').closest('.rounded-2xl')!;
    const starBtn = firstCard.querySelector('button')!;
    fireEvent.click(starBtn);
    expect(vibrate).toHaveBeenCalledWith(100);
    // 收藏过滤→剩 2 条（3-1）
    fireEvent.click(screen.getByText('收藏'));
    expect(screen.getByText('2 条记录')).toBeInTheDocument();
  });

  it('左滑选择模式→卡片点选双向→删除链（L232-236/L413-423/L303）', async () => {
    const vibrate = stubVibrate();
    await mountHistory();
    const container = screen.getByText('历史记录').closest('.min-h-screen')!;
    // 左滑 -160（|deltaX|>100 且 >150）→select 模式
    fireEvent.pointerDown(container, { pointerId: 1, clientX: 400, clientY: 300 });
    fireEvent.pointerMove(container, { pointerId: 1, clientX: 240, clientY: 300 });
    expect(handBadge()).not.toBeNull();
    fireEvent.pointerUp(container, { pointerId: 1, clientX: 240, clientY: 300 });
    // 卡片点选：选 2 张
    const card1 = screen.getByText('人工智能发展趋势').closest('.rounded-2xl')!;
    const card2 = screen.getByText('机器学习思维导图').closest('.rounded-2xl')!;
    fireEvent.click(card1);
    expect(screen.getByText('删除 (1)')).toBeInTheDocument();
    expect(card1.className).toContain('ring-2');
    fireEvent.click(card2);
    expect(screen.getByText('删除 (2)')).toBeInTheDocument();
    // 再点 card2→反选（L416-417 delete 臂）
    fireEvent.click(card2);
    expect(screen.getByText('删除 (1)')).toBeInTheDocument();
    // 删除→4 条记录+hapticFeedback([100,100])+删除钮消失+反选集清空
    fireEvent.click(screen.getByText('删除 (1)'));
    expect(vibrate).toHaveBeenCalledWith([100, 100]);
    expect(screen.getByText('4 条记录')).toBeInTheDocument();
    expect(screen.queryByText(/^删除 \(/)).not.toBeInTheDocument();
  });

  it('手势：右滑 back+下滑 reload 桩+上滑聚焦搜索框+up idle（L151-210）', async () => {
    stubVibrate();
    const reload = vi.fn();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...window.location, reload },
    });
    await mountHistory();
    const container = screen.getByText('历史记录').closest('.min-h-screen')!;
    // 右滑 +120→back
    fireEvent.pointerDown(container, { pointerId: 1, clientX: 400, clientY: 300 });
    fireEvent.pointerMove(container, { pointerId: 1, clientX: 520, clientY: 300 });
    expect(navCtl.back).toHaveBeenCalled();
    fireEvent.pointerUp(container, { pointerId: 1, clientX: 520, clientY: 300 });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(310);
    });
    // 下滑 +120→reload
    fireEvent.pointerDown(container, { pointerId: 1, clientX: 400, clientY: 300 });
    fireEvent.pointerMove(container, { pointerId: 1, clientX: 400, clientY: 420 });
    expect(reload).toHaveBeenCalled();
    fireEvent.pointerUp(container, { pointerId: 1, clientX: 400, clientY: 420 });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(310);
    });
    expect(handBadge()).toBeNull();
    // 上滑 -120→聚焦搜索框（L190）
    fireEvent.pointerDown(container, { pointerId: 1, clientX: 400, clientY: 300 });
    fireEvent.pointerMove(container, { pointerId: 1, clientX: 400, clientY: 180 });
    expect(document.activeElement).toBe(screen.getByPlaceholderText('搜索历史记录...'));
    fireEvent.pointerUp(container, { pointerId: 1, clientX: 400, clientY: 180 });
  });
});
