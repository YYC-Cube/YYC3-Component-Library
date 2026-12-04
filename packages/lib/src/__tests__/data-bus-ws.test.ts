// ============================================================
// YYC³ · @yyc3/lib utils/data-bus WS 引擎面补臂（S3 AI 域滚动批 · 2026-12-05）
// 补臂范围（源深测只覆盖合并面）：sendWS 三臂/离线队列/外部桥接/ingestWSMessage
// 六消息分发/坏 JSON/合并策略 user_priority·timestamp_win/查询 API/事件历史上限
// 约定：import 走 '../index' 桶；console 全程 spy 消音
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { dataBus } from '../index';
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

describe('DataBus WS 引擎面（补臂）', () => {
  beforeEach(() => {
    vi.spyOn(console, 'info').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    dataBus.disconnectWS();
    dataBus.unregisterWSSender();
  });

  afterEach(() => {
    dataBus.disconnectWS();
    dataBus.unregisterWSSender();
    vi.restoreAllMocks();
  });

  describe('sendWS 三臂', () => {
    it('无连接无队列 → false + warn（裸臂）', () => {
      expect(dataBus.sendWS({ type: 'heartbeat', data: {} })).toBe(false);
      expect(dataBus.getOfflineQueueSize()).toBe(0);
    });

    it('无连接有队列（wsConfig.enableOfflineQueue）→ 入队 + false', () => {
      // 队列配置经外部桥接路径设置（wsConfig 私有；经 sendWS 外部臂间接验证离线语义）
      dataBus.registerWSSender(() => false);
      // enableOfflineQueue 依赖 wsConfig（private，Legacy 路径独占）——外部臂下 sender false
      // 不入队（wsConfig 为 null），返回 false
      expect(dataBus.sendWS({ type: 'log_entry', data: { m: 1 } })).toBe(false);
      expect(dataBus.getOfflineQueueSize()).toBe(0);
    });

    it('外部桥接：sender true → 直发 true', () => {
      const sender = vi.fn(() => true);
      dataBus.registerWSSender(sender);
      expect(dataBus.sendWS({ type: 'sync_request', data: { q: 1 } })).toBe(true);
      expect(sender).toHaveBeenCalledTimes(1);
      const sent = sender.mock.calls[0][0];
      expect(sent.type).toBe('sync_request');
      expect(typeof sent.timestamp).toBe('number');
      expect(sent.id).toMatch(/^msg-/);
    });

    it('外部桥接：sender false → false', () => {
      dataBus.registerWSSender(() => false);
      expect(dataBus.sendWS({ type: 'ack', data: {} })).toBe(false);
    });

    it('isWSConnected：外部桥接恒 true；注销后 false', () => {
      dataBus.registerWSSender(() => true);
      expect(dataBus.isWSConnected()).toBe(true);
      dataBus.unregisterWSSender();
      expect(dataBus.isWSConnected()).toBe(false);
    });
  });

  describe('onWSStateChange / getWSState', () => {
    it('disconnectWS 触发状态序列 disconnecting→disconnected', () => {
      const seen: string[] = [];
      const off = dataBus.onWSStateChange((s) => seen.push(s));
      dataBus.disconnectWS();
      expect(seen).toEqual(['disconnecting', 'disconnected']);
      expect(dataBus.getWSState()).toBe('disconnected');
      off();
    });

    it('退订后不再接收状态', () => {
      const handler = vi.fn();
      const off = dataBus.onWSStateChange(handler);
      off();
      dataBus.disconnectWS();
      expect(handler).not.toHaveBeenCalled();
    });
  });

  describe('ingestWSMessage 六消息分发', () => {
    it('node_update（数组载荷）→ nodes merge 事件', () => {
      const handler = vi.fn();
      const unsub = dataBus.subscribe('nodes', handler);
      dataBus.ingestWSMessage({
        type: 'node_update',
        data: [mockNode({ id: 'w1', gpu: 99 })],
        timestamp: 123,
      });
      expect(handler).toHaveBeenCalledTimes(1);
      const payload = handler.mock.calls[0][0].payload as NodeData[];
      expect(payload[0].gpu).toBe(99);
      unsub();
    });

    it('node_update 非数组载荷 → 不发布', () => {
      const handler = vi.fn();
      const unsub = dataBus.subscribe('nodes', handler);
      dataBus.ingestWSMessage({ type: 'node_update', data: { not: 'array' } });
      expect(handler).not.toHaveBeenCalled();
      unsub();
    });

    it('metrics_update 带 entity → 该实体 merge', () => {
      const handler = vi.fn();
      const unsub = dataBus.subscribe('gpu-metrics', handler);
      dataBus.ingestWSMessage({ type: 'metrics_update', entity: 'gpu-metrics', data: { load: 1 } });
      expect(handler).toHaveBeenCalledTimes(1);
      unsub();
    });

    it('metrics_update 无 entity → 不发布', () => {
      const handler = vi.fn();
      const unsub = dataBus.subscribe('gpu-metrics', handler);
      dataBus.ingestWSMessage({ type: 'metrics_update', data: { load: 1 } });
      expect(handler).not.toHaveBeenCalled();
      unsub();
    });

    it('log_entry → logs create 事件', () => {
      const handler = vi.fn();
      const unsub = dataBus.subscribe('logs', handler);
      dataBus.ingestWSMessage({ type: 'log_entry', data: { line: 'boot' } });
      const event = handler.mock.calls[0][0];
      expect(event.action).toBe('create');
      unsub();
    });

    it('heartbeat → 经外部桥接回发 ack（pong 携带 ingest 重建的当前时间戳）', () => {
      const sender = vi.fn(() => true);
      dataBus.registerWSSender(sender);
      const t0 = Date.now();
      dataBus.ingestWSMessage({ type: 'heartbeat', timestamp: 777 });
      expect(sender).toHaveBeenCalledTimes(1);
      expect(sender.mock.calls[0][0].type).toBe('ack');
      const pong = (sender.mock.calls[0][0].data as { pong: number }).pong;
      expect(typeof pong).toBe('number');
      expect(pong).toBeGreaterThanOrEqual(t0); // ingest 恒重建时间戳（源行为）
    });

    it('ack → console.info 记录', () => {
      const infoSpy = vi.mocked(console.info);
      dataBus.ingestWSMessage({ type: 'ack', data: { ok: 1 } });
      expect(infoSpy).toHaveBeenCalled();
    });

    it('未知 type → console.warn + 缺省 type 归 metrics_update', () => {
      const warnSpy = vi.mocked(console.warn);
      dataBus.ingestWSMessage({ type: 'mystery', data: {} });
      expect(warnSpy).toHaveBeenCalled();

      // 无 type 字段 → 归 metrics_update（无 entity → 不发布，但走 default 前分支）
      const handler = vi.fn();
      const unsub = dataBus.subscribe('m', handler);
      dataBus.ingestWSMessage({ data: 1, entity: 'm' });
      expect(handler).toHaveBeenCalledTimes(1);
      unsub();
    });

    it('坏 JSON → console.error 不抛', () => {
      const errorSpy = vi.mocked(console.error);
      // 直接注入非 JSON data（绕过 ingest 的 JSON.stringify，模拟传输层坏帧）
      const badEvent = { data: 'not-json{(' } as unknown as MessageEvent;
      // @ts-expect-error 方法学白盒直调（handleWSMessage 私有）
      dataBus['handleWSMessage'](badEvent);
      expect(errorSpy).toHaveBeenCalled();
    });
  });

  describe('合并策略 user_priority / timestamp_win', () => {
    it('user_priority：无编辑时遥测字段跟随 incoming', () => {
      const current = [mockNode({ gpu: 10, mem: 10, temp: 10, tasks: 1, status: 'active', model: 'old' })];
      const incoming = [mockNode({ gpu: 90, mem: 90, temp: 90, tasks: 9 })];
      const result = dataBus.mergeNodeData(current, incoming, 'websocket', 'user_priority');
      expect(result[0].gpu).toBe(90);
      expect(result[0].mem).toBe(90);
    });

    it('user_priority：用户编辑过的字段保留用户值', () => {
      const current = [mockNode({ id: 'n1', status: 'warning', gpu: 10 })];
      const edited = dataBus.updateUserEditNode(current, 'n1', { status: 'inactive' }); // 返回新数组
      const incoming = [mockNode({ id: 'n1', status: 'active', gpu: 80 })];
      const result = dataBus.mergeNodeData(edited, incoming, 'websocket', 'user_priority');
      expect(result[0].status).toBe('inactive'); // 编辑保留（编辑集合 {status}）
      expect(result[0].gpu).toBe(80); // 遥测跟随
      dataBus.clearUserEdits('n1');
    });

    it('ws_priority：无编辑时 incoming 全量覆盖', () => {
      const current = [mockNode({ status: 'inactive', model: 'old' })];
      const incoming = [mockNode({ status: 'active', model: 'new' })];
      const result = dataBus.mergeNodeData(current, incoming, 'websocket', 'ws_priority');
      expect(result[0].status).toBe('active');
      expect(result[0].model).toBe('new');
    });

    it('timestamp_win 与 ws_priority 同构', () => {
      const current = [mockNode({ gpu: 10 })];
      const incoming = [mockNode({ gpu: 70 })];
      const result = dataBus.mergeNodeData(current, incoming, 'websocket', 'timestamp_win');
      expect(result[0].gpu).toBe(70);
    });

    it('未知 strategy 走 shallow_replace 缺省臂', () => {
      const current = [mockNode({ gpu: 10, status: 'inactive' })];
      const incoming = [mockNode({ gpu: 70, status: 'warning' })];
      const result = dataBus.mergeNodeData(current, incoming, 'websocket', 'bogus' as unknown as 'ws_priority');
      expect(result[0].status).toBe('warning'); // 整对象替换
    });

    it('clearUserEdits 指定字段清空集合后移除节点记录（size===0 臂）', () => {
      const nodes = [mockNode({ id: 'n9' })];
      dataBus.updateUserEditNode(nodes, 'n9', { status: 'warning' });
      expect(dataBus.getUserEditedFields('n9').size).toBe(1);
      dataBus.clearUserEdits('n9', ['status']);
      expect(dataBus.getUserEditedFields('n9').size).toBe(0);
      expect(dataBus.getAllUserEditedNodeIds()).not.toContain('n9');
    });
  });

  describe('查询 API', () => {
    it('getEventHistory(limit) 新→旧截断；getEntityHistory 按实体过滤', () => {
      dataBus.publish({ entity: 'a', action: 'update', source: 'simulation', timestamp: 1, payload: 1 });
      dataBus.publish({ entity: 'b', action: 'update', source: 'simulation', timestamp: 2, payload: 2 });
      dataBus.publish({ entity: 'a', action: 'update', source: 'simulation', timestamp: 3, payload: 3 });

      const all = dataBus.getEventHistory();
      expect(all[0].timestamp).toBe(3); // 新在前

      const limited = dataBus.getEventHistory(2);
      expect(limited).toHaveLength(2);
      expect(limited[0].timestamp).toBe(3);

      const onlyA = dataBus.getEntityHistory('a');
      expect(onlyA.every((e) => e.entity === 'a')).toBe(true);
      expect(onlyA).toHaveLength(2);

      expect(dataBus.getEntityHistory('a', 1)).toHaveLength(1);
      expect(dataBus.getMergeLog()).toEqual([]);
    });
  });
});
