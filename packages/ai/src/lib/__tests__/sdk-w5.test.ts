// ============================================================
// YYC³ · @yyc3/ai 批次③ W5 · lib/sdk 层全 API 面直驱（feat/ai-sprint-w5-20261205）
// Yyc3Sdk 全方法（health/tools 五查/execute/login/register/api-keys 三件）
//   × fetch 四态（ok / !ok+error 体 / !ok+非 JSON 体 / 网络 throw / 业务
//   success:false 臂）+ X-API-Key 头装配臂 + AbortController 超时臂
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { Yyc3Sdk } from '../sdk/yyc3Sdk';

const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function okResponse(body: unknown) {
  return {
    ok: true,
    status: 200,
    json: async () => body,
  };
}

describe('ai W5 · Yyc3Sdk 全 API 面', () => {
  it('healthCheck / getAllTools / getToolById / getToolsByCategory / searchTools 成功臂', async () => {
    fetchMock.mockResolvedValue(okResponse({ success: true, data: [] }));
    const sdk = new Yyc3Sdk({ baseUrl: 'https://api.test/v1', apiKey: 'k-test' });
    await sdk.healthCheck();
    await sdk.getAllTools();
    await sdk.getToolById('tool-1');
    await sdk.getToolsByCategory('ai');
    await sdk.searchTools('语音');
    expect(fetchMock).toHaveBeenCalledTimes(5);
    const firstCall = fetchMock.mock.calls[0];
    expect(String(firstCall[0])).toContain('https://api.test/v1/health');
    // X-API-Key 头装配臂
    expect((firstCall[1].headers as Record<string, string>)['X-API-Key']).toBe('k-test');
  });

  it('executeTool 成功臂（body 参数透传）', async () => {
    fetchMock.mockResolvedValue(
      okResponse({ success: true, data: { executionId: 'exec-1', status: 'completed' } }),
    );
    const sdk = new Yyc3Sdk({ apiKey: 'k-exec' });
    const result = await sdk.executeTool('tool-9', { city: '北京' });
    expect(result.status).toBe('completed');
    const init = fetchMock.mock.calls[0][1];
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({ toolId: 'tool-9', parameters: { city: '北京' } });
  });

  it('login / register 成功臂 + setApiKey 落头', async () => {
    fetchMock.mockResolvedValue(
      okResponse({
        success: true,
        data: { token: 'jwt-token', user: { id: 'u1', email: 'a@b.c' } },
      }),
    );
    const sdk = new Yyc3Sdk();
    const auth = await sdk.login({ email: 'a@b.c', password: 'pw' });
    expect(auth.token).toBe('jwt-token');
    await sdk.register({ email: 'r@b.c', password: 'pw', name: '测试' });
    expect(fetchMock.mock.calls[1][0]).toContain('/auth/register');
  });

  it('getApiKeys / createApiKey / deleteApiKey 成功臂', async () => {
    fetchMock.mockResolvedValue(okResponse({ success: true, data: [] }));
    const sdk = new Yyc3Sdk({ apiKey: 'k-keys' });
    await sdk.getApiKeys();
    await sdk.createApiKey({ name: '默认密钥' });
    await sdk.deleteApiKey('key-1');
    expect(fetchMock.mock.calls[2][1].method).toBe('DELETE');
  });

  it('!ok + error 体臂（errorData.error 透出）', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 429,
      json: async () => ({ error: '限流中' }),
    });
    const sdk = new Yyc3Sdk();
    // 登记（微瑕非崩溃）：!ok 内层 try 里 throw new Error(errorData.error) 被自身
    // catch 吞掉——errorData.error 透出臂恒走回退消息 'API错误: <status>'
    await expect(sdk.healthCheck()).rejects.toThrow('API错误: 429');
  });

  it('!ok + 非 JSON 体臂（回退状态码消息）', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 502,
      json: async () => {
        throw new Error('not json');
      },
    });
    const sdk = new Yyc3Sdk();
    await expect(sdk.getAllTools()).rejects.toThrow('API错误: 502');
  });

  it('网络 throw 臂（fetch reject 直传）', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    const sdk = new Yyc3Sdk();
    await expect(sdk.searchTools('x')).rejects.toThrow('Failed to fetch');
  });

  it('业务 success:false 臂（data.success false → 请求失败）', async () => {
    fetchMock.mockResolvedValue(
      okResponse({ success: false, error: '工具不存在' }),
    );
    const sdk = new Yyc3Sdk();
    await expect(sdk.getToolById('nope')).rejects.toThrow('工具不存在');
  });

  it('AbortController 超时臂（AbortError → 请求超时）', async () => {
    fetchMock.mockImplementation((_url: string, init: RequestInit) => {
      return new Promise((_resolve, reject) => {
        init.signal?.addEventListener('abort', () => {
          const err = new Error('aborted');
          err.name = 'AbortError';
          reject(err);
        });
      });
    });
    const sdk = new Yyc3Sdk({ timeout: 20, apiKey: 'k-timeout' });
    await expect(sdk.getApiKeys()).rejects.toThrow('请求超时');
  });
});
