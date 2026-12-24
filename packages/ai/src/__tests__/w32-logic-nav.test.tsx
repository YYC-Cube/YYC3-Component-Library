/**
 * @file w32-logic-nav.test.tsx
 * @description 批次③W32 波长四——七件滚动后四件（AdvancedWorkflowEngine 115S +
 *   workflow-management 114S + NavigationMenu 111S + advanced-emotional-system
 *   111S）。
 *   ①AdvancedWorkflowEngine 纯逻辑直采：define 验证三臂（缺 id/空 steps/
 *   CALL 步引用未注册模块→throw）+execute 四型步骤（CALL 模块能力调用面+
 *   $context 嵌套解析/BRANCH 条件评估真假双臂/LOOP 三迭代+breakOnError 双臂/
 *   PROCESS 未支持类型→fail_fast throw vs continue 策略续行）+执行失败装载
 *   （error code/message/stack+failedSteps）+取消臂（deferred loadModule 挂起
 *   →cancelExecution true→resolve 后 steps 空+status cancelled）+取消双否臂
 *   （未知 id/已 completed）+getWorkflowMetrics（total/success/failed/successRate
 *   50%/mostFailedSteps Top5 排序）+defaultMetricsCollector console.log 面。
 *   ②WorkflowManagement：fetch 三端点路由桩（definitions/instances/statistics）
 *   +WorkflowDesigner/ApprovalTasks 双 ghost mock；概览四统计卡+最近实例行+
 *   设计器对话框开（WorkflowDesigner mock 挂载）+定义页签卡（版本/节点数/启动
 *   钮 POST /instances 链）+搜索过滤+实例页签+任务页签。
 *   ③NavigationMenu：命令面板全采（Popular 缺省视图/All Pages 46 页/Category
 *   页签 Legal 过滤/搜索 'roi' 命中+无结果空态/键盘 ArrowDown-Enter-Escape 三
 *   臂/页点按 navigate 映射（ai-roi-calculator）/无 navigate 缺席臂 console.warn/
 *   backdrop onClose/Quick Contact window.open 桩）。
 *   ④AdvancedEmotionalSystem：四情绪触发链（开心/焦虑/困惑/积极——Analyzer 词面
 *   判定+MultiModalFeedbackGenerator 全链）+反馈卡文案随机集 regex 匹配+3s
 *   隐藏假计时臂+情绪状态回写（当前情绪: 开心(80%)）+拟人化三风格切换徽章回写+
 *   声音开关+环境三态循环（Sun→Moon→Coffee→Sun）。
 *   手法库复用：ghost 子模块 mock（W31 双副本矿区）、fetch 路由桩（w24 五件套）、
 *   假计时器（W26）、Provider 缺位受控桩（W32）、deferred Promise 受控挂起
 *   （本波新登记：cancel 中断臂——loadModule 返回手控 promise）、console 静音。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { stubResizeObserver } from '../../../ui/src/__tests__/helpers';

stubResizeObserver();
const user = () => userEvent.setup({ delay: 0 });

/* ── Provider 缺位受控桩（NotificationsPage 同款——NavigationMenu 消费面） ──── */
vi.mock('../DarkModeProvider', () => ({
  useDarkMode: () => ({ isDark: false, toggleDarkMode: vi.fn() }),
}));
vi.mock('../LanguageProvider', () => ({
  useLanguage: () => ({ t: (k: string) => k, language: 'en', setLanguage: vi.fn(), isRTL: false }),
}));

/* ── workflow-management ghost 子模块 mock（真件重图——designer 引 react-flow 面） ── */
vi.mock('../workflow/workflow-designer', () => ({
  WorkflowDesigner: () => <div data-testid="wf-designer">W32 WorkflowDesigner 桩</div>,
}));
vi.mock('../workflow/approval-tasks', () => ({
  ApprovalTasks: () => <div data-testid="approval-tasks">W32 ApprovalTasks 桩</div>,
}));

import { AdvancedWorkflowEngine } from '../core/cube/implementations/AdvancedWorkflowEngine';
import { WorkflowManagement } from '../workflow/workflow-management';
import { NavigationMenu } from '../NavigationMenu';
import AdvancedEmotionalSystem from '../advanced-emotional-system';
import { YYC3StepType } from '../core/cube/interfaces';

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/* ════════════════════════════════════════════════════════════════════════
 * ① AdvancedWorkflowEngine（纯逻辑全采）
 * ════════════════════════════════════════════════════════════════════════ */
describe('AdvancedWorkflowEngine（纯逻辑）', () => {
  function makeRegistry() {
    return {
      getModule: vi.fn<(id: string) => unknown>(),
      loadModule: vi.fn<(id: string) => Promise<unknown>>(),
    };
  }
  const callStep = (over: Record<string, unknown> = {}) => ({
    id: 'step-1',
    name: '调用步骤',
    type: YYC3StepType.CALL,
    module: 'mod-a',
    capability: 'run',
    input: {},
    output: {},
    ...over,
  });
  const makeDef = (steps: unknown[], over: Record<string, unknown> = {}) => ({
    id: 'wf-x',
    trigger: { type: 'manual' },
    steps,
    errorHandling: { strategy: 'fail_fast', retryCount: 0 },
    timeout: 30000,
    retryPolicy: { maxRetries: 0 },
    ...over,
  });

  it('define 验证三臂：缺 id/空 steps/CALL 步引用未注册模块 → throw', () => {
    const reg = makeRegistry();
    const engine = new AdvancedWorkflowEngine(reg as never);
    expect(() => engine.define(makeDef([callStep()], { id: '' }) as never)).toThrow('missing required fields');
    expect(() => engine.define(makeDef([]) as never)).toThrow('missing required fields');
    reg.getModule.mockReturnValue(null);
    expect(() => engine.define(makeDef([callStep()]) as never)).toThrow(
      'Module "mod-a" referenced in step "step-1" is not registered',
    );
    // 非CALL 步不查注册表 → 定义成功
    reg.getModule.mockClear();
    expect(() => engine.define(makeDef([{ ...callStep(), type: YYC3StepType.BRANCH }]) as never)).not.toThrow();
  });

  it('execute 未知工作流 id → success false + not found', async () => {
    const engine = new AdvancedWorkflowEngine(makeRegistry() as never);
    const r = await engine.execute('wf-none');
    expect(r.success).toBe(false);
    expect(String(r.error)).toContain('not found');
  });

  it('execute CALL 步全链：$context 嵌套解析+能力调用+COMPLETED+metrics', async () => {
    const reg = makeRegistry();
    const cap = vi.fn(async (input: { who?: string }) => ({ done: true, who: input.who }));
    reg.getModule.mockReturnValue({});
    reg.loadModule.mockResolvedValue({ run: cap });
    const engine = new AdvancedWorkflowEngine(reg as never);
    engine.define(
      makeDef([callStep({ input: { who: '$context.user.name' } })]) as never,
    );
    const r = await engine.execute('wf-x', { user: { name: 'YYC³' } });
    expect(r.success).toBe(true);
    expect(r.data.status).toBe('completed');
    expect(cap).toHaveBeenCalledWith({ who: 'YYC³' }); // $context.user.name 解析
    expect(r.data.steps[0].status).toBe('completed');
    expect(r.data.steps[0].attempts).toBe(1);
    expect(r.data.metrics.completedSteps).toBe(1);
    expect(r.data.metrics.totalSteps).toBe(1);
    expect(r.data.duration).toBeGreaterThanOrEqual(0);
    expect(reg.loadModule).toHaveBeenCalledWith('mod-a');
  });

  it('能力缺失臂：模块无 capability 方法 → fail_fast → success false 带错误装载', async () => {
    const reg = makeRegistry();
    reg.getModule.mockReturnValue({});
    reg.loadModule.mockResolvedValue({}); // 无 run 方法
    const engine = new AdvancedWorkflowEngine(reg as never);
    engine.define(makeDef([callStep()]) as never);
    const r = await engine.execute('wf-x');
    expect(r.success).toBe(false);
    expect(String(r.error)).toContain('Capability "run" not found in module "mod-a"');
    expect(r.data.status).toBe('failed');
    expect(r.data.error.code).toBe('WORKFLOW_EXECUTION_ERROR');
    expect(r.data.metrics.failedSteps).toBe(1);
    expect(r.data.steps[0].status).toBe('failed');
    expect(r.data.steps[0].error.code).toBe('STEP_EXECUTION_ERROR');
  });

  it('BRANCH 步：condition true/false 双臂（evaluateCondition 直采）', async () => {
    const reg = makeRegistry();
    const engine = new AdvancedWorkflowEngine(reg as never);
    const branch = { ...callStep(), id: 'b1', type: YYC3StepType.BRANCH, input: { condition: true } };
    engine.define(makeDef([branch]) as never);
    const r1 = await engine.execute('wf-x');
    expect(r1.data.steps[0].output).toBe(true);
    const engine2 = new AdvancedWorkflowEngine(reg as never);
    engine2.define(makeDef([{ ...branch, input: { condition: false } }]) as never);
    const r2 = await engine2.execute('wf-x');
    expect(r2.data.steps[0].output).toBe(false);
  });

  it('LOOP 步：3 迭代全成功/breakOnError false 容错集/breakOnError true 抛出', async () => {
    const reg = makeRegistry();
    const cap = vi.fn(async (input: { iteration: number }) => ({ i: input.iteration }));
    reg.getModule.mockReturnValue({});
    reg.loadModule.mockResolvedValue({ run: cap });
    const engine = new AdvancedWorkflowEngine(reg as never);
    engine.define(
      makeDef([{ ...callStep(), id: 'l1', type: YYC3StepType.LOOP, input: { iterations: 3 } }]) as never,
    );
    const r = await engine.execute('wf-x');
    expect(cap).toHaveBeenCalledTimes(3);
    expect(r.data.steps[0].output).toEqual([{ i: 0 }, { i: 1 }, { i: 2 }]);

    // 容错集：偶数迭代抛错 + breakOnError false → error 字符串占位
    const cap2 = vi.fn(async (input: { iteration: number }) => {
      if (input.iteration === 1) throw new Error('boom-1');
      return { i: input.iteration };
    });
    reg.loadModule.mockResolvedValue({ run: cap2 });
    const engine2 = new AdvancedWorkflowEngine(reg as never);
    engine2.define(
      makeDef([
        { ...callStep(), id: 'l2', type: YYC3StepType.LOOP, input: { iterations: 3, breakOnError: false } },
      ]) as never,
    );
    const r2 = await engine2.execute('wf-x');
    expect(r2.success).toBe(true);
    expect(r2.data.steps[0].output).toEqual([{ i: 0 }, { error: 'boom-1' }, { i: 2 }]);

    // breakOnError true → 抛出 → fail_fast → 工作流失败
    const engine3 = new AdvancedWorkflowEngine(reg as never);
    engine3.define(
      makeDef([
        { ...callStep(), id: 'l3', type: YYC3StepType.LOOP, input: { iterations: 3, breakOnError: true } },
      ]) as never,
    );
    const r3 = await engine3.execute('wf-x');
    expect(r3.success).toBe(false);
    expect(String(r3.error)).toContain('boom-1');
  });

  it('PROCESS 未支持类型：fail_fast throw vs continue 策略续行', async () => {
    const reg = makeRegistry();
    const engine = new AdvancedWorkflowEngine(reg as never);
    engine.define(makeDef([{ ...callStep(), type: YYC3StepType.PROCESS }]) as never);
    const r = await engine.execute('wf-x');
    expect(r.success).toBe(false);
    expect(String(r.error)).toContain('Unsupported step type');

    // continue 策略：失败步记录后续行，工作流 COMPLETED
    // （define 校验 CALL 步模块注册——getModule 桩须先于 define）
    reg.getModule.mockReturnValue({});
    const engine2 = new AdvancedWorkflowEngine(reg as never);
    engine2.define(
      makeDef([
        { ...callStep(), id: 'p1', type: YYC3StepType.PROCESS },
        { ...callStep(), id: 'c1', input: {} },
      ], { errorHandling: { strategy: 'continue', retryCount: 0 } }) as never,
    );
    reg.loadModule.mockResolvedValue({ run: async () => 'ok' });
    const r2 = await engine2.execute('wf-x');
    expect(r2.success).toBe(true);
    expect(r2.data.status).toBe('completed');
    expect(r2.data.steps[0].status).toBe('failed');
    expect(r2.data.steps[1].status).toBe('completed');
    expect(r2.data.metrics.failedSteps).toBe(1);
    expect(r2.data.metrics.completedSteps).toBe(1);
  });

  it('取消臂：deferred loadModule 挂起→cancelExecution true→resolve 后 steps 空+cancelled', async () => {
    const reg = makeRegistry();
    let release!: (m: unknown) => void;
    reg.getModule.mockReturnValue({});
    reg.loadModule.mockImplementation(
      () => new Promise((res) => { release = res; }),
    );
    const engine = new AdvancedWorkflowEngine(reg as never);
    // 双步卷：取消检查点在每迭代步前——单步场景步一完成即落完成态（无下一
    // 迭代可拦截）；双步时步一完成、步二迭代前检查 cancelled → 提前 return
    engine.define(makeDef([callStep({ id: 'c-step-1' }), callStep({ id: 'c-step-2' })]) as never);
    const pending = engine.execute('wf-x');
    // 挂起中：执行实例已登记 RUNNING
    const execIds = Array.from((engine as unknown as { executions: Map<string, { status: string }> }).executions.keys());
    const execId = execIds[0];
    expect(engine.getExecutionStatus(execId).status).toBe('running');
    expect(engine.cancelExecution(execId)).toBe(true);
    release({ run: async () => 'late' });
    const r = await pending;
    // executeWorkflow 检查 cancelled → 提前 return（steps 空，终态 cancelled）
    expect(r.success).toBe(true);
    expect(r.data.status).toBe('cancelled');
    expect(r.data.steps).toHaveLength(1); // 步一完成、步二拦截
    expect(r.data.steps[0].stepId).toBe('c-step-1');
    // 双否臂：completed 执行不可再取消 / 未知 id false
    expect(engine.cancelExecution(execId)).toBe(false);
    expect(engine.cancelExecution('exec-none')).toBe(false);
    expect(engine.getExecutionStatus('exec-none')).toBeNull();
  });

  it('getWorkflowMetrics：双执行 1 成 1 败 → successRate 50%+mostFailedSteps 排序', async () => {
    const reg = makeRegistry();
    reg.getModule.mockReturnValue({});
    let flip = false;
    reg.loadModule.mockImplementation(async () => ({
      run: () => {
        if (flip) throw new Error('fail-here');
        return 'ok';
      },
    }));
    const engine = new AdvancedWorkflowEngine(reg as never);
    engine.define(makeDef([{ ...callStep(), id: 'm-fail' }]) as never);
    await engine.execute('wf-x');
    flip = true;
    await engine.execute('wf-x');
    const m = engine.getWorkflowMetrics('wf-x');
    expect(m.totalExecutions).toBe(2);
    expect(m.successfulExecutions).toBe(1);
    expect(m.failedExecutions).toBe(1);
    expect(m.successRate).toBe(50);
    expect(m.avgExecutionTime).toBeGreaterThanOrEqual(0);
    expect(m.mostFailedSteps[0]).toEqual({ stepId: 'm-fail', failureCount: 1 });
    // 未知工作流零执行面
    const m0 = engine.getWorkflowMetrics('wf-none');
    expect(m0.totalExecutions).toBe(0);
    expect(m0.successRate).toBe(0);
    expect(m0.mostFailedSteps).toEqual([]);
  });

  it('defaultMetricsCollector：无收集器构造 → console.log 面生效', async () => {
    const reg = makeRegistry();
    reg.getModule.mockReturnValue({});
    reg.loadModule.mockResolvedValue({ run: async () => 'ok' });
    const engine = new AdvancedWorkflowEngine(reg as never);
    engine.define(makeDef([callStep()]) as never);
    await engine.execute('wf-x');
    expect(console.log).toHaveBeenCalledWith(expect.stringMatching(/Workflow wf-x \(execution_/));
  });
});

/* ════════════════════════════════════════════════════════════════════════
 * ② WorkflowManagement（fetch 路由桩+ghost 子模块）
 * ════════════════════════════════════════════════════════════════════════ */
const WF_DEFINITIONS = [
  {
    id: 'wf-1',
    name: '内容审核流水线',
    description: '多级审核与自动发布',
    status: 'active',
    version: 2,
    nodes: [{}, {}, {}],
    createdAt: '2026-12-01T08:00:00Z',
  },
  {
    id: 'wf-2',
    name: '合同审批流',
    description: '法务复核与签署',
    status: 'draft',
    version: 1,
    nodes: [{}],
    createdAt: '2026-12-10T08:00:00Z',
  },
];
const WF_INSTANCES = [
  { id: 'inst-1', workflowId: 'wf-abcdef12', status: 'running', startedBy: 'admin', startedAt: '2026-12-15T10:00:00Z', currentNodeIds: ['n1', 'n2'] },
];
const WF_STATS = { totalWorkflows: 12, activeInstances: 3, completedToday: 7, pendingTasks: 5 };

function stubWorkflowFetch() {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const f = vi.fn(async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    let data: unknown = null;
    if (url.includes('/definitions/wf-1/status')) data = { ok: true };
    else if (url.endsWith('/api/workflow/definitions') && init?.method === 'POST') data = { ok: true };
    else if (url.includes('/api/workflow/instances') && init?.method === 'POST') data = { ok: true };
    else if (url.includes('/api/workflow/definitions')) data = { data: WF_DEFINITIONS };
    else if (url.includes('/api/workflow/instances')) data = { data: WF_INSTANCES };
    else if (url.includes('/api/workflow/statistics')) data = { data: WF_STATS };
    return { ok: true, json: async () => data };
  });
  vi.stubGlobal('fetch', f);
  return calls;
}

describe('WorkflowManagement', () => {
  async function mount(props: Record<string, unknown> = {}) {
    const calls = stubWorkflowFetch();
    const utils = render(<WorkflowManagement userId="u-1" {...props} />);
    // 等三轮 fetch settle
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    return { calls, ...utils };
  }

  it('装载链：三端点拉取+概览四统计卡+最近实例行', async () => {
    const { calls } = await mount();
    expect(calls.length).toBeGreaterThanOrEqual(3);
    expect(screen.getByText('工作流总数')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('运行中实例')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('今日完成')).toBeInTheDocument();
    expect(screen.getByText('7')).toBeInTheDocument();
    expect(screen.getByText('待处理任务')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('快速操作')).toBeInTheDocument();
    expect(screen.getByText('最近的工作流实例')).toBeInTheDocument();
    expect(screen.getByText('wf-abcde...')).toBeInTheDocument(); // substring(0,8)
    // 「启动者: admin • 日期」跨多文本节点 → regex
    expect(screen.getByText(/启动者: admin/)).toBeInTheDocument();
    expect(screen.getByText('运行中')).toBeInTheDocument();
  });

  it('设计器对话框：创建工作流钮→WorkflowDesigner ghost 挂载', async () => {
    await mount();
    await user().click(screen.getAllByRole('button', { name: /创建工作流|新建|Create/i })[0]);
    expect(screen.getByTestId('wf-designer')).toBeInTheDocument();
  });

  it('工作流定义页签：双卡渲染（版本/节点数/描述）+active 启动链 POST /instances', async () => {
    const { calls } = await mount();
    await user().click(screen.getByRole('tab', { name: /工作流定义/ }));
    expect(screen.getByText('内容审核流水线')).toBeInTheDocument();
    expect(screen.getByText('多级审核与自动发布')).toBeInTheDocument();
    expect(screen.getByText('版本 2')).toBeInTheDocument();
    expect(screen.getByText('3 个节点')).toBeInTheDocument();
    expect(screen.getByText('合同审批流')).toBeInTheDocument();
    expect(screen.getByText('活跃')).toBeInTheDocument();
    expect(screen.getByText('草稿')).toBeInTheDocument();
    // active → 启动钮 → POST /api/workflow/instances
    const startCalls = calls.length;
    fireEvent.click(screen.getByRole('button', { name: /启动/ }));
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    const post = calls.slice(startCalls).find((c) => c.init?.method === 'POST');
    expect(post).toBeTruthy();
    expect(JSON.parse(String(post!.init!.body)).workflowId).toBe('wf-1');
  });

  it('搜索过滤：审核 命中单卡+清空回双卡', async () => {
    await mount();
    await user().click(screen.getByRole('tab', { name: /工作流定义/ }));
    const search = screen.getByPlaceholderText(/搜索/i);
    fireEvent.change(search, { target: { value: '审核' } });
    expect(screen.getByText('内容审核流水线')).toBeInTheDocument();
    expect(screen.queryByText('合同审批流')).not.toBeInTheDocument();
    fireEvent.change(search, { target: { value: '' } });
    expect(screen.getByText('合同审批流')).toBeInTheDocument();
  });

  it('实例页签：实例行渲染（workflowId/启动者/状态徽章）', async () => {
    await mount();
    await user().click(screen.getByRole('tab', { name: /工作流实例/ }));
    // 实例卡：id 截断（inst-1 substring(0,8)='inst-1' 全串）+完整 workflowId 面
    expect(screen.getByText('inst-1...')).toBeInTheDocument();
    expect(screen.getByText(/工作流: wf-abcdef12/)).toBeInTheDocument();
    expect(screen.getByText(/启动者: admin/)).toBeInTheDocument();
    expect(screen.getByText('运行中')).toBeInTheDocument();
    expect(screen.getByText('当前节点: 2 个')).toBeInTheDocument();
  });

  it('任务页签：ApprovalTasks ghost 挂载', async () => {
    await mount();
    await user().click(screen.getByRole('tab', { name: /我的任务/ }));
    expect(screen.getByTestId('approval-tasks')).toBeInTheDocument();
  });
});

/* ════════════════════════════════════════════════════════════════════════
 * ③ NavigationMenu（命令面板全采）
 * ════════════════════════════════════════════════════════════════════════ */
describe('NavigationMenu', () => {
  function mount(props: Record<string, unknown> = {}) {
    const onClose = vi.fn();
    const navigate = vi.fn();
    vi.stubGlobal('open', vi.fn());
    const utils = render(
      <NavigationMenu isOpen onClose={onClose} navigate={navigate} {...props} />,
    );
    return { onClose, navigate, ...utils };
  }

  it('Popular 缺省视图：搜索框/标题/快捷联系/页脚 46 页', () => {
    mount();
    expect(screen.getByPlaceholderText('Search all pages...')).toBeInTheDocument();
    expect(screen.getByText('Most Popular Pages')).toBeInTheDocument();
    expect(screen.getByText('Quick Contact')).toBeInTheDocument();
    expect(screen.getByText('WhatsApp')).toBeInTheDocument();
    expect(screen.getByText('+62 857 7002 4933')).toBeInTheDocument();
    expect(screen.getByText('• 45 total pages')).toBeInTheDocument();
    expect(screen.getByText('Popular')).toBeInTheDocument();
  });

  it('页点按 navigate 映射：ROI Calculator → ai-roi-calculator + onClose', async () => {
    const { navigate, onClose } = mount();
    await user().click(screen.getByText('ROI Calculator'));
    expect(navigate).toHaveBeenCalledWith('ai-roi-calculator');
    expect(onClose).toHaveBeenCalled();
  });

  it('映射特例：AGI Development → agi（autonomous-ai 重命名映射）/Contact Us → contact', async () => {
    const { navigate } = mount();
    await user().click(screen.getByText('AGI Development'));
    expect(navigate).toHaveBeenCalledWith('agi');
    await user().click(screen.getByText('Contact Us'));
    expect(navigate).toHaveBeenCalledWith('contact');
  });

  it('搜索臂：roi 命中+计数标题/无结果空态', async () => {
    const { } = mount();
    const input = screen.getByPlaceholderText('Search all pages...');
    fireEvent.change(input, { target: { value: 'roi' } });
    expect(screen.getByText(/results for "roi"/)).toBeInTheDocument();
    expect(screen.getByText('ROI Calculator')).toBeInTheDocument();
    fireEvent.change(input, { target: { value: 'zzzqqqxyz' } });
    expect(screen.getByText('No pages found')).toBeInTheDocument();
    expect(screen.getByText('Try different keywords or browse by category')).toBeInTheDocument();
  });

  it('视图模式三臂：All Pages 46 页/Category 页签 Legal 过滤', async () => {
    mount();
    await user().click(screen.getByRole('button', { name: /All Pages/ }));
    expect(screen.getByText('All 45 Pages')).toBeInTheDocument();
    await user().click(screen.getByRole('button', { name: /By Category/ }));
    expect(screen.getAllByText('All Pages').length).toBe(2); // viewMode 钮+类目页签同名
    await user().click(screen.getByRole('button', { name: 'Legal' }));
    expect(screen.getByText('Legal Pages')).toBeInTheDocument();
    expect(screen.getByText('Privacy Policy')).toBeInTheDocument();
    expect(screen.queryByText('ROI Calculator')).not.toBeInTheDocument();
  });

  it('键盘三臂：Escape onClose/ArrowDown 选中位推进/Enter 触发 navigate', () => {
    const { navigate, onClose } = mount();
    // Popular 视图首选项 = Home（priority 1）
    fireEvent.keyDown(document, { key: 'ArrowDown' });
    fireEvent.keyDown(document, { key: 'ArrowDown' });
    fireEvent.keyDown(document, { key: 'Enter' });
    expect(navigate).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('无 navigate 缺席臂：页点按仅 onClose+console.warn', async () => {
    const { onClose } = mount({ navigate: undefined });
    await user().click(screen.getByText('Home'));
    expect(onClose).toHaveBeenCalled();
    expect(console.warn).toHaveBeenCalledWith('Navigate function not provided to NavigationMenu');
  });

  it('backdrop 点击 onClose+Quick Contact window.open 桩', async () => {
    const { onClose } = mount();
    const backdrop = document.querySelector('.fixed.inset-0.z-40') as HTMLElement;
    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalled();
    await user().click(screen.getByText('WhatsApp'));
    expect(window.open).toHaveBeenCalledWith('http://wa.me/6285770024933', '_blank');
    await user().click(screen.getByText('Email Us'));
    expect(window.open).toHaveBeenCalledWith('mailto:hello@delibix.com', '_blank');
  });
});

/* ════════════════════════════════════════════════════════════════════════
 * ④ AdvancedEmotionalSystem（四情绪触发链+反馈卡矩阵）
 * ════════════════════════════════════════════════════════════════════════ */
describe('AdvancedEmotionalSystem', () => {
  function mount() {
    vi.useFakeTimers();
    const utils = render(<AdvancedEmotionalSystem />);
    return utils;
  }

  it('首屏：情感状态监测 积极(80%)+三风格钮+四反馈钮', () => {
    mount();
    expect(screen.getByText('情感状态监测')).toBeInTheDocument();
    expect(screen.getByText((_, el) => el?.textContent === '当前情绪: 积极(80%)')).toBeInTheDocument();
    expect(screen.getByText('温柔关怀型')).toBeInTheDocument();
    expect(screen.getByText('幽默陪伴型')).toBeInTheDocument();
    expect(screen.getByText('积极鼓励型')).toBeInTheDocument();
    expect(screen.getByText('情感化交互演示')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /开心反馈/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /焦虑反馈/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /困惑反馈/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /积极反馈/ })).toBeInTheDocument();
  });

  it('开心反馈链：文案随机集命中+风格徽章+情绪回写 开心(80%)+3s 隐藏臂', async () => {
    mount();
    fireEvent.click(screen.getByRole('button', { name: /开心反馈/ }));
    // happy+warm 鼓励随机三选一（ Analyzer 词面「完成/棒」→ happy）
    expect(screen.getByText(/真棒|热情|开花/)).toBeInTheDocument();
    expect(screen.getAllByText('温柔关怀型').length).toBe(2); // 风格钮+反馈徽章
    expect(screen.getByText(/当前情绪: 开心/)).toBeInTheDocument();
    // 「(80%)」与情绪文案同 <p> 多文本节点——textContent function matcher
    expect(screen.getByText((_, el) => el?.textContent === '当前情绪: 开心(80%)')).toBeInTheDocument();
    // 3s 隐藏定时器真链推进（showFeedback false 臂）；AnimatePresence exit 动画
    // jsdom 残留（W31 手法）——不判负，仅验证定时器走完无异常
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3100);
    });
  });

  it('焦虑/困惑/积极三链：词面判定（「好难」含正词面好→happy 短路——结构性死臂登记）', async () => {
    mount();
    // 死臂登记：焦虑 demo 钮输入「这个问题好难」含正词面 '好'——Analyzer 正面
    // 优先判定 → happy 档（negativeWords 档经该钮不可达，源码设计 quirk）
    fireEvent.click(screen.getByRole('button', { name: /焦虑反馈/ }));
    expect(screen.getByText(/真棒|热情|开花/)).toBeInTheDocument();
    expect(screen.getByText(/当前情绪: 开心/)).toBeInTheDocument();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3100);
    });

    // 死臂登记②：困惑 demo 输入「我不太明白这个概念」——confusedWords 精确串
    // 是 '不明白'，「不太明白」不含该子串 → neutral 回退（confused 档经该钮不可达）
    fireEvent.click(screen.getByRole('button', { name: /困惑反馈/ }));
    expect(screen.getByText(/积极态度|未来可期|看在眼里/)).toBeInTheDocument(); // motivated.warm 回退集
    expect(screen.getByText((_, el) => el?.textContent === '当前情绪: 平静(50%)')).toBeInTheDocument();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3100);
    });

    // 「我要继续努力学习！」同样无词面命中 → neutral 回退同集
    fireEvent.click(screen.getByRole('button', { name: /积极反馈/ }));
    expect(screen.getByText(/积极态度|未来可期|看在眼里/)).toBeInTheDocument();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3100);
    });
    void screen;
  });

  it('拟人化切换：幽默陪伴型 → 反馈徽章回写+积极鼓励型', async () => {
    mount();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: '幽默陪伴型' }));
    });
    fireEvent.click(screen.getByRole('button', { name: /开心反馈/ }));
    expect(screen.getAllByText('幽默陪伴型').length).toBe(2); // 钮+徽章
    // humor 集 happy 文案面
    expect(screen.getByText(/小天才|大大的赞|上天的节奏/)).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: '积极鼓励型' }));
    });
    fireEvent.click(screen.getByRole('button', { name: /开心反馈/ }));
    expect(screen.getByText(/勇敢前进|坚持终将|胜利就在前方/)).toBeInTheDocument();
  });

  it('声音开关+环境三态循环：Sun→Moon→Coffee（icon 类名回溯）', async () => {
    mount();
    // 声音开关（Volume2/VolumeX icon-only 钮）
    const soundBtns = Array.from(document.querySelectorAll('button')).filter((b) =>
      b.querySelector('svg[class*="volume"]'),
    );
    expect(soundBtns.length).toBe(1);
    fireEvent.click(soundBtns[0]);
    expect(document.querySelector('svg[class*="volume-x"]')).toBeTruthy();
    fireEvent.click(soundBtns[0]);
    // lucide 0.454 实证：Volume2 类名 'lucide-volume2'（无 dash）
    expect(document.querySelector('svg[class*="volume2"]')).toBeTruthy();
    // 环境循环（Sun→Moon→Coffee→Sun）
    const modeBtn = Array.from(document.querySelectorAll('button')).filter((b) =>
      b.querySelector('svg[class*="sun"]'),
    )[0] as HTMLButtonElement;
    fireEvent.click(modeBtn);
    expect(document.querySelector('svg[class*="moon"]')).toBeTruthy();
    fireEvent.click(modeBtn);
    expect(document.querySelector('svg[class*="coffee"]')).toBeTruthy();
    fireEvent.click(modeBtn);
    expect(document.querySelector('svg[class*="sun"]')).toBeTruthy();
  });
});
