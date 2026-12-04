// ============================================================
// YYC³ · @yyc3/lib services（S3 管理域滚动批 · 2026-12-05）
// 源（D0 权威副本）：KB-UI YYC3-Clube-Management-System/lib/services/analytics.ts
// 意图保留：营业趋势 / 分类销售 / 热销商品 / 会员增长 / 线性预测五项分析
// 改造点：① 存储依赖 → ../utils/mock-db
//         ② 源 @/lib/types 的 Order/Product 全量业务类型 → 结构化最小输入类型
//            （AnalyticsOrder/AnalyticsProduct，字段透传不损失——多余字段原样带出）
//         ③ predictRevenue 空库除零（avgRevenue/avgOrders → NaN）补零守卫
//            （源实现空库会产出 NaN；守卫与 getRevenueTrend 的 avgOrderValue 守卫同型）
// ============================================================

import { mockDB } from '../utils/mock-db'

export interface AnalyticsData {
  date: string
  revenue: number
  orders: number
  members: number
  avgOrderValue: number
}

export interface TrendData {
  label: string
  value: number
  change: number
}

export interface CategorySales {
  category: string
  sales: number
  percentage: number
}

/** 分析输入·订单（结构化最小面；其余字段由 mockDB 原样存储不影响计算） */
export interface AnalyticsOrder {
  createdAt: string
  paidAmount: number
  customerId?: string | null
  items: Array<{ productId: string; totalAmount: number; quantity: number }>
}

/** 分析输入·商品（category.name 缺失归入「其他」；索引签名透传其余字段） */
export interface AnalyticsProduct {
  id: string
  category?: { name?: string } | null
  [key: string]: unknown
}

function dateStrDaysAgo(daysAgo: number): string {
  const date = new Date()
  date.setDate(date.getDate() - daysAgo)
  return date.toISOString().split('T')[0]
}

function dateStrDaysAhead(daysAhead: number): string {
  const date = new Date()
  date.setDate(date.getDate() + daysAhead)
  return date.toISOString().split('T')[0]
}

/** 营业趋势：近 N 天逐日收入/单量/去重会员数/客单价（无单日客单价记 0） */
export async function getRevenueTrend(days = 7): Promise<AnalyticsData[]> {
  const orders = mockDB.get<AnalyticsOrder>('orders') || []
  const data: AnalyticsData[] = []

  for (let i = days - 1; i >= 0; i--) {
    const dateStr = dateStrDaysAgo(i)

    const dayOrders = orders.filter((o) => o.createdAt.startsWith(dateStr))

    data.push({
      date: dateStr,
      revenue: dayOrders.reduce((sum, o) => sum + o.paidAmount, 0),
      orders: dayOrders.length,
      members: new Set(dayOrders.filter((o) => o.customerId).map((o) => o.customerId)).size,
      avgOrderValue: dayOrders.length > 0 ? dayOrders.reduce((sum, o) => sum + o.paidAmount, 0) / dayOrders.length : 0,
    })
  }

  return data
}

/** 分类销售：按商品类目聚合销售额（商品缺失跳过；类目缺失归「其他」），按销售额降序 */
export async function getCategorySales(): Promise<CategorySales[]> {
  const orders = mockDB.get<AnalyticsOrder>('orders') || []
  const products = mockDB.get<AnalyticsProduct>('products') || []

  const categorySales = new Map<string, number>()

  orders.forEach((order) => {
    order.items.forEach((item) => {
      const product = products.find((p) => p.id === item.productId)
      if (product) {
        const category = product.category?.name || '其他'
        categorySales.set(category, (categorySales.get(category) || 0) + item.totalAmount)
      }
    })
  })

  const total = Array.from(categorySales.values()).reduce((sum, val) => sum + val, 0)

  return Array.from(categorySales.entries())
    .map(([category, sales]) => ({
      category,
      sales,
      percentage: total > 0 ? (sales / total) * 100 : 0,
    }))
    .sort((a, b) => b.sales - a.sales)
}

/** 热销商品：按销量（件数）降序取前 N；商品档案中已不存在的条目跳过 */
export async function getTopProducts(limit = 10): Promise<Array<AnalyticsProduct & { sales: number }>> {
  const orders = mockDB.get<AnalyticsOrder>('orders') || []
  const products = mockDB.get<AnalyticsProduct>('products') || []

  const productSales = new Map<string, number>()

  orders.forEach((order) => {
    order.items.forEach((item) => {
      productSales.set(item.productId, (productSales.get(item.productId) || 0) + item.quantity)
    })
  })

  return Array.from(productSales.entries())
    .map(([productId, sales]) => {
      const product = products.find((p) => p.id === productId)
      return product ? { ...product, sales } : null
    })
    .filter((p): p is AnalyticsProduct & { sales: number } => p !== null)
    .sort((a, b) => b.sales - a.sales)
    .slice(0, limit)
}

/** 会员增长趋势：近 N 天逐日新增会员数（change 预留，源实现恒 0） */
export async function getMemberGrowth(days = 30): Promise<TrendData[]> {
  const members = mockDB.get<{ createdAt: string }>('members') || []
  const data: TrendData[] = []

  for (let i = days - 1; i >= 0; i--) {
    const dateStr = dateStrDaysAgo(i)

    const newMembers = members.filter((m) => m.createdAt.startsWith(dateStr)).length

    data.push({
      label: dateStr,
      value: newMembers,
      change: 0, // 可以计算相对于前一天的变化
    })
  }

  return data
}

/** 预测未来营业额：基于近 30 天均值线性外推（随机波动 ±10%；空库客单价守卫为 0） */
export async function predictRevenue(days = 7): Promise<AnalyticsData[]> {
  const historicalData = await getRevenueTrend(30)

  const avgRevenue = historicalData.reduce((sum, d) => sum + d.revenue, 0) / historicalData.length
  const avgOrders = historicalData.reduce((sum, d) => sum + d.orders, 0) / historicalData.length

  const predictions: AnalyticsData[] = []

  for (let i = 1; i <= days; i++) {
    const dateStr = dateStrDaysAhead(i)

    predictions.push({
      date: dateStr,
      revenue: avgRevenue * (1 + Math.random() * 0.2 - 0.1), // 添加一些随机波动
      orders: Math.round(avgOrders * (1 + Math.random() * 0.2 - 0.1)),
      members: 0,
      avgOrderValue: avgOrders > 0 ? avgRevenue / avgOrders : 0,
    })
  }

  return predictions
}
