// ============================================================
// YYC³ · @yyc3/lib utils/mock-db 测试（S3 管理域滚动批 · 2026-12-05）
// 覆盖对象：get/set/remove/clear 全公开面 + SSR 守卫两臂 + 反序列化失败分支
// 约定：import 一律走 '../index' 桶；SSR 臂用 vi.stubGlobal('window', undefined)
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mockDB } from '../index';

interface Row {
  id: number;
  name: string;
}

describe('mockDB（数组型模拟数据库）', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('set/get 往返：写入后读取得到等值集合', () => {
    const rows: Row[] = [
      { id: 1, name: 'a' },
      { id: 2, name: 'b' },
    ];
    mockDB.set<Row>('rows', rows);
    expect(mockDB.get<Row>('rows')).toEqual(rows);
  });

  it('get 不存在的键返回 null（不返回空数组，与源语义一致）', () => {
    expect(mockDB.get<Row>('missing')).toBeNull();
  });

  it('get 反序列化失败返回 null 并记录错误（JSON 坏值分支）', () => {
    window.localStorage.setItem('yyc3_mock_db_bad', '{broken json');
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(mockDB.get<Row>('bad')).toBeNull();
    expect(errSpy).toHaveBeenCalledTimes(1);
  });

  it('remove 删除集合键', () => {
    mockDB.set<Row>('rows', [{ id: 1, name: 'a' }]);
    mockDB.remove('rows');
    expect(mockDB.get<Row>('rows')).toBeNull();
  });

  it('clear 只清 yyc3_mock_ 前缀键，不动宿主应用其余键', () => {
    mockDB.set<Row>('rows', [{ id: 1, name: 'a' }]);
    mockDB.set<Row>('logs', [{ id: 2, name: 'b' }]);
    window.localStorage.setItem('foreign_key', 'keep-me');

    mockDB.clear();

    expect(mockDB.get<Row>('rows')).toBeNull();
    expect(mockDB.get<Row>('logs')).toBeNull();
    expect(window.localStorage.getItem('foreign_key')).toBe('keep-me');
  });

  it('SSR 臂：window 缺失时 get 返回 null', () => {
    vi.stubGlobal('window', undefined);
    expect(mockDB.get<Row>('rows')).toBeNull();
  });

  it('SSR 臂：window 缺失时 set/remove/clear 静默无操作', () => {
    vi.stubGlobal('window', undefined);
    expect(() => mockDB.set('rows', [{ id: 1, name: 'a' }])).not.toThrow();
    expect(() => mockDB.remove('rows')).not.toThrow();
    expect(() => mockDB.clear()).not.toThrow();
  });

  it('set 写入失败（localStorage 异常）静默记录错误不抛出', () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    expect(() => mockDB.set('rows', [{ id: 1, name: 'a' }])).not.toThrow();
    expect(errSpy).toHaveBeenCalledTimes(1);
  });

  it('键空间隔离：不同键互不干扰', () => {
    mockDB.set<Row>('a', [{ id: 1, name: 'a' }]);
    mockDB.set<Row>('b', [{ id: 2, name: 'b' }]);
    expect(mockDB.get<Row>('a')).toHaveLength(1);
    expect(mockDB.get<Row>('b')).toHaveLength(1);
    expect(mockDB.get<Row>('a')).not.toEqual(mockDB.get<Row>('b'));
  });
});
