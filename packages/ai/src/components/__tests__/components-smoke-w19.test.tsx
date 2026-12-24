// ============================================================
// YYC³ · @yyc3/ai 批次③ W19 · components 矿小文件冒烟（68 件 0% 面）
// （W18 输入清单「model-3d-preview 7S + ~70 小文件冒烟」——coverage-ai-w18
//   口径下 components/ 0% 且 ≤25S 恰 68 文件（67 实采 + WorkspaceContainer 深链登记跳过），本文件一体尽采）
// 手法：
//  · 动态 import 隔离冒烟（新登记）：test.each 条目表逐件 dynamic import，
//    单件失败不塌缩整文件（静态 import 一损俱损）；导出面自选器——
//    default 优先，次首个组件型命名导出，再次 use* hook 转 renderHook
//  · union mock 唯一性维持：断链 `@/` specifier（node-utils/use-toast/
//    code-generator/ui/toast 四面同塌缩唯一 STUB_ID）单锚键 '@/lib/node-utils'
//    一厂供齐；可解析真实路径分注册（@/lib/supabase 客户端受控——import 顶
//    创建链避开 env 依赖）
//  · canvas 2d 受控桩（W15 手法 12 法沿用）：Radix/recharts/jsdom 无
//    getContext 场景兜底 + ResizeObserver 全局桩（input-otp 链）
//  · 节点件 NodeProps 最小形（data:{} + selected:false——节点件只读
//    data/selected 守卫面）
//  · 路径勘误登记：动态 import 相对路径锚定导入文件自身目录——
//    '__tests__/ → ../ 为包内 src/components 面，../../ 为 src 面；错级
//    命中虚拟桩不抛模块缺失而抛渲染期 'Cannot convert object to primitive
//    value'（STUB 对象模板串/组件位转换炸点——本批首轮 39 失败根因）
//  · 登记性跳过：ui/spline-scene（@splinetool 断链虚拟桩无组件导出面）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, renderHook } from '@testing-library/react';
import React from 'react';

/* 断链四面一厂供齐（唯一锚键——余断链 specifier 同 STUB_ID 共享此厂） */
vi.mock('@/lib/node-utils', () => ({
  // node-utils 面（nodes/* getStatusColor 模板串面）
  getStatusColor: (status: string, selected?: boolean) =>
    `border-${status === 'idle' ? 'gray' : 'green'}-500 ${selected ? 'ring-2' : ''}`,
  // hooks/use-toast 面（ui/toaster 链）
  useToast: () => ({ toasts: [], toast: vi.fn(), dismiss: vi.fn() }),
  // lib/code-generator 面（code-export-dialog 双生成器）
  generateAISDKCode: () => 'ai-sdk-code-stub',
  generateRouteHandlerCode: () => 'route-handler-code-stub',
  // ui/toast 面（ui/toaster 链——Toast 六导出）
  Toast: ({ children }: { children?: React.ReactNode }) => <div data-slot="toast">{children}</div>,
  ToastClose: () => <button data-slot="toast-close" />,
  ToastDescription: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
  ToastProvider: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
  ToastTitle: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
  ToastViewport: () => <div data-slot="toast-viewport" />,
  // @xyflow/react 面（nodes/* Handle/Position——断链塌缩同 STUB_ID）
  Handle: (props: Record<string, unknown>) => <div data-testid="stub-handle" {...props} />,
  Position: { Left: 'left', Right: 'right', Top: 'top', Bottom: 'bottom' },
  // stores/layoutStore 面（panels ActivityBar/LayoutSwitcher——selector 兼容）
  PanelType: {},
  panelTypeMeta: {},
  useLayoutStore: (selector?: (s: Record<string, unknown>) => unknown) => {
    const state: Record<string, unknown> = {
      activePanelId: null,
      panels: {},
      layoutTree: null,
      sidebarCollapsed: false,
      savedLayouts: [],
      activeLayoutId: null,
      setActivePanel: vi.fn(),
      createPanel: vi.fn(),
      splitPanel: vi.fn(),
      toggleSidebar: vi.fn(),
      loadLayout: vi.fn(),
      deleteLayout: vi.fn(),
      applyDefaultLayout: vi.fn(),
    };
    return selector ? selector(state) : state;
  },
  // stores/settingsStore 面（settings/AccountSection）
  useSettingsStore: (selector?: (s: Record<string, unknown>) => unknown) => {
    const state: Record<string, unknown> = {
      settings: { userProfile: { id: 'w19-user-id-0001', username: 'w19user', name: 'W19', email: 'w19@test.local', bio: '', avatar: '' } },
      updateUserProfile: vi.fn(),
    };
    return selector ? selector(state) : state;
  },
  // stores/i18nStore 面（settings/AccountSection t() 选择器）
  useI18nStore: (selector?: (s: Record<string, unknown>) => unknown) => {
    const state: Record<string, unknown> = { t: (k: string) => k };
    return selector ? selector(state) : state;
  },
}));

/* supabase 客户端受控（workflow-list import 顶创建链避 env 依赖——可解析真实路径独立 id） */
vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        order: vi.fn(() => Promise.resolve({ data: [], error: null })),
      })),
    })),
  },
}));

beforeEach(() => {
  // ResizeObserver 全局桩（input-otp 渲染链）
  if (!('ResizeObserver' in globalThis)) {
    (globalThis as Record<string, unknown>).ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
  // canvas 2d 受控桩（BikeMap/BikeMetrics/ParticleBackground 等渲染链）
  HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue({
    fillRect: vi.fn(),
    clearRect: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    closePath: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
    createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
    set fillStyle(_v: unknown) {},
    set strokeStyle(_v: unknown) {},
    set lineWidth(_v: unknown) {},
    set globalAlpha(_v: unknown) {},
  }) as unknown as CanvasRenderingContext2D;
  // matchMedia 兜底（framer-motion/radix 媒询链）
  if (!window.matchMedia) {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((q: string) => ({
        matches: false,
        media: q,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  }
});

afterEach(() => {
  vi.restoreAllMocks();
});

const isComp = (v: unknown): boolean =>
  typeof v === 'function' ||
  (typeof v === 'object' &&
    v !== null &&
    '$$typeof' in (v as Record<string, unknown>));

function pickComponent(mod: Record<string, unknown>): { comp: unknown; isHook: boolean } {
  if (isComp(mod.default)) return { comp: mod.default, isHook: false };
  for (const [k, v] of Object.entries(mod)) {
    if (isComp(v) && !/^use[A-Z]/.test(k)) return { comp: v, isHook: false };
  }
  for (const [k, v] of Object.entries(mod)) {
    if (typeof v === 'function' && /^use[A-Z]/.test(k)) return { comp: v, isHook: true };
  }
  throw new Error('无组件/hook 导出面');
}

/** 节点件最小 NodeProps 形 */
const NODE_PROPS = { id: 'n-w19', data: {}, selected: false } as Record<string, unknown>;

type Entry = {
  id: string;
  load: () => Promise<unknown>;
  props?: Record<string, unknown>;
  exportName?: string;
  hook?: boolean;
  fn?: (mod: Record<string, unknown>) => void;
};

const ENTRIES: Entry[] = [
  // ── ui 微件（1S 级） ──
  { id: 'components/ui/aspect-ratio', load: () => import('../ui/aspect-ratio'), props: { children: <div>ar</div> } },
  { id: 'components/ui/checkbox', load: () => import('../ui/checkbox') },
  { id: 'components/ui/separator', load: () => import('../ui/separator') },
  { id: 'components/ui/skeleton', load: () => import('../ui/skeleton') },
  { id: 'components/ui/textarea', load: () => import('../ui/textarea') },
  { id: 'components/ui/radio-group', load: () => import('../ui/radio-group'), props: { children: <div>rg</div> } },
  { id: 'components/ui/toggle', load: () => import('../ui/toggle'), props: { children: 'tg' } },
  { id: 'components/ui/avatar', load: () => import('../ui/avatar'), props: { children: <span>av</span> } },
  { id: 'components/ui/calendar', load: () => import('../ui/calendar') },
  { id: 'components/ui/collapsible', load: () => import('../ui/collapsible'), props: { children: <div>cl</div> } },
  { id: 'components/ui/hover-card', load: () => import('../ui/hover-card'), props: { children: <div>hc</div> } },
  { id: 'components/ui/resizable', load: () => import('../ui/resizable'), props: { children: <div>rz</div> } },
  { id: 'components/ui/sonner', load: () => import('../ui/sonner') },
  { id: 'components/ui/accordion', load: () => import('../ui/accordion'), props: { children: <div>ac</div> } },
  { id: 'components/ui/alert', load: () => import('../ui/alert'), props: { children: 'al' } },
  { id: 'components/ui/popover', load: () => import('../ui/popover'), props: { children: <div>po</div> } },
  { id: 'components/ui/tabs', load: () => import('../ui/tabs'), props: { children: <div>tb</div> } },
  { id: 'components/ui/toggle-group', load: () => import('../ui/toggle-group'), props: { type: 'single', children: 'tgg' } },
  { id: 'components/ui/tooltip', load: () => import('../ui/tooltip'), props: { children: <div>tp</div> } },
  { id: 'components/ui/input-otp', load: () => import('../ui/input-otp') },
  { id: 'components/ui/pagination', load: () => import('../ui/pagination'), props: { children: <div>pg</div> } },
  { id: 'components/ui/breadcrumb', load: () => import('../ui/breadcrumb'), props: { children: <div>bc</div> } },
  { id: 'components/ui/table', load: () => import('../ui/table'), props: { children: <tbody /> } },
  { id: 'components/ui/command', load: () => import('../ui/command'), props: { children: <div>cm</div> } },
  { id: 'components/ui/navigation-menu', load: () => import('../ui/navigation-menu'), props: { children: <div>nm</div> } },
  { id: 'components/ui/dialog', load: () => import('../ui/dialog'), props: { children: <div>dg</div>, open: true } },
  { id: 'components/ui/drawer', load: () => import('../ui/drawer'), props: { children: <div>dr</div>, open: true } },
  { id: 'components/ui/select', load: () => import('../ui/select'), props: { children: <div>se</div> } },
  { id: 'components/ui/sheet', load: () => import('../ui/sheet'), props: { children: <div>sh</div>, open: true } },
  { id: 'components/ui/context-menu', load: () => import('../ui/context-menu'), props: { children: <div>cx</div> } },
  // ── nodes 微件（xyflow 形） ──
  { id: 'components/nodes/embedding-model-node', load: () => import('../nodes/embedding-model-node'), props: NODE_PROPS },
  { id: 'components/nodes/structured-output-node', load: () => import('../nodes/structured-output-node'), props: NODE_PROPS },
  { id: 'components/nodes/audio-node', load: () => import('../nodes/audio-node'), props: NODE_PROPS },
  { id: 'components/nodes/conditional-node', load: () => import('../nodes/conditional-node'), props: NODE_PROPS },
  { id: 'components/nodes/http-request-node', load: () => import('../nodes/http-request-node'), props: NODE_PROPS },
  { id: 'components/nodes/javascript-node', load: () => import('../nodes/javascript-node'), props: NODE_PROPS },
  { id: 'components/nodes/start-node', load: () => import('../nodes/start-node'), props: NODE_PROPS },
  { id: 'components/nodes/text-model-node', load: () => import('../nodes/text-model-node'), props: NODE_PROPS },
  { id: 'components/nodes/tool-node', load: () => import('../nodes/tool-node'), props: NODE_PROPS },
  { id: 'components/nodes/prompt-node', load: () => import('../nodes/prompt-node'), props: NODE_PROPS },
  { id: 'components/nodes/image-generation-node', load: () => import('../nodes/image-generation-node'), props: NODE_PROPS },
  { id: 'components/nodes/end-node', load: () => import('../nodes/end-node'), props: NODE_PROPS },
  // ── 根面/面板微件 ──
  { id: 'components/Layout', load: () => import('../Layout'), props: { children: <div>layout</div> } },
  { id: 'components/homepage/AuroraBackground', load: () => import('../homepage/AuroraBackground'), props: { children: <div>aurora</div> } },
  { id: 'components/homepage/BrandHeader', load: () => import('../homepage/BrandHeader') },
  { id: 'components/FuturisticGrid', load: () => import('../FuturisticGrid'), props: { children: <div>grid</div> } },
  { id: 'components/WorkflowTriggers', load: () => import('../WorkflowTriggers') },
  { id: 'components/content-creation-panel', load: () => import('../content-creation-panel') },
  { id: 'components/data-analysis-panel', load: () => import('../data-analysis-panel') },
  { id: 'components/automation-panel', load: () => import('../automation-panel') },
  { id: 'components/learning-panel', load: () => import('../learning-panel') },
  { id: 'components/homepage/HelpButton', load: () => import('../homepage/HelpButton') },
  { id: 'components/BikeConnectionGuide', load: () => import('../BikeConnectionGuide') },
  { id: 'components/figma/ImageWithFallback', load: () => import('../figma/ImageWithFallback'), props: { src: '/x.png', alt: 'x' } },
  { id: 'components/BikeMap', load: () => import('../BikeMap') },
  { id: 'components/BikeMetrics', load: () => import('../BikeMetrics') },
  { id: 'components/ParticleBackground', load: () => import('../ParticleBackground') },
  { id: 'components/VoiceInput', load: () => import('../VoiceInput'), props: { onResult: () => {} } },
  { id: 'components/ProfessionalDashboard', load: () => import('../ProfessionalDashboard') },
  { id: 'components/Dashboard', load: () => import('../Dashboard') },
  { id: 'components/ClientSidebar', load: () => import('../ClientSidebar') },
  { id: 'components/code-export-dialog', load: () => import('../code-export-dialog'), props: { open: true, onOpenChange: () => {}, nodes: [], edges: [] } },
  { id: 'components/workflow-list', load: () => import('../workflow-list') },
  // ── panels/settings 微件 ──
  { id: 'components/panels/LayoutSwitcher', load: () => import('../panels/LayoutSwitcher') },
  { id: 'components/panels/ErrorBoundary', load: () => import('../panels/ErrorBoundary'), props: { children: <div>eb</div> } },
  { id: 'components/panels/ActivityBar', load: () => import('../panels/ActivityBar') },
  { id: 'components/settings/AccountSection', load: () => import('../settings/AccountSection') },
  // ── features 微件 ──
  {
    id: 'components/features/ToolCard',
    load: () => import('../features/ToolCard'),
    props: {
      tool: { id: 't-w19', name: 'W19 工具', description: '冒烟工具', icon: '🧪', category: 'ai', url: '/tools/w19', complexity: 'medium', priority: 'medium', isImplemented: true },
      onClick: () => {},
    },
  },
];

/* ui 微件三小件（utils 直调 / kbd / toaster） */
describe('ui 矿余微件 W19 冒烟', () => {
  it('ui/utils cn 合成链', async () => {
    const mod = (await import('../../ui/utils')) as Record<string, unknown>;
    const cn = mod.cn as (...args: Array<unknown>) => string;
    expect(typeof cn).toBe('function');
    expect(cn('a', 'b', false, 'c')).toBe('a b c');
  });

  it('ui/kbd 渲染冒烟', async () => {
    const mod = (await import('../../ui/kbd')) as Record<string, unknown>;
    const Comp = (mod.default ?? mod.Kbd) as React.ComponentType<Record<string, unknown>>;
    const { container } = render(React.createElement(Comp, {}, 'Ctrl'));
    expect(container.textContent).toContain('Ctrl');
  });

  it('ui/toaster 渲染冒烟', async () => {
    const mod = (await import('../../ui/toaster')) as Record<string, unknown>;
    const { comp } = pickComponent(mod);
    expect(comp).toBeTruthy();
    render(React.createElement(comp as React.ComponentType));
  });
});

describe('components 矿 67 件小文件 W19 冒烟（动态 import 隔离）', () => {
  it.each(ENTRIES)('$id 渲染冒烟', async (e: Entry) => {
    const mod = (await e.load()) as Record<string, unknown>;
    if (e.fn) {
      e.fn(mod);
      return;
    }
    if (e.hook) {
      const keys = Object.keys(mod);
      const hookName = keys.find((k) => /^use[A-Z]/.test(k));
      expect(hookName).toBeTruthy();
      const { result } = renderHook(() =>
        (mod[hookName!] as () => unknown)(),
      );
      expect(result).toBeDefined();
      return;
    }
    const { comp, isHook } = e.exportName
      ? { comp: mod[e.exportName], isHook: false }
      : pickComponent(mod);
    expect(comp).toBeTruthy();
    if (isHook) {
      const { result } = renderHook(() => (comp as () => unknown)());
      expect(result).toBeDefined();
      return;
    }
    const { container } = render(
      React.createElement(comp as React.ComponentType<Record<string, unknown>>, e.props ?? {}),
    );
    expect(container).toBeTruthy();
  });
});
