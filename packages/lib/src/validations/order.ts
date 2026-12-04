// ============================================================
// YYC³ · @yyc3/lib validations（S3 管理域滚动批·续批 · 2026-12-05）
// 源（D0 权威副本）：KB-UI YYC3-Clube-Management-System/lib/validations/order.ts
// 意图保留：订单表单 zod 校验规则（含订单项数组校验与默认值）
// 改造点：① OrderType 枚举随件内联（源散于 @/lib/types，随校验规则同域收拢）
//         ② PaymentType 复用已移植的 ../services/payment-service 枚举（单源不复制）
// ============================================================

import { z } from 'zod'
import { PaymentType } from '../services/payment-service'

/** 订单类型（源枚举全量保留） */
export enum OrderType {
  ROOM_PACKAGE = 'room_package',
  DRINK = 'drink',
  FOOD = 'food',
  OTHER = 'other',
}

export const orderItemSchema = z.object({
  productId: z.string().min(1, '请选择商品'),
  quantity: z.number().int().min(1, '数量至少为1'),
  price: z.number().min(0, '价格不能为负数'),
  isGift: z.boolean().default(false),
})

export const orderSchema = z.object({
  storeId: z.string().min(1, '请选择门店'),
  roomId: z.string().optional(),
  customerId: z.string().optional(),
  items: z.array(orderItemSchema).min(1, '至少需要一个商品'),
  orderType: z.nativeEnum(OrderType),
  paymentType: z.nativeEnum(PaymentType),
  discountAmount: z.number().min(0).default(0),
  salesPersonId: z.string().optional(),
})

export type OrderFormData = z.infer<typeof orderSchema>
