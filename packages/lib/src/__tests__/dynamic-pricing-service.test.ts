// ============================================================
// YYC³ · @yyc3/lib services/dynamic-pricing-service 测试（S3 管理域滚动批·续批 · 2026-12-05）
// 覆盖对象：需求预测（季节/趋势/基线/钳制）+ 价格优化（需求四臂/竞争四臂/约束钳制/弹性）
//           + 收益最大化（规则链/周末臂/钳制臂）+ Proxy 懒单例两臂
// 约定：import 一律走 '../index' 桶；maximizeRevenue 用 setSystemTime 固定周三消除周末随机性
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  DynamicPricingEngine,
  dynamicPricingEngine,
} from '../index';
import type {
  TimeSlot,
  HistoricalData,
  DemandForecast,
  CompetitorPrice,
  PricingConstraints,
  PriceStrategy,
  Capacity,
} from '../index';

const weekdaySlot: TimeSlot = { startTime: '10:00', endTime: '12:00', dayOfWeek: 3 };
const weekendSlot: TimeSlot = { startTime: '10:00', endTime: '12:00', dayOfWeek: 6 };

const hist = (roomType: HistoricalData['roomType'], occupancyRate: number): HistoricalData => ({
  date: new Date(),
  roomType,
  price: 100,
  occupancyRate,
  revenue: occupancyRate * 100,
});

const forecast = (predictedDemand: number, roomType: DemandForecast['roomType'] = 'medium'): DemandForecast => ({
  timeSlot: weekdaySlot,
  roomType,
  predictedDemand,
  confidence: 0.85,
  factors: { seasonality: 0, trend: 0, events: 0, weather: 0 },
});

const competitors = (...prices: number[]): CompetitorPrice[] =>
  prices.map((price, i) => ({
    competitorId: `c${i}`,
    roomType: 'medium' as const,
    price,
    distance: 1,
    rating: 4,
  }));

const constraints: PricingConstraints = { minPrice: 0, maxPrice: 9999, minMargin: 0, maxDiscount: 1 };

const strategy = (...adjustments: number[]): PriceStrategy => ({
  name: 's',
  description: 'd',
  rules: adjustments.map((adjustment, i) => ({ condition: `r${i}`, adjustment, reason: 'rr' })),
});

const capacity: Capacity = { roomType: 'medium', totalRooms: 10, availableRooms: 5 };

describe('DynamicPricingEngine（动态定价引擎）', () => {
  let engine: DynamicPricingEngine;

  beforeEach(() => {
    engine = new DynamicPricingEngine();
    // 固定为「下一个周三」，消除 maximizeRevenue 的周末随机性（动态计算，不依赖真实日历）
    const wednesday = new Date();
    wednesday.setDate(wednesday.getDate() + ((3 - wednesday.getDay() + 7) % 7 || 7));
    wednesday.setHours(10, 0, 0, 0);
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(wednesday);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('predictDemand', () => {
    it('周末臂：seasonality=0.3；工作日臂：0', async () => {
      const weekend = await engine.predictDemand(weekendSlot, 'small', []);
      expect(weekend.factors.seasonality).toBe(0.3);
      expect(weekend.predictedDemand).toBeCloseTo(0.5 * 1.3, 5); // 空历史基线 0.5

      const weekday = await engine.predictDemand(weekdaySlot, 'small', []);
      expect(weekday.factors.seasonality).toBe(0);
    });

    it('趋势臂：40 条历史（slice(-30) 截断生效）近期走高 trend>0；少于 2 条 trend=0', async () => {
      // 前 20 条 @0.2 + 后 20 条 @0.6：avgRecent=(10×0.2+20×0.6)/30≈0.4667 > avgAll=0.4 → trend>0
      const history = [
        ...Array.from({ length: 20 }, () => hist('small', 0.2)),
        ...Array.from({ length: 20 }, () => hist('small', 0.6)),
      ];
      const rising = await engine.predictDemand(weekdaySlot, 'small', history);
      expect(rising.factors.trend).toBeGreaterThan(0);

      const tooFew = await engine.predictDemand(weekdaySlot, 'small', [hist('small', 0.5)]);
      expect(tooFew.factors.trend).toBe(0);
    });

    it('基线：同房型均值过滤（他房型不计入）；无同房型数据回退 0.5', async () => {
      const mixed = await engine.predictDemand(weekdaySlot, 'vip', [
        hist('vip', 0.4),
        hist('vip', 0.6),
        hist('small', 0.9),
      ]);
      // avgRecent（slice(-30)=全部 3 条，均值 0.6333）=== avgAll → trend 0
      expect(mixed.factors.trend).toBeCloseTo(0, 5);

      // 单条历史：<2 走 trend=0 短臂；同房型缺失走基线 0.5 回退
      const fallback = await engine.predictDemand(weekdaySlot, 'vip', [hist('small', 0.9)]);
      expect(fallback.factors.trend).toBe(0);
      expect(fallback.predictedDemand).toBeCloseTo(0.5, 5);
    });

    it('置信度 0.85 + 结果钳制 [0,1] + 事件/天气占位为 0', async () => {
      const f = await engine.predictDemand(weekdaySlot, 'large', []);
      expect(f.confidence).toBe(0.85);
      expect(f.factors.events).toBe(0);
      expect(f.factors.weather).toBe(0);
      expect(f.predictedDemand).toBeGreaterThanOrEqual(0);
      expect(f.predictedDemand).toBeLessThanOrEqual(1);
    });
  });

  describe('optimizePrice', () => {
    it('基准算例：medium 基价 120 × 需求 0.5（无调整）→ 价格 120、入住率 0.5、收益 60', async () => {
      const r = await engine.optimizePrice(forecast(0.5, 'medium'), [], constraints);
      expect(r.price).toBe(120);
      expect(r.expectedOccupancy).toBeCloseTo(0.5, 5);
      expect(r.expectedRevenue).toBeCloseTo(60, 5);
      expect(r.reasoning).toBe('基于历史数据定价'); // 三条件全不满足 → 兜底文案
    });

    it('需求四臂：>0.8→+0.3；>0.6→+0.15；<0.3→-0.2；中间→0（含 reasoning 文案）', async () => {
      const high = await engine.optimizePrice(forecast(0.9), [], constraints);
      expect(high.reasoning).toContain('预测需求旺盛');
      expect(high.reasoning).toContain('市场价格有上涨空间');
      expect(high.price).toBe(156); // 120×1.3

      const mid = await engine.optimizePrice(forecast(0.7), [], constraints);
      expect(mid.price).toBe(138); // 120×1.15

      const low = await engine.optimizePrice(forecast(0.2), [], constraints);
      expect(low.price).toBe(96); // 120×0.8

      const neutral = await engine.optimizePrice(forecast(0.5), [], constraints);
      expect(neutral.price).toBe(120);
    });

    it('竞争四臂：空→0；高于对手 1.1×→-0.1；低于 0.9×→+0.1；中间→0', async () => {
      const undercut = await engine.optimizePrice(forecast(0.5, 'medium'), competitors(100, 100), constraints);
      expect(undercut.price).toBe(108); // 120×0.9
      expect(undercut.reasoning).toContain('参考竞争对手定价');

      const above = await engine.optimizePrice(forecast(0.5, 'medium'), competitors(140, 140), constraints);
      expect(above.price).toBe(132); // 120×1.1

      const par = await engine.optimizePrice(forecast(0.5, 'medium'), competitors(120, 121), constraints);
      expect(par.price).toBe(120); // avg 120.5 ∈ (108,132) → 0 调整
    });

    it('约束钳制：maxPrice 压顶；强 maxPrice 触发入住率上钳臂；minPrice 托底', async () => {
      const capped = await engine.optimizePrice(forecast(0.9), [], { ...constraints, maxPrice: 100 });
      expect(capped.price).toBe(100);

      // maxPrice=50 强制低价 → priceRatio 50/300 → 入住率 >1 → 钳到 1
      const squeezed = await engine.optimizePrice(
        forecast(1.0, 'vip'),
        competitors(200),
        { ...constraints, maxPrice: 50 },
      );
      expect(squeezed.price).toBe(50);
      expect(squeezed.expectedOccupancy).toBe(1);

      // minPrice=500 托底（裸价 390 < 500 → 抬到 500）
      const floored = await engine.optimizePrice(forecast(0.9, 'vip'), [], { ...constraints, minPrice: 500 });
      expect(floored.price).toBe(500);
    });
  });

  describe('maximizeRevenue', () => {
    it('首日投影：规则链乘积定价 + 工作日基线 0.6 × 价格影响', async () => {
      const r = await engine.maximizeRevenue(strategy(0.1, 0.2), capacity); // 100×1.1×1.2=132
      expect(r.projectedOccupancy).toBeCloseTo(0.6 * (1 - 32 / 500), 5); // 0.5616
      expect(r.projectedRevenue).toBeCloseTo(132 * 0.5616 * 10, 3);
      expect(r.confidence).toBe(0.8);
      expect(r.roomType).toBe('medium');
      expect(r.date).toBeInstanceOf(Date);
    });

    it('高价策略触发 occupancy 下钳臂（price 600 → impact 0）', async () => {
      const r = await engine.maximizeRevenue(strategy(5), capacity); // 100×6=600
      expect(r.projectedOccupancy).toBe(0);
      expect(r.projectedRevenue).toBe(0);
    });
  });

  describe('Proxy 懒单例', () => {
    it('dynamicPricingEngine 方法可用且跨调用共享实例（bind 臂）', async () => {
      const f1 = await dynamicPricingEngine.predictDemand(weekdaySlot, 'small', []);
      const f2 = await dynamicPricingEngine.predictDemand(weekdaySlot, 'small', []);
      expect(f1.predictedDemand).toBe(f2.predictedDemand);
      expect(typeof dynamicPricingEngine.optimizePrice).toBe('function');
    });

    it('非函数属性臂：未知属性返回 undefined', () => {
      expect((dynamicPricingEngine as unknown as Record<string, unknown>)['noSuchProp']).toBeUndefined();
    });
  });
});
