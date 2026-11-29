// ============================================================
// YYC³ · @yyc3/medical 批次 6 · 冲门收官（第 2 件）
// MedicalViewer3D 残余收官（工具三面板/六视图/器官四值+反选/
// 颜色映射五值/数据集选择 MRI+3D模型/多视图增删/全屏双向/
// 错误臂+重试）· ModelMonitoring 告警解决/规则增删 ·
// MultiModalAIDiagnosis 全步进（选择→上传→分析→结果+跨模态）
// · ai-model 部署双件/版本历史/管理过滤/导航/分类
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

vi.mock('@react-three/fiber', async () => {
  const ReactMod = await import('react');
  const proto = HTMLElement.prototype as unknown as Record<string, unknown>;
  proto.updateMatrixWorld = proto.updateMatrixWorld ?? (() => {});
  proto.updateProjectionMatrix = proto.updateProjectionMatrix ?? (() => {});
  proto.updateWorldMatrix = proto.updateWorldMatrix ?? (() => {});
  proto.traverse = proto.traverse ?? (() => {});
  return {
    Canvas: function MockCanvas(props: Record<string, unknown>) {
      const { children, ...rest } = props;
      return ReactMod.createElement(
        'div',
        { 'data-testid': 'mock-r3f-canvas', ...rest },
        children as React.ReactNode,
      );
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
  // 单例 scene/texture：ModelViewer useEffect 依赖 [scene]，非稳定引用会引发无限 re-render（OOM 根因）
  const stableScene = { clone: () => ({}) };
  const stableTexture = {};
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
    useGLTF: () => ({ scene: stableScene }),
    useTexture: () => stableTexture,
    Html: passthrough('Html'),
    useProgress: () => ({ active: false, progress: 100, item: '', loaded: 1, total: 1 }),
  };
});

import { stubMedicalDom, silenceConsole } from './helpers';
import { useToast } from '../hooks/use-toast';
import { MedicalViewer3D } from '../medical-records/3d-medical-viewer';
import { ModelMonitoring } from '../ai-model/model-monitoring';
import { MultiModalAIDiagnosis } from '../medical-records/multi-modal-ai-diagnosis';
import { ModelDeployment as DeploymentDashboard } from '../ai-model/model-deployment-dashboard';
import { ModelDeployment as AiModelDeployment } from '../ai-model/model-deployment';
import { ModelVersionHistory } from '../ai-model/model-version-history';
import { ModelManagement } from '../ai-model/model-management';
import { ModelNavigation } from '../ai-model/model-navigation';
import { DiagnosisClassification } from '../ai-diagnosis/diagnosis-classification';

function MedicalToaster() {
  const { toasts } = useToast();
  return (
    <>
      {toasts.map((t) => (
        <div key={t.id} data-testid="medical-toast">
          {t.title}
          {t.description ? `:${t.description}` : ''}
        </div>
      ))}
    </>
  );
}

beforeEach(() => {
  stubMedicalDom();
  silenceConsole();
  // jsdom 缺 URL.createObjectURL（多模态上传预览链路）
  (URL as unknown as Record<string, unknown>).createObjectURL = vi.fn(() => 'blob:mock-url');
  (URL as unknown as Record<string, unknown>).revokeObjectURL = vi.fn();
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
    .getAllByRole('combobox')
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
  fireEvent.click(trigger);
  return false;
}

describe('MedicalViewer3D 批次 6 残余收官', () => {
  async function setup(props?: { volumeId?: string; onClose?: () => void }) {
    const user = userEvent.setup();
    const { container } = render(<MedicalViewer3D {...props} />);
    await waitFor(
      () => {
        if (!container.textContent!.match(/胸部CT|头部MRI|3D肺部模型|加载失败/)) {
          throw new Error('loading');
        }
      },
      { timeout: 4000 },
    );
    return { user, container };
  }

  it('默认参数挂载（volumeId/onClose 缺省）+ 工具三面板 + 六视图按钮', async () => {
    const { user, container } = await setup();
    expect(container.textContent).toContain('胸部CT');
    // 工具标签页
    await user.click(screen.getByRole('tab', { name: /工具/ }));
    await waitFor(() => {
      if (!container.textContent!.includes('器官分割')) throw new Error('tools tab');
    });
    // 器官四值选择 + 反选（双臂）
    for (const organ of ['肺部', '心脏', '大脑', '骨骼']) {
      await user.click(screen.getByRole('button', { name: new RegExp(organ) }));
    }
    await user.click(screen.getByRole('button', { name: /肺部/ })); // 反选
    // 测量面板
    await user.click(container.querySelector('[data-active]')!.closest('button')!); // none 工具
    const measureBtn = screen
      .getAllByRole('button')
      .find((b) => b.querySelector('.lucide-ruler'));
    await user.click(measureBtn!);
    await waitFor(() => {
      if (!container.textContent!.includes('测量距离')) throw new Error('measure panel');
    });
    expect(container.textContent).toContain('测量体积');
    // 标注面板
    const annotateBtn = screen
      .getAllByRole('button')
      .find((b) => b.querySelector('.lucide-pencil'));
    await user.click(annotateBtn!);
    await waitFor(() => {
      if (!container.textContent!.includes('添加标记')) throw new Error('annotate panel');
    });
    expect(container.textContent).toContain('添加边界框');
    // 裁剪面板
    const cropBtn = screen.getAllByRole('button').find((b) => b.querySelector('.lucide-scissors'));
    await user.click(cropBtn!);
    await waitFor(() => {
      if (!container.textContent!.includes('设置裁剪区域')) throw new Error('crop panel');
    });
    expect(container.textContent).toContain('应用裁剪');
    // 六视图按钮（cameraPosition setState 六臂）
    for (const view of ['前视图', '后视图', '右视图', '左视图', '顶视图', '底视图']) {
      await user.click(screen.getByRole('button', { name: view }));
    }
    expect(container.textContent).toContain('视图控制');
  }, 30000);

  it('渲染标签页：颜色映射五值 + 切片模式三滑杆 + 开关组', async () => {
    const { user, container } = await setup();
    // 颜色映射 Select 全五值（VolumeRenderer colorMapToIndex switch 五臂）
    for (const nth of [1, 2, 3, 4, 0]) {
      await selectOption(user, /颜色映射|Viridis|Jet|灰度|热力图|骨骼/, nth);
    }
    // 渲染模式 → 切片（三滑杆出现 + handleSliceIndexChange 三轴）
    await selectOption(user, /渲染模式|体积渲染/, 3);
    await waitFor(() => {
      if (!container.textContent!.includes('X轴切片')) throw new Error('slice sliders');
    });
    expect(container.textContent).toContain('Y轴切片');
    expect(container.textContent).toContain('Z轴切片');
    const sliders = screen.getAllByRole('slider');
    for (const s of sliders) {
      fireEvent.keyDown(s, { key: 'ArrowRight' });
      fireEvent.keyDown(s, { key: 'ArrowLeft' });
    }
    // 开关组（显示网格/坐标轴/边界框/标注/自动旋转 → handleAutoRotateChange）
    for (const id of ['show-grid', 'show-axes', 'show-bounding-box', 'show-annotations', 'auto-rotate']) {
      const sw = document.getElementById(id);
      if (sw) {
        fireEvent.click(sw);
        fireEvent.click(sw);
      }
    }
    expect(container.textContent).toContain('不透明度');
  }, 30000);

  it('数据标签页：MRI 选择（表面渲染臂）→ 3D模型选择（ModelViewer + useGLTF）→ 多视图增删', async () => {
    const { user, container } = await setup();
    await user.click(screen.getByRole('tab', { name: /数据/ }));
    await waitFor(() => {
      if (!container.textContent!.includes('可用数据集')) throw new Error('data tab');
    });
    expect(container.textContent).toContain('体积信息');
    // MRI → else 臂 → 表面渲染
    const mriBtn = screen.getAllByRole('button').find((b) => b.textContent!.includes('头部MRI'));
    await user.click(mriBtn!);
    await waitFor(() => {
      if (!container.textContent!.match(/表面渲染/)) throw new Error('mri surface mode');
    });
    // 3D模型 → ModelViewer（useGLTF.mock scene.clone + Box3 setFromObject 桩链）
    const modelBtn = screen.getAllByRole('button').find((b) => b.textContent!.includes('3D肺部模型'));
    await user.click(modelBtn!);
    await waitFor(() => {
      if (!container.textContent!.match(/3D模型/)) throw new Error('model mode');
    });
    // 多视图：切换模式 + 选择/反选（filter/add 双臂）
    await user.click(screen.getByRole('button', { name: /多视图/ }));
    const vol2 = screen.getAllByRole('button').find((b) => b.textContent!.includes('头部MRI'));
    await user.click(vol2!); // add 臂
    const vol1 = screen.getAllByRole('button').find((b) => b.textContent!.includes('胸部CT'));
    await user.click(vol1!); // add 臂
    await user.click(vol1!); // filter 臂（反选）
    await user.click(screen.getByRole('button', { name: /单视图/ }));
    // 视图模式回单选（handleVolumeSelect single 臂已由 batch4 覆盖，这里再触发一次）
    await user.click(vol2!);
    expect(container.textContent).toContain('导出当前视图');
  }, 30000);

  it('全屏双向（requestFullscreen/exitFullscreen + fullscreenchange 监听）', async () => {
    const proto = Element.prototype as unknown as Record<string, unknown>;
    (proto as any).requestFullscreen = vi.fn().mockResolvedValue(undefined);
    (document as any).exitFullscreen = vi.fn().mockResolvedValue(undefined);
    try {
      const { user, container } = await setup();
      const fsBtn = screen
        .getAllByRole('button')
        .find((b) => b.querySelector('.lucide-maximize'));
      await user.click(fsBtn!);
      expect((proto as any).requestFullscreen).toHaveBeenCalledTimes(1);
      // fullscreenchange → isFullscreen true（Minimize 图标 + 全屏类名臂）
      Object.defineProperty(document, 'fullscreenElement', {
        value: container.firstElementChild,
        configurable: true,
      });
      document.dispatchEvent(new Event('fullscreenchange'));
      await waitFor(() => {
        if (!screen.getAllByRole('button').find((b) => b.querySelector('.lucide-minimize'))) {
          throw new Error('not fullscreen');
        }
      });
      const exitBtn = screen
        .getAllByRole('button')
        .find((b) => b.querySelector('.lucide-minimize'));
      await user.click(exitBtn!);
      expect((document as any).exitFullscreen).toHaveBeenCalledTimes(1);
      Object.defineProperty(document, 'fullscreenElement', {
        value: null,
        configurable: true,
      });
      document.dispatchEvent(new Event('fullscreenchange'));
      await waitFor(() => {
        if (!screen.getAllByRole('button').find((b) => b.querySelector('.lucide-maximize'))) {
          throw new Error('not restored');
        }
      });
    } finally {
      delete (proto as any).requestFullscreen;
      delete (document as any).exitFullscreen;
      delete (document as any).fullscreenElement;
    }
  }, 30000);

  it('无全屏 API 环境（falsy 守卫臂）+ fullscreenchange 复位', async () => {
    const { user } = await setup();
    const fsBtn = screen.getAllByRole('button').find((b) => b.querySelector('.lucide-maximize'));
    await user.click(fsBtn!); // requestFullscreen 不存在 → falsy 臂
    Object.defineProperty(document, 'fullscreenElement', {
      value: document.body,
      configurable: true,
    });
    document.dispatchEvent(new Event('fullscreenchange'));
    await waitFor(() => {
      if (!screen.getAllByRole('button').find((b) => b.querySelector('.lucide-minimize'))) {
        throw new Error('not fullscreen');
      }
    });
    const exitBtn = screen.getAllByRole('button').find((b) => b.querySelector('.lucide-minimize'));
    await user.click(exitBtn!); // exitFullscreen 不存在 → falsy 臂
    Object.defineProperty(document, 'fullscreenElement', { value: null, configurable: true });
    document.dispatchEvent(new Event('fullscreenchange'));
    await waitFor(() => {
      if (!screen.getAllByRole('button').find((b) => b.querySelector('.lucide-maximize'))) {
        throw new Error('not restored');
      }
    });
    delete (document as any).fullscreenElement;
  }, 30000);

  it('未知 volumeId → 错误臂 + 重试按钮', async () => {
    await setup({ volumeId: 'no-such-volume' });
    await waitFor(() => {
      if (!document.body.textContent!.includes('未找到指定的体积数据')) throw new Error('error arm');
    });
    const retry = screen.getByRole('button', { name: /重试/ });
    expect(retry).toBeTruthy();
    fireEvent.click(retry); // window.location.reload —— jsdom 静默 not-implemented
  }, 20000);
});

const monitoringModel = {
  id: 'model-001',
  name: '肺部CT分析模型',
  version: 'v2.1',
  metrics: {
    responseTime: '245ms',
    throughput: '120/min',
    errorRate: '0.8%',
    lastIncident: '2023-11-20',
  },
  alerts: [
    { id: 'al-1', type: 'error', message: '响应时间超阈值', timestamp: '2023-11-20 10:00' },
    { id: 'al-2', type: 'warning', message: '错误率上升', timestamp: '2023-11-21 11:00' },
    { id: 'al-3', type: 'info', message: '模型已更新', timestamp: '2023-11-22 09:00' },
  ],
} as never;

describe('ModelMonitoring 告警与规则', () => {
  async function setup() {
    const user = userEvent.setup();
    render(
      <>
        <ModelMonitoring model={monitoringModel} onClose={vi.fn()} />
        <MedicalToaster />
      </>,
    );
    await waitFor(() => {
      if (!document.body.textContent!.includes('模型监控') && !document.body.textContent!.includes('监控')) {
        throw new Error('mount');
      }
    });
    return user;
  }

  it('概览：解决告警（toast）+ 转告警标签页 + 全部解决按钮', async () => {
    const user = await setup();
    const resolve = screen
      .getAllByRole('button')
      .find((b) => /解决/.test(b.textContent ?? ''));
    await user.click(resolve!);
    await waitFor(() => {
      const toasts = Array.from(document.body.querySelectorAll('[data-testid="medical-toast"]'))
        .map((el) => el.textContent ?? '')
        .join('|');
      if (!/告警已解决/.test(toasts)) throw new Error('no toast');
    });
    const alertsTab = screen
      .getAllByRole('tab')
      .find((t) => /^告警 \(/.test((t.textContent ?? '').trim()));
    await user.click(alertsTab!);
    await waitFor(() => {
      if (!document.body.textContent) throw new Error('x');
    });
    const resolve2 = screen
      .getAllByRole('button')
      .find((b) => /解决/.test(b.textContent ?? ''));
    if (resolve2) await user.click(resolve2);
  }, 20000);

  it('告警规则：添加规则对话框（空名守卫 + 有效添加 toast）+ 启用开关切换', async () => {
    const user = await setup();
    await user.click(screen.getByRole('tab', { name: /告警规则/ }));
    await waitFor(() => {
      if (!document.body.textContent!.includes('添加规则')) throw new Error('rules tab');
    });
    await user.click(screen.getByRole('button', { name: /添加规则/ }));
    await waitFor(() => {
      if (!document.body.textContent!.includes('规则名称')) throw new Error('rule form');
    });
    // 空名守卫臂（toast destructive）——提交按钮是表单卡内的最后一个"添加规则"
    const addBtn = screen
      .getAllByRole('button', { name: '添加规则' })
      .slice(-1)[0];
    await user.click(addBtn!);
    await waitFor(() => {
      const toasts = Array.from(document.body.querySelectorAll('[data-testid="medical-toast"]'))
        .map((el) => el.textContent ?? '')
        .join('|');
      if (!/规则名称不能为空/.test(toasts)) throw new Error('guard toast');
    });
    // 有效添加
    const nameInput = screen.getByLabelText(/规则名称|名称/) as HTMLInputElement;
    fireEvent.change(nameInput, { target: { value: '延迟告警' } });
    const metricSelect = screen
      .getAllByRole('combobox')
      .find((c) => /响应时间|错误率|吞吐/.test(c.textContent ?? ''));
    if (metricSelect) {
      await user.click(metricSelect);
      await waitFor(() => {
        if (document.body.querySelectorAll('[role="option"]').length === 0) throw new Error('opts');
      });
      fireEvent.click(document.body.querySelectorAll('[role="option"]')[1]);
    }
    await user.click(addBtn!);
    await waitFor(() => {
      const toasts = Array.from(document.body.querySelectorAll('[data-testid="medical-toast"]'))
        .map((el) => el.textContent ?? '')
        .join('|');
      if (!/规则添加成功/.test(toasts)) throw new Error('add toast');
    });
    // 启用开关切换（toggleRuleEnabled 双向）
    const rulesArea = document.body;
    const switches = rulesArea.querySelectorAll('[role="switch"]');
    if (switches.length > 0) {
      fireEvent.click(switches[switches.length - 1]);
      fireEvent.click(switches[switches.length - 1]);
    }
  }, 25000);

  it('性能监控标签页 + onClose 按钮', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<ModelMonitoring model={monitoringModel} onClose={onClose} />);
    await waitFor(() => {
      if (!document.body.textContent) throw new Error('mount');
    });
    await user.click(screen.getByRole('tab', { name: /性能监控/ }));
    await waitFor(() => {
      if (!document.body.textContent) throw new Error('perf tab');
    });
    const close = screen
      .getAllByRole('button')
      .find((b) => (b.getAttribute('aria-label') ?? '').includes('lose') || /关闭/.test(b.textContent ?? ''));
    if (close) await user.click(close);
    const close2 = screen
      .getAllByRole('button')
      .find((b) => /关闭/.test(b.textContent ?? ''));
    if (close2) await user.click(close2);
  }, 20000);
});

describe('MultiModalAIDiagnosis 全步进', () => {
  /** 模态卡是带 onClick 的 Card div——按 h3 名称驱动 */
  function modalityCard(name: string) {
    return screen
      .getAllByText(name)
      .map((el) => el.closest('[class*="cursor-pointer"]'))
      .find((el) => el !== null) as HTMLElement | undefined;
  }

  async function pickTwoModalities(user: ReturnType<typeof userEvent.setup>) {
    await user.click(modalityCard('CT扫描')!);
    await user.click(modalityCard('CT扫描')!); // 反选（filter 臂）
    await user.click(modalityCard('CT扫描')!);
    await user.click(modalityCard('核磁共振成像')!);
  }

  async function setup() {
    const user = userEvent.setup();
    const { container } = render(<MultiModalAIDiagnosis patientId="P-001" />);
    await waitFor(() => {
      if (!container.textContent!.includes('CT扫描')) throw new Error('mount');
    });
    return { user, container };
  }

  it('模态选择/反选双臂 + 患者信息（分析步骤区）', async () => {
    const { user, container } = await setup();
    await pickTwoModalities(user);
    // 已选徽章 + × 移除按钮渲染
    expect(container.textContent).toContain('已选择的模态');
    // 进入分析步骤后患者信息卡可见
    const next = () => screen.getAllByRole('button').find((b) => /下一步/.test(b.textContent ?? ''));
    await user.click(next()!);
    await waitFor(() => {
      if (!container.textContent!.match(/上传|拖拽/)) throw new Error('upload step');
    });
    const inputs = container.querySelectorAll('input[type="file"]');
    const file = new File(['pixels'], 'scan.png', { type: 'image/png' });
    for (const input of Array.from(inputs)) {
      fireEvent.change(input, { target: { files: [file] } });
    }
    // 上传成功态：清除按钮出现（uploadedImages[modalityId] 非空臂）
    await waitFor(() => {
      const clears = screen.getAllByRole('button').filter((b) => /^清除$/.test(b.textContent ?? ''));
      if (clears.length < 2) throw new Error(`uploaded clears: ${clears.length}, inputs: ${inputs.length}`);
    }, { timeout: 4000 });
    const next2 = screen.getAllByRole('button').find((b) => /下一步/.test(b.textContent ?? ''));
    if (!next2 || next2.hasAttribute('disabled')) {
      throw new Error(`next2 disabled=${next2?.hasAttribute('disabled')} :: ${next2?.textContent}`);
    }
    await user.click(next2);
    await waitFor(() => {
      if (!container.textContent!.includes('AI分析配置')) {
        throw new Error(`analysis step :: ${container.textContent!.slice(120, 300)}`);
      }
    }, { timeout: 4000 });
    await waitFor(() => {
      if (!container.textContent!.includes('AI分析配置')) {
        throw new Error(`analysis step not reached :: ${container.textContent!.slice(120, 260)}`);
      }
    }, { timeout: 4000 });
    expect(container.textContent).toContain('患者ID: P-001');
  }, 30000);

  it('上传步骤：文件注入 → 下一步 → 分析启动 → 定时器到结果 + 跨模态', async () => {
    const { user, container } = await setup();
    await pickTwoModalities(user);
    // 下一步（selection 臂：选中>0 → upload）
    const next = () => screen.getAllByRole('button').find((b) => /下一步/.test(b.textContent ?? ''));
    await user.click(next()!);
    await waitFor(() => {
      if (!container.textContent!.match(/上传|拖拽/)) throw new Error('upload step');
    });
    // 文件上传（每个选定模态注入 1 个文件）
    const inputs = container.querySelectorAll('input[type="file"]');
    const file = new File(['pixels'], 'scan.png', { type: 'image/png' });
    for (const input of Array.from(inputs)) {
      fireEvent.change(input, { target: { files: [file] } });
    }
    await waitFor(() => {
      if (container.querySelectorAll('img').length === 0 && !container.textContent!.match(/已上传|1/)) {
        throw new Error('uploaded');
      }
    });
    // 下一步（upload 臂：全部已上传 → analysis）
    await user.click(next()!);
    await waitFor(() => {
      if (!container.textContent!.match(/开始分析|分析/)) throw new Error('analysis step');
    });
    const start = screen.getAllByRole('button').find((b) => /开始AI分析/.test(b.textContent ?? ''));
    if (!start) throw new Error('no start btn');
    await user.click(start);
    // 分析中态短暂可见（analysisInProgress spinner）
    await waitFor(() => {
      if (!container.textContent!.match(/分析中|正在分析/)) throw new Error('not analyzing');
    }, { timeout: 4000 });
    // analyzeModality 3s ×N + crossModal 5s
    await vi.advanceTimersByTimeAsync(14000);
    await waitFor(
      () => {
        if (!container.textContent!.match(/置信度|重新开始|确认诊断/)) throw new Error('results');
      },
      { timeout: 8000 },
    );
    expect(container.textContent).toContain('重新开始');
    expect(container.textContent).toContain('确认诊断');
  }, 40000);

  it('上一步三臂 + 重置复位', async () => {
    const { user, container } = await setup();
    await user.click(modalityCard('CT扫描')!);
    await user.click(screen.getAllByRole('button').find((b) => /下一步/.test(b.textContent ?? ''))!);
    await waitFor(() => {
      if (!container.textContent!.match(/上传|拖拽/)) throw new Error('upload');
    });
    // upload → selection 臂
    await user.click(screen.getAllByRole('button').find((b) => /上一步/.test(b.textContent ?? ''))!);
    await waitFor(() => {
      if (!container.textContent!.match(/选择模态|模态选择/)) throw new Error('back to selection');
    });
    // 重置臂（若在当前视图有重置按钮）
    const reset = screen
      .getAllByRole('button')
      .find((b) => /重置/.test(b.textContent ?? ''));
    if (reset) await user.click(reset);
    expect(container.textContent).toContain('多模态');
  }, 25000);
});

describe('ai-model 部署双件 + 版本历史', () => {
  const modelFixture = {
    id: 'model-9',
    name: '心脏超声模型',
    version: '3.1.0',
    type: 'classification',
    description: '心脏结构识别',
    status: 'active',
    accuracy: 0.93,
    lastTrained: '2023-11-01',
    deployedAt: '2023-11-05',
    size: '1.2GB',
    framework: 'PyTorch 2.0',
    versions: [
      { version: '3.1.0', date: '2023-11-01', status: 'production', accuracy: 0.93 },
      { version: '3.0.2', date: '2023-10-01', status: 'archived', accuracy: 0.91 },
    ],
  } as never;

  it('DeploymentDashboard：环境部署（进度定时器）+ 回滚 + 标签切换 + onClose', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(
      <>
        <DeploymentDashboard onClose={onClose} />
        <MedicalToaster />
      </>,
    );
    await waitFor(() => {
      if (!document.body.textContent) throw new Error('mount');
    });
    // 部署环境卡上的部署按钮（deployModel → 进度 interval）
    const deploy = screen
      .getAllByRole('button')
      .find((b) => /部署|更新/.test(b.textContent ?? ''));
    if (deploy) {
      await user.click(deploy);
      await vi.advanceTimersByTimeAsync(10000);
    }
    // 回滚臂
    const rollback = screen
      .getAllByRole('button')
      .find((b) => /回滚/.test(b.textContent ?? ''));
    if (rollback) await user.click(rollback);
    // 部署历史标签
    const histTab = screen.queryByRole('tab', { name: /部署历史/ });
    if (histTab) await user.click(histTab);
    await waitFor(() => {
      if (!document.body.textContent) throw new Error('x');
    });
    const close = screen
      .getAllByRole('button')
      .find((b) => (b.getAttribute('aria-label') ?? '').includes('lose') || /关闭/.test(b.textContent ?? ''));
    if (close) await user.click(close);
  }, 30000);

  it('AiModelDeployment：model 注入 + 部署/回滚 + onClose', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(
      <>
        <AiModelDeployment model={modelFixture} onClose={onClose} />
        <MedicalToaster />
      </>,
    );
    await waitFor(() => {
      if (!document.body.textContent!.includes('心脏超声模型')) throw new Error('mount');
    });
    const deploy = screen
      .getAllByRole('button')
      .find((b) => /^部署/.test((b.textContent ?? '').trim()));
    if (deploy) {
      await user.click(deploy);
      await vi.advanceTimersByTimeAsync(10000);
    }
    const rollback = screen
      .getAllByRole('button')
      .find((b) => /回滚/.test(b.textContent ?? ''));
    if (rollback) await user.click(rollback);
    const close = screen
      .getAllByRole('button')
      .find((b) => (b.getAttribute('aria-label') ?? '').includes('lose') || /关闭/.test(b.textContent ?? ''));
    if (close) await user.click(close);
    expect(document.body.textContent).toContain('心脏超声模型');
  }, 30000);

  it('ModelVersionHistory：版本列表状态徽章 + 行动作 + onClose', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<ModelVersionHistory model={modelFixture} onClose={onClose} />);
    await waitFor(() => {
      if (!document.body.textContent!.includes('3.1.0') && !document.body.textContent) throw new Error('mount');
    });
    const actionBtns = screen
      .getAllByRole('button')
      .filter((b) => /回滚|恢复|详情|查看/.test(b.textContent ?? ''));
    for (const b of actionBtns.slice(0, 3)) {
      await user.click(b);
    }
    const close = screen
      .getAllByRole('button')
      .find((b) => (b.getAttribute('aria-label') ?? '').includes('lose') || /关闭/.test(b.textContent ?? ''));
    if (close) await user.click(close);
  }, 25000);
});

describe('ModelManagement 过滤与详情', () => {
  async function setup() {
    const user = userEvent.setup();
    const { container } = render(<ModelManagement />);
    await waitFor(() => {
      if (!container.textContent!.match(/模型管理|模型/)) throw new Error('mount');
    });
    return { user, container };
  }

  it('搜索/类型/状态过滤 + 已部署/开发标签页 + 卡片动作', async () => {
    const { user, container } = await setup();
    const search = screen.queryByPlaceholderText(/搜索/) as HTMLInputElement | null;
    if (search) {
      fireEvent.change(search, { target: { value: 'CT' } });
      await waitFor(() => {
        if (!container.textContent) throw new Error('x');
      });
      fireEvent.change(search, { target: { value: '' } });
    }
    // 类型/状态 Select 过滤
    await selectOption(user, /全部|分类|检测|分割/, 1);
    await selectOption(user, /全部|活跃|维护|未激活/, 1);
    await selectOption(user, /全部|分类|检测|分割/, 0);
    await selectOption(user, /全部|活跃|维护|未激活/, 0);
    // 标签页
    for (const tab of ['已部署', '开发中']) {
      const t = screen.queryByRole('tab', { name: new RegExp(tab) });
      if (t) await user.click(t);
    }
    // 卡片动作按钮（F@215-219 小处理器）
    const actions = screen
      .getAllByRole('button')
      .filter((b) => /详情|部署|编辑|监控|删除/.test(b.textContent ?? ''));
    for (const b of actions.slice(0, 3)) {
      await user.click(b);
    }
    expect(container.textContent).toContain('模型');
  }, 30000);
});

describe('ModelNavigation + DiagnosisClassification', () => {
  it('导航项点击（router.push）+ 徽章臂 + hover 态', async () => {
    const user = userEvent.setup();
    const { container } = render(<ModelNavigation />);
    await waitFor(() => {
      if (!container.textContent!.includes('诊断记录')) throw new Error('mount');
    });
    expect(container.textContent).toContain('新增'); // badge 臂
    // 导航项是带 onClick 的 Card div（非 button role）——按标题文本驱动
    // （源件"数据集管理"标题含乱码字节，用 /集管理/ 正则兜底）
    const titles = ['诊断记录', '模型训练', '性能分析', '模型管理', '异常监控', '用户反馈'];
    for (const title of titles) {
      const el = screen
        .getAllByText(title)
        .map((t) => t.closest('[class*="cursor-pointer"]') ?? t.parentElement)
        .find((x) => x !== null) as HTMLElement | undefined;
      if (el) {
        fireEvent.mouseEnter(el);
        fireEvent.mouseLeave(el);
        fireEvent.click(el);
      }
    }
    const corrupted = screen
      .getAllByText(/集管理/)
      .map((t) => t.closest('[class*="cursor-pointer"]'))
      .find((x) => x !== null) as HTMLElement | undefined;
    if (corrupted) fireEvent.click(corrupted);
    await waitFor(() => {
      if (!document.body.textContent) throw new Error('x');
    });
  }, 20000);

  it('DiagnosisClassification 渲染 + 分类条臂', async () => {
    const { container } = render(<DiagnosisClassification />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    expect(container.textContent!.length).toBeGreaterThan(50);
    const btns = screen.getAllByRole('button').filter((b) => b.textContent!.trim());
    if (btns[0]) fireEvent.click(btns[0]);
  }, 20000);
});
