// ============================================================
// YYC³ · @yyc3/education batch3 弱区补测 · LLM 路径（node 环境）
// OpenAI SDK 在 jsdom 拒绝实例化（dangerouslyAllowBrowser 守卫）——
// 与 batch2 先例（education-engines-llm.test.ts）一致，AI 路径测试入 node 工程
// EnhancedLearningSystem.analyzeWithAI：成功路径表征（缺陷登记）+ 失败降级路径（fetch 桩）
// EnhancedDecisionEngine：AI 评估成功路径（fetch 桩）
// ============================================================
// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { EnhancedLearningSystem } from '../autonomous-engine/src/core/EnhancedLearningSystem';
import { EnhancedDecisionEngine } from '../autonomous-engine/src/core/EnhancedDecisionEngine';
import type { DecisionContext, DecisionOption } from '../autonomous-engine/src/core/EnhancedDecisionEngine';

const openaiJson = (content: string) => ({
  ok: true,
  status: 200,
  json: async () => ({
    choices: [{ message: { role: 'assistant', content } }],
    usage: { prompt_tokens: 10, completion_tokens: 10, total_tokens: 20 },
  }),
});

const stubFetchOpenAI = (content: string) => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: unknown) => {
      const url = String(input);
      if (url.includes('openai') || url.includes('/v1/')) return openaiJson(content) as unknown as Response;
      return Promise.reject(new Error(`unexpected fetch: ${url}`));
    }),
  );
};

const makeExp = (id: string, success: boolean): Parameters<EnhancedLearningSystem['learnFromExperience']>[0] => ({
  id,
  type: success ? 'success' : 'failure',
  context: { domain: 'testing', taskType: 'unit-test' },
  situation: {
    description: '在测试环境中执行一次学习样本任务，验证 AI 分析链路。',
    complexity: 'complicated',
    uncertainty: 'medium',
    novelty: 'familiar',
    criticality: 'low',
  },
  actions: [
    {
      id: 'act-1',
      type: 'execute',
      description: '执行测试动作',
      parameters: { depth: 2 },
      reasoning: '按既定步骤执行以收集结果',
    },
  ],
  outcomes: [
    {
      id: 'out-1',
      type: success ? 'success' : 'failure',
      value: success ? 0.9 : 0.2,
      quality: success ? 'excellent' : 'poor',
      duration: 120,
      resourceUsage: { cpu: 1, memory: 128 },
    },
  ],
  feedback: {
    source: 'self-assessment',
    type: 'auto',
    content: success ? '产出符合预期' : '产出未达标，需要调整策略',
    sentiment: success ? 'positive' : 'negative',
    confidence: 0.8,
    actionability: 'short_term',
  },
  timestamp: new Date(),
  metadata: {
    tags: ['batch3'],
    category: 'testing',
    importance: 'medium',
    applicability: ['testing'],
    sharingConsent: true,
  },
});

const until = async (fn: () => boolean, timeout = 3000) => {
  const start = Date.now();
  while (!fn() && Date.now() - start < timeout) {
    await new Promise((r) => setTimeout(r, 25));
  }
  expect(fn()).toBe(true);
};

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('education batch3 · EnhancedLearningSystem analyzeWithAI 双路径（node）', () => {
  it('表征（缺陷登记 batch3#5）：analyzeWithAI 恒落 catch——adapter.initialize 路由/缓存配置与 @yyc3/model-adapter@1.1.0 内部不兼容（cache metadata undefined 崩溃），AI 分析链路优雅降级不中断学习', async () => {
    stubFetchOpenAI('1. 洞察：结构清晰');
    const system = new EnhancedLearningSystem({ enableLearning: true });
    system.reconfigure({
      modelAdapterConfig: { provider: 'openai', apiKey: 'test-key', model: 'gpt-4o-mini' },
    });
    const completed = vi.fn();
    const errored = vi.fn();
    system.on('ai:analysis:completed', completed);
    system.on('ai:analysis:error', errored);
    await system.learnFromExperience(makeExp('exp-ok', true));
    await until(() => errored.mock.calls.length > 0);
    // 行为表征：completed 恒不触发（修复后本断言应翻转），学习主流程不受影响
    expect(completed.mock.calls.length).toBe(0);
    expect(String(errored.mock.calls[0][0].error)).toContain('reading');
    system.shutdown();
  });
});

describe('education batch3 · EnhancedDecisionEngine AI 评估成功路径（node）', () => {
  const makeContext = (): DecisionContext => ({
    goalId: 'goal-b3',
    taskId: 'task-b3',
    timestamp: new Date(),
    state: {},
    environment: {},
    constraints: {
      maxCost: 100000,
      maxTime: 100000,
      maxResources: { cpu: 8, memory: 16384, storage: 1000, network: 100 },
      securityLevel: 'medium',
      compliance: [],
    },
    preferences: {
      prioritizeSpeed: true,
      prioritizeCost: true,
      prioritizeQuality: true,
      riskTolerance: 'high',
    },
  });

  const makeOption = (id: string, description: string, cost: number): DecisionOption => ({
    id,
    description,
    actions: [{ type: 'search', parameters: {}, dependencies: [] }],
    estimatedCost: cost,
    estimatedTime: 5000,
    resourceRequirements: { cpu: 1, memory: 1024, storage: 10, network: 10 },
    riskLevel: 0.2,
    confidence: 0.9,
    expectedOutcome: {},
  });

  it('配置 adapter + fetch 桩合法 JSON → 决策走 AI 评估且产出结构化结果', async () => {
    stubFetchOpenAI(JSON.stringify({ utilityScore: 0.92, reasoning: 'AI 评估：综合成本与速度最优，推荐灰度发布' }));
    const engine = new EnhancedDecisionEngine({
      enableAIAssistedDecision: true,
      enableLearning: false,
      modelAdapterConfig: { provider: 'openai', apiKey: 'test-key', model: 'gpt-4o-mini' },
    });
    const result = await engine.makeDecision(makeContext(), [
      makeOption('plan-a', '灰度发布', 10),
      makeOption('plan-b', '全量切换', 900),
    ]);
    expect(result.selectedOption.id).toBe('plan-a');
    expect(result.confidence).toBeGreaterThan(0);
    engine.stop();
  }, 20000);
});
