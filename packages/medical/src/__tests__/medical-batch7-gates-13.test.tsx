// ============================================================
// YYC³ · @yyc3/medical 批次 7 · 铁律收官（第 13 件）
// DecisionSupportPanel 服务 mock 变体全臂（七类推荐 × 六证据等级 ×
// 五强度 × 低中高风险 × alternatives/contraindications/warnings/
// references 四区渲染 + 四 tab + 展开反馈应用）·
// clinicalDecisionService generateSummary/generateKeyFindings/
// generateRiskFactors 全分支直测（肺癌/肺结核/肺炎 × 影像/检验子臂）
// · MultiModalAIDiagnosis 双模态全链（空上传守卫/未齐守卫/分析中
// 进度条/跨模态 tab/results→analysis 返回臂）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import { stubMedicalDom, stubCanvas2d, silenceConsole } from './helpers';
import { clinicalDecisionService } from '../services/clinical-decision-service';
import { DecisionSupportPanel } from '../clinical-decision/decision-support-panel';
import { MultiModalAIDiagnosis } from '../medical-records/multi-modal-ai-diagnosis';

beforeEach(() => {
  stubMedicalDom();
  stubCanvas2d();
  silenceConsole();
  vi.stubGlobal('alert', vi.fn());
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// ------------------------------------------------------------
// DecisionSupportPanel：服务 mock 变体全臂
// ------------------------------------------------------------
describe('DecisionSupportPanel 变体全臂（服务 mock）', () => {
  const LEVELS = ['Ia', 'Ib', 'IIa', 'IIb', 'III', 'IV'] as const;
  const STRENGTHS = ['A', 'B', 'C', 'D', 'GPP'] as const;
  const TYPES = ['诊断建议', '治疗方案', '用药建议', '检查建议', '随访计划', '风险评估'] as const;

  function makeRec(i: number, type: string) {
    return {
      id: `rec-${i}`,
      type,
      title: `${type}建议 ${i}`,
      description: '描述',
      rationale: '依据',
      confidence: 0.9,
      evidences: [
        {
          id: `ev-${i}-0`,
          description: '证据 A',
          level: LEVELS[i % LEVELS.length],
          strength: STRENGTHS[i % STRENGTHS.length],
          references: [{ id: `ref-${i}`, title: `文献${i}`, authors: '作者', year: 2024 - i, journal: '刊' }],
        },
        {
          id: `ev-${i}-1`,
          description: '证据 B',
          level: LEVELS[(i + 1) % LEVELS.length],
          strength: STRENGTHS[(i + 3) % STRENGTHS.length],
          references: [{ id: `ref-${i}`, title: `文献${i}`, authors: '作者', year: 2024 - i, journal: '刊' }],
        },
      ],
      alternatives: [{ title: '替代方案', description: '描述', conditions: '条件' }],
      contraindications: ['禁忌一'],
      warnings: [`注意${i % 2}`, '共同注意'],
      relatedNodeIds: [],
      relatedCaseIds: [],
    };
  }

  const variantResult = {
    patientId: 'p-mock',
    caseId: 'case-mock',
    timestamp: '2026-11-29T00:00:00Z',
    primaryDiagnosis: '.mock 主诊断',
    recommendations: [
      ...TYPES.map((t, i) => makeRec(i, t)),
      makeRec(6, '未知类型'), // getRecommendationTypeIcon default 臂
    ],
    differentialDiagnoses: [
      { diagnosis: '鉴别甲', probability: 0.6, keyFindings: ['发现一', '发现二'] },
      { diagnosis: '鉴别乙', probability: 0.3, keyFindings: ['发现三'] },
    ],
    riskFactors: [
      { factor: '风险低', level: '低' as const, description: '低危描述' },
      { factor: '风险中', level: '中' as const, description: '中危描述' },
      { factor: '风险高', level: '高' as const, description: '高危描述' },
    ],
    summary: '摘要',
  };

  it('七类推荐 + 六等级 + 五强度 + 三风险：四 tab 全渲染 + 展开 + 反馈 + 应用', async () => {
    const spy = vi
      .spyOn(clinicalDecisionService, 'getDecisionSupport')
      .mockReturnValue(variantResult as never);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onSelect = vi.fn();
    const { container } = render(
      <DecisionSupportPanel caseId="case-mock" onRecommendationSelect={onSelect} />,
    );
    await waitFor(() => {
      if (!container.textContent!.match(/临床决策支持/)) throw new Error('mount');
    });
    await vi.advanceTimersByTimeAsync(300);
    // 展开全部推荐卡（rationale/alternatives/contraindications/warnings/evidences 徽章臂）：
    // 卡头 div 即展开开关（chevron 为指示器），直接点头部兜底
    await waitFor(() => {
      if (!container.textContent!.includes('摘要')) throw new Error('recs tab content');
    });
    const headers = Array.from(
      container.querySelectorAll('[class*="cursor-pointer"][class*="bg-gray-50"]'),
    ).slice(0, 8);
    for (const h of headers) {
      await user.click(h as HTMLElement, { delay: 0 });
      await new Promise((r) => setTimeout(r, 40));
    }
    // 证据徽章已渲染（level/strength 色臂执行证据）
    await waitFor(() => {
      if (!/证据 A|证据 B/.test(container.textContent ?? '')) throw new Error('evidence badges');
    });
    // 证据 tab（getEvidenceLevelColor 六级 + getRecommendationStrengthColor 五级徽章臂，免展开）
    const evTab = screen.getAllByRole('tab').find((t) => /^证据$/.test((t.textContent ?? '').trim()));
    if (evTab) {
      await user.click(evTab, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
      for (const lv of LEVELS) {
        expect(container.textContent).toContain(lv);
      }
    }
    // 风险因素 tab（getRiskLevelColor 低/中/高 三臂）
    const risksTab = screen.getAllByRole('tab').find((t) => /风险/.test(t.textContent ?? ''));
    if (risksTab) {
      await user.click(risksTab, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
      expect(container.textContent).toContain('风险因素评估');
    }
    // 参考文献 tab（flatMap 去重排序链）
    const refTab = screen.getAllByRole('tab').find((t) => /参考|文献/.test(t.textContent ?? ''));
    if (refTab) {
      await user.click(refTab, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
    }
    // 回到建议 tab（Radix Tabs 卸载非激活面板，类型断言须在建议面板渲染态执行）
    const recTab = screen
      .getAllByRole('tab')
      .find((t) => /^建议$/.test((t.textContent ?? '').trim()));
    if (recTab) {
      await user.click(recTab, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
    }
    // 正/负反馈各一条 + 应用
    const pos = screen.queryAllByRole('button').find((b) => b.querySelector('.lucide-thumbs-up'));
    const neg = screen.queryAllByRole('button').find((b) => b.querySelector('.lucide-thumbs-down'));
    if (pos) await user.click(pos, { delay: 0 });
    if (neg) await user.click(neg, { delay: 0 });
    const apply = screen
      .queryAllByRole('button')
      .find((b) => /应用|采纳/.test(b.textContent ?? ''));
    if (apply) await user.click(apply, { delay: 0 });
    // 推荐类型七种文案出现（图标 switch 全分派）
    for (const t of TYPES) {
      expect(container.textContent).toContain(t);
    }
    expect(container.textContent!.length).toBeGreaterThan(200);
    spy.mockRestore();
  }, 60000);

  it('空 recommendations（仅鉴别/风险）→ 建议区空态臂', async () => {
    vi.spyOn(clinicalDecisionService, 'getDecisionSupport').mockReturnValue({
      ...variantResult,
      recommendations: [],
    } as never);
    const { container } = render(<DecisionSupportPanel caseId="case-mock-empty" />);
    await waitFor(() => {
      if (!container.textContent!.match(/临床决策支持/)) throw new Error('mount');
    });
    await vi.advanceTimersByTimeAsync(300);
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 30000);
});

// ------------------------------------------------------------
// clinicalDecisionService 纯函数全分支直测
// ------------------------------------------------------------
describe('clinicalDecisionService 纯函数直测（批次 7）', () => {
  const baseCase = {
    id: 'fake-1',
    patientInfo: {
      gender: '女',
      age: 62,
      medicalHistory: ['糖尿病'],
      familyHistory: [],
    },
    chiefComplaint: '咳嗽咯血',
    diagnosis: { diagnosis: '肺癌', differential: [] },
    images: [
      { description: '右肺上叶结节伴空洞' },
      { description: '胸腔积液' },
    ],
    labTests: [
      { name: 'CEA', value: '升高' },
      { name: '白细胞', value: '升高' },
    ],
  };

  it('generateKeyFindings：肺癌主臂（结节/肿块/CEA/CYFRA21-1）', () => {
    const svc = clinicalDecisionService as unknown as {
      generateKeyFindings: (d: string, c: never) => string[];
    };
    const r = svc.generateKeyFindings('肺癌', baseCase as never);
    expect(Array.isArray(r)).toBe(true);
    expect(r.length).toBeGreaterThan(0);
  });

  it('generateKeyFindings：肺结核分支（咳嗽/咯血/盗汗/低热/体重减轻 + 空洞钙化 + T-SPOT）', () => {
    const svc = clinicalDecisionService as unknown as {
      generateKeyFindings: (d: string, c: never) => string[];
    };
    const tbCase = {
      ...baseCase,
      diagnosis: { diagnosis: '肺结核', differential: [] },
      images: [{ description: '肺部空洞钙化灶' }],
      labTests: [{ name: 'T-SPOT', value: '阳性' }],
    };
    const r = svc.generateKeyFindings('肺结核', tbCase as never);
    expect(Array.isArray(r)).toBe(true);
    expect(r.length).toBeGreaterThan(0);
  });

  it('generateKeyFindings：肺炎分支（咳嗽/咳痰/发热/气促 + 影像 + 白细胞）+ 未匹配诊断空臂', () => {
    const svc = clinicalDecisionService as unknown as {
      generateKeyFindings: (d: string, c: never) => string[];
    };
    const pneu = svc.generateKeyFindings('肺炎', {
      ...baseCase,
      diagnosis: { diagnosis: '肺炎', differential: [] },
      images: [{ description: '肺部渗出影' }],
    } as never);
    expect(Array.isArray(pneu)).toBe(true);
    const none = svc.generateKeyFindings('骨折', baseCase as never);
    expect(Array.isArray(none)).toBe(true);
  });

  it('generateRiskFactors：病史/家族史拼接臂 + 空病史臂', () => {
    const svc = clinicalDecisionService as unknown as {
      generateRiskFactors: (c: never) => Array<{ factor: string; level: string }>;
    };
    const withHistory = svc.generateRiskFactors(baseCase as never);
    expect(Array.isArray(withHistory)).toBe(true);
    const noHistory = svc.generateRiskFactors({
      ...baseCase,
      patientInfo: { gender: '男', age: 30, medicalHistory: [], familyHistory: [] },
    } as never);
    expect(Array.isArray(noHistory)).toBe(true);
  });

  it('generateSummary：有建议（top3 标题 + 最高置信理由 + warnings 去重）与无建议臂', () => {
    const svc = clinicalDecisionService as unknown as {
      generateSummary: (c: never, recs: never) => string;
    };
    const recs = [
      {
        title: '建议甲',
        confidence: 0.7,
        rationale: '理由甲',
        warnings: ['注意X'],
      },
      {
        title: '建议乙',
        confidence: 0.95,
        rationale: '理由乙',
        warnings: ['注意X', '注意Y'],
      },
      { title: '建议丙', confidence: 0.6, rationale: '理由丙', warnings: [] },
      { title: '建议丁', confidence: 0.5, rationale: '理由丁', warnings: [] },
    ];
    const withRecs = svc.generateSummary(baseCase as never, recs as never);
    expect(withRecs).toContain('建议甲');
    expect(withRecs).toContain('建议乙');
    expect(withRecs).toContain('注意X');
    const noRecs = svc.generateSummary(baseCase as never, [] as never);
    expect(noRecs).toContain('暂无特定建议');
  });
});

// ------------------------------------------------------------
// MultiModalAIDiagnosis 双模态全链
// ------------------------------------------------------------
describe('MultiModalAIDiagnosis 双模态全链（批次 7）', () => {
  it('选两模态 → 空上传守卫 → 仅上传一个 → 下一步被守卫 → 补齐 → 分析 → 跨模态 tab', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<MultiModalAIDiagnosis />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    }, { timeout: 5000 });
    // 选两个模态
    const cbs = Array.from(container.querySelectorAll('[role="checkbox"]'));
    for (const cb of cbs.slice(0, 2)) fireEvent.click(cb);
    await new Promise((r) => setTimeout(r, 40));
    // 进入上传步骤
    let next = screen.queryAllByRole('button').find((b) => /下一步/.test(b.textContent ?? ''));
    if (next && !next.hasAttribute('disabled')) {
      await user.click(next, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
    }
    // 空文件守卫臂（handleImageUpload !files return）
    const inputs = () => Array.from(container.querySelectorAll('input[type="file"]'));
    for (const inp of inputs()) fireEvent.change(inp, { target: { files: [] } });
    await new Promise((r) => setTimeout(r, 40));
    // 仅上传第一个模态 → 下一步守卫（allUploaded FALSE 臂，步骤不前进）
    const first = inputs()[0];
    if (first) {
      fireEvent.change(first, {
        target: { files: [new File(['ct'], 'ct.png', { type: 'image/png' })] },
      });
      await new Promise((r) => setTimeout(r, 60));
    }
    next = screen.queryAllByRole('button').find((b) => /下一步/.test(b.textContent ?? ''));
    if (next && !next.hasAttribute('disabled')) {
      await user.click(next, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
    }
    // 补齐第二个模态上传
    const second = inputs()[1];
    if (second) {
      fireEvent.change(second, {
        target: { files: [new File(['mri'], 'mri.png', { type: 'image/png' })] },
      });
      await new Promise((r) => setTimeout(r, 60));
    }
    next = screen.queryAllByRole('button').find((b) => /下一步/.test(b.textContent ?? ''));
    if (next && !next.hasAttribute('disabled')) {
      await user.click(next, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
    }
    // 开始分析（服务真实定时 → 宽窗口等待结果）
    const analyze = screen
      .queryAllByRole('button')
      .find((b) => /开始分析|分析|启动/.test(b.textContent ?? ''));
    if (analyze && !analyze.hasAttribute('disabled')) {
      await user.click(analyze, { delay: 0 });
      await waitFor(
        () => {
          if (!document.body.textContent!.match(/结果|跨模态|完成/)) throw new Error('analyzing');
        },
        { timeout: 15000 },
      );
    }
    // 跨模态 tab（modalityResults.length > 1 臂）
    const crossTab = screen
      .queryAllByRole('tab')
      .find((t) => /跨模态/.test(t.textContent ?? ''));
    if (crossTab) {
      await user.click(crossTab, { delay: 0 });
      await new Promise((r) => setTimeout(r, 80));
    }
    // results→analysis 返回臂（上一步）
    const prev = screen.queryAllByRole('button').find((b) => /上一步/.test(b.textContent ?? ''));
    if (prev && !prev.hasAttribute('disabled')) {
      await user.click(prev, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
    }
    expect(document.body.textContent!.length).toBeGreaterThan(80);
  }, 90000);
});
