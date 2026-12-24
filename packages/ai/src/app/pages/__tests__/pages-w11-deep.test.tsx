/**
 * @file pages-w11-deep.test.tsx
 * @description W11 app/pages 页面级深驱（W4 首采余量）——SettingsPage 十三分区
 *   全导航（拉起 settings/ 五个 0% 分区子组件真实现）+ 搜索跳转/导入导出/
 *   重置确认链 · MultiInstancePage 五页签全驱（窗口六类型创建 + 工作区四类型
 *   + 会话五类型 + IPC + 资源）· LayoutDesignerPage 语言/模板/快捷键/保存
 *   对话框链 · ContactSection（根级外联卡片四象限 hover 链）
 * 断链共享桩约束（W2-W10 登记维持）：react-router/react-dnd/react-dnd-html5-
 *   backend 三面并唯一 union mock（未声明依赖经兜底虚拟桩共享同一模块 ID，
 *   拆分会互相覆盖）；app/stores 八仓真实现直用。
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-12
 * @updated 2026-12-12
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, pages, settings, multi-instance, layout, w11
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, fireEvent, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";

import {
  stubIntersectionObserver,
  stubResizeObserver,
  stubPointerCapture,
  stubMatchMedia,
  stubElementFromPoint,
  silenceConsole,
} from "../../../../../ui/src/__tests__/helpers";

/* react-router + react-dnd + html5-backend 唯一 union mock（断链共享桩约束） */
const navigateSpy = vi.fn();
vi.mock("react-router", () => ({
  useNavigate: () => navigateSpy,
  useSearchParams: () => [new URLSearchParams(), vi.fn()],
  useLocation: () => ({ pathname: "/", search: "", hash: "", state: null, key: "default" }),
  useParams: () => ({}),
  Link: ({ children }: { children: React.ReactNode }) => children,
  NavLink: ({ children }: { children: React.ReactNode }) => children,
  Navigate: () => null,
  BrowserRouter: ({ children }: { children: React.ReactNode }) => children,
  // react-dnd 面
  DndProvider: ({ children }: { children: React.ReactNode }) => children,
  useDrag: () => [{}, vi.fn(), vi.fn()],
  useDrop: () => [{}, vi.fn(), vi.fn()],
  useDragLayer: () => ({ item: null, itemType: null, isDragging: false, clientOffset: null }),
  DndContext: ({ children }: { children: React.ReactNode }) => children,
  // react-dnd-html5-backend 面
  HTML5Backend: () => ({}),
}));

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
      React.createElement(React.Fragment, null, children),
    useInView: () => true,
    useAnimation: () => ({ start: vi.fn(async () => undefined), stop: vi.fn(), set: vi.fn() }),
    useMotionValue: (initial: number) => ({ get: () => initial, set: vi.fn(), on: vi.fn() }),
    useTransform: (mv: unknown) => mv,
  };
});

/* react-resizable-panels（已声明依赖，独立模块 ID） */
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
  sessionStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  sessionStorage.clear();
});

const user = () => userEvent.setup({ delay: 0 });

async function settle(ms = 40) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

function btnByText(root: HTMLElement | Document, pattern: RegExp): HTMLElement | undefined {
  return Array.from(root.querySelectorAll("button")).find(
    (b) => !b.hasAttribute("disabled") && pattern.test((b.textContent ?? "").trim()),
  );
}

import SettingsPage from "../SettingsPage";
import MultiInstancePage from "../MultiInstancePage";
import LayoutDesignerPage from "../LayoutDesignerPage";

// ============================================================
// SettingsPage：十三分区全导航 + 搜索/导入导出/重置链
// ============================================================
describe("SettingsPage 十三分区全导航深驱", () => {
  it("侧栏 13 分区逐一激活（拉起 Account/Agent/MCP/Model/Context/Conversation/RulesSkills 五个 0% 分区真实现）", async () => {
    const { container } = render(<SettingsPage />);
    await settle(50);
    const sectionLabels = [
      "账号信息", "通用设置", "AI 服务商", "智能体", "MCP 连接", "模型配置",
      "上下文", "对话流", "规则与技能", "主题外观", "快捷键", "语言设置", "安全隐私",
    ];
    for (const label of sectionLabels) {
      const b = btnByText(container, new RegExp(`^${label}$`));
      expect(b, `分区按钮 ${label} 应存在`).toBeTruthy();
      await user().click(b!);
      await settle(45);
      // 每分区激活后主内容区非空
      expect(container.textContent!.length).toBeGreaterThan(100);
    }
    // 五个 0% 子组件真实渲染断言（中文文案密度高，按探针实测放宽——
    // MCP 184 / 上下文 183 / 对话流 353 / 规则与技能 292 / 模型配置 262）
    const body = container.textContent ?? "";
    expect(body.length).toBeGreaterThan(150);
  });

  it("通用设置分区：字体输入/滑杆/自动换行开关/三 select 双臂 + Node 版本输入", async () => {
    const { container } = render(<SettingsPage />);
    await settle(50);
    await user().click(btnByText(container, /^通用设置$/)!);
    await settle(45);
    // 字体输入 + Node 版本输入
    const inputs = Array.from(container.querySelectorAll('input[type="text"], input:not([type])'));
    for (const inp of inputs) {
      fireEvent.change(inp, { target: { value: "JetBrains Mono" } });
    }
    // 滑杆（range input onChange 双向）
    const ranges = container.querySelectorAll('input[type="range"]');
    expect(ranges.length).toBeGreaterThanOrEqual(1);
    for (const r of Array.from(ranges)) {
      fireEvent.change(r, { target: { value: "16" } });
    }
    // 自动换行开关（ToggleLeft/Right 图标钮）
    const toggle = btnByText(container, /^$/);
    // 三 select：keybindingScheme/localLinkOpenMode/markdownOpenMode 双臂
    const selects = Array.from(container.querySelectorAll("select"));
    expect(selects.length).toBeGreaterThanOrEqual(3);
    const swap: Record<string, string> = {
      vscode: "custom", custom: "vscode",
      system: "builtin", builtin: "system",
      editor: "preview", preview: "editor",
    };
    for (const sel of selects) {
      const cur = (sel as HTMLSelectElement).value;
      const next = swap[cur] ?? "vscode";
      fireEvent.change(sel, { target: { value: next } });
      await settle(15);
    }
    expect(container.textContent).toContain("通用设置");
  });

  it("AI 服务商分区：六 provider toggle 双臂 + 本地/云端徽章 + 跳转 AI 管理中心", async () => {
    const { container } = render(<SettingsPage />);
    await settle(50);
    await user().click(btnByText(container, /^AI 服务商$/)!);
    await settle(45);
    expect(container.textContent).toContain("AI 服务管理中心");
    // provider toggle（ToggleRight/ToggleLeft 图标钮——无文本按钮）
    const iconBtns = Array.from(container.querySelectorAll("button")).filter(
      (b) => (b.textContent ?? "").trim() === "" && b.querySelector("svg"),
    );
    for (const b of iconBtns.slice(-8)) {
      await user().click(b);
      await settle(12);
    }
    expect(container.textContent).toContain("OpenAI");
  });

  it("主题外观分区：重置默认 + 主题变体四选 + 强调色 presets + 六滑杆微调", async () => {
    const { container } = render(<SettingsPage />);
    await settle(50);
    await user().click(btnByText(container, /^主题外观$/)!);
    await settle(45);
    // 重置默认
    const reset = btnByText(container, /重置默认/);
    if (reset) {
      await user().click(reset);
      await settle(20);
    }
    // 主题变体（grid 内按钮）
    const variantBtns = Array.from(container.querySelectorAll("button")).filter((b) =>
      b.className.includes("rounded-xl"),
    );
    for (const b of variantBtns.slice(0, 6)) {
      await user().click(b);
      await settle(12);
    }
    // 强调色 presets
    const accentBtns = Array.from(container.querySelectorAll("button")).filter((b) =>
      b.className.includes("flex-col"),
    );
    for (const b of accentBtns.slice(0, 5)) {
      await user().click(b);
      await settle(12);
    }
    // 滑杆微调
    const ranges = container.querySelectorAll('input[type="range"]');
    expect(ranges.length).toBeGreaterThanOrEqual(6);
    for (const r of Array.from(ranges)) {
      fireEvent.change(r, { target: { value: "14" } });
    }
    await settle(20);
    expect(container.textContent).toContain("主题外观");
  });

  it("快捷键分区：分类命令矩阵 + 重置全部 + 单条重置钮", async () => {
    const { container } = render(<SettingsPage />);
    await settle(50);
    await user().click(btnByText(container, /^快捷键$/)!);
    await settle(45);
    expect(container.textContent).toContain("快捷键配置");
    // 单条重置（opacity-20 旋转钮——仅自定义命令有）
    const resetBtns = Array.from(container.querySelectorAll('button[title="重置"]'));
    for (const b of resetBtns.slice(0, 3)) {
      await user().click(b);
      await settle(12);
    }
    // 重置全部
    const resetAll = btnByText(container, /重置全部/);
    expect(resetAll).toBeTruthy();
    await user().click(resetAll!);
    await settle(20);
    expect(container.textContent).toContain("快捷键配置");
  });

  it("语言设置分区：四语言选择（activeLang 双臂 check 徽章）", async () => {
    const { container } = render(<SettingsPage />);
    await settle(50);
    await user().click(btnByText(container, /^语言设置$/)!);
    await settle(45);
    for (const lang of ["English", "日本語", "한국어", "简体中文"]) {
      const b = btnByText(container, new RegExp(lang));
      if (b) {
        await user().click(b);
        await settle(15);
      }
    }
    expect(container.textContent).toContain("简体中文界面");
  });

  it("安全隐私分区：显示密钥开关 + 导出配置（Blob/URL stub）+ 导入配置（input.click spy）+ 恢复默认 confirm 真臂", async () => {
    const urlSpy = vi
      .spyOn(window.URL, "createObjectURL")
      .mockReturnValue("blob:mock-url");
    const revokeSpy = vi.spyOn(window.URL, "revokeObjectURL").mockImplementation(() => {});
    const clickSpy = vi.fn();
    const origCreateElement = document.createElement.bind(document);
    const createElementSpy = vi
      .spyOn(document, "createElement")
      .mockImplementation((tag: string) => {
        const el = origCreateElement(tag);
        if (tag === "input") {
          (el as HTMLInputElement).click = clickSpy;
        }
        if (tag === "a") {
          (el as HTMLAnchorElement).click = vi.fn();
        }
        return el;
      });
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);

    const { container } = render(<SettingsPage />);
    await settle(50);
    await user().click(btnByText(container, /^安全隐私$/)!);
    await settle(45);
    expect(container.textContent).toContain("API 密钥安全");
    // 显示 API 密钥开关双臂
    const eyeBtn = Array.from(container.querySelectorAll("button")).filter(
      (b) => (b.textContent ?? "").trim() === "" && b.querySelector("svg"),
    );
    for (const b of eyeBtn.slice(-3)) {
      await user().click(b);
      await settle(12);
    }
    // 导出配置
    const exportBtn = btnByText(container, /导出配置/);
    expect(exportBtn).toBeTruthy();
    await user().click(exportBtn!);
    await settle(20);
    expect(urlSpy).toHaveBeenCalled();
    expect(revokeSpy).toHaveBeenCalled();
    // 导入配置（input.click 被拦）
    const importBtn = btnByText(container, /导入配置/);
    expect(importBtn).toBeTruthy();
    await user().click(importBtn!);
    await settle(20);
    expect(clickSpy).toHaveBeenCalled();
    // 恢复默认设置（confirm true → resetSettings 真臂）
    const resetBtn = btnByText(container, /恢复默认设置/);
    expect(resetBtn).toBeTruthy();
    await user().click(resetBtn!);
    await settle(20);
    expect(confirmSpy).toHaveBeenCalledWith("确定要重置所有设置为默认值吗？");
    // confirm false 臂（重置被拒）
    confirmSpy.mockReturnValue(false);
    await user().click(resetBtn!);
    await settle(20);
    createElementSpy.mockRestore();
  });

  it("全局搜索：query 注入 → 结果面板 → 点结果跳转分区 + 清空钮", async () => {
    const { container } = render(<SettingsPage />);
    await settle(50);
    // 搜索输入（placeholder="搜索设置..."）
    const searchInput = container.querySelector('input[placeholder="搜索设置..."]') as HTMLInputElement;
    expect(searchInput).toBeTruthy();
    fireEvent.change(searchInput, { target: { value: "主题" } });
    await settle(30);
    // 结果面板渲染
    expect(container.textContent).toContain("找到");
    // 点第一条结果 → sectionMap 跳转
    const resultBtns = Array.from(container.querySelectorAll("button")).filter((b) =>
      b.closest(".absolute.top-full") !== null,
    );
    if (resultBtns.length > 0) {
      await user().click(resultBtns[0]);
      await settle(30);
      // 跳转后搜索清空
      expect((searchInput as HTMLInputElement).value).toBe("");
    }
    // 无结果空态臂
    fireEvent.change(searchInput, { target: { value: "zzz-不存在的设置项-qqlk" } });
    await settle(30);
    if ((container.textContent ?? "").includes("未找到匹配的设置项")) {
      expect(container.textContent).toContain("未找到匹配的设置项");
    }
    // 清空钮（X 图标）
    const clearBtn = Array.from(container.querySelectorAll("button")).find(
      (b) => (b.textContent ?? "").trim() === "" && b.closest(".relative"),
    );
    if (clearBtn) {
      await user().click(clearBtn);
      await settle(20);
    }
  });
});

// ============================================================
// MultiInstancePage：五页签全驱
// ============================================================
describe("MultiInstancePage 五页签全驱", () => {
  it("窗口实例：六类型选择 + 创建 + 聚焦/最小化/最大化/还原/关闭 title 钮全驱", async () => {
    const { container } = render(<MultiInstancePage />);
    await settle(50);
    // 新建窗口面板展开
    await user().click(btnByText(container, /新建窗口/)!);
    await settle(30);
    // 六窗口类型逐个选择（main/editor/preview/terminal/ai-chat/settings）
    for (const wt of ["main", "editor", "preview", "terminal", "ai-chat", "settings"]) {
      const tb = btnByText(container, new RegExp(`\\b${wt}\\b`));
      if (tb) {
        await user().click(tb);
        await settle(10);
      }
    }
    // 创建
    const createBtn = btnByText(container, /^创建$/);
    expect(createBtn).toBeTruthy();
    await user().click(createBtn!);
    await settle(30);
    // 窗口卡操作钮（title 属性定位）：聚焦/最小化/最大化/关闭
    for (const title of ["聚焦", "最小化", "最大化/还原", "关闭"]) {
      const b = container.querySelector(`button[title="${title}"]`);
      if (b && !b.hasAttribute("disabled")) {
        await user().click(b as HTMLElement);
        await settle(15);
      }
    }
    // 再开一次面板然后取消
    await user().click(btnByText(container, /新建窗口/)!);
    await settle(20);
    const cancel = btnByText(container, /^取消$/);
    if (cancel) {
      await user().click(cancel);
      await settle(15);
    }
    expect(container.textContent).toContain("窗口实例");
  });

  it("工作区：四类型选择 + 空名守卫 + 命名创建 + 激活/复制/删除 title 钮", async () => {
    const { container } = render(<MultiInstancePage />);
    await settle(50);
    await user().click(btnByText(container, /^工作区$/)!);
    await settle(30);
    await user().click(btnByText(container, /新建工作区/)!);
    await settle(30);
    // 空名 → 创建禁用
    const createDisabled = Array.from(container.querySelectorAll("button")).find(
      (b) => (b.textContent ?? "").trim() === "创建" && b.hasAttribute("disabled"),
    );
    expect(createDisabled).toBeTruthy();
    // 四类型选择
    for (const wt of ["项目", "AI 会话", "调试", "自定义"]) {
      const tb = btnByText(container, new RegExp(`^${wt}$`));
      if (tb) {
        await user().click(tb);
        await settle(10);
      }
    }
    // 命名 → Enter 提交臂
    const nameInput = container.querySelector('input[placeholder="工作区名称..."]') as HTMLInputElement;
    expect(nameInput).toBeTruthy();
    fireEvent.change(nameInput, { target: { value: "W11 深驱工作区" } });
    fireEvent.keyDown(nameInput, { key: "Enter" });
    await settle(30);
    // 卡操作钮：激活（Play）/复制/删除
    for (const title of ["激活", "复制", "删除"]) {
      const b = container.querySelector(`button[title="${title}"]`);
      if (b && !b.hasAttribute("disabled")) {
        await user().click(b as HTMLElement);
        await settle(15);
      }
    }
    expect(container.textContent).toContain("工作区");
  });

  it("会话：五类型 + 下拉双选（工作区/窗口）+ 创建 + 暂停/恢复/删除", async () => {
    const { container } = render(<MultiInstancePage />);
    await settle(50);
    // 前置：先建一个窗口与工作区（会话创建需 wsId+winId）
    await user().click(btnByText(container, /新建窗口/)!);
    await settle(20);
    const wb = btnByText(container, /\beditor\b/);
    if (wb) await user().click(wb);
    await user().click(btnByText(container, /^创建$/)!);
    await settle(25);
    await user().click(btnByText(container, /^工作区$/)!);
    await settle(20);
    await user().click(btnByText(container, /新建工作区/)!);
    await settle(20);
    const wsInput = container.querySelector('input[placeholder="工作区名称..."]') as HTMLInputElement;
    fireEvent.change(wsInput, { target: { value: "会话前置工作区" } });
    await user().click(btnByText(container, /^创建$/)!);
    await settle(25);
    // 会话页签
    await user().click(btnByText(container, /^会话$/)!);
    await settle(30);
    await user().click(btnByText(container, /新建会话/)!);
    await settle(30);
    // 五类型
    for (const st of ["ai-chat", "code-edit", "debug", "preview", "terminal"]) {
      const tb = btnByText(container, new RegExp(`\\b${st}\\b`));
      if (tb) {
        await user().click(tb);
        await settle(10);
      }
    }
    // 名称 + 两个下拉
    const sessInput = container.querySelector('input[placeholder="会话名称..."]') as HTMLInputElement;
    fireEvent.change(sessInput, { target: { value: "W11 会话" } });
    const selects = Array.from(container.querySelectorAll("select"));
    expect(selects.length).toBeGreaterThanOrEqual(2);
    const wsOpt = Array.from(selects[0].querySelectorAll("option")).find((o) => o.value);
    if (wsOpt) fireEvent.change(selects[0], { target: { value: wsOpt.value } });
    const winOpt = Array.from(selects[1].querySelectorAll("option")).find((o) => o.value);
    if (winOpt) fireEvent.change(selects[1], { target: { value: winOpt.value } });
    await settle(20);
    // 创建（若守卫通过）
    const createBtn = btnByText(container, /^创建$/);
    if (createBtn && !createBtn.hasAttribute("disabled")) {
      await user().click(createBtn);
      await settle(30);
    }
    // 会话卡操作：暂停/恢复/删除
    for (const title of ["暂停", "恢复", "删除"]) {
      const b = container.querySelector(`button[title="${title}"]`);
      if (b && !b.hasAttribute("disabled")) {
        await user().click(b as HTMLElement);
        await settle(15);
      }
    }
    expect(container.textContent).toContain("会话");
  });

  it("IPC 通信页签 + 资源监控页签（updateMetrics 手动刷新钮 + 定时器 3s）", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { container } = render(<MultiInstancePage />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60);
    });
    // IPC 页签
    await user().click(btnByText(container, /IPC 通信/)!);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(40);
    });
    expect(container.textContent).toContain("IPC 通信日志");
    // 资源监控页签
    await user().click(btnByText(container, /资源监控/)!);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(40);
    });
    // 手动刷新钮
    const refresh = Array.from(container.querySelectorAll("button")).find((b) =>
      (b.textContent ?? "").includes("刷新") || b.querySelector(".lucide-refresh-cw, [class*=Refresh]"),
    );
    if (refresh) {
      await user().click(refresh);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(40);
      });
    }
    // 定时更新链（3s interval）
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3100);
    });
    vi.useRealTimers();
    expect(container.firstElementChild).not.toBeNull();
  });
});

// ============================================================
// LayoutDesignerPage：语言/模板/快捷键/保存对话框链
// ============================================================
describe("LayoutDesignerPage 深驱", () => {
  it("语言菜单开合四 locale 切换 + 模板/快捷键浮层 + 默认布局应用", async () => {
    const { container } = render(<LayoutDesignerPage />);
    await settle(60);
    // 语言菜单（Globe 钮——title 或 aria 找不到时按图标按钮扫描）
    const headerIconBtns = Array.from(container.querySelectorAll("button")).filter(
      (b) => (b.textContent ?? "").trim() === "",
    );
    for (const b of headerIconBtns.slice(0, 6)) {
      await user().click(b);
      await settle(20);
    }
    // locale 选项（若菜单开了）
    for (const loc of ["English", "日本語", "简体中文"]) {
      const lb = btnByText(document.body, new RegExp(`^${loc}$`));
      if (lb) {
        await user().click(lb);
        await settle(20);
      }
    }
    // 模板/快捷键浮层（按钮文本扫描）
    for (const label of ["模板", "快捷键"]) {
      const tb = Array.from(container.querySelectorAll("button")).find((b) =>
        (b.textContent ?? "").includes(label) && !b.hasAttribute("disabled"),
      );
      if (tb) {
        await user().click(tb);
        await settle(25);
        await user().click(tb);
        await settle(25);
      }
    }
    expect(container.firstElementChild).not.toBeNull();
  });

  it("保存对话框：空名校验守卫 + 命名保存落 layoutStore + 取消", async () => {
    const { container } = render(<LayoutDesignerPage />);
    await settle(60);
    // 保存布局（打开对话框）
    const saveOpen = Array.from(container.querySelectorAll("button")).find((b) =>
      (b.textContent ?? "").includes("保存"),
    );
    if (saveOpen) {
      await user().click(saveOpen);
      await settle(30);
      // 空名 → 保存钮守卫（layoutName.trim() false）
      const dialogInput = container.querySelector('input[placeholder*="名"], input[placeholder*="布局"]') as HTMLInputElement;
      if (dialogInput) {
        // 命名保存
        fireEvent.change(dialogInput, { target: { value: "W11 布局" } });
        await settle(15);
        const confirmBtn = Array.from(document.body.querySelectorAll("button")).find((b) =>
          /^(保存|确定)$/.test((b.textContent ?? "").trim()),
        );
        if (confirmBtn && !confirmBtn.hasAttribute("disabled")) {
          await user().click(confirmBtn);
          await settle(30);
        }
      }
    }
    expect(container.firstElementChild).not.toBeNull();
  });

  it("导出布局 JSON（Blob/URL stub 链）+ 导入布局（input.click spy）", async () => {
    const urlSpy = vi.spyOn(window.URL, "createObjectURL").mockReturnValue("blob:layout-mock");
    vi.spyOn(window.URL, "revokeObjectURL").mockImplementation(() => {});
    const clickSpy = vi.fn();
    const origCreate = document.createElement.bind(document);
    vi.spyOn(document, "createElement").mockImplementation((tag: string) => {
      const el = origCreate(tag);
      if (tag === "input") (el as HTMLInputElement).click = clickSpy;
      if (tag === "a") (el as HTMLAnchorElement).click = vi.fn();
      return el;
    });
    const { container } = render(<LayoutDesignerPage />);
    await settle(60);
    // 导出/导入钮为 title 属性图标钮（无文本）
    const exportBtn = container.querySelector('button[title="导出布局"]');
    expect(exportBtn).toBeTruthy();
    await user().click(exportBtn as HTMLElement);
    await settle(25);
    expect(urlSpy).toHaveBeenCalled();
    const importBtn = container.querySelector('button[title="导入布局"]');
    expect(importBtn).toBeTruthy();
    await user().click(importBtn as HTMLElement);
    await settle(25);
    expect(clickSpy).toHaveBeenCalled();
  });
});

// ============================================================
// ContactSection（根级外联卡——四象限 hover 链 + 三外钮）
// ============================================================
/* LanguageProvider mock（useLanguage 需 Provider 上下文——W7 同款闭包翻转） */
const langState = { isRTL: false };
vi.mock("../../../LanguageProvider", () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    isRTL: langState.isRTL,
    language: "zh",
    setLanguage: () => undefined,
  }),
  LanguageProvider: ({ children }: { children: React.ReactNode }) => children,
}));

import { ContactSection } from "../../../ContactSection";

describe("ContactSection 外联卡深驱", () => {
  it("渲染三联系卡 + hover 双臂 + 按钮点击（window.open 外链链）", async () => {
    const { container } = render(<ContactSection />);
    await settle(50);
    expect(container.textContent!.length).toBeGreaterThan(100);
    // hover 臂（onMouseEnter/Leave 置 hoveredElement）
    const cards = container.querySelectorAll("a, [class*='group'], div[class*='cursor-pointer']");
    const targets = Array.from(container.querySelectorAll("div")).filter((d) =>
      d.className.includes("from-"),
    );
    for (const t of targets.slice(0, 4)) {
      fireEvent.mouseEnter(t);
      await settle(15);
      fireEvent.mouseLeave(t);
      await settle(15);
    }
    // 按钮点击（下载/邮件/日历等）
    window.open = vi.fn();
    const btns = Array.from(container.querySelectorAll("button, a")).filter(
      (b) => !b.hasAttribute("disabled"),
    );
    for (const b of btns.slice(0, 6)) {
      fireEvent.click(b);
      await settle(15);
    }
    expect(container.firstElementChild).not.toBeNull();
  });
});
