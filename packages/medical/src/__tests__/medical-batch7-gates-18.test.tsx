// ============================================================
// YYC³ · @yyc3/medical 批次 7 · 铁律收官（第 18 件·服务全臂收口）
// generateKeyFindings/generateRiskFactors 关键词全簇（presentIllness/
// medicalHistory 集中供给）+ getDecisionSupport 无 differential 臂
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());
import { stubMedicalDom, stubCanvas2d, silenceConsole } from './helpers';
import { clinicalDecisionService } from '../services/clinical-decision-service';
import { caseLibraryService } from '../services/case-library-service';

beforeEach(() => { stubMedicalDom(); stubCanvas2d(); silenceConsole(); vi.useFakeTimers({ shouldAdvanceTime: true }); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe('clinicalDecisionService 全臂收口（批次 7）', () => {
  it('generateKeyFindings：咳嗽/咯血/胸痛/体重减轻/盗汗/发热/气促/咳痰 全簇 + 三诊断分派', () => {
    const svc = clinicalDecisionService as unknown as {
      generateKeyFindings: (d: string, c: never) => string[];
    };
    const fullCase = {
      patientInfo: { gender: '男', age: 60 },
      chiefComplaint: '咳嗽 咯血 胸痛 体重减轻',
      presentIllness: '伴盗汗 发热 气促 咳痰',
      diagnosis: { diagnosis: '肺癌' },
      images: [
        { description: '结节 肿块 空洞 结核 钙化 渗出影' },
      ],
      labTests: [
        { name: 'CEA', value: '升高' },
        { name: 'CYFRA21-1', value: '升高' },
        { name: 'T-SPOT', value: '阳性' },
        { name: '白细胞', value: '升高' },
        { name: '结核菌素试验', value: '阳性' },
      ],
    };
    for (const d of ['肺癌', '肺结核', '肺炎', '其他']) {
      const r = svc.generateKeyFindings(d, fullCase as never);
      expect(Array.isArray(r)).toBe(true);
    }
  });

  it('generateRiskFactors：吸烟重/轻 + 职业暴露四词 + 家族史 + 肺病史四词 + 全空', () => {
    const svc = clinicalDecisionService as unknown as {
      generateRiskFactors: (c: never) => Array<{ factor: string; level: string }>;
    };
    const mega = svc.generateRiskFactors({
      patientInfo: {
        gender: '男',
        age: 65,
        medicalHistory: ['重度吸烟', '>20包年', '职业暴露', '粉尘', '石棉', '放射性物质', '肺结核', '尘肺', '慢阻肺', '间质性肺疾病'],
        familyHistory: ['肺癌家族史'],
      },
    } as never);
    expect(mega.length).toBeGreaterThanOrEqual(4);
    const mild = svc.generateRiskFactors({
      patientInfo: {
        gender: '男',
        age: 40,
        medicalHistory: ['轻度吸烟', '<10包年'],
        familyHistory: [],
      },
    } as never);
    expect(mild.some((r) => r.level === '低')).toBe(true);
    const empty = svc.generateRiskFactors({
      patientInfo: { gender: '男', age: 30, medicalHistory: [], familyHistory: [] },
    } as never);
    expect(Array.isArray(empty)).toBe(true);
  });

  it('getDecisionSupport：无 differential（|| [] 臂）+ 无 labTests/images 容错', () => {
    const spy = vi.spyOn(caseLibraryService, 'getCaseById').mockReturnValue({
      id: 'case-min',
      patientInfo: { gender: '男', age: 50, medicalHistory: [], familyHistory: [] },
      chiefComplaint: '咳嗽',
      diagnosis: { primary: '肺炎', differential: undefined },
      images: undefined,
      labTests: undefined,
    } as never);
    const r = clinicalDecisionService.getDecisionSupport('case-min');
    expect(r).not.toBeNull();
    expect(r!.differentialDiagnoses).toEqual([]);
    spy.mockRestore();
  });
});
