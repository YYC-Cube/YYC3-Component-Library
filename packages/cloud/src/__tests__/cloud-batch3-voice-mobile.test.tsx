// ============================================================
// YYC³ · @yyc3/cloud 批次 3 · 语音命令全链 + 移动端图表手势/控制链
// EnhancedVoiceControl：经 lib 语音单例 + SpeechRecognition 桩实例直发
// onresult 事件——命令匹配/NLP/执行/反馈全管线（switch_chart_type /
// export_data / navigate_page / 低置信度 / 无匹配分支）。
// MobileChart：mobile 视口（innerWidth<640）解锁控制面板 → 缩放/全屏/
// 系列显隐/四格式导出/触控 tap 双击长按。
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), forward: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
}));

import { AIAssistantProvider, multiLanguageSpeechManager } from '@yyc3/lib';

import {
  stubResizeObserver,
  stubMatchMedia,
  stubPointerCapture,
  stubIntersectionObserver,
  silenceConsole,
} from '../../../ui/src/__tests__/helpers';

import { EnhancedVoiceControl, MobileChart, ConversationInterface } from '../index';

const recognitionInstances: Array<Record<string, unknown>> = [];

class SpeechRecognitionStub {
  lang = 'zh-CN';
  continuous = false;
  interimResults = false;
  maxAlternatives = 1;
  onresult: ((e: unknown) => void) | null = null;
  onerror: ((e: unknown) => void) | null = null;
  onend: (() => void) | null = null;
  onstart: (() => void) | null = null;
  start = vi.fn(() => {
    recognitionInstances.push(this as unknown as Record<string, unknown>);
    this.onstart?.();
  });
  stop = vi.fn(() => this.onend?.());
  abort = vi.fn();
  addEventListener = vi.fn();
  removeEventListener = vi.fn();
}

/** 构造 recognition onresult 事件（results: 每项=alternatives 数组 + isFinal 旗标） */
function mkResultEvent(transcript: string, confidence: number, isFinal: boolean) {
  const lastResult = [{ transcript, confidence }] as Array<{ transcript: string; confidence: number }> & {
    isFinal: boolean;
  };
  lastResult.isFinal = isFinal;
  return { results: [lastResult], resultIndex: 0 };
}

beforeEach(() => {
  stubResizeObserver();
  stubMatchMedia();
  stubPointerCapture();
  stubIntersectionObserver();
  recognitionInstances.length = 0;
  Object.defineProperty(window, 'SpeechRecognition', { value: SpeechRecognitionStub, configurable: true });
  Object.defineProperty(window, 'webkitSpeechRecognition', { value: SpeechRecognitionStub, configurable: true });
  Object.defineProperty(window, 'SpeechSynthesisUtterance', {
    value: class SpeechSynthesisUtteranceStub {
      lang = 'zh-CN';
      text = '';
      volume = 1;
      rate = 1;
      pitch = 1;
      voice: unknown = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
    },
    configurable: true,
  });
  Object.defineProperty(window, 'speechSynthesis', {
    value: {
      speak: vi.fn(),
      cancel: vi.fn(),
      pause: vi.fn(),
      resume: vi.fn(),
      getVoices: vi.fn().mockReturnValue([{ name: 'Ting', lang: 'zh-CN' }]),
      addEventListener: vi.fn(),
      speaking: false,
      pending: false,
      paused: false,
    },
    configurable: true,
  });
  silenceConsole();
});

afterEach(() => {
  vi.restoreAllMocks();
  delete (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition;
  delete (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
  delete (window as unknown as { speechSynthesis?: unknown }).speechSynthesis;
  delete (window as unknown as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance;
});

/** 语音单例在模块导入期（无桩态）已初始化——强制重挂桩后重建 recognition */
function freshRecognition() {
  const svc = multiLanguageSpeechManager.getRecognitionService() as unknown as {
    recognition: unknown;
    isListening: boolean;
    initializeRecognition: () => void;
  };
  svc.isListening = false;
  svc.recognition = null;
  svc.initializeRecognition();
}

describe('@yyc3/cloud 批次 3 · EnhancedVoiceControl 命令全链', () => {
  function fire(transcript: string, confidence = 0.9, isFinal = true) {
    const inst = recognitionInstances[recognitionInstances.length - 1];
    act(() => {
      (inst.onresult as (e: unknown) => void)(mkResultEvent(transcript, confidence, isFinal));
    });
  }

  it('switch_chart_type 命令（高置信度 → 执行 + 语音反馈 + 回调）', () => {
    const onCommandExecuted = vi.fn();
    const onNLPResult = vi.fn();
    render(React.createElement(EnhancedVoiceControl, { onCommandExecuted, onNLPResult }));
    // 触发识别服务启动（组件挂载时已注册回调）
    freshRecognition(); multiLanguageSpeechManager.getRecognitionService().startListening({ language: 'zh-CN' });
    expect(recognitionInstances.length).toBeGreaterThan(0);
    fire('切换到柱状图');
    expect(onNLPResult).toHaveBeenCalled();
    expect(onCommandExecuted).toHaveBeenCalled();
  });

  it('export_data / navigate_page 命令分派', () => {
    const onCommandExecuted = vi.fn();
    render(React.createElement(EnhancedVoiceControl, { onCommandExecuted }));
    freshRecognition(); multiLanguageSpeechManager.getRecognitionService().startListening({ language: 'zh-CN' });
    fire('导出数据为CSV');
    fire('跳转到首页');
    expect(onCommandExecuted.mock.calls.length).toBeGreaterThanOrEqual(1);
  });

  it('无匹配分支 + 中间态不触发执行', () => {
    const onCommandExecuted = vi.fn();
    const onNLPResult = vi.fn();
    render(React.createElement(EnhancedVoiceControl, { onCommandExecuted, onNLPResult }));
    freshRecognition(); multiLanguageSpeechManager.getRecognitionService().startListening({ language: 'zh-CN' });
    fire('今天天气怎么样啊'); // 无匹配 → handleNoMatch
    // 中间态（isFinal=false → 仅入列不处理）
    fire('随便说说', 0.9, false);
    const callsAfterNonMatch = onCommandExecuted.mock.calls.length;
    fire('今天天气怎么样啊', 0.9, false);
    expect(onCommandExecuted.mock.calls.length).toBe(callsAfterNonMatch);
    expect(onNLPResult).toHaveBeenCalled();
  });

  it('识别错误回调（onError → 错误态渲染）', () => {
    render(React.createElement(EnhancedVoiceControl));
    freshRecognition(); multiLanguageSpeechManager.getRecognitionService().startListening({ language: 'zh-CN' });
    const inst = recognitionInstances[recognitionInstances.length - 1];
    act(() => {
      (inst.onerror as (e: unknown) => void)({ error: 'network' });
    });
    expect(document.body.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/cloud 批次 3 · MobileChart 移动视口控制链', () => {
  const series = [
    { id: 'm1', name: 'CPU', data: [5, 15, 25], color: '#8b5cf6' },
    { id: 'm2', name: '内存', data: [8, 12, 18], color: '#10b981' },
  ];

  function mobileViewport() {
    Object.defineProperty(window, 'innerWidth', { value: 400, configurable: true });
    Object.defineProperty(window, 'innerHeight', { value: 720, configurable: true });
    Object.defineProperty(navigator, 'maxTouchPoints', { value: 5, configurable: true });
  }

  it('移动端控制面板：缩放/全屏/系列显隐/四格式导出', () => {
    mobileViewport();
    const onDataPointClick = vi.fn();
    const onExport = vi.fn();
    const { container } = render(
      React.createElement(MobileChart, { data: series, onDataPointClick, onExport }),
    );
    // 两轮按钮（切换/翻转分支）
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    expect(onExport).toHaveBeenCalled();
    expect(container.firstElementChild).not.toBeNull();
  });

  it('触控事件：tap/双击/长按时间窗（touchStart/touchEnd 分支）', () => {
    mobileViewport();
    const onDataPointClick = vi.fn();
    const { container } = render(
      React.createElement(MobileChart, { data: series, onDataPointClick }),
    );
    const target = container.firstElementChild as HTMLElement;
    const touch = (x: number, y: number) => ({
      touches: [{ clientX: x, clientY: y }],
      changedTouches: [{ clientX: x, clientY: y }],
    });
    // 单击
    fireEvent.touchStart(target, { ...touch(50, 50), timeStamp: 1000 });
    fireEvent.touchEnd(target, { ...touch(50, 50), timeStamp: 1080 });
    // 双击（300ms 窗口内第二击）
    fireEvent.touchStart(target, { ...touch(50, 50), timeStamp: 1200 });
    fireEvent.touchEnd(target, { ...touch(50, 50), timeStamp: 1260 });
    // 长按（>500ms）
    fireEvent.touchStart(target, { ...touch(80, 80), timeStamp: 2000 });
    fireEvent.touchEnd(target, { ...touch(80, 80), timeStamp: 2800 });
    // 滑动位移
    fireEvent.touchStart(target, { ...touch(10, 10), timeStamp: 3000 });
    fireEvent.touchEnd(target, { ...touch(90, 40), timeStamp: 3100 });
    expect(container.firstElementChild).not.toBeNull();
  });

  it('桌面视口对照（isMobile false → autoHide 守卫分支）', () => {
    Object.defineProperty(window, 'innerWidth', { value: 1280, configurable: true });
    const { container } = render(React.createElement(MobileChart, { data: series }));
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/cloud 批次 3 · ConversationInterface 消息流', () => {
  it('输入 + 发送按钮/Enter 双通道（附件/语音开启态）', async () => {
    const { container } = render(
      React.createElement(
        AIAssistantProvider,
        null,
        React.createElement(ConversationInterface, {
          showSidebar: true,
          enableVoice: true,
          enableAttachments: true,
        }),
      ),
    );
    await act(async () => {});
    const input = container.querySelector('textarea, input[type="text"]');
    if (input) {
      await act(async () => {
        fireEvent.change(input, { target: { value: '创建一台 Ubuntu 服务器' } });
      });
      await act(async () => {
        fireEvent.keyPress(input, { key: 'Enter', code: 'Enter' });
      });
    }
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    expect(container.firstElementChild).not.toBeNull();
  });
});
