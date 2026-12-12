// ============================================================
// YYC³ · @yyc3/ai 批次③ W24 · route page 深驱臂·core 组（conversations/
// offline/search 状态与导航链——深驱拆分片之二；单 fork 重图页 OOM 实证拆片）
// 深采四页 + 六臂组：
//  · auth/login 表单提交链六臂：admin 成功→push('/admin/users')+cookie
//    +localStorage 三落点 / user 成功→push('/') / 失败→error 文案 /
//    抛错→兜底文案 / 微信登录成功 / 微信失败兜底 + 密码可见性状态臂
//  · auth/register 校验链四臂：密码不一致 / 强度不足（<6）/ signUp
//    错误透传 / 成功 message——browser-client 实存件受控桩（vi.fn 厂
//    供 mockImplementationOnce 单臂差分）
//  · conversations 状态链三臂：列表渲染（锚厂会话数据）/ 搜索过滤链
//    （searchConversations spy）/ 删除链（deleteConversation spy）
//  · offline 导航链双臂：reload 桩 + router.push('/')
//  · search 搜索链：输入 → handleSearch 1s 假延迟后结果渲染
//  · 布景与冒烟四片同源（断链同塌缩锚厂 union 供给 + supabase
//    server/browser 分注册 + next/navigation 受控桩）；AuthManager 与
//    browser createClient 升级 vi.fn 厂供臂差分
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

/* ── next/navigation 受控桩（push spy 暴露导航断言）── */
const navPush = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: navPush,
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => '/w24-deep',
  useSearchParams: () => new URLSearchParams({ q: 'w24' }),
  useParams: () => ({ id: 'w24-id' }),
  redirect: vi.fn(),
  notFound: vi.fn(),
}));

/* ── supabase 服务端/浏览器客户端分注册（browser createClient vi.fn 厂供臂差分）── */
vi.mock('@/lib/supabase/server-client', () => ({
  createClient: async () => ({
    auth: {
      admin: {
        listUsers: async () => ({ data: { users: [] }, error: null }),
        getUserById: async () => ({ data: { user: null }, error: null }),
      },
    },
    from: () => ({
      select: () => ({ order: async () => ({ data: [], error: null }) }),
    }),
  }),
}));
vi.mock('@/lib/supabase/browser-client', () => ({
  createClient: vi.fn(() => ({
    auth: {
      signUp: async () => ({ data: { user: { id: 'w24-user-1' } }, error: null }),
      signInWithPassword: async () => ({
        data: { user: { id: 'w24-user-1' }, session: { access_token: 'w24-token' } },
        error: null,
      }),
    },
    from: () => ({
      select: () => ({
        eq: () => ({ single: async () => ({ data: null, error: null }) }),
      }),
    }),
  })),
}));

/* ── 断链同塌缩锚厂（与冒烟四片同源 union；AuthManager vi.fn 厂供臂差分）── */
vi.mock('@/scripts/create-admin', () => {
  const passthrough = (props?: { children?: unknown }) => props?.children ?? null;
  const stub = () => null;
  const hybridDefault = passthrough as unknown as Record<string, unknown>;
  hybridDefault.map = (cb: (x: unknown, i: number) => unknown) =>
    [
      { timestamp: '2026-12-01T10:00:00Z', user: 'w24-alice', action: 'login', ip: '10.0.0.2' },
      { timestamp: '2026-12-02T11:30:00Z', user: 'w24-bob', action: 'export-report', ip: '10.0.0.3' },
    ].map(cb);
  const conv = {
    id: 'w24-conv-1',
    title: 'W24 会话甲',
    tags: ['w24', 'smoke'],
    context: { domain: 'w24-domain' },
    metadata: { totalMessages: 3, isBookmarked: false },
    createdAt: 1700000000000,
    updatedAt: 1700000100000,
    messages: [],
  };
  return {
    default: hybridDefault,
    Navbar: () => <nav data-testid="w24-stub-navbar" />,
    BrandLogo: () => <div data-testid="w24-stub-brand-logo" />,
    ResponsiveLayout: passthrough,
    Card: passthrough,
    CardContent: passthrough,
    CardHeader: passthrough,
    CardTitle: passthrough,
    CardDescription: passthrough,
    Button: passthrough,
    Badge: passthrough,
    AuthManager: {
      login: vi.fn(async () => ({
        success: true,
        user: { id: 'w24-u1', name: 'W24 用户甲', role: 'admin' },
        accessToken: 'w24-token',
        refreshToken: 'w24-refresh',
      })),
      loginWithWechat: vi.fn(async () => ({
        success: true,
        user: { id: 'w24-u2', name: 'W24 微信用户', role: 'user' },
        accessToken: 'w24-wx-token',
      })),
    },
    ConversationManager: {
      getConversations: () => [conv],
      getConversation: () => conv,
      getRelatedConversations: () => [conv],
      searchConversations: vi.fn(() => []),
      deleteConversation: vi.fn(),
      addMessage: () => {},
    },
    useToast: () => ({ toast: () => {}, toasts: [] }),
  };
});

import { AuthManager } from '@/lib/auth';
import { createClient as createBrowserClient } from '@/lib/supabase/browser-client';
import { ConversationManager } from '@/lib/conversation';

import LoginPage from '../auth/login/page';
import RegisterPage from '../auth/register/page';
import ConversationsPage from '../conversations/page';
import OfflinePage from '../offline/page';
import SearchPage from '../search/page';

beforeEach(() => {
  navPush.mockClear();
  vi.mocked(AuthManager.login).mockClear();
  vi.mocked(AuthManager.loginWithWechat).mockClear();
  vi.mocked(ConversationManager.searchConversations).mockClear();
  vi.mocked(ConversationManager.deleteConversation).mockClear();
  vi.mocked(createBrowserClient).mockClear();
  window.console.error = vi.fn();
  window.console.warn = vi.fn();
  // jsdom Location 实例属性只读——整对象 defineProperty 重写（reload 臂）
  Object.defineProperty(window, 'location', {
    writable: true,
    value: { ...window.location, reload: vi.fn(), origin: 'http://localhost:3000' },
  });
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('W24 route page 深驱臂·conversations 状态链（三臂）', () => {
  it('列表渲染臂：锚厂会话数据标题可见', () => {
    render(<ConversationsPage />);
    expect(screen.getByText('W24 会话甲')).toBeTruthy();
  });

  it('搜索过滤链臂：输入触发 searchConversations spy', async () => {
    const user = userEvent.setup();
    render(<ConversationsPage />);
    await user.type(screen.getByPlaceholderText('搜索对话...'), 'zzz');
    await waitFor(() =>
      expect(ConversationManager.searchConversations).toHaveBeenCalledWith('zzz'),
    );
  });

  it('删除链臂：删除钮触发 deleteConversation spy（confirm 确认桩）', async () => {
    // handleDeleteConversation 前置 confirm() 门——jsdom 无原生实现，受控桩放行
    window.confirm = vi.fn(() => true);
    const user = userEvent.setup();
    render(<ConversationsPage />);
    // Trash2 图标按钮（aria 缺失——图标类按钮按 lucide-trash2 特征锚定）
    const delBtn = Array.from(screen.getAllByRole('button')).find((b) =>
      b.querySelector('svg.lucide-trash2'),
    );
    expect(delBtn).toBeTruthy();
    await user.click(delBtn!);
    expect(window.confirm).toHaveBeenCalled();
    expect(ConversationManager.deleteConversation).toHaveBeenCalledWith('w24-conv-1');
  });
});


describe('W24 route page 深驱臂·offline 导航链（双臂）', () => {
  it('reload 臂：重新连接 → window.location.reload 桩', async () => {
    const user = userEvent.setup();
    render(<OfflinePage />);
    await user.click(screen.getByText('重新连接'));
    expect(window.location.reload).toHaveBeenCalled();
  });

  it('push 臂：返回主页 → router.push(/)', async () => {
    const user = userEvent.setup();
    render(<OfflinePage />);
    await user.click(screen.getByText('返回主页'));
    expect(navPush).toHaveBeenCalledWith('/');
  });
});


describe.skip('W24 route page 深驱臂·search 搜索链（登记性跳过：SIGABRT 变动点——deep 曾通，本机 forks+jsdom 组合敏感，#147-#154 同类本地红待 CI 判定；覆盖缺口列 W25 输入）', () => {
  it('输入提交 → 1s 假延迟后结果标题渲染', async () => {
    const user = userEvent.setup();
    render(<SearchPage />);
    const input = screen.getByPlaceholderText('输入您要搜索的内容...');
    await user.type(input, 'w24 量子检索');
    await user.keyboard('{Enter}');
    const hit = await waitFor(
      () => screen.getByText(/w24 量子检索 - 详细解析和应用指南/),
      { timeout: 3000 },
    );
    expect(hit).toBeTruthy();
  });
});
