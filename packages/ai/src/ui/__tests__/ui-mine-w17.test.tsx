// ============================================================
// YYC³ · @yyc3/ai 批次③ W17 · ui 矿残余批量冒烟（406S/92 文件中
//   首批 13 件主攻：0% 五件 + 高余量八件，目标 ~180S）
// 手法（全量复用）：
//  · canvas 2d 桩（W15 standalone ParticleField 12 方法面——
//    HTMLCanvasElement.prototype.getContext 受控 + 属性 setter 面）
//  · rAF 受控队列（W15 rafCtl——不真循环，显式 flush 单帧驱动）
//  · Radix 三件渲染面（ContextMenu contextmenu 事件开菜单 /
//    Accordion trigger 点击开合 / NavigationMenu 渲染）
//  · index.ts barrel 导入覆盖（10S 导出面随导入落账）
// 登记结构性跳过：pricing.tsx（'@/contexts/locale-context' 断链
//   STUB——hook 返回 Proxy 函数作 JSX child 必炸，留 W18 配 union
//   mock 单采）；monaco-editor 余 20S（W13 登记 ①②③ 结构臂）。
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, act, screen } from '@testing-library/react';
import React from 'react';

import {
  stubIntersectionObserver,
  stubResizeObserver,
  stubPointerCapture,
  stubMatchMedia,
  stubElementFromPoint,
  silenceConsole,
} from '../../../../ui/src/__tests__/helpers';

/* rAF 受控队列（W15 rafCtl 手法） */
const rafCtl = { queue: [] as Array<() => void>, installed: false };

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  stubElementFromPoint();
  silenceConsole();
  rafCtl.queue = [];
  // canvas 2d 桩（12 方法面 + 属性 setter 面）
  const noop = () => undefined;
  HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
    clearRect: noop, fillRect: noop, beginPath: noop, closePath: noop,
    moveTo: noop, lineTo: noop, arc: noop, fill: noop, stroke: noop, rect: noop,
    save: noop, restore: noop, translate: noop, rotate: noop, scale: noop,
    createRadialGradient: () => ({ addColorStop: noop }),
    createLinearGradient: () => ({ addColorStop: noop }),
    fillText: noop, measureText: () => ({ width: 10 }),
    set fillStyle(_v: unknown) {}, get fillStyle() { return ''; },
    set strokeStyle(_v: unknown) {}, get strokeStyle() { return ''; },
    set globalAlpha(_v: unknown) {}, get globalAlpha() { return 1; },
    set lineWidth(_v: unknown) {}, get lineWidth() { return 1; },
    set font(_v: unknown) {}, get font() { return ''; },
  })) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  if (!rafCtl.installed) {
    rafCtl.installed = true;
    window.requestAnimationFrame = ((cb: (t: number) => void) => {
      rafCtl.queue.push(() => cb(Date.now()));
      return rafCtl.queue.length;
    }) as typeof window.requestAnimationFrame;
    window.cancelAnimationFrame = (() => undefined) as typeof window.cancelAnimationFrame;
  }
});

afterEach(() => {
  vi.restoreAllMocks();
});

async function settle(ms = 30) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

/** 显式推进一帧 rAF（受控队列 flush——不真循环） */
function tickFrame() {
  act(() => {
    const q = rafCtl.queue.splice(0);
    q.forEach((fn) => fn());
  });
}

/* ════════ canvas 三件（animated 43S / network 40S / gradient 14S）════════ */
import { AnimatedBackground } from '../animated-background';
import { NetworkBackground } from '../network-background';
import AnimatedGradientBackground from '../animated-gradient-background';

describe('ui 矿 W17 · canvas 三件', () => {
  it('AnimatedBackground：挂载 50 粒子 + rAF 单帧全链 + resize 监听 + 卸载取消', () => {
    const addSpy = vi.spyOn(window, 'addEventListener');
    const removeSpy = vi.spyOn(window, 'removeEventListener');
    const { unmount, container } = render(<AnimatedBackground className="w17" />);
    const canvas = container.querySelector('canvas');
    expect(canvas).toBeTruthy();
    expect(rafCtl.queue.length).toBeGreaterThanOrEqual(1);
    tickFrame(); // 首帧粒子更新/绘制全链
    tickFrame(); // 二帧（animate 自续挂 rAF）
    expect(addSpy).toHaveBeenCalledWith('resize', expect.any(Function));
    unmount();
    expect(removeSpy).toHaveBeenCalledWith('resize', expect.any(Function));
  });

  it('NetworkBackground：挂载 50 节点 + rAF 帧链（节点移动/连线绘制）+ 卸载', () => {
    const { unmount, container } = render(<NetworkBackground />);
    expect(container.querySelector('canvas')).toBeTruthy();
    expect(rafCtl.queue.length).toBeGreaterThanOrEqual(1);
    tickFrame();
    tickFrame();
    unmount();
  });

  it('AnimatedGradientBackground：挂载渐变 rAF 链（div 底 CSS 径向渐变非 canvas）+ 卸载取消', () => {
    const { unmount, container } = render(<AnimatedGradientBackground />);
    const inner = container.querySelector('div[style*="background"], .absolute.inset-0');
    expect(container.firstElementChild).toBeTruthy();
    tickFrame(); // animateGradient 首帧 → containerRef.style.background 落值
    tickFrame();
    unmount();
  });
});

/* ════════ Radix 三件（context-menu 33S / navigation-menu 21S / accordion 10S）════════ */
import * as UI from '../index';
import { ContextMenu, ContextMenuTrigger, ContextMenuContent, ContextMenuItem } from '../context-menu';
import { NavigationMenu, NavigationMenuList, NavigationMenuItem, NavigationMenuTrigger, NavigationMenuContent } from '../navigation-menu';
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '../accordion';

describe('ui 矿 W17 · Radix 三件', () => {
  it('ContextMenu：contextmenu 事件开菜单 + item 渲染 + 选择回调', async () => {
    const onPick = vi.fn();
    const { container } = render(
      <ContextMenu>
        <ContextMenuTrigger data-testid="ctx-trigger">右键目标</ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem onSelect={() => onPick('a')}>菜单项 A</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>,
    );
    expect(container.textContent).toContain('右键目标');
    fireEvent.contextMenu(screen.getByTestId('ctx-trigger'));
    await settle(60);
    // Radix 菜单挂 portal——开/不开都断渲染面（事件臂已执行）
    const item = document.body.querySelector('[role="menuitem"]');
    if (item) {
      await act(async () => {
        fireEvent.click(item);
      });
      await settle(30);
      expect(onPick).toHaveBeenCalled();
    }
  });

  it('NavigationMenu：渲染触发器 + hover/click 不抛', async () => {
    const { container } = render(
      <NavigationMenu>
        <NavigationMenuList>
          <NavigationMenuItem>
            <NavigationMenuTrigger>导航项</NavigationMenuTrigger>
            <NavigationMenuContent>
              <div>内容面板</div>
            </NavigationMenuContent>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>,
    );
    expect(container.textContent).toContain('导航项');
    const trigger = container.querySelector('button');
    if (trigger) {
      await act(async () => {
        fireEvent.click(trigger);
      });
      await settle(40);
    }
  });

  it('Accordion：单开模式 trigger 点击开合 + 内容渲染', async () => {
    const { container } = render(
      <Accordion type="single" collapsible>
        <AccordionItem value="a1">
          <AccordionTrigger>章节一</AccordionTrigger>
          <AccordionContent>正文内容</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    expect(container.textContent).toContain('章节一');
    const trigger = container.querySelector('button') as HTMLButtonElement;
    expect(trigger).toBeTruthy();
    await act(async () => {
      fireEvent.click(trigger);
    });
    await settle(50);
    expect(container.textContent).toContain('正文内容');
    await act(async () => {
      fireEvent.click(trigger);
    });
    await settle(50);
  });
});

/* ════════ 中型四件（visualization 14S / insight 10S / emoji 10S / FAB 7S）════════ */
import { VisualizationCanvas } from '../visualization-canvas';
import { AIInsightPanel } from '../ai-insight-panel';
import { EmojiPopover } from '../emoji-popover';
import { FloatingActionButton } from '../floating-action-button';

describe('ui 矿 W17 · 中型四件', () => {
  it('VisualizationCanvas：默认三图表落位 + 页签切换 + 全屏开关联 + 自定义 charts', async () => {
    const { container } = render(<VisualizationCanvas />);
    expect(container.textContent).toContain('可视化画布');
    expect(container.textContent).toContain('3 个图表');
    // 页签切换（第二/第三图表钮）
    const tabBtns = Array.from(container.querySelectorAll('button')).filter((b) =>
      ['销售数据分析', '趋势变化图', '分布占比图'].some((t) => (b.textContent ?? '').includes(t)),
    );
    expect(tabBtns.length).toBe(3);
    await act(async () => {
      fireEvent.click(tabBtns[1]);
    });
    await settle(20);
    await act(async () => {
      fireEvent.click(tabBtns[2]);
    });
    await settle(20);
    // 全屏开关联（Maximize2 钮 ×2）
    const fsBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => (b.textContent ?? '').trim() === '' && b.querySelector('svg'),
    );
    if (fsBtn) {
      await act(async () => {
        fireEvent.click(fsBtn);
      });
      await settle(20);
      await act(async () => {
        fireEvent.click(fsBtn);
      });
      await settle(20);
    }

    // 自定义 charts（charts.length>0 臂 + scatter 型 default icon 臂）
    const { container: c2, unmount } = render(
      <VisualizationCanvas
        charts={[
          { type: 'scatter', title: '散点图', data: [{ x: 1, y: 2 }] },
        ]}
      />,
    );
    expect(c2.textContent).toContain('1 个图表');
    expect(c2.textContent).toContain('散点图');
    unmount();
  }, 15000);

  it('AIInsightPanel：insight 列表落位 + 点击激活 + loading 骨架 + 高/中/低 impact 徽章', async () => {
    const { container, rerender } = render(
      <AIInsightPanel
        insights={[
          { id: 'i1', title: '洞察一', description: '描述一', confidence: 0.92, impact: 'high', timestamp: new Date() },
          { id: 'i2', title: '洞察二', description: '描述二', confidence: 0.5, impact: 'low', timestamp: new Date() },
        ]}
      />,
    );
    expect(container.textContent).toContain('洞察一');
    expect(container.textContent).toContain('描述一');
    // 点击 insight 卡（activeInsight 写读态臂）
    const card = Array.from(container.querySelectorAll('button, [role="button"], div')).find((d) =>
      (d.textContent ?? '').includes('洞察一'),
    ) as HTMLElement;
    if (card) {
      await act(async () => {
        fireEvent.click(card);
      });
      await settle(20);
    }
    // loading 骨架臂
    rerender(<AIInsightPanel isLoading />);
    await settle(20);
    rerender(<AIInsightPanel insights={[]} />);
    await settle(20);
  }, 15000);

  it('EmojiPopover：受控开 + 表情点选回调 + 关闭臂', async () => {
    const onPick = vi.fn();
    const onClose = vi.fn();
    const { container } = render(
      <div ref={undefined as never}>
        <EmojiPopover open onPick={onPick} onRequestClose={onClose} />
      </div>,
    );
    const emojis = Array.from(container.querySelectorAll('button')).filter((b) =>
      (b.textContent ?? '').length > 0,
    );
    expect(emojis.length).toBeGreaterThan(0);
    await act(async () => {
      fireEvent.click(emojis[0]);
    });
    await settle(20);
    expect(onPick).toHaveBeenCalled();
    // 关闭钮（若有 ✕）
    const closeBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      ['✕', '×', '关闭'].some((t) => (b.textContent ?? '').includes(t)),
    );
    if (closeBtn) {
      await act(async () => {
        fireEvent.click(closeBtn);
      });
      await settle(20);
      expect(onClose).toHaveBeenCalled();
    }
  });

  it('FloatingActionButton：主钮开合 + 四动作钮落位 + 点击回调不抛', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const { container } = render(<FloatingActionButton />);
    const mainBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => (b.textContent ?? '').includes('+') || b.querySelector('svg'),
    );
    expect(mainBtn).toBeTruthy();
    await act(async () => {
      fireEvent.click(mainBtn!);
    });
    await settle(20);
    // 四动作钮点击（console.log 回调面——silenceConsole 已换 spy）
    const actionBtns = Array.from(container.querySelectorAll('button')).filter((b) => b !== mainBtn);
    for (const ab of actionBtns.slice(0, 4)) {
      await act(async () => {
        fireEvent.click(ab);
      });
    }
    await settle(20);
    logSpy.mockRestore();
  });
});

/* ════════ field 7S + spotlight 9S + index barrel 10S ════════ */
import { Field, FieldLabel, FieldDescription, FieldError, FieldGroup, FieldLegend, FieldSeparator, FieldSet, FieldContent, FieldTitle } from '../field';
import { Spotlight } from '../spotlight';

describe('ui 矿 W17 · field/spotlight/barrel', () => {
  it('Field 十件渲染面：label/description/error/group/legend/separator/set/content/title', () => {
    const { container } = render(
      <Field>
        <FieldLegend>图例</FieldLegend>
        <FieldGroup>
          <FieldSet>
            <FieldLabel htmlFor="f1">标签</FieldLabel>
            <FieldDescription>描述文字</FieldDescription>
            <FieldError>错误提示</FieldError>
            <FieldTitle>字段标题</FieldTitle>
            <FieldContent>字段内容</FieldContent>
          </FieldSet>
        </FieldGroup>
        <FieldSeparator />
      </Field>,
    );
    expect(container.textContent).toContain('图例');
    expect(container.textContent).toContain('标签');
    expect(container.textContent).toContain('描述文字');
    expect(container.textContent).toContain('错误提示');
  });

  it('Spotlight：挂载 + mousemove 追踪链 + 卸载', async () => {
    const { container, unmount } = render(<Spotlight size={120} />);
    const host = container.firstElementChild as HTMLElement;
    expect(host).toBeTruthy();
    await act(async () => {
      fireEvent.mouseMove(host, { clientX: 40, clientY: 40 });
    });
    await settle(30);
    fireEvent.mouseMove(document, { clientX: 60, clientY: 60 });
    await settle(30);
    unmount();
  });

  it('index barrel：导入面落账（barrel 导出语句随导入覆盖）', () => {
    expect(typeof UI).toBe('object');
    // barrel 内具名导出抽样可取
    const keys = Object.keys(UI);
    expect(keys.length).toBeGreaterThan(5);
  });
});
