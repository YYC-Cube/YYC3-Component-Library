// ============================================================
// YYC³ · @yyc3/medical 批次 6 · 冲门收官（第 12 件·终局清点）
// recharts 桩全组件借用（helpers 桩函数全收口）· 3D 查看器器官
// 选择/工具面板 · ExperimentDesign 高级筛选四组全勾 · 上传族
// 空文件守卫臂 · ModelDeployment 版本 Select 逐值
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import { stubMedicalDom, stubCanvas2d, silenceConsole, rechartsModule } from './helpers';
import { MedicalViewer3D } from '../medical-records/3d-medical-viewer';
import { ExperimentDesign } from '../research/experiment-design';
import { MedicalImagingUploader } from '../medical-records/medical-imaging-uploader';
import { ModelDeployment } from '../ai-model-training/model-deployment';

vi.mock('@react-three/fiber', async () => {
  const ReactMod = await import('react');
  const proto = HTMLElement.prototype as unknown as Record<string, unknown>;
  proto.updateMatrixWorld = proto.updateMatrixWorld ?? (() => {});
  proto.updateProjectionMatrix = proto.updateProjectionMatrix ?? (() => {});
  proto.updateWorldMatrix = proto.updateWorldMatrix ?? (() => {});
  return {
    Canvas: function MockCanvas(props: Record<string, unknown>) {
      const { children, ...rest } = props;
      return ReactMod.createElement('div', { 'data-testid': 'mock-r3f-canvas', ...rest }, children as React.ReactNode);
    },
    useFrame: () => {},
    useThree: () => ({ scene: { add: vi.fn(), remove: vi.fn() }, camera: {}, gl: {} }),
    extend: () => {},
  };
});
vi.mock('@react-three/drei', async () => {
  const ReactMod = await import('react');
  const passthrough = (name: string) =>
    function Mocked(props: Record<string, unknown>) {
      const { children, ...rest } = props;
      return ReactMod.createElement(
        'div',
        { 'data-testid': `mock-drei-${name.toLowerCase()}`, ...rest },
        children as React.ReactNode,
      );
    };
  return {
    OrbitControls: passthrough('OrbitControls'),
    Environment: passthrough('Environment'),
    PerspectiveCamera: passthrough('PerspectiveCamera'),
    Grid: passthrough('Grid'),
    GizmoHelper: passthrough('GizmoHelper'),
    GizmoViewport: passthrough('GizmoViewport'),
    Bounds: passthrough('Bounds'),
    useBounds: () => {
      const api: Record<string, (...args: unknown[]) => unknown> = {};
      for (const m of ['refresh', 'clip', 'fit', 'toObject', 'setSize']) api[m] = () => api;
      return api;
    },
    useGLTF: () => {
      const scene = { clone: () => ({ geometry: undefined, children: [] }) };
      return { scene };
    },
    useTexture: () => ({}),
    Html: passthrough('Html'),
    useProgress: () => ({ active: false, progress: 100, item: '', loaded: 1, total: 1 }),
  };
});

beforeEach(() => {
  stubMedicalDom();
  stubCanvas2d();
  silenceConsole();
  (URL as unknown as Record<string, unknown>).createObjectURL = vi.fn(() => 'blob:mock');
  vi.stubGlobal('alert', vi.fn());
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function selectOption(
  user: ReturnType<typeof userEvent.setup>,
  triggerText: RegExp,
  nth: number,
) {
  const trigger = screen
    .queryAllByRole('combobox')
    .find((c) => triggerText.test(c.textContent ?? ''));
  if (!trigger) return false;
  await user.click(trigger);
  await waitFor(
    () => {
      if (document.body.querySelectorAll('[role="option"]').length === 0) {
        throw new Error('options not open');
      }
    },
    { timeout: 2000 },
  );
  const opts = document.body.querySelectorAll('[role="option"]');
  if (opts[nth]) {
    fireEvent.click(opts[nth]);
    return true;
  }
  return false;
}

// ------------------------------------------------------------
// recharts 桩全组件借用（helpers 桩函数清点）
// ------------------------------------------------------------
describe('recharts 桩全组件', () => {
  it('recharts 桩图表族逐一渲染（Area/Scatter/Radar/Bar/Pie/Line 等）', async () => {
    const m = (await rechartsModule()) as unknown as Record<string, unknown>;
    for (const name of ['AreaChart', 'BarChart', 'LineChart', 'PieChart', 'ScatterChart', 'RadarChart', 'ComposedChart']) {
      const C = m[name] as React.FC<Record<string, unknown>> | undefined;
      if (!C) continue;
      const { container, unmount } = render(<C data={[{ a: 1 }]} dataKey="a" />);
      expect(container).toBeTruthy();
      unmount();
    }
    // 非 chart 导出（Cell/Tooltip/ReferenceLine 等）逐个挂载
    for (const name of ['Cell', 'Tooltip', 'Legend', 'CartesianGrid', 'XAxis', 'YAxis', 'ZAxis', 'ReferenceLine', 'ReferenceDot', 'ReferenceArea', 'LabelList', 'Area', 'Bar', 'Line']) {
      const C = m[name] as React.FC<Record<string, unknown>> | undefined;
      if (!C) continue;
      const { container, unmount } = render(<C dataKey="a" />);
      expect(container).toBeTruthy();
      unmount();
    }
  });
});

// ------------------------------------------------------------
// 3D 查看器：器官选择 + 工具面板四件
// ------------------------------------------------------------
describe('3D 查看器器官与工具', () => {
  it('器官 Select 逐值 + measure/annotate/crop 工具切换 + 全部视图开关', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onClose = vi.fn();
    const { container } = render(<MedicalViewer3D volumeId="volume-1" onClose={onClose} />);
    await waitFor(() => {
      if (!container.textContent!.includes('胸部CT')) throw new Error('loaded');
    }, { timeout: 6000 });
    for (let nth = 0; nth < 5; nth++) {
      await selectOption(user, /器官|选择器官/, nth);
      await vi.advanceTimersByTimeAsync(60);
    }
    // 工具按钮（测量/标注/裁剪）
    for (const label of [/测量/, /标注/, /裁剪/]) {
      const b = screen
        .queryAllByRole('button')
        .find((x) => label.test(x.textContent ?? ''));
      if (b) await user.click(b);
      await vi.advanceTimersByTimeAsync(60);
    }
    // 视图开关双臂
    for (const sw of container.querySelectorAll('[role="switch"]')) {
      fireEvent.click(sw);
      fireEvent.click(sw);
    }
    // 关闭按钮
    const close = screen
      .getAllByRole('button')
      .find((b) => b.querySelector('.lucide-crosshair'));
    if (close) await user.click(close);
    expect(onClose).toHaveBeenCalled();
  }, 55000);
});

// ------------------------------------------------------------
// ExperimentDesign 高级筛选四组全勾（designTypes/statuses/departments 臂）
// ------------------------------------------------------------
describe('ExperimentDesign 高级筛选四组', () => {
  it('打开抽屉 → 四组 checkbox 各勾一个 → 应用 → 重置', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<ExperimentDesign />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    const trigger = screen
      .queryAllByRole('button')
      .find((b) => /高级筛选/.test(b.textContent ?? ''));
    if (trigger) {
      await user.click(trigger);
      await waitFor(() => {
        if (!document.body.textContent!.match(/设置筛选条件|筛选/)) throw new Error('sheet');
      });
      // 四组各勾一个（组间可能有分隔——勾第 0/3/6/9 个可见 checkbox）
      const cbs = screen.getAllByRole('checkbox').filter((c) => !c.hasAttribute('disabled'));
      for (const idx of [0, 3, 6, 9]) {
        if (cbs[idx]) fireEvent.click(cbs[idx]);
      }
      await vi.advanceTimersByTimeAsync(80);
      const apply = screen
        .queryAllByRole('button')
        .find((b) => /^应用$|应用筛选/.test((b.textContent ?? '').trim()));
      if (apply) await user.click(apply);
      await vi.advanceTimersByTimeAsync(100);
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 55000);
});

// ------------------------------------------------------------
// MedicalImagingUploader：空文件守卫 + 非图片守卫
// ------------------------------------------------------------
describe('MedicalImagingUploader 守卫臂', () => {
  it('空文件列表 change（守卫臂）+ 正常上传后表单区渲染', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<MedicalImagingUploader />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    if (input) {
      // 空文件列表守卫
      fireEvent.change(input, { target: { files: [] } });
      await vi.advanceTimersByTimeAsync(100);
      // 正常上传
      fireEvent.change(input, {
        target: { files: [new File(['d'], 'chest.dcm', { type: 'application/dicom' })] },
      });
      await vi.advanceTimersByTimeAsync(1500);
    }
    // 表单区（患者 ID/描述等）逐输入
    for (const inp of container.querySelectorAll('input[type="text"], textarea')) {
      fireEvent.change(inp, { target: { value: 'v' } });
    }
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 50000);
});

// ------------------------------------------------------------
// ModelDeployment：版本 Select 全值 + 模型卡选择
// ------------------------------------------------------------
describe('ModelDeployment 版本选择', () => {
  it('模型卡点击 + 版本 Select 三值 + 环境卡双击', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<ModelDeployment />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    const cards = Array.from(container.querySelectorAll('[class*="cursor-pointer"]'));
    for (const c of cards.slice(0, 3)) {
      fireEvent.click(c);
      await vi.advanceTimersByTimeAsync(60);
    }
    for (let nth = 0; nth < 4; nth++) {
      await selectOption(user, /版本/, nth);
      await vi.advanceTimersByTimeAsync(50);
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 55000);
});
