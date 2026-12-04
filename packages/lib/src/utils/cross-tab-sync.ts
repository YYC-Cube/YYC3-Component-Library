// ============================================================
// YYC³ · @yyc3/lib utils（S3 AI 域滚动批·通用基础件第一批 · 2026-12-05）
// 源（D0 权威副本）：KB-UI YYC3-AI-Family-Matrix/src/app/lib/cross-tab-sync.ts
// 意图保留：跨标签页数据同步（BroadcastChannel，仅同步用户编辑操作）
// 改造点：① Set<Function> → Set<CrossTabHandler>（handler 签名显式化，严格模式友好）
//         ② yyc3-* 频道名即 yyc3 命名空间，原样保留
// ============================================================

const CHANNEL_NAME = 'yyc3-unified-store-sync'

export type CrossTabSyncMessage =
  | { type: 'NODE_UPDATE'; payload: { id: string; updates: Record<string, unknown> } }
  | { type: 'NODE_ADD'; payload: Record<string, unknown> }
  | { type: 'NODE_REMOVE'; payload: { id: string } }
  | { type: 'METRICS_UPDATE'; payload: { slice: string; data: unknown } }
  | { type: 'APP_OP_ADD'; payload: unknown }
  | { type: 'PING' }
  | { type: 'PONG'; tabId: string }

export type CrossTabMessageType = CrossTabSyncMessage['type']
type CrossTabHandler = (payload: unknown) => void

let channel: BroadcastChannel | null = null
const listeners = new Map<string, Set<CrossTabHandler>>()
const TAB_ID = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`

export function initCrossTabSync(): void {
  if (typeof BroadcastChannel === 'undefined') {
    return
  }

  try {
    channel = new BroadcastChannel(CHANNEL_NAME)
    channel.onmessage = handleIncoming
    channel.postMessage({ type: 'PING' } as CrossTabSyncMessage)

    console.info(`[CrossTabSync] Initialized tab ${TAB_ID}`)
  } catch {
    console.warn('[CrossTabSync] BroadcastChannel not available')
  }
}

function handleIncoming(event: MessageEvent<CrossTabSyncMessage>): void {
  const msg = event.data

  if (msg.type === 'PONG') {
    return
  }
  if (msg.type === 'PING') {
    channel?.postMessage({ type: 'PONG', tabId: TAB_ID } as CrossTabSyncMessage)
    return
  }

  const typeListeners = listeners.get(msg.type)
  if (typeListeners) {
    typeListeners.forEach((fn) => fn(msg.payload))
  }
}

export function onCrossTabMessage(type: CrossTabMessageType, handler: CrossTabHandler): () => void {
  if (!listeners.has(type)) {
    listeners.set(type, new Set())
  }
  listeners.get(type)!.add(handler)

  return () => {
    listeners.get(type)?.delete(handler)
  }
}

export function broadcastNodeUpdate(id: string, updates: Record<string, unknown>): void {
  channel?.postMessage({ type: 'NODE_UPDATE', payload: { id, updates } })
}

export function broadcastNodeAdd(data: Record<string, unknown>): void {
  channel?.postMessage({ type: 'NODE_ADD', payload: data })
}

export function broadcastNodeRemove(id: string): void {
  channel?.postMessage({ type: 'NODE_REMOVE', payload: { id } })
}

export function getTabId(): string {
  return TAB_ID
}

export function destroyCrossTabSync(): void {
  channel?.close()
  channel = null
  listeners.clear()
}
