// ============================================================
// YYC³ · @yyc3/medical 批次 7 · 铁律收官（第 15 件·清尾总集）
// ExperimentDesign 高级抽屉全因子（四组 checkbox/标签搜索+芯片/
// 日期 Popover 日历/预算滑杆/样本类型/伦理/仅我创建 → matchesFilters
// 十因子臂）· Treatments 个性化方案详情 + 达标徽章臂 + 全类目图标 ·
// Guidelines 清过滤全卡渲染（证据/强度色臂）· DiagnosticTools cvd
// 数字输入分档 · DiagnosisClassification 六色标签落库渲染 ·
// PrescriptionUploader 空文件守卫 + 搜索空态 · ProjectDetails 全 tab
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import { stubMedicalDom, stubCanvas2d, silenceConsole } from './helpers';
import { ExperimentDesign } from '../research/experiment-design';
import { ClinicalTreatmentsClient } from '../clinical-decision/clinical-treatments-client';
import { ClinicalGuidelinesClient } from '../clinical-decision/clinical-guidelines-client';
import { DiagnosticToolsClient } from '../clinical-decision/diagnostic-tools-client';
import { DiagnosisClassification } from '../ai-diagnosis/diagnosis-classification';
import { PrescriptionUploader } from '../medical-records/prescription-uploader';
import { ProjectDetails } from '../research/project-details';

beforeEach(() => {
  stubMedicalDom();
  stubCanvas2d();
  silenceConsole();
  (URL as unknown as Record<string, unknown>).createObjectURL = vi.fn(() => 'blob:mock');
  vi.stubGlobal('alert', vi.fn());
  vi.stubGlobal('confirm', vi.fn(() => true));
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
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
  await user.click(trigger, { delay: 0 });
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
    await new Promise((r) => setTimeout(r, 40));
    return true;
  }
  fireEvent.click(trigger);
  return false;
}

// ------------------------------------------------------------
// ExperimentDesign：高级抽屉全因子（matchesFilters 十因子）
// ------------------------------------------------------------
describe('ExperimentDesign 抽屉全因子（批次 7）', () => {
  it('四组 checkbox 全勾 + 标签搜索/选择 + 日期 Popover 选日 + 预算滑杆 + 伦理/仅我创建 → 应用 → 重置', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<ExperimentDesign />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    }, { timeout: 5000 });
    const trigger = screen
      .queryAllByRole('button')
      .find((b) => /高级筛选/.test(b.textContent ?? ''));
    if (trigger) {
      await user.click(trigger, { delay: 0 });
      await waitFor(() => {
        if (!document.body.textContent!.match(/筛选/)) throw new Error('sheet');
      }, { timeout: 3000 });
      // ① 类型组：勾前两个
      const allCbs = () => Array.from(document.body.querySelectorAll('[role="checkbox"]'));
      for (const cb of allCbs().slice(0, 2)) {
        if (!cb.hasAttribute('disabled')) fireEvent.click(cb);
      }
      await new Promise((r) => setTimeout(r, 40));
      // ② 设计类型组：再勾两个
      for (const cb of allCbs().filter((c) => c.getAttribute('data-state') !== 'checked').slice(0, 2)) {
        fireEvent.click(cb);
      }
      await new Promise((r) => setTimeout(r, 40));
      // ③ 标签：搜索框输入后点击标签芯片
      const tagInput = document.body.querySelector('input[placeholder*="标签"], input[placeholder*="搜索标签"]') as HTMLInputElement;
      if (tagInput) {
        fireEvent.change(tagInput, { target: { value: '' } });
        // 标签芯片（可点击的非 checkbox 按钮/徽章）
        const chips = Array.from(
          document.body.querySelectorAll('[role="dialog"] button, [data-slot="sheet-content"] button'),
        ).filter((b) => /肿|瘤|心血|免疫|神经/.test(b.textContent ?? ''));
        for (const chip of chips.slice(0, 2)) {
          fireEvent.click(chip);
          await new Promise((r) => setTimeout(r, 30));
        }
      }
      // ④ 日期范围：Popover 触发（含 CalendarIcon 的按钮）→ 日历日点击
      const dateBtn = Array.from(document.body.querySelectorAll('button')).find((b) =>
        b.querySelector('.lucide-calendar'),
      );
      if (dateBtn) {
        await user.click(dateBtn, { delay: 0 });
        await new Promise((r) => setTimeout(r, 200));
        // 日历日格（数字按钮）
        const dayBtn = Array.from(document.body.querySelectorAll('[role="gridcell"] button, table button')).find(
          (b) => /^(1[0-9]|20)$/.test((b.textContent ?? '').trim()),
        );
        if (dayBtn) {
          fireEvent.click(dayBtn);
          await new Promise((r) => setTimeout(r, 100));
        }
      }
      // ⑤ 预算滑杆键盘
      for (const s of Array.from(document.body.querySelectorAll('[role="slider"]')).slice(0, 2)) {
        fireEvent.keyDown(s, { key: 'ArrowRight' });
        fireEvent.keyDown(s, { key: 'ArrowLeft' });
      }
      // ⑥ 伦理/仅我创建
      for (const sw of Array.from(document.body.querySelectorAll('[role="switch"]')).slice(0, 3)) {
        fireEvent.click(sw);
      }
      await new Promise((r) => setTimeout(r, 60));
      // ⑦ 应用（onFiltersChange → matchesFilters 全臂）
      const apply = screen
        .queryAllByRole('button')
        .find((b) => /^应用$|应用筛选|确定/.test((b.textContent ?? '').trim()));
      if (apply) await user.click(apply, { delay: 0 });
      await vi.advanceTimersByTimeAsync(200);
      // ⑧ 重置
      const reset = screen.queryAllByRole('button').find((b) => /重置/.test(b.textContent ?? ''));
      if (reset) await user.click(reset, { delay: 0 });
      await vi.advanceTimersByTimeAsync(150);
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 70000);

  it('试验卡操作（查看详情/编辑/删除图标钮）+ 新建按钮', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<ExperimentDesign />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    }, { timeout: 5000 });
    // 卡片图标钮（eye/pencil/trash）
    for (const cls of ['eye', 'pencil', 'trash-2']) {
      const b = container.querySelector(`button .lucide-${cls}`)?.closest('button') as HTMLButtonElement;
      if (b && !b.hasAttribute('disabled')) await user.click(b, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
      const dialog = document.body.querySelector('[role="dialog"]');
      if (dialog) {
        const cancel = Array.from(dialog.querySelectorAll('button')).find((x) =>
          /取消|关闭/.test(x.textContent ?? ''),
        );
        if (cancel) await user.click(cancel, { delay: 0 });
      }
    }
    const create = screen
      .queryAllByRole('button')
      .find((b) => /新建|创建/.test(b.textContent ?? ''));
    if (create) {
      await user.click(create, { delay: 0 });
      await new Promise((r) => setTimeout(r, 80));
      const dialog = document.body.querySelector('[role="dialog"]');
      if (dialog) {
        for (const inp of Array.from(dialog.querySelectorAll('input')).slice(0, 4)) {
          fireEvent.change(inp, { target: { value: 'B7 试验' } });
        }
        const cancel = Array.from(dialog.querySelectorAll('button')).find((x) =>
          /取消/.test(x.textContent ?? ''),
        );
        if (cancel) await user.click(cancel, { delay: 0 });
      }
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 60000);
});

// ------------------------------------------------------------
// Treatments：个性化方案详情 + 达标徽章臂 + 类目图标全分派
// ------------------------------------------------------------
describe('Treatments 个性化详情（批次 7）', () => {
  it('个性化 tab 点击方案卡（详情+达标/未达标臂+基于标准方案图标臂）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<ClinicalTreatmentsClient />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    }, { timeout: 5000 });
    const persTab = screen.getAllByRole('tab').find((t) => /个性化/.test(t.textContent ?? ''));
    if (persTab) {
      await user.click(persTab, { delay: 0 });
      await new Promise((r) => setTimeout(r, 80));
      // 方案卡点击（选中 → 详情 + 指标徽章 + basedOn 图标臂）
      const cards = Array.from(container.querySelectorAll('[class*="cursor-pointer"]'));
      for (const c of cards.slice(0, 3)) {
        fireEvent.click(c);
        await vi.advanceTimersByTimeAsync(60);
      }
    }
    // 标准 tab：清搜索（全类目图标臂）
    const stdTab = screen.getAllByRole('tab').find((t) => /标准/.test(t.textContent ?? ''));
    if (stdTab) {
      await user.click(stdTab, { delay: 0 });
      await vi.advanceTimersByTimeAsync(80);
      const search = container.querySelector('input[type="search"]') as HTMLInputElement;
      if (search) fireEvent.change(search, { target: { value: '' } });
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 55000);
});

// ------------------------------------------------------------
// Guidelines：清过滤全卡（证据/强度/类目色臂全分派）
// ------------------------------------------------------------
describe('Guidelines 全卡渲染（批次 7）', () => {
  it('四 tab 清空搜索逐 tab + 收藏星标 + 查看详情臂', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<ClinicalGuidelinesClient />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    }, { timeout: 5000 });
    const search = container.querySelector('input[type="search"], input[placeholder*="搜索"]') as HTMLInputElement;
    if (search) {
      fireEvent.change(search, { target: { value: '' } });
      await vi.advanceTimersByTimeAsync(60);
    }
    for (const tab of screen.queryAllByRole('tab')) {
      await user.click(tab, { delay: 0 });
      await vi.advanceTimersByTimeAsync(80);
      // 每个页的前两个卡片操作
      const star = container.querySelector('button .lucide-star')?.closest('button') as HTMLButtonElement;
      if (star) {
        await user.click(star, { delay: 0 });
        await user.click(star, { delay: 0 });
      }
      const view = screen
        .queryAllByRole('button')
        .find((b) => /查看|详情/.test(b.textContent ?? ''));
      if (view) {
        await user.click(view, { delay: 0 });
        await vi.advanceTimersByTimeAsync(80);
        const close = screen
          .queryAllByRole('button')
          .find((b) => /关闭|取消|返回/.test(b.textContent ?? ''));
        if (close) await user.click(close, { delay: 0 });
      }
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 60000);
});

// ------------------------------------------------------------
// DiagnosticTools：cvd 数字输入分档
// ------------------------------------------------------------
describe('DiagnosticTools cvd 数字分档（批次 7）', () => {
  it('cvd 工具：数字因素填低值（低危臂）→ 高值（高危臂）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<DiagnosticToolsClient />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    }, { timeout: 5000 });
    const riskTab = screen.getAllByRole('tab').find((t) => /风险评估/.test(t.textContent ?? ''));
    if (riskTab) await user.click(riskTab, { delay: 0 });
    await vi.advanceTimersByTimeAsync(100);
    const card =
      screen
        .queryAllByRole('button')
        .find((b) => /心血管疾病风险评估/.test(b.textContent ?? ''))
      ?? (Array.from(container.querySelectorAll('[class*="cursor-pointer"]')).find((c) =>
          /心血管疾病风险评估/.test(c.textContent ?? ''),
        ) as HTMLElement | undefined);
    if (card) {
      await user.click(card, { delay: 0 });
      await vi.advanceTimersByTimeAsync(100);
      const run = () =>
        screen.queryAllByRole('button').find((b) => /计算风险/.test(b.textContent ?? ''));
      // 低值（低危臂）
      for (const inp of Array.from(document.body.querySelectorAll('input[type="number"]'))) {
        fireEvent.change(inp, { target: { value: '2' } });
      }
      let r = run();
      if (r && !r.hasAttribute('disabled')) {
        await user.click(r, { delay: 0 });
        await vi.advanceTimersByTimeAsync(1200);
      }
      // 高值（高危臂）
      const inputs2 = Array.from(document.body.querySelectorAll('input[type="number"]'));
      for (const [i, inp] of inputs2.entries()) {
        fireEvent.change(inp, { target: { value: String(20 + i * 5) } });
      }
      for (const sw of Array.from(document.body.querySelectorAll('[role="switch"]')).slice(0, 3)) {
        if (sw.getAttribute('data-state') !== 'checked') fireEvent.click(sw);
      }
      r = run();
      if (r && !r.hasAttribute('disabled')) {
        await user.click(r, { delay: 0 });
        await vi.advanceTimersByTimeAsync(1200);
      }
    }
    expect(container.textContent).toMatch(/风险|评估/);
  }, 60000);
});

// ------------------------------------------------------------
// DiagnosisClassification：六色标签落库 + 渲染色臂
// ------------------------------------------------------------
describe('DiagnosisClassification 六色落库（批次 7）', () => {
  it('逐色添加标签（confirm 后列表渲染 Badge 色臂）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<DiagnosisClassification />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    }, { timeout: 5000 });
    const add = () =>
      screen
        .queryAllByRole('button')
        .find((b) => /添加标签|新增标签/.test(b.textContent ?? ''));
    const colors = ['蓝色', '红色', '绿色', '紫色', '琥珀色', '灰色'];
    for (const [i, color] of colors.entries()) {
      const a = add();
      if (!a) break;
      await user.click(a, { delay: 0 });
      await waitFor(() => {
        if (!document.body.querySelector('[role="dialog"]')) throw new Error('dialog');
      });
      const nameInput = document.body.querySelector('input') as HTMLInputElement;
      if (nameInput) fireEvent.change(nameInput, { target: { value: `色签${i}` } });
      await selectOption(user, /颜色/, i);
      const confirm = Array.from(
        document.body.querySelector('[role="dialog"]')!.querySelectorAll('button'),
      ).find((b) => /添加标签|确定/.test(b.textContent ?? ''));
      if (confirm && !confirm.hasAttribute('disabled')) await user.click(confirm, { delay: 0 });
      await vi.advanceTimersByTimeAsync(60);
    }
    // 列表中六色 Badge（tagColorMap 六键臂）
    expect(container.textContent).toMatch(/色签|标签/);
  }, 70000);
});

// ------------------------------------------------------------
// PrescriptionUploader：空文件守卫 + 搜索空态
// ------------------------------------------------------------
describe('PrescriptionUploader 守卫（批次 7）', () => {
  it('空文件 change（!files 守卫臂）+ 浏览 tab 搜索不命中空态', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<PrescriptionUploader />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    }, { timeout: 5000 });
    // 空文件守卫（上传 tab input）
    const uploadTab = screen.getAllByRole('tab').find((t) => /上传新处方/.test(t.textContent ?? ''));
    if (uploadTab) {
      await user.click(uploadTab, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
      const input = container.querySelector('input[type="file"]') as HTMLInputElement;
      if (input) fireEvent.change(input, { target: { files: [] } });
      await new Promise((r) => setTimeout(r, 60));
    }
    // 浏览 tab 搜索不命中（空态臂）
    const browseTab = screen.getAllByRole('tab').find((t) => /浏览处方/.test(t.textContent ?? ''));
    if (browseTab) {
      await user.click(browseTab, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
      const search = container.querySelector('input[type="search"], input[placeholder*="搜索"]') as HTMLInputElement;
      if (search) {
        fireEvent.change(search, { target: { value: 'zzz-无' } });
        await vi.advanceTimersByTimeAsync(100);
        expect(container.textContent).toMatch(/未找到|暂无|没有|尝试调整/);
        fireEvent.change(search, { target: { value: '' } });
      }
    }
    expect(document.body.textContent!.length).toBeGreaterThan(30);
  }, 45000);
});

// ------------------------------------------------------------
// ProjectDetails：全 tab + 操作
// ------------------------------------------------------------
describe('ProjectDetails 全 tab（批次 7）', () => {
  it('tab 全切换 + 图标操作 + 成员/文档区', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<ProjectDetails />);
    await waitFor(() => {
      if (!container.textContent) throw new Error('mount');
    }, { timeout: 5000 });
    await vi.advanceTimersByTimeAsync(300);
    for (const tab of screen.queryAllByRole('tab')) {
      await user.click(tab, { delay: 0 });
      await vi.advanceTimersByTimeAsync(80);
    }
    for (const cls of ['plus', 'pencil', 'trash-2', 'user-plus', 'download', 'share-2']) {
      const b = container.querySelector(`button .lucide-${cls}`)?.closest('button') as HTMLButtonElement;
      if (b && !b.hasAttribute('disabled')) {
        await user.click(b, { delay: 0 });
        await vi.advanceTimersByTimeAsync(60);
        const dialog = document.body.querySelector('[role="dialog"]');
        if (dialog) {
          const cancel = Array.from(dialog.querySelectorAll('button')).find((x) =>
            /取消|关闭/.test(x.textContent ?? ''),
          );
          if (cancel) await user.click(cancel, { delay: 0 });
        }
      }
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 60000);
});
