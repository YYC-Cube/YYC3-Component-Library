// ============================================================
// YYC³ · @yyc3/lib utils/data-bus Legacy 引擎白盒补臂（S3 AI 域滚动批 · 2026-12-05）
// 补臂范围：便捷函数四入口 + sendWS 真连接臂/throttledSend 单·多条/心跳启停/
// flushOfflineQueue 主干/disconnectWS 真 ws 臂/scheduleReconnect 守卫臂
// 方法学：私有面白盒直调（CL ai-assistant-service.test 同惯例）+ fake timers + 受控假 WS
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { dataBus, mergeNodes, editNode, disconnectDataSync, connectDataSync } from '../index';
import type { NodeData } from '../index';

const mockNode = (overrides?: Partial<NodeData>): NodeData => ({
  id: 'node-1',
  status: 'active',
  gpu: 50,
  mem: 32,
  temp: 45,
  model: 'chatglm3-6b',
  tasks: 2,
  ...overrides,
});

/** 受控假 WS（readyState 可编程 + send/close spy） */
function makeFakeWS(readyState = 1): { ws: Record<string, unknown>; sent: string[] } {
  const sent: string[] = [];
  const ws = {
    readyState,
    send: (raw: string) => sent.push(raw),
    close: vi.fn(),
  };
  return { ws, sent };
}

const bus = dataBus as unknown as Record<string, any>;

describe('DataBus Legacy 引擎面（白盒补臂）', () => {
  beforeEach(() => {
    vi.spyOn(console, 'info').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    dataBus.disconnectWS();
    dataBus.unregisterWSSender();
    vi.useFakeTimers();
  });

  afterEach(() => {
    dataBus.disconnectWS();
    dataBus.unregisterWSSender();
    // 单例状态清界（防跨测残留：节流缓冲/离线队列/用户编辑表）
    bus.messageBuffer = [];
    bus.bufferTimer = null;
    bus.offlineQueue = [];
    bus.userEditedCells = new Map();
    bus.eventHistory = [];
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('便捷函数', () => {
    it('mergeNodes → dataBus.mergeNodeData', () => {
      const result = mergeNodes([mockNode({ gpu: 10 })], [mockNode({ gpu: 60 })]);
      expect(result[0].gpu).toBe(60);
    });

    it('editNode → dataBus.updateUserEditNode', () => {
      const result = editNode([mockNode()], 'node-1', { status: 'warning' });
      expect(result[0].status).toBe('warning');
    });

    it('connectDataSync 已废弃恒 false + warn', async () => {
      const warnSpy = vi.mocked(console.warn);
      expect(await connectDataSync({ url: 'ws://x' })).toBe(false);
      expect(warnSpy).toHaveBeenCalled();
    });

    it('disconnectDataSync → dataBus.disconnectWS（状态归 disconnected）', () => {
      disconnectDataSync();
      expect(dataBus.getWSState()).toBe('disconnected');
    });
  });

  describe('sendWS 真连接臂 + throttledSend', () => {
    it('ws OPEN：sendWS 走节流缓冲，advance 后单条直发', () => {
      const { ws, sent } = makeFakeWS(1); // OPEN
      bus.ws = ws;

      expect(dataBus.sendWS({ type: 'sync_request', data: { q: 1 } })).toBe(true);
      expect(sent).toHaveLength(0); // 缓冲中

      vi.advanceTimersByTime(150); // 缺省 throttle 100ms
      expect(sent).toHaveLength(1);
      expect(JSON.parse(sent[0]).type).toBe('sync_request');
    });

    it('缓冲多条：advance 后逐条全发（多消息臂）', () => {
      const { ws, sent } = makeFakeWS(1);
      bus.ws = ws;

      dataBus.sendWS({ type: 'heartbeat', data: { t: 1 } });
      dataBus.sendWS({ type: 'heartbeat', data: { t: 2 } });
      vi.advanceTimersByTime(150);
      expect(sent).toHaveLength(2);
    });

    it('advance 时 ws 已非 OPEN：缓冲丢弃不发（守卫臂）', () => {
      const { ws, sent } = makeFakeWS(1);
      bus.ws = ws;
      dataBus.sendWS({ type: 'sync_request', data: {} });
      bus.ws = makeFakeWS(3).ws; // 中途断开（CLOSED）

      vi.advanceTimersByTime(150);
      expect(sent).toHaveLength(0);
    });

    it('bufferTimer 存续期间重复 send 不再排新定时器', () => {
      const { ws, sent } = makeFakeWS(1);
      bus.ws = ws;
      dataBus.sendWS({ type: 'sync_request', data: {} });
      dataBus.sendWS({ type: 'heartbeat', data: {} });
      vi.advanceTimersByTime(150);
      expect(sent).toHaveLength(2); // 同批全发
    });
  });

  describe('心跳启停', () => {
    it('startHeartbeat 后到点自动发 heartbeat；stopHeartbeat 后停', () => {
      const { ws, sent } = makeFakeWS(1);
      bus.ws = ws;

      bus.startHeartbeat(); // 缺省 30000ms
      vi.advanceTimersByTime(30000);
      // 心跳经 sendWS → 缓冲 → advance throttle
      vi.advanceTimersByTime(150);
      expect(sent.some((raw) => JSON.parse(raw).type === 'heartbeat')).toBe(true);

      bus.stopHeartbeat();
      const countBefore = sent.length;
      vi.advanceTimersByTime(60000);
      vi.advanceTimersByTime(150);
      expect(sent.length).toBe(countBefore);
    });

    it('startHeartbeat 幂等（已有 timer 不重排）', () => {
      bus.startHeartbeat();
      expect(() => bus.startHeartbeat()).not.toThrow();
      bus.stopHeartbeat();
    });
  });

  describe('flushOfflineQueue', () => {
    it('空队列守卫臂直调不抛', () => {
      expect(() => bus.flushOfflineQueue()).not.toThrow();
    });

    it('未连接守卫臂：队列非空但不 flush', () => {
      bus.offlineQueue = [{ type: 'log_entry', data: {}, timestamp: 1, id: 'q1' }];
      bus.flushOfflineQueue(); // isWSConnected false → return
      expect(bus.offlineQueue).toHaveLength(1);
    });

    it('主干臂：已连接（外部桥接）时队列全量转节流缓冲', () => {
      dataBus.registerWSSender(() => true); // isWSConnected true
      bus.offlineQueue = [
        { type: 'log_entry', data: { a: 1 }, timestamp: 1, id: 'q1' },
        { type: 'log_entry', data: { b: 2 }, timestamp: 2, id: 'q2' },
      ];

      const { ws, sent } = makeFakeWS(1);
      bus.ws = ws;

      bus.flushOfflineQueue();
      expect(bus.offlineQueue).toHaveLength(0);
      vi.advanceTimersByTime(150);
      expect(sent).toHaveLength(2);
    });
  });

  describe('disconnectWS 真 ws 臂 + scheduleReconnect 守卫', () => {
    it('disconnectWS 关闭真实 ws（close(1000) 调用）', () => {
      const { ws } = makeFakeWS(1);
      bus.ws = ws;
      dataBus.disconnectWS();
      expect(ws.close).toHaveBeenCalledWith(1000, 'User disconnect');
      expect(bus.ws).toBeNull();
    });

    it('scheduleReconnect：wsConfig 缺失守卫臂（直接 return）', () => {
      expect(() => bus.scheduleReconnect()).not.toThrow();
      expect(bus.reconnectTimer).toBeNull();
    });

    it('scheduleReconnect：reconnectTimer 已在守卫臂', () => {
      bus.reconnectTimer = setTimeout(() => {}, 1000);
      bus.scheduleReconnect();
      clearTimeout(bus.reconnectTimer);
      bus.reconnectTimer = null;
    });

    it('scheduleReconnect：maxAttempts 耗尽臂（error 日志 + 不重排）', () => {
      const errorSpy = vi.mocked(console.error);
      bus.wsConfig = { url: 'ws://x', maxReconnectAttempts: 3 };
      bus.reconnectAttempts = 3; // >= max
      bus.scheduleReconnect();
      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('Max reconnect attempts'));
      expect(bus.reconnectTimer).toBeNull();
    });

    it('scheduleReconnect 主干：指数退避排期 + 到点走「外部桥接接管」跳过臂', () => {
      const warnSpy = vi.mocked(console.warn);
      bus.wsConfig = { url: 'ws://x', reconnectInterval: 1000, maxReconnectAttempts: 3 };
      bus.reconnectAttempts = 0;

      bus.scheduleReconnect();
      expect(bus.reconnectAttempts).toBe(1);
      expect(dataBus.getWSState()).toBe('reconnecting');
      expect(bus.reconnectTimer).not.toBeNull();

      // delay = 1000 × 1.5^0 = 1000ms；到点回调 → warn skipped + timer 清
      vi.advanceTimersByTime(1100);
      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('Legacy reconnect skipped'));
      expect(bus.reconnectTimer).toBeNull();

      bus.wsConfig = null;
    });

    it('scheduleReconnect：退避上限 30000ms 钳制臂', () => {
      bus.wsConfig = { url: 'ws://x', reconnectInterval: 10000, maxReconnectAttempts: 9 };
      bus.reconnectAttempts = 8; // 第 9 次：10000×1.5^8 ≈ 256289ms → 钳 30000

      bus.scheduleReconnect();
      expect(bus.reconnectAttempts).toBe(9);
      // advance 恰 30000 触发回调（若未钳制则不会）
      vi.advanceTimersByTime(30000);
      expect(vi.mocked(console.warn)).toHaveBeenCalledWith(expect.stringContaining('Legacy reconnect skipped'));
      bus.wsConfig = null;
      bus.reconnectAttempts = 0;
    });
  });

  describe('事件历史上限（maxHistorySize 200 淘汰）', () => {
    it('超过 200 条后最旧被移除', () => {
      for (let i = 0; i < 205; i++) {
        dataBus.publish({ entity: 'e', action: 'update', source: 'simulation', timestamp: i, payload: i });
      }
      const history = dataBus.getEventHistory();
      expect(history.length).toBeLessThanOrEqual(200);
      expect(history[0].timestamp).toBe(204); // 新在前
    });
  });
});
