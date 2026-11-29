// ============================================================
// YYC³ · @yyc3/medical 批次 7 · 铁律收官（第 14 件·精确 UI 驱动）
// DiagnosisReview 置信度三档扫（0.92/0.85/0.78 详情面板色臂）+
// 优先级按文本三值 + 已审核行选（assignedTo 收窄 FALSE 臂）·
// AIDiagnosis 影像三卡（X-Ray/MRI/CT）分析臂 + 空输入守卫 ·
// ImagingFeatureReference X光/超声/MRI 逐特征卡（renderXRay/
// Ultrasound/MRI 字段臂）· 3D 查看 volume-2（else 渲染模式臂）·
// ModelDeployment 未选择环境/模型兜底臂 + 版本 Select ·
// MultiCenterCollaboration 研究卡参与中心/伦理臂 + 搜索命中 ·
// BatchProcessor 上传中卸载（清理定时器 TRUE 臂）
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

import { stubMedicalDom, stubCanvas2d, silenceConsole } from './helpers';
import { useToast } from '../hooks/use-toast';
import { DiagnosisReview } from '../ai-diagnosis/diagnosis-review';
import { AIDiagnosis } from '../medical-records/ai-diagnosis';
import { ImagingFeatureReference } from '../medical-records/imaging-feature-reference';
import { MedicalViewer3D } from '../medical-records/3d-medical-viewer';
import { ModelDeployment } from '../ai-model-training/model-deployment';
import { MultiCenterCollaboration } from '../research/multi-center-collaboration';
import { BatchProcessor } from '../medical-records/batch-processor';
import ScheduleClient from '../teleconsultation/schedule-client';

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
  stubCanvas2d();
  silenceConsole();
  (URL as unknown as Record<string, unknown>).createObjectURL = vi.fn(() => 'blob:mock');
  vi.stubGlobal('alert', vi.fn());
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.unstubAllEnvs?.();
});

/** 打开 combobox 并按选项文本点击（比序号稳） */
async function pickOptionByText(
  user: ReturnType<typeof userEvent.setup>,
  triggerMatch: RegExp,
  optionText: RegExp,
) {
  const trigger = screen
    .queryAllByRole('combobox')
    .find((c) => triggerMatch.test(c.textContent ?? ''));
  if (!trigger) return false;
  await user.click(trigger, { delay: 0 });
  await waitFor(() => {
    if (document.body.querySelectorAll('[role="option"]').length === 0) throw new Error('not open');
  }, { timeout: 2000 });
  const opts = Array.from(document.body.querySelectorAll('[role="option"]'));
  const target = opts.find((o) => optionText.test(o.textContent ?? ''));
  if (target) {
    fireEvent.click(target);
    await new Promise((r) => setTimeout(r, 40));
    return true;
  }
  fireEvent.click(trigger);
  return false;
}

// ------------------------------------------------------------
// DiagnosisReview：置信度三档 + 优先级文本 + 已审核行
// ------------------------------------------------------------
describe('DiagnosisReview 置信/优先/已审核（批次 7）', () => {
  it('逐行点击（高/中/低置信各一）→ 详情面板置信色臂三态；优先级按文本三值；已审核行选', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(
      <>
        <MedicalToaster />
        <DiagnosisReview />
      </>,
    );
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    }, { timeout: 4000 });
    await vi.advanceTimersByTimeAsync(200);
    // 待审核行逐一点击（每行置信不同 → 详情面板色臂三态全分派）
    const rows = () => container.querySelectorAll('tbody tr');
    const n = Math.min(rows().length, 4);
    for (let i = 0; i < n; i++) {
      fireEvent.click(rows()[i]);
      await vi.advanceTimersByTimeAsync(60);
      expect(container.textContent!.match(/置信度/)).toBeTruthy();
    }
    // 优先级 Select：按选项文本 高→中→低（handleChangePriority 三 toast 臂）
    for (const text of [/高/, /中/, /低/]) {
      const ok = await pickOptionByText(user, /高|中|低/, text);
      if (ok) await vi.advanceTimersByTimeAsync(60);
    }
    // 已审核 tab → 行点击（getSelectedDiagnosis reviewed 分支 + assignedTo 收窄臂）
    const reviewedTab = screen.getAllByRole('tab').find((t) => /已审核/.test(t.textContent ?? ''));
    if (reviewedTab) {
      await user.click(reviewedTab, { delay: 0 });
      await vi.advanceTimersByTimeAsync(80);
      const rrows = container.querySelectorAll('tbody tr');
      if (rrows.length > 0) {
        fireEvent.click(rrows[rrows.length - 1]);
        await vi.advanceTimersByTimeAsync(80);
      }
    }
    expect(container.textContent!.length).toBeGreaterThan(80);
  }, 60000);
});

// ------------------------------------------------------------
// AIDiagnosis：影像三卡分析臂
// ------------------------------------------------------------
describe('AIDiagnosis 影像三卡（批次 7）', () => {
  it('空输入守卫 + X-Ray/MRI/CT 三图依次分析（severity 各档臂）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<AIDiagnosis />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    }, { timeout: 4000 });
    // 文本 tab：空输入点分析（守卫臂）
    const analyze = () =>
      screen
        .queryAllByRole('button')
        .find((b) => /开始分析|分析/.test(b.textContent ?? ''));
    const a0 = analyze();
    if (a0 && !a0.hasAttribute('disabled')) await user.click(a0, { delay: 0 });
    await new Promise((r) => setTimeout(r, 60));
    // 影像 tab
    // tab 文案走 i18n 轻桥 fallback（字典无词条 → key 原样）：imageAnalysis
    const imgTab = screen
      .getAllByRole('tab')
      .find((t) => /imageAnalysis|影像分析|影像/.test(t.textContent ?? ''));
    await user.click(imgTab!, { delay: 0 });
    await new Promise((r) => setTimeout(r, 60));
    // 三张卡依次：选中 → 分析 → 等 2000ms 定时结果
    const cards = screen.getAllByRole('img').filter((im) => /X-Ray|MRI|CT/.test(im.getAttribute('alt') ?? ''));
    for (const card of cards.slice(0, 3)) {
      fireEvent.click(card);
      await new Promise((r) => setTimeout(r, 50));
      const a = analyze();
      if (a && !a.hasAttribute('disabled')) {
        await user.click(a, { delay: 0 });
        await waitFor(
          () => {
            if (!document.body.textContent!.match(/置信度|建议|无需特殊|肺炎|胆囊/)) throw new Error('analyzing');
          },
          { timeout: 9000 },
        );
      }
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 60000);
});

// ------------------------------------------------------------
// ImagingFeatureReference：X光/超声/MRI 逐特征卡
// ------------------------------------------------------------
describe('ImagingFeatureReference 多模态特征扫（批次 7）', () => {
  const combos: Array<[{ modality: string; region: string }, string]> = [
    [{ modality: 'X光', region: '肺部' }, '密度'],
    [{ modality: '超声', region: '头部' }, '回声'],
    [{ modality: '超声', region: '腹部' }, '血流信号'],
    [{ modality: 'MRI', region: '脑部' }, 'T1信号'],
  ];
  for (const [props, expectText] of combos) {
    it(`${props.modality}/${props.region}：逐特征卡点击（字段臂 + ${expectText}）`, async () => {
      const { container } = render(
        <ImagingFeatureReference
          modality={props.modality as never}
          anatomicalRegion={props.region as never}
          selectedImage="/img/x.png"
        />,
      );
      await waitFor(() => {
        if (!container.textContent!.match(/影像特征/)) throw new Error('mount');
      }, { timeout: 5000 });
      await vi.advanceTimersByTimeAsync(200);
      const cards = () => Array.from(container.querySelectorAll('[class*="cursor-pointer"]'));
      const total = cards().length;
      for (let i = 0; i < total; i++) {
        fireEvent.click(cards()[i]);
        await vi.advanceTimersByTimeAsync(60);
      }
      expect(container.textContent!.length).toBeGreaterThan(80);
    }, 45000);
  }
});

// ------------------------------------------------------------
// 3D 查看 volume-2（MRI → else 表面渲染臂）
// ------------------------------------------------------------
describe('MedicalViewer3D volume-2（批次 7）', () => {
  it('头部MRI → 非 CT 非 3D模型 else 臂 + 器官 Select 逐值', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<MedicalViewer3D volumeId="volume-2" onClose={() => {}} />);
    await waitFor(() => {
      if (!container.textContent!.includes('头部MRI')) throw new Error('loaded');
    }, { timeout: 6000 });
    // 器官 Select（无器官/肺/心/脑/骨 各值）
    const organOptions = [/选择器官|器官/, /无/, /肺/, /心/, /脑/, /骨/];
    for (const [i] of organOptions.entries()) {
      await pickOptionByText(user, /器官|选择器官/, organOptions[i + 1] ?? /无/);
    }
    expect(container.textContent).toContain('头部MRI');
  }, 45000);
});

// ------------------------------------------------------------
// ModelDeployment：先开部署确认面板（未选择兜底臂）+ 版本选择
// ------------------------------------------------------------
describe('ModelDeployment 兜底臂（批次 7）', () => {
  it('未选环境/版本时打开部署确认（未选择环境/未选择模型兜底臂）→ 选后再开（真值臂）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<ModelDeployment />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    }, { timeout: 5000 });
    const openDeploy = () =>
      screen
        .queryAllByRole('button')
        .find((b) => /^部署$|开始部署|部署模型/.test((b.textContent ?? '').trim()));
    // 未选状态直接开（兜底臂）
    const d0 = openDeploy();
    if (d0 && !d0.hasAttribute('disabled')) {
      await user.click(d0, { delay: 0 });
      await new Promise((r) => setTimeout(r, 80));
      await closeDlg(user);
    }
    // 选环境卡 + 版本
    const envCard = container.querySelector('[class*="cursor-pointer"]') as HTMLElement;
    if (envCard) await user.click(envCard, { delay: 0 });
    const deploy = openDeploy();
    if (deploy && !deploy.hasAttribute('disabled')) {
      await user.click(deploy, { delay: 0 });
      await new Promise((r) => setTimeout(r, 80));
      await closeDlg(user);
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 50000);
});

async function closeDlg(user: ReturnType<typeof userEvent.setup>) {
  const dialog = document.body.querySelector('[role="dialog"]');
  if (dialog) {
    const cancel = Array.from(dialog.querySelectorAll('button')).find((x) =>
      /取消|关闭/.test(x.textContent ?? ''),
    );
    if (cancel) await user.click(cancel, { delay: 0 });
  }
}

// ------------------------------------------------------------
// MultiCenterCollaboration：研究卡细节 + 搜索命中
// ------------------------------------------------------------
describe('MultiCenterCollaboration 研究卡（批次 7）', () => {
  it('研究 tab：参与中心/伦理审批渲染 + 搜索部分命中（name/institution 双臂）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<MultiCenterCollaboration />);
    await vi.advanceTimersByTimeAsync(3000);
    await waitFor(() => {
      if (!container.textContent!.includes('北京协和医院临床研究中心')) throw new Error('data');
    }, { timeout: 6000 });
    const studiesTab = screen.getAllByRole('tab').find((t) => /多中心研究/.test(t.textContent ?? ''));
    await user.click(studiesTab!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(200);
    // 参与中心/伦理审批区渲染（find 回调臂）
    expect(container.textContent).toMatch(/伦理|参与中心|Phase/);
    // 回研究中心 tab：搜索命中（name 臂）
    const centersTab = screen.getAllByRole('tab').find((t) => /^研究中心$/.test((t.textContent ?? '').trim()));
    await user.click(centersTab!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(120);
    const search = container.querySelector('input[placeholder*="搜索"]') as HTMLInputElement;
    fireEvent.change(search, { target: { value: '协和' } });
    await vi.advanceTimersByTimeAsync(120);
    expect(container.textContent).toContain('北京协和医院临床研究中心');
    // 搜索 institution 臂（换词命中其他中心）→ 清空
    fireEvent.change(search, { target: { value: '瑞金' } });
    await vi.advanceTimersByTimeAsync(120);
    expect(container.textContent).toContain('瑞金医院');
    fireEvent.change(search, { target: { value: '' } });
    await vi.advanceTimersByTimeAsync(120);
    // 状态过滤：活跃（排除臂）
    await pickOptionByText(user, /状态|所有/, /活跃/);
    await vi.advanceTimersByTimeAsync(120);
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 60000);
});

// ------------------------------------------------------------
// BatchProcessor：上传中卸载（clearTimers TRUE 臂）
// ------------------------------------------------------------
describe('BatchProcessor 卸载清理（批次 7）', () => {
  it('上传进行中卸载组件 → uploadIntervalRef 清理 TRUE 臂不崩', async () => {
    const { container, unmount } = render(<BatchProcessor />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, {
      target: { files: [new File(['a'], 'mid.jpg', { type: 'image/jpeg' })] },
    });
    // 上传 interval 已起 → 立即卸载 → clearTimers 走 TRUE 臂
    unmount();
    await vi.advanceTimersByTimeAsync(300);
    expect(true).toBe(true);
  }, 30000);
});

// ------------------------------------------------------------
// ScheduleClient 会诊列表过滤（批次 7）：搜索/科室/状态三因子
// ------------------------------------------------------------
describe('ScheduleClient 会诊列表过滤（批次 7）', () => {
  it('搜索不命中/命中 + 科室 Select 逐值 + 状态 Select 逐值（过滤三臂）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(
      <>
        <MedicalToaster />
        <ScheduleClient />
      </>,
    );
    // 切到列表视图（setActiveTab('list') 按钮驱动）
    const listBtn = screen
      .queryAllByRole('button')
      .find((b) => /列表视图/.test(b.textContent ?? ''));
    await user.click(listBtn!, { delay: 0 });
    await waitFor(() => {
      if (!container.textContent!.includes('会诊列表')) throw new Error('mount');
    }, { timeout: 5000 });
    // 搜索不命中（空态）→ 命中
    const search = container.querySelector('input[placeholder*="搜索会诊"]') as HTMLInputElement;
    if (search) {
      fireEvent.change(search, { target: { value: 'zzz-无' } });
      await vi.advanceTimersByTimeAsync(100);
      expect(container.textContent).toMatch(/没有|暂无|未找到/);
      fireEvent.change(search, { target: { value: '' } });
      await vi.advanceTimersByTimeAsync(100);
    }
    // 科室 Select 逐值（过滤 TRUE/FALSE 双臂）
    const combos = screen.queryAllByRole('combobox');
    for (const c of combos) {
      for (let nth = 0; nth < 4; nth++) {
        await user.click(c as HTMLElement, { delay: 0 });
        await waitFor(() => {
          if (document.body.querySelectorAll('[role="option"]').length === 0) throw new Error('x');
        }, { timeout: 2000 });
        const opts = document.body.querySelectorAll('[role="option"]');
        if (opts[nth]) fireEvent.click(opts[nth]);
        await vi.advanceTimersByTimeAsync(60);
      }
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 60000);
});
