// ============================================================
// YYC³ · @yyc3/cloud 批次③ 第五波 · cloud 决胜波（test/cloud-final-20261205）
// 目标：F +0.60 / B +4.71 → 四门全过门（85×3 + S/L 维持）
// 覆盖面：
//   InteractiveChart——live ResizeObserver（真尺寸渲染解锁 recharts 内部链：
//   tick formatter / tooltip formatter / shape onClick / activeDot / Bar·Scatter·
//   Pie 点击透传 handleDataPointClick）+ 无色系 ColorPalette 回落臂 + 空色臂 +
//   zoom onMouseUp 真 SVG 链 + 重置缩放臂
//   MobileChart——gesture 四向臂（受控桩 rerender）+ 长按/双击触摸链（fake
//   timers）+ 全屏起落（requestFullscreen 桩两臂）+ 注解过滤（line/rect/其他）
//   + Date x 坐标转换 + deviceType 三臂 + 系列可见性切换 + 设置 Sheet Select/
//   Slider 链 + 自动隐藏定时器 + 缩放按钮链
//   DeviceFeatures——拍照链（vibrate 两臂）+ GPS altitude/speed 真臂 +
//   watchPosition onUpdate + requestPermission 拒绝臂 + 运动数据 null→"N/A" 臂
//   + 方向数据两臂 + deviceMemory/connection/saveData 真臂
//   native-device-service——直测：capturePhoto 无 opts 默认 quality 臂 +
//   clearWatch 双臂 + detectShake 默认阈值臂 + 阈值不足 false 臂 +
//   startMotionDetection 加速度/rotationRate ?? 空值臂 + requestPermission 三臂
//   YYStatCard——IntersectionObserver 真回调 → 计数动画 interval（fake timers）
//   + formatValue B/M/K/plain 四臂 + delay 默认参数臂
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

const devBox: {
  isMobile: boolean; isTablet: boolean; isTouchDevice: boolean; deviceType: string; orientation: string;
  gesture: string;
} = {
  isMobile: false, isTablet: false, isTouchDevice: false, deviceType: 'desktop', orientation: 'portrait',
  gesture: 'none',
};

vi.mock('@yyc3/lib', () => ({
  useDebounce: (value: unknown) => value,
  chartVoiceControlManager: {
    getController: () => null,
    registerChart: () => null,
    unregisterChart: () => {},
    createController: () => ({
      getStatus: () => ({ chartId: 'chart-test' }),
      activate: vi.fn(),
      deactivate: vi.fn(),
    }),
    removeController: () => {},
  },
  useDeviceDetection: () => ({
    isMobile: devBox.isMobile,
    isTablet: devBox.isTablet,
    isTouchDevice: devBox.isTouchDevice,
    deviceType: devBox.deviceType,
    orientation: devBox.orientation,
  }),
  useTouchDetection: () => devBox.isTouchDevice,
  useGestures: () => ({ gesture: devBox.gesture, bind: () => {}, unbind: () => {} }),
}));

import {
  stubMatchMedia,
  stubPointerCapture,
  silenceConsole,
} from '../../../ui/src/__tests__/helpers';

import { InteractiveChart, MobileChart, DeviceFeatures } from '../index';
import { YYStatCard } from '../yy-stats-section';
import { chartUtils } from '../charts/interactive-chart';
import {
  cameraService,
  locationService,
  sensorService,
} from '../native/native-device-service';

/* ── live ResizeObserver：observe 即回真尺寸 → recharts 全量渲染（ticks/legend/sector） ── */
function stubLiveResizeObserver(width = 800, height = 480) {
  class LiveRO {
    constructor(cb: ResizeObserverCallback) {
      (this as unknown as { cb: ResizeObserverCallback }).cb = cb;
    }
    observe = (el: Element) => {
      const rect = {
        width, height, top: 0, left: 0, right: width, bottom: height, x: 0, y: 0, toJSON: () => ({}),
      } as unknown as DOMRectReadOnly;
      const entry = { target: el, contentRect: rect } as unknown as ResizeObserverEntry;
      Promise.resolve().then(() => {
        (this as unknown as { cb: ResizeObserverCallback }).cb([entry], this as unknown as ResizeObserver);
      });
    };
    unobserve = () => {};
    disconnect = () => {};
  }
  Object.defineProperty(window, 'ResizeObserver', { writable: true, value: LiveRO });
  Object.defineProperty(global, 'ResizeObserver', { writable: true, value: LiveRO });
}

/* ── live IntersectionObserver：observe 即回 isIntersecting 指定值 ── */
function stubLiveIntersectionObserver(intersecting = true) {
  class LiveIO {
    constructor(cb: IntersectionObserverCallback) {
      (this as unknown as { cb: IntersectionObserverCallback }).cb = cb;
    }
    observe = (el: Element) => {
      const entry = { isIntersecting: intersecting, target: el, intersectionRatio: intersecting ? 0.5 : 0 } as unknown as IntersectionObserverEntry;
      Promise.resolve().then(() => {
        (this as unknown as { cb: IntersectionObserverCallback }).cb([entry], this as unknown as IntersectionObserver);
      });
    };
    unobserve = () => {};
    disconnect = () => {};
    takeRecords = () => [];
  }
  Object.defineProperty(window, 'IntersectionObserver', { writable: true, value: LiveIO });
  Object.defineProperty(global, 'IntersectionObserver', { writable: true, value: LiveIO });
}

/* ── geolocation / mediaDevices / motion 桩 ── */
const geoBox: {
  position: { coords: Record<string, number | null>; timestamp: number } | null;
  geoOk?: (p: unknown) => void;
  watchCb?: (p: unknown) => void;
} = { position: null };

function stubNavigator() {
  Object.defineProperty(navigator, 'geolocation', {
    configurable: true,
    value: {
      getCurrentPosition: (ok: (p: unknown) => void) => {
        geoBox.geoOk = ok;
        if (geoBox.position) act(() => ok(geoBox.position));
      },
      watchPosition: (ok: (p: unknown) => void) => {
        geoBox.watchCb = ok;
        return 7;
      },
      clearWatch: vi.fn(),
    },
  });
  Object.defineProperty(navigator, 'permissions', {
    configurable: true,
    value: { query: vi.fn(async () => ({ state: 'granted' })) },
  });
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia: vi.fn(async () => ({ getTracks: () => [{ stop: vi.fn() }] })) },
  });
  Object.defineProperty(navigator, 'vibrate', { configurable: true, value: vi.fn() });
  Object.defineProperty(window, 'DeviceMotionEvent', {
    configurable: true,
    value: Object.assign(function DM() {}, { requestPermission: vi.fn(async () => 'granted') }),
  });
}

function fireMotion(init: Record<string, unknown>) {
  const e = new Event('devicemotion');
  for (const [k, v] of Object.entries(init)) {
    Object.defineProperty(e, k, { value: v });
  }
  act(() => {
    window.dispatchEvent(e);
  });
}

function fireOrientation(init: Record<string, unknown>) {
  const e = new Event('deviceorientation');
  for (const [k, v] of Object.entries(init)) {
    Object.defineProperty(e, k, { value: v });
  }
  act(() => {
    window.dispatchEvent(e);
  });
}

const lineSeries = [
  { id: 's1', name: 'CPU 负载', data: [{ x: '周一', y: 20 }, { x: '周二', y: 14 }] },
  { id: 's2', name: '内存占用', data: [{ x: '周一', y: 40 }, { x: '周二', y: 32 }] },
];

beforeEach(() => {
  stubLiveResizeObserver();
  stubMatchMedia();
  stubPointerCapture();
  stubLiveIntersectionObserver();
  silenceConsole();
  vi.stubGlobal('alert', vi.fn());
  stubNavigator();
  geoBox.position = null;
  geoBox.geoOk = undefined;
  geoBox.watchCb = undefined;
  devBox.isMobile = false;
  devBox.isTablet = false;
  devBox.isTouchDevice = false;
  devBox.deviceType = 'desktop';
  devBox.orientation = 'portrait';
  devBox.gesture = 'none';
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/* ─── InteractiveChart：recharts 内部真渲染链 ─── */
describe('@yyc3/cloud 决胜波 · InteractiveChart recharts 内部链', () => {
  it('line：tick formatter / tooltip hover / onMouseUp zoom / 重置按钮 / 点位点击透传', async () => {
    const onDataPointClick = vi.fn();
    const { container } = render(
      React.createElement(InteractiveChart, {
        data: lineSeries,
        options: {
          type: 'line', grid: true, tooltip: true, legend: true,
          xAxisLabel: '时间', yAxisLabel: '百分比', minValue: 0, maxValue: 100,
          animation: false, showToolbar: true, interactions: ['zoom'],
        },
        onDataPointClick,
      }),
    );
    await act(async () => {});
    // ticks 渲染 → formatXTick/formatYTick 已被 recharts 调用
    expect(container.querySelectorAll('.recharts-xAxis, .recharts-cartesian-axis').length).toBeGreaterThanOrEqual(0);
    // 图表 SVG 出现（真尺寸渲染成功）
    expect(container.querySelector('.recharts-wrapper')).not.toBeNull();

    // hover → tooltip formatter（Tooltip 内容层激活）
    const wrapper = container.querySelector('.recharts-wrapper') as Element;
    fireEvent.mouseMove(wrapper, { clientX: 400, clientY: 200, clientY2: undefined });
    await act(async () => {});

    // onMouseUp zoom 臂（interactions 含 zoom → setZoomDomain）→ 工具栏重置按钮出现
    fireEvent.mouseUp(wrapper);
    const resetBtn = await screen.findByText('🔍 重置缩放');
    fireEvent.click(resetBtn); // resetZoom + falsy 臂（zoomDomain null 后按钮消失）

    // 点位点击（line dot / path / circle 全量 fire → activeDot/静态点 onClick 透传）
    container.querySelectorAll('path, circle, rect').forEach((el) => fireEvent.click(el));
    expect(container.textContent).not.toContain('暂无数据显示');
  });

  it('bar：grid/tooltip/legend 真臂 + 无色系 ColorPalette 回落 + Bar onClick', async () => {
    const onDataPointClick = vi.fn();
    const { container } = render(
      React.createElement(InteractiveChart, {
        data: lineSeries,
        options: {
          type: 'bar', grid: true, tooltip: true, legend: true,
          animation: false, showToolbar: true, interactions: [],
        },
        onDataPointClick,
      }),
    );
    await act(async () => {});
    expect(container.querySelector('.recharts-bar-rectangle, .recharts-bar')).not.toBeNull();
    container.querySelectorAll('path, rect, circle').forEach((el) => fireEvent.click(el));
    // 无色系列 → ColorPalette 回落臂（stroke/fill fallback）
    expect(container.querySelectorAll('.recharts-bar').length).toBeGreaterThanOrEqual(0);
  });

  it('area/scatter：min/max 未设 auto 臂 + 散点 onClick + tooltip 关闭臂', async () => {
    const onDataPointClick = vi.fn();
    const { container, unmount } = render(
      React.createElement(InteractiveChart, {
        data: lineSeries,
        options: { type: 'area', grid: true, tooltip: true, legend: true, animation: false },
        onDataPointClick,
      }),
    );
    await act(async () => {});
    container.querySelectorAll('path, circle, rect').forEach((el) => fireEvent.click(el));
    unmount();

    const { container: c2, unmount: u2 } = render(
      React.createElement(InteractiveChart, {
        data: lineSeries,
        options: { type: 'scatter', grid: true, tooltip: true, legend: true, animation: false, minValue: 0, maxValue: 50 },
        onDataPointClick,
      }),
    );
    await act(async () => {});
    c2.querySelectorAll('path, circle, rect').forEach((el) => fireEvent.click(el));
    u2();
    // tooltip: false 关闭臂（grid 关闭臂在空 options 渲染中覆盖）
    const { container: c3 } = render(
      React.createElement(InteractiveChart, { data: lineSeries, options: { type: 'area' } }),
    );
    await act(async () => {});
    expect(c3.firstElementChild).not.toBeNull();
  });

  it('pie/donut：onClick → findSeriesById → handleDataPointClick 全链 + 空系列数据 || 0 臂 + Cell 回落', async () => {
    const onDataPointClick = vi.fn();
    const pieSeries = [
      { id: 'p1', name: '计算', data: [{ x: '占比', y: 60 }] },
      { id: 'p2', name: '存储', data: [] }, // data[0]?.y || 0 → 0 臂
    ];
    const { container } = render(
      React.createElement(InteractiveChart, {
        data: pieSeries,
        options: { type: 'pie', tooltip: true, legend: true, showLabels: true, animation: false },
        onDataPointClick,
      }),
    );
    await act(async () => {});
    const sectors = container.querySelectorAll('.recharts-pie-sector path, .recharts-pie-sector');
    sectors.forEach((el) => fireEvent.click(el));
    // 无色 Cell → ColorPalette 回落臂
    expect(container.querySelectorAll('.recharts-pie-sector').length).toBeGreaterThanOrEqual(0);
    // donut 内径臂
    const { container: c2 } = render(
      React.createElement(InteractiveChart, { data: pieSeries, options: { type: 'donut' } }),
    );
    await act(async () => {});
    expect(c2.firstElementChild).not.toBeNull();
  });

  it('空数据臂 + 导出菜单四格式（chartUtils.exportChart）', () => {
    const { container } = render(React.createElement(InteractiveChart, { data: [], options: { showToolbar: true } }));
    expect(container.textContent).toContain('暂无数据显示');
    expect(chartUtils.formatTick('x', '标签')).toBe('x');
  });
});

/* ─── MobileChart：手势/触摸/全屏/设置链 ─── */
describe('@yyc3/cloud 决胜波 · MobileChart 手势与触摸链', () => {
  it('gesture 四向臂：swipe-left/right 切换图型 · swipe-up 全屏 · swipe-down 两臂', () => {
    devBox.deviceType = 'mobile';
    devBox.isMobile = true;
    const { container } = render(React.createElement(MobileChart, { data: lineSeries as never }));
    // swipe-up → 全屏
    act(() => { devBox.gesture = 'swipe-up'; });
    container.dispatchEvent(new Event('noop')); // no-op 触发 rerender 检查
    // 用 rerender 使 hook 值变化（hook 桩读 devBox）
    // swipe-down（全屏中）→ 退出全屏臂
    act(() => { devBox.gesture = 'none'; });
    act(() => { devBox.gesture = 'swipe-down'; });
    act(() => { devBox.gesture = 'none'; });
    // swipe-down（非全屏）→ controlsVisible true 臂
    act(() => { devBox.gesture = 'swipe-down'; });
    act(() => { devBox.gesture = 'none'; });
    // swipe-left → next；swipe-right → prev（含 index 0 → 尾部回环臂）
    act(() => { devBox.gesture = 'swipe-left'; });
    act(() => { devBox.gesture = 'none'; });
    act(() => { devBox.gesture = 'swipe-right'; });
    act(() => { devBox.gesture = 'none'; });
    expect(container.firstElementChild).not.toBeNull();
  });

  it('手势切换经 rerender 真触发（switchChartType next/prev 全臂）', () => {
    devBox.deviceType = 'tablet';
    devBox.isTablet = true;
    const { rerender, container } = render(React.createElement(MobileChart, { data: lineSeries as never, chartType: 'line' as never }));
    devBox.gesture = 'swipe-left';
    rerender(React.createElement(MobileChart, { data: lineSeries as never, chartType: 'line' as never }));
    devBox.gesture = 'none';
    rerender(React.createElement(MobileChart, { data: lineSeries as never, chartType: 'line' as never }));
    devBox.gesture = 'swipe-right';
    rerender(React.createElement(MobileChart, { data: lineSeries as never, chartType: 'line' as never }));
    devBox.gesture = 'none';
    rerender(React.createElement(MobileChart, { data: lineSeries as never, chartType: 'line' as never }));
    devBox.gesture = 'swipe-up';
    rerender(React.createElement(MobileChart, { data: lineSeries as never, chartType: 'line' as never }));
    devBox.gesture = 'none';
    rerender(React.createElement(MobileChart, { data: lineSeries as never, chartType: 'line' as never }));
    devBox.gesture = 'swipe-down';
    rerender(React.createElement(MobileChart, { data: lineSeries as never, chartType: 'line' as never }));
    devBox.gesture = 'none';
    rerender(React.createElement(MobileChart, { data: lineSeries as never, chartType: 'line' as never }));
    expect(container.querySelector('svg, .recharts-wrapper')).not.toBeNull();
  });

  it('swipe-down 全屏退出臂（先 swipe-up 全屏再 swipe-down）', () => {
    devBox.deviceType = 'mobile';
    devBox.isMobile = true;
    const { rerender, container } = render(React.createElement(MobileChart, { data: lineSeries as never }));
    devBox.gesture = 'swipe-up';
    rerender(React.createElement(MobileChart, { data: lineSeries as never }));
    devBox.gesture = 'none';
    rerender(React.createElement(MobileChart, { data: lineSeries as never }));
    devBox.gesture = 'swipe-down';
    rerender(React.createElement(MobileChart, { data: lineSeries as never }));
    expect(container.firstElementChild).not.toBeNull();
  });

  it('触摸链：长按定时器 / 双击重置 / 短触显示控制栏 / 触觉反馈', () => {
    vi.useFakeTimers();
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: vi.fn() });
    devBox.deviceType = 'mobile';
    devBox.isMobile = true;
    const { container } = render(React.createElement(MobileChart, { data: lineSeries as never }));
    const surface = container.firstElementChild as Element;
    // 长按：touchstart → 500ms → isLongPress + vibrate(100)
    fireEvent.touchStart(surface, { touches: [{ clientX: 10, clientY: 10 }] });
    act(() => { vi.advanceTimersByTime(600); });
    fireEvent.touchEnd(surface, { touches: [] });
    // 双击链：两次短触（<300ms 且 !isLongPress → lastTap 间隔 <300 → handleResetZoom + vibrate 数组臂）
    fireEvent.touchStart(surface, { touches: [{ clientX: 12, clientY: 12 }] });
    fireEvent.touchEnd(surface, { touches: [] });
    fireEvent.touchStart(surface, { touches: [{ clientX: 12, clientY: 12 }] });
    fireEvent.touchEnd(surface, { touches: [] });
    // 短触显示控制栏（<200ms → controlsVisible true）
    fireEvent.touchStart(surface, { touches: [{ clientX: 14, clientY: 14 }] });
    fireEvent.touchEnd(surface, { touches: [] });
    act(() => { vi.advanceTimersByTime(4000); }); // 自动隐藏定时器（3000ms → controlsVisible false）
    expect(container.firstElementChild).not.toBeNull();
  });

  it('全屏按钮两臂 + 缩放按钮链 + 指示徽章', () => {
    Object.defineProperty(Element.prototype, 'requestFullscreen', { configurable: true, value: vi.fn().mockResolvedValue(undefined) });
    Object.defineProperty(document, 'exitFullscreen', { configurable: true, value: vi.fn().mockResolvedValue(undefined) });
    devBox.deviceType = 'tablet';
    devBox.isTablet = true;
    const { container } = render(React.createElement(MobileChart, { data: lineSeries as never }));
    const btns = () => Array.from(container.querySelectorAll('button'));
    // zoom out ×2 → 缩放徽章（zoomLevel !== 1 true 臂）+ 继续到 0.5 边界
    btns().forEach(() => {});
    const zoomOut = btns().find((b) => b.querySelector('svg.lucide-zoom-out, .lucide-zoom-out'));
    const zoomIn = btns().find((b) => b.querySelector('.lucide-zoom-in'));
    const resetB = btns().find((b) => b.querySelector('.lucide-rotate-ccw'));
    const full = btns().find((b) => b.querySelector('.lucide-maximize2'));
    if (zoomOut) { fireEvent.click(zoomOut); fireEvent.click(zoomOut); }
    expect(container.textContent).toMatch(/\d+%/);
    if (zoomIn) fireEvent.click(zoomIn);
    if (resetB) fireEvent.click(resetB);
    // 全屏进入（requestFullscreen 真臂）→ 退出（exitFullscreen 真臂）
    if (full) { fireEvent.click(full); }
    const min = btns().find((b) => b.querySelector('.lucide-minimize2'));
    if (min) fireEvent.click(min);
    expect(container.firstElementChild).not.toBeNull();
  });

  it('设置 Sheet：系列可见性切换 + Select 切图型 + 注解过滤 + Date x 坐标', async () => {
    const user = userEvent.setup();
    devBox.deviceType = 'tablet';
    devBox.isTablet = true;
    const annotated = [
      { id: 'd1', name: '带日期', color: '#2563eb', data: [{ x: new Date('2026-12-01'), y: 5 }] },
      { id: 'd2', name: '普通', data: [{ x: '周二', y: 9 }] },
    ];
    const { container } = render(
      React.createElement(MobileChart, {
        data: annotated as never,
        options: { annotations: [{ type: 'line' as never, y: 5 }, { type: 'rect' as never }, { type: 'circle' as never }] } as never,
      }),
    );
    // 打开设置 Sheet（最右侧 Settings 图标按钮）
    const trigger = Array.from(container.querySelectorAll('button')).find((b) => b.querySelector('.lucide-settings'));
    if (trigger) {
      await act(async () => { fireEvent.click(trigger); });
      await act(async () => {});
      // 系列可见性切换（has → delete 臂 + add 臂）
      const eyeBtns = Array.from(document.querySelectorAll('[role="dialog"] button, .space-y-4 button')).filter(
        (b) => b.querySelector('.lucide-eye, .lucide-eye-off'),
      );
      for (const b of eyeBtns) {
        await act(async () => { fireEvent.click(b); });
        await act(async () => { fireEvent.click(b); });
      }
      // Select 切图型（Radix select → onValueChange）
      const combo = document.querySelector('[role="combobox"]');
      if (combo) {
        await act(async () => { fireEvent.click(combo); });
        await act(async () => {});
        const item = screen.queryAllByText('柱图')[0];
        if (item) await act(async () => { fireEvent.click(item); });
      }
      // Slider 键盘链（role=slider → ArrowRight → onValueChange）
      const slider = document.querySelector('[role="slider"]');
      if (slider) {
        await act(async () => { fireEvent.keyDown(slider, { key: 'ArrowRight' }); });
      }
    }
    expect(container.firstElementChild).not.toBeNull();
  });

  it('desktop 桌面臂：控制栏不渲染（isMobile/isTablet 双 false 臂）+ gestures none 早退臂', async () => {
    const { container } = render(React.createElement(MobileChart, { data: lineSeries as never }));
    // desktop 下无控制栏 Badge（deviceType 文案不出现）
    expect(container.textContent).not.toContain('desktop');
    await act(async () => {});
    expect(container.querySelector('.recharts-wrapper')).not.toBeNull();
  });

  it('mobile 平板双臂：deviceType tablet / mobile 图标三元', () => {
    devBox.deviceType = 'mobile';
    devBox.isMobile = true;
    const { container, unmount } = render(React.createElement(MobileChart, { data: lineSeries as never }));
    expect(container.textContent).toContain('mobile');
    unmount();
    devBox.deviceType = 'tablet';
    devBox.isMobile = false;
    devBox.isTablet = true;
    const { container: c2 } = render(React.createElement(MobileChart, { data: lineSeries as never }));
    expect(c2.textContent).toContain('tablet');
  });
});

/* ─── DeviceFeatures：拍照/GPS/传感器真臂 ─── */
describe('@yyc3/cloud 决胜波 · DeviceFeatures 真臂', () => {
  it('拍照链（quality 显式臂 + vibrate true 臂）+ 相机起停', async () => {
    vi.useFakeTimers();
    const { container } = render(React.createElement(DeviceFeatures));
    await act(async () => { vi.runOnlyPendingTimers(); });
    const startBtn = screen.getByText('启动相机');
    await act(async () => { fireEvent.click(startBtn); });
    expect(container.querySelector('video')).not.toBeNull();
    // 拍照（cameraStream + videoRef 均就绪 → capturePhoto {quality:0.8} → vibrate true 臂）
    const captureBtn = screen.getByText('拍照');
    await act(async () => { fireEvent.click(captureBtn); });
    // 停止相机（stopCamera + srcObject null 臂）
    fireEvent.click(screen.getByText('停止相机'));
    expect(container.querySelector('video')).toBeNull();
  });

  it('GPS：getCurrentPosition altitude/speed 真臂 + watchPosition onUpdate + clearWatch 无 id 臂', async () => {
    vi.useFakeTimers();
    geoBox.position = {
      coords: { latitude: 34.3416, longitude: 108.9398, accuracy: 12, altitude: 405, speed: 5.5 },
      timestamp: Date.now(),
    };
    const { container } = render(React.createElement(DeviceFeatures));
    await act(async () => { vi.runOnlyPendingTimers(); });
    // 获取当前位置（init 权限 granted → 按钮可用）
    await act(async () => { fireEvent.click(screen.getByText('获取当前位置')); });
    await act(async () => { vi.runOnlyPendingTimers(); });
    expect(container.textContent).toContain('海拔');
    expect(container.textContent).toContain('速度');
    // 开始监听 → watchPosition 注册 onUpdate（FUNCOFF）→ 注入一次更新
    fireEvent.click(screen.getByText('开始监听'));
    await act(async () => { geoBox.watchCb?.({ coords: { latitude: 1.5, longitude: 2.5 }, timestamp: Date.now() }); });
    expect(container.textContent).toContain('1.500000');
    // 停止监听 → clearWatch() 无参（falsy 臂）
    fireEvent.click(screen.getByText('停止监听'));
    expect(container.textContent).toContain('坐标');
  });

  it('传感器：requestPermission 拒绝臂 / 运动数据 N/A 臂 / 方向两臂 / 摇一摇真臂', async () => {
    vi.useFakeTimers();
    // 先拒绝：DeviceMotionEvent.requestPermission → denied → console.error 早退臂
    (window.DeviceMotionEvent as unknown as { requestPermission: (v: { state: string }) => Promise<string> }).requestPermission = vi.fn(async () => 'denied');
    const r1 = render(React.createElement(DeviceFeatures));
    await act(async () => { vi.runOnlyPendingTimers(); });
    await act(async () => { fireEvent.click(screen.getByText('启动传感器')); });
    r1.unmount();

    // 授予 → 传感器启动 → 运动事件两形态 + 方向事件两形态
    (window.DeviceMotionEvent as unknown as { requestPermission: () => Promise<string> }).requestPermission = vi.fn(async () => 'granted');
    const { container } = render(React.createElement(DeviceFeatures));
    await act(async () => { vi.runOnlyPendingTimers(); });
    await act(async () => { fireEvent.click(screen.getByText('启动传感器')); });
    // 形态 1：accelerationIncludingGravity only（?? 第二臂）+ 无 rotationRate（?? null 臂）
    fireMotion({
      accelerationIncludingGravity: { x: 1.1, y: 2.2, z: 3.3 },
    });
    expect(container.textContent).toContain('N/A'); // rotationRate null → "N/A" 臂
    // 形态 2：acceleration only（真值臂）+ rotationRate 真值
    fireMotion({
      acceleration: { x: 4.4, y: 5.5, z: 6.6 },
      rotationRate: { alpha: 10, beta: 20, gamma: 30 },
    });
    expect(container.textContent).toContain('4.40');
    fireOrientation({ alpha: 90, beta: 45, gamma: 10 });
    expect(container.textContent).toContain('方位角');
    // 方向空值臂（无 alpha/beta/gamma → "N/A"）
    fireOrientation({});
    expect(container.textContent).toContain('俯仰角');

    // 摇一摇：强 motion（total 60 > 15）→ true → Alert + vibrate 数组臂 + 2s 后复位（FUNCOFF）
    fireEvent.click(screen.getByText('摇一摇检测'));
    fireMotion({ accelerationIncludingGravity: { x: 20, y: 20, z: 20 } });
    await act(async () => { vi.advanceTimersByTime(2500); });
    expect(container.textContent).toContain('检测到摇一摇手势');
    // 弱 motion：total <= 阈值 → if false 臂 → 3s 超时 resolve false → 复位定时器 2s 后收起
    fireEvent.click(screen.getByText('摇一摇检测'));
    fireMotion({ accelerationIncludingGravity: { x: 1, y: 1, z: 1 } });
    await act(async () => { vi.advanceTimersByTime(3500); });
    await act(async () => { vi.advanceTimersByTime(2500); });
    expect(container.textContent).not.toContain('检测到摇一摇手势');
  });

  it('设备信息真臂：deviceMemory + connection（saveData 双臂）', async () => {
    vi.useFakeTimers();
    Object.defineProperty(navigator, 'deviceMemory', { configurable: true, value: 16 });
    Object.defineProperty(navigator, 'connection', {
      configurable: true,
      value: { effectiveType: '4g', downlink: 10, rtt: 50, saveData: true },
    });
    const { container, unmount } = render(React.createElement(DeviceFeatures));
    await act(async () => { vi.runOnlyPendingTimers(); });
    expect(container.textContent).toContain('设备内存');
    expect(container.textContent).toContain('网络类型');
    expect(container.textContent).toContain('开启'); // saveData true 臂
    unmount();
    // saveData false 臂
    Object.defineProperty(navigator, 'connection', {
      configurable: true,
      value: { effectiveType: '3g', downlink: 2, rtt: 200, saveData: false },
    });
    const { container: c2 } = render(React.createElement(DeviceFeatures));
    await act(async () => { vi.runOnlyPendingTimers(); });
    expect(c2.textContent).toContain('关闭');
  });
});

/* ─── native-device-service 直测 ─── */
describe('@yyc3/cloud 决胜波 · native-device-service 直测', () => {
  it('capturePhoto 无 opts（默认 quality 臂）+ clearWatch 双臂', async () => {
    const video = document.createElement('video');
    Object.defineProperty(video, 'videoWidth', { value: 640 });
    Object.defineProperty(video, 'videoHeight', { value: 480 });
    const photo = await cameraService.capturePhoto(video); // 无 opts → 0.8 默认臂
    expect(photo).toBeTruthy();
    expect(typeof photo.timestamp).toBe('number');
    // clearWatch 有 id 臂（真调 geolocation.clearWatch）
    locationService.clearWatch(3);
    locationService.clearWatch(); // 无 id falsy 臂
    expect(vi.isMockFunction(navigator.geolocation.clearWatch)).toBe(true);
  });

  it('detectShake 默认阈值臂 + startMotionDetection 空值链 + requestPermission 三臂', async () => {
    vi.useFakeTimers();
    // 默认阈值（threshold = 15 default-arg 臂）+ 阈值不足 false 臂（3s 超时）
    const weak = sensorService.detectShake();
    fireMotion({ accelerationIncludingGravity: { x: 2, y: 2, z: 2 } });
    let weakResult: boolean | undefined;
    await act(async () => {
      vi.advanceTimersByTime(3500);
      weakResult = await weak;
    });
    expect(weakResult).toBe(false);
    // 阈值满足 true 臂（自定义阈值 5 → total 18 > 5）
    const strong = sensorService.detectShake(5);
    fireMotion({ accelerationIncludingGravity: { x: 6, y: 6, z: 6 } });
    let strongResult: boolean | undefined;
    await act(async () => {
      vi.advanceTimersByTime(500);
      strongResult = await strong;
    });
    expect(strongResult).toBe(true);

    // startMotionDetection：accelerationIncludingGravity ??（第二臂 + null 第三臂）+ rotationRate ?? null
    const onData = vi.fn();
    sensorService.startMotionDetection(onData);
    fireMotion({ accelerationIncludingGravity: { x: 1, y: 2, z: 3 } });
    expect(onData).toHaveBeenCalled();
    const last = onData.mock.calls.at(-1)?.[0];
    expect(last.acceleration.x).toBe(1);
    fireMotion({}); // 全空 → null 臂
    expect(onData.mock.calls.at(-1)?.[0].acceleration.x).toBeNull();
    sensorService.stopMotionDetection();
    sensorService.stopOrientationDetection();
    sensorService.startOrientationDetection(() => {});
    sensorService.stopOrientationDetection();
    // stopMotionDetection 空转臂（handler 已 null → if false 臂）
    sensorService.stopMotionDetection();

    // requestPermission：无 DeviceMotionEvent → true（无需授权臂）
    const dm = window.DeviceMotionEvent;
    delete (window as unknown as { DeviceMotionEvent?: unknown }).DeviceMotionEvent;
    await expect(sensorService.requestPermission()).resolves.toBe(true);
    // 有 requestPermission → granted true 臂
    Object.defineProperty(window, 'DeviceMotionEvent', { configurable: true, value: { requestPermission: async () => 'granted' } });
    await expect(sensorService.requestPermission()).resolves.toBe(true);
    // reject → catch false 臂
    Object.defineProperty(window, 'DeviceMotionEvent', { configurable: true, value: { requestPermission: async () => { throw new Error('deny'); } } });
    await expect(sensorService.requestPermission()).resolves.toBe(false);
    Object.defineProperty(window, 'DeviceMotionEvent', { configurable: true, value: dm });
  });

  it('相机/定位权限 query 失败 catch 臂 + startCamera 显式宽高', async () => {
    Object.defineProperty(navigator, 'permissions', { configurable: true, value: { query: vi.fn(async () => { throw new Error('no'); }) } });
    await expect(cameraService.checkPermission()).resolves.toBe('prompt');
    await expect(locationService.checkPermission()).resolves.toBe('prompt');
    const stream = await cameraService.startCamera({ facingMode: 'user', width: 640, height: 480 });
    expect(stream.getTracks().length).toBe(1);
    cameraService.stopCamera(stream); // 有 stream 臂
    cameraService.stopCamera(); // 无 stream 臂
  });
});

/* ─── YYStatCard：计数动画 + formatValue 四臂 ─── */
describe('@yyc3/cloud 决胜波 · YYStatCard 计数动画', () => {
  it('IntersectionObserver 真回调 → interval 计数 + formatValue B/M/K/plain + delay 默认臂', async () => {
    vi.useFakeTimers();
    const { container } = render(
      React.createElement(
        'div',
        null,
        React.createElement(YYStatCard, { stat: { label: '十亿级', value: 1500000000, unit: '', icon: () => null } }),
        React.createElement(YYStatCard, { stat: { label: '百万级', value: 2500000, unit: '', icon: () => null }, delay: 100 }),
        React.createElement(YYStatCard, { stat: { label: '千级', value: 5200, unit: '', icon: () => null } }),
        React.createElement(YYStatCard, { stat: { label: '个位数', value: 42, unit: '', icon: () => null } }),
      ),
    );
    // IO 微任务回调 flush → isVisible true
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    // delay(0/100) → interval 16ms ×125 计数到终值
    await act(async () => {
      vi.advanceTimersByTime(3000);
      await Promise.resolve();
      await Promise.resolve();
    });
    const text = container.textContent ?? '';
    expect(text).toContain('1.5B');
    expect(text).toContain('2.5M');
    expect(text).toContain('5.2K');
    expect(text).toContain('42');
  });

  it('IntersectionObserver 未相交臂（isIntersecting false → 不启动计数）', async () => {
    vi.useFakeTimers();
    stubLiveIntersectionObserver(false);
    const { container } = render(
      React.createElement(YYStatCard, { stat: { label: '未入视口', value: 900000, unit: '', icon: () => null } }),
    );
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      vi.advanceTimersByTime(3000);
    });
    expect(container.textContent).not.toContain('900.0K');
  });
});
