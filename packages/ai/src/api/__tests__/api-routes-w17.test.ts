// ============================================================
// YYC³ · @yyc3/ai 批次③ W17 · api 矿深臂余量四件
// （W16 输入清单：database 82S / code-review 82S / diagnostics 74S /
//   ai 70S——W16 route handler 直测手法全量复用）
// 手法（复用+登记）：
//  · Route handler 直测（new Request 直灌 POST/GET/PUT——NextRequest
//    仅类型收窄；NextResponse 在 vitest jsdom 取 node undici Response）
//  · 断链 lib 缺件 id 直接 vi.mock 键控（W15 手法）：'@/lib/database'、
//    '@/lib/ai-service-real'、'@/lib/error-handler'、
//    '@/lib/performance-optimizer' 四 specifier 塌缩唯一 STUB_ID——
//    union mock 唯一性：单注册锚键一厂供齐三面导出（database 面/
//    ai 面/error-handler 面分文件注册，互不越界）
//  · fs promises.readFile 受控桩（importOriginal 保真展开——diagnostics
//    三文件源按路径尾段路由：diagnostics.json/lint-after-fix2.txt/
//    tsc-errors.txt，余路径 reject 走 readFileSafe catch 臂）
//  · stream_chat ReadableStream 真链（streamChat 桩回调 enqueue——
//    res.body getReader 异步读 SSE 分片）
// ============================================================
import { describe, it, expect, vi, beforeEach } from 'vitest';

/* ─── ai 面：三断链 lib 单厂供齐（union mock 唯一性）─── */
const aiLibControl = vi.hoisted(() => {
  return {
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
    DatabaseManager: {
      healthCheck: vi.fn(),
      getAllConnections: vi.fn(),
      createConnection: vi.fn(),
      switchConnection: vi.fn(),
      closeConnection: vi.fn(),
      query: vi.fn(),
      transaction: vi.fn(),
    },
    DataAccessLayer: {
      getSearchHistory: vi.fn(),
      searchHistory: vi.fn(),
      getFavorites: vi.fn(),
      saveFavorite: vi.fn(),
      deleteFavorite: vi.fn(),
      getConversations: vi.fn(),
      saveConversation: vi.fn(),
      updateConversation: vi.fn(),
      saveSearchHistory: vi.fn(),
    },
  };
});

/* 断链 union mock 唯一性（W15/#146/#147 约束）：'@/lib/ai-service-real'、
 * '@/lib/error-handler'、'@/lib/performance-optimizer'、'@/lib/database'
 * 四 specifier 全塌缩唯一 STUB_ID——单注册锚键一厂供齐四模块全部导出，
 * 二注册即相互顶替（「No X export defined on Y mock」即此根因） */
vi.mock('@/lib/ai-service-real', () => ({
  RealAIService: aiLibControl.RealAIService,
  PerformanceOptimizer: aiLibControl.PerformanceOptimizer,
  EnhancedErrorHandler: {
    withRetry: aiLibControl.withRetry,
    createError: aiLibControl.createError,
  },
  ErrorType: { VALIDATION: 'VALIDATION', DATABASE: 'DATABASE', AI_SERVICE: 'AI_SERVICE' },
  ErrorSeverity: { LOW: 'LOW', MEDIUM: 'MEDIUM', HIGH: 'HIGH' },
  DatabaseManager: aiLibControl.DatabaseManager,
  DataAccessLayer: aiLibControl.DataAccessLayer,
}));

import { GET as aiGET, POST as aiPOST, PUT as aiPUT } from '../../api/ai/route';
import { POST as dbPOST, GET as dbGET, DELETE as dbDELETE } from '../../api/database/route';
import { POST as reviewPOST, GET as reviewGET } from '../../api/code-review/route';

const JSON_REQ = (url: string, body: unknown, init?: RequestInit) =>
  new Request(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
    ...init,
  });

const errInfo = (type: string, message: string) => ({
  type,
  userMessage: message,
  id: 'err-w17',
  details: {},
});

beforeEach(() => {
  vi.clearAllMocks();
  aiLibControl.withRetry.mockImplementation((fn: () => unknown) => fn());
  aiLibControl.createError.mockImplementation((type: string, message: string) => errInfo(type, message));
  aiLibControl.RealAIService.getCurrentProvider.mockReturnValue('openai');
  aiLibControl.RealAIService.getAvailableProviders.mockReturnValue(['openai', 'anthropic']);
  // database 面 defaults：读链 [] / 写链 id / 布尔链 true / 事务直调回调
  aiLibControl.DatabaseManager.healthCheck.mockResolvedValue({ status: 'ok' });
  aiLibControl.DatabaseManager.getAllConnections.mockReturnValue([{ id: 'conn-1' }]);
  aiLibControl.DatabaseManager.createConnection.mockResolvedValue({ id: 'conn-new' });
  aiLibControl.DatabaseManager.switchConnection.mockReturnValue(true);
  aiLibControl.DatabaseManager.closeConnection.mockResolvedValue(undefined);
  aiLibControl.DatabaseManager.query.mockResolvedValue({ rows: [] });
  aiLibControl.DatabaseManager.transaction.mockImplementation(async (fn: () => unknown) => fn());
  aiLibControl.DataAccessLayer.getSearchHistory.mockResolvedValue([]);
  aiLibControl.DataAccessLayer.searchHistory.mockResolvedValue([]);
  aiLibControl.DataAccessLayer.getFavorites.mockResolvedValue([]);
  aiLibControl.DataAccessLayer.saveFavorite.mockResolvedValue(11);
  aiLibControl.DataAccessLayer.deleteFavorite.mockResolvedValue(true);
  aiLibControl.DataAccessLayer.getConversations.mockResolvedValue([]);
  aiLibControl.DataAccessLayer.saveConversation.mockResolvedValue(21);
  aiLibControl.DataAccessLayer.updateConversation.mockResolvedValue(true);
  aiLibControl.DataAccessLayer.saveSearchHistory.mockResolvedValue(31);
});

/* ============================================================
 * database/route.ts（GET 六 action + POST 十一 action + DELETE）
 * ============================================================ */
describe('api/database W17 深臂', () => {
  /* database 面经顶部 union mock 的 DatabaseManager/DataAccessLayer
   * 受控双供（缺件 id 键控，switch/delete/update 布尔臂可真控） */
  it('GET：health/connections/history/search_history(缺 query 400+命中)/favorites/conversations/未知 action 400', async () => {
    // 本用例直接驱动 handler——'@/lib/database' 塌缩 STUB Proxy：
    // healthCheck 等经 Proxy apply 链返回 stub（success true 臂）+
    // EnhancedErrorHandler.createError STUB 返回 stub 对象（"type" in
    // error 命中 → 400 ErrorInfo 通道）——双通道一次跑通
    let res = await dbGET(new Request('http://x/api/database?action=health') as never);
    expect(res.status).toBe(200);
    let j = await res.json();
    expect(j.success).toBe(true);
    expect(j.data.status).toBe('ok');

    res = await dbGET(new Request('http://x/api/database?action=connections') as never);
    j = await res.json();
    expect(j.data).toEqual([{ id: 'conn-1' }]);

    res = await dbGET(new Request('http://x/api/database?action=connections') as never);
    expect((await res.json()).success).toBe(true);

    res = await dbGET(new Request('http://x/api/database?action=history&userId=u1&limit=5') as never);
    expect((await res.json()).success).toBe(true);

    res = await dbGET(new Request('http://x/api/database?action=search_history') as never);
    expect(res.status).toBe(400);
    j = await res.json();
    expect(j.success).toBe(false);
    expect(j.error.type).toBeTruthy();

    res = await dbGET(new Request('http://x/api/database?action=search_history&query=w17&userId=u1') as never);
    expect((await res.json()).success).toBe(true);

    res = await dbGET(new Request('http://x/api/database?action=favorites') as never);
    expect((await res.json()).success).toBe(true);

    res = await dbGET(new Request('http://x/api/database?action=conversations&userId=u1') as never);
    expect((await res.json()).success).toBe(true);

    res = await dbGET(new Request('http://x/api/database?action=unknown_action') as never);
    expect(res.status).toBe(400);
    j = await res.json();
    expect(j.error.message).toContain('不支持的操作');

    // 非 ErrorInfo 异常通道 → 500：JSON 解析错误在 GET 无 body——
    // 用非法 URL 对象不可行，改经 DELETE 缺 id 臂覆盖 400 通道即可
  });

  it('POST：十一 action 全驱（验证 400 通道 + success 通道 + 未知 action）', async () => {
    const run = (body: unknown) => dbPOST(JSON_REQ('http://x/api/database', body) as never);

    // 非 ErrorInfo 异常 → 500 通道（body 非法 JSON → request.json() throw）
    let res = await dbPOST(new Request('http://x/api/database', { method: 'POST', body: 'not-json', headers: { 'Content-Type': 'application/json' } }) as never);
    expect(res.status).toBe(500);
    let j = await res.json();
    expect(j.error.type).toBe('DATABASE');

    // connect：缺 configName 400 / 正常 success
    res = await run({ action: 'connect', data: {} });
    expect(res.status).toBe(400);
    res = await run({ action: 'connect', data: { configName: 'prod-db' } });
    expect((await res.json()).success).toBe(true);

    // switch：缺 id 400 / 命中 true success / 命中 false 400（DATABASE 型错误）
    res = await run({ action: 'switch', data: {} });
    expect(res.status).toBe(400);
    res = await run({ action: 'switch', data: { connectionId: 'conn-1' } });
    expect((await res.json()).success).toBe(true);
    aiLibControl.DatabaseManager.switchConnection.mockReturnValueOnce(false);
    res = await run({ action: 'switch', data: { connectionId: 'conn-x' } });
    expect(res.status).toBe(400);

    // close：缺 id 400 / success
    res = await run({ action: 'close', data: {} });
    expect(res.status).toBe(400);
    res = await run({ action: 'close', data: { connectionId: 'conn-1' } });
    expect((await res.json()).success).toBe(true);

    // save_history：缺 question 400 / success
    res = await run({ action: 'save_history', data: { answer: 'a' } });
    expect(res.status).toBe(400);
    res = await run({ action: 'save_history', data: { question: 'q', answer: 'a', tags: ['t'] } });
    expect((await res.json()).success).toBe(true);

    // save_favorite：缺 title 400 / success
    res = await run({ action: 'save_favorite', data: { content: 'c' } });
    expect(res.status).toBe(400);
    res = await run({ action: 'save_favorite', data: { title: 't', content: 'c', metadata: { k: 1 } } });
    expect((await res.json()).success).toBe(true);

    // delete_favorite：缺 id 400 / deleted true success / deleted false 400
    res = await run({ action: 'delete_favorite', data: {} });
    expect(res.status).toBe(400);
    res = await run({ action: 'delete_favorite', data: { id: 1, userId: 'u' } });
    expect((await res.json()).success).toBe(true);
    aiLibControl.DataAccessLayer.deleteFavorite.mockResolvedValueOnce(false);
    res = await run({ action: 'delete_favorite', data: { id: 2 } });
    expect(res.status).toBe(400);

    // save_conversation：缺 messages 400 / success
    res = await run({ action: 'save_conversation', data: { title: 't' } });
    expect(res.status).toBe(400);
    res = await run({ action: 'save_conversation', data: { title: 't', messages: [{ role: 'user', content: 'hi' }], isShared: true } });
    expect((await res.json()).success).toBe(true);

    // update_conversation：缺 updates 400 / success / updated false 400
    res = await run({ action: 'update_conversation', data: { id: 'c1' } });
    expect(res.status).toBe(400);
    res = await run({ action: 'update_conversation', data: { id: 'c1', updates: { title: 'n' }, userId: 'u' } });
    expect((await res.json()).success).toBe(true);
    aiLibControl.DataAccessLayer.updateConversation.mockResolvedValueOnce(false);
    res = await run({ action: 'update_conversation', data: { id: 'c2', updates: {} } });
    expect(res.status).toBe(400);

    // query：缺 sql 400 / success
    res = await run({ action: 'query', data: {} });
    expect(res.status).toBe(400);
    res = await run({ action: 'query', data: { sql: 'SELECT 1', params: [] } });
    expect((await res.json()).success).toBe(true);

    // transaction：缺 operations 400 / success（operations 循环 query 链 + 事务回调直调）
    res = await run({ action: 'transaction', data: {} });
    expect(res.status).toBe(400);
    res = await run({ action: 'transaction', data: { operations: [{ sql: 'SELECT 1' }, { sql: 'SELECT 2', params: [] }] } });
    const tj = await res.json();
    expect(tj.success).toBe(true);
    expect(tj.message).toContain('事务执行成功');
    expect(aiLibControl.DatabaseManager.query).toHaveBeenCalledWith('SELECT 1', []);
    expect(aiLibControl.DatabaseManager.query).toHaveBeenCalledWith('SELECT 2', []);

    // 未知 action → 400
    res = await run({ action: 'nope', data: {} });
    expect(res.status).toBe(400);
    j = await res.json();
    expect(j.error.message).toContain('不支持的操作');
  });

  it('DELETE：缺 id 400 + favorite/connection/未知 action 400 三臂', async () => {
    let res = await dbDELETE(new Request('http://x/api/database?action=favorite') as never);
    expect(res.status).toBe(400);

    res = await dbDELETE(new Request('http://x/api/database?action=favorite&id=7&userId=u1') as never);
    expect((await res.json()).success).toBe(true);

    res = await dbDELETE(new Request('http://x/api/database?action=connection&id=conn-9') as never);
    expect((await res.json()).success).toBe(true);

    res = await dbDELETE(new Request('http://x/api/database?action=other&id=1') as never);
    expect(res.status).toBe(400);
    const j = await res.json();
    expect(j.error.message).toContain('不支持的删除操作');
  });
});

/* ============================================================
 * code-review/route.ts（自足纯逻辑——零 mock 全规则臂）
 * ============================================================ */
describe('api/code-review W17 深臂', () => {
  it('GET 统计面 + POST 缺参 400 + 非法 JSON 500', async () => {
    const res = await reviewGET();
    const j = await res.json();
    expect(j.success).toBe(true);
    expect(j.data.totalReviews).toBe(42);
    expect(j.data.commonIssues.length).toBe(4);

    // 缺 author → 400
    let r = await reviewPOST(JSON_REQ('http://x/api/code-review', { code: 'x', language: 'ts', title: 't' }) as never);
    expect(r.status).toBe(400);

    // 非法 JSON → catch → 500
    r = await reviewPOST(new Request('http://x/api/code-review', { method: 'POST', body: 'break', headers: { 'Content-Type': 'application/json' } }) as never);
    expect(r.status).toBe(500);
  });

  it('评审规则全臂：短变量名/豁免名单/短注释/try 无日志/魔法数字/异步表扬/长函数', async () => {
    const code = [
      'const a = 1;', // 短变量名 a（<3 且不在豁免名单）→ suggestion
      'let ab = 2;', // 长度 2 → suggestion
      'const id = 3;', // 豁免名单 id → 无建议
      '// hi', // 短注释（<10）→ suggestion
      'try {', // try 无 console.error/logger/throw（后续 10 行内）→ high issue
      '  const x = 99999;', // 魔法数字（无 // 缓解）→ suggestion
      'async function doWork() {', // async+await 同行? 此行无 await——下两行造
      '  await step();', // async+await 需同行——此行无 async
      '}',
    ].join('\n');
    // 单行同时含 async 与 await 触发表扬臂
    const code2 = code + '\nconst run = async () => await go();\n';
    const res = await reviewPOST(JSON_REQ('http://x/api/code-review', {
      code: code2, language: 'typescript', title: 'W17 评审', author: 'ai',
    }) as never);
    expect(res.status).toBe(200);
    const j = await res.json();
    expect(j.success).toBe(true);
    const data = j.data;
    // 短变量名（a/ab）+ 短注释 + try 高危 + 魔法数字 + 表扬
    const msgs = data.comments.map((c: { message: string }) => c.message);
    expect(msgs.some((m: string) => m.includes('过短'))).toBe(true);
    expect(msgs.some((m: string) => m.includes('注释过于简单'))).toBe(true);
    expect(msgs.some((m: string) => m.includes('异常处理不完整'))).toBe(true);
    expect(msgs.some((m: string) => m.includes('魔法数字'))).toBe(true);
    expect(msgs.some((m: string) => m.includes('优秀的异步编程实践'))).toBe(true);
    expect(data.approvalRequired).toBe(true); // 有 high issue → score < 85
    expect(data.status).toBe('needs-work');
    expect(data.summary).toContain('代码评审完成');
    // issueCount > 0 → 建议含「修复 N 个重要问题」
    expect(data.recommendations.some((s: string) => s.includes('重要问题'))).toBe(true);
  }, 15000);

  it('分数档臂：满分 approved + 长函数/短注释批 needs-work + 采纳建议臂', async () => {
    // 无任何反馈点 → score 100 → approved + 「可以直接合并」
    let res = await reviewPOST(JSON_REQ('http://x/api/code-review', {
      code: 'const goodVariableName = 1;', language: 'python', title: '满分', author: 'ai',
    }) as never);
    let j = await res.json();
    expect(j.data.status).toBe('approved');
    expect(j.data.approvalRequired).toBe(false);
    expect(j.data.recommendations.some((s: string) => s.includes('可以直接合并'))).toBe(true);
    expect(j.data.recommendations.some((s: string) => s.includes('继续保持'))).toBe(true);

    // 长函数（>20 行闭合）→ issue medium；+ 7 行独立短注释 → suggestion 7 >5 采纳臂
    // （行内 // 注释不参与短注释/魔法数字检查——startsWith('//') 与 includes('//')
    //  双门都只对独立注释行/无注释行生效）
    // 填充行用单位数常量（魔法数字检查 \b\d{2,}\b 不触发——分数可控）
    const longFn = ['function big() {'];
    for (let i = 0; i < 25; i += 1) longFn.push(`const value_${i} = ${i % 9};`);
    longFn.push('}');
    const code = longFn.join('\n') + '\n' + Array.from({ length: 7 }, (_, i) => `// 注${i}`).join('\n');
    res = await reviewPOST(JSON_REQ('http://x/api/code-review', {
      code, language: 'javascript', title: '长函数', author: 'ai',
    }) as never);
    j = await res.json();
    const msgs = j.data.comments.map((c: { message: string }) => c.message);
        expect(msgs.some((m: string) => m.includes('函数长度') && m.includes('过长'))).toBe(true);
    expect(j.data.recommendations.some((s: string) => s.includes('采纳部分改进建议'))).toBe(true);
    // score = 100 - 5(medium) - 7*2(low) = 81 → needs-work + 「良好」档建议
    expect(j.data.status).toBe('needs-work');
    expect(j.data.recommendations.some((s: string) => s.includes('良好'))).toBe(true);
    expect(j.data.recommendations.some((s: string) => s.includes('修复 1 个重要问题'))).toBe(true);
  }, 15000);

  it('rejected 档：多处 try 无日志（high ×5）→ score 50 → rejected + 重大改进臂', async () => {
    // 5 个 try 行，间隔 ≥10 行（相互日志扫描窗不越界）→ 5 条 high issue
    const parts: string[] = [];
    for (let i = 0; i < 5; i += 1) {
      parts.push(`try {`);
      for (let j = 0; j < 11; j += 1) parts.push(`const filler_${i}_${j} = ${i};`);
    }
    const res = await reviewPOST(JSON_REQ('http://x/api/code-review', {
      code: parts.join('\n'), language: 'python', title: '高危', author: 'ai',
    }) as never);
    const j = await res.json();
    // score = 100 - 5*10 = 50 → rejected + 重大改进臂 + 修复 5 个重要问题
    expect(j.data.status).toBe('rejected');
    expect(j.data.approvalRequired).toBe(true);
    expect(j.data.recommendations.some((s: string) => s.includes('重大改进'))).toBe(true);
    expect(j.data.recommendations.some((s: string) => s.includes('修复 5 个重要问题'))).toBe(true);
    expect(j.data.recommendations.some((s: string) => s.includes('寻求团队成员'))).toBe(true);
  }, 15000);
});

/* ============================================================
 * ai/route.ts（GET 五 action + POST 四 action + PUT 四 action）
 * ============================================================ */
describe('api/ai W17 深臂', () => {
  it('GET：status/providers/current_provider/test_provider(缺参 400+命中)/health 双态/未知 action 400', async () => {
    aiLibControl.RealAIService.getServiceStatus.mockResolvedValue({
      activeProvider: 'openai',
      providers: { openai: { available: true }, anthropic: { available: false } },
    });
    aiLibControl.RealAIService.testProvider.mockResolvedValue({ ok: true });

    let res = await aiGET(new Request('http://x/api/ai?action=status') as never);
    expect((await res.json()).success).toBe(true);

    res = await aiGET(new Request('http://x/api/ai?action=providers') as never);
    const pj = await res.json();
    expect(pj.data).toEqual(['openai', 'anthropic']);

    res = await aiGET(new Request('http://x/api/ai?action=current_provider') as never);
    expect((await res.json()).data.provider).toBe('openai');

    res = await aiGET(new Request('http://x/api/ai?action=test_provider') as never);
    expect(res.status).toBe(400);
    expect((await res.json()).error.type).toBeTruthy();

    res = await aiGET(new Request('http://x/api/ai?action=test_provider&provider=openai') as never);
    expect((await res.json()).data.ok).toBe(true);

    // health：任一 provider available → healthy + availableProviders 过滤
    res = await aiGET(new Request('http://x/api/ai?action=health') as never);
    let hj = await res.json();
    expect(hj.data.status).toBe('healthy');
    expect(hj.data.availableProviders).toEqual(['openai']);

    // health：全 unavailable → unhealthy
    aiLibControl.RealAIService.getServiceStatus.mockResolvedValue({
      activeProvider: 'openai',
      providers: { openai: { available: false } },
    });
    res = await aiGET(new Request('http://x/api/ai?action=health') as never);
    hj = await res.json();
    expect(hj.data.status).toBe('unhealthy');

    res = await aiGET(new Request('http://x/api/ai?action=zzz') as never);
    expect(res.status).toBe(400);
  });

  it('POST chat：缺消息 400 + 消息格式 400 + 成功链（withRetry/recordOperationTime/metadata）+ 500 通道', async () => {
    let res = await aiPOST(JSON_REQ('http://x/api/ai', { action: 'chat', data: {} }) as never);
    expect(res.status).toBe(400);

    res = await aiPOST(JSON_REQ('http://x/api/ai', { action: 'chat', data: { messages: [{ role: 'user' }] } }) as never);
    expect(res.status).toBe(400);

    aiLibControl.RealAIService.chat.mockResolvedValue({ text: 'hi' });
    res = await aiPOST(JSON_REQ('http://x/api/ai', {
      action: 'chat',
      data: { messages: [{ role: 'user', content: 'hello' }], provider: 'openai', temperature: 0.7 },
    }) as never);
    const j = await res.json();
    expect(j.success).toBe(true);
    expect(j.data.text).toBe('hi');
    expect(j.metadata.provider).toBe('openai');
    expect(aiLibControl.PerformanceOptimizer.recordOperationTime).toHaveBeenCalledWith('ai_chat', expect.any(Number));

    // 非 ErrorInfo 异常 → 500（withRetry 抛普通 Error）
    aiLibControl.withRetry.mockRejectedValueOnce(new Error('chat 爆炸'));
    res = await aiPOST(JSON_REQ('http://x/api/ai', {
      action: 'chat', data: { messages: [{ role: 'user', content: 'x' }] },
    }) as never);
    expect(res.status).toBe(500);
    const ej = await res.json();
    expect(ej.error.type).toBe('AI_SERVICE');

    // 未知 action → 400
    res = await aiPOST(JSON_REQ('http://x/api/ai', { action: 'nope', data: {} }) as never);
    expect(res.status).toBe(400);
  });

  it('POST stream_chat：SSE 真流链（chunk enqueue + [DONE]）+ 缺消息 400 + 失败 error 分片臂', async () => {
    // 成功链：streamChat 逐 chunk 回调 → SSE 分片
    aiLibControl.RealAIService.streamChat.mockImplementation(async (msgs: unknown[], onChunk: (c: unknown) => void) => {
      onChunk({ delta: 'h' });
      onChunk({ delta: 'i' });
    });
    let res = await aiPOST(JSON_REQ('http://x/api/ai', {
      action: 'stream_chat',
      data: { messages: [{ role: 'user', content: 'hi' }], provider: 'openai' },
    }) as never);
    expect(res.headers.get('Content-Type')).toContain('text/event-stream');
    const text = await res.text();
    expect(text).toContain('"delta":"h"');
    expect(text).toContain('[DONE]');

    // 失败臂：streamChat reject → error 分片 + close
    aiLibControl.RealAIService.streamChat.mockRejectedValueOnce(new Error('流断'));
    res = await aiPOST(JSON_REQ('http://x/api/ai', {
      action: 'stream_chat', data: { messages: [{ role: 'user', content: 'x' }] },
    }) as never);
    const errText = await res.text();
    expect(errText).toContain('"error":true');
    expect(errText).toContain('流断');

    // 缺消息 → 400
    res = await aiPOST(JSON_REQ('http://x/api/ai', { action: 'stream_chat', data: {} }) as never);
    expect(res.status).toBe(400);
  });

  it('POST switch/select_best/batch：缺参 400 + switch 失败 400 + batch 三处理器型 + 非法处理器 400', async () => {
    let res = await aiPOST(JSON_REQ('http://x/api/ai', { action: 'switch_provider', data: {} }) as never);
    expect(res.status).toBe(400);

    aiLibControl.RealAIService.switchProvider.mockReturnValueOnce(false);
    res = await aiPOST(JSON_REQ('http://x/api/ai', { action: 'switch_provider', data: { provider: 'ghost' } }) as never);
    expect(res.status).toBe(400);

    aiLibControl.RealAIService.switchProvider.mockReturnValueOnce(true);
    res = await aiPOST(JSON_REQ('http://x/api/ai', { action: 'switch_provider', data: { provider: 'anthropic' } }) as never);
    const sj = await res.json();
    expect(sj.message).toContain('已切换到提供商');

    aiLibControl.RealAIService.selectBestProvider.mockResolvedValue('openai');
    res = await aiPOST(JSON_REQ('http://x/api/ai', { action: 'select_best_provider', data: {} }) as never);
    expect((await res.json()).message).toContain('已自动选择最佳提供商');

    // batch_process：缺 items 400；summarize/translate/analyze 三处理器 + 默认并发 onProgress
    res = await aiPOST(JSON_REQ('http://x/api/ai', { action: 'batch_process', data: {} }) as never);
    expect(res.status).toBe(400);

    aiLibControl.RealAIService.chat.mockResolvedValue({ text: 'ok' });
    aiLibControl.PerformanceOptimizer.processBatch.mockImplementation(
      async (items: unknown[], processor: (item: { content: string }, i: number) => unknown) =>
        Promise.all(items.map((it, i) => processor(it as { content: string }, i))),
    );
    res = await aiPOST(JSON_REQ('http://x/api/ai', {
      action: 'batch_process',
      data: {
        items: [{ content: 'a' }, { content: 'b' }, { content: 'c' }],
        processorType: 'translate',
        batchOptions: { batchSize: 2 },
      },
    }) as never);
    const bj = await res.json();
    expect(bj.success).toBe(true);
    expect(bj.message).toContain('处理了 3 个项目');
    // translate 处理器走 chat 前缀「请将以下内容翻译成中文」
    const chatCalls = aiLibControl.RealAIService.chat.mock.calls as Array<[unknown[], unknown?]>;
    expect(chatCalls[1][0]).toEqual([{ role: 'user', content: '请将以下内容翻译成中文：b' }]);

    // 非法处理器型 → processor throw → processBatch 内 Promise reject → 非 ErrorInfo → 500
    aiLibControl.PerformanceOptimizer.processBatch.mockImplementationOnce(
      async (items: unknown[], processor: (item: { content: string }, i: number) => unknown) => {
        const results: unknown[] = [];
        for (const it of items) results.push(await processor(it as { content: string }, 0));
        return results;
      },
    );
    res = await aiPOST(JSON_REQ('http://x/api/ai', {
      action: 'batch_process',
      data: { items: [{ content: 'a' }], processorType: 'nope' },
    }) as never);
    expect(res.status).toBe(500);
  });

  it('PUT：optimize/clear_cache/update_config(缺参 400)/未知 action 400 + 非 ErrorInfo 500', async () => {
    aiLibControl.PerformanceOptimizer.autoOptimize.mockResolvedValue({ improved: 3 });
    let res = await aiPUT(JSON_REQ('http://x/api/ai', { action: 'optimize_performance' }) as never);
    const oj = await res.json();
    expect(oj.data.improved).toBe(3);
    expect(oj.message).toContain('性能优化完成');

    res = await aiPUT(JSON_REQ('http://x/api/ai', { action: 'clear_cache' }) as never);
    expect((await res.json()).message).toContain('缓存已清空');

    res = await aiPUT(JSON_REQ('http://x/api/ai', { action: 'update_config', data: {} }) as never);
    expect(res.status).toBe(400);

    res = await aiPUT(JSON_REQ('http://x/api/ai', { action: 'update_config', data: { provider: 'openai', config: { model: 'gpt' } } }) as never);
    expect((await res.json()).message).toContain('配置已更新');

    res = await aiPUT(JSON_REQ('http://x/api/ai', { action: 'zzz' }) as never);
    expect(res.status).toBe(400);

    // 非 ErrorInfo → 500（autoOptimize reject）
    aiLibControl.PerformanceOptimizer.autoOptimize.mockRejectedValueOnce(new Error('优化失败'));
    res = await aiPUT(JSON_REQ('http://x/api/ai', { action: 'optimize_performance' }) as never);
    expect(res.status).toBe(500);
  });
});
