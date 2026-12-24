// ============================================================
// YYC³ · @yyc3/education batch4 · 引擎白盒化补测（B/F 冲门主攻）
// ============================================================
// 对象：AgenticCore / EnhancedLearningSystem / EnhancedDecisionEngine 引擎内部
// 未覆盖分支（batch3 基线：ELS/AgenticCore 引擎内部 B±30、DecisionEngine AI 失败侧 ±22）。
// 方法：
//  - vi.mock('@yyc3/model-adapter')：脚本化 ModelResponse（字符串 / ContentBlock 数组 /
//    坏 JSON / 抛错），绕开 npm 版 adapter.initialize 与 1.1.0 内部不兼容的限制
//    （batch3 已登记：真 adapter 下 analyzeWithAI 恒落 catch），白盒覆盖 LLM 成功/失败双侧；
//  - 事件序列驱动 + 白盒直呼（私有方法经 as any 直呼，仓内先例：
//    batch3 education-v4-buglocks / message-storage (messageStorage as any).db）；
//  - fake timers 驱动 AgenticCore 执行循环（每步 delay 1000ms）与 10s 超时清扫。
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { AgenticCore, type UserInput, type AgentContext } from '../autonomous-engine/src/core/AgenticCore';
import { EnhancedLearningSystem, type LearningData } from '../autonomous-engine/src/core/EnhancedLearningSystem';
import { EnhancedDecisionEngine } from '../autonomous-engine/src/core/EnhancedDecisionEngine';
import type { DecisionContext, DecisionOption } from '../autonomous-engine/src/core/EnhancedDecisionEngine';

// ---------------- ModelAdapter 脚本化桩 ----------------
const h = vi.hoisted(() => ({
  responses: [] as unknown[],
  failWith: null as (Error | null),
}));

vi.mock('@yyc3/model-adapter', () => {
  return {
    ModelAdapter: class {
      initialize = vi.fn(async () => true);
      addModel = vi.fn(async () => true);
      start = vi.fn(async () => true);
      on = vi.fn();
      processRequest = vi.fn(async () => {
        if (h.failWith) {
          const err = h.failWith;
          h.failWith = null;
          throw err;
        }
        const next = h.responses.shift();
        if (next === undefined) throw new Error('无脚本化响应');
        return next;
      });
    },
  };
});

const scriptLLM = (...responses: unknown[]) => {
  h.responses.push(...responses);
};
// AgenticCore/DecisionEngine 读取 response.content——脚本包一层 ModelResponse 形状；
// ELS extractInsights 直接吃整个 response（typeof string 分支）——用裸字符串脚本。
const asContent = (content: unknown) => ({ content });
const failLLMWith = (err: Error) => {
  h.failWith = err;
};

// ---------------- 公共构造器 ----------------
const makeCtx = (): AgentContext => ({
  sessionId: 'sess-1',
  userId: 'user-1',
  environment: 'web',
  permissions: ['read', 'write'],
  conversationHistory: [],
  workingMemory: {},
});
const makeInput = (text: string): UserInput => ({ text, context: makeCtx() });

const INTENT_JSON = JSON.stringify({
  primaryIntent: 'search',
  entities: [{ type: 'topic', value: 'course', confidence: 0.9 }],
  sentiment: 'neutral',
  complexity: 'medium',
  urgency: 'high',
  confidence: 0.95,
});
const PLAN_JSON = JSON.stringify({
  steps: [
    { id: 's1', description: '检索知识', tool: 'knowledge_search', parameters: {}, status: 'completed' },
    { description: '生成响应', tool: 'response_generator', parameters: {} },
  ],
  estimatedDuration: 8000,
  requiredResources: ['gpu'],
  dependencies: ['s1'],
});

const engines: Array<{ shutdown: () => Promise<void> | void }> = [];
const keep = <T extends { shutdown?: () => Promise<void> }>(e: T): T => {
  engines.push(e as { shutdown: () => Promise<void> | void });
  return e;
};

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'info').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(async () => {
  vi.useRealTimers();
  for (const e of engines) await e.shutdown?.();
  engines.length = 0;
  h.responses.length = 0;
  h.failWith = null;
  vi.restoreAllMocks();
});

// ==================== AgenticCore ====================

describe('education batch4 · AgenticCore LLM 全路径（脚本化 adapter）', () => {
  it('LLM 成功路径：意图+计划 JSON → 任务执行完成（步骤 id/status 补默认双臂）+ search 建议', async () => {
    vi.useFakeTimers();
    scriptLLM(asContent(INTENT_JSON), asContent(PLAN_JSON));
    const core = keep(new AgenticCore({ modelAdapterConfig: { openAIModel: 'gpt-4', openAIKey: 'k' } } as never));
    const completed: unknown[] = [];
    core.on('task:completed', (t: unknown) => completed.push(t));

    const resp = await core.processInput(makeInput('搜索课程'));
    expect(resp.message).toContain('任务已创建');
    expect(resp.suggestions).toContain('尝试使用更具体的关键词'); // search 分支建议

    // 3 步 simplePlan？否——LLM 计划 2 步（含 1 个无 id/status 步骤走补默认臂）×1000ms
    await vi.advanceTimersByTimeAsync(4500);
    await vi.waitFor(() => expect(completed).toHaveLength(1), { timeout: 5000, interval: 200 });
    const task = completed[0] as { plan: { steps: Array<{ id?: string; status?: string }> } };
    expect(task.plan.steps[0].id).toBe('s1'); // 已带 id 的臂
    expect(task.plan.steps[1].id).toBeTruthy(); // 无 id 补默认臂
    expect(task.plan.steps[1].status).toBe('completed'); // 无 status 补默认臂
    const status = core.getSystemStatus();
    expect(status.totalTasksProcessed).toBe(1);
    expect(status.averageResponseTime).toBeGreaterThanOrEqual(0); // avgTime 分支（有完成任务）
    expect(status.state).toBe('idle'); // processNextTask 空闲复位臂
  });

  it('create 建议分支：primaryIntent=create', async () => {
    vi.useFakeTimers();
    scriptLLM(
      asContent(JSON.stringify({ primaryIntent: 'create', entities: [], sentiment: 'positive', complexity: 'simple', urgency: 'low', confidence: 0.9 })),
      asContent(PLAN_JSON),
    );
    const core = keep(new AgenticCore({ modelAdapterConfig: { openAIModel: 'gpt-4', openAIKey: 'k' } } as never));
    const resp = await core.processInput(makeInput('创建课程'));
    expect(resp.suggestions).toContain('查看创建指南');
    await vi.advanceTimersByTimeAsync(3000); // 清执行定时器
    expect(core.getSystemStatus().totalTasksProcessed).toBe(1);
  });

  it.each([
    ['非 JSON 字符串 → 解析失败降级 simpleIntentAnalysis', asContent('这不是JSON{{')],
    ['ContentBlock 数组含 text → 解析成功', asContent([{ type: 'text', content: INTENT_JSON }])],
  ])('analyzeIntent %s', async (_name, intentContent) => {
    vi.useFakeTimers();
    scriptLLM(intentContent, asContent(PLAN_JSON));
    const core = keep(new AgenticCore({ modelAdapterConfig: { openAIModel: 'gpt-4', openAIKey: 'k' } } as never));
    const resp = await core.processInput(makeInput('搜索课程'));
    expect(resp.status).toBeDefined();
    await vi.advanceTimersByTimeAsync(3000);
  });

  it('analyzeIntent 失败侧三臂：无 text 块 / 缺字段 / processRequest 抛错 → 全部降级 simple', async () => {
    const core = keep(new AgenticCore({ modelAdapterConfig: { openAIModel: 'gpt-4', openAIKey: 'k' } } as never));

    vi.useFakeTimers();
    // ① ContentBlock 无 text 块
    scriptLLM(asContent([{ type: 'image', content: 'x' }]), asContent(PLAN_JSON));
    await core.processInput(makeInput('分析统计'));
    expect((console.warn as ReturnType<typeof vi.spyOn>).mock.calls.some(c => String(c[0]).includes('[AgenticCore]'))).toBe(false);

    // ② 缺字段（invalid format warn 分支）
    scriptLLM(asContent(JSON.stringify({ primaryIntent: 'search' })), asContent(PLAN_JSON));
    await core.processInput(makeInput('分析统计'));
    expect((console.warn as ReturnType<typeof vi.spyOn>).mock.calls.some(c => String(c[0]).includes('Invalid LLM response format'))).toBe(true);

    // ③ 抛错 → catch 降级
    failLLMWith(new Error('LLM 连接拒绝'));
    await core.processInput(makeInput('分析统计'));
    expect((console.error as ReturnType<typeof vi.spyOn>).mock.calls.some(c => String(c[0]).includes('Error analyzing intent with LLM'))).toBe(true);
  });

  it.each([
    ['非 JSON → simplePlan', asContent('计划解析失败{{')],
    ['无 text 块 → simplePlan', asContent([{ type: 'image' }])],
    ['steps 缺失 → simplePlan', asContent(JSON.stringify({ foo: 1 }))],
    ['steps 空数组 → simplePlan', asContent(JSON.stringify({ steps: [] }))],
  ])('generatePlan 失败侧：%s', async (_name, planContent) => {
    vi.useFakeTimers();
    scriptLLM(asContent(INTENT_JSON), planContent);
    const core = keep(new AgenticCore({ modelAdapterConfig: { openAIModel: 'gpt-4', openAIKey: 'k' } } as never));
    const resp = await core.processInput(makeInput('搜索课程'));
    expect(resp.taskId).toBeTruthy();
    await vi.advanceTimersByTimeAsync(4500); // simple 3 步
    expect(core.getSystemStatus().totalTasksProcessed).toBe(1);
  });

  it('generatePlan 抛错 → 降级 simplePlan；任务完成后历史/队列归零', async () => {
    const core = keep(new AgenticCore({ modelAdapterConfig: { openAIModel: 'gpt-4', openAIKey: 'k' } } as never));
    vi.useFakeTimers();
    // 第 1 次调用（意图）给合法 JSON，第 2 次（计划）抛错
    scriptLLM(asContent(INTENT_JSON));
    failLLMWith(new Error('计划接口 500'));
    await core.processInput(makeInput('搜索课程'));
    await vi.advanceTimersByTimeAsync(4500);
    expect(core.getSystemStatus().totalTasksProcessed).toBe(1);
    expect(core.getSystemStatus().activeTasks).toBe(0);
  });

  it('队列三分支：并发 1 + 队列 1 → 第 3 个拒绝；排空后 idle', async () => {
    vi.useFakeTimers();
    const core = keep(new AgenticCore({ maxConcurrentTasks: 1, maxQueueSize: 1 }));
    const p1 = core.processInput(makeInput('搜索课程'));
    const p2 = core.processInput(makeInput('创建课程'));
    await expect(core.processInput(makeInput('普通查询'))).rejects.toThrow('Task queue is full');
    await vi.advanceTimersByTimeAsync(4000); // 任务1 完成 → 队列任务2 上马
    await p1;
    await vi.advanceTimersByTimeAsync(4000);
    await p2;
    const status = core.getSystemStatus();
    expect(status.totalTasksProcessed).toBe(2);
    expect(status.queuedTasks).toBe(0);
    expect(status.state).toBe('idle');
  });

  it('超时清扫分支：10s 定时器把超时任务置 failed 并出队', async () => {
    vi.useFakeTimers();
    const core = keep(new AgenticCore({ defaultTimeout: 50 }));
    const failed: unknown[] = [];
    core.on('task:failed', (t: unknown) => failed.push(t));
    (core as unknown as { activeTasks: Map<string, unknown> }).activeTasks.set('ghost', {
      id: 'ghost', goal: {}, plan: { steps: [] }, context: {}, status: 'executing', progress: 10, startTime: Date.now() - 999999,
    });
    await vi.advanceTimersByTimeAsync(10001);
    expect((core as unknown as { activeTasks: Map<string, unknown> }).activeTasks.size).toBe(0);
    expect(failed).toHaveLength(1);
    expect((failed[0] as { status: string }).status).toBe('failed'); // 清扫后已出队——getTaskStatus('ghost') 抛 Task not found（已单测覆盖）
  });

  it('getTaskStatus 四态映射 + 未找到抛错 + 未知态回退 failed', () => {
    const core = keep(new AgenticCore({}));
    const box = core as unknown as {
      activeTasks: Map<string, { id: string; status: string }>;
      taskQueue: Array<{ id: string; status: string }>;
      taskHistory: Array<{ id: string; status: string }>;
    };
    box.activeTasks.set('t-exec', { id: 't-exec', status: 'executing' });
    box.taskQueue.push({ id: 't-pend', status: 'pending' });
    box.taskHistory.push({ id: 't-done', status: 'completed' });
    box.taskHistory.push({ id: 't-weird', status: 'weird' as unknown as 'completed' });
    expect(core.getTaskStatus('t-exec')).toBe('running');
    expect(core.getTaskStatus('t-pend')).toBe('pending');
    expect(core.getTaskStatus('t-done')).toBe('completed');
    expect(core.getTaskStatus('t-weird')).toBe('failed'); // statusMap 回退臂
    expect(() => core.getTaskStatus('nope')).toThrow('Task not found');
  });

  it('generate：成功透传 adapter 响应；adapter 缺失抛未初始化', async () => {
    scriptLLM({ content: '生成结果' });
    const core = keep(new AgenticCore({ modelAdapterConfig: { openAIModel: 'gpt-4', openAIKey: 'k' } } as never));
    const out = await core.generate({ prompt: '写一段话' });
    expect((out as { content: string }).content).toBe('生成结果');

    const core2 = keep(new AgenticCore({}));
    (core2 as unknown as { modelAdapter: unknown }).modelAdapter = null;
    await expect(core2.generate({ prompt: 'x' })).rejects.toThrow('Model adapter not initialized');
  });

  it('createEmbedding 384 维 + updateUserPreferences 落日志', async () => {
    const core = keep(new AgenticCore({}));
    const emb = await core.createEmbedding({ text: '向量文本' });
    expect((emb as { embedding: number[] }).embedding).toHaveLength(384);
    expect((emb as { text: string }).text).toBe('向量文本');
    await core.updateUserPreferences('u1', { theme: 'dark' });
    expect((console.log as ReturnType<typeof vi.spyOn>).mock.calls.some(c => String(c[0]).includes('Updated preferences'))).toBe(true);
  });

  it('日志级别过滤：error 级抑制 info；error 携带错误对象', async () => {
    const core = keep(new AgenticCore({ logLevel: 'error' }));
    (core as unknown as { log: (l: string, m: string, e?: unknown) => void }).log('info', '被抑制的信息');
    (core as unknown as { log: (l: string, m: string, e?: unknown) => void }).log('debug', '被抑制的调试');
    const err = new Error('爆炸');
    (core as unknown as { log: (l: string, m: string, e?: unknown) => void }).log('error', '出错', err);
    expect((console.info as ReturnType<typeof vi.spyOn>).mock.calls.length).toBe(0);
    expect((console.error as ReturnType<typeof vi.spyOn>).mock.calls.some(c => c[1] === err)).toBe(true);
  });

  it('无 adapter 配置：simpleIntentAnalysis 意图矩阵（create/search/analyze/help/紧急）+ 课程实体', () => {
    const core = keep(new AgenticCore({}));
    const analyze = (t: string) =>
      (core as unknown as { simpleIntentAnalysis: (i: UserInput) => { primaryIntent: string; urgency: string; complexity: string; entities: unknown[] } })
        .simpleIntentAnalysis(makeInput(t));
    expect(analyze('创建一个新课程').primaryIntent).toBe('create');
    expect(analyze('搜索查找课程').primaryIntent).toBe('search');
    expect(analyze('帮我分析统计数据').primaryIntent).toBe('analyze');
    expect(analyze('如何帮助我学习').primaryIntent).toBe('help');
    const urgent = analyze('普通任务马上处理');
    expect(urgent.primaryIntent).toBe('general_query');
    expect(urgent.urgency).toBe('high');
    expect(urgent.complexity).toBe('simple');
    const course = analyze('搜索课程');
    expect(course.entities).toHaveLength(1); // courseMatch 实体臂
    expect(analyze('随便看看').urgency).toBe('medium'); // 非紧急臂
    // 复杂度三分支结构限制：entities 至多 1 条 → complex 臂不可达（结构性登记，不硬造）
  });

  it('createGoal 优先级双臂（urgent high→10 / 其余→5）+ simplePlan 三步结构', async () => {
    const core = keep(new AgenticCore({}));
    const createGoal = (core as unknown as { createGoal: (i: { urgency: string }, c: AgentContext) => { priority: number; description: string } });
    expect(createGoal.createGoal({ urgency: 'high' }, makeCtx()).priority).toBe(10);
    expect(createGoal.createGoal({ urgency: 'medium' }, makeCtx()).priority).toBe(5);
    const simplePlan = (core as unknown as { simplePlanGeneration: (g: { id: string; description: string }, c: AgentContext) => { steps: unknown[]; requiredResources: string[] } });
    const plan = simplePlan.simplePlanGeneration({ id: 'g1', description: '完成请求' }, makeCtx());
    expect(plan.steps).toHaveLength(3);
    expect(plan.requiredResources).toEqual(['cpu', 'memory']);
  });
});

// ==================== EnhancedLearningSystem ====================

const makeExp = (overrides: Partial<LearningData> & { id: string }): LearningData => ({
  type: 'success',
  context: {},
  situation: { description: '练了一次', complexity: 'simple', uncertainty: 'low', novelty: 'familiar', criticality: 'low' },
  actions: [{ id: 'a1', type: 'practice', description: '练习', parameters: {}, reasoning: '熟悉度提升' }],
  outcomes: [{ id: 'o1', type: 'score', value: 90, quality: 'good', duration: 100, resourceUsage: {} }],
  feedback: { source: 'user', type: 'rating', content: '不错', sentiment: 'positive', confidence: 0.9, actionability: 'short_term' },
  timestamp: new Date(),
  metadata: { tags: ['t'], category: 'learning', importance: 'medium', applicability: ['general'], sharingConsent: true },
  ...overrides,
});

describe('education batch4 · EnhancedLearningSystem 白盒（影响函数/策略/进度分层）', () => {
  it('calculateLearningImpact 权重矩阵：success/partial/failure × good/poor × positive/very_negative(0 合法值)', async () => {
    const els = keep(new EnhancedLearningSystem({ knowledgeDomains: ['general'] }));
    const impact = (els as unknown as { calculateLearningImpact: (e: LearningData) => number }).calculateLearningImpact.bind(els);
    // success + good + positive = (1 + 0.75 + 0.75) / 3
    expect(impact(makeExp({ id: 'e1' }))).toBeCloseTo((1 + 0.75 + 0.75) / 3, 5);
    // failure + poor + very_negative（bug#3 修复：0 不被 || 吞）+ novel 加成
    const neg = impact(makeExp({ id: 'e2', type: 'failure', situation: { description: '新局面', complexity: 'simple', uncertainty: 'low', novelty: 'novel', criticality: 'low' },
      outcomes: [{ id: 'o', type: 's', value: 0, quality: 'poor', duration: 1, resourceUsage: {} }],
      feedback: { source: 'user', type: 'r', content: '差', sentiment: 'very_negative', confidence: 1, actionability: 'immediate' } }));
    expect(neg).toBeCloseTo((-0.5 + 0.25 + 0) / 3 + 0.2, 5);
    // partial + excellent + very_positive
    const pos = impact(makeExp({ id: 'e3', type: 'partial',
      outcomes: [{ id: 'o', type: 's', value: 1, quality: 'excellent', duration: 1, resourceUsage: {} }],
      feedback: { source: 'user', type: 'r', content: '很好', sentiment: 'very_positive', confidence: 1, actionability: 'immediate' } }));
    expect(pos).toBeCloseTo((0.5 + 1 + 1) / 3, 5);
    // outcomes 空 → fair 缺省臂；sentiment 未知 → ?? 0.5 臂（nullish 修复臂）
    const fallback = impact(makeExp({ id: 'e4', outcomes: [], feedback: { source: 'x', type: 't', content: 'c', sentiment: 'unknown' as never, confidence: 1, actionability: 'archival' } }));
    expect(fallback).toBeCloseTo((1 + 0.5 + 0.5) / 3, 5);
    // quality 未知值 → ?? 0.5 臂
    const weird = impact(makeExp({ id: 'e5', outcomes: [{ id: 'o', type: 's', value: 1, quality: 'legendary' as never, duration: 1, resourceUsage: {} }] }));
    expect(weird).toBeCloseTo((1 + 0.5 + 0.75) / 3, 5);
  });

  it('learn 全链路：领域更新/模式新增→复用（fake time 冻结同签名）/策略更新成功失败计数', async () => {
    vi.useFakeTimers();
    const els = keep(new EnhancedLearningSystem({ knowledgeDomains: ['general'], adaptationThreshold: 0.6 }));
    await els.learnFromExperience(makeExp({ id: 'e1' })); // success → successRate 1 ≥ 0.6 → successful
    await els.learnFromExperience(makeExp({ id: 'e2', type: 'failure', actions: [{ id: 'a', type: 'practice', description: '练习', parameters: {}, reasoning: '同签名' }] }));
    const domain = els.getKnowledgeDomain('general')!;
    expect(domain.patterns).toHaveLength(1); // 同签名 → 复用臂（frequency 2）
    expect(domain.patterns[0].frequency).toBe(2);
    const strategies = els.getStrategiesByDomain('general');
    expect(strategies).toHaveLength(1); // 同 strategyId（domain:practice:同一 Date.now）
    expect(strategies[0].usageCount).toBe(2);
    const prog = els.getProgress();
    expect(prog.totalExperiences).toBe(2);
    expect(prog.successfulAdaptations).toBe(1);
    expect(prog.failedAdaptations).toBe(1);
    expect(prog.competencyLevel).toBe('intermediate'); // 0.617 → <0.75 分层臂
  });

  it('未注册领域 continue 臂 ×3 + enableLearning=false 双守卫 + learn 异常 catch 链', async () => {
    const els = keep(new EnhancedLearningSystem({ knowledgeDomains: ['general'] }));
    await els.learnFromExperience(makeExp({ id: 'e1', metadata: { tags: [], category: 'c', importance: 'low', applicability: ['ghost-domain'], sharingConsent: false } }));
    expect(els.getAllKnowledgeDomains()[0].patterns).toHaveLength(0);

    const off = keep(new EnhancedLearningSystem({ enableLearning: false }));
    await expect(off.learnFromExperience(makeExp({ id: 'e1' }))).resolves.toBeUndefined(); // 早退
    await expect(off.adaptStrategy({ id: 's1', name: 'x' })).resolves.toBeUndefined(); // 早退
    expect(off.getStrategy('s1')).toBeUndefined();

    const broken = keep(new EnhancedLearningSystem({}));
    (broken as unknown as { updateKnowledgeDomains: () => Promise<void> }).updateKnowledgeDomains = async () => {
      throw new Error('知识域更新炸');
    };
    const errs: unknown[] = [];
    broken.on('learning:error', (d: unknown) => errs.push(d));
    await expect(broken.learnFromExperience(makeExp({ id: 'e9' }))).rejects.toThrow('知识域更新炸');
    expect(errs).toHaveLength(1);
  });

  it('analyzeWithAI：字符串洞察提取（空行滤除+序号剥离）/ 非字符串空洞察 / 抛错事件（batch3 登记的真 adapter 恒 catch 此处被桩解除）', async () => {
    scriptLLM('1. 首要洞察\n\n2. 次要洞察\n');
    const els = keep(new EnhancedLearningSystem({ modelAdapterConfig: { provider: 'openai', apiKey: 'k' } }));
    const done: Array<{ insights: string[] }> = [];
    els.on('ai:analysis:completed', (d: { insights: string[] }) => done.push(d));
    await els.learnFromExperience(makeExp({ id: 'e1' }));
    expect(done).toHaveLength(1);
    expect(done[0].insights).toEqual(['首要洞察', '次要洞察']);

    scriptLLM({ blocks: '非字符串响应' });
    const done2: Array<{ insights: string[] }> = [];
    const els2 = keep(new EnhancedLearningSystem({ modelAdapterConfig: { provider: 'openai', apiKey: 'k' } }));
    els2.on('ai:analysis:completed', (d: { insights: string[] }) => done2.push(d));
    await els2.learnFromExperience(makeExp({ id: 'e1' }));
    expect(done2[0].insights).toEqual([]); // 非字符串臂

    failLLMWith(new Error('AI 分析超时'));
    const aiErrs: unknown[] = [];
    const els3 = keep(new EnhancedLearningSystem({ modelAdapterConfig: { provider: 'openai', apiKey: 'k' } }));
    els3.on('ai:analysis:error', (d: unknown) => aiErrs.push(d));
    await els3.learnFromExperience(makeExp({ id: 'e1' })); // 不抛——学习链路降级
    expect(aiErrs).toHaveLength(1);
  });

  it('competencyLevel 五层 + novice 无里程碑默认臂 + areasOfImprovement 双臂', () => {
    const els = keep(new EnhancedLearningSystem({}));
    const level = () => els.getProgress().competencyLevel;
    const setAll = (v: number) => els.getAllKnowledgeDomains().forEach(d => { d.competency = v; });
    setAll(0.1); expect(level()).toBe('novice');
    expect(els.getProgress().nextMilestones).toEqual([]); // milestones 无 novice 键 → 默认 [] 臂
    setAll(0.3); expect(level()).toBe('beginner');
    setAll(0.6); expect(level()).toBe('intermediate');
    setAll(0.8); expect(level()).toBe('advanced');
    setAll(0.95); expect(level()).toBe('expert');
    expect(els.getProgress().areasOfImprovement).toEqual(['advanced_optimization', 'cross_domain_integration']); // 全 ≥0.5 臂
    setAll(0.9);
    els.getKnowledgeDomain('general')!.competency = 0.2;
    expect(els.getProgress().areasOfImprovement).toEqual(['general']); // <0.5 臂
    // 四级里程碑各有进度字段
    setAll(0.6);
    expect(els.getProgress().nextMilestones.length).toBeGreaterThan(0);
  });

  it('性能指标：>1000 shift 截断 / 未知名 undefined / 空数组 undefined / 统计三元组', () => {
    const els = keep(new EnhancedLearningSystem({}));
    for (let i = 0; i <= 1000; i++) els.recordPerformanceMetric('latency', i);
    const stat = els.getPerformanceMetric('latency')!;
    expect(stat.count).toBe(1000); // shift 臂
    expect(stat.min).toBe(1);
    expect(stat.max).toBe(1000);
    expect(els.getPerformanceMetric('ghost')).toBeUndefined();
    (els as unknown as { performanceMetrics: Map<string, number[]> }).performanceMetrics.set('empty', []);
    expect(els.getPerformanceMetric('empty')).toBeUndefined(); // length===0 臂
  });

  it('start/stop/shutdown/reconfigure：幂等早退臂 ×2 + 停机清计数器 + reconfigure 挂 adapter', async () => {
    const els = keep(new EnhancedLearningSystem({}));
    await els.learnFromExperience(makeExp({ id: 'e1' }));
    await els.start();
    await els.start(); // active 早退臂
    await els.stop();
    await els.stop(); // stopped 早退臂（bug#2 修复路径：定时器已清）
    await els.shutdown();
    const prog = els.getProgress();
    expect(prog.totalExperiences).toBe(0); // bug#8 修复：计数器清零
    expect(els.getAllKnowledgeDomains()).toHaveLength(0);

    const els2 = keep(new EnhancedLearningSystem({}));
    await els2.reconfigure({ modelAdapterConfig: { provider: 'openai', apiKey: 'k' }, learningRate: 0.5 });
    expect(els2.getProgress().learningRate).toBe(0.5); // 配置合并臂
  });

  it('adaptStrategy：新建 ?? 缺省双臂（显式 0 生效）/ 更新 if 双臂 / 历史入档', async () => {
    const els = keep(new EnhancedLearningSystem({}));
    await els.adaptStrategy({ id: 's1', name: '零值策略', effectiveness: 0, confidence: 0 });
    const s1 = els.getStrategy('s1')!;
    expect(s1.effectiveness).toBe(0); // bug#3：0 不落 0.5
    expect(s1.confidence).toBe(0);
    await els.adaptStrategy({ id: 's1', description: '更新描述', effectiveness: 0.8, confidence: 0.9 });
    expect(els.getStrategy('s1')!.description).toBe('更新描述'); // 更新臂
    expect(els.getStrategy('s1')!.effectiveness).toBe(0.8);
    expect(els.getStrategy('s1')!.adaptationHistory).toHaveLength(2);
    await els.adaptStrategy({ name: '无 id 新建', effectiveness: undefined, confidence: undefined }); // 无 id 臂 + ?? 缺省臂
    const best = els.getBestStrategy('general');
    expect(best).toBeDefined();
    expect(els.getBestStrategy('ghost-domain')).toBeUndefined(); // 空域 undefined 臂
  });

  it('getRecentInsights 时间排序 + importance 三档映射', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(1000);
    const els = keep(new EnhancedLearningSystem({}));
    await els.learnFromExperience(makeExp({ id: 'old', metadata: { tags: [], category: 'c', importance: 'low', applicability: ['general'], sharingConsent: true } }));
    vi.setSystemTime(5000);
    await els.learnFromExperience(makeExp({ id: 'new', metadata: { tags: [], category: 'c', importance: 'high', applicability: ['general'], sharingConsent: true } }));
    const insights = els.getProgress().recentInsights;
    expect(insights[0].id).toBe('new'); // 时间降序臂
    expect(insights[0].impact).toBe('high');
    expect(insights[1].impact).toBe('low'); // low 档臂（medium 档由基线覆盖）
  });
});

// ==================== EnhancedDecisionEngine ====================

const dctx = (prefOverrides: Partial<DecisionContext['preferences']> = {}): DecisionContext => ({
  goalId: 'goal-1',
  taskId: 'task-1',
  timestamp: new Date(),
  state: {},
  environment: {},
  constraints: { maxCost: 1000, maxTime: 10000, maxResources: { cpu: 4, memory: 8192, storage: 100, network: 10 }, securityLevel: 'medium', compliance: [] },
  preferences: { prioritizeSpeed: false, prioritizeCost: false, prioritizeQuality: false, riskTolerance: 'medium', ...prefOverrides },
});
const dopt = (overrides: Partial<DecisionOption> = {}): DecisionOption => ({
  id: 'opt-a',
  description: '方案A',
  actions: [{ type: 'search', parameters: {}, dependencies: [] }],
  estimatedCost: 100,
  estimatedTime: 2000,
  resourceRequirements: { cpu: 1, memory: 1024, storage: 10, network: 1 },
  riskLevel: 0.2,
  confidence: 0.9,
  expectedOutcome: {},
  ...overrides,
});

describe('education batch4 · EnhancedDecisionEngine AI 失败侧与解析矩阵', () => {
  it('无参构造（?? 缺省臂）+ 全 false 偏好（权重 0.2/0.2/0.15 臂）+ 低分理由回退臂', async () => {
    const engine = keep(new EnhancedDecisionEngine()); // 无参 → ?? true 缺省臂
    const result = await engine.makeDecision(dctx(), [dopt({ estimatedCost: 900, estimatedTime: 90000, riskLevel: 0.95, confidence: 0.2 })]);
    expect(result.evaluation.reasoning).toBe('各项指标适中'); // 理由空 → 回退臂
  });

  it('evaluateWithAI 成功：JSON 提取 + 钳制双臂 + reasoning 缺省臂', async () => {
    scriptLLM(asContent('评估结论：{"utilityScore": 0.92, "reasoning": "性价比高"} 完'));
    const engine = keep(new EnhancedDecisionEngine({ modelAdapterConfig: {} }));
    const result = await engine.makeDecision(dctx(), [dopt()]);
    expect(result.evaluation.utilityScore).toBeCloseTo(0.92, 5);

    scriptLLM(asContent('{"utilityScore": 5}')); // >1 钳制臂 + reasoning 缺省臂
    const r2 = await engine.makeDecision(dctx(), [dopt({ id: 'opt-b' })]);
    expect(r2.evaluation.utilityScore).toBe(1);
    expect(r2.evaluation.reasoning).toBe('未提供理由');

    scriptLLM(asContent('{"utilityScore": -3}')); // <0 钳制臂
    const r3 = await engine.makeDecision(dctx(), [dopt({ id: 'opt-c' })]);
    expect(r3.evaluation.utilityScore).toBe(0);
  });

  it('evaluateWithAI 失败侧三臂：无 JSON / 坏 JSON / adapter 抛错 → 降级传统评估', async () => {
    const engine = keep(new EnhancedDecisionEngine({ modelAdapterConfig: {} }));
    const parseFail: unknown[] = [];
    const aiFail: unknown[] = [];
    engine.on('decision:ai-response-parse-failed', (d: unknown) => parseFail.push(d));
    engine.on('decision:ai-evaluation-failed', (d: unknown) => aiFail.push(d));

    scriptLLM(asContent('抱歉，我无法评估')); // 无 JSON 匹配臂
    const r1 = await engine.makeDecision(dctx(), [dopt()]);
    expect(r1.evaluation.reasoning).toBe('无法解析AI响应');
    expect(r1.evaluation.utilityScore).toBe(0.5);

    scriptLLM(asContent('{"utilityScore": broken}')); // 有闭合花括号但值非法 → JSON.parse 抛错臂
    const r2 = await engine.makeDecision(dctx(), [dopt({ id: 'opt-b' })]);
    expect(r2.evaluation.reasoning).toBe('无法解析AI响应');
    expect(parseFail.length).toBeGreaterThanOrEqual(1);

    failLLMWith(new Error('AI 网关 503')); // 抛错 → 传统方法降级（AI 失败侧 ±22 主目标）
    const r3 = await engine.makeDecision(dctx(), [dopt({ id: 'opt-c' })]);
    expect(r3.evaluation.reasoning).toBe('AI评估失败，使用传统方法');
    expect(aiFail).toHaveLength(1);
    // 传统评估分数与纯传统路径一致
    const trad = keep(new EnhancedDecisionEngine({ enableAIAssistedDecision: false }));
    const r3t = await trad.makeDecision(dctx(), [dopt({ id: 'opt-c' })]);
    expect(r3.evaluation.utilityScore).toBeCloseTo(r3t.evaluation.utilityScore, 5);
  });

  it('非字符串 content → JSON.stringify 臂后再解析', async () => {
    scriptLLM(asContent({ utilityScore: 0.7, reasoning: '对象响应' }));
    const engine = keep(new EnhancedDecisionEngine({ modelAdapterConfig: {} }));
    const result = await engine.makeDecision(dctx(), [dopt()]);
    expect(result.evaluation.utilityScore).toBeCloseTo(0.7, 5);
    expect(result.evaluation.reasoning).toBe('对象响应');
  });

  it('utilityScore falsy(0) → || 0.5 缺省臂（binary-expr L364 未覆盖臂）', async () => {
    scriptLLM(asContent('{"utilityScore": 0, "reasoning": "零分"}'));
    const engine = keep(new EnhancedDecisionEngine({ modelAdapterConfig: {} }));
    const result = await engine.makeDecision(dctx(), [dopt()]);
    expect(result.evaluation.utilityScore).toBe(0.5); // 0 || 0.5 → 0.5
  });

  it('makeDecision 空候选 → reduce 抛错 → decision:error 事件 + 重抛', async () => {
    const engine = keep(new EnhancedDecisionEngine({ enableAIAssistedDecision: false }));
    const errs: unknown[] = [];
    engine.on('decision:error', (d: unknown) => errs.push(d));
    await expect(engine.makeDecision(dctx(), [])).rejects.toThrow();
    expect(errs).toHaveLength(1);
  });

  it('学习闭环补臂：空历史 outcome 守卫 / enableLearning=false 双守卫 / 同 key 二次入史', async () => {
    const off = keep(new EnhancedDecisionEngine({ enableAIAssistedDecision: false, enableLearning: false }));
    off.emit('decision:made', { context: dctx(), result: { selectedOption: dopt(), evaluation: { optionId: 'opt-a', overallScore: 1 }, alternativeOptions: [], duration: 5 }, duration: 5 });
    off.emit('decision:outcome', { context: dctx(), outcome: {}, success: true });
    expect(off.getDecisionHistory()).toHaveLength(0); // recordDecision 守卫臂

    const engine = keep(new EnhancedDecisionEngine({ enableAIAssistedDecision: false }));
    engine.emit('decision:outcome', { context: dctx(), outcome: {}, success: true }); // 空历史守卫臂（无 learning-updated）
    await engine.makeDecision(dctx(), [dopt()]);
    await engine.makeDecision(dctx(), [dopt({ id: 'opt-b' })]); // 同 goal_task key → 已有键臂
    expect(engine.getPerformanceMetrics('goal-1', 'task-1')).toHaveLength(2);
    expect(engine.getPerformanceMetrics('ghost', 'ghost')).toEqual([]); // 无键 → [] 臂
  });

  it('start/reconfigure 挂 adapter 双臂 + stop 清史', async () => {
    const engine = keep(new EnhancedDecisionEngine({}));
    await engine.start();
    await engine.start(); // active 早退臂（无重置副作用断言：仅覆盖分支）
    await engine.reconfigure({ modelAdapterConfig: {} }); // L586 真 臂 → initializeModelAdapter
    await engine.makeDecision(dctx(), [dopt()]);
    await engine.stop();
    expect(engine.getDecisionHistory()).toHaveLength(0); // stop 清史臂
  });

  it('selectBestOption 双臂 + 多候选 stdDev 置信臂 + 全 true 偏好权重', async () => {
    scriptLLM(asContent('{"utilityScore": 0.3, "reasoning": "弱"}')); // 第一个候选 AI 低分 → reduce 保持 best 臂
    scriptLLM(asContent('{"utilityScore": 0.95, "reasoning": "强"}')); // 第二个更高 → current>best 臂
    const engine = keep(new EnhancedDecisionEngine({ modelAdapterConfig: {} }));
    const result = await engine.makeDecision(
      dctx({ prioritizeSpeed: true, prioritizeCost: true, prioritizeQuality: true, riskTolerance: 'low' }),
      [dopt({ id: 'weak' }), dopt({ id: 'strong' })],
    );
    expect(result.selectedOption.id).toBe('strong');
    expect(result.confidence).toBeGreaterThan(0); // stdDev>0 臂
    expect(result.alternativeOptions[0].reasoning).toBe('弱');
  });
});
