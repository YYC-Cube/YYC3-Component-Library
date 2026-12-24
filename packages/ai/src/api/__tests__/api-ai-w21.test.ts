// ============================================================
// YYC³ · @yyc3/ai 批次③ W21 · api/ai 残臂收尾
// （W20 输入清单：execute-task 残 6S + route 残 3S——探针实测
//   execute-task 82/88 S（残 16/170/214/257/276/318）、
//   route 98/101 S（残 277/281/291））
// 手法（复用+登记）：
//  · SSRF 臂取「不可解析 URL」差分（W18 先例用私网 URL——走 isPrivate
//    false 路不经 new URL catch）：NEXT_PUBLIC_OLLAMA_URL=':::bad:::'
//    → isSafeFetchUrl catch return false（S16）→ SafeUrlValidationError
//    → 三任务型执行器重抛臂（S170/214/257 + B#0）→ POST 400 通道
//  · 云端 ok:true 无 usage → calculateOpenAICost !usage 早退 cost=0（S318）
//  · batch_process summarize/analyze 双处理器型（S277/281 + switch B）+
//    processBatch 桩回调 onProgress → console.log 进度行（S291）
//  · 非 Error reject（vi.fn().mockRejectedValue('str')）→ 三处
//    `error instanceof Error ? : 兜底文案` 假值通路（B100#1/333#1/410#1）
//  · execute-task S276（云端端点常量 isSafeFetchUrl 拦截抛错）结构性
//    不可达（端点硬编码 https://api.openai.com 恒安全）——防御性死臂
//    如实登记，不硬造
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

/* ─── 断链 lib 单厂受控面（union mock 唯一性，W17 同款锚键）─── */
const aiLibControl = vi.hoisted(() => ({
  RealAIService: {
    loadFromEnvironment: vi.fn(),
    getServiceStatus: vi.fn(),
    getAvailableProviders: vi.fn(),
    getCurrentProvider: vi.fn(),
    testProvider: vi.fn(),
    chat: vi.fn(),
    streamChat: vi.fn(),
    switchProvider: vi.fn(),
    selectBestProvider: vi.fn(),
  },
  PerformanceOptimizer: {
    recordOperationTime: vi.fn(),
    processBatch: vi.fn(),
    autoOptimize: vi.fn(),
    clearCache: vi.fn(),
  },
  withRetry: vi.fn(),
  createError: vi.fn(),
}));

vi.mock('@/lib/ai-service-real', () => ({
  RealAIService: aiLibControl.RealAIService,
  PerformanceOptimizer: aiLibControl.PerformanceOptimizer,
  EnhancedErrorHandler: {
    withRetry: aiLibControl.withRetry,
    createError: aiLibControl.createError,
  },
  ErrorType: { VALIDATION: 'VALIDATION', DATABASE: 'DATABASE', AI_SERVICE: 'AI_SERVICE' },
  ErrorSeverity: { LOW: 'LOW', MEDIUM: 'MEDIUM', HIGH: 'HIGH' },
}));

import { GET as aiGET, POST as aiPOST, PUT as aiPUT } from '../../api/ai/route';
import { POST as executeTaskPOST } from '../../api/ai/execute-task/route';

const JSON_REQ = (url: string, body: unknown, init?: RequestInit) =>
  new Request(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
    ...init,
  });

const fetchRoute = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('fetch', fetchRoute);
  fetchRoute.mockReset();
  aiLibControl.withRetry.mockImplementation((fn: () => unknown) => fn());
  aiLibControl.createError.mockImplementation(
    (_type: string, message: string) => ({ type: 'AI_SERVICE', userMessage: message, id: 'err-w21', details: {} }),
  );
  aiLibControl.RealAIService.getCurrentProvider.mockReturnValue('openai');
  aiLibControl.RealAIService.getAvailableProviders.mockReturnValue(['openai', 'anthropic']);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

/* ════════ execute-task 残臂 ════════ */
describe('api/ai/execute-task W21 残臂', () => {
  const resp = (ok: boolean, body: unknown) =>
    new Response(JSON.stringify(body), { status: ok ? 200 : 500 });

  it('SSRF 不可解析 URL 臂：isSafeFetchUrl new URL catch（S16）→ 三任务型重抛（S170/214/257）→ 400', async () => {
    vi.stubEnv('NEXT_PUBLIC_OLLAMA_URL', ':::not-a-url:::');
    // text-generation（S170 重抛臂）
    let res = await executeTaskPOST(JSON_REQ('http://x/api/ai/execute-task', { type: 'text-generation', input: 'x' }) as never);
    expect(res.status).toBe(400);
    let j = await res.json();
    expect(j.success).toBe(false);
    expect(j.error).toContain('不安全的模型服务地址');

    // analysis（S214 重抛臂）
    res = await executeTaskPOST(JSON_REQ('http://x/api/ai/execute-task', { type: 'analysis', input: 'x' }) as never);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain('不安全的模型服务地址');

    // unknown → executeGenericTask（S257 重抛臂）
    res = await executeTaskPOST(JSON_REQ('http://x/api/ai/execute-task', { type: 'zzz', input: 'x' }) as never);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain('不安全的模型服务地址');
  });

  it('云端 ok:true 无 usage → calculateOpenAICost !usage 早退 cost=0（S318）', async () => {
    vi.stubEnv('OPENAI_API_KEY', 'sk-w21');
    fetchRoute.mockImplementation(async (url: unknown) => {
      if (String(url).includes('openai.com')) {
        // choices 有值但 usage 缺省 → cost 0 早退臂
        return resp(true, { choices: [{ message: { content: 'cloud-no-usage' } }] });
      }
      return resp(false, {});
    });
    const res = await executeTaskPOST(JSON_REQ('http://x/api/ai/execute-task', { type: 'text-generation', input: 'x' }) as never);
    const j = await res.json();
    expect(j.success).toBe(true);
    expect(j.result).toBe('cloud-no-usage');
    expect(j.cost).toBe(0);
  });
});

/* ════════ api/ai route 残臂 ════════ */
describe('api/ai route W21 残臂', () => {
  it('batch_process summarize/analyze 双处理器型（S277/281 + switch 分支）+ onProgress 进度行（S291）', async () => {
    aiLibControl.RealAIService.chat.mockResolvedValue({ text: 'ok' });
    aiLibControl.PerformanceOptimizer.processBatch.mockImplementation(
      async (
        items: Array<{ content: string }>,
        processor: (item: { content: string }, i: number) => unknown,
        options?: { onProgress?: (p: { percentage: number }) => void },
      ) => {
        options?.onProgress?.({ percentage: 42.36 });
        return Promise.all(items.map((it, i) => processor(it, i)));
      },
    );

    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);

    // summarize 处理器型（S277）
    let res = await aiPOST(JSON_REQ('http://x/api/ai', {
      action: 'batch_process',
      data: { items: [{ content: '甲文' }], processorType: 'summarize' },
    }) as never);
    let bj = await res.json();
    expect(bj.success).toBe(true);
    const chatCalls = aiLibControl.RealAIService.chat.mock.calls as Array<[Array<{ content: string}>]>;
    expect(chatCalls.at(-1)![0]).toEqual([{ role: 'user', content: '请总结以下内容：甲文' }]);

    // analyze 处理器型（S281）
    res = await aiPOST(JSON_REQ('http://x/api/ai', {
      action: 'batch_process',
      data: { items: [{ content: '乙文' }], processorType: 'analyze' },
    }) as never);
    bj = await res.json();
    expect(bj.success).toBe(true);
    expect(chatCalls.at(-1)![0]).toEqual([{ role: 'user', content: '请分析以下内容：乙文' }]);

    // onProgress 回调 → console.log 进度行（S291）
    expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('批处理进度'));
    consoleSpy.mockRestore();
  });

  it('GET status 服务抛非 Error → 兜底「未知错误」（B100#1）', async () => {
    aiLibControl.RealAIService.getServiceStatus.mockRejectedValueOnce('plain-string-failure');
    const res = await aiGET(new Request('http://x/api/ai?action=status') as never);
    expect(res.status).toBe(500);
    const j = await res.json();
    expect(j.success).toBe(false);
    expect(j.error.details).toBe('未知错误');
  });

  it('POST 服务抛非 Error → 兜底「未知错误」（B333#1）', async () => {
    aiLibControl.RealAIService.chat.mockRejectedValueOnce(42);
    const res = await aiPOST(JSON_REQ('http://x/api/ai', { action: 'chat', data: { messages: [{ role: 'user', content: 'hi' }] } }) as never);
    expect(res.status).toBe(500);
    const j = await res.json();
    expect(j.success).toBe(false);
    expect(j.error.details).toBe('未知错误');
  });

  it('PUT 服务抛非 Error → 兜底「未知错误」（B410#1）', async () => {
    aiLibControl.PerformanceOptimizer.autoOptimize.mockRejectedValueOnce(null);
    const res = await aiPUT(JSON_REQ('http://x/api/ai', { action: 'optimize_performance' }) as never);
    expect(res.status).toBe(500);
    const j = await res.json();
    expect(j.success).toBe(false);
    expect(j.error.details).toBe('未知错误');
  });
});
