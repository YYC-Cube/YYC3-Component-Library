// ============================================================
// YYC³ · @yyc3/lib utils（S3 管理域滚动批 · 2026-12-05）
// 源（D0 权威副本）：KB-UI YYC3-Clube-Management-System/lib/utils/storage.ts（mockDB 段）
// 意图保留：localStorage 键空间隔离的数组型模拟数据库（get/set 语义不变）
// 改造点：'ktv_admin_' 品牌前缀 → 'yyc3_mock_'；业务种子数据不入（lib 不携带业务数据）；
//         补 remove/clear 两个集合级维护方法（源 storage 同名能力对齐）
// ============================================================

const MOCK_DB_PREFIX = 'yyc3_mock_'

function readCollection<T>(key: string): T[] | null {
  if (typeof window === 'undefined') return null

  try {
    const item = window.localStorage.getItem(MOCK_DB_PREFIX + key)
    if (!item) return null

    return JSON.parse(item) as T[]
  } catch (error) {
    console.error('[yyc3-lib] mockDB 读取失败:', error)
    return null
  }
}

function writeCollection<T>(key: string, value: T[]): void {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(MOCK_DB_PREFIX + key, JSON.stringify(value))
  } catch (error) {
    console.error('[yyc3-lib] mockDB 写入失败:', error)
  }
}

/**
 * 数组型模拟数据库（管理后台服务层的默认存储后端）
 * 键空间隔离：实际 localStorage 键为 `yyc3_mock_db_<key>`，不污染宿主应用键空间
 */
export const mockDB = {
  /** 读取集合；键不存在或反序列化失败返回 null（与源实现一致，不返回空数组） */
  get<T>(key: string): T[] | null {
    return readCollection<T>(`db_${key}`)
  },

  /** 覆写集合 */
  set<T>(key: string, value: T[]): void {
    writeCollection(`db_${key}`, value)
  },

  /** 删除集合键 */
  remove(key: string): void {
    if (typeof window === 'undefined') return
    window.localStorage.removeItem(MOCK_DB_PREFIX + `db_${key}`)
  },

  /** 清空全部 mock 集合（只清 yyc3_mock_ 前缀键，不动宿主应用其余键） */
  clear(): void {
    if (typeof window === 'undefined') return
    const keys = Object.keys(window.localStorage)
    keys.forEach((key) => {
      if (key.startsWith(MOCK_DB_PREFIX)) {
        window.localStorage.removeItem(key)
      }
    })
  },
}
