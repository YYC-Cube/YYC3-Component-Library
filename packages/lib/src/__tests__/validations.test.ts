// ============================================================
// YYC³ · @yyc3/lib validations 测试（S3 管理域滚动批·续批 · 2026-12-05）
// 覆盖对象：member/recharge/order/product/category/flavor 六 schema 合法/非法两臂 + 默认值链
// 约定：import 一律走 '../index' 桶；zod safeParse 断言 success 与错误文案
// ============================================================
import { describe, it, expect } from 'vitest';
import {
  memberSchema,
  rechargeSchema,
  orderItemSchema,
  orderSchema,
  OrderType,
  productSchema,
  productCategorySchema,
  productFlavorSchema,
  PaymentType,
} from '../index';

const validMember = {
  name: '张三',
  phone: '13800138000',
  level: 3,
};

const validOrder = {
  storeId: 'store-1',
  items: [{ productId: 'p1', quantity: 2, price: 18 }],
  orderType: OrderType.DRINK,
  paymentType: PaymentType.WECHAT,
};

const validProduct = {
  name: '青岛纯生',
  barcode: ['6901028123456'],
  categoryId: 'drink',
  unit: '瓶',
  originalPrice: 20,
  price: 18,
  memberPrice: 16,
  stock: 240,
  minStock: 50,
  costPrice: 12,
};

describe('memberSchema（会员/充值校验）', () => {
  it('合法数据通过', () => {
    const r = memberSchema.safeParse(validMember);
    expect(r.success).toBe(true);
  });

  it('手机号非法（非 1[3-9] 开头）拒绝', () => {
    const r = memberSchema.safeParse({ ...validMember, phone: '23800138000' });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].message).toBe('请输入正确的手机号码');
  });

  it('等级越界（0 与 6）拒绝', () => {
    expect(memberSchema.safeParse({ ...validMember, level: 0 }).success).toBe(false);
    expect(memberSchema.safeParse({ ...validMember, level: 6 }).success).toBe(false);
  });

  it('gender 枚举外取值拒绝', () => {
    expect(memberSchema.safeParse({ ...validMember, gender: 'unknown' }).success).toBe(false);
  });

  it('姓名为空拒绝', () => {
    expect(memberSchema.safeParse({ ...validMember, name: '' }).success).toBe(false);
  });

  it('recharge：合法通过；金额为 0 拒绝；支付方式为空拒绝', () => {
    expect(rechargeSchema.safeParse({ amount: 100, paymentMethod: 'wechat' }).success).toBe(true);
    expect(rechargeSchema.safeParse({ amount: 0, paymentMethod: 'wechat' }).success).toBe(false);
    expect(rechargeSchema.safeParse({ amount: 100, paymentMethod: '' }).success).toBe(false);
  });
});

describe('orderSchema（订单校验）', () => {
  it('合法最小单通过，默认值生效（isGift=false、discountAmount=0）', () => {
    const r = orderSchema.safeParse(validOrder);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.items[0].isGift).toBe(false);
      expect(r.data.discountAmount).toBe(0);
    }
  });

  it('订单项为空数组拒绝（min 1）', () => {
    const r = orderSchema.safeParse({ ...validOrder, items: [] });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].message).toBe('至少需要一个商品');
  });

  it('订单项数量非整数拒绝', () => {
    const r = orderSchema.safeParse({
      ...validOrder,
      items: [{ productId: 'p1', quantity: 1.5, price: 18 }],
    });
    expect(r.success).toBe(false);
  });

  it('orderItem 单测：productId 为空拒绝；isGift 默认 false', () => {
    expect(orderItemSchema.safeParse({ productId: '', quantity: 1, price: 1 }).success).toBe(false);
    const r = orderItemSchema.safeParse({ productId: 'p1', quantity: 1, price: 1 });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.isGift).toBe(false);
  });

  it('orderType/paymentType 枚举外取值拒绝；OrderType 全值符合源定义', () => {
    expect(orderSchema.safeParse({ ...validOrder, orderType: 'unknown' }).success).toBe(false);
    expect(orderSchema.safeParse({ ...validOrder, paymentType: 'unknown' }).success).toBe(false);
    expect(OrderType.ROOM_PACKAGE).toBe('room_package');
    expect(OrderType.DRINK).toBe('drink');
    expect(OrderType.FOOD).toBe('food');
    expect(OrderType.OTHER).toBe('other');
  });
});

describe('productSchema（商品/类目/口味校验）', () => {
  it('合法商品通过，六个默认值生效', () => {
    const r = productSchema.safeParse(validProduct);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.isGift).toBe(false);
      expect(r.data.allowDiscount).toBe(true);
      expect(r.data.isSale).toBe(true);
      expect(r.data.isRecommend).toBe(false);
      expect(r.data.isLowConsumption).toBe(false);
      expect(r.data.displayOrder).toBe(0);
    }
  });

  it('负价格（原价/优惠价/会员价/成本价）拒绝', () => {
    expect(productSchema.safeParse({ ...validProduct, originalPrice: -1 }).success).toBe(false);
    expect(productSchema.safeParse({ ...validProduct, price: -1 }).success).toBe(false);
    expect(productSchema.safeParse({ ...validProduct, memberPrice: -1 }).success).toBe(false);
    expect(productSchema.safeParse({ ...validProduct, costPrice: -1 }).success).toBe(false);
  });

  it('库存非整数拒绝；条形码空数组拒绝；名称超长拒绝', () => {
    expect(productSchema.safeParse({ ...validProduct, stock: 1.5 }).success).toBe(false);
    expect(productSchema.safeParse({ ...validProduct, barcode: [] }).success).toBe(false);
    expect(productSchema.safeParse({ ...validProduct, name: '长'.repeat(101) }).success).toBe(false);
  });

  it('productCategory：合法通过且 isDisplay 默认 true；名称为空拒绝', () => {
    const r = productCategorySchema.safeParse({ name: '饮料', displayOrder: 2 });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.isDisplay).toBe(true);
    expect(productCategorySchema.safeParse({ name: '', displayOrder: 1 }).success).toBe(false);
  });

  it('productFlavor：合法通过；名称为空拒绝', () => {
    expect(productFlavorSchema.safeParse({ name: '原味' }).success).toBe(true);
    expect(productFlavorSchema.safeParse({ name: '' }).success).toBe(false);
  });
});
