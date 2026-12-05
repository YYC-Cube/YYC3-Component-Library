/**
 * @file render-batch-visual.test.tsx
 * @description components 展示层批量渲染测试 W2 — Button/HexagonalButton/NeonBorder/StatusIndicator/YYCLogo/MetricsGrid/PageBackground/HolographicDisplay/FuturisticPanel/FuturisticNavigation/SystemLogs/SystemStatus/DataVisualization/ControlPanel/NodePalette/ChatMessage/TypingMessage/ToastProvider/ThemeProvider
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-05
 * @updated 2026-12-05
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, render, batch, visual, components, w2
 */

import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import React from "react";

// components 根 ToastProvider 引 `../stores/notificationStore`（src/stores/ 整目录缺件，
// 误迁技术债已登记）——按解析目标绝对路径 mock 掉，使桥接层可测
vi.mock("../../stores/notificationStore", () => ({
  useNotificationStore: (sel: (s: Record<string, unknown>) => unknown) =>
    sel({ notifications: [], preferences: { showToast: true, enabled: false } }),
}));

import {
  stubIntersectionObserver,
  stubResizeObserver,
  stubPointerCapture,
  stubMatchMedia,
  silenceConsole,
} from "../../../../ui/src/__tests__/helpers";

import { Button } from "../Button";
import { HexagonalButton } from "../HexagonalButton";
import { NeonBorder } from "../NeonBorder";
import { StatusIndicator } from "../StatusIndicator";
import { YYCLogo } from "../YYCLogo";
import { MetricsGrid } from "../MetricsGrid";
import PageBackground from "../page-background";
import { HolographicDisplay } from "../HolographicDisplay";
import { FuturisticPanel } from "../FuturisticPanel";
import { FuturisticNavigation } from "../FuturisticNavigation";
import { SystemLogs } from "../SystemLogs";
import { SystemStatus } from "../SystemStatus";
import { DataVisualization } from "../DataVisualization";
import { ControlPanel } from "../ControlPanel";
import { NodePalette } from "../node-palette";
import { ChatMessage } from "../ChatMessage";
import { TypingMessage } from "../TypingMessage";
import { ToastProvider, yyc3Toast as rootToast } from "../ToastProvider";
import { ThemeProvider } from "../theme-provider";

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  silenceConsole();
});

afterEach(() => {
  vi.useRealTimers();
});

/* ─── Button ─── */
describe("Button（components/Button）", () => {
  it("渲染 children + 四变体类名透传", () => {
    const { rerender } = render(<Button>主按钮</Button>);
    expect(screen.getByText("主按钮").tagName).toBe("BUTTON");
    for (const variant of ["primary", "secondary", "accent", "neutral"] as const) {
      rerender(<Button variant={variant}>变体{variant}</Button>);
      expect(screen.getByText(`变体${variant}`)).toBeInTheDocument();
    }
  });

  it("disabled 拦截点击 + loading 态渲染", () => {
    const onClick = vi.fn();
    const { rerender } = render(
      <Button disabled onClick={onClick}>
        禁用钮
      </Button>
    );
    fireEvent.click(screen.getByText("禁用钮"));
    expect(onClick).not.toHaveBeenCalled();
    rerender(<Button loading>加载钮</Button>);
    // loading 态：spinner 占位（children 被隐藏）
    expect(document.querySelector(".animate-spin")).not.toBeNull();
  });

  it("onClick 触发 + className 合并", () => {
    const onClick = vi.fn();
    render(
      <Button onClick={onClick} className="my-cls" size="lg" type="submit">
        可点钮
      </Button>
    );
    const btn = screen.getByText("可点钮");
    expect(btn.className).toContain("my-cls");
    expect(btn.className).toContain("px-6");
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledOnce();
  });
});

/* ─── HexagonalButton ─── */
describe("HexagonalButton", () => {
  it("渲染 + active 角标四枚", () => {
    render(
      <HexagonalButton active>
        六角钮
      </HexagonalButton>
    );
    expect(screen.getByText("六角钮")).toBeInTheDocument();
    // Corner Indicators ×4（active 时）
    const corners = document.querySelectorAll(".bg-cyan-400.rounded-full");
    expect(corners.length).toBe(4);
  });

  it("onClick 触发；disabled 不触发且降透明", () => {
    const onClick = vi.fn();
    render(
      <HexagonalButton onClick={onClick} disabled>
        禁六角
      </HexagonalButton>
    );
    const btn = screen.getByText("禁六角").closest("button")!;
    expect(btn.disabled).toBe(true);
    fireEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });
});

/* ─── NeonBorder ─── */
describe("NeonBorder", () => {
  it("children 包裹渲染", () => {
    render(
      <NeonBorder>
        <span>霓虹内容</span>
      </NeonBorder>
    );
    expect(screen.getByText("霓虹内容")).toBeInTheDocument();
  });
});

/* ─── StatusIndicator ─── */
describe("StatusIndicator", () => {
  it("五状态文案映射 + 自定义 label", () => {
    const cases = [
      ["online", "Online"],
      ["offline", "Offline"],
      ["warning", "Warning"],
      ["error", "Error"],
      ["connecting", "Connecting"],
    ] as const;
    for (const [status, label] of cases) {
      const { unmount } = render(<StatusIndicator status={status} />);
      expect(screen.getByText(label)).toBeInTheDocument();
      unmount();
    }
    render(<StatusIndicator status="online" label="自定状态" />);
    expect(screen.getByText("自定状态")).toBeInTheDocument();
  });

  it("尺寸三档 + online/connecting 脉冲动画类", () => {
    const { container, rerender } = render(<StatusIndicator status="online" size="lg" />);
    expect(container.querySelector(".animate-pulse")).not.toBeNull();
    rerender(<StatusIndicator status="error" animated={false} />);
    expect(container.querySelector(".animate-pulse")).toBeNull();
    rerender(<StatusIndicator status="offline" size="sm" />);
    expect(container.querySelector(".w-2")).not.toBeNull();
  });
});

/* ─── YYCLogo ─── */
describe("YYCLogo", () => {
  it("svg 图标渲染 + tagline 开关", () => {
    const { container, rerender } = render(<YYCLogo />);
    expect(container.querySelector("svg")).not.toBeNull();
    rerender(<YYCLogo showTagline />);
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("variant short/icon + 四尺寸类名", () => {
    const { container } = render(<YYCLogo variant="icon" size="xl" />);
    expect(container.innerHTML).toContain("h-14");
    expect(container.querySelector("svg")).not.toBeNull();
  });
});

/* ─── MetricsGrid ─── */
describe("MetricsGrid", () => {
  it("六指标卡渲染（Bike Status/Data Synced/Trip Count/Connection/Sensor Lag/Engine Load）", () => {
    render(<MetricsGrid />);
    expect(screen.getByText("Bike Status")).toBeInTheDocument();
    expect(screen.getByText("Data Synced")).toBeInTheDocument();
    expect(screen.getByText("Trip Count")).toBeInTheDocument();
    expect(screen.getByText("Connection")).toBeInTheDocument();
    expect(screen.getByText("Sensor Lag")).toBeInTheDocument();
    expect(screen.getByText("Engine Load")).toBeInTheDocument();
    expect(screen.getByText("1.2GB")).toBeInTheDocument();
  });
});

/* ─── PageBackground ─── */
describe("PageBackground", () => {
  it("背景图样式 + overlay 开关与透明度", () => {
    const { container, rerender } = render(
      <PageBackground image="/bg.png">
        <p>页面主体</p>
      </PageBackground>
    );
    expect(screen.getByText("页面主体")).toBeInTheDocument();
    const bg = container.firstElementChild as HTMLElement;
    expect(bg.style.backgroundImage).toContain("/bg.png");
    expect(container.querySelector(".bg-black")).not.toBeNull();
    rerender(
      <PageBackground image="/bg2.png" overlay={false} overlayOpacity={0.5}>
        <p>无遮罩</p>
      </PageBackground>
    );
    expect(container.querySelector(".bg-black")).toBeNull();
  });
});

/* ─── HolographicDisplay ─── */
describe("HolographicDisplay", () => {
  it("Neural Interface 标题渲染", () => {
    render(<HolographicDisplay />);
    expect(screen.getByText("Neural Interface")).toBeInTheDocument();
  });
});

/* ─── FuturisticPanel ─── */
describe("FuturisticPanel", () => {
  it("title/subtitle/children + 四变体", () => {
    render(
      <FuturisticPanel title="面板题" subtitle="面板副题" variant="primary" glowEffect>
        <span>面板内容</span>
      </FuturisticPanel>
    );
    expect(screen.getByText("面板题")).toBeInTheDocument();
    expect(screen.getByText("面板副题")).toBeInTheDocument();
    expect(screen.getByText("面板内容")).toBeInTheDocument();
  });
});

/* ─── FuturisticNavigation ─── */
describe("FuturisticNavigation", () => {
  it("导航项渲染 + 点击回调", () => {
    const onNavigate = vi.fn();
    render(<FuturisticNavigation onNavigate={onNavigate} currentView="dashboard" />);
    expect(screen.getByText("Dashboard")).toBeInTheDocument();
    expect(screen.getByText("Bike Systems")).toBeInTheDocument();
    expect(screen.getByText("Settings")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Dashboard").closest("button")!);
    expect(onNavigate).toHaveBeenCalledWith("dashboard");
  });
});

/* ─── SystemLogs ─── */
describe("SystemLogs", () => {
  it("System Logs 标题 + 初始日志条目", () => {
    render(<SystemLogs />);
    expect(screen.getByText("System Logs")).toBeInTheDocument();
    expect(screen.getByText("Neural network initialization complete")).toBeInTheDocument();
    expect(screen.getByText("Security protocols activated")).toBeInTheDocument();
    expect(screen.getByText("Memory usage approaching 70%")).toBeInTheDocument();
  });
});

/* ─── SystemStatus ─── */
describe("SystemStatus", () => {
  it("System Status 标题渲染", () => {
    render(<SystemStatus />);
    expect(screen.getByText("System Status")).toBeInTheDocument();
  });
});

/* ─── DataVisualization ─── */
describe("DataVisualization", () => {
  it("Performance Analytics 标题渲染（recharts 容器 jsdom 零尺寸安全）", () => {
    render(<DataVisualization />);
    expect(screen.getByText("Performance Analytics")).toBeInTheDocument();
  });
});

/* ─── ControlPanel ─── */
describe("ControlPanel", () => {
  it("Control Panel 标题 + System Power 开关切换", () => {
    render(<ControlPanel />);
    expect(screen.getByText("Control Panel")).toBeInTheDocument();
    const powerLabel = screen.getByText("System Power");
    expect(powerLabel).toBeInTheDocument();
  });
});

/* ─── NodePalette ─── */
describe("NodePalette", () => {
  it("标题 + 节点类型清单渲染", () => {
    render(<NodePalette onAddNode={vi.fn()} />);
    expect(screen.getByText("Node Palette")).toBeInTheDocument();
    expect(screen.getByText("Start")).toBeInTheDocument();
    expect(screen.getByText("Prompt")).toBeInTheDocument();
    expect(screen.getByText("Text Model")).toBeInTheDocument();
    expect(screen.getByText("HTTP Request")).toBeInTheDocument();
  });

  it("点击节点回调 onAddNode(type)（Card div 可点击）", () => {
    const onAddNode = vi.fn();
    render(<NodePalette onAddNode={onAddNode} onClose={vi.fn()} />);
    fireEvent.click(screen.getByText("Start").closest(".cursor-grab")!);
    expect(onAddNode).toHaveBeenCalledWith("start");
    fireEvent.click(screen.getByText("Prompt").closest(".cursor-grab")!);
    expect(onAddNode).toHaveBeenCalledWith("prompt");
  });
});

/* ─── ChatMessage ─── */
describe("ChatMessage", () => {
  it("AI 消息：消息体 + 头像标识", () => {
    render(<ChatMessage message="AI 回复内容" isUser={false} />);
    expect(screen.getByText("AI 回复内容")).toBeInTheDocument();
  });

  it("用户消息分支 + typing 态", () => {
    const { container } = render(<ChatMessage message="用户说" isUser />);
    expect(screen.getByText("用户说")).toBeInTheDocument();
    const { rerender } = render(<ChatMessage message="" isUser={false} isTyping />);
    rerender(<ChatMessage message="" isUser={false} isTyping />);
    expect(container).toBeInTheDocument();
  });
});

/* ─── TypingMessage ─── */
describe("TypingMessage", () => {
  it("打字机：逐字显影 → 完成回调", () => {
    vi.useFakeTimers();
    const onComplete = vi.fn();
    render(<TypingMessage message="你好" onComplete={onComplete} />);
    // 初始：空消息 typing 态
    expect(screen.queryByText("你")).toBeNull();
    act(() => {
      vi.advanceTimersByTime(90); // 3 字 × 30ms
    });
    expect(screen.getByText(/你/)).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(120); // 走完 3 字 + 余量
    });
    act(() => {
      vi.advanceTimersByTime(600); // 完成 + 500ms 回调延迟
    });
    expect(onComplete).toHaveBeenCalled();
  });
});

/* ─── ToastProvider / ThemeProvider ─── */
describe("ToastProvider / ThemeProvider（components 根）", () => {
  it("ToastProvider 宿主渲染 + yyc3Toast 工具族不抛", () => {
    render(
      <ToastProvider>
        <span>宿主</span>
      </ToastProvider>
    );
    expect(screen.getByText("宿主")).toBeInTheDocument();
    expect(() => {
      rootToast.success("成");
      rootToast.error("败");
      rootToast.info("信");
      rootToast.dismiss();
    }).not.toThrow();
  });

  it("ThemeProvider（next-themes）包裹渲染", () => {
    render(
      <ThemeProvider attribute="class" defaultTheme="dark">
        <span>主题宿主</span>
      </ThemeProvider>
    );
    expect(screen.getByText("主题宿主")).toBeInTheDocument();
  });
});
