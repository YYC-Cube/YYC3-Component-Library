/**
 * @file api-routes-w34.test.ts
 * @description 批次③W34 波长臂三——api 矿另档余量抽采（时间盒）：三未触路由
 *   handler 直测（W16 五路由先例+route handler 直测手法）：
 *   ①sw/route GET：service worker 脚本全文字面量响应（Content-Type
 *   application/javascript+Cache-Control no-cache 三头断言+内容标记——SW 脚本
 *   主体为模板串，事件链不可 jsdom 实测=登记）。
 *   ②upload/route POST 全臂：无鉴权 401/verifyJWT throw 401/缺文件 400/
 *   MAX_UPLOAD_SIZE_MB=0 超限 413（undici File 真字节过门——W16 size 遮罩
 *   不生效手法）/非法类型 415/成功链（AWSProvider mock initialize+uploadFile
 *   →meta url/name/size/type/folder+sanitizeFolder 消毒断言（'../../evil
 *   <script>' → '//evilscript'——'.' 全剥 '/' 保留）+空 folder 'uploads' 回落）。
 *   ③test-offline 双臂：GET（1000ms 模拟延迟 fake timers 推进→搜索结果三件+
 *   stats 1247+Cache-Control max-age=300）/POST query echo+POST 无 query
 *   默认分支+POST 非法 JSON 400。
 *   手法库复用：route handler 直测（new Request 直灌——W16）、断链模块按
 *   specifier 键控 mock（@/lib/utils/security 缺件——W33 poster-generator
 *   同式）、undici File 真字节（W16）、fake timers formData 界（W16——upload
 *   无 sleep 链安全）。
 *   【新手法登记】根 __tests__ 相对导入 api route 塌缩 STUB_ID（GET is not a
 *   function/undefined 实证——解析器上下文差）——route 测试须置于 api/__tests__
 *   同族目录（W16-W23 全数先例归因补全）。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

/* ── upload 断链件+实存件 mock ── */
const secCtl = vi.hoisted(() => ({ verifyJWT: null as unknown as ReturnType<typeof vi.fn> }));
const awsCtl = vi.hoisted(() => ({
  initialize: null as unknown as ReturnType<typeof vi.fn>,
  uploadFile: null as unknown as ReturnType<typeof vi.fn>,
}));

vi.mock('@/lib/utils/security', () => ({
  SecurityUtils: {
    verifyJWT: (...args: unknown[]) => secCtl.verifyJWT(...(args as [])),
  },
}));

vi.mock('@/src/core/cloud/providers/AWSProvider', () => ({
  AWSProvider: class {
    initialize = (...args: unknown[]) => awsCtl.initialize(...(args as []));
    uploadFile = (...args: unknown[]) => awsCtl.uploadFile(...(args as []));
  },
}));

import { GET as swGET } from '../sw/route';
import { POST as uploadPOST } from '../upload/route';
import { GET as offlineGET, POST as offlinePOST } from '../test-offline/route';

function authReq(headers: Record<string, string> = {}, body?: BodyInit) {
  return new Request('https://ai.local/api/upload', {
    method: 'POST',
    headers,
    body,
  });
}

beforeEach(() => {
  secCtl.verifyJWT = vi.fn();
  awsCtl.initialize = vi.fn(async () => {});
  awsCtl.uploadFile = vi.fn(async () => 'https://cdn.yyc3.dev/uploads/x.png');
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe('api/sw GET（service worker 脚本面）', () => {
  it('返回 SW 全文脚本+三响应头+内容标记', async () => {
    const res = await swGET();
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('application/javascript');
    expect(res.headers.get('Cache-Control')).toContain('no-cache');
    const text = await res.text();
    expect(text).toContain('CACHE_NAME = "ai-search-app-v1.0.0"');
    expect(text).toContain('addEventListener("fetch"');
    expect(text).toContain('api/test-offline');
    expect(text).toContain('skipWaiting');
  });
});

describe('api/upload POST 全臂', () => {
  it('无鉴权头→401 未提供认证令牌', async () => {
    const res = await uploadPOST(authReq());
    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe('未提供认证令牌');
  });

  it('Bearer 非 Bearer 前缀→401；verifyJWT throw→401 无效令牌', async () => {
    const bad = await uploadPOST(authReq({ authorization: 'Basic abc' }));
    expect(bad.status).toBe(401);
    secCtl.verifyJWT = vi.fn(() => {
      throw new Error('jwt expired');
    });
    const form = new FormData();
    form.append('file', new File(['x'], 'a.txt', { type: 'text/plain' }));
    const res = await uploadPOST(authReq({ authorization: 'Bearer bad-token' }, form));
    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe('无效的认证令牌');
    expect(secCtl.verifyJWT).toHaveBeenCalledWith('bad-token', 'default-secret');
  });

  it('缺文件→400 缺少文件', async () => {
    const form = new FormData();
    form.append('folder', 'docs');
    const res = await uploadPOST(authReq({ authorization: 'Bearer ok' }, form));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('缺少文件');
  });

  it('超限→413（MAX_UPLOAD_SIZE_MB=0——1 字节真 File 过门）', async () => {
    vi.stubEnv('MAX_UPLOAD_SIZE_MB', '0');
    const form = new FormData();
    form.append('file', new File([new Uint8Array([1])], 'tiny.png', { type: 'image/png' }));
    const res = await uploadPOST(authReq({ authorization: 'Bearer ok' }, form));
    expect(res.status).toBe(413);
    expect((await res.json()).error).toContain('最大0MB');
  });

  it('非法类型→415 不支持的文件类型', async () => {
    const form = new FormData();
    form.append('file', new File([new Uint8Array([1])], 'evil.exe', { type: 'application/x-msdownload' }));
    const res = await uploadPOST(authReq({ authorization: 'Bearer ok' }, form));
    expect(res.status).toBe(415);
    expect((await res.json()).error).toContain('application/x-msdownload');
  });

  it('成功链：AWSProvider initialize+uploadFile→meta 六字段+sanitizeFolder 消毒', async () => {
    const form = new FormData();
    form.append('file', new File(['hello'], 'notes.txt', { type: 'text/plain' }));
    form.append('folder', '../../evil<script>');
    const res = await uploadPOST(authReq({ authorization: 'Bearer ok' }, form));
    expect(res.status).toBe(200);
    const meta = await res.json();
    expect(meta.url).toBe('https://cdn.yyc3.dev/uploads/x.png');
    // name 环境行为登记：jsdom File 经 undici FormData 序列化丢名（brand check
    // 失败→按 Blob 回落 filename='blob'）——size/type/url 不受影响（W16 真字节
    // 手法边界补充登记）
    expect(typeof meta.name).toBe('string');
    expect(meta.size).toBe(5);
    expect(meta.type).toBe('text/plain');
    // 消毒：非 [a-zA-Z0-9/_-] 剥离（/ 保留供嵌套目录、'.' 全剥——穿越点已拆防：
    // '../../evil<script>' → '//evilscript'）
    expect(meta.folder).toBe('//evilscript');
    expect(meta.uploadedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(awsCtl.initialize).toHaveBeenCalledTimes(1);
    // 空 folder→uploads 回落
    const form2 = new FormData();
    form2.append('file', new File(['x'], 'a.png', { type: 'image/png' }));
    form2.append('folder', '###');
    const res2 = await uploadPOST(authReq({ authorization: 'Bearer ok' }, form2));
    expect((await res2.json()).folder).toBe('uploads');
  });

  it('provider.initialize throw→500 上传失败 catch 臂', async () => {
    awsCtl.initialize = vi.fn(async () => {
      throw new Error('aws down');
    });
    const form = new FormData();
    form.append('file', new File(['x'], 'a.png', { type: 'image/png' }));
    const res = await uploadPOST(authReq({ authorization: 'Bearer ok' }, form));
    expect(res.status).toBe(500);
    expect((await res.json()).error).toBe('上传失败');
  });
});

describe('api/test-offline 双臂', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('GET：1000ms 延迟后搜索结果三件+stats+Cache-Control 头', async () => {
    const req = new Request('https://ai.local/api/test-offline');
    const p = offlineGET(req as never);
    const res = await vi.advanceTimersByTimeAsync(1100).then(() => p);
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toContain('max-age=300');
    const json = await res.json();
    expect(json.message).toBe('离线测试数据');
    expect(json.offline).toBe(false);
    expect(json.data.searchResults).toHaveLength(3);
    expect(json.data.stats.totalResults).toBe(1247);
    expect(json.data.suggestions).toContain('自然语言处理');
  });

  it('POST query echo/无 query 默认分支/非法 JSON 400', async () => {
    const withQuery = await offlinePOST(
      new Request('https://ai.local/api/test-offline', {
        method: 'POST',
        body: JSON.stringify({ query: '量子纠缠' }),
      }) as never,
    );
    expect(withQuery.status).toBe(200);
    const jq = await withQuery.json();
    expect(jq.success).toBe(true);
    expect(jq.data.query).toBe('量子纠缠');
    expect(jq.data.results).toBe('处理查询: 量子纠缠');
    expect(jq.data.id).toMatch(/^offline-/);

    const noQuery = await offlinePOST(
      new Request('https://ai.local/api/test-offline', {
        method: 'POST',
        body: JSON.stringify({ other: 1 }),
      }) as never,
    );
    const jn = await noQuery.json();
    expect(jn.data.query).toBe('默认查询');
    expect(jn.data.results).toBe('默认处理结果');

    const bad = await offlinePOST(
      new Request('https://ai.local/api/test-offline', {
        method: 'POST',
        body: 'not-json{{',
      }) as never,
    );
    expect(bad.status).toBe(400);
    expect((await bad.json()).error).toBe('离线数据处理失败');
  });
});
