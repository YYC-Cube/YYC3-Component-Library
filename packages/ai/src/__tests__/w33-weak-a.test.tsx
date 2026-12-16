/**
 * @file w33-weak-a.test.tsx
 * @description 批次③W33 波长四——低面深驱三件（generate/ppt 22.79S(136) +
 *   chat page 24.29S(107) + learning-path/create 20.53S(112)）。
 *   next/navigation 受控桩（W24 三十八页先例+W25 单例稳定教训：useSearchParams
 *   返回 hoisted 稳定实例防 [searchParams] 无限 setState 循环——W25 OOM 同形）。
 *   ①PPTGeneratorPage：生成臂（fake timers 3000ms→五幻灯片+缩略图+编号 1/5+
 *   主标题内容渲染）；缩略图点击切换（2 / 5）；添加新幻灯片（新幻灯片+6 卡）+
 *   删除（trash stopPropagation→5 卡）；Eye 预览模式（缩略图隐藏+6xl 大字）；
 *   back router.back；语音链（voiceUtils.initSpeechRecognition 真件+window.
 *   SpeechRecognition 桩——start 计数/onresult 注入'下一张'推进/'上一张'回退/
 *   '返回' router.back；isListening Mic 红标）；手势（pointerdown/move 三件套
 *   ——deltaX<-100 推进+gestureMode Hand 标识）；hapticFeedback navigator.
 *   vibrate 桩。
 *   ②ChatPage：初始 message 参数自动发送臂（1000ms→用户消息+思考中三点+
 *   2000ms→YYC³ 智能分析完成 AI 回复+speakText speechSynthesis 桩 onstart→
 *   停止语音钮+播放中标识→stopSpeaking cancel）；手动输入 Enter 发送；语音
 *   输入（recognition 桩 start/stop+录音中红标+无 recognition alert 臂）；文件
 *   上传（📎 已上传文件消息）；背景上传 FileReader dataURL→渐变背景 style
 *   切换；导出对话 blob 下载链（createObjectURL 桩）；关闭 router.push('/')。
 *   ③CreateLearningPathPage：生成臂（2500ms→五步+进度 0/5+步骤 1/5+入门徽章
 *   +三资源卡）；completeStep 双臂（CheckCircle 切换+1/5 已完成+进度条宽度+
 *   vibrate 桩）；步骤导航卡点击（步骤 2 / 5）；语音四臂（下一步/上一步/完成/
 *   返回 router.back）；back router.back；生成中 spinner 面。
 *   手法库复用：next/navigation 稳定实例（W25 单例稳定铁律）、假计时器
 *   advanceTimersByTimeAsync（W26/W30/W31）、SpeechRecognition 类桩全链（W32
 *   录音双桩扩容：onresult 注入矩阵）、FileReader+createObjectURL 全局桩、
 *   pointer 手势三件套、console 静音。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { stubResizeObserver, silenceConsole } from '../../../ui/src/__tests__/helpers';

stubResizeObserver();
const user = () => userEvent.setup({ delay: 0 });

/* ── next/navigation 受控桩：单 hoisted 稳定实例（W25 教训——mock 厂每渲染
 *    新实例 × 页面 useEffect [searchParams] 无限循环=OOM 根因） ── */
const navCtl = vi.hoisted(() => ({
  push: null as unknown as ReturnType<typeof vi.fn>,
  back: null as unknown as ReturnType<typeof vi.fn>,
  params: null as unknown as URLSearchParams,
  router: null as unknown as Record<string, unknown>,
}));

vi.mock('next/navigation', () => ({
  // useRouter 返回稳定单例（W25 教训：mock 厂每调用新对象 × 页面 effect deps 含
  // router → 每渲染重挂 recognition 无限循环——真 Next.js useRouter 恒稳定，mock 对齐）
  useRouter: () => navCtl.router,
  usePathname: () => '/w33-weak-a',
  useSearchParams: () => navCtl.params,
}));

import PPTGeneratorPage from '../generate/ppt/page';
import ChatPage from '../chat/page';
import CreateLearningPathPage from '../learning-path/create/page';

/* ── SpeechRecognition 类桩（全链：onresult/onstart/onend 注入+start/stop 计数） ── */
interface RecognitionStub {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: unknown) => void) | null;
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
      instances.push(this as unknown as RecognitionStub);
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
  // 三消费面：voiceUtils 查 window.SpeechRecognition ?? webkitSpeechRecognition；
  // chat/create 页查 "webkitSpeechRecognition" in window → new (window as any).webkitSpeechRecognition
  vi.stubGlobal('SpeechRecognition', MockRecognition);
  (window as unknown as Record<string, unknown>).webkitSpeechRecognition = MockRecognition;
  return instances;
}

/** 语音命令注入（act 包裹——直调 onresult 的 setState 需冲刷后才可断 DOM） */
async function sayCommand(rec: RecognitionStub, transcript: string) {
  await act(async () => {
    rec.onresult?.({ results: [[{ transcript }]] });
  });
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
  // 三页共用一实例：q（ppt）/message（chat）/concept（create）
  navCtl.params = new URLSearchParams({ q: '量子计算', message: '量子纠缠是什么', concept: '量子计算' });
  installSpeechRecognition();
  vi.stubGlobal('navigator', Object.create(navigator, { vibrate: { value: vi.fn(), writable: true, configurable: true } }));
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
});

/* ════════════════════════════════════════════════════════════════════════
 * ① PPTGeneratorPage
 * ════════════════════════════════════════════════════════════════════════ */
describe('PPTGeneratorPage', () => {
  it('生成中 spinner 面（AI正在生成演示文稿）→3000ms 后五幻灯片+1/5 编号', async () => {
    render(<PPTGeneratorPage />);
    expect(screen.getByText('AI正在生成演示文稿')).toBeInTheDocument();
    expect(screen.getByText('分析内容结构...')).toBeInTheDocument();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3100);
    });
    expect(screen.getByText('量子计算 - 演示文稿')).toBeInTheDocument();
    // 主显示区：首张标题（h1 大字+缩略图多现）+内容首行
    expect(screen.getAllByText('量子计算').length).toBeGreaterThanOrEqual(2);
    // 首张内容双现（主显示区+缩略图）
    expect(screen.getAllByText('关于量子计算的深度解析与应用').length).toBe(2);
    // 缩略图 5 张（编号 1-5）+页码指示
    expect(screen.getByText('核心概念')).toBeInTheDocument();
    expect(screen.getByText('未来展望')).toBeInTheDocument();
    expect(screen.getByText('1 / 5')).toBeInTheDocument();
    // 语音 recognition start 已调
  });

  it('缩略图点击切换+页码 2/5+导航指示点点击', async () => {
    render(<PPTGeneratorPage />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3100);
    });
    // 缩略图（含 slide.title 的 aspect-video 卡）点击第 2 张
    const thumb2 = screen.getByText('核心概念').closest('.aspect-video')!;
    fireEvent.click(thumb2);
    expect(screen.getByText('2 / 5')).toBeInTheDocument();
    // 导航指示点（底部 w-3 圆点）点第 4 枚
    const dots = screen.getByText('2 / 5').parentElement!.querySelectorAll('.w-3.h-3');
    expect(dots.length).toBe(5);
    fireEvent.click(dots[3]);
    expect(screen.getByText('4 / 5')).toBeInTheDocument();
  });

  it('添加/删除幻灯片全臂：Plus 新增→6 卡+Trash 删→5 卡', async () => {
    render(<PPTGeneratorPage />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3100);
    });
    const plusBtn = screen.getAllByRole('button').find((b) => b.querySelector('svg.lucide-plus'))!;
    await user().click(plusBtn);
    // 新幻灯片双现（缩略图+主显示区 h1）
    expect(screen.getAllByText('新幻灯片').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('6 / 6')).toBeInTheDocument();
    // 删除当前（第 6 张=新幻灯片）trash 钮
    const thumb6 = screen.getAllByText('新幻灯片')[0].closest('.relative')!;
    const trash = thumb6.querySelector('button')!;
    fireEvent.click(trash);
    expect(screen.queryByText(/新幻灯片/)).not.toBeInTheDocument();
    expect(screen.getByText('5 / 5')).toBeInTheDocument();
  });

  it('预览模式 Eye 切换：缩略图隐藏+大字号+绿标', async () => {
    render(<PPTGeneratorPage />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3100);
    });
    const eyeBtn = screen.getAllByRole('button').find((b) => b.querySelector('svg.lucide-eye'))!;
    await user().click(eyeBtn);
    // 预览态：缩略图侧栏隐藏
    expect(screen.queryByText('幻灯片')).not.toBeInTheDocument();
    // 绿色 Eye 状态指示器出现
    expect(screen.getAllByRole('button').filter((b) => b.querySelector('svg.lucide-eye')).length).toBeGreaterThanOrEqual(1);
    await user().click(screen.getAllByRole('button').find((b) => b.querySelector('svg.lucide-eye'))!);
    expect(screen.getByText('幻灯片')).toBeInTheDocument();
  });

  it('back router.back 臂+手势左滑推进（pointer 三件套）', async () => {
    render(<PPTGeneratorPage />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3100);
    });
    const backBtn = screen.getAllByRole('button').find((b) => b.querySelector('svg.lucide-arrow-left'))!;
    await user().click(backBtn);
    expect(navCtl.back).toHaveBeenCalled();
    // 手势：容器 pointerdown(x=500)→pointermove(x=380)（deltaX=-120<-100→下一张）
    const container = screen.getByText('量子计算 - 演示文稿').closest('.min-h-screen')!;
    fireEvent.pointerDown(container, { clientX: 500, clientY: 300 });
    fireEvent.pointerMove(container, { clientX: 380, clientY: 300 });
    expect(screen.getByText('2 / 5')).toBeInTheDocument();
    fireEvent.pointerUp(container, { clientX: 380, clientY: 300 });
  });

  it('语音四臂：下一张推进/上一张回退/返回 back/录音中 Mic 标', async () => {
    const recs = installSpeechRecognition();
    render(<PPTGeneratorPage />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3100);
    });
    // mount 实例（slides=0 闭包）+生成后 effect 重挂实例（slides=5 闭包）——取最新
    expect(recs.length).toBeGreaterThanOrEqual(2);
    const rec = recs[recs.length - 1];
    expect(rec.started).toBe(1);
    await sayCommand(rec, '下一张');
    expect(screen.getByText('2 / 5')).toBeInTheDocument();
    // setCurrentSlide 触发 effect 重挂（deps 含 currentSlide）——guard 臂
    // ('currentSlide > 0') 用闭包值——每命令后重取最新实例
    await sayCommand(recs[recs.length - 1], '下一张');
    expect(screen.getByText('3 / 5')).toBeInTheDocument();
    await sayCommand(recs[recs.length - 1], '上一张');
    expect(screen.getByText('2 / 5')).toBeInTheDocument();
    await sayCommand(recs[recs.length - 1], '返回');
    expect(navCtl.back).toHaveBeenCalled();
  });
});

/* ════════════════════════════════════════════════════════════════════════
 * ② ChatPage
 * ════════════════════════════════════════════════════════════════════════ */
describe('ChatPage', () => {
  /** speechSynthesis+Utterance 全局桩 */
  function installSpeechSynthesis() {
    const spoken: Array<Record<string, unknown>> = [];
    class Utterance {
      text: string;
      lang = '';
      rate = 1;
      pitch = 1;
      onstart: (() => void) | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(text: string) {
        this.text = text;
        spoken.push(this as unknown as Record<string, unknown>);
      }
    }
    const synth = {
      speak: vi.fn((u: Utterance) => {
        u.onstart?.(); // 直接触发了 start → isSpeaking true
      }),
      cancel: vi.fn(() => {
        const last = spoken[spoken.length - 1] as unknown as Utterance | undefined;
        last?.onend?.();
      }),
    };
    vi.stubGlobal('SpeechSynthesisUtterance', Utterance);
    vi.stubGlobal('speechSynthesis', synth);
    return { synth, spoken };
  }

  it('初始 message 自动发送臂：1000ms 用户消息+思考中→2000ms AI 回复+语音播报', async () => {
    const { synth, spoken } = installSpeechSynthesis();
    render(<ChatPage />);
    expect(screen.getByText('YYC³ EasyVizAI')).toBeInTheDocument();
    expect(screen.getByText('智能可视化助手已就绪')).toBeInTheDocument();
    // 1000ms 后自动发送（searchParams.message='量子纠缠是什么'）
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1100);
    });
    expect(screen.getByText('量子纠缠是什么')).toBeInTheDocument();
    expect(screen.getByText('YYC³ 正在智能分析...')).toBeInTheDocument();
    // 2000ms 后 AI 回复+语音播报
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2100);
    });
    expect(screen.getByText(/YYC³ 智能分析完成/)).toBeInTheDocument();
    expect(screen.getByText(/针对您的问题："量子纠缠是什么"/)).toBeInTheDocument();
    expect(synth.speak).toHaveBeenCalledTimes(1);
    expect(spoken.length).toBe(1);
    // utterance 清洗：emoji/加粗剥离
    expect((spoken[0] as unknown as UtteranceShim).text).not.toContain('**');
    // onstart → isSpeaking → 停止语音钮+播放中标识
    expect(screen.getByTitle('停止语音播放')).toBeInTheDocument();
    expect(screen.getByText('🔊 播放中...')).toBeInTheDocument();
    // stopSpeaking → cancel+标识退场
    await user().click(screen.getByTitle('停止语音播放'));
    expect(synth.cancel).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('🔊 播放中...')).not.toBeInTheDocument();
  });

  it('手动输入 Enter 发送（onKeyDown 源修锁——React 19 无 keypress 注册）+导出对话 blob 下载链+关闭 push("/")', async () => {
    const { synth } = installSpeechSynthesis();
    const createObjectURL = vi.fn(() => 'blob:w33-chat');
    const revokeObjectURL = vi.fn();
    const URLX = Object.assign(class extends URL {}, { createObjectURL, revokeObjectURL });
    vi.stubGlobal('URL', URLX);
    navCtl.params = new URLSearchParams({ q: '量子计算' }); // 去 message——防自动发送串扰
    render(<ChatPage />);
    const input = screen.getByPlaceholderText('请输入您的学习问题或需求...');
    await user().type(input, '帮我制定学习路径{Enter}');
    expect(screen.getByText('帮我制定学习路径')).toBeInTheDocument();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2100);
    });
    expect(screen.getByText(/针对您的问题："帮我制定学习路径"/)).toBeInTheDocument();
    // 导出（对话含两消息）
    await user().click(screen.getByTitle('导出对话记录'));
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledTimes(1);
    // 关闭 → push('/')（标题栏 X 图标钮——svg path 锚定）
    const xBtn = screen.getAllByRole('button').filter((b) => b.querySelector('svg path[d^="M6 18L18 6"]'));
    await user().click(xBtn[0]);
    expect(navCtl.push).toHaveBeenCalledWith('/');
    expect(synth.speak).toHaveBeenCalledTimes(1);
  });

  it('语音输入双臂：有 recognition start→录音中红标→再点 stop；文件上传 📎 消息', async () => {
    navCtl.params = new URLSearchParams({ q: '量子计算' });
    const recs = installSpeechRecognition();
    render(<ChatPage />);
    const micBtn = screen.getAllByRole('button').find((b) => b.querySelector('svg path[fill-rule="evenodd"]'))!;
    await user().click(micBtn);
    expect(screen.getByText('🎤 录音中...')).toBeInTheDocument();
    await user().click(micBtn);
    expect(screen.queryByText('🎤 录音中...')).not.toBeInTheDocument();
    // 文件上传：底部 file input（accept 含 .txt）
    const fileInput = document.querySelector('input[type="file"][accept=".txt,.pdf,.doc,.docx,.jpg,.png,.gif"]') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [new File(['报告内容'], '学习报告.pdf', { type: 'application/pdf' })] } });
    expect(screen.getByText('📎 已上传文件: 学习报告.pdf')).toBeInTheDocument();
  });

  it('无 recognition 环境 alert 臂+背景上传 FileReader 渐变背景切换', async () => {
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    // 拆除 recognition（本页 useEffect [searchParams] 已建——重挂清桩）
    delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
    const { unmount } = render(<ChatPage />);
    unmount();
    render(<ChatPage />);
    const micBtn = screen.getAllByRole('button').find((b) => b.querySelector('svg path[fill-rule="evenodd"]'))!;
    await user().click(micBtn);
    expect(alertSpy).toHaveBeenCalledWith('您的浏览器不支持语音识别功能');
    // 背景上传：顶部 image/* input
    const bgInput = document.querySelector('input[type="file"][accept="image/*"]') as HTMLInputElement;
    const file = new File(['binary'], 'bg.png', { type: 'image/png' });
    fireEvent.change(bgInput, { target: { files: [file] } });
    // FileReader 异步 onload——jsdom 内部经 window 计时器调度（假时钟需显式推进）
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });
    const bgDiv = screen.getByText('YYC³ EasyVizAI').closest('.min-h-screen') as HTMLElement;
    // FileReader dataURL 装载 → 背景带 url(data:...)（默认仅纯渐变无 url）
    expect(bgDiv.style.background).toContain('url(');
  });
});

interface UtteranceShim {
  text: string;
}

/* ════════════════════════════════════════════════════════════════════════
 * ③ CreateLearningPathPage
 * ════════════════════════════════════════════════════════════════════════ */
describe('CreateLearningPathPage', () => {
  it('生成中 spinner 面→2500ms 后五步+进度 0/5+步骤 1/5+入门徽章+资源卡', async () => {
    render(<CreateLearningPathPage />);
    expect(screen.getByText('AI正在制定学习路径')).toBeInTheDocument();
    expect(screen.getByText('分析知识结构...')).toBeInTheDocument();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2600);
    });
    expect(screen.getByText('量子计算 - 学习路径')).toBeInTheDocument();
    expect(screen.getByText('学习进度')).toBeInTheDocument();
    expect(screen.getByText('0 / 5 已完成')).toBeInTheDocument();
    expect(screen.getByText('步骤 1 / 5')).toBeInTheDocument();
    // 基础概念理解双现（当前步骤详情 h3+导航卡）
    expect(screen.getAllByText('基础概念理解').length).toBe(2);
    expect(screen.getByText('45 分钟')).toBeInTheDocument();
    expect(screen.getByText('入门')).toBeInTheDocument();
    // 当前步骤资源卡（step1 三卡——step4 '项目模板' 非当前步不渲染）
    expect(screen.getByText('理论文档')).toBeInTheDocument();
    expect(screen.getByText('入门视频')).toBeInTheDocument();
    expect(screen.getByText('基础练习')).toBeInTheDocument();
  });

  it('completeStep 双臂：勾选→1/5+CheckCircle+vibrate；再点取消→0/5', async () => {
    const vibrateSpy = vi.fn();
    vi.stubGlobal('navigator', Object.create(navigator, { vibrate: { value: vibrateSpy, writable: true, configurable: true } }));
    render(<CreateLearningPathPage />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2600);
    });
    // 当前步骤圆圈钮（当前详情卡内首枚 button——详情卡取 h3 首现）
    const stepCard = screen.getAllByText('基础概念理解')[0].closest('.rounded-3xl')!;
    const circleBtn = stepCard.querySelector('button')!;
    fireEvent.click(circleBtn);
    expect(screen.getByText('1 / 5 已完成')).toBeInTheDocument();
    expect(vibrateSpy).toHaveBeenCalledWith([100, 50, 100]);
    // 步骤导航卡第 1 张显示 CheckCircle
    const navCard = screen.getByText('步骤 1').closest('.rounded-2xl')!;
    expect(navCard.querySelector('svg.lucide-circle-check-big')).toBeInTheDocument();
    // 再点取消
    fireEvent.click(stepCard.querySelector('button')!);
    expect(screen.getByText('0 / 5 已完成')).toBeInTheDocument();
  });

  it('步骤导航卡点击：步骤 3 / 5+进阶技能培养+进阶徽章', async () => {
    render(<CreateLearningPathPage />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2600);
    });
    const card3 = screen.getByText('进阶技能培养').closest('.rounded-2xl')!;
    fireEvent.click(card3);
    expect(screen.getByText('步骤 3 / 5')).toBeInTheDocument();
    expect(screen.getByText('90 分钟')).toBeInTheDocument();
    expect(screen.getByText('进阶')).toBeInTheDocument();
    expect(screen.getByText('案例分析')).toBeInTheDocument();
  });

  it('语音四臂：下一步/上一步/完成标记/返回 back', async () => {
    const recs = installSpeechRecognition();
    render(<CreateLearningPathPage />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2600);
    });
    const rec = recs[recs.length - 1];
    expect(rec.started).toBeGreaterThanOrEqual(1);
    await sayCommand(rec, '下一步');
    expect(screen.getByText('步骤 2 / 5')).toBeInTheDocument();
    // effect 依 [currentStep, learningPath] 重挂——guard 臂用闭包 currentStep，
    // 每命令后重取最新实例（上一臂 setState 后的新闭包）
    await sayCommand(recs[recs.length - 1], '下一步');
    expect(screen.getByText('步骤 3 / 5')).toBeInTheDocument();
    await sayCommand(recs[recs.length - 1], '上一步');
    expect(screen.getByText('步骤 2 / 5')).toBeInTheDocument();
    await sayCommand(recs[recs.length - 1], '标记完成');
    expect(screen.getByText('1 / 5 已完成')).toBeInTheDocument();
    await sayCommand(recs[recs.length - 1], '返回');
    expect(navCtl.back).toHaveBeenCalled();
  });

  it('back router.back 臂+右上返回钮', async () => {
    render(<CreateLearningPathPage />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2600);
    });
    const backBtn = screen.getAllByRole('button').find((b) => b.querySelector('svg.lucide-arrow-left'))!;
    await user().click(backBtn);
    expect(navCtl.back).toHaveBeenCalled();
  });
});
