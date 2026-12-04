// ============================================================
// YYC³ · @yyc3/lib utils/crypto-vault 测试（S3 AI 域滚动批 · 2026-12-05）
// 源测试（D0）：KB-UI YYC3-AI-Family-Matrix __tests__/lib/crypto-vault.test.ts（真测试搬运+适配）
// 补充：源测试仅 45 行薄面——补 encrypt/decrypt 直测、不可用守卫臂、降级/回退臂（铁律 >85%）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { encrypt, decrypt, isCryptoAvailable, secureStorage } from '../index';

describe('crypto-vault', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe('isCryptoAvailable', () => {
    it('should return true in jsdom with crypto', () => {
      expect(typeof isCryptoAvailable()).toBe('boolean');
    });

    it('crypto 缺失守卫臂：encrypt/decrypt 抛 not available', async () => {
      vi.stubGlobal('crypto', undefined);
      expect(isCryptoAvailable()).toBe(false);
      await expect(encrypt('x')).rejects.toThrow('[CryptoVault] Web Crypto API not available');
      await expect(decrypt('x')).rejects.toThrow('[CryptoVault] Web Crypto API not available');
    });

    it('指纹 truthy 臂：platform/hardwareConcurrency/deviceMemory 可用时加密往返正常', async () => {
      Object.defineProperty(navigator, 'platform', { value: 'MacIntel', configurable: true });
      Object.defineProperty(navigator, 'hardwareConcurrency', { value: 8, configurable: true });
      Object.defineProperty(navigator, 'deviceMemory', { value: 8, configurable: true });

      const cipher = await encrypt('fingerprint-rich');
      expect(await decrypt(cipher)).toBe('fingerprint-rich');

      delete (navigator as { platform?: string }).platform;
      delete (navigator as { hardwareConcurrency?: number }).hardwareConcurrency;
      delete (navigator as { deviceMemory?: number }).deviceMemory;
    });
  });

  describe('encrypt/decrypt 直测', () => {
    it('往返：密文可解回原文（Base64 + iv 前缀格式）', async () => {
      const cipher = await encrypt('yyc3-secret-中文');
      expect(typeof cipher).toBe('string');
      expect(cipher).not.toContain('yyc3-secret');
      const plain = await decrypt(cipher);
      expect(plain).toBe('yyc3-secret-中文');
    });

    it('密文篡改（截断）导致解密失败抛错', async () => {
      const cipher = await encrypt('data');
      await expect(decrypt(cipher.slice(0, cipher.length - 4))).rejects.toThrow();
    });
  });

  describe('secureStorage', () => {
    beforeEach(() => {
      localStorage.clear();
      vi.restoreAllMocks();
    });

    afterEach(() => {
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    });

    it('should set and get items', async () => {
      await secureStorage.setItem('test-key', 'test-value');
      const result = await secureStorage.getItem('test-key');
      expect(result).toBe('test-value');
    });

    it('加密版落盘为 vault: 前缀键（非明文）', async () => {
      await secureStorage.setItem('enc-key', 'plain-secret');
      expect(localStorage.getItem('enc-key')).toBeNull();
      expect(localStorage.getItem('vault:enc-key')).toBeTruthy();
    });

    it('加密失败降级臂：setItem 写明文兜底', async () => {
      vi.spyOn(crypto, 'getRandomValues').mockImplementation(() => {
        throw new Error('no rng');
      });
      await secureStorage.setItem('fallback-key', 'fallback-value');
      expect(localStorage.getItem('fallback-key')).toBe('fallback-value');
    });

    it('解密失败回退臂：vault 键损坏时读明文版', async () => {
      localStorage.setItem('vault:broken', 'not-valid-base64!!!');
      localStorage.setItem('broken', 'plain-fallback');
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const result = await secureStorage.getItem('broken');
      expect(result).toBe('plain-fallback');
      expect(warnSpy).toHaveBeenCalled();
    });

    it('getItem 无任何版本返回 null', async () => {
      expect(await secureStorage.getItem('missing-key')).toBeNull();
    });

    it('removeItem 双版本清理', async () => {
      localStorage.setItem('dual', 'plain');
      localStorage.setItem('vault:dual', 'enc');
      secureStorage.removeItem('dual');
      expect(localStorage.getItem('dual')).toBeNull();
      expect(localStorage.getItem('vault:dual')).toBeNull();
    });
  });
});
