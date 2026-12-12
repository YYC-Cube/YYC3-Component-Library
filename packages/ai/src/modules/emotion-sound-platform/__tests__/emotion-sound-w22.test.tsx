// ============================================================
// YYC³ · @yyc3/ai 批次③ W22 · emotion-sound-platform 余件六件全采
// （W21 输入清单：components.tsx 129S / index.tsx 43S / demo.tsx 44S /
//   complete-validation 36S / detailed-validation 26S / index.ts 22S
//   全库 0%——W21 仅采验证脚本族六件，组件族+演示件+残留验证脚本
//   本波甄别补齐）
// 甄别结论（真 bug 即修+锁）：
//  · demo.tsx YYC3EmotionSoundProvider 导入自 './index'——裸指定实际
//    解析 index.ts（vite resolve extensions .ts 先于 .tsx，探针实证：
//    namespace 仅 [YYC3PrimaryEmotion, useYYC3EmotionSound]）→ Provider
//    undefined element 渲染即崩（真破损）。且 EmotionSoundDemoContent
//    所用 useYYC3EmotionSound 同解析 index.ts 独立 hook 版（自持 state
//    不读 context）——Provider 层从未参与数据流，系摆设包裹。修复 =
//    移除断链摆设层直渲染内容组件（demo.tsx 源改动+本文件锁）
// 手法（复用 + 登记）：
//  · index.ts/index.tsx 同名孪生甄别：bare './index' 恒落 .ts（探针法
//    登记——同目录双入口模块的解析语义锁定手法）
//  · rAF 统一转 setTimeout 桥（stubGlobal requestAnimationFrame→
//    setTimeout(cb,16)）+ fake timers 步进——Visualizer 动画帧链可控
//  · canvas getContext spy（jsdom 无 2d 实现 → null 早退臂为默认真臂；
//    假 ctx 供绘制全链臂）
//  · complete-validation require 桩双臂（stubGlobal require 供真模块面
//    → 主成功链 / 裸 import → ReferenceError 落双 catch 兜底臂）
//  · detailed-validation 顶层裸 require（无 try 包裹）→ stub 供面主链
//    / 裸 import rejects 双定性
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, renderHook, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import {
  stubIntersectionObserver,
  stubResizeObserver,
  stubPointerCapture,
  stubElementFromPoint,
  stubMatchMedia,
  silenceConsole,
} from '../../../../../ui/src/__tests__/helpers';

/* ─── framer-motion 透壳代理（W6/W21 同款——demo/components 动画面）─── */
vi.mock('framer-motion', async () => {
  const ReactMod = await import('react');
  const motionProxy = new Proxy(
    {},
    {
      get: (_t, tag: string) =>
        function MockMotion(props: Record<string, unknown>) {
          const { children, ...rest } = props;
          return ReactMod.createElement(tag, rest, children as React.ReactNode);
        },
    },
  );
  return {
    motion: motionProxy,
    AnimatePresence: ({ children }: { children?: React.ReactNode }) => children as React.ReactNode,
  };
});

/* ⚠️ 透壳 mock 组件身份漂移坑（W22 panels 波登记）：事件派发后重锚定节点 */

import { YYC3PrimaryEmotion, useYYC3EmotionSound } from '../index';
import type { YYC3EmotionState } from '../emotion-sound-types';
import {
  YYC3EmotionSoundMapper,
  YYC3EmotionSoundManager,
  YYC3EmotionSoundProvider,
  useYYC3EmotionSound as useCtxHook,
  YYC3EmotionalTone,
} from '../index.tsx';
import { YYC3EmotionSoundDemoPage } from '../demo.tsx';
import {
  YYC3EmotionSoundControlPanel,
  YYC3EmotionStateDisplay,
  YYC3EmotionSoundVisualizer,
  YYC3EmotionSoundPresetSelector,
  YYC3EmotionSoundTester,
  YYC3EmotionSoundSettings,
} from '../components.tsx';

/* ─── 样本 ─── */
const mkEmotion = (over: Partial<YYC3EmotionState> = {}): YYC3EmotionState => ({
  valence: 0.8,
  arousal: 0.6,
  dominance: 0.4,
  primaryEmotion: YYC3PrimaryEmotion.JOY,
  emotionIntensity: 0.8,
  secondaryEmotions: [],
  confidence: 0.9,
  timestamp: new Date('2026-12-13T00:00:00Z'),
  ...over,
});

/* ─── rAF→setTimeout 桥（fake timers 统一步进）─── */
const bridgeRaf = () => {
  vi.stubGlobal('requestAnimationFrame', (cb: (t: number) => void) => setTimeout(() => cb(16), 16));
  vi.stubGlobal('cancelAnimationFrame', (id: number) => clearTimeout(id));
};

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubElementFromPoint();
  stubMatchMedia();
  silenceConsole();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/* ════════ ① index.ts：独立 hook useYYC3EmotionSound ════════ */
describe('emotion-sound index.ts 独立 hook', () => {
  it('3s 检测 interval → 随机情感灌入 + getCurrentEmotion 取值（enabled true 主链）', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useYYC3EmotionSound());
    expect(result.current.getCurrentEmotion()).toBeNull();
    act(() => {
      vi.advanceTimersByTime(3100);
    });
    const emo = result.current.getCurrentEmotion();
    expect(emo).not.toBeNull();
    expect(Object.values(YYC3PrimaryEmotion)).toContain(emo!.primaryEmotion);
    expect(emo!.confidence).toBeGreaterThanOrEqual(0.8);
    expect(emo!.confidence).toBeLessThanOrEqual(1);
    /* unmount → cleanup clearInterval（effect 返回清理臂） */
    result.current.setEnabled(false);
  });

  it('setEnabled(false) → 检测 interval 早退臂（effect 重跑 return 分支）+ playEmotionSound 静默早退', async () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useYYC3EmotionSound());
    act(() => {
      result.current.setEnabled(false);
    });
    act(() => {
      vi.advanceTimersByTime(7000);
    });
    expect(result.current.getCurrentEmotion()).toBeNull();
    /* enabled false → playEmotionSound `if (!enabled) return` 早退（无 log 无 promise 延迟） */
    const logSpy = vi.spyOn(console, 'log');
    await result.current.playEmotionSound(mkEmotion());
    expect(logSpy).not.toHaveBeenCalled();
  });

  it('playEmotionSound enabled true → 播放 log（情感+音量文案）+ 500ms 模拟异步', async () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useYYC3EmotionSound());
    act(() => {
      result.current.setVolume(0.85);
    });
    const logSpy = vi.spyOn(console, 'log');
    /* 无 state 更新面——直调（act 包裹会吞 promise 形态） */
    let done = false;
    const p = result.current.playEmotionSound(mkEmotion({ primaryEmotion: YYC3PrimaryEmotion.SADNESS }));
    p.then(() => {
      done = true;
    });
    await vi.advanceTimersByTimeAsync(499);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(done).toBe(true);
    /* 单参模板串：`播放情感声音: ${emotion}, 音量: ${volume}` */
    expect(logSpy.mock.calls[0][0]).toContain('播放情感声音');
    /* YYC3PrimaryEmotion 枚举值小写 */
    expect(logSpy.mock.calls[0][0]).toContain('sadness');
    expect(logSpy.mock.calls[0][0]).toContain('0.85');
  });
});

/* ════════ ② index.tsx：Mapper + Manager + Provider + context hook ════════ */
describe('emotion-sound index.tsx 核心模块', () => {
  it('YYC3EmotionalTone 枚举六值', () => {
    expect(YYC3EmotionalTone.SERENE).toBe('serene');
    expect(YYC3EmotionalTone.HAPPY).toBe('happy');
    expect(YYC3EmotionalTone.CALM).toBe('calm');
    expect(YYC3EmotionalTone.TENSE).toBe('tense');
    expect(YYC3EmotionalTone.EXCITED).toBe('excited');
    expect(YYC3EmotionalTone.RELAXED).toBe('relaxed');
  });

  it('YYC3EmotionSoundMapper.mapEmotionToSound：正效价/负效价双样本映射结构', () => {
    const mapper = new YYC3EmotionSoundMapper();
    const pos = mapper.mapEmotionToSound(mkEmotion({ valence: 1, arousal: 1, emotionIntensity: 1 }));
    expect(pos.frequency).toBe(540);
    expect(pos.amplitude).toBeCloseTo(0.75);
    expect(pos.duration).toBe(800);
    expect(pos.waveform).toBe('sine');
    expect(pos.emotionalTone).toBe(YYC3EmotionalTone.SERENE);
    expect(pos.envelope).toEqual({ attack: 50, decay: 100, sustain: 0.7, release: 200 });
    expect(pos.dynamicParams.filterSweep.enabled).toBe(false);
    expect(pos.spatialAudio).toEqual({ enabled: false, position: { x: 0, y: 0, z: 0 }, radius: 1 });
    expect(pos.learningParams.adaptationRate).toBe(0.1);

    const neg = mapper.mapEmotionToSound(mkEmotion({ valence: -1, arousal: -1, emotionIntensity: 0 }));
    expect(neg.frequency).toBe(340);
    expect(neg.amplitude).toBeCloseTo(0.25);
    expect(neg.duration).toBe(500);
  });

  it('YYC3EmotionSoundManager：播放落情 + 禁用早退 + setEnabled/setVolume + getCurrentEmotion', async () => {
    const logSpy = vi.spyOn(console, 'log');
    const mgr = new YYC3EmotionSoundManager();
    expect(mgr.getCurrentEmotion()).toBeNull();
    await mgr.playEmotionSound(mkEmotion({ primaryEmotion: YYC3PrimaryEmotion.ANGER }));
    expect(mgr.getCurrentEmotion()!.primaryEmotion).toBe(YYC3PrimaryEmotion.ANGER);
    expect(logSpy).toHaveBeenCalledWith('播放情感声效:', expect.anything(), expect.anything());
    /* 禁用臂 */
    mgr.setEnabled(false);
    await mgr.playEmotionSound(mkEmotion({ primaryEmotion: YYC3PrimaryEmotion.FEAR }));
    expect(mgr.getCurrentEmotion()!.primaryEmotion).toBe(YYC3PrimaryEmotion.ANGER);
    /* setVolume 空实现链（语义占位——调用健康） */
    mgr.setVolume(0.9);
    mgr.setEnabled(true);
    await mgr.playEmotionSound(mkEmotion({ primaryEmotion: YYC3PrimaryEmotion.JOY }));
    expect(mgr.getCurrentEmotion()!.primaryEmotion).toBe(YYC3PrimaryEmotion.JOY);
  });

  it('Provider 内 context hook 全链：play/setEnabled/setVolume/getCurrentEmotion', async () => {
    const logSpy = vi.spyOn(console, 'log');
    const { result } = renderHook(() => useCtxHook(), {
      wrapper: ({ children }) => <YYC3EmotionSoundProvider>{children}</YYC3EmotionSoundProvider>,
    });
    /* Provider effect: setEnabled(enabled)/setVolume(volume) 初始化 */
    await act(() => result.current.playEmotionSound(mkEmotion()));
    expect(result.current.getCurrentEmotion()!.primaryEmotion).toBe(YYC3PrimaryEmotion.JOY);
    expect(logSpy).toHaveBeenCalled();
    act(() => {
      result.current.setEnabled(false);
    });
    await act(() => result.current.playEmotionSound(mkEmotion()));
    expect(result.current.getCurrentEmotion()!.primaryEmotion).toBe(YYC3PrimaryEmotion.JOY);
    act(() => {
      result.current.setVolume(0.5);
    });
    expect(result.current.soundManager).toBeInstanceOf(YYC3EmotionSoundManager);
  });

  it('无 Provider 调 context hook →「必须在 YYC3EmotionSoundProvider 内使用」抛错臂', () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useCtxHook())).toThrow(
      'useYYC3EmotionSound 必须在 YYC3EmotionSoundProvider 内使用',
    );
    errSpy.mockRestore();
  });
});

/* ════════ ③ demo.tsx：演示页（Provider 断链修复锁）════════ */
describe('emotion-sound demo.tsx 演示页', () => {
  it('页面骨架：标题/口号/四快捷钮/自动演示钮/暂无情感态（修复后渲染健康）', () => {
    const { container } = render(<YYC3EmotionSoundDemoPage />);
    expect(container.textContent).toContain('YYC³ 情感声效交互平台');
    expect(container.textContent).toContain('万象归元于云枢');
    expect(container.textContent).toContain('暂无情感数据，请播放声效进行测试');
    expect(container.textContent).toContain('快乐');
    expect(container.textContent).toContain('悲伤');
    expect(container.textContent).toContain('愤怒');
    expect(container.textContent).toContain('恐惧');
    expect(container.textContent).toContain('开始自动演示');
    expect(container.textContent).toContain('情感识别');
    expect(container.textContent).toContain('声效合成');
    expect(container.textContent).toContain('情感共鸣');
    expect(container.textContent).toContain('个性化适应');
  });

  it('四快捷钮逐一点击 → handleQuickTest 播放链 → getEmotionLabel 全映射 + 通知弹出', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    vi.useFakeTimers();
    const { container } = render(<YYC3EmotionSoundDemoPage />);
    const cases: Array<[string, string]> = [
      ['快乐', '播放 快乐 情感声效'],
      ['悲伤', '播放 悲伤 情感声效'],
      ['愤怒', '播放 愤怒 情感声效'],
      ['恐惧', '播放 恐惧 情感声效'],
    ];
    for (const [btn, msg] of cases) {
      const btnEl = Array.from(container.querySelectorAll('div')).find(
        (d) => d.textContent === btn && (d.getAttribute('style') ?? '').includes('cursor'),
      );
      expect(btnEl, `快捷钮 ${btn}`).toBeTruthy();
      fireEvent.click(btnEl!);
      await act(() => vi.advanceTimersByTimeAsync(600));
      expect(container.textContent).toContain(msg);
      /* 3s 后通知自动消失臂（useEffect timeout cleanup） */
      await act(() => vi.advanceTimersByTimeAsync(3100));
      expect(container.textContent).not.toContain(msg);
    }
  });

  it('自动演示：interval 3s 逐情感播放两轮 → index≥8 自停回 manual + 通知循环', async () => {
    vi.useFakeTimers();
    const logSpy = vi.spyOn(console, 'log');
    const { container } = render(<YYC3EmotionSoundDemoPage />);
    const startBtn = () =>
      Array.from(container.querySelectorAll('button')).find((b) => /自动演示/.test(b.textContent ?? ''))!;
    fireEvent.click(startBtn());
    expect(container.textContent).toContain('停止自动演示');
    expect(container.textContent).toContain('自动循环播放不同情感声效');
    /* 8 ticks（emotions.length*2）全部走完 → stopAutoEmotionDemo 臂
     * （末 tick await play 500ms 异步链——余量 600ms 保证 stop 落 state） */
    for (let i = 0; i < 8; i++) {
      await act(() => vi.advanceTimersByTimeAsync(3000));
    }
    await act(() => vi.advanceTimersByTimeAsync(700));
    /* 自停后按钮回落 manual 态 */
    expect(startBtn().textContent).toContain('开始自动演示');
    /* 播放链真跑（index.ts hook playEmotionSound log） */
    expect(logSpy.mock.calls.some((c) => String(c[0]).includes('播放情感声音'))).toBe(true);
    /* 手动停止臂：再启后 tick 2 内点停止 */
    fireEvent.click(startBtn());
    await act(() => vi.advanceTimersByTimeAsync(3200));
    const stopBtn = Array.from(container.querySelectorAll('button')).find((b) => b.textContent === '停止自动演示');
    expect(stopBtn).toBeTruthy();
    fireEvent.click(stopBtn!);
    expect(startBtn().textContent).toContain('开始自动演示');
  });

  it('播放后当前情感状态臂：hook 3s 检测 interval 灌入 → 主要情感/强度显示', async () => {
    vi.useFakeTimers();
    const { container } = render(<YYC3EmotionSoundDemoPage />);
    const joyBtn = Array.from(container.querySelectorAll('div')).find(
      (d) => d.textContent === '快乐' && (d.getAttribute('style') ?? '').includes('cursor'),
    )!;
    fireEvent.click(joyBtn);
    await act(() => vi.advanceTimersByTimeAsync(600));
    /* 播放链走 index.ts 独立 hook（不回灌 Provider context）——当前情感
     * 状态卡由 hook 自身 3s 检测 interval 灌入随机情感后显示 */
    expect(container.textContent).toContain('暂无情感数据');
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(container.textContent).toContain('主要情感:');
    expect(container.textContent).toContain('强度:');
    expect(container.textContent).not.toContain('暂无情感数据');
  });
});

/* ════════ ④ components.tsx：组件族六件 ════════ */
describe('emotion-sound components.tsx 组件族', () => {
  /* —— YYC3EmotionStateDisplay —— */
  it('Display：JOY 色彩/标签/强度/置信度 + showDetails 三维 Progress + 次级情绪徽章', () => {
    const { container } = render(
      <YYC3EmotionStateDisplay
        emotion={mkEmotion({
          secondaryEmotions: [YYC3PrimaryEmotion.SURPRISE, YYC3PrimaryEmotion.NEUTRAL] as YYC3EmotionState['secondaryEmotions'],
        })}
        showDetails
      />,
    );
    expect(container.textContent).toContain('快乐');
    expect(container.textContent).toContain('强度: 80%');
    expect(container.textContent).toContain('置信度: 90%');
    expect(container.textContent).toContain('效价 (正面/负面)');
    expect(container.textContent).toContain('唤醒度 (兴奋/平静)');
    expect(container.textContent).toContain('支配性 (主动/被动)');
    expect(container.textContent).toContain('次级情绪');
    /* 次级情绪枚举字符串化徽章 */
    expect(container.textContent).toContain('surprise');
  });

  it('Display：缺省 showDetails（false 臂）+ 次级空（空臂）+ ANGER/NEUTRAL 色彩映射', () => {
    const { container } = render(<YYC3EmotionStateDisplay emotion={mkEmotion({ primaryEmotion: YYC3PrimaryEmotion.ANGER, emotionIntensity: 0.45, confidence: 0.6 })} />);
    expect(container.textContent).toContain('愤怒');
    expect(container.textContent).toContain('强度: 45%');
    expect(container.textContent).not.toContain('效价');
    expect(container.textContent).not.toContain('次级情绪');
    /* getEmotionColorClass fallback 臂（未知色 → bg-gray-500） */
    const { container: c2 } = render(<YYC3EmotionStateDisplay emotion={mkEmotion({ primaryEmotion: YYC3PrimaryEmotion.NEUTRAL })} />);
    expect(c2.textContent).toContain('中性');
  });

  /* —— YYC3EmotionSoundVisualizer —— */
  it('Visualizer：canvas ctx null 早退臂（jsdom 默认）+ unmount cancelAnimationFrame 清理', () => {
    bridgeRaf();
    vi.useFakeTimers();
    const { container, unmount } = render(<YYC3EmotionSoundVisualizer emotion={mkEmotion()} />);
    /* canvas 落位断言须在 unmount 前（RTL unmount 清空 container） */
    expect(container.querySelector('canvas')).toBeTruthy();
    /* rAF 注册链健康（effect 启动 → ctx null 早退） */
    act(() => {
      vi.advanceTimersByTime(20);
    });
    unmount();
  });

  it('Visualizer：假 ctx 绘制全链（clearRect/beginPath/moveTo/lineTo×49/stroke/fillRect×100）+ 帧步进', () => {
    bridgeRaf();
    vi.useFakeTimers();
    const calls: string[] = [];
    const fakeCtx: Record<string, unknown> = new Proxy(
      {
        clearRect: () => calls.push('clearRect'),
        beginPath: () => calls.push('beginPath'),
        moveTo: () => calls.push('moveTo'),
        lineTo: () => calls.push('lineTo'),
        stroke: () => calls.push('stroke'),
        fillRect: () => calls.push('fillRect'),
      },
      {
        set(_t, prop, val) {
          if (typeof val === 'number' || typeof val === 'string') calls.push(`set:${String(prop)}`);
          return true;
        },
      },
    );
    const ctxSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue(fakeCtx as unknown as CanvasRenderingContext2D);
    const { container, unmount } = render(<YYC3EmotionSoundVisualizer emotion={mkEmotion({ primaryEmotion: YYC3PrimaryEmotion.FEAR })} />);
    /* 首帧步进：rAF 桥 → renderVisualization 全链（i===0 moveTo 臂 + i>0 lineTo 臂） */
    act(() => {
      vi.advanceTimersByTime(20);
    });
    expect(calls).toContain('clearRect');
    expect(calls).toContain('moveTo');
    expect(calls.filter((c) => c === 'lineTo').length).toBe(49);
    expect(calls).toContain('stroke');
    expect(calls.filter((c) => c === 'fillRect').length).toBe(100);
    expect(calls).toContain('set:strokeStyle');
    expect(calls).toContain('set:fillStyle');
    /* 第二帧步进：animationFrame 递增链 + 复绘 */
    act(() => {
      vi.advanceTimersByTime(20);
    });
    expect(calls.filter((c) => c === 'clearRect').length).toBe(2);
    /* lineTo 首臂甄别：i===0 时 moveTo 不 lineTo（真分支语义锁定） */
    ctxSpy.mockRestore();
    unmount();
    expect(container).toBeTruthy();
  });

  /* —— YYC3EmotionSoundPresetSelector —— */
  it('PresetSelector：六预设渲染 + 选中高亮臂 + 点击 onPresetChange 回调', async () => {
    const onPresetChange = vi.fn();
    const { container } = render(<YYC3EmotionSoundPresetSelector onPresetChange={onPresetChange} selectedPreset="joyful" />);
    expect(container.textContent).toContain('快速选择预设');
    for (const name of ['中性模式', '愉悦模式', '平静模式', '活力模式', '探索模式', '专注模式']) {
      expect(container.textContent).toContain(name);
    }
    /* 六预设 targetEmotion/usage 双徽章 */
    expect(container.textContent).toContain('celebration');
    expect(container.textContent).toContain('meditation');
    expect(container.textContent).toContain('surprise');
    /* 选中态 class 臂（border-2 border-blue-500） */
    const selected = Array.from(container.querySelectorAll('div')).find((d) =>
      d.className.includes('border-2'),
    );
    expect(selected).toBeTruthy();
    expect(selected!.textContent).toContain('愉悦模式');
    /* 点击回调 */
    const neutral = Array.from(container.querySelectorAll('div')).find((d) => d.textContent === '中性模式')!;
    fireEvent.click(neutral);
    expect(onPresetChange).toHaveBeenCalledWith('neutral');
    const calm = Array.from(container.querySelectorAll('div')).find((d) => d.textContent === '平静模式')!;
    fireEvent.click(calm);
    expect(onPresetChange).toHaveBeenCalledWith('calm');
  });

  /* —— YYC3EmotionSoundControlPanel —— */
  it('ControlPanel full 面：标题/Switch/音量 Slider/Settings 钮 → Settings Dialog 开 + 关', () => {
    vi.useFakeTimers();
    const { container } = render(<YYC3EmotionSoundControlPanel />);
    expect(container.textContent).toContain('情感声效控制');
    expect(container.textContent).toContain('启用情感声效');
    expect(container.textContent).toContain('音量控制');
    /* Switch 切换 → handleEnabledChange → hook setEnabled（fireEvent 直驱） */
    const switchEl = container.querySelector('[role="switch"]') as HTMLElement;
    expect(switchEl).toBeTruthy();
    fireEvent.click(switchEl);
    /* Settings 钮（BrandButton ghost 内 Settings icon——唯一无文本带 svg 钮）*/
    const settingsBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => (b.textContent ?? '').trim() === '' && b.querySelector('svg'),
    );
    expect(settingsBtn, 'Settings icon 钮').toBeTruthy();
    fireEvent.click(settingsBtn!);
    /* Dialog open → DialogContent 经 Radix portal 落 body（container 外） */
    act(() => {
      vi.advanceTimersByTime(50);
    });
    expect(document.body.textContent).toContain('情感声效设置');
    expect(document.body.textContent).toContain('情感敏感度');
    expect(document.body.textContent).toContain('适应速度');
    expect(document.body.textContent).toContain('启用空间音频');
    expect(document.body.textContent).toContain('文化适应性调整');
    expect(document.body.textContent).toContain('个性化音效');
    /* Dialog Footer 两钮 → onClose 臂 ×2 */
    const cancelBtn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent === '取消')!;
    expect(cancelBtn).toBeTruthy();
    fireEvent.click(cancelBtn);
    /* 保存钮独立 onClose 臂（重开 Settings → 保存） */
    const settingsBtn2 = Array.from(container.querySelectorAll('button')).find(
      (b) => (b.textContent ?? '').trim() === '' && b.querySelector('svg'),
    )!;
    fireEvent.click(settingsBtn2);
    act(() => {
      vi.advanceTimersByTime(50);
    });
    const saveBtn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent === '保存');
    expect(saveBtn, '保存钮').toBeTruthy();
    fireEvent.click(saveBtn!);
    /* Radix closed 态 presence 延迟移除（animate-out duration-200）——推进足量 */
    act(() => {
      vi.advanceTimersByTime(300);
    });
    /* 双 onClose 收场——Dialog 内容撤出 body */
    expect(document.body.textContent).not.toContain('情感敏感度');
  });

  it('ControlPanel：1s 轮询 currentEmotion → YYC3EmotionStateDisplay 渲染臂 + compact 面双件', () => {
    vi.useFakeTimers();
    /* full 面：3s hook 检测 interval 灌入 → 轮询 effect 依赖重挂 → 1s 后拉取
     * （⚠️ act 边界 flush 后重挂的 interval 需二次推进——首轮 advance 内
     *  新 interval 注册时 clock 已到位不再触发） */
    const { container } = render(<YYC3EmotionSoundControlPanel />);
    expect(container.textContent).not.toContain('当前情感状态');
    act(() => {
      vi.advanceTimersByTime(4200);
    });
    act(() => {
      vi.advanceTimersByTime(1200);
    });
    expect(container.textContent).toContain('当前情感状态');
    /* full 面音量 Slider onValueChange 回调（Radix 键盘路径） */
    const volThumb = container.querySelector('[role="slider"]') as HTMLElement;
    expect(volThumb).toBeTruthy();
    fireEvent.keyDown(volThumb, { key: 'ArrowRight' });
    /* compact 臂：Switch + Slider + icon 三件（无标题卡） */
    const { container: c2 } = render(<YYC3EmotionSoundControlPanel compact />);
    act(() => {
      vi.advanceTimersByTime(4200);
    });
    act(() => {
      vi.advanceTimersByTime(1200);
    });
    expect(c2.querySelector('[role="switch"]')).toBeTruthy();
    expect(c2.querySelector('[role="slider"]')).toBeTruthy();
    /* compact 面音量 Slider onValueChange 回调（Radix 键盘路径） */
    const c2Thumb = c2.querySelector('[role="slider"]') as HTMLElement;
    fireEvent.keyDown(c2Thumb, { key: 'ArrowLeft' });
    expect(c2.textContent).not.toContain('情感声效控制');
    /* compact 情感 icon 臂（currentEmotion 灌入后 getEmotionIcon 七映射触发） */
    expect(c2.querySelector('svg')).toBeTruthy();
  });

  /* —— YYC3EmotionSoundTester —— */
  it('Tester：四 Slider + 情绪 select + 播放钮 → playEmotionSound 链 + Display/Visualizer 内嵌', () => {
    vi.useFakeTimers();
    const logSpy = vi.spyOn(console, 'log');
    const { container } = render(<YYC3EmotionSoundTester />);
    expect(container.textContent).toContain('情感声效测试器');
    expect(container.textContent).toContain('效价 (负面 ↔ 正面)');
    expect(container.textContent).toContain('唤醒度 (平静 ↔ 兴奋)');
    expect(container.textContent).toContain('支配性 (被动 ↔ 主动)');
    expect(container.textContent).toContain('情绪强度');
    expect(container.textContent).toContain('主要情绪');
    expect(container.textContent).toContain('当前情感状态预览');
    expect(container.textContent).toContain('声效可视化');
    /* 四 thumb（Radix Slider 键盘路径）→ handleEmotionChange 各维 */
    const thumbs = Array.from(container.querySelectorAll('[role="slider"]')) as HTMLElement[];
    expect(thumbs.length).toBe(4);
    for (const thumb of thumbs) {
      fireEvent.keyDown(thumb, { key: 'ArrowRight' });
    }
    /* select 七选一度（primaryEmotion 变更链） */
    const select = container.querySelector('select') as HTMLSelectElement;
    fireEvent.change(select, { target: { value: YYC3PrimaryEmotion.DISGUST } });
    expect(container.textContent).toContain('厌恶');
    /* 播放钮 → handlePlaySound → hook playEmotionSound log */
    const playBtn = Array.from(container.querySelectorAll('button')).find((b) => b.textContent === '播放测试音效')!;
    fireEvent.click(playBtn);
    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(logSpy.mock.calls.some((c) => String(c[0]).includes('播放情感声音'))).toBe(true);
  });

  /* —— YYC3EmotionSoundSettings —— */
  it('Settings Dialog open 直挂：双 Slider 键盘链 + 三 Switch 切换 + Footer 双钮 onClose', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onClose = vi.fn();
    const { container } = render(<YYC3EmotionSoundSettings open onClose={onClose} />);
    expect(container.textContent).toContain('情感声效设置');
    /* DialogContent 经 Radix portal 落 body——slider/switch/footer 均在 body 查 */
    const thumbs = Array.from(document.body.querySelectorAll('[role="slider"]')) as HTMLElement[];
    expect(thumbs.length).toBe(2);
    fireEvent.keyDown(thumbs[0], { key: 'ArrowRight' });
    fireEvent.keyDown(thumbs[1], { key: 'ArrowLeft' });
    /* 三 Switch 独立 setSettings 分支（spatialAudio/culturalAdaptation/personalityAware） */
    const switches = Array.from(document.body.querySelectorAll('[role="switch"]')) as HTMLElement[];
    expect(switches.length).toBe(3);
    for (const sw of switches) {
      fireEvent.click(sw);
    }
    /* Footer 两钮各 onClose（⚠️ DialogFooter/DialogTitle 在 DialogContent portal
     * 外——Radix modal 对 portal 外子树加 aria-hidden，getByRole 排除之；
     * container 内 querySelector + fireEvent 不受 aria 状态影响，语义等价） */
    const cancelBtn = Array.from(container.querySelectorAll('button')).find((b) => b.textContent === '取消');
    expect(cancelBtn, '取消钮').toBeTruthy();
    fireEvent.click(cancelBtn!);
    expect(onClose).toHaveBeenCalledTimes(1);
    const saveBtn = Array.from(container.querySelectorAll('button')).find((b) => b.textContent === '保存');
    expect(saveBtn, '保存钮').toBeTruthy();
    fireEvent.click(saveBtn!);
    expect(onClose).toHaveBeenCalledTimes(2);
    /* open=false 臂：卸载 open 实例（portal 随卸）后挂 open=false——
     * portal 内容（slider/switch 面）不再新增（⚠️ 前用例 Radix closed 态
     * presence 等animationend——jsdom 不派发 → 旧 portal DOM 残留 body，
     * 断言取基线差值而非绝对零） */
    const baseline = document.body.querySelectorAll('[role="slider"]').length;
    const { container: c2, unmount: umOpen } = render(<YYC3EmotionSoundSettings open onClose={onClose} />);
    umOpen();
    const { container: c3 } = render(<YYC3EmotionSoundSettings open={false} onClose={onClose} />);
    expect(c3.textContent).toContain('情感声效设置');
    expect(document.body.querySelectorAll('[role="slider"]').length).toBe(baseline);
  });
});

/* ════════ ⑤⑥ 验证脚本 require 定性（W22 手法登记）════════
 * vitest（vite-node）对无 import/export 的纯脚本 .ts 以 CJS 互操作加载，
 * 注入**真 Node require**（stubGlobal('require') 影响不到模块内绑定——
 * 实证：裸 import 报 Node 原生 'Cannot find module' + Require stack）。
 * 主链采法 = require.extensions['.ts'] 定向桩（Node 22 仍可用）：
 * 按 filename 路由桩模块 exports——脚本内 require('./emotion-sound-types')
 * 真解析命中桩 → 主成功链全走；裸 import（无桩）→ 真 require 解析 .ts
 * 源失败 → catch 兜底臂（complete-validation 双级 catch）/
 * 顶层抛（detailed-validation 无包裹——import rejects）。 */
import { createRequire } from 'node:module';

const scriptRequireStub = (
  route: (filename: string) => Record<string, unknown>,
): (() => void) => {
  const nodeRequire = createRequire(import.meta.url);
  const loader = (mod: { exports: Record<string, unknown> }, filename: string) => {
    mod.exports = route(filename);
  };
  nodeRequire.extensions['.ts'] = loader as never;
  return () => {
    delete nodeRequire.extensions['.ts'];
    /* 同清 require.cache——真 require 命中桩后按 filename 缓存，若不清，
     * 后续裸 import 用例的真 require 会命中缓存「成功」而失真兜底臂 */
    for (const key of Object.keys(nodeRequire.cache)) {
      if (key.includes('emotion-sound-platform')) delete nodeRequire.cache[key];
    }
  };
};

describe('emotion-sound complete-validation 验证脚本', () => {
  it('require.extensions 桩供真模块面 → 导入成功主链 + 最小 preset 构链 + RoomSize/WallMaterial 未定义臂', async () => {
    const logSpy = vi.spyOn(console, 'log');
    const errSpy = vi.spyOn(console, 'error');
    const cleanup = scriptRequireStub((filename) => {
      expect(filename.endsWith('emotion-sound-types.ts')).toBe(true);
      return {
        YYC3PrimaryEmotion: { JOY: 'joy', SADNESS: 'sadness' },
        YYC3EmotionalTone: { SERENE: 'serene' },
        YYC3Waveform: { SINE: 'sine' },
      };
    });
    try {
      vi.resetModules();
      await import('../complete-validation');
    } finally {
      cleanup();
    }
    expect(logSpy).toHaveBeenCalledWith('✓ 成功导入所有类型定义');
    expect(logSpy).toHaveBeenCalledWith('✓ YYC3PrimaryEmotion 是对象类型');
    expect(logSpy).toHaveBeenCalledWith('✓ YYC3EmotionalTone 是对象类型');
    expect(logSpy).toHaveBeenCalledWith('✓ YYC3Waveform 是对象类型');
    expect(logSpy).toHaveBeenCalledWith('✓ 创建最小化预设配置成功');
    /* spatialAudio 必填检查臂（minimalPreset 有 spatialAudio → ✗ 分支不落——
     * 该 if 恒 false 属历史检查遗留，真值锁定其不触发） */
    expect(errSpy).not.toHaveBeenCalledWith('✗ soundParameters 中缺少 spatialAudio 属性，根据类型定义这是必填项');
    /* RoomSize/WallMaterial typeof undefined 臂 */
    expect(logSpy).toHaveBeenCalledWith('✗ YYC3RoomSize 类型未定义');
    expect(logSpy).toHaveBeenCalledWith('✗ YYC3WallMaterial 类型未定义');
    /* 尾行带 \n 前缀（'\\n=== 验证完成 ==='）——contains 锁定 */
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('=== 验证完成 ==='));
  });

  it('裸 import（无桩）→ 真 require 加载 .ts 源（strip-types 模式）枚举语法炸 → 外层 catch + 模块结构分析二级 catch 兜底双臂', async () => {
    const errSpy = vi.spyOn(console, 'error');
    vi.resetModules();
    await import('../complete-validation');
    /* Node 22 strip-only TS 加载：emotion-sound-types.ts 含 enum 语法 →
     * 'TypeScript enum is not supported in strip-only mode'（真 require 链） */
    expect(errSpy).toHaveBeenCalledWith('✗ 导入类型时出错:', expect.stringContaining('TypeScript enum is not supported'));
    expect(errSpy).toHaveBeenCalledWith('✗ 无法分析模块结构:', expect.stringContaining('TypeScript enum is not supported'));
  });
});

/* ════════ ⑥ detailed-validation.ts：顶层裸 require 定性双臂 ════════ */
describe('emotion-sound detailed-validation 验证脚本', () => {
  it('require.extensions 桩供双模块面 → 主链 1-6 步验证全走 + 末尾提示行', async () => {
    const logSpy = vi.spyOn(console, 'log');
    const cleanup = scriptRequireStub((filename) =>
      filename.endsWith('emotion-sound-types.ts')
        ? { YYC3PrimaryEmotion: { JOY: 'joy' }, YYC3Waveform: { SINE: 'sine' }, YYC3EmotionalTone: { SERENE: 'serene' } }
        : { YYC3EmotionSoundPreset: {}, YYC3SoundParameters: {} },
    );
    try {
      vi.resetModules();
      await import('../detailed-validation');
    } finally {
      cleanup();
    }
    expect(logSpy).toHaveBeenCalledWith('1. 成功导入基础类型');
    expect(logSpy).toHaveBeenCalledWith('2. 预设基础结构验证通过');
    expect(logSpy).toHaveBeenCalledWith('3. 声音参数基础结构验证通过');
    expect(logSpy).toHaveBeenCalledWith('4. 类型导入验证通过');
    expect(logSpy).toHaveBeenCalledWith('5. spatialPosition结构验证通过');
    expect(logSpy).toHaveBeenCalledWith('6. dynamicParams结构验证通过');
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('验证完成！没有发现明显的结构问题'));
    expect(logSpy).toHaveBeenCalledWith('- 类型名称拼写错误');
  });

  it('裸 import（无桩）→ 顶层裸 require 加载 .ts 枚举语法炸 → import rejects 定性臂', async () => {
    vi.resetModules();
    await expect(import('../detailed-validation')).rejects.toThrow(/TypeScript enum is not supported/);
  });
});
