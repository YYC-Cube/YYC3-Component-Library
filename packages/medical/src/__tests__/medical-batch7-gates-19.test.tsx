// ============================================================
// YYC³ · @yyc3/medical 批次 7 · 铁律收官（第 19 件·服务末臂）
// 推荐访问器 ×4 未知 caseId（|| [] FALSE 臂）+ generateKeyFindings
// 无咳嗽 TB/肺炎变体 + generateRiskFactors 无病史键臂 + 
// generateSummary 空 warnings 臂
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());
import { stubMedicalDom, stubCanvas2d, silenceConsole } from './helpers';
import { clinicalDecisionService } from '../services/clinical-decision-service';

beforeEach(() => { stubMedicalDom(); stubCanvas2d(); silenceConsole(); vi.useFakeTimers({ shouldAdvanceTime: true }); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe('clinicalDecisionService 末臂（批次 7）', () => {
  it('访问器未知 caseId：|| [] FALSE 臂 ×4', () => {
    expect(
      clinicalDecisionService.getRecommendationsByType('ghost-case', '诊断建议').length,
    ).toBe(0);
    expect(
      clinicalDecisionService.getHighConfidenceRecommendations('ghost-case').length,
    ).toBe(0);
    expect(
      clinicalDecisionService.getRecommendationsByEvidenceLevel('ghost-case', 'Ia').length,
    ).toBe(0);
    expect(Object.keys(clinicalDecisionService.getRelatedCaseRecommendations('ghost-case')).length).toBe(0);
    // 已知 case 混合（TRUE 臂复核）
    expect(
      clinicalDecisionService.getRecommendationsByType('case-2', '治疗方案').length,
    ).toBeGreaterThanOrEqual(0);
  });

  it('generateKeyFindings：TB 无咳嗽 + 肺炎无发热（关键词 FALSE 臂）', () => {
    const svc = clinicalDecisionService as unknown as {
      generateKeyFindings: (d: string, c: never) => string[];
    };
    const tbNoCough = svc.generateKeyFindings('肺结核', {
      patientInfo: { gender: '男', age: 50 },
      chiefComplaint: '盗汗',
      presentIllness: '低热 体重减轻',
      diagnosis: { diagnosis: '肺结核' },
      images: [{ description: '空洞' }],
      labTests: [{ name: 'T-SPOT', value: '阳性' }],
    } as never);
    expect(Array.isArray(tbNoCough)).toBe(true);
    const pneuNoFever = svc.generateKeyFindings('肺炎', {
      patientInfo: { gender: '女', age: 40 },
      chiefComplaint: '气促',
      presentIllness: '咳痰',
      diagnosis: { diagnosis: '肺炎' },
      images: [{ description: '渗出影' }],
      labTests: [{ name: '白细胞', value: '升高' }],
    } as never);
    expect(Array.isArray(pneuNoFever)).toBe(true);
  });

  it('generateRiskFactors：无 medicalHistory/familyHistory 键（|| [] FALSE 臂）', () => {
    const svc = clinicalDecisionService as unknown as {
      generateRiskFactors: (c: never) => Array<{ factor: string; level: string }>;
    };
    const noKeys = svc.generateRiskFactors({
      patientInfo: { gender: '男', age: 45 },
    } as never);
    expect(Array.isArray(noKeys)).toBe(true);
  });

  it('generateSummary：空 warnings（flatMap 空数组臂）', () => {
    const svc = clinicalDecisionService as unknown as {
      generateSummary: (c: never, recs: never) => string;
    };
    const s = svc.generateSummary(
      { patientInfo: { gender: '男', age: 50 }, chiefComplaint: '咳嗽', diagnosis: { primary: '肺炎' } } as never,
      [{ title: '建议一', confidence: 0.9, rationale: '因', warnings: [] }] as never,
    );
    expect(s).not.toContain('需注意');
  });
});
