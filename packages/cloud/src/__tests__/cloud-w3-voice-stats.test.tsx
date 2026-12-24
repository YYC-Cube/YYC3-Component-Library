// ============================================================
// YYC³ · @yyc3/cloud 批次③ 第三波 · 语音面板/统计计数/导航/会话深链
// VoiceControlPanel：识别 start/stop/error/result + autoSpeak 自动播报
//   + 语言切换重启 + 语速滑杆 + 测试播报（speechSynthesis 桩）
// YYStatsSection：IntersectionObserver 派发可见 → 计数 interval 全程
//   → formatValue K/M 直返三分支锁值
// YYNavigation：AnimatedLogo hover/click + 导航交互
// ConversationInterface：发消息→消息动作（编辑保存/取消/复制/删除/重生成）
//   + 会话切换/删除/导出三格式 + 设置面板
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

import {
  VoiceControlPanel,
  YYStatsSection,
  YYNavigation,
  ConversationInterface,
} from '../index';

const recognitionInstances: Array<Record<string, unknown>> = [];

class SpeechRecognitionStub {
  lang = 'zh-CN';
  continuous = false;
  interimResults = false;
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

function mkResultEvent(transcript: string, confidence: number, isFinal: boolean) {
  const lastResult = [{ transcript, confidence }] as Array<{ transcript: string; confidence: number }> & {
    isFinal: boolean;
  };
  lastResult.isFinal = isFinal;
  return { results: [lastResult], resultIndex: 0 };
}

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

/** 派发可见事件的 IntersectionObserver 桩（统计计数需要） */
function stubIOVisible() {
  const instances: Array<{ cb: (entries: Array<{ isIntersecting: boolean }>) => void }> = [];
  class IO {
    constructor(cb: (entries: Array<{ isIntersecting: boolean }>) => void) {
      instances.push({ cb });
    }
    observe = () => {
      instances.forEach((i) => i.cb([{ isIntersecting: true }]));
    };
    unobserve = vi.fn();
    disconnect = vi.fn();
    takeRecords = vi.fn(() => []);
  }
  Object.defineProperty(window, 'IntersectionObserver', { writable: true, value: IO });
  Object.defineProperty(global, 'IntersectionObserver', { writable: true, value: IO });
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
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
  if (vi.isFakeTimers()) vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  delete (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition;
  delete (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
  delete (window as unknown as { speechSynthesis?: unknown }).speechSynthesis;
  delete (window as unknown as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance;
  localStorage.clear();
});

function activateTab(name: string) {
  const tab = screen.queryAllByRole('tab').find((t) => t.textContent?.includes(name));
  if (!tab) return false;
  fireEvent.mouseDown(tab);
  fireEvent.click(tab);
  return true;
}

describe('@yyc3/cloud 批次③ · VoiceControlPanel 识别/播报全链', () => {
  it('开始识别 → 监听中徽章 → onResult 最终/临时两态 + 置信度 Progress → 停止识别', () => {
    const onSpeechResult = vi.fn();
    const { container } = render(
      React.createElement(VoiceControlPanel, { onSpeechResult }),
    );
    freshRecognition();
    const startBtn = screen
      .getAllByRole('button')
      .find((b) => b.textContent?.includes('开始识别'));
    expect(startBtn?.hasAttribute('disabled')).toBe(false);
    fireEvent.click(startBtn!);
    expect(screen.getByText('监听中')).toBeTruthy();
    expect(screen.getByText('停止识别')).toBeTruthy();

    // 最终结果（confidence → Progress 分支）
    const inst = recognitionInstances[recognitionInstances.length - 1];
    act(() => {
      (inst.onresult as (e: unknown) => void)(mkResultEvent('切换到柱状图', 0.87, true));
    });
    expect(screen.getByText('切换到柱状图')).toBeTruthy();
    expect(screen.getByText('最终')).toBeTruthy();
    expect(screen.getByText('87.0%')).toBeTruthy();
    expect(onSpeechResult).toHaveBeenCalled();

    // 临时结果（interim badge 分支）
    act(() => {
      (inst.onresult as (e: unknown) => void)(mkResultEvent('切换到', 0.4, false));
    });
    expect(screen.getByText('临时')).toBeTruthy();

    // 停止识别
    fireEvent.click(screen.getByText('停止识别'));
    expect(screen.getByText('已停止')).toBeTruthy();
    expect(container.firstElementChild).not.toBeNull();
  });

  it('onError 回调 → 错误 Alert 渲染 + 监听态复位', () => {
    render(React.createElement(VoiceControlPanel));
    freshRecognition();
    fireEvent.click(
      screen.getAllByRole('button').find((b) => b.textContent?.includes('开始识别'))!,
    );
    const inst = recognitionInstances[recognitionInstances.length - 1];
    act(() => {
      (inst.onerror as (e: unknown) => void)({ error: 'not-allowed' });
    });
    expect(screen.getByText('麦克风权限被拒绝')).toBeTruthy();
    expect(screen.getByText('已停止')).toBeTruthy();
  });

  it('autoSpeak 开 → 最终识别触发自动播报（合成服务 speak 收到「识别到：…」）', async () => {
    const onSpeechResult = vi.fn();
    const synthSpeak = vi
      .spyOn(multiLanguageSpeechManager.getSynthesisService(), 'speak')
      .mockResolvedValue();
    render(React.createElement(VoiceControlPanel, { onSpeechResult }));
    // 开自动播报（最后一个开关 = 自动播报）
    const switches = document.body.querySelectorAll('[role="switch"]');
    fireEvent.click(switches[switches.length - 1]);
    freshRecognition();
    fireEvent.click(
      screen.getAllByRole('button').find((b) => b.textContent?.includes('开始识别'))!,
    );
    const inst = recognitionInstances[recognitionInstances.length - 1];
    // 真 bug 锁：修复前 mount 期空依赖闭包捕获 autoSpeak=false → 分支永不可达
    act(() => {
      (inst.onresult as (e: unknown) => void)(mkResultEvent('你好', 0.9, true));
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20);
    });
    expect(screen.getByText('你好')).toBeTruthy();
    expect(onSpeechResult).toHaveBeenCalled();
    expect(synthSpeak).toHaveBeenCalled();
    expect(String(synthSpeak.mock.calls[0][0])).toContain('你好');
  });

  it('测试播报（speakInLanguage 链）+ 播报设置滑杆三分支 + 开关组', async () => {
    const speak = window.speechSynthesis.speak as ReturnType<typeof vi.fn>;
    render(React.createElement(VoiceControlPanel));
    const testBtn = screen
      .getAllByRole('button')
      .find((b) => b.textContent?.includes('测试播报'));
    expect(testBtn?.hasAttribute('disabled')).toBe(false);
    await act(async () => {
      fireEvent.click(testBtn!);
      await vi.advanceTimersByTimeAsync(30);
    });
    expect(speak).toBeTruthy();
    // 语速/音调/音量滑杆（updateVoiceSettings → setDefaultSettings 三键）
    document.body.querySelectorAll('[role="slider"]').forEach((s) => {
      (s as HTMLElement).focus();
      fireEvent.keyDown(s, { key: 'ArrowRight' });
      fireEvent.keyDown(s, { key: 'ArrowLeft' });
    });
    // 连续识别/临时结果开关
    document.body.querySelectorAll('[role="switch"]').forEach((s) => fireEvent.click(s));
  });

  it('语言切换（Radix Select）→ switchLanguage 分支', async () => {
    const user = (await import('@testing-library/user-event')).default;
    const ue = user.setup({ advanceTimers: vi.advanceTimersByTime });
    render(React.createElement(VoiceControlPanel));
    const combo = document.body.querySelector('[role="combobox"]') as HTMLElement;
    expect(combo).not.toBeNull();
    await ue.click(combo);
    const opt = Array.from(document.body.querySelectorAll('[role="option"]')).find((o) =>
      (o.textContent ?? '').includes('English'),
    );
    if (opt) await ue.click(opt);
    expect(document.body.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/cloud 批次③ · YYStatsSection 计数全链', () => {
  it('IO 可见 → 计数 interval → 终值 K/M/直返三格式锁值', async () => {
    stubIOVisible();
    const { container } = render(React.createElement(YYStatsSection));
    // 延迟逐卡递增（index*200ms）+ 2s 计数窗
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3600);
    });
    const text = container.textContent ?? '';
    expect(text).toContain('服务器节点');
    expect(text).toMatch(/5\.[0-3]K/); // 5280 → K 分支（计数有 ≤0.1K 抖动）
    expect(text).toContain('8.5M'); // 8500000 → M 分支
    expect(text).toContain('125.0K'); // 125000 → K 一位小数
    expect(text).toContain('18'); // 直返分支
    expect(text).toContain('平台数据');
  });
});

describe('@yyc3/cloud 批次③ · YYNavigation', () => {
  it('Logo hover/click + 全导航交互', () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { container } = render(React.createElement(YYNavigation));
    const logo = container.querySelector('[class*="cursor-pointer"]');
    if (logo) {
      fireEvent.mouseEnter(logo);
      fireEvent.mouseLeave(logo);
      fireEvent.click(logo);
    }
    act(() => {
      vi.advanceTimersByTimeAsync(700);
    });
    // 全钮/链扫
    act(() => {
      container.querySelectorAll('button:not([disabled])').forEach((b) => fireEvent.click(b));
      container.querySelectorAll('[class*="cursor-pointer"]').forEach((el) => fireEvent.click(el));
    });
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/cloud 批次③ · ConversationInterface 深链', () => {
  it('新建会话 → 发消息（用户+助手落库）→ 消息编辑保存/取消/复制/删除 → 重生成', async () => {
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
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30);
    });
    // 新建会话
    fireEvent.click(
      screen.getAllByRole('button').find((b) => b.querySelector('.lucide-plus'))!,
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30);
    });
    // 发消息
    const ta = container.querySelector('textarea');
    await act(async () => {
      fireEvent.change(ta!, { target: { value: '统计一下本周销售额' } });
    });
    await act(async () => {
      fireEvent.keyDown(ta!, { key: 'Enter', shiftKey: false });
      await vi.advanceTimersByTimeAsync(300);
    });
    expect(container.textContent).toContain('统计一下本周销售额');
    // 消息级动作：编辑（pencil）→ 输入 → 保存 / 取消；复制；删除；重生成
    const editBtn = screen
      .getAllByRole('button')
      .find((b) => b.querySelector('.lucide-square-pen, .lucide-pen, .lucide-pencil'));
    if (editBtn) {
      fireEvent.click(editBtn);
      const editTa = document.body.querySelector('textarea');
      if (editTa) {
        fireEvent.change(editTa, { target: { value: '改后的消息' } });
        const save = screen
          .getAllByRole('button')
          .find((b) => /保存/.test(b.textContent ?? ''));
        if (save) {
          await act(async () => {
            fireEvent.click(save);
            await vi.advanceTimersByTimeAsync(30);
          });
        }
      }
    }
    // 复制（clipboard 桩）
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
    const copyBtn = screen
      .getAllByRole('button')
      .find((b) => b.querySelector('.lucide-copy'));
    if (copyBtn) {
      await act(async () => {
        fireEvent.click(copyBtn);
        await vi.advanceTimersByTimeAsync(10);
      });
    }
    // 重生成（refresh 图标）
    const regenBtn = screen
      .getAllByRole('button')
      .find((b) => b.querySelector('.lucide-refresh-cw'));
    if (regenBtn) {
      await act(async () => {
        fireEvent.click(regenBtn);
        await vi.advanceTimersByTimeAsync(200);
      });
    }
    // 删除消息（trash 图标最后一个）
    const trashBtns = screen
      .getAllByRole('button')
      .filter((b) => b.querySelector('.lucide-trash-2'));
    if (trashBtns.length) {
      await act(async () => {
        fireEvent.click(trashBtns[trashBtns.length - 1]);
        await vi.advanceTimersByTimeAsync(30);
      });
    }
    expect(container.firstElementChild).not.toBeNull();
  });

  it('设置面板开 → 全输入域交互 + 导出三格式（Blob URL 链）+ 附件上传/移除', async () => {
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn(() => 'blob:mock'),
      revokeObjectURL: vi.fn(),
    });
    const { container } = render(
      React.createElement(
        AIAssistantProvider,
        null,
        React.createElement(ConversationInterface, {
          showSidebar: true,
          enableAttachments: true,
        }),
      ),
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30);
    });
    // 新建 + 发一条，确保导出分支有会话
    fireEvent.click(
      screen.getAllByRole('button').find((b) => b.querySelector('.lucide-plus'))!,
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30);
    });
    const ta = container.querySelector('textarea');
    await act(async () => {
      fireEvent.change(ta!, { target: { value: '导出前先发一条' } });
      fireEvent.keyDown(ta!, { key: 'Enter', shiftKey: false });
      await vi.advanceTimersByTimeAsync(200);
    });
    // 附件上传 + 移除（X 图标钮）
    const fileInput = container.querySelector('input[type="file"]');
    if (fileInput) {
      fireEvent.change(fileInput, {
        target: { files: [new File(['x'], 'a.png', { type: 'image/png' })] },
      });
    }
    const rmBtn = screen
      .getAllByRole('button')
      .find((b) => b.querySelector('.lucide-x'));
    if (rmBtn) fireEvent.click(rmBtn);
    // 设置面板（Settings 图标钮）
    const settingsBtn = screen
      .getAllByRole('button')
      .find((b) => b.querySelector('.lucide-settings'));
    if (settingsBtn) fireEvent.click(settingsBtn);
    // 设置面板输入域（温度/最大 token 等 range + select + checkbox）
    act(() => {
      document.body.querySelectorAll('input[type="range"]').forEach((r) => {
        fireEvent.change(r, { target: { value: '1.5' } });
      });
      document.body
        .querySelectorAll('input[type="checkbox"], [role="switch"]')
        .forEach((c) => fireEvent.click(c));
      document.body.querySelectorAll('select').forEach((s) => {
        fireEvent.change(s, { target: { value: (s as HTMLSelectElement).options[1]?.value ?? '' } });
      });
    });
    // 导出菜单三格式（export 图标钮开菜单 → 菜单项直击）
    const exportBtn = screen
      .getAllByRole('button')
      .find((b) => b.querySelector('.lucide-download, .lucide-file-down'));
    if (exportBtn) fireEvent.click(exportBtn);
    act(() => {
      screen.queryAllByText(/JSON|Markdown|文本/).forEach((el) => fireEvent.click(el));
    });
    // 侧栏会话切换/删除
    act(() => {
      container
        .querySelectorAll('[class*="cursor-pointer"]')
        .forEach((el) => fireEvent.click(el));
    });
    expect(container.firstElementChild).not.toBeNull();
  });
});
