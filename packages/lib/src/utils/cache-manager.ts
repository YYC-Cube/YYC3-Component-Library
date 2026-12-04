// ============================================================
// YYC³ · @yyc3/lib utils（S3 AI 域滚动批·通用基础件第一批 · 2026-12-05）
// 源（D0 权威副本）：KB-UI YYC3-AI-Family-Matrix/src/app/lib/cache-manager.ts
// 意图保留：TTL + LRU 逐出 + 命中率统计 + getOrSet（同步/异步工厂）+ 全局命名缓存
// 改造点：NodeJS.Timeout → ReturnType<typeof setInterval>（lib 不绑 Node 类型面）
// ============================================================

export interface CacheOptions<T> {
  ttl?: number
  maxSize?: number
  serializer?: (data: T) => string
  deserializer?: (data: string) => T
  onEvict?: (key: string, value: T) => void
}

interface CacheEntry<T> {
  value: T
  timestamp: number
  ttl: number
  hits: number
}

export class CacheManager<T = unknown> {
  private cache: Map<string, CacheEntry<T>> = new Map()
  private maxSize: number
  private defaultTTL: number
  private stats = { hits: 0, misses: 0, evictions: 0 }
  private cleanupInterval: ReturnType<typeof setInterval> | null = null

  constructor(options: CacheOptions<T> = {}) {
    this.maxSize = options.maxSize ?? 100
    this.defaultTTL = options.ttl ?? 5 * 60 * 1000

    if (typeof window !== 'undefined') {
      this.cleanupInterval = setInterval(() => this.cleanup(), 60 * 1000)
    }
  }

  get(key: string): T | undefined {
    const entry = this.cache.get(key)

    if (!entry) {
      this.stats.misses++
      return undefined
    }

    const now = Date.now()
    const isExpired = now - entry.timestamp > entry.ttl

    if (isExpired) {
      this.cache.delete(key)
      this.stats.misses++
      return undefined
    }

    entry.hits++
    this.stats.hits++

    // LRU 触达：删后重插保持新鲜度序
    this.cache.delete(key)
    this.cache.set(key, entry)

    return entry.value
  }

  set(key: string, value: T, ttl?: number): void {
    if (this.cache.size >= this.maxSize && !this.cache.has(key)) {
      this.evictLRU()
    }

    const entry: CacheEntry<T> = {
      value,
      timestamp: Date.now(),
      ttl: ttl ?? this.defaultTTL,
      hits: 0,
    }

    this.cache.set(key, entry)
  }

  has(key: string): boolean {
    return this.get(key) !== undefined
  }

  delete(key: string): boolean {
    return this.cache.delete(key)
  }

  clear(): void {
    this.cache.clear()
    this.stats = { hits: 0, misses: 0, evictions: 0 }
  }

  get size(): number {
    return this.cache.size
  }

  getStats() {
    const total = this.stats.hits + this.stats.misses
    return {
      ...this.stats,
      hitRate: total > 0 ? (this.stats.hits / total) * 100 : 0,
      size: this.cache.size,
      maxSize: this.maxSize,
    }
  }

  getOrSet(key: string, factory: () => T | Promise<T>, ttl?: number): T | Promise<T> {
    const cached = this.get(key)
    if (cached !== undefined) {
      return cached
    }

    const value = factory()

    if (value instanceof Promise) {
      return value.then(resolved => {
        this.set(key, resolved, ttl)
        return resolved
      })
    }

    this.set(key, value, ttl)
    return value
  }

  keys(): string[] {
    return Array.from(this.cache.keys())
  }

  values(): T[] {
    return Array.from(this.cache.values()).map(entry => entry.value)
  }

  private evictLRU(): void {
    let lruKey: string | null = null
    let oldestAccess = Infinity

    for (const [key, entry] of this.cache.entries()) {
      const lastAccess = entry.timestamp + (entry.hits * 1000)
      if (lastAccess < oldestAccess) {
        oldestAccess = lastAccess
        lruKey = key
      }
    }

    if (lruKey) {
      this.cache.delete(lruKey)
      this.stats.evictions++
    }
  }

  private cleanup(): void {
    const now = Date.now()
    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > entry.ttl) {
        this.cache.delete(key)
      }
    }
  }

  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval)
    }
    this.clear()
  }
}

export function createCache<T = unknown>(options?: CacheOptions<T>): CacheManager<T> {
  return new CacheManager<T>(options)
}

const globalCaches = new Map<string, CacheManager>()

export function getGlobalCache<T = unknown>(name: string, options?: CacheOptions<T>): CacheManager<T> {
  let cache = globalCaches.get(name) as CacheManager<T> | undefined

  if (!cache) {
    cache = new CacheManager<T>(options)
    globalCaches.set(name, cache)
  }

  return cache
}

export function clearAllGlobalCaches(): void {
  for (const cache of globalCaches.values()) {
    cache.destroy()
  }
  globalCaches.clear()
}
