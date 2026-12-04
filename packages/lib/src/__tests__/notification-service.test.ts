// ============================================================
// YYC³ · @yyc3/lib services/notification-service 测试（S3 管理域滚动批 · 2026-12-05）
// 覆盖对象：通知全生命周期（创建/查询/已读/删除）+ 广播事件 + SSR 臂 + 三个业务便捷通知
// 约定：import 一律走 '../index' 桶；broadcast 走 window 'notification' CustomEvent（jsdom）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  createNotification,
  getUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  notifyOrderCreated,
  notifyPaymentSuccess,
  notifyLowStock,
  NotificationType,
  mockDB,
} from '../index';
import type { Notification } from '../index';

const seed = (userId: string, isRead: boolean, id: string): void => {
  const list = mockDB.get<Notification>('notifications') || [];
  list.push({
    id,
    userId,
    type: NotificationType.SYSTEM,
    title: 't',
    content: 'c',
    isRead,
    createdAt: new Date().toISOString(),
  });
  mockDB.set('notifications', list);
};

describe('notification-service（通知全生命周期）', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('createNotification：落库置顶、isRead=false、广播 notification 事件', async () => {
    const dispatchSpy = vi.spyOn(window, 'dispatchEvent');

    const n = await createNotification('user-a', NotificationType.ORDER, '标题', '内容', { k: 1 });

    expect(n.id).toMatch(/^NOTIF/);
    expect(n.isRead).toBe(false);
    expect(n.data).toEqual({ k: 1 });

    const stored = mockDB.get<Notification>('notifications') || [];
    expect(stored[0].id).toBe(n.id);

    expect(dispatchSpy).toHaveBeenCalledTimes(1);
    const event = dispatchSpy.mock.calls[0][0] as CustomEvent;
    expect(event.type).toBe('notification');
    expect((event as CustomEvent).detail).toMatchObject({ id: n.id });
  });

  it('createNotification SSR 臂：window 缺失时静默不广播、不落库（返回值仍完整）', async () => {
    vi.stubGlobal('window', undefined);
    const n = await createNotification('user-a', NotificationType.SYSTEM, 't', 'c');
    expect(n.id).toMatch(/^NOTIF/);
    // SSR 下 mockDB 全链静默（localStorage 不可用），集合不落库
    expect(mockDB.get<Notification>('notifications')).toBeNull();
  });

  it('getUserNotifications：按用户过滤', async () => {
    seed('user-a', false, 'n1');
    seed('user-b', false, 'n2');
    seed('user-a', false, 'n3');

    const list = await getUserNotifications('user-a');
    expect(list.map((n) => n.id)).toEqual(['n1', 'n3']);
  });

  it('getUserNotifications：unreadOnly=true 只返回未读', async () => {
    seed('user-a', false, 'n1');
    seed('user-a', true, 'n2');

    const all = await getUserNotifications('user-a');
    expect(all).toHaveLength(2);
    const unread = await getUserNotifications('user-a', true);
    expect(unread.map((n) => n.id)).toEqual(['n1']);
  });

  it('markNotificationAsRead：存在→置已读并持久化；不存在→false', async () => {
    seed('user-a', false, 'n1');

    expect(await markNotificationAsRead('n1')).toBe(true);
    const stored = mockDB.get<Notification>('notifications') || [];
    expect(stored[0].isRead).toBe(true);

    expect(await markNotificationAsRead('missing')).toBe(false);
  });

  it('markAllNotificationsAsRead：只标记该用户，不动其他用户', async () => {
    seed('user-a', false, 'n1');
    seed('user-b', false, 'n2');
    seed('user-a', false, 'n3');

    expect(await markAllNotificationsAsRead('user-a')).toBe(true);

    const stored = mockDB.get<Notification>('notifications') || [];
    expect(stored.find((n) => n.id === 'n1')!.isRead).toBe(true);
    expect(stored.find((n) => n.id === 'n2')!.isRead).toBe(false);
    expect(stored.find((n) => n.id === 'n3')!.isRead).toBe(true);
  });

  it('deleteNotification：存在→删除返回 true；不存在→false', async () => {
    seed('user-a', false, 'n1');
    seed('user-a', false, 'n2');

    expect(await deleteNotification('n1')).toBe(true);
    const stored = mockDB.get<Notification>('notifications') || [];
    expect(stored.map((n) => n.id)).toEqual(['n2']);

    expect(await deleteNotification('missing')).toBe(false);
  });

  it('notifyOrderCreated：ORDER 类型与内容映射', async () => {
    const n = await notifyOrderCreated('user-a', 'ORDER-9', 128.5);
    expect(n.type).toBe(NotificationType.ORDER);
    expect(n.title).toBe('新订单创建');
    expect(n.content).toContain('ORDER-9');
    expect(n.content).toContain('128.50');
    expect(n.data).toEqual({ orderId: 'ORDER-9', amount: 128.5 });
  });

  it('notifyPaymentSuccess：PAYMENT 类型与内容映射', async () => {
    const n = await notifyPaymentSuccess('user-a', 'ORDER-9', 200);
    expect(n.type).toBe(NotificationType.PAYMENT);
    expect(n.title).toBe('支付成功');
    expect(n.data).toEqual({ orderId: 'ORDER-9', amount: 200 });
  });

  it('notifyLowStock：INVENTORY 类型与内容映射', async () => {
    const n = await notifyLowStock('user-a', '青岛纯生', 5);
    expect(n.type).toBe(NotificationType.INVENTORY);
    expect(n.title).toBe('库存预警');
    expect(n.content).toContain('青岛纯生');
    expect(n.content).toContain('5');
    expect(n.data).toEqual({ productName: '青岛纯生', stock: 5 });
  });

  it('空库操作：未初始化集合上查询/标记/删除返回安全值（|| [] 空臂）', async () => {
    expect(await getUserNotifications('user-a')).toEqual([]);
    expect(await getUserNotifications('user-a', true)).toEqual([]);
    expect(await markNotificationAsRead('n1')).toBe(false);
    expect(await markAllNotificationsAsRead('user-a')).toBe(true);
    expect(await deleteNotification('n1')).toBe(false);
    // 操作后集合为空数组（markAll 无条件回写，源行为如此），无垃圾数据
    expect(mockDB.get<Notification>('notifications')).toEqual([]);
  });

  it('NotificationType 枚举全值符合源定义', () => {
    expect(NotificationType.ORDER).toBe('order');
    expect(NotificationType.PAYMENT).toBe('payment');
    expect(NotificationType.INVENTORY).toBe('inventory');
    expect(NotificationType.MEMBER).toBe('member');
    expect(NotificationType.SYSTEM).toBe('system');
  });
});
