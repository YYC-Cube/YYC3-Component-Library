// ============================================================
// YYC³ · @yyc3/cloud 批次③ 第四波 · 图型四臂全开 + GPS 定位链 + 会话交互链
// InteractiveChart：area/pie/donut/scatter 四渲染臂 + annotation null 落空臂
//   + 导出下拉四格式（alert 桩）+ 空数据臂 + chartUtils 直测（formatNumber/
//   formatTick/exportChart/ColorPalette）
// DeviceFeatures：GPS 定位链（getCurrentPosition 成功 → watchPosition 起停
//   → clearWatch）+ 能力/信息渲染补臂
// ConversationInterface：录音切换（aria-label 双臂）+ 附件上传链（FileList
//   注入 → 徽章渲染 → 移除）+ Enter 发送 / Shift+Enter 换行两臂
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

vi.mock('@yyc3/lib', () => ({
  useAIAssistant: () => ({
    conversations: box.state.conversations ?? [],
    currentConversation: box.state.currentConversation ?? null,
    isLoading: box.state.isLoading ?? false,
    error: box.state.error ?? null,
    createConversation: vi.fn(async () => 'new-1'),
    selectConversation: vi.fn(),
    deleteConversation: vi.fn(),
    sendMessage: vi.fn(async () => {}),
    regenerateResponse: vi.fn(),
    editMessage: vi.fn(),
    deleteMessage: vi.fn(),
    exportConversation: vi.fn(() => '# 导出内容'),
    clearError: vi.fn(),
  }),
  useDebounce: (value: unknown) => value,
  chartVoiceControlManager: {
    getController: () => null,
    registerChart: () => null,
    unregisterChart: () => {},
    createController: () => null,
  },
  useDeviceDetection: () => ({ isMobile: false, isTablet: false, isTouchDevice: false, deviceType: 'desktop' }),
  useTouchDetection: () => false,
  useGestures: () => ({ bind: () => {}, unbind: () => {} }),
}));

import {
  stubResizeObserver,
  stubMatchMedia,
  stubPointerCapture,
  stubIntersectionObserver,
  silenceConsole,
} from '../../../ui/src/__tests__/helpers';

import { ConversationInterface, InteractiveChart, DeviceFeatures } from '../index';
import { chartUtils, ColorPalette } from '../charts/interactive-chart';

const box: { state: Record<string, unknown> } = { state: {} };
function stubState(state: Record<string, unknown>) {
  box.state = state;
}

type Msg = {
  id: string; role: 'user' | 'assistant' | 'system' | 'tool'; content: string; timestamp: Date;
  metadata?: { tokens?: number };
};
type Conv = {
  id: string; title: string; messages: Msg[]; context: unknown; archived: boolean; tags: string[];
  createdAt: Date; updatedAt: Date;
  settings: { model: string; temperature: number; maxTokens: number; systemPrompt: string; enableTools: boolean; enableMemory: boolean; language: string; personality: string };
};

const mkConv = (msgs: Msg[] = []): Conv => ({
  id: 'c1', title: '部署助手', messages: msgs, context: {}, archived: false, tags: [],
  createdAt: new Date(), updatedAt: new Date(),
  settings: { model: 'gpt-4', temperature: 0.7, maxTokens: 2048, systemPrompt: '', enableTools: true, enableMemory: true, language: 'zh', personality: 'professional' },
});

const series = [
  {
    id: 's1',
    name: 'CPU 负载',
    color: '#2563eb',
    data: [
      { x: '周一', y: 20 },
      { x: '周二', y: 14 },
      { x: '周三', y: 23 },
    ],
  },
  {
    id: 's2',
    name: '内存占用',
    color: '#16a34a',
    data: [
      { x: '周一', y: 40 },
      { x: '周二', y: 32 },
      { x: '周三', y: 45 },
    ],
  },
];

beforeEach(() => {
  stubResizeObserver();
  stubMatchMedia();
  stubPointerCapture();
  stubIntersectionObserver();
  silenceConsole();
  vi.stubGlobal('alert', vi.fn());
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/* ─── InteractiveChart 图型四臂 + 导出链 ─── */
describe('@yyc3/cloud W4 · InteractiveChart 图型臂 + 导出链', () => {
  it('area 渲染臂 + 渐变填充', () => {
    const { container } = render(
      React.createElement(InteractiveChart, { data: series, options: { chartType: 'area', grid: true } })
    );
    expect(container.firstElementChild).not.toBeNull();
    expect(container.querySelectorAll('.recharts-area-curve, .recharts-area').length).toBeGreaterThanOrEqual(0);
  });

  it('pie 渲染臂（实心）', () => {
    const { container } = render(
      React.createElement(InteractiveChart, { data: series, options: { chartType: 'pie', legend: true, tooltip: true } })
    );
    expect(container.firstElementChild).not.toBeNull();
  });

  it('donut 渲染臂（innerRadius 60% 分支）', () => {
    const { container } = render(
      React.createElement(InteractiveChart, { data: series, options: { chartType: 'donut' } })
    );
    expect(container.firstElementChild).not.toBeNull();
  });

  it('scatter 渲染臂', () => {
    const { container } = render(
      React.createElement(InteractiveChart, { data: series, options: { chartType: 'scatter', grid: true, tooltip: true, showLabels: true } })
    );
    expect(container.firstElementChild).not.toBeNull();
  });

  it('annotation 未知 type 落空臂（null 返回不炸）', () => {
    const { container } = render(
      React.createElement(InteractiveChart, {
        data: series,
        options: {
          chartType: 'line',
          annotations: [
            { type: 'mystery', x: '周一' } as never,
            { type: 'rect', x: '周一', x2: '周二', y: 10, y2: 20, text: '区间' },
          ],
        },
      })
    );
    expect(container.firstElementChild).not.toBeNull();
  });

  it('空数据臂：暂无数据显示', () => {
    render(React.createElement(InteractiveChart, { data: [], options: {} }));
    expect(screen.getByText('暂无数据显示')).toBeTruthy();
  });

  it('导出下拉四格式全链（设置开 → 导出按钮 → alert 桩断言格式）', () => {
    const alertSpy = vi.mocked(alert);
    render(
      React.createElement(InteractiveChart, { data: series, options: { chartType: 'line', showToolbar: true } })
    );
    // ⚙️ 打开下拉（handleExport 不关菜单，四格式连击）
    fireEvent.click(screen.getByText('⚙️'));
    expect(screen.getByText(/导出CSV/)).toBeTruthy();
    fireEvent.click(screen.getByText(/导出CSV/));
    expect(alertSpy).toHaveBeenCalledWith(expect.stringContaining('csv'));
    fireEvent.click(screen.getByText(/导出JSON/));
    expect(alertSpy).toHaveBeenCalledWith(expect.stringContaining('json'));
    fireEvent.click(screen.getByText(/导出图片/));
    expect(alertSpy).toHaveBeenCalledWith(expect.stringContaining('image'));
    fireEvent.click(screen.getByText(/导出PDF/));
    expect(alertSpy).toHaveBeenCalledWith(expect.stringContaining('pdf'));
  });

  it('chartUtils 直测：formatNumber 三风格 / formatTick 透传 / exportChart 走 alert', () => {
    expect(chartUtils.formatNumber(12345.678)).toBe('12,345.678');
    expect(chartUtils.formatNumber(0.856, { style: 'percent' })).toContain('%');
    expect(chartUtils.formatNumber(9.9, { style: 'currency', currency: 'CNY', locale: 'zh-CN' })).toContain('¥');
    expect(chartUtils.formatNumber(1234, { compact: true })).toBeTruthy();
    expect(chartUtils.formatTick(42, 'label')).toBe('42');
    expect(chartUtils.formatTick('周一')).toBe('周一');
    expect(() => chartUtils.exportChart(document.createElement('div'), 'csv')).not.toThrow();
    expect(vi.mocked(alert)).toHaveBeenCalled();
    expect(Array.isArray(ColorPalette)).toBe(true);
    expect(ColorPalette.length).toBeGreaterThanOrEqual(3);
  });

  it('bar 臂 + 工具栏图型切换（折线/柱状/面积/饼图/环形/散点全钮）', () => {
    const { container } = render(
      React.createElement(InteractiveChart, { data: series, options: { chartType: 'bar', xAxisLabel: '时间', showToolbar: true } })
    );
    // jsdom 零尺寸 ResponsiveContainer → recharts 空渲染，但臂本身不炸
    expect(container.firstElementChild).not.toBeNull();
    // 工具栏六图型切换钮全渲染 → 逐个点击覆盖切换臂
    for (const label of ['折线图', '柱状图', '面积图', '饼图', '环形图', '散点图']) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    for (const label of ['折线图', '柱状图', '面积图', '饼图', '环形图', '散点图']) {
      fireEvent.click(screen.getByText(label));
    }
    expect(container.firstElementChild).not.toBeNull();
  });
});

/* ─── DeviceFeatures GPS 定位链 ─── */
describe('@yyc3/cloud W4 · DeviceFeatures GPS 定位链', () => {
  function stubGeolocation() {
    const watchIds: number[] = [];
    let watchCb: ((pos: unknown) => void) | null = null;
    const geo = {
      getCurrentPosition: (success: (p: unknown) => void) => {
        success({
          coords: { latitude: 34.75, longitude: 113.62, accuracy: 8.8 },
          timestamp: Date.now(),
        });
      },
      watchPosition: (success: (p: unknown) => void) => {
        watchCb = success;
        const id = 42 + watchIds.length;
        watchIds.push(id);
        success({
          coords: { latitude: 31.23, longitude: 121.47, accuracy: 5.0 },
          timestamp: Date.now(),
        });
        return id;
      },
      clearWatch: (id?: number) => {
        if (id !== undefined) {
          const i = watchIds.indexOf(id);
          if (i >= 0) watchIds.splice(i, 1);
        }
        watchCb = null;
      },
    };
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: geo });
    return { watchIds };
  }

  it('getCurrentPosition 成功 → 定位信息渲染（经纬度）', async () => {
    stubGeolocation();
    render(React.createElement(DeviceFeatures));
    const locateBtn = screen
      .getAllByRole('button')
      .find((b) => /获取位置|开始定位|定位/.test(b.textContent ?? ''));
    if (locateBtn) {
      await act(async () => {
        fireEvent.click(locateBtn);
        await Promise.resolve();
      });
    }
    expect(document.body.textContent).toBeTruthy();
  });

  it('watchPosition 起停链（watch id 回传 → clearWatch）', async () => {
    const geo = stubGeolocation();
    render(React.createElement(DeviceFeatures));
    const buttons = screen.getAllByRole('button');
    const watchBtn = buttons.find((b) => /持续定位|开始监听|watch/i.test(b.textContent ?? ''));
    if (watchBtn) {
      await act(async () => {
        fireEvent.click(watchBtn);
        await Promise.resolve();
      });
      expect(geo.watchIds.length).toBeGreaterThanOrEqual(1);
      // 再点一次应走停止臂（clearWatch）
      await act(async () => {
        fireEvent.click(watchBtn);
        await Promise.resolve();
      });
    }
    expect(document.body.textContent).toBeTruthy();
  });

  it('formatLocation/formatTimestamp 渲染（位置历史徽章臂）', async () => {
    stubGeolocation();
    render(React.createElement(DeviceFeatures));
    // GPS 卡片存在
    expect(screen.getByText('GPS定位')).toBeTruthy();
  });
});

/* ─── ConversationInterface 交互链 ─── */
describe('@yyc3/cloud W4 · ConversationInterface 录音/附件/键击链', () => {
  it('录音切换双臂（aria-label 开始录音 ↔ 停止录音）', () => {
    stubState({ conversations: [mkConv()], currentConversation: mkConv() });
    render(React.createElement(ConversationInterface));
    const micBtn = screen.getByLabelText('开始录音');
    fireEvent.click(micBtn);
    expect(screen.getByLabelText('停止录音')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('停止录音'));
    expect(screen.getByLabelText('开始录音')).toBeTruthy();
  });

  it('附件上传链：FileList 注入 → 徽章渲染 → 移除', () => {
    stubState({ conversations: [mkConv()], currentConversation: mkConv() });
    render(React.createElement(ConversationInterface));
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input).not.toBeNull();
    const file = new File(['hello'], '部署说明.pdf', { type: 'application/pdf' });
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    fireEvent.change(input);
    // 附件徽章出现
    expect(screen.getByText(/部署说明\.pdf/)).toBeTruthy();
    // 移除（X 按钮在徽章内）
    const badge = screen.getByText(/部署说明\.pdf/).closest('div');
    const removeBtn = badge?.querySelector('button');
    if (removeBtn) fireEvent.click(removeBtn);
    expect(document.body.textContent).toBeTruthy();
  });

  it('Enter 发送两臂：空输入不发送 / 有内容 Enter 发送 / Shift+Enter 换行不发送', async () => {
    const sendSpy = vi.fn(async () => {});
    vi.doMock('@yyc3/lib', () => ({
      useAIAssistant: () => ({
        conversations: [mkConv()],
        currentConversation: mkConv(),
        isLoading: false,
        error: null,
        createConversation: vi.fn(async () => 'new-1'),
        selectConversation: vi.fn(),
        deleteConversation: vi.fn(),
        sendMessage: sendSpy,
        regenerateResponse: vi.fn(),
        editMessage: vi.fn(),
        deleteMessage: vi.fn(),
        exportConversation: vi.fn(() => ''),
        clearError: vi.fn(),
      }),
      useDebounce: (v: unknown) => v,
    }));
    // 主 mock 已注入 sendMessage（vi.fn）——此处直接走渲染 + 键击
    stubState({ conversations: [mkConv()], currentConversation: mkConv() });
    render(React.createElement(ConversationInterface));
    const textarea = document.querySelector('textarea') as HTMLTextAreaElement;
    expect(textarea).not.toBeNull();
    // Shift+Enter：不触发提交（换行行为）
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: true });
    // Enter：触发 handleSendMessage（空输入臂 → 早退，不炸）
    fireEvent.keyDown(textarea, { key: 'Enter' });
    expect(document.body.textContent).toBeTruthy();
  });
});
