/**
 * @file modules-batch-w3.test.tsx
 * @description W3 生长区第三波——modules/ 目录 21 件特性模块批量渲染（W2 模式复用：
 *   展示层批量 + subPage 主视图臂）+ monitoring/ 双件（MonitoringDashboard/AlertSystem）
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-05
 * @updated 2026-12-05
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, render, batch, modules, monitoring, w3
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render } from "@testing-library/react";
import React from "react";

import {
  stubIntersectionObserver,
  stubResizeObserver,
  stubPointerCapture,
  stubMatchMedia,
  stubElementFromPoint,
  silenceConsole,
} from "../../../../ui/src/__tests__/helpers";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn(), back: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  stubElementFromPoint();
  silenceConsole();
});

import { FeaturesModule } from "../FeaturesModule";
import { CreativeModule } from "../CreativeModule";
import { IdeasModule } from "../IdeasModule";
import { LearningModule } from "../LearningModule";
import { MarketsModule } from "../MarketsModule";
import { PricingModule } from "../PricingModule";
import { ReviewsModule } from "../ReviewsModule";
import { SalesModule } from "../SalesModule";
import { SupportModule } from "../SupportModule";
import { TrendsModule } from "../TrendsModule";
import { UIUXModule } from "../UIUXModule";
import { PaywallModule } from "../PaywallModule";
import { AssistantModule } from "../AssistantModule";
import { ABTestingModule } from "../ABTestingModule";
import { ASOModule } from "../ASOModule";
import { CrossAnalysisModule } from "../CrossAnalysisModule";
import { ExplorerModule } from "../ExplorerModule";
import { FinancingModule } from "../FinancingModule";
import { GrowthCapitalModule } from "../GrowthCapitalModule";
import { HumanAICollaborationModule } from "../HumanAICollaborationModule";
import { OwnerDashboardModule } from "../OwnerDashboardModule";

import MonitoringDashboard from "../../monitoring/dashboard/MonitoringDashboard";
import AlertSystem from "../../monitoring/alert-system";

const noop = () => {};
const base = {
  subPage: "",
  selectedApp: undefined,
  onSubPageChange: noop,
};
const ctx = {
  ...base,
  appContext: {},
  welcomeContext: {},
};

/** 批量渲染一组模块，返回根容器 */
function renderAll(components: React.ReactElement[]) {
  const { container } = render(React.createElement(React.Fragment, null, ...components));
  return container;
}

describe("W3 · modules/ 特性模块批量渲染（21 件）", () => {
  it("导航型八件：Features/Ideas/Markets/Pricing/Reviews/Trends/Paywall/ASO 主视图臂", () => {
    const container = renderAll([
      React.createElement(FeaturesModule, { key: "f", ...base }),
      React.createElement(IdeasModule, { key: "i", ...base }),
      React.createElement(MarketsModule, { key: "m", ...base }),
      React.createElement(PricingModule, { key: "p", ...base }),
      React.createElement(ReviewsModule, { key: "r", ...base }),
      React.createElement(TrendsModule, { key: "t", ...base }),
      React.createElement(PaywallModule, { key: "pw", ...base }),
      React.createElement(ASOModule, { key: "aso", ...base }),
    ]);
    expect(container.firstElementChild).not.toBeNull();
  });

  it("状态型八件：Creative/Sales/UIUX/ABTesting/Financing/GrowthCapital/OwnerDashboard/CrossAnalysis 主视图臂", () => {
    const container = renderAll([
      React.createElement(CreativeModule, { key: "c", ...ctx }),
      React.createElement(SalesModule, { key: "s", ...ctx }),
      React.createElement(UIUXModule, { key: "u", ...ctx }),
      React.createElement(ABTestingModule, { key: "ab", ...ctx }),
      React.createElement(FinancingModule, { key: "fi", ...ctx }),
      React.createElement(GrowthCapitalModule, { key: "gc", ...ctx }),
      React.createElement(OwnerDashboardModule, { key: "od", ...base }),
      React.createElement(CrossAnalysisModule, { key: "ca", ...base }),
    ]);
    expect(container.firstElementChild).not.toBeNull();
  });

  it("表单型五件：Learning/Support/Explorer/HumanAI/Assistant + subPage 分支臂抽样", () => {
    const container = renderAll([
      React.createElement(LearningModule, { key: "l", subPage: "", selectedModel: null, selectedPattern: null, onSubPageChange: noop }),
      React.createElement(SupportModule, { key: "sp", subPage: "", onSubPageChange: noop }),
      React.createElement(ExplorerModule, { key: "ex", ...base }),
      React.createElement(HumanAICollaborationModule, { key: "hai", subPage: "", onSubPageChange: noop }),
      React.createElement(AssistantModule, { key: "as" }),
      // subPage 分支臂抽样（detail/report/data 分支）
      React.createElement(TrendsModule, { key: "td", subPage: "detail", selectedApp: { name: "样例应用", category: "AI", rank: 8, growth: 30, downloads: "1.2M", rating: 4.5 }, onSubPageChange: noop }),
      React.createElement(SupportModule, { key: "spc", subPage: "chatbot", onSubPageChange: noop }),
      React.createElement(LearningModule, { key: "ld", subPage: "data", selectedModel: { name: "qwen" }, selectedPattern: null, onSubPageChange: noop }),
    ]);
    expect(container.firstElementChild).not.toBeNull();
  });
});

describe("W3 · monitoring/ 双件渲染", () => {
  it("MonitoringDashboard 主面板渲染", () => {
    const { container } = render(React.createElement(MonitoringDashboard));
    expect(container.firstElementChild).not.toBeNull();
  });

  it("AlertSystem 告警中心渲染", () => {
    const { container } = render(React.createElement(AlertSystem));
    expect(container.firstElementChild).not.toBeNull();
  });
});
