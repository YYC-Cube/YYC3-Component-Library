/**
 * @file routes-deep-w38.test.ts
 * @description 批次③W38 波长目标④——api 另档抽采三路由直测深化（W5 冒烟
 *   仅状态码区间，本批 data payload/实参/分支臂全锁）：
 *   【code-analysis 8.51S】analyzeCode 五规则全采样（function-length 长行/
 *   no-console 列号锁/TODO-FIXME info 档/no-hardcoded-strings 20+字符阈值/
 *   complex-condition 50+字符阈值）+metrics 公式锁（linesOfCode/complexity
 *   min(LOC/10+issues,20)/maintainability max(100-2c-i,0)/technicalDebt
 *   major*2/codeSmells warning+suggestion）+score 三档建议（<60 需重构/
 *   <80 良好/else 优秀）+complexity>10 与 issues>10 追加建议双臂+400 缺参
 *   双臂+非法 JSON 500。
 *   【performance 31.37S】GET 四动作 data identity 锁（report/memory/
 *   operation_stats 有无 operation/cache_stats 取 report.cacheStats）+
 *   VALIDATION 错误 400 payload（type/userMessage/id）+非 type 错误 500
 *   details 臂+POST 六动作（optimize/clear_cache/process_file size fallback
 *   +缺 file 400+无 data 500/batch_optimize_images id·size fallback+format
 *   实参+totals 汇总/preload_resources 合法·非法/unknown 400）+非法 JSON。
 *   【deployment/environments 22.80S】GET 全量 payload 锁+POST 部署真链
 *   （Math.random 锚定 success 臂——logs 8 条+env 状态回写 version/branch/
 *   duration 界）+rollback 臂（logs 3 条+rollback-* id+version 写回）+
 *   缺参 400+未知名双臂（deploy 500『环境不存在』/rollback 404）+PUT 健康检
 *   查 healthy/warning 双臂（checks[0] pass/fail+metrics 回写）+404+非法
 *   JSON 500 双面。
 *   手法库复用：断链共享虚拟桩 union mock 单注册（W5 登记铁律——
 *   performance-optimizer+error-handler 同桩并入唯一 factory）+Math.random
 *   spy 锚定（随机路径确定性臂）+Request 直驱（W5 同式）。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

/* ── 断链共享桩 union mock（单注册铁律：performance-optimizer+error-handler
 *   两断链共享同一虚拟桩 ID，具名面并入唯一 factory——W5 同约束） ── */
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

import { POST as codeAnalysisPost } from '../code-analysis/route';
import { GET as perfGet, POST as perfPost } from '../performance/route';
import { GET as envGet, POST as envPost, PUT as envPut } from '../deployment/environments/route';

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
  perfCtl.report = vi.fn(() => ({ cacheStats: { hits: 7, misses: 3 }, uptimeMs: 4200 }));
  perfCtl.memory = vi.fn(() => ({ used: 512, total: 1024 }));
  perfCtl.stats = vi.fn(() => ({ operation: 'render', p50: 12, p99: 88 }));
  perfCtl.autoOptimize = vi.fn(async () => ({ optimized: 4, reclaimed: '128MB' }));
  perfCtl.clearCache = vi.fn();
  perfCtl.preload = vi.fn(async () => {});
  perfCtl.createError = vi.fn(
    (type: string, userMessage: string, context: unknown, severity: string) => ({
      type,
      userMessage,
      id: 'err-w38',
      context,
      severity,
    }),
  );
});

afterEach(() => {
  vi.restoreAllMocks();
});

/* ══════════════ code-analysis 深化 ══════════════ */

describe('ai W38 · api/code-analysis 直测深化', () => {
  it('五规则全采样：rule/line/column/type/severity/suggestion 全锁', async () => {
    const sample = [
      `function longFunction() { /* ${'x'.repeat(70)} */ return 1 }`, // L1 长行+function → function-length
      'console.log("debug");', // L2 → no-console（column=indexOf+1=1）
      '// TODO: 待实现校验', // L3 → todo-check info 档
      'const longStr = "这一段字符串超过二十个字符用于触发硬编码检查规则";', // L4 → no-hardcoded-strings
      'if (aVeryLongCondition && anotherVeryLongCondition && thirdVeryLongCondition) { work(); }', // L5 → complex-condition
    ].join('\n');
    const res = await codeAnalysisPost(req('/api/code-analysis', { method: 'POST', body: JSON.stringify({ code: sample, language: 'typescript' }) }));
    expect(res.status).toBe(200);
    const { success, data } = await body(res);
    expect(success).toBe(true);
    const issues = (data as Record<string, unknown>).issues as Array<Record<string, unknown>>;
    expect(issues).toHaveLength(5);
    expect(issues.map((i) => i.rule)).toEqual([
      'function-length', 'no-console', 'todo-check', 'no-hardcoded-strings', 'complex-condition',
    ]);
    expect(issues.map((i) => i.line)).toEqual([1, 2, 3, 4, 5]);
    expect(issues[1].column).toBe(1); // indexOf('console.log')+1
    expect(issues[0]).toMatchObject({ type: 'warning', severity: 'minor', suggestion: '将长函数拆分为多个小函数' });
    expect(issues[2]).toMatchObject({ type: 'info', severity: 'info' });
    expect(issues[2].suggestion).toBeUndefined(); // todo 无 suggestion
    expect(issues[3]).toMatchObject({ type: 'suggestion', severity: 'minor' });
    expect(issues[4]).toMatchObject({ type: 'warning', severity: 'major', suggestion: '将复杂条件拆分为多个简单条件或提取为函数' });
  });

  it('metrics 公式锁+score 70 良好档建议（L121-122/L137/L142-143）', async () => {
    const sample = [
      `function longFunction() { /* ${'x'.repeat(70)} */ return 1 }`,
      'console.log("debug");',
      '// TODO: 待实现校验',
      'const longStr = "这一段字符串超过二十个字符用于触发硬编码检查规则";',
      'if (aVeryLongCondition && anotherVeryLongCondition && thirdVeryLongCondition) { work(); }',
    ].join('\n');
    const res = await codeAnalysisPost(req('/api/code-analysis', { method: 'POST', body: JSON.stringify({ code: sample, language: 'typescript' }) }));
    const { data } = await body(res);
    const d = data as Record<string, any>;
    // issues=5 LOC=5 → complexity=min(floor(5/10)+5,20)=5；maintainability=max(100-10-5,0)=85
    expect(d.metrics).toEqual({
      complexity: 5,
      maintainabilityIndex: 85,
      technicalDebt: 2, // major×1 ×2
      codeSmells: 4, // warning×3+suggestion×1
      duplicateLines: 0,
      linesOfCode: 5,
    });
    expect(d.score).toBe(70); // max(100-25-5,0)
    expect(d.suggestions).toEqual(['代码质量良好，但还有改进空间']); // 60≤70<80 档；complexity/issues 未越限
  });

  it('优秀档：零 issue 满分+建议单条（L144-145 else 臂）', async () => {
    const res = await codeAnalysisPost(req('/api/code-analysis', { method: 'POST', body: JSON.stringify({ code: 'const a = 1\nconst b = 2', language: 'javascript' }) }));
    const { data } = await body(res);
    const d = data as Record<string, any>;
    expect(d.score).toBe(100);
    expect(d.metrics.complexity).toBe(0);
    expect(d.metrics.linesOfCode).toBe(2);
    expect(d.suggestions).toEqual(['代码质量优秀，继续保持']);
  });

  it('需重构档+complexity>10+issues>10 追加建议双臂（L140-141/L148-154）', async () => {
    const sample = Array.from({ length: 15 }, (_, i) => `console.log("line ${i}");`).join('\n');
    const res = await codeAnalysisPost(req('/api/code-analysis', { method: 'POST', body: JSON.stringify({ code: sample, language: 'javascript' }) }));
    const { data } = await body(res);
    const d = data as Record<string, any>;
    // issues=15 LOC=15 → complexity=min(1+15,20)=16>10；score=max(100-75-16,0)=9
    expect(d.metrics.complexity).toBe(16);
    expect(d.score).toBe(9);
    expect(d.metrics.technicalDebt).toBe(0); // 无 major
    expect(d.metrics.codeSmells).toBe(15);
    expect(d.suggestions).toEqual([
      '代码质量需要重点改进，建议重构',
      '降低代码复杂度，考虑使用设计模式',
      '修复现有问题，提高代码健壮性',
    ]);
  });

  it('400 缺参双臂+非法 JSON 500（L168-172/L183-189）', async () => {
    const noCode = await codeAnalysisPost(req('/api/code-analysis', { method: 'POST', body: JSON.stringify({ language: 'ts' }) }));
    expect(noCode.status).toBe(400);
    expect((await body(noCode)).error).toBe('代码和语言参数是必需的');
    const noLang = await codeAnalysisPost(req('/api/code-analysis', { method: 'POST', body: JSON.stringify({ code: 'x' }) }));
    expect(noLang.status).toBe(400);
    const bad = await codeAnalysisPost(req('/api/code-analysis', { method: 'POST', body: 'not-json{{' }));
    expect(bad.status).toBe(500);
    expect((await body(bad)).error).toBe('代码分析失败');
  });
});

/* ══════════════ performance 深化 ══════════════ */

describe('ai W38 · api/performance 直测深化', () => {
  it('GET 四动作 data identity 锁（report/memory/operation_stats/cache_stats）', async () => {
    const r1 = await perfGet(req('/api/performance?action=report'));
    expect(r1.status).toBe(200);
    expect(((await body(r1)).data as Record<string, unknown>).uptimeMs).toBe(4200); // report 直通
    const r2 = await perfGet(req('/api/performance?action=memory'));
    expect(((await body(r2)).data as Record<string, unknown>).used).toBe(512);
    const r3 = await perfGet(req('/api/performance?action=operation_stats&operation=render'));
    expect(perfCtl.stats).toHaveBeenCalledWith('render');
    expect(((await body(r3)).data as Record<string, unknown>).p50).toBe(12);
    const r4 = await perfGet(req('/api/performance?action=cache_stats'));
    expect(((await body(r4)).data as Record<string, unknown>)).toEqual({ hits: 7, misses: 3 }); // report.cacheStats 取位
  });

  it('GET 错误臂：operation_stats 缺 operation 400 VALIDATION payload+unknown 400+非 type 500 details', async () => {
    const noOp = await perfGet(req('/api/performance?action=operation_stats'));
    expect(noOp.status).toBe(400);
    const err = (await body(noOp)).error as Record<string, unknown>;
    expect(err).toEqual({ type: 'VALIDATION', message: '操作名称不能为空', id: 'err-w38' });
    const unknown = await perfGet(req('/api/performance?action=does-not-exist'));
    expect(unknown.status).toBe(400);
    expect(((await body(unknown)).error as Record<string, unknown>).message).toBe('不支持的操作: does-not-exist');
    // 非 type 错误（TypeError）→ 500 SYSTEM details 臂
    perfCtl.report = vi.fn(() => {
      throw new TypeError('boom');
    });
    const sys = await perfGet(req('/api/performance?action=report'));
    expect(sys.status).toBe(500);
    const sysErr = (await body(sys)).error as Record<string, unknown>;
    expect(sysErr.type).toBe('SYSTEM');
    expect(sysErr.message).toBe('性能监控查询失败');
    expect(sysErr.details).toBe('boom');
  });

  it('POST optimize/clear_cache/process_file：data 锁+size fallback 双臂+无 data 500', async () => {
    const opt = await perfPost(req('/api/performance', { method: 'POST', body: JSON.stringify({ action: 'optimize' }) }));
    expect(opt.status).toBe(200);
    const optBody = await body(opt);
    expect(optBody.message).toBe('自动优化完成');
    expect((optBody.data as Record<string, unknown>).reclaimed).toBe('128MB');
    const clear = await perfPost(req('/api/performance', { method: 'POST', body: JSON.stringify({ action: 'clear_cache' }) }));
    expect(perfCtl.clearCache).toHaveBeenCalledTimes(1);
    expect((await body(clear)).message).toBe('缓存已清空');
    // process_file：file.size 给定值直通
    const pf = await perfPost(req('/api/performance', { method: 'POST', body: JSON.stringify({ action: 'process_file', data: { file: { name: 'a.bin', size: 2048 } } }) }));
    const pfBody = await body(pf);
    expect(pfBody.message).toBe('文件处理完成');
    expect(pfBody.data).toMatchObject({ processed: true, chunks: 10, totalSize: 2048, processingTime: 2000 });
    // 缺 file → VALIDATION 400
    const noFile = await perfPost(req('/api/performance', { method: 'POST', body: JSON.stringify({ action: 'process_file', data: {} }) }));
    expect(noFile.status).toBe(400);
    expect(((await body(noFile)).error as Record<string, unknown>).message).toBe('文件数据不能为空');
    // 无 data → 解构 TypeError → 500 非 type 臂
    const noData = await perfPost(req('/api/performance', { method: 'POST', body: JSON.stringify({ action: 'process_file' }) }));
    expect(noData.status).toBe(500);
    expect(((await body(noData)).error as Record<string, unknown>).message).toBe('性能优化操作失败');
  });

  it('POST batch_optimize_images：id/size fallback+format 实参+totals 汇总+非法臂', async () => {
    const ok = await perfPost(req('/api/performance', {
      method: 'POST',
      body: JSON.stringify({
        action: 'batch_optimize_images',
        data: { images: [{ id: 'a', size: 1000 }, { size: undefined }], optimizeOptions: { format: 'webp' } },
      }),
    }));
    expect(ok.status).toBe(200);
    const okBody = await body(ok);
    expect(okBody.message).toBe('成功优化 2 张图片');
    const d = okBody.data as Record<string, any>;
    expect(d.images[0]).toEqual({ id: 'a', originalSize: 1000, optimizedSize: 600, compressionRatio: 0.4, format: 'webp' });
    expect(d.images[1].id).toBe(1); // index fallback
    expect(d.images[1].originalSize).toBe(1024000); // size fallback
    expect(d.images[1].format).toBe('webp'); // optimizeOptions 对全量图片共享
    expect(d.totalOriginalSize).toBe(1025000);
    expect(d.totalOptimizedSize).toBe(615000);
    expect(d.averageCompressionRatio).toBe(0.4);
    // images 缺席 / 非数组 → 400 双臂
    const missing = await perfPost(req('/api/performance', { method: 'POST', body: JSON.stringify({ action: 'batch_optimize_images', data: {} }) }));
    expect(missing.status).toBe(400);
    expect(((await body(missing)).error as Record<string, unknown>).message).toBe('图片列表不能为空');
    const notArr = await perfPost(req('/api/performance', { method: 'POST', body: JSON.stringify({ action: 'batch_optimize_images', data: { images: 'x' } }) }));
    expect(notArr.status).toBe(400);
  });

  it('POST preload_resources 合法/非法+unknown 400+非法 JSON 500', async () => {
    const ok = await perfPost(req('/api/performance', { method: 'POST', body: JSON.stringify({ action: 'preload_resources', data: { urls: ['/a.js', '/b.css'] } }) }));
    expect(perfCtl.preload).toHaveBeenCalledWith(['/a.js', '/b.css']);
    expect((await body(ok)).message).toBe('成功预加载 2 个资源');
    const missing = await perfPost(req('/api/performance', { method: 'POST', body: JSON.stringify({ action: 'preload_resources', data: {} }) }));
    expect(missing.status).toBe(400);
    expect(((await body(missing)).error as Record<string, unknown>).message).toBe('资源URL列表不能为空');
    const unknown = await perfPost(req('/api/performance', { method: 'POST', body: JSON.stringify({ action: 'nope' }) }));
    expect(unknown.status).toBe(400);
    const bad = await perfPost(req('/api/performance', { method: 'POST', body: 'xx{' }));
    expect(bad.status).toBe(500);
    expect(((await body(bad)).error as Record<string, unknown>).message).toBe('性能优化操作失败');
  });
});

/* ══════════════ deployment/environments 深化 ══════════════ */

describe('ai W38 · api/deployment/environments 直测深化', () => {
  it('GET 全量 payload 锁：3 环境+2 部署历史+stats 四值', async () => {
    const res = await envGet(req('/api/deployment/environments'));
    expect(res.status).toBe(200);
    const { success, data } = await body(res);
    expect(success).toBe(true);
    const d = data as Record<string, any>;
    expect(d.environments.map((e: { id: string }) => e.id)).toEqual(['dev-001', 'stage-001', 'prod-001']);
    expect(d.environments[2]).toMatchObject({ type: 'production', branch: 'main', instances: 5 });
    expect(d.history).toHaveLength(2);
    expect(d.history[0].deployedBy).toBe('张三');
    expect(d.stats).toEqual({ totalDeployments: 156, successRate: 94.2, averageDuration: 245, deploymentsThisWeek: 12 });
  });

  it('POST 部署真链（random 0.5 锚 success 臂）：logs 8 条+env 状态回写+duration 界', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5); // >0.1 → success
    const res = await envPost(req('/api/deployment/environments', { method: 'POST', body: JSON.stringify({ environmentId: 'dev-001', branch: 'feat/w38', version: 'v9.9.9' }) }));
    expect(res.status).toBe(200);
    const { data } = await body(res);
    const d = data as Record<string, any>;
    expect(d.status).toBe('success');
    expect(String(d.deploymentId)).toMatch(/^deploy-\d+$/);
    expect(d.logs).toHaveLength(8); // 3 头+4 步+1 成功
    expect(d.logs.some((l: string) => l.includes('部署成功'))).toBe(true);
    expect(d.duration).toBeGreaterThanOrEqual(180);
    expect(d.duration).toBeLessThanOrEqual(479);
    expect(d.environment.version).toBe('v9.9.9'); // version 写回
    expect(d.environment.branch).toBe('feat/w38');
    expect(d.environment.status).toBe('healthy');
  });

  it('POST rollback 臂：rollback-* id+logs 3 条+version 写回（L223-253 首采）', async () => {
    const res = await envPost(req('/api/deployment/environments', { method: 'POST', body: JSON.stringify({ environmentId: 'prod-001', branch: 'main', rollback: true, version: 'v1.0.0' }) }));
    expect(res.status).toBe(200);
    const { data } = await body(res);
    const d = data as Record<string, any>;
    expect(String(d.deploymentId)).toMatch(/^rollback-\d+$/);
    expect(d.logs).toHaveLength(3);
    expect(d.logs.some((l: string) => l.includes('回滚成功'))).toBe(true);
    expect(d.duration).toBe(60);
    expect(d.environment.version).toBe('v1.0.0');
    expect(d.environment.status).toBe('healthy');
  });

  it('POST 校验+未知名双臂（deploy 500『环境不存在』/rollback 404）+非法 JSON', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const missing = await envPost(req('/api/deployment/environments', { method: 'POST', body: JSON.stringify({ environmentId: 'dev-001' }) }));
    expect(missing.status).toBe(400);
    expect((await body(missing)).error).toBe('环境ID和分支参数是必需的');
    // deploy 未知名 → performDeployment throw → catch 500（L144-145→L264-269）
    const ghost = await envPost(req('/api/deployment/environments', { method: 'POST', body: JSON.stringify({ environmentId: 'ghost', branch: 'x' }) }));
    expect(ghost.status).toBe(500);
    expect((await body(ghost)).error).toBe('环境不存在');
    // rollback 未知名 → 404（L226-231）
    const ghostRollback = await envPost(req('/api/deployment/environments', { method: 'POST', body: JSON.stringify({ environmentId: 'ghost', branch: 'x', rollback: true }) }));
    expect(ghostRollback.status).toBe(404);
    expect((await body(ghostRollback)).error).toBe('环境不存在');
    // 非法 JSON → SyntaxError 为 Error 实例 → catch 回传 error.message（L267 实参臂）
    const bad = await envPost(req('/api/deployment/environments', { method: 'POST', body: 'xx{' }));
    expect(bad.status).toBe(500);
    expect(String((await body(bad)).error)).toMatch(/JSON/);
  });

  it('PUT 健康检查 healthy/warning 双臂（checks[0] pass/fail+metrics 回写）+404+非法 JSON', async () => {
    // healthy 臂（0.5>0.2）
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const ok = await envPut(req('/api/deployment/environments', { method: 'PUT', body: JSON.stringify({ environmentId: 'stage-001' }) }));
    expect(ok.status).toBe(200);
    const okBody = await body(ok);
    const okD = (okBody.data as Record<string, any>).environment;
    expect(okD.status).toBe('healthy');
    const checks = (okBody.data as Record<string, any>).healthCheck.checks;
    expect(checks[0]).toEqual({ name: '服务可用性', status: 'pass' });
    expect(checks[1]).toEqual({ name: '数据库连接', status: 'pass' });
    expect(checks[2]).toEqual({ name: 'API响应', status: 'pass' });
    expect(checks[3].status).toBe('pass'); // stage memory 72<80
    expect(okD.metrics.responseTime).toBeGreaterThanOrEqual(50);
    // warning 臂（0.1≤0.2）
    vi.spyOn(Math, 'random').mockReturnValue(0.1);
    const warn = await envPut(req('/api/deployment/environments', { method: 'PUT', body: JSON.stringify({ environmentId: 'dev-001' }) }));
    const warnBody = await body(warn);
    expect((warnBody.data as Record<string, any>).environment.status).toBe('warning');
    expect((warnBody.data as Record<string, any>).healthCheck.checks[0]).toEqual({ name: '服务可用性', status: 'fail' });
    expect((warnBody.data as Record<string, any>).healthCheck.checks[2]).toEqual({ name: 'API响应', status: 'warn' });
    // 未知名 → 404
    const ghost = await envPut(req('/api/deployment/environments', { method: 'PUT', body: JSON.stringify({ environmentId: 'ghost' }) }));
    expect(ghost.status).toBe(404);
    expect((await body(ghost)).error).toBe('环境不存在');
    // 非法 JSON → 500『健康检查失败』
    const bad = await envPut(req('/api/deployment/environments', { method: 'PUT', body: 'xx{' }));
    expect(bad.status).toBe(500);
    expect((await body(bad)).error).toBe('健康检查失败');
  });
});
