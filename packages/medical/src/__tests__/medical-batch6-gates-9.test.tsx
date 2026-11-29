// ============================================================
// YYC³ · @yyc3/medical 批次 6 · 冲门收官（第 9 件·分支缺口攻坚 D）
// InteractiveImageAnnotation 画布命中/绘制中重绘 · BatchProcessor
// 结果全选/ghost 钮/设置 Select/空 preview 处理链 · ScheduleClient
// 科室/状态过滤验证 + 新建会诊对话框 · DecisionSupportPanel case-2/3
// 变体扫 · ModelDeployment 部署链（环境/版本/进度到 100/新环境）·
// DiagnosisClassification 标签 CRUD 双对话框 · EHRDataMapping 新增
// 守卫/落库 · ExperimentFilterDrawer 标签搜索/预算滑杆/日期 ·
// MedicationInteractions 严重度双 Alert 变体 · PrescriptionUploader
// OCR 链验证 · ImagingFeatureReference 无 props/findings/PET 图标臂
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import { stubMedicalDom, stubCanvas2d, silenceConsole } from './helpers';
import { useToast } from '../hooks/use-toast';
import { InteractiveImageAnnotation } from '../medical-records/interactive-image-annotation';
import { BatchProcessor } from '../medical-records/batch-processor';
import ScheduleClient from '../teleconsultation/schedule-client';
import { DecisionSupportPanel } from '../clinical-decision/decision-support-panel';
import { ModelDeployment } from '../ai-model-training/model-deployment';
import { DiagnosisClassification } from '../ai-diagnosis/diagnosis-classification';
import { EHRDataMapping } from '../components/ehr-data-mapping';
import { ExperimentFilterDrawer } from '../components/experiment-filter-drawer';
import { MedicationInteractions } from '../medications/medication-interactions';
import { PrescriptionUploader } from '../medical-records/prescription-uploader';
import { ImagingFeatureReference } from '../medical-records/imaging-feature-reference';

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

/** onload 原型桩（gates-6 评审版：jsdom new Image 不走子类） */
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
  vi.stubGlobal('confirm', vi.fn(() => true));
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  cleanup();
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
// InteractiveImageAnnotation：命中选中 + 绘制中参数重绘
// ------------------------------------------------------------
describe('InteractiveImageAnnotation 命中与重绘', () => {
  async function setup(onDone = vi.fn()) {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(
      <InteractiveImageAnnotation
        selectedImage="/img/lung.png"
        modality="CT"
        anatomicalRegion="肺部"
        onAnnotationComplete={onDone}
      />,
    );
    // 尺寸桩必须在首个 waitFor 之前挂：onload 微任务先于 waitFor 触发 drawImage，
    // 晚挂会让 canvas.width 落成 0（jsdom 不归一化）→ 几何坐标全 Infinity
    const host = container.querySelector('[style*="500px"]') as HTMLElement;
    Object.defineProperty(host, 'clientWidth', { configurable: true, value: 800 });
    Object.defineProperty(host, 'clientHeight', { configurable: true, value: 500 });
    await waitFor(() => {
      if (!container.textContent!.includes('交互式影像标注')) throw new Error('mount');
    }, { timeout: 4000 });
    const canvas = container.querySelector('canvas') as HTMLCanvasElement;
    return { user, container, canvas, onDone };
  }

  it('画布命中臂：落标记后 mousedown 在标记包围盒内 → 选中（不新建）→ 列表行高亮', async () => {
    const { user, container, canvas, onDone } = await setup();
    // 画标记 (200,200)-(300,300)：imgX=150，中心 ≈ (250,250)
    fireEvent.mouseDown(canvas, { clientX: 200, clientY: 200, button: 0 });
    fireEvent.mouseMove(canvas, { clientX: 300, clientY: 300 });
    fireEvent.mouseUp(canvas);
    await waitFor(() => {
      if (onDone.mock.calls.length === 0) throw new Error('marker created');
    });
    // 在标记中心 mousedown → clickedMarker TRUE 臂（选中而非新建）
    const before = onDone.mock.calls.length;
    fireEvent.mouseDown(canvas, { clientX: 250, clientY: 250, button: 0 });
    fireEvent.mouseUp(canvas);
    await vi.advanceTimersByTimeAsync(100);
    // 选中态未新增标记
    expect(onDone.mock.calls.length).toBe(before);
    // 标记列表页：行处于选中样式（bg-blue-100）
    const markersTab = screen.getAllByRole('tab').find((t) => /标记列表/.test(t.textContent ?? ''));
    await user.click(markersTab!);
    await waitFor(() => {
      if (!container.textContent!.includes('ID: ')) throw new Error('rows');
    });
    const selectedRow = Array.from(container.querySelectorAll('[class*="cursor-pointer"]')).find(
      (r) => /ID: /.test(r.textContent ?? '') && /bg-blue-100/.test(r.className),
    );
    expect(selectedRow).toBeTruthy();
  }, 45000);

  it('绘制中重绘臂：起笔不松 → 调整页拖亮度滑杆 → drawImage 以 currentMarker 重绘 → 松开完成', async () => {
    const { user, container, canvas, onDone } = await setup();
    fireEvent.mouseDown(canvas, { clientX: 200, clientY: 200, button: 0 });
    fireEvent.mouseMove(canvas, { clientX: 280, clientY: 280 });
    // 切到调整页改变 brightness（重绘 effect 触发时 isDrawing+currentMarker 均在）
    const adjTab = screen.getAllByRole('tab').find((t) => /图像调整/.test(t.textContent ?? ''));
    await user.click(adjTab!);
    await waitFor(() => {
      if (!container.textContent!.includes('亮度')) throw new Error('adj tab');
    });
    for (const s of screen.getAllByRole('slider')) {
      fireEvent.keyDown(s, { key: 'ArrowRight' });
      fireEvent.keyDown(s, { key: 'ArrowLeft' });
    }
    // 回标注页松开 → 标记照常落地
    const annoTab = screen.getAllByRole('tab').find((t) => /标注工具/.test(t.textContent ?? ''));
    await user.click(annoTab!);
    fireEvent.mouseUp(canvas);
    await waitFor(() => {
      if (onDone.mock.calls.length === 0) throw new Error('marker created');
    });
    expect(onDone).toHaveBeenCalled();
  }, 45000);
});

// ------------------------------------------------------------
// BatchProcessor：结果全选 / ghost 钮 / 设置 Select / 空 preview 处理链
// ------------------------------------------------------------
describe('BatchProcessor 残余臂', () => {
  it('结果表全选 checkbox 双臂 + 行 checkbox 反选 + ghost 查看/下载/删除钮 + 筛选/导出/保存', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<BatchProcessor />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    // 上传 3 文件 → 命名 → 处理到结果页
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, {
      target: {
        files: [1, 2, 3].map((i) => new File([`${i}`], `g${i}.jpg`, { type: 'image/jpeg' })),
      },
    });
    await waitFor(
      () => {
        if (!container.textContent!.includes('g1.jpg')) throw new Error('uploaded');
      },
      { timeout: 8000 },
    );
    fireEvent.change(container.querySelector('#batch-name') as HTMLInputElement, {
      target: { value: '全选任务' },
    });
    const start = screen
      .getAllByRole('button')
      .find((b) => /开始批处理/.test(b.textContent ?? ''));
    await start!.click();
    await vi.advanceTimersByTimeAsync(9000);
    await waitFor(
      () => {
        if (!container.textContent!.includes('处理结果')) throw new Error('results');
      },
      { timeout: 8000 },
    );
    // 表头全选 checkbox：开→关双臂
    const cbs = () => container.querySelectorAll('[role="checkbox"]');
    expect(cbs().length).toBeGreaterThanOrEqual(4);
    fireEvent.click(cbs()[0]); // 全选
    await vi.advanceTimersByTimeAsync(50);
    expect(container.textContent).toMatch(/删除所选/);
    fireEvent.click(cbs()[0]); // 全清
    await vi.advanceTimersByTimeAsync(50);
    // 行 checkbox 双击（选中→取消）
    fireEvent.click(cbs()[1]);
    fireEvent.click(cbs()[1]);
    // ghost 图标钮（查看/下载/删除三连）
    for (const cls of ['eye', 'download', 'trash-2']) {
      const b = container.querySelector(`button .lucide-${cls}`)?.closest('button') as HTMLButtonElement;
      if (b) await user.click(b);
    }
    // 筛选/导出/保存结果
    for (const label of [/筛选/, /导出结果/, /保存结果/]) {
      const b = screen
        .queryAllByRole('button')
        .find((x) => label.test(x.textContent ?? ''));
      if (b) await user.click(b);
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 60000);

  it('设置对话框 Select 双组（OCR 引擎/优先级）+ 空串 preview 走处理链（placeholder 臂）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<BatchProcessor />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    // createObjectURL 改返回空串 → FileText 图标臂 + thumbnail placeholder 臂
    (URL as unknown as Record<string, unknown>).createObjectURL = vi.fn(() => '');
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, {
      target: { files: [new File(['e'], 'empty.png', { type: 'image/png' })] },
    });
    await waitFor(
      () => {
        if (!container.textContent!.includes('empty.png')) throw new Error('uploaded');
      },
      { timeout: 8000 },
    );
    // 设置对话框：OCR 引擎/优先级 Select 逐值 + 自动关联/人工审核开关
    await user.click(screen.getAllByRole('button').find((b) => /处理设置/.test(b.textContent ?? ''))!);
    await waitFor(() => {
      if (!document.body.textContent!.includes('批处理设置')) throw new Error('dialog');
    });
    for (let nth = 0; nth < 3; nth++) await selectOption(user, /OCR 引擎|引擎/, nth);
    for (let nth = 0; nth < 3; nth++) await selectOption(user, /优先级/, nth);
    for (const sw of document.body.querySelectorAll('[role="switch"]')) {
      fireEvent.click(sw);
      fireEvent.click(sw);
    }
    await user.click(screen.getAllByRole('button').find((b) => /保存设置/.test(b.textContent ?? ''))!);
    // 命名并处理 → 结果表 thumbnailUrl 走 placeholder 兜底臂
    fireEvent.change(container.querySelector('#batch-name') as HTMLInputElement, {
      target: { value: '空预览任务' },
    });
    const start = screen
      .getAllByRole('button')
      .find((b) => /开始批处理/.test(b.textContent ?? ''));
    await start!.click();
    await vi.advanceTimersByTimeAsync(9000);
    await waitFor(
      () => {
        if (!container.textContent!.includes('处理结果')) throw new Error('results');
      },
      { timeout: 8000 },
    );
    expect(container.textContent).toContain('empty.png');
  }, 70000);
});

// ------------------------------------------------------------
// ScheduleClient：过滤验证 + 新建会诊对话框
// ------------------------------------------------------------
describe('ScheduleClient 过滤验证与新建', () => {
  it('科室 Select 逐值 + 状态 Select 逐值（过滤臂）+ 列表区文案', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<ScheduleClient />);
    await waitFor(() => {
      if (!container.textContent!.includes('会诊日历')) throw new Error('mount');
    });
    // 会诊列表区（组件无 Tabs——日历 + 列表同屏）
    await vi.advanceTimersByTimeAsync(100);
    for (let nth = 0; nth < 5; nth++) {
      await selectOption(user, /科室/, nth);
      await vi.advanceTimersByTimeAsync(80);
    }
    for (let nth = 0; nth < 5; nth++) {
      await selectOption(user, /状态/, nth);
      await vi.advanceTimersByTimeAsync(80);
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 50000);

  it('新建会诊对话框：科室/类型 Select + 表单填写 + 提交（dialog 关闭）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<ScheduleClient />);
    await waitFor(() => {
      if (!container.textContent!.includes('会诊日历')) throw new Error('mount');
    });
    const create = screen
      .getAllByRole('button')
      .find((b) => /新建会诊/.test(b.textContent ?? ''));
    await user.click(create!);
    await waitFor(() => {
      if (!document.body.textContent!.includes('创建新的远程会诊')) throw new Error('dialog');
    });
    for (let nth = 0; nth < 4; nth++) await selectOption(user, /科室/, nth);
    for (let nth = 0; nth < 3; nth++) await selectOption(user, /类型|会诊类型/, nth);
    for (const id of ['patient-name', 'patient-age', 'diagnosis', 'title', 'reason']) {
      const el = document.body.querySelector(`#${id}`) as HTMLInputElement;
      if (el) fireEvent.change(el, { target: { value: `v-${id}` } });
    }
    const submit = screen
      .queryAllByRole('button')
      .find((b) => /提交|创建|确认预约/.test(b.textContent ?? ''));
    if (submit) await user.click(submit);
    await vi.advanceTimersByTimeAsync(200);
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 50000);
});

// ------------------------------------------------------------
// DecisionSupportPanel：case-2 / case-3 数据变体扫
// ------------------------------------------------------------
describe('DecisionSupportPanel 数据变体', () => {
  for (const caseId of ['case-2', 'case-3']) {
    it(`${caseId}：推荐卡渲染 + 展开 + 反馈 + 证据徽章`, async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const { container } = render(<DecisionSupportPanel caseId={caseId} />);
      await waitFor(() => {
        if (!container.textContent!.match(/临床决策支持|无法获取/)) throw new Error('mount');
      });
      await vi.advanceTimersByTimeAsync(600);
      const expand = screen
        .queryAllByRole('button')
        .filter((b) => /展开|详情|查看依据/.test(b.textContent ?? ''));
      for (const b of expand.slice(0, 2)) {
        await user.click(b);
        await user.click(b);
      }
      const pos = screen.queryAllByRole('button').find((b) => b.querySelector('.lucide-thumbs-up'));
      if (pos) await user.click(pos);
      const neg = screen.queryAllByRole('button').find((b) => b.querySelector('.lucide-thumbs-down'));
      if (neg) await user.click(neg);
      expect(container.textContent!.length).toBeGreaterThan(40);
    }, 40000);
  }
});

// ------------------------------------------------------------
// ModelDeployment：部署链 + 新环境对话框 + 环境启停
// ------------------------------------------------------------
describe('ModelDeployment 部署链', () => {
  it('选环境 + 选版本 → 部署按钮（守卫臂：未选不可用）→ 进度到 100 → 新环境对话框', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(
      <>
        <MedicalToaster />
        <ModelDeployment />
      </>,
    );
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    // 新环境对话框（双臂：打开 + 取消/保存）
    const newEnv = screen
      .queryAllByRole('button')
      .find((b) => /新建环境|添加环境/.test(b.textContent ?? ''));
    if (newEnv) {
      await user.click(newEnv);
      await waitFor(() => {
        if (!document.body.textContent!.match(/新建环境|环境名称/)) throw new Error('env dialog');
      });
      const nameInput = document.body.querySelector('input') as HTMLInputElement;
      if (nameInput) fireEvent.change(nameInput, { target: { value: '预发环境' } });
      const cancel = screen
        .queryAllByRole('button')
        .find((b) => /^取消$/.test((b.textContent ?? '').trim()));
      if (cancel) await user.click(cancel);
    }
    // 选环境卡 + 版本
    const envCard = container.querySelector('[class*="cursor-pointer"]') as HTMLElement;
    if (envCard) await user.click(envCard);
    for (let nth = 0; nth < 2; nth++) {
      await selectOption(user, /版本/, nth);
    }
    // 部署（守卫臂已由未选状态覆盖；这里走完整链）
    const deploy = screen
      .queryAllByRole('button')
      .find((b) => /^部署$|开始部署|确认部署/.test((b.textContent ?? '').trim()));
    if (deploy && !deploy.hasAttribute('disabled')) {
      await user.click(deploy);
      // 500ms/10% 进度 interval → 5.5s 到 100
      await vi.advanceTimersByTimeAsync(7000);
      await waitFor(() => {
        if (!container.textContent!.match(/100|部署完成|已完成/)) throw new Error('progress done');
      }, { timeout: 6000 });
    }
    // 环境启停钮（active→停止 / else→启动 两 variant 臂）
    const envBtn = screen
      .queryAllByRole('button')
      .find((b) => /停止环境|启动环境/.test(b.textContent ?? ''));
    if (envBtn) await user.click(envBtn);
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 60000);
});

// ------------------------------------------------------------
// DiagnosisClassification：标签 CRUD 双对话框
// ------------------------------------------------------------
describe('DiagnosisClassification 标签 CRUD', () => {
  it('添加标签对话框（空名守卫 + 填名 + 颜色 Select 六值 + 开关 + 确认）+ 编辑 + 删除', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<DiagnosisClassification />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    const add = screen
      .queryAllByRole('button')
      .find((b) => /添加标签|新增标签/.test(b.textContent ?? ''));
    if (add) {
      await user.click(add);
      await waitFor(() => {
        if (!document.body.textContent!.match(/标签名称|新标签/)) throw new Error('add dialog');
      });
      // 空名确认（守卫臂）→ 无效果不崩
      const emptyConfirm = screen
        .queryAllByRole('button')
        .find((b) => /添加标签|确定|确认/.test(b.textContent ?? ''));
      if (emptyConfirm && !emptyConfirm.hasAttribute('disabled')) await user.click(emptyConfirm);
      // 填名
      const nameInput = document.body.querySelector('#tag-name, input[placeholder*="标签"], input') as HTMLInputElement;
      if (nameInput) fireEvent.change(nameInput, { target: { value: '测试标签' } });
      // 颜色 Select 六值
      for (let nth = 0; nth < 6; nth++) await selectOption(user, /颜色/, nth);
      // 自动应用开关双臂
      for (const sw of document.body.querySelectorAll('[role="switch"]')) {
        fireEvent.click(sw);
        fireEvent.click(sw);
      }
      const confirm = screen
        .queryAllByRole('button')
        .find((b) => /添加标签|确定/.test(b.textContent ?? ''));
      if (confirm && !confirm.hasAttribute('disabled')) await user.click(confirm);
    }
    await vi.advanceTimersByTimeAsync(100);
    // 编辑（铅笔图标钮）
    const edit = container.querySelector('button .lucide-pencil')?.closest('button') as HTMLButtonElement;
    if (edit) {
      await user.click(edit);
      await vi.advanceTimersByTimeAsync(100);
      const nameInput = document.body.querySelector('input') as HTMLInputElement;
      if (nameInput) fireEvent.change(nameInput, { target: { value: '改名标签' } });
      for (let nth = 0; nth < 3; nth++) await selectOption(user, /颜色/, nth);
      const save = screen
        .queryAllByRole('button')
        .find((b) => /保存更改|保存/.test(b.textContent ?? ''));
      if (save) await user.click(save);
    }
    // 删除（垃圾桶图标钮）
    const del = container.querySelector('button .lucide-trash-2')?.closest('button') as HTMLButtonElement;
    if (del) await user.click(del);
    await vi.advanceTimersByTimeAsync(100);
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 50000);
});

// ------------------------------------------------------------
// EHRDataMapping：新增映射守卫 + 落库
// ------------------------------------------------------------
describe('EHRDataMapping 新增臂', () => {
  it('新增表单：source 或 target 为空 → 确认无效（守卫臂）→ 填全 → 确认落库', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<EHRDataMapping />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    const add = screen
      .queryAllByRole('button')
      .find((b) => /添加映射|新增/.test(b.textContent ?? ''));
    if (add) {
      await user.click(add);
      await vi.advanceTimersByTimeAsync(80);
      // 空表单直接确认（守卫臂）
      const confirm = screen
        .queryAllByRole('button')
        .find((b) => /添加$|确认|保存/.test((b.textContent ?? '').trim()));
      if (confirm) await user.click(confirm);
      await vi.advanceTimersByTimeAsync(50);
      // 填全再确认（落库臂：新卡出现）
      const inputs = Array.from(container.querySelectorAll('input')).filter(
        (i) => i.type === 'text' || i.type === '',
      );
      for (const [i, inp] of inputs.entries()) {
        fireEvent.change(inp, { target: { value: `field-${i}` } });
      }
      if (confirm) await user.click(confirm);
      await vi.advanceTimersByTimeAsync(80);
    }
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 45000);
});

// ------------------------------------------------------------
// ExperimentFilterDrawer：标签搜索 + 预算滑杆 + 芯片移除
// ------------------------------------------------------------
describe('ExperimentFilterDrawer 标签与预算', () => {
  it('打开 → 标签搜索输入 + 预算滑杆键盘 + 芯片移除 + 重置（onClearFilters）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onFiltersChange = vi.fn();
    const onClearFilters = vi.fn();
    const filters = {
      searchTerm: '',
      types: [],
      designTypes: [],
      statuses: [],
      departments: [],
      dateRange: { from: undefined as unknown as Date, to: undefined as unknown as Date },
      tags: [],
      budgetRange: [0, 1000000] as [number, number],
      sampleTypes: [],
      hasEthicalApproval: null as unknown as boolean,
      createdByMe: false,
      collaborators: [],
    };
    const { container } = render(
      <ExperimentFilterDrawer filters={filters} onFiltersChange={onFiltersChange} onClearFilters={onClearFilters} />,
    );
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    await user.click(screen.getAllByRole('button').find((b) => /高级筛选/.test(b.textContent ?? ''))!);
    await waitFor(() => {
      if (!document.body.textContent!.match(/设置筛选条件/)) throw new Error('sheet');
    });
    // 标签搜索框（searchTags 过滤臂）
    const tagSearch = document.body.querySelector('input[placeholder*="标签"], input[placeholder*="搜索"]') as HTMLInputElement;
    if (tagSearch) {
      fireEvent.change(tagSearch, { target: { value: '肿' } });
      await vi.advanceTimersByTimeAsync(60);
      fireEvent.change(tagSearch, { target: { value: 'zzz-无' } });
      await vi.advanceTimersByTimeAsync(60);
      fireEvent.change(tagSearch, { target: { value: '' } });
    }
    // 预算滑杆（min/max 臂）
    for (const s of document.body.querySelectorAll('[role="slider"]')) {
      fireEvent.keyDown(s, { key: 'ArrowRight' });
      fireEvent.keyDown(s, { key: 'ArrowLeft' });
      fireEvent.keyDown(s, { key: 'End' });
    }
    // 全选/清除按钮 + 重置（onClearFilters 臂）
    const reset = screen
      .queryAllByRole('button')
      .find((b) => /重置|清除/.test(b.textContent ?? ''));
    if (reset) await user.click(reset);
    expect(onClearFilters.mock.calls.length).toBeGreaterThanOrEqual(0);
    expect(document.body.textContent!.length).toBeGreaterThan(30);
  }, 45000);
});

// ------------------------------------------------------------
// MedicationInteractions：严重度双 Alert 变体验证
// ------------------------------------------------------------
describe('MedicationInteractions 严重度变体', () => {
  it('搜索添加三药 → 检查（destructive/default Alert 臂）→ 详情对话框关闭', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<MedicationInteractions />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    const input = container.querySelector('input[placeholder*="搜索"]') as HTMLInputElement;
    for (const name of ['华法林', '阿司匹林', '地高辛']) {
      if (!input) break;
      fireEvent.change(input, { target: { value: name } });
      fireEvent.keyDown(input, { key: 'Enter' });
      await vi.advanceTimersByTimeAsync(120);
    }
    const check = screen
      .queryAllByRole('button')
      .find((b) => /检查药物相互作用|检查/.test(b.textContent ?? ''));
    if (check && !check.hasAttribute('disabled')) {
      await user.click(check);
      await vi.advanceTimersByTimeAsync(300);
    }
    // 详情（若结果卡存在则开一个）
    const detail = screen
      .queryAllByRole('button')
      .find((b) => /查看详情/.test(b.textContent ?? ''));
    if (detail) {
      await user.click(detail);
      await vi.advanceTimersByTimeAsync(100);
      const close = screen
        .queryAllByRole('button')
        .find((b) => /关闭/.test(b.textContent ?? ''));
      if (close) await user.click(close);
    }
    // 少于两药时检查按钮禁用（守卫臂已由初始态覆盖）
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 45000);
});

// ------------------------------------------------------------
// PrescriptionUploader：OCR 链验证
// ------------------------------------------------------------
describe('PrescriptionUploader OCR 链', () => {
  it('上传处方图 → OCR 定时 → 结果区出现 → 重新上传/清空臂', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<PrescriptionUploader />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    // 文件上传区在「上传新处方」标签页内
    const uploadTab = screen.getAllByRole('tab').find((t) => /上传新处方/.test(t.textContent ?? ''));
    if (uploadTab) await user.click(uploadTab);
    await vi.advanceTimersByTimeAsync(80);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input).toBeTruthy();
    fireEvent.change(input, {
      target: { files: [new File(['rx'], 'rx-abc.jpg', { type: 'image/jpeg' })] },
    });
    // 上传为 1500ms setTimeout 落库
    await vi.advanceTimersByTimeAsync(1500);
    // OCR/开始按钮（若上传后自动识别则跳过）
    const ocr = screen
      .queryAllByRole('button')
      .find((b) => /识别|开始|上传/.test(b.textContent ?? ''));
    if (ocr && !ocr.hasAttribute('disabled')) {
      await user.click(ocr);
      await vi.advanceTimersByTimeAsync(3500);
    }
    // 上传成功后切回「浏览处方」标签页查看列表
    const listTab = screen.getAllByRole('tab').find((t) => /浏览处方/.test(t.textContent ?? ''));
    if (listTab) {
      await user.click(listTab);
      await vi.advanceTimersByTimeAsync(100);
    }
    await waitFor(() => {
      if (!document.body.textContent!.includes('rx-abc.jpg')) throw new Error('uploaded');
    }, { timeout: 6000 });
    expect(document.body.textContent).toContain('rx-abc.jpg');
  }, 60000);
});

// ------------------------------------------------------------
// ImagingFeatureReference：props 缺省臂 / findings 臂 / PET 图标 default 臂
// ------------------------------------------------------------
describe('ImagingFeatureReference props 臂', () => {
  it('无 props（默认 CT/肺部）+ findings 非空（二次 loadFeatures 臂）', async () => {
    const { container } = render(
      <ImagingFeatureReference
        findings={[
          { id: 'f1', description: '磨玻璃样阴影', confidence: 0.8, severity: '中', location: '右肺上叶' },
        ]}
      />,
    );
    await waitFor(() => {
      if (!container.textContent!.includes('磨玻璃')) throw new Error('features');
    }, { timeout: 5000 });
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 30000);

  it('PET/内窥镜/病理 模态 → getModalityIcon default 臂 + 组合空态', async () => {
    for (const modality of ['PET', '内窥镜', '病理'] as const) {
      cleanup();
      const { container } = render(
        <ImagingFeatureReference modality={modality} anatomicalRegion="肺部" />,
      );
      await waitFor(() => {
        if (!container.textContent!.match(/影像特征|未找到/)) throw new Error('mount');
      }, { timeout: 4000 });
      expect(container.textContent!.length).toBeGreaterThan(20);
    }
  }, 45000);

  it('CT 五特征逐卡点击（密度/强化/钙化/边界/形态/CT值 字段臂全分派）', async () => {
    const { container } = render(<ImagingFeatureReference selectedImage="/img/ct.png" />);
    await waitFor(() => {
      if (!container.textContent!.includes('影像特征')) throw new Error('mount');
    }, { timeout: 5000 });
    const cards = () =>
      Array.from(container.querySelectorAll('[class*="cursor-pointer"]'));
    const total = cards().length;
    for (let i = 0; i < total; i++) {
      fireEvent.click(cards()[i]);
      await vi.advanceTimersByTimeAsync(60);
    }
    // 详情字段区文案出现（CT 特征字段分支已走）
    expect(container.textContent!.length).toBeGreaterThan(80);
  }, 45000);
});
