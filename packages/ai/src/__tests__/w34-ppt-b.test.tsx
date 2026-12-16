/**
 * @file w34-ppt-b.test.tsx
 * @description 批次③W34 波长臂二 C——PPTGeneratorPage B 面（W33 81.6S/69.3B——
 *   手势面纵向/双指与语音编辑链未触）：
 *   ①右滑上一张（deltaX>+100 且 currentSlide>0——L130-133 W33 仅左滑臂）+右滑
 *   首张越界不回退（currentSlide>0 false 臂）+左滑末张越界不前进（L193 false
 *   侧对偶）。
 *   ②纵向滑动全臂：下滑退出预览（deltaY>+100→L145）/上滑进入预览（deltaY<
 *   -100→L148）——Eye 绿标+缩略图隐藏/复原双向。
 *   ③双指手势全臂：pointerdown 双指（不同 pointerId）→pinch 模式（蓝 Hand 标）
 *   （L111-115）+双指张开放大 distance>start×1.2→预览 on（L158-159）+捏合缩小
 *   <start×0.8→预览 off（L160-161）。
 *   ④pointerUp 清空→300ms 后 gestureMode idle（蓝 Hand 标退场——L169-171）。
 *   ⑤删除守卫：删至 1 张再点 trash→slides.length<=1 早退（L234——5 连删后守卫
 *   真采+「1 / 1」计数）。
 *   ⑥语音编辑链：'预览模式'→on（L201）/'编辑模式'→off（L203）+越界双臂
 *   （'下一张' 末张 no-op/'上一张' 首张 no-op——L193/197 false 侧）。
 *   ⑦onstart/onend 全链：recognition.start()→isListening Mic 红标显（L208）+
 *   onend→红标退（L209）——W35 onend 接线源修后翻转锁定（单向门缺陷态→
 *   全链双向新语义，见 isListening 全链双向用例注记）。
 *   手法库复用：next/navigation 稳定单例（W25）、SpeechRecognition 类桩全链
 *   （W32/W33）、pointer 三件套+pointerId 扩展（W33 基础上加双指）、fake timers
 *   advanceTimersByTimeAsync。
 *   死臂登记（维持）：L87 query falsy 臂（无 q 参数时仅不生成——页面 spinner
 *   恒挂，无 push 兜底臂；W33 已按生成臂采）+L143 deltaY>0 预览关闭在非预览态
 *   双向幂等（同臂重复采无增量）。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

import { stubResizeObserver, silenceConsole } from '../../../ui/src/__tests__/helpers';

stubResizeObserver();

/* ── next/navigation 稳定桩（W25 单例铁律） ── */
const navCtl = vi.hoisted(() => ({
  push: null as unknown as ReturnType<typeof vi.fn>,
  back: null as unknown as ReturnType<typeof vi.fn>,
  params: null as unknown as URLSearchParams,
  router: null as unknown as Record<string, unknown>,
}));

vi.mock('next/navigation', () => ({
  useRouter: () => navCtl.router,
  usePathname: () => '/w34-ppt-b',
  useSearchParams: () => navCtl.params,
}));

/* ── SpeechRecognition 类桩（W32/W33 全链式——onresult/onstart/onend） ── */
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

async function mountGenerated() {
  const recs = installSpeechRecognition();
  render(<PPTGeneratorPage />);
  await act(async () => {
    await vi.advanceTimersByTimeAsync(3100);
  });
  expect(screen.getByText('1 / 5')).toBeInTheDocument();
  return recs;
}

function gestureContainer() {
  return screen.getByText('量子计算 - 演示文稿').closest('.min-h-screen')!;
}

function micBadge() {
  return document.querySelector('.fixed.bottom-8.right-8 svg.lucide-mic') ?? null;
}

function handBadge() {
  return document.querySelector('.fixed.bottom-8.right-8 svg.lucide-hand') ?? null;
}

function eyeBadge() {
  return document.querySelector('.fixed.bottom-8.right-8 svg.lucide-eye') ?? null;
}

import PPTGeneratorPage from '../generate/ppt/page';
import PptLoading from '../generate/ppt/loading';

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
  navCtl.params = new URLSearchParams({ q: '量子计算' });
  vi.stubGlobal('navigator', Object.create(navigator, { vibrate: { value: vi.fn(), writable: true, configurable: true } }));
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
});

describe('PPTGeneratorPage B 面', () => {
  it('右滑上一张（deltaX>+100 且非首张）+首张右滑越界不回退', async () => {
    await mountGenerated();
    const container = gestureContainer();
    // 先到第 2 张（缩略图直点）
    fireEvent.click(screen.getByText('核心概念').closest('.aspect-video')!);
    expect(screen.getByText('2 / 5')).toBeInTheDocument();
    // 右滑：down(300)→move(460) deltaX=+160>100 → 上一张
    fireEvent.pointerDown(container, { pointerId: 1, clientX: 300, clientY: 300 });
    fireEvent.pointerMove(container, { pointerId: 1, clientX: 460, clientY: 300 });
    expect(screen.getByText('1 / 5')).toBeInTheDocument();
    fireEvent.pointerUp(container, { pointerId: 1, clientX: 460, clientY: 300 });
    // 首张再右滑越界：currentSlide>0 false → 不回退（保持 1/5）
    fireEvent.pointerDown(container, { pointerId: 1, clientX: 300, clientY: 300 });
    fireEvent.pointerMove(container, { pointerId: 1, clientX: 500, clientY: 300 });
    expect(screen.getByText('1 / 5')).toBeInTheDocument();
    fireEvent.pointerUp(container, { pointerId: 1, clientX: 500, clientY: 300 });
  });

  it('左滑末张越界不前进（L134 false 臂）+纵向滑动双向（下退预览/上进预览）', async () => {
    await mountGenerated();
    const container = gestureContainer();
    // 跳到末张（第 5 张缩略图）
    fireEvent.click(screen.getByText('未来展望').closest('.aspect-video')!);
    expect(screen.getByText('5 / 5')).toBeInTheDocument();
    // 左滑越界：currentSlide<length-1 false → 保持 5/5
    fireEvent.pointerDown(container, { pointerId: 1, clientX: 500, clientY: 300 });
    fireEvent.pointerMove(container, { pointerId: 1, clientX: 360, clientY: 300 });
    expect(screen.getByText('5 / 5')).toBeInTheDocument();
    fireEvent.pointerUp(container, { pointerId: 1, clientX: 360, clientY: 300 });
    // 上滑进预览：deltaY=-140 → Eye 绿标+缩略图隐藏
    fireEvent.pointerDown(container, { pointerId: 1, clientX: 400, clientY: 300 });
    fireEvent.pointerMove(container, { pointerId: 1, clientX: 400, clientY: 160 });
    expect(eyeBadge()).not.toBeNull();
    expect(screen.queryByText('幻灯片')).not.toBeInTheDocument();
    fireEvent.pointerUp(container, { pointerId: 1, clientX: 400, clientY: 160 });
    // 下滑退预览：deltaY=+150 → Eye 绿标退+缩略图复原（预览态缩略图区卸载后重挂）
    fireEvent.pointerDown(container, { pointerId: 1, clientX: 400, clientY: 100 });
    fireEvent.pointerMove(container, { pointerId: 1, clientX: 400, clientY: 250 });
    expect(eyeBadge()).toBeNull();
    expect(screen.getByText('幻灯片')).toBeInTheDocument();
    fireEvent.pointerUp(container, { pointerId: 1, clientX: 400, clientY: 250 });
  });

  it('双指 pinch：down 双指→Hand 蓝标+张开→预览 on+捏合→预览 off', async () => {
    await mountGenerated();
    const container = gestureContainer();
    // 双指 pointerdown（pointerId 1/2，间距 100px）→ pinch 模式
    fireEvent.pointerDown(container, { pointerId: 1, clientX: 300, clientY: 300 });
    fireEvent.pointerDown(container, { pointerId: 2, clientX: 400, clientY: 300 });
    expect(handBadge()).not.toBeNull();
    // 张开（间距 160 > 100×1.2）→ 预览 on
    fireEvent.pointerMove(container, { pointerId: 2, clientX: 460, clientY: 300 });
    expect(eyeBadge()).not.toBeNull();
    expect(screen.queryByText('幻灯片')).not.toBeInTheDocument();
    // 捏合（间距 60 < 100×0.8）→ 预览 off
    fireEvent.pointerMove(container, { pointerId: 2, clientX: 360, clientY: 300 });
    expect(eyeBadge()).toBeNull();
    expect(screen.getByText('幻灯片')).toBeInTheDocument();
  });

  it('pointerUp 清空→300ms 后 gestureMode idle（Hand 蓝标退场）', async () => {
    await mountGenerated();
    const container = gestureContainer();
    fireEvent.pointerDown(container, { pointerId: 1, clientX: 300, clientY: 300 });
    expect(handBadge()).not.toBeNull();
    // 未清空前（第二指仍在）不置 idle
    fireEvent.pointerDown(container, { pointerId: 2, clientX: 400, clientY: 300 });
    fireEvent.pointerUp(container, { pointerId: 1, clientX: 400, clientY: 300 });
    expect(handBadge()).not.toBeNull();
    // 最后一枚抬起→300ms 后 idle
    fireEvent.pointerUp(container, { pointerId: 2, clientX: 400, clientY: 300 });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(350);
    });
    expect(handBadge()).toBeNull();
  });

  it('5 连删至 1 张（trash 按钮随 slides.length>1 条件消失——L234 守卫 UI 不可达死臂登记）', async () => {
    await mountGenerated();
    // 逐张删除：缩略图容器（.space-y-3 直子 div）——主显示区 aspect-video 非缩略图
    for (let i = 5; i > 1; i--) {
      const thumbs = document.querySelectorAll('.space-y-3 > div.relative');
      const last = thumbs[thumbs.length - 1] as HTMLElement;
      const trash = last.querySelector('button')!;
      fireEvent.click(trash);
      await act(async () => {});
    }
    expect(screen.getByText('1 / 1')).toBeInTheDocument();
    expect(screen.getAllByText('量子计算').length).toBeGreaterThanOrEqual(2);
    // 守卫死臂登记实证：1 张时 trash 按钮不再渲染（slides.length>1 条件臂）
    expect(document.querySelectorAll('.space-y-3 > div.relative')).toHaveLength(1);
    expect((document.querySelector('.space-y-3 > div.relative') as HTMLElement).querySelector('button')).toBeNull();
  });

  it('语音编辑链：预览模式→on/编辑模式→off+越界 no-op 双臂', async () => {
    const recs = await mountGenerated();
    let rec = recs[recs.length - 1];
    await sayCommand(rec, '预览模式');
    expect(eyeBadge()).not.toBeNull();
    expect(screen.queryByText('幻灯片')).not.toBeInTheDocument();
    // '编辑模式' → 预览 off（重取最新实例——setIsPreviewMode 不重挂 voice effect，
    // 实例同前）
    rec = recs[recs.length - 1];
    await sayCommand(rec, '编辑模式');
    expect(eyeBadge()).toBeNull();
    expect(screen.getByText('幻灯片')).toBeInTheDocument();
    // 首张 '上一张' no-op（currentSlide>0 false）
    rec = recs[recs.length - 1];
    await sayCommand(rec, '上一张');
    expect(screen.getByText('1 / 5')).toBeInTheDocument();
    // 末张 '下一张' no-op（currentSlide<length-1 false）
    fireEvent.click(screen.getByText('未来展望').closest('.aspect-video')!);
    expect(screen.getByText('5 / 5')).toBeInTheDocument();
    rec = recs[recs.length - 1];
    await sayCommand(rec, '下一张');
    expect(screen.getByText('5 / 5')).toBeInTheDocument();
  });

  it('isListening 全链双向（W35 onend 接线源修——W34 单向门登记翻转）：start→红标显+onend→红标熄', async () => {
    // W35 源修登记：W30 适配曾把页面第二参 onListening 落 util onError 位
    // （红标仅 error 事件显）、第三参 onStopped 落 lang 位被 typeof 守卫静默
    // 丢弃（isListening 恒不熄——W34 单向门锁定该缺陷态）。W35 参数位语义
    // 回归：onListening→onstart 位、onStopped→onend 位。本锁翻转为新语义：
    // start 即红标显（mount 链 recognition.start()→onstart），onend 直调红标熄。
    const recs = await mountGenerated();
    const rec = recs[recs.length - 1];
    expect(rec.started).toBeGreaterThanOrEqual(1);
    // start→onstart→setIsListening(true)——红标已显（mount 链即达）
    expect(micBadge()).not.toBeNull();
    // onend 接线：直调 → setIsListening(false) ——红标熄
    await act(async () => {
      rec.onend?.();
    });
    expect(micBadge()).toBeNull();
  });

  it('loading.tsx 骨架面（null 渲染不炸——1 stmt+1 fn 首采）', () => {
    const { container } = render(<PptLoading />);
    expect(container).toBeEmptyDOMElement();
  });
});
