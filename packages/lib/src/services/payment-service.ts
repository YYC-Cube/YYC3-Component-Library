// ============================================================
// YYC³ · @yyc3/lib services（S3 管理域滚动批 · 2026-12-05）
// 源（D0 权威副本）：KB-UI YYC3-Clube-Management-System/lib/services/payment.ts
// 意图保留：下单 → 二维码参数生成 → 回调验签 → 退款的通用支付流程骨架
// （模拟实现，零外部 SDK；对接真实网关时替换 generate*QRCode / verifyCallbackSignature）
// 改造点：① process.env 网关配置 → configurePaymentGateways() 全量注入（lib 不绑 Next）
//         ② [v0] 生成器标记剥离
//         ③ 验签模拟具体化为 TXN 前缀校验——源实现恒真导致「签名无效」为死分支，
//            具体化后正/负两臂均可测（意图不变：验签存在且可失败）
// ============================================================

/** 支付方式（源枚举全量保留，不做业务裁剪） */
export enum PaymentType {
  WECHAT = 'wechat',
  ALIPAY = 'alipay',
  MEMBER_CARD = 'member_card',
  CASH = 'cash',
  CARD = 'card',
  CREDIT = 'credit',
  CUSTOM1 = 'custom1',
  CUSTOM2 = 'custom2',
  CUSTOM3 = 'custom3',
  CUSTOM4 = 'custom4',
}

export enum PaymentStatus {
  PENDING = 'pending',
  PAID = 'paid',
  REFUNDED = 'refunded',
  PARTIAL_REFUND = 'partial_refund',
}

export interface Payment {
  id: string
  orderId: string
  amount: number
  paymentType: PaymentType
  paymentStatus: PaymentStatus
  transactionId?: string
  qrCode?: string
  expireAt?: string
  paidAt?: string
  refundedAt?: string
  createdAt: string
  updatedAt: string
}

export interface PaymentCallback {
  transactionId: string
  orderId: string
  amount: number
  status: 'success' | 'failed'
  timestamp: string
}

export interface PaymentGatewayConfig {
  wechat: { appId: string; mchId: string; apiKey: string }
  alipay: { appId: string; privateKey: string; publicKey: string }
}

/** 默认演示配置（源项目 env 兜底值；生产环境必须 configurePaymentGateways 覆盖） */
const DEFAULT_GATEWAY_CONFIG: PaymentGatewayConfig = {
  wechat: { appId: 'wx_demo_app_id', mchId: 'mch_demo_id', apiKey: 'demo_api_key' },
  alipay: { appId: 'alipay_demo_app_id', privateKey: 'demo_private_key', publicKey: 'demo_public_key' },
}

let gatewayConfig: PaymentGatewayConfig = DEFAULT_GATEWAY_CONFIG

/** 注入支付网关配置（全量替换；替代源项目的 process.env 读取） */
export function configurePaymentGateways(config: PaymentGatewayConfig): void {
  gatewayConfig = config
}

function generateWechatQRCode(payment: Payment): string {
  const qrData = {
    appId: gatewayConfig.wechat.appId,
    mchId: gatewayConfig.wechat.mchId,
    orderId: payment.orderId,
    amount: payment.amount,
    timestamp: Date.now(),
  }

  return `weixin://wxpay/bizpayurl?pr=${btoa(JSON.stringify(qrData))}`
}

function generateAlipayQRCode(payment: Payment): string {
  const qrData: Record<string, string> = {
    appId: gatewayConfig.alipay.appId,
    orderId: payment.orderId,
    amount: String(payment.amount),
    timestamp: String(Date.now()),
  }

  return `alipays://platformapi/startapp?${new URLSearchParams(qrData).toString()}`
}

/** 创建支付订单（生成二维码参数与 5 分钟过期时间） */
export async function createPayment(
  orderId: string,
  amount: number,
  paymentType: PaymentType,
): Promise<Payment> {
  const payment: Payment = {
    id: `PAY${Date.now()}${Math.random().toString(36).slice(2)}`,
    orderId,
    amount,
    paymentType,
    paymentStatus: PaymentStatus.PENDING,
    transactionId: `TXN${Date.now()}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }

  if (paymentType === PaymentType.WECHAT) {
    payment.qrCode = generateWechatQRCode(payment)
    payment.expireAt = new Date(Date.now() + 5 * 60 * 1000).toISOString() // 5分钟过期
  } else if (paymentType === PaymentType.ALIPAY) {
    payment.qrCode = generateAlipayQRCode(payment)
    payment.expireAt = new Date(Date.now() + 5 * 60 * 1000).toISOString()
  }

  return payment
}

/** 查询支付状态（模拟：恒返回 PENDING；对接真实网关时替换实现） */
export async function queryPaymentStatus(_paymentId: string): Promise<PaymentStatus> {
  return PaymentStatus.PENDING
}

/** 处理支付回调：验签失败返回 false，成功记录并返回 true */
export async function handlePaymentCallback(callback: PaymentCallback): Promise<boolean> {
  try {
    if (!verifyCallbackSignature(callback)) {
      throw new Error('Invalid callback signature')
    }

    console.log('[yyc3-lib] Payment callback processed:', callback)

    return true
  } catch (error) {
    console.error('[yyc3-lib] Payment callback error:', error)
    return false
  }
}

/**
 * 验证回调签名（模拟实现：校验 transactionId 的 TXN 前缀——
 * createPayment 生成的交易号即视为本域签发；对接真实网关时替换为真实验签）
 */
function verifyCallbackSignature(callback: PaymentCallback): boolean {
  return callback.transactionId.startsWith('TXN')
}

/** 申请退款（模拟实现：恒成功；对接真实网关时替换实现） */
export async function refundPayment(paymentId: string, amount: number, reason: string): Promise<boolean> {
  try {
    console.log('[yyc3-lib] Refund requested:', { paymentId, amount, reason })

    return true
  } catch (error) {
    console.error('[yyc3-lib] Refund error:', error)
    return false
  }
}
