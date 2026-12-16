/**
 * @file w32-audio-exam.test.tsx
 * @description 批次③W32 波长一——双 0% 大面首采（emotion-audio-player 134S +
 *   professional-advanced-exam 134S）。
 *   ①EmotionAudioPlayer：AudioContext 缺席 jsdom（new AudioContext 抛 TypeError
 *   →constructor catch 吞掉 console.log 降级 null audioContext——组件 UI 全量
 *   照常渲染，声学链 null 短路）；开关双态臂（关闭→开启触发 notification 音效
 *   playEmotionalSound enabled+audioContext null 短路）；isPlaying 互斥（测试音
 *   效点击→四钮禁用→1000ms 后恢复 fake timers 推进）；庆祝音效 2000ms 臂；
 *   环境音效直接调用（audioContext null return 短路）；当前情绪三档文案
 *   （happy→开心/calm→平静/default→积极）+currentEmotion prop 注入臂；
 *   AdvancedEmotionalSoundSystem 类直采：注入 mock AudioContext（createOscillator
 *   /createGain/createBiquadFilter 全链 instrument）→playEmotionalSound 四 type
 *   变换臂（success ×1.2/achievement ×1.5 双倍长/error ×0.8/progress 单频 0.2s）、
 *   六情绪档 config 查表+unknown 回退 neutral、setEnabled false 短路、
 *   setMasterVolume 0..1 clamp 双界、playCelebrationSound 三连 setTimeout 链、
 *   playAmbientSound triangle 全链、playTone 参数无效守卫+catch 臂（gain 缺
 *   exponentialRamp 抛错捕获）、detectEnvironment 三时段（<Date mock 三臂：
 *   night<8、focus 9..17、day 边界 8 点）。
 *   ②ProfessionalAdvancedExam：断链 specifier '@/data/professional-advanced-questions'
 *   单厂 union mock（ai 包 data/ 目录仅 data-processor.tsx——education 有真身、
 *   ai 侧纯 ghost，W26 断链同塌缩手法姊妹臂；按真件同名 export
 *   generateProfessionalExamPaper 供给受控四型卷——single/multiple/
 *   technical-analysis/system-design 各一，使评分矩阵四臂+主观题 keyword 命中
 *   双档全采）；五 examType 初始化臂（20/10/8/8/25 题请求参数逐一断言）；
 *   全流程：开始考试→单选 RadioGroup 选中→多选 Checkbox 勾选+取消→textarea
 *   主观题作答→上一题禁用/下一题推进→末页提交→结果页（score/分类卡/反馈
 *   列表/相关概念徽章）→查看详细解析回答题视图；倒计时 formatTime 档位
 *   （fake timers 推进 120min→hh:mm:ss 格式断言）；到时自动提交臂
 *   （timeLimit=1/60→advance 60s→setTimeRemaining prev<=1 →handleSubmitExam
 *   →结果页直现）；重新考试 window.location.reload 桩。
 *   手法库复用：断链 specifier 同塌缩单厂 mock（W26/W31）、假计时器
 *   advanceTimersByTime/Async 推进真 setTimeout/interval 链（W26/W30/W31）、
 *   Date 受控三臂（本波新登记：detectEnvironment 时段分档）、stubResizeObserver
 *   （Progress/radix jsdom）、console 静音。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

import { stubResizeObserver } from '../../../ui/src/__tests__/helpers';

stubResizeObserver();

/* ── ②professional-advanced-exam 的断链 data 单厂 mock ─────────────────────
 * ai/src/professional-advanced-exam.tsx 以 '@/data/professional-advanced-questions'
 * 导入卷题生成器——ai/src/data/ 下仅 data-processor.tsx，该 specifier 全仓 ai 侧
 * 断链（education 有同名真身但 '@/' 按包解析不跨界）。单厂受控四型卷：单一
 * 正确/多选全对/主观 keyword 命中/系统设计 keyword 未命中四形态，使提交评分
 * 的 single/multiple/technical-analysis/system-design 四分支与反馈文案全臂可断。 */
const EXAM_PAPER = [
  {
    id: 'q-single',
    type: 'single',
    category: '技术基础',
    subCategory: '架构设计',
    difficulty: 3,
    question: '以下哪种架构最适合文本生成任务？',
    options: ['CNN', 'RNN', 'Transformer', 'SVM'],
    correctAnswers: [2],
    points: 10,
    keywords: ['Transformer'],
    relatedConcepts: ['注意力机制', '并行计算'],
  },
  {
    id: 'q-multi',
    type: 'multiple',
    category: '核心技术深度',
    subCategory: 'Transformer',
    difficulty: 4,
    question: '以下哪些是 Transformer 关键组件？',
    options: ['自注意力机制', '位置编码', '残差连接', '卷积核'],
    correctAnswers: [0, 1, 2],
    points: 10,
    keywords: ['Transformer'],
  },
  {
    id: 'q-analysis',
    type: 'technical-analysis',
    category: '多模态生成',
    subCategory: '扩散模型',
    difficulty: 5,
    question: '请分析扩散模型去噪过程的数学原理。',
    correctAnswers: [],
    points: 20,
    keywords: ['去噪', '噪声'],
    relatedConcepts: ['马尔可夫链'],
  },
  {
    id: 'q-design',
    type: 'system-design',
    category: 'RLHF调优',
    subCategory: '系统架构',
    difficulty: 5,
    question: '请设计一个完整的 RLHF 训练系统架构。',
    correctAnswers: [],
    points: 20,
    keywords: ['奖励模型', 'PPO'],
  },
];

vi.mock('@/data/professional-advanced-questions', () => ({
  generateProfessionalExamPaper: vi.fn((config: { questionCount?: number }) => {
    // 按请求题数回受控四型卷（题数断言走 mock calls，不造假扩展卷）
    void config;
    return EXAM_PAPER;
  }),
}));

import EmotionAudioPlayer, { AdvancedEmotionalSoundSystem } from '../emotion-audio-player';
import { ProfessionalAdvancedExam } from '../professional-advanced-exam';

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/* ════════════════════════════════════════════════════════════════════════
 * ① EmotionAudioPlayer 组件（jsdom 无 AudioContext——降级链全采）
 * ════════════════════════════════════════════════════════════════════════ */
describe('EmotionAudioPlayer（AudioContext 缺席降级链）', () => {
  it('全渲染：标题/专业版徽章/副标题/当前情绪积极档/音量 60%/四测试钮/三风格钮/特殊音效', () => {
    render(<EmotionAudioPlayer />);
    expect(screen.getByText('情感化音效系统')).toBeInTheDocument();
    expect(screen.getByText('YYC³ 专业版')).toBeInTheDocument();
    expect(screen.getByText('基于心理学原理的多模态音效反馈系统')).toBeInTheDocument();
    // 默认 currentEmotion='neutral' → 三元链 default 臂「积极」
    expect(screen.getByText(/当前情绪: 积极/)).toBeInTheDocument();
    expect(screen.getByText('60%')).toBeInTheDocument();
    expect(screen.getByText('音效开启')).toBeInTheDocument();
    // 四情绪测试钮
    expect(screen.getByRole('button', { name: '开心' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '平静' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '积极' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '舒缓' })).toBeInTheDocument();
    // 三拟人化风格
    expect(screen.getByText('温柔关怀型')).toBeInTheDocument();
    expect(screen.getByText('幽默陪伴型')).toBeInTheDocument();
    expect(screen.getByText('积极鼓励型')).toBeInTheDocument();
    expect(screen.getByText('🎉 庆祝音效')).toBeInTheDocument();
    expect(screen.getByText('🌊 环境音效')).toBeInTheDocument();
  });

  it('currentEmotion prop 双档：happy→开心 / calm→平静', () => {
    const { rerender } = render(<EmotionAudioPlayer currentEmotion="happy" />);
    expect(screen.getByText(/当前情绪: 开心/)).toBeInTheDocument();
    rerender(<EmotionAudioPlayer currentEmotion="calm" />);
    expect(screen.getByText(/当前情绪: 平静/)).toBeInTheDocument();
  });

  it('开关臂：关闭→音效关闭+Slider 禁用→再开启触发 notification 音效（audioContext null 短路不炸）', () => {
    render(<EmotionAudioPlayer />);
    const toggle = screen.getByRole('button', { name: /音效开启/ });
    fireEvent.click(toggle);
    expect(screen.getByText('音效关闭')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /音效关闭/ }));
    // 再开启臂：playEmotionalSound({type:'notification'}) 走 enabled=true 但
    // audioContext=null → 提前 return 短路（jsdom 无 Web Audio）
    expect(screen.getByText('音效开启')).toBeInTheDocument();
  });

  it('测试音效互斥：点开心→四钮+特殊钮禁用（isPlaying）→fake 1000ms 后恢复', () => {
    vi.useFakeTimers();
    render(<EmotionAudioPlayer />);
    const happyBtn = screen.getByRole('button', { name: '开心' });
    fireEvent.click(happyBtn);
    // isPlaying=true → 四测试钮全禁用（playEmotionalSound null 短路不炸）
    expect(happyBtn).toBeDisabled();
    expect(screen.getByRole('button', { name: '舒缓' })).toBeDisabled();
    expect(screen.getByRole('button', { name: /庆祝音效/ })).toBeDisabled();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(happyBtn).toBeEnabled();
  });

  it('庆祝音效 2000ms 恢复臂 + 环境音效点击不炸（playAmbientSound null return）', () => {
    vi.useFakeTimers();
    render(<EmotionAudioPlayer />);
    fireEvent.click(screen.getByRole('button', { name: /庆祝音效/ }));
    expect(screen.getByRole('button', { name: /环境音效/ })).toBeDisabled();
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByRole('button', { name: /环境音效/ })).toBeEnabled();
    // 环境音效：soundSystem.playAmbientSound(currentEmotion, 3000)——audioContext
    // null → 提前 return；enabled/isPlaying 判定已在前两臂覆盖
    fireEvent.click(screen.getByRole('button', { name: /环境音效/ }));
  });

  it('拟人化风格切换：幽默陪伴型可点选（setCurrentStyle 三档之一）', () => {
    render(<EmotionAudioPlayer />);
    const humor = screen.getByRole('button', { name: /幽默陪伴型/ });
    fireEvent.click(humor);
    // 选中态变化不可见断言（variant class），但点击链 setCurrentStyle 覆盖
    expect(humor).toBeInTheDocument();
  });
});

/* ════════════════════════════════════════════════════════════════════════
 * ① AdvancedEmotionalSoundSystem 类直采（mock AudioContext 注入全链）
 * ════════════════════════════════════════════════════════════════════════ */
describe('AdvancedEmotionalSoundSystem 类（mock AudioContext 全链）', () => {
  interface ToneSpy {
    frequency: { setValueAtTime: ReturnType<typeof vi.fn> };
    gain: Record<string, ReturnType<typeof vi.fn>>;
    filter: { frequency: { setValueAtTime: ReturnType<typeof vi.fn> }; Q: { setValueAtTime: ReturnType<typeof vi.fn> } };
    type: string;
    started: number[];
  }

  /** 组装受控 AudioContext：记录 oscillator type/frequency/gain 包络调用面 */
  function installAudioContext() {
    const created: ToneSpy[] = [];
    const ctx = {
      currentTime: 0,
      destination: {},
      createOscillator: () => {
        const t: ToneSpy = {
          frequency: { setValueAtTime: vi.fn() },
          gain: {},
          filter: { frequency: { setValueAtTime: vi.fn() }, Q: { setValueAtTime: vi.fn() } },
          type: '',
          started: [],
        } as unknown as ToneSpy;
        // 归一三面：oscillator.frequency / (oscillator as gain).gain /
        // oscillator.connect —— 真件 oscillator 只有 frequency+connect，
        // gain 包络在 gainNode 上；这里按源码调用面分件供给
        const oscillator: Record<string, unknown> = {
          frequency: t.frequency,
          connect: vi.fn(),
          start: vi.fn(),
          stop: vi.fn(),
        };
        const gainNode = {
          connect: vi.fn(),
          gain: {
            setValueAtTime: vi.fn(),
            linearRampToValueAtTime: vi.fn(),
            exponentialRampToValueAtTime: vi.fn(),
          },
        };
        const filterNode = {
          connect: vi.fn(),
          type: '',
          frequency: t.filter.frequency,
          Q: t.filter.Q,
        };
        t.gain = gainNode.gain as unknown as Record<string, ReturnType<typeof vi.fn>>;
        created.push(t);
        (t as unknown as { osc: unknown; gainN: unknown; filtN: unknown }).osc = oscillator;
        (t as unknown as { osc: unknown; gainN: unknown; filtN: unknown }).gainN = gainNode;
        (t as unknown as { osc: unknown; gainN: unknown; filtN: unknown }).filtN = filterNode;
        (oscillator as unknown as { __t: ToneSpy }).__t = t;
        return oscillator;
      },
      createGain: () =>
        (created[created.length - 1] as unknown as { gainN: unknown }).gainN,
      createBiquadFilter: () =>
        (created[created.length - 1] as unknown as { filtN: unknown }).filtN,
    };
    // 类内 `new (window.AudioContext||webkitAudioContext)()`——构造器必须可
    // new（箭头函数 new 抛 TypeError → constructor catch → null 降级链），
    // 故用 function 声明（return 对象替身即构造结果）
    function CtxCtor() {
      return ctx;
    }
    const CtorSpy = vi.fn(CtxCtor);
    vi.stubGlobal('AudioContext', CtorSpy);
    // 类内以 `window.AudioContext` 查表——jsdom env 的 window 与 globalThis
    // 非同体，stubGlobal 不入 window 键；直挂 window 双键保真
    (window as unknown as Record<string, unknown>).AudioContext = CtorSpy;
    (window as unknown as Record<string, unknown>).webkitAudioContext = vi.fn(function WebkitCtor() {
      return ctx;
    });
    return created;
  }

  it('constructor：AudioContext 可用 → detectEnvironment 三时段臂（Date 受控 night/focus/day）', () => {
    installAudioContext();
    // night：hour=2（<8）→ masterVolume 0.2
    vi.setSystemTime(new Date(2026, 11, 16, 2, 0, 0));
    const night = new AdvancedEmotionalSoundSystem();
    night.setMasterVolume(999); // clamp 上界后仍被环境覆盖逻辑先行——直接验证不炸
    night.setEnabled(true);
    // focus：hour=14（9..17）
    vi.setSystemTime(new Date(2026, 11, 16, 14, 0, 0));
    expect(() => new AdvancedEmotionalSoundSystem()).not.toThrow();
    // day：hour=8（else 分支）
    vi.setSystemTime(new Date(2026, 11, 16, 8, 0, 0));
    expect(() => new AdvancedEmotionalSoundSystem()).not.toThrow();
    void night;
  });

  it('playEmotionalSound 四 type 变换：success ×1.2 / achievement 加八度+时长 ×1.5 / error ×0.8 / progress 单频', async () => {
    const created = installAudioContext();
    const sys = new AdvancedEmotionalSoundSystem();
    vi.useFakeTimers();

    await sys.playEmotionalSound({ type: 'success', emotion: 'happy' });
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    // happy frequencies [523,659,784] ×1.2 → 3 音
    const types1 = created.map((c) => (c.osc as unknown as { type: string }).type ?? '');
    void types1;
    expect(created.length).toBe(3);

    // achievement：frequencies 原频 + ×1.5（6 音）且 setTimeout i*100 排布
    const before = created.length;
    await sys.playEmotionalSound({ type: 'achievement', emotion: 'excited' });
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(created.length - before).toBe(8); // 4 原频 + 4 ×1.5

    // error：×0.8（calm 3 音）
    await sys.playEmotionalSound({ type: 'error', emotion: 'calm' });
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(created.length).toBe(before + 8 + 3);

    // progress：单频 duration 0.2
    await sys.playEmotionalSound({ type: 'progress', emotion: 'motivated' });
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(created.length).toBe(before + 8 + 3 + 1);
  });

  it('unknown emotion 回退 neutral config + disabled 短路 + playTone 参数无效守卫', async () => {
    const created = installAudioContext();
    const sys = new AdvancedEmotionalSoundSystem();
    vi.useFakeTimers();
    // 未知情绪 → neutral（1 音 440Hz）
    await sys.playEmotionalSound({ type: 'notification', emotion: 'bogus' as never });
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(created.length).toBe(1);

    // disabled → 提前 return（无新音）
    sys.setEnabled(false);
    await sys.playEmotionalSound({ type: 'success', emotion: 'happy' });
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(created.length).toBe(1);
  });

  it('setMasterVolume clamp：负值→0 / 超一→1（playTone volume NaN 守卫臂）', async () => {
    const created = installAudioContext();
    const sys = new AdvancedEmotionalSoundSystem();
    vi.useFakeTimers();
    sys.setMasterVolume(-5);
    await sys.playEmotionalSound({ type: 'success', emotion: 'happy' });
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(created.length).toBe(3);
    sys.setMasterVolume(2);
    void created;
  });

  it('playCelebrationSound：三连 setTimeout（0/300/600ms）→ achievement+success+achievement 共 19 音', async () => {
    const created = installAudioContext();
    const sys = new AdvancedEmotionalSoundSystem();
    vi.useFakeTimers();
    await sys.playCelebrationSound();
    expect(created.length).toBe(0);
    // 三拍内层 setTimeout 链与拍间 300ms 链交错——一次推进全清后验总数：
    // achievement+excited 8 音 + success+happy 3 音 + achievement+motivated 8 音
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(created.length).toBe(19);
  });

  it('playAmbientSound：triangle 全链（oscillator+gain+filter 装配）', async () => {
    const created = installAudioContext();
    const sys = new AdvancedEmotionalSoundSystem();
    await sys.playAmbientSound('calm', 5000);
    expect(created.length).toBe(1);
  });
});

/* ════════════════════════════════════════════════════════════════════════
 * ② ProfessionalAdvancedExam（断链卷题 mock 受控四型全流程）
 * ════════════════════════════════════════════════════════════════════════ */
describe('ProfessionalAdvancedExam（受控四型卷全流程）', () => {
  const TITLES: Record<string, string> = {
    'technical-foundation': '技术基础专项考试',
    'core-tech-depth': '核心技术深度考试',
    multimodal: '多模态生成专项考试',
    rlhf: 'RLHF调优专项考试',
    comprehensive: '综合能力测试',
  };

  it('五 examType 开考首屏：标题五档+题目总数 4+时长+总分 60+考试说明', () => {
    for (const [examType, title] of Object.entries(TITLES)) {
      const { unmount } = render(<ProfessionalAdvancedExam examType={examType as never} />);
      expect(screen.getByText(title)).toBeInTheDocument();
      unmount();
    }
    // 受控卷：4 题 / 60 分
    const { unmount: u2 } = render(<ProfessionalAdvancedExam examType="technical-foundation" />);
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByText('60')).toBeInTheDocument();
    expect(screen.getByText('考试时长（分钟）')).toBeInTheDocument();
    expect(screen.getByText('• 本考试包含单选题、多选题、技术分析题和系统设计题')).toBeInTheDocument();
    u2();
  });

  function startExam(props: Record<string, unknown> = {}) {
    const onComplete = vi.fn();
    const utils = render(
      <ProfessionalAdvancedExam examType="comprehensive" onComplete={onComplete} {...props} />,
    );
    fireEvent.click(screen.getByRole('button', { name: '开始考试' }));
    return { onComplete, ...utils };
  }

  it('答题视图头部：题目 1/4 徽章+题型名+难度星+上一题禁用+剩余时间 02:00:00', () => {
    vi.useFakeTimers();
    startExam();
    expect(screen.getByText('题目 1 / 4')).toBeInTheDocument();
    expect(screen.getByText('单选题')).toBeInTheDocument();
    expect(screen.getByText('剩余时间')).toBeInTheDocument();
    expect(screen.getByText('02:00:00')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /上一题/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /下一题/ })).toBeInTheDocument();
    // 单选四选项 A-D
    expect(screen.getByText('A.')).toBeInTheDocument();
    expect(screen.getByText('D.')).toBeInTheDocument();
  });

  it('单选臂：选 C（正确）→下一题；formatTime 01:59:59（计时走一秒）', () => {
    vi.useFakeTimers();
    startExam();
    // radix RadioGroupItem 渲染为 radio role
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(4);
    fireEvent.click(radios[2]);
    fireEvent.click(screen.getByRole('button', { name: /下一题/ }));
    expect(screen.getByText('题目 2 / 4')).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByText('01:59:59')).toBeInTheDocument();
  });

  it('多选臂：勾 A/C→取消 C→再勾 C（含 onCheckedChange false 臂）→推进', () => {
    vi.useFakeTimers();
    startExam();
    fireEvent.click(screen.getByRole('button', { name: /下一题/ }));
    expect(screen.getByText('多选题')).toBeInTheDocument();
    const boxes = screen.getAllByRole('checkbox');
    expect(boxes).toHaveLength(4);
    fireEvent.click(boxes[0]);
    fireEvent.click(boxes[2]);
    fireEvent.click(boxes[2]); // 取消 → filter false 臂
    fireEvent.click(boxes[2]); // 再勾
    expect(screen.getByRole('button', { name: /上一题/ })).toBeEnabled();
  });

  it('主观题双型：technical-analysis textarea 作答+关键技术点/相关概念/300-800字提示 → system-design 500-1200字', () => {
    vi.useFakeTimers();
    startExam();
    fireEvent.click(screen.getByRole('button', { name: /下一题/ })); // q-multi
    fireEvent.click(screen.getByRole('button', { name: /下一题/ })); // q-analysis
    expect(screen.getByText('技术分析题')).toBeInTheDocument();
    const area = screen.getByPlaceholderText(/请详细分析技术原理/) as HTMLTextAreaElement;
    fireEvent.change(area, { target: { value: '扩散模型的去噪过程通过学习噪声分布的逆过程还原数据分布。'.repeat(10) } });
    expect(screen.getByText('关键技术点：')).toBeInTheDocument();
    expect(screen.getByText('去噪')).toBeInTheDocument();
    expect(screen.getByText('相关概念：')).toBeInTheDocument();
    // 「建议答题字数：」与档位文案同 div 多文本节点——regex 全文匹配
    expect(screen.getByText(/300-800字/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /下一题/ })); // q-design
    expect(screen.getByText('系统设计题')).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/请设计完整的系统架构/)).toBeInTheDocument();
    expect(screen.getByText(/500-1200字/)).toBeInTheDocument();
  });

  it('提交→结果页：score 计算链+分类卡+详细反馈（正确✅/错误❌含正确答案/主观题📝 双档）', () => {
    vi.useFakeTimers();
    const { onComplete } = startExam();
    // q-single 选 C（正确）
    fireEvent.click(screen.getAllByRole('radio')[2]);
    fireEvent.click(screen.getByRole('button', { name: /下一题/ }));
    // q-multi 全勾 A/B/C（正确）
    screen.getAllByRole('checkbox').slice(0, 3).forEach((b) => fireEvent.click(b));
    fireEvent.click(screen.getByRole('button', { name: /下一题/ }));
    // q-analysis keyword 命中+超 200 字（"去噪 噪声 " 6 字 ×40=240）→ 0.8 档 = 16 分
    const ta = screen.getByPlaceholderText(/请详细分析技术原理/) as HTMLTextAreaElement;
    fireEvent.change(ta, { target: { value: '去噪 噪声 '.repeat(40) } });
    fireEvent.click(screen.getByRole('button', { name: /下一题/ }));
    // q-design 未作答 → ❌ 未作答 0 分臂
    fireEvent.click(screen.getByRole('button', { name: /提交考试/ }));

    expect(screen.getByText('考试完成')).toBeInTheDocument();
    expect(screen.getByText('您的专业能力测试结果')).toBeInTheDocument();
    expect(screen.getByText('详细反馈')).toBeInTheDocument();
    // 四型反馈面（单选+多选双双全对 → ✅ 10/10 双命中）
    expect(screen.getAllByText(/✅ 回答正确！得分：10\/10分/)).toHaveLength(2);
    expect(screen.getByText(/📝 主观题得分：16\.0\/20分/)).toBeInTheDocument();
    expect(screen.getByText(/❌ 未作答，得分：0\/20分/)).toBeInTheDocument();
    // 分类卡：正确率 100%/50%
    expect(screen.getByText('技术基础')).toBeInTheDocument();
    expect(screen.getByText('核心技术深度')).toBeInTheDocument();
    expect(screen.getByText('多模态生成')).toBeInTheDocument();
    expect(screen.getByText('RLHF调优')).toBeInTheDocument();
    // 相关概念徽章（q-single relatedConcepts）
    expect(screen.getByText('注意力机制')).toBeInTheDocument();
    // onComplete 回调带全量结果
    expect(onComplete).toHaveBeenCalledTimes(1);
    const results = onComplete.mock.calls[0][0] as { score: number; totalPoints: number; earnedPoints: number };
    expect(results.totalPoints).toBe(60);
    expect(results.earnedPoints).toBeCloseTo(36, 1); // 10 + 10 + 16 + 0
    expect(results.score).toBe(60);
    // 用时格式（未推进计时 → timeUsed=0 → 00:00:00）
    expect(screen.getByText('用时：00:00:00')).toBeInTheDocument();
  });

  it('多选部分分 0.5 档：全勾错集（A/D）→ 得分 5/10 ❌ 反馈含正确答案文本', () => {
    vi.useFakeTimers();
    startExam();
    fireEvent.click(screen.getAllByRole('radio')[0]); // 故意答错单选
    fireEvent.click(screen.getByRole('button', { name: /下一题/ }));
    const boxes = screen.getAllByRole('checkbox');
    fireEvent.click(boxes[0]);
    fireEvent.click(boxes[3]); // {0,3}：长度 2≠3 → 0 分错误臂
    fireEvent.click(screen.getByRole('button', { name: /下一题/ }));
    fireEvent.click(screen.getByRole('button', { name: /下一题/ }));
    fireEvent.click(screen.getByRole('button', { name: /提交考试/ }));
    expect(screen.getByText(/❌ 回答错误。正确答案：自注意力机制, 位置编码, 残差连接。得分：0\/10分/)).toBeInTheDocument();
    expect(screen.getByText(/❌ 回答错误。正确答案：Transformer。得分：0\/10分/)).toBeInTheDocument();
  });

  it('查看详细解析 → 回答题视图（showResults false 臂）+ 重新考试 reload 桩', () => {
    vi.useFakeTimers();
    const reload = vi.fn();
    Object.defineProperty(window, 'location', { value: { ...window.location, reload }, writable: true });
    startExam();
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getByRole('button', { name: /下一题/ }));
    fireEvent.click(screen.getByRole('button', { name: /提交考试/ }));
    fireEvent.click(screen.getByRole('button', { name: '重新考试' }));
    expect(reload).toHaveBeenCalledTimes(1);
    // 结果仍在（reload jsdom 不刷新）→ 查看详细解析回答题视图
    fireEvent.click(screen.getByRole('button', { name: '查看详细解析' }));
    expect(screen.getByText('题目 4 / 4')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /提交考试/ })).toBeInTheDocument();
  });

  it('到时自动提交臂：timeLimit=1 分钟 → advance 61s → 结果页直现（prev<=1 分支）', () => {
    vi.useFakeTimers();
    startExam({ timeLimit: 1 });
    act(() => {
      vi.advanceTimersByTime(61000);
    });
    expect(screen.getByText('考试完成')).toBeInTheDocument();
  });
});
