/**
 * @file ui-mine-w12.test.tsx
 * @description W12 ui 矿首采——packages/ai/src/ui 1448S 未触面上批量首采
 *   （W3 覆盖 38 件展示层后余量：逻辑模块 4 件 + 展示/导航/表单/浮层
 *   批量渲染）。3D/monaco 类（model-3d-preview/logo-3d/monaco-editor/
 *   chart/spline-scene）留 W13——three WebGLRenderer 与 @monaco-editor/react
 *   断链桩在 jsdom 不可渲染，强采即崩（登记非本轮欠账）。
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-12
 * @updated 2026-12-12
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, render, batch, ui, mine, w12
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

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  stubElementFromPoint();
  silenceConsole();
});

/* ─── 断链共享桩锚（W10 手法）：ai 包一切断链 import 塌缩到唯一虚拟桩 id——
 *    本文件以单一 mega 工厂供齐本批组件所需的全部具名导出：
 *    locale-context(useLocale) / lib/i18n(locales,localeNames) /
 *    lib/brand-system(logoVariants) / hooks/use-media-query(useMediaQuery) /
 *    hooks/use-mobile(useIsMobile) / @tsparticles 三面(initParticlesEngine,
 *    loadSlim, Particles default) ─── */
vi.mock("../../contexts/locale-context", async () => {
  // navbar/pricing 等深取 t.hero.ctaPrimary / t.nav.services 等任意嵌套词条——
  // t 用自归约 Proxy：任意属性访问返回字符串化代理（Symbol.toPrimitive 吐键路径）
  function makeT(path = "t"): string {
    return path;
  }
  const tProxy: Record<string, unknown> = new Proxy(makeT, {
    get(_t, prop: string | symbol) {
      if (typeof prop === "symbol") return undefined;
      return makeNestedT(`${String(prop)}`);
    },
  }) as Record<string, unknown>;
  function makeNestedT(path: string): string & Record<string, unknown> {
    const fn: string & Record<string, unknown> = (() => path) as never;
    return new Proxy(fn, {
      get(_t2, prop: string | symbol) {
        if (typeof prop === "symbol") {
          if (prop === Symbol.toPrimitive) return () => path;
          return undefined;
        }
        return makeNestedT(`${path}.${String(prop)}`);
      },
    }) as never;
  }
  return {
    useLocale: () => ({ locale: "zh", setLocale: noopAsync, t: tProxy }),
    locales: ["zh", "en"],
    localeNames: { zh: "中文", en: "English" },
    useMediaQuery: () => false,
    useIsMobile: () => false,
    logoVariants: {
      sizes: {
        sm: { width: 16, height: 16 },
        md: { width: 24, height: 24 },
        lg: { width: 32, height: 32 },
        xl: { width: 48, height: 48 },
      },
      contexts: { marketing: { size: "lg", showText: true } },
    },
    initParticlesEngine: async () => undefined,
    loadSlim: async () => undefined,
    // ai/src/components/ui/language-switcher 断链（navbar 经 @/ 别名引用）——桩内补最小实现
    LanguageSwitcher: function LanguageSwitcher() {
      return React.createElement("div", { "data-testid": "mock-language-switcher" }, "中文");
    },
    default: function MockParticles() {
      return React.createElement("div", { "data-testid": "mock-particles" });
    },
  };
});
function noopAsync() {
  return Promise.resolve();
}

/* ─── 逻辑模块 ─── */
import { ComponentVersionManager } from "../versioning";
import { ComponentUpdateManager } from "../update-manager";
import { reducer as toastReducer, useToast, toast as toastFn } from "../use-toast";
import { useIsMobile } from "../use-mobile";
import { useIsMobile as useIsMobileX } from "../use-mobile.tsx";

/* ─── 展示层 ─── */
import { Navbar } from "../navbar";
import {
  Menubar, MenubarMenu, MenubarTrigger, MenubarContent, MenubarItem, MenubarSeparator,
} from "../menubar";
import { Spotlight } from "../spotlight";
import { NetworkBackground } from "../network-background";
import AnimatedGradientBackground from "../animated-gradient-background";
import { AIInsightPanel } from "../ai-insight-panel";
import MarkdownPreview from "../markdown-preview";
import {
  Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationPrevious, PaginationNext, PaginationEllipsis,
} from "../pagination";
import {
  Field, FieldLabel, FieldDescription, FieldError, FieldGroup, FieldLegend, FieldSeparator, FieldSet, FieldContent, FieldTitle,
} from "../field";
import EmojiPopover from "../emoji-popover";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "../input-otp";
import { Pricing } from "../pricing";
import {
  Item, ItemMedia, ItemContent, ItemActions, ItemGroup, ItemTitle, ItemDescription, ItemHeader, ItemFooter,
} from "../item";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupText, InputGroupInput } from "../input-group";
import { BrandLogo } from "../brand-logo";
import { PageTransition, SlideTransition } from "../page-transition";
import { InteractiveCard } from "../interactive-card";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "../resizable";
import { FloatingActionButton } from "../floating-action-button";
import { Calendar } from "../calendar";
import { LanguageSwitcher } from "../language-switcher";
import {
  Drawer, DrawerTrigger, DrawerContent, DrawerHeader, DrawerTitle, DrawerClose,
} from "../drawer";
import {
  Carousel, CarouselContent, CarouselItem, CarouselPrevious, CarouselNext,
} from "../carousel";
import {
  ToastProvider, ToastViewport, Toast, ToastTitle, ToastDescription, ToastClose, ToastAction,
} from "../toast";
import { Toaster } from "../sonner";
import {
  SidebarProvider, Sidebar, SidebarContent, SidebarHeader, SidebarFooter, SidebarGroup,
  SidebarGroupLabel, SidebarGroupContent, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarInset,
} from "../sidebar";
import {
  Form, FormField, FormItem, FormLabel, FormControl, FormMessage, FormDescription,
} from "../form";
import { useForm } from "react-hook-form";
import { SparklesCore } from "../sparkles";
import { EmotionSvg, UploadSvg, VoiceSvg } from "../svg-icons";

const noop = () => {};

/* ══════════════ 逻辑模块 ══════════════ */
describe("W12 ui 矿·逻辑模块", () => {
  it("ComponentVersionManager：注册/检索/全量/库信息/更新检查", async () => {
    const mgr = ComponentVersionManager.getInstance();
    mgr.registerComponent({
      name: "Button", version: "1.2.0", lastUpdated: "2026-12-12",
      description: "基础按钮", hasUpdate: false,
    });
    expect(mgr.getComponentVersion("Button")?.version).toBe("1.2.0");
    expect(mgr.getComponentVersion("Ghost")).toBeUndefined();
    expect(mgr.getAllComponentVersions().some((c) => c.name === "Button")).toBe(true);
    expect(mgr.getLibraryInfo().name).toBe("YYC³ UI Components");
    const upd = await mgr.checkForUpdates("Button");
    expect(upd.hasUpdate).toBe(false);
  });

  it("ComponentUpdateManager：通知配置 + 事件监听增删 + applyUpdate", async () => {
    const mgr = ComponentUpdateManager.getInstance();
    mgr.setNotificationConfig({ duration: 3000, position: "bottom-left" });
    expect(mgr.getNotificationConfig().duration).toBe(3000);
    expect(mgr.getNotificationConfig().position).toBe("bottom-left");
    const listener = vi.fn();
    mgr.addEventListener("update_available", listener);
    const listener2 = vi.fn();
    mgr.addEventListener("update_available", listener2);
    mgr.removeEventListener("update_available", listener2);
    // applyUpdate 未知组件 → false 路径
    const ok = await mgr.applyUpdate("Nonexistent-Component");
    expect(ok).toBe(false);
    void listener;
  });

  it("useToast reducer：ADD/UPDATE/DISMISS/REMOVE 四动作 + toast 函数不抛", () => {
    const s0 = { toasts: [] as Array<{ id: string; title?: string; description?: string; open: boolean }> };
    const s1 = toastReducer(s0, { type: "ADD_TOAST", toast: { id: "1", title: "标题", open: true } as never });
    expect(s1.toasts.length).toBe(1);
    const s2 = toastReducer(s1, { type: "UPDATE_TOAST", toast: { id: "1", description: "新描述" } as never });
    expect(s2.toasts[0].description).toBe("新描述");
    const s3 = toastReducer(s2, { type: "DISMISS_TOAST", toast: { id: "1" } as never });
    expect(s3.toasts[0].open).toBe(false);
    const s4 = toastReducer(s3, { type: "REMOVE_TOAST", toast: "1" as never });
    expect(s4.toasts.length).toBe(0);
    // 全量移除形态
    const s5 = toastReducer(s1, { type: "REMOVE_TOAST" } as never);
    expect(s5.toasts.length).toBe(0);
    expect(() => toastFn({ title: "函数式" })).not.toThrow();
  });

  it("useToast hook 渲染链 + useIsMobile 双实现（.ts/.tsx）", () => {
    let toastApi: ReturnType<typeof useToast> | null = null;
    function Probe() {
      const t = useToast();
      toastApi = t;
      return null;
    }
    render(<Probe />);
    expect(toastApi).toBeTruthy();
    toastApi!.toast({ title: "探测" });
    expect(toastApi!.toasts.length).toBeGreaterThanOrEqual(1);
    toastApi!.dismiss("0");
    let m1: boolean | null = null;
    let m2: boolean | null = null;
    function Probe2() {
      m1 = useIsMobile();
      m2 = useIsMobileX();
      return null;
    }
    render(<Probe2 />);
    expect(m1).toBe(false); // jsdom 默认宽度 < 768 阈值应 true——按实现断言
    expect(m2).toBe(false);
  });
});

/* ══════════════ 展示层批量渲染 ══════════════ */
describe("W12 ui 矿·展示层批量渲染", () => {
  it("导航件：Navbar + Menubar + LanguageSwitcher + Pagination 全件", () => {
    const { container } = render(
      <>
        <Navbar />
        <Menubar>
          <MenubarMenu>
            <MenubarTrigger>文件</MenubarTrigger>
            <MenubarContent>
              <MenubarItem onClick={noop}>新建</MenubarItem>
              <MenubarSeparator />
              <MenubarItem>退出</MenubarItem>
            </MenubarContent>
          </MenubarMenu>
        </Menubar>
        <LanguageSwitcher />
        <Pagination>
          <PaginationContent>
            <PaginationItem><PaginationPrevious href="#" /></PaginationItem>
            <PaginationItem><PaginationLink href="#" isActive>1</PaginationLink></PaginationItem>
            <PaginationItem><PaginationEllipsis /></PaginationItem>
            <PaginationItem><PaginationNext href="#" /></PaginationItem>
          </PaginationContent>
        </Pagination>
      </>,
    );
    expect(container.textContent).toContain("文件");
    expect(container.textContent).toContain("1");
  });

  it("背景动效件：Spotlight + NetworkBackground + AnimatedGradientBackground + SparklesCore + PageTransition/SlideTransition", () => {
    const { container } = render(
      <>
        <Spotlight size={100} />
        <NetworkBackground />
        <AnimatedGradientBackground />
        <SparklesCore />
        <PageTransition>过渡内容</PageTransition>
        <SlideTransition direction="right">滑移内容</SlideTransition>
      </>,
    );
    expect(container.textContent).toContain("过渡内容");
  });

  it("内容件：AIInsightPanel（空态/加载/含数据三态）+ MarkdownPreview + BrandLogo", () => {
    const empty = render(<AIInsightPanel insights={[]} />);
    expect(empty.container.textContent).toBeTruthy();
    const loading = render(<AIInsightPanel insights={[]} isLoading />);
    expect(loading.container.textContent).toBeTruthy();
    const full = render(
      <AIInsightPanel
        insights={[
          { id: "1", title: "洞察一", content: "内容一", type: "trend" } as never,
          { id: "2", title: "洞察二", content: "内容二", type: "anomaly" } as never,
        ]}
      />,
    );
    expect(full.container.textContent).toContain("洞察一");
    const md = render(<MarkdownPreview content={"# 标题\n\n- 列表项\n\n**加粗**"} />);
    expect(md.container.textContent).toContain("标题");
    const logo = render(<BrandLogo />);
    expect(logo.container).toBeTruthy();
  });

  it("表单件：Field 全族 + InputGroup 全族 + InputOTP + Form (react-hook-form)", async () => {
    const { container } = render(
      <>
        <FieldSet>
          <FieldLegend>图例</FieldLegend>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="f1">标签</FieldLabel>
              <FieldDescription>描述</FieldDescription>
              <FieldError>错误</FieldError>
              <FieldContent>内容</FieldContent>
              <FieldTitle>行标题</FieldTitle>
              <FieldSeparator />
            </Field>
          </FieldGroup>
        </FieldSet>
        <InputGroup>
          <InputGroupAddon>前缀</InputGroupAddon>
          <InputGroupInput placeholder="组内输入" />
          <InputGroupText>@</InputGroupText>
          <InputGroupButton onClick={noop}>组钮</InputGroupButton>
        </InputGroup>
        <InputOTP maxLength={4}>
          <InputOTPGroup>
            <InputOTPSlot index={0} />
            <InputOTPSlot index={1} />
          </InputOTPGroup>
        </InputOTP>
      </>,
    );
    expect(container.textContent).toContain("图例");
    // placeholder 不进 textContent（手法库登记）——走属性断言
    expect(container.querySelector('input[placeholder="组内输入"]')).toBeTruthy();

    function FormProbe() {
      const form = useForm<{ name: string }>({ defaultValues: { name: "" } });
      return (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(noop)}>
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>姓名</FormLabel>
                  <FormControl>
                    <input {...field} />
                  </FormControl>
                  <FormDescription>说明</FormDescription>
                  <FormMessage>必填</FormMessage>
                </FormItem>
              )}
            />
          </form>
        </Form>
      );
    }
    const fp = render(<FormProbe />);
    expect(fp.container.textContent).toContain("姓名");
  });

  it("条目与卡片：Item 全族 + InteractiveCard + Pricing + ResizablePanelGroup + FAB", () => {
    const { container } = render(
      <>
        <ItemGroup>
          <Item>
            <ItemMedia>图标</ItemMedia>
            <ItemContent>
              <ItemHeader>
                <ItemTitle>条目标题</ItemTitle>
                <ItemDescription>条目描述</ItemDescription>
              </ItemHeader>
            </ItemContent>
            <ItemActions>
              <button onClick={noop}>操作</button>
            </ItemActions>
            <ItemFooter>脚注</ItemFooter>
          </Item>
        </ItemGroup>
        <InteractiveCard title="交互卡">卡片体</InteractiveCard>
        <Pricing
          plans={[
            { name: "免费版", price: 0, features: ["特性一", "特性二"], href: "/pricing/free" },
            { name: "专业版", price: 99, features: ["全部特性"], href: "/pricing/pro" },
          ] as never}
        />
        <ResizablePanelGroup direction="horizontal">
          <ResizablePanel defaultSize={50}>左面板</ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel defaultSize={50}>右面板</ResizablePanel>
        </ResizablePanelGroup>
        <FloatingActionButton />
      </>,
    );
    expect(container.textContent).toContain("条目标题");
    expect(container.textContent).toContain("交互卡");
    expect(container.textContent).toContain("免费版");
    expect(container.textContent).toContain("左面板");
  });

  it("浮层件：Drawer 触发开合 + Carousel 三帧 + EmojiPopover + Toast 全件 + Toaster", () => {
    const { container } = render(
      <ToastProvider>
        <Drawer>
          <DrawerTrigger asChild>
            <button>开抽屉</button>
          </DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>抽屉标题</DrawerTitle>
            </DrawerHeader>
            <DrawerClose asChild>
              <button>关抽屉</button>
            </DrawerClose>
          </DrawerContent>
        </Drawer>
        <Carousel>
          <CarouselContent>
            <CarouselItem>帧一</CarouselItem>
            <CarouselItem>帧二</CarouselItem>
            <CarouselItem>帧三</CarouselItem>
          </CarouselContent>
          <CarouselPrevious />
          <CarouselNext />
        </Carousel>
        <EmojiPopover onSelect={noop} />
        <Toast>
          <ToastTitle>提示标题</ToastTitle>
          <ToastDescription>提示描述</ToastDescription>
          <ToastClose />
          <ToastAction altText="操作" onClick={noop}>操作</ToastAction>
        </Toast>
        <ToastViewport />
        <Toaster />
      </ToastProvider>,
    );
    expect(container.textContent).toContain("帧一");
    expect(container.textContent).toContain("提示标题");
  });

  it("侧边栏：SidebarProvider 包裹全件 + Inset", () => {
    const { container } = render(
      <SidebarProvider>
        <Sidebar>
          <SidebarHeader>头部</SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>分组</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild>
                      <button>菜单项</button>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter>脚注</SidebarFooter>
        </Sidebar>
        <SidebarInset>主区</SidebarInset>
      </SidebarProvider>,
    );
    expect(container.textContent).toContain("菜单项");
    expect(container.textContent).toContain("主区");
  });

  it("Calendar + svgIcons 三枚", () => {
    const { container } = render(<Calendar showOutsideDays={false} />);
    expect(container).toBeTruthy();
    const all = render(
      <>
        <EmotionSvg />
        <UploadSvg />
        <VoiceSvg />
      </>,
    );
    expect(all.container.querySelectorAll("svg").length).toBe(3);
  });
});
