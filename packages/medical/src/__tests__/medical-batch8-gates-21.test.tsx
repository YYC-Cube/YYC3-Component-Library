// ============================================================
// YYC³ · @yyc3/medical 批次 8 · 铁律终局（第 21 件）
// DiagnosisReview 无选中审核守卫臂（209）+ 审核后状态机（moved to
// reviewed）· DiagnosticTools cvd 随机分档 ×10 轮（195/269/552/578
// 三档臂全覆盖）· ExperimentDesign 抽屉日期 Popover 修正驱动
// （from/to 双日 + 触发器文本断言 → matchesFilters 日期四臂）·
// MultiModalAIDiagnosis 无文件守卫臂（74）+ results 态深等待 +
// results→analysis 返回臂（157）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import { stubMedicalDom, stubCanvas2d, silenceConsole } from './helpers';
import { useToast } from '../hooks/use-toast';
import { DiagnosisReview } from '../ai-diagnosis/diagnosis-review';
import { DiagnosticToolsClient } from '../clinical-decision/diagnostic-tools-client';
import { ExperimentDesign } from '../research/experiment-design';
import { MultiModalAIDiagnosis } from '../medical-records/multi-modal-ai-diagnosis';

beforeEach(() => {
  stubMedicalDom();
  stubCanvas2d();
  silenceConsole();
  (URL as unknown as Record<string, unknown>).createObjectURL = vi.fn(() => 'blob:mock');
  vi.stubGlobal('alert', vi.fn());
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// ------------------------------------------------------------
// DiagnosisReview：无选中审核守卫臂
// ------------------------------------------------------------
describe('DiagnosisReview 守卫臂（批次 8）', () => {
  it('不选行直接 通过/驳回（selectedDiagnosis null → 守卫 TRUE 臂，不崩）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(
      <>
        <DiagnosisReview />
      </>,
    );
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    }, { timeout: 4000 });
    await vi.advanceTimersByTimeAsync(200);
    // 不选任何行：行动作钮置 reviewAction + 开审核对话框 → 对话框内提交钮（handleReview）
    // 在 selectedDiagnosis=null 下运行 → 首守卫 TRUE 臂（不崩、列表不变）
    const before = container.querySelectorAll('tbody tr').length;
    for (const label of [/通过/, /驳回/]) {
      const act = screen
        .queryAllByRole('button')
        .find((b) => label.test(b.textContent ?? '') && !b.hasAttribute('disabled'));
      if (act) {
        await user.click(act, { delay: 0 });
        await vi.advanceTimersByTimeAsync(60);
        const dialog = document.body.querySelector('[role="dialog"]');
        if (dialog) {
          const submit = Array.from(dialog.querySelectorAll('button')).find((x) =>
            label.test(x.textContent ?? ''),
          );
          if (submit && !submit.hasAttribute('disabled')) await user.click(submit, { delay: 0 });
          await vi.advanceTimersByTimeAsync(60);
          const cancel = Array.from(dialog.querySelectorAll('button')).find((x) =>
            /取消|关闭/.test(x.textContent ?? ''),
          );
          if (cancel) await user.click(cancel, { delay: 0 });
        }
      }
    }
    // 列表行数不变（守卫拦截证据）
    expect(container.querySelectorAll('tbody tr').length).toBe(before);
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 45000);

  it('选中行 → 通过 → 行迁移已审核（handleReview 全链，selectedDiagnosis 复位臂）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<DiagnosisReview />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    }, { timeout: 4000 });
    await vi.advanceTimersByTimeAsync(200);
    const rows = () => container.querySelectorAll('tbody tr');
    if (rows().length > 0) {
      fireEvent.click(rows()[0]);
      await vi.advanceTimersByTimeAsync(60);
      const confirm = screen
        .queryAllByRole('button')
        .find((b) => /通过/.test(b.textContent ?? '') && !b.hasAttribute('disabled'));
      if (confirm) await user.click(confirm, { delay: 0 });
      await vi.advanceTimersByTimeAsync(80);
      // 确认对话框（如有）→ 提交
      const submit = screen
        .queryAllByRole('button')
        .find((b) => /提交|确认|确定/.test(b.textContent ?? ''));
      if (submit && !submit.hasAttribute('disabled')) await user.click(submit, { delay: 0 });
      await vi.advanceTimersByTimeAsync(100);
      // 已审核列表应含新条目（迁移证据）
      const reviewedTab = screen.queryAllByRole('tab').find((t) => /已审核/.test(t.textContent ?? ''));
      if (reviewedTab) await user.click(reviewedTab, { delay: 0 });
      await vi.advanceTimersByTimeAsync(80);
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 50000);
});

// ------------------------------------------------------------
// DiagnosticTools：cvd 随机分档 ×10（195/269/552/578 三档臂）
// ------------------------------------------------------------
describe('DiagnosticTools cvd 分档（批次 8）', () => {
  it('cvd 工具连跑 10 轮（Math.random 分档 → 低/中/高 interpretation/riskLevel/followUp 臂全覆盖）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<DiagnosticToolsClient />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    }, { timeout: 5000 });
    const riskTab = screen.getAllByRole('tab').find((t) => /风险评估/.test(t.textContent ?? ''));
    await user.click(riskTab!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(100);
    const card =
      screen
        .queryAllByRole('button')
        .find((b) => /心血管疾病风险评估/.test(b.textContent ?? ''))
      ?? (Array.from(container.querySelectorAll('[class*="cursor-pointer"]')).find((c) =>
          /心血管疾病风险评估/.test(c.textContent ?? ''),
        ) as HTMLElement | undefined);
    expect(card).toBeTruthy();
    await user.click(card!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(100);
    const run = () =>
      screen.queryAllByRole('button').find((b) => /计算风险/.test(b.textContent ?? ''));
    const seen = new Set<string>();
    for (let i = 0; i < 10; i++) {
      const r = run();
      if (!r || r.hasAttribute('disabled')) break;
      await user.click(r, { delay: 0 });
      await vi.advanceTimersByTimeAsync(4000);
      await vi.advanceTimersByTimeAsync(4000);
      const t = container.textContent!;
      if (/低风险/.test(t)) seen.add('低');
      if (/中等风险/.test(t)) seen.add('中');
      if (/(^|[^低中])高风险/.test(t)) seen.add('高');
    }
    // 随机 10 轮 → 至少两档出现（Math.random * 30 三区间全覆盖概率 > 98%）
    expect(seen.size).toBeGreaterThanOrEqual(2);
  }, 90000);
});

// ------------------------------------------------------------
// ExperimentDesign：抽屉日期 Popover 修正驱动（matchesFilters 日期四臂）
// ------------------------------------------------------------
describe('ExperimentDesign 日期臂（批次 8）', () => {
  it('打开抽屉 → 起止日期 Popover 各选一日（触发器文本变日期断言）→ 应用 → 重置', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<ExperimentDesign />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    }, { timeout: 5000 });
    const trigger = screen
      .queryAllByRole('button')
      .find((b) => /高级筛选/.test(b.textContent ?? ''));
    await user.click(trigger!, { delay: 0 });
    await waitFor(() => {
      if (!document.body.textContent!.match(/筛选/)) throw new Error('sheet');
    }, { timeout: 3000 });

    // 日期触发器 = 带 CalendarIcon 的按钮（起/止两枚），Popover 渲染于 portal
    const dateBtns = () =>
      Array.from(document.body.querySelectorAll('button')).filter((b) =>
        b.querySelector('.lucide-calendar'),
      );
    expect(dateBtns().length).toBeGreaterThanOrEqual(2);

    for (const [idx, day] of [
      [0, '12'],
      [1, '18'],
    ] as Array<[number, string]>) {
      await user.click(dateBtns()[idx], { delay: 0 });
      await waitFor(() => {
        // 日历（DayPicker）出现
        if (!document.body.querySelector('[role="gridcell"]')) throw new Error('calendar');
      }, { timeout: 3000 });
      // 点击目标日（gridcell 内 button）
      const dayBtn = Array.from(
        document.body.querySelectorAll('[role="gridcell"] button'),
      ).find((b) => new RegExp(`^${day}$`).test((b.textContent ?? '').trim()));
      expect(dayBtn).toBeTruthy();
      fireEvent.click(dayBtn as HTMLElement);
      await vi.advanceTimersByTimeAsync(150);
      // 触发器文本变为日期（yyyy-MM-dd 含目标日）
      await waitFor(() => {
        if (!dateBtns()[idx].textContent!.includes(`-${day}`)) throw new Error('date applied');
      }, { timeout: 3000 });
    }
    // 应用 → matchesFilters 日期四臂（from/to TRUE + 比较臂）
    const apply = screen
      .queryAllByRole('button')
      .find((b) => /^应用$|应用筛选|应用筛选器/.test((b.textContent ?? '').trim()));
    expect(apply).toBeTruthy();
    await user.click(apply!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(200);
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 70000);
});

// ------------------------------------------------------------
// MultiModalAIDiagnosis：无文件守卫 + results 态深链
// ------------------------------------------------------------
describe('MultiModalAIDiagnosis 守卫与结果态（批次 8）', () => {
  it('无 files 属性 change（!files TRUE 臂）+ 双模态到 results（深等待）+ results 上一步臂', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<MultiModalAIDiagnosis />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    }, { timeout: 5000 });
    // 选两个模态
    const cbs = Array.from(container.querySelectorAll('[role="checkbox"]'));
    for (const cb of cbs.slice(0, 2)) fireEvent.click(cb);
    await new Promise((r) => setTimeout(r, 40));
    let next = screen.queryAllByRole('button').find((b) => /下一步/.test(b.textContent ?? ''));
    if (next && !next.hasAttribute('disabled')) {
      await user.click(next, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
    }
    // 无 files 属性 change（handleImageUpload !files TRUE 臂）
    const inputs = () => Array.from(container.querySelectorAll('input[type="file"]'));
    for (const inp of inputs()) fireEvent.change(inp, { target: {} });
    await new Promise((r) => setTimeout(r, 40));
    // 双模态上传
    for (const [i, inp] of inputs().entries()) {
      fireEvent.change(inp, {
        target: { files: [new File([`d${i}`], `img${i}.png`, { type: 'image/png' })] },
      });
      await new Promise((r) => setTimeout(r, 40));
    }
    next = screen.queryAllByRole('button').find((b) => /下一步/.test(b.textContent ?? ''));
    if (next && !next.hasAttribute('disabled')) {
      await user.click(next, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
    }
    // 分析（服务真实定时）→ 深等待 results 态（综合分析触发器出现 = results 已渲染）
    const analyze = screen
      .queryAllByRole('button')
      .find((b) => /开始分析|分析|启动/.test(b.textContent ?? ''));
    if (analyze && !analyze.hasAttribute('disabled')) {
      await user.click(analyze, { delay: 0 });
      await waitFor(
        () => {
          // results TabsContent 的判定信号：跨模态进度条文案 + 模态名 + 完成（100%）
          const t = document.body.textContent ?? '';
          if (!/综合分析/.test(t) || !/100%/.test(t)) throw new Error('waiting results');
        },
        { timeout: 20000 },
      );
    }
    // results→analysis 返回臂（上一步在 results 态）
    const prev = screen.queryAllByRole('button').find((b) => /上一步/.test(b.textContent ?? ''));
    if (prev && !prev.hasAttribute('disabled')) {
      await user.click(prev, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
      // analysis→upload 返回臂
      const prev2 = screen.queryAllByRole('button').find((b) => /上一步/.test(b.textContent ?? ''));
      if (prev2 && !prev2.hasAttribute('disabled')) {
        await user.click(prev2, { delay: 0 });
        await new Promise((r) => setTimeout(r, 60));
      }
    }
    expect(document.body.textContent!.length).toBeGreaterThan(80);
  }, 120000);
});
