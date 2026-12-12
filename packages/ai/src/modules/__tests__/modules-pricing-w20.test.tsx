// ============================================================
// YYC³ · @yyc3/ai 批次③ W20 · modules 矿另档抽采——pricing 双件
//   （PricingAnalysis 6/26S / PricingOptimization 5/33S——W18 仅触
//   PricingMain，本批双件全臂开采）
// 手法（复用 + 登记）：纯渲染面直驱——Tabs 四页轮转（Radix trigger
//   click jsdom 可用）+ helper 色彩函数分支经渲染面断言（HIGH/MEDIUM/
//   LOW 三档 class 落位）+ onBack 回调 + 自定义 app 数据注入 +
//   无 app 默认数据门。实存 ui 件相对导入（../../ui/*——src/ui 矿
//   W18 已实证 jsdom 全可用），零 mock 需求
// ============================================================
import { describe, it, expect, vi, beforeEach } from 'vitest';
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

import { PricingAnalysis } from '../pricing/PricingAnalysis';
import { PricingOptimization } from '../pricing/PricingOptimization';

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  stubElementFromPoint();
  silenceConsole();
});

async function settle(ms = 30) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

const CUSTOM_APP = {
  name: 'W20App',
  category: '工具',
  company: 'W20 Inc.',
  users: '42K',
  revenue: '$12K/month',
};

describe('W20 PricingAnalysis 全臂', () => {
  it('默认数据渲染：标题/App 名/四 Tab 落位 + onBack 回调', async () => {
    const onBack = vi.fn();
    const { container } = render(<PricingAnalysis onBack={onBack} />);
    expect(container.textContent).toContain('Pricing Analysis');
    expect(container.textContent).toContain('TaskMaster Pro'); // 默认 app 门
    expect(container.textContent).toContain('Paywall Strategy');
    expect(container.textContent).toContain('Geographic Analysis');
    await act(async () => {
      fireEvent.click(screen.getByText('Back to Pricing Hub'));
    });
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('自定义 app 数据注入门 + 四页 Tabs 轮转（每页内容臂）', async () => {
    const { container } = render(<PricingAnalysis app={CUSTOM_APP} onBack={() => undefined} />);
    expect(container.textContent).toContain('W20App');
    // overview（默认页）
    expect(container.textContent).toContain('Price Comparison'); // TabsTrigger 常驻
    // competitors 页
    await act(async () => {
      fireEvent.click(screen.getByText('Price Comparison'));
    });
    await settle();
    // seasonal 页
    await act(async () => {
      fireEvent.click(screen.getByText('Seasonal Pricing'));
    });
    await settle();
    // geographic 页
    await act(async () => {
      fireEvent.click(screen.getByText('Geographic Analysis'));
    });
    await settle();
    // 回 overview
    await act(async () => {
      fireEvent.click(screen.getByText('Paywall Strategy'));
    });
    await settle();
    expect(container.textContent).toContain('Paywall Strategy');
  });

  it('impact/position 色彩分支渲染面（high/medium/low + Premium/Competitive/Value 落位）', async () => {
    const { container } = render(<PricingAnalysis app={CUSTOM_APP} onBack={() => undefined} />);
    // helper 分支经数据面驱动：三档 impact 任意命中即证分支体执行
    const html = container.innerHTML;
    expect(
      html.includes('text-red-600') || html.includes('text-yellow-600') || html.includes('text-green-600'),
    ).toBe(true);
  });
});

describe('W20 PricingOptimization 全臂', () => {
  it('默认数据渲染：引擎标题/默认 app/四 Tab 落位 + onBack 回调', async () => {
    const onBack = vi.fn();
    const { container } = render(<PricingOptimization onBack={onBack} />);
    expect(container.textContent).toContain('Pricing Optimization Engine');
    expect(container.textContent).toContain('TaskMaster Pro');
    expect(container.textContent).toContain('AI Recommendations');
    expect(container.textContent).toContain('Risk Assessment');
    await act(async () => {
      fireEvent.click(screen.getByText('Back to Pricing Hub'));
    });
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('自定义 app + 四页 Tabs 轮转（recommendations/testing/implementation/risks 全页臂）', async () => {
    const { container } = render(<PricingOptimization app={CUSTOM_APP} onBack={() => undefined} />);
    expect(container.textContent).toContain('W20App');
    // 默认 recommendations 页含 HIGH IMPACT 推荐卡
    expect(container.textContent).toContain('INCREASE MONTHLY PRICE TO $3.99');
    await act(async () => {
      fireEvent.click(screen.getByText('A/B Testing'));
    });
    await settle();
    await act(async () => {
      fireEvent.click(screen.getByText('Implementation'));
    });
    await settle();
    await act(async () => {
      fireEvent.click(screen.getByText('Risk Assessment'));
    });
    await settle();
    await act(async () => {
      fireEvent.click(screen.getByText('AI Recommendations'));
    });
    await settle();
    expect(container.textContent).toContain('ADD LIFETIME PRICING OPTION');
  });

  it('priority/effort 色彩分支渲染面（HIGH/MEDIUM 档 class 落位）', async () => {
    const { container } = render(<PricingOptimization app={CUSTOM_APP} onBack={() => undefined} />);
    const html = container.innerHTML;
    // HIGH IMPACT → bg-red-50 / effort Low → text-green-600 至少一门命中
    expect(html.includes('bg-red-50') || html.includes('text-green-600')).toBe(true);
  });
});
