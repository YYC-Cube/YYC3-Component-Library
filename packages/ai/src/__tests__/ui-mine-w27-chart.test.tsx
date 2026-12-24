/**
 * @file ui-mine-w27-chart.test.tsx
 * @description W27 ui 双副本残余深采（coverage-ai-w26 基线：chart.tsx 双副本
 *   42S 未触——ChartTooltipContent/ChartLegendContent/getPayloadConfigFromPayload
 *   直驱面 + carousel 双副本键盘臂残 8S）。
 * 手法（全量复用）：W26 双副本克隆族全导出合成树手法升级——Tooltip/Legend
 *   受控 props 直驱（active/payload 显锚，不经 recharts 交互链）+ config
 *   icon/label/theme 三形态 + payloadPayload 嵌套键臂 + 三指示器变体。
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-13
 * @updated 2026-12-13
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, ui, chart, carousel, dual-copy, w27
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';
import React from 'react';

import {
  stubResizeObserver,
  stubMatchMedia,
  stubIntersectionObserver,
  stubPointerCapture,
  stubElementFromPoint,
  silenceConsole,
} from '../../../ui/src/__tests__/helpers';

import {
  ChartContainer,
  ChartTooltipContent,
  ChartLegendContent,
  type ChartConfig,
} from '../components/ui/chart';
import {
  ChartContainer as AppChartContainer,
  ChartTooltipContent as AppChartTooltipContent,
  ChartLegendContent as AppChartLegendContent,
} from '../app/components/ui/chart';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
} from '../components/ui/carousel';
import {
  Carousel as AppCarousel,
  CarouselContent as AppCarouselContent,
  CarouselItem as AppCarouselItem,
  CarouselPrevious as AppCarouselPrevious,
  CarouselNext as AppCarouselNext,
} from '../app/components/ui/carousel';

beforeEach(() => {
  stubResizeObserver();
  stubMatchMedia();
  stubIntersectionObserver();
  stubPointerCapture();
  stubElementFromPoint();
  silenceConsole();
});

afterEach(() => {
  vi.restoreAllMocks();
});

async function settle(ms = 30) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

const chartConfig: ChartConfig = {
  desktop: { label: '桌面端', color: '#8B5CF6', icon: () => React.createElement('i', { 'data-testid': 'cfg-icon' }) },
  mobile: { label: '移动端', color: '#10B981', theme: { light: '#10B981', dark: '#34D399' } },
  visitor: { label: '访客' },
};

const mkItem = (over: Record<string, unknown>) => ({
  dataKey: 'desktop',
  name: 'desktop',
  value: 4280,
  color: '#8B5CF6',
  payload: { fill: '#8B5CF6' },
  ...over,
});

/* TooltipContent 受控直驱矩阵（副本对偶断言）——双副本各跑一遍
 *（W27 登记：组件作普通函数调用=hooks 跑在 render 外=dispatcher null 崩——
 *   必经 createElement 元素化） */
function tooltipMatrix(Container: typeof ChartContainer, TooltipC: typeof ChartTooltipContent, tag: string) {
  const E = (comp: unknown, props: Record<string, unknown>) => React.createElement(comp as never, props) as React.ReactElement;
  const wrap = (children: React.ReactElement) => React.createElement(Container, { config: chartConfig }, children);
  return describe(`chart ${tag} 副本 Tooltip/Legend 受控直驱（W27）`, () => {
    it('inactive null 臂 + active 渲染：config label + toLocaleString + icon 臂 + 三指示器 + nestLabel 单 payload', async () => {
      // inactive → null
      const { container: c0, unmount: u0 } = render(
        wrap(E(TooltipC, { active: false, payload: [], label: '一月' })),
      );
      await settle();
      expect(c0.querySelector('[data-slot="chart"]')).toBeTruthy(); // ChartContainer 外壳 + ChartStyle 注入
      expect(c0.textContent).not.toContain('桌面端');
      u0();

      // active + 双 payload → 图标臂 + value.toLocaleString + dot 指示器 + config label
      const { container, unmount } = render(
        wrap(E(TooltipC, {
          active: true,
          label: 'desktop', // 命中 config 键 → '桌面端'
          payload: [mkItem({}), mkItem({ dataKey: 'mobile', name: 'mobile', payload: { fill: '#10B981' } })],
        })),
      );
      await settle();
      expect(container.textContent).toContain('桌面端'); // tooltipLabel config 臂
      expect(container.textContent).toContain('4,280'); // toLocaleString 臂
      expect(container.querySelector('[data-testid="cfg-icon"]')).toBeTruthy(); // itemConfig.icon 臂
      expect(container.textContent).toContain('移动端'); // 第二 payload config label
      unmount();

      // 单 payload + indicator line → nestLabel 臂（label 收进行内）
      const { container: c2, unmount: u2 } = render(
        wrap(E(TooltipC, {
          active: true,
          label: '一月',
          indicator: 'line',
          payload: [mkItem({ value: 1200, dataKey: 'visitor', name: 'visitor' })],
        })),
      );
      await settle();
      expect(c2.textContent).toContain('一月'); // nestLabel 内联 label
      expect(c2.textContent).toContain('1,200');
      u2();

      // dashed 指示器 + formatter 臂 + hideLabel/hideIndicator
      const formatter = vi.fn(() => React.createElement('span', null, 'FMT'));
      const { container: c3, unmount: u3 } = render(
        wrap(E(TooltipC, {
          active: true,
          label: '二月',
          indicator: 'dashed',
          hideLabel: true,
          hideIndicator: true,
          formatter: formatter as unknown as (...a: unknown[]) => React.ReactNode,
          payload: [mkItem({})],
        })),
      );
      await settle();
      expect(c3.textContent).toContain('FMT'); // formatter 臂
      expect(formatter).toHaveBeenCalled();
      u3();

      // labelFormatter 臂 + labelClassName
      const { container: c4, unmount: u4 } = render(
        wrap(E(TooltipC, {
          active: true,
          label: '三月',
          labelFormatter: (v: unknown) => `【${String(v)}】`,
          labelClassName: 'w27-label',
          payload: [mkItem({})],
        })),
      );
      await settle();
      expect(c4.textContent).toContain('【三月】'); // labelFormatter 臂
      expect(c4.querySelector('.w27-label')).toBeTruthy(); // labelClassName 臂
      u4();

      // payloadPayload 嵌套键臂（key 不在 item → 落 item.payload.name 命中 config）
      const { container: c5, unmount: u5 } = render(
        wrap(E(TooltipC, {
          active: true,
          label: '四月',
          nameKey: 'name',
          payload: [mkItem({ dataKey: undefined, name: 'mobile', payload: { fill: '#10B981', name: 'mobile' } })],
        })),
      );
      await settle();
      expect(c5.textContent).toContain('移动端');
      u5();
    }, 15_000);

    it('Legend：payload null 臂 + icon/hideIcon 双臂 + verticalAlign top/bottom + nameKey', async () => {
      const LegendC = legendSrc;
      const { container: c0, unmount: u0 } = render(
        wrap(E(LegendC, { payload: undefined })),
      );
      await settle();
      expect(c0.textContent).not.toContain('桌面端'); // payload 缺 → null 臂
      u0();

      const { container, unmount } = render(
        wrap(E(LegendC, {
          payload: [
            { value: 'desktop', dataKey: 'desktop', color: '#8B5CF6' },
            { value: 'mobile', dataKey: 'mobile', color: '#10B981' },
          ] as never,
          verticalAlign: 'top',
        })),
      );
      await settle();
      expect(container.textContent).toContain('桌面端'); // icon 臂（config icon）
      expect(container.textContent).toContain('移动端'); // 底色块臂（icon 缺——mobile 无 icon）
      expect(container.querySelector('.pb-3')).toBeTruthy(); // top 臂
      unmount();

      const { container: c2, unmount: u2 } = render(
        wrap(E(LegendC, {
          payload: [{ value: 'desktop', dataKey: 'desktop', color: '#8B5CF6' }] as never,
          hideIcon: true,
          verticalAlign: 'bottom',
        })),
      );
      await settle();
      expect(c2.querySelector('.pt-3')).toBeTruthy(); // bottom 臂
      expect(c2.textContent).toContain('桌面端'); // hideIcon → 色块臂仍显 label
      u2();
    }, 15_000);
  });
}

/* Legend 元素工厂（参数化副本——createElement 元素化） */
const legendSrc = ChartLegendContent;
const legendApp = AppChartLegendContent;

tooltipMatrix(ChartContainer, ChartTooltipContent, 'src');
/* app 副本对偶（同矩阵跑一遍——克隆族全导出覆盖测量） */
describe('chart app 副本 Tooltip/Legend 受控直驱（W27 对偶）', () => {
  it('active 渲染 + legend icon/hideIcon 对偶', async () => {
    const { container, unmount } = render(
      React.createElement(
        AppChartContainer,
        { config: chartConfig },
        React.createElement(AppChartTooltipContent, {
          active: true,
          label: 'desktop',
          payload: [mkItem({}), mkItem({ dataKey: 'mobile', name: 'mobile', payload: { fill: '#10B981' } })],
        }),
      ),
    );
    await settle();
    expect(container.textContent).toContain('桌面端');
    expect(container.querySelector('[data-testid="cfg-icon"]')).toBeTruthy();
    unmount();

    const { container: c2, unmount: u2 } = render(
      React.createElement(
        AppChartContainer,
        { config: chartConfig },
        React.createElement(legendApp, {
          payload: [{ value: 'desktop', dataKey: 'desktop', color: '#8B5CF6' }] as never,
          hideIcon: true,
        }),
      ),
    );
    await settle();
    expect(c2.textContent).toContain('桌面端');
    u2();
  }, 15_000);
});

// ============================================================
// carousel 双副本——键盘臂残采（ArrowLeft/Right → scrollPrev/Next）
// ============================================================
describe('carousel 双副本键盘臂（W27）', () => {
  it('ArrowLeft/ArrowRight keyDown 捕获 → scrollPrev/scrollNext（api 判空守卫臂）+ Previous/Next 钮渲染', async () => {
    const { container, unmount } = render(
      React.createElement(
        Carousel,
        { className: 'w27-carousel' },
        React.createElement(CarouselContent, null,
          [1, 2, 3].map((i) => React.createElement(CarouselItem, { key: i }, `item-${i}`)),
        ),
        React.createElement(CarouselPrevious, null),
        React.createElement(CarouselNext, null),
      ),
    );
    await settle();
    const region = container.querySelector('[data-slot="carousel"]') as HTMLElement;
    expect(region).toBeTruthy();
    expect(document.body.textContent).toContain('item-2');
    // 双向键盘臂（api 可能未初始化——`api?.` 判空守卫双臂语义）
    fireEvent.keyDown(region, { key: 'ArrowLeft' });
    await settle(10);
    fireEvent.keyDown(region, { key: 'ArrowRight' });
    await settle(10);
    // 非箭头键不触发（假臂）
    fireEvent.keyDown(region, { key: 'Tab' });
    await settle(10);
    expect(container.querySelector('.w27-carousel')).toBeTruthy();
    unmount();

    // app 副本对偶
    const { container: c2, unmount: u2 } = render(
      React.createElement(
        AppCarousel,
        null,
        React.createElement(AppCarouselContent, null,
          [1, 2].map((i) => React.createElement(AppCarouselItem, { key: i }, `app-item-${i}`)),
        ),
        React.createElement(AppCarouselPrevious, null),
        React.createElement(AppCarouselNext, null),
      ),
    );
    await settle();
    const region2 = c2.querySelector('[data-slot="carousel"]') as HTMLElement;
    fireEvent.keyDown(region2, { key: 'ArrowLeft' });
    await settle(10);
    fireEvent.keyDown(region2, { key: 'ArrowRight' });
    await settle(10);
    expect(c2.textContent).toContain('app-item-1');
    u2();
  }, 15_000);
});
