// ============================================================
// YYC³ · @yyc3/ai 批次③ W22 · api/ai/verify-provider 残 8S + route B 双臂
// （W21 输入清单：verify-provider 88.57S 残 8 行——16/30/39/60/87/111/
//   122/165）
// 探针甄别（任务第 3 项——脚手架成本评估）：
//  · stream 非 Error 路线无需脚手架：execute-task 残臂 W21 已定性
//    （87/88 满采），本波仅 verify-provider——route handler 直测手法
//    （W18 同款）即全采，零脚手架成本
//  · 60/111/122 三行甄别 = **结构性死臂登记（非 bug 不追）**：三家
//    端点均为源码硬编码 https 常量（api.openai.com/anthropic.com/
//    generativelanguage.googleapis.com），isSafeFetchUrl 对恒真输入
//    恒过 → SafeUrlValidationError throw 三处防御性校验永不触发
//    （生产语义无损——校验对象为源码常量非用户输入）
//  · 16/30/39/165 一链四采：resolveOllamaUrl（env 配置项——**请求方
//    不可控、部署方可错配**）经 NEXT_PUBLIC_OLLAMA_URL 三种不安全
//    配置（非 URL / http 非环回 / https 私网）→ isSafeFetchUrl 三条
//    false 路径 → 39 throw → 165 instanceof true → 400 臂（Mimosa
//    finding 修复链真跑）
//  · 87 补采：openai fetch reject catch（W18 已采 anthropic/google
//    reject，openai 同型臂补齐）
// 手法（复用）：Route handler 直测 + vi.stubEnv（resolveOllamaUrl
//   函数体内读 env——stubEnv 即时生效无需 resetModules）+ fetch spy
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { POST as verifyProviderPOST } from '../../api/ai/verify-provider/route';

const JSON_REQ = (url: string, body: unknown) =>
  new Request(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

beforeEach(() => {
  vi.unstubAllEnvs();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('api/ai/verify-provider W22 残臂全采', () => {
  it('openai 密钥已配置 + fetch reject →「无法连接到OpenAI服务」catch 臂（S87）', async () => {
    vi.stubEnv('OPENAI_API_KEY', 'sk-w22');
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('net-down'));
    const res = await verifyProviderPOST(
      JSON_REQ('http://x/api/ai/verify-provider', { providerId: 'openai' }) as never,
    );
    const j = (await res.json()) as Record<string, unknown>;
    expect(j.success).toBe(false);
    expect(j.error).toBe('无法连接到OpenAI服务');
  });

  it('local：NEXT_PUBLIC_OLLAMA_URL 非 URL → isSafeFetchUrl 解析失败 false → 400「不安全的模型服务地址」（S16+39+165 一链）', async () => {
    vi.stubEnv('NEXT_PUBLIC_OLLAMA_URL', 'not-a-valid-url');
    const res = await verifyProviderPOST(
      JSON_REQ('http://x/api/ai/verify-provider', { providerId: 'local' }) as never,
    );
    expect(res.status).toBe(400);
    const j = (await res.json()) as Record<string, unknown>;
    expect(j.success).toBe(false);
    expect(j.error).toBe('不安全的模型服务地址，已拦截: not-a-valid-url');
  });

  it('local：http 非环回（allowLoopbackHttp 门 false）→ 协议臂 false → 400（S30+39+165）', async () => {
    vi.stubEnv('NEXT_PUBLIC_OLLAMA_URL', 'http://10.9.8.7:11434');
    const res = await verifyProviderPOST(
      JSON_REQ('http://x/api/ai/verify-provider', { providerId: 'local' }) as never,
    );
    expect(res.status).toBe(400);
    const j = (await res.json()) as Record<string, unknown>;
    expect(j.error).toBe('不安全的模型服务地址，已拦截: http://10.9.8.7:11434');
  });

  it('local：https 私网（isPrivate 门）→ return !isPrivate false → 400（S32-B+39+165）', async () => {
    vi.stubEnv('NEXT_PUBLIC_OLLAMA_URL', 'https://192.168.1.5:11434');
    const res = await verifyProviderPOST(
      JSON_REQ('http://x/api/ai/verify-provider', { providerId: 'local' }) as never,
    );
    expect(res.status).toBe(400);
    const j = (await res.json()) as Record<string, unknown>;
    expect(j.error).toBe('不安全的模型服务地址，已拦截: https://192.168.1.5:11434');
  });

  it('local：env 缺省回退 http://localhost:11434（allowLoopbackHttp 放行臂）+ fetch ok → success true', async () => {
    vi.stubEnv('NEXT_PUBLIC_OLLAMA_URL', '');
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response('{}', { status: 200 }));
    const res = await verifyProviderPOST(
      JSON_REQ('http://x/api/ai/verify-provider', { providerId: 'local' }) as never,
    );
    const j = (await res.json()) as Record<string, unknown>;
    expect(j.success).toBe(true);
    expect(fetchSpy).toHaveBeenCalledWith('http://localhost:11434/api/tags');
  });
});

/* ════════ 结构性死臂甄别登记（W22，非 bug 不追）════════
 * S60/S111/S122：openai/anthropic/google 三家 SafeUrlValidationError
 * 防御校验 throw——端点为源码硬编码 https 常量，isSafeFetchUrl 对其
 * 恒过（协议 https ✓ 非私网 ✓），throw 永不触发。isSafeFetchUrl 的
 * 16（非 URL）/30（协议臂）/32（私网臂）false 路径已由本波 resolveOllamaUrl
 * env 配置面全采（该面为部署方可错配真入口）——route B 160#1/208#1
 * 双门经上述四链闭合。 */
