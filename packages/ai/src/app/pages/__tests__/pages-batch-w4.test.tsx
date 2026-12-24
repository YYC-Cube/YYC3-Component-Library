/**
 * @file pages-batch-w4.test.tsx
 * @description W4 生长区第四波——app/pages 六页面级组件批量渲染（W2 模式复用：
 *   react-router/framer-motion/react-dnd/react-resizable-panels 四面 mock +
 *   app/stores 六仓真实现直用（页面层原生引 app/stores，无需 src/stores 桥接））
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-05
 * @updated 2026-12-05
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, render, batch, pages, app, w4
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, fireEvent, act } from "@testing-library/react";
import React from "react";

import {
  stubIntersectionObserver,
  stubResizeObserver,
  stubPointerCapture,
  stubMatchMedia,
  stubElementFromPoint,
  silenceConsole,
} from "../../../../../ui/src/__tests__/helpers";

/* react-router v7 面（页面层 useNavigate/useSearchParams/Link）。
 * 注意：react-router/react-dnd/react-dnd-html5-backend 三者均未在 ai 包声明依赖，
 * 经 vitest 兜底虚拟桩共享同一模块 ID——三面必须合并进唯一一个 mock 工厂，
 * 拆分会互相覆盖（最后注册者独占全部断链导入）。 */
const navigateSpy = vi.fn();
vi.mock("react-router", () => ({
  // react-router 面
  useNavigate: () => navigateSpy,
  useSearchParams: () => [new URLSearchParams(), vi.fn()],
  useLocation: () => ({ pathname: "/", search: "", hash: "", state: null, key: "default" }),
  useParams: () => ({}),
  Link: ({ children }: { children: React.ReactNode }) => children,
  NavLink: ({ children }: { children: React.ReactNode }) => children,
  Navigate: () => null,
  BrowserRouter: ({ children }: { children: React.ReactNode }) => children,
  // react-dnd 面（WorkbenchPage DndProvider 透壳）
  DndProvider: ({ children }: { children: React.ReactNode }) => children,
  useDrag: () => [{}, vi.fn(), vi.fn()],
  useDrop: () => [{}, vi.fn(), vi.fn()],
  useDragLayer: () => ({ item: null, itemType: null, isDragging: false, clientOffset: null }),
  DndContext: ({ children }: { children: React.ReactNode }) => children,
  // react-dnd-html5-backend 面
  HTML5Backend: () => ({}),
}));

/* framer-motion 面：motion.* 透壳 + AnimatePresence 直通 */
vi.mock("framer-motion", async () => {
  const ReactMod = await import("react");
  const motionProxy = new Proxy(
    {},
    {
      get: (_t, tag: string) =>
        function MockMotion(props: Record<string, unknown>) {
          const { children, ...rest } = props;
          return ReactMod.createElement(tag, rest, children as React.ReactNode);
        },
    },
  );
  return {
    motion: motionProxy,
    AnimatePresence: ({ children }: { children?: React.ReactNode }) =>
      ReactMod.createElement(React.Fragment, null, children),
    useInView: () => true,
    useAnimation: () => ({ start: vi.fn(async () => undefined), stop: vi.fn(), set: vi.fn() }),
    useMotionValue: (initial: number) => ({ get: () => initial, set: vi.fn(), on: vi.fn() }),
    useTransform: (mv: unknown) => mv,
  };
});

/* react-dnd / html5-backend 已并入上方 react-router union mock（断链共享桩约束） */

/* react-resizable-panels 面：三组件透壳（已声明依赖，独立模块 ID） */
vi.mock("react-resizable-panels", () => ({
  PanelGroup: ({ children }: { children: React.ReactNode }) =>
    React.createElement("div", { "data-testid": "panel-group" }, children),
  Panel: ({ children }: { children: React.ReactNode }) =>
    React.createElement("div", { "data-testid": "panel" }, children),
  PanelResizeHandle: () => React.createElement("div", { "data-testid": "panel-handle" }),
}));

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  stubElementFromPoint();
  silenceConsole();
  localStorage.clear();
});

import HomePage from "../HomePage";
import WorkbenchPage from "../WorkbenchPage";
import SettingsPage from "../SettingsPage";
import AISettingsPage from "../AISettingsPage";
import LayoutDesignerPage from "../LayoutDesignerPage";
import MultiInstancePage from "../MultiInstancePage";

/** 批量渲染一组页面，返回根容器（直接返回 container 元素） */
function renderAll(components: React.ReactElement[]): HTMLElement {
  const { container } = render(React.createElement(React.Fragment, null, ...components));
  return container;
}

describe("W4 · app/pages 页面级组件批量渲染（6 件）", () => {
  it("HomePage：品牌区 + 聊天 + 最近项目 + 顶部导航（导航钮 → navigate 链）", () => {
    const container = renderAll([React.createElement(HomePage, { key: "home" })]);
    expect(container.firstElementChild).not.toBeNull();
    // 顶部导航按钮（User/Settings 图标钮）→ useNavigate
    const btns = Array.from(container.querySelectorAll("button"));
    for (const b of btns.slice(0, 4)) {
      if (!b.hasAttribute("disabled")) fireEvent.click(b);
    }
    expect(container.firstElementChild).not.toBeNull();
  });

  it("WorkbenchPage：面板组 + 返回链（react-dnd/react-resizable-panels 透壳）", () => {
    const container = renderAll([
      React.createElement(WorkbenchPage, { key: "wb" }),
    ]);
    expect(container.firstElementChild).not.toBeNull();
    const btns = Array.from(container.querySelectorAll("button"));
    for (const b of btns.slice(0, 4)) {
      if (!b.hasAttribute("disabled")) fireEvent.click(b);
    }
    expect(container.firstElementChild).not.toBeNull();
  });

  it("SettingsPage：六分区 + 搜索/导出配置链", async () => {
    const container = renderAll([React.createElement(SettingsPage, { key: "settings" })]);
    await act(async () => {
      await Promise.resolve();
    });
    expect(container.firstElementChild).not.toBeNull();
    const input = container.querySelector("input");
    if (input) fireEvent.change(input, { target: { value: "批四搜索" } });
    const btns = Array.from(container.querySelectorAll("button")).filter((b) => !b.hasAttribute("disabled"));
    for (const b of btns.slice(0, 6)) fireEvent.click(b);
    await act(async () => {
      await Promise.resolve();
    });
    expect(container.firstElementChild).not.toBeNull();
  });

  it("AISettingsPage：服务配置表单深驱（input/select/开关）", async () => {
    const container = renderAll([React.createElement(AISettingsPage, { key: "aisettings" })]);
    await act(async () => {
      await Promise.resolve();
    });
    expect(container.firstElementChild).not.toBeNull();
    act(() => {
      container.querySelectorAll("input").forEach((i) => {
        if (!i.hasAttribute("disabled")) fireEvent.change(i, { target: { value: "批四配置值" } });
      });
      container.querySelectorAll("select").forEach((sel) => {
        const opts = sel.querySelectorAll("option");
        if (opts.length > 1) fireEvent.change(sel, { target: { value: opts[1].value } });
      });
      container.querySelectorAll('button[role="switch"]').forEach((s) => fireEvent.click(s));
    });
    const btns = Array.from(container.querySelectorAll("button")).filter((b) => !b.hasAttribute("disabled"));
    for (const b of btns.slice(0, 6)) fireEvent.click(b);
    await act(async () => {
      await Promise.resolve();
    });
    expect(container.firstElementChild).not.toBeNull();
  });

  it("LayoutDesignerPage：布局面板 + 导出布局 JSON 链", async () => {
    const container = renderAll([React.createElement(LayoutDesignerPage, { key: "layout" })]);
    await act(async () => {
      await Promise.resolve();
    });
    expect(container.firstElementChild).not.toBeNull();
    const btns = Array.from(container.querySelectorAll("button")).filter((b) => !b.hasAttribute("disabled"));
    for (const b of btns.slice(0, 8)) fireEvent.click(b);
    await act(async () => {
      await Promise.resolve();
    });
    expect(container.firstElementChild).not.toBeNull();
  });

  it("MultiInstancePage：实例卡 + 新建/切换链", async () => {
    const container = renderAll([React.createElement(MultiInstancePage, { key: "multi" })]);
    await act(async () => {
      await Promise.resolve();
    });
    expect(container.firstElementChild).not.toBeNull();
    const btns = Array.from(container.querySelectorAll("button")).filter((b) => !b.hasAttribute("disabled"));
    for (const b of btns.slice(0, 8)) fireEvent.click(b);
    await act(async () => {
      await Promise.resolve();
    });
    expect(container.firstElementChild).not.toBeNull();
  });
});
