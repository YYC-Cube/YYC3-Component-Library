// ============================================================
// YYC³ · @yyc3/lib utils/canvas-perf-registry 测试（S3 AI 域滚动批 · 2026-12-05）
// 源测试（D0）：KB-UI YYC3-AI-Family-Matrix __tests__/lib/canvas-perf-registry.test.ts（真测试搬运+适配）
// 适配：import 改走 '../index' 桶；断言面原样保留
// ============================================================
import { describe, it, expect, beforeEach } from 'vitest';
import { getCanvasPerf, setCanvasPerf } from '../index';

describe('canvasPerfRegistry', () => {
  const REGISTRY_KEY = '__yyc3_canvas_perf__';

  beforeEach(() => {
    delete (window as unknown as Record<string, unknown>)[REGISTRY_KEY];
  });

  it('should return defaults when no data set', () => {
    const data = getCanvasPerf();
    expect(data.rippleCount).toBe(0);
    expect(data.particleCount).toBe(0);
    expect(data.canvasFps).toBe(0);
    expect(data.isClimax).toBe(false);
  });

  it('should set partial data and merge with defaults', () => {
    setCanvasPerf({ rippleCount: 5 });
    const data = getCanvasPerf();
    expect(data.rippleCount).toBe(5);
    expect(data.particleCount).toBe(0);
    expect(data.lastUpdate).toBeGreaterThan(0);
  });

  it('should accumulate updates', () => {
    setCanvasPerf({ rippleCount: 3 });
    setCanvasPerf({ particleCount: 100 });
    const data = getCanvasPerf();
    expect(data.rippleCount).toBe(3);
    expect(data.particleCount).toBe(100);
  });

  it('should override existing values', () => {
    setCanvasPerf({ canvasFps: 60 });
    setCanvasPerf({ canvasFps: 30 });
    expect(getCanvasPerf().canvasFps).toBe(30);
  });

  it('isClimax 布尔位可置位与复位', () => {
    setCanvasPerf({ isClimax: true, drawTimeMs: 12.5 });
    expect(getCanvasPerf().isClimax).toBe(true);
    expect(getCanvasPerf().drawTimeMs).toBe(12.5);
    setCanvasPerf({ isClimax: false });
    expect(getCanvasPerf().isClimax).toBe(false);
  });
});
