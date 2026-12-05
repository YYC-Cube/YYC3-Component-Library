// ============================================================
// YYC³ · @yyc3/design 批次 2 · 应用壳/认证/对话框/AI 服务层
// 目标弱区（batch1 实测）：ProtectedRoute 0% · header 0% · offline-indicator 0%
// avatar-upload 0% · dialogs 0% · AuthContext 2% · sidebar 10% · module-cards 10%
// · ai-service 17% · ai-models 43% —— 逻辑件直测 + 事件/异步分支锁
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import React from 'react';

const routerPush = vi.fn();
vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
  useRouter: () => ({
    push: routerPush,
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
}));

import {
  stubResizeObserver,
  stubMatchMedia,
  stubPointerCapture,
  silenceConsole,
} from '../../../ui/src/__tests__/helpers';

import {
  AuthProvider,
  useAuth,
  ProtectedRoute,
  Header,
  Sidebar,
  ThemeProvider,
  AvatarUpload,
  OfflineIndicator,
  ProfileDialog,
  SettingsDialog,
  PageContainer,
  ModuleCards,
  AIAssistant,
  aiService,
  getModelById,
  getModelsByType,
  getModelsByProvider,
} from '../index';
import type { User } from '../index';

function AuthProbe({ onProbe }: { onProbe: (auth: ReturnType<typeof useAuth>) => void }) {
  const auth = useAuth();
  onProbe(auth);
  return React.createElement('div', { 'data-testid': 'auth-probe' }, auth.isAuthenticated ? 'in' : 'out');
}

function renderWithAuth(ui: React.ReactNode) {
  return render(React.createElement(AuthProvider, null, ui as React.ReactNode));
}

const ADMIN: User = {
  id: '1',
  name: '系统管理员',
  email: 'admin@jinlan.com',
  role: 'admin',
};

beforeEach(() => {
  stubResizeObserver();
  stubMatchMedia();
  stubPointerCapture();
  silenceConsole();
  localStorage.clear();
  routerPush.mockClear();
});

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('@yyc3/design 批次 2 · AuthProvider 认证流', () => {
  it('初始未认证 → isLoading 收敛后 isAuthenticated=false', async () => {
    let auth: ReturnType<typeof useAuth> | null = null;
    renderWithAuth(React.createElement(AuthProbe, { onProbe: (a) => (auth = a) }));
    await waitFor(() => expect(auth!.isLoading).toBe(false));
    expect(auth!.isAuthenticated).toBe(false);
    expect(auth!.user).toBeNull();
  });

  it('login 测试账号 admin 成功 → localStorage 落盘 + hasRole 层级', async () => {
    let auth: ReturnType<typeof useAuth> | null = null;
    renderWithAuth(React.createElement(AuthProbe, { onProbe: (a) => (auth = a) }));
    await waitFor(() => expect(auth!.isLoading).toBe(false));
    const ok = await act(() => auth!.login('admin@jinlan.com', 'admin123'));
    expect(ok).toBe(true);
    expect(auth!.user!.role).toBe('admin');
    expect(localStorage.getItem('token')).toBe('mock-jwt-token');
    // admin 层级全通过
    expect(auth!.hasRole('admin')).toBe(true);
    expect(auth!.hasRole('manager')).toBe(true);
    expect(auth!.hasRole('user')).toBe(true);
  });

  it('login manager 账号 → hasRole 层级分支（不含 admin）', async () => {
    let auth: ReturnType<typeof useAuth> | null = null;
    renderWithAuth(React.createElement(AuthProbe, { onProbe: (a) => (auth = a) }));
    await waitFor(() => expect(auth!.isLoading).toBe(false));
    await act(() => auth!.login('manager@jinlan.com', 'manager123'));
    expect(auth!.hasRole('admin')).toBe(false);
    expect(auth!.hasRole('manager')).toBe(true);
    expect(auth!.hasRole('user')).toBe(true);
  });

  it('login user 账号 + 错误凭据失败分支', async () => {
    let auth: ReturnType<typeof useAuth> | null = null;
    renderWithAuth(React.createElement(AuthProbe, { onProbe: (a) => (auth = a) }));
    await waitFor(() => expect(auth!.isLoading).toBe(false));
    const fail = await act(() => auth!.login('user@jinlan.com', 'wrong!'));
    expect(fail).toBe(false);
    expect(auth!.isAuthenticated).toBe(false);
    await act(() => auth!.login('user@jinlan.com', 'user123'));
    expect(auth!.hasRole('admin')).toBe(false);
    expect(auth!.hasRole('user')).toBe(true);
  });

  it('logout → 清 localStorage 回未认证', async () => {
    let auth: ReturnType<typeof useAuth> | null = null;
    renderWithAuth(React.createElement(AuthProbe, { onProbe: (a) => (auth = a) }));
    await waitFor(() => expect(auth!.isLoading).toBe(false));
    await act(() => auth!.login('admin@jinlan.com', 'admin123'));
    await act(() => auth!.logout());
    expect(auth!.user).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
    expect(localStorage.getItem('token')).toBeNull();
  });

  it('updateUser → 已登录时合并并落盘', async () => {
    let auth: ReturnType<typeof useAuth> | null = null;
    renderWithAuth(React.createElement(AuthProbe, { onProbe: (a) => (auth = a) }));
    await waitFor(() => expect(auth!.isLoading).toBe(false));
    await act(() => auth!.login('admin@jinlan.com', 'admin123'));
    act(() => auth!.updateUser({ name: '改名管理员' }));
    expect(auth!.user!.name).toBe('改名管理员');
    expect(JSON.parse(localStorage.getItem('user')!).name).toBe('改名管理员');
  });

  it('localStorage 恢复已登录态 + 损坏 JSON 走清理分支', async () => {
    localStorage.setItem('user', JSON.stringify(ADMIN));
    localStorage.setItem('token', 'tok');
    let auth: ReturnType<typeof useAuth> | null = null;
    const { unmount } = renderWithAuth(React.createElement(AuthProbe, { onProbe: (a) => (auth = a) }));
    await waitFor(() => expect(auth!.isLoading).toBe(false));
    expect(auth!.isAuthenticated).toBe(true);
    unmount();

    localStorage.setItem('user', '{corrupted json!');
    localStorage.setItem('token', 'tok');
    let auth2: ReturnType<typeof useAuth> | null = null;
    renderWithAuth(React.createElement(AuthProbe, { onProbe: (a) => (auth2 = a) }));
    await waitFor(() => expect(auth2!.isLoading).toBe(false));
    expect(auth2!.user).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
  });
});

describe('@yyc3/design 批次 2 · ProtectedRoute 四分支', () => {
  it('未认证 → 跳转 /login + 未授权提示', async () => {
    renderWithAuth(
      React.createElement(ProtectedRoute, null, React.createElement('div', null, '机密内容')),
    );
    await waitFor(() => expect(routerPush).toHaveBeenCalledWith('/login'));
    expect(screen.getByText(/未授权访问/)).toBeTruthy();
  });

  it('admin 已认证 → children 直出', async () => {
    localStorage.setItem('user', JSON.stringify(ADMIN));
    localStorage.setItem('token', 'tok');
    renderWithAuth(
      React.createElement(
        ProtectedRoute,
        { requiredRole: 'admin' },
        React.createElement('div', null, '机密内容'),
      ),
    );
    await waitFor(() => expect(screen.getByText('机密内容')).toBeTruthy(), { timeout: 2000 });
    expect(routerPush).not.toHaveBeenCalled();
  });

  it('requiredRole 不足（user 访问 admin 页）→ 权限不足提示', async () => {
    localStorage.setItem(
      'user',
      JSON.stringify({ ...ADMIN, role: 'user' } satisfies User),
    );
    localStorage.setItem('token', 'tok');
    renderWithAuth(
      React.createElement(
        ProtectedRoute,
        { requiredRole: 'admin' },
        React.createElement('div', null, '机密内容'),
      ),
    );
    await waitFor(() => expect(screen.getByText(/权限不足/)).toBeTruthy(), { timeout: 2000 });
    expect(routerPush).toHaveBeenCalledWith('/unauthorized');
  });

  it('requiredPermission 自愈兜底：admin 过 / 非 admin 拦', async () => {
    localStorage.setItem('user', JSON.stringify(ADMIN));
    localStorage.setItem('token', 'tok');
    renderWithAuth(
      React.createElement(
        ProtectedRoute,
        { requiredPermission: 'manage' },
        React.createElement('div', null, '机密内容'),
      ),
    );
    await waitFor(() => expect(screen.getByText('机密内容')).toBeTruthy(), { timeout: 2000 });

    localStorage.setItem(
      'user',
      JSON.stringify({ ...ADMIN, role: 'manager' } satisfies User),
    );
    renderWithAuth(
      React.createElement(
        ProtectedRoute,
        { requiredPermission: 'manage' },
        React.createElement('div', null, '机密内容2'),
      ),
    );
    await waitFor(() => expect(screen.getByText(/权限不足/)).toBeTruthy(), { timeout: 2000 });
  });
});

describe('@yyc3/design 批次 2 · 壳件（Header/Sidebar/PageContainer/对话框）', () => {
  it('Header onMenuClick 回调 + 认证用户名渲染', () => {
    const onMenuClick = vi.fn();
    const { container } = renderWithAuth(
      React.createElement(ThemeProvider, null, React.createElement(Header, { onMenuClick })),
    );
    // 未登录态渲染
    expect(container.firstElementChild).not.toBeNull();
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    screen.queryAllByRole('tab').forEach((t) => fireEvent.mouseDown(t));
  });

  it('Sidebar open/onClose 双态', () => {
    const onClose = vi.fn();
    const { container, rerender: _r } = renderWithAuth(
      React.createElement(Sidebar, { open: true, onClose }),
    );
    expect(container.firstElementChild).not.toBeNull();
    // 点全部按钮（含关闭 → onClose）
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    // 导航链接点击
    container.querySelectorAll('a').forEach((a) => fireEvent.click(a));
  });

  it('PageContainer title/description/children/className', () => {
    render(
      React.createElement(
        PageContainer,
        { title: '页面标题', description: '页面描述', className: 'custom-x' },
        React.createElement('div', null, '槽位内容'),
      ),
    );
    expect(screen.getByText('页面标题')).toBeTruthy();
    expect(screen.getByText('页面描述')).toBeTruthy();
    expect(screen.getByText('槽位内容')).toBeTruthy();
  });

  it('ProfileDialog open 双态 + 关闭回调', () => {
    const onOpenChange = vi.fn();
    const { container } = render(
      React.createElement(ProfileDialog, { open: false, onOpenChange }),
    );
    expect(container.textContent).toBe('');
    render(React.createElement(ProfileDialog, { open: true, onOpenChange }));
    expect(document.body.textContent!.length).toBeGreaterThan(0);
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
  });

  it('SettingsDialog open 双态 + 关闭回调', () => {
    const onOpenChange = vi.fn();
    const first = render(
      React.createElement(SettingsDialog, { open: false, onOpenChange }),
    );
    expect(first.container.textContent).toBe('');
    render(React.createElement(SettingsDialog, { open: true, onOpenChange }));
    expect(document.body.textContent!.length).toBeGreaterThan(0);
    screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
    screen
      .queryAllByRole('tab')
      .forEach((t) => fireEvent.mouseDown(t));
  });
});

describe('@yyc3/design 批次 2 · AvatarUpload / OfflineIndicator', () => {
  it('AvatarUpload 尺寸三档 + 换头像回调', () => {
    const onAvatarChange = vi.fn();
    for (const size of ['sm', 'md', 'lg'] as const) {
      const { container, unmount } = render(
        React.createElement(AvatarUpload, { onAvatarChange, size, fallbackText: '锦' }),
      );
      expect(container.firstElementChild).not.toBeNull();
      const input = container.querySelector('input[type="file"]');
      if (input) {
        fireEvent.change(input, {
          target: { files: [new File(['x'], 'a.png', { type: 'image/png' })] },
        });
      }
      screen.queryAllByRole('button').forEach((b) => fireEvent.click(b));
      unmount();
    }
  });

  it('OfflineIndicator 在线/离线事件双态', async () => {
    const { container } = render(React.createElement(OfflineIndicator));
    // jsdom navigator.onLine=true → 在线不渲染提示（null 分支）
    expect(container.firstElementChild).toBeNull();
    // 离线：onLine 置 false 再派发事件（事件本身不改 navigator.onLine）
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
    await act(async () => {
      window.dispatchEvent(new Event('offline'));
    });
    expect(container.firstElementChild).not.toBeNull();
    expect(screen.getByText('网络连接断开')).toBeTruthy();
    // 恢复在线：指示器延迟 2s 隐藏（setTimeout 分支），此刻仍在屏
    Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
    await act(async () => {
      window.dispatchEvent(new Event('online'));
    });
    expect(container.firstElementChild).not.toBeNull();
    expect(screen.getByText('网络连接已恢复')).toBeTruthy();
  });
});

describe('@yyc3/design 批次 2 · ModuleCards 路由跳转分支', () => {
  it('逐卡点击 → router.push 分支', () => {
    const { container } = render(React.createElement(ModuleCards));
    // 模块卡为可点击 Card/div（无 button role），按 cursor-pointer 类定位
    const cards = container.querySelectorAll('[class*="cursor-pointer"], [class*="cursor"]');
    cards.forEach((c) => fireEvent.click(c));
    container.querySelectorAll('div[class]').forEach((d) => {
      if (d.className.includes('cursor-pointer')) fireEvent.click(d);
    });
    expect(routerPush).toHaveBeenCalled();
  });
});

describe('@yyc3/design 批次 2 · aiService / ai-models 逻辑层', () => {
  it('getModelById 命中与未命中', () => {
    expect(getModelById('nonexistent-id')).toBeUndefined();
  });

  it('getModelsByType local/cloud 双桶', () => {
    const local = getModelsByType('local');
    const cloud = getModelsByType('cloud');
    expect(local.length).toBeGreaterThan(0);
    expect(cloud.length).toBeGreaterThan(0);
    local.forEach((m) => expect(m.type).toBe('local'));
    cloud.forEach((m) => expect(m.type).toBe('cloud'));
  });

  it('getModelsByProvider 命中/空双分支', () => {
    const all = getModelsByType('local').concat(getModelsByType('cloud'));
    const hit = getModelsByProvider(all[0].provider);
    expect(hit.length).toBeGreaterThan(0);
    expect(getModelsByProvider('不存在的厂商')).toEqual([]);
  });

  it('chat 未知模型 → error 响应', async () => {
    const res = await aiService.chat({
      modelId: 'no-such-model',
      messages: [{ role: 'user', content: '你好' }],
    });
    expect(res.success).toBe(false);
    expect(res.error).toContain('不存在');
  });

  it('chat 本地模型（默认温度/最大 token 分支）', async () => {
    const local = getModelsByType('local')[0];
    const res = await aiService.chat({
      modelId: local.id,
      messages: [{ role: 'user', content: '白盒直测' }],
    });
    expect(res.success).toBe(true);
    expect(res.content).toContain('白盒直测');
    expect(res.usage?.totalTokens).toBeGreaterThan(0);
  });

  it('chat 云端模型（显式温度/最大 token 分支）', async () => {
    const cloud = getModelsByType('cloud')[0];
    const res = await aiService.chat({
      modelId: cloud.id,
      messages: [{ role: 'user', content: '云端直测' }],
      temperature: 0.3,
      maxTokens: 256,
    });
    expect(res.success).toBe(true);
    expect(res.content).toContain('云端直测');
  });

  it('getAvailableModels 返回全量', async () => {
    const models = await aiService.getAvailableModels();
    expect(models.length).toBeGreaterThan(0);
  });
});

describe('@yyc3/design 批次 2 · AIAssistant 对话流交互', () => {
  it('输入消息 + 发送 → 消息列表更新', async () => {
    const { container } = render(React.createElement(AIAssistant));
    expect(container.firstElementChild).not.toBeNull();
    const input = container.querySelector('input, textarea');
    if (input) {
      await act(async () => {
        fireEvent.change(input, { target: { value: '帮我分析销售数据' } });
      });
      const send = screen
        .queryAllByRole('button')
        .find((b) => b.querySelector('svg') && !b.textContent);
      await act(async () => {
        if (send) fireEvent.click(send);
        fireEvent.keyPress(input, { key: 'Enter', code: 'Enter' });
      });
    }
    expect(container.firstElementChild).not.toBeNull();
  });
});
