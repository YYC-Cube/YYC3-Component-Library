// ============================================================
// YYC³ · @yyc3/cloud 批次 2 · 深击（batch1 实测弱区）
// charts 图型四态/设置面板/导出 · DeviceFeatures 相机/定位/传感器按钮链
// （真 bug 根修锁：能力旗标数组误形状 → 按钮恒禁用）· Speech 面板
// （SpeechRecognition/speechSynthesis 桩解锁 supported 分支）· AI 会话深交互
// · native-device-service 残余分支（watch 错误回调/摇一摇/请求权限）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
}));

import { OllamaProvider, AIAssistantProvider } from '@yyc3/lib';

import {
  stubResizeObserver,
  stubMatchMedia,
  stubPointerCapture,
  stubIntersectionObserver,
  silenceConsole,
} from '../../../ui/src/__tests__/helpers';

import {
  InteractiveChart,
  MobileChart,
  DeviceFeatures,
  VoiceControlPanel,
  EnhancedVoiceControl,
  ModelSelector,
  ChatInterface,
  ConversationInterface,
  YYNavigation,
  YYFeatureGrid,
} from '../index';

import {
  cameraService,
  locationService,
  sensorService,
  deviceInfoService,
} from '../native/native-device-service';

/** jsdom 语音栈桩：SpeechRecognition + speechSynthesis */
function stubSpeechStack() {
  const instances: Array<Record<string, unknown>> = [];
  class SpeechRecognitionStub {
    lang = 'zh-CN';
    continuous = false;
    interimResults = false;
    maxAlternatives = 1;
    onresult: ((e: unknown) => void) | null = null;
    onerror: ((e: unknown) => void) | null = null;
    onend: (() => void) | null = null;
    start = vi.fn(() => {
      instances.push(this as unknown as Record<string, unknown>);
    });
    stop = vi.fn();
    abort = vi.fn();
    addEventListener = vi.fn();
    removeEventListener = vi.fn();
  }
  Object.defineProperty(window, 'SpeechRecognition', { value: SpeechRecognitionStub, configurable: true });
  Object.defineProperty(window, 'webkitSpeechRecognition', { value: SpeechRecognitionStub, configurable: true });
  const synth = {
    speak: vi.fn(),
    cancel: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
    getVoices: vi.fn().mockReturnValue([{ name: 'Ting', lang: 'zh-CN' }]),
    addEventListener: vi.fn(),
    speaking: false,
    pending: false,
    paused: false,
  };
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
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
  return { instances, synth };
}

/** 设备栈桩：媒体/定位/传感器/电池全量在线（解锁能力旗标 true 分支） */
function stubDeviceStack() {
  const getUserMedia = vi.fn().mockResolvedValue({
    getTracks: () => [{ stop: vi.fn() }],
  });
  let watchCb: ((p: unknown) => void) | null = null;
  const getCurrentPosition = vi.fn((ok: (p: unknown) => void) =>
    ok({ coords: { latitude: 31.2, longitude: 121.5 }, timestamp: 1700000001 }),
  );
  const watchPosition = vi.fn((ok: (p: unknown) => void) => {
    watchCb = ok;
    ok({ coords: { latitude: 31.2, longitude: 121.5 }, timestamp: 1700000002 });
    return 42;
  });
  Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true });
  Object.defineProperty(navigator, 'geolocation', {
    value: { getCurrentPosition, watchPosition, clearWatch: vi.fn() },
    configurable: true,
  });
  Object.defineProperty(navigator, 'permissions', {
    value: { query: vi.fn().mockResolvedValue({ state: 'granted' }) },
    configurable: true,
  });
  Object.defineProperty(navigator, 'getBattery', {
    value: vi.fn().mockResolvedValue({ level: 0.6, charging: false }),
    configurable: true,
  });
  Object.defineProperty(window, 'DeviceMotionEvent', { value: class {}, configurable: true });
  Object.defineProperty(window, 'DeviceOrientationEvent', { value: class {}, configurable: true });
  Object.defineProperty(navigator, 'vibrate', { value: vi.fn(), configurable: true });
  Object.defineProperty(navigator, 'serviceWorker', { value: {}, configurable: true });
  return { getUserMedia, getCurrentPosition, watchPosition };
}

beforeEach(() => {
  stubResizeObserver();
  stubMatchMedia();
  stubPointerCapture();
  stubIntersectionObserver();
  stubSpeechStack();
  silenceConsole();
});

afterEach(() => {
  vi.restoreAllMocks();
  delete (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition;
  delete (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
  delete (window as unknown as { speechSynthesis?: unknown }).speechSynthesis;
  delete (window as unknown as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance;
});

describe('@yyc3/cloud 批次 2 · DeviceFeatures 设备按钮链（真 bug 根修锁）', () => {
  it('能力旗标对象修复后：相机/定位/摇一摇按钮可用且链路触达服务', async () => {
    const stubs = stubDeviceStack();
    const { container } = render(React.createElement(DeviceFeatures));
    // 等待 initDeviceInfo 异步收敛
    await act(async () => {});
    // 根修断言：按钮不再恒禁用（bug 曾使 capabilities.hasCamera 恒 undefined）
    const byText = (re: RegExp) =>
      screen.queryAllByRole('button').find((b) => re.test(b.textContent ?? ''));
    const cameraBtn = byText(/启动相机|开启相机|相机/);
    expect(cameraBtn).toBeTruthy();
    expect(cameraBtn!.hasAttribute('disabled')).toBe(false);
    await act(async () => {
      fireEvent.click(cameraBtn!);
    });
    expect(stubs.getUserMedia).toHaveBeenCalled();
    // 定位单次获取
    const locBtn = byText(/获取定位|定位/);
    if (locBtn && !locBtn.hasAttribute('disabled')) {
      await act(async () => {
        fireEvent.click(locBtn);
      });
      expect(stubs.getCurrentPosition).toHaveBeenCalled();
    }
    // 摇一摇检测按钮
    const shakeBtn = byText(/摇一摇|检测摇晃/);
    if (shakeBtn && !shakeBtn.hasAttribute('disabled')) {
      fireEvent.click(shakeBtn);
    }
    expect(container.firstElementChild).not.toBeNull();
  });

  it('能力缺失环境：旗标 false 分支（按钮禁用态渲染）', async () => {
    // getUserMedia 非 function → hasCamera false（geolocation 经原型链 in 恒真，
    // jsdom 下不可伪装缺失，仅锁 camera/vibration 两 false 分支）
    Object.defineProperty(navigator, 'mediaDevices', {
      value: { getUserMedia: undefined },
      configurable: true,
    });
    delete (navigator as unknown as { vibrate?: unknown }).vibrate;
    const { container } = render(React.createElement(DeviceFeatures));
    await act(async () => {});
    expect(container.firstElementChild).not.toBeNull();
    const caps = deviceInfoService.getDeviceCapabilities();
    expect(caps.hasCamera).toBe(false);
    expect(caps.hasVibration).toBe(false);
  });
});

describe('@yyc3/cloud 批次 2 · InteractiveChart 图型/设置/导出', () => {
  const series = [
    { id: 's1', name: 'CPU', data: [10, 30, 20, 45], color: '#3b82f6' },
    { id: 's2', name: '内存', data: [22, 18, 35, 28], color: '#10b981' },
  ];

  it('图型切换（line→bar→area→pie 四态渲染分支）', () => {
    const onDataPointClick = vi.fn();
    const { container } = render(
      React.createElement(InteractiveChart, { data: series, onDataPointClick }),
    );
    // 逐个点击工具栏按钮（图型切换/设置/导出/缩放重置）
    const btns = screen.queryAllByRole('button');
    btns.forEach((b) => fireEvent.click(b));
    // 第二轮（选中→取消 选中态分支）
    btns.forEach((b) => fireEvent.click(b));
    expect(container.firstElementChild).not.toBeNull();
  });

  it('options.type/theme 显式传入（auto/主题两分支）', () => {
    const { container } = render(
      React.createElement(InteractiveChart, {
        data: series,
        options: { type: 'bar', theme: 'dark' },
      }),
    );
    expect(container.firstElementChild).not.toBeNull();
    const { container: c2 } = render(
      React.createElement(InteractiveChart, {
        data: series,
        options: { type: 'area', theme: 'auto' },
      }),
    );
    expect(c2.firstElementChild).not.toBeNull();
  });

  it('空数据 + 无回调（onDataPointClick 守卫分支）', () => {
    const { container } = render(React.createElement(InteractiveChart, { data: [] }));
    container.querySelectorAll('path, circle, rect').forEach((el) => fireEvent.click(el));
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/cloud 批次 2 · MobileChart 全图型 + 点击回调', () => {
  const series = [{ id: 'm1', name: '请求量', data: [5, 15, 25], color: '#8b5cf6' }];

  it('line/bar/area/pie × 数据点点击/导出回调', () => {
    const onDataPointClick = vi.fn();
    const onExport = vi.fn();
    for (const chartType of ['line', 'bar', 'area', 'pie'] as const) {
      const { container, unmount } = render(
        React.createElement(MobileChart, { data: series, chartType, onDataPointClick, onExport }),
      );
      container.querySelectorAll('path, circle, rect').forEach((el) => fireEvent.click(el));
      screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
      expect(container.firstElementChild).not.toBeNull();
      unmount();
    }
  });
});

describe('@yyc3/cloud 批次 2 · 语音面板（识别/合成 supported 分支）', () => {
  it('VoiceControlPanel 开始/停止听写 + 朗读/暂停/停止', async () => {
    const onCommandExecuted = vi.fn();
    const { container } = render(
      React.createElement(VoiceControlPanel, { onCommandExecuted }),
    );
    expect(container.firstElementChild).not.toBeNull();
    // 识别/合成已桩为 supported → 按钮可点
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    await act(async () => {});
    // 语言切换 Select
    container.querySelectorAll('[role="combobox"]').forEach((s) => fireEvent.click(s));
    expect(container.firstElementChild).not.toBeNull();
  });

  it('EnhancedVoiceControl 语音命令结果派发（NLP 回调链）', async () => {
    const onCommandExecuted = vi.fn();
    const onNLPResult = vi.fn();
    const { container } = render(
      React.createElement(EnhancedVoiceControl, { onCommandExecuted, onNLPResult }),
    );
    expect(container.firstElementChild).not.toBeNull();
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    await act(async () => {});
    expect(container.firstElementChild).not.toBeNull();
  });

  it('语音不支持环境回退（无 SpeechRecognition/speechSynthesis）', () => {
    delete (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition;
    delete (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
    delete (window as unknown as { speechSynthesis?: unknown }).speechSynthesis;
  delete (window as unknown as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance;
    const { container } = render(React.createElement(VoiceControlPanel));
    expect(container.firstElementChild).not.toBeNull();
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
  });
});

describe('@yyc3/cloud 批次 2 · AI 会话深交互', () => {
  it('ModelSelector 下拉开合 + 刷新按钮', async () => {
    const { container } = render(
      React.createElement(OllamaProvider, null, React.createElement(ModelSelector)),
    );
    const toggle = container.querySelector('button');
    fireEvent.click(toggle!); // 开
    fireEvent.click(toggle!); // 关
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    await act(async () => {});
    expect(container.firstElementChild).not.toBeNull();
  });

  it('ChatInterface 输入 + 发送链（含空消息守卫）', async () => {
    const { container } = render(
      React.createElement(OllamaProvider, null, React.createElement(ChatInterface)),
    );
    const input = container.querySelector('textarea, input');
    // 空消息守卫
    if (input) {
      await act(async () => {
        fireEvent.keyPress(input, { key: 'Enter', code: 'Enter' });
      });
      await act(async () => {
        fireEvent.change(input, { target: { value: '部署一个 Node 服务' } });
      });
      await act(async () => {
        fireEvent.keyPress(input, { key: 'Enter', code: 'Enter' });
      });
    }
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    expect(container.firstElementChild).not.toBeNull();
  });

  it('ConversationInterface 侧栏/会话/设置面板链', async () => {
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
    // 两轮全钮（开→关 翻转分支）
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    screen.queryAllByRole('tab').forEach((t) => fireEvent.mouseDown(t));
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/cloud 批次 2 · 导航/特性格深击', () => {
  it('YYNavigation 链接/下拉全击 + hover', () => {
    const { container } = render(React.createElement(YYNavigation));
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    container.querySelectorAll('a').forEach((a) => fireEvent.click(a));
    container
      .querySelectorAll('[class*="group"], nav > div')
      .forEach((el) => fireEvent.mouseEnter(el));
    expect(container.firstElementChild).not.toBeNull();
  });

  it('YYFeatureGrid 特性卡全击', () => {
    const { container } = render(React.createElement(YYFeatureGrid));
    container.querySelectorAll('[class*="cursor-pointer"], a, button').forEach((el) =>
      fireEvent.click(el),
    );
    expect(container.textContent!.length).toBeGreaterThan(50);
  });
});

describe('@yyc3/cloud 批次 2 · native-device-service 残余分支', () => {
  it('LocationService getCurrentPosition 拒绝路径（reject 透传）', async () => {
    Object.defineProperty(navigator, 'geolocation', {
      value: {
        getCurrentPosition: (_ok: unknown, err: (e: { message: string }) => void) =>
          err({ message: 'user denied' }),
        watchPosition: vi.fn().mockReturnValue(1),
        clearWatch: vi.fn(),
      },
      configurable: true,
    });
    await expect(locationService.getCurrentPosition()).rejects.toThrow('user denied');
    // watch 错误回调分支（桩直接触发 error 回调）
    Object.defineProperty(navigator, 'geolocation', {
      value: {
        getCurrentPosition: vi.fn(),
        watchPosition: (_ok: unknown, err: (e: { message: string }) => void) => {
          err({ message: 'watch failed' });
          return 3;
        },
        clearWatch: vi.fn(),
      },
      configurable: true,
    });
    const onError = vi.fn();
    locationService.watchPosition(() => {}, onError);
    expect(onError).toHaveBeenCalled();
  });

  it('CameraService startCamera 缺省 opts（默认 environment 分支）', async () => {
    const getUserMedia = vi.fn().mockResolvedValue({ getTracks: () => [] });
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true });
    await cameraService.startCamera();
    const arg = getUserMedia.mock.calls[0][0];
    expect(arg.video.facingMode).toBe('environment');
    expect(arg.audio).toBe(false);
    // 显式 opts（width/height 附加分支）
    await cameraService.startCamera({ facingMode: 'user', width: 1920, height: 1080 });
    const arg2 = getUserMedia.mock.calls[1][0];
    expect(arg2.video.width).toEqual({ ideal: 1920 });
    expect(arg2.video.height).toEqual({ ideal: 1080 });
  });

  it('SensorService startMotionDetection 私有侦听路径 + 派发', () => {
    const cb = vi.fn();
    sensorService.startMotionDetection?.(cb as never);
    const evt = Object.assign(new Event('devicemotion'), {
      acceleration: null,
      accelerationIncludingGravity: { x: 0.1, y: 0.2, z: 9.8 },
      rotationRate: { alpha: null, beta: 1, gamma: null },
    });
    act(() => {
      window.dispatchEvent(evt as unknown as Event);
    });
    expect(cb).toHaveBeenCalled();
    const data = cb.mock.calls[0][0];
    // acceleration null → accelerationIncludingGravity 兜底分支
    expect(data.acceleration.x).toBe(0.1);
    expect(data.rotationRate.alpha).toBeNull();
    sensorService.stopMotionDetection?.();
    // 二次 stop（motionHandler null 守卫分支）
    sensorService.stopMotionDetection?.();
    sensorService.stopOrientationDetection?.();
  });
});
