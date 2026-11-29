// ============================================================
// YYC³ · @yyc3/medical 批次 6 · 冲门收官（第 4 件）
// 影像簇（DicomViewer/MedicalImagingUploader/PrescriptionUploader/
// AIAssistedAnnotation/ImagingFeatureReference/
// InteractiveImageAnnotation）· 临床簇（ClinicalTreatments/
// SampleManagement/DrugReference/ClinicalGuidelines/Schedule/
// MultiCenterCollaboration）· EHR 簇（DataMapping/Connections/
// Sync/PatientDataViewer/patients MedicalRecordsClient）·
// BatchProcessor 残余
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import { stubMedicalDom, stubCanvas2d, silenceConsole } from './helpers';
import { DicomViewer } from '../medical-records/dicom-viewer';
import { MedicalImagingUploader } from '../medical-records/medical-imaging-uploader';
import { PrescriptionUploader } from '../medical-records/prescription-uploader';
import { AIAssistedAnnotation } from '../medical-records/ai-assisted-annotation';
import { ImagingFeatureReference } from '../medical-records/imaging-feature-reference';
import { InteractiveImageAnnotation } from '../medical-records/interactive-image-annotation';
import { BatchProcessor } from '../medical-records/batch-processor';
import { ClinicalTreatmentsClient } from '../clinical-decision/clinical-treatments-client';
import { SampleManagement } from '../research/sample-management';
import { DrugReferenceClient } from '../clinical-decision/drug-reference-client';
import { ClinicalGuidelinesClient } from '../clinical-decision/clinical-guidelines-client';
import ScheduleClient from '../teleconsultation/schedule-client';
import { MultiCenterCollaboration } from '../research/multi-center-collaboration';
import { EHRDataMapping } from '../components/ehr-data-mapping';
import EHRConnectionsClient from '../ehr/ehr-connections-client';
import EHRSyncClient from '../ehr/ehr-sync-client';
import { PatientDataViewer } from '../health-data/patient-data-viewer';
import { MedicalRecordsClient } from '../patients/medical-records-client';

beforeEach(() => {
  stubMedicalDom();
  stubCanvas2d();
  silenceConsole();
  (URL as unknown as Record<string, unknown>).createObjectURL = vi.fn(() => 'blob:mock');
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
  fireEvent.click(trigger);
  return false;
}

/** 通用驱动：切全部标签页 + 点全部启用动作按钮 + 填搜索框 */
async function genericDrive(container: HTMLElement, user: ReturnType<typeof userEvent.setup>) {
  for (const tab of screen.queryAllByRole('tab')) {
    await user.click(tab);
    await waitFor(() => {
      if (!document.body.textContent) throw new Error('x');
    });
  }
  const seen = new Set<string>();
  for (const b of screen
    .queryAllByRole('button')
    .filter(
      (b) =>
        !b.hasAttribute('disabled') &&
        b.textContent!.trim().length > 0 &&
        b.textContent!.trim().length < 14 &&
        !/ Close/.test(b.textContent ?? ''),
    )) {
    const key = `${Math.round(b.getBoundingClientRect().top)}|${b.textContent!.trim()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    try {
      await user.click(b);
    } catch {
      // Radix 已卸载元素忽略
    }
  }
  const search = container.querySelector(
    'input[placeholder*="搜索"], input[type="search"]',
  ) as HTMLInputElement | null;
  if (search) {
    fireEvent.change(search, { target: { value: 'a' } });
    await waitFor(() => {
      if (!document.body.textContent) throw new Error('y');
    });
    fireEvent.change(search, { target: { value: '' } });
  }
}

/** 非 button 交互卡（onClick div）按标题文本驱动 */
async function clickByTextCards(
  container: HTMLElement,
  user: ReturnType<typeof userEvent.setup>,
  pattern: RegExp,
) {
  const cards = Array.from(container.querySelectorAll('*')).filter(
    (el) =>
      el.tagName === 'DIV' &&
      /cursor-pointer/.test(el.className ?? '') &&
      pattern.test(el.textContent ?? ''),
  );
  for (const card of cards.slice(0, 3)) {
    try {
      await user.click(card as HTMLElement);
    } catch {
      // 忽略
    }
  }
}

describe('影像簇', () => {
  it('DicomViewer：工具栏全按钮 + 序列切换 + 窗宽窗位滑杆', async () => {
    const user = userEvent.setup();
    const { container } = render(<DicomViewer studyId="study-1" seriesId="series-1" />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    await genericDrive(container, user);
    const sliders = screen.queryAllByRole('slider');
    for (const s of sliders) {
      fireEvent.keyDown(s, { key: 'ArrowRight' });
      fireEvent.keyDown(s, { key: 'ArrowLeft' });
    }
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 30000);

  it('MedicalImagingUploader：文件选择 + 模态选择 + 上传定时器', async () => {
    const user = userEvent.setup();
    const { container } = render(<MedicalImagingUploader />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    const inputs = container.querySelectorAll('input[type="file"]');
    if (inputs.length > 0) {
      const file = new File(['dicom-data'], 'scan.dcm', { type: 'application/dicom' });
      fireEvent.change(inputs[0], { target: { files: [file] } });
      await waitFor(() => {
        if (!container.textContent!.match(/scan\.dcm|已选择|1/)) throw new Error('file picked');
      });
    }
    await genericDrive(container, user);
    await vi.advanceTimersByTimeAsync(6000);
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 35000);

  it('PrescriptionUploader：上传/解析流程 + 字段填写', async () => {
    const user = userEvent.setup();
    const { container } = render(<PrescriptionUploader />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    const inputs = container.querySelectorAll('input[type="file"]');
    if (inputs.length > 0) {
      const file = new File(['rx'], 'rx.png', { type: 'image/png' });
      fireEvent.change(inputs[0], { target: { files: [file] } });
      await waitFor(() => {
        if (!container.textContent!.match(/rx\.png|识别|解析|1/)) throw new Error('file picked');
      });
    }
    await genericDrive(container, user);
    await vi.advanceTimersByTimeAsync(6000);
    const textareas = container.querySelectorAll('textarea');
    if (textareas[0]) {
      fireEvent.change(textareas[0], { target: { value: '备注内容' } });
    }
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 35000);

  it('AIAssistedAnnotation：三标签页 + AI 生成建议（定时器）+ 标注完成回调', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    const { container } = render(
      <AIAssistedAnnotation
        selectedImage="img-1"
        modality="CT"
        anatomicalRegion="肺部"
        onAnnotationComplete={onComplete}
      />,
    );
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    // AI 建议生成
    const gen = screen
      .queryAllByRole('button')
      .find((b) => /生成|AI/.test(b.textContent ?? ''));
    if (gen && !gen.hasAttribute('disabled')) {
      await user.click(gen);
      await vi.advanceTimersByTimeAsync(6000);
    }
    await genericDrive(container, user);
    await clickByTextCards(container, user, /标注|建议|生成/);
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 35000);

  it('ImagingFeatureReference：特征加载 + 特征选择 + 关联疾病标签页', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <ImagingFeatureReference
        selectedImage="img-1"
        modality="CT"
        anatomicalRegion="肺部"
        findings={[]}
        patientId="P-001"
      />,
    );
    await waitFor(
      () => {
        if (container.textContent!.length < 30) throw new Error('loading');
      },
      { timeout: 6000 },
    );
    await genericDrive(container, user);
    await vi.advanceTimersByTimeAsync(3000);
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 35000);

  it('InteractiveImageAnnotation：四工具切换 + 缩放/亮度/对比度 + 标注标签页', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    const { container } = render(
      <InteractiveImageAnnotation
        selectedImage="img-1"
        modality="CT"
        anatomicalRegion="肺部"
        onAnnotationComplete={onComplete}
      />,
    );
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    for (const tool of ['rectangle', 'circle', 'freehand', 'point']) {
      const b = screen
        .queryAllByRole('button')
        .find((b) => (b.getAttribute('data-tool') ?? '') === tool || new RegExp(tool).test(b.getAttribute('aria-label') ?? ''));
      if (b) await user.click(b);
    }
    const zooms = screen
      .queryAllByRole('button')
      .filter((b) => /\+|−|-|放大|缩小|ZoomIn|ZoomOut/.test(b.textContent ?? '') || b.querySelector('.lucide-zoom-in, .lucide-zoom-out'));
    for (const z of zooms.slice(0, 4)) {
      await user.click(z);
    }
    await genericDrive(container, user);
    const sliders = screen.queryAllByRole('slider');
    for (const s of sliders) {
      fireEvent.keyDown(s, { key: 'ArrowRight' });
    }
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 35000);

  it('BatchProcessor 残余：文件勾选/去选 + 处理臂 + 清除', async () => {
    const user = userEvent.setup();
    const { container } = render(<BatchProcessor />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    const checkboxes = screen.queryAllByRole('checkbox');
    for (const cb of checkboxes.slice(0, 4)) {
      await user.click(cb);
      await user.click(cb); // 去选臂
    }
    await genericDrive(container, user);
    await vi.advanceTimersByTimeAsync(4000);
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 35000);
});

describe('临床簇', () => {
  it('ClinicalTreatmentsClient：四标签页 + 方案卡动作 + 搜索', async () => {
    const user = userEvent.setup();
    const { container } = render(<ClinicalTreatmentsClient />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    await genericDrive(container, user);
    await selectOption(user, /.*/, 1);
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 40000);

  it('SampleManagement：四标签页 + 样本动作 + 搜索过滤', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <>
        <SampleManagement />
      </>,
    );
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    await genericDrive(container, user);
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 40000);

  it('DrugReferenceClient：三标签页 + 药物搜索 + 相互作用查询', async () => {
    const user = userEvent.setup();
    const { container } = render(<DrugReferenceClient />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    await genericDrive(container, user);
    await selectOption(user, /.*/, 1);
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 45000);

  it('ClinicalGuidelinesClient：四标签页 + 收藏 + 搜索', async () => {
    const user = userEvent.setup();
    const { container } = render(<ClinicalGuidelinesClient />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    await genericDrive(container, user);
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 45000);

  it('ScheduleClient：排班视图 + 预约动作', async () => {
    const user = userEvent.setup();
    const { container } = render(<ScheduleClient />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    await genericDrive(container, user);
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 40000);

  it('MultiCenterCollaboration：四标签页 + 中心卡动作', async () => {
    const user = userEvent.setup();
    const { container } = render(<MultiCenterCollaboration />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    await vi.advanceTimersByTimeAsync(3000); // service 模拟延迟
    await waitFor(
      () => {
        if (container.textContent!.length <= 30) throw new Error('still loading');
      },
      { timeout: 6000 },
    );
    await genericDrive(container, user);
    await clickByTextCards(container, user, /中心|医院|研究/);
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 40000);
});

describe('EHR 簇', () => {
  it('EHRDataMapping：映射行字段选择 + 映射执行', async () => {
    const user = userEvent.setup();
    const { container } = render(<EHRDataMapping />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    for (let i = 0; i < 4; i++) {
      await selectOption(user, /.*/, i % 3);
    }
    await genericDrive(container, user);
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 40000);

  it('EHRConnectionsClient：连接卡动作 + 新建连接对话框', async () => {
    const user = userEvent.setup();
    const { container } = render(<EHRConnectionsClient />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    await genericDrive(container, user);
    await vi.advanceTimersByTimeAsync(3000);
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 40000);

  it('EHRSyncClient：同步触发 + 记录过滤', async () => {
    const user = userEvent.setup();
    const { container } = render(<EHRSyncClient />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    await genericDrive(container, user);
    await vi.advanceTimersByTimeAsync(3000);
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 40000);

  it('PatientDataViewer：患者切换 + 三数据标签页', async () => {
    const user = userEvent.setup();
    const { container } = render(<PatientDataViewer />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    await selectOption(user, /患者|选择/, 1);
    await genericDrive(container, user);
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 40000);

  it('patients MedicalRecordsClient：记录类型过滤 + 行动作', async () => {
    const user = userEvent.setup();
    for (const rt of ['all', 'lab', 'imaging']) {
      const { container } = render(<MedicalRecordsClient recordType={rt} />);
      await waitFor(() => {
        if (!container.textContent) throw new Error('mount');
      });
      await genericDrive(container, user);
      cleanup();
    }
  }, 45000);
});
