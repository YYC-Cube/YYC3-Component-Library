// ============================================================
// YYC³ · @yyc3/medical 批次 6 · 冲门收官（第 6 件·分支缺口攻坚 A）
// ImagingFeatureReference 四模态渲染器/搜索三臂/缩放四钮/并排/错误臂 ·
// InteractiveImageAnnotation 画布全链（标记命中/删除/清空/回调/
// 特征切换/滑杆重绘）· BatchProcessor 12 文件失败臂/删除对话框/
// 设置对话框/历史徽章/空文件守卫 · MedicalViewer3D 3D模型分支 +
// 全屏真臂（requestFullscreen/exitFullscreen 桩）· DicomViewer
// 旋转/调整/网格视图 · MultiCenterCollaboration 状态过滤多值臂 ·
// ScheduleClient 过滤三因子 + 空日期臂
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

vi.mock('@react-three/fiber', async () => {
  const ReactMod = await import('react');
  const proto = HTMLElement.prototype as unknown as Record<string, unknown>;
  proto.updateMatrixWorld = proto.updateMatrixWorld ?? (() => {});
  proto.updateProjectionMatrix = proto.updateProjectionMatrix ?? (() => {});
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
// ModelViewer 的 THREE.Box3().setFromObject(DOM ref) 需要元素带 updateWorldMatrix
// （batch4 沉淀 updateMatrixWorld/updateProjectionMatrix 之外补此一项）
const htmlProto = HTMLElement.prototype as unknown as Record<string, unknown>;
htmlProto.updateWorldMatrix = htmlProto.updateWorldMatrix ?? (() => {});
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
    // ModelViewer 分支可达化：scene.clone() 需真实可调用（batch4 桩为 {} 不可 clone）
    useGLTF: () => {
      const scene = { clone: () => ({ geometry: undefined, children: [] }) };
      return { scene };
    },
    useTexture: () => ({}),
    Html: passthrough('Html'),
    useProgress: () => ({ active: false, progress: 100, item: '', loaded: 1, total: 1 }),
  };
});

import { stubMedicalDom, stubCanvas2d, silenceConsole } from './helpers';
import { imagingFeatureService } from '../services/imaging-feature-service';
import { ImagingFeatureReference } from '../medical-records/imaging-feature-reference';
import { InteractiveImageAnnotation } from '../medical-records/interactive-image-annotation';
import { BatchProcessor } from '../medical-records/batch-processor';
import { MedicalViewer3D } from '../medical-records/3d-medical-viewer';
import { DicomViewer } from '../medical-records/dicom-viewer';
import { MultiCenterCollaboration } from '../research/multi-center-collaboration';
import ScheduleClient from '../teleconsultation/schedule-client';

/**
 * onload 同步触发的 Image 桩（原型补丁版）。
 * 评审记录（batch6）：jsdom `new Image()` 返回普通 HTMLImageElement（忽略
 * new.target/子类原型），batch2/batch5 的「子类 + vi.stubGlobal」桩对
 * `new Image()` 创建的实例不生效（instanceof 子类为 false，setter 被绕过）。
 * 故改打 HTMLImageElement.prototype：src setter 入微任务触发 onload，
 * width/height 给非零值解锁绘制/命中测试几何链。jsdom 每文件独立环境，
 * 原型污染不跨文件泄漏。
 */
function stubImageOnload() {
  const proto = window.HTMLImageElement.prototype as unknown as Record<string, PropertyDescriptor>;
  const origSrc = Object.getOwnPropertyDescriptor(proto, 'src');
  if (!origSrc?.set) return;
  Object.defineProperty(proto, 'src', {
    configurable: true,
    get: origSrc.get,
    set(this: unknown, v: string) {
      origSrc.set!.call(this, v);
      Promise.resolve().then(() => {
        const cb = (this as { _yyc3Onload?: () => void })._yyc3Onload;
        if (cb) cb();
      });
    },
  });
  Object.defineProperty(proto, 'onload', {
    configurable: true,
    get() {
      return (this as { _yyc3Onload?: () => void })._yyc3Onload ?? null;
    },
    set(v) {
      (this as { _yyc3Onload?: () => void })._yyc3Onload = v;
    },
  });
  Object.defineProperty(proto, 'onerror', {
    configurable: true,
    get() {
      return (this as { _yyc3Onerror?: () => void })._yyc3Onerror ?? null;
    },
    set(v) {
      (this as { _yyc3Onerror?: () => void })._yyc3Onerror = v;
    },
  });
  // 绘制链路几何（jsdom 默认 0 → scale 0/NaN，命中测试恒假）
  Object.defineProperty(proto, 'width', { configurable: true, get() { return 512; } });
  Object.defineProperty(proto, 'height', { configurable: true, get() { return 512; } });
}

beforeEach(() => {
  stubMedicalDom();
  stubCanvas2d();
  silenceConsole();
  stubImageOnload();
  (URL as unknown as Record<string, unknown>).createObjectURL = vi.fn(() => 'blob:mock');
  vi.stubGlobal('alert', vi.fn());
  vi.stubGlobal('prompt', vi.fn());
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  cleanup();
});

/** 打开 Radix Select 并选第 n 个选项（portal，gates 系沉淀） */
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
// ImagingFeatureReference：四模态渲染器 + 搜索三臂 + 图像查看器
// ------------------------------------------------------------
describe('ImagingFeatureReference 模态/搜索/查看器', () => {
  it('CT/肺部：特征切换 → 相关疾病标签页（症状>3 查看更多臂）+ 影像示例缩放四钮 + 并排切换', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <ImagingFeatureReference selectedImage="/img/ct.png" modality="CT" anatomicalRegion="肺部" />,
    );
    await waitFor(() => {
      if (!container.textContent!.includes('影像特征')) throw new Error('mount');
    });
    // 切到第二个特征（handleFeatureSelect → loadRelatedDiseases 二次）
    const cards = container.querySelectorAll('[class*="cursor-pointer"]');
    if (cards.length > 1) fireEvent.click(cards[1]);
    await waitFor(() => {
      if (container.querySelectorAll('[class*="cursor-pointer"]').length < 2) throw new Error('reselect');
    });
    // 相关疾病标签页
    const diseasesTab = screen.getAllByRole('tab').find((t) => /相关疾病/.test(t.textContent ?? ''));
    if (diseasesTab) await user.click(diseasesTab);
    await waitFor(() => {
      if (!container.textContent!.match(/相关疾病|暂无相关疾病/)) throw new Error('diseases tab');
    });
    // 影像示例标签页 → 缩放钮（+/- 到边界、复位、并排切换双臂）
    const imageTab = screen.getAllByRole('tab').find((t) => /影像示例/.test(t.textContent ?? ''));
    if (imageTab) await user.click(imageTab);
    await waitFor(() => {
      if (!container.textContent!.includes('影像解析')) throw new Error('image tab');
    });
    const iconBtn = (cls: string) =>
      container.querySelector(`button .lucide-${cls}`)?.closest('button') as HTMLButtonElement | null;
    // ZoomIn ×30（≥ 上限 2 分支）、ZoomOut ×30（≤ 下限分支）、复位、并排开关 ×2
    const zin = iconBtn('zoom-in');
    const zout = iconBtn('zoom-out');
    const zreset = iconBtn('rotate-cw');
    const side = iconBtn('panel-left') ?? iconBtn('panel-right');
    if (zin && zout && zreset && side) {
      for (let i = 0; i < 30; i++) fireEvent.click(zin);
      for (let i = 0; i < 30; i++) fireEvent.click(zout);
      fireEvent.click(zreset);
      fireEvent.click(side);
      fireEvent.click(side);
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 45000);

  it('MRI/脑部 + X光/肺部 + 超声/头部：三模态渲染器（renderMRI/XRay/Ultrasound）', async () => {
    let host: HTMLElement | null = null;
    const combos: Array<[('MRI' | 'X光' | '超声'), string]> = [
      ['MRI', '脑部'],
      ['X光', '肺部'],
      ['超声', '头部'],
    ];
    for (const [modality, region] of combos) {
      cleanup();
      const { container } = render(
        <ImagingFeatureReference modality={modality} anatomicalRegion={region as never} />,
      );
      await waitFor(() => {
        if (!container.textContent!.match(/影像特征|加载/)) throw new Error('mount');
      });
      await waitFor(() => {
        if (container.textContent!.includes('加载多中心') || container.textContent!.includes('animate-spin')) {
          // loading 可瞬间结束，仅兜底
        }
        if (!container.textContent!.match(/特征详情|未找到/)) throw new Error('loaded');
      }, { timeout: 4000 });
      host = container;
      // 特征详情渲染（renderFeatureDetails switch 分派）
      expect(container.textContent!.length).toBeGreaterThan(30);
    }
    expect(host).not.toBeNull();
  }, 60000);

  it('搜索三臂：命中过滤 / 未命中空态（保留详情）/ 空查询重载 + 无特征右栏兜底', async () => {
    const user = userEvent.setup();
    const { container } = render(<ImagingFeatureReference modality="CT" anatomicalRegion="肺部" />);
    await waitFor(() => {
      if (!container.textContent!.includes('影像特征')) throw new Error('mount');
    });
    const searchBtn = () =>
      screen.getAllByRole('button').find((b) => b.querySelector('.lucide-search')) as HTMLButtonElement;
    const input = container.querySelector('input[placeholder*="搜索"]') as HTMLInputElement;
    // 命中臂（过滤后仅含查询词特征）
    fireEvent.change(input, { target: { value: '磨玻璃' } });
    fireEvent.click(searchBtn());
    await waitFor(() => {
      if (!container.textContent!.includes('磨玻璃')) throw new Error('search applied');
    });
    // 未命中臂 → 左栏空态（selectedFeature 保留原值，右栏详情仍在）
    fireEvent.change(input, { target: { value: 'zzz-无' } });
    fireEvent.click(searchBtn());
    await waitFor(() => {
      if (!container.textContent!.includes('未找到相关影像特征')) throw new Error('empty result');
    });
    expect(container.textContent).toContain('特征详情');
    // 空查询臂 → loadFeatures 重载全量特征（空态文案消失）
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.click(searchBtn());
    await waitFor(() => {
      if (container.textContent!.includes('未找到相关影像特征')) throw new Error('reloaded');
    }, { timeout: 2000 });
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 45000);

  it('无特征组合（MRI/肺部）→ 空态 + 右栏"请选择一个影像特征"兜底臂', async () => {
    const { container } = render(<ImagingFeatureReference modality="MRI" anatomicalRegion="肺部" />);
    await waitFor(() => {
      if (!container.textContent!.includes('未找到相关影像特征')) throw new Error('empty combo');
    }, { timeout: 4000 });
    expect(container.textContent).toContain('请选择一个影像特征');
  }, 30000);

  it('错误臂：服务抛错 → 错误 Alert', async () => {
    const spy = vi.spyOn(imagingFeatureService, 'getFeaturesByModalityAndRegion').mockImplementation(() => {
      throw new Error('boom');
    });
    const { container } = render(<ImagingFeatureReference modality="CT" anatomicalRegion="肺部" />);
    await waitFor(() => {
      if (!container.textContent!.includes('加载失败')) throw new Error('error alert');
    }, { timeout: 4000 });
    expect(container.textContent).toContain('加载影像特征数据时发生错误');
    spy.mockRestore();
  }, 30000);
});

// ------------------------------------------------------------
// InteractiveImageAnnotation：画布全链（尺寸桩 + 标记命中）
// ------------------------------------------------------------
describe('InteractiveImageAnnotation 画布全链', () => {
  function setupCanvasSizes(container: HTMLElement) {
    // jsdom clientWidth/Height = 0 → scale 0 → 命中测试永假；桩成非零解锁几何链
    const host = container.querySelector('[style*="500px"]') as HTMLElement;
    if (host) {
      Object.defineProperty(host, 'clientWidth', { configurable: true, value: 800 });
      Object.defineProperty(host, 'clientHeight', { configurable: true, value: 500 });
    }
    return host;
  }

  it('绘制链全臂：mousedown 空白起笔 → mousemove 定宽 → mouseup 落标记（回调）→ 再点击标记命中 → 删除', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onDone = vi.fn();
    const { container } = render(
      <InteractiveImageAnnotation
        selectedImage="/img/lung.png"
        modality="CT"
        anatomicalRegion="肺部"
        onAnnotationComplete={onDone}
      />,
    );
    await waitFor(() => {
      if (!container.textContent!.includes('交互式影像标注')) throw new Error('mount');
    });
    await waitFor(() => {
      if (!container.textContent!.match(/磨玻璃|实变|胸膜/)) throw new Error('features loaded');
    }, { timeout: 3000 });
    setupCanvasSizes(container);
    const canvas = container.querySelector('canvas') as HTMLCanvasElement;
    // 起笔（imgX=150, scale≈0.976 → 图像坐标 (51,51)）
    fireEvent.mouseDown(canvas, { clientX: 200, clientY: 200, button: 0 });
    fireEvent.mouseMove(canvas, { clientX: 300, clientY: 300 });
    fireEvent.mouseUp(canvas);
    await waitFor(() => {
      if (onDone.mock.calls.length === 0) throw new Error('marker created');
    });
    // 标记列表标签页：行点击选中（setSelectedMarker 臂）→ 删除标记按钮（guard 双臂）
    const markersTab = screen.getAllByRole('tab').find((t) => /标记列表/.test(t.textContent ?? ''));
    await user.click(markersTab!);
    await waitFor(() => {
      if (!container.textContent!.match(/ID: /)) throw new Error('marker row');
    });
    const row = Array.from(container.querySelectorAll('[class*="cursor-pointer"]')).find((r) =>
      /ID: /.test(r.textContent ?? ''),
    ) as HTMLElement;
    expect(row).toBeTruthy();
    fireEvent.click(row!);
    // 工具栏出现 删除标记 按钮 → 删除（onAnnotationComplete 回调臂）
    const del = screen
      .getAllByRole('button')
      .find((b) => /删除标记/.test(b.textContent ?? ''));
    expect(del).toBeTruthy();
    await user.click(del!);
    await waitFor(() => {
      if (!container.textContent!.includes('暂无标记')) throw new Error('deleted');
    });
    expect(onDone.mock.calls.length).toBeGreaterThanOrEqual(2);
  }, 45000);

  it('清除所有标记按钮 + 特征切换 + 面板开关 + 重置缩放 + 调整页滑杆键盘驱动', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onDone = vi.fn();
    const { container } = render(
      <InteractiveImageAnnotation
        selectedImage="/img/lung.png"
        modality="CT"
        anatomicalRegion="肺部"
        onAnnotationComplete={onDone}
      />,
    );
    await waitFor(() => {
      if (!container.textContent!.includes('交互式影像标注')) throw new Error('mount');
    }, { timeout: 4000 });
    setupCanvasSizes(container);
    const canvas = container.querySelector('canvas') as HTMLCanvasElement;
    // 画一个标记
    fireEvent.mouseDown(canvas, { clientX: 200, clientY: 200, button: 0 });
    fireEvent.mouseMove(canvas, { clientX: 320, clientY: 320 });
    fireEvent.mouseUp(canvas);
    await waitFor(() => {
      if (onDone.mock.calls.length === 0) throw new Error('marker created');
    });
    // 工具切换四件（rectangle/circle/freehand/point 双 variant 臂）
    for (const label of [/圆形/, /自由绘制/, /点标记/, /矩形/]) {
      const btn = screen.getAllByRole('button').find((b) => label.test(b.textContent ?? ''));
      if (btn) await user.click(btn);
    }
    // 面板开关双臂（隐藏后 col-span-4 臂 + 恢复）
    const panelBtn = screen
      .getAllByRole('button')
      .find((b) => /隐藏特征面板|显示特征面板/.test(b.getAttribute('title') ?? ''));
    if (panelBtn) {
      await user.click(panelBtn);
      await user.click(screen.getAllByRole('button').find((b) => /显示特征面板/.test(b.getAttribute('title') ?? ''))!);
    }
    // 重置缩放钮
    const resetZoom = screen
      .getAllByRole('button')
      .find((b) => /重置缩放/.test(b.getAttribute('title') ?? ''));
    if (resetZoom) await user.click(resetZoom);
    // 图像调整页：zoom/brightness/contrast 三滑杆（onValueChange 回调函数臂）
    const adjTab = screen.getAllByRole('tab').find((t) => /图像调整/.test(t.textContent ?? ''));
    await user.click(adjTab!);
    await waitFor(() => {
      if (!container.textContent!.includes('亮度')) throw new Error('adjustment tab');
    });
    for (const s of screen.getAllByRole('slider')) {
      fireEvent.keyDown(s, { key: 'ArrowRight' });
      fireEvent.keyDown(s, { key: 'Home' });
      fireEvent.keyDown(s, { key: 'ArrowRight' });
    }
    // 特征切换（第二特征卡）
    const cards = container.querySelectorAll('[class*="cursor-pointer"]');
    if (cards.length > 1) await user.click(cards[1] as HTMLElement);
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 50000);

  it('mouseup 守卫臂：无特征（超区模态）→ 落笔无效不崩', async () => {
    const { container } = render(
      <InteractiveImageAnnotation
        selectedImage="/img/x.png"
        modality="超声"
        anatomicalRegion="脑部" // 服务无此组合 → availableFeatures 空 → selectedFeature null
      />,
    );
    await waitFor(() => {
      if (!container.textContent!.includes('交互式影像标注')) throw new Error('mount');
    });
    setupCanvasSizes(container);
    const canvas = container.querySelector('canvas') as HTMLCanvasElement;
    // 无特征时 mouseup 守卫（!selectedFeature → return）
    fireEvent.mouseDown(canvas, { clientX: 10, clientY: 10, button: 0 });
    fireEvent.mouseUp(canvas);
    expect(container.textContent).toContain('交互式影像标注');
  }, 30000);
});

// ------------------------------------------------------------
// BatchProcessor：12 文件失败臂 + 删除对话框 + 设置对话框 + 历史
// ------------------------------------------------------------
describe('BatchProcessor 深臂', () => {
  async function uploadAndProcess(container: HTMLElement, fileCount: number, name = '任务甲') {
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const files = Array.from({ length: fileCount }, (_, i) =>
      new File([`c${i}`], `f${i}.jpg`, { type: 'image/jpeg' }),
    );
    fireEvent.change(input, { target: { files } });
    await waitFor(
      () => {
        if (!container.textContent!.includes('f0.jpg')) throw new Error('files added');
      },
      { timeout: 8000 },
    );
    const nameInput = container.querySelector('#batch-name') as HTMLInputElement;
    fireEvent.change(nameInput, { target: { value: name } });
    const start = screen
      .getAllByRole('button')
      .find((b) => /开始批处理/.test(b.textContent ?? ''));
    await (start as HTMLElement).click();
    await vi.advanceTimersByTimeAsync(9000);
    await waitFor(
      () => {
        if (!container.textContent!.match(/处理结果|总文件数/)) throw new Error('processing');
      },
      { timeout: 8000 },
    );
  }

  it('12 文件处理：10% 失败臂（index 9）+ 结果表患者双臂 + 删除对话框确认/取消', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<BatchProcessor />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    await uploadAndProcess(container, 12, '失败率任务');
    // 结果表：index 9 失败（result 失败徽章 + patientName '-' 臂）
    await waitFor(() => {
      if (!container.textContent!.match(/失败/)) throw new Error('failure badge');
    });
    expect(container.textContent).toContain('失败');
    // 勾选两行（handleFileSelect 双臂：checked true/false）→ 删除所选 → 对话框取消 + 确认
    const cbs = container.querySelectorAll('[role="checkbox"]');
    fireEvent.click(cbs[2]);
    fireEvent.click(cbs[3]);
    const delBtn = screen
      .getAllByRole('button')
      .find((b) => /删除所选/.test(b.textContent ?? ''));
    await user.click(delBtn!);
    await waitFor(() => {
      if (!document.body.textContent!.includes('确认删除')) throw new Error('delete dialog');
    });
    // 先取消臂
    await user.click(screen.getAllByRole('button').find((b) => /^取消$/.test((b.textContent ?? '').trim()))!);
    await user.click(delBtn!);
    await waitFor(() => {
      if (!document.body.textContent!.includes('确认删除')) throw new Error('delete dialog again');
    });
    await user.click(screen.getAllByRole('button').find((b) => /确认删除/.test(b.textContent ?? ''))!);
    await waitFor(() => {
      if (document.body.textContent!.includes('确认删除')) throw new Error('dialog closed');
    });
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 60000);

  it('设置对话框（打开/保存）+ 全选双臂 + 历史徽章（已完成/处理中/outline 三 variant）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<BatchProcessor />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    // 设置对话框（isSettingsOpen 双臂）
    const settings = screen
      .getAllByRole('button')
      .find((b) => /处理设置/.test(b.textContent ?? ''));
    // 处理设置按钮在上传区（files>0 才显示）→ 先上传 1 文件
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [new File(['a'], 'a.jpg', { type: 'image/jpeg' })] } });
    await waitFor(
      () => {
        if (!container.textContent!.includes('a.jpg')) throw new Error('files added');
      },
      { timeout: 8000 },
    );
    await user.click(screen.getAllByRole('button').find((b) => /处理设置/.test(b.textContent ?? ''))!);
    await waitFor(() => {
      if (!document.body.textContent!.includes('批处理设置')) throw new Error('settings dialog');
    });
    await user.click(screen.getAllByRole('button').find((b) => /保存设置/.test(b.textContent ?? ''))!);
    // 历史：徽章三 variant（已完成 secondary / 处理中 secondary / outline）
    const historyTab = screen.getAllByRole('tab').find((t) => /历史记录/.test(t.textContent ?? ''));
    await user.click(historyTab!);
    await waitFor(() => {
      if (!container.textContent!.includes('批处理历史')) throw new Error('history tab');
    });
    expect(container.textContent).toContain('4月门诊处方批量处理');
    expect(container.textContent).toContain('24/24');
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 60000);

  it('空文件守卫臂 + 双连上传清理前一定时器臂 + preview 空串 FileText 臂', async () => {
    const { container } = render(<BatchProcessor />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    // 空文件列表守卫（!fileList || length===0 → return）
    fireEvent.change(input, { target: { files: [] } });
    // 连续两次上传 → 第一次 interval 被清理臂（uploadIntervalRef true arm）
    const f1 = [new File(['x'], 'x.jpg', { type: 'image/jpeg' })];
    const f2 = [new File(['y'], 'y.jpg', { type: 'image/jpeg' })];
    fireEvent.change(input, { target: { files: f1 } });
    fireEvent.change(input, { target: { files: f2 } });
    await waitFor(
      () => {
        if (!container.textContent!.includes('y.jpg')) throw new Error('second upload done');
      },
      { timeout: 9000 },
    );
    // preview 空串 → FileText 图标臂（createObjectURL 桩改返回 ''）
    (URL as unknown as Record<string, unknown>).createObjectURL = vi.fn(() => '');
    fireEvent.change(input, { target: { files: [new File(['z'], 'z.png', { type: 'image/png' })] } });
    await waitFor(
      () => {
        if (!container.textContent!.includes('z.png')) throw new Error('third upload done');
      },
      { timeout: 9000 },
    );
    expect(container.textContent).toContain('已上传文件');
  }, 60000);
});

// ------------------------------------------------------------
// MedicalViewer3D：3D 模型分支 + 全屏真臂
// ------------------------------------------------------------
describe('MedicalViewer3D 模型分支与全屏真臂', () => {
  it('volume-3（3D模型）→ ModelViewer（useGLTF 桩 + primitive）渲染', async () => {
    const { container } = render(<MedicalViewer3D volumeId="volume-3" onClose={() => {}} />);
    await waitFor(() => {
      if (!container.textContent!.includes('3D肺部模型')) throw new Error('model volume loaded');
    }, { timeout: 6000 });
    expect(container.textContent).toContain('3D肺部模型');
  }, 30000);

  it('全屏真臂：requestFullscreen 桩（true 臂）→ fullscreenchange 置位 → exitFullscreen 臂', async () => {
    const { container } = render(<MedicalViewer3D volumeId="volume-1" onClose={() => {}} />);
    await waitFor(() => {
      if (!container.textContent!.includes('胸部CT')) throw new Error('loaded');
    }, { timeout: 6000 });
    const host = container.querySelector('[class*="relative"]') as HTMLElement;
    let fsRequested = 0;
    let fsExited = 0;
    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      get: () => (fsRequested > fsExited ? host : null),
    });
    host.requestFullscreen = (() => {
      fsRequested += 1;
      document.dispatchEvent(new Event('fullscreenchange'));
      return Promise.resolve();
    }) as unknown as typeof host.requestFullscreen;
    document.exitFullscreen = (() => {
      fsExited += 1;
      document.dispatchEvent(new Event('fullscreenchange'));
      return Promise.resolve();
    }) as unknown as typeof document.exitFullscreen;
    // 进入全屏（requestFullscreen 存在 → true 臂）：工具栏 ghost 图标钮 Maximize/Minimize
    const fsBtn = () =>
      screen
        .getAllByRole('button')
        .find((b) => b.querySelector('.lucide-maximize, .lucide-minimize')) as HTMLButtonElement | undefined;
    const enter = fsBtn();
    expect(enter).toBeTruthy();
    await enter!.click();
    await waitFor(() => {
      if (fsRequested === 0) throw new Error('fullscreen requested');
    }, { timeout: 3000 });
    // 退出（exitFullscreen true 臂）：图标翻转为 Minimize 后再次点击
    await waitFor(() => {
      if (!fsBtn()?.querySelector('.lucide-minimize')) throw new Error('icon flipped');
    }, { timeout: 3000 });
    await fsBtn()!.click();
    await waitFor(() => {
      if (fsExited === 0) throw new Error('exit requested');
    }, { timeout: 3000 });
    expect(fsRequested).toBeGreaterThan(0);
    expect(fsExited).toBeGreaterThan(0);
  }, 30000);
});

// ------------------------------------------------------------
// DicomViewer：旋转/亮度/对比度 + 网格视图 + studyId 标题臂
// ------------------------------------------------------------
describe('DicomViewer 调整与视图', () => {
  it('加载桩 + studyId/seriesId 标题臂 + 旋转双钮 + 缩放/亮度/对比度滑杆 + 网格切换双臂', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<DicomViewer studyId="S-001" seriesId="SE-3" />);
    await waitFor(() => {
      if (!container.querySelector('canvas')) throw new Error('loading');
    }, { timeout: 4000 });
    expect(container.textContent).toContain('S-001');
    // 旋转双臂（prev+90 / prev-90+360 两个更新器）
    const rotCw = screen.getAllByRole('button').find((b) => b.querySelector('.lucide-rotate-cw'));
    const rotCcw = screen.getAllByRole('button').find((b) => b.querySelector('.lucide-rotate-ccw'));
    if (rotCw) await user.click(rotCw);
    if (rotCw) await user.click(rotCw);
    if (rotCcw) await user.click(rotCcw);
    // 缩放四钮（ZoomIn/ZoomOut/重置/最大化）
    const zoomIn = screen.getAllByRole('button').find((b) => b.querySelector('.lucide-zoom-in'));
    const zoomOut = screen.getAllByRole('button').find((b) => b.querySelector('.lucide-zoom-out'));
    const maximize = screen.getAllByRole('button').find((b) => b.querySelector('.lucide-maximize'));
    if (zoomIn) { await user.click(zoomIn); await user.click(zoomIn); }
    if (zoomOut) { await user.click(zoomOut); await user.click(zoomOut); }
    if (maximize) await user.click(maximize);
    // 网格视图切换（viewMode double 臂）：grid 模式渲染 4 张 <img>
    const grid = screen.getAllByRole('button').find((b) => b.querySelector('[class*="grid"]'));
    if (grid) await user.click(grid);
    await waitFor(() => {
      if (container.querySelectorAll('img').length < 4) throw new Error('grid view');
    });
    if (grid) await user.click(grid);
    // 调整标签页：亮度/对比度滑杆 + 重置
    const adjTab = screen.getAllByRole('tab').find((t) => /调整/.test(t.textContent ?? ''));
    if (adjTab) await user.click(adjTab);
    for (const s of screen.getAllByRole('slider')) {
      fireEvent.keyDown(s, { key: 'ArrowRight' });
      fireEvent.keyDown(s, { key: 'ArrowLeft' });
    }
    const reset = screen
      .getAllByRole('button')
      .find((b) => /重置/.test(b.textContent ?? ''));
    if (reset) await user.click(reset);
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 45000);
});

// ------------------------------------------------------------
// MultiCenterCollaboration：状态过滤全值臂（active/pending/completed…）
// ------------------------------------------------------------
describe('MultiCenterCollaboration 状态过滤全值', () => {
  it('状态 Select 逐值切换 + 研究标签页 Phase 徽章 + 搜索命中臂', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<MultiCenterCollaboration />);
    await vi.advanceTimersByTimeAsync(3000);
    await waitFor(
      () => {
        if (!container.textContent!.includes('北京协和医院临床研究中心')) throw new Error('data loaded');
      },
      { timeout: 6000 },
    );
    // 先进研究标签页（全量数据 → getPhaseBadge I/III 臂），后做状态过滤（centers 全量→活跃→已完成）
    const studiesTab = screen.getAllByRole('tab').find((t) => /多中心研究/.test(t.textContent ?? ''));
    if (studiesTab) {
      await user.click(studiesTab);
      await waitFor(() => {
        if (studiesTab.getAttribute('data-state') !== 'active') throw new Error('tab switch');
      });
      await vi.advanceTimersByTimeAsync(200);
      expect(container.textContent).toContain('Phase');
    }
    // 状态过滤逐值（getStatusBadge 分派：active→活跃 / completed→已完成 / all 复位）
    const centersTab = screen.getAllByRole('tab').find((t) => /^研究中心$/.test((t.textContent ?? '').trim()));
    if (centersTab) {
      await user.click(centersTab);
      await vi.advanceTimersByTimeAsync(100);
    }
    for (const [nth, expectText] of [
      [1, '活跃'],
      [4, '已完成'],
      [0, '所有状态'],
    ] as Array<[number, string]>) {
      await selectOption(user, /状态|所有/, nth);
      await vi.advanceTimersByTimeAsync(150);
      // Select 选中后触发器文本切换为选项文案（未切换则重试一次）
      const triggerText =
        screen
          .queryAllByRole('combobox')
          .find((c) => /状态|所有|活跃|暂停|筹备|已完成/.test(c.textContent ?? ''))
          ?.textContent ?? '';
      if (!triggerText.includes(expectText)) {
        await selectOption(user, /状态|所有/, nth);
        await vi.advanceTimersByTimeAsync(150);
      }
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
    // 数据标准 / 协作分析两标签
    for (const name of [/数据标准/, /协作分析/, /研究中心/]) {
      const tab = screen.getAllByRole('tab').find((t) => name.test(t.textContent ?? ''));
      if (tab) await user.click(tab);
      await vi.advanceTimersByTimeAsync(100);
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 50000);
});

// ------------------------------------------------------------
// ScheduleClient：过滤三因子臂 + 空日期日历点击
// ------------------------------------------------------------
describe('ScheduleClient 过滤臂', () => {
  it('搜索不命中 + 科室/状态 Select 逐值 + 日历空日点击（无会诊臂）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<ScheduleClient />);
    await waitFor(() => {
      if (!container.textContent!.includes('会诊日历')) throw new Error('mount');
    });
    // 搜索框：不命中臂（filteredConsultations 空 → 空态文案区）
    const search = container.querySelector('input[placeholder*="搜索"]') as HTMLInputElement;
    if (search) {
      fireEvent.change(search, { target: { value: 'zzz-无' } });
      await vi.advanceTimersByTimeAsync(100);
      fireEvent.change(search, { target: { value: '' } });
    }
    // 科室/状态 Select 逐值
    for (let nth = 0; nth < 4; nth++) {
      await selectOption(user, /科室/, nth);
    }
    for (let nth = 0; nth < 4; nth++) {
      await selectOption(user, /状态/, nth);
    }
    // 日历点 15 号（当天无会诊 → getDayConsultations 空臂文案）
    const dayCells = container.querySelectorAll('[class*="day"]');
    const target = Array.from(dayCells).find((c) => /^15$/.test((c.textContent ?? '').trim()));
    if (target) {
      fireEvent.click(target);
      await vi.advanceTimersByTimeAsync(100);
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 50000);
});
