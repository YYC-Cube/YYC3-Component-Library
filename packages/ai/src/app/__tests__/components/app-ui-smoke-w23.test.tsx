// ============================================================
// YYC³ · @yyc3/ai 批次③ W23 · app/components/ui 矿 42 件冒烟
// （coverage-ai-w23 基线：app/components/ui 42 文件 0% 面——与
//   src/components/ui（W3/W12/W19-W21 已采）为双副本克隆，app 侧
//   副本从未被测试触碰；W19 手法滚动）
// 手法（W19 动态 import 隔离冒烟复用 + 本波实况登记）：
//  · 42 件全真依赖链（本波甄别实证）：@radix-ui/* 27 包 + vaul/sonner/
//    recharts/react-day-picker/cmdk/input-otp/react-resizable-panels/
//    next-themes/class-variance-authority 均 ai 包已声明依赖（package.json
//    实查），'./utils' cn 与 './button' 实存——**无需任何锚厂 mock**，
//    与 src/components 矿断链 STUB 塌缩形态本质不同（W19 需 4 面 union
//    mock，本波零 mock 直采）
//  · 全局桩三件套（ResizeObserver/canvas 2d/matchMedia）——input-otp/
//    sidebar useIsMobile/recharts 链
//  · 复合件特采：sidebar（SidebarProvider+Sidebar+Trigger+Inset 四件套
//    ——Sidebar 单挂 useSidebar context 抛）；chart 定名 ChartContainer
//    （config 形参）；use-mobile hook 臂（renderHook）
//  · Radix open 门件（dialog/sheet/drawer open:true）直接受控开态渲染
//    （W22 Radix portal 手法面）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, renderHook } from '@testing-library/react';
import React from 'react';

import {
  stubResizeObserver,
  stubMatchMedia,
  silenceConsole,
} from '../../../../../ui/src/__tests__/helpers';

beforeEach(() => {
  stubResizeObserver();
  stubMatchMedia();
  if (!('ResizeObserver' in globalThis)) {
    (globalThis as Record<string, unknown>).ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
  HTMLCanvasElement.prototype.getContext = (() => ({
    fillRect: () => {},
    clearRect: () => {},
    beginPath: () => {},
    arc: () => {},
    fill: () => {},
    stroke: () => {},
    moveTo: () => {},
    lineTo: () => {},
    closePath: () => {},
    save: () => {},
    restore: () => {},
    translate: () => {},
    rotate: () => {},
    createLinearGradient: () => ({ addColorStop: () => {} }),
    createRadialGradient: () => ({ addColorStop: () => {} }),
    set fillStyle(_v: unknown) {},
    set strokeStyle(_v: unknown) {},
    set lineWidth(_v: unknown) {},
    set globalAlpha(_v: unknown) {},
  })) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  silenceConsole();
});

afterEach(() => {
  vi.restoreAllMocks();
});

const isComp = (v: unknown): boolean =>
  typeof v === 'function' ||
  (typeof v === 'object' && v !== null && '$$typeof' in (v as Record<string, unknown>));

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

type Entry = {
  id: string;
  load: () => Promise<unknown>;
  props?: Record<string, unknown>;
  exportName?: string;
  hook?: boolean;
  fn?: (mod: Record<string, unknown>) => void | Promise<void>;
};

const ENTRIES: Entry[] = [
  { id: 'app-ui/aspect-ratio', load: () => import('../../components/ui/aspect-ratio'), props: { children: <div>ar</div> } },
  { id: 'app-ui/checkbox', load: () => import('../../components/ui/checkbox') },
  { id: 'app-ui/separator', load: () => import('../../components/ui/separator') },
  { id: 'app-ui/skeleton', load: () => import('../../components/ui/skeleton') },
  { id: 'app-ui/textarea', load: () => import('../../components/ui/textarea') },
  { id: 'app-ui/radio-group', load: () => import('../../components/ui/radio-group'), props: { children: <div>rg</div> } },
  { id: 'app-ui/toggle', load: () => import('../../components/ui/toggle'), props: { children: 'tg' } },
  { id: 'app-ui/avatar', load: () => import('../../components/ui/avatar'), props: { children: <span>av</span> } },
  { id: 'app-ui/calendar', load: () => import('../../components/ui/calendar') },
  { id: 'app-ui/collapsible', load: () => import('../../components/ui/collapsible'), props: { children: <div>cl</div> } },
  { id: 'app-ui/hover-card', load: () => import('../../components/ui/hover-card'), props: { children: <div>hc</div> } },
  { id: 'app-ui/resizable', load: () => import('../../components/ui/resizable'), props: { direction: 'horizontal', children: <div>rz</div> } },
  { id: 'app-ui/sonner', load: () => import('../../components/ui/sonner') },
  { id: 'app-ui/accordion', load: () => import('../../components/ui/accordion'), props: { type: 'single', children: <div>ac</div> } },
  { id: 'app-ui/alert', load: () => import('../../components/ui/alert'), props: { children: 'al' } },
  { id: 'app-ui/popover', load: () => import('../../components/ui/popover'), props: { children: <div>po</div> } },
  { id: 'app-ui/tabs', load: () => import('../../components/ui/tabs'), props: { children: <div>tb</div> } },
  { id: 'app-ui/toggle-group', load: () => import('../../components/ui/toggle-group'), props: { type: 'single', children: 'tgg' } },
  { id: 'app-ui/tooltip', load: () => import('../../components/ui/tooltip'), props: { children: <div>tp</div> } },
  { id: 'app-ui/input-otp', load: () => import('../../components/ui/input-otp') },
  { id: 'app-ui/pagination', load: () => import('../../components/ui/pagination'), props: { children: <div>pg</div> } },
  { id: 'app-ui/breadcrumb', load: () => import('../../components/ui/breadcrumb'), props: { children: <div>bc</div> } },
  { id: 'app-ui/table', load: () => import('../../components/ui/table'), props: { children: <tbody /> } },
  { id: 'app-ui/command', load: () => import('../../components/ui/command'), props: { children: <div>cm</div> } },
  { id: 'app-ui/navigation-menu', load: () => import('../../components/ui/navigation-menu'), props: { children: <div>nm</div> } },
  { id: 'app-ui/dialog', load: () => import('../../components/ui/dialog'), props: { children: <div>dg</div>, open: true } },
  { id: 'app-ui/drawer', load: () => import('../../components/ui/drawer'), props: { children: <div>dr</div>, open: true } },
  { id: 'app-ui/select', load: () => import('../../components/ui/select'), props: { children: <div>se</div> } },
  { id: 'app-ui/sheet', load: () => import('../../components/ui/sheet'), props: { children: <div>sh</div>, open: true } },
  { id: 'app-ui/context-menu', load: () => import('../../components/ui/context-menu'), props: { children: <div>cx</div> } },
  { id: 'app-ui/progress', load: () => import('../../components/ui/progress'), props: { value: 42 } },
  { id: 'app-ui/scroll-area', load: () => import('../../components/ui/scroll-area'), props: { children: <div>sa</div> } },
  { id: 'app-ui/slider', load: () => import('../../components/ui/slider'), props: { defaultValue: [30] } },
  { id: 'app-ui/switch', load: () => import('../../components/ui/switch') },
  { id: 'app-ui/input', load: () => import('../../components/ui/input'), props: { placeholder: 'in' } },
  { id: 'app-ui/label', load: () => import('../../components/ui/label'), props: { children: 'lb' } },
  { id: 'app-ui/badge', load: () => import('../../components/ui/badge'), props: { children: 'bd' } },
  { id: 'app-ui/card', load: () => import('../../components/ui/card'), props: { children: <div>cd</div> } },
  {
    id: 'app-ui/chart',
    load: () => import('../../components/ui/chart'),
    exportName: 'ChartContainer',
    props: { config: { a: { label: 'A', color: '#f00' } }, children: <div style={{ width: 10, height: 10 }}>chart body</div> },
  },
  {
    id: 'app-ui/form',
    load: () => import('../../components/ui/form'),
    props: { children: <div>fm</div> },
  },
  {
    id: 'app-ui/sidebar（复合件四件套）',
    load: () => import('../../components/ui/sidebar'),
    fn: (mod) => {
      const { SidebarProvider, Sidebar, SidebarTrigger, SidebarInset } = mod as Record<string, React.ComponentType<Record<string, unknown>>>;
      render(
        React.createElement(
          SidebarProvider,
          {},
          React.createElement(Sidebar, {}, React.createElement('div', {}, 'side')),
          React.createElement(SidebarTrigger),
          React.createElement(SidebarInset, {}, 'inset'),
        ),
      );
    },
  },
  {
    id: 'app-ui/use-mobile（hook 臂）',
    load: () => import('../../components/ui/use-mobile'),
    hook: true,
  },
];

describe('app/components/ui 矿 42 件 W23 冒烟（动态 import 隔离）', () => {
  it.each(ENTRIES)('$id 渲染冒烟', async (e: Entry) => {
    const mod = (await e.load()) as Record<string, unknown>;
    if (e.fn) {
      await e.fn(mod);
      return;
    }
    if (e.hook) {
      const keys = Object.keys(mod);
      const hookName = keys.find((k) => /^use[A-Z]/.test(k));
      expect(hookName).toBeTruthy();
      const { result } = renderHook(() => (mod[hookName!] as () => unknown)());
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

  it('app-ui/utils cn 合成链（42 件共享依赖面）', async () => {
    const mod = (await import('../../components/ui/utils')) as Record<string, unknown>;
    const cn = mod.cn as (...args: Array<unknown>) => string;
    expect(typeof cn).toBe('function');
    expect(cn('a', 'b', false, 'c')).toBe('a b c');
  });
});
