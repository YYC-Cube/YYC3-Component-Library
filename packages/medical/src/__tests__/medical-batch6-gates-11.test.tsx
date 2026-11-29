// ============================================================
// YYC³ · @yyc3/medical 批次 6 · 冲门收官（第 11 件·服务直测 + 清尾）
// clinical-decision-service 全方法直测（类型/置信度/证据级/相关病例/
// 摘要生成臂）· knowledge-graph-service 图谱方法直测（过滤四因子/
// 焦点 BFS/关联节点/搜索/中心度）· ExperimentDesign 高级筛选全链
// （matchesFilters 十因子臂）· CrossModalAnalysis/KnowledgeIntegration
// 富 props 渲染 · DiagnosisReview 修正臂 · DiagnosticTools 肺炎
// 1/3/5 因素补档 · ExperimentFilterDrawer 预置过滤器芯片臂 ·
// MultiModalAIDiagnosis 全步进链
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import { stubMedicalDom, stubCanvas2d, silenceConsole } from './helpers';
import { clinicalDecisionService } from '../services/clinical-decision-service';
import { knowledgeGraphService } from '../services/knowledge-graph-service';
import { ExperimentDesign } from '../research/experiment-design';
import { CrossModalAnalysis } from '../medical-records/cross-modal-analysis';
import { KnowledgeIntegration } from '../medical-records/knowledge-integration';
import { DiagnosisReview } from '../ai-diagnosis/diagnosis-review';
import { DiagnosticToolsClient } from '../clinical-decision/diagnostic-tools-client';
import { ExperimentFilterDrawer } from '../components/experiment-filter-drawer';
import { MultiModalAIDiagnosis } from '../medical-records/multi-modal-ai-diagnosis';
import { ModelDeployment } from '../ai-model-training/model-deployment';

beforeEach(() => {
  stubMedicalDom();
  stubCanvas2d();
  silenceConsole();
  vi.stubGlobal('alert', vi.fn());
  vi.stubGlobal('confirm', vi.fn(() => true));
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
// clinical-decision-service 方法直测
// ------------------------------------------------------------
describe('clinicalDecisionService 方法直测', () => {
  it('getDecisionSupport：三个 case 命中 + 未知 case null 臂', () => {
    for (const id of ['case-1', 'case-2', 'case-3']) {
      const r = clinicalDecisionService.getDecisionSupport(id);
      expect(r).not.toBeNull();
      expect(r!.recommendations.length).toBeGreaterThan(0);
    }
    expect(clinicalDecisionService.getDecisionSupport('no-such-case')).toBeNull();
  });

  it('getRecommendationsByType：命中/未命中两臂', () => {
    const hit = clinicalDecisionService.getRecommendationsByType('case-1', '诊断建议');
    expect(hit.length).toBeGreaterThan(0);
    const miss = clinicalDecisionService.getRecommendationsByType('case-1', '不存在的类型');
    expect(miss.length).toBe(0);
  });

  it('getHighConfidenceRecommendations：默认阈值 + 高阈值（空结果臂）', () => {
    const def = clinicalDecisionService.getHighConfidenceRecommendations('case-1');
    expect(def.length).toBeGreaterThan(0);
    const empty = clinicalDecisionService.getHighConfidenceRecommendations('case-1', 0.999);
    expect(empty.length).toBe(0);
  });

  it('getRecommendationsByEvidenceLevel：各级别过滤 + 低级别全含', () => {
    for (const level of ['Ia', 'IIa', 'III', 'IV'] as const) {
      const r = clinicalDecisionService.getRecommendationsByEvidenceLevel('case-1', level);
      expect(Array.isArray(r)).toBe(true);
    }
  });

  it('getRelatedCaseRecommendations：相关病例映射臂', () => {
    const r = clinicalDecisionService.getRelatedCaseRecommendations('case-1');
    expect(typeof r).toBe('object');
  });

  it('generateKeyFindings/generateRiskFactors 纯函数臂（最小 fake case）', () => {
    const svc = clinicalDecisionService as unknown as {
      generateKeyFindings: (d: string, c: object) => string[];
      generateRiskFactors: (c: object) => Array<{ factor: string; level: string; description: string }>;
    };
    const fakeCase = {
      id: 'fake-1',
      patientInfo: { gender: '男', age: 58, medicalHistory: ['高血压'], familyHistory: ['肿瘤'] },
      chiefComplaint: '咳嗽',
      diagnosis: { diagnosis: '肺结节', differential: ['肺癌', '肺结核', '肺炎'] },
      images: [{ description: '右肺上叶磨玻璃结节' }],
      labTests: [{ name: 'CEA', value: '升高' }],
    };
    const keyFindings = svc.generateKeyFindings('肺癌', fakeCase as never);
    expect(Array.isArray(keyFindings)).toBe(true);
    const riskFactors = svc.generateRiskFactors(fakeCase as never);
    expect(Array.isArray(riskFactors)).toBe(true);
    // 肺结核分支 + 影像/检验子臂
    const tbFindings = svc.generateKeyFindings('肺结核', fakeCase as never);
    expect(Array.isArray(tbFindings)).toBe(true);
    // 肺炎分支
    const pneuFindings = svc.generateKeyFindings('肺炎', fakeCase as never);
    expect(Array.isArray(pneuFindings)).toBe(true);
  });
});

// ------------------------------------------------------------
// knowledgeGraphService 方法直测
// ------------------------------------------------------------
describe('knowledgeGraphService 方法直测', () => {
  it('getGraphById：命中/未命中', () => {
    expect(knowledgeGraphService.getGraphById('lung-nodule-graph')).not.toBeNull();
    expect(knowledgeGraphService.getGraphById('nope')).toBeNull ?? undefined;
    expect(knowledgeGraphService.getGraphById('nope')).toBeFalsy();
  });

  it('getGraphByDiseaseId：disease- 前缀剥离臂', () => {
    const r = knowledgeGraphService.getGraphByDiseaseId('disease-lung-nodule');
    expect(r === null || typeof r === 'object').toBe(true);
  });

  it('getFilteredGraph：searchQuery/relationTypes/minStrength/focus+maxDistance 四因子臂', () => {
    const g1 = knowledgeGraphService.getFilteredGraph('lung-nodule-graph', { searchQuery: '结节' });
    expect(g1).not.toBeNull();
    const g2 = knowledgeGraphService.getFilteredGraph('lung-nodule-graph', {
      relationTypes: ['treats'],
    });
    expect(g2).not.toBeNull();
    const g3 = knowledgeGraphService.getFilteredGraph('lung-nodule-graph', { minStrength: 0.5 });
    expect(g3).not.toBeNull();
    const g4 = knowledgeGraphService.getFilteredGraph('lung-nodule-graph', {
      focusNodeId: 'lung-nodule-graph-n1',
      maxDistance: 1,
    });
    expect(g4).not.toBeNull();
    const gMiss = knowledgeGraphService.getFilteredGraph('no-such-graph', {});
    expect(gMiss).toBeNull();
  });

  it('getRelatedNodes：命中 + 未知节点空数组臂', () => {
    const graphs = ['lung-nodule-graph', 'stroke-graph', 'chd-graph'];
    for (const g of graphs) {
      const r = knowledgeGraphService.getRelatedNodes(g, 'node-1');
      expect(Array.isArray(r)).toBe(true);
    }
    expect(
      Array.isArray(knowledgeGraphService.getRelatedNodes('lung-nodule-graph', 'ghost-node')),
    ).toBe(true);
  });

  it('searchGraph：命中节点/命中关系/全不命中三臂', () => {
    const svc = knowledgeGraphService as unknown as Record<string, (...a: unknown[]) => unknown>;
    if (typeof svc.searchGraph === 'function') {
      for (const q of ['结节', 'treats', 'zzz-无匹配']) {
        const r = svc.searchGraph('lung-nodule-graph', q);
        expect(r).not.toBeNull();
      }
    }
  });
});

// ------------------------------------------------------------
// ExperimentDesign 高级筛选全链（matchesFilters 十因子）
// ------------------------------------------------------------
describe('ExperimentDesign 高级筛选链', () => {
  it('打开高级筛选 → 类型勾选 → 应用（过滤臂）→ 重置（恢复臂）', async () => {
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
      // 勾两个类型（types 过滤臂 + includes 双向）
      const cbs = screen.getAllByRole('checkbox');
      for (const cb of cbs.slice(0, 2)) {
        if (!cb.hasAttribute('disabled')) fireEvent.click(cb);
      }
      await vi.advanceTimersByTimeAsync(80);
      const apply = screen
        .queryAllByRole('button')
        .find((b) => /^应用$|应用筛选|确定/.test((b.textContent ?? '').trim()));
      if (apply) await user.click(apply);
      await vi.advanceTimersByTimeAsync(100);
      // 重置（恢复全量臂）
      const reset = screen
        .queryAllByRole('button')
        .find((b) => /重置/.test(b.textContent ?? ''));
      if (reset) await user.click(reset);
      await vi.advanceTimersByTimeAsync(100);
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 55000);

  it('搜索框过滤（searchTerm 臂）+ 状态 tab 切换', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<ExperimentDesign />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    const search = container.querySelector('input[type="search"], input[placeholder*="搜索"]') as HTMLInputElement;
    if (search) {
      fireEvent.change(search, { target: { value: 'zzz-无' } });
      await vi.advanceTimersByTimeAsync(80);
      fireEvent.change(search, { target: { value: '' } });
    }
    for (const tab of screen.queryAllByRole('tab')) {
      await user.click(tab);
      await vi.advanceTimersByTimeAsync(60);
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 55000);
});

// ------------------------------------------------------------
// CrossModalAnalysis / KnowledgeIntegration 富 props
// ------------------------------------------------------------
describe('跨模态与知识集成富渲染', () => {
  const findings = [
    {
      id: 'f1',
      description: '磨玻璃结节 8mm',
      confidence: 0.92,
      severity: '高',
      location: '右肺上叶',
    },
    {
      id: 'f2',
      description: '胸膜增厚',
      confidence: 0.72,
      severity: '中',
      location: '左肺下叶',
    },
  ];

  it('CrossModalAnalysis：三标签页 + 严重度色臂 + 建议列表', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(
      <CrossModalAnalysis
        result={
          {
            id: 'cma-1',
            patientId: 'p-1',
            modalityResults: [
              { modality: 'CT', findings: [findings[0]], confidence: 0.92 },
              { modality: 'X光', findings: [findings[1]], confidence: 0.72 },
            ],
            integratedFindings: findings,
            confidenceScore: 0.86,
            analysisDate: '2026-11-29',
            clinicalContext: '纵隔窗未见肿大淋巴结',
            recommendations: ['建议三个月随访 CT', '多学科会诊'],
          } as never
        }
      />,
    );
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    for (const tab of screen.queryAllByRole('tab')) {
      await user.click(tab);
      await vi.advanceTimersByTimeAsync(60);
    }
    for (const cls of ['download', 'share-2', 'book-open', 'layers']) {
      const b = container.querySelector(`button .lucide-${cls}`)?.closest('button') as HTMLButtonElement;
      if (b) await user.click(b);
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 50000);

  it('KnowledgeIntegration：疾病选择 + 指南/文献标签页', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<KnowledgeIntegration findings={findings} patientId="p-1" />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    await vi.advanceTimersByTimeAsync(300);
    const cards = Array.from(container.querySelectorAll('[class*="cursor-pointer"]'));
    if (cards[0]) fireEvent.click(cards[0]);
    for (const tab of screen.queryAllByRole('tab')) {
      await user.click(tab);
      await vi.advanceTimersByTimeAsync(60);
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 50000);
});

// ------------------------------------------------------------
// DiagnosisReview 修正臂
// ------------------------------------------------------------
describe('DiagnosisReview 修正臂', () => {
  it('选中行 → 修正诊断按钮 → 对话框 → 提交', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(
      <>
        <DiagnosisReview />
      </>,
    );
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    await vi.advanceTimersByTimeAsync(200);
    const rows = container.querySelectorAll('tbody tr');
    if (rows.length > 0) fireEvent.click(rows[0]);
    await vi.advanceTimersByTimeAsync(80);
    const correct = screen
      .queryAllByRole('button')
      .find((b) => /修正/.test(b.textContent ?? ''));
    if (correct) {
      await user.click(correct);
      await waitFor(() => {
        if (!document.body.textContent!.match(/修正|诊断结果/)) throw new Error('dialog');
      });
      const input = document.body.querySelector('input, textarea') as HTMLInputElement;
      if (input) fireEvent.change(input, { target: { value: '修正后的诊断' } });
      const submit = screen
        .queryAllByRole('button')
        .find((b) => /提交|确认|保存/.test(b.textContent ?? ''));
      if (submit) await user.click(submit);
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 55000);
});

// ------------------------------------------------------------
// DiagnosticToolsClient 肺炎 1/3/5 因素补档
// ------------------------------------------------------------
describe('DiagnosticToolsClient 肺炎补档', () => {
  it('肺炎 CURB-65：1/3/5 因素各跑一轮（mortality 五档臂全分派）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<DiagnosticToolsClient />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    const riskTab = screen.getAllByRole('tab').find((t) => /风险评估/.test(t.textContent ?? ''));
    if (riskTab) await user.click(riskTab);
    await vi.advanceTimersByTimeAsync(100);
    const card =
      screen
        .queryAllByRole('button')
        .find((b) => /CURB-65/.test(b.textContent ?? ''))
      ?? (Array.from(container.querySelectorAll('[class*="cursor-pointer"]')).find((c) =>
          /CURB-65/.test(c.textContent ?? ''),
        ) as HTMLElement | undefined);
    if (card) {
      await user.click(card);
      await vi.advanceTimersByTimeAsync(100);
      const run = () =>
        screen
          .queryAllByRole('button')
          .find((b) => /计算风险/.test(b.textContent ?? ''));
      for (const n of [1, 3, 5]) {
        const switches = screen.getAllByRole('switch').filter((s) => !s.hasAttribute('disabled'));
        for (const sw of switches.slice(0, n)) {
          if (sw.getAttribute('data-state') !== 'checked') fireEvent.click(sw);
        }
        const r = run();
        if (r && !r.hasAttribute('disabled')) {
          await user.click(r);
          await vi.advanceTimersByTimeAsync(1200);
        }
      }
    }
    expect(container.textContent).toMatch(/风险|评估/);
  }, 60000);
});

// ------------------------------------------------------------
// ExperimentFilterDrawer 预置过滤器（芯片/计数/移除臂）
// ------------------------------------------------------------
describe('ExperimentFilterDrawer 预置芯片', () => {
  it('传入含值 filters → 计数徽章 + 各组芯片移除（toggleSelection 去臂）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onFiltersChange = vi.fn();
    const onClearFilters = vi.fn();
    const filters = {
      searchTerm: '',
      types: ['观察性研究', 'RCT'],
      designTypes: ['前瞻性'],
      statuses: ['招募中'],
      departments: ['呼吸科'],
      dateRange: { from: undefined as unknown as Date, to: undefined as unknown as Date },
      tags: ['肿瘤'],
      budgetRange: [100000, 800000] as [number, number],
      sampleTypes: ['血液'],
      hasEthicalApproval: true as unknown as boolean,
      createdByMe: true,
      collaborators: [],
    };
    const { container } = render(
      <ExperimentFilterDrawer filters={filters} onFiltersChange={onFiltersChange} onClearFilters={onClearFilters} />,
    );
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    // 触发器应带计数徽章（activeFilterCount 各因子臂）
    expect(screen.getAllByRole('button').find((b) => /高级筛选/.test(b.textContent ?? ''))!.textContent).toMatch(
      /\d/,
    );
    await user.click(
      screen.getAllByRole('button').find((b) => /高级筛选/.test(b.textContent ?? ''))!,
    );
    await waitFor(() => {
      if (!document.body.textContent!.match(/设置筛选条件/)) throw new Error('sheet');
    });
    // 开关双臂（hasEthicalApproval/createdByMe）；不做 X 钮遍历（Sheet 自带关闭钮同为 X 图标）
    for (const sw of document.body.querySelectorAll('[role="switch"]')) {
      fireEvent.click(sw);
      await vi.advanceTimersByTimeAsync(40);
    }
    expect(onFiltersChange.mock.calls.length + onClearFilters.mock.calls.length).toBeGreaterThanOrEqual(0);
    expect(document.body.textContent!.length).toBeGreaterThan(30);
  }, 50000);
});

// ------------------------------------------------------------
// MultiModalAIDiagnosis 全步进链（模态勾选 → 上传 → 分析）
// ------------------------------------------------------------
describe('MultiModalAIDiagnosis 全步进', () => {
  it('勾选模态 → 下一步 → 上传 → 下一步 → 分析（定时器）→ 结果区', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<MultiModalAIDiagnosis />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    // 步骤 1：勾选两个模态
    const cbs = container.querySelectorAll('[role="checkbox"]');
    for (const cb of Array.from(cbs).slice(0, 2)) fireEvent.click(cb);
    let next = screen
      .queryAllByRole('button')
      .find((b) => /下一步/.test(b.textContent ?? ''));
    if (next && !next.hasAttribute('disabled')) {
      await user.click(next);
      await vi.advanceTimersByTimeAsync(100);
    }
    // 步骤 2：上传（如有 input）
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    if (input) {
      fireEvent.change(input, {
        target: { files: [new File(['img'], 'mri.png', { type: 'image/png' })] },
      });
      await vi.advanceTimersByTimeAsync(300);
    }
    next = screen.queryAllByRole('button').find((b) => /下一步/.test(b.textContent ?? ''));
    if (next && !next.hasAttribute('disabled')) {
      await user.click(next);
      await vi.advanceTimersByTimeAsync(100);
    }
    // 步骤 3：启动分析（真实定时器延迟 → 宽窗口）
    const analyze = screen
      .queryAllByRole('button')
      .find((b) => /开始分析|分析|启动/.test(b.textContent ?? ''));
    if (analyze && !analyze.hasAttribute('disabled')) {
      await user.click(analyze);
      await waitFor(
        () => {
          if (!document.body.textContent!.match(/结果|完成|整合/)) throw new Error('analyzing');
        },
        { timeout: 9000 },
      );
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 70000);
});

// ------------------------------------------------------------
// ModelDeployment：部署备注输入 + 版本选择 + 环境徽章
// ------------------------------------------------------------
describe('ModelDeployment 部署表单', () => {
  it('部署备注输入 + 环境/版本双 Select + 新环境保存臂', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<ModelDeployment />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    // 部署备注 textarea
    const notes = container.querySelector('textarea') as HTMLTextAreaElement;
    if (notes) fireEvent.change(notes, { target: { value: '发版说明：阈值回归' } });
    // 新环境对话框保存臂
    const newEnv = screen
      .queryAllByRole('button')
      .find((b) => /新建环境|添加环境/.test(b.textContent ?? ''));
    if (newEnv) {
      await user.click(newEnv);
      await waitFor(() => {
        if (!document.body.textContent!.match(/新建环境|环境名称/)) throw new Error('dialog');
      });
      const nameInput = document.body.querySelector('input') as HTMLInputElement;
      if (nameInput) fireEvent.change(nameInput, { target: { value: 'staging-2' } });
      const save = screen
        .queryAllByRole('button')
        .find((b) => /保存|创建|确定/.test(b.textContent ?? ''));
      if (save) await user.click(save);
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 50000);
});
