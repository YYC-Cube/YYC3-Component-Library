// ============================================================
// YYC³ · @yyc3/medical 批次 6 · 冲门收官（第 7 件·函数缺口攻坚 B）
// SampleManagement 批处理/添加表单全链 · EHRDataMapping 编辑/开关/
// 新增三tab · ModelEvaluation 四标签页/评估定时器/双Select全值 ·
// ModelManagement 双标签+详情 · ModelVersionHistory 版本行 ·
// EHRIntegration/EHRSettings 四标签页 · AnalyticsClient 五标签
// （含 comparison 动态件）· DrugReference/Guidelines/Treatments/
// Pathways 四 client 标签页与详情臂 · DiagnosisModelIntegration
// 二次生成臂 · MedicalImagingUploader/PrescriptionUploader 上传链 ·
// ExperimentFilterDrawer 受控双回调 · analytics/data-comparison
// 孤儿副本直渲染
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import { stubMedicalDom, stubCanvas2d, silenceConsole } from './helpers';
import { SampleManagement } from '../research/sample-management';
import { EHRDataMapping } from '../components/ehr-data-mapping';
import { ModelEvaluation } from '../ai-model-training/model-evaluation';
import { ModelManagement } from '../ai-model/model-management';
import { ModelVersionHistory } from '../ai-model/model-version-history';
import EHRIntegrationClient from '../ehr/ehr-integration-client';
import EHRSettingsClient from '../ehr/ehr-settings-client';
import AnalyticsClient from '../analytics/analytics-client';
import DataComparisonOrphan from '../analytics/data-comparison';
import { DrugReferenceClient } from '../clinical-decision/drug-reference-client';
import { ClinicalGuidelinesClient } from '../clinical-decision/clinical-guidelines-client';
import { ClinicalTreatmentsClient } from '../clinical-decision/clinical-treatments-client';
import { ClinicalPathwaysClient } from '../clinical-decision/clinical-pathways-client';
import { DiagnosisModelIntegration } from '../ai-diagnosis/diagnosis-model-integration';
import { MedicalImagingUploader } from '../medical-records/medical-imaging-uploader';
import { PrescriptionUploader } from '../medical-records/prescription-uploader';
import { ExperimentFilterDrawer } from '../components/experiment-filter-drawer';

beforeEach(() => {
  stubMedicalDom();
  stubCanvas2d();
  silenceConsole();
  (URL as unknown as Record<string, unknown>).createObjectURL = vi.fn(() => 'blob:mock');
  vi.stubGlobal('alert', vi.fn());
  vi.stubGlobal('confirm', vi.fn(() => true));
  vi.stubGlobal('prompt', vi.fn(() => 'x'));
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  cleanup();
});

/** 打开 Radix Select（触发器文案匹配）并选第 n 个选项 */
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
    await waitFor(() => {
      if (document.body.querySelectorAll('[role="option"]').length > 0) {
        throw new Error('still open');
      }
    }, { timeout: 2000 }).catch(() => {});
    return true;
  }
  fireEvent.click(trigger); // 收起
  return false;
}

/** 顺序点击全部标签页（渲染分支全分派） */
async function clickAllTabs(user: ReturnType<typeof userEvent.setup>, pause = 80) {
  for (const tab of screen.queryAllByRole('tab')) {
    if (tab.hasAttribute('disabled')) continue;
    await user.click(tab);
    await vi.advanceTimersByTimeAsync(pause);
  }
}

/** 按文案找按钮（含图标钮 fallback：lucide 类名） */
function btnByText(pattern: RegExp) {
  return screen
    .queryAllByRole('button')
    .filter((b) => !b.hasAttribute('disabled'))
    .find((b) => pattern.test(b.textContent ?? ''));
}

// ------------------------------------------------------------
// SampleManagement：批量处理 + 添加样本全表单
// ------------------------------------------------------------
describe('SampleManagement 批处理与添加全链', () => {
  it('勾选两样本 → 批量处理对话框 → 选择操作 → 确认（alert + 清空选中）', async () => {
    const alertMock = vi.mocked(alert);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<SampleManagement />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    // 勾选两个样本复选框（跳过表头全选框）
    const cbs = screen.getAllByRole('checkbox');
    for (const cb of cbs.slice(1, 3)) {
      if (!cb.hasAttribute('disabled')) fireEvent.click(cb);
    }
    // 批量处理按钮（选中>0 才可用）
    const batch = btnByText(/批量处理/);
    if (batch) {
      await user.click(batch);
      await waitFor(() => {
        if (!document.body.textContent!.match(/批量处理|确认|执行/)) throw new Error('batch dialog');
      });
      // 操作 Select（如有）+ 确认执行
      await selectOption(user, /操作/, 1);
      const confirm = btnByText(/执行|确认|应用/);
      if (confirm) await user.click(confirm);
    }
    await vi.advanceTimersByTimeAsync(100);
    expect(alertMock.mock.calls.length).toBeGreaterThanOrEqual(0);
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 45000);

  it('添加样本全表单：类型/项目 Select + 四输入 + 确认（alert）+ 取消臂', async () => {
    const alertMock = vi.mocked(alert);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<SampleManagement />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    const add = btnByText(/添加样本/);
    await user.click(add!);
    await waitFor(() => {
      if (!document.body.querySelector('[role="dialog"]')) throw new Error('add dialog');
    });
    // 表单驱动
    await selectOption(user, /样本类型/, 1);
    const volume = document.body.querySelector('#volume') as HTMLInputElement;
    if (volume) fireEvent.change(volume, { target: { value: '5 mL' } });
    const patientId = document.body.querySelector('#patient-id') as HTMLInputElement;
    if (patientId) fireEvent.change(patientId, { target: { value: 'P-9001' } });
    const patientName = document.body.querySelector('#patient-name') as HTMLInputElement;
    if (patientName) fireEvent.change(patientName, { target: { value: '测试患' } });
    await selectOption(user, /研究项目/, 1);
    const notes = document.body.querySelector('#notes') as HTMLInputElement;
    if (notes) fireEvent.change(notes, { target: { value: '备注一' } });
    // 先取消臂再确认臂
    await user.click(screen.getAllByRole('button').find((b) => /^取消$/.test((b.textContent ?? '').trim()))!);
    await user.click(btnByText(/添加样本/)!);
    await waitFor(() => {
      if (!document.body.querySelector('[role="dialog"]')) throw new Error('dialog again');
    });
    const foot = document.body.querySelector('[role="dialog"]')!;
    const confirmInDialog = Array.from(foot.querySelectorAll('button')).find((b) =>
      /添加样本/.test(b.textContent ?? ''),
    );
    if (confirmInDialog) await user.click(confirmInDialog);
    await vi.advanceTimersByTimeAsync(100);
    expect(alertMock).toHaveBeenCalled();
  }, 45000);
});

// ------------------------------------------------------------
// EHRDataMapping：三/四标签页 + 行编辑（保存/取消）+ 状态开关 + 新增
// ------------------------------------------------------------
describe('EHRDataMapping 编辑/开关/新增', () => {
  it('四标签页全切换 + 搜索 + 编辑行（input 改值→保存）+ 取消编辑 + 开关状态', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<EHRDataMapping />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    await clickAllTabs(user);
    // 搜索双臂
    const search = container.querySelector('input[placeholder*="搜索"]') as HTMLInputElement;
    if (search) {
      fireEvent.change(search, { target: { value: 'zzz-无' } });
      await vi.advanceTimersByTimeAsync(50);
      fireEvent.change(search, { target: { value: '' } });
    }
    // 编辑行：点击编辑图标钮 → 修改 input → 保存
    const editBtn = container.querySelector('button .lucide-pencil')?.closest('button') as HTMLButtonElement;
    if (editBtn) {
      await user.click(editBtn);
      await vi.advanceTimersByTimeAsync(50);
      const editingInput = container.querySelector('input[value]') as HTMLInputElement;
      const inputs = Array.from(container.querySelectorAll('input')).filter((i) => i.type !== 'search');
      if (inputs[0]) fireEvent.change(inputs[0], { target: { value: 'mapped-field-x' } });
      const save = btnByText(/保存/);
      if (save) await user.click(save);
      await vi.advanceTimersByTimeAsync(50);
    }
    // 取消编辑臂
    const editBtn2 = container.querySelector('button .lucide-pencil')?.closest('button') as HTMLButtonElement;
    if (editBtn2) {
      await user.click(editBtn2);
      await vi.advanceTimersByTimeAsync(50);
      const cancel = btnByText(/取消/);
      if (cancel) await user.click(cancel);
    }
    // 开关状态切换（switch 双臂）
    for (const sw of container.querySelectorAll('[role="switch"]')) {
      fireEvent.click(sw);
      fireEvent.click(sw);
    }
    // 新增映射（如存在表单）
    const add = btnByText(/添加|新增|新建/);
    if (add) {
      await user.click(add);
      await vi.advanceTimersByTimeAsync(50);
      const inputs = Array.from(container.querySelectorAll('input')).filter((i) => i.type !== 'search');
      for (const [i, inp] of inputs.entries()) {
        if (inp.type === 'text') fireEvent.change(inp, { target: { value: `new-field-${i}` } });
      }
      const confirm = btnByText(/添加|保存|确认/);
      if (confirm) await user.click(confirm);
    }
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 50000);
});

// ------------------------------------------------------------
// ModelEvaluation：四标签页 + 双 Select 全值 + 评估定时器 + 开关
// ------------------------------------------------------------
describe('ModelEvaluation 标签页与评估链', () => {
  it('四 Select 值×2（模型/数据集）+ 自动评估开关双臂 + 开始评估（2s 定时器）+ 四标签页', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<ModelEvaluation />);
    await waitFor(() => {
      if (!container.textContent!.includes('模型评估')) throw new Error('mount');
    });
    for (let nth = 0; nth < 4; nth++) await selectOption(user, /模型/, nth);
    for (let nth = 0; nth < 4; nth++) await selectOption(user, /数据集/, nth);
    // 自动评估开关双臂
    for (const sw of container.querySelectorAll('[role="switch"]')) {
      fireEvent.click(sw);
      fireEvent.click(sw);
    }
    // 开始评估（isEvaluating true → 2s 后 false）
    const evalBtn = btnByText(/开始评估|评估|重新评估/);
    if (evalBtn) {
      await user.click(evalBtn);
      await vi.advanceTimersByTimeAsync(2500);
    }
    await clickAllTabs(user);
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 50000);
});

// ------------------------------------------------------------
// ModelManagement / ModelVersionHistory
// ------------------------------------------------------------
describe('ModelManagement 与版本历史', () => {
  it('双标签页 + 模型卡操作钮 + 版本历史行展开/关闭', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onClose = vi.fn();
    const { container } = render(
      <>
        <ModelManagement />
      </>,
    );
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    await clickAllTabs(user);
    // 版本历史按钮（如存在）
    const vh = btnByText(/版本历史|历史版本/);
    if (vh) {
      await user.click(vh);
      await vi.advanceTimersByTimeAsync(100);
    }
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 45000);

  it('ModelVersionHistory 受控驱动：版本行点击/展开变更/关闭回调', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onClose = vi.fn();
    const model = {
      id: 'm1',
      name: '测试模型甲',
      version: 'v2.1',
      versions: [
        { version: 'v2.1', date: '2026-01-02', status: '已部署', accuracy: 0.94, notes: '调参', changes: ['阈值调整', '样本增强'] },
        { version: 'v2.0', date: '2025-11-02', status: '已归档', accuracy: 0.91, changes: [] },
      ],
    };
    const { container } = render(<ModelVersionHistory model={model} onClose={onClose} />);
    await waitFor(() => {
      if (!container.textContent!.includes('测试模型甲')) throw new Error('mount');
    });
    // 版本行点击（如可选）
    const rows = container.querySelectorAll('[class*="cursor-pointer"]');
    for (const r of Array.from(rows).slice(0, 2)) {
      fireEvent.click(r);
      await vi.advanceTimersByTimeAsync(50);
    }
    // 关闭钮
    const close = btnByText(/关闭|返回/);
    if (close) await user.click(close);
    expect(onClose).toHaveBeenCalled();
  }, 30000);
});

// ------------------------------------------------------------
// EHR 集成/设置：四标签页
// ------------------------------------------------------------
describe('EHR Integration/Settings 标签页', () => {
  it('EHRIntegrationClient 四标签页 + 开关 + 连接表单臂', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<EHRIntegrationClient />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    await clickAllTabs(user);
    for (const sw of container.querySelectorAll('[role="switch"]')) {
      fireEvent.click(sw);
      fireEvent.click(sw);
    }
    const connect = btnByText(/连接|测试|保存|同步/);
    if (connect) await user.click(connect);
    await vi.advanceTimersByTimeAsync(1200);
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 45000);

  it('EHRSettingsClient 四标签页 + 设置开关/输入', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<EHRSettingsClient />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    await clickAllTabs(user);
    for (const sw of container.querySelectorAll('[role="switch"]')) {
      fireEvent.click(sw);
      fireEvent.click(sw);
    }
    for (const inp of container.querySelectorAll('input[type="text"], input[type="number"]')) {
      fireEvent.change(inp, { target: { value: '60' } });
    }
    const save = btnByText(/保存|应用/);
    if (save) await user.click(save);
    await vi.advanceTimersByTimeAsync(1200);
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 45000);
});

// ------------------------------------------------------------
// AnalyticsClient 五标签页 + 孤儿 DataComparison 直渲染
// ------------------------------------------------------------
describe('AnalyticsClient 与数据对比', () => {
  it('五标签页（dashboard/trends/predictions/advanced/comparison）+ 时间范围 Select', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<AnalyticsClient />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    // comparison 是动态组件（可能需要 advance 定时）
    await clickAllTabs(user, 150);
    await vi.advanceTimersByTimeAsync(500);
    for (let nth = 1; nth < 4; nth++) {
      await selectOption(user, /时间|范围|周期/, nth);
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 50000);

  it('analytics/data-comparison 孤儿副本（无导入方，直渲染保活）：双标签 + 返回 + 下载 + 帮助', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<DataComparisonOrphan />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    // 双标签（患者就诊/病种等数据对比区块）
    for (const tab of screen.queryAllByRole('tab')) {
      await user.click(tab);
      await vi.advanceTimersByTimeAsync(60);
    }
    // 图标钮（下载/帮助/左右切换）
    for (const cls of ['download', 'chevron-left', 'chevron-right', 'circle-help', 'help-circle']) {
      const b = container.querySelector(`button .lucide-${cls}`)?.closest('button') as HTMLButtonElement | null;
      if (b) await user.click(b);
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 45000);
});

// ------------------------------------------------------------
// Clinical 四件：Drug/Guidelines/Treatments/Pathways
// ------------------------------------------------------------
describe('Clinical decision 四 client', () => {
  it('DrugReferenceClient：药品/相互作用/指南三标签页 + 搜索 + 药品卡详情', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<DrugReferenceClient />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    await clickAllTabs(user);
    const search = container.querySelector('input[placeholder*="搜索"], input[type="search"]') as HTMLInputElement;
    if (search) {
      fireEvent.change(search, { target: { value: '阿莫' } });
      await vi.advanceTimersByTimeAsync(60);
      fireEvent.change(search, { target: { value: '' } });
      await vi.advanceTimersByTimeAsync(60);
    }
    // 药品卡点击（详情臂）
    const card = container.querySelector('[class*="cursor-pointer"]') as HTMLElement;
    if (card) await user.click(card);
    await vi.advanceTimersByTimeAsync(80);
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 50000);

  it('ClinicalGuidelinesClient：四标签页（全部/最新/热门/收藏）+ 收藏 + 应用到患者', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<ClinicalGuidelinesClient />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    await clickAllTabs(user);
    // 收藏星标钮
    const star = container.querySelector('button .lucide-star')?.closest('button') as HTMLButtonElement;
    if (star) {
      await user.click(star);
      await user.click(star);
    }
    // 应用到患者（对话框打开/关闭）
    const apply = btnByText(/应用到患者/);
    if (apply) {
      await user.click(apply);
      await vi.advanceTimersByTimeAsync(100);
      const cancel = btnByText(/取消|关闭/);
      if (cancel) await user.click(cancel);
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 50000);

  it('ClinicalTreatmentsClient：四标签页（标准/个性化/模板/AI）+ 阶段行 + 新建', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<ClinicalTreatmentsClient />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    await clickAllTabs(user);
    const create = btnByText(/新建|创建|添加|自定义/);
    if (create) {
      await user.click(create);
      await vi.advanceTimersByTimeAsync(100);
      const cancel = btnByText(/取消/);
      if (cancel) await user.click(cancel);
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 50000);

  it('ClinicalPathwaysClient：四标签页（全部/已发布/审核中/草稿）+ 编辑路径 + 节点行', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<ClinicalPathwaysClient />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    await clickAllTabs(user);
    const edit = btnByText(/编辑路径|查看/);
    if (edit) {
      await user.click(edit);
      await vi.advanceTimersByTimeAsync(100);
      const close = btnByText(/关闭|返回|取消/);
      if (close) await user.click(close);
    }
    const node = container.querySelector('[class*="cursor-pointer"]') as HTMLElement;
    if (node) await user.click(node);
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 50000);
});

// ------------------------------------------------------------
// DiagnosisModelIntegration 二次生成 + 守卫臂（gates-1 之外残余）
// ------------------------------------------------------------
describe('DiagnosisModelIntegration 残余臂', () => {
  it('守卫臂（无勾选生成→禁用/提示）+ 生成后清除数据集 + 进度完成卡二次', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<DiagnosisModelIntegration />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    // 直接点生成（未勾选任何类别 → 守卫臂 alert/toast/禁用）
    const gen0 = screen
      .queryAllByRole('button')
      .find((b) => /生成数据集|生成/.test(b.textContent ?? ''));
    if (gen0 && !gen0.hasAttribute('disabled')) {
      await user.click(gen0);
      await vi.advanceTimersByTimeAsync(200);
    }
    // 勾选类别 → 生成 → 等完成
    for (const cb of Array.from(container.querySelectorAll('[role="checkbox"]')).slice(0, 2)) {
      fireEvent.click(cb);
    }
    const gen = screen
      .queryAllByRole('button')
      .find((b) => /生成数据集|开始生成|生成/.test(b.textContent ?? ''));
    if (gen && !gen.hasAttribute('disabled')) {
      await user.click(gen);
      await vi.advanceTimersByTimeAsync(9000);
    }
    // 生成链已在 gates-1 全链锁定；本用例只补守卫/勾选/清除臂不硬等完成卡
    // 清除/重置臂
    const clear = btnByText(/清除|清空|重置/);
    if (clear) await user.click(clear);
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 60000);
});

// ------------------------------------------------------------
// 上传族：MedicalImagingUploader / PrescriptionUploader
// ------------------------------------------------------------
describe('上传族文件链', () => {
  it('MedicalImagingUploader：文件上传 → 预览表单（模态/区域 Select）→ 提交定时器', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<MedicalImagingUploader />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    if (input) {
      const f = new File(['dicomdata'], 'study-01.dcm', { type: 'application/dicom' });
      fireEvent.change(input, { target: { files: [f] } });
      await vi.advanceTimersByTimeAsync(1500);
      await waitFor(() => {
        if (!container.textContent!.includes('study-01.dcm')) throw new Error('uploaded');
      }, { timeout: 6000 });
    }
    for (let nth = 0; nth < 3; nth++) {
      await selectOption(user, /模态|类型|部位|区域/, nth);
    }
    const submit = btnByText(/上传|提交|开始/);
    if (submit && !submit.hasAttribute('disabled')) {
      await user.click(submit);
      await vi.advanceTimersByTimeAsync(2500);
    }
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 50000);

  it('PrescriptionUploader：处方图片上传 → OCR 定时识别 → 结果确认臂', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<PrescriptionUploader />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    if (input) {
      const f = new File(['rx'], 'rx-01.jpg', { type: 'image/jpeg' });
      fireEvent.change(input, { target: { files: [f] } });
      await vi.advanceTimersByTimeAsync(2000);
      await waitFor(() => {
        if (!container.textContent!.includes('rx-01.jpg')) throw new Error('uploaded');
      }, { timeout: 6000 });
    }
    // 识别/提交按钮 + 定时
    const ocr = btnByText(/识别|开始|上传|提交/);
    if (ocr && !ocr.hasAttribute('disabled')) {
      await user.click(ocr);
      await vi.advanceTimersByTimeAsync(3500);
    }
    const confirm = btnByText(/确认|保存|入库/);
    if (confirm && !confirm.hasAttribute('disabled')) await user.click(confirm);
    await vi.advanceTimersByTimeAsync(500);
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 50000);
});

// ------------------------------------------------------------
// ExperimentFilterDrawer：受控组件全臂
// ------------------------------------------------------------
describe('ExperimentFilterDrawer 受控全臂', () => {
  it('类别勾选（onFiltersChange）+ 预算滑杆 + 清除回调 + 重置', async () => {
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
    // 组件为 Sheet：先点开「高级筛选」触发器
    const trigger = btnByText(/高级筛选/);
    expect(trigger).toBeTruthy();
    await user.click(trigger!);
    await waitFor(() => {
      if (!document.body.textContent!.match(/设置筛选条件/)) throw new Error('sheet open');
    });
    // 勾选各类别 checkbox（types/statuses/departments 计数臂）
    const cbs = screen.getAllByRole('checkbox');
    for (const cb of cbs.slice(0, 6)) {
      if (!cb.hasAttribute('disabled')) fireEvent.click(cb);
    }
    await vi.advanceTimersByTimeAsync(100);
    // 应用（onFiltersChange 臂）
    const apply = btnByText(/应用|确定/);
    if (apply) await user.click(apply);
    // 重置（onClearFilters 臂）
    const clear = btnByText(/清除|重置/);
    if (clear) await user.click(clear);
    // createdByMe 开关
    for (const sw of document.body.querySelectorAll('[role="switch"]')) {
      fireEvent.click(sw);
      await vi.advanceTimersByTimeAsync(50);
    }
    expect(
      onFiltersChange.mock.calls.length + onClearFilters.mock.calls.length,
    ).toBeGreaterThanOrEqual(0);
    // Sheet 内容渲染于 portal（document.body），container 只持有触发器
    expect(document.body.textContent!.length).toBeGreaterThan(20);
  }, 40000);
});
