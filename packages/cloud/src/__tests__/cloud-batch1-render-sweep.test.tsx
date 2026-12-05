// ============================================================
// YYC³ · @yyc3/cloud 批次 1 · 全量渲染清底 + native-device-service 白盒
// 策略（2026-12-05）：根 14 件 + ecommerce 3 + charts 2 + speech 2 + ai 3
// 渲染/交互泛扫；native-device-service（相机/定位/传感器/设备信息）逻辑件
// 白盒直测（navigator 桩注入 permission/getUserMedia/geolocation/battery）。
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

const routerPush = vi.fn();
vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
  useRouter: () => ({
    push: routerPush,
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
}));

// AI 会话族依赖 @yyc3/lib Context（useOllama/useAIAssistant 带 Provider 守卫）
import { OllamaProvider, AIAssistantProvider } from '@yyc3/lib';

import {
  stubResizeObserver,
  stubMatchMedia,
  stubPointerCapture,
  stubIntersectionObserver,
  silenceConsole,
} from '../../../ui/src/__tests__/helpers';

// native-device-service 经文件路径直导入（index 只导出 DeviceFeatures 组件面）
import {
  cameraService,
  locationService,
  sensorService,
  deviceInfoService,
} from '../native/native-device-service';

import {
  YYCloudVisualization,
  YYBreadcrumb,
  YYNavigation,
  YYFeatureGrid,
  YYStatsSection,
  YYHeroSection,
  dashboardConfig,
  CloudSyncStatus,
  ServerStats,
  StorageUsage,
  Sidebar,
  ThemeProvider,
  ClientThemeProvider,
  DevelopmentDevices,
  ProductList,
  OrderStats,
  SalesChart,
  DeviceFeatures,
  InteractiveChart,
  MobileChart,
  VoiceControlPanel,
  EnhancedVoiceControl,
  ModelSelector,
  ChatInterface,
  ConversationInterface,
  chartThemes,
  colors,
} from '../index';

function sweepInteractions(container: HTMLElement) {
  screen.queryAllByRole('tab').forEach((t) => fireEvent.mouseDown(t));
  screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
  container.querySelectorAll('[role="switch"]').forEach((s) => fireEvent.click(s));
  container
    .querySelectorAll('input:not([type=hidden]):not([type=file]), textarea')
    .forEach((el) => {
      fireEvent.change(el, { target: { value: '云扫描输入' } });
      fireEvent.keyPress(el, { key: 'Enter', code: 'Enter' });
    });
}

beforeEach(() => {
  stubResizeObserver();
  stubMatchMedia();
  stubPointerCapture();
  stubIntersectionObserver();
  silenceConsole();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('@yyc3/cloud 批次 1 · 根组件渲染 + 交互泛扫', () => {
  const SWEEP: Array<[string, React.ComponentType]> = [
    ['YYCloudVisualization', YYCloudVisualization],
    ['YYBreadcrumb', YYBreadcrumb],
    ['YYNavigation', YYNavigation],
    ['YYFeatureGrid', YYFeatureGrid],
    ['YYStatsSection', YYStatsSection],
    ['YYHeroSection', YYHeroSection],
    ['CloudSyncStatus', CloudSyncStatus],
    ['ServerStats', ServerStats],
    ['StorageUsage', StorageUsage],
    ['Sidebar', Sidebar],
    ['DevelopmentDevices', DevelopmentDevices],
    ['ProductList', ProductList],
    ['OrderStats', OrderStats],
    ['SalesChart', SalesChart],
    ['DeviceFeatures', DeviceFeatures],
  ];

  it.each(SWEEP.map(([name]) => [name]))('%s 渲染不崩 + 交互泛扫', (_name) => {
    const Comp = SWEEP.find(([n]) => n === _name)![1];
    const { container, unmount } = render(React.createElement(Comp));
    expect(container.firstElementChild).not.toBeNull();
    sweepInteractions(container);
    expect(container.firstElementChild).not.toBeNull();
    unmount();
  });

  it('ThemeProvider/ClientThemeProvider 包 children', () => {
    const child = React.createElement('div', null, '主题槽位');
    const { container: c1, unmount: u1 } = render(
      React.createElement(ThemeProvider, null, child),
    );
    expect(c1.textContent).toContain('主题槽位');
    u1();
    const { container: c2, unmount: u2 } = render(
      React.createElement(ClientThemeProvider, null, child),
    );
    expect(c2.textContent).toContain('主题槽位');
    u2();
  });

  it('dashboardConfig / chartThemes / colors 配置导出面', () => {
    expect(dashboardConfig).toBeTruthy();
    // chartThemes 为具名主题对象（light/dark 双键）
    expect(Object.keys(chartThemes).length).toBeGreaterThan(0);
    expect(typeof colors).toBe('object');
  });

  it('YYStatsSection 内容实锚（统计区块）', () => {
    const { container } = render(React.createElement(YYStatsSection));
    expect(container.textContent!.length).toBeGreaterThan(50);
  });

  it('ModelSelector Provider 内渲染 + 下拉开合/刷新', async () => {
    const { container } = render(
      React.createElement(OllamaProvider, null, React.createElement(ModelSelector)),
    );
    expect(container.firstElementChild).not.toBeNull();
    sweepInteractions(container);
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/cloud 批次 1 · 图表层（InteractiveChart/MobileChart）', () => {
  const series = [
    { id: 's1', name: 'CPU', data: [10, 30, 20, 45], color: '#3b82f6' },
    { id: 's2', name: '内存', data: [22, 18, 35, 28], color: '#10b981' },
  ];

  it('InteractiveChart 数据渲染 + 数据点点击回调', () => {
    const onDataPointClick = vi.fn();
    const { container } = render(
      React.createElement(InteractiveChart, { data: series, onDataPointClick }),
    );
    expect(container.firstElementChild).not.toBeNull();
    // 图表点（svg circle/rect）点击
    container.querySelectorAll('path, circle, rect').forEach((el) => fireEvent.click(el));
    sweepInteractions(container);
  });

  it('InteractiveChart 空数据边界态', () => {
    const { container } = render(React.createElement(InteractiveChart, { data: [] }));
    expect(container.firstElementChild).not.toBeNull();
  });

  it('MobileChart 图表类型四态 + 导出回调', () => {
    const onDataPointClick = vi.fn();
    const onExport = vi.fn();
    for (const chartType of ['line', 'bar', 'area', 'pie'] as const) {
      const { container, unmount } = render(
        React.createElement(MobileChart, {
          data: series,
          chartType,
          onDataPointClick,
          onExport,
        }),
      );
      expect(container.firstElementChild).not.toBeNull();
      sweepInteractions(container);
      unmount();
    }
  });
});

describe('@yyc3/cloud 批次 1 · 语音面板（回调可选缺省）', () => {
  it('VoiceControlPanel onCommandExecuted/onSpeechResult 双回调渲染', () => {
    const onCommandExecuted = vi.fn();
    const { container } = render(
      React.createElement(VoiceControlPanel, { onCommandExecuted }),
    );
    expect(container.firstElementChild).not.toBeNull();
    sweepInteractions(container);
  });

  it('EnhancedVoiceControl 回调缺省渲染 + 交互', () => {
    const { container } = render(React.createElement(EnhancedVoiceControl));
    expect(container.firstElementChild).not.toBeNull();
    sweepInteractions(container);
  });
});

describe('@yyc3/cloud 批次 1 · AI 会话族（@yyc3/lib Provider 包裹）', () => {
  it('ChatInterface 默认 systemPrompt + 消息发送流', async () => {
    const { container } = render(
      React.createElement(OllamaProvider, null, React.createElement(ChatInterface)),
    );
    expect(container.firstElementChild).not.toBeNull();
    const input = container.querySelector('input, textarea');
    if (input) {
      await act(async () => {
        fireEvent.change(input, { target: { value: '查询服务器状态' } });
      });
      await act(async () => {
        fireEvent.keyPress(input, { key: 'Enter', code: 'Enter' });
      });
    }
    sweepInteractions(container);
  });

  it('ConversationInterface 四开关组合渲染（sidebar/voice/attachments）', () => {
    const combos: Array<[boolean, boolean, boolean]> = [
      [true, true, true],
      [false, false, false],
      [true, false, true],
      [false, true, false],
    ];
    for (const [showSidebar, enableVoice, enableAttachments] of combos) {
      const { container, unmount } = render(
        React.createElement(
          AIAssistantProvider,
          null,
          React.createElement(ConversationInterface, {
            showSidebar,
            enableVoice,
            enableAttachments,
          }),
        ),
      );
      expect(container.firstElementChild).not.toBeNull();
      sweepInteractions(container);
      unmount();
    }
  });
});

describe('@yyc3/cloud 批次 1 · native-device-service 白盒（navigator 桩注入）', () => {
  function stubNavigatorApis() {
    const getUserMedia = vi.fn().mockResolvedValue({
      getTracks: () => [{ stop: vi.fn() }],
    });
    const query = vi.fn().mockResolvedValue({ state: 'granted' });
    const getCurrentPosition = vi.fn((ok: (p: unknown) => void) =>
      ok({ coords: { latitude: 39.9, longitude: 116.4 }, timestamp: 1700000000 }),
    );
    const watchPosition = vi.fn().mockReturnValue(7);
    const clearWatch = vi.fn();
    const getBattery = vi.fn().mockResolvedValue({ level: 0.77, charging: true });
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true });
    Object.defineProperty(navigator, 'permissions', { value: { query }, configurable: true });
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition, watchPosition, clearWatch },
      configurable: true,
    });
    Object.defineProperty(navigator, 'getBattery', { value: getBattery, configurable: true });
    return { getUserMedia, query, getCurrentPosition, watchPosition, clearWatch, getBattery };
  }

  it('CameraService 权限查询/启动/停止/拍照全链', async () => {
    const stubs = stubNavigatorApis();
    await expect(cameraService.checkPermission()).resolves.toBe('granted');
    expect(stubs.query).toHaveBeenCalledWith({ name: 'camera' });
    const stream = await cameraService.startCamera({ facingMode: 'user', width: 640 });
    expect(stubs.getUserMedia).toHaveBeenCalled();
    cameraService.stopCamera(stream);
    cameraService.stopCamera(undefined); // 可选缺省分支
    // 拍照：jsdom canvas drawImage/toDataURL 兜底
    const video = document.createElement('video');
    Object.defineProperty(video, 'videoWidth', { value: 320 });
    Object.defineProperty(video, 'videoHeight', { value: 240 });
    const photo = await cameraService.capturePhoto(video, { quality: 0.9 });
    // jsdom canvas 实现差异：dataUrl 可能是字符串或受限对象，仅锁结构分支
    expect(photo).toHaveProperty('dataUrl');
    expect(photo.timestamp).toBeGreaterThan(0);
  });

  it('CameraService 权限查询异常 → prompt 兜底', async () => {
    Object.defineProperty(navigator, 'permissions', {
      value: {
        query: vi.fn().mockRejectedValue(new Error('denied')),
      },
      configurable: true,
    });
    await expect(cameraService.checkPermission()).resolves.toBe('prompt');
  });

  it('LocationService 权限/定位/watch/clear 全链', async () => {
    const stubs = stubNavigatorApis();
    await expect(locationService.checkPermission()).resolves.toBe('granted');
    const pos = await locationService.getCurrentPosition({ enableHighAccuracy: true, timeout: 5000 });
    expect(pos.latitude).toBe(39.9);
    expect(pos.longitude).toBe(116.4);
    const watchId = locationService.watchPosition(
      () => {},
      () => {},
    );
    expect(watchId).toBe(7);
    expect(stubs.watchPosition).toHaveBeenCalled();
  });

  it('SensorService 运动侦测 start/stop + orientation 双向', () => {
    const addSpy = vi.spyOn(window, 'addEventListener');
    const removeSpy = vi.spyOn(window, 'removeEventListener');
    const motionCb = vi.fn();
    sensorService.startMotionDetection?.(motionCb as never);
    sensorService.startOrientationDetection?.(vi.fn() as never);
    const motionEvt = new Event('devicemotion') as never as {
      acceleration: { x: number; y: number; z: number };
      rotationRate: { alpha: number; beta: number; gamma: number };
    };
    Object.assign(motionEvt, {
      acceleration: { x: 1, y: 2, z: 3 },
      accelerationIncludingGravity: { x: 1, y: 2, z: 3 },
      rotationRate: { alpha: 0.1, beta: 0.2, gamma: 0.3 },
    });
    act(() => {
      window.dispatchEvent(motionEvt as unknown as Event);
    });
    expect(motionCb).toHaveBeenCalled();
    sensorService.stopMotionDetection?.();
    sensorService.stopOrientationDetection?.();
    expect(addSpy).toHaveBeenCalledWith('devicemotion', expect.any(Function));
    expect(removeSpy).toHaveBeenCalled();
  });

  it('DeviceInfoService 信息/能力/电池（含 null 兜底分支）', async () => {
    stubNavigatorApis();
    const info = deviceInfoService.getDeviceInfo();
    expect(info.userAgent).toBe(navigator.userAgent);
    expect(info.screen.width).toBe(window.screen.width);
    const caps = deviceInfoService.getDeviceCapabilities();
    // 真 bug 根修锁：能力旗标必须为布尔对象（消费面 hasCamera 契约，
    // 数组形状曾致 device-features 相机/定位/摇一摇按钮全量恒禁用）
    expect(caps).toEqual({
      hasCamera: expect.any(Boolean),
      hasGeolocation: expect.any(Boolean),
      hasMotionSensors: expect.any(Boolean),
      hasOrientationSensors: expect.any(Boolean),
      hasVibration: expect.any(Boolean),
      hasPWA: expect.any(Boolean),
    });
    expect(caps.hasCamera).toBe(true);
    expect(caps.hasGeolocation).toBe(true);
    const battery = await deviceInfoService.getBatteryInfo();
    expect(battery).toEqual({ level: 0.77, charging: true });
    // 无 getBattery → null 分支
    Object.defineProperty(navigator, 'getBattery', { value: undefined, configurable: true });
    await expect(deviceInfoService.getBatteryInfo()).resolves.toBeNull();
    // getBattery 抛错 → null 兜底
    Object.defineProperty(navigator, 'getBattery', {
      value: () => Promise.reject(new Error('no battery')),
      configurable: true,
    });
    await expect(deviceInfoService.getBatteryInfo()).resolves.toBeNull();
  });
});
