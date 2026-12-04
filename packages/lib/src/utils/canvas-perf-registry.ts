// ============================================================
// YYC³ · @yyc3/lib utils（S3 AI 域滚动批·通用基础件第二批 · 2026-12-05）
// 源（D0 权威副本）：KB-UI YYC3-AI-Family-Matrix/src/app/lib/canvasPerfRegistry.ts
// 意图保留：Canvas 性能共享注册表（window 槽位挂载，跨组件共享绘制性能数据）
// 改造点：① 文件名 camelCase → kebab-case（CL 扁平命名惯例；源文件名非 API 面）
//         ② REGISTRY_KEY "__yyc3_canvas_perf__" 即 yyc3 命名空间，原样保留
// ============================================================

export interface CanvasPerfData {
  rippleCount: number
  particleCount: number
  drawTimeMs: number
  canvasFps: number
  isClimax: boolean
  lastUpdate: number
}

const DEFAULT_DATA: CanvasPerfData = {
  rippleCount: 0,
  particleCount: 0,
  drawTimeMs: 0,
  canvasFps: 0,
  isClimax: false,
  lastUpdate: 0,
}

const REGISTRY_KEY = '__yyc3_canvas_perf__'

/** 读取当前 Canvas 性能数据（未设置时返回默认值） */
export function getCanvasPerf(): CanvasPerfData {
  return (window as unknown as Record<string, CanvasPerfData>)[REGISTRY_KEY] || DEFAULT_DATA
}

/** 合并写入 Canvas 性能数据（部分更新 + lastUpdate 戳） */
export function setCanvasPerf(data: Partial<CanvasPerfData>): void {
  const current =
    (window as unknown as Record<string, CanvasPerfData>)[REGISTRY_KEY] ||
    { ...DEFAULT_DATA }
  ;(window as unknown as Record<string, CanvasPerfData>)[REGISTRY_KEY] = {
    ...current,
    ...data,
    lastUpdate: Date.now(),
  }
}
