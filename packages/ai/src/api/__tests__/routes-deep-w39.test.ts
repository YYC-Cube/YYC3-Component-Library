/**
 * @file routes-deep-w39.test.ts
 * @description 批次③W39 波长目标④②——api 另档残余复核续采（W38 已采三件
 *   后的残臂盘点）：
 *   【deployment/environments 80B+94.73S】部署失败臂首采（Math.random≤0.1
 *   锚定——status failed+logs 9 条含构建错误双行+duration 缺席+env 状态不
 *   回写）+deploy 无版本 fallback 双臂（L154 logs 'latest'+L171 v1.2.x 随
 *   机版）+rollback 无版本 fallback（L240 'v1.2.0'）。死臂登记：L267 非
 *   Error 臂（两处 throw 均为 Error 实例——performDeployment 显式 throw+
 *   request.json() SyntaxError，结构性不可达）+L308 内存 warn 臂（三个
 *   mock 环境内存 45/72/58 全 <80 且无回写路径）。
 *   【performance 91.48B 残臂】file.size 缺省 fallback（L127 1024000）+
 *   batch_optimize_images 无 optimizeOptions → jpeg 默认（L150 ?.+|| 双兜
 *   底）+GET/POST 非 Error throw → 500 '未知错误' details 臂（L80/L213——
 *   字符串 throw 跳过 type-in 400 门）。
 *   【code-analysis 全清登记】W38 五规则+公式+三档建议+400/500 全锁后
 *   istanbul 100S/100B/100F——本波零残余，登记收官不再采。
 *   手法库复用：断链共享虚拟桩 union mock 单注册（W38 同厂）+Math.random
 *   spy 锚定（W38 同式）+Request 直驱（W5 同式）。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

/* ── 断链共享桩 union mock（单注册铁律：performance-optimizer+error-handler
 *   两断链共享同一虚拟桩 ID——W38 同厂） ── */
const perfCtl = vi.hoisted(() => ({
  report: null as unknown as ReturnType<typeof vi.fn>,
  memory: null as unknown as ReturnType<typeof vi.fn>,
  stats: null as unknown as ReturnType<typeof vi.fn>,
  autoOptimize: null as unknown as ReturnType<typeof vi.fn>,
  clearCache: null as unknown as ReturnType<typeof vi.fn>,
  preload: null as unknown as ReturnType<typeof vi.fn>,
  createError: null as unknown as ReturnType<typeof vi.fn>,
}));

vi.mock('@/lib/performance-optimizer', () => ({
  PerformanceOptimizer: {
    getPerformanceReport: (...a: unknown[]) => perfCtl.report(...(a as [])),
    getMemoryUsage: (...a: unknown[]) => perfCtl.memory(...(a as [])),
    getOperationStats: (...a: unknown[]) => perfCtl.stats(...(a as [])),
    autoOptimize: (...a: unknown[]) => perfCtl.autoOptimize(...(a as [])),
    clearCache: (...a: unknown[]) => perfCtl.clearCache(...(a as [])),
    preloadResources: (...a: unknown[]) => perfCtl.preload(...(a as [])),
  },
  // —— union：error-handler 具名面（同桩覆盖） ——
  EnhancedErrorHandler: {
    createError: (...a: unknown[]) => perfCtl.createError(...(a as [])),
  },
  ErrorType: { VALIDATION: 'VALIDATION', NETWORK: 'NETWORK', SYSTEM: 'SYSTEM' },
  ErrorSeverity: { LOW: 'LOW', MEDIUM: 'MEDIUM', HIGH: 'HIGH' },
}));

import { GET as perfGet, POST as perfPost } from '../performance/route';
import { POST as envPost, PUT as envPut } from '../deployment/environments/route';

const req = (path: string, init?: RequestInit) =>
  new Request(`http://localhost:3000${path}`, init) as never;

async function body(res: Response): Promise<Record<string, unknown>> {
  try {
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  perfCtl.report = vi.fn(() => ({ cacheStats: { hits: 1, misses: 1 } }));
  perfCtl.memory = vi.fn(() => ({ used: 1, total: 2 }));
  perfCtl.stats = vi.fn(() => ({}));
  perfCtl.autoOptimize = vi.fn(async () => ({}));
  perfCtl.clearCache = vi.fn();
  perfCtl.preload = vi.fn(async () => {});
  perfCtl.createError = vi.fn(
    (type: string, userMessage: string, context: unknown, severity: string) => ({
      type,
      userMessage,
      id: 'err-w39',
      context,
      severity,
    }),
  );
});

afterEach(() => {
  vi.restoreAllMocks();
});

/* ══════════════ deployment/environments 失败臂+版本 fallback ══════════════ */

describe('ai W39 · api/deployment/environments 失败臂+fallback 残采', () => {
  it('部署失败臂（random 0.05≤0.1）：status failed+logs 9 条（3 头+4 步+2 败）+duration 缺席', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.05); // ≤0.1 → else 臂首采
    const res = await envPost(req('/api/deployment/environments', { method: 'POST', body: JSON.stringify({ environmentId: 'dev-001', branch: 'feat/w39', version: 'v9.9.8' }) }));
    expect(res.status).toBe(200);
    const { data } = await body(res);
    const d = data as Record<string, any>;
    expect(d.status).toBe('failed');
    expect(String(d.deploymentId)).toMatch(/^deploy-\d+$/);
    expect(d.logs).toHaveLength(9); // 3 头+4 步+失败双行
    expect(d.logs.some((l: string) => l.includes('部署失败：构建错误'))).toBe(true);
    expect(d.logs.some((l: string) => l.includes('错误详情：依赖包冲突'))).toBe(true);
    expect(d.logs.some((l: string) => l.includes('部署成功'))).toBe(false);
    expect(d.duration).toBeUndefined(); // 失败臂无 duration
    // 失败不回写：env 保持 mock 原值（版本/分支写回仅 success 链执行）
    expect(d.environment.version).toBe('v1.2.3-dev');
    expect(d.environment.branch).toBe('develop');
  });

  it('deploy 无版本 fallback 双臂：logs latest+env 随机版 v1.2.x（L154/L171 arm#1）', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.9); // success 链
    const res = await envPost(req('/api/deployment/environments', { method: 'POST', body: JSON.stringify({ environmentId: 'stage-001', branch: 'main' }) }));
    expect(res.status).toBe(200);
    const { data } = await body(res);
    const d = data as Record<string, any>;
    expect(d.status).toBe('success');
    expect(d.logs.some((l: string) => l.endsWith('版本: latest'))).toBe(true); // || 'latest' 兜底
    expect(String(d.environment.version)).toMatch(/^v1\.2\.\d$/); // || 随机 v1.2.x 兜底
    expect(d.environment.status).toBe('healthy');
  });

  it('rollback 无版本 fallback：v1.2.0 写回（L240 arm#1）', async () => {
    const res = await envPost(req('/api/deployment/environments', { method: 'POST', body: JSON.stringify({ environmentId: 'prod-001', branch: 'main', rollback: true }) }));
    expect(res.status).toBe(200);
    const { data } = await body(res);
    const d = data as Record<string, any>;
    expect(String(d.deploymentId)).toMatch(/^rollback-\d+$/);
    expect(d.environment.version).toBe('v1.2.0'); // || 'v1.2.0' 兜底
    expect(d.environment.status).toBe('healthy');
  });

  it('PUT 内存 arm 复核：三 mock 环境 memory 全 <80 → checks[3] 恒 pass（warn 臂死臂登记）', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.9);
    // dev-001 memory 45（全量最低）——仍 pass；warn 臂需 memory≥80 且
    // mockEnvironments 无 ≥80 成员、PUT 亦不回写 memory → 结构性死臂
    const ok = await envPut(req('/api/deployment/environments', { method: 'PUT', body: JSON.stringify({ environmentId: 'dev-001' }) }));
    const checks = ((await body(ok)).data as Record<string, any>).healthCheck.checks;
    expect(checks[3]).toEqual({ name: '内存使用', status: 'pass' });
  });
});

/* ══════════════ performance 残臂 ══════════════ */

describe('ai W39 · api/performance 残臂', () => {
  it('process_file 缺 size → 1024000 fallback（L127 arm#1）', async () => {
    const res = await perfPost(req('/api/performance', { method: 'POST', body: JSON.stringify({ action: 'process_file', data: { file: { name: 'a.bin' } } }) }));
    expect(res.status).toBe(200);
    expect((await body(res)).data).toMatchObject({ processed: true, chunks: 10, totalSize: 1024000, processingTime: 2000 });
  });

  it('batch_optimize_images 无 optimizeOptions → jpeg 默认（L150 ?.+|| 双兜底）', async () => {
    const res = await perfPost(req('/api/performance', { method: 'POST', body: JSON.stringify({ action: 'batch_optimize_images', data: { images: [{ id: 'x', size: 100 }] } }) }));
    expect(res.status).toBe(200);
    const d = (await body(res)).data as Record<string, any>;
    expect(d.images[0].format).toBe('jpeg'); // optimizeOptions 缺席 → ?. undefined → || 'jpeg'
  });

  it('GET 非 Error throw → 500 未知错误 details 臂（L80 arm#1）', async () => {
    perfCtl.report = vi.fn(() => {
      throw 'boom-string'; // 非 Error 非 object-with-type → 双门穿透
    });
    const res = await perfGet(req('/api/performance?action=report'));
    expect(res.status).toBe(500);
    const err = (await body(res)).error as Record<string, unknown>;
    expect(err.type).toBe('SYSTEM');
    expect(err.details).toBe('未知错误'); // instanceof Error false 臂
  });

  it('POST 非 Error throw → 500 未知错误 details 臂（L213 arm#1）', async () => {
    perfCtl.autoOptimize = vi.fn(async () => {
      throw 42; // 非 Error
    });
    const res = await perfPost(req('/api/performance', { method: 'POST', body: JSON.stringify({ action: 'optimize' }) }));
    expect(res.status).toBe(500);
    const err = (await body(res)).error as Record<string, unknown>;
    expect(err.type).toBe('SYSTEM');
    expect(err.details).toBe('未知错误');
  });
});
