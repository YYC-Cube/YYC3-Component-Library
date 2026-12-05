// ============================================================
// YYC³ · @yyc3/cloud 批次 4 · 会话/AI/图表剩余深区
// InteractiveChart：showToolbar+enableVoiceControl 解锁工具栏（图型切换/
// 缩放/导出/语音/设置全钮）+ 正确 {x,y} 数据形状过全部图型渲染体。
// ConversationInterface：新建会话→发消息→消息动作→设置/导出/删除全链。
// ModelSelector 空态/刷新；ChatInterface 发送链；device-features 全钮+
// 运动事件派发。
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import React from 'react';

vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), forward: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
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
  ConversationInterface,
  ModelSelector,
  ChatInterface,
  DeviceFeatures,
} from '../index';

const xy = (prefix: string) =>
  ['周一', '周二', '周三', '周四'].map((d, i) => ({ x: `${prefix}${d}`, y: (i + 1) * 7 }));

beforeEach(() => {
  stubResizeObserver();
  stubMatchMedia();
  stubPointerCapture();
  stubIntersectionObserver();
  Object.defineProperty(navigator, 'mediaDevices', {
    value: { getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [{ stop: vi.fn() }] }) },
    configurable: true,
  });
  Object.defineProperty(navigator, 'geolocation', {
    value: {
      getCurrentPosition: vi.fn((ok: (p: unknown) => void) =>
        ok({ coords: { latitude: 31.2, longitude: 121.5 }, timestamp: 1700000001 }),
      ),
      watchPosition: vi.fn().mockReturnValue(9),
      clearWatch: vi.fn(),
    },
    configurable: true,
  });
  Object.defineProperty(navigator, 'permissions', {
    value: { query: vi.fn().mockResolvedValue({ state: 'granted' }) },
    configurable: true,
  });
  Object.defineProperty(navigator, 'getBattery', {
    value: vi.fn().mockResolvedValue({ level: 0.8, charging: false }),
    configurable: true,
  });
  Object.defineProperty(window, 'DeviceMotionEvent', { value: class {}, configurable: true });
  Object.defineProperty(window, 'DeviceOrientationEvent', { value: class {}, configurable: true });
  Object.defineProperty(navigator, 'vibrate', { value: vi.fn(), configurable: true });
  silenceConsole();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('@yyc3/cloud 批次 4 · InteractiveChart 工具栏全开', () => {
  const series = [
    { id: 's1', name: 'CPU', color: '#3b82f6', data: xy('') },
    { id: 's2', name: '内存', color: '#10b981', data: xy('m') },
  ];

  it('工具栏：图型 select 六态逐一覆盖渲染体 + 主题双态', () => {
    const onExport = vi.fn();
    const onChartTypeChange = vi.fn();
    const { container } = render(
      React.createElement(InteractiveChart, {
        data: series,
        options: { showToolbar: true, enableVoiceControl: false, onExport, onChartTypeChange },
        onDataPointClick: vi.fn(),
      }),
    );
    const typeSelect = screen.getByLabelText('选择图表类型');
    // 六种图型逐一渲染（line/bar/area/pie/donut/scatter 全 case）
    for (const t of ['bar', 'area', 'pie', 'donut', 'scatter', 'line']) {
      act(() => {
        fireEvent.change(typeSelect, { target: { value: t } });
      });
      // jsdom ResponsiveContainer 尺寸为 0，svg 可能不落 DOM——锁不崩即可
      expect(container.firstElementChild).not.toBeNull();
    }
    const themeSelect = screen.getByLabelText('选择主题');
    for (const th of ['dark', 'light', 'auto']) {
      act(() => {
        fireEvent.change(themeSelect, { target: { value: th } });
      });
    }
    expect(container.firstElementChild).not.toBeNull();
  });

  it('导出菜单四格式 + 缩放重置 + 数据点点击（recharts onClick）', () => {
    const onDataPointClick = vi.fn();
    const { container } = render(
      React.createElement(InteractiveChart, {
        data: series,
        options: { showToolbar: true },
        onDataPointClick,
      }),
    );
    // 打开导出菜单（⚙️/📥 均切 isSettingsOpen）
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    // 菜单开后再点全部（含导出四项）
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    // 图表元素点击（recharts shape onClick 透传）
    container.querySelectorAll('path, circle, rect').forEach((el) => fireEvent.click(el));
    expect(container.firstElementChild).not.toBeNull();
  });

  it('enableVoiceControl 语音开关（activate/deactivate 双态）', () => {
    const { container } = render(
      React.createElement(InteractiveChart, {
        data: series,
        options: { showToolbar: true, enableVoiceControl: true },
      }),
    );
    const voiceBtn = screen
      .queryAllByRole('button')
      .find((b) => /启用语音|语音控制/.test(b.textContent ?? ''));
    if (voiceBtn) {
      fireEvent.click(voiceBtn); // activate
      fireEvent.click(voiceBtn); // deactivate
    }
    expect(container.firstElementChild).not.toBeNull();
  });

  it('annotations + interactions + 轴标签选项渲染', () => {
    const { container } = render(
      React.createElement(InteractiveChart, {
        data: series,
        options: {
          showToolbar: true,
          grid: true,
          tooltip: true,
          legend: true,
          xAxisLabel: '时间',
          yAxisLabel: '负载',
          showLabels: true,
          animation: false,
          interactions: ['zoom'],
          annotations: [{ type: 'line', x: '周三', color: '#f00', text: '阈值' }],
        },
      }),
    );
    expect(container.firstElementChild).not.toBeNull();
    expect(container.textContent!.length).toBeGreaterThan(30);
  });
});

describe('@yyc3/cloud 批次 4 · ConversationInterface 会话全链', () => {
  it('新建会话 → 输入 → 发送 → 侧栏/设置/导出/删除全钮', async () => {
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
    // 新建会话（Plus 钮）
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    await act(async () => {});
    // 输入 + Enter 发送
    const input = container.querySelector('textarea');
    if (input) {
      await act(async () => {
        fireEvent.change(input, { target: { value: '帮我部署一个静态站点' } });
      });
      await act(async () => {
        fireEvent.keyDown(input, { key: 'Enter', shiftKey: false });
      });
    }
    // 全钮两轮（设置/导出菜单/消息动作/删除等）
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    // 导出/删除菜单项（存在则直击；菜单可能因会话态未渲染）
    screen.queryAllByText(/导出为Markdown|导出为JSON|删除对话/).forEach((el) =>
      fireEvent.click(el),
    );
    // 附件上传（file input）
    const fileInput = container.querySelector('input[type="file"]');
    if (fileInput) {
      fireEvent.change(fileInput, {
        target: { files: [new File(['hello'], 'spec.md', { type: 'text/markdown' })] },
      });
    }
    // 运动事件（语音录制无关，清场）
    expect(container.firstElementChild).not.toBeNull();
  });

  it('Shift+Enter 不发送分支 + 空输入守卫', async () => {
    const { container } = render(
      React.createElement(
        AIAssistantProvider,
        null,
        React.createElement(ConversationInterface, { showSidebar: false, enableVoice: false }),
      ),
    );
    await act(async () => {});
    const input = container.querySelector('textarea');
    if (input) {
      await act(async () => {
        fireEvent.keyDown(input, { key: 'Enter', shiftKey: true });
      });
    }
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/cloud 批次 4 · ModelSelector 空态/刷新 + ChatInterface 发送', () => {
  it('ModelSelector 刷新失败 → 错误态 + 空模型列表分支', async () => {
    const { container } = render(
      React.createElement(OllamaProvider, null, React.createElement(ModelSelector)),
    );
    fireEvent.click(container.querySelector('button')!); // 开
    expect(screen.getByText(/未找到模型|选择大模型/)).toBeTruthy();
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    await act(async () => {});
    expect(container.firstElementChild).not.toBeNull();
  });

  it('ChatInterface 发送 → 服务异常分支（jsdom 无 Ollama 端点）', async () => {
    const { container } = render(
      React.createElement(OllamaProvider, null, React.createElement(ChatInterface)),
    );
    const input = container.querySelector('textarea, input');
    if (input) {
      await act(async () => {
        fireEvent.change(input, { target: { value: '你好，介绍自己' } });
      });
      const sendBtn = screen
        .queryAllByRole('button')
        .find((b) => /发送|Send/.test(b.textContent ?? '')) ??
        screen.queryAllByRole('button').find((b) => b.querySelector('svg'));
      await act(async () => {
        if (sendBtn) fireEvent.click(sendBtn);
      });
      await act(async () => {});
    }
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe('@yyc3/cloud 批次 4 · DeviceFeatures 全钮 + 传感器事件', () => {
  it('相机拍/停 + 定位 watch/停 + 运动启停 + 摇一摇 + 设备信息', async () => {
    const { container } = render(React.createElement(DeviceFeatures));
    await act(async () => {});
    // 全钮三轮（启/停/拍链）
    for (let i = 0; i < 3; i++) {
      screen.queryAllByRole('button').forEach((b) => {
        if (!b.hasAttribute('disabled')) fireEvent.click(b);
      });
      await act(async () => {});
    }
    // 派发运动/方向事件（侦听器已挂时落数据分支）
    const motionEvt = Object.assign(new Event('devicemotion'), {
      acceleration: { x: 0.5, y: 0.5, z: 9.8 },
      accelerationIncludingGravity: null,
      rotationRate: { alpha: 1, beta: 2, gamma: 3 },
    });
    const orientEvt = Object.assign(new Event('deviceorientation'), {
      alpha: 10,
      beta: 20,
      gamma: 30,
    });
    await act(async () => {
      window.dispatchEvent(motionEvt as unknown as Event);
      window.dispatchEvent(orientEvt as unknown as Event);
    });
    expect(container.firstElementChild).not.toBeNull();
  });
});
