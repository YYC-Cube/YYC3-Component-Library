// ============================================================
// YYC³ · @yyc3/lib services/analytics-service 测试（S3 管理域滚动批 · 2026-12-05）
// 覆盖对象：五项分析（趋势/分类/热销/会员增长/预测）正负臂 + 空库守卫 + Math.random 固定
// 约定：import 一律走 '../index' 桶；种子日期用 UTC 帧（与实现 toISOString 同帧）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  getRevenueTrend,
  getCategorySales,
  getTopProducts,
  getMemberGrowth,
  predictRevenue,
  mockDB,
} from '../index';
import type { AnalyticsOrder, AnalyticsProduct } from '../index';

const dayStr = (offsetDays: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split('T')[0];
};

const atDay = (offsetDays: number, hour = 10): string => `${dayStr(offsetDays)}T${String(hour).padStart(2, '0')}:00:00.000Z`;

const makeOrder = (offsetDays: number, paidAmount: number, customerId?: string, items: AnalyticsOrder['items'] = []): AnalyticsOrder => ({
  createdAt: atDay(offsetDays),
  paidAmount,
  customerId,
  items,
});

const seedOrders = (orders: AnalyticsOrder[]): void => mockDB.set('orders', orders);
const seedProducts = (products: AnalyticsProduct[]): void => mockDB.set('products', products);
const seedMembers = (createdAtOffsets: number[]): void =>
  mockDB.set(
    'members',
    createdAtOffsets.map((offset) => ({ createdAt: atDay(offset) })),
  );

describe('analytics-service（五项分析）', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('getRevenueTrend：逐日聚合收入/单量/去重会员/客单价', async () => {
    seedOrders([
      makeOrder(0, 100, 'c1'),
      makeOrder(0, 200, 'c2'),
      makeOrder(0, 50, 'c1'), // 同一会员两单 → 去重后 members=2
      makeOrder(-1, 88, 'c9'),
    ]);

    const trend = await getRevenueTrend(2);
    expect(trend).toHaveLength(2);

    const today = trend[1];
    expect(today.date).toBe(dayStr(0));
    expect(today.revenue).toBe(350);
    expect(today.orders).toBe(3);
    expect(today.members).toBe(2);
    expect(today.avgOrderValue).toBeCloseTo(350 / 3, 5);

    const yesterday = trend[0];
    expect(yesterday.date).toBe(dayStr(-1));
    expect(yesterday.revenue).toBe(88);
    expect(yesterday.avgOrderValue).toBe(88);
  });

  it('getRevenueTrend：空单日客单价记 0（守卫臂）', async () => {
    seedOrders([makeOrder(0, 100, 'c1')]);

    const trend = await getRevenueTrend(2);
    const emptyDay = trend[0]; // 昨日无单
    expect(emptyDay.revenue).toBe(0);
    expect(emptyDay.orders).toBe(0);
    expect(emptyDay.members).toBe(0);
    expect(emptyDay.avgOrderValue).toBe(0);
  });

  it('getRevenueTrend：默认 7 天；无 customerId 的订单不计入会员数', async () => {
    seedOrders([makeOrder(0, 100), makeOrder(0, 60, 'c1')]);

    const trend = await getRevenueTrend();
    expect(trend).toHaveLength(7);

    const today = trend[trend.length - 1];
    expect(today.members).toBe(1); // 无 customerId 单被过滤
    expect(today.revenue).toBe(160);
  });

  it('getCategorySales：类目聚合/占比/降序；类目缺失归「其他」', async () => {
    seedProducts([
      { id: 'p1', category: { name: '饮料' }, name: '青岛纯生' },
      { id: 'p2', category: null, name: '无类目商品' },
    ]);
    seedOrders([
      makeOrder(0, 0, 'c1', [
        { productId: 'p1', totalAmount: 100, quantity: 2 },
        { productId: 'p2', totalAmount: 60, quantity: 1 },
        { productId: 'p1', totalAmount: 40, quantity: 1 },
      ]),
    ]);

    const sales = await getCategorySales();
    expect(sales).toHaveLength(2);
    expect(sales[0]).toEqual({ category: '饮料', sales: 140, percentage: 70 });
    expect(sales[1]).toEqual({ category: '其他', sales: 60, percentage: 30 });
  });

  it('getCategorySales：商品档案缺失的条目跳过（未匹配分支）', async () => {
    seedProducts([{ id: 'p1', category: { name: '饮料' } }]);
    seedOrders([makeOrder(0, 0, 'c1', [{ productId: 'GHOST', totalAmount: 999, quantity: 1 }])]);

    const sales = await getCategorySales();
    expect(sales).toEqual([]);
  });

  it('getCategorySales：空库返回空数组（total=0 守卫臂）', async () => {
    expect(await getCategorySales()).toEqual([]);
  });

  it('getTopProducts：按件数聚合排序、limit 截断、多余字段透传', async () => {
    seedProducts([
      { id: 'p1', name: '商品一', category: { name: '饮料' } },
      { id: 'p2', name: '商品二' },
    ]);
    seedOrders([
      makeOrder(0, 0, 'c1', [
        { productId: 'p1', totalAmount: 100, quantity: 3 },
        { productId: 'p1', totalAmount: 50, quantity: 2 },
        { productId: 'p2', totalAmount: 60, quantity: 4 },
        { productId: 'GHOST', totalAmount: 1, quantity: 9 },
      ]),
    ]);

    const top = await getTopProducts(1);
    expect(top).toHaveLength(1);
    expect(top[0].id).toBe('p1');
    expect(top[0].sales).toBe(5); // 3+2
    expect(top[0].name).toBe('商品一'); // 透传

    const top2 = await getTopProducts();
    expect(top2).toHaveLength(2);
    expect(top2[0].id).toBe('p1'); // 3+2=5 > 4
    expect(top2[0].sales).toBe(5);
    expect(top2[1].id).toBe('p2');
    expect(top2[1].sales).toBe(4);
  });

  it('getTopProducts：商品全部缺失时空数组', async () => {
    seedOrders([makeOrder(0, 0, 'c1', [{ productId: 'GHOST', totalAmount: 1, quantity: 1 }])]);
    expect(await getTopProducts()).toEqual([]);
  });

  it('getMemberGrowth：逐日新增计数', async () => {
    seedMembers([0, 0, -1, -3]); // 今天2、昨天1、三天前1

    const growth = await getMemberGrowth(4);
    expect(growth).toHaveLength(4);
    expect(growth[3]).toEqual({ label: dayStr(0), value: 2, change: 0 });
    expect(growth[2]).toEqual({ label: dayStr(-1), value: 1, change: 0 });
    expect(growth[0]).toEqual({ label: dayStr(-3), value: 1, change: 0 });
  });

  it('getMemberGrowth：空库逐日为 0', async () => {
    const growth = await getMemberGrowth(3);
    expect(growth).toHaveLength(3);
    growth.forEach((g) => expect(g.value).toBe(0));
  });

  it('predictRevenue：固定随机数下线性外推（客单价=avgRev/avgOrders）', async () => {
    seedOrders([makeOrder(0, 100, 'c1'), makeOrder(0, 200, 'c2')]);
    vi.spyOn(Math, 'random').mockReturnValue(0.5); // 波动因子=1.0

    const predictions = await predictRevenue(3);
    expect(predictions).toHaveLength(3);
    expect(predictions[0].date).toBe(dayStr(1));
    expect(predictions[0].revenue).toBeCloseTo(10, 5); // 300 总收入 / 30 天
    expect(predictions[0].avgOrderValue).toBeCloseTo(150, 5); // 10 / (2/30)
  });

  it('predictRevenue：空库守卫（客单价 0，不产 NaN）', async () => {
    const predictions = await predictRevenue(2);
    expect(predictions).toHaveLength(2);
    predictions.forEach((p) => {
      expect(p.revenue).toBe(0);
      expect(p.orders).toBe(0);
      expect(p.avgOrderValue).toBe(0);
      expect(Number.isNaN(p.avgOrderValue)).toBe(false);
    });
  });
});
