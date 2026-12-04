// ============================================================
// YYC³ · @yyc3/lib utils（S3 AI 域滚动批·通用基础件第二批 · 2026-12-05）
// 源（D0 权威副本）：KB-UI YYC3-AI-Family-Matrix/src/app/lib/migrate-storage.ts
// 意图保留：localStorage → 状态库迁移工具集（读取→回调→删键的原子迁移四式）
// 改造点：仅横幅统一；零依赖零品牌，源样直移
// ============================================================

/**
 * 从 localStorage 读取 JSON 并回调，成功后删除 key
 * 返回是否成功迁移
 */
export function migrateKey<T>(key: string, setter: (value: T) => void): boolean {
  try {
    const raw = localStorage.getItem(key)
    if (raw) {
      setter(JSON.parse(raw))
      localStorage.removeItem(key)
      return true
    }
  } catch {
    /* ignore */
  }
  return false
}

/**
 * 读取 JSON 后与默认值合并（远端覆盖同 key 默认），再回调
 */
export function migrateKeyWithMerge<T extends object>(
  key: string,
  defaults: T,
  setter: (value: T) => void,
): boolean {
  try {
    const raw = localStorage.getItem(key)
    if (raw) {
      setter({ ...defaults, ...JSON.parse(raw) })
      localStorage.removeItem(key)
      return true
    }
  } catch {
    /* ignore */
  }
  return false
}

/**
 * 读取 JSON 并验证为数组，再回调
 */
export function migrateKeyAsArray<T>(key: string, setter: (value: T[]) => void): boolean {
  try {
    const raw = localStorage.getItem(key)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        setter(parsed)
        localStorage.removeItem(key)
        return true
      }
    }
  } catch {
    /* ignore */
  }
  return false
}

/**
 * 读取原始字符串（不做 JSON.parse），再回调
 */
export function migrateRawString(key: string, setter: (value: string) => void): boolean {
  try {
    const raw = localStorage.getItem(key)
    if (raw) {
      setter(raw)
      localStorage.removeItem(key)
      return true
    }
  } catch {
    /* ignore */
  }
  return false
}
