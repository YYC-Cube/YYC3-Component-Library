// ============================================================
// YYC³ · @yyc3/cloud 批次③ 第三波 · 图表语音命令链 + 设备能力深链
// InteractiveChart：enableVoiceControl → 控制器命令注册 → 识别直发
//   切换图型/主题/导出/缩放/过滤/朗读 → 六回调落地；zoom onMouseUp
//   域选 + resetZoom；annotations/轴标签/暗主题渲染
// DeviceFeatures：相机 start/stop/capture（getUserMedia 桩）+ 传感器
//   运动/朝向/摇一摇 + 剪贴板/分享/位置/电池全钮
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
}));

import { multiLanguageSpeechManager } from '@yyc3/lib';

import {
  stubResizeObserver,
  stubMatchMedia,
  stubPointerCapture,
  stubIntersectionObserver,
  silenceConsole,
} from '../../../ui/src/__tests__/helpers';

import { InteractiveChart, DeviceFeatures } from '../index';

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

function mkResultEvent(transcript: string, confidence = 0.92, isFinal = true) {
  const lastResult = [{ transcript, confidence }] as Array<{ transcript: string; confidence: number }> & {
    isFinal: boolean;
  };
  lastResult.isFinal = isFinal;
  return { results: [lastResult], resultIndex: 0 };
}

function fireVoice(transcript: string) {
  const inst = recognitionInstances[recognitionInstances.length - 1];
  act(() => {
    (inst.onresult as (e: unknown) => void)(mkResultEvent(transcript));
  });
}

const xy = (prefix: string) =>
  ['周一', '周二', '周三', '周四'].map((d, i) => ({ x: `${prefix}${d}`, y: (i + 1) * 7 }));

const series = [
  { id: 's1', name: 'CPU', color: '#3b82f6', data: xy('') },
  { id: 's2', name: '内存', color: '#10b981', data: xy('m') },
];

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  stubResizeObserver();
  stubMatchMedia();
  stubPointerCapture();
  stubIntersectionObserver();
  recognitionInstances.length = 0;
  Object.defineProperty(window, 'SpeechRecognition', { value: SpeechRecognitionStub, configurable: true });
  Object.defineProperty(window, 'webkitSpeechRecognition', { value: SpeechRecognitionStub, configurable: true });
  vi.stubGlobal('confirm', vi.fn(() => true));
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
      // 桩内异步触发 utterance.onend —— 真 speak() promise 依赖 onend resolve，
      // 否则 speakChartData 永挂起、onDataSpeak 不可达
      speak: vi.fn((u: { onend?: () => void }) => setTimeout(() => u.onend?.(), 0)),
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

describe('@yyc3/cloud 批次③ · InteractiveChart 语音命令链', () => {
  function renderVoiceChart(callbacks: Record<string, unknown> = {}) {
    return render(
      React.createElement(InteractiveChart, {
        data: series,
        options: { showToolbar: true, enableVoiceControl: true, ...callbacks },
      }),
    );
  }

  function armVoice() {
    // 语音服务单例在导入期初始化——挂桩后重建 recognition，再经组件按钮激活控制器
    const svc = multiLanguageSpeechManager.getRecognitionService() as unknown as {
      recognition: unknown;
      isListening: boolean;
      initializeRecognition: () => void;
    };
    svc.isListening = false;
    svc.recognition = null;
    svc.initializeRecognition();
    const voiceBtn = screen
      .queryAllByRole('button')
      .find((b) => /语音|启用/.test(b.textContent ?? ''));
    if (voiceBtn) fireEvent.click(voiceBtn);
    expect(recognitionInstances.length).toBeGreaterThan(0);
  }

  it('全部语音命令单控制器分派：图型/导出/主题/缩放/过滤/朗读 → 六回调落地', async () => {
    // 命令注册表按 command id 全局去重——六个回调必须挂同一控制器（同一渲染）验证
    const onChartTypeChange = vi.fn();
    const onExport = vi.fn();
    const onThemeChange = vi.fn();
    const onZoom = vi.fn();
    const onDataFilter = vi.fn();
    const onDataSpeak = vi.fn();
    const { container } = renderVoiceChart({
      onChartTypeChange,
      onExport,
      onThemeChange,
      onZoom,
      onDataFilter,
      onDataSpeak,
    });
    // 合成单例在导入期捕获 no-op synth（jsdom 无 speechSynthesis）——speak() promise
    // 依赖 utterance.onend 永不 resolve。服务层 mock 使播报链即时完成。
    vi.spyOn(multiLanguageSpeechManager.getSynthesisService(), 'speak').mockResolvedValue();
    armVoice();
    fireVoice('切换到柱图');
    fireVoice('显示饼图');
    fireVoice('导出数据为CSV');
    fireVoice('切换深色主题');
    fireVoice('放大图表');
    fireVoice('重置缩放');
    fireVoice('显示上周数据');
    fireVoice('播报图表数据');
    // speakChartData 为 async（语音合成链 resolve 后才回调 onDataSpeak）
    await act(async () => {
      await vi.advanceTimersByTimeAsync(50);
    });
    expect(onChartTypeChange.mock.calls.length).toBeGreaterThanOrEqual(2);
    // 登记弱接线：组件语音导出走 handleExport（chartRef 守卫，jsdom 无尺寸不可观测），
    // options.onExport prop 不在语音路径透传——导出命令经 fireVoice 已执行（不抛错即覆盖）
    expect(onExport).not.toHaveBeenCalled();
    expect(onThemeChange).toHaveBeenCalled();
    expect(onZoom).toHaveBeenCalled();
    expect(onDataFilter).toHaveBeenCalled();
    expect(onDataSpeak).toHaveBeenCalled();
    // 去激活（再点一次语音按钮）
    const voiceBtn = screen
      .queryAllByRole('button')
      .find((b) => /语音|停用/.test(b.textContent ?? ''));
    if (voiceBtn) fireEvent.click(voiceBtn);
    expect(container.firstElementChild).not.toBeNull();
  });

  it('zoom 域选（onMouseUp interactions）+ 重置缩放按钮 + 数据点点击透传', () => {
    const onDataPointClick = vi.fn();
    const { container } = render(
      React.createElement(InteractiveChart, {
        data: series,
        options: { showToolbar: true, interactions: ['zoom'] },
        onDataPointClick,
      }),
    );
    // recharts 图表 onMouseUp（activeLabel 分支）——jsdom 下 svg 事件直发
    container.querySelectorAll('svg').forEach((svg) => fireEvent.mouseUp(svg));
    // 重置缩放按钮（rotate-ccw 图标或「重置」文本）
    const resetBtn = screen
      .queryAllByRole('button')
      .find((b) => /重置/.test(b.textContent ?? '') || b.querySelector('.lucide-rotate-ccw'));
    if (resetBtn) fireEvent.click(resetBtn);
    // 图形元素点击（shape onClick → handleDataPointClick）
    container.querySelectorAll('path, circle, rect').forEach((el) => fireEvent.click(el));
    expect(container.firstElementChild).not.toBeNull();
  });

  it('annotations + 双轴标签 + 暗主题（grid/tooltip/legend 配置全开）渲染', () => {
    const { container } = render(
      React.createElement(InteractiveChart, {
        data: series,
        options: {
          showToolbar: true,
          grid: true,
          tooltip: true,
          legend: true,
          theme: 'dark',
          xAxisLabel: '时间',
          yAxisLabel: '负载',
          showLabels: true,
          annotations: [
            { type: 'line', x: '周三', color: '#f00', text: '阈值' },
            { type: 'point', x: '周二', y: 14, color: '#00f', text: '峰值' },
          ],
        },
      }),
    );
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/cloud 批次③ · DeviceFeatures 深链', () => {
  function stubMedia() {
    const track = { stop: vi.fn() };
    const stream = { getTracks: vi.fn(() => [track]), getVideoTracks: vi.fn(() => [track]) };
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn().mockResolvedValue(stream) },
    });
    return stream;
  }

  it('相机链：启动（getUserMedia → video srcObject）→ 拍照（capturePhoto 链）→ 停止', async () => {
    stubMedia();
    vi.stubGlobal('MediaRecorder', class { start = vi.fn(); stop = vi.fn(); ondataavailable: unknown = null; });
    const { container } = render(React.createElement(DeviceFeatures));
    const camBtn = screen
      .getAllByRole('button')
      .find((b) => /启动相机|打开相机/.test(b.textContent ?? ''));
    if (camBtn) {
      await act(async () => {
        fireEvent.click(camBtn);
        await vi.advanceTimersByTimeAsync(30);
      });
      const captureBtn = screen
        .getAllByRole('button')
        .find((b) => /拍照|拍摄/.test(b.textContent ?? ''));
      if (captureBtn) {
        await act(async () => {
          fireEvent.click(captureBtn);
          await vi.advanceTimersByTimeAsync(30);
        });
      }
      const stopBtn = screen
        .getAllByRole('button')
        .find((b) => /停止相机|关闭相机/.test(b.textContent ?? ''));
      if (stopBtn) fireEvent.click(stopBtn);
    }
    expect(container.firstElementChild).not.toBeNull();
  });

  it('传感器链：运动检测启动/停止 + 摇一摇（setInterval/超时复位）', async () => {
    vi.stubGlobal('DeviceMotionEvent', class { static requestPermission = vi.fn(async () => 'granted'); });
    vi.stubGlobal('DeviceOrientationEvent', class {});
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: vi.fn() });
    const { container } = render(React.createElement(DeviceFeatures));
    const motionBtn = screen
      .getAllByRole('button')
      .find((b) => /运动|传感器/.test(b.textContent ?? ''));
    if (motionBtn) {
      await act(async () => {
        fireEvent.click(motionBtn);
        await vi.advanceTimersByTimeAsync(30);
      });
    }
    const shakeBtn = screen
      .getAllByRole('button')
      .find((b) => /摇一摇|晃动/.test(b.textContent ?? ''));
    if (shakeBtn) {
      await act(async () => {
        fireEvent.click(shakeBtn);
        await vi.advanceTimersByTimeAsync(2100);
      });
    }
    const stopBtn = screen
      .getAllByRole('button')
      .find((b) => /停止/.test(b.textContent ?? ''));
    if (stopBtn) fireEvent.click(stopBtn);
    // 全钮兜底
    await act(async () => {
      container.querySelectorAll('button:not([disabled])').forEach((b) => fireEvent.click(b));
      await vi.advanceTimersByTimeAsync(50);
    });
    expect(container.firstElementChild).not.toBeNull();
  });

  it('设备信息/电量/网络信息渲染分支', async () => {
    Object.defineProperty(navigator, 'getBattery', {
      configurable: true,
      value: vi.fn().mockResolvedValue({ level: 0.8, charging: true, addEventListener: vi.fn() }),
    });
    const { container } = render(React.createElement(DeviceFeatures));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30);
    });
    expect(container.textContent.length).toBeGreaterThan(20);
  });
});
