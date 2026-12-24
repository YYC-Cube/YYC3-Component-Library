// ============================================================
// YYC³ · @yyc3/ai 批次③ W16 · api 路由矿区批量首采（W15 输入清单
//   「api 1967S」五件零自足面路由 handler 直测）：
//   config/check（环境变量五键 switch 全臂+双通道取键 28S）/
//   generate-content（五内容类型模板链+缺参 400+非法 JSON 500 31S）/
//   speech-to-text（FormData 四验证臂+成功链 19S）/
//   analyze-image（generateText 桩四验证臂+AI 链+reject 20S）/
//   chat（generateText 桩消息校验双 400+成功+throw 500 32S）
// 手法登记（本波新增）：
//  · Route handler 直测（new Request 直灌 POST/GET——NextRequest
//    仅类型收窄，运行时 Request 足够；NextResponse 在 vitest jsdom
//    环境取 node undici Response 全局可用）
//  · 定时链路由 + fake timers 并行推进（await vi.advanceTimersByTime
//    Async 驱动 handler 内部 1500/1000ms 模拟延迟——不真等）
//  · process.env 键控注入/恢复（configured/valid 双门四前缀分支）
//  · ai SDK 双模块桩（vi.mock('ai') generateText + vi.mock
//    ('@ai-sdk/openai') openai 工厂——resolve/throw 受控）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const generateTextMock = vi.hoisted(() => vi.fn());
vi.mock('ai', () => ({
  generateText: generateTextMock,
  streamText: vi.fn(),
}));
vi.mock('@ai-sdk/openai', () => ({
  openai: vi.fn(() => 'mock-model-id'),
  // 手法登记：ai 包与 @ai-sdk/openai 在 vitest mock 注册表中可交叠解析——
  // 路由侧 generateText 绑定可能落到任一 mock，双 key 供同一 hoisted
  // 实例保证受控（No "generateText" export on mock 错即此根因）
  generateText: generateTextMock,
}));

import { POST as configCheckPOST } from '../../api/config/check/route';
import { POST as genContentPOST } from '../../api/generate-content/route';
import { POST as sttPOST, GET as sttGET } from '../../api/speech-to-text/route';
import { POST as imgPOST, GET as imgGET } from '../../api/analyze-image/route';
import { POST as chatPOST } from '../../api/chat/route';
const generateText = generateTextMock;

const JSON_REQ = (url: string, body: unknown, init?: RequestInit) =>
  new Request(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
    ...init,
  });

const ENV_KEYS = ['OPENAI_API_KEY', 'ANTHROPIC_API_KEY', 'GOOGLE_API_KEY', 'ALIYUN_ACCESS_KEY_ID'];
const envBackup: Record<string, string | undefined> = {};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  for (const k of ENV_KEYS) {
    envBackup[k] = process.env[k];
    delete process.env[k];
  }
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  for (const k of ENV_KEYS) {
    if (envBackup[k] === undefined) delete process.env[k];
    else process.env[k] = envBackup[k];
  }
});

describe('api 路由矿区 W16', () => {
  it('config/check：缺 key 400 + 未知 key 400 + 四键双门（configured/valid 前缀）+ 查询参数通道', async () => {
    // 缺 key（body null + 无查询参数）
    let res = await configCheckPOST(JSON_REQ('http://localhost/api/config/check', 'not-json') as never);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain('缺少配置项');

    // 未知 key
    res = await configCheckPOST(JSON_REQ('http://localhost/api/config/check', { key: 'UNKNOWN_KEY' }) as never);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain('未知的配置项');

    // 四键 env 未配置 → configured false
    for (const key of ENV_KEYS) {
      res = await configCheckPOST(JSON_REQ('http://localhost/api/config/check', { key }) as never);
      const j = await res.json();
      expect(j.configured).toBe(false);
      expect(j.valid).toBe(false);
    }

    // 四键 env 配置 + 前缀双臂（valid 前缀命中/未命中）
    const cases: Array<[string, string, string]> = [
      ['OPENAI_API_KEY', 'sk-w16test', 'sk-'],
      ['OPENAI_API_KEY', 'bad-prefix', 'sk-'],
      ['ANTHROPIC_API_KEY', 'sk-ant-w16', 'sk-ant-'],
      ['ANTHROPIC_API_KEY', 'wrong', 'sk-ant-'],
      ['GOOGLE_API_KEY', 'AIzaW16', 'AIza'],
      ['GOOGLE_API_KEY', 'nope', 'AIza'],
      ['ALIYUN_ACCESS_KEY_ID', 'LTAIW16', 'LTAI'],
      ['ALIYUN_ACCESS_KEY_ID', 'not-ltai', 'LTAI'],
    ];
    for (const [key, value, prefix] of cases) {
      process.env[key] = value;
      res = await configCheckPOST(JSON_REQ('http://localhost/api/config/check', { key }) as never);
      const j = await res.json();
      expect(j.configured).toBe(true);
      expect(j.valid).toBe(value.startsWith(prefix));
    }

    // 查询参数通道（body 非法 JSON → catch(null) → searchParams 兜底）
    process.env.OPENAI_API_KEY = 'sk-q';
    res = await configCheckPOST(
      new Request('http://localhost/api/config/check?key=OPENAI_API_KEY', { method: 'POST', body: 'break', headers: { 'Content-Type': 'application/json' } }) as never,
    );
    const jq = await res.json();
    expect(jq.configured).toBe(true);
    expect(jq.valid).toBe(true);
  });

  it('generate-content：缺 prompt 400 + 五内容类型模板链 + 非法 JSON 500', async () => {
    // 缺 prompt
    let res = await genContentPOST(JSON_REQ('http://localhost/api/generate-content', { contentType: 'x' }) as never);
    expect(res.status).toBe(400);

    // 非法 JSON → catch 500
    res = await genContentPOST(JSON_REQ('http://localhost/api/generate-content', '{{{') as never);
    expect(res.status).toBe(500);

    // 五内容类型（1500ms 模拟延迟——fake timers 推进）
    const types = ['小红书种草文', '微信公众号文章', '抖音短视频脚本', '淘宝商品描述', '未知类型走通用'];
    for (const contentType of types) {
      const p = genContentPOST(JSON_REQ('http://localhost/api/generate-content', { prompt: 'W16 智能组件库', contentType, style: '轻松活泼', length: 800 }) as never);
      await vi.advanceTimersByTimeAsync(1600);
      res = await p;
      expect(res.status).toBe(200);
      const j = await res.json();
      expect(typeof j.content).toBe('string');
      expect(j.content.length).toBeGreaterThan(50);
    }
  });

  it('speech-to-text：GET 信息 + POST 四验证臂（缺文件/类型/大小）+ 成功识别链', async () => {
    // 手法登记：undici formData 流链在 fake timers 下挂起（内部 timer 依赖
    // 不止 setTimeout）——本路由组改真实定时器 + 真 1s settle
    vi.useRealTimers();
    // GET
    const g = await sttGET();
    expect(g.status).toBe(200);
    const gj = await g.json();
    expect(gj.status).toBe('ok');

    // 缺 audio 文件
    let fd = new FormData();
    let res = await sttPOST(new Request('http://localhost/api/speech-to-text', { method: 'POST', body: fd }) as never);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain('没有找到音频文件');

    // 类型不在白名单
    fd = new FormData();
    fd.append('audio', new File(['x'], 'a.txt', { type: 'text/plain' }));
    res = await sttPOST(new Request('http://localhost/api/speech-to-text', { method: 'POST', body: fd }) as never);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain('不支持的音频格式');

    // 大小超限（25MB 门——size 校验以字节为据，File 头注大小即可）
    fd = new FormData();
    // 手法登记：undici File size 为内部态 own property——实例 defineProperty
    // 遮罩不生效，须真实字节量过门（26MB ArrayBuffer 分配可承受）
    fd.append('audio', new File([new ArrayBuffer(26 * 1024 * 1024)], 'a.wav', { type: 'audio/wav' }));
    res = await sttPOST(new Request('http://localhost/api/speech-to-text', { method: 'POST', body: fd }) as never);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain('音频文件过大');

    // 合法 wav → 1000ms 模拟延迟 → 成功识别
    fd = new FormData();
    fd.append('audio', new File(['wavdata'], 'a.wav', { type: 'audio/wav' }));
    const p = sttPOST(new Request('http://localhost/api/speech-to-text', { method: 'POST', body: fd }) as never);
    await new Promise((r) => setTimeout(r, 1300));
    res = await p;
    expect(res.status).toBe(200);
    const j = await res.json();
    expect(j.success).toBe(true);
    expect(j.data.text.length).toBeGreaterThan(3);
    expect(j.data.language).toBe('zh-CN');
  });

  it('analyze-image：GET + POST 三验证臂 + generateText 成功链 + reject 回退臂', async () => {
    const g = await imgGET();
    expect(g.status).toBe(200);

    // 缺 image
    let fd = new FormData();
    let res = await imgPOST(new Request('http://localhost/api/analyze-image', { method: 'POST', body: fd }) as never);
    expect(res.status).toBe(400);

    // 类型不在白名单
    fd = new FormData();
    fd.append('image', new File(['x'], 'a.txt', { type: 'text/plain' }));
    res = await imgPOST(new Request('http://localhost/api/analyze-image', { method: 'POST', body: fd }) as never);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain('不支持的图片格式');

    // 大小超限（20MB 门）
    fd = new FormData();
    fd.append('image', new File([new ArrayBuffer(21 * 1024 * 1024)], 'a.png', { type: 'image/png' }));
    res = await imgPOST(new Request('http://localhost/api/analyze-image', { method: 'POST', body: fd }) as never);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain('图片文件过大');

    // 合法 png → generateText 成功 → 200 分析文本
    generateTextMock.mockResolvedValueOnce({ text: 'W16 图片分析结果' } as never);
    fd = new FormData();
    fd.append('image', new File([new Uint8Array([137, 80, 78, 71])], 'a.png', { type: 'image/png' }));
    res = await imgPOST(new Request('http://localhost/api/analyze-image', { method: 'POST', body: fd }) as never);
    expect(res.status).toBe(200);
    expect((await res.json()).data.analysis).toContain('W16 图片分析');

    // generateText reject → catch 回退臂（200 + 兜底 analysis 文案——路由
    //  catch 非报错态，返回基本图片信息降级文案）
    generateTextMock.mockRejectedValueOnce(new Error('W16 AI 断链'));
    fd = new FormData();
    fd.append('image', new File([new Uint8Array([1])], 'a.png', { type: 'image/png' }));
    res = await imgPOST(new Request('http://localhost/api/analyze-image', { method: 'POST', body: fd }) as never);
    expect(res.status).toBe(200);
    expect((await res.json()).data.analysis).toContain('图片分析服务暂时不可用');
  });

  it('chat：消息格式双 400 + generateText 成功链 + throw 500 臂', async () => {
    // messages 缺失
    let res = await chatPOST(JSON_REQ('http://localhost/api/chat', {}) as never);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain('消息格式');

    // 消息缺字段
    res = await chatPOST(JSON_REQ('http://localhost/api/chat', { messages: [{ role: 'user' }] }) as never);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain('role和content');

    // 成功链（generateText 桩）
    generateTextMock.mockResolvedValueOnce({ text: 'W16 助手回复', usage: { totalTokens: 42 } } as never);
    res = await chatPOST(JSON_REQ('http://localhost/api/chat', { messages: [{ role: 'user', content: '你好' }] }) as never);
    expect(res.status).toBe(200);
    const j = await res.json();
    expect(j.choices[0].message.content).toContain('W16 助手回复');

    // generateText reject → 500
    generateTextMock.mockRejectedValueOnce(new Error('W16 provider 断链'));
    res = await chatPOST(JSON_REQ('http://localhost/api/chat', { messages: [{ role: 'user', content: '你好' }] }) as never);
    expect(res.status).toBe(500);
  });
});
