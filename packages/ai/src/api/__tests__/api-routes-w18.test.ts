// ============================================================
// YYC³ · @yyc3/ai 批次③ W18 · api 矿续采十三件
// （W17 输入清单：code-optimization 69S / auth 63S / execute-task 62S /
//   weather 61S / verify-provider 61S / geocode 57S / translate 54S /
//   stock·ipinfo·currency 各 45S / app/api/v1/api-keys 71S /
//   app/api/tools 56S / models/sync fs 链 28S——route handler 直测滚动）
// 手法（复用+登记）：
//  · Route handler 直测（W16/W17）：new Request 直灌 GET/POST/PUT/DELETE/
//    OPTIONS；需 nextUrl/auth 附加面时 Object.assign 拼 NextRequest 形
//  · 断链 lib 缺件 id 直接 vi.mock 键控（W15 手法）+ union mock 唯一性
//    （单注册锚键一厂供齐）：rate-limiter 单厂双供 rateLimiter+
//    applyRateLimit 两导出面；cache-manager/cache-decorator 分注册
//  · 实存中间件收口：apiAuthMiddleware/apiVersionMiddleware mock 成
//    passthrough（(opts)=>(handler)=>handler——认证/版本门让路，路由
//    内部 401/400 逻辑由 request.auth 附加面直接驱动）
//  · 模块顶 const env 读数：demo 臂静态导入（env 未设），enabled 臂
//    vi.resetModules + vi.stubEnv + 动态重导入（新模块实例重读 env）
//  · fetch 受控桩：vi.stubGlobal('fetch') 按 URL 谓词路由多端点
//  · fs promises 受控桩（importOriginal 保真展开——models/sync 写盘链）
//  · next/headers cookies 受控 store（auth 刷新/改密/登出链）
//  · Math.random spy 定点（stock demo 投资建议分支确定性）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

/* ─── 断链 lib 受控面 ───
 * union mock 唯一性（W15/#146/#147 约束）：packages/ai 内一切断链 `@/`
 * specifier（auth/rate-limiter/cache-manager/cache-decorator/error-handler/
 * api-monitor/service-degradation/middleware/error-handler/model-engine 三面）
 * 全塌缩唯一 STUB_ID——单注册锚键一厂供齐全部导出面，二注册即相互顶替
 * （「No X export defined on Y mock」即此根因）。实存模块（apiKeyService/
 * apiAuthMiddleware/apiVersionMiddleware/next/headers/fs）各自独立 id 可分注册。 */
const authControl = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  verifyEmail: vi.fn(),
  login: vi.fn(),
  register: vi.fn(),
  loginWithWechat: vi.fn(),
  refreshAccessToken: vi.fn(),
  resetPassword: vi.fn(),
  verifyToken: vi.fn(),
  changePassword: vi.fn(),
  logout: vi.fn(),
  updateUser: vi.fn(),
}));

const cookieControl = vi.hoisted(() => {
  const store: Record<string, string> = {};
  return {
    store,
    cookies: () => ({
      get: (name: string) => (store[name] !== undefined ? { value: store[name] } : undefined),
    }),
    reset: () => {
      for (const k of Object.keys(store)) delete store[k];
    },
  };
});

const rateControl = vi.hoisted(() => ({
  rateLimiter: vi.fn(), // weather/ipinfo/currency：Response|null
  applyRateLimit: vi.fn(), // geocode/translate/stock：{success, retryAfter}
}));

const cacheControl = vi.hoisted(() => ({
  getFromCache: vi.fn(),
  setToCache: vi.fn(),
}));

const weatherMiddlewareControl = vi.hoisted(() => ({
  recordAPICall: vi.fn(),
  getServiceHealth: vi.fn(),
}));

const syncControl = vi.hoisted(() => ({
  dedupe: vi.fn(),
  makeId: vi.fn(),
  fetchModelsFromGitHubMarkdown: vi.fn(),
  fetchModelsFromCSDNPage: vi.fn(),
  mkdir: vi.fn(),
  writeFile: vi.fn(),
}));

/* 唯一锚键单厂供齐（锚 '@/lib/auth'——余断链 specifier 同 STUB_ID 共享此厂） */
vi.mock('@/lib/auth', () => ({
  AuthManager: authControl,
  // rate-limiter 面
  rateLimiter: rateControl.rateLimiter,
  applyRateLimit: rateControl.applyRateLimit,
  // cache-manager 面
  getFromCache: cacheControl.getFromCache,
  setToCache: cacheControl.setToCache,
  // cache-decorator 面（passthrough：直驱真函数体）
  cacheWithTTL: (fn: unknown) => fn,
  // error-handler 面
  ErrorType: {
    VALIDATION_ERROR: 'VALIDATION_ERROR',
    RATE_LIMIT_ERROR: 'RATE_LIMIT_ERROR',
    EXTERNAL_API_ERROR: 'EXTERNAL_API_ERROR',
    NOT_FOUND_ERROR: 'NOT_FOUND_ERROR',
  },
  createAPIError: (type: string, code: string, message: string, details?: unknown) => ({
    __apiError: true,
    type,
    code,
    message,
    details,
  }),
  // api-monitor 面
  recordAPICall: weatherMiddlewareControl.recordAPICall,
  // service-degradation 面
  ServiceHealth: { OK: 'OK', DEGRADED: 'DEGRADED', DOWN: 'DOWN' },
  serviceDegradation: { getServiceHealth: weatherMiddlewareControl.getServiceHealth },
  // middleware/error-handler 面（catch 兜底转 500 Response——真件语义受控平替）
  withErrorHandling: async (request: unknown, fn: (r: unknown) => Promise<Response>) => {
    try {
      return await fn(request);
    } catch (e) {
      const err = e as { type?: string; code?: string; message?: string; details?: unknown };
      return new Response(
        JSON.stringify({ handled: true, type: err?.type, code: err?.code, message: err?.message, details: err?.details }),
        { status: 500, headers: { 'Content-Type': 'application/json' } },
      );
    }
  },
  // model-engine 三面（schema/sources/github/sources/csdn）
  dedupe: syncControl.dedupe,
  makeId: syncControl.makeId,
  fetchModelsFromGitHubMarkdown: syncControl.fetchModelsFromGitHubMarkdown,
  fetchModelsFromCSDNPage: syncControl.fetchModelsFromCSDNPage,
}));

vi.mock('@/lib/apiKeyService', () => ({
  apiKeyService: {
    getApiKeysByOwner: vi.fn(),
    createApiKey: vi.fn(),
    revokeApiKey: vi.fn(),
    activateApiKey: vi.fn(),
    deactivateApiKey: vi.fn(),
  },
}));

/* 实存中间件收口 passthrough（认证/版本门让路——路由内 401/400 自驱） */
vi.mock('@/lib/apiAuthMiddleware', () => ({
  withApiAuth: () => (handler: unknown) => handler,
}));
vi.mock('@/lib/apiVersionMiddleware', () => ({
  withApiVersion: () => (handler: unknown) => handler,
}));

vi.mock('fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('fs')>();
  return { ...actual, promises: { ...actual.promises, mkdir: syncControl.mkdir, writeFile: syncControl.writeFile } };
});

vi.mock('next/headers', () => ({ cookies: cookieControl.cookies }));

/* ─── 静态导入（demo 臂——env 未设时模块顶 const enabled=false）─── */
import { POST as codeOptPOST } from '../../api/code-optimization/route';
import { GET as authGET, POST as authPOST, PUT as authPUT } from '../../api/auth/route';
import { POST as executeTaskPOST } from '../../api/ai/execute-task/route';
import { POST as verifyProviderPOST } from '../../api/ai/verify-provider/route';
import { POST as weatherPOST } from '../../api/weather/route';
import { POST as geocodePOST } from '../../api/geocode/route';
import { POST as translatePOST } from '../../api/translate/route';
import { POST as stockPOST } from '../../api/stock/route';
import { POST as ipinfoPOST } from '../../api/ipinfo/route';
import { POST as currencyPOST } from '../../api/currency/route';
import { GET as apiKeysGET, POST as apiKeysPOST, DELETE as apiKeysDELETE, PUT as apiKeysPUT, OPTIONS as apiKeysOPTIONS } from '../../app/api/v1/api-keys/route';
import { GET as toolsGET, POST as toolsPOST, OPTIONS as toolsOPTIONS } from '../../app/api/tools/route';
import { POST as modelsSyncPOST } from '../../api/models/sync/route';

const JSON_REQ = (url: string, body: unknown, init?: RequestInit) =>
  new Request(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
    ...init,
  });

/** NextRequest 形拼装（nextUrl + auth 附加面——v1 api-keys 路由需） */
const NX_REQ = (url: string, init?: RequestInit, auth?: unknown) => {
  const req = new Request(url, init) as Request & { nextUrl?: URL; auth?: unknown };
  req.nextUrl = new URL(url);
  if (auth !== undefined) req.auth = auth;
  return req as never;
};

const AUTHED = { authenticated: true, ownerId: 'owner-w18' };

const fetchRoute = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  cookieControl.reset();
  // 断链 lib 默认链
  rateControl.rateLimiter.mockResolvedValue(null);
  rateControl.applyRateLimit.mockResolvedValue({ success: true, retryAfter: 60 });
  cacheControl.getFromCache.mockResolvedValue(null);
  cacheControl.setToCache.mockResolvedValue(undefined);
  weatherMiddlewareControl.recordAPICall.mockReturnValue(undefined);
  weatherMiddlewareControl.getServiceHealth.mockReturnValue('OK');
  syncControl.dedupe.mockImplementation((items: unknown[]) => items);
  syncControl.makeId.mockImplementation((p: string, n: string) => `${p}/${n}`);
  syncControl.mkdir.mockResolvedValue(undefined);
  syncControl.writeFile.mockResolvedValue(undefined);
  // auth 默认链
  authControl.getCurrentUser.mockResolvedValue({ id: 'u1', email: 'a@b.c' });
  authControl.verifyEmail.mockResolvedValue({ success: true });
  authControl.login.mockResolvedValue({ success: false });
  authControl.register.mockResolvedValue({ success: true, userId: 'u-new' });
  authControl.loginWithWechat.mockResolvedValue({ success: false });
  authControl.refreshAccessToken.mockResolvedValue(null);
  authControl.verifyToken.mockReturnValue(null);
  authControl.changePassword.mockResolvedValue({ success: true });
  authControl.logout.mockResolvedValue(undefined);
  authControl.updateUser.mockResolvedValue({ success: true });
  vi.stubGlobal('fetch', fetchRoute);
  fetchRoute.mockReset();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

/* ============================================================
 * code-optimization/route.ts（自足纯逻辑——零 mock 全规则臂）
 * ============================================================ */
describe('api/code-optimization W18 全规则臂', () => {
  it('缺参 400 + 非法类型 400 + 非法 JSON 500', async () => {
    let res = await codeOptPOST(JSON_REQ('http://x/api/code-optimization', {}) as never);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain('参数是必需的');

    res = await codeOptPOST(JSON_REQ('http://x/api/code-optimization', { code: 'x', language: 'typescript', optimizationType: 'speed' }) as never);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('无效的优化类型');

    res = await codeOptPOST(new Request('http://x/api/code-optimization', { method: 'POST', body: 'break', headers: { 'Content-Type': 'application/json' } }) as never);
    expect(res.status).toBe(500);
    expect((await res.json()).error).toBe('代码优化失败');
  });

  it('性能臂：循环缓存长度 + 字符串模板替换 + 深层属性访问建议', async () => {
    const code = [
      'for (let i = 0; i < array.length; i++) {',
      "  const joined = str + '!'; str += 'tail';", // 同行含 'str + ' 与 '+=' 双门
      '  const deep = a.b.c.d;',
      '}',
    ].join('\n');
    const res = await codeOptPOST(JSON_REQ('http://x/api/code-optimization', {
      code, language: 'javascript', optimizationType: 'performance',
    }) as never);
    const j = await res.json();
    expect(j.success).toBe(true);
    const reasons = j.data.suggestions.map((s: { reason: string }) => s.reason);
    expect(reasons.some((r: string) => r.includes('缓存数组长度'))).toBe(true);
    expect(reasons.some((r: string) => r.includes('模板字符串'))).toBe(true);
    expect(reasons.some((r: string) => r.includes('深层对象属性'))).toBe(true);
    // 循环替换真实落优化代码
    expect(j.data.optimizedCode).toContain('for (let i = 0, len = array.length; i < len; i++)');
    expect(j.data.summary.performanceGains).toContain('性能优化');
  });

  it('可读性臂：单字母变量 + 复杂三元 + 魔法数字常量化', async () => {
    const code = [
      'const x = 1;', // 单字母（非 for 行）
      'const flag = a ? b : c ? d : e;', // 复杂三元（?/: 计数 > 2）
      'const timeout = 30000;', // 魔法数字 \d{2,}
    ].join('\n');
    const res = await codeOptPOST(JSON_REQ('http://x/api/code-optimization', {
      code, language: 'typescript', optimizationType: 'readability',
    }) as never);
    const j = await res.json();
    const reasons = j.data.suggestions.map((s: { reason: string }) => s.reason);
    expect(reasons.some((r: string) => r.includes('单字母变量名'))).toBe(true);
    expect(reasons.some((r: string) => r.includes('三元表达式'))).toBe(true);
    expect(reasons.some((r: string) => r.includes('魔法数字'))).toBe(true);
    expect(j.data.summary.readabilityScore).toBeLessThan(85);
  });

  it('安全臂：eval/innerHTML 替换/硬编码密钥 三高危 + 优化代码落 textContent', async () => {
    const code = [
    "eval('evil');",
    'el.innerHTML = html;',
    "const secret_key = 'sk-123456';", // 小写 'key' 命中（apiKey 大写 K 不匹配）
    ].join('\n');
    const res = await codeOptPOST(JSON_REQ('http://x/api/code-optimization', {
      code, language: 'javascript', optimizationType: 'security',
    }) as never);
    const j = await res.json();
    const reasons = j.data.suggestions.map((s: { reason: string }) => s.reason);
    expect(reasons.some((r: string) => r.includes('eval()'))).toBe(true);
    expect(reasons.some((r: string) => r.includes('XSS'))).toBe(true);
    expect(reasons.some((r: string) => r.includes('硬编码'))).toBe(true);
    expect(j.data.summary.securityImprovements).toBe(3);
    expect(j.data.optimizedCode).toContain('textContent');
  });

  it('通用臂：连续空行删除 + tab 缩进统一 + 非 js/ts 语言门 + all 型聚合', async () => {
    const code = 'function f() {\n\n\n\treturn 1;\n  }\n';
    const res = await codeOptPOST(JSON_REQ('http://x/api/code-optimization', {
      code, language: 'python', optimizationType: 'all',
    }) as never);
    const j = await res.json();
    expect(j.success).toBe(true);
    // python 语言门：js/ts 专属规则不触发；通用臂空行删除触发（\n\n\n 中段空行）
    const reasons = j.data.suggestions.map((s: { reason: string }) => s.reason);
    expect(reasons.some((r: string) => r.includes('多余的空行'))).toBe(true);
    // 无性能建议 → 无性能改进档
    expect(j.data.summary.performanceGains).toBe('无性能改进');
  });

  it('tab 缩进统一臂（js 语境混排 tab+空格）+ preserveComments 缺省 true 不炸', async () => {
    const code = 'function f() {\n\tconst valueOne = 1;\n  const valueTwo = 2;\n}\n';
    const res = await codeOptPOST(JSON_REQ('http://x/api/code-optimization', {
      code, language: 'javascript', optimizationType: 'readability',
    }) as never);
    const j = await res.json();
    expect(j.data.optimizedCode).toContain('  const valueOne = 1;');
    expect(j.data.summary.totalChanges).toBeGreaterThan(0);
  });
});

/* ============================================================
 * auth/route.ts（GET 两 action + POST 七 action + PUT）
 * ============================================================ */
describe('api/auth W18 全臂', () => {
  it('GET：current_user + verify_email(缺 token 400/命中) + 未知 action 400 + 500 通道', async () => {
    let res = await authGET(new Request('http://x/api/auth?action=current_user') as never);
    const j = await res.json();
    expect(j.success).toBe(true);
    expect(j.data.email).toBe('a@b.c');

    res = await authGET(new Request('http://x/api/auth?action=verify_email') as never);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('验证令牌缺失');

    res = await authGET(new Request('http://x/api/auth?action=verify_email&token=t-1') as never);
    expect((await res.json()).success).toBe(true);

    res = await authGET(new Request('http://x/api/auth?action=zzz') as never);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('不支持的操作');

    authControl.getCurrentUser.mockRejectedValueOnce(new Error('db 炸'));
    res = await authGET(new Request('http://x/api/auth?action=current_user') as never);
    expect(res.status).toBe(500);
    expect((await res.json()).error).toBe('服务器错误');
  });

  it('POST login：成功链双 cookie 设置 + 失败透传 + register/wechat_login/未知 action', async () => {
    authControl.login.mockResolvedValueOnce({ success: true, accessToken: 'at-1', refreshToken: 'rt-1' });
    let res = await authPOST(JSON_REQ('http://x/api/auth', { action: 'login', email: 'a@b.c', password: 'p', rememberMe: true }) as never);
    let j = await res.json();
    expect(j.success).toBe(true);
    expect(authControl.login).toHaveBeenCalledWith({ email: 'a@b.c', password: 'p', rememberMe: true });
    const cookies = res.headers.getSetCookie?.() ?? [];
    expect(cookies.join(';')).toContain('auth-token=at-1');
    expect(cookies.join(';')).toContain('refresh-token=rt-1');

    res = await authPOST(JSON_REQ('http://x/api/auth', { action: 'login', email: 'x', password: 'y' }) as never);
    expect((await res.json()).success).toBe(false);

    res = await authPOST(JSON_REQ('http://x/api/auth', {
      action: 'register', email: 'n@b.c', username: 'n', password: 'p', confirmPassword: 'p', acceptTerms: true, inviteCode: 'IV',
    }) as never);
    j = await res.json();
    expect(j.success).toBe(true);
    expect(authControl.register).toHaveBeenCalledWith(expect.objectContaining({ email: 'n@b.c', inviteCode: 'IV' }));

    authControl.loginWithWechat.mockResolvedValue({ success: true, accessToken: 'wx-at' });
    res = await authPOST(JSON_REQ('http://x/api/auth', { action: 'wechat_login', code: 'wx', state: 's' }) as never);
    const wxCookies = res.headers.getSetCookie?.() ?? [];
    expect(wxCookies.join(';')).toContain('auth-token=wx-at');

    res = await authPOST(JSON_REQ('http://x/api/auth', { action: 'nope' }) as never);
    expect(res.status).toBe(400);

    // 非 ErrorInfo 异常 → 500（非法 JSON body）
    res = await authPOST(new Request('http://x/api/auth', { method: 'POST', body: 'break', headers: { 'Content-Type': 'application/json' } }) as never);
    expect(res.status).toBe(500);
    expect((await res.json()).error).toBe('服务器错误');
  });

  it('POST refresh_token：缺 cookie 401 + 命中链 cookie 重设 + 无效 401', async () => {
    let res = await authPOST(JSON_REQ('http://x/api/auth', { action: 'refresh_token' }) as never);
    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe('刷新令牌缺失');

    cookieControl.store['refresh-token'] = 'rt-old';
    authControl.refreshAccessToken.mockResolvedValueOnce({ accessToken: 'at-new', refreshToken: 'rt-new' });
    res = await authPOST(JSON_REQ('http://x/api/auth', { action: 'refresh_token' }) as never);
    const j = await res.json();
    expect(j.success).toBe(true);
    expect(j.data.accessToken).toBe('at-new');
    expect(authControl.refreshAccessToken).toHaveBeenCalledWith('rt-old');
    expect((res.headers.getSetCookie?.() ?? []).join(';')).toContain('auth-token=at-new');

    res = await authPOST(JSON_REQ('http://x/api/auth', { action: 'refresh_token' }) as never);
    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe('刷新令牌无效');
  });

  it('POST change_password：缺 cookie 401 + token 无效 401 + 命中链；reset_password 透传', async () => {
    let res = await authPOST(JSON_REQ('http://x/api/auth', { action: 'change_password', oldPassword: 'a', newPassword: 'b' }) as never);
    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe('未登录');

    cookieControl.store['auth-token'] = 'bad';
    res = await authPOST(JSON_REQ('http://x/api/auth', { action: 'change_password', oldPassword: 'a', newPassword: 'b' }) as never);
    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe('令牌无效');

    cookieControl.store['auth-token'] = 'good';
    authControl.verifyToken.mockReturnValueOnce({ userId: 'u1' });
    res = await authPOST(JSON_REQ('http://x/api/auth', { action: 'change_password', oldPassword: 'a', newPassword: 'b' }) as never);
    const j = await res.json();
    expect(j.success).toBe(true);
    expect(authControl.changePassword).toHaveBeenCalledWith('u1', 'a', 'b');

    authControl.resetPassword.mockResolvedValueOnce({ success: true, message: '邮件已发送' });
    res = await authPOST(JSON_REQ('http://x/api/auth', { action: 'reset_password', email: 'a@b.c' }) as never);
    expect((await res.json()).message).toBe('邮件已发送');
  });

  it('POST logout：cookie 双删 + success；PUT：401/令牌无效/update_profile/未知 action', async () => {
    let res = await authPOST(JSON_REQ('http://x/api/auth', { action: 'logout' }) as never);
    expect((await res.json()).success).toBe(true);
    expect(authControl.logout).toHaveBeenCalled();

    res = await authPUT(JSON_REQ('http://x/api/auth', { action: 'update_profile', nickname: 'w18' }) as never);
    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe('未登录');

    cookieControl.store['auth-token'] = 'bad';
    res = await authPUT(JSON_REQ('http://x/api/auth', { action: 'update_profile' }) as never);
    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe('令牌无效');

    cookieControl.store['auth-token'] = 'good';
    authControl.verifyToken.mockReturnValue({ userId: 'u1' });
    res = await authPUT(JSON_REQ('http://x/api/auth', { action: 'update_profile', nickname: 'w18' }) as never);
    const j = await res.json();
    expect(j.success).toBe(true);
    expect(authControl.updateUser).toHaveBeenCalledWith('u1', { nickname: 'w18' });

    res = await authPUT(JSON_REQ('http://x/api/auth', { action: 'zzz' }) as never);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('不支持的操作');

    // PUT 500 通道（非法 JSON）
    res = await authPUT(new Request('http://x/api/auth', { method: 'PUT', body: 'break', headers: { 'Content-Type': 'application/json' } }) as never);
    expect(res.status).toBe(500);
  });
});

/* ============================================================
 * ai/execute-task/route.ts（四任务型 + 云端回退 + SSRF 400）
 * ============================================================ */
describe('api/ai/execute-task W18 全臂', () => {
  const resp = (ok: boolean, body: unknown, status = ok ? 200 : 500) =>
    new Response(JSON.stringify(body), { status });

  it('四任务型本地 Ollama 成功链（model/confidence 分型）', async () => {
    // mockImplementation 每调新建 Response（Response 体一次性消费，共享实例二调即炸）
    fetchRoute.mockImplementation(async () => resp(true, { response: 'local-ok' }));

    let res = await executeTaskPOST(JSON_REQ('http://x/api/ai/execute-task', { type: 'code-generation', input: 'write fn' }) as never);
    let j = await res.json();
    expect(j.success).toBe(true);
    expect(j.result).toBe('local-ok');
    expect(j.model).toBe('qwen2.5-coder:latest');

    res = await executeTaskPOST(JSON_REQ('http://x/api/ai/execute-task', { type: 'text-generation', input: 'hi' }) as never);
    expect((await res.json()).model).toBe('qwen2.5:latest');

    res = await executeTaskPOST(JSON_REQ('http://x/api/ai/execute-task', { type: 'analysis', input: 'why' }) as never);
    const aj = await res.json();
    expect(aj.model).toBe('qwen2:72b');
    expect(aj.confidence).toBe(0.9);

    res = await executeTaskPOST(JSON_REQ('http://x/api/ai/execute-task', { type: 'unknown-type', input: 'x' }) as never);
    expect((await res.json()).model).toBe('qwen2:latest');
  });

  it('本地不可用 → 云端 OpenAI 回退（cost 计算 = tokens 费率）', async () => {
    vi.stubEnv('OPENAI_API_KEY', 'sk-w18');
    fetchRoute.mockImplementation(async (url: unknown) => {
      const u = String(url);
      if (u.includes('openai.com')) return resp(true, {
        choices: [{ message: { content: 'cloud-ok' } }],
        usage: { prompt_tokens: 1000, completion_tokens: 500 },
      });
      return resp(false, {});
    });
    const res = await executeTaskPOST(JSON_REQ('http://x/api/ai/execute-task', { type: 'code-generation', input: 'x' }) as never);
    const j = await res.json();
    expect(j.success).toBe(true);
    expect(j.result).toBe('cloud-ok');
    expect(j.model).toBe('gpt-3.5-turbo');
    // 1000/1000*0.0015 + 500/1000*0.002 = 0.0025
    expect(j.cost).toBeCloseTo(0.0025, 6);
  });

  it('全服务不可用臂（无 OPENAI key / 云端 !ok / usage 缺省 cost=0）', async () => {
    fetchRoute.mockImplementation(async () => resp(false, {}));
    let res = await executeTaskPOST(JSON_REQ('http://x/api/ai/execute-task', { type: 'text-generation', input: 'x' }) as never);
    let j = await res.json();
    expect(j.success).toBe(false);
    expect(j.error).toBe('所有AI服务都不可用');

    vi.stubEnv('OPENAI_API_KEY', 'sk-w18');
    res = await executeTaskPOST(JSON_REQ('http://x/api/ai/execute-task', { type: 'analysis', input: 'x' }) as never);
    expect((await res.json()).error).toBe('所有AI服务都不可用');

    // 云端 fetch reject → catch 落「所有AI服务都不可用」
    fetchRoute.mockImplementation(async (url: unknown) => {
      if (String(url).includes('openai.com')) throw new Error('net down');
      return resp(false, {});
    });
    res = await executeTaskPOST(JSON_REQ('http://x/api/ai/execute-task', { type: 'analysis', input: 'x' }) as never);
    expect((await res.json()).error).toBe('所有AI服务都不可用');
  });

  it('本地 fetch reject → 分型失败文案 200 通道；非法 JSON → 500', async () => {
    fetchRoute.mockRejectedValue(new Error('conn refused'));
    let res = await executeTaskPOST(JSON_REQ('http://x/api/ai/execute-task', { type: 'code-generation', input: 'x' }) as never);
    let j = await res.json();
    expect(res.status).toBe(200);
    expect(j.success).toBe(false);
    expect(j.error).toBe('代码生成失败');

    res = await executeTaskPOST(JSON_REQ('http://x/api/ai/execute-task', { type: 'text-generation', input: 'x' }) as never);
    expect((await res.json()).error).toBe('文本生成失败');

    res = await executeTaskPOST(JSON_REQ('http://x/api/ai/execute-task', { type: 'analysis', input: 'x' }) as never);
    expect((await res.json()).error).toBe('分析任务失败');

    res = await executeTaskPOST(JSON_REQ('http://x/api/ai/execute-task', { type: 'zzz', input: 'x' }) as never);
    expect((await res.json()).error).toBe('任务执行失败');

    res = await executeTaskPOST(new Request('http://x/api/ai/execute-task', { method: 'POST', body: 'break', headers: { 'Content-Type': 'application/json' } }) as never);
    expect(res.status).toBe(500);
    expect((await res.json()).success).toBe(false);
  });

  it('SSRF 臂：NEXT_PUBLIC_OLLAMA_URL 指向私网 → SafeUrlValidationError → 400', async () => {
    vi.stubEnv('NEXT_PUBLIC_OLLAMA_URL', 'http://10.0.0.5:11434');
    const res = await executeTaskPOST(JSON_REQ('http://x/api/ai/execute-task', { type: 'code-generation', input: 'x' }) as never);
    expect(res.status).toBe(400);
    const j = await res.json();
    expect(j.success).toBe(false);
    expect(j.error).toContain('不安全的模型服务地址');
    expect(j.duration).toBe(0);
    expect(j.cost).toBe(0);
  });
});

/* ============================================================
 * ai/verify-provider/route.ts（四提供商 + 未知 + 500）
 * ============================================================ */
describe('api/ai/verify-provider W18 全臂', () => {
  const resp = (ok: boolean, status = ok ? 200 : 401) =>
    new Response('{}', { status });

  it('openai：无 key 文案 / key+ok 有效 / key+!ok 无效 / fetch reject 文案', async () => {
    let res = await verifyProviderPOST(JSON_REQ('http://x/api/ai/verify-provider', { providerId: 'openai' }) as never);
    let j = await res.json();
    expect(j.success).toBe(false);
    expect(j.error).toBe('未配置OpenAI API密钥');

    vi.stubEnv('OPENAI_API_KEY', 'sk-w18');
    fetchRoute.mockResolvedValueOnce(resp(true));
    res = await verifyProviderPOST(JSON_REQ('http://x/api/ai/verify-provider', { providerId: 'openai' }) as never);
    j = await res.json();
    expect(j.success).toBe(true);
    expect(j.error).toBeNull();

    fetchRoute.mockResolvedValueOnce(resp(false, 403));
    res = await verifyProviderPOST(JSON_REQ('http://x/api/ai/verify-provider', { providerId: 'openai' }) as never);
    j = await res.json();
    expect(j.success).toBe(false);
    expect(j.error).toBe('OpenAI API密钥无效');

    fetchRoute.mockRejectedValueOnce(new Error('timeout'));
    res = await verifyProviderPOST(JSON_REQ('http://x/api/ai/verify-provider', { providerId: 'openai' }) as never);
    expect((await res.json()).error).toBe('无法连接到OpenAI服务');
  });

  it('anthropic：401 无效 / 200 有效（status!==401 判定）/ fetch reject 文案', async () => {
    vi.stubEnv('ANTHROPIC_API_KEY', 'ak-w18');
    fetchRoute.mockResolvedValueOnce(new Response('{}', { status: 401 }));
    let res = await verifyProviderPOST(JSON_REQ('http://x/api/ai/verify-provider', { providerId: 'anthropic' }) as never);
    let j = await res.json();
    expect(j.success).toBe(false);
    expect(j.error).toBe('Anthropic API密钥无效');

    fetchRoute.mockResolvedValueOnce(new Response('{}', { status: 200 }));
    res = await verifyProviderPOST(JSON_REQ('http://x/api/ai/verify-provider', { providerId: 'anthropic' }) as never);
    expect((await res.json()).success).toBe(true);

    fetchRoute.mockRejectedValueOnce(new Error('net'));
    res = await verifyProviderPOST(JSON_REQ('http://x/api/ai/verify-provider', { providerId: 'anthropic' }) as never);
    expect((await res.json()).error).toBe('无法连接到Anthropic服务');
  });

  it('google：无 key / key+ok / fetch reject；local：ollama ok/!ok/reject', async () => {
    let res = await verifyProviderPOST(JSON_REQ('http://x/api/ai/verify-provider', { providerId: 'google' }) as never);
    expect((await res.json()).error).toBe('未配置Google API密钥');

    vi.stubEnv('GOOGLE_API_KEY', 'gk-w18');
    fetchRoute.mockResolvedValueOnce(resp(true));
    res = await verifyProviderPOST(JSON_REQ('http://x/api/ai/verify-provider', { providerId: 'google' }) as never);
    let j = await res.json();
    expect(j.success).toBe(true);
    expect(fetchRoute).toHaveBeenCalledWith(expect.stringContaining('generativelanguage.googleapis.com'));

    fetchRoute.mockRejectedValueOnce(new Error('x'));
    res = await verifyProviderPOST(JSON_REQ('http://x/api/ai/verify-provider', { providerId: 'google' }) as never);
    expect((await res.json()).error).toBe('无法连接到Google AI服务');

    fetchRoute.mockResolvedValueOnce(resp(true));
    res = await verifyProviderPOST(JSON_REQ('http://x/api/ai/verify-provider', { providerId: 'local' }) as never);
    j = await res.json();
    expect(j.success).toBe(true);
    expect(fetchRoute).toHaveBeenCalledWith(expect.stringContaining('/api/tags'));

    fetchRoute.mockResolvedValueOnce(resp(false, 503));
    res = await verifyProviderPOST(JSON_REQ('http://x/api/ai/verify-provider', { providerId: 'local' }) as never);
    expect((await res.json()).error).toBe('Ollama服务不可用');

    fetchRoute.mockRejectedValueOnce(new Error('x'));
    res = await verifyProviderPOST(JSON_REQ('http://x/api/ai/verify-provider', { providerId: 'local' }) as never);
    expect((await res.json()).error).toBe('无法连接到Ollama服务');
  });

  it('未知提供商 + 非 ErrorInfo 异常 500 通道', async () => {
    let res = await verifyProviderPOST(JSON_REQ('http://x/api/ai/verify-provider', { providerId: 'ghost' }) as never);
    const j = await res.json();
    expect(j.success).toBe(false);
    expect(j.error).toBe('未知的提供商');

    res = await verifyProviderPOST(new Request('http://x/api/ai/verify-provider', { method: 'POST', body: 'break', headers: { 'Content-Type': 'application/json' } }) as never);
    expect(res.status).toBe(500);
    expect((await res.json()).error).toBe('验证过程中发生错误');
  });
});

/* ============================================================
 * weather/route.ts（限流/缓存/降级/正常四态 + fetch 三错误臂）
 * ============================================================ */
describe('api/weather W18 全臂', () => {
  it('缺 city → MISSING_CITY 受控 500 通道 + recordAPICall 落账', async () => {
    const res = await weatherPOST(JSON_REQ('http://x/api/weather', {}) as never);
    expect(res.status).toBe(500);
    const j = await res.json();
    expect(j.handled).toBe(true);
    expect(j.type).toBe('VALIDATION_ERROR');
    expect(j.code).toBe('MISSING_CITY');
    expect(j.details.suggestion).toContain('城市名称');
    expect(weatherMiddlewareControl.recordAPICall).toHaveBeenCalledWith(
      'weather', '/api/weather', 'POST', 200, expect.any(Number),
      expect.objectContaining({ cacheHit: false }),
    );
  });

  it('限流臂：rateLimiter 命中 → RATE_LIMITED + Retry-After 解析', async () => {
    rateControl.rateLimiter.mockResolvedValueOnce(
      new Response('{}', { status: 429, headers: { 'Retry-After': '42' } }),
    );
    const res = await weatherPOST(JSON_REQ('http://x/api/weather', { city: '北京' }) as never);
    const j = await res.json();
    expect(j.handled).toBe(true);
    expect(j.type).toBe('RATE_LIMIT_ERROR');
    expect(j.details.retryAfter).toBe(42);
  });

  it('缓存命中臂：getFromCache 命中直接回 + cacheHit 落账', async () => {
    cacheControl.getFromCache.mockResolvedValueOnce({ data: 'cached-weather' });
    const res = await weatherPOST(JSON_REQ('http://x/api/weather', { city: ' 北京 ' }) as never);
    const j = await res.json();
    expect(j.data).toBe('cached-weather');
    expect(cacheControl.getFromCache).toHaveBeenCalledWith('weather', { city: '北京' });
    expect(weatherMiddlewareControl.recordAPICall).toHaveBeenCalledWith(
      'weather', '/api/weather', 'POST', 200, expect.any(Number),
      expect.objectContaining({ cacheHit: true }),
    );
  });

  it('降级臂：getServiceHealth=DEGRADED → 降级文案（不外呼）', async () => {
    weatherMiddlewareControl.getServiceHealth.mockReturnValueOnce('DEGRADED');
    const res = await weatherPOST(JSON_REQ('http://x/api/weather', { city: '上海' }) as never);
    const j = await res.json();
    expect(j.degraded).toBe(true);
    expect(j.data).toContain('降级模式');
    expect(j.data).toContain('上海');
    expect(fetchRoute).not.toHaveBeenCalled();
  });

  it('正常臂：env key + fetch ok → 格式化文案 + setToCache 落账', async () => {
    vi.stubEnv('OPENWEATHER_API_KEY', 'ow-w18');
    fetchRoute.mockResolvedValueOnce(new Response(JSON.stringify({
      main: { temp: 25, feels_like: 26, humidity: 40, pressure: 1013 },
      wind: { speed: 3.2 },
      weather: [{ description: '晴' }],
      visibility: 10000,
      clouds: { all: 10 },
      sys: { sunrise: 1765590000, sunset: 1765620000 },
    }), { status: 200 }));
    const res = await weatherPOST(JSON_REQ('http://x/api/weather', { city: '北京' }) as never);
    const j = await res.json();
    expect(j.degraded).toBeUndefined();
    expect(j.data).toContain('北京天气预报');
    expect(j.data).toContain('25°C');
    expect(j.data).toContain('适合户外活动');
    expect(cacheControl.setToCache).toHaveBeenCalledWith('weather', { city: '北京' }, { data: expect.stringContaining('北京') });
    expect(fetchRoute).toHaveBeenCalledWith(expect.stringContaining('api.openweathermap.org'), expect.objectContaining({ next: { revalidate: 3600 } }));
  });

  it('fetch 错误三臂：404 CITY_NOT_FOUND / 5xx EXTERNAL / reject 包裹', async () => {
    vi.stubEnv('OPENWEATHER_API_KEY', 'ow-w18');
    fetchRoute.mockResolvedValueOnce(new Response('{}', { status: 404 }));
    let res = await weatherPOST(JSON_REQ('http://x/api/weather', { city: ' Atlantis ' }) as never);
    let j = await res.json();
    expect(j.code).toBe('CITY_NOT_FOUND');
    expect(j.message).toContain('未找到城市');

    fetchRoute.mockResolvedValueOnce(new Response('{}', { status: 503 }));
    res = await weatherPOST(JSON_REQ('http://x/api/weather', { city: '北京' }) as never);
    j = await res.json();
    expect(j.type).toBe('EXTERNAL_API_ERROR');
    expect(j.details.detail).toContain('503');

    fetchRoute.mockRejectedValueOnce(new Error('dns fail'));
    res = await weatherPOST(JSON_REQ('http://x/api/weather', { city: '北京' }) as never);
    j = await res.json();
    expect(j.type).toBe('EXTERNAL_API_ERROR');
    expect(j.details.detail).toBe('dns fail');

    // env key 缺失 → fetchWeather 内 fetch 前即 throw 普通 Error → 包裹臂
    vi.unstubAllEnvs();
    res = await weatherPOST(JSON_REQ('http://x/api/weather', { city: '北京' }) as never);
    j = await res.json();
    expect(j.type).toBe('EXTERNAL_API_ERROR');
    expect(j.details.detail).toContain('API key not configured');
  });
});

/* ============================================================
 * geocode/route.ts（demo 臂静态导入 + enabled 臂动态重导入）
 * ============================================================ */
describe('api/geocode W18 全臂', () => {
  it('demo 模式：缺地址 400 + 北京模拟数据 + demo 标记', async () => {
    let res = await geocodePOST(JSON_REQ('http://x/api/geocode', {}) as never);
    expect(res.status).toBe(400);
    expect((await res.json()).code).toBe('MISSING_ADDRESS');

    res = await geocodePOST(JSON_REQ('http://x/api/geocode', { address: '北京市海淀区' }) as never);
    const j = await res.json();
    expect(j.demo).toBe(true);
    expect(j.data).toContain('地理编码结果 (演示模式)');
    expect(j.data).toContain('北京市');
    expect(j.data).toContain('模拟街道');
  });

  it('限流臂：applyRateLimit 失败 → 429 + Retry-After；非法 JSON → 500', async () => {
    rateControl.applyRateLimit.mockResolvedValueOnce({ success: false, retryAfter: 33 });
    let res = await geocodePOST(JSON_REQ('http://x/api/geocode', { address: 'x' }) as never);
    expect(res.status).toBe(429);
    expect(res.headers.get('Retry-After')).toBe('33');

    res = await geocodePOST(new Request('http://x/api/geocode', { method: 'POST', body: 'break', headers: { 'Content-Type': 'application/json' } }) as never);
    expect(res.status).toBe(500);
    expect((await res.json()).code).toBe('SERVER_ERROR');
  });

  it('enabled 模式：env key + fetch ok（status!=OK）→ API_ERROR 400 + FETCH_ERROR 臂', async () => {
    vi.resetModules();
    vi.stubEnv('GOOGLE_MAPS_API_KEY', 'gm-w18');
    const mod = await import('../../api/geocode/route');
    fetchRoute.mockResolvedValueOnce(new Response(JSON.stringify({ status: 'ZERO_RESULTS' }), { status: 200 }));
    let res = await mod.POST(JSON_REQ('http://x/api/geocode', { address: 'nowhere' }) as never);
    let j = await res.json();
    expect(res.status).toBe(400);
    expect(j.code).toBe('API_ERROR');
    expect(j.error).toContain('ZERO_RESULTS');

    fetchRoute.mockResolvedValueOnce(new Response('{}', { status: 500 }));
    res = await mod.POST(JSON_REQ('http://x/api/geocode', { address: 'x' }) as never);
    j = await res.json();
    expect(j.code).toBe('FETCH_ERROR');

    // status OK → formatGeocodeData 全组件格式化
    fetchRoute.mockResolvedValueOnce(new Response(JSON.stringify({
      status: 'OK',
      results: [{
        geometry: { location: { lat: 39.9, lng: 116.4, location_type: 'ROOFTOP' } },
        formatted_address: '中国北京市东城区',
        types: ['premise'],
        address_components: [
          { long_name: '中国', types: ['country'] },
          { long_name: '北京市', types: ['administrative_area_level_1'] },
          { long_name: '北京市', types: ['locality'] },
          { long_name: '东城区', types: ['sublocality'] },
          { long_name: '长安街', types: ['route'] },
          { long_name: '100006', types: ['postal_code'] },
        ],
      }],
    }), { status: 200 }));
    res = await mod.POST(JSON_REQ('http://x/api/geocode', { address: '北京市东城区' }) as never);
    j = await res.json();
    expect(j.demo).toBeUndefined();
    expect(j.data).toContain('39.9');
    expect(j.data).toContain('东城区');
    expect(j.data).toContain('100006');
  });
});

/* ============================================================
 * translate/route.ts（语言映射/同语直返/demo 词表/校验门）
 * ============================================================ */
describe('api/translate W18 全臂', () => {
  it('校验门：缺 text 400 + 非法目标语言 400 + 限流 429', async () => {
    let res = await translatePOST(JSON_REQ('http://x/api/translate', {}) as never);
    expect(res.status).toBe(400);
    expect((await res.json()).code).toBe('MISSING_TEXT');

    res = await translatePOST(JSON_REQ('http://x/api/translate', { text: 'x', targetLang: '克丘亚语' }) as never);
    expect(res.status).toBe(400);
    expect((await res.json()).code).toBe('INVALID_TARGET_LANGUAGE');

    rateControl.applyRateLimit.mockResolvedValueOnce({ success: false, retryAfter: 20 });
    res = await translatePOST(JSON_REQ('http://x/api/translate', { text: 'x' }) as never);
    expect(res.status).toBe(429);
  });

  it('demo 词表臂：你好→Hello / hello→你好 / 同语直返 / 未收录词兜底', async () => {
    let res = await translatePOST(JSON_REQ('http://x/api/translate', { text: '你好', sourceLang: '中文', targetLang: '英文' }) as never);
    let j = await res.json();
    expect(j.demo).toBe(true);
    expect(j.data).toContain('Hello');

    res = await translatePOST(JSON_REQ('http://x/api/translate', { text: 'hello', sourceLang: '英文', targetLang: '中文' }) as never);
    expect((await res.json()).data).toContain('你好');

    res = await translatePOST(JSON_REQ('http://x/api/translate', { text: 'same', sourceLang: '英文', targetLang: '英文' }) as never);
    j = await res.json();
    expect(j.demo).toBeUndefined(); // 同语直返走非 demo 分支
    expect(j.data).toContain('same');
    expect(j.data).toContain('英文'); // 同语分支 sourceLang 直显（非自动检测档）

    res = await translatePOST(JSON_REQ('http://x/api/translate', { text: 'quantum flux', sourceLang: '中文', targetLang: '英文' }) as never);
    expect((await res.json()).data).toContain('[English translation of');

    res = await translatePOST(JSON_REQ('http://x/api/translate', { text: '量子', sourceLang: '中文', targetLang: '日文' }) as never);
    expect((await res.json()).data).toContain('日文 translation of');
  });

  it('自动检测语言名映射 + 非法 JSON 500', async () => {
    const res = await translatePOST(JSON_REQ('http://x/api/translate', { text: 'Bonjour', sourceLang: '自动检测', targetLang: '韩文' }) as never);
    const j = await res.json();
    expect(j.data).toContain('韩文');
    expect(j.data).toContain('翻译结果 (演示模式)');

    const bad = await translatePOST(new Request('http://x/api/translate', { method: 'POST', body: 'break', headers: { 'Content-Type': 'application/json' } }) as never);
    expect(bad.status).toBe(500);
    expect((await bad.json()).code).toBe('SERVER_ERROR');
  });

  it('enabled 模式：env key + fetch 真翻译结果格式化 + detectedSourceLanguage 臂', async () => {
    vi.resetModules();
    vi.stubEnv('GOOGLE_TRANSLATE_API_KEY', 'gt-w18');
    const mod = await import('../../api/translate/route');
    fetchRoute.mockResolvedValueOnce(new Response(JSON.stringify({
      data: { translations: [{ translatedText: 'Hello', detectedSourceLanguage: 'zh-CN' }] },
    }), { status: 200 }));
    const res = await mod.POST(JSON_REQ('http://x/api/translate', { text: '你好', sourceLang: '自动检测', targetLang: '英文' }) as never);
    const j = await res.json();
    expect(j.demo).toBeUndefined();
    expect(j.data).toContain('Hello');
    expect(j.data).toContain('中文 (自动检测)');
    expect(fetchRoute).toHaveBeenCalledWith(expect.stringContaining('translation.googleapis.com'), expect.anything());
  });
});

/* ============================================================
 * stock/route.ts（demo 三建议分支 + enabled 全臂 + Math.random 定点）
 * ============================================================ */
describe('api/stock W18 全臂', () => {
  it('校验门 + demo 建议分支三态（Math.random 定点 0.99/0.7/0.0）', async () => {
    let res = await stockPOST(JSON_REQ('http://x/api/stock', {}) as never);
    expect(res.status).toBe(400);
    expect((await res.json()).code).toBe('MISSING_SYMBOL');

    rateControl.applyRateLimit.mockResolvedValueOnce({ success: false, retryAfter: 10 });
    res = await stockPOST(JSON_REQ('http://x/api/stock', { symbol: 'AAPL' }) as never);
    expect(res.status).toBe(429);

    // 0.99 → changePercent≈4.9、basePrice 545 → change≈26.7 >10 → 获利了结
    const rnd = vi.spyOn(Math, 'random').mockReturnValue(0.99);
    res = await stockPOST(JSON_REQ('http://x/api/stock', { symbol: 'aapl' }) as never);
    let j = await res.json();
    expect(j.demo).toBe(true);
    expect(j.data).toContain('获利了结');
    expect(j.data).toContain('AAPL');

    // 0.7 → changePercent 2.0 → change≈8 → 持有臂
    rnd.mockReturnValue(0.7);
    res = await stockPOST(JSON_REQ('http://x/api/stock', { symbol: 'TSLA' }) as never);
    expect((await res.json()).data).toContain('持有并关注');

    // 0.0 → changePercent -5、basePrice 50 → change -2.5 → 观望/小幅加仓臂
    rnd.mockReturnValue(0.0);
    res = await stockPOST(JSON_REQ('http://x/api/stock', { symbol: 'nvda' }) as never);
    expect((await res.json()).data).toContain('小幅加仓');
  });

  it('enabled 模式：Error Message 400 / 空 Global Quote 400 / 成功格式化 + 建议下跌臂', async () => {
    vi.resetModules();
    vi.stubEnv('ALPHA_VANTAGE_API_KEY', 'av-w18');
    const mod = await import('../../api/stock/route');

    fetchRoute.mockResolvedValueOnce(new Response(JSON.stringify({ 'Error Message': 'Invalid API call' }), { status: 200 }));
    let res = await mod.POST(JSON_REQ('http://x/api/stock', { symbol: 'BAD' }) as never);
    let j = await res.json();
    expect(res.status).toBe(400);
    expect(j.code).toBe('API_ERROR');

    fetchRoute.mockResolvedValueOnce(new Response(JSON.stringify({ 'Global Quote': {} }), { status: 200 }));
    res = await mod.POST(JSON_REQ('http://x/api/stock', { symbol: 'EMPTY' }) as never);
    expect((await res.json()).code).toBe('NO_DATA');

    fetchRoute.mockResolvedValueOnce(new Response(JSON.stringify({
      'Global Quote': {
        '01. symbol': 'XYZ', '02. open': '10.00', '03. high': '11.00', '04. low': '9.50',
        '05. price': '10.50', '06. volume': '1234567', '07. latest trading day': '2026-12-13',
        '08. previous close': '11.50', '09. change': '-10.00', '10. change percent': '-8.70%',
      },
    }), { status: 200 }));
    res = await mod.POST(JSON_REQ('http://x/api/stock', { symbol: 'xyz' }) as never);
    j = await res.json();
    expect(j.demo).toBeUndefined();
    expect(j.data).toContain('$10.50');
    expect(j.data).toContain('谨慎评估'); // change -10 → else 分支（demo 语域不可达臂在此补采）

    fetchRoute.mockResolvedValueOnce(new Response('{}', { status: 502 }));
    res = await mod.POST(JSON_REQ('http://x/api/stock', { symbol: 'X' }) as never);
    expect((await res.json()).code).toBe('FETCH_ERROR');

    const bad = await mod.POST(new Request('http://x/api/stock', { method: 'POST', body: 'break', headers: { 'Content-Type': 'application/json' } }) as never);
    expect(bad.status).toBe(500);
  });
});

/* ============================================================
 * ipinfo/route.ts（格式校验/限流直返/缓存/四状态码/解析错误/建议双臂）
 * ============================================================ */
describe('api/ipinfo W18 全臂', () => {
  it('缺 ip 400 + 格式错 400 + 限流直返 Response', async () => {
    let res = await ipinfoPOST(JSON_REQ('http://x/api/ipinfo', {}) as never);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('请输入IP地址');

    res = await ipinfoPOST(JSON_REQ('http://x/api/ipinfo', { ip: '999.bad' }) as never);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain('有效的IP地址格式');

    rateControl.rateLimiter.mockResolvedValueOnce(new Response('{"error":"rate"}', { status: 429 }));
    res = await ipinfoPOST(JSON_REQ('http://x/api/ipinfo', { ip: '1.2.3.4' }) as never);
    expect(res.status).toBe(429);
  });

  it('无 token 500 + 缓存命中直返 + 成功链（org 含 cloud + 海外双建议）', async () => {
    let res = await ipinfoPOST(JSON_REQ('http://x/api/ipinfo', { ip: '1.2.3.4' }) as never);
    expect(res.status).toBe(500);
    expect((await res.json()).error).toBe('API密钥未配置');

    cacheControl.getFromCache.mockResolvedValueOnce({ data: 'cached-ip' });
    vi.stubEnv('IPINFO_TOKEN', 'ip-w18');
    // 注：格式校验对原始 ip 施行（未 trim）——缓存命中臂用无空格 ip
    res = await ipinfoPOST(JSON_REQ('http://x/api/ipinfo', { ip: '1.2.3.4' }) as never);
    expect((await res.json()).data).toBe('cached-ip');
    expect(cacheControl.getFromCache).toHaveBeenCalledWith('ipinfo', { ip: '1.2.3.4' });

    fetchRoute.mockResolvedValueOnce(new Response(JSON.stringify({
      ip: '1.2.3.4', hostname: 'cloud-host', city: 'SF', region: 'CA', country: 'US',
      loc: '37.7/-122.4', org: 'Cloudflare Inc', timezone: 'PST', postal: '94107',
    }), { status: 200 }));
    res = await ipinfoPOST(JSON_REQ('http://x/api/ipinfo', { ip: '1.2.3.4' }) as never);
    const j = await res.json();
    expect(j.data).toContain('IP地址查询结果');
    expect(j.data).toContain('Cloudflare Inc');
    expect(j.data).toContain('云服务提供商');
    expect(j.data).toContain('海外');
    expect(j.data).toContain('Cloudflare Inc');
    expect(cacheControl.setToCache).toHaveBeenCalledWith('ipinfo', { ip: '1.2.3.4' }, expect.anything());
    expect(fetchRoute).toHaveBeenCalledWith('http://ipinfo.io/1.2.3.4/json?token=ip-w18');
  });

  it('四状态码臂 404/401/429/503 + JSON 解析错误 500 + data.error 400', async () => {
    vi.stubEnv('IPINFO_TOKEN', 'ip-w18');
    fetchRoute.mockResolvedValueOnce(new Response('{}', { status: 404 }));
    let res = await ipinfoPOST(JSON_REQ('http://x/api/ipinfo', { ip: '8.8.8.8' }) as never);
    expect(res.status).toBe(404);
    expect((await res.json()).error).toContain('8.8.8.8');

    fetchRoute.mockResolvedValueOnce(new Response('{}', { status: 401 }));
    res = await ipinfoPOST(JSON_REQ('http://x/api/ipinfo', { ip: '8.8.8.8' }) as never);
    expect((await res.json()).error).toContain('API密钥无效');

    fetchRoute.mockResolvedValueOnce(new Response('{}', { status: 429 }));
    res = await ipinfoPOST(JSON_REQ('http://x/api/ipinfo', { ip: '8.8.8.8' }) as never);
    expect((await res.json()).error).toContain('请求过于频繁');

    fetchRoute.mockResolvedValueOnce(new Response('{}', { status: 503 }));
    res = await ipinfoPOST(JSON_REQ('http://x/api/ipinfo', { ip: '8.8.8.8' }) as never);
    expect(res.status).toBe(500);
    expect((await res.json()).error).toContain('暂时不可用');

    fetchRoute.mockResolvedValueOnce(new Response('not-json', { status: 200 }));
    res = await ipinfoPOST(JSON_REQ('http://x/api/ipinfo', { ip: '8.8.8.8' }) as never);
    expect((await res.json()).error).toBe('IP数据格式错误');

    fetchRoute.mockResolvedValueOnce(new Response(JSON.stringify({ error: 'Wrong ip' }), { status: 200 }));
    res = await ipinfoPOST(JSON_REQ('http://x/api/ipinfo', { ip: '8.8.8.8' }) as never);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('Wrong ip');

    // CN + 非 cloud org → 建议仅通用两条（海外/云分支双不触发）
    fetchRoute.mockResolvedValueOnce(new Response(JSON.stringify({
      ip: '9.9.9.9', org: 'China Telecom', country: 'CN',
    }), { status: 200 }));
    res = await ipinfoPOST(JSON_REQ('http://x/api/ipinfo', { ip: '9.9.9.9' }) as never);
    const j = await res.json();
    expect(j.data).not.toContain('云服务提供商');
    expect(j.data).not.toContain('海外');

    // 非 Error 异常 → 500 catch 兜底
    fetchRoute.mockRejectedValueOnce(new Error('net'));
    res = await ipinfoPOST(JSON_REQ('http://x/api/ipinfo', { ip: '8.8.8.8' }) as never);
    expect(res.status).toBe(500);
    expect((await res.json()).error).toContain('异常');
  });
});

/* ============================================================
 * currency/route.ts（参数门/缓存换算/真汇率链/建议双臂）
 * ============================================================ */
describe('api/currency W18 全臂', () => {
  it('参数门 400 三态 + 限流 429 + 缓存命中换算', async () => {
    let res = await currencyPOST(JSON_REQ('http://x/api/currency', {}) as never);
    expect(res.status).toBe(400);

    res = await currencyPOST(JSON_REQ('http://x/api/currency', { from: 'USD', to: 'CNY', amount: -5 }) as never);
    expect(res.status).toBe(400);

    rateControl.rateLimiter.mockResolvedValueOnce(new Response('{"error":"rate"}', { status: 429 }));
    res = await currencyPOST(JSON_REQ('http://x/api/currency', { from: 'USD', to: 'CNY', amount: 100 }) as never);
    expect(res.status).toBe(429);

    cacheControl.getFromCache.mockResolvedValueOnce({ rate: 7.2, base: 'USD', date: '2026-12-12' });
    res = await currencyPOST(JSON_REQ('http://x/api/currency', { from: 'USD', to: 'CNY', amount: 100 }) as never);
    const j = await res.json();
    expect(j.data).toContain('缓存');
    expect(j.data).toContain('720.00');
    expect(j.data).toContain('7.200000');
    expect(fetchRoute).not.toHaveBeenCalled();
  });

  it('真链臂：fetch ok → 汇率换算 + setToCache + USD→CNY 建议臂', async () => {
    fetchRoute.mockResolvedValueOnce(new Response(JSON.stringify({
      rates: { CNY: 7.25 }, base: 'USD', date: '2026-12-13',
    }), { status: 200 }));
    const res = await currencyPOST(JSON_REQ('http://x/api/currency', { from: 'USD', to: 'CNY', amount: 200 }) as never);
    const j = await res.json();
    expect(j.data).toContain('1,450.00'); // toLocaleString 千分位分隔
    expect(j.data).toContain('中美经济政策');
    expect(j.data).toContain('上升'); // rate 7.25 > 1
    expect(cacheControl.setToCache).toHaveBeenCalledWith('currency', { from: 'USD', to: 'CNY' }, {
      rate: 7.25, base: 'USD', date: '2026-12-13',
    });
    expect(fetchRoute).toHaveBeenCalledWith('https://api.exchangerate-api.com/v4/latest/USD');
  });

  it('EUR→USD 建议臂 + 稳定/下降趋势档 + 错误臂（!ok 500 / 缺 rates 400 / reject 500 / 非法 JSON 500）', async () => {
    // EUR→USD：rate 0.95 ∈ [0.5,1] → 稳定 + 欧美货币对建议
    fetchRoute.mockResolvedValueOnce(new Response(JSON.stringify({
      rates: { USD: 0.95 }, base: 'EUR', date: '2026-12-13',
    }), { status: 200 }));
    let res = await currencyPOST(JSON_REQ('http://x/api/currency', { from: 'EUR', to: 'USD', amount: 10 }) as never);
    let j = await res.json();
    expect(j.data).toContain('稳定');
    expect(j.data).toContain('欧美货币对');

    // rate < 0.5 → 下降档（非主要货币对 → 风险「中」）
    fetchRoute.mockResolvedValueOnce(new Response(JSON.stringify({
      rates: { XYZ: 0.4 }, base: 'ABC', date: '2026-12-13',
    }), { status: 200 }));
    res = await currencyPOST(JSON_REQ('http://x/api/currency', { from: 'ABC', to: 'XYZ', amount: 10 }) as never);
    j = await res.json();
    expect(j.data).toContain('下降');
    expect(j.data).toContain('风险等级**：中');

    fetchRoute.mockResolvedValueOnce(new Response('{}', { status: 502 }));
    res = await currencyPOST(JSON_REQ('http://x/api/currency', { from: 'USD', to: 'CNY', amount: 1 }) as never);
    expect(res.status).toBe(500);
    expect((await res.json()).error).toContain('汇率服务暂时不可用');

    fetchRoute.mockResolvedValueOnce(new Response(JSON.stringify({ rates: { EUR: 1 } }), { status: 200 }));
    res = await currencyPOST(JSON_REQ('http://x/api/currency', { from: 'USD', to: 'CNY', amount: 1 }) as never);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain('不支持的货币转换');

    fetchRoute.mockRejectedValueOnce(new Error('net'));
    res = await currencyPOST(JSON_REQ('http://x/api/currency', { from: 'USD', to: 'CNY', amount: 1 }) as never);
    expect((await res.json()).error).toBe('汇率转换服务异常');

    res = await currencyPOST(new Request('http://x/api/currency', { method: 'POST', body: 'break', headers: { 'Content-Type': 'application/json' } }) as never);
    expect(res.status).toBe(500);
  });
});

/* ============================================================
 * app/api/v1/api-keys/route.ts（中间件收口 + request.auth 面）
 * ============================================================ */
describe('api/v1/api-keys W18 全臂', () => {
  const svc = async () => (vi.mocked(await import('@/lib/apiKeyService')).apiKeyService);

  it('GET：401 / 分页参数 400 / 成功列表 + active 过滤参数', async () => {
    const apiKeyService = await svc();
    vi.mocked(apiKeyService.getApiKeysByOwner).mockResolvedValue({
      apiKeys: [{ id: 'k1', name: 'key-1' }], total: 1,
    } as never);

    let res = await apiKeysGET(NX_REQ('http://x/api/v1/api-keys', { method: 'GET' }) as never);
    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe('未授权访问');

    res = await apiKeysGET(NX_REQ('http://x/api/v1/api-keys?page=0&limit=10', { method: 'GET' }, AUTHED) as never);
    expect(res.status).toBe(400);
    expect((await res.json()).message).toBe('分页参数无效');

    res = await apiKeysGET(NX_REQ('http://x/api/v1/api-keys?page=1&limit=101', { method: 'GET' }, AUTHED) as never);
    expect(res.status).toBe(400);

    res = await apiKeysGET(NX_REQ('http://x/api/v1/api-keys?active=true&page=2&limit=20', { method: 'GET' }, AUTHED) as never);
    const j = await res.json();
    expect(j.success).toBe(true);
    expect(j.data.total).toBe(1);
    expect(apiKeyService.getApiKeysByOwner).toHaveBeenCalledWith('owner-w18', { activeOnly: true, page: 2, limit: 20 });
  });

  it('POST：401 / 非法 JSON 400 / 空名 400 / 权限非数组 400 / 201 成功 rawKey', async () => {
    const apiKeyService = await svc();
    vi.mocked(apiKeyService.createApiKey).mockResolvedValue({
      rawKey: 'sk-raw-w18', id: 'k-new', name: 'n', ownerId: 'owner-w18',
      createdAt: 'now', expiresAt: null, permissions: ['read'], active: true,
      lastUsedAt: null, usageCount: 0,
    } as never);

    let res = await apiKeysPOST(NX_REQ('http://x/api/v1/api-keys', { method: 'POST', body: '{}' }) as never);
    expect(res.status).toBe(401);

    res = await apiKeysPOST(NX_REQ('http://x/api/v1/api-keys', { method: 'POST', body: 'break' }, AUTHED) as never);
    expect(res.status).toBe(400);
    expect((await res.json()).message).toContain('JSON');

    res = await apiKeysPOST(NX_REQ('http://x/api/v1/api-keys', { method: 'POST', body: JSON.stringify({ name: '  ' }) }, AUTHED) as never);
    expect(res.status).toBe(400);
    expect((await res.json()).message).toContain('名称不能为空');

    res = await apiKeysPOST(NX_REQ('http://x/api/v1/api-keys', { method: 'POST', body: JSON.stringify({ name: 'n', permissions: 'read' }) }, AUTHED) as never);
    expect(res.status).toBe(400);
    expect((await res.json()).message).toContain('数组格式');

    res = await apiKeysPOST(NX_REQ('http://x/api/v1/api-keys', { method: 'POST', body: JSON.stringify({ name: ' 生产密钥 ', permissions: ['read', 'write'], expiresAt: '2027-01-01' }) }, AUTHED) as never);
    const j = await res.json();
    expect(res.status).toBe(201);
    expect(j.data.key).toBe('sk-raw-w18');
    expect(j.data.apiKey.id).toBe('k-new');
    expect(apiKeyService.createApiKey).toHaveBeenCalledWith({
      ownerId: 'owner-w18', name: '生产密钥', permissions: ['read', 'write'], expiresAt: new Date('2027-01-01'),
    });
  });

  it('DELETE：401 / keyId 守卫 400 / 成功 / 不存在 404', async () => {
    const apiKeyService = await svc();
    vi.mocked(apiKeyService.revokeApiKey).mockResolvedValue(true as never);

    let res = await apiKeysDELETE(NX_REQ('http://x/api/v1/api-keys', { method: 'DELETE' }) as never);
    expect(res.status).toBe(401);

    res = await apiKeysDELETE(NX_REQ('http://x/api/v1/api-keys', { method: 'DELETE' }, AUTHED) as never);
    expect(res.status).toBe(400);
    expect((await res.json()).message).toContain('密钥ID');

    res = await apiKeysDELETE(NX_REQ('http://x/api/v1/api-keys/key-9', { method: 'DELETE' }, AUTHED) as never);
    const j = await res.json();
    expect(j.success).toBe(true);
    expect(j.message).toContain('删除成功');
    expect(apiKeyService.revokeApiKey).toHaveBeenCalledWith('key-9', 'owner-w18');

    vi.mocked(apiKeyService.revokeApiKey).mockResolvedValueOnce(false as never);
    res = await apiKeysDELETE(NX_REQ('http://x/api/v1/api-keys/ghost', { method: 'DELETE' }, AUTHED) as never);
    expect(res.status).toBe(404);
  });

  it('PUT：401 / keyId 守卫 400 / activate / deactivate / 未知 action 400 / 404 臂', async () => {
    const apiKeyService = await svc();
    vi.mocked(apiKeyService.activateApiKey).mockResolvedValue({ id: 'k1', active: true } as never);
    vi.mocked(apiKeyService.deactivateApiKey).mockResolvedValue({ id: 'k1', active: false } as never);

    let res = await apiKeysPUT(NX_REQ('http://x/api/v1/api-keys/k1/activate', { method: 'PUT' }) as never);
    expect(res.status).toBe(401);

    res = await apiKeysPUT(NX_REQ('http://x/api/v1/api-keys', { method: 'PUT' }, AUTHED) as never);
    expect(res.status).toBe(400);

    res = await apiKeysPUT(NX_REQ('http://x/api/v1/api-keys/k1/activate', { method: 'PUT', body: '{}' }, AUTHED) as never);
    let j = await res.json();
    expect(j.success).toBe(true);
    expect(j.message).toContain('激活成功');
    expect(apiKeyService.activateApiKey).toHaveBeenCalledWith('k1', 'owner-w18');

    res = await apiKeysPUT(NX_REQ('http://x/api/v1/api-keys/k1/deactivate', { method: 'PUT', body: '{}' }, AUTHED) as never);
    j = await res.json();
    expect(j.message).toContain('停用成功');
    expect(apiKeyService.deactivateApiKey).toHaveBeenCalledWith('k1', 'owner-w18');

    res = await apiKeysPUT(NX_REQ('http://x/api/v1/api-keys/k1/rotate', { method: 'PUT', body: '{}' }, AUTHED) as never);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('不支持的操作');

    vi.mocked(apiKeyService.activateApiKey).mockResolvedValueOnce(false as never);
    res = await apiKeysPUT(NX_REQ('http://x/api/v1/api-keys/ghost/activate', { method: 'PUT', body: '{}' }, AUTHED) as never);
    expect(res.status).toBe(404);
  });

  it('OPTIONS：CORS 三头', async () => {
    const res = await apiKeysOPTIONS(NX_REQ('http://x/api/v1/api-keys', { method: 'OPTIONS' }) as never);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(res.headers.get('Access-Control-Allow-Methods')).toContain('PUT');
  });
});

/* ============================================================
 * app/api/tools/route.ts（版本重定向 301/308 + OPTIONS）
 * ============================================================ */
describe('api/tools W18 重定向臂', () => {
  it('GET 301 + POST 308 重定向保留 query + 弃用警示头 + OPTIONS CORS', async () => {
    let res = await toolsGET(NX_REQ('http://x/api/tools?category=ai', { method: 'GET' }) as never);
    expect(res.status).toBe(301);
    expect(res.headers.get('location')).toContain('/api/v1/tools?category=ai');
    expect(res.headers.get('X-API-Deprecation-Warning')).toContain('/api/v1/tools');

    res = await toolsPOST(NX_REQ('http://x/api/tools?run=1', { method: 'POST', body: '{}' }) as never);
    expect(res.status).toBe(308);
    expect(res.headers.get('location')).toContain('/api/v1/tools?run=1');

    res = await toolsOPTIONS(NX_REQ('http://x/api/tools', { method: 'OPTIONS' }) as never);
    expect(res.headers.get('Access-Control-Allow-Headers')).toContain('X-API-Version');
    expect(await res.json()).toEqual({});
  });
});

/* ============================================================
 * models/sync/route.ts（源抓取/去重/离线回退/fs 写盘链）
 * ============================================================ */
describe('api/models/sync W18 fs 链全臂', () => {
  it('双源抓取 + 去重 + 写盘 + sourceCount', async () => {
    syncControl.fetchModelsFromGitHubMarkdown.mockResolvedValue([
      { id: 'hf/qwen', name: 'qwen', provider: 'HF', source: { type: 'GitHub', url: 'u' }, link: 'l', tags: [], tasks: [] },
    ]);
    syncControl.fetchModelsFromCSDNPage.mockResolvedValue([
      { id: 'csdn/gpt', name: 'gpt', provider: 'CSDN', source: { type: 'CSDN', url: 'u2' }, link: 'l2', tags: [], tasks: [] },
    ]);
    syncControl.dedupe.mockImplementation((items: unknown[]) => items);

    const res = await modelsSyncPOST(JSON_REQ('http://x/api/models/sync', {
      githubRawUrls: [{ url: 'https://raw.githubusercontent.com/x/y/main/README.md', repo: 'x/y' }],
      csdnPages: ['https://blog.csdn.net/post1'],
    }) as never);
    const j = await res.json();
    expect(j.models).toHaveLength(2);
    expect(j.sourceCount).toBe(2);
    expect(j.updatedAt).toBeTruthy();
    expect(syncControl.fetchModelsFromGitHubMarkdown).toHaveBeenCalledWith('https://raw.githubusercontent.com/x/y/main/README.md', 'x/y');
    expect(syncControl.fetchModelsFromCSDNPage).toHaveBeenCalledWith('https://blog.csdn.net/post1');
    expect(syncControl.mkdir).toHaveBeenCalledWith(expect.stringContaining('data'), { recursive: true });
    expect(syncControl.writeFile).toHaveBeenCalledWith(
      expect.stringContaining('models.json'),
      expect.stringContaining('"models"'),
      'utf-8',
    );
  });

  it('源全空 → 离线回退三示例 + 默认 body（无 githubRawUrls 走默认 awesome 源）', async () => {
    syncControl.fetchModelsFromGitHubMarkdown.mockResolvedValue([]);
    const res = await modelsSyncPOST(JSON_REQ('http://x/api/models/sync', {}) as never);
    const j = await res.json();
    expect(j.models).toHaveLength(3);
    expect(j.models.map((m: { name: string }) => m.name)).toEqual(['Qwen2.5-7B-Instruct', 'Yi-34B-Chat', 'awesome-LLMs']);
    expect(j.models.every((m: { source: { url: string } }) => m.source.url === 'offline')).toBe(true);
    expect(j.sourceCount).toBe(1);
    expect(syncControl.fetchModelsFromGitHubMarkdown).toHaveBeenCalledWith(
      'https://raw.githubusercontent.com/huggingface/awesome-huggingface/main/README.md',
      'huggingface/awesome-huggingface',
    );
  });

  it('源抛错吞没（try/catch 空体）→ 离线回退 + 非法 JSON body 走默认链 + 写盘失败静默', async () => {
    syncControl.fetchModelsFromGitHubMarkdown.mockRejectedValue(new Error('net'));
    syncControl.fetchModelsFromCSDNPage.mockRejectedValue(new Error('net'));
    syncControl.writeFile.mockRejectedValueOnce(new Error('disk full'));
    const res = await modelsSyncPOST(new Request('http://x/api/models/sync', { method: 'POST', body: 'break', headers: { 'Content-Type': 'application/json' } }) as never);
    const j = await res.json();
    expect(res.status).toBe(200);
    expect(j.models).toHaveLength(3); // 双源炸 → results 空 → fallback
    expect(syncControl.writeFile).toHaveBeenCalled(); // 写盘失败被 catch 吞
  });
});
