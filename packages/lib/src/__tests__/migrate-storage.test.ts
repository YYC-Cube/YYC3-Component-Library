// ============================================================
// YYC³ · @yyc3/lib utils/migrate-storage 测试（S3 AI 域滚动批 · 2026-12-05）
// 源测试（D0）：KB-UI YYC3-AI-Family-Matrix __tests__/lib/migrate-storage.test.ts（真测试搬运+适配）
// 适配：import 改走 '../index' 桶；断言面原样保留
// ============================================================
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { migrateKey, migrateKeyAsArray, migrateKeyWithMerge, migrateRawString } from '../index';

describe('migrate-storage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('migrateKey', () => {
    it('should migrate valid JSON key', () => {
      localStorage.setItem('old-key', JSON.stringify({ name: 'test' }));
      const setter = vi.fn();
      const result = migrateKey('old-key', setter);
      expect(result).toBe(true);
      expect(setter).toHaveBeenCalledWith({ name: 'test' });
      expect(localStorage.getItem('old-key')).toBeNull();
    });

    it('should return false for missing key', () => {
      const setter = vi.fn();
      const result = migrateKey('missing', setter);
      expect(result).toBe(false);
      expect(setter).not.toHaveBeenCalled();
    });

    it('should return false for invalid JSON', () => {
      localStorage.setItem('bad-key', 'not-json{');
      const setter = vi.fn();
      const result = migrateKey('bad-key', setter);
      expect(result).toBe(false);
    });
  });

  describe('migrateKeyWithMerge', () => {
    it('should merge with defaults', () => {
      localStorage.setItem('config', JSON.stringify({ a: 1 }));
      const setter = vi.fn();
      const result = migrateKeyWithMerge('config', { a: 0, b: 2 }, setter);
      expect(result).toBe(true);
      expect(setter).toHaveBeenCalledWith({ a: 1, b: 2 });
    });

    it('should return false for missing key', () => {
      const setter = vi.fn();
      expect(migrateKeyWithMerge('missing', {}, setter)).toBe(false);
    });
  });

  describe('migrateKeyAsArray', () => {
    it('should migrate valid array', () => {
      localStorage.setItem('items', JSON.stringify([1, 2, 3]));
      const setter = vi.fn();
      expect(migrateKeyAsArray('items', setter)).toBe(true);
      expect(setter).toHaveBeenCalledWith([1, 2, 3]);
    });

    it('should reject non-array data', () => {
      localStorage.setItem('items', JSON.stringify({ not: 'array' }));
      const setter = vi.fn();
      expect(migrateKeyAsArray('items', setter)).toBe(false);
    });
  });

  describe('migrateRawString', () => {
    it('should migrate raw string without parsing', () => {
      localStorage.setItem('raw', 'hello world');
      const setter = vi.fn();
      expect(migrateRawString('raw', setter)).toBe(true);
      expect(setter).toHaveBeenCalledWith('hello world');
    });

    it('should return false for missing key', () => {
      expect(migrateRawString('missing', vi.fn())).toBe(false);
    });
  });
});
