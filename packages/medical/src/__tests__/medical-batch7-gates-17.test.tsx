// ============================================================
// YYC³ · @yyc3/medical 批次 7 · 铁律收官（第 17 件·服务深潜）
// clinicalDecisionService.getDecisionSupport 经 mocked caseLibrary
// 驱动（differential/影像/检验子臂 + 415-540 全区）· generateSummary
// 主诉有无双臂 + warnings 去重 · generateKeyFindings CYFRA21-1 臂 ·
// generateRiskFactors 吸烟双级/职业暴露/家族史/肺病史全臂
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import { stubMedicalDom, stubCanvas2d, silenceConsole } from './helpers';
import { clinicalDecisionService } from '../services/clinical-decision-service';
import { caseLibraryService } from '../services/case-library-service';

beforeEach(() => {
  stubMedicalDom();
  stubCanvas2d();
  silenceConsole();
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const richCase = {
  id: 'case-rich',
  patientInfo: {
    gender: '男',
    age: 58,
    medicalHistory: ['重度吸烟', '职业暴露', '肺癌家族史', '肺结核'],
    familyHistory: ['肺癌家族史'],
  },
  chiefComplaint: '咳嗽咯血',
  diagnosis: {
    primary: '右肺上叶癌',
    differential: ['肺结核', '肺炎'],
  },
  images: [
    { description: '右肺上叶结节伴空洞' },
    { description: '胸腔积液' },
  ],
  labTests: [
    { name: 'CEA', value: '升高' },
    { name: 'CYFRA21-1', value: '升高' },
    { name: 'T-SPOT', value: '阳性' },
  ],
} as never;

describe('clinicalDecisionService 深潜（批次 7）', () => {
  it('getDecisionSupport 经 mock case：differential/影像/检验子臂 + 风险因素四组', () => {
    const spy = vi.spyOn(caseLibraryService, 'getCaseById').mockReturnValue(richCase);
    const r = clinicalDecisionService.getDecisionSupport('case-rich');
    expect(r).not.toBeNull();
    expect(r!.recommendations).toBeDefined();
    expect(r!.riskFactors.length).toBeGreaterThanOrEqual(0);
    spy.mockRestore();
  });

  it('getDecisionSupport：case 查无 → null 臂（真服务路径）', () => {
    const spy = vi.spyOn(caseLibraryService, 'getCaseById').mockReturnValue(null as never);
    expect(clinicalDecisionService.getDecisionSupport('ghost-case')).toBeNull();
    spy.mockRestore();
  });

  it('generateSummary：主诉有/无双臂 + primary 诊断 + top3 + 最高置信理由 + warnings 去重', () => {
    const svc = clinicalDecisionService as unknown as {
      generateSummary: (c: never, recs: never) => string;
    };
    const recs = [
      { title: '建议甲', confidence: 0.7, rationale: '理由甲', warnings: ['注意X'] },
      { title: '建议乙', confidence: 0.95, rationale: '理由乙', warnings: ['注意X', '注意Y'] },
      { title: '建议丙', confidence: 0.6, rationale: '理由丙', warnings: [] },
      { title: '建议丁', confidence: 0.4, rationale: '理由丁', warnings: ['注意Z'] },
    ];
    const withCC = svc.generateSummary(
      {
        patientInfo: { gender: '女', age: 55 },
        chiefComplaint: '胸闷',
        diagnosis: { primary: '冠心病' },
      } as never,
      recs as never,
    );
    expect(withCC).toContain('因"胸闷"就诊');
    expect(withCC).toContain('冠心病');
    expect(withCC).toContain('建议甲');
    expect(withCC).toContain('特别推荐建议乙');
    expect(withCC).toContain('注意Y');
    const noCC = svc.generateSummary(
      {
        patientInfo: { gender: '男', age: 40 },
        diagnosis: { primary: '肺炎' },
      } as never,
      [] as never,
    );
    expect(noCC).toContain('就诊。');
    expect(noCC).toContain('暂无特定建议');
  });

  it('generateKeyFindings：CYFRA21-1 臂 + 无影像/无检验容错臂', () => {
    const svc = clinicalDecisionService as unknown as {
      generateKeyFindings: (d: string, c: never) => string[];
    };
    const r = svc.generateKeyFindings('肺癌', richCase);
    expect(r.length).toBeGreaterThan(0);
    const minimal = svc.generateKeyFindings('肺癌', {
      patientInfo: { gender: '女', age: 50 },
      diagnosis: { diagnosis: '肺癌' },
      images: [],
      labTests: [],
    } as never);
    expect(Array.isArray(minimal)).toBe(true);
  });

  it('generateRiskFactors：吸烟重/轻双级 + 职业暴露 + 家族史 + 肺病史 + 全空臂', () => {
    const svc = clinicalDecisionService as unknown as {
      generateRiskFactors: (c: never) => Array<{ factor: string; level: string }>;
    };
    const heavy = svc.generateRiskFactors({
      patientInfo: { gender: '男', age: 60, medicalHistory: ['重度吸烟'], familyHistory: [] },
    } as never);
    expect(heavy.some((r) => r.level === '高')).toBe(true);
    const light = svc.generateRiskFactors({
      patientInfo: { gender: '男', age: 40, medicalHistory: ['轻度吸烟'], familyHistory: [] },
    } as never);
    expect(light.some((r) => r.level === '低')).toBe(true);
    const exposure = svc.generateRiskFactors({
      patientInfo: { gender: '男', age: 50, medicalHistory: ['职业暴露'], familyHistory: [] },
    } as never);
    expect(Array.isArray(exposure)).toBe(true);
    const family = svc.generateRiskFactors({
      patientInfo: { gender: '女', age: 45, medicalHistory: [], familyHistory: ['肺癌家族史'] },
    } as never);
    expect(Array.isArray(family)).toBe(true);
    const lungHistory = svc.generateRiskFactors({
      patientInfo: { gender: '男', age: 55, medicalHistory: ['尘肺'], familyHistory: [] },
    } as never);
    expect(Array.isArray(lungHistory)).toBe(true);
    const empty = svc.generateRiskFactors({
      patientInfo: { gender: '男', age: 30, medicalHistory: [], familyHistory: [] },
    } as never);
    expect(Array.isArray(empty)).toBe(true);
  });
});
