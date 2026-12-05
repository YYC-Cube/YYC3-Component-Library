/**
 * @file WorkbenchComponents.test.tsx
 * @description 工作台高频组件渲染冒烟 — StatusBar/NotificationCenter/CommandPalette/StatsSection/Navigation/MobileNavigation
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-05
 * @updated 2026-12-05
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, render, smoke, status-bar, notification-center, command-palette
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";

vi.mock("react-router", () => ({
  useNavigate: () => vi.fn(),
  useLocation: () => ({ pathname: "/" }),
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}));

import { stubIntersectionObserver, stubResizeObserver, stubPointerCapture, stubMatchMedia } from "../../../../../ui/src/__tests__/helpers";

import { StatusBar } from "../../components/StatusBar";
import { NotificationCenter } from "../../components/NotificationCenter";
import { CommandPalette } from "../../components/CommandPalette";
import { StatsSection } from "../../components/StatsSection";
import { Navigation, MobileNavigation } from "../../components/Navigation";
import { LanguageProvider } from "../../components/LanguageContext";
import { ThemeProvider } from "../../components/ThemeContext";

const renderWithProviders = (ui: React.ReactNode) =>
  render(
    <LanguageProvider>
      <ThemeProvider>{ui}</ThemeProvider>
    </LanguageProvider>
  );

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
});

describe("StatusBar", () => {
  it("渲染不抛且产出状态区", () => {
    const { container } = renderWithProviders(<StatusBar />);
    expect(container.innerHTML.length).toBeGreaterThan(0);
  });
});

describe("NotificationCenter", () => {
  it("渲染不抛（空通知态可条件渲染为 null）", () => {
    expect(() => renderWithProviders(<NotificationCenter />)).not.toThrow();
  });
});

describe("CommandPalette", () => {
  it("默认收起渲染不抛（收起态可为 null）", () => {
    expect(() => renderWithProviders(<CommandPalette />)).not.toThrow();
  });
});

describe("StatsSection", () => {
  it("渲染统计区不抛", () => {
    const { container } = renderWithProviders(<StatsSection />);
    expect(container.firstChild).not.toBeNull();
  });
});

describe("Navigation / MobileNavigation", () => {
  it("桌面导航渲染不抛", () => {
    const { container } = renderWithProviders(<Navigation />);
    expect(container.firstChild).not.toBeNull();
  });

  it("移动导航渲染不抛", () => {
    const { container } = renderWithProviders(<MobileNavigation />);
    expect(container.firstChild).not.toBeNull();
  });
});
