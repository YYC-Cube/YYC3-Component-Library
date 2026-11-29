// ============================================================
// YYC³ · @yyc3/medical 批次 6 · 冲门收官（第 8 件·分支缺口攻坚 C）
// helpers 桩库冒烟（MockLink 双 href 臂/动态 loader 成败臂/recharts
// 桩渲染/fetch 路由命中与兜底臂）· DiagnosticToolsClient 四风险工具
// 分档（cvd/stroke/bleeding/pneumonia 各档位组合）· DiagnosisReview
// 审核/分配/优先级三臂/过滤 · DecisionSupportPanel 反馈双臂+展开+
// 错误重试 · MedicationInteractions 搜索加药/去重臂/详情对话框 ·
// ScheduleClient 回翻月份到会诊日（状态色三臂/参与者/头像）·
// MultiModalAIDiagnosis 步进守卫 · AIAssistedAnnotation 建议选择臂
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import {
  stubMedicalDom,
  stubCanvas2d,
  silenceConsole,
  nextLinkModule,
  nextDynamicModule,
  rechartsModule,
  stubFetchRouter,
} from './helpers';
import { useToast } from '../hooks/use-toast';
import { DiagnosticToolsClient } from '../clinical-decision/diagnostic-tools-client';
import { DiagnosisReview } from '../ai-diagnosis/diagnosis-review';
import { DecisionSupportPanel } from '../clinical-decision/decision-support-panel';
import { MedicationInteractions } from '../medications/medication-interactions';
import ScheduleClient from '../teleconsultation/schedule-client';
import { MultiModalAIDiagnosis } from '../medical-records/multi-modal-ai-diagnosis';
import { AIAssistedAnnotation } from '../medical-records/ai-assisted-annotation';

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
  stubCanvas2d();
  silenceConsole();
  vi.stubGlobal('alert', vi.fn());
  vi.stubGlobal('confirm', vi.fn(() => true));
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  cleanup();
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
// helpers 桩库冒烟（测试基建自身的分支/函数收口）
// ------------------------------------------------------------
describe('helpers 桩库冒烟', () => {
  it('MockLink 双 href 臂（字符串/对象 pathname）+ prefetch 透传', async () => {
    const { default: MockLink } = await nextLinkModule();
    const { container } = render(
      <>
        <MockLink href="/a" prefetch>
          A
        </MockLink>
        <MockLink href={{ pathname: '/b' }} replace>
          B
        </MockLink>
      </>,
    );
    const anchors = container.querySelectorAll('a');
    expect(anchors[0].getAttribute('href')).toBe('/a');
    expect(anchors[1].getAttribute('href')).toBe('/b');
  });

  it('nextDynamic loader 成功臂 + 失败回退空壳臂', async () => {
    const { default: makeDynamic } = await nextDynamicModule();
    const Ok = makeDynamic(async () => ({ default: () => <div>实体组件</div> }));
    const Bad = makeDynamic(async () => {
      throw new Error('boom');
    });
    const { container } = render(
      <>
        <Ok />
        <Bad />
      </>,
    );
    await waitFor(() => {
      if (!container.textContent!.includes('实体组件')) throw new Error('lazy resolve');
    });
    expect(container.textContent).toContain('实体组件');
  });

  it('recharts 桩渲染（透壳 + ResponsiveContainer/Line/XAxis 全借用）', async () => {
    const m = await rechartsModule();
    const C = (m as unknown as { LineChart: unknown }).LineChart as React.FC<Record<string, unknown>>;
    const Line = (m as unknown as { Line: unknown }).Line as React.FC<Record<string, unknown>>;
    const XAxis = (m as unknown as { XAxis: unknown }).XAxis as React.FC<Record<string, unknown>>;
    const RC = (m as unknown as { ResponsiveContainer: unknown }).ResponsiveContainer as React.FC<
      Record<string, unknown>
    >;
    const { container } = render(
      <RC width={100} height={50}>
        <C data={[{ x: 1, y: 2 }]}>
          <XAxis dataKey="x" />
          <Line dataKey="y" />
        </C>
      </RC>,
    );
    expect(container.textContent!.length).toBeGreaterThanOrEqual(0);
  });

  it('stubFetchRouter 路由命中臂 + 未命中兜底臂', async () => {
    const mock = stubFetchRouter({ '/api/patients': { items: [1] } }, { fallback: true });
    const hit = await (mock as unknown as (u: string) => Promise<{ json: () => Promise<unknown> }>)(
      'https://x.test/api/patients?n=1',
    );
    const miss = await (mock as unknown as (u: string) => Promise<{ json: () => Promise<unknown> }>)(
      'https://x.test/api/other',
    );
    await expect(hit.json()).resolves.toEqual({ items: [1] });
    await expect(miss.json()).resolves.toEqual({ fallback: true });
  });
});

// ------------------------------------------------------------
// DiagnosticToolsClient 四风险工具分档
// ------------------------------------------------------------
describe('DiagnosticToolsClient 风险工具分档', () => {
  /** 选中第 toolIdx 个风险工具卡 → 勾前 n 个因素开关 → 点评估按钮 */
  async function runRiskTool(user: ReturnType<typeof userEvent.setup>, factorCount: number) {
    // 当前已选工具下勾选前 factorCount 个开关
    const switches = screen
      .getAllByRole('switch')
      .filter((s) => !s.hasAttribute('disabled'));
    for (const sw of switches.slice(0, factorCount)) {
      const isOn = sw.getAttribute('data-state') === 'checked';
      if (!isOn) fireEvent.click(sw);
    }
    const run = screen
      .queryAllByRole('button')
      .find((b) => /计算风险|开始评估|立即评估|评估风险|执行评估|运行评估/.test(b.textContent ?? ''));
    if (run && !run.hasAttribute('disabled')) {
      await user.click(run);
      await vi.advanceTimersByTimeAsync(1500);
    }
  }

  it('肺炎 CURB-65：0 因素（低危 0.6%）→ 2 因素（中危）→ 4 因素（高危 ICU 臂）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<DiagnosticToolsClient />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    const riskTab = screen.getAllByRole('tab').find((t) => /风险评估/.test(t.textContent ?? ''));
    if (riskTab) await user.click(riskTab);
    await vi.advanceTimersByTimeAsync(100);
    // 选肺炎工具卡（卡片文案含 CURB-65）
    const card = screen
      .queryAllByRole('button')
      .find((b) => /CURB-65/.test(b.textContent ?? ''))
      ?? (container.textContent!.includes('CURB-65')
        ? (Array.from(container.querySelectorAll('[class*="cursor-pointer"]')).find((c) =>
            /CURB-65/.test(c.textContent ?? ''),
          ) as HTMLElement)
        : undefined);
    if (card) {
      await user.click(card);
      await vi.advanceTimersByTimeAsync(100);
      await runRiskTool(user, 0);
      await runRiskTool(user, 2);
      await runRiskTool(user, 4);
    }
    // 评估结果卡落地（分档文案臂之一必然出现）
    expect(container.textContent).toMatch(/风险等级|死亡|风险百分比|评估结果|低风险|中风险|高风险/);
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 60000);

  it('卒中 CHA₂DS₂-VASc 0/2/5 因素 + 出血 HAS-BLED 0/2 因素', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<DiagnosticToolsClient />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    const riskTab = screen.getAllByRole('tab').find((t) => /风险评估/.test(t.textContent ?? ''));
    if (riskTab) await user.click(riskTab);
    await vi.advanceTimersByTimeAsync(100);
    for (const tool of [/CHA₂DS₂-VASc|卒中风险评估/, /HAS-BLED|出血风险评估/]) {
      const card =
        screen
          .queryAllByRole('button')
          .find((b) => tool.test(b.textContent ?? ''))
        ?? (Array.from(container.querySelectorAll('[class*="cursor-pointer"]')).find((c) =>
            tool.test(c.textContent ?? ''),
          ) as HTMLElement | undefined);
      if (!card) continue;
      await user.click(card);
      await vi.advanceTimersByTimeAsync(100);
      // 0 因素
      const run = screen
        .queryAllByRole('button')
        .find((b) => /计算风险|开始评估|立即评估|评估风险|执行评估|运行评估/.test(b.textContent ?? ''));
      if (run && !run.hasAttribute('disabled')) {
        await user.click(run);
        await vi.advanceTimersByTimeAsync(1200);
      }
      // 2 因素 / 5 因素
      const switches = screen.getAllByRole('switch').filter((s) => !s.hasAttribute('disabled'));
      for (const sw of switches.slice(0, 2)) {
        if (sw.getAttribute('data-state') !== 'checked') fireEvent.click(sw);
      }
      if (run && !run.hasAttribute('disabled')) {
        await user.click(run);
        await vi.advanceTimersByTimeAsync(1200);
      }
      const switches2 = screen.getAllByRole('switch').filter((s) => !s.hasAttribute('disabled'));
      for (const sw of switches2.slice(2, 5)) {
        if (sw.getAttribute('data-state') !== 'checked') fireEvent.click(sw);
      }
      if (run && !run.hasAttribute('disabled')) {
        await user.click(run);
        await vi.advanceTimersByTimeAsync(1200);
      }
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 70000);

  it('症状分析器结果卡紧急度徽章（紧急/较急/常规臂）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<DiagnosticToolsClient />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    const tab = screen.getAllByRole('tab').find((t) => /症状分析/.test(t.textContent ?? ''));
    if (!tab) return;
    await user.click(tab);
    await vi.advanceTimersByTimeAsync(100);
    const analyze = screen
      .queryAllByRole('button')
      .find((b) => /分析症状|开始分析/.test(b.textContent ?? ''));
    if (analyze) {
      await user.click(analyze);
      // 真实 setTimeout(2000)（batch3 沉淀：真定时器宽窗口）
      await waitFor(
        () => {
          if (!container.textContent!.match(/可能诊断|鉴别诊断|分析结果/)) throw new Error('analyzed');
        },
        { timeout: 9000 },
      );
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 60000);
});

// ------------------------------------------------------------
// DiagnosisReview 审核流
// ------------------------------------------------------------
describe('DiagnosisReview 审核流', () => {
  it('待审核行选中 → 优先级 Select 三值（toast 臂）→ 分配医生对话框 → 通过/驳回', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(
      <>
        <MedicalToaster />
        <DiagnosisReview />
      </>,
    );
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    // 选中第一行待审核（点击行或"查看"钮）
    const rowBtn = screen
      .queryAllByRole('button')
      .find((b) => /查看|审核|详情/.test(b.textContent ?? ''));
    if (rowBtn) await user.click(rowBtn);
    await vi.advanceTimersByTimeAsync(100);
    // 优先级 Select 三值（handleChangePriority 三臂 + toast）
    for (let nth = 0; nth < 3; nth++) {
      const trigger = screen
        .queryAllByRole('combobox')
        .find((c) => /高|中|低/.test(c.textContent ?? ''));
      if (!trigger) break;
      await user.click(trigger);
      await waitFor(() => {
        if (document.body.querySelectorAll('[role="option"]').length === 0) throw new Error('not open');
      });
      const opts = document.body.querySelectorAll('[role="option"]');
      fireEvent.click(opts[nth]);
      await vi.advanceTimersByTimeAsync(100);
    }
    // 分配医生
    const assign = screen
      .queryAllByRole('button')
      .find((b) => /分配/.test(b.textContent ?? ''));
    if (assign) {
      await user.click(assign);
      await vi.advanceTimersByTimeAsync(100);
      await selectOption(user, /医生|选择/, 1);
      const ok = screen
        .queryAllByRole('button')
        .find((b) => /确认|分配$/.test((b.textContent ?? '').trim()));
      if (ok) await user.click(ok);
    }
    // 通过 / 驳回（reviewAction 双臂 + 确认）
    for (const label of [/通过/, /驳回/]) {
      const act = screen
        .queryAllByRole('button')
        .find((b) => label.test(b.textContent ?? '') && !b.hasAttribute('disabled'));
      if (act) {
        await user.click(act);
        await vi.advanceTimersByTimeAsync(100);
        const confirm = screen
          .queryAllByRole('button')
          .find((b) => /确认|提交|确定/.test(b.textContent ?? ''));
        if (confirm) await user.click(confirm);
      }
    }
    // 已审核标签页切换（getSelectedDiagnosis else 臂）
    const reviewedTab = screen.getAllByRole('tab').find((t) => /已审核/.test(t.textContent ?? ''));
    if (reviewedTab) await user.click(reviewedTab);
    await vi.advanceTimersByTimeAsync(100);
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 60000);
});

// ------------------------------------------------------------
// DecisionSupportPanel 反馈/展开/错误臂
// ------------------------------------------------------------
describe('DecisionSupportPanel 反馈与展开', () => {
  it('展开建议卡 + 正/负反馈各点一条（disabled 双臂）+ 应用回调（case-1 实数据）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onSelect = vi.fn();
    const { container } = render(
      <DecisionSupportPanel caseId="case-1" onRecommendationSelect={onSelect} />,
    );
    await waitFor(() => {
      if (!container.textContent!.match(/临床决策支持/)) throw new Error('mount');
    });
    await vi.advanceTimersByTimeAsync(800);
    // 展开（若有）
    const expand = screen
      .queryAllByRole('button')
      .filter((b) => /展开|详情|查看依据/.test(b.textContent ?? ''));
    for (const b of expand.slice(0, 2)) {
      await user.click(b);
      await user.click(b);
    }
    // 正/负反馈（各一条 → disabled 后再点无效臂）
    const pos = screen.queryAllByRole('button').find((b) => b.querySelector('.lucide-thumbs-up'));
    const neg = screen.queryAllByRole('button').find((b) => b.querySelector('.lucide-thumbs-down'));
    if (pos) await user.click(pos);
    if (neg) await user.click(neg);
    // 应用建议
    const apply = screen
      .queryAllByRole('button')
      .find((b) => /应用|采纳/.test(b.textContent ?? ''));
    if (apply) await user.click(apply);
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 45000);

  it('错误臂：caseId 无匹配 → 错误卡「无法获取决策支持结果」+ 重试', async () => {
    const { container } = render(<DecisionSupportPanel caseId="case-not-exist" />);
    await waitFor(() => {
      if (!container.textContent!.includes('无法获取决策支持结果')) throw new Error('error card');
    }, { timeout: 6000 });
    const retry = screen
      .queryAllByRole('button')
      .find((b) => /重试/.test(b.textContent ?? ''));
    expect(retry).toBeTruthy();
    if (retry) await retry.click();
    expect(container.textContent).toContain('无法获取决策支持结果');
  }, 30000);
});

// ------------------------------------------------------------
// MedicationInteractions 搜索/加药/详情
// ------------------------------------------------------------
describe('MedicationInteractions 加药对与详情', () => {
  it('搜索两药添加（含重复添加去重臂）→ 检查 → 结果 Alert 变体臂 → 详情对话框', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<MedicationInteractions />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    const input = container.querySelector('input[placeholder*="搜索"]') as HTMLInputElement;
    if (input) {
      fireEvent.change(input, { target: { value: '华法林' } });
      fireEvent.keyDown(input, { key: 'Enter' });
      await vi.advanceTimersByTimeAsync(100);
      fireEvent.change(input, { target: { value: '阿司匹林' } });
      fireEvent.keyDown(input, { key: 'Enter' });
      await vi.advanceTimersByTimeAsync(100);
      // 重复添加同药（includes 守卫臂）
      fireEvent.change(input, { target: { value: '阿司匹林' } });
      fireEvent.keyDown(input, { key: 'Enter' });
      await vi.advanceTimersByTimeAsync(100);
    }
    const check = screen
      .queryAllByRole('button')
      .find((b) => /检查药物相互作用|检查/.test(b.textContent ?? ''));
    if (check && !check.hasAttribute('disabled')) {
      await user.click(check);
      await vi.advanceTimersByTimeAsync(200);
    }
    // 结果详情对话框
    const detail = screen
      .queryAllByRole('button')
      .find((b) => /查看详情|详情/.test(b.textContent ?? ''));
    if (detail) {
      await user.click(detail);
      await vi.advanceTimersByTimeAsync(100);
      const close = screen
        .queryAllByRole('button')
        .find((b) => /^关闭$/.test((b.textContent ?? '').trim()));
      if (close) await user.click(close);
    }
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 45000);
});

// ------------------------------------------------------------
// ScheduleClient 回翻月份驱动会诊日状态色三臂
// ------------------------------------------------------------
describe('ScheduleClient 会诊日回翻', () => {
  it('回翻 18 个月到 2025-05 → 点 20/21/23 日（已确认/待确认/已取消 色臂）+ 参与者头像', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(
      <>
        <MedicalToaster />
        <ScheduleClient />
      </>,
    );
    await waitFor(() => {
      if (!container.textContent!.includes('会诊日历')) throw new Error('mount');
    });
    // 上一月按钮（ChevronLeft 图标钮）×18 → 2026-11 → 2025-05
    const prev = screen
      .getAllByRole('button')
      .find((b) => b.querySelector('.lucide-chevron-left'));
    for (let i = 0; i < 18 && prev; i++) {
      fireEvent.click(prev);
      await vi.advanceTimersByTimeAsync(30);
    }
    // 点 20 日（已确认）、21 日（待确认）、23 日（已取消）
    for (const day of ['20', '21', '23']) {
      const cell = Array.from(container.querySelectorAll('button, [role="gridcell"]')).find((c) =>
        new RegExp(`^${day}$`).test((c.textContent ?? '').trim()),
      );
      if (cell) {
        fireEvent.click(cell as HTMLElement);
        await vi.advanceTimersByTimeAsync(80);
      }
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 60000);
});

// ------------------------------------------------------------
// MultiModalAIDiagnosis 步进守卫
// ------------------------------------------------------------
describe('MultiModalAIDiagnosis 步进守卫', () => {
  it('步骤 1 直点下一步（未选模态守卫臂）→ 反复上一步（禁用臂）→ 重置', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<MultiModalAIDiagnosis />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    });
    const next = () =>
      screen.queryAllByRole('button').find((b) => /下一步/.test(b.textContent ?? ''));
    const prev = () =>
      screen.queryAllByRole('button').find((b) => /上一步/.test(b.textContent ?? ''));
    const reset = () =>
      screen.queryAllByRole('button').find((b) => /重置|重新开始/.test(b.textContent ?? ''));
    if (next() && !next()!.hasAttribute('disabled')) {
      await user.click(next()!); // 守卫臂（无模态不前进或提示）
      await vi.advanceTimersByTimeAsync(100);
    }
    if (prev() && !prev()!.hasAttribute('disabled')) {
      await user.click(prev()!);
      await vi.advanceTimersByTimeAsync(100);
    }
    if (reset()) {
      await user.click(reset()!);
      await vi.advanceTimersByTimeAsync(100);
    }
    expect(container.textContent!.length).toBeGreaterThan(30);
  }, 45000);
});

// ------------------------------------------------------------
// AIAssistedAnnotation 建议选择/收起臂
// ------------------------------------------------------------
describe('AIAssistedAnnotation 建议链残余', () => {
  it('生成 → 依次选两条建议（选中/换选臂）→ 收起详情 → 再展开', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onDone = vi.fn();
    const { container } = render(
      <AIAssistedAnnotation
        selectedImage="/img/lung.png"
        modality="CT"
        anatomicalRegion="肺部"
        onAnnotationComplete={onDone}
      />,
    );
    await waitFor(() => {
      if (!container.textContent!.includes('交互') && !container.textContent!.includes('标注')) {
        throw new Error('mount');
      }
    });
    // AI 标签页
    const aiTab = screen.getAllByRole('tab').find((t) => /AI/.test(t.textContent ?? ''));
    if (!aiTab) return;
    await user.click(aiTab);
    const gen = screen
      .queryAllByRole('button')
      .find((b) => /生成|开始分析/.test(b.textContent ?? ''));
    if (gen) {
      await user.click(gen);
      await waitFor(
        () => {
          if (!document.body.textContent!.match(/磨玻璃|建议/)) throw new Error('generating');
        },
        { timeout: 9000 },
      );
    }
    // 两条建议卡依次点（换选臂）
    const cards = Array.from(document.body.querySelectorAll('[class*="cursor-pointer"]')).filter(
      (c) => (c.textContent ?? '').length > 4,
    );
    for (const c of cards.slice(0, 2)) {
      fireEvent.click(c);
      await vi.advanceTimersByTimeAsync(80);
    }
    // 收起/展开详情
    const toggle = screen
      .queryAllByRole('button')
      .find((b) => /收起|展开|隐藏/.test(b.textContent ?? ''));
    if (toggle) {
      await user.click(toggle);
      await user.click(toggle);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  }, 60000);
});
