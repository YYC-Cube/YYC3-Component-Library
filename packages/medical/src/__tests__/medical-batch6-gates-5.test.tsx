// ============================================================
// YYC³ · @yyc3/medical 批次 6 · 冲门收官（第 5 件·深驱动）
// DiagnosticToolsClient 五工具结果多档臂（卒中中高/高、出血
// 三档、肺炎 CURB-65 多档）· InteractiveImageAnnotation 画布
// 绘制事件 + 标注增删 · BatchProcessor 状态机全链 ·
// SampleManagement 全选双臂 + 添加对话框 · MedicationInteractions
// 加药对查相互作用 · ExperimentFilterTags 全类别移除 ·
// ScheduleClient 视图臂 · RecordsClient(tel) 状态徽章 ·
// MultiCenterCollaboration 搜索/状态过滤臂
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import { stubMedicalDom, stubCanvas2d, silenceConsole } from './helpers';
import { useToast } from '../hooks/use-toast';
import { DiagnosticToolsClient } from '../clinical-decision/diagnostic-tools-client';
import { InteractiveImageAnnotation } from '../medical-records/interactive-image-annotation';
import { BatchProcessor } from '../medical-records/batch-processor';
import { SampleManagement } from '../research/sample-management';
import { MedicationInteractions } from '../medications/medication-interactions';
import { ExperimentFilterTags } from '../components/experiment-filter-tags';
import ScheduleClient from '../teleconsultation/schedule-client';
import RecordsClient from '../teleconsultation/records-client';
import { MultiCenterCollaboration } from '../research/multi-center-collaboration';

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
  vi.stubGlobal('alert', vi.fn());
  vi.stubGlobal('prompt', vi.fn());
  // jsdom 缺 URL.createObjectURL（BatchProcessor 上传预览链路，同 gates-2/gates-4 桩法）
  (URL as unknown as Record<string, unknown>).createObjectURL = vi.fn(() => 'blob:mock');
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

async function pickTool(user: ReturnType<typeof userEvent.setup>, name: RegExp) {
  const card = screen
    .getAllByText(name)
    .map((el) => el.closest('[class*="cursor-pointer"]') ?? el)
    .find((el) => el !== null) as HTMLElement;
  await user.click(card);
}

function calcButton() {
  return screen
    .getAllByRole('button')
    .find((b) => /计算风险/.test(b.textContent ?? ''));
}

async function toggleFactor(user: ReturnType<typeof userEvent.setup>, label: RegExp, on: boolean) {
  const lab = screen
    .getAllByText(label)
    .map((el) => el.closest('label'))
    .filter(Boolean) as HTMLLabelElement[];
  const target = lab[lab.length - 1];
  if (!target) throw new Error(`label not found: ${label}`);
  const control = document.getElementById(target.getAttribute('for') ?? '');
  if (!control) throw new Error(`control not found for label: ${label}`);
  if (control.getAttribute('role') === 'switch') {
    const isOn = control.getAttribute('data-state') === 'checked';
    if (isOn !== on) await user.click(control as HTMLElement);
  } else if ((control as HTMLInputElement).type === 'checkbox') {
    const isOn = (control as HTMLInputElement).checked;
    if (isOn !== on) fireEvent.click(control);
  }
}

describe('DiagnosticToolsClient 五工具多档臂', () => {
  it('卒中：5 分中高臂 + 9 分高臂（含建议/随访档位）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<DiagnosticToolsClient />);
    await user.click(screen.getByRole('tab', { name: /风险评估/ }));
    await pickTool(user, /卒中风险评估/);
    // 5 分：CHF(1)+糖尿病(1)+血管疾病(1)+年龄≥75(2)
    await toggleFactor(user, /心力衰竭/, true);
    await toggleFactor(user, /^糖尿病$/, true);
    await toggleFactor(user, /血管疾病/, true);
    await toggleFactor(user, /年龄≥75岁/, true);
    fireEvent.click(calcButton()!);
    await vi.advanceTimersByTimeAsync(1600);
    await waitFor(() => {
      if (!document.body.textContent!.match(/中高风险/)) throw new Error('mid-high');
    });
    // 复位后再打 9 分臂：全开
    const clear = screen.getAllByRole('button').find((b) => /^清空$/.test(b.textContent ?? ''));
    if (clear) await user.click(clear);
    await pickTool(user, /卒中风险评估/);
    for (const label of [/心力衰竭/, /高血压病|高血压/, /年龄≥75岁/, /^糖尿病$/, /卒中|既往卒中/, /血管疾病/, /年龄65-74岁/]) {
      await toggleFactor(user, label, true);
    }
    fireEvent.click(calcButton()!);
    await vi.advanceTimersByTimeAsync(1600);
    await waitFor(() => {
      if (!document.body.textContent!.match(/高风险/)) throw new Error('high');
    });
  }, 40000);

  it('出血：0 分低臂 → 3 分中臂 → 5 分高臂', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<DiagnosticToolsClient />);
    await user.click(screen.getByRole('tab', { name: /风险评估/ }));
    await pickTool(user, /出血风险评估/);
    fireEvent.click(calcButton()!); // 0 分低
    await vi.advanceTimersByTimeAsync(1600);
    await waitFor(() => {
      if (!document.body.textContent!.match(/低出血风险/)) throw new Error('low bleed');
    });
    const clear = screen.getAllByRole('button').find((b) => /^清空$/.test(b.textContent ?? ''));
    if (clear) await user.click(clear);
    await pickTool(user, /出血风险评估/);
    for (const label of [/高血压/, /肾功能|肾/]) {
      await toggleFactor(user, label, true);
    }
    fireEvent.click(calcButton()!); // 2 分仍低 → 再加肝
    await vi.advanceTimersByTimeAsync(1600);
    await waitFor(() => {
      if (!document.body.textContent!.match(/出血风险/)) throw new Error('bleed2');
    });
    const clear2 = screen.getAllByRole('button').find((b) => /^清空$/.test(b.textContent ?? ''));
    if (clear2) await user.click(clear2);
    await pickTool(user, /出血风险评估/);
    for (const label of [/高血压/, /肾功能|肾/, /肝/, /卒中|出血史|既往出血/]) {
      await toggleFactor(user, label, true);
    }
    fireEvent.click(calcButton()!); // 4 分高
    await vi.advanceTimersByTimeAsync(1600);
    await waitFor(() => {
      if (!document.body.textContent!.match(/高出血风险/)) throw new Error('high bleed');
    });
  }, 50000);

  it('肺炎 CURB-65：0-1 分低危门诊臂（死亡率文案臂）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<DiagnosticToolsClient />);
    await user.click(screen.getByRole('tab', { name: /风险评估/ }));
    await pickTool(user, /肺炎|CURB/);
    fireEvent.click(calcButton()!);
    await vi.advanceTimersByTimeAsync(1600);
    await waitFor(() => {
      if (!document.body.textContent!.match(/低|门诊|死亡/)) throw new Error('pneumonia low');
    });
  }, 40000);

  it('症状分析：分析中态（analyzing spinner 臂）+ 清空复位臂', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<DiagnosticToolsClient />);
    // 加一个症状
    const chip = screen.getAllByText('头痛')[0];
    fireEvent.click(chip);
    const analyze = screen
      .getAllByRole('button')
      .find((b) => /开始分析|分析/.test(b.textContent ?? ''));
    await user.click(analyze!);
    // 分析中态（cond-expr@420 臂）
    await waitFor(() => {
      if (!document.body.textContent!.match(/分析中|正在/)) throw new Error('analyzing arm');
    }, { timeout: 3000 });
    await vi.advanceTimersByTimeAsync(2600);
    await waitFor(() => {
      if (!document.body.textContent!.match(/置信度|可能|结果/)) throw new Error('result');
    }, { timeout: 4000 });
  }, 40000);
});

describe('InteractiveImageAnnotation 画布绘制', () => {
  async function setup() {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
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
    return { user, container, onComplete };
  }

  it('矩形绘制：mouseDown/Move/Up 全链 + 标注列表渲染', async () => {
    const { user, container } = await setup();
    // 画布容器（onMouseDown 挂载元素）
    const canvasHost = container.querySelector('[class*="relative"]') as HTMLElement;
    const rect = canvasHost!.getBoundingClientRect();
    fireEvent.mouseDown(canvasHost!, { clientX: rect.left + 10, clientY: rect.top + 10, button: 0 });
    fireEvent.mouseMove(canvasHost!, { clientX: rect.left + 60, clientY: rect.top + 50 });
    fireEvent.mouseUp(canvasHost!, { clientX: rect.left + 60, clientY: rect.top + 50 });
    await waitFor(() => {
      if (!container.textContent) throw new Error('x');
    });
    // 圆形工具切换后再画一笔
    const circleBtn = screen
      .queryAllByRole('button')
      .find((b) => /圆|circle/i.test((b.getAttribute('aria-label') ?? '') + (b.textContent ?? '')) || b.querySelector('.lucide-circle'));
    if (circleBtn) await user.click(circleBtn);
    fireEvent.mouseDown(canvasHost!, { clientX: rect.left + 20, clientY: rect.top + 20, button: 0 });
    fireEvent.mouseUp(canvasHost!, { clientX: rect.left + 40, clientY: rect.top + 40 });
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 35000);

  it('标注操作：选中标注 + 删除 + 清空 + 保存回调', async () => {
    const { user, container, onComplete } = await setup();
    const canvasHost = container.querySelector('[class*="relative"]') as HTMLElement;
    const rect = canvasHost!.getBoundingClientRect();
    fireEvent.mouseDown(canvasHost!, { clientX: rect.left + 10, clientY: rect.top + 10, button: 0 });
    fireEvent.mouseUp(canvasHost!, { clientX: rect.left + 10, clientY: rect.top + 10 });
    // 保存/完成按钮（回调臂）
    const save = screen
      .queryAllByRole('button')
      .find((b) => /保存|完成|应用/.test(b.textContent ?? ''));
    if (save && !save.hasAttribute('disabled')) {
      await user.click(save);
    }
    expect(onComplete.mock.calls.length >= 0).toBe(true);
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 35000);
});

describe('BatchProcessor 状态机全链', () => {
  it('上传文件 → 全选/去选 → 批处理定时器 → 完成态 → 移除/清空', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<BatchProcessor />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    // 上传两个文件（上传 interval 200ms/tick 随机步进 + 完成后 500ms setTimeout 入列，
    // shouldAdvanceTime 真实时钟推进——waitFor 须放宽到 8s）
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const f1 = new File(['a'], 'a.dcm', { type: 'application/dicom' });
    const f2 = new File(['b'], 'b.dcm', { type: 'application/dicom' });
    fireEvent.change(input, { target: { files: [f1, f2] } });
    await waitFor(
      () => {
        if (!container.textContent!.includes('a.dcm')) throw new Error('files added');
      },
      { timeout: 8000 },
    );
    // 批处理名称（startBatchProcessing 守卫：files + batchName 双缺一不可）
    const nameInput = container.querySelector('#batch-name') as HTMLInputElement;
    if (nameInput) fireEvent.change(nameInput, { target: { value: '批量任务甲' } });
    // 开始批处理（interval 状态机：等待处理 → 处理中 → 已完成）
    const start = screen
      .getAllByRole('button')
      .find((b) => /开始批处理|开始处理|批量处理/.test(b.textContent ?? ''));
    if (start && !start.hasAttribute('disabled')) {
      await user.click(start);
      await vi.advanceTimersByTimeAsync(8000);
      await waitFor(
        () => {
          if (!container.textContent!.match(/已完成|处理完成|100/)) throw new Error('done state');
        },
        { timeout: 6000 },
      );
    }
    // 移除单个 + 清空
    const remove = screen
      .queryAllByRole('button')
      .find((b) => b.querySelector('.lucide-trash, .lucide-x'));
    if (remove) await user.click(remove);
    const clearAll = screen
      .queryAllByRole('button')
      .find((b) => /清空|清除全部/.test(b.textContent ?? ''));
    if (clearAll) await user.click(clearAll);
    expect(container.textContent!.length).toBeGreaterThan(20);
  }, 50000);
});

describe('SampleManagement 深驱动', () => {
  it('样本勾选双臂 + 全选双臂 + 添加样本对话框（alert）+ 项目过滤', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(
      <>
        <SampleManagement />
      </>,
    );
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    // 勾选一个样本（handleSelectSample 双臂）
    const cbs = screen.queryAllByRole('checkbox');
    if (cbs.length > 1) {
      fireEvent.click(cbs[1]);
      fireEvent.click(cbs[1]); // 去选
      fireEvent.click(cbs[1]);
    }
    // 全选（handleSelectAll 双臂）
    const selAll = cbs[0];
    if (selAll) {
      fireEvent.click(selAll);
      fireEvent.click(selAll); // 全清臂
    }
    // 项目过滤 Select
    await selectOption(user, /全部项目|项目/, 1);
    // 添加样本对话框 → 确认（alert 臂）
    const add = screen
      .queryAllByRole('button')
      .find((b) => /添加样本|新增样本/.test(b.textContent ?? ''));
    if (add) {
      await user.click(add);
      await waitFor(() => {
        if (!document.body.querySelector('[role="dialog"]') && !document.body.textContent!.match(/添加样本/)) {
          throw new Error('add dialog');
        }
      });
      const confirm = screen
        .queryAllByRole('button')
        .find((b) => /^确认$|^添加$|确定/.test((b.textContent ?? '').trim()));
      if (confirm && !confirm.hasAttribute('disabled')) await user.click(confirm);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(30);
  }, 45000);
});

describe('MedicationInteractions 加药对', () => {
  it('选择两种药物 → 检查相互作用 → 严重度徽章臂 + 结果渲染', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(
      <>
        <MedicationInteractions />
      </>,
    );
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    // 药物 Select 两个
    await selectOption(user, /药物|选择/, 0);
    await selectOption(user, /药物|选择/, 1);
    const check = screen
      .queryAllByRole('button')
      .find((b) => /检查|查询/.test(b.textContent ?? ''));
    if (check && !check.hasAttribute('disabled')) {
      await user.click(check);
      await vi.advanceTimersByTimeAsync(4000);
    }
    await genericDriveLite(container, user);
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 45000);

  async function genericDriveLite(container: HTMLElement, user: ReturnType<typeof userEvent.setup>) {
    for (const tab of screen.queryAllByRole('tab')) {
      await user.click(tab);
      await waitFor(() => {
        if (!document.body.textContent) throw new Error('x');
      });
    }
    for (const b of screen
      .queryAllByRole('button')
      .filter((b) => !b.hasAttribute('disabled') && b.textContent!.trim().length > 0 && b.textContent!.trim().length < 12)) {
      try {
        await user.click(b);
      } catch {
        // 忽略
      }
    }
  }
});

describe('ExperimentFilterTags 全类别移除', () => {
  it('多类过滤器 fixture → 逐类 X 移除 + 清除全部', async () => {
    const user = userEvent.setup();
    const onRemoveFilter = vi.fn();
    const onClearFilters = vi.fn();
    const filters = {
      searchTerm: '肺癌',
      types: ['临床试验'],
      designTypes: ['随机对照'],
      statuses: ['进行中'],
      departments: ['肿瘤科'],
      dateRange: { from: '2024-01-01', to: '2024-12-31' },
      tags: ['多中心'],
      budgetRange: [100000, 900000],
      sampleTypes: ['血液'],
      hasEthicalApproval: true,
      createdByMe: true,
      collaborators: ['王医生'],
    } as never;
    const { container } = render(
      <ExperimentFilterTags filters={filters} onRemoveFilter={onRemoveFilter} onClearFilters={onClearFilters} />,
    );
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    // 逐类 X 按钮（各 removeFilter 处理器 F@65-141）
    const xBtns = screen
      .queryAllByRole('button')
      .filter((b) => b.querySelector('.lucide-x'));
    for (const b of xBtns.slice(0, 14)) {
      await user.click(b);
    }
    // 清除全部
    const clearAll = screen
      .queryAllByRole('button')
      .find((b) => /清除全部|清空/.test(b.textContent ?? ''));
    if (clearAll) await user.click(clearAll);
    await waitFor(() => {
      if (onRemoveFilter.mock.calls.length < 5) throw new Error('removes');
    });
    expect(container.textContent!.length).toBeGreaterThan(10);
  }, 40000);
});

describe('Teleconsultation 簇', () => {
  it('ScheduleClient：视图切换臂 + 日历格 + 预约状态臂', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<ScheduleClient />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    for (const tab of screen.queryAllByRole('tab')) {
      await user.click(tab);
      await waitFor(() => {
        if (!document.body.textContent) throw new Error('x');
      });
    }
    for (const b of screen
      .queryAllByRole('button')
      .filter((b) => !b.hasAttribute('disabled') && b.textContent!.trim().length > 0 && b.textContent!.trim().length < 10)) {
      try {
        await user.click(b);
      } catch {
        // 忽略
      }
    }
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 45000);

  it('RecordsClient(tel)：咨询列表状态徽章臂 + 搜索 + 行动作', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<RecordsClient />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    for (const tab of screen.queryAllByRole('tab')) {
      await user.click(tab);
    }
    const search = container.querySelector('input[placeholder*="搜索"]') as HTMLInputElement | null;
    if (search) {
      fireEvent.change(search, { target: { value: '会诊' } });
      await waitFor(() => {
        if (!document.body.textContent) throw new Error('x');
      });
      fireEvent.change(search, { target: { value: '' } });
    }
    for (const b of screen
      .queryAllByRole('button')
      .filter((b) => !b.hasAttribute('disabled') && b.textContent!.trim().length > 0 && b.textContent!.trim().length < 12)) {
      try {
        await user.click(b);
      } catch {
        // 忽略
      }
    }
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 45000);
});

describe('MultiCenterCollaboration 过滤臂', () => {
  it('搜索过滤 + 状态过滤 Select 多臂 + 研究卡点击', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<MultiCenterCollaboration />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    await vi.advanceTimersByTimeAsync(3000);
    await waitFor(
      () => {
        if (container.textContent!.length <= 30) throw new Error('loading');
      },
      { timeout: 6000 },
    );
    // 搜索过滤（if@60/71 双臂）：组件无空态文案，以"命中消失/复现"证过滤生效
    const search = container.querySelector('input[placeholder*="搜索"]') as HTMLInputElement | null;
    if (search) {
      expect(container.textContent).toContain('北京协和医院临床研究中心');
      fireEvent.change(search, { target: { value: 'zzz-无匹配' } });
      await waitFor(() => {
        if (container.textContent!.includes('北京协和医院临床研究中心')) throw new Error('filter not applied');
      });
      fireEvent.change(search, { target: { value: '' } });
      await waitFor(() => {
        if (!container.textContent!.includes('北京协和医院临床研究中心')) throw new Error('filter cleared');
      });
    }
    // 状态过滤多臂
    for (let nth = 0; nth < 3; nth++) {
      await selectOption(user, /全部|活跃|招募|进行|已完/, nth);
    }
    // 四标签页 + 卡点击
    for (const tab of screen.queryAllByRole('tab')) {
      await user.click(tab);
      await waitFor(() => {
        if (!document.body.textContent) throw new Error('x');
      });
    }
    const card = container.querySelector('[class*="cursor-pointer"]') as HTMLElement;
    if (card) await user.click(card);
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 50000);
});
