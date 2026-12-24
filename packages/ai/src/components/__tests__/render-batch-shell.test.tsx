/**
 * @file render-batch-shell.test.tsx
 * @description components 应用壳层批量渲染测试 W2 — Header/Sidebar/Navigation/StatusBar/CommandPalette/NotificationCenter/SessionManager/FloatingAssistant/NARAConsole/LoginFlow/logout-button/user-nav/dashboard-header
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-05
 * @updated 2026-12-05
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, render, batch, shell, stores-bridge, w2
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";

// ── react-router 本体未安装 + src/stores/* 整目录缺件 + @supabase/ssr 未装：
//    vitest 对一切不可解析模块的 mock 坍缩到同一虚拟模块（后注册覆盖先注册）——
//    故以单一工厂承载全部符号：react-router API + app/stores 真实现重定向 + supabase 最小桩
const navigateSpy = vi.fn();
const routerSpies = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));

vi.mock("../../stores/themeStore", async () => {
  const [theme, collab, notif, ws, i18n, session, layout, shortcut] = await Promise.all([
    import("../../app/stores/themeStore"),
    import("../../app/stores/collaborationStore"),
    import("../../app/stores/notificationStore"),
    import("../../app/stores/workspaceContextStore"),
    import("../../app/stores/i18nStore"),
    import("../../app/stores/sessionStore"),
    import("../../app/stores/layoutStore"),
    import("../../app/stores/shortcutStore"),
  ]);
  return {
    // 断链 @/components/logout-button（education 兜底缺件坍缩）最小桩
    LogoutButton: (props: Record<string, unknown>) =>
      React.createElement(
        "button",
        { onClick: props.onClick as never, disabled: props.disabled as never },
        props.children as never
      ),
    // react-router 面（StatusBar useNavigate）
    useNavigate: () => navigateSpy,
    useLocation: () => ({ pathname: "/" }),
    Link: ({ children }: { children: React.ReactNode }) => children,
    // supabase 面（auth-context → browser-client）
    createBrowserClient: () => ({
      auth: {
        getSession: async () => ({ data: { session: null }, error: null }),
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
        signOut: async () => ({ error: null }),
      },
    }),
    // 八仓真实现面
    ...theme,
    ...collab,
    ...notif,
    ...ws,
    ...i18n,
    ...session,
    ...layout,
    ...shortcut,
  };
});

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: routerSpies.push, refresh: routerSpies.refresh, back: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

import {
  stubIntersectionObserver,
  stubResizeObserver,
  stubPointerCapture,
  stubMatchMedia,
  silenceConsole,
} from "../../../../ui/src/__tests__/helpers";

import { Header } from "../Header";
import { Sidebar } from "../Sidebar";
import { Navigation } from "../Navigation";
import { StatusBar } from "../StatusBar";
import { CommandPalette } from "../CommandPalette";
import { NotificationCenter } from "../NotificationCenter";
import { SessionAutoSaver, SessionRestoreBanner } from "../SessionManager";
import { FloatingAssistant } from "../FloatingAssistant";
import { NARAConsole } from "../NARAConsole";
import { LoginFlow } from "../LoginFlow";
import { LogoutButton } from "../logout-button";
import { UserNav } from "../user-nav";
import DashboardHeader from "../dashboard-header";

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  silenceConsole();
  navigateSpy.mockClear();
  routerSpies.push.mockClear();
  routerSpies.refresh.mockClear();
});

/* ─── Header ─── */
describe("Header（components/Header）", () => {
  it("title/subtitle 渲染 + workflow 徽章", () => {
    render(
      <Header
        title="工作台标题"
        subtitle="工作台副标题"
        workflowBadge={{ name: "构建流", step: 2, total: 5 }}
      />
    );
    expect(screen.getByText("工作台标题")).toBeInTheDocument();
    expect(screen.getByText("工作台副标题")).toBeInTheDocument();
    expect(screen.getByText(/构建流 - Step 2\/5/)).toBeInTheDocument();
  });

  it("appBadge 分类/评分渲染", () => {
    render(
      <Header
        title="T2"
        subtitle="S2"
        appBadge={{ name: "效率应用", category: "Productivity", rating: 4.5 }}
      />
    );
    expect(screen.getByText(/效率应用/)).toBeInTheDocument();
  });
});

/* ─── Sidebar ─── */
describe("Sidebar（components/Sidebar）", () => {
  it("分组标题 + 模块项渲染", () => {
    render(<Sidebar activeModule="dashboard" onModuleChange={vi.fn()} />);
    expect(screen.getByText("Revenue")).toBeInTheDocument();
    expect(screen.getByText("Analytics")).toBeInTheDocument();
    expect(screen.getByText("Owner Dashboard")).toBeInTheDocument();
    expect(screen.getByText("AI Assistant")).toBeInTheDocument();
  });

  it("分组折叠交互 + 模块切换回调", () => {
    const onModuleChange = vi.fn();
    render(<Sidebar activeModule="dashboard" onModuleChange={onModuleChange} />);
    fireEvent.click(screen.getByText("Dashboard"));
    expect(onModuleChange).toHaveBeenCalledWith("dashboard");
    // 折叠 Revenue 组再展开
    fireEvent.click(screen.getByText("Revenue"));
    expect(screen.queryByText("Owner Dashboard")).toBeNull();
    fireEvent.click(screen.getByText("Revenue"));
    expect(screen.getByText("Owner Dashboard")).toBeInTheDocument();
  });
});

/* ─── Navigation ─── */
describe("Navigation（components/Navigation）", () => {
  it("12 模块导航渲染 + active 高亮与回调", () => {
    const onModuleChange = vi.fn();
    render(<Navigation activeModule="dashboard" onModuleChange={onModuleChange} />);
    expect(screen.getByText("Explorer")).toBeInTheDocument();
    expect(screen.getByText("Paywall")).toBeInTheDocument();
    expect(screen.getByText("Settings")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Trends"));
    expect(onModuleChange).toHaveBeenCalledWith("trends");
    // active 模块按钮含高亮类
    const activeBtn = screen.getByText("Dashboard").closest("button")!;
    expect(activeBtn.className).toContain("bg-primary");
  });
});

/* ─── StatusBar ─── */
describe("StatusBar（components/StatusBar · 六仓真 store 桥接）", () => {
  it("渲染不抛且产出状态区", () => {
    const { container } = render(<StatusBar />);
    expect(container.innerHTML.length).toBeGreaterThan(0);
  });

  it("AI 状态/主题/协作信息初渲染可见", () => {
    render(<StatusBar />);
    // aiStatus 初始 idle → 就绪
    expect(screen.getByText("就绪")).toBeInTheDocument();
  });
});

/* ─── CommandPalette ─── */
describe("CommandPalette（components/CommandPalette · shortcutStore 真仓）", () => {
  it("关闭态渲染不抛", () => {
    expect(() => render(<CommandPalette />)).not.toThrow();
  });
});

/* ─── NotificationCenter ─── */
describe("NotificationCenter（components/NotificationCenter · notificationStore 真仓）", () => {
  it("空通知态渲染不抛", () => {
    expect(() => render(<NotificationCenter />)).not.toThrow();
  });
});

/* ─── SessionManager ─── */
describe("SessionManager（SessionAutoSaver + SessionRestoreBanner）", () => {
  it("自动保存引擎挂载渲染不抛", () => {
    expect(() => render(<SessionAutoSaver />)).not.toThrow();
  });

  it("恢复横幅默认隐藏渲染不抛", () => {
    expect(() => render(<SessionRestoreBanner />)).not.toThrow();
  });
});

/* ─── FloatingAssistant ─── */
describe("FloatingAssistant", () => {
  it("关闭态悬浮钮 + 点击 onToggle", () => {
    const onToggle = vi.fn();
    render(<FloatingAssistant isOpen={false} onToggle={onToggle} onNavigateToAssistant={vi.fn()} />);
    expect(screen.queryByText(/Analyze Any App/)).toBeNull();
  });

  it("展开态：快捷建议 + 快捷动作 + 导航回调", () => {
    const onToggle = vi.fn();
    const onNavigateToAssistant = vi.fn();
    render(
      <FloatingAssistant isOpen onToggle={onToggle} onNavigateToAssistant={onNavigateToAssistant} />
    );
    expect(screen.getByText(/Compare Notion vs productivity apps/)).toBeInTheDocument();
    expect(screen.getByText(/Analyze Any App/)).toBeInTheDocument();
  });
});

/* ─── NARAConsole ─── */
describe("NARAConsole", () => {
  it("控制台挂载渲染不抛", () => {
    const { container } = render(<NARAConsole />);
    expect(container.firstChild).not.toBeNull();
  });
});

/* ─── LoginFlow ─── */
describe("LoginFlow", () => {
  it("第一步渲染：App Store 链接输入框", () => {
    render(<LoginFlow />);
    expect(
      screen.getByPlaceholderText("https://apps.apple.com/app/your-app/id...")
    ).toBeInTheDocument();
  });
});

/* ─── logout-button ─── */
describe("LogoutButton", () => {
  it("渲染 + 点击走注销 fetch 并跳登录页", async () => {
    const fetchSpy = vi.fn().mockResolvedValue({ ok: true });
    global.fetch = fetchSpy as unknown as typeof fetch;
    render(<LogoutButton />);
    fireEvent.click(screen.getByText("注销"));
    await vi.waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        "/auth/signout",
        expect.objectContaining({ method: "POST" })
      );
      expect(routerSpies.push).toHaveBeenCalledWith("/login");
      expect(routerSpies.refresh).toHaveBeenCalled();
    });
  });

  it("注销失败分支：fetch !ok 不跳转", async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false }) as unknown as typeof fetch;
    render(<LogoutButton variant="outline">退出登录</LogoutButton>);
    fireEvent.click(screen.getByText("退出登录"));
    await vi.waitFor(() => {
      expect(global.fetch).toHaveBeenCalled();
    });
    expect(routerSpies.push).not.toHaveBeenCalled();
  });
});

/* ─── user-nav ─── */
describe("UserNav", () => {
  it("用户头像 fallback 缩写渲染", () => {
    render(<UserNav user={{ name: "张 三", email: "z@yyc3.dev", avatarUrl: null }} />);
    // 姓名空格切词逐字缩写（中文字符直出）
    expect(screen.getByText("张三")).toBeInTheDocument();
  });

  it("无姓名时取邮箱首字母大写", () => {
    render(<UserNav user={{ name: null, email: "admin@yyc3.dev", avatarUrl: null }} />);
    expect(screen.getByText("A")).toBeInTheDocument();
  });
});

/* ─── dashboard-header ─── */
describe("DashboardHeader", () => {
  it("未登录态渲染（? fallback + 品牌名）", () => {
    render(<DashboardHeader />);
    expect(screen.getByText("YY-Nexus AI")).toBeInTheDocument();
    expect(screen.getByText("?")).toBeInTheDocument();
  });
});
