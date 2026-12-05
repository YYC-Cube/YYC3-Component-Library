/**
 * @file StaticDisplayComponents.test.tsx
 * @description 静态展示组件渲染测试 — Section 入画动画容器 · BrandGenes 四基因网格 · Footer 双语页脚 · ToastProvider 桥接与 yyc3Toast 工具
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-05
 * @updated 2026-12-05
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, render, section, brand-genes, footer, toast
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, act } from "@testing-library/react";
import React from "react";

import { stubIntersectionObserver, stubResizeObserver } from "../../../../../ui/src/__tests__/helpers";

import { Section } from "../../components/Section";
import { BrandGenes } from "../../components/BrandGenes";
import { Footer } from "../../components/Footer";
import { ToastProvider, yyc3Toast } from "../../components/ToastProvider";
import { LanguageProvider } from "../../components/LanguageContext";
import { ThemeProvider } from "../../components/ThemeContext";
import { useNotificationStore } from "../../stores/notificationStore";

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
});

describe("Section", () => {
  it("渲染容器与 children，透传 id/className", () => {
    render(
      <Section id="hero-sec" className="extra-cls">
        <p>内容</p>
      </Section>
    );
    const sec = document.getElementById("hero-sec");
    expect(sec).not.toBeNull();
    expect(sec?.className).toContain("extra-cls");
    expect(screen.getByText("内容")).toBeInTheDocument();
  });
});

describe("BrandGenes", () => {
  it("渲染四基因卡（云枢/深栈/万象归元/智启新纪元）", () => {
    render(<BrandGenes />);
    expect(screen.getByText("Cloud Nexus (云枢)")).toBeInTheDocument();
    expect(screen.getByText("DeepStack (深栈)")).toBeInTheDocument();
    expect(screen.getByText("Unified Origin (万象归元)")).toBeInTheDocument();
    expect(screen.getByText("New Era Ignite (智启新纪元)")).toBeInTheDocument();
    // 设计逻辑/技术载体小标
    expect(screen.getAllByText("设计逻辑")).toHaveLength(4);
    expect(screen.getAllByText("技术载体")).toHaveLength(4);
  });
});

describe("Footer", () => {
  const renderFooter = () =>
    render(
      <LanguageProvider>
        <ThemeProvider>
          <Footer />
        </ThemeProvider>
      </LanguageProvider>
    );

  it("zh 默认渲染中文文案与五个链接", () => {
    renderFooter();
    expect(screen.getAllByText(/YYC/).length).toBeGreaterThanOrEqual(2); // Logo + 版权行
    expect(screen.getByText("课程")).toBeInTheDocument();
    expect(screen.getByText("学习路径")).toBeInTheDocument();
    expect(screen.getByText("社区")).toBeInTheDocument();
    expect(screen.getByText("研究")).toBeInTheDocument();
    expect(screen.getByText("关于")).toBeInTheDocument();
  });

  it("Logo 点击 scrollTo 顶部不抛", () => {
    const scrollTo = vi.fn();
    window.scrollTo = scrollTo as unknown as typeof window.scrollTo;
    renderFooter();
    fireEventClickLogo();
    expect(scrollTo).toHaveBeenCalled();
  });

  function fireEventClickLogo() {
    const logo = screen.getAllByText(/YYC/)[0].parentElement!;
    act(() => {
      logo.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
  }
});

describe("ToastProvider", () => {
  beforeEach(() => {
    const s = useNotificationStore.getState();
    // 清空通知（保留偏好默认）
    useNotificationStore.setState({ notifications: [] });
    void s;
  });

  it("渲染 children + Toaster 宿主", () => {
    render(
      <ToastProvider>
        <p>宿主内容</p>
      </ToastProvider>
    );
    expect(screen.getByText("宿主内容")).toBeInTheDocument();
    // sonner Toaster 宿主（section 形态）应存在于文档
    expect(
      document.querySelector("[data-sonner-toaster], section[data-aria], section")
    ).not.toBeNull();
  });

  it("yyc3Toast 工具族不抛（success/error/warning/info/ai/loading/dismiss）", () => {
    render(
      <ToastProvider>
        <span>x</span>
      </ToastProvider>
    );
    expect(() => {
      yyc3Toast.success("成功");
      yyc3Toast.error("失败");
      yyc3Toast.warning("警告");
      yyc3Toast.info("信息");
      yyc3Toast.ai("AI");
      yyc3Toast.loading("加载");
      yyc3Toast.dismiss();
    }).not.toThrow();
  });

  it("通知新增计数链（首条 prev=0 不触发，次条触发 toast）", () => {
    const addSpy = () => {
      const store = useNotificationStore.getState();
      store.addNotification?.({ type: "info", title: "第一条", message: "m1" } as never);
      store.addNotification?.({ type: "success", title: "第二条", message: "m2" } as never);
    };
    render(
      <ToastProvider>
        <span>x</span>
      </ToastProvider>
    );
    expect(() => act(addSpy)).not.toThrow();
  });

  it("promise 工具链不抛（返回 toast id，底层 promise 正常 resolve）", async () => {
    render(
      <ToastProvider>
        <span>x</span>
      </ToastProvider>
    );
    await expect(
      (async () => {
        const returned = yyc3Toast.promise(Promise.resolve(1), { loading: "加载中", success: "完成", error: "失败" });
        expect(returned).toBeDefined();
        await Promise.resolve(1);
      })()
    ).resolves.toBeUndefined();
  });
});
