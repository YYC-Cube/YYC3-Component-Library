// ============================================================
// YYC³ · @yyc3/lib utils/create-local-store 测试（S3 AI 域滚动批 · 2026-12-05）
// 源测试（D0）：KB-UI YYC3-AI-Family-Matrix __tests__/lib/create-local-store.test.ts（真测试搬运+适配）
// 适配：import 改走 '../index' 桶
// 补充：debounce 防抖臂（fake timers）/ 事务 update/remove/removeBatch 臂 / 校验拒绝三臂
// ============================================================
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { createLocalStore } from '../index';

interface TestItem {
  id: string;
  name: string;
  value?: number;
}

describe('createLocalStore', () => {
  const DEFAULTS: TestItem[] = [
    { id: 'd-1', name: 'default-1', value: 10 },
    { id: 'd-2', name: 'default-2', value: 20 },
  ];

  let store: ReturnType<typeof createLocalStore<TestItem>>;

  beforeEach(() => {
    localStorage.clear();
    store = createLocalStore('test-store', DEFAULTS, 'item');
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('basic CRUD', () => {
    it('should load defaults on first access', () => {
      expect(store.getAll()).toHaveLength(2);
      expect(store.getById('d-1')?.name).toBe('default-1');
    });

    it('should add items', () => {
      const item = store.add({ name: 'new-item' });
      expect(item.name).toBe('new-item');
      expect(item.id).toMatch(/^item-/);
      expect(store.count()).toBe(3);
    });

    it('should update items', () => {
      const updated = store.update('d-1', { name: 'updated' });
      expect(updated?.name).toBe('updated');
    });

    it('should return null for non-existent update', () => {
      expect(store.update('missing', { name: 'x' })).toBeNull();
    });

    it('should remove items', () => {
      expect(store.remove('d-1')).toBe(true);
      expect(store.count()).toBe(1);
    });

    it('should return false for non-existent remove', () => {
      expect(store.remove('missing')).toBe(false);
    });

    it('should remove batch', () => {
      const removed = store.removeBatch(['d-1', 'd-2']);
      expect(removed).toBe(2);
      expect(store.count()).toBe(0);
    });

    it('should reset to defaults', () => {
      store.add({ name: 'extra' });
      const reset = store.reset();
      expect(reset).toHaveLength(2);
      expect(store.count()).toBe(2);
    });

    it('should count items', () => {
      expect(store.count()).toBe(2);
    });
  });

  describe('persistence', () => {
    it('should persist to localStorage', () => {
      store.add({ name: 'persisted' });
      const raw = localStorage.getItem('test-store');
      expect(raw).toBeTruthy();
      const parsed = JSON.parse(raw!);
      expect(parsed).toHaveLength(3);
    });

    it('should load from localStorage on next instance', () => {
      store.add({ name: 'persisted' });
      const store2 = createLocalStore('test-store', DEFAULTS, 'item');
      expect(store2.count()).toBe(3);
      expect(store2.getAll().find((i) => i.name === 'persisted')).toBeDefined();
    });

    it('非数组存量被忽略走默认值', () => {
      localStorage.setItem('test-store', JSON.stringify({ not: 'array' }));
      const store2 = createLocalStore('test-store', DEFAULTS, 'item');
      expect(store2.count()).toBe(2);
    });
  });

  describe('debounce', () => {
    it('debounceMs>0 时写入延迟生效（fake timers；默认值种子不受防抖管辖）', () => {
      vi.useFakeTimers();
      const debounced = createLocalStore<TestItem>('deb-store', DEFAULTS, 'item', { debounceMs: 100 });
      debounced.add({ name: 'later' });
      // 未到时点：内存可见 3 条；localStorage 仍为首访种子（2 条默认值）
      expect(debounced.count()).toBe(3);
      const seeded = JSON.parse(localStorage.getItem('deb-store')!);
      expect(seeded).toHaveLength(2);

      vi.advanceTimersByTime(150);
      const parsed = JSON.parse(localStorage.getItem('deb-store')!);
      expect(parsed).toHaveLength(3);
    });

    it('debounce 窗口内连续写只落最后一次', () => {
      vi.useFakeTimers();
      const debounced = createLocalStore<TestItem>('deb-store2', DEFAULTS, 'item', { debounceMs: 100 });
      debounced.add({ name: 'a' });
      debounced.add({ name: 'b' });
      vi.advanceTimersByTime(150);
      const parsed = JSON.parse(localStorage.getItem('deb-store2')!);
      expect(parsed).toHaveLength(4);
    });
  });

  describe('export/import', () => {
    it('should export data as JSON', () => {
      const json = store.exportData();
      const parsed = JSON.parse(json);
      expect(parsed._key).toBe('test-store');
      expect(parsed.data).toHaveLength(2);
    });

    it('should import valid data', () => {
      const json = JSON.stringify([{ id: 'imp-1', name: 'imported' }]);
      expect(store.importData(json)).toBe(true);
      expect(store.getById('imp-1')?.name).toBe('imported');
    });

    it('should reject invalid JSON', () => {
      expect(store.importData('not json')).toBe(false);
    });

    it('should reject non-array data', () => {
      expect(store.importData(JSON.stringify({ not: 'array' }))).toBe(false);
    });
  });

  describe('transactions', () => {
    it('should commit transaction', () => {
      const tx = store.transaction();
      tx.add({ name: 'tx-item' });
      tx.remove('d-1');
      expect(tx.commit()).toBe(true);
      expect(store.getById('d-1')).toBeUndefined();
      expect(store.getAll().find((i) => i.name === 'tx-item')).toBeDefined();
    });

    it('should track changes', () => {
      const tx = store.transaction();
      tx.add({ name: 'new' });
      tx.update('d-1', { name: 'changed' });
      const changes = tx.getChanges();
      expect(changes).toHaveLength(2);
      expect(changes[0].type).toBe('add');
      expect(changes[1].type).toBe('update');
    });

    it('事务 update/remove/removeBatch 快照内生效', () => {
      const tx = store.transaction();
      tx.update('d-1', { value: 99 });
      tx.remove('d-2');
      tx.removeBatch(['d-1']);
      expect(tx.getChanges()).toHaveLength(3);
      expect(tx.commit()).toBe(true);
      expect(store.count()).toBe(0);
    });

    it('rollback 未提交时静默不影响数据（no-op 臂）', () => {
      const tx = store.transaction();
      tx.add({ name: 'discard' });
      expect(() => tx.rollback()).not.toThrow();
      expect(store.count()).toBe(2); // 快照丢弃，真实数据不变
    });

    it('should prevent double commit', () => {
      const tx = store.transaction();
      tx.commit();
      expect(tx.commit()).toBe(false);
    });

    it('should throw on add after commit', () => {
      const tx = store.transaction();
      tx.commit();
      expect(() => tx.add({ name: 'late' })).toThrow('Transaction already committed');
    });

    it('commit 后 update/remove/removeBatch 同样抛错', () => {
      const tx = store.transaction();
      tx.commit();
      expect(() => tx.update('d-1', {})).toThrow('Transaction already committed');
      expect(() => tx.remove('d-1')).toThrow('Transaction already committed');
      expect(() => tx.removeBatch(['d-1'])).toThrow('Transaction already committed');
    });

    it('should throw on rollback after commit', () => {
      const tx = store.transaction();
      tx.commit();
      expect(() => tx.rollback()).toThrow('Cannot rollback committed transaction');
    });
  });

  describe('cache', () => {
    it('should clear cache', () => {
      store.getAll();
      store.clearCache();
      const stats = store.getCacheStats();
      expect(stats.size).toBeGreaterThanOrEqual(0);
    });

    it('should track cache stats', () => {
      store.getAll();
      store.getAll();
      const stats = store.getCacheStats();
      expect(stats.hits).toBeGreaterThan(0);
    });
  });

  describe('validate', () => {
    it('should return valid when no validator', () => {
      const result = store.validate({ name: 'test' });
      expect(result.valid).toBe(true);
      expect(result.errors).toEqual([]);
    });

    it('add 校验拒绝臂：抛 Validation failed', () => {
      const guarded = createLocalStore<TestItem>('guard-store', DEFAULTS, 'item', {
        validator: (item) => (item.name ? { valid: true, errors: [] } : { valid: false, errors: ['name 必填'] }),
      });
      expect(() => guarded.add({} as { name?: string } as TestItem)).toThrow('Validation failed: name 必填');
    });

    it('update 校验拒绝臂：合并后校验', () => {
      const guarded = createLocalStore<TestItem>('guard-store2', DEFAULTS, 'item', {
        validator: (item) => (item.value === -1 ? { valid: false, errors: ['value 不能为 -1'] } : { valid: true, errors: [] }),
      });
      expect(() => guarded.update('d-1', { value: -1 })).toThrow('Validation failed: value 不能为 -1');
    });

    it('importData 校验拒绝臂：任一项不合法即整批拒绝', () => {
      const guarded = createLocalStore<TestItem>('guard-store3', DEFAULTS, 'item', {
        validator: (item) => (item.name === 'bad' ? { valid: false, errors: ['bad item'] } : { valid: true, errors: [] }),
      });
      const json = JSON.stringify([{ id: 'ok-1', name: 'good' }, { id: 'bad-1', name: 'bad' }]);
      expect(guarded.importData(json)).toBe(false);
    });
  });
});
