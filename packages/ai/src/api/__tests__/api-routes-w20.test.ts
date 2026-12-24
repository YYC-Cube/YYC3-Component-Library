// ============================================================
// YYC³ · @yyc3/ai 批次③ W20 · api 矿结构臂复核——v1/tools catch
//   兜底臂甄别转正 + verify-provider 密钥无效残臂
// W19 结构性登记复核甄别（W19 曾登记「v1/tools catch 兜底臂结构性
//   不可达——登记不追」）：甄别结论 = **可转正**。catch 块（312-343）
//   的抛出源不止 getTools/sortTools（纯内存恒不抛）——handler 体
//   `request.nextUrl.searchParams` 的 nextUrl 属性读取在直测语境下
//   可经毒化 request（getter throw）触发：Error('含参数') → 400 分类
//   臂 / Error(其他) → 500 默认臂 / 非 Error 抛 → instanceof false →
//   500 默认文案臂。全为直测可达（生产 NextRequest.nextUrl 不抛，
//   生产语义不变——直测注入面甄别转正，非源码改动）
// 手法：毒化 request getter（vi.fn 无关——纯对象字面量 getter throw）
//   + verify-provider 密钥无效臂（env stub + fetch !ok / 401）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

/* 实存中间件收口 passthrough（W19 手法滚动——路由内逻辑自驱） */
vi.mock('@/lib/apiAuthMiddleware', () => ({
  withApiAuth: () => (handler: unknown) => handler,
  getSecurityHeaders: () => ({ 'X-Security-Mode': 'w20-controlled' }),
}));
vi.mock('@/lib/apiVersionMiddleware', () => ({
  withApiVersion: () => (handler: unknown) => handler,
}));

/* 静态导入（mock 就位后） */
import { GET as v1ToolsGET } from '../../app/api/v1/tools/route';
import { POST as verifyProviderPOST } from '../../api/ai/verify-provider/route';

const JSON_REQ = (url: string, body: unknown) =>
  new Request(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

async function jsonOf(res: Response): Promise<Record<string, unknown>> {
  return (await res.json()) as Record<string, unknown>;
}

beforeEach(() => {
  vi.unstubAllEnvs();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

/* ============================================================
 * v1/tools catch 兜底臂（W19 登记复核转正——毒化 request 三臂）
 * ============================================================ */
describe('app/api/v1/tools W20 catch 兜底臂甄别转正', () => {
  it('毒化 nextUrl getter（Error 含「参数」）→ 400 分类臂', async () => {
    const poisoned = {
      get nextUrl() {
        throw new Error('请求参数格式非法');
      },
    };
    const res = await v1ToolsGET(poisoned as never, { params: {} } as never);
    expect(res.status).toBe(400);
    const body = await jsonOf(res);
    expect(body.success).toBe(false);
    expect(body.error).toBe('请求参数错误'); // message 含「参数」→ 分类臂
    expect(body.message).toBe('获取工具列表失败');
    // 错误响应头仍合并安全/CORS 面
    expect(res.headers.get('X-Security-Mode')).toBe('w20-controlled');
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
  });

  it('毒化 nextUrl getter（Error 不含「参数」）→ 500 默认臂', async () => {
    const poisoned = {
      get nextUrl() {
        throw new Error('w20 磁盘崩坏');
      },
    };
    const res = await v1ToolsGET(poisoned as never, { params: {} } as never);
    expect(res.status).toBe(500);
    const body = await jsonOf(res);
    expect(body.success).toBe(false);
    expect(body.error).toBe('服务器内部错误');
    expect(body.data).toBeNull();
  });

  it('毒化 nextUrl getter（抛非 Error）→ instanceof false → 500 默认文案臂', async () => {
    const poisoned = {
      get nextUrl() {
        throw 'w20-bare-string'; // eslint-disable-line no-throw-literal
      },
    };
    const res = await v1ToolsGET(poisoned as never, { params: {} } as never);
    expect(res.status).toBe(500);
    const body = await jsonOf(res);
    expect(body.error).toBe('服务器内部错误'); // 非 Error → errorMessage 保持默认
  });
});

/* ============================================================
 * verify-provider 残臂（密钥已配置 + 端点 !ok → 密钥无效文案）
 * ============================================================ */
describe('api/ai/verify-provider W20 密钥无效残臂', () => {
  const resp = (ok: boolean, status = ok ? 200 : 500) =>
    new Response(JSON.stringify({ ok }), { status });

  it('openai 密钥已配置 + fetch !ok →「OpenAI API密钥无效」', async () => {
    vi.stubEnv('OPENAI_API_KEY', 'sk-w20');
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(resp(false, 403));
    const res = await verifyProviderPOST(JSON_REQ('http://x/api/ai/verify-provider', { providerId: 'openai' }) as never);
    const j = await res.json();
    expect(j.success).toBe(false);
    expect(j.error).toBe('OpenAI API密钥无效');
    expect(fetchSpy).toHaveBeenCalledWith('https://api.openai.com/v1/models', expect.objectContaining({ headers: expect.objectContaining({ Authorization: 'Bearer sk-w20' }) }));
  });

  it('anthropic 密钥已配置 + 401 →「Anthropic API密钥无效」（status===401 判定门）', async () => {
    vi.stubEnv('ANTHROPIC_API_KEY', 'ak-w20');
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(resp(true, 401));
    const res = await verifyProviderPOST(JSON_REQ('http://x/api/ai/verify-provider', { providerId: 'anthropic' }) as never);
    const j = await res.json();
    expect(j.success).toBe(false);
    expect(j.error).toBe('Anthropic API密钥无效');
  });

  it('anthropic 密钥已配置 + 非 401 失败态 → isValid true 臂（status!==401 门）', async () => {
    vi.stubEnv('ANTHROPIC_API_KEY', 'ak-w20');
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(resp(true, 500));
    const res = await verifyProviderPOST(JSON_REQ('http://x/api/ai/verify-provider', { providerId: 'anthropic' }) as never);
    const j = await res.json();
    // 5xx 非 401 → isValid = true（路由判定门语义——status !== 401 即有效）
    expect(j.success).toBe(true);
    expect(j.error).toBeNull();
  });

  it('google 密钥已配置 + fetch !ok →「Google API密钥无效」', async () => {
    vi.stubEnv('GOOGLE_API_KEY', 'gk-w20');
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(resp(false, 400));
    const res = await verifyProviderPOST(JSON_REQ('http://x/api/ai/verify-provider', { providerId: 'google' }) as never);
    const j = await res.json();
    expect(j.success).toBe(false);
    expect(j.error).toBe('Google API密钥无效');
    expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining('generativelanguage.googleapis.com'));
  });
});
