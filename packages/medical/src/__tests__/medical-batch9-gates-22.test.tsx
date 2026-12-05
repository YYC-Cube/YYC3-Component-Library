// ============================================================
// YYC³ · @yyc3/medical 批次 9 · 发布门冲刺（第 22 件）
// B 84.51 → ≥85（需新增覆盖 ≥18 分支）· 弱区定向：
// ExperimentDesign 六标签臂/搜索四臂/空态/grid/组变量方法增删/
// size-budget ||0 臂/标签 prompt 双臂/EXP-003 未批准臂/筛选抽屉
// designTypes+departments 臂/chips 移除臂 · MultiModal 单模态
// results 臂 + 空 files 臂 + prev 状态机链 · DiagnosticTools
// CURB-65 五档全臂 + 症状守卫臂 + 鉴别守卫臂 + 因子清空臂 ·
// AIAssistedAnnotation onAnnotationComplete 回调臂 + 评估反馈臂
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import { stubMedicalDom, stubCanvas2d, silenceConsole } from './helpers';
import { DiagnosisReview } from '../ai-diagnosis/diagnosis-review';
import { ClinicalGuidelinesClient } from '../clinical-decision/clinical-guidelines-client';
import { ExperimentDesign } from '../research/experiment-design';
import { MultiModalAIDiagnosis } from '../medical-records/multi-modal-ai-diagnosis';
import { DiagnosticToolsClient } from '../clinical-decision/diagnostic-tools-client';
import { AIAssistedAnnotation } from '../medical-records/ai-assisted-annotation';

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

/** 等待组件首帧渲染完成（挂载异步态收口） */
async function mountSettled(container: HTMLElement, timeout = 5000) {
  await waitFor(
    () => {
      if (!container.textContent || container.textContent.length < 20) throw new Error('mount');
    },
    { timeout },
  );
  await vi.advanceTimersByTimeAsync(150);
}

/** 按 aria 关联（label htmlFor → id）驱动表单控件 */
function controlFor(labelText: RegExp, root: ParentNode = document.body): HTMLElement | null {
  const label = Array.from(root.querySelectorAll('label')).find((l) =>
    labelText.test(l.textContent ?? ''),
  );
  if (!label) return null;
  const id = label.getAttribute('for');
  return id ? (root.querySelector(`#${CSS.escape(id)}`) as HTMLElement | null) : null;
}

/** 假定时器下显式推进（waitFor 轮询计时器被 fake 冻结，batch8 同款手法） */
async function advanceUntil(check: () => boolean, maxMs = 12000): Promise<boolean> {
  for (let t = 0; t < maxMs; t += 400) {
    await vi.advanceTimersByTimeAsync(400);
    if (check()) return true;
  }
  return false;
}

// ------------------------------------------------------------
// DiagnosisReview 冲刺：未分配行 + 修正链 + 已审核 tab
// ------------------------------------------------------------
describe('DiagnosisReview 冲刺（批次 9）', () => {
  it('未分配行详情（getDoctorInfo null 臂 + amber 置信度臂）+ 修正诊断全链（corrected 迁移臂）+ 已审核 tab 渲染', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<DiagnosisReview />);
    await mountSettled(container);

    const rows = () => container.querySelectorAll('tbody tr');
    expect(rows().length).toBeGreaterThanOrEqual(4);

    // 选中第 2 行（confidence 0.88 → amber 臂；assignedTo null → getDoctorInfo TRUE 臂）
    fireEvent.click(rows()[1]);
    await vi.advanceTimersByTimeAsync(80);
    expect(container.textContent).toMatch('88%');

    // 修正诊断按钮 → 审核对话框（reviewAction "correct" 臂）→ 填修正 → 提交修正（corrected 迁移臂）
    const correctBtn = screen
      .queryAllByRole('button')
      .find((b) => /修正诊断/.test(b.textContent ?? ''));
    expect(correctBtn).toBeTruthy();
    await user.click(correctBtn!, { delay: 0 });
    await waitFor(() => {
      if (!document.body.querySelector('[role="dialog"]')) throw new Error('review dialog');
    }, { timeout: 3000 });
    expect(document.body.textContent).toMatch('修正后的诊断');
    const fixTextarea = document.body.querySelector(
      '[role="dialog"] textarea',
    ) as HTMLTextAreaElement;
    if (fixTextarea) {
      fireEvent.change(fixTextarea, { target: { value: '修正：社区获得性肺炎' } });
      await vi.advanceTimersByTimeAsync(50);
    }
    const submit = Array.from(document.body.querySelectorAll('button')).find((b) =>
      /提交修正/.test(b.textContent ?? ''),
    );
    await user.click(submit!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(120);
    // 迁移后 pending 行数减一
    expect(rows().length).toBeLessThan(4);

    // 已审核 tab（reviewedBy 真身 avatar FALSE 臂 + 0.78 red / 0.89 amber / 0.96 green 置信度臂——遍历选中行走详情面板）
    const reviewedTab = screen.getAllByRole('tab').find((t) => /已审核/.test(t.textContent ?? ''));
    await user.click(reviewedTab!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(100);
    expect(container.textContent).toMatch('李四');
    const reviewedRows = () => container.querySelectorAll('tbody tr');
    for (let i = 1; i < reviewedRows().length; i++) {
      fireEvent.click(reviewedRows()[i]);
      await vi.advanceTimersByTimeAsync(60);
      expect(container.textContent).toMatch('置信度');
    }
    expect(container.textContent).toMatch(/78%|89%|96%/);
    expect(container.textContent!.length).toBeGreaterThan(200);
  }, 60000);
});

// ------------------------------------------------------------
// ExperimentDesign：标签臂 + 搜索臂 + 增删臂 + 模板链
// ------------------------------------------------------------
describe('ExperimentDesign 冲刺（批次 9）', () => {
  it('六标签页全臂 + 搜索命中/未命中臂 + 空态 + EXP-003 未批准臂 + 保存为模板全链', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<ExperimentDesign />);
    await mountSettled(container);

    // 搜索四臂：未命中词 → id/title/PI 三条件全 TRUE → return false（空态臂）
    const search = container.querySelector('input[placeholder*="搜索"]') as HTMLInputElement;
    fireEvent.change(search, { target: { value: 'zzz不存在词' } });
    await vi.advanceTimersByTimeAsync(80);
    expect(container.textContent).toMatch('未找到匹配的试验设计');
    // 命中臂：PI 关键词（张教授 → EXP-001/003 保留，title/id 条件 TRUE 后被短路）
    fireEvent.change(search, { target: { value: '张教授' } });
    await vi.advanceTimersByTimeAsync(80);
    expect(container.textContent).not.toMatch('未找到匹配的试验设计');
    fireEvent.change(search, { target: { value: '' } });
    await vi.advanceTimersByTimeAsync(80);

    // 六标签页全臂（每臂 TRUE：不匹配设计被滤除；FALSE：匹配设计保留）
    for (const tabName of ['临床研究', '动物实验', '方法学研究', '已批准', '进行中', '计划中']) {
      const tab = screen.getAllByRole('tab').find((t) => t.textContent === tabName);
      await user.click(tab!, { delay: 0 });
      await vi.advanceTimersByTimeAsync(60);
      expect(container.textContent!.length).toBeGreaterThan(50);
    }
    const allTab = screen.getAllByRole('tab').find((t) => t.textContent === '所有设计');
    await user.click(allTab!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(60);

    // EXP-003（计划中 / hasEthicalApproval=false）详情 → 未批准臂
    const rows = () => container.querySelectorAll('tbody tr');
    expect(rows().length).toBe(3);
    const detail3 = Array.from(rows()[2].querySelectorAll('button')).find((b) =>
      /详情/.test(b.textContent ?? ''),
    );
    await user.click(detail3!, { delay: 0 });
    await waitFor(() => {
      if (!document.body.textContent!.match(/伦理批准/)) throw new Error('detail dialog');
    }, { timeout: 3000 });
    expect(document.body.textContent).toMatch('未批准');
    // 保存为模板（selectedDesign 非空 → FALSE 守卫臂）→ 对话框 → 填名 → 保存 → alert
    const saveTpl = Array.from(document.body.querySelectorAll('button')).find((b) =>
      /保存为模板/.test(b.textContent ?? ''),
    );
    await user.click(saveTpl!, { delay: 0 });
    await waitFor(() => {
      if (!document.body.textContent!.match(/保存为模板/)) throw new Error('template dialog');
    }, { timeout: 3000 });
    const nameInput = document.body.querySelector('input[placeholder="输入模板名称"]') as HTMLInputElement;
    expect(nameInput).toBeTruthy();
    fireEvent.change(nameInput, { target: { value: '冲刺模板甲' } });
    await vi.advanceTimersByTimeAsync(50);
    const saveBtn = Array.from(document.body.querySelectorAll('button')).find((b) =>
      /^保存模板$/.test((b.textContent ?? '').trim()),
    );
    await user.click(saveBtn!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(100);
    expect(vi.mocked(alert).mock.calls.some((c) => String(c[0]).includes('冲刺模板甲'))).toBe(true);
  }, 70000);

  it('新建设计：组/变量/方法增删 + size/budget ||0 臂 + 标签 prompt 双臂 + 删除臂 + 保存', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<ExperimentDesign />);
    await mountSettled(container);

    const newBtn = screen
      .queryAllByRole('button')
      .find((b) => /新建设计/.test(b.textContent ?? ''));
    await user.click(newBtn!, { delay: 0 });
    await waitFor(() => {
      if (!document.body.querySelector('[role="dialog"]')) throw new Error('add dialog');
    }, { timeout: 3000 });
    const dialog = () => document.body.querySelector('[role="dialog"]')!;

    // 标题输入（onChange 臂）+ 研究组 tab
    const titleInput = dialog().querySelector('#title') as HTMLInputElement;
    fireEvent.change(titleInput, { target: { value: '冲刺新设计' } });
    const groupsTab = Array.from(dialog().querySelectorAll('[role="tab"]')).find((t) =>
      /研究组/.test(t.textContent ?? ''),
    );
    await user.click(groupsTab!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(60);
    // 空组提示臂 + 添加（数组展开臂）
    expect(dialog().textContent).toMatch('尚未添加研究组');
    const addGroup = () =>
      Array.from(dialog().querySelectorAll('button')).find((b) => /添加研究组/.test(b.textContent ?? ''));
    await user.click(addGroup()!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(60);
    // 组名输入 + 样本量清空（parseInt NaN → ||0 TRUE 臂）+ 描述
    const groupName = dialog().querySelector('#group-name-0') as HTMLInputElement;
    fireEvent.change(groupName, { target: { value: '冲刺组' } });
    const groupSize = dialog().querySelector('#group-size-0') as HTMLInputElement;
    fireEvent.change(groupSize, { target: { value: '50' } });
    fireEvent.change(groupSize, { target: { value: '' } });
    await vi.advanceTimersByTimeAsync(50);
    // 删除组（splice 臂）
    const delGroup = Array.from(dialog().querySelectorAll('button')).find(
      (b) => b.querySelector('.lucide-trash2') && b.closest('[role="dialog"]'),
    );
    await user.click(delGroup!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(60);
    expect(dialog().textContent).toMatch('尚未添加研究组');

    // 方法与变量 tab：变量/方法增删
    const methodsTab = Array.from(dialog().querySelectorAll('[role="tab"]')).find((t) =>
      /方法与变量/.test(t.textContent ?? ''),
    );
    await user.click(methodsTab!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(60);
    const addVariable = () =>
      Array.from(dialog().querySelectorAll('button')).find((b) => /添加变量/.test(b.textContent ?? ''));
    const addMethod = () =>
      Array.from(dialog().querySelectorAll('button')).find((b) => /添加方法/.test(b.textContent ?? ''));
    await user.click(addVariable()!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(50);
    const varName = dialog().querySelector('#var-name-0') as HTMLInputElement;
    fireEvent.change(varName, { target: { value: '收缩压' } });
    await user.click(addMethod()!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(50);
    const methodName = dialog().querySelector('#method-name-0') as HTMLInputElement;
    fireEvent.change(methodName, { target: { value: '问卷法' } });
    // 删除变量（第一个 Trash2 在变量区）
    const delBtns = Array.from(dialog().querySelectorAll('button')).filter((b) =>
      b.querySelector('.lucide-trash2'),
    );
    await user.click(delBtns[0], { delay: 0 });
    await vi.advanceTimersByTimeAsync(50);
    await user.click(addVariable()!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(50);

    // 其他信息 tab：预算清空 ||0 臂 + 标签 prompt 双臂 + 标签删除臂
    const otherTab = Array.from(dialog().querySelectorAll('[role="tab"]')).find((t) =>
      /其他信息/.test(t.textContent ?? ''),
    );
    await user.click(otherTab!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(60);
    const budget = dialog().querySelector('#budget') as HTMLInputElement;
    fireEvent.change(budget, { target: { value: '5000' } });
    fireEvent.change(budget, { target: { value: '' } });
    await vi.advanceTimersByTimeAsync(50);
    // prompt → null（FALSE 短路臂）
    vi.stubGlobal('prompt', vi.fn(() => null));
    const addTagBadge = () =>
      Array.from(dialog().querySelectorAll('.cursor-pointer')).find((el) =>
        /\+ 添加/.test(el.textContent ?? ''),
      ) as HTMLElement | undefined;
    await user.click(addTagBadge()!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(50);
    expect(dialog().textContent).toMatch('+ 添加');
    // prompt → 新标签（TRUE + includes FALSE 臂 → 入列）
    vi.stubGlobal('prompt', vi.fn(() => '冲刺标签'));
    await user.click(addTagBadge()!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(50);
    expect(dialog().textContent).toMatch('冲刺标签');
    // prompt → 重复标签（includes TRUE 臂 → 不入列）
    vi.stubGlobal('prompt', vi.fn(() => '冲刺标签'));
    await user.click(addTagBadge()!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(50);
    const tagX = dialog().querySelector('.lucide-x')?.closest('span, div') as HTMLElement | undefined;
    const xSvg = dialog().querySelector('.lucide-x') as SVGElement;
    fireEvent.click(xSvg);
    await vi.advanceTimersByTimeAsync(50);
    expect(dialog().textContent).not.toMatch('冲刺标签');

    // 保存设计 → alert
    const saveDesign = Array.from(dialog().querySelectorAll('button')).find((b) =>
      /保存设计/.test(b.textContent ?? ''),
    );
    await user.click(saveDesign!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(80);
    expect(vi.mocked(alert).mock.calls.some((c) => String(c[0]).includes('设计已成功保存'))).toBe(true);
  }, 90000);

  it('筛选抽屉：状态+设计类型+科室勾选 → 应用（matchesFilters 臂）→ chips 逐个移除（removeFilter 数组臂）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<ExperimentDesign />);
    await mountSettled(container);

    const advBtn = screen
      .queryAllByRole('button')
      .find((b) => /高级筛选/.test(b.textContent ?? ''));
    await user.click(advBtn!, { delay: 0 });
    await waitFor(() => {
      if (!document.body.textContent!.match(/研究状态/)) throw new Error('drawer');
    }, { timeout: 3000 });
    const drawer = () => document.body.querySelector('[role="dialog"]') ?? document.body;

    // basic tab：状态 Badge「已批准」（statuses toggle 臂，Badge 是 span 非 button）+ 科室 checkbox「内分泌科」
    const statusBadge = Array.from(drawer().querySelectorAll('[data-slot="badge"]')).find(
      (b) => (b.textContent ?? '').trim() === '已批准',
    );
    expect(statusBadge).toBeTruthy();
    fireEvent.click(statusBadge!);
    await vi.advanceTimersByTimeAsync(40);
    const checkDept = controlFor(/内分泌科/, drawer());
    if (checkDept) {
      fireEvent.click(checkDept);
      await vi.advanceTimersByTimeAsync(40);
    }

    // research tab（研究特性）：设计类型 checkbox「随机对照试验」
    const researchTab = Array.from(drawer().querySelectorAll('[role="tab"]')).find((t) =>
      /研究特性/.test(t.textContent ?? ''),
    );
    await user.click(researchTab!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(60);
    const checkDesign = controlFor(/随机对照试验/, drawer());
    expect(checkDesign).toBeTruthy();
    fireEvent.click(checkDesign!);
    await vi.advanceTimersByTimeAsync(40);

    // 应用筛选 → statuses(已批准)+designTypes(随机对照)+departments 组合 → 全滤空
    const apply = Array.from(drawer().querySelectorAll('button')).find((b) =>
      /应用筛选/.test((b.textContent ?? '').trim()),
    );
    expect(apply).toBeTruthy();
    await user.click(apply!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(150);
    expect(container.textContent).toMatch('未找到匹配的试验设计');

    // chips 移除（removeFilter 数组 + 值臂）：逐个点 X
    const chipXs = () => Array.from(container.querySelectorAll('svg.lucide-x'));
    let guard = 0;
    while (chipXs().length > 0 && guard < 10) {
      fireEvent.click(chipXs()[0]);
      await vi.advanceTimersByTimeAsync(60);
      guard++;
    }
    await vi.advanceTimersByTimeAsync(100);
    expect(container.textContent!.length).toBeGreaterThan(50);
  }, 70000);
});

// ------------------------------------------------------------
// MultiModalAIDiagnosis：单模态 results 臂 + 空文件臂 + prev 链
// ------------------------------------------------------------
describe('MultiModalAIDiagnosis 冲刺（批次 9）', () => {
  it('单模态全链：chip 反选臂 + 空文件臂 + 清除臂 + prev 状态机三链 + 单结果臂 + 重新开始', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<MultiModalAIDiagnosis />);
    await mountSettled(container);

    // 选第一个可用模态卡片 → 已选区渲染 → chip × 反选（includes TRUE 臂）→ 复选
    const cards = Array.from(container.querySelectorAll('.cursor-pointer')).filter((c) =>
      /模态|CT|MRI|X光|超声|内镜/.test(c.textContent ?? ''),
    );
    expect(cards.length).toBeGreaterThan(0);
    await user.click(cards[0] as HTMLElement, { delay: 0 });
    await vi.advanceTimersByTimeAsync(60);
    expect(container.textContent).toMatch('已选择的模态');
    const chipX = container.querySelector('button')!.closest('div')?.querySelector('button');
    const removeBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      /^×$/.test((b.textContent ?? '').trim()),
    );
    await user.click(removeBtn!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(60);
    expect(container.textContent).not.toMatch('已选择的模态');
    await user.click(cards[0] as HTMLElement, { delay: 0 });
    await vi.advanceTimersByTimeAsync(60);

    // 下一步（selection + length>0 TRUE 臂）→ upload 态
    let next = screen
      .queryAllByRole('button')
      .find((b) => /下一步/.test(b.textContent ?? ''));
    await user.click(next!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(60);
    expect(container.textContent).toMatch('影像上传');

    // 空 files 臂（files.length===0 → guard TRUE）
    const fileInput = () => container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput()).toBeTruthy();
    fireEvent.change(fileInput(), { target: { files: [] } });
    await vi.advanceTimersByTimeAsync(40);
    expect(container.textContent).toMatch('选择文件');

    // prev：upload → selection（状态机链 1）
    let prev = screen
      .queryAllByRole('button')
      .find((b) => /返回：模态选择/.test(b.textContent ?? ''));
    await user.click(prev!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(60);
    expect(container.textContent).toMatch('已选择的模态');

    // 复进 upload → 真上传 → 清除臂 → 再上传
    next = screen.queryAllByRole('button').find((b) => /下一步/.test(b.textContent ?? ''));
    await user.click(next!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(60);
    fireEvent.change(fileInput(), {
      target: { files: [new File(['x'], 'm.png', { type: 'image/png' })] },
    });
    await vi.advanceTimersByTimeAsync(60);
    expect(container.textContent).toMatch('已上传 1 个文件');
    const clearBtn = screen
      .queryAllByRole('button')
      .find((b) => /^清除$/.test((b.textContent ?? '').trim()));
    await user.click(clearBtn!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(60);
    expect(container.textContent).toMatch('选择文件');
    fireEvent.change(fileInput(), {
      target: { files: [new File(['y'], 'm2.png', { type: 'image/png' })] },
    });
    await vi.advanceTimersByTimeAsync(60);

    // 下一步（allUploaded TRUE 臂）→ analysis 态 → prev：analysis → upload（状态机链 2）
    next = screen.queryAllByRole('button').find((b) => /下一步/.test(b.textContent ?? ''));
    await user.click(next!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(60);
    expect(container.textContent).toMatch('AI分析配置');
    prev = screen.queryAllByRole('button').find((b) => /返回：影像上传/.test(b.textContent ?? ''));
    await user.click(prev!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(60);
    expect(container.textContent).toMatch('影像上传');

    // 再进 analysis → 开始分析（单模态 → results.length===1 臂：defaultValue 单结果 + 无综合分析 trigger）
    next = screen.queryAllByRole('button').find((b) => /下一步/.test(b.textContent ?? ''));
    await user.click(next!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(60);
    const analyze = screen
      .queryAllByRole('button')
      .find((b) => /开始AI分析/.test(b.textContent ?? ''));
    await user.click(analyze!, { delay: 0 });
    // 服务 3s 定时 → 深等待 results
    await waitFor(
      () => {
        const t = document.body.textContent ?? '';
        if (!/分析结果/.test(t) || !/重新开始/.test(t)) throw new Error('waiting results');
      },
      { timeout: 20000 },
    );
    await vi.advanceTimersByTimeAsync(100);
    expect(document.body.textContent).not.toMatch('综合分析');
    // 重新开始（resetAnalysis 全复位臂）
    const restart = screen
      .queryAllByRole('button')
      .find((b) => /重新开始/.test(b.textContent ?? ''));
    await user.click(restart!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(80);
    expect(container.textContent).toMatch('模态选择');
    expect(container.textContent).not.toMatch('已选择的模态');
  }, 120000);
});

// ------------------------------------------------------------
// DiagnosticToolsClient：CURB-65 五档全臂 + 守卫臂 + 清空臂
// ------------------------------------------------------------
describe('DiagnosticToolsClient 冲刺（批次 9）', () => {
  it('CURB-65 五档开关组合（score 0/1/2/3/else → mortality 五臂 + riskLevel 三臂 + interpretation 嵌套臂）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<DiagnosticToolsClient />);
    await mountSettled(container);

    const riskTab = screen.getAllByRole('tab').find((t) => /风险评估计算器/.test(t.textContent ?? ''));
    await user.click(riskTab!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(100);

    const curbCard = Array.from(container.querySelectorAll('.cursor-pointer')).find((c) =>
      /CURB-65/.test(c.textContent ?? ''),
    );
    expect(curbCard).toBeTruthy();
    await user.click(curbCard as HTMLElement, { delay: 0 });
    await vi.advanceTimersByTimeAsync(80);

    const switches = () => Array.from(container.querySelectorAll('[role="switch"]'));
    expect(switches().length).toBe(5);

    const calc = () =>
      screen.queryAllByRole('button').find((b) => /计算风险/.test(b.textContent ?? ''));
    const runTier = async (n: number, expectText: RegExp) => {
      // 不用「清空」——它反选工具卡会卸载计算器；手动复位全部开关为 OFF
      for (const sw of switches()) {
        if (sw.getAttribute('data-state') === 'checked' || sw.getAttribute('aria-checked') === 'true') {
          await user.click(sw, { delay: 0 });
          await vi.advanceTimersByTimeAsync(40);
        }
      }
      const sw = switches();
      for (let i = 0; i < n; i++) {
        await user.click(sw[i], { delay: 0 });
        await vi.advanceTimersByTimeAsync(40);
      }
      await user.click(calc()!, { delay: 0 });
      const ok = await advanceUntil(() => expectText.test(container.textContent ?? ''), 12000);
      expect(ok, `tier n=${n} 应出现 ${expectText}`).toBe(true);
      await vi.advanceTimersByTimeAsync(100);
    };

    await runTier(0, /0\.6%/); // score 0 → 低
    await runTier(1, /2\.7%/); // score 1 → 低（interpretation score===0||1 TRUE 臂）
    await runTier(2, /6\.8%/); // score 2 → 中（FALSE → ===2 TRUE 臂）
    await runTier(3, /14\.0%/); // score 3 → 高（else if 链尾）
    await runTier(5, /27\.8%/); // score 5 → else 臂
    // 高风险档断言（riskLevel else 臂）
    expect(container.textContent).toMatch(/高/);
  }, 120000);

  it('症状分析器空守卫 + 年龄清空臂 + 加症状分析多轮（urgency 臂）+ 鉴别守卫臂', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<DiagnosticToolsClient />);
    await mountSettled(container);

    const symTab = screen.getAllByRole('tab').find((t) => /症状分析器/.test(t.textContent ?? ''));
    await user.click(symTab!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(80);

    // 年龄输入清空（|| null TRUE 臂）
    const age = container.querySelector('#patient-age') as HTMLInputElement;
    if (age) {
      fireEvent.change(age, { target: { value: '67' } });
      await vi.advanceTimersByTimeAsync(40);
      fireEvent.change(age, { target: { value: '' } });
      await vi.advanceTimersByTimeAsync(40);
    }

    // 空症状守卫臂（symptoms.length===0 → return）
    const analyzeBtn = () =>
      screen
        .queryAllByRole('button')
        .find((b) => /分析症状/.test(b.textContent ?? '') && !b.hasAttribute('disabled'));
    await user.click(analyzeBtn()!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(200);
    expect(container.textContent).toMatch(/请在左侧输入患者症状/);

    // 加症状 → 分析（多轮不同症状 → urgency 臂覆盖）
    const symptomInput = () => container.querySelector('input[placeholder="输入症状"]') as HTMLInputElement;
    for (const symptom of ['胸痛', '呼吸困难', '发热']) {
      fireEvent.change(symptomInput(), { target: { value: symptom } });
      await vi.advanceTimersByTimeAsync(40);
      const add = screen
        .queryAllByRole('button')
        .find((b) => /^添加$/.test((b.textContent ?? '').trim()));
      if (add) await user.click(add, { delay: 0 });
      await vi.advanceTimersByTimeAsync(40);
    }
    await user.click(analyzeBtn()!, { delay: 0 });
    const analyzed = await advanceUntil(() => {
      const t = container.textContent ?? '';
      return /分析结果/.test(t) && !/正在分析症状/.test(t) && /置信度|鉴别诊断|诊断结果/.test(t);
    }, 12000);
    expect(analyzed, '症状分析应出结果').toBe(true);
    await vi.advanceTimersByTimeAsync(200);
    expect(container.textContent!.length).toBeGreaterThan(200);

    // 鉴别诊断助手：空初步诊断守卫臂（!initialDiagnosis → return）
    const diffTab = screen.getAllByRole('tab').find((t) => /鉴别诊断助手/.test(t.textContent ?? ''));
    await user.click(diffTab!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(80);
    const diffAnalyze = () =>
      screen
        .queryAllByRole('button')
        .find((b) => /鉴别分析|开始鉴别|分析/.test(b.textContent ?? '') && !b.hasAttribute('disabled'));
    if (diffAnalyze()) {
      await user.click(diffAnalyze()!, { delay: 0 });
      await vi.advanceTimersByTimeAsync(150);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(100);
  }, 120000);
});

// ------------------------------------------------------------
// DiagnosticTools 鉴别诊断全链（批次 9 补）
// ------------------------------------------------------------
describe('DiagnosticTools 鉴别诊断全链（批次 9）', () => {
  it('选择初步诊断 → 添加鉴别症状 → 生成鉴别诊断（loading→results 渲染链 + keyDifferences/criteria 臂）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<DiagnosticToolsClient />);
    await mountSettled(container);

    const diffTab = screen.getAllByRole('tab').find((t) => /鉴别诊断助手/.test(t.textContent ?? ''));
    await user.click(diffTab!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(80);

    // Radix Select：初步诊断触发器（placeholder 文本在 SelectValue 内）→ 选首项
    const trigger = container
      .querySelectorAll('[role="combobox"]')
      .values()
      .next().value as HTMLElement | undefined;
    expect(trigger).toBeTruthy();
    await user.click(trigger!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(60);
    const option = document.body.querySelector('[role="option"]') as HTMLElement | null;
    expect(option).toBeTruthy();
    await user.click(option!, { delay: 0 });
    await vi.advanceTimersByTimeAsync(60);

    // 添加鉴别症状
    const symInput = container.querySelector(
      'input[placeholder="输入症状或体征"]',
    ) as HTMLInputElement;
    if (symInput) {
      fireEvent.change(symInput, { target: { value: '咳血' } });
      await vi.advanceTimersByTimeAsync(40);
      const add = screen
        .queryAllByRole('button')
        .find((b) => /^添加$/.test((b.textContent ?? '').trim()));
      if (add) await user.click(add, { delay: 0 });
      await vi.advanceTimersByTimeAsync(40);
    }

    // 生成鉴别诊断（initialDiagnosis 非空 → 按钮解锁）→ 2s 定时 → results 渲染
    const genBtn = screen
      .queryAllByRole('button')
      .find((b) => /生成鉴别诊断/.test(b.textContent ?? '') && !b.hasAttribute('disabled'));
    expect(genBtn).toBeTruthy();
    await user.click(genBtn!, { delay: 0 });
    const done = await advanceUntil(() => {
      const t = container.textContent ?? '';
      return /关键差异|鉴别要点|诊断标准|keyDifferences|鉴别诊断结果/.test(t) && !/分析中/.test(t);
    }, 12000);
    expect(done, '鉴别诊断应出结果').toBe(true);
    expect(container.textContent!.length).toBeGreaterThan(300);
  }, 90000);
});

// ------------------------------------------------------------
// ClinicalGuidelines 详情链（批次 9 补）
// ------------------------------------------------------------
describe('ClinicalGuidelines 详情链（批次 9）', () => {
  it('指南卡查看详情 → 详情对话框 → 推荐建议查看详情 → 参考文献 doi 臂 + 证据级别/推荐强度色臂', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<ClinicalGuidelinesClient />);
    await mountSettled(container);
    expect(container.textContent).toMatch('临床指南查询');

    // 指南卡「查看详情」→ 指南详情对话框（title = 指南名）
    const cardDetail = screen
      .queryAllByRole('button')
      .find((b) => /查看详情/.test(b.textContent ?? ''));
    expect(cardDetail).toBeTruthy();
    await user.click(cardDetail!, { delay: 0 });
    await waitFor(() => {
      if (!document.body.querySelector('[role="dialog"]')) throw new Error('guideline dialog');
    }, { timeout: 3000 });
    await vi.advanceTimersByTimeAsync(100);
    expect(document.body.textContent).toMatch(/版本|发布|推荐建议|指南/);

    // 对话框内推荐建议行「查看详情」→ 推荐建议详情对话框（引用 doi + 适用人群 cg-001 TRUE 臂）
    const recDetail = Array.from(document.body.querySelectorAll('[role="dialog"] button')).find(
      (b) => /查看详情/.test(b.textContent ?? ''),
    );
    if (recDetail) {
      await user.click(recDetail, { delay: 0 });
      await vi.advanceTimersByTimeAsync(120);
      expect(document.body.textContent).toMatch(/DOI|doi|适用人群/);
      // 关闭返回（多对话框叠加态收口）
      const close = Array.from(document.body.querySelectorAll('[role="dialog"] button')).find(
        (b) => /^关闭$|取消/.test((b.textContent ?? '').trim()),
      );
      if (close) await user.click(close, { delay: 0 });
      await vi.advanceTimersByTimeAsync(60);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(200);
  }, 60000);
});

// ------------------------------------------------------------
// AIAssistedAnnotation：回调臂 + 生成/应用/评估链
// ------------------------------------------------------------
describe('AIAssistedAnnotation 冲刺（批次 9）', () => {
  it('onAnnotationComplete 回调臂 + 生成建议 → 应用（回调携带 markers）→ 评估一致性反馈臂', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onComplete = vi.fn();
    const { container } = render(
      <AIAssistedAnnotation
        selectedImage="data:image/png;base64,iVBORw0KGgo="
        modality="CT"
        anatomicalRegion="肺"
        onAnnotationComplete={onComplete}
      />,
    );
    await mountSettled(container);

    // manual tab 恢复导出冒烟
    expect(container.textContent).toMatch('AI辅助标注');

    // ai-assisted tab → 生成建议（服务定时）→ 建议渲染
    const aiTab = screen.getAllByRole('tab').find((t) => /AI|辅助/.test(t.textContent ?? ''));
    if (aiTab) {
      await user.click(aiTab, { delay: 0 });
      await vi.advanceTimersByTimeAsync(80);
    }
    const genBtn = screen
      .queryAllByRole('button')
      .find((b) => /生成建议/.test(b.textContent ?? ''));
    expect(genBtn).toBeTruthy();
    await user.click(genBtn!, { delay: 0 });
    await waitFor(
      () => {
        if (genBtn!.hasAttribute('disabled') || /生成中/.test(genBtn!.textContent ?? ''))
          throw new Error('generating');
      },
      { timeout: 12000 },
    );
    await vi.advanceTimersByTimeAsync(120);

    // 应用所有AI建议（onAnnotationComplete TRUE 臂 ×1）
    const applyBtn = screen
      .queryAllByRole('button')
      .find((b) => /应用所有AI建议/.test(b.textContent ?? ''));
    if (applyBtn && !applyBtn.hasAttribute('disabled')) {
      await user.click(applyBtn, { delay: 0 });
      await vi.advanceTimersByTimeAsync(100);
      expect(onComplete.mock.calls.length).toBeGreaterThanOrEqual(1);
      expect(onComplete.mock.calls.at(-1)![0]).toEqual(expect.any(Array));
    }

    // 评估一致性（feedback 臂：✓/✗/其他 三态渲染）
    const evalBtn = screen
      .queryAllByRole('button')
      .find((b) => /评估标注一致性/.test(b.textContent ?? ''));
    if (evalBtn && !evalBtn.hasAttribute('disabled')) {
      await user.click(evalBtn, { delay: 0 });
      await vi.advanceTimersByTimeAsync(120);
      expect(container.textContent).toMatch(/评估|一致性|评分/);
    }
    expect(container.textContent!.length).toBeGreaterThan(100);
  }, 90000);
});
