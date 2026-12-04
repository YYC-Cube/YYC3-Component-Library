// ============================================================
// YYC³ · @yyc3/lib utils/cross-tab-sync 测试（S3 AI 域滚动批 · 2026-12-05）
// 源测试（D0）：KB-UI YYC3-AI-Family-Matrix __tests__/lib/cross-tab-sync.test.ts（真测试搬运+适配）
// 补充：真双通道投递（PING→PONG 回环 / 消息分发 / PONG 忽略臂）——jsdom BroadcastChannel 跨实例投递
// ============================================================
import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  initCrossTabSync,
  onCrossTabMessage,
  broadcastNodeUpdate,
  broadcastNodeAdd,
  broadcastNodeRemove,
  getTabId,
  destroyCrossTabSync,
} from '../index';

const CHANNEL = 'yyc3-unified-store-sync';

describe('cross-tab-sync', () => {
  afterEach(() => {
    destroyCrossTabSync();
  });

  it('should return a tab ID', () => {
    const tabId = getTabId();
    expect(tabId).toMatch(/^tab-\d+-[a-z0-9]+$/);
  });

  it('should always return the same tab ID', () => {
    const id1 = getTabId();
    const id2 = getTabId();
    expect(id1).toBe(id2);
  });

  it('should register and unregister listeners', () => {
    const handler = vi.fn();
    const unsub = onCrossTabMessage('NODE_UPDATE', handler);
    expect(typeof unsub).toBe('function');
    unsub();
  });

  it('should not throw when BroadcastChannel is unavailable', () => {
    const orig = globalThis.BroadcastChannel;
    // @ts-expect-error 测试需要临时移除全局
    delete globalThis.BroadcastChannel;
    expect(() => initCrossTabSync()).not.toThrow();
    globalThis.BroadcastChannel = orig;
  });

  it('should broadcast node update without error', () => {
    initCrossTabSync();
    expect(() => broadcastNodeUpdate('node-1', { status: 'active' })).not.toThrow();
  });

  it('should broadcast node add without error', () => {
    initCrossTabSync();
    expect(() => broadcastNodeAdd({ id: 'node-2', name: 'test' })).not.toThrow();
  });

  it('should broadcast node remove without error', () => {
    initCrossTabSync();
    expect(() => broadcastNodeRemove('node-1')).not.toThrow();
  });

  it('should destroy cleanly', () => {
    initCrossTabSync();
    expect(() => destroyCrossTabSync()).not.toThrow();
  });

  it('真通道 PING→PONG 回环：他 tab 的 PING 得到本 tab PONG', async () => {
    initCrossTabSync();

    const probe = new BroadcastChannel(CHANNEL);
    const seen: unknown[] = [];
    probe.onmessage = (e) => seen.push(e.data);
    probe.postMessage({ type: 'PING' });
    await new Promise((r) => setTimeout(r, 20));

    const pong = seen.find((m) => (m as { type: string }).type === 'PONG') as { tabId: string } | undefined;
    expect(pong).toBeDefined();
    expect(pong!.tabId).toBe(getTabId());
    probe.close();
  });

  it('真通道分发：NODE_UPDATE 载荷送达已注册 listener', async () => {
    const handler = vi.fn();
    const unsub = onCrossTabMessage('NODE_UPDATE', handler);
    initCrossTabSync();

    const probe = new BroadcastChannel(CHANNEL);
    probe.postMessage({ type: 'NODE_UPDATE', payload: { id: 'n1', updates: { done: true } } });
    await new Promise((r) => setTimeout(r, 20));

    expect(handler).toHaveBeenCalledWith({ id: 'n1', updates: { done: true } });
    unsub();
    probe.close();
  });

  it('真通道 PONG 消息被忽略（早退臂）且不误分发', async () => {
    const handler = vi.fn();
    onCrossTabMessage('PONG', handler);
    initCrossTabSync();

    const probe = new BroadcastChannel(CHANNEL);
    probe.postMessage({ type: 'PONG', tabId: 'other-tab' });
    await new Promise((r) => setTimeout(r, 20));

    expect(handler).not.toHaveBeenCalled();
    probe.close();
  });

  it('未初始化时广播静默无操作（channel null 臂）', () => {
    expect(() => broadcastNodeUpdate('n', {})).not.toThrow();
    expect(() => broadcastNodeAdd({})).not.toThrow();
    expect(() => broadcastNodeRemove('n')).not.toThrow();
  });

  it('重复初始化不抛（幂等调用）', () => {
    expect(() => {
      initCrossTabSync();
      initCrossTabSync();
    }).not.toThrow();
  });

  it('无 listener 的消息类型静默（typeListeners 假臂：从未注册的类型）', async () => {
    const handler = vi.fn();
    const unsub = onCrossTabMessage('NODE_UPDATE', handler);
    unsub();
    initCrossTabSync();

    const probe = new BroadcastChannel(CHANNEL);
    // METRICS_UPDATE 从未注册过 → listeners.get 返回 undefined → 假臂
    probe.postMessage({ type: 'METRICS_UPDATE', payload: { slice: 's', data: 1 } });
    await new Promise((r) => setTimeout(r, 20));

    expect(handler).not.toHaveBeenCalled();
    probe.close();
  });
});
