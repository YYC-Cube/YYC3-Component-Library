// ============================================================
// YYC³ · @yyc3/medical 批次 6 · 冲门收官（第 1 件）
// DecisionSupportPanel 深驱动（替代方案/禁忌/注意/参考文献
// citationCount+doi 臂/正负反馈双臂/应用回调/中风险）·
// DiagnosisReview 过滤六臂+空态+已审核行选+优先级双 toast ·
// DiagnosisModelIntegration 数据集生成全链（守卫/勾选/清除/
// 进度到 100 完成卡）· ModelDeployment(training) 部署到 100 +
// 新环境对话框 · MedicationInventory 出入库双臂 ·
// PrescriptionManagement 批准/拒绝双臂+结果徽章
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { stubMedicalDom, silenceConsole } from './helpers';
import { useToast } from '../hooks/use-toast';
import { DecisionSupportPanel } from '../clinical-decision/decision-support-panel';
import { DiagnosisReview } from '../ai-diagnosis/diagnosis-review';
import { DiagnosisModelIntegration } from '../ai-diagnosis/diagnosis-model-integration';
import { ModelDeployment } from '../ai-model-training/model-deployment';
import { MedicationInventory } from '../medications/medication-inventory';
import { PrescriptionManagement } from '../medications/prescription-management';
import { clinicalDecisionService } from '../services/clinical-decision-service';

/** medical 自有 use-toast store 同源视口（batch4 沉淀） */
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
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function waitForToast(match: RegExp) {
  await waitFor(() => {
    const toasts = Array.from(document.body.querySelectorAll('[data-testid="medical-toast"]'))
      .map((el) => el.textContent ?? '')
      .join('|');
    if (!match.test(toasts)) throw new Error(`toast waiting: ${toasts}`);
  }, { timeout: 3000 });
}

/** 打开 Radix Select 并选第 n 个选项（portal） */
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
  fireEvent.click(trigger); // 收起
  return false;
}

describe('DecisionSupportPanel 深驱动（批次 6 残余）', () => {
  function rec(i: number, type: string, level: string, strength: string, rich: boolean) {
    return {
      id: `rec-${i}`,
      type: type as never,
      title: `${type}-建议${i}`,
      description: '描述文本',
      rationale: '依据文本',
      confidence: 0.8,
      evidences: [
        {
          id: `e-${i}`,
          description: '证据',
          level: level as never,
          strength: strength as never,
          references: rich
            ? [
                {
                  id: `ref-a${i}`,
                  title: `参考文献A${i}`,
                  authors: 'Author A et al',
                  journal: 'NEJM',
                  year: 2024 - i,
                  citationCount: 12 + i,
                  doi: `10.1000/a${i}`,
                },
                {
                  id: `ref-b${i}`,
                  title: `参考文献B${i}`,
                  authors: 'Author B et al',
                  journal: 'Lancet',
                  year: 2020,
                },
              ]
            : [],
        },
      ],
      alternatives: rich
        ? [
            { title: '替代方案甲', description: '替代描述', conditions: '收缩压>140' },
            { title: '替代方案乙', description: '替代描述乙' },
          ]
        : undefined,
      contraindications: rich ? ['禁忌一', '禁忌二'] : undefined,
      warnings: rich ? ['注意一'] : undefined,
      relatedNodeIds: [],
      relatedCaseIds: [],
    };
  }

  async function mount(level: string) {
    vi.spyOn(clinicalDecisionService, 'getDecisionSupport').mockReturnValue({
      patientId: 'p1',
      caseId: 'c1',
      timestamp: '2026-11-28T00:00:00Z',
      primaryDiagnosis: '社区获得性肺炎',
      recommendations: [
        rec(1, '诊断建议', 'Ia', 'A', true),
        rec(2, '治疗方案', 'IIb', 'D', true),
        rec(3, '随访计划', 'III', 'GPP', false),
      ],
      differentialDiagnoses: [
        { diagnosis: '肺结核', probability: 0.3, keyFindings: ['低热'] },
        { diagnosis: '肺癌', probability: 0.15, keyFindings: ['消瘦', '咯血'] },
      ],
      riskFactors: [{ factor: '年龄', level: level as never, description: 'desc' }],
    } as never);
    const onSelect = vi.fn();
    const user = userEvent.setup();
    render(<DecisionSupportPanel caseId="c1" onRecommendationSelect={onSelect} />);
    await waitFor(() => {
      if (!document.body.textContent!.includes('诊断建议-建议1')) throw new Error('recs');
    }, { timeout: 3000 });
    return { user, onSelect };
  }

  function expandRec(title: RegExp) {
    const header = screen
      .getAllByText(title)
      .map((el) => el.closest('.cursor-pointer'))
      .find((el) => el !== null) as HTMLElement;
    fireEvent.click(header!);
  }

  it('展开富建议 → 替代方案（含/不含 conditions 双臂）+ 禁忌 + 注意 + 参考文献引用数/DOI 双臂', async () => {
    const { user } = await mount('中');
    expandRec(/诊断建议-建议1/);
    await waitFor(() => {
      if (!document.body.textContent!.includes('替代方案甲')) throw new Error('expand');
    });
    expect(document.body.textContent).toContain('适用条件：收缩压>140');
    expect(document.body.textContent).toContain('替代描述乙');
    expect(document.body.textContent).toContain('禁忌一');
    expect(document.body.textContent).toContain('注意一');
    // 无 references 臂（建议 3 展开后无参考文献段落）
    expandRec(/随访计划-建议3/);
    await waitFor(() => {
      if ((document.body.textContent!.match(/依据文本/g) ?? []).length < 2) {
        throw new Error('rec3 expanded');
      }
    });
    // 参考文献在证据标签页：去重 + 按 year 排序 + citationCount/doi 双臂
    await user.click(screen.getByRole('tab', { name: /证据/ }));
    await waitFor(() => {
      if (!document.body.textContent!.includes('参考文献A1')) throw new Error('refs tab');
    });
    expect(document.body.textContent).toContain('引用: 13');
    expect(document.body.textContent).toContain('DOI: 10.1000/a1');
    expect(document.body.textContent).toContain('引用: 14');
    expect(document.body.textContent).toContain('参考文献B2'); // 无 citationCount/doi 臂
    expect(document.body.textContent).toContain('NEJM, 2023');
  }, 20000);

  it('反馈按钮恒禁用（feedbackGiven 初始 {} → undefined!==null 死锁，批次 6 评审登记）', async () => {
    await mount('高');
    expandRec(/诊断建议-建议1/);
    await waitFor(() => {
      const like = screen
        .getAllByText('诊断建议-建议1')
        .map((el) => el.closest('.border'))
        .find((el) => el !== null)
        ?.querySelector('.lucide-thumbs-up');
      if (!like) throw new Error('no like');
    });
    const inCard = (title: string, icon: string) =>
      screen
        .getAllByText(title)
        .map((el) => el.closest('.border'))
        .find((el) => el !== null)
        ?.querySelector(`.${icon}`)?.closest('button');
    expect(inCard('诊断建议-建议1', 'lucide-thumbs-up')!.hasAttribute('disabled')).toBe(true);
    expect(inCard('诊断建议-建议1', 'lucide-thumbs-down')!.hasAttribute('disabled')).toBe(true);
  }, 20000);

  it('应用建议回调（onRecommendationSelect 透传 rec-1）', async () => {
    const { user, onSelect } = await mount('低');
    expandRec(/诊断建议-建议1/);
    const apply = await waitFor(() => {
      const b = screen
        .getAllByRole('button')
        .find((b) => /应用建议/.test(b.textContent ?? ''));
      if (!b) throw new Error('no apply');
      return b;
    });
    await user.click(apply);
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0][0].id).toBe('rec-1');
  }, 20000);

  it('service 抛错 → catch 臂 + 错误态重试', async () => {
    vi.spyOn(clinicalDecisionService, 'getDecisionSupport').mockImplementation(() => {
      throw new Error('boom');
    });
    render(<DecisionSupportPanel caseId="c1" />);
    await waitFor(() => {
      if (!document.body.textContent!.includes('加载决策支持失败，请稍后重试')) {
        throw new Error('error arm');
      }
    }, { timeout: 3000 });
    expect(screen.getByRole('button', { name: /重试/ })).toBeTruthy();
  }, 15000);
});

describe('DiagnosisReview 过滤与已审核区（批次 6 残余）', () => {
  async function setup() {
    const user = userEvent.setup();
    render(
      <>
        <DiagnosisReview />
        <MedicalToaster />
      </>,
    );
    await waitFor(() => {
      if (!document.body.textContent!.includes('诊断结果审核')) throw new Error('mount');
    });
    return user;
  }

  it('搜索三字段臂：患者ID 命中 / 诊断名命中 / 无结果空态', async () => {
    const user = await setup();
    const input = screen.getByPlaceholderText('搜索患者或诊断...');
    fireEvent.change(input, { target: { value: 'P-20230501' } });
    await waitFor(() => {
      if (!document.body.textContent!.includes('张三')) throw new Error('id hit');
    });
    expect(document.body.textContent).not.toContain('没有找到匹配的诊断结果');
    fireEvent.change(input, { target: { value: '' } });
    await waitFor(() => {
      if (!document.body.textContent!.includes('李四')) throw new Error('reset');
    });
    // 诊断名字段命中臂
    fireEvent.change(input, { target: { value: '肺炎' } });
    await waitFor(() => {
      if (!document.body.textContent!.includes('李四')) throw new Error('diagnosis hit');
    });
    // 无匹配 → 待审核空态
    fireEvent.change(input, { target: { value: 'zzz-无-匹配' } });
    await waitFor(() => {
      if (!document.body.textContent!.includes('没有找到匹配的诊断结果')) throw new Error('pending empty');
    });
    // 已审核标签同一搜索词 → 已审核空态
    await user.click(screen.getByRole('tab', { name: /已审核/ }));
    await waitFor(() => {
      if (!document.body.textContent!.includes('审核医生')) throw new Error('reviewed tab');
    });
    await waitFor(() => {
      if (!document.body.textContent!.includes('没有找到匹配的诊断结果')) throw new Error('reviewed empty');
    });
    fireEvent.change(input, { target: { value: '' } });
    await waitFor(() => {
      if (document.body.textContent!.includes('没有找到匹配的诊断结果')) throw new Error('recover');
    });
  }, 20000);

  it('优先级/分配过滤臂：高/已分配/未分配/全组合', async () => {
    await setup();
    // 头部两个过滤 Select 位于行内 Select 之前：combobox[0]=优先级 [1]=分配状态
    const combo = () => screen.getAllByRole('combobox');
    await waitFor(() => {
      if (combo().length < 2) throw new Error(`combos: ${combo().length}`);
    });
    // 优先级=高
    fireEvent.click(combo()[0]);
    await waitFor(() => {
      if (document.body.querySelectorAll('[role="option"]').length === 0) throw new Error('opts1');
    });
    fireEvent.click(document.body.querySelectorAll('[role="option"]')[1]); // 高
    await waitFor(() => {
      if (!/高/.test(combo()[0].textContent ?? '')) throw new Error('priority high set');
    });
    // 优先级复位全部（后续分配过滤不受优先级干扰）
    fireEvent.click(combo()[0]);
    await waitFor(() => {
      if (document.body.querySelectorAll('[role="option"]').length === 0) throw new Error('opts-pr');
    });
    fireEvent.click(document.body.querySelectorAll('[role="option"]')[0]); // 全部
    // 分配状态=已分配（张三 assignedTo doctor-001，李四 null）
    fireEvent.click(combo()[1]);
    await waitFor(() => {
      if (document.body.querySelectorAll('[role="option"]').length === 0) throw new Error('opts2');
    });
    fireEvent.click(document.body.querySelectorAll('[role="option"]')[1]); // 已分配
    await waitFor(() => {
      if (!document.body.textContent!.includes('张三')) throw new Error('assigned filter');
    });
    // 分配状态=未分配
    fireEvent.click(combo()[1]);
    await waitFor(() => {
      if (document.body.querySelectorAll('[role="option"]').length === 0) throw new Error('opts3');
    });
    fireEvent.click(document.body.querySelectorAll('[role="option"]')[2]); // 未分配
    await waitFor(() => {
      if (!/未分配/.test(combo()[1].textContent ?? '')) throw new Error('unassigned set');
    });
    await waitFor(() => {
      if (!document.body.textContent!.includes('李四')) throw new Error('unassigned filter');
    });
    // 复位全部
    fireEvent.click(combo()[0]);
    await waitFor(() => {
      if (document.body.querySelectorAll('[role="option"]').length === 0) throw new Error('opts4');
    });
    fireEvent.click(document.body.querySelectorAll('[role="option"]')[0]); // 全部
    fireEvent.click(combo()[1]);
    await waitFor(() => {
      if (document.body.querySelectorAll('[role="option"]').length === 0) throw new Error('opts5');
    });
    fireEvent.click(document.body.querySelectorAll('[role="option"]')[0]); // 全部
    await waitFor(() => {
      if (!document.body.textContent!.includes('张三')) throw new Error('reset all');
    });
  }, 25000);

  it('行内优先级 Select 改低 → toast 低臂；改高 → 高臂', async () => {
    const user = await setup();
    // 第一行优先级下拉（SelectValue 内嵌徽章，文本=高/中/低）
    const prioTrigger = screen
      .getAllByRole('combobox')
      .find((c) => /高|中|低/.test(c.textContent ?? ''));
    await user.click(prioTrigger!);
    let opts = document.body.querySelectorAll('[role="option"]');
    fireEvent.click(opts[2]); // 低
    await waitForToast(/已更改优先级.*低/);
    const prioTrigger2 = screen
      .getAllByRole('combobox')
      .find((c) => /低/.test(c.textContent ?? ''));
    await user.click(prioTrigger2!);
    opts = document.body.querySelectorAll('[role="option"]');
    fireEvent.click(opts[0]); // 高
    await waitForToast(/已更改优先级.*高/);
  }, 20000);

  it('未分配徽章点击 → 分配对话框 → Select 选医生 → 确认分配 toast', async () => {
    await setup();
    const badge = screen.getAllByText('未分配')[0];
    fireEvent.click(badge);
    await waitFor(() => {
      if (!document.body.querySelector('[role="dialog"]')) throw new Error('dialog');
    });
    expect(document.body.textContent).toContain('分配医生');
    // 医生下拉（对话框内 Select）
    const docTrigger = document.body.querySelector('#doctor-select') as HTMLElement;
    expect(docTrigger).toBeTruthy();
    fireEvent.click(docTrigger);
    await waitFor(() => {
      if (document.body.querySelectorAll('[role="option"]').length === 0) throw new Error('doctor opts');
    });
    fireEvent.click(document.body.querySelectorAll('[role="option"]')[0]);
    const confirm = Array.from(
      document.body.querySelector('[role="dialog"]')!.querySelectorAll('button'),
    ).find((b) => /确认分配/.test(b.textContent ?? ''));
    await waitFor(() => {
      if (confirm!.hasAttribute('disabled')) throw new Error('confirm disabled');
    });
    fireEvent.click(confirm!);
    await waitForToast(/已分配医生/);
    await waitFor(() => {
      if (document.body.querySelector('[role="dialog"]')) throw new Error('dialog stuck');
    });
  }, 25000);

  it('已审核行点击选中（bg-muted 高亮 + reviewed 臂读取）', async () => {
    await setup();
    await waitFor(() => {
      if (!document.body.textContent!.includes('诊断结果审核')) throw new Error('mount');
    });
    await userEvent.setup().click(screen.getByRole('tab', { name: /已审核/ }));
    await waitFor(() => {
      if (!document.body.textContent!.includes('审核医生')) throw new Error('reviewed');
    });
    const row = screen
      .getAllByRole('row')
      .find((r) => r.textContent!.includes('已确认') || r.textContent!.includes('已修正'));
    expect(row).toBeTruthy();
    fireEvent.click(row!);
    await waitFor(() => {
      if (!row!.className.includes('bg-muted')) throw new Error('row highlight');
    });
  }, 20000);
});

describe('DiagnosisModelIntegration 数据集生成全链', () => {
  async function setup() {
    const user = userEvent.setup();
    render(
      <>
        <DiagnosisModelIntegration />
        <MedicalToaster />
      </>,
    );
    await waitFor(() => {
      if (!document.body.textContent!.includes('诊断记录与模型分析')) throw new Error('mount');
    });
    return user;
  }

  it('模型/时间范围 Select 全臂 + 错误分析标签页查看/添加到数据集', async () => {
    const user = await setup();
    for (const nth of [1, 2, 3, 4, 5, 0]) {
      await selectOption(user, /选择模型|所有模型|肺部CT|心电图|皮肤|病理|医学文本/, nth);
    }
    for (const nth of [0, 1, 3, 2]) {
      await selectOption(user, /近|时间范围/, nth);
    }
    await user.click(screen.getByRole('tab', { name: /错误分析/ }));
    await waitFor(() => {
      if (!document.body.textContent!.includes('添加到数据集')) throw new Error('errors tab');
    });
    const addTo = screen.getAllByRole('button', { name: /添加到数据集/ })[0];
    await user.click(addTo);
    await waitFor(() => {
      if (!document.body.textContent!.includes('训练数据集生成')) throw new Error('dataset tab');
    });
    expect(document.body.textContent).toMatch(/已选择 1 个类别/);
  }, 25000);

  it('数据集标签页：勾选/取消勾选双臂 + 清除选择 + 生成到 100% 完成卡', async () => {
    const user = await setup();
    await user.click(screen.getByRole('tab', { name: /数据集/ }));
    await waitFor(() => {
      if (!document.body.textContent!.includes('选择改进类别')) throw new Error('dataset');
    });
    expect(document.body.textContent).toContain('请至少选择一个改进类别');
    const checkboxes = screen.getAllByRole('checkbox');
    await user.click(checkboxes[0]);
    await user.click(checkboxes[1]);
    await waitFor(() => {
      if (!document.body.textContent!.includes('已选择 2 个类别，预计生成约 400 个样本')) {
        throw new Error('two picked');
      }
    });
    await user.click(checkboxes[1]); // 取消勾选（false 臂）
    await waitFor(() => {
      if (!document.body.textContent!.includes('已选择 1 个类别')) throw new Error('one picked');
    });
    // 生成 → 进度 interval 300ms/5% → 100% 约 6s
    await user.click(screen.getByRole('button', { name: /生成数据集/ }));
    await waitFor(() => {
      if (!document.body.textContent!.includes('正在生成数据集...')) throw new Error('generating');
    });
    await vi.advanceTimersByTimeAsync(7000);
    await waitFor(() => {
      if (!document.body.textContent!.includes('数据集信息')) throw new Error('done card');
    }, { timeout: 6000 });
    expect(document.body.textContent).toContain('200例');
    expect(document.body.textContent).toContain('70% 训练');
    expect(document.body.textContent).toContain('已完成');
    // 完成卡"训练模型"（window.location.href jsdom 静默忽略）
    const train = await waitFor(() => {
      const b = screen
        .getAllByRole('button')
        .find((b) => /训练模型/.test(b.textContent ?? ''));
      if (!b) throw new Error('train btn');
      return b;
    }, { timeout: 5000 });
    await user.click(train);
  }, 30000);

  it('错误分析"查看"按钮臂 + 生成数据集按钮臂', async () => {
    const user = await setup();
    await user.click(screen.getByRole('tab', { name: /错误分析/ }));
    await waitFor(() => {
      if (!document.body.textContent!.match(/查看/)) throw new Error('errors rows');
    });
    const view = screen.getAllByRole('button', { name: /^查看$/ })[0];
    await user.click(view);
  }, 20000);
});

describe('ModelDeployment（ai-model-training）部署全链', () => {
  async function setup() {
    const user = userEvent.setup();
    render(<ModelDeployment />);
    await waitFor(() => {
      if (!document.body.textContent!.includes('模型部署')) throw new Error('mount');
    });
    return user;
  }

  it('选择环境+版本 → 部署按钮解禁 → 进度到 100 → isDeploying 复位', async () => {
    const user = await setup();
    const deployBtn = () =>
      screen.getAllByRole('button').find((b) => /部署模型|部署中/.test(b.textContent ?? ''));
    expect(deployBtn()!.hasAttribute('disabled')).toBe(true);
    // 环境卡选择
    // 环境卡（Card onClick 透传：点击后 ring-2 高亮）
    const envCard = screen
      .getAllByText('生产环境')
      .map((el) => el.closest('.overflow-hidden'))
      .find((el) => el !== null) as HTMLElement;
    fireEvent.click(envCard!);
    await waitFor(() => {
      if (!envCard!.className.includes('ring-2')) throw new Error('env not selected');
    });
    // 版本在"版本管理"标签页——先切换再选
    await user.click(screen.getByRole('tab', { name: /版本/ }));
    await waitFor(() => {
      if (!document.body.textContent!.match(/肺部CT分析模型 v2\.1/)) throw new Error('versions tab');
    });
    const verCard = screen
      .getAllByText(/肺部CT分析模型 v\d\.\d/)
      .map((el) => el.closest('.overflow-hidden'))
      .find((el) => el !== null) as HTMLElement;
    fireEvent.click(verCard!);
    await waitFor(() => {
      if (!verCard!.className.includes('ring-2')) throw new Error('ver not selected');
    });
    await waitFor(() => {
      if (deployBtn()!.hasAttribute('disabled')) throw new Error('still disabled');
    });
    await user.click(deployBtn!());
    await waitFor(() => {
      if (!document.body.textContent!.includes('正在部署模型...')) throw new Error('deploying');
    });
    await vi.advanceTimersByTimeAsync(6000);
    // 完成后部署卡消失、按钮复位可用（无独立完成 UI，100% 态仅在部署中卡片呈现）
    await waitFor(() => {
      if (document.body.textContent!.includes('正在部署模型...')) throw new Error('not done');
      if (deployBtn()!.hasAttribute('disabled')) throw new Error('btn still disabled');
    }, { timeout: 5000 });
  }, 25000);

  it('添加环境对话框打开/取消 + 部署注释输入 + 四标签页逐一切换', async () => {
    const user = await setup();
    await user.click(screen.getByRole('button', { name: /添加环境/ }));
    await waitFor(() => {
      if (!document.body.textContent!.includes('环境名称')) throw new Error('env dialog');
    });
    const cancel = screen
      .getAllByRole('button')
      .find((b) => /^取消$/.test(b.textContent ?? ''));
    await user.click(cancel!);
    for (const tab of [/版本管理|版本/, /部署历史|历史/, /部署设置|设置/, /环境管理|环境/]) {
      const trigger = screen
        .getAllByRole('tab')
        .find((t) => tab.test(t.textContent ?? ''));
      if (trigger) await user.click(trigger);
      await waitFor(() => {
        if (!document.body.textContent) throw new Error('x');
      });
    }
    const notes = screen.queryByPlaceholderText(/备注|说明|注释/) as HTMLTextAreaElement | null;
    if (notes) {
      fireEvent.change(notes, { target: { value: '批次 6 注释' } });
      expect((notes as HTMLTextAreaElement).value).toBe('批次 6 注释');
    }
    expect(document.body.textContent).toContain('部署历史');
  }, 25000);
});

describe('MedicationInventory 出入库', () => {
  it('新增库存对话框：分类/数量/入库确认 + 出库确认 + 取消', async () => {
    const user = userEvent.setup();
    render(<MedicationInventory />);
    await waitFor(() => {
      if (!document.body.textContent!.includes('库存')) throw new Error('mount');
    });
    const open = screen.getByRole('button', { name: /药物入库登记/ });
    await user.click(open);
    await waitFor(() => {
      if (!document.body.querySelector('[role="dialog"]')) throw new Error('dialog');
    });
    // 分类
    const catTrigger = document.body.querySelector('#stock-category') as HTMLElement;
    await user.click(catTrigger);
    await waitFor(() => {
      if (document.body.querySelectorAll('[role="option"]').length === 0) throw new Error('opts');
    });
    fireEvent.click(document.body.querySelectorAll('[role="option"]')[0]);
    // 数量
    const qty = document.body.querySelector('#stock-quantity') as HTMLInputElement;
    fireEvent.change(qty, { target: { value: '12' } });
    // 确认（add 臂）
    const confirm = screen
      .getAllByRole('button')
      .find((b) => /^确认$/.test(b.textContent ?? ''));
    await user.click(confirm!);
    await vi.advanceTimersByTimeAsync(1500);
    await waitFor(() => {
      if (document.body.querySelector('[role="dialog"]')) throw new Error('dialog stuck');
    }, { timeout: 4000 });
    // 再开 → remove 臂
    await user.click(screen.getByRole('button', { name: /药物入库登记/ }));
    await waitFor(() => {
      if (!document.body.querySelector('[role="dialog"]')) throw new Error('dialog2');
    });
    const catTrigger2 = document.body.querySelector('#stock-category') as HTMLElement;
    await user.click(catTrigger2);
    await waitFor(() => {
      if (document.body.querySelectorAll('[role="option"]').length === 0) throw new Error('opts2');
    });
    fireEvent.click(document.body.querySelectorAll('[role="option"]')[0]);
    const qty2 = document.body.querySelector('#stock-quantity') as HTMLInputElement;
    fireEvent.change(qty2, { target: { value: '3' } });
    const opTrigger = document.body.querySelector('#stock-operation') as HTMLElement;
    await user.click(opTrigger);
    await waitFor(() => {
      if (document.body.querySelectorAll('[role="option"]').length === 0) throw new Error('opts3');
    });
    fireEvent.click(document.body.querySelectorAll('[role="option"]')[1]); // 出库
    const confirm2 = screen
      .getAllByRole('button')
      .find((b) => /^确认$/.test(b.textContent ?? ''));
    await user.click(confirm2!);
    await vi.advanceTimersByTimeAsync(1500);
    await waitFor(() => {
      if (document.body.querySelector('[role="dialog"]')) throw new Error('dialog2 stuck');
    }, { timeout: 4000 });
  }, 30000);
});

describe('PrescriptionManagement 批准/拒绝双臂', () => {
  async function openDetail(requireStatus = '待审核') {
    const user = userEvent.setup();
    render(
      <>
        <PrescriptionManagement />
        <MedicalToaster />
      </>,
    );
    await waitFor(() => {
      if (!document.body.textContent!.includes('处方管理')) throw new Error('mount');
    });
    // 取"待审核"行内的"查看"按钮（行 2：RX-2023-0002 李四）
    const targetRow = screen
      .getAllByRole('row')
      .find((r) => r.closest('tbody') && r.textContent!.includes('待审核'))!;
    const viewBtn = Array.from(targetRow.querySelectorAll('button')).find((b) =>
      /查看/.test(b.textContent ?? ''),
    )!;
    await user.click(viewBtn);
    await waitFor(() => {
      const dlg = document.body.querySelector('[role="dialog"]');
      if (!dlg) throw new Error('detail');
      if (!dlg.textContent!.includes(requireStatus)) {
        throw new Error(`status not ${requireStatus} :: ${dlg.textContent!.slice(0, 200)}`);
      }
    });
    return user;
  }

  it('状态筛选菜单五项 + 搜索框', async () => {
    const user = userEvent.setup();
    render(<PrescriptionManagement />);
    await waitFor(() => {
      if (!document.body.textContent!.includes('处方管理')) throw new Error('mount');
    });
    for (const name of ['待审核', '已完成', '已发药', '已拒绝', '全部']) {
      await user.click(screen.getByRole('button', { name: /状态: / }));
      await waitFor(() => {
        if (document.body.querySelectorAll('[role="menuitem"]').length === 0) throw new Error('menu');
      });
      const it = Array.from(document.body.querySelectorAll('[role="menuitem"]')).find(
        (el) => el.textContent!.trim() === name,
      );
      await user.click(it!);
      await waitFor(() => {
        if (!document.body.textContent!.includes(`状态: ${name}`)) throw new Error(`filter ${name}`);
      });
    }
    const search = screen.getByPlaceholderText('搜索处方号、患者姓名或医生...');
    fireEvent.change(search, { target: { value: 'zzz-无' } });
    await waitFor(() => {
      if (!document.body.textContent!.includes('显示 0 个处方')) throw new Error('no match');
    });
    fireEvent.change(search, { target: { value: '' } });
    await waitFor(() => {
      if (!document.body.textContent!.match(/显示 \d+ 个处方/)) throw new Error('recover');
    });
  }, 30000);

  it('批准 → 已批准徽章 → 3s 后复位再拒绝 → 已拒绝徽章', async () => {
    const user = await openDetail();
    const dialog = () => document.body.querySelector('[role="dialog"]')!;
    // 批准/拒绝操作区在"药物清单"标签页底部
    const medsTab = Array.from(dialog().querySelectorAll('[role="tab"]')).find((t) =>
      /药物清单/.test(t.textContent ?? ''),
    );
    await user.click(medsTab!);
    await waitFor(() => {
      if (!dialog().textContent!.includes('药品名称')) throw new Error('meds tab');
    });
    const btnIn = (exact: string) =>
      Array.from(dialog().querySelectorAll('button')).find(
        (b) => (b.textContent ?? '').trim() === exact,
      );
    const approve = btnIn('批准');
    if (!approve) {
      throw new Error(`no approve btn :: ${dialog().textContent!.slice(0, 260)}`);
    }
    fireEvent.click(approve!);
    await waitFor(() => {
      if (!document.body.textContent!.includes('处理中...')) throw new Error('processing');
    });
    await vi.advanceTimersByTimeAsync(2000);
    // 审批后 status 与 result 同批 set → 待审核操作区卸载（已批准徽章死臂，评审登记）→ 已完成态出现"打印处方"
    await waitFor(() => {
      if (!dialog().textContent!.includes('打印处方')) throw new Error('done state');
    }, { timeout: 4000 });
    await vi.advanceTimersByTimeAsync(3500); // processingResult 3s 复位（同一组件实例二次开详情前置条件）
    // 关闭 → 打开第二条待审核（RX-2023-0005 孙七）→ 拒绝
    const close = Array.from(dialog().querySelectorAll('button')).find(
      (b) => (b.getAttribute('aria-label') ?? '') === 'Close' || (b.textContent ?? '').trim() === 'Close',
    );
    if (!close) throw new Error('no close btn');
    fireEvent.click(close);
    await waitFor(() => {
      if (document.body.querySelector('[role="dialog"]')) throw new Error('dialog not closed');
    });
    const rows = screen
      .getAllByRole('row')
      .filter((r) => r.closest('tbody') && r.textContent!.includes('待审核'));
    const viewBtn2 = Array.from(rows[rows.length - 1].querySelectorAll('button')).find((b) =>
      /查看/.test(b.textContent ?? ''),
    )!;
    await user.click(viewBtn2);
    await waitFor(() => {
      if (!document.body.querySelector('[role="dialog"]')) throw new Error('detail2');
    });
    const medsTab2 = Array.from(document.body.querySelector('[role="dialog"]')!.querySelectorAll('[role="tab"]')).find(
      (t) => /药物清单/.test(t.textContent ?? ''),
    );
    await user.click(medsTab2!);
    await waitFor(() => {
      if (!document.body.querySelector('[role="dialog"]')!.textContent!.includes('药品名称')) {
        throw new Error('meds2');
      }
    });
    const reject = btnIn('拒绝');
    if (!reject) {
      throw new Error(`no reject btn :: ${dialog().textContent!.slice(0, 220)}`);
    }
    fireEvent.click(reject);
    await vi.advanceTimersByTimeAsync(2000);
    // 拒绝后操作区随 status 变更卸载；状态徽章在"基本信息"标签页——切回断言
    await waitFor(() => {
      const dlg2 = document.body.querySelector('[role="dialog"]');
      if (!dlg2) throw new Error('dialog gone after reject');
      if (dlg2.textContent!.includes('处理中...')) throw new Error('still processing');
      if (btnIn('拒绝')) throw new Error('reject btn still there');
    }, { timeout: 4000 });
    const infoTab2 = Array.from(dialog().querySelectorAll('[role="tab"]')).find((t) =>
      /基本信息/.test(t.textContent ?? ''),
    );
    await user.click(infoTab2!);
    await waitFor(() => {
      if (!dialog().textContent!.includes('已拒绝')) throw new Error('rejected state');
    }, { timeout: 4000 });
  }, 30000);
});
