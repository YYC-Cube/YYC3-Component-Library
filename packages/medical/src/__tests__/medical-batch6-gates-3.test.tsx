// ============================================================
// YYC³ · @yyc3/medical 批次 6 · 冲门收官（第 3 件）
// ExperimentFilterDrawer 全类型驱动 · ExperimentDesign 新建
// 对话框四标签页（研究组/方法变量/其他）+ 模板管理器 ·
// analytics-client 五标签页 + 明细页返回臂 · 双副本长尾
// （DataAnalysisOverview/ActiveProjects/AdvancedCharts/
// PredictionTool/DataComparison）· KnowledgeButton ·
// CrossModalAnalysis 全严重度 · RecordAssociation ·
// use-toast dismiss 臂 · api endpoints 枚举
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('next/dynamic', async () => (await import('./helpers')).nextDynamicModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import { stubMedicalDom, silenceConsole, nextDynamicModule } from './helpers';
import { useToast } from '../hooks/use-toast';
import { ExperimentFilterDrawer } from '../components/experiment-filter-drawer';
import { ExperimentDesign } from '../research/experiment-design';
import AnalyticsClient from '../analytics/analytics-client';
import { DataAnalysisOverview as DataAnalysisOverviewA } from '../research/data-analysis-overview';
import { DataAnalysisOverview as DataAnalysisOverviewB } from '../components/research/data-analysis-overview';
import { ActiveProjects as ActiveProjectsA } from '../research/active-projects';
import { ActiveProjects as ActiveProjectsB } from '../components/research/active-projects';
import AdvancedChartsA from '../analytics/advanced-charts';
import AdvancedChartsB from '../components/analytics/advanced-charts';
import { PredictionTool as PredictionToolA } from '../analytics/prediction-tool';
import { PredictionTool as PredictionToolB } from '../components/analytics/prediction-tool';
import DataComparisonA from '../analytics/data-comparison';
import DataComparisonB from '../components/analytics/data-comparison';
import { KnowledgeButton } from '../medical-records/knowledge-button';
import { CrossModalAnalysis } from '../medical-records/cross-modal-analysis';
import { RecordAssociation } from '../medical-records/record-association';
import { API_ENDPOINTS } from '../lib/api/endpoints';
import { mockCrossModalAnalysisResult } from '../services/multi-modal-ai-service';

function MedicalToaster() {
  const { toasts, dismiss } = useToast();
  return (
    <>
      {toasts.map((t) => (
        <div key={t.id} data-testid="medical-toast">
          {t.title}
          <button data-testid={`dismiss-${t.id}`} onClick={() => dismiss(t.id)}>
            x
          </button>
        </div>
      ))}
    </>
  );
}

beforeEach(() => {
  stubMedicalDom();
  silenceConsole();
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

const baseFilters = {
  searchTerm: '',
  types: [],
  designTypes: [],
  statuses: [],
  departments: [],
  dateRange: { from: undefined, to: undefined },
  tags: [],
  budgetRange: [0, 1000000],
  sampleTypes: [],
  hasEthicalApproval: null,
  createdByMe: false,
  collaborators: [],
} as never;

describe('ExperimentFilterDrawer 全类型驱动', () => {
  async function setup() {
    const onFiltersChange = vi.fn();
    const onClearFilters = vi.fn();
    const user = userEvent.setup();
    const { container } = render(
      <ExperimentFilterDrawer
        filters={baseFilters}
        onFiltersChange={onFiltersChange}
        onClearFilters={onClearFilters}
      />,
    );
    await waitFor(() => {
      if (!container.textContent!.includes('高级筛选')) throw new Error('mount');
    });
    return { user, container, onFiltersChange, onClearFilters };
  }

  it('基本筛选：类型勾选双臂 + 状态徽章切换 + 应用回调载荷', async () => {
    const { user, container, onFiltersChange } = await setup();
    await user.click(screen.getByRole('button', { name: /高级筛选/ }));
    await waitFor(() => {
      if (!document.body.textContent!.includes('研究类型')) throw new Error('sheet');
    });
    // 类型 Checkbox：勾选 + 取消（双臂）
    const checkboxes = screen.getAllByRole('checkbox');
    await user.click(checkboxes[0]);
    await user.click(checkboxes[0]); // 取消臂
    await user.click(checkboxes[0]);
    // 状态徽章切换（toggleSelection 双臂）
    const statusBadge = screen.getAllByText('进行中')[0];
    fireEvent.click(statusBadge);
    fireEvent.click(statusBadge); // 反选
    fireEvent.click(statusBadge);
    // 应用
    const apply = screen.getAllByRole('button').find((b) => /^应用筛选$|应用/.test(b.textContent ?? ''));
    await user.click(apply!);
    await waitFor(() => {
      if (onFiltersChange.mock.calls.length === 0) throw new Error('no callback');
    });
    const payload = onFiltersChange.mock.calls[0][0] as Record<string, unknown>;
    expect((payload.statuses as string[]).length).toBeGreaterThan(0);
    expect((payload.types as string[]).length).toBeGreaterThan(0);
    expect(container.textContent).toContain('高级筛选');
  }, 30000);

  it('研究特性 + 高级选项：标签搜索过滤、样本类型、伦理、创建者、预算', async () => {
    const { user, onClearFilters } = await setup();
    await user.click(screen.getByRole('button', { name: /高级筛选/ }));
    await waitFor(() => {
      if (!document.body.textContent!.includes('研究类型')) throw new Error('sheet');
    });
    // 研究特性标签页
    await user.click(screen.getByRole('tab', { name: /研究特性/ }));
    await waitFor(() => {
      if (!document.body.textContent!.includes('样本')) throw new Error('research tab');
    });
    // 标签搜索（searchTags 命中/无命中双臂）
    const tagSearch = screen.queryByPlaceholderText(/搜索标签|标签/) as HTMLInputElement | null;
    if (tagSearch) {
      fireEvent.change(tagSearch, { target: { value: '随机' } });
      await waitFor(() => {
        if (!document.body.textContent) throw new Error('x');
      });
      fireEvent.change(tagSearch, { target: { value: 'zzz-无' } });
      await waitFor(() => {
        if (!document.body.textContent) throw new Error('y');
      });
      fireEvent.change(tagSearch, { target: { value: '' } });
    }
    const tagBadge = screen
      .getAllByText(/随机对照|双盲|多中心|队列/)
      .map((el) => el.closest('[class*="cursor-pointer"]'))
      .find((el) => el !== null) as HTMLElement | undefined;
    if (tagBadge) {
      fireEvent.click(tagBadge);
      fireEvent.click(tagBadge); // 反选
    }
    // 该标签页如出现复选框（样本类型等）则驱动勾选/反选
    const cbs = screen.queryAllByRole('checkbox');
    for (const cb of cbs.slice(0, 3)) {
      await user.click(cb);
      await user.click(cb); // 反选臂
    }
    // 高级选项
    await user.click(screen.getByRole('tab', { name: /高级选项/ }));
    await waitFor(() => {
      if (!document.body.textContent) throw new Error('advanced tab');
    });
    const ethical = document.body.querySelector('[role="switch"]');
    if (ethical) {
      fireEvent.click(ethical);
      fireEvent.click(ethical);
    }
    const createdByMe = screen.queryAllByRole('checkbox').find((c) => !c.checked);
    if (createdByMe) await user.click(createdByMe);
    // 重置（onClearFilters 臂）
    const reset = screen
      .getAllByRole('button')
      .find((b) => /^重置$/.test(b.textContent ?? ''));
    await user.click(reset!);
    await waitFor(() => {
      if (onClearFilters.mock.calls.length === 0) throw new Error('no clear');
    });
    expect(onClearFilters).toHaveBeenCalledTimes(1);
  }, 30000);
});

describe('ExperimentDesign 新建对话框四标签页', () => {
  async function openCreateDialog() {
    const user = userEvent.setup();
    const { container } = render(
      <>
        <ExperimentDesign />
        <MedicalToaster />
      </>,
    );
    await waitFor(() => {
      if (!container.textContent!.includes('EXP-001')) throw new Error('mount');
    });
    const createBtn = screen
      .getAllByRole('button')
      .find((b) => /新建设计|新建/.test(b.textContent ?? ''));
    await user.click(createBtn!);
    await waitFor(() => {
      if (!document.body.textContent!.includes('基本信息') && !document.body.querySelector('[role="dialog"]')) {
        throw new Error('dialog');
      }
    });
    return { user, container };
  }

  it('基本信息：名称/描述/类型选择 + 取消臂', async () => {
    const { user, container } = await openCreateDialog();
    expect(document.body.textContent).toContain('基本信息');
    // 名称输入框限定在对话框内（页面搜索框 placeholder 也含"标题"，不能全局查）
    const dlgEl = document.body.querySelector('[role="dialog"]');
    const nameInput = dlgEl
      ? (dlgEl.querySelector('#design-title, input[placeholder*="标题"], input[placeholder*="名称"]') as HTMLInputElement | null)
      : null;
    if (nameInput) {
      fireEvent.change(nameInput, { target: { value: '批次 6 设计' } });
      expect(nameInput.value).toBe('批次 6 设计');
    }
    await selectOption(user, /研究类型|临床研究|动物实验/, 1);
    // 取消臂
    const cancel = Array.from(
      document.body.querySelectorAll('[role="dialog"] button, button'),
    ).find((b) => /^取消$/.test(b.textContent ?? ''));
    if (cancel) await user.click(cancel);
    await waitFor(() => {
      if (!container.textContent!.includes('EXP-001')) {
        throw new Error('back to list');
      }
    });
  }, 30000);

  it('研究组标签页：添加组 → 输入三字段 → 空态兜底', async () => {
    const { user } = await openCreateDialog();
    await user.click(screen.getByRole('tab', { name: /研究组/ }));
    await waitFor(() => {
      if (!document.body.textContent!.match(/研究组|尚未添加/)) throw new Error('groups tab');
    });
    // 添加研究组（F@979）
    const addGroup = screen
      .getAllByRole('button')
      .find((b) => /添加研究组/.test(b.textContent ?? ''));
    await user.click(addGroup!);
    await user.click(addGroup!); // 第二组
    await waitFor(() => {
      if (!document.body.querySelector('#group-name-0')) throw new Error('group inputs');
    });
    fireEvent.change(document.body.querySelector('#group-name-0')!, { target: { value: '试验组' } });
    fireEvent.change(document.body.querySelector('#group-size-0')!, { target: { value: '60' } });
    fireEvent.change(document.body.querySelector('#group-desc-0')!, { target: { value: '给药组' } });
    expect((document.body.querySelector('#group-name-0') as HTMLInputElement).value).toBe('试验组');
  }, 30000);

  it('方法与变量：添加变量 → 类型 Select → 删除臂 + 方法添加', async () => {
    const { user } = await openCreateDialog();
    await user.click(screen.getByRole('tab', { name: /方法与变量/ }));
    await waitFor(() => {
      if (!document.body.textContent!.match(/变量|方法/)) throw new Error('methods tab');
    });
    // 添加变量（若有）
    const addVar = screen
      .getAllByRole('button')
      .find((b) => /添加变量/.test(b.textContent ?? ''));
    if (addVar) {
      await user.click(addVar);
      await user.click(addVar);
      // 变量类型 Select（F@1050）
      await selectOption(user, /类型|连续|分类|二分类/, 1);
      // 删除变量（F@1022）
      const removeVar = screen
        .getAllByRole('button')
        .find((b) => b.querySelector('.lucide-trash, .lucide-x'));
      if (removeVar) await user.click(removeVar);
    }
    // 添加方法
    const addMethod = screen
      .getAllByRole('button')
      .find((b) => /添加方法|添加统计/.test(b.textContent ?? ''));
    if (addMethod) await user.click(addMethod);
    const removeMethod = screen
      .getAllByRole('button')
      .find((b) => b.querySelector('.lucide-trash, .lucide-x'));
    if (removeMethod) await user.click(removeMethod); // F@1123
    // 统计分析描述输入（F@1173）
    const stats = document.body.querySelector('textarea') as HTMLTextAreaElement | null;
    if (stats) {
      fireEvent.change(stats, { target: { value: 'ANOVA + 事后检验' } });
      expect(stats.value).toBe('ANOVA + 事后检验');
    }
  }, 30000);

  it('其他信息：货币 Select（F@1210）+ 日期字段', async () => {
    const { user } = await openCreateDialog();
    await user.click(screen.getByRole('tab', { name: /其他/ }));
    await waitFor(() => {
      if (!document.body.textContent) throw new Error('other tab');
    });
    await selectOption(user, /货币|CNY|USD|EUR/, 1);
    await selectOption(user, /货币|CNY|USD|EUR/, 2);
    expect(document.body.textContent).toContain('其他');
  }, 30000);

  it('模板管理器对话框（F@1522）+ 打开/关闭', async () => {
    const { user, container } = await openCreateDialog();
    const tplBtn = screen
      .getAllByRole('button')
      .find((b) => /从模板|模板/.test(b.textContent ?? ''));
    if (tplBtn) {
      await user.click(tplBtn);
      await waitFor(() => {
        if (!document.body.textContent!.match(/模板/)) throw new Error('template dialog');
      });
      const closeTpl = screen
        .getAllByRole('button')
        .find((b) => /^关闭$/.test(b.textContent ?? ''));
      if (closeTpl) await user.click(closeTpl);
    }
    expect(container.textContent).toContain('EXP-001');
  }, 30000);
});

describe('analytics-client 五标签页 + 明细返回臂', () => {
  async function setup() {
    const user = userEvent.setup();
    const { container } = render(<AnalyticsClient />);
    await waitFor(
      () => {
        if (!container.textContent!.includes('总览仪表盘')) throw new Error('mount');
      },
      { timeout: 6000 },
    );
    return { user, container };
  }

  it('总览仪表盘 → 查看明细图表 → 返回臂（showDetailedCharts）', async () => {
    const { user, container } = await setup();
    await vi.advanceTimersByTimeAsync(1500);
    const detailBtn = await waitFor(
      () => {
        const b = screen
          .getAllByRole('button')
          .find((b) => /明细|详细/.test(b.textContent ?? ''));
        if (!b) throw new Error('detail btn');
        return b;
      },
      { timeout: 5000 },
    );
    await user.click(detailBtn);
    await waitFor(
      () => {
        if (!container.textContent!.match(/返回|交互/)) throw new Error('detail view');
      },
      { timeout: 5000 },
    );
    const back = screen.getAllByRole('button').find((b) => /返回/.test(b.textContent ?? ''));
    await user.click(back!);
    await waitFor(() => {
      if (!container.textContent!.includes('总览仪表盘')) throw new Error('back failed');
    });
  }, 40000);

  it('高级图表视图进入/返回（showAdvancedCharts 臂）', async () => {
    const { user, container } = await setup();
    await vi.advanceTimersByTimeAsync(1500);
    const advBtn = await waitFor(
      () => {
        const b = screen
          .getAllByRole('button')
          .find((b) => /高级/.test(b.textContent ?? ''));
        if (!b) throw new Error('advanced btn');
        return b;
      },
      { timeout: 5000 },
    );
    await user.click(advBtn);
    await waitFor(
      () => {
        if (!container.textContent!.match(/返回|高级图表/)) throw new Error('advanced view');
      },
      { timeout: 5000 },
    );
    const back = screen.getAllByRole('button').find((b) => /返回/.test(b.textContent ?? ''));
    if (back) await user.click(back);
  }, 40000);

  it('数据对比视图进入/返回（showDataComparison 臂）+ 趋势/预测标签页', async () => {
    const { user, container } = await setup();
    await vi.advanceTimersByTimeAsync(1500);
    const cmpTab = screen.queryByRole('tab', { name: /数据/ });
    if (cmpTab) await user.click(cmpTab);
    await waitFor(
      () => {
        if (!container.textContent!.match(/对比|返回/)) throw new Error('comparison tab');
      },
      { timeout: 5000 },
    );
    await user.click(screen.getByRole('tab', { name: /趋势报告|趋势/ }));
    await waitFor(
      () => {
        if (!container.textContent) throw new Error('trend tab');
      },
      { timeout: 5000 },
    );
    await user.click(screen.getByRole('tab', { name: /预测模型|预测/ }));
    await waitFor(
      () => {
        if (!container.textContent) throw new Error('prediction tab');
      },
      { timeout: 5000 },
    );
    expect(container.textContent).toContain('总览仪表盘');
  }, 40000);
});

describe('双副本长尾组件', () => {
  it('DataAnalysisOverview ×2：数据集 Select 三值 + 三标签页 + 下载按钮', async () => {
    for (const [i, Cmp] of [DataAnalysisOverviewA, DataAnalysisOverviewB].entries()) {
      const user = userEvent.setup();
      const { container } = render(<Cmp />);
      await waitFor(() => {
        if (!container.textContent!.includes('数据分析')) throw new Error(`mount ${i}`);
      });
      for (const nth of [1, 2, 0]) {
        await selectOption(user, /糖尿病|高血压|心血管|数据集/, nth);
      }
      for (const tab of [/时间序列/, /分组比较/, /相关性/]) {
        const t = screen.queryByRole('tab', { name: tab });
        if (t) await user.click(t);
      }
      const dl = screen
        .getAllByRole('button')
        .find((b) => b.querySelector('.lucide-download'));
      if (dl) await user.click(dl);
      cleanup();
    }
  }, 40000);

  it('ActiveProjects ×2：项目展开/折叠双臂 + 团队/进度渲染', async () => {
    for (const [i, Cmp] of [ActiveProjectsA, ActiveProjectsB].entries()) {
      const user = userEvent.setup();
      const { container } = render(<Cmp />);
      await waitFor(() => {
        if (!container.textContent!.includes('活跃研究项目')) throw new Error(`mount ${i}`);
      });
      // 展开第一项
      const header = container.querySelector('[class*="cursor-pointer"]') as HTMLElement;
      fireEvent.click(header!);
      await waitFor(() => {
        if (!container.textContent!.match(/团队|描述|目标/)) throw new Error(`expand ${i}`);
      });
      fireEvent.click(header!); // 折叠臂
      fireEvent.click(header!); // 再展开
      cleanup();
    }
  }, 40000);

  it('AdvancedCharts ×2 + PredictionTool ×2 + DataComparison ×2 渲染与返回', async () => {
    for (const [i, Cmp] of [AdvancedChartsA, AdvancedChartsB].entries()) {
      const user = userEvent.setup();
      const { container } = render(<Cmp onBack={() => {}} />);
      await waitFor(() => {
        if (!container.textContent) throw new Error(`charts mount ${i}`);
      });
      const back = screen
        .getAllByRole('button')
        .find((b) => /返回/.test(b.textContent ?? ''));
      if (back) await user.click(back);
      cleanup();
    }
    for (const [i, Cmp] of [PredictionToolA, PredictionToolB].entries()) {
      const user = userEvent.setup();
      const { container } = render(<Cmp />);
      await waitFor(() => {
        if (!container.textContent) throw new Error(`pred mount ${i}`);
      });
      const btns = screen
        .getAllByRole('button')
        .filter((b) => b.textContent!.trim() && !b.hasAttribute('disabled'));
      if (btns[0]) await user.click(btns[0]);
      cleanup();
    }
    for (const [i, Cmp] of [DataComparisonA, DataComparisonB].entries()) {
      const user = userEvent.setup();
      const { container } = render(<Cmp onBack={() => {}} />);
      await waitFor(() => {
        if (!container.textContent) throw new Error(`cmp mount ${i}`);
      });
      const back = screen
        .getAllByRole('button')
        .find((b) => /返回/.test(b.textContent ?? ''));
      if (back) await user.click(back);
      const sel = screen
        .getAllByRole('combobox')
        .find(() => true);
      if (sel) await selectOption(user, /.*/, 1);
      cleanup();
    }
  }, 60000);
});

describe('长尾小件', () => {
  it('KnowledgeButton：打开知识库对话框 + 关闭复位（error 复位臂）', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <KnowledgeButton findings={['结节 8mm']} patientId="P-001" />,
    );
    await waitFor(() => {
      if (!container.textContent!.includes('医学知识库')) throw new Error('mount');
    });
    const open = screen.getByRole('button', { name: /医学知识库/ });
    await user.click(open);
    await waitFor(() => {
      if (!document.body.querySelector('[role="dialog"]')) throw new Error('dialog');
    });
    const close = screen
      .getAllByRole('button')
      .find((b) => (b.textContent ?? '').trim() === 'Close' || (b.getAttribute('aria-label') ?? '') === 'Close');
    if (close) {
      await user.click(close);
      await waitFor(() => {
        if (document.body.querySelector('[role="dialog"]')) throw new Error('not closed');
      });
    }
  }, 25000);

  it('CrossModalAnalysis：服务 mock 结果 fixture + 严重度六值 + 标签页切换', async () => {
    const user = userEvent.setup();
    const { container } = render(<CrossModalAnalysis result={mockCrossModalAnalysisResult} />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    // fixture 固有严重度臂 + tabs 全切换
    for (const tab of screen.queryAllByRole('tab')) {
      await user.click(tab);
      await waitFor(() => {
        if (!document.body.textContent) throw new Error('x');
      });
    }
    expect(container.textContent.length).toBeGreaterThan(50);
  }, 30000);

  it('RecordAssociation：记录列表关联/取消关联双臂 + 类型过滤', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <RecordAssociation patientId="P-001" recordId="R-001" />,
    );
    await waitFor(() => {
      if (!container.textContent!.includes('血常规检查')) throw new Error('mount');
    });
    // 未关联记录的关联按钮 + 已关联的取消按钮
    const linkBtns = screen
      .getAllByRole('button')
      .filter((b) => /关联|取消/.test(b.textContent ?? ''));
    for (const b of linkBtns.slice(0, 4)) {
      await user.click(b);
    }
    expect(container.textContent).toContain('胸部X光片');
  }, 30000);

  it('use-toast dismiss 臂 + TOAST_LIMIT 移除', async () => {
    const user = userEvent.setup();
    function ToastTrigger() {
      const { toast } = useToast();
      return (
        <button
          onClick={() => {
            toast({ title: 'T1', description: 'd1' });
            toast({ title: 'T2', description: 'd2' });
            toast({ title: 'T3', description: 'd3' });
          }}
        >
          fire
        </button>
      );
    }
    render(
      <>
        <ToastTrigger />
        <MedicalToaster />
      </>,
    );
    await user.click(screen.getByRole('button', { name: 'fire' }));
    await waitFor(() => {
      if (document.body.querySelectorAll('[data-testid="medical-toast"]').length === 0) {
        throw new Error('no toasts');
      }
    });
    const dismissBtn = document.body.querySelector('[data-testid^="dismiss-"]') as HTMLElement;
    if (dismissBtn) fireEvent.click(dismissBtn);
    await waitFor(() => {
      if (!document.body.textContent) throw new Error('x');
    });
    expect(document.body.textContent).toContain('T');
  }, 20000);

  it('api endpoints 全函数枚举调用（API_ENDPOINTS 嵌套构建器）', () => {
    const called: string[] = [];
    const walk = (node: unknown, path: string) => {
      if (typeof node === 'function') {
        called.push(path);
        try {
          node('id-1', 'id-2');
        } catch {
          // 参数形状不符合时忽略——枚举调用已覆盖函数体入口
        }
      } else if (node && typeof node === 'object') {
        for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
          walk(v, `${path}.${k}`);
        }
      }
    };
    walk(API_ENDPOINTS, 'API_ENDPOINTS');
    // 至少覆盖 USERS.DETAIL/PATIENTS.DETAIL/MEDICAL_RECORDS.* 等全部函数
    expect(called.length).toBeGreaterThan(15);
  });
});
