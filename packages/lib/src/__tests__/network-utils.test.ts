// ============================================================
// YYC³ · @yyc3/lib utils/network-utils 测试（S3 AI 域滚动批 · 2026-12-05）
// 源测试（D0）：KB-UI YYC3-AI-Family-Matrix __tests__/lib/network-utils.test.ts（真测试搬运+适配）
// 适配：① import 改走 '../index' 桶 ② 存储键适配裁决（network_config → yyc3_network_config）
// 补充：getNetworkInterfaces 两臂 / testWebSocketConnection 拒绝臂 / testHTTPConnection 两臂
// ============================================================
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import {
  generateWsUrl,
  loadNetworkConfig,
  saveNetworkConfig,
  resetNetworkConfig,
  getLocalIP,
  getNetworkInterfaces,
  testWebSocketConnection,
  testHTTPConnection,
  DEFAULT_NETWORK_CONFIG,
} from '../index';

const KEY = 'yyc3_network_config';

describe('network-utils', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('generateWsUrl', () => {
    it('should generate correct WebSocket URL', () => {
      expect(generateWsUrl('localhost', '3113')).toBe('ws://localhost:3113/ws');
    });

    it('should handle IP addresses', () => {
      expect(generateWsUrl('192.168.1.1', '8080')).toBe('ws://192.168.1.1:8080/ws');
    });
  });

  describe('DEFAULT_NETWORK_CONFIG', () => {
    it('should have expected defaults', () => {
      expect(DEFAULT_NETWORK_CONFIG.serverAddress).toBe('localhost');
      expect(DEFAULT_NETWORK_CONFIG.port).toBe('3113');
      expect(DEFAULT_NETWORK_CONFIG.mode).toBe('auto');
      expect(DEFAULT_NETWORK_CONFIG.wsUrl).toBe('ws://localhost:3113/ws');
    });
  });

  describe('loadNetworkConfig', () => {
    it('should return defaults when nothing stored', () => {
      const config = loadNetworkConfig();
      expect(config.serverAddress).toBe('localhost');
      expect(config.port).toBe('3113');
    });

    it('should merge stored config with defaults', () => {
      localStorage.setItem(KEY, JSON.stringify({ serverAddress: '10.0.0.1' }));
      const config = loadNetworkConfig();
      expect(config.serverAddress).toBe('10.0.0.1');
      expect(config.port).toBe('3113');
    });

    it('存储坏 JSON 回落默认值', () => {
      localStorage.setItem(KEY, 'not-json{');
      expect(loadNetworkConfig().serverAddress).toBe('localhost');
    });
  });

  describe('saveNetworkConfig', () => {
    it('should persist config to localStorage', () => {
      const config = { ...DEFAULT_NETWORK_CONFIG, serverAddress: 'custom' };
      saveNetworkConfig(config);
      const stored = JSON.parse(localStorage.getItem(KEY)!);
      expect(stored.serverAddress).toBe('custom');
    });
  });

  describe('resetNetworkConfig', () => {
    it('should clear stored config and return defaults', () => {
      localStorage.setItem(KEY, JSON.stringify({ serverAddress: 'custom' }));
      const config = resetNetworkConfig();
      expect(config.serverAddress).toBe('localhost');
      expect(localStorage.getItem(KEY)).toBeNull();
    });
  });

  describe('getLocalIP', () => {
    it('should fallback to 127.0.0.1 when WebRTC unavailable', async () => {
      const ip = await getLocalIP();
      expect(typeof ip).toBe('string');
      expect(ip.length).toBeGreaterThan(0);
    });

    it('WebRTC 可用臂：SDP 解析出本机 IP', async () => {
      vi.stubGlobal(
        'RTCPeerConnection',
        class {
          createDataChannel() {}
          async createOffer() {
            return { sdp: 'o=- x\r\nc=IN IP4 10.1.2.3\r\n' };
          }
          async setLocalDescription() {}
          close() {}
        } as unknown as typeof RTCPeerConnection,
      );
      expect(await getLocalIP()).toBe('10.1.2.3');
    });

    it('SDP 仅含 0.0.0.0 守卫臂：仍回退 127.0.0.1', async () => {
      vi.stubGlobal(
        'RTCPeerConnection',
        class {
          createDataChannel() {}
          async createOffer() {
            return { sdp: 'c=IN IP4 0.0.0.0\r\n' };
          }
          async setLocalDescription() {}
          close() {}
        } as unknown as typeof RTCPeerConnection,
      );
      expect(await getLocalIP()).toBe('127.0.0.1');
    });
  });

  describe('getNetworkInterfaces', () => {
    it('jsdom 回环臂：单接口 en0 有线 + status 随 navigator.onLine', async () => {
      const list = await getNetworkInterfaces();
      expect(list).toHaveLength(1); // ip=127.0.0.1 → 不补 lo0（假臂）
      expect(list[0].name).toBe('en0'); // connection undefined → 非wifi
      expect(list[0].type).toBe('有线以太网');
      expect(['active', 'inactive']).toContain(list[0].status);
    });

    it('wifi + 非回环臂：wlan0/WiFi + 补 lo0', async () => {
      vi.stubGlobal(
        'RTCPeerConnection',
        class {
          createDataChannel() {}
          async createOffer() {
            return { sdp: 'c=IN IP4 192.168.1.7\r\n' };
          }
          async setLocalDescription() {}
          close() {}
        } as unknown as typeof RTCPeerConnection,
      );
      Object.defineProperty(navigator, 'connection', {
        value: { effectiveType: '4g' },
        configurable: true,
      });

      const list = await getNetworkInterfaces();
      expect(list).toHaveLength(2); // 非回环 → 补 lo0
      expect(list[0].name).toBe('wlan0');
      expect(list[0].type).toBe('WiFi');
      expect(list[0].ip).toBe('192.168.1.7');
      expect(list[1]).toEqual({ name: 'lo0', type: 'Loopback', ip: '127.0.0.1', status: 'active' });

      delete (navigator as { connection?: unknown }).connection;
    });
  });

  describe('testWebSocketConnection', () => {
    it('不可达端口走拒绝臂（连接被拒绝）', async () => {
      const result = await testWebSocketConnection('ws://127.0.0.1:9', 1500);
      expect(result.success).toBe(false);
      expect(result.error).toBe('连接被拒绝');
    }, 5000);

    it('缺省 timeoutMs 用默认 5000（default-arg 臂）', async () => {
      const result = await testWebSocketConnection('ws://127.0.0.1:9');
      expect(result.success).toBe(false);
    }, 8000);

    it('构造抛错走 catch 臂（网络不可达）', async () => {
      const orig = globalThis.WebSocket;
      // @ts-expect-error 测试需要模拟构造失败
      globalThis.WebSocket = class {
        constructor() {
          throw new Error('no ws');
        }
      } as unknown as typeof WebSocket;
      const result = await testWebSocketConnection('ws://x', 500);
      expect(result.success).toBe(false);
      expect(result.error).toBe('no ws');
      globalThis.WebSocket = orig;
    });

    it('onopen 臂：连接成功返回 success + latency 并主动 close', async () => {
      const orig = globalThis.WebSocket;
      let last: { onopen?: () => void; close?: () => void } | null = null;
      // @ts-expect-error 测试用受控假 WS
      globalThis.WebSocket = class {
        constructor() {
          last = this;
        }
        close() {
          (last as { closed?: boolean } & Record<string, unknown>).closed = true;
        }
      } as unknown as typeof WebSocket;

      const pending = testWebSocketConnection('ws://ok', 2000);
      last!.onopen!();
      const result = await pending;
      expect(result.success).toBe(true);
      expect(typeof result.latency).toBe('number');
      expect((last as { closed?: boolean }).closed).toBe(true);
      globalThis.WebSocket = orig;
    });

    it('超时臂：无响应时按时返回「连接超时」（fake timers）', async () => {
      vi.useFakeTimers();
      const orig = globalThis.WebSocket;
      // @ts-expect-error 假 WS：永不回调
      globalThis.WebSocket = class {
        onopen = null;
        onerror = null;
        onclose = null;
      } as unknown as typeof WebSocket;

      const pending = testWebSocketConnection('ws://silent', 3000);
      vi.advanceTimersByTime(3100);
      const result = await pending;
      expect(result.success).toBe(false);
      expect(result.error).toBe('连接超时');
      expect(result.latency).toBe(3000);
      globalThis.WebSocket = orig;
    });

    it('onclose 臂：带 reason 的关闭转为失败结果', async () => {
      const orig = globalThis.WebSocket;
      let last: { onclose?: (e: { reason: string }) => void } | null = null;
      // @ts-expect-error 测试用受控假 WS
      globalThis.WebSocket = class {
        constructor() {
          last = this;
        }
      } as unknown as typeof WebSocket;

      const pending = testWebSocketConnection('ws://closed', 2000);
      last!.onclose!({ reason: '服务端维护' });
      const result = await pending;
      expect(result.success).toBe(false);
      expect(result.error).toBe('服务端维护');
      globalThis.WebSocket = orig;
    });

    it('onclose 空 reason 走「连接已关闭」缺省臂', async () => {
      const orig = globalThis.WebSocket;
      let last: { onclose?: (e: { reason: string }) => void } | null = null;
      // @ts-expect-error 测试用受控假 WS
      globalThis.WebSocket = class {
        constructor() {
          last = this;
        }
      } as unknown as typeof WebSocket;

      const pending = testWebSocketConnection('ws://closed2', 2000);
      last!.onclose!({ reason: '' });
      const result = await pending;
      expect(result.error).toBe('连接已关闭');
      globalThis.WebSocket = orig;
    });

    it('事件序列：onopen 先决后再触发 onerror/onclose 均被 resolved 守卫拦截', async () => {
      const orig = globalThis.WebSocket;
      let last: {
        onopen?: () => void;
        onerror?: () => void;
        onclose?: (e: { reason: string }) => void;
        close?: () => void;
      } | null = null;
      // @ts-expect-error 测试用受控假 WS
      globalThis.WebSocket = class {
        constructor() {
          last = this;
        }
        close() {}
      } as unknown as typeof WebSocket;

      const pending = testWebSocketConnection('ws://seq', 2000);
      last!.onopen!(); // 先决 success
      const result = await pending;
      expect(result.success).toBe(true);

      // 已 resolved：后续事件走 if(!resolved) 假臂，静默无副作用
      expect(() => {
        last!.onerror!();
        last!.onclose!({ reason: 'late' });
      }).not.toThrow();
      globalThis.WebSocket = orig;
    });

    it('事件序列：超时先决后 onopen/onerror 均被守卫拦截', async () => {
      vi.useFakeTimers();
      const orig = globalThis.WebSocket;
      let last: {
        onopen?: () => void;
        onerror?: () => void;
        onclose?: (e: { reason: string }) => void;
      } | null = null;
      // @ts-expect-error 假 WS：永不回调
      globalThis.WebSocket = class {
        constructor() {
          last = this;
        }
      } as unknown as typeof WebSocket;

      const pending = testWebSocketConnection('ws://slow', 1000);
      vi.advanceTimersByTime(1100);
      const result = await pending;
      expect(result.error).toBe('连接超时');

      // 已 resolved：迟到事件走假臂
      expect(() => {
        last!.onopen!();
        last!.onerror!();
        last!.onclose!({ reason: 'late' });
      }).not.toThrow();
      globalThis.WebSocket = orig;
    });

    it('事件序列：onclose 先决后 onopen 被守卫拦截（close 未调用）', async () => {
      const orig = globalThis.WebSocket;
      let last: {
        onopen?: () => void;
        onclose?: (e: { reason: string }) => void;
        close?: () => void;
        closedCount?: number;
      } | null = null;
      // @ts-expect-error 测试用受控假 WS
      globalThis.WebSocket = class {
        constructor() {
          last = this;
          (last as { closedCount?: number }).closedCount = 0;
        }
        close() {
          (last as { closedCount?: number }).closedCount!++;
        }
      } as unknown as typeof WebSocket;

      const pending = testWebSocketConnection('ws://close-first', 2000);
      last!.onclose!({ reason: 'early-close' });
      const result = await pending;
      expect(result.error).toBe('early-close');

      last!.onopen!(); // 迟到 open：守卫拦截，不触发 close
      expect((last as { closedCount?: number }).closedCount).toBe(0);
      globalThis.WebSocket = orig;
    });
  });

  describe('testHTTPConnection', () => {
    it('fetch 成功臂', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({ ok: true }),
      );
      const result = await testHTTPConnection('http://ok', 1000);
      expect(result.success).toBe(true);
      expect(typeof result.latency).toBe('number');
    });

    it('缺省 timeoutMs 用默认 5000（default-arg 臂）', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));
      const result = await testHTTPConnection('http://ok-default');
      expect(result.success).toBe(true);
    });

    it('AbortError 归「连接超时」臂', async () => {
      const abortError = new Error('aborted');
      abortError.name = 'AbortError';
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(abortError));
      const result = await testHTTPConnection('http://slow', 1000);
      expect(result.success).toBe(false);
      expect(result.error).toBe('连接超时');
    });

    it('普通错误归「网络不可达」臂', async () => {
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('dns fail')));
      const result = await testHTTPConnection('http://bad', 1000);
      expect(result.success).toBe(false);
      expect(result.error).toBe('网络不可达');
    });

    it('非 Error reject 值走「网络不可达」（instanceof 假臂）', async () => {
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue('string-error'));
      const result = await testHTTPConnection('http://bad2', 1000);
      expect(result.error).toBe('网络不可达');
    });

    it('Error 但非 AbortError 走「网络不可达」（&& 假臂）', async () => {
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('other')));
      const result = await testHTTPConnection('http://bad3', 1000);
      expect(result.error).toBe('网络不可达');
    });
  });
});
