// ============================================================
// YYC³ · @yyc3/lib services/payment-service 测试（S3 管理域滚动批 · 2026-12-05）
// 覆盖对象：createPayment 三臂（微信/自定义网关配置注入）+ 回调验签正负臂 + 退款
// 约定：import 一律走 '../index' 桶；qrCode 解码断言配置注入生效；console 噪音统一 spy 消音
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  createPayment,
  queryPaymentStatus,
  handlePaymentCallback,
  refundPayment,
  configurePaymentGateways,
  PaymentType,
  PaymentStatus,
} from '../index';
import type { PaymentCallback, PaymentGatewayConfig } from '../index';

const CUSTOM_CONFIG: PaymentGatewayConfig = {
  wechat: { appId: 'wx_custom_app_id', mchId: 'mch_custom', apiKey: 'custom_key' },
  alipay: { appId: 'alipay_custom_app_id', privateKey: 'custom_pk', publicKey: 'custom_pub' },
};

describe('payment-service（支付流程骨架）', () => {
  beforeEach(() => {
    configurePaymentGateways(CUSTOM_CONFIG);
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('createPayment 微信臂：二维码携带注入配置（appId/mchId 可解码还原）', async () => {
    const payment = await createPayment('ORDER-1', 199.5, PaymentType.WECHAT);

    expect(payment.paymentStatus).toBe(PaymentStatus.PENDING);
    expect(payment.id).toMatch(/^PAY/);
    expect(payment.transactionId).toMatch(/^TXN/);
    expect(payment.expireAt).toBeDefined();
    expect(payment.qrCode).toMatch(/^weixin:\/\/wxpay\/bizpayurl\?pr=/);

    const decoded = JSON.parse(atob(payment.qrCode!.split('pr=')[1])) as {
      appId: string;
      mchId: string;
      orderId: string;
      amount: number;
    };
    expect(decoded.appId).toBe('wx_custom_app_id');
    expect(decoded.mchId).toBe('mch_custom');
    expect(decoded.orderId).toBe('ORDER-1');
    expect(decoded.amount).toBe(199.5);
  });

  it('createPayment 支付宝臂：二维码查询串携带注入配置', async () => {
    const payment = await createPayment('ORDER-2', 88, PaymentType.ALIPAY);

    expect(payment.qrCode).toMatch(/^alipays:\/\/platformapi\/startapp\?/);
    const query = new URLSearchParams(payment.qrCode!.split('?')[1]);
    expect(query.get('appId')).toBe('alipay_custom_app_id');
    expect(query.get('orderId')).toBe('ORDER-2');
    expect(query.get('amount')).toBe('88');
    expect(payment.expireAt).toBeDefined();
  });

  it('createPayment 其他支付方式臂：不生成二维码与过期时间', async () => {
    const payment = await createPayment('ORDER-3', 50, PaymentType.CASH);
    expect(payment.qrCode).toBeUndefined();
    expect(payment.expireAt).toBeUndefined();
    expect(payment.paymentStatus).toBe(PaymentStatus.PENDING);
  });

  it('createPayment 全量枚举可建单（十种支付方式）', async () => {
    for (const pt of Object.values(PaymentType)) {
      const payment = await createPayment('ORDER-X', 10, pt);
      expect(payment.paymentType).toBe(pt);
    }
  });

  it('queryPaymentStatus 返回 PENDING（模拟实现）', async () => {
    expect(await queryPaymentStatus('PAY123')).toBe(PaymentStatus.PENDING);
  });

  it('handlePaymentCallback 验签通过臂：本域 TXN 前缀 → true', async () => {
    const logSpy = vi.spyOn(console, 'log');
    const payment = await createPayment('ORDER-4', 66, PaymentType.WECHAT);
    const callback: PaymentCallback = {
      transactionId: payment.transactionId!,
      orderId: 'ORDER-4',
      amount: 66,
      status: 'success',
      timestamp: new Date().toISOString(),
    };

    expect(await handlePaymentCallback(callback)).toBe(true);
    expect(logSpy).toHaveBeenCalledWith('[yyc3-lib] Payment callback processed:', callback);
  });

  it('handlePaymentCallback 验签失败臂：非 TXN 前缀 → false', async () => {
    const errSpy = vi.spyOn(console, 'error');
    const callback: PaymentCallback = {
      transactionId: 'FOREIGN-TXN-001',
      orderId: 'ORDER-4',
      amount: 66,
      status: 'success',
      timestamp: new Date().toISOString(),
    };

    expect(await handlePaymentCallback(callback)).toBe(false);
    expect(errSpy).toHaveBeenCalled();
  });

  it('refundPayment 模拟成功返回 true', async () => {
    const logSpy = vi.spyOn(console, 'log');
    expect(await refundPayment('PAY123', 20, '测试退款')).toBe(true);
    expect(logSpy).toHaveBeenCalledWith('[yyc3-lib] Refund requested:', {
      paymentId: 'PAY123',
      amount: 20,
      reason: '测试退款',
    });
  });
});
