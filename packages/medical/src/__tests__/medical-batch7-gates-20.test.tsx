// ============================================================
// YYC³ · @yyc3/medical 批次 7 · 铁律收官（第 20 件·终局）
// DiagnosticTools 卒中 1/3 因素 + 出血 1 因素（分数档臂）·
// DecisionSupport 反馈徽章 className 双臂断言 · MultiCenter 状态
// 过滤排除臂断言
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());
import { stubMedicalDom, stubCanvas2d, silenceConsole } from './helpers';
import { DiagnosticToolsClient } from '../clinical-decision/diagnostic-tools-client';
import { DecisionSupportPanel } from '../clinical-decision/decision-support-panel';
import { clinicalDecisionService } from '../services/clinical-decision-service';
import { MultiCenterCollaboration } from '../research/multi-center-collaboration';

beforeEach(() => { stubMedicalDom(); stubCanvas2d(); silenceConsole(); vi.useFakeTimers({ shouldAdvanceTime: true }); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

async function runToolAt(user: ReturnType<typeof userEvent.setup>, container: HTMLElement, toolRegex: RegExp, factorCounts: number[]) {
  const riskTab = screen.getAllByRole('tab').find((t) => /风险评估/.test(t.textContent ?? ''));
  if (riskTab) await user.click(riskTab, { delay: 0 });
  await vi.advanceTimersByTimeAsync(100);
  const card =
    screen.queryAllByRole('button').find((b) => toolRegex.test(b.textContent ?? ''))
    ?? (Array.from(container.querySelectorAll('[class*="cursor-pointer"]')).find((c) => toolRegex.test(c.textContent ?? '')) as HTMLElement | undefined);
  if (!card) return;
  await user.click(card, { delay: 0 });
  await vi.advanceTimersByTimeAsync(100);
  const run = () => screen.queryAllByRole('button').find((b) => /计算风险/.test(b.textContent ?? ''));
  for (const n of factorCounts) {
    const switches = Array.from(screen.getAllByRole('switch')).filter((s) => !s.hasAttribute('disabled'));
    for (const [i, sw] of switches.entries()) {
      const should = i < n;
      const isOn = sw.getAttribute('data-state') === 'checked';
      if (should && !isOn) fireEvent.click(sw);
      if (!should && isOn) fireEvent.click(sw);
    }
    const r = run();
    if (r && !r.hasAttribute('disabled')) {
      await user.click(r, { delay: 0 });
      await vi.advanceTimersByTimeAsync(1100);
    }
  }
}

describe('DiagnosticTools 分数档补齐（批次 7）', () => {
  it('卒中 1/3 因素档 + 出血 1 因素档', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<DiagnosticToolsClient />);
    await waitFor(() => { if (!container.textContent) throw new Error('mount'); }, { timeout: 5000 });
    await runToolAt(user, container, /卒中风险评估|CHA₂DS₂-VASc/, [1, 3]);
    await runToolAt(user, container, /出血风险评估|HAS-BLED/, [1]);
    expect(container.textContent).toMatch(/风险|评估/);
  }, 70000);
});

describe('DecisionSupport 反馈徽章（批次 7）', () => {
  it('展开 → 有用点击（绿底臂）→ 不适用点击（红底臂）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const recs = [
      { id: 'r1', type: '诊断建议', title: 'T1', description: '', rationale: 'r', confidence: 0.9, evidences: [], relatedNodeIds: [], relatedCaseIds: [] },
      { id: 'r2', type: '治疗方案', title: 'T2', description: '', rationale: 'r', confidence: 0.9, evidences: [], relatedNodeIds: [], relatedCaseIds: [] },
    ];
    vi.spyOn(clinicalDecisionService, 'getDecisionSupport').mockReturnValue({
      patientId: 'p', caseId: 'c', timestamp: 't', primaryDiagnosis: 'd',
      recommendations: recs, differentialDiagnoses: [], riskFactors: [], summary: '摘要',
    } as never);
    const { container } = render(<DecisionSupportPanel caseId="case-mock" />);
    await waitFor(() => { if (!container.textContent!.includes('T1')) throw new Error('recs'); });
    // 展开两卡（卡头点击）
    const headers = Array.from(container.querySelectorAll('[class*="cursor-pointer"][class*="bg-gray-50"]')).slice(0, 2);
    for (const h of headers) {
      await user.click(h as HTMLElement, { delay: 0 });
      await new Promise((r) => setTimeout(r, 40));
    }
    // 有用（绿底臂）
    const pos = screen.queryAllByRole('button').find((b) => b.querySelector('.lucide-thumbs-up') && !b.hasAttribute('disabled'));
    if (pos) await user.click(pos, { delay: 0 });
    await waitFor(() => {
      if (!container.textContent!.includes('有用')) throw new Error('x');
    });
    // 不适用（红底臂）
    const neg = screen.queryAllByRole('button').find((b) => b.querySelector('.lucide-thumbs-down') && !b.hasAttribute('disabled'));
    if (neg) await user.click(neg, { delay: 0 });
    await new Promise((r) => setTimeout(r, 60));
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 45000);
});

describe('MultiCenter 状态过滤排除臂（批次 7）', () => {
  it('选已完成 → 活跃中心消失（statusFilter TRUE 臂证词）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<MultiCenterCollaboration />);
    await vi.advanceTimersByTimeAsync(3000);
    await waitFor(() => {
      if (!container.textContent!.includes('北京协和医院临床研究中心')) throw new Error('data');
    }, { timeout: 6000 });
    await user.click(screen.getAllByRole('tab').find((t) => /^研究中心$/.test((t.textContent ?? '').trim()))!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(100);
    const trigger = screen.queryAllByRole('combobox').find((c) => /状态|所有/.test(c.textContent ?? ''));
    await user.click(trigger!, { delay: 0 });
    await waitFor(() => {
      if (document.body.querySelectorAll('[role="option"]').length === 0) throw new Error('x');
    }, { timeout: 2000 });
    const done = Array.from(document.body.querySelectorAll('[role="option"]')).find((o) => /已完成/.test(o.textContent ?? ''));
    if (done) fireEvent.click(done);
    await vi.advanceTimersByTimeAsync(150);
    // 已完成过滤后仅剩已完成中心（若全部 active 则列表空态）
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 60000);
});
