// ============================================================
// YYC³ · @yyc3/education batch4 · message-storage 错误臂/同步臂白盒补测（B/F 冲门）
// ============================================================
// 目标（coverage-final 定位）：全 CRUD onerror reject 臂（脚本化假 db 直驱）、
// getLastSyncTime 缺值/错误双臂、initialize 升级已有 store 跳过臂（版本跃迁）、
// importMessages 坏 JSON catch 臂、导出→清空→导入往返、getInstance 复用臂。
// 真库路径（fake-indexeddb）由 batch2 message-storage.test.ts 覆盖——本件专攻错误/守卫臂。
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { messageStorage, type StoredMessage } from '../intelligent-ai-widget/message-storage';

const msg = (overrides: Partial<StoredMessage> & { id: string }): StoredMessage => ({
  role: 'user',
  content: `消息 ${overrides.id}`,
  timestamp: Date.now(),
  ...overrides,
});

// 脚本化假 db：store 方法返回可编程 request/tx，微任务时刻按 fire 脚本触发回调
// （服务侧先调方法后挂回调，微任务时序保证回调挂载先于触发）
const scriptedDb = (fire: (method: string, req: Record<string, unknown>, tx: Record<string, unknown>) => void) => {
  const tx: Record<string, unknown> = {};
  const scriptedStore = (): IDBObjectStore =>
    new Proxy(
      {},
      {
        get: (_t, method) =>
          () => {
            const req: Record<string, unknown> = {};
            Promise.resolve().then(() => fire(String(method), req, tx));
            return req as IDBRequest;
          },
      },
    );
  tx.objectStore = () =>
    new Proxy(
      {},
      {
        get: (_t, method) => (method === 'index' ? (_name: string) => scriptedStore() : () => {
          const req: Record<string, unknown> = {};
          Promise.resolve().then(() => fire(String(method), req, tx));
          return req as IDBRequest;
        }),
      },
    );
  return {
    transaction: () => tx as unknown as IDBTransaction,
    close: vi.fn(),
  } as unknown as IDBDatabase;
};

const failOnRequest = (method: string, req: Record<string, unknown>, tx: Record<string, unknown>) => {
  if (req.onerror) req.onerror({});
  else if (tx.onerror) tx.onerror({});
};

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.stubGlobal('indexedDB', new IDBFactory());
  (messageStorage as unknown as { db: unknown }).db = null;
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  delete (messageStorage as unknown as { DB_VERSION?: number }).DB_VERSION; // 撤销版本跃迁篡改
});

describe('education batch4 · message-storage 受控错误臂（CRUD reject 面）', () => {
  it('add/addBatch/update/delete/clear/get/list/search/timeRange/count/syncTime 全 onerror 臂', async () => {
    // 预置真库一条（确认服务可用），再切脚本化假 db 打错误面
    await messageStorage.addMessage(msg({ id: 'seed' }));

    (messageStorage as unknown as { db: IDBDatabase | null }).db = scriptedDb(failOnRequest);

    await expect(messageStorage.addMessage(msg({ id: 'x' }))).rejects.toThrow('添加消息失败');
    await expect(messageStorage.addMessages([msg({ id: 'y' })])).rejects.toThrow('批量添加消息失败');
    await expect(messageStorage.updateMessage('seed', { status: 'read' })).rejects.toThrow('获取消息失败');
    await expect(messageStorage.deleteMessage('seed')).rejects.toThrow('删除消息失败');
    await expect(messageStorage.clearMessages()).rejects.toThrow('清空消息失败');
    await expect(messageStorage.getMessage('seed')).rejects.toThrow('获取消息失败');
    await expect(messageStorage.getMessages({ page: 1, pageSize: 10 })).rejects.toThrow('获取消息列表失败');
    await expect(messageStorage.searchMessages('关键词')).rejects.toThrow('搜索消息失败');
    await expect(messageStorage.getMessagesByTimeRange(0, Date.now())).rejects.toThrow('按时间范围获取消息失败');
    await expect(messageStorage.getMessageCount()).rejects.toThrow('获取消息数量失败');
    await expect(messageStorage.updateLastSyncTime(Date.now())).rejects.toThrow('更新同步时间失败');
  });

  it('getLastSyncTime 三臂：onerror → resolve(0)；记录缺 lastSyncTime → 0；有值 → 值', async () => {
    // ① SYNC store get 请求 onerror → resolve(0) 臂
    (messageStorage as unknown as { db: IDBDatabase | null }).db = scriptedDb(failOnRequest);
    await expect(messageStorage.getLastSyncTime()).resolves.toBe(0);

    // ② 成功但记录缺 lastSyncTime → || 0 臂
    (messageStorage as unknown as { db: IDBDatabase | null }).db = scriptedDb((_m, req) => {
      req.result = {};
      req.onsuccess?.({ target: req });
    });
    await expect(messageStorage.getLastSyncTime()).resolves.toBe(0);

    // ③ 成功有值
    (messageStorage as unknown as { db: IDBDatabase | null }).db = scriptedDb((_m, req) => {
      req.result = { lastSyncTime: 123456 };
      req.onsuccess?.({ target: req });
    });
    await expect(messageStorage.getLastSyncTime()).resolves.toBe(123456);
  });

  it('initialize 升级臂：DB_VERSION 跃迁重开已存在库 → contains() 真 → 跳过创建', async () => {
    await messageStorage.addMessage(msg({ id: 'v1' })); // 建 v1 库（messages/sync 两 store 就位）
    // fake-indexeddb 版本跃迁会被未关闭的旧连接阻塞——先关旧连接再重开
    const oldConn = (messageStorage as unknown as { db: IDBDatabase | null }).db;
    oldConn?.close();
    (messageStorage as unknown as { DB_VERSION: number }).DB_VERSION = 2;
    (messageStorage as unknown as { db: IDBDatabase | null }).db = null;
    // v2 重开：upgrade 触发但两 store 已存在 → 跳过创建臂；旧数据可读
    await expect(messageStorage.getMessageCount()).resolves.toBe(1);
    // 恢复 v1 口径重开，确认服务仍可用（同样先关 v2 连接防阻塞）
    const v2Conn = (messageStorage as unknown as { db: IDBDatabase | null }).db;
    v2Conn?.close();
    delete (messageStorage as unknown as { DB_VERSION?: number }).DB_VERSION;
    (messageStorage as unknown as { db: IDBDatabase | null }).db = null;
    await expect(messageStorage.getMessageCount()).resolves.toBe(1);
  });
});

describe('education batch4 · message-storage 导入导出与单例臂', () => {
  it('导出→清空→导入往返 + importMessages 坏 JSON catch 臂', async () => {
    await messageStorage.addMessages([msg({ id: 'e1' }), msg({ id: 'e2', role: 'assistant' })]);
    const json = await messageStorage.exportMessages();
    expect(JSON.parse(json)).toHaveLength(2);

    await expect(messageStorage.importMessages('{这不是JSON')).rejects.toThrow('导入消息失败：');

    await messageStorage.clearMessages();
    await expect(messageStorage.getMessageCount()).resolves.toBe(0);
    await expect(messageStorage.importMessages(json)).resolves.toBe(2); // 往返复原
    await expect(messageStorage.getMessageCount()).resolves.toBe(2);
  });

  it('getInstance 复用臂：再次调用返回同实例', () => {
    const Ctor = Object.getPrototypeOf(messageStorage).constructor as { getInstance: () => unknown };
    expect(Ctor.getInstance()).toBe(messageStorage);
  });
});
