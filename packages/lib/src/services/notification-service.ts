// ============================================================
// YYC³ · @yyc3/lib services（S3 管理域滚动批 · 2026-12-05）
// 源（D0 权威副本）：KB-UI YYC3-Clube-Management-System/lib/services/notification.ts
// 意图保留：创建/查询/已读/删除的通知全生命周期 + WebSocket 广播模拟
// （window 'notification' CustomEvent）+ 订单/支付/库存三个业务便捷通知
// 改造点：① 存储依赖 → ../utils/mock-db（yyc3_mock_ 键空间）
//         ② [v0] 生成器标记剥离；data?: any → unknown（严格模式友好）
// ============================================================

export enum NotificationType {
  ORDER = 'order',
  PAYMENT = 'payment',
  INVENTORY = 'inventory',
  MEMBER = 'member',
  SYSTEM = 'system',
}

export interface Notification {
  id: string
  userId: string
  type: NotificationType
  title: string
  content: string
  data?: unknown
  isRead: boolean
  createdAt: string
}

import { mockDB } from '../utils/mock-db'

/** 创建通知：落库（notifications 集合，新通知置顶）并广播 */
export async function createNotification(
  userId: string,
  type: NotificationType,
  title: string,
  content: string,
  data?: unknown,
): Promise<Notification> {
  const notification: Notification = {
    id: `NOTIF${Date.now()}${Math.random().toString(36).slice(2)}`,
    userId,
    type,
    title,
    content,
    data,
    isRead: false,
    createdAt: new Date().toISOString(),
  }

  const notifications = mockDB.get<Notification>('notifications') || []
  notifications.unshift(notification)
  mockDB.set('notifications', notifications)

  broadcastNotification(notification)

  return notification
}

/** 获取用户通知列表（unreadOnly=true 时只返回未读） */
export async function getUserNotifications(userId: string, unreadOnly = false): Promise<Notification[]> {
  const notifications = mockDB.get<Notification>('notifications') || []

  return notifications.filter((n) => {
    if (n.userId !== userId) return false
    if (unreadOnly && n.isRead) return false
    return true
  })
}

/** 标记单条通知为已读；通知不存在返回 false */
export async function markNotificationAsRead(notificationId: string): Promise<boolean> {
  const notifications = mockDB.get<Notification>('notifications') || []
  const notification = notifications.find((n) => n.id === notificationId)

  if (notification) {
    notification.isRead = true
    mockDB.set('notifications', notifications)
    return true
  }

  return false
}

/** 标记该用户全部通知为已读（不影响其他用户） */
export async function markAllNotificationsAsRead(userId: string): Promise<boolean> {
  const notifications = mockDB.get<Notification>('notifications') || []

  notifications.forEach((n) => {
    if (n.userId === userId) {
      n.isRead = true
    }
  })

  mockDB.set('notifications', notifications)
  return true
}

/** 删除通知；通知不存在返回 false */
export async function deleteNotification(notificationId: string): Promise<boolean> {
  const notifications = mockDB.get<Notification>('notifications') || []
  const index = notifications.findIndex((n) => n.id === notificationId)

  if (index !== -1) {
    notifications.splice(index, 1)
    mockDB.set('notifications', notifications)
    return true
  }

  return false
}

/** 广播通知（WebSocket 模拟：window 'notification' CustomEvent，detail 携带通知体） */
function broadcastNotification(notification: Notification) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('notification', {
        detail: notification,
      }),
    )
  }
}

/** 订单创建便捷通知 */
export async function notifyOrderCreated(userId: string, orderId: string, amount: number) {
  return createNotification(
    userId,
    NotificationType.ORDER,
    '新订单创建',
    `订单 ${orderId} 已创建，金额 ¥${amount.toFixed(2)}`,
    { orderId, amount },
  )
}

/** 支付成功便捷通知 */
export async function notifyPaymentSuccess(userId: string, orderId: string, amount: number) {
  return createNotification(
    userId,
    NotificationType.PAYMENT,
    '支付成功',
    `订单 ${orderId} 支付成功，金额 ¥${amount.toFixed(2)}`,
    { orderId, amount },
  )
}

/** 库存预警便捷通知 */
export async function notifyLowStock(userId: string, productName: string, stock: number) {
  return createNotification(
    userId,
    NotificationType.INVENTORY,
    '库存预警',
    `商品 ${productName} 库存不足，当前库存 ${stock}`,
    { productName, stock },
  )
}
