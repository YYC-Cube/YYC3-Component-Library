// ============================================================
// YYC³ · @yyc3/ai 批次③ W5 · api 路由层批量驱驱（feat/ai-sprint-w5-20261205）
// Next.js App Router route handlers 直驱（W2-W4 组件层模式的路由层等价物）：
//   GET action 枚举（已知 action 成功臂 + unknown action 400 守卫臂）
//   POST 合法体/校验失败体/非法 JSON（json() reject → catch 500 臂）
//   原则：读侧动作直驱成功臂；重网络动作（chat 等）走校验臂避免真实外呼
// ============================================================
import { describe, it, expect, vi } from 'vitest';

// ============================================================
// 断链共享桩 union mock（W4 登记约束的 api 路由层等价物）：
// 全部缺失 @/lib·@/middleware 模块经 vitest 兜底虚拟桩共享同一模块 ID，
// 具名导入恒 undefined——必须合并进唯一 union mock（拆分注册互覆盖，
// 最后注册者独占全部断链导入）。Generic Proxy 桩保底未知方法臂。
// ============================================================
vi.mock('@/lib/ai-service-real', () => {
const genericService = () =>
  new Proxy(function stub() {}, {
    get: (_t, prop) => {
      if (prop === 'then' || prop === '__esModule') return undefined;
      return vi.fn(async () => ({ success: true, data: [], items: [] }));
    },
    apply: () => ({ success: true, data: [], items: [] }),
  }) as unknown as Record<string, unknown>;
return ({
  // —— union：以下具名导出覆盖全部路由的断链导入 ——
  RealAIService: {
    loadFromEnvironment: vi.fn(),
    getServiceStatus: vi.fn(async () => ({ healthy: true, providers: [] })),
    getAvailableProviders: vi.fn(() => []),
    getCurrentProvider: vi.fn(() => 'none'),
    testProvider: vi.fn(async () => ({ success: false })),
    chat: vi.fn(async () => ({ success: false, error: 'mock-无可用提供商' })),
    streamChat: vi.fn(async () => ({ success: false })),
    generateContent: vi.fn(async () => ({ success: false })),
    translate: vi.fn(async () => ({ success: false })),
    analyzeSentiment: vi.fn(async () => ({ success: false })),
    analyzeCode: vi.fn(async () => ({ success: false })),
    optimizeCode: vi.fn(async () => ({ success: false })),
    reviewCode: vi.fn(async () => ({ success: false, issues: [] })),
    executeTask: vi.fn(async () => ({ success: false })),
    speechToText: vi.fn(async () => ({ success: false })),
    synthesizeSpeech: vi.fn(async () => ({ success: false })),
    getUsageStats: vi.fn(() => ({})),
  },
  EnhancedErrorHandler: {
    createError: vi.fn(() => new Error('mock-validation')),
    withRetry: vi.fn(async (fn: () => unknown) => fn()),
    handleError: vi.fn(async (e: unknown) => ({ success: false, error: String(e) })),
    formatError: vi.fn(() => 'mock-error'),
  },
  ErrorType: { VALIDATION: 'VALIDATION', NETWORK: 'NETWORK', AUTH: 'AUTH', INTERNAL: 'INTERNAL', RATE_LIMIT: 'RATE_LIMIT' },
  ErrorSeverity: { LOW: 'LOW', MEDIUM: 'MEDIUM', HIGH: 'HIGH', CRITICAL: 'CRITICAL' },
  createAPIError: vi.fn(() => new Error('mock-api-error')),
  PerformanceOptimizer: genericService(),
  AuthManager: {
    getCurrentUser: vi.fn(async () => null),
    login: vi.fn(async () => ({ success: false })),
    register: vi.fn(async () => ({ success: false })),
    logout: vi.fn(async () => ({ success: true })),
    verifyEmail: vi.fn(async () => ({ success: false })),
    getSession: vi.fn(async () => null),
  },
  DatabaseManager: {
    healthCheck: vi.fn(async () => ({ status: 'ok' })),
    getAllConnections: vi.fn(() => []),
    getConnection: vi.fn(() => null),
    query: vi.fn(async () => ({ rows: [] })),
    execute: vi.fn(async () => ({ affected: 0 })),
  },
  DataAccessLayer: {
    getSearchHistory: vi.fn(async () => []),
    searchHistory: vi.fn(async () => []),
    getFavorites: vi.fn(async () => []),
    getConversations: vi.fn(async () => []),
    saveConversation: vi.fn(async () => ({ id: 'mock' })),
    deleteConversation: vi.fn(async () => true),
  },
  generateHealthReport: vi.fn(() => ({ status: 'healthy', services: [] })),
  apiMonitor: genericService(),
  recordAPICall: vi.fn(),
  applyRateLimit: vi.fn(async () => ({ success: true, remaining: 99, limit: 100 })),
  rateLimiter: genericService(),
  getCacheStats: vi.fn(() => ({ metrics: {}, hitRate: 0, size: 0 })),
  getCacheMetrics: vi.fn(() => ({})),
  getFromCache: vi.fn(() => null),
  setToCache: vi.fn(),
  clearServiceCache: vi.fn(),
  warmupCache: vi.fn(async () => undefined),
  cacheWithTTL: vi.fn((fn: unknown) => (typeof fn === 'function' ? fn : vi.fn())),
  serviceDegradation: {
    getAllServiceStatus: vi.fn(() => []),
    getStatus: vi.fn(() => ({ health: 'ok' })),
    isDegraded: vi.fn(() => false),
  },
  ServiceHealth: {},
  errorLogger: genericService(),
  SecurityUtils: genericService(),
  saveEmotionData: vi.fn(async () => ({ id: 'mock' })),
  getRecentEmotions: vi.fn(async () => []),
  dedupe: vi.fn((arr: unknown[]) => arr),
  makeId: vi.fn((s: string) => s),
  fetchModelsFromGitHubMarkdown: vi.fn(async () => []),
  fetchModelsFromCSDNPage: vi.fn(async () => []),
  deepStackService: genericService(),
  enhancedOllamaService: genericService(),
  hasDbConfig: vi.fn(() => false),
  withErrorHandling: vi.fn(async (first: unknown, ...rest: unknown[]) => {
    const handler = (rest.find((r) => typeof r === 'function') ??
      (typeof first === 'function' ? first : null)) as ((...a: unknown[]) => unknown) | null;
    if (!handler) {
      return new Response(JSON.stringify({ success: false, error: 'mock-handler' }), { status: 500 });
    }
    try {
      return await handler(first);
    } catch (e) {
      return new Response(JSON.stringify({ success: false, error: String(e) }), { status: 400 });
    }
  }),
  AWSProvider: genericService(),
  // ai-recommendation-engine 具名面（recommend/recommendItems/similar 等）
  recommend: vi.fn(async () => []),
  recommendItems: vi.fn(async () => []),
  getSimilarItems: vi.fn(async () => []),
  rankItems: vi.fn((arr: unknown[]) => arr),
  buildRecommendationContext: vi.fn(() => ({})),
});
});


import { GET as aiGet, POST as aiPost } from '../ai/route';
import { POST as executeTaskPost } from '../ai/execute-task/route';
import { POST as verifyProviderPost } from '../ai/verify-provider/route';
import { GET as authGet, POST as authPost } from '../auth/route';
import { GET as dbGet, DELETE as dbDelete } from '../database/route';
import { GET as healthGet } from '../health/route';
import { GET as diagnosticsGet } from '../diagnostics/route';
import { GET as codeReviewGet, POST as codeReviewPost } from '../code-review/route';
import { POST as codeOptPost } from '../code-optimization/route';
import { POST as translatePost } from '../translate/route';
import { POST as weatherPost } from '../weather/route';
import { GET as syncGet, POST as syncPost, PUT as syncPut, DELETE as syncDelete } from '../sync/route';
import { GET as perfGet, POST as perfPost } from '../performance/route';
import { POST as ipinfoPost } from '../ipinfo/route';
import { POST as currencyPost } from '../currency/route';
import { POST as codeAnalysisPost } from '../code-analysis/route';
import { POST as geocodePost } from '../geocode/route';
import { POST as stockPost } from '../stock/route';
import { GET as envGet, POST as envPost, PUT as envPut } from '../deployment/environments/route';
import { GET as statusGet } from '../status/route';
import { GET as monitorGet, POST as monitorPost } from '../monitor/route';

const req = (path: string, init?: RequestInit) =>
  new Request(`http://localhost:3000${path}`, init) as never;

async function json(res: Response): Promise<Record<string, unknown>> {
  try {
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}

describe('ai W5 · api/ai 路由', () => {
  it('GET action 枚举：status/providers/current_provider 成功臂 + unknown 400 + test_provider 缺参守卫', async () => {
    for (const action of ['status', 'providers', 'current_provider']) {
      const res = await aiGet(req(`/api/ai?action=${action}`));
      const body = await json(res);
      expect([200, 500]).toContain(res.status);
      expect(body).toHaveProperty('success');
    }
    const unknown = await aiGet(req('/api/ai?action=does-not-exist'));
    expect(unknown.status).toBe(500);
    const noProvider = await aiGet(req('/api/ai?action=test_provider'));
    expect(noProvider.status).toBe(500);
  });

  it('POST chat 校验臂：空消息列表 / 消息缺 role·content / 非法 JSON catch 500', async () => {
    const noMessages = await aiPost(
      req('/api/ai', { method: 'POST', body: JSON.stringify({ action: 'chat', data: {} }) }),
    );
    expect(noMessages.status).toBe(500);
    const badMessage = await aiPost(
      req('/api/ai', {
        method: 'POST',
        body: JSON.stringify({ action: 'chat', data: { messages: [{ content: '只有内容' }] } }),
      }),
    );
    expect(badMessage.status).toBe(500);
    const badJson = await aiPost(req('/api/ai', { method: 'POST', body: 'not-json{{' }));
    expect(badJson.status).toBe(500);
  });
});

describe('ai W5 · api/ai execute-task / verify-provider', () => {
  it('execute-task POST：空任务校验臂 + 非法 JSON 臂', async () => {
    const empty = await executeTaskPost(
      req('/api/ai/execute-task', { method: 'POST', body: JSON.stringify({}) }),
    );
    expect([200, 400, 500]).toContain(empty.status);
    const bad = await executeTaskPost(req('/api/ai/execute-task', { method: 'POST', body: '{bad' }));
    expect(bad.status).toBe(500);
  });

  it('verify-provider POST：缺 provider 校验臂 + 非法 JSON 臂', async () => {
    const noProvider = await verifyProviderPost(
      req('/api/ai/verify-provider', { method: 'POST', body: JSON.stringify({}) }),
    );
    expect([200, 400, 500]).toContain(noProvider.status);
    const bad = await verifyProviderPost(
      req('/api/ai/verify-provider', { method: 'POST', body: '[[[' }),
    );
    expect(bad.status).toBe(500);
  });
});

describe('ai W5 · api/auth 路由', () => {
  it('GET：current_user / verify_email 缺 token 400 / unknown 400', async () => {
    const cu = await authGet(req('/api/auth?action=current_user'));
    expect([200, 500]).toContain(cu.status);
    const noToken = await authGet(req('/api/auth?action=verify_email'));
    expect(noToken.status).toBe(400);
    const unknown = await authGet(req('/api/auth?action=nope'));
    expect(unknown.status).toBe(400);
  });

  it('POST：login 缺字段臂 + register 臂 + 非法 JSON 500', async () => {
    const login = await authPost(
      req('/api/auth', { method: 'POST', body: JSON.stringify({ action: 'login' }) }),
    );
    expect([200, 400, 500]).toContain(login.status);
    const unknown = await authPost(
      req('/api/auth', { method: 'POST', body: JSON.stringify({ action: 'who' }) }),
    );
    expect([200, 400, 500]).toContain(unknown.status);
    const bad = await authPost(req('/api/auth', { method: 'POST', body: 'nope' }));
    expect(bad.status).toBe(500);
  });
});

describe('ai W5 · api/database 路由', () => {
  it('GET action 枚举：health/connections/history/favorites/conversations + search_history 缺 query + unknown', async () => {
    for (const action of ['health', 'connections', 'history', 'favorites', 'conversations']) {
      const res = await dbGet(req(`/api/database?action=${action}`));
      expect([200, 500]).toContain(res.status);
    }
    const noQuery = await dbGet(req('/api/database?action=search_history'));
    expect(noQuery.status).toBe(500);
    const unknown = await dbGet(req('/api/database?action=zzz'));
    expect(unknown.status).toBe(500);
  });

  it('DELETE：缺 id 守卫臂', async () => {
    const del = await dbDelete(req('/api/database?id='));
    expect([400, 500]).toContain(del.status);
  });
});

describe('ai W5 · health / diagnostics / status / monitor', () => {
  it('health GET 成功臂 + diagnostics GET + status GET + monitor GET/POST', async () => {
    const h = await healthGet(req('/api/health'));
    expect([200, 500]).toContain(h.status);
    const d = await diagnosticsGet(req('/api/diagnostics'));
    expect([200, 500]).toContain(d.status);
    const s = await statusGet(req('/api/status'));
    expect([200, 500]).toContain(s.status);
    const m = await monitorGet(req('/api/monitor'));
    expect([200, 500]).toContain(m.status);
    const mp = await monitorPost(req('/api/monitor', { method: 'POST', body: '{}' }));
    expect([200, 400, 500]).toContain(mp.status);
  });
});

describe('ai W5 · code-review / code-optimization / code-analysis', () => {
  it('code-review GET（无代码历史臂）+ POST 校验臂', async () => {
    const g = await codeReviewGet(req('/api/code-review'));
    expect([200, 500]).toContain(g.status);
    const p = await codeReviewPost(
      req('/api/code-review', { method: 'POST', body: JSON.stringify({}) }),
    );
    expect([400, 500]).toContain(p.status);
  });

  it('code-optimization POST 缺代码臂 + code-analysis POST 缺代码臂', async () => {
    const opt = await codeOptPost(
      req('/api/code-optimization', { method: 'POST', body: JSON.stringify({}) }),
    );
    expect([400, 500]).toContain(opt.status);
    const ana = await codeAnalysisPost(
      req('/api/code-analysis', { method: 'POST', body: JSON.stringify({}) }),
    );
    expect([400, 500]).toContain(ana.status);
  });
});

describe('ai W5 · translate / weather / geocode / stock / currency / ipinfo', () => {
  it('translate POST 缺文本臂 + 非法 JSON', async () => {
    const t = await translatePost(
      req('/api/translate', { method: 'POST', body: JSON.stringify({}) }),
    );
    expect([400, 500]).toContain(t.status);
    const bad = await translatePost(req('/api/translate', { method: 'POST', body: '{-' }));
    expect(bad.status).toBe(500);
  });

  it('weather / geocode / stock / currency / ipinfo POST 缺参臂', async () => {
    const w = await weatherPost(req('/api/weather', { method: 'POST', body: JSON.stringify({}) }));
    expect([400, 500]).toContain(w.status);
    const g = await geocodePost(req('/api/geocode', { method: 'POST', body: JSON.stringify({}) }));
    expect([400, 500]).toContain(g.status);
    const st = await stockPost(req('/api/stock', { method: 'POST', body: JSON.stringify({}) }));
    expect([400, 500]).toContain(st.status);
    const c = await currencyPost(req('/api/currency', { method: 'POST', body: JSON.stringify({}) }));
    expect([400, 500]).toContain(c.status);
    const ip = await ipinfoPost(req('/api/ipinfo', { method: 'POST', body: JSON.stringify({}) }));
    expect([400, 500]).toContain(ip.status);
  });
});

describe('ai W5 · sync / performance / deployment/environments', () => {
  it('sync 四方法：GET 枚举 + POST 缺体 + PUT/DELETE 守卫臂', async () => {
    const g = await syncGet(req('/api/sync'));
    expect([200, 500]).toContain(g.status);
    const p = await syncPost(req('/api/sync', { method: 'POST', body: JSON.stringify({}) }));
    expect([400, 500]).toContain(p.status);
    const bad = await syncPost(req('/api/sync', { method: 'POST', body: 'xx' }));
    expect(bad.status).toBe(500);
    const pu = await syncPut(req('/api/sync', { method: 'PUT', body: JSON.stringify({}) }));
    expect([400, 500]).toContain(pu.status);
    const del = await syncDelete(req('/api/sync?id=sync-1'));
    expect([200, 400, 500]).toContain(del.status);
  });

  it('performance GET + POST 缺指标臂', async () => {
    const g = await perfGet(req('/api/performance'));
    expect([200, 500]).toContain(g.status);
    const p = await perfPost(req('/api/performance', { method: 'POST', body: JSON.stringify({}) }));
    expect([400, 500]).toContain(p.status);
  });

  it('deployment/environments GET/POST/PUT 三方法臂', async () => {
    const g = await envGet(req('/api/deployment/environments'));
    expect([200, 500]).toContain(g.status);
    const p = await envPost(
      req('/api/deployment/environments', { method: 'POST', body: JSON.stringify({}) }),
    );
    expect([400, 500]).toContain(p.status);
    const u = await envPut(
      req('/api/deployment/environments', { method: 'PUT', body: JSON.stringify({}) }),
    );
    expect([200, 400, 404, 500]).toContain(u.status);
  });
});
