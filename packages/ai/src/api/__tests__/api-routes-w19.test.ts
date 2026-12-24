// ============================================================
// YYC³ · @yyc3/ai 批次③ W19 · api 矿余十四件
// （W18 输入清单：app/api/v1/tools 56S / v1/docs 18S / v1/health 34S /
//   app/api/docs 6S / app/api/health 6S / api/upload 30S / api/sw 2S /
//   api/test-offline 12S / api/ai/recommendations 13S / ai/user-action 13S /
//   ai/image/analyze 18S / ai/image/process 18S / ai/text/analyze 11S /
//   ai/text/generate 11S——route handler 直测手法滚动）
// 手法（复用 W16/W17/W18 + 登记）：
//  · Route handler 直测：new Request 直灌 GET/POST/OPTIONS；需 nextUrl
//    附加面（v1 routes searchParams）时 NX_REQ 拼 NextRequest 形；
//    详情臂 params 走 handler 第二参直灌
//  · union mock 唯一性（W15/#146-#149 约束）：packages/ai 内一切断链 `@/`
//    specifier（auth/error-handler/middleware/ai-recommendation-engine/
//    ai-text-engine/ai-image-engine/utils/security）全塌缩唯一 STUB_ID——
//    锚 '@/lib/auth' 单厂供齐全部导出面，二注册即相互顶替
//  · 实存中间件收口：apiAuthMiddleware/apiVersionMiddleware mock 成
//    passthrough + getSecurityHeaders 受控平替（认证/版本门让路）
//  · 实存模块分注册：AWSProvider（真实文件独立路径）类桩承 uploadFile
//  · Date.now spy 计数窗定点（v1/health db/cache 检查窗 throw → degraded/
//    unhealthy 分支真臂——路由内 checkSystemHealth 全 try 自足，唯时钟
//    可注入失败）
//  · vi.stubEnv 环境旋钮（upload MAX_UPLOAD_SIZE_MB 超限臂）
//  · fake timers 推进（test-offline GET 1s 延迟——advanceTimersByTimeAsync）
//  · File/FormData 原生件（node 20 全局）构造 multipart 面（upload/
//    image 子 route）
// 结构性登记：
//  · v1/tools catch 兜底臂：getTools 纯内存 mock 数据 + sortTools 纯排序，
//    正常输入不可抛——catch 500 臂结构性不可达（登记不追）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

/* ─── 断链 lib 受控面（唯一锚键单厂供齐） ─── */
const secControl = vi.hoisted(() => ({
  verifyJWT: vi.fn(),
}));

const recControl = vi.hoisted(() => ({
  getRecommendations: vi.fn(),
  recordUserAction: vi.fn(),
}));

const textControl = vi.hoisted(() => ({
  generateText: vi.fn(),
  analyzeText: vi.fn(),
}));

const imageControl = vi.hoisted(() => ({
  analyzeImage: vi.fn(),
  processImage: vi.fn(),
}));

/* 唯一锚键 '@/lib/auth'——余断链 specifier 同 STUB_ID 共享此厂 */
vi.mock('@/lib/auth', () => ({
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
  // middleware/error-handler 面（catch 兜底转 500 Response——真件语义受控平替）
  withErrorHandling: async (request: unknown, fn: (r: unknown) => Promise<Response>) => {
    try {
      return await fn(request);
    } catch (e) {
      const err = e as { type?: string; code?: string; message?: string };
      return new Response(
        JSON.stringify({
          handled: true,
          type: err?.type,
          code: err?.code,
          message: err?.message,
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } },
      );
    }
  },
  // ai-recommendation-engine 面
  aiRecommendationEngine: recControl,
  RecommendationType: { CONTENT: 'content', TOOL: 'tool', COURSE: 'course' },
  RecommendationAlgorithm: {
    COLLABORATIVE: 'collaborative',
    CONTENT_BASED: 'content_based',
    HYBRID: 'hybrid',
  },
  UserActionType: { VIEW: 'view', CLICK: 'click', FAVORITE: 'favorite', SHARE: 'share', DOWNLOAD: 'download' },
  // ai-text-engine 面
  aiTextEngine: textControl,
  TextGenerationType: { ARTICLE: 'article', CODE: 'code', SUMMARY: 'summary' },
  TextAnalysisType: { SENTIMENT: 'sentiment', KEYWORDS: 'keywords', GRAMMAR: 'grammar' },
  // ai-image-engine 面
  aiImageEngine: imageControl,
  ImageAnalysisType: { OBJECT_DETECTION: 'object_detection', OCR: 'ocr', CLASSIFICATION: 'classification' },
  ImageProcessingType: { RESIZE: 'resize', CROP: 'crop', COMPRESS: 'compress' },
  // lib/utils/security 面
  SecurityUtils: secControl,
}));

/* 实存中间件收口 passthrough（认证/版本门让路——路由内逻辑自驱） */
vi.mock('@/lib/apiAuthMiddleware', () => ({
  withApiAuth: () => (handler: unknown) => handler,
  getSecurityHeaders: () => ({ 'X-Security-Mode': 'w19-controlled' }),
}));
vi.mock('@/lib/apiVersionMiddleware', () => ({
  withApiVersion: () => (handler: unknown) => handler,
}));

/* 实存模块分注册：AWSProvider 类桩（独立真实路径，不塌缩 STUB_ID） */
const awsControl = vi.hoisted(() => ({
  initialize: vi.fn(),
  uploadFile: vi.fn(),
}));
vi.mock('@/src/core/cloud/providers/AWSProvider', () => ({
  AWSProvider: class {
    initialize = awsControl.initialize;
    uploadFile = awsControl.uploadFile;
  },
}));

/* ─── 静态导入（union mock 就位后） ─── */
import { GET as v1ToolsGET, OPTIONS as v1ToolsOPTIONS } from '../../app/api/v1/tools/route';
import { GET as v1DocsGET, OPTIONS as v1DocsOPTIONS } from '../../app/api/v1/docs/route';
import { GET as v1HealthGET, OPTIONS as v1HealthOPTIONS } from '../../app/api/v1/health/route';
import { GET as docsCompatGET, OPTIONS as docsCompatOPTIONS } from '../../app/api/docs/route';
import { GET as healthCompatGET, OPTIONS as healthCompatOPTIONS } from '../../app/api/health/route';
import { POST as uploadPOST } from '../../api/upload/route';
import { GET as swGET } from '../../api/sw/route';
import { GET as testOfflineGET, POST as testOfflinePOST } from '../../api/test-offline/route';
import { POST as recPOST } from '../../api/ai/recommendations/route';
import { POST as userActionPOST } from '../../api/ai/user-action/route';
import { POST as imageAnalyzePOST } from '../../api/ai/image/analyze/route';
import { POST as imageProcessPOST } from '../../api/ai/image/process/route';
import { POST as textAnalyzePOST } from '../../api/ai/text/analyze/route';
import { POST as textGeneratePOST } from '../../api/ai/text/generate/route';

/** NextRequest 形拼装（nextUrl 附加面——v1 routes searchParams 需） */
const NX_REQ = (url: string, init?: RequestInit) => {
  const req = new Request(url, init) as Request & { nextUrl?: URL };
  req.nextUrl = new URL(url);
  return req as never;
};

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
  vi.clearAllMocks();
  secControl.verifyJWT.mockReset();
  recControl.getRecommendations.mockReset();
  recControl.recordUserAction.mockReset();
  textControl.generateText.mockReset();
  textControl.analyzeText.mockReset();
  imageControl.analyzeImage.mockReset();
  imageControl.processImage.mockReset();
  awsControl.initialize.mockReset();
  awsControl.uploadFile.mockReset();
  // 默认链
  recControl.getRecommendations.mockResolvedValue({ items: [{ id: 'rec-1', score: 0.9 }] });
  recControl.recordUserAction.mockResolvedValue(undefined);
  textControl.generateText.mockResolvedValue({ text: 'generated-text', tokens: 42 });
  textControl.analyzeText.mockResolvedValue({ sentiment: 'positive', score: 0.8 });
  imageControl.analyzeImage.mockResolvedValue({ objects: ['cat'], confidence: 0.95 });
  imageControl.processImage.mockResolvedValue({ url: 'https://cdn.test/processed.png' });
  awsControl.initialize.mockResolvedValue(undefined);
  awsControl.uploadFile.mockResolvedValue('https://cdn.test/uploads/w19.bin');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

/* ============================================================
 * app/api/v1/tools（56S）——列表排序/过滤/分页/详情全臂
 * ============================================================ */
describe('app/api/v1/tools W19 全臂', () => {
  it('默认列表：usageCount desc 排序 + CORS/安全头 + 分页元数据', async () => {
    const res = await v1ToolsGET(NX_REQ('http://localhost/api/v1/tools'), { params: {} } as never);
    expect(res.status).toBe(200);
    const body = await jsonOf(res);
    expect(body.success).toBe(true);
    const data = body.data as { items: Array<{ usageCount: number }>; pagination: Record<string, number> };
    expect(data.items).toHaveLength(5);
    // 默认排序 usageCount desc：translation 18765 居首
    expect(data.items[0].usageCount).toBe(18765);
    expect(data.pagination.total).toBe(5);
    expect(data.pagination.pages).toBe(1);
    expect(data.pagination.currentPage).toBe(1);
    // CORS + 安全头合并
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(res.headers.get('X-Security-Mode')).toBe('w19-controlled');
    expect(res.headers.get('Content-Type')).toContain('application/json');
  });

  it('category 过滤：category=ai 四件 / category=development 一件 / 无匹配空集', async () => {
    const resAi = await v1ToolsGET(NX_REQ('http://localhost/api/v1/tools?category=ai'), { params: {} } as never);
    const dataAi = (await jsonOf(resAi)).data as { items: Array<{ category: string }> };
    expect(dataAi.items).toHaveLength(4);
    expect(dataAi.items.every((t) => t.category === 'ai')).toBe(true);
    const resDev = await v1ToolsGET(NX_REQ('http://localhost/api/v1/tools?category=development'), { params: {} } as never);
    const dataDev = (await jsonOf(resDev)).data as { items: unknown[] };
    expect(dataDev.items).toHaveLength(1);
    const resNone = await v1ToolsGET(NX_REQ('http://localhost/api/v1/tools?category=nonexistent'), { params: {} } as never);
    const dataNone = (await jsonOf(resNone)).data as { items: unknown[]; pagination: { total: number } };
    expect(dataNone.items).toHaveLength(0);
    expect(dataNone.pagination.total).toBe(0);
    expect(dataNone.pagination.pages).toBe(0);
  });

  it('排序旋钮：sortBy=name asc 字典序 / sortBy=createdAt desc 时间序 / sortBy=usageCount asc / 非法值回退默认', async () => {
    const resName = await v1ToolsGET(NX_REQ('http://localhost/api/v1/tools?sortBy=name&sortOrder=asc'), { params: {} } as never);
    const dataName = (await jsonOf(resName)).data as { items: Array<{ name: string }> };
    const names = dataName.items.map((t) => t.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    const resCreated = await v1ToolsGET(NX_REQ('http://localhost/api/v1/tools?sortBy=createdAt&sortOrder=desc'), { params: {} } as never);
    const dataCreated = (await jsonOf(resCreated)).data as { items: Array<{ createdAt: string }> };
    const dates = dataCreated.items.map((t) => new Date(t.createdAt).getTime());
    expect(dates).toEqual([...dates].sort((a, b) => b - a));
    const resUsageAsc = await v1ToolsGET(NX_REQ('http://localhost/api/v1/tools?sortBy=usageCount&sortOrder=asc'), { params: {} } as never);
    const dataUsageAsc = (await jsonOf(resUsageAsc)).data as { items: Array<{ usageCount: number }> };
    const counts = dataUsageAsc.items.map((t) => t.usageCount);
    expect(counts).toEqual([...counts].sort((a, b) => a - b));
    // 非法 sortBy/sortOrder 回退（usageCount desc 默认）
    const resFallback = await v1ToolsGET(NX_REQ('http://localhost/api/v1/tools?sortBy=bogus&sortOrder=diagonal'), { params: {} } as never);
    const dataFallback = (await jsonOf(resFallback)).data as { items: Array<{ usageCount: number }> };
    expect(dataFallback.items[0].usageCount).toBe(18765);
  });

  it('分页旋钮：limit=2 offset=1 切窗 + currentPage 推进 / limit 钳位 100 / 非法 limit 回退 20 / offset 钳位 0', async () => {
    const resPage = await v1ToolsGET(NX_REQ('http://localhost/api/v1/tools?limit=2&offset=1'), { params: {} } as never);
    const dataPage = (await jsonOf(resPage)).data as {
      items: Array<{ usageCount: number }>;
      pagination: Record<string, number>;
    };
    expect(dataPage.items).toHaveLength(2);
    expect(dataPage.pagination.limit).toBe(2);
    expect(dataPage.pagination.offset).toBe(1);
    // currentPage = floor(offset/limit)+1 = floor(1/2)+1 = 1（offset 落在第 1 页窗内）
    expect(dataPage.pagination.currentPage).toBe(1);
    expect(dataPage.pagination.pages).toBe(3);
    expect(dataPage.items[0].usageCount).toBe(15234); // usageCount desc 第 2 位
    const resClamp = await v1ToolsGET(NX_REQ('http://localhost/api/v1/tools?limit=500'), { params: {} } as never);
    const dataClamp = (await jsonOf(resClamp)).data as { pagination: { limit: number } };
    expect(dataClamp.pagination.limit).toBe(100);
    const resNaN = await v1ToolsGET(NX_REQ('http://localhost/api/v1/tools?limit=abc'), { params: {} } as never);
    const dataNaN = (await jsonOf(resNaN)).data as { pagination: { limit: number; offset: number } };
    expect(dataNaN.pagination.limit).toBe(20);
    expect(dataNaN.pagination.offset).toBe(0);
    const resNegOffset = await v1ToolsGET(NX_REQ('http://localhost/api/v1/tools?offset=-9'), { params: {} } as never);
    const dataNeg = (await jsonOf(resNegOffset)).data as { pagination: { offset: number } };
    expect(dataNeg.pagination.offset).toBe(0);
  });

  it('详情臂：命中 id 返回单件 / 未命中 404 / 空白 id 400', async () => {
    // 命中（params 直灌 handler 第二参）
    const resFound = await v1ToolsGET(
      NX_REQ('http://localhost/api/v1/tools/image-generation'),
      { params: { id: 'image-generation' } } as never,
    );
    expect(resFound.status).toBe(200);
    const found = await jsonOf(resFound);
    expect(found.success).toBe(true);
    expect((found.data as { id: string }).id).toBe('image-generation');
    expect(found.message).toBe('获取工具详情成功');
    // 未命中
    const resMiss = await v1ToolsGET(
      NX_REQ('http://localhost/api/v1/tools/ghost'),
      { params: { id: 'ghost' } } as never,
    );
    expect(resMiss.status).toBe(404);
    const miss = await jsonOf(resMiss);
    expect(miss.success).toBe(false);
    expect(miss.error).toBe('资源不存在');
    // 空白 id（truthy 但 trim 空 → 400）
    const resBlank = await v1ToolsGET(
      NX_REQ('http://localhost/api/v1/tools/blank'),
      { params: { id: '   ' } } as never,
    );
    expect(resBlank.status).toBe(400);
    const blank = await jsonOf(resBlank);
    expect(blank.success).toBe(false);
    expect(blank.error).toBe('无效的请求参数');
  });

  it('OPTIONS 预检：空 JSON + CORS 头（无 Content-Type 注入）', async () => {
    const res = await v1ToolsOPTIONS(NX_REQ('http://localhost/api/v1/tools'));
    expect(res.status).toBe(200);
    expect(await jsonOf(res)).toEqual({});
    expect(res.headers.get('Access-Control-Allow-Methods')).toBe('GET, OPTIONS');
    expect(res.headers.get('Access-Control-Max-Age')).toBe('86400');
  });

  /* 结构性登记：GET catch 500 兜底臂不可达——getTools 纯内存数据 +
   * sortTools 纯排序，正常输入不可抛（登记不追）。 */
});

/* ============================================================
 * app/api/v1/docs（18S）——format/category 双旋钮 + catch 兜底
 * ============================================================ */
describe('app/api/v1/docs W19 全臂', () => {
  it('JSON 全量文档：三分类 + 认证说明 + 限速元数据 + 安全头', async () => {
    const res = await v1DocsGET(NX_REQ('http://localhost/api/v1/docs'));
    expect(res.status).toBe(200);
    const body = await jsonOf(res);
    expect(body.success).toBe(true);
    const data = body.data as { categories: unknown[]; basePath: string; rateLimits: Record<string, string> };
    expect(data.categories).toHaveLength(3);
    expect(data.basePath).toBe('/api/v1');
    expect(data.rateLimits.authenticated).toContain('300');
    expect(res.headers.get('X-Security-Mode')).toBe('w19-controlled');
  });

  it('category 过滤：category=tools 单分类 / 未知分类空集', async () => {
    const resTools = await v1DocsGET(NX_REQ('http://localhost/api/v1/docs?category=tools'));
    const dataTools = (await jsonOf(resTools)).data as { categories: Array<{ id: string }> };
    expect(dataTools.categories).toHaveLength(1);
    expect(dataTools.categories[0].id).toBe('tools');
    const resNone = await v1DocsGET(NX_REQ('http://localhost/api/v1/docs?category=none'));
    const dataNone = (await jsonOf(resNone)).data as { categories: unknown[] };
    expect(dataNone.categories).toHaveLength(0);
  });

  it('format=yaml → 501 不支持的格式', async () => {
    const res = await v1DocsGET(NX_REQ('http://localhost/api/v1/docs?format=yaml'));
    expect(res.status).toBe(501);
    const body = await jsonOf(res);
    expect(body.success).toBe(false);
    expect(body.error).toBe('不支持的格式');
  });

  it('catch 兜底：无 nextUrl 附加面（裸 Request）→ searchParams 取取抛 → 500', async () => {
    const res = await v1DocsGET(new Request('http://localhost/api/v1/docs') as never);
    expect(res.status).toBe(500);
    const body = await jsonOf(res);
    expect(body.success).toBe(false);
    expect(body.error).toBe('服务器内部错误');
  });

  it('OPTIONS 预检：CORS 头', async () => {
    const res = await v1DocsOPTIONS(NX_REQ('http://localhost/api/v1/docs'));
    expect(res.status).toBe(200);
    expect(await jsonOf(res)).toEqual({});
    expect(res.headers.get('Access-Control-Allow-Headers')).toContain('X-API-Version');
  });
});

/* ============================================================
 * app/api/v1/health（34S）——detailed 旋钮 + Date.now 窗口定点
 * （checkSystemHealth 调序：dbStart/dbRT/cacheStart/cacheRT——计数窗
 *   throw 定点注入 db-down/cache-down 真臂）
 * ============================================================ */
describe('app/api/v1/health W19 全臂', () => {
  it('基础健康（detailed 缺省）：healthy/200 + 精简数据面', async () => {
    const res = await v1HealthGET(NX_REQ('http://localhost/api/v1/health'));
    expect(res.status).toBe(200);
    const body = await jsonOf(res);
    expect(body.success).toBe(true);
    const data = body.data as { status: string; timestamp: string; components?: unknown };
    expect(data.status).toBe('healthy');
    expect(typeof data.timestamp).toBe('string');
    expect(data.components).toBeUndefined(); // 精简面无 components
    expect(res.headers.get('Cache-Control')).toBe('no-cache');
  });

  it('detailed=true：三组件全 up 明细面', async () => {
    const res = await v1HealthGET(NX_REQ('http://localhost/api/v1/health?detailed=true'));
    const body = await jsonOf(res);
    const data = body.data as {
      status: string;
      components: Record<string, { status: string; responseTime?: number }>;
    };
    expect(data.status).toBe('healthy');
    expect(data.components.database.status).toBe('up');
    expect(data.components.cache.status).toBe('up');
    expect(data.components.api.status).toBe('up');
    expect(typeof data.components.database.responseTime).toBe('number');
  });

  it('cache 窗 throw（计数 3-4）→ cache down → degraded → 503', async () => {
    let calls = 0;
    const spy = vi.spyOn(Date, 'now').mockImplementation(() => {
      calls += 1;
      if (calls >= 3) throw new Error('cache clock broken');
      return 1700000000000;
    });
    const res = await v1HealthGET(NX_REQ('http://localhost/api/v1/health?detailed=true'));
    spy.mockRestore();
    expect(res.status).toBe(503);
    const body = await jsonOf(res);
    expect(body.success).toBe(false);
    expect(body.error).toBe('服务状态异常');
    const data = body.data as { status: string; components: Record<string, { status: string; message?: string }> };
    expect(data.status).toBe('degraded');
    expect(data.components.database.status).toBe('up');
    expect(data.components.cache.status).toBe('down');
    expect(data.components.cache.message).toBe('缓存服务连接失败');
    expect(data.components.api.status).toBe('up');
  });

  it('db 窗起全 throw（计数 1+）→ db down → unhealthy → 500（degraded 分支被 unhealthy 短路）', async () => {
    const spy = vi.spyOn(Date, 'now').mockImplementation(() => {
      throw new Error('db clock broken');
    });
    const res = await v1HealthGET(NX_REQ('http://localhost/api/v1/health?detailed=true'));
    spy.mockRestore();
    expect(res.status).toBe(500);
    const body = await jsonOf(res);
    const data = body.data as { status: string; components: Record<string, { status: string; message?: string }> };
    expect(data.status).toBe('unhealthy');
    expect(data.components.database.status).toBe('down');
    expect(data.components.database.message).toBe('数据库连接失败');
    // cache 检查同窗 throw——overallStatus 已 unhealthy，缓存 down 不再降级（分支守恒）
    expect(data.components.cache.status).toBe('down');
  });

  it('OPTIONS 预检：CORS 头', async () => {
    const res = await v1HealthOPTIONS(NX_REQ('http://localhost/api/v1/health'));
    expect(res.status).toBe(200);
    expect(await jsonOf(res)).toEqual({});
  });
});

/* ============================================================
 * app/api/docs + app/api/health（兼容层重定向，各 6S）
 * ============================================================ */
describe('app/api docs·health 兼容层 W19 重定向臂', () => {
  it('docs GET：301 → /api/v1/docs + 弃用警告头', async () => {
    const res = await docsCompatGET(new Request('http://localhost/api/docs'));
    expect(res.status).toBe(301);
    expect(res.headers.get('x-api-deprecation-warning')).toContain('/api/v1/docs');
    expect(res.headers.get('location')).toBe('http://localhost/api/v1/docs');
  });

  it('docs OPTIONS：CORS 头含 X-API-Key', async () => {
    const res = await docsCompatOPTIONS(new Request('http://localhost/api/docs'));
    expect(res.status).toBe(200);
    expect(await jsonOf(res)).toEqual({});
    expect(res.headers.get('Access-Control-Allow-Headers')).toContain('X-API-Key');
  });

  it('health GET：301 → /api/v1/health + 弃用警告头', async () => {
    const res = await healthCompatGET(new Request('http://localhost/api/health'));
    expect(res.status).toBe(301);
    expect(res.headers.get('x-api-deprecation-warning')).toContain('/api/v1/health');
    expect(res.headers.get('location')).toBe('http://localhost/api/v1/health');
  });

  it('health OPTIONS：CORS 头', async () => {
    const res = await healthCompatOPTIONS(new Request('http://localhost/api/health'));
    expect(res.status).toBe(200);
    expect(await jsonOf(res)).toEqual({});
  });
});

/* ============================================================
 * api/upload（30S）——JWT 鉴权链 + 文件校验链 + provider 上传链
 * ============================================================ */
describe('api/upload W19 全臂', () => {
  const makeForm = (file?: File, folder?: string) => {
    const fd = new FormData();
    if (file) fd.set('file', file);
    if (folder !== undefined) fd.set('folder', folder);
    return fd;
  };
  const PNG = (bytes = 10) => new File([new Uint8Array(bytes)], 'pic.png', { type: 'image/png' });

  it('无 Authorization 头 → 401 未提供认证令牌', async () => {
    const res = await uploadPOST(new Request('http://localhost/api/upload', { method: 'POST', body: makeForm(PNG()) }));
    expect(res.status).toBe(401);
    expect((await jsonOf(res)).error).toBe('未提供认证令牌');
    expect(secControl.verifyJWT).not.toHaveBeenCalled();
  });

  it('非 Bearer 前缀 → 401', async () => {
    const res = await uploadPOST(
      new Request('http://localhost/api/upload', {
        method: 'POST',
        headers: { authorization: 'Basic abc' },
        body: makeForm(PNG()),
      }),
    );
    expect(res.status).toBe(401);
    expect(secControl.verifyJWT).not.toHaveBeenCalled();
  });

  it('Bearer 无效令牌（verifyJWT throw）→ 401 无效的认证令牌', async () => {
    secControl.verifyJWT.mockImplementation(() => {
      throw new Error('bad jwt');
    });
    const res = await uploadPOST(
      new Request('http://localhost/api/upload', {
        method: 'POST',
        headers: { authorization: 'Bearer broken.token' },
        body: makeForm(PNG()),
      }),
    );
    expect(res.status).toBe(401);
    expect((await jsonOf(res)).error).toBe('无效的认证令牌');
    expect(secControl.verifyJWT).toHaveBeenCalledWith('broken.token', 'default-secret');
  });

  it('缺 file 字段 → 400 缺少文件', async () => {
    secControl.verifyJWT.mockImplementation(() => ({ sub: 'u-w19' }));
    const res = await uploadPOST(
      new Request('http://localhost/api/upload', {
        method: 'POST',
        headers: { authorization: 'Bearer good.token' },
        body: makeForm(undefined, 'docs'),
      }),
    );
    expect(res.status).toBe(400);
    expect((await jsonOf(res)).error).toBe('缺少文件');
  });

  it('超限臂：stubEnv MAX_UPLOAD_SIZE_MB=1 → 2MB 文件 413', async () => {
    secControl.verifyJWT.mockImplementation(() => ({ sub: 'u-w19' }));
    vi.stubEnv('MAX_UPLOAD_SIZE_MB', '1');
    const big = new File([new Uint8Array(2 * 1024 * 1024)], 'big.png', { type: 'image/png' });
    const res = await uploadPOST(
      new Request('http://localhost/api/upload', {
        method: 'POST',
        headers: { authorization: 'Bearer good.token' },
        body: makeForm(big),
      }),
    );
    expect(res.status).toBe(413);
    expect((await jsonOf(res)).error).toContain('最大1MB');
  });

  it('类型不白名单 → 415（application/zip）', async () => {
    secControl.verifyJWT.mockImplementation(() => ({ sub: 'u-w19' }));
    const zip = new File([new Uint8Array(8)], 'a.zip', { type: 'application/zip' });
    const res = await uploadPOST(
      new Request('http://localhost/api/upload', {
        method: 'POST',
        headers: { authorization: 'Bearer good.token' },
        body: makeForm(zip),
      }),
    );
    expect(res.status).toBe(415);
    expect((await jsonOf(res)).error).toContain('不支持的文件类型: application/zip');
  });

  it('成功链：folder 消毒（非法字符剥除+截断 128）+ provider initialize/uploadFile + meta 全字段', async () => {
    secControl.verifyJWT.mockImplementation(() => ({ sub: 'u-w19' }));
    vi.stubEnv('AWS_REGION', 'ap-east-1');
    vi.stubEnv('AWS_BUCKET', 'w19-bucket');
    const longBad = 'a b//c$$d'.padEnd(140, 'x') + '!!!';
    const res = await uploadPOST(
      new Request('http://localhost/api/upload', {
        method: 'POST',
        headers: { authorization: 'Bearer good.token' },
        body: makeForm(PNG(32), longBad),
      }),
    );
    expect(res.status).toBe(200);
    const meta = await jsonOf(res);
    expect(meta.url).toBe('https://cdn.test/uploads/w19.bin');
    /* 登记性放宽：jsdom File 经 undici FormData 边界重包装，name 丢失回退
     * 'blob'（type/size 保真）——真实 Next runtime 无此差分，name 断言只查存在 */
    expect(typeof meta.name).toBe('string');
    expect(meta.type).toBe('image/png');
    expect(meta.size).toBe(32);
    expect(typeof meta.uploadedAt).toBe('string');
    // folder 消毒：空格/$/!剥除，截断 128；消毒后空串回退 uploads
    expect(String(meta.folder)).not.toMatch(/[^a-zA-Z0-9/_-]/);
    expect(String(meta.folder).length).toBeLessThanOrEqual(128);
    expect(awsControl.initialize).toHaveBeenCalledWith({});
    expect(awsControl.uploadFile).toHaveBeenCalledTimes(1);
  });

  it('folder 消毒空串回退 uploads / provider.uploadFile reject → catch 500 上传失败', async () => {
    secControl.verifyJWT.mockImplementation(() => ({ sub: 'u-w19' }));
    const resFallback = await uploadPOST(
      new Request('http://localhost/api/upload', {
        method: 'POST',
        headers: { authorization: 'Bearer good.token' },
        body: makeForm(PNG(), '###'),
      }),
    );
    expect(resFallback.status).toBe(200);
    expect((await jsonOf(resFallback)).folder).toBe('uploads');
    awsControl.uploadFile.mockRejectedValue(new Error('s3 down'));
    const resFail = await uploadPOST(
      new Request('http://localhost/api/upload', {
        method: 'POST',
        headers: { authorization: 'Bearer good.token' },
        body: makeForm(PNG()),
      }),
    );
    expect(resFail.status).toBe(500);
    expect((await jsonOf(resFail)).error).toBe('上传失败');
  });
});

/* ============================================================
 * api/sw（2S）——Service Worker 脚本文本直出
 * ============================================================ */
describe('api/sw W19 直出臂', () => {
  it('GET：SW 脚本文本 + no-store 头 + 关键锚段在册', async () => {
    const res = await swGET();
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).toContain('AI智能搜索平台 Service Worker');
    expect(text).toContain('ai-search-app-v1.0.0');
    expect(text).toContain('/api/test-offline'); // 离线兜底路由在册
    expect(res.headers.get('Content-Type')).toContain('application/javascript');
    expect(res.headers.get('Cache-Control')).toContain('no-cache');
  });
});

/* ============================================================
 * api/test-offline（12S）——GET 1s 延迟链（fake timers 推进）+ POST 双臂 + catch
 * ============================================================ */
describe('api/test-offline W19 全臂', () => {
  it('GET：fake timers 推进 1s → 200 离线测试数据 + 缓存头', async () => {
    vi.useFakeTimers();
    const p = testOfflineGET(NX_REQ('http://localhost/api/test-offline'));
    await vi.advanceTimersByTimeAsync(1100);
    const res = await p;
    expect(res.status).toBe(200);
    const body = await jsonOf(res);
    expect(body.message).toBe('离线测试数据');
    expect(body.offline).toBe(false);
    const data = body.data as { searchResults: unknown[]; suggestions: string[]; stats: Record<string, unknown> };
    expect(data.searchResults).toHaveLength(3);
    expect(data.suggestions).toHaveLength(4);
    expect(data.stats.totalResults).toBe(1247);
    expect(res.headers.get('Cache-Control')).toContain('max-age=300');
  });

  it('POST 带查询：处理回显 query', async () => {
    const res = await testOfflinePOST(JSON_REQ('http://localhost/api/test-offline', { query: '三维检索' }));
    expect(res.status).toBe(200);
    const body = await jsonOf(res);
    expect(body.success).toBe(true);
    const data = body.data as { id: string; query: string; results: string; processed: boolean };
    expect(data.query).toBe('三维检索');
    expect(data.results).toBe('处理查询: 三维检索');
    expect(data.processed).toBe(true);
    expect(data.id).toMatch(/^offline-/);
  });

  it('POST 无查询：默认查询回退', async () => {
    const res = await testOfflinePOST(JSON_REQ('http://localhost/api/test-offline', {}));
    const body = await jsonOf(res);
    const data = body.data as { query: string; results: string };
    expect(data.query).toBe('默认查询');
    expect(data.results).toBe('默认处理结果');
  });

  it('POST 非法 JSON → 400 离线数据处理失败', async () => {
    const res = await testOfflinePOST(
      new Request('http://localhost/api/test-offline', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{broken',
      }),
    );
    expect(res.status).toBe(400);
    const body = await jsonOf(res);
    expect(body.success).toBe(false);
    expect(body.error).toBe('离线数据处理失败');
  });
});

/* ============================================================
 * api/ai/recommendations（13S）——校验链四臂 + 成功链
 * ============================================================ */
describe('api/ai/recommendations W19 全臂', () => {
  it('缺 userId → withErrorHandling 兜底 500 + MISSING_USER_ID', async () => {
    const res = await recPOST(JSON_REQ('http://localhost/api/ai/recommendations', { type: 'content' }));
    expect(res.status).toBe(500);
    const body = await jsonOf(res);
    expect(body.handled).toBe(true);
    expect(body.code).toBe('MISSING_USER_ID');
    expect(recControl.getRecommendations).not.toHaveBeenCalled();
  });

  it('缺 type → MISSING_TYPE', async () => {
    const res = await recPOST(JSON_REQ('http://localhost/api/ai/recommendations', { userId: 'u1' }));
    expect(res.status).toBe(500);
    expect((await jsonOf(res)).code).toBe('MISSING_TYPE');
  });

  it('非法 type → INVALID_TYPE', async () => {
    const res = await recPOST(JSON_REQ('http://localhost/api/ai/recommendations', { userId: 'u1', type: 'bogus' }));
    expect(res.status).toBe(500);
    expect((await jsonOf(res)).code).toBe('INVALID_TYPE');
  });

  it('非法 algorithm → INVALID_ALGORITHM', async () => {
    const res = await recPOST(
      JSON_REQ('http://localhost/api/ai/recommendations', {
        userId: 'u1',
        type: 'content',
        options: { algorithm: 'quantum' },
      }),
    );
    expect(res.status).toBe(500);
    expect((await jsonOf(res)).code).toBe('INVALID_ALGORITHM');
    expect(recControl.getRecommendations).not.toHaveBeenCalled();
  });

  it('合法 algorithm 白名单直驱 + 成功链：engine 结果透传', async () => {
    const res = await recPOST(
      JSON_REQ('http://localhost/api/ai/recommendations', {
        userId: 'u-w19',
        type: 'tool',
        options: { algorithm: 'hybrid', limit: 5 },
      }),
    );
    expect(res.status).toBe(200);
    const body = await jsonOf(res);
    expect(body.success).toBe(true);
    expect((body.data as { items: unknown[] }).items).toHaveLength(1);
    expect(recControl.getRecommendations).toHaveBeenCalledWith('u-w19', 'tool', { algorithm: 'hybrid', limit: 5 });
  });

  it('POST 非法 JSON → withErrorHandling 兜底 500（SyntaxError 转手）', async () => {
    const res = await recPOST(
      new Request('http://localhost/api/ai/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{nope',
      }),
    );
    expect(res.status).toBe(500);
    expect((await jsonOf(res)).handled).toBe(true);
  });
});

/* ============================================================
 * api/ai/user-action（13S）——校验链四臂 + 成功链
 * ============================================================ */
describe('api/ai/user-action W19 全臂', () => {
  it('缺 userId → MISSING_USER_ID', async () => {
    const res = await userActionPOST(JSON_REQ('http://localhost/api/ai/user-action', { itemId: 'i1', actionType: 'view' }));
    expect(res.status).toBe(500);
    expect((await jsonOf(res)).code).toBe('MISSING_USER_ID');
    expect(recControl.recordUserAction).not.toHaveBeenCalled();
  });

  it('缺 itemId → MISSING_ITEM_ID', async () => {
    const res = await userActionPOST(JSON_REQ('http://localhost/api/ai/user-action', { userId: 'u1', actionType: 'view' }));
    expect(res.status).toBe(500);
    expect((await jsonOf(res)).code).toBe('MISSING_ITEM_ID');
  });

  it('缺 actionType → MISSING_ACTION_TYPE', async () => {
    const res = await userActionPOST(JSON_REQ('http://localhost/api/ai/user-action', { userId: 'u1', itemId: 'i1' }));
    expect(res.status).toBe(500);
    expect((await jsonOf(res)).code).toBe('MISSING_ACTION_TYPE');
  });

  it('非法 actionType → INVALID_ACTION_TYPE', async () => {
    const res = await userActionPOST(
      JSON_REQ('http://localhost/api/ai/user-action', { userId: 'u1', itemId: 'i1', actionType: 'teleport' }),
    );
    expect(res.status).toBe(500);
    expect((await jsonOf(res)).code).toBe('INVALID_ACTION_TYPE');
    expect(recControl.recordUserAction).not.toHaveBeenCalled();
  });

  it('成功链：recordUserAction 收全字段（timestamp Date.now 注入 + context/weight 透传）', async () => {
    const spy = vi.spyOn(Date, 'now').mockReturnValue(1700000019);
    const res = await userActionPOST(
      JSON_REQ('http://localhost/api/ai/user-action', {
        userId: 'u-w19',
        itemId: 'tool-9',
        actionType: 'favorite',
        context: { page: '/tools' },
        weight: 2.5,
      }),
    );
    spy.mockRestore();
    expect(res.status).toBe(200);
    const body = await jsonOf(res);
    expect(body.success).toBe(true);
    expect(body.message).toBe('用户行为记录成功');
    expect(recControl.recordUserAction).toHaveBeenCalledWith({
      userId: 'u-w19',
      itemId: 'tool-9',
      actionType: 'favorite',
      timestamp: 1700000019,
      context: { page: '/tools' },
      weight: 2.5,
    });
  });

  it('POST 非法 JSON → 兜底 500', async () => {
    const res = await userActionPOST(
      new Request('http://localhost/api/ai/user-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: 'not-json',
      }),
    );
    expect(res.status).toBe(500);
    expect((await jsonOf(res)).handled).toBe(true);
  });
});

/* ============================================================
 * api/ai/image/analyze（18S）——formData 校验链 + 成功链
 * ============================================================ */
describe('api/ai/image/analyze W19 全臂', () => {
  const makeForm = (image?: File, analysisType?: string, options?: string) => {
    const fd = new FormData();
    if (image) fd.set('image', image);
    if (analysisType !== undefined) fd.set('analysisType', analysisType);
    if (options !== undefined) fd.set('options', options);
    return fd;
  };
  const IMG = () => new File([new Uint8Array(8)], 'x.png', { type: 'image/png' });

  it('options 非法 JSON → INVALID_OPTIONS', async () => {
    const res = await imageAnalyzePOST(
      new Request('http://localhost/api/ai/image/analyze', {
        method: 'POST',
        body: makeForm(IMG(), 'ocr', '{bad'),
      }),
    );
    expect(res.status).toBe(500);
    expect((await jsonOf(res)).code).toBe('INVALID_OPTIONS');
    expect(imageControl.analyzeImage).not.toHaveBeenCalled();
  });

  it('缺 image → MISSING_IMAGE', async () => {
    const res = await imageAnalyzePOST(
      new Request('http://localhost/api/ai/image/analyze', {
        method: 'POST',
        body: makeForm(undefined, 'ocr'),
      }),
    );
    expect(res.status).toBe(500);
    expect((await jsonOf(res)).code).toBe('MISSING_IMAGE');
  });

  it('缺 analysisType → MISSING_ANALYSIS_TYPE', async () => {
    const res = await imageAnalyzePOST(
      new Request('http://localhost/api/ai/image/analyze', { method: 'POST', body: makeForm(IMG()) }),
    );
    expect(res.status).toBe(500);
    expect((await jsonOf(res)).code).toBe('MISSING_ANALYSIS_TYPE');
  });

  it('非法 analysisType → INVALID_ANALYSIS_TYPE', async () => {
    const res = await imageAnalyzePOST(
      new Request('http://localhost/api/ai/image/analyze', {
        method: 'POST',
        body: makeForm(IMG(), 'telepathy'),
      }),
    );
    expect(res.status).toBe(500);
    expect((await jsonOf(res)).code).toBe('INVALID_ANALYSIS_TYPE');
  });

  it('成功链：合法 options JSON 直驱 engine + 结果透传', async () => {
    const res = await imageAnalyzePOST(
      new Request('http://localhost/api/ai/image/analyze', {
        method: 'POST',
        body: makeForm(IMG(), 'object_detection', '{"threshold":0.5}'),
      }),
    );
    expect(res.status).toBe(200);
    const body = await jsonOf(res);
    expect(body.success).toBe(true);
    expect((body.data as { objects: string[] }).objects).toEqual(['cat']);
    expect(imageControl.analyzeImage).toHaveBeenCalledTimes(1);
    const [, typeArg, optionsArg] = imageControl.analyzeImage.mock.calls[0];
    expect(typeArg).toBe('object_detection');
    expect(optionsArg).toEqual({ threshold: 0.5 });
  });
});

/* ============================================================
 * api/ai/image/process（18S）——formData 校验链 + 成功链
 * ============================================================ */
describe('api/ai/image/process W19 全臂', () => {
  const makeForm = (image?: File, processingType?: string, options?: string) => {
    const fd = new FormData();
    if (image) fd.set('image', image);
    if (processingType !== undefined) fd.set('processingType', processingType);
    if (options !== undefined) fd.set('options', options);
    return fd;
  };
  const IMG = () => new File([new Uint8Array(8)], 'y.jpg', { type: 'image/jpeg' });

  it('options 非法 JSON → INVALID_OPTIONS', async () => {
    const res = await imageProcessPOST(
      new Request('http://localhost/api/ai/image/process', {
        method: 'POST',
        body: makeForm(IMG(), 'resize', ']['),
      }),
    );
    expect(res.status).toBe(500);
    expect((await jsonOf(res)).code).toBe('INVALID_OPTIONS');
    expect(imageControl.processImage).not.toHaveBeenCalled();
  });

  it('缺 image → MISSING_IMAGE', async () => {
    const res = await imageProcessPOST(
      new Request('http://localhost/api/ai/image/process', { method: 'POST', body: makeForm(undefined, 'resize') }),
    );
    expect(res.status).toBe(500);
    expect((await jsonOf(res)).code).toBe('MISSING_IMAGE');
  });

  it('缺 processingType → MISSING_PROCESSING_TYPE', async () => {
    const res = await imageProcessPOST(
      new Request('http://localhost/api/ai/image/process', { method: 'POST', body: makeForm(IMG()) }),
    );
    expect(res.status).toBe(500);
    expect((await jsonOf(res)).code).toBe('MISSING_PROCESSING_TYPE');
  });

  it('非法 processingType → INVALID_PROCESSING_TYPE', async () => {
    const res = await imageProcessPOST(
      new Request('http://localhost/api/ai/image/process', {
        method: 'POST',
        body: makeForm(IMG(), 'liquefy'),
      }),
    );
    expect(res.status).toBe(500);
    expect((await jsonOf(res)).code).toBe('INVALID_PROCESSING_TYPE');
  });

  it('成功链：processImage 透传 + url 结果', async () => {
    const res = await imageProcessPOST(
      new Request('http://localhost/api/ai/image/process', {
        method: 'POST',
        body: makeForm(IMG(), 'compress', '{"quality":80}'),
      }),
    );
    expect(res.status).toBe(200);
    const body = await jsonOf(res);
    expect((body.data as { url: string }).url).toBe('https://cdn.test/processed.png');
    expect(imageControl.processImage).toHaveBeenCalledWith(
      expect.anything(),
      'compress',
      { quality: 80 },
    );
  });
});

/* ============================================================
 * api/ai/text/analyze（11S）——JSON 校验链 + 成功链
 * ============================================================ */
describe('api/ai/text/analyze W19 全臂', () => {
  it('缺 text → MISSING_TEXT', async () => {
    const res = await textAnalyzePOST(JSON_REQ('http://localhost/api/ai/text/analyze', { analysisType: 'sentiment' }));
    expect(res.status).toBe(500);
    expect((await jsonOf(res)).code).toBe('MISSING_TEXT');
    expect(textControl.analyzeText).not.toHaveBeenCalled();
  });

  it('缺 analysisType → MISSING_ANALYSIS_TYPE', async () => {
    const res = await textAnalyzePOST(JSON_REQ('http://localhost/api/ai/text/analyze', { text: '你好世界' }));
    expect(res.status).toBe(500);
    expect((await jsonOf(res)).code).toBe('MISSING_ANALYSIS_TYPE');
  });

  it('非法 analysisType → INVALID_ANALYSIS_TYPE', async () => {
    const res = await textAnalyzePOST(
      JSON_REQ('http://localhost/api/ai/text/analyze', { text: '你好', analysisType: 'alchemy' }),
    );
    expect(res.status).toBe(500);
    expect((await jsonOf(res)).code).toBe('INVALID_ANALYSIS_TYPE');
  });

  it('成功链：analyzeText 三参透传 + 结果', async () => {
    const res = await textAnalyzePOST(
      JSON_REQ('http://localhost/api/ai/text/analyze', {
        text: '今天心情很好',
        analysisType: 'sentiment',
        options: { lang: 'zh' },
      }),
    );
    expect(res.status).toBe(200);
    const body = await jsonOf(res);
    expect((body.data as { sentiment: string }).sentiment).toBe('positive');
    expect(textControl.analyzeText).toHaveBeenCalledWith('今天心情很好', 'sentiment', { lang: 'zh' });
  });
});

/* ============================================================
 * api/ai/text/generate（11S）——JSON 校验链 + 成功链
 * ============================================================ */
describe('api/ai/text/generate W19 全臂', () => {
  it('缺 prompt → MISSING_PROMPT', async () => {
    const res = await textGeneratePOST(JSON_REQ('http://localhost/api/ai/text/generate', { generationType: 'article' }));
    expect(res.status).toBe(500);
    expect((await jsonOf(res)).code).toBe('MISSING_PROMPT');
    expect(textControl.generateText).not.toHaveBeenCalled();
  });

  it('缺 generationType → MISSING_GENERATION_TYPE', async () => {
    const res = await textGeneratePOST(JSON_REQ('http://localhost/api/ai/text/generate', { prompt: '写一首诗' }));
    expect(res.status).toBe(500);
    expect((await jsonOf(res)).code).toBe('MISSING_GENERATION_TYPE');
  });

  it('非法 generationType → INVALID_GENERATION_TYPE', async () => {
    const res = await textGeneratePOST(
      JSON_REQ('http://localhost/api/ai/text/generate', { prompt: '写一首诗', generationType: 'haiku-plus' }),
    );
    expect(res.status).toBe(500);
    expect((await jsonOf(res)).code).toBe('INVALID_GENERATION_TYPE');
  });

  it('成功链：generateText 三参透传 + tokens 结果', async () => {
    const res = await textGeneratePOST(
      JSON_REQ('http://localhost/api/ai/text/generate', {
        prompt: '写一首诗',
        generationType: 'code',
        options: { temperature: 0.7 },
      }),
    );
    expect(res.status).toBe(200);
    const body = await jsonOf(res);
    expect((body.data as { text: string }).text).toBe('generated-text');
    expect(textControl.generateText).toHaveBeenCalledWith('写一首诗', 'code', { temperature: 0.7 });
  });
});
