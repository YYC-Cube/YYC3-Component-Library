// ============================================================
// YYC³ · @yyc3/ai 批次③ W23 · api 矿余十九 route 全采
// （W22 输入清单 T4：零覆盖 route 面 19 件 358S——admin×3 /
//   cache×2 / chat/stream / code-generation / deepstack / emotions /
//   errors.report / functions×3 / healthz / licenses.validate /
//   models.list / news / qrcode / app/api/api-keys）
// 手法（复用 W16-W22 + 登记）：
//  · Route handler 直测：new Request 直灌 GET/POST/PUT（W19 手法滚动）
//  · union mock 唯一性（W15/#146-#149 约束）：packages/ai 内一切断链
//    `@/` specifier + 未声明依赖 bare import（qrcode /
//    @supabase/supabase-js——ai 包均未声明，vite 全解析失败）全塌缩唯一
//    STUB_ID——锚 '@/lib/db/client' 单厂供齐全部导出面（含裸断链的
//    QRCode default 面），只此一注册；二注册即相互顶替
//  · 实存模块分注册：@/lib/supabase/server-client（真文件独立路径）
//    vi.mock 键控 createClient 受控面（admin/users + functions 五 route
//    共享；admin 面 getUser/admin createUser/listUsers/getUserById/
//    updateUserById 全注入）
//  · fs 路由（models.list / licenses.validate）不 mock fs 模块（next/server
//    内部同用 fs，全局 mock 高危）——process.cwd spy 指向 tmp 夹具目录，
//    真读真 parse（happy）与 ENOENT 落 catch（fallback/500）双臂真链
//  · chat/stream 流式：ReadableStream 逐字符 sleep 打字机（10-60ms/字）
//    ——fake timers 驱动 read+advanceTimersByTimeAsync 三字符分类臂
//    （greeting '你' / default '您' 第三字符分型）+ cancel 后大步推进
//    快速榨干 generator（enqueue 后 close 抛 → catch 一次性 error 日志）
//  · vi.stubEnv 环境旋钮（NEWS_API_KEY / ADMIN_SETUP_EMAIL/PASSWORD）
//  · vi.stubGlobal fetch 三态（not-ok / status!=ok / articles 全文组装）
// 结构性登记（不追，非 bug）：
//  · healthz catch 臂：process.uptime 结构性不可抛——死臂登记
//  · models/list GET 无 try（fs.readFile catch 内建回退臂）——ENOENT
//    臂即活臂，无额外死臂
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach, afterAll } from 'vitest';
import fsSync from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/* ─── 断链面受控（唯一 STUB_ID 锚厂引用 + supabase 实存件） ─── */
const ctrl = vi.hoisted(() => ({
  hasDbConfig: vi.fn<[], boolean>(),
  saveEmotionData: vi.fn(),
  getRecentEmotions: vi.fn(),
  generateErrorReport: vi.fn(),
  applyRateLimit: vi.fn(),
  rateLimiter: vi.fn(),
  getFromCache: vi.fn(),
  setToCache: vi.fn(),
  clearServiceCache: vi.fn(),
  warmupCache: vi.fn(),
  getCacheMetrics: vi.fn(),
  getCacheStats: vi.fn(),
  ollamaGenerateText: vi.fn(),
  dsGenerateCode: vi.fn(),
  dsOptimizeCode: vi.fn(),
  dsExplainCode: vi.fn(),
  dsFixCode: vi.fn(),
  fetchGitHub: vi.fn(),
  fetchCSDN: vi.fn(),
  qrToString: vi.fn(),
  qrToDataURL: vi.fn(),
  supabaseJsCreate: vi.fn(),
}));

/* 唯一锚键 '@/lib/db/client'——余断链 @/ specifier + 裸断链（qrcode /
 * @supabase/supabase-js）同塌缩 STUB_ID 共享此厂（W19 手法滚动+裸断链
 * 同塌缩 W23 实证登记） */
vi.mock('@/lib/db/client', () => ({
  // db/client
  hasDbConfig: ctrl.hasDbConfig,
  // db/models/emotion
  saveEmotionData: ctrl.saveEmotionData,
  getRecentEmotions: ctrl.getRecentEmotions,
  // error-logger
  errorLogger: { generateErrorReport: ctrl.generateErrorReport },
  // rate-limiter
  applyRateLimit: ctrl.applyRateLimit,
  rateLimiter: ctrl.rateLimiter,
  // cache-manager
  getFromCache: ctrl.getFromCache,
  setToCache: ctrl.setToCache,
  clearServiceCache: ctrl.clearServiceCache,
  warmupCache: ctrl.warmupCache,
  getCacheMetrics: ctrl.getCacheMetrics,
  getCacheStats: ctrl.getCacheStats,
  // ai/enhanced-ollama-service
  enhancedOllamaService: { generateText: ctrl.ollamaGenerateText },
  // ai/deepstack-service
  deepStackService: {
    generateCode: ctrl.dsGenerateCode,
    optimizeCode: ctrl.dsOptimizeCode,
    explainCode: ctrl.dsExplainCode,
    fixCode: ctrl.dsFixCode,
  },
  // model-engine/schema
  dedupe: (xs: unknown[]) => xs,
  makeId: (p: string, n: string) => `${p}/${n}`,
  // model-engine/sources/*
  fetchModelsFromGitHubMarkdown: ctrl.fetchGitHub,
  fetchModelsFromCSDNPage: ctrl.fetchCSDN,
  // 裸断链 qrcode（default import 面）
  default: { toString: ctrl.qrToString, toDataURL: ctrl.qrToDataURL },
  // 裸断链 @supabase/supabase-js（具名 createClient）
  createClient: ctrl.supabaseJsCreate,
}));

/* 实存件分注册：supabase server-client（真文件，独立 resolved id） */
const sbClient = vi.hoisted(() => ({
  getUser: vi.fn(),
  adminCreateUser: vi.fn(),
  adminListUsers: vi.fn(),
  adminGetUserById: vi.fn(),
  adminUpdateUserById: vi.fn(),
}));
const makeSbClient = () => ({
  auth: {
    getUser: sbClient.getUser,
    admin: {
      createUser: sbClient.adminCreateUser,
      listUsers: sbClient.adminListUsers,
      getUserById: sbClient.adminGetUserById,
      updateUserById: sbClient.adminUpdateUserById,
    },
  },
});
vi.mock('@/lib/supabase/server-client', () => ({
  createClient: vi.fn(async () => makeSbClient()),
}));

/* 实存件分注册：apiVersionMiddleware（真文件，独立 resolved id）——
 * withApiVersion passthrough 平替（版本门让路，直测 handler 面，W19 手法滚动） */
vi.mock('@/lib/apiVersionMiddleware', () => ({
  withApiVersion: () => (handler: unknown) => handler,
}));

import { GET as healthzGET } from '../healthz/route';
import { GET as errorsReportGET } from '../errors/report/route';
import { GET as modelsListGET } from '../models/list/route';
import { GET as licensesGET } from '../licenses/validate/route';
import { GET as cacheStatsGET } from '../cache/stats/route';
import { POST as cacheManagePOST } from '../cache/manage/route';
import { POST as qrcodePOST } from '../qrcode/route';
import { POST as newsPOST } from '../news/route';
import { GET as emotionsGET, POST as emotionsPOST } from '../emotions/route';
import { POST as adminSetupPOST } from '../admin/setup/route';
import { POST as usersPOST, GET as usersGET } from '../admin/users/route';
import { GET as userGET, PUT as userPUT } from '../admin/users/[id]/route';
import { POST as fnCreatePOST } from '../functions/admin-create-user/route';
import { POST as fnGetPOST } from '../functions/admin-get-user/route';
import { POST as fnUpdatePOST } from '../functions/admin-update-user/route';
import { POST as codegenPOST } from '../code-generation/route';
import { POST as deepstackPOST } from '../deepstack/generate/route';
import { POST as streamPOST, GET as streamGET } from '../chat/stream/route';
import { GET as apiKeysGET, POST as apiKeysPOST, PUT as apiKeysPUT, DELETE as apiKeysDELETE, OPTIONS as apiKeysOPTIONS } from '../../app/api/api-keys/route';

/* ─── tmp 夹具（models.list / licenses.validate 真读真 parse） ─── */
let tmpDir: string;
let cwdSpy: ReturnType<typeof vi.spyOn>;

const jsonReq = (url: string, body: unknown, init: RequestInit = {}) =>
  new Request(url, {
    method: 'POST',
    body: typeof body === 'string' ? body : JSON.stringify(body),
    headers: { 'content-type': 'application/json' },
    ...init,
  });

const ADMIN_USER = { id: 'u-admin', user_metadata: { role: 'admin' } };
const PLAIN_USER = { id: 'u-1', user_metadata: { role: 'user' } };
const NEW_USER = { id: 'u-new', email: 'x@y.z' };

beforeEach(() => {
  vi.clearAllMocks();
  tmpDir = fsSync.mkdtempSync(path.join(os.tmpdir(), 'w23-api-'));
  cwdSpy = vi.spyOn(process, 'cwd').mockReturnValue(tmpDir);
});

afterEach(() => {
  cwdSpy.mockRestore();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

afterAll(() => {
  fsSync.rmSync(tmpDir, { recursive: true, force: true });
});

/* ════════ 健康探针 / 错误报告 ════════ */
describe('api 矿 W23 · healthz + errors.report', () => {
  it('healthz GET：ok+uptime+timestamp 面板（catch 死臂结构性登记：process.uptime 不可抛）', async () => {
    const res = await healthzGET();
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(typeof body.uptime).toBe('number');
    expect(typeof body.timestamp).toBe('number');
  });

  it('errors.report GET happy：errorLogger.generateErrorReport 真值透传', async () => {
    const report = { total: 7, byType: { VALIDATION: 7 } };
    ctrl.generateErrorReport.mockReturnValue(report);
    const res = await errorsReportGET();
    expect(await res.json()).toEqual(report);
    expect(ctrl.generateErrorReport).toHaveBeenCalledTimes(1);
  });

  it('errors.report GET catch 臂：generateErrorReport throw → 500 生成错误报告失败', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    ctrl.generateErrorReport.mockImplementation(() => {
      throw new Error('report boom');
    });
    const res = await errorsReportGET();
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: '生成错误报告失败' });
    expect(errSpy).toHaveBeenCalled();
  });
});

/* ════════ fs 路由双件（cwd spy + tmp 夹具） ════════ */
describe('api 矿 W23 · models.list + licenses.validate（fs 真链）', () => {
  it('models.list GET happy：data/models.json 真读真 parse', async () => {
    fsSync.mkdirSync(path.join(tmpDir, 'data'), { recursive: true });
    fsSync.writeFileSync(
      path.join(tmpDir, 'data', 'models.json'),
      JSON.stringify({ models: [{ id: 'm1' }], sourceCount: 2, updatedAt: '2026-12-13' }),
    );
    const res = await modelsListGET();
    expect(await res.json()).toEqual({ models: [{ id: 'm1' }], sourceCount: 2, updatedAt: '2026-12-13' });
  });

  it('models.list GET ENOENT 回退臂：空目录 → { models: [], sourceCount: 0, updatedAt: null }', async () => {
    const res = await modelsListGET();
    expect(await res.json()).toEqual({ models: [], sourceCount: 0, updatedAt: null });
  });

  it('licenses.validate GET 全量：四态 mapStatus（authorized/pending/expired/invalid）+ updatedAt', async () => {
    fsSync.mkdirSync(path.join(tmpDir, 'docs', 'licenses'), { recursive: true });
    fsSync.writeFileSync(
      path.join(tmpDir, 'docs', 'licenses', 'licenses.json'),
      JSON.stringify({
        updatedAt: '2026-12-01',
        licenses: [
          { modelId: 'claude-4', licenseNumber: 'L-001', expiryType: 'yearly', status: 'authorized', issuer: 'Anthropic', issuedAt: '2026-01-01', company: 'YYC³' },
          { modelId: 'gpt-x', licenseNumber: 'L-002', expiryType: 'monthly', status: 'pending', issuer: 'OpenAI', issuedAt: '2026-02-01', company: 'YYC³' },
          { modelId: 'old-1', licenseNumber: 'L-003', expiryType: 'once', status: 'expired', issuer: 'X', issuedAt: '2025-01-01', company: 'YYC³' },
          { modelId: 'odd-1', licenseNumber: 'L-004', expiryType: 'once', status: 'weird-status', issuer: 'Y', issuedAt: '2025-06-01', company: 'YYC³' },
        ],
      }),
    );
    const res = await licensesGET(new Request('http://localhost/api/licenses/validate'));
    const body = await res.json();
    expect(body.updatedAt).toBe('2026-12-01');
    expect(body.licenses.map((l: { status: string }) => l.status))
      .toEqual(['authorized', 'pending', 'expired', 'invalid']);
    expect(body.licenses[0].statusLabel).toBe('✅ 已授权');
    expect(body.licenses[1].statusLabel).toBe('⏳ 待申请');
    expect(body.licenses[2].statusLabel).toBe('❌ 已过期');
    expect(body.licenses[3].statusLabel).toBe('⚠️ 无效');
  });

  it('licenses.validate GET modelId 命中（含 normalize trim）+ 未记录双臂', async () => {
    fsSync.mkdirSync(path.join(tmpDir, 'docs', 'licenses'), { recursive: true });
    fsSync.writeFileSync(
      path.join(tmpDir, 'docs', 'licenses', 'licenses.json'),
      JSON.stringify({ licenses: [{ modelId: 'claude-4', licenseNumber: 'L-001', status: 'authorized' }] }),
    );
    const hit = await licensesGET(new Request('http://localhost/api/licenses/validate?modelId=claude-4'));
    const hitBody = await hit.json();
    expect(hitBody.found).toBe(true);
    expect(hitBody.status).toBe('authorized');

    const trimHit = await licensesGET(new Request('http://localhost/api/licenses/validate?modelId=%20claude-4%20'));
    expect((await trimHit.json()).found).toBe(true);

    const miss = await licensesGET(new Request('http://localhost/api/licenses/validate?modelId=nope'));
    expect(await miss.json()).toEqual({ found: false, status: 'unknown', statusLabel: '未记录' });
  });

  it('licenses.validate GET 文件缺失 → 500 LICENSE_READ_ERROR', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await licensesGET(new Request('http://localhost/api/licenses/validate'));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: 'LICENSE_READ_ERROR' });
    expect(errSpy).toHaveBeenCalled();
  });
});

/* ════════ cache 双件 ════════ */
describe('api 矿 W23 · cache.stats + cache.manage', () => {
  it('stats GET happy：metrics/stats/summary 聚合 + hitRate 计算臂（请求数>0）', async () => {
    ctrl.getCacheMetrics.mockReturnValue({
      a: { hits: 7, misses: 3, sets: 5, errors: 1 },
      b: { hits: 1, misses: 1, sets: 2, errors: 0 },
    });
    ctrl.getCacheStats.mockReturnValue({ entries: 42 });
    const res = await cacheStatsGET();
    const body = await res.json();
    expect(body.summary.totalHits).toBe(8);
    expect(body.summary.totalMisses).toBe(4);
    expect(body.summary.totalSets).toBe(7);
    expect(body.summary.totalErrors).toBe(1);
    expect(body.summary.hitRate).toBeCloseTo((8 / 12) * 100);
    expect(body.stats).toEqual({ entries: 42 });
  });

  it('stats GET 零请求 hitRate=0 短路臂 + catch 臂 → 500', async () => {
    ctrl.getCacheMetrics.mockReturnValue({});
    const res = await cacheStatsGET();
    expect((await res.json()).summary.hitRate).toBe(0);

    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    ctrl.getCacheMetrics.mockImplementation(() => {
      throw new Error('metrics boom');
    });
    const res2 = await cacheStatsGET();
    expect(res2.status).toBe(500);
    expect(await res2.json()).toEqual({ error: '获取缓存统计失败' });
  });

  it.each([
    ['clear 有 service', { action: 'clear', service: 'news' }, 200, 'news 缓存已清空'],
    ['clear 缺 service', { action: 'clear' }, 400, '服务名称不能为空'],
    ['warmup 有 service+params', { action: 'warmup', service: 'models', params: { q: 1 } }, 200, 'models 缓存预热完成'],
    ['warmup 缺 params', { action: 'warmup', service: 'models' }, 400, '服务名称和参数不能为空'],
    ['未知 action', { action: 'flush' }, 400, '不支持的操作'],
  ])('manage POST %s', async (_n, body, status, msg) => {
    const res = await cacheManagePOST(jsonReq('http://localhost/api/cache/manage', body));
    const json = await res.json();
    expect(res.status).toBe(status);
    expect(json.message ?? json.error).toBe(msg);
    if (status === 200) {
      if (body.action === 'clear') expect(ctrl.clearServiceCache).toHaveBeenCalledWith(body.service);
      else expect(ctrl.warmupCache).toHaveBeenCalledWith(body.service, body.params);
    }
  });

  it('manage POST 非法 JSON → catch 500', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await cacheManagePOST(jsonReq('http://localhost/api/cache/manage', '{bad json'));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: '缓存管理操作失败' });
    expect(errSpy).toHaveBeenCalled();
  });
});

/* ════════ qrcode（裸断链 qrcode 同塌缩锚厂供面） ════════ */
describe('api 矿 W23 · qrcode', () => {
  const baseBody = { content: 'https://yyc3.top' };

  it('限流臂：applyRateLimit success=false → 429 + Retry-After 头', async () => {
    ctrl.applyRateLimit.mockResolvedValue({ success: false, retryAfter: 42 });
    const res = await qrcodePOST(jsonReq('http://localhost/api/qrcode', baseBody) as never);
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ error: '请求过于频繁，请稍后再试', code: 'RATE_LIMITED' });
    expect(res.headers.get('Retry-After')).toBe('42');
    ctrl.applyRateLimit.mockResolvedValue({ success: true });
  });

  it('缺 content → 400 MISSING_CONTENT', async () => {
    ctrl.applyRateLimit.mockResolvedValue({ success: true });
    const res = await qrcodePOST(jsonReq('http://localhost/api/qrcode', {}));
    expect(res.status).toBe(400);
    expect((await res.json()).code).toBe('MISSING_CONTENT');
  });

  it.each([
    ['非法 format', { content: 'x', format: 'gif' }, 'INVALID_FORMAT'],
    ['非法纠错级别', { content: 'x', errorCorrectionLevel: 'Z' }, 'INVALID_ERROR_CORRECTION'],
  ])('%s → 400', async (_n, body, code) => {
    ctrl.applyRateLimit.mockResolvedValue({ success: true });
    const res = await qrcodePOST(jsonReq('http://localhost/api/qrcode', body));
    expect(res.status).toBe(400);
    expect((await res.json()).code).toBe(code);
  });

  it('svg 臂：QRCode.toString 真桩链 → data/format/content/time戳', async () => {
    ctrl.applyRateLimit.mockResolvedValue({ success: true });
    ctrl.qrToString.mockResolvedValue('<svg>qr</svg>');
    const res = await qrcodePOST(jsonReq('http://localhost/api/qrcode', baseBody));
    const body = await res.json();
    expect(body).toMatchObject({ data: '<svg>qr</svg>', format: 'svg', content: 'https://yyc3.top' });
    expect(typeof body.timestamp).toBe('string');
    expect(ctrl.qrToString).toHaveBeenCalledWith('https://yyc3.top', expect.objectContaining({ errorCorrectionLevel: 'M', width: 300 }));
    expect(ctrl.qrToDataURL).not.toHaveBeenCalled();
  });

  it('data-url 臂：type 映射 image/png → toDataURL', async () => {
    ctrl.applyRateLimit.mockResolvedValue({ success: true });
    ctrl.qrToDataURL.mockResolvedValue('data:image/png;base64,xxx');
    const res = await qrcodePOST(jsonReq('http://localhost/api/qrcode', { content: 'x', format: 'data-url' }));
    expect((await res.json()).data).toBe('data:image/png;base64,xxx');
    expect(ctrl.qrToDataURL).toHaveBeenCalledWith('x', expect.objectContaining({ type: 'image/png' }));
  });

  it('生成抛错 → catch 500 GENERATION_ERROR', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    ctrl.applyRateLimit.mockResolvedValue({ success: true });
    ctrl.qrToString.mockRejectedValue(new Error('qr boom'));
    const res = await qrcodePOST(jsonReq('http://localhost/api/qrcode', baseBody));
    expect(res.status).toBe(500);
    expect((await res.json()).code).toBe('GENERATION_ERROR');
    expect(errSpy).toHaveBeenCalled();
  });
});

/* ════════ news（rateLimiter 受控 + fetch 三态 + 缓存双臂） ════════ */
describe('api 矿 W23 · news', () => {
  it('限流臂：rateLimiter 返回 Response → 直通', async () => {
    ctrl.rateLimiter.mockResolvedValue(new Response(JSON.stringify({ error: 'limited' }), { status: 429 }));
    const res = await newsPOST(jsonReq('http://localhost/api/news', { category: 'tech' }) as never);
    expect(res.status).toBe(429);
    expect(ctrl.getFromCache).not.toHaveBeenCalled();
  });

  it('缓存命中臂：getFromCache 真值直返（不走 fetch）+ hit 日志', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    ctrl.rateLimiter.mockResolvedValue(null);
    ctrl.getFromCache.mockResolvedValue({ data: '# cached news' });
    const res = await newsPOST(jsonReq('http://localhost/api/news', { category: 'tech' }) as never);
    expect(await res.json()).toEqual({ data: '# cached news' });
    expect(logSpy).toHaveBeenCalledWith('News cache hit for category: tech');
  });

  it('缺 NEWS_API_KEY 臂：缓存 miss → 500 API密钥未配置', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    ctrl.rateLimiter.mockResolvedValue(null);
    ctrl.getFromCache.mockResolvedValue(null);
    vi.stubEnv('NEWS_API_KEY', '');
    const res = await newsPOST(jsonReq('http://localhost/api/news', { category: 'tech' }) as never);
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: 'API密钥未配置' });
    expect(logSpy).toHaveBeenCalledWith('News cache miss for category: tech');
  });

  it('fetch not-ok / status!=ok 双 500 臂', async () => {
    ctrl.rateLimiter.mockResolvedValue(null);
    ctrl.getFromCache.mockResolvedValue(null);
    vi.stubEnv('NEWS_API_KEY', 'k23');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));
    const res1 = await newsPOST(jsonReq('http://localhost/api/news', { category: 'tech' }) as never);
    expect(await res1.json()).toEqual({ error: '新闻服务暂时不可用' });

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ status: 'error', message: 'bad key' }) }));
    const res2 = await newsPOST(jsonReq('http://localhost/api/news', { category: 'tech' }) as never);
    expect(await res2.json()).toEqual({ error: 'bad key' });
  });

  it('成功臂：articles markdown 组装 + setToCache 回写 + 未知 category 直名臂', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    ctrl.rateLimiter.mockResolvedValue(null);
    ctrl.getFromCache.mockResolvedValue(null);
    vi.stubEnv('NEWS_API_KEY', 'k23');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        status: 'ok',
        articles: [
          { title: 'T1', publishedAt: '2026-12-13T00:00:00Z', source: { name: 'S1' }, description: 'D1', url: 'https://a/1' },
          { title: 'T2', publishedAt: '2026-12-12T00:00:00Z', source: null, description: '', url: '' },
        ],
      }),
    }));
    const res = await newsPOST(jsonReq('http://localhost/api/news', { category: 'unknownCat' }) as never);
    const body = await res.json();
    expect(body.data).toContain('# 📰 unknownCat 新闻资讯');
    expect(body.data).toContain('## 1. T1');
    expect(body.data).toContain('**来源**：S1');
    expect(body.data).toContain('## 2. T2');
    expect(body.data).toContain('**来源**：未知来源');
    expect(body.data).toContain('## 📊 新闻统计');
    expect(ctrl.setToCache).toHaveBeenCalledWith('news', { category: 'unknownCat' }, { data: body.data });
    expect(logSpy).toHaveBeenCalledWith('News cache miss for category: unknownCat');
  });

  it('fetch throw → catch 500 新闻获取服务异常', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    ctrl.rateLimiter.mockResolvedValue(null);
    ctrl.getFromCache.mockResolvedValue(null);
    vi.stubEnv('NEWS_API_KEY', 'k23');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('net down')));
    const res = await newsPOST(jsonReq('http://localhost/api/news', { category: 'tech' }) as never);
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: '新闻获取服务异常' });
    expect(errSpy).toHaveBeenCalled();
  });
});

/* ════════ emotions（db 门双 method × 三臂） ════════ */
describe('api 矿 W23 · emotions', () => {
  it('GET 未配置 db → 503 + hint', async () => {
    ctrl.hasDbConfig.mockReturnValue(false);
    const res = await emotionsGET();
    const body = await res.json();
    expect(res.status).toBe(503);
    expect(body.hint).toContain('DB_HOST');
  });

  it('GET happy：getRecentEmotions(current_user,10) 透传', async () => {
    ctrl.hasDbConfig.mockReturnValue(true);
    ctrl.getRecentEmotions.mockResolvedValue([{ id: 'e1' }]);
    const res = await emotionsGET();
    expect(await res.json()).toEqual([{ id: 'e1' }]);
    expect(ctrl.getRecentEmotions).toHaveBeenCalledWith('current_user', 10);
  });

  it('GET throw → 500 查询失败', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    ctrl.hasDbConfig.mockReturnValue(true);
    ctrl.getRecentEmotions.mockRejectedValue(new Error('db down'));
    const res = await emotionsGET();
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: '查询失败' });
    expect(errSpy).toHaveBeenCalled();
  });

  it('POST 未配置 db → 503；happy → 201 saved；throw → 500 保存失败', async () => {
    ctrl.hasDbConfig.mockReturnValue(false);
    const res503 = await emotionsPOST(jsonReq('http://localhost/api/emotions', { valence: 1 }));
    expect(res503.status).toBe(503);

    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    ctrl.hasDbConfig.mockReturnValue(true);
    const saved = { id: 'e9' };
    ctrl.saveEmotionData.mockResolvedValue(saved);
    const res201 = await emotionsPOST(jsonReq('http://localhost/api/emotions', { valence: 0.8 }));
    expect(res201.status).toBe(201);
    expect(await res201.json()).toEqual(saved);

    ctrl.saveEmotionData.mockRejectedValue(new Error('insert boom'));
    const res500 = await emotionsPOST(jsonReq('http://localhost/api/emotions', { valence: 0.8 }));
    expect(res500.status).toBe(500);
    expect(await res500.json()).toEqual({ error: '保存失败' });
    expect(errSpy).toHaveBeenCalled();
  });
});

/* ════════ supabase 族（admin/setup 裸断链 + admin/users + functions 实存件） ════════ */
describe('api 矿 W23 · admin.setup（@supabase/supabase-js 裸断链锚厂）', () => {
  it('缺 ADMIN_SETUP_EMAIL/PASSWORD → 400（空串 falsy 同臂；createClient 在 env 门之前已调——执行序实证）', async () => {
    vi.stubEnv('ADMIN_SETUP_EMAIL', '');
    vi.stubEnv('ADMIN_SETUP_PASSWORD', '');
    const res = await adminSetupPOST(jsonReq('http://localhost/api/admin/setup', {}));
    expect(res.status).toBe(400);
    expect((await res.json()).message).toContain('ADMIN_SETUP_EMAIL');
    /* 源码 createClient(env!, env!) 先于 env 门——env 未设时以 undefined 入参调用 */
    expect(ctrl.supabaseJsCreate).toHaveBeenCalledWith(undefined, undefined);
  });

  it('env 齐 + createUser 成功 → 200 success/user', async () => {
    vi.stubEnv('ADMIN_SETUP_EMAIL', 'admin@yyc3.top');
    vi.stubEnv('ADMIN_SETUP_PASSWORD', 'p@ss');
    const createUser = vi.fn().mockResolvedValue({ data: { user: NEW_USER }, error: null });
    ctrl.supabaseJsCreate.mockReturnValue({ auth: { admin: { createUser } } });
    const res = await adminSetupPOST(jsonReq('http://localhost/api/admin/setup', {}));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body).toMatchObject({ success: true, message: '管理员账户创建成功', user: NEW_USER });
    expect(createUser).toHaveBeenCalledWith(expect.objectContaining({ email: 'admin@yyc3.top', email_confirm: true, user_metadata: { role: 'admin', name: '管理员' } }));
  });

  it('createUser error → throw → catch 500 + error.message 透传', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubEnv('ADMIN_SETUP_EMAIL', 'admin@yyc3.top');
    vi.stubEnv('ADMIN_SETUP_PASSWORD', 'p@ss');
    const createUser = vi.fn().mockResolvedValue({ data: null, error: new Error('dup email') });
    ctrl.supabaseJsCreate.mockReturnValue({ auth: { admin: { createUser } } });
    const res = await adminSetupPOST(jsonReq('http://localhost/api/admin/setup', {}));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ success: false, error: 'dup email' });
    expect(errSpy).toHaveBeenCalled();
  });
});

describe('api 矿 W23 · admin.users + admin.users/[id]（server-client 实存件受控）', () => {
  const req403 = { status: 403, error: '权限不足' };

  it('users POST 非管理员 403', async () => {
    sbClient.getUser.mockResolvedValue({ data: { user: PLAIN_USER } });
    const res = await usersPOST(jsonReq('http://localhost/api/admin/users', { email: 'a@b.c' }));
    expect(res.status).toBe(req403.status);
    expect(await res.json()).toEqual({ error: req403.error });
  });

  it('users POST 管理员创建成功（send_email 臂 console）+ error→500 双臂', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    sbClient.getUser.mockResolvedValue({ data: { user: ADMIN_USER } });
    sbClient.adminCreateUser.mockResolvedValue({ data: { user: NEW_USER }, error: null });
    const res = await usersPOST(jsonReq('http://localhost/api/admin/users', { email: 'a@b.c', password: 'p', send_email: true }));
    const body = await res.json();
    expect(body).toMatchObject({ success: true, user: NEW_USER });
    expect(logSpy).toHaveBeenCalledWith('发送邀请邮件到 a@b.c');
    expect(sbClient.adminCreateUser).toHaveBeenCalledWith(expect.objectContaining({ email_confirm: false }));

    sbClient.adminCreateUser.mockResolvedValue({ data: null, error: new Error('exists') });
    const res500 = await usersPOST(jsonReq('http://localhost/api/admin/users', { email: 'a@b.c' }));
    expect(res500.status).toBe(500);
    expect(await res500.json()).toEqual({ error: 'exists' });
    expect(errSpy).toHaveBeenCalled();
  });

  it('users GET 非管理员 403 / 管理员 listUsers 成功 / error 500 三臂', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    sbClient.getUser.mockResolvedValue({ data: { user: PLAIN_USER } });
    expect((await usersGET()).status).toBe(403);

    sbClient.getUser.mockResolvedValue({ data: { user: ADMIN_USER } });
    sbClient.adminListUsers.mockResolvedValue({ data: { users: [ADMIN_USER, NEW_USER] }, error: null });
    const res = await usersGET();
    expect(await res.json()).toEqual({ success: true, users: [ADMIN_USER, NEW_USER] });

    sbClient.adminListUsers.mockResolvedValue({ data: null, error: new Error('list boom') });
    const res500 = await usersGET();
    expect(res500.status).toBe(500);
    expect(await res500.json()).toEqual({ error: 'list boom' });
    expect(errSpy).toHaveBeenCalled();
  });

  it('users/[id] GET+PUT：403 门 / 成功 / error 三臂×2', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const ctx = { params: { id: 'u-7' } };
    sbClient.getUser.mockResolvedValue({ data: { user: PLAIN_USER } });
    expect((await userGET(new Request('http://localhost/x'), ctx as never)).status).toBe(403);
    expect((await userPUT(jsonReq('http://localhost/x', { banned: true }), ctx as never)).status).toBe(403);

    sbClient.getUser.mockResolvedValue({ data: { user: ADMIN_USER } });
    sbClient.adminGetUserById.mockResolvedValue({ data: { user: NEW_USER }, error: null });
    const g = await userGET(new Request('http://localhost/x'), ctx as never);
    expect(await g.json()).toEqual({ success: true, user: NEW_USER });
    expect(sbClient.adminGetUserById).toHaveBeenCalledWith('u-7');

    sbClient.adminUpdateUserById.mockResolvedValue({ data: { user: { ...NEW_USER, banned: true } }, error: null });
    const p = await userPUT(jsonReq('http://localhost/x', { user_metadata: { role: 'user' }, banned: true }), ctx as never);
    expect((await p.json()).user.banned).toBe(true);
    expect(sbClient.adminUpdateUserById).toHaveBeenCalledWith('u-7', { user_metadata: { role: 'user' }, banned: true });

    sbClient.adminGetUserById.mockResolvedValue({ data: null, error: new Error('get boom') });
    sbClient.adminUpdateUserById.mockResolvedValue({ data: null, error: new Error('put boom') });
    expect((await userGET(new Request('http://localhost/x'), ctx as never)).status).toBe(500);
    const put500 = await userPUT(jsonReq('http://localhost/x', {}), ctx as never);
    expect(put500.status).toBe(500);
    expect(await put500.json()).toEqual({ error: 'put boom' });
    expect(errSpy).toHaveBeenCalled();
  });
});

describe('api 矿 W23 · functions 三兄弟（body.userId 面）', () => {
  it('admin-create-user：非管理员 403 / 管理员成功 / error 500 三臂', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    sbClient.getUser.mockResolvedValue({ data: { user: PLAIN_USER } });
    expect((await fnCreatePOST(jsonReq('http://localhost/api/functions/admin-create-user', { userId: 'u-7' }))).status).toBe(403);

    sbClient.getUser.mockResolvedValue({ data: { user: ADMIN_USER } });
    sbClient.adminCreateUser.mockResolvedValue({ data: { user: NEW_USER }, error: null });
    const ok = await fnCreatePOST(jsonReq('http://localhost/api/functions/admin-create-user', { email: 'n@x.y', password: 'p', user_metadata: { role: 'user' }, email_confirm: true, send_email: true }));
    expect((await ok.json()).success).toBe(true);

    sbClient.adminCreateUser.mockResolvedValue({ data: null, error: new Error('fn boom') });
    expect((await fnCreatePOST(jsonReq('http://localhost/api/functions/admin-create-user', {}))).status).toBe(500);
    expect(errSpy).toHaveBeenCalled();
  });

  it('admin-get-user：非管理员 403 / 成功 / error 500 三臂', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    sbClient.getUser.mockResolvedValue({ data: { user: PLAIN_USER } });
    expect((await fnGetPOST(jsonReq('http://localhost/api/functions/admin-get-user', { userId: 'u-7' }))).status).toBe(403);

    sbClient.getUser.mockResolvedValue({ data: { user: ADMIN_USER } });
    sbClient.adminGetUserById.mockResolvedValue({ data: { user: NEW_USER }, error: null });
    const ok = await fnGetPOST(jsonReq('http://localhost/api/functions/admin-get-user', { userId: 'u-7' }));
    expect((await ok.json()).user).toEqual(NEW_USER);

    sbClient.adminGetUserById.mockResolvedValue({ data: null, error: new Error('g boom') });
    expect((await fnGetPOST(jsonReq('http://localhost/api/functions/admin-get-user', { userId: 'u-7' }))).status).toBe(500);
    expect(errSpy).toHaveBeenCalled();
  });

  it('admin-update-user：非管理员 403 / 成功 / error 500 三臂', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    sbClient.getUser.mockResolvedValue({ data: { user: PLAIN_USER } });
    expect((await fnUpdatePOST(jsonReq('http://localhost/api/functions/admin-update-user', { userId: 'u-7' }))).status).toBe(403);

    sbClient.getUser.mockResolvedValue({ data: { user: ADMIN_USER } });
    sbClient.adminUpdateUserById.mockResolvedValue({ data: { user: { ...NEW_USER, banned: true } }, error: null });
    const ok = await fnUpdatePOST(jsonReq('http://localhost/api/functions/admin-update-user', { userId: 'u-7', banned: true }));
    expect((await ok.json()).success).toBe(true);

    sbClient.adminUpdateUserById.mockResolvedValue({ data: null, error: new Error('u boom') });
    expect((await fnUpdatePOST(jsonReq('http://localhost/api/functions/admin-update-user', { userId: 'u-7' }))).status).toBe(500);
    expect(errSpy).toHaveBeenCalled();
  });
});

/* ════════ code-generation + deepstack（AI 服务受控面） ════════ */
describe('api 矿 W23 · code-generation', () => {
  it('缺 prompt → 400；缺 modelId → 400', async () => {
    expect((await codegenPOST(jsonReq('http://localhost/api/code-generation', { modelId: 'm' }))).status).toBe(400);
    const res = await codegenPOST(jsonReq('http://localhost/api/code-generation', { prompt: 'p' }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('未指定模型ID');
  });

  it('options 增强链：language+framework/includeComments/optimizeFor 全拼入 prompt', async () => {
    ctrl.ollamaGenerateText.mockResolvedValue({ success: true, text: 'plain', tokens: { completion: 10 }, timing: { evalTime: 2e9 } });
    await codegenPOST(jsonReq('http://localhost/api/code-generation', {
      prompt: '写排序',
      modelId: 'qwen',
      options: { language: 'TypeScript', framework: 'React', includeComments: true, optimizeFor: 'performance', temperature: 0.3, maxTokens: 512 },
    }));
    const arg = ctrl.ollamaGenerateText.mock.calls[0][1] as string;
    expect(arg).toContain('使用 TypeScript 和 React 框架');
    expect(arg).toContain('请提供详细的中文注释');
    expect(arg).toContain('请特别注重代码的');
    expect(ctrl.ollamaGenerateText).toHaveBeenCalledWith('qwen', arg, { temperature: 0.3, maxTokens: 512 });
  });

  it('成功臂：``` 代码块提取合并（多块 \n\n 连接）+ metrics 链', async () => {
    ctrl.ollamaGenerateText.mockResolvedValue({
      success: true,
      text: '前文```ts\nconst a=1\n``````ts\nconst b=2\n```后文',
      tokens: { completion: 20 },
      timing: { evalTime: 4e9 },
    });
    const res = await codegenPOST(jsonReq('http://localhost/api/code-generation', { prompt: 'p', modelId: 'm' }));
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.code).toBe('const a=1\n\nconst b=2');
    expect(body.originalResponse).toContain('前文');
    expect(body.metrics.latency).toBeGreaterThanOrEqual(0);
    expect(body.metrics.tokensPerSecond).toBeCloseTo(20 / 4e9 * 1e9);
  });

  it('无代码围栏 → 原文直返 + tokens 缺省 metrics 臂', async () => {
    ctrl.ollamaGenerateText.mockResolvedValue({ success: true, text: 'raw code' });
    const res = await codegenPOST(jsonReq('http://localhost/api/code-generation', { prompt: 'p', modelId: 'm' }));
    const body = await res.json();
    expect(body.code).toBe('raw code');
    expect(body.metrics.tokensGenerated).toBe(0);
    expect(body.metrics.tokensPerSecond).toBe(0);
  });

  it('success:false → 500 result.error 透传；generateText throw → catch 500', async () => {
    ctrl.ollamaGenerateText.mockResolvedValue({ success: false, error: 'model offline' });
    const res = await codegenPOST(jsonReq('http://localhost/api/code-generation', { prompt: 'p', modelId: 'm' }));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ success: false, error: 'model offline' });

    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    ctrl.ollamaGenerateText.mockRejectedValue(new Error('timeout'));
    const res2 = await codegenPOST(jsonReq('http://localhost/api/code-generation', { prompt: 'p', modelId: 'm' }));
    expect(res2.status).toBe(500);
    expect(await res2.json()).toEqual({ success: false, error: 'timeout' });
    expect(errSpy).toHaveBeenCalled();
  });
});

describe('api 矿 W23 · deepstack.generate（type 分派五臂 + context 双门）', () => {
  it('缺 prompt → 400', async () => {
    const res = await deepstackPOST(jsonReq('http://localhost/api/deepstack/generate', {}));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('提示词不能为空');
  });

  it('type=generate：includeExamples true 固定参', async () => {
    ctrl.dsGenerateCode.mockResolvedValue({ code: 'g' });
    const res = await deepstackPOST(jsonReq('http://localhost/api/deepstack/generate', { prompt: 'p', language: 'Go', framework: 'gin', context: 'ctx' }));
    expect(await res.json()).toEqual({ code: 'g' });
    expect(ctrl.dsGenerateCode).toHaveBeenCalledWith('p', { language: 'Go', framework: 'gin', context: 'ctx', includeExamples: true });
  });

  it.each([
    ['optimize'],
    ['explain'],
    ['fix'],
  ])('type=%s：无 context 400 门 + 有 context 直调', async (type) => {
    ctrl.dsOptimizeCode.mockResolvedValue({ code: 'o' });
    ctrl.dsExplainCode.mockResolvedValue({ explanation: 'e' });
    ctrl.dsFixCode.mockResolvedValue({ code: 'f' });

    const gate = await deepstackPOST(jsonReq('http://localhost/api/deepstack/generate', { prompt: 'p', type }));
    expect(gate.status).toBe(400);

    const ok = await deepstackPOST(jsonReq('http://localhost/api/deepstack/generate', { prompt: 'fixit', type, context: 'const x=1' }));
    expect(ok.status).toBe(200);
    if (type === 'optimize') expect(ctrl.dsOptimizeCode).toHaveBeenCalledWith('const x=1', 'JavaScript', 'readability');
    if (type === 'explain') expect(ctrl.dsExplainCode).toHaveBeenCalledWith('const x=1', 'JavaScript');
    if (type === 'fix') expect(ctrl.dsFixCode).toHaveBeenCalledWith('const x=1', 'JavaScript', 'fixit');
  });

  it('未知 type → default 臂 generateCode（无 includeExamples 形）', async () => {
    ctrl.dsGenerateCode.mockResolvedValue({ code: 'd' });
    const res = await deepstackPOST(jsonReq('http://localhost/api/deepstack/generate', { prompt: 'p', type: 'refactor', language: 'Rust' }));
    expect(await res.json()).toEqual({ code: 'd' });
    expect(ctrl.dsGenerateCode).toHaveBeenLastCalledWith('p', { language: 'Rust', framework: undefined });
  });
});

/* ════════ chat/stream（fake timers 流式三字符分类 + api-keys） ════════ */
describe('api 矿 W23 · chat/stream', () => {
  it('GET 信息面', async () => {
    const res = await streamGET();
    expect((await res.json()).message).toBe('Stream Chat API正常运行');
  });

  it('空 messages → 400', async () => {
    const res = await streamPOST(jsonReq('http://localhost/api/chat/stream', { messages: [] }) as never);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('消息数组不能为空');
  });

  it('greeting 分型：fake timers 驱动逐字符流 → 首三字符「你好！」', async () => {
    vi.useFakeTimers();
    const res = await streamPOST(jsonReq('http://localhost/api/chat/stream', {
      messages: [{ role: 'user', content: '你好' }],
      stream: true,
      model: 'gpt-test',
    }) as never);
    expect(res.headers.get('Content-Type')).toContain('text/plain');
    const reader = res.body!.getReader() as ReadableStreamDefaultReader<Uint8Array>;
    const dec = new TextDecoder();
    /* 首字符同步 yield（首个 read 无需推钟） */
    const chars: string[] = [];
    const readChunk = async () => {
      const pending = reader.read();
      await vi.advanceTimersByTimeAsync(120);
      const r = await pending;
      const lines = dec.decode(r.value).split('\n').filter((l) => l.startsWith('data: ') && !l.includes('[DONE]'));
      for (const line of lines) {
        const chunk = JSON.parse(line.slice(6));
        if (chunk.choices?.[0]?.delta?.content) chars.push(chunk.choices[0].delta.content);
      }
    };
    await readChunk();
    await readChunk();
    await readChunk();
    expect(chars.join('')).toBe('你好！');
    expect(chars.length).toBe(3);
    /* cancel + 大步推进榨干 generator（enqueue 后 close 抛 → catch 单次 error） */
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    await Promise.race([reader.cancel(), vi.advanceTimersByTimeAsync(1000)]);
    await vi.advanceTimersByTimeAsync(600000);
    expect(chars.length).toBe(3);
    void errSpy;
  });

  it('default 分型：无 greeting/编程/学习 标记问句 → 第三字符「您」', async () => {
    vi.useFakeTimers();
    const res = await streamPOST(jsonReq('http://localhost/api/chat/stream', {
      messages: [{ role: 'user', content: '今天几号' }],
      stream: true,
    }) as never);
    const reader = res.body!.getReader() as ReadableStreamDefaultReader<Uint8Array>;
    const dec = new TextDecoder();
    const chars: string[] = [];
    const readChunk = async () => {
      const pending = reader.read();
      await vi.advanceTimersByTimeAsync(120);
      const r = await pending;
      const lines = dec.decode(r.value).split('\n').filter((l) => l.startsWith('data: ') && !l.includes('[DONE]'));
      for (const line of lines) {
        const chunk = JSON.parse(line.slice(6));
        if (chunk.choices?.[0]?.delta?.content) chars.push(chunk.choices[0].delta.content);
      }
    };
    await readChunk();
    await readChunk();
    await readChunk();
    expect(chars.join('')).toBe('关于您');
    await Promise.race([reader.cancel(), vi.advanceTimersByTimeAsync(1000)]);
    await vi.advanceTimersByTimeAsync(600000);
  });

  /* 分型函数三分支登记：greeting（你好）/ programming（代码/python 等）/
   * learning（学习/如何）——programming 与 learning 前两字符同为「关于」，
   * 第三字符「编」/「学」可分型；本套以 greeting+default 双型锁 read 链，
   * programming/learning 分支同构（同一 switch 源）不重复造流式用例 */
});

/* ════════ app/api/api-keys（withApiVersion passthrough 后直测五方法重定向面） ════════ */
describe('api 矿 W23 · app/api/api-keys（兼容重定向壳五方法）', () => {
  const mkReq = (url: string) => ({ url, nextUrl: new URL(url) }) as never;
  const DEPRECATION = 'Direct API access without version is deprecated. Please use /api/v1/api-keys instead.';

  it('GET：params.id → /api/v1/api-keys/{id} + search 附加 + 301 + 弃用头', async () => {
    const res = await apiKeysGET(mkReq('http://localhost/api/api-keys/k1?sort=asc'), { params: { id: 'k1' } } as never);
    expect(res.status).toBe(301);
    expect(res.headers.get('Location')).toBe('http://localhost/api/v1/api-keys/k1?sort=asc');
    expect(res.headers.get('X-API-Deprecation-Warning')).toBe(DEPRECATION);
  });

  it('POST：固定重定向 /api/v1/api-keys', async () => {
    const res = await apiKeysPOST(mkReq('http://localhost/api/api-keys'));
    expect(res.status).toBe(301);
    expect(res.headers.get('Location')).toBe('http://localhost/api/v1/api-keys');
  });

  it('PUT：id + activate/deactivate 路径分型 + 裸 id 三臂', async () => {
    const act = await apiKeysPUT(mkReq('http://localhost/api/api-keys/k1/activate'), { params: { id: 'k1' } } as never);
    expect(act.headers.get('Location')).toBe('http://localhost/api/v1/api-keys/k1/activate');
    const deact = await apiKeysPUT(mkReq('http://localhost/api/api-keys/k1/deactivate'), { params: { id: 'k1' } } as never);
    expect(deact.headers.get('Location')).toBe('http://localhost/api/v1/api-keys/k1/deactivate');
    const plain = await apiKeysPUT(mkReq('http://localhost/api/api-keys/k1'), { params: { id: 'k1' } } as never);
    expect(plain.headers.get('Location')).toBe('http://localhost/api/v1/api-keys/k1');
    const noId = await apiKeysPUT(mkReq('http://localhost/api/api-keys'), {} as never);
    expect(noId.headers.get('Location')).toBe('http://localhost/api/v1/api-keys');
  });

  it('DELETE：id 有无双臂', async () => {
    const withId = await apiKeysDELETE(mkReq('http://localhost/api/api-keys/k9'), { params: { id: 'k9' } } as never);
    expect(withId.headers.get('Location')).toBe('http://localhost/api/v1/api-keys/k9');
    const noId = await apiKeysDELETE(mkReq('http://localhost/api/api-keys'), {} as never);
    expect(noId.headers.get('Location')).toBe('http://localhost/api/v1/api-keys');
  });

  it('OPTIONS：CORS 预检面（空 json + 三 Allow 头）', async () => {
    const res = await apiKeysOPTIONS(mkReq('http://localhost/api/api-keys'));
    expect(await res.json()).toEqual({});
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(res.headers.get('Access-Control-Allow-Methods')).toBe('GET, POST, PUT, DELETE, OPTIONS');
    expect(res.headers.get('Access-Control-Allow-Headers')).toBe('Content-Type, X-API-Key, X-API-Version');
  });
});
