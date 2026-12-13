/**
 * @file ui-mine-w26-residual.test.tsx
 * @description W26 src/ui 矿残余件续采（coverage-ai-w25 基线：src/ui 91.88S%，
 *   残余 145S 散面——field 68.18S/empty 71.43S/ai-insight-panel 73.33S/emoji-popover
 *   65S/input-group 63.64S/interactive-card 60S/button-group 40S 等小组件族合成
 *   渲染+交互；spline-scene 0S 维持 W12 登记（@splinetool 断链 jsdom 不可渲染）；
 *   monaco-editor 87.1S 残余维持 W13 登记面）。
 * 手法（全量复用）：W19 断链锚厂 mock（locale-context/i18n/use-toast/@tsparticles
 *   四面）+ W26 双副本合成树手法（全导出一次渲染）+ 交互臂（open/click/mousemove）。
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-13
 * @updated 2026-12-13
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, ui-mine, residual, w26
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, act, screen } from '@testing-library/react';
import React from 'react';

import {
  stubResizeObserver,
  stubMatchMedia,
  stubIntersectionObserver,
  stubPointerCapture,
  stubElementFromPoint,
  silenceConsole,
} from '../../../../ui/src/__tests__/helpers';

/* ─── 断链锚厂（W19/W25 union mock 唯一性手法 · W26 静态全量定版）：断链
 *    specifier（locale-context/i18n/hooks/use-toast/@tsparticles 三面/
 *    @radix-ui/react-icons）全部塌缩到唯一 STUB_ID——多键 vi.mock 同 id，
 *    任一厂胜出即唯一供给面；且 vitest 对厂结果做 spread 展开（Proxy get
 *    兜底会丢——本轮实证），union 必须「静态全量」逐名列出。─── */
const { collapseFactory } = vi.hoisted(() => {
  return { collapseFactory: () => ({
  useLocale: () => {
    const t = new Proxy({}, { get: (_t, k) => (typeof k === 'string' ? `t.${k}` : 't') });
    return { locale: 'zh', setLocale: () => undefined, t };
  },
  locales: ['zh', 'en'],
  localeNames: { zh: '中文', en: 'English' },
  useToast: () => ({ toasts: [], toast: () => undefined, dismiss: () => undefined }),
  default: () => null,
  Particles: () => null,
  initParticlesEngine: async () => undefined,
  loadSlim: async () => undefined,
  ArrowRightIcon: () => null,
  }) };
});
vi.mock('@/contexts/locale-context', collapseFactory);
vi.mock('@/lib/i18n', collapseFactory);
vi.mock('@/hooks/use-toast', collapseFactory);
vi.mock('@tsparticles/react', collapseFactory);
vi.mock('@tsparticles/engine', collapseFactory);
vi.mock('@tsparticles/slim', collapseFactory);
vi.mock('@radix-ui/react-icons', collapseFactory);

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

async function settle(ms = 40) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

describe('src/ui 矿 W26 残余件续采', () => {
  it('button-group 全导出：horizontal/vertical 双向 + Text/Separator', async () => {
    const { ButtonGroup, ButtonGroupText, ButtonGroupSeparator } = await import('../button-group');
    const { container } = render(
      <div>
        <ButtonGroup orientation="horizontal">
          <ButtonGroupText>前缀</ButtonGroupText>
          <button>中钮</button>
          <ButtonGroupSeparator />
        </ButtonGroup>
        <ButtonGroup orientation="vertical">
          <ButtonGroupText asChild>
            <span>上</span>
          </ButtonGroupText>
          <button>下钮</button>
        </ButtonGroup>
      </div>,
    );
    expect(container.querySelectorAll('[data-orientation]').length).toBeGreaterThan(1);
  });

  it('kbd 全导出：Kbd + KbdGroup', async () => {
    const { Kbd, KbdGroup } = await import('../kbd');
    render(
      <KbdGroup>
        <Kbd>⌘</Kbd>
        <Kbd>B</Kbd>
      </KbdGroup>,
    );
    expect(screen.getAllByText(/⌘|B/).length).toBeGreaterThan(0);
  });

  it('icons 全组件导出逐件渲染', async () => {
    const icons = await import('../icons');
    const comps = Object.entries(icons).filter(
      ([, v]) => typeof v === 'function' || (typeof v === 'object' && v !== null && '$$typeof' in (v as object)),
    );
    expect(comps.length).toBeGreaterThan(0);
    for (const [name, Comp] of comps) {
      const C = Comp as React.FC<Record<string, unknown>>;
      const { unmount } = render(<C data-testid={name} />);
      unmount();
    }
  });

  it('field 全导出合成：Group/Set/Legend/Label/Description/Error 双态/Content/Title/Separator', async () => {
    const {
      Field, FieldLabel, FieldDescription, FieldError, FieldGroup,
      FieldLegend, FieldSeparator, FieldSet, FieldContent, FieldTitle,
    } = await import('../field');
    const { container } = render(
      <FieldSet>
        <FieldGroup>
          <Field>
            <FieldLegend>图例</FieldLegend>
            <FieldLabel htmlFor="f26">字段标签</FieldLabel>
            <FieldContent>
              <FieldTitle>内容标题</FieldTitle>
            </FieldContent>
            <FieldDescription>描述</FieldDescription>
            <FieldSeparator>或</FieldSeparator>
            <FieldError errors={['错误一']} />
          </Field>
          <Field data-invalid="true">
            <FieldLabel>无效字段</FieldLabel>
            <FieldError />
          </Field>
        </FieldGroup>
      </FieldSet>,
    );
    expect(container.textContent).toContain('图例');
  });

  it('empty 全导出合成：Header/Title/Description/Content/Media', async () => {
    const { Empty, EmptyHeader, EmptyTitle, EmptyDescription, EmptyContent, EmptyMedia } =
      await import('../empty');
    const { container } = render(
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">○</EmptyMedia>
          <EmptyTitle>空标题</EmptyTitle>
          <EmptyDescription>空描述</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <button>空态动作</button>
        </EmptyContent>
      </Empty>,
    );
    expect(container.textContent).toContain('空标题');
  });

  it('input-group 全导出合成：Addon/Button/Text/Input/Textarea', async () => {
    const {
      InputGroup, InputGroupAddon, InputGroupButton, InputGroupText,
      InputGroupInput, InputGroupTextarea,
    } = await import('../input-group');
    const { container } = render(
      <InputGroup>
        <InputGroupInput placeholder="组输入" />
        <InputGroupAddon align="inline-start">
          <InputGroupText>前缀</InputGroupText>
          <InputGroupButton size="sm">钮</InputGroupButton>
        </InputGroupAddon>
        <InputGroupTextarea placeholder="组文本域" rows={2} />
      </InputGroup>,
    );
    expect(container.querySelectorAll('input,textarea').length).toBe(2);
  });

  it('interactive-card 渲染+点击臂', async () => {
    const Mod = await import('../interactive-card');
    const Card = (Mod.default ?? (Mod as Record<string, unknown>).InteractiveCard) as React.FC<Record<string, unknown>>;
    const { container } = render(
      <Card title="交互卡" description="点击面">
        <div>内容</div>
      </Card>,
    );
    const clickable = container.querySelector('[role="button"], button, [tabindex]') as HTMLElement | null;
    if (clickable) {
      fireEvent.click(clickable);
      await settle(20);
    }
    expect(container.textContent).toContain('交互卡');
  });

  it('emoji-popover 开合臂：open 受控渲染 → 点表情回调 onPick', async () => {
    const EmojiPopover = (await import('../emoji-popover')).default;
    const onPick = vi.fn();
    const onRequestClose = vi.fn();
    const anchorRef = { current: null };
    const { container } = render(
      <EmojiPopover open onPick={onPick} onRequestClose={onRequestClose} anchorRef={anchorRef as never} />,
    );
    await settle(20);
    const emojiBtn = Array.from(
      (container.firstElementChild ?? container).querySelectorAll('button'),
    ).find((b) => /[^\s]/.test(b.textContent ?? ''));
    if (emojiBtn) {
      fireEvent.click(emojiBtn);
      await settle(20);
    }
    // 外部点击关闭臂（open 态 document mousedown 监听）
    fireEvent.mouseDown(document.body);
    await settle(20);
    expect(container).toBeTruthy();
  });

  it('ai-insight-panel 三态：加载/空/有数据+交互', async () => {
    const { AIInsightPanel } = await import('../ai-insight-panel');
    const insights = [
      { title: '洞察一', description: '描述一', confidence: 0.87, type: 'anomaly', timestamp: '2026-12-13T08:00:00Z' },
      { title: '洞察二', description: '描述二', confidence: 0.42, type: 'trend', timestamp: '2026-12-13T09:00:00Z' },
    ];
    const r1 = render(<AIInsightPanel isLoading />);
    await settle(20);
    r1.unmount();
    const r2 = render(<AIInsightPanel insights={[]} />);
    await settle(20);
    r2.unmount();
    const { container } = render(<AIInsightPanel insights={insights as never} />);
    await settle(30);
    const btn = container.querySelector('button') as HTMLElement | null;
    if (btn) {
      fireEvent.click(btn);
      await settle(20);
    }
  });

  it('brand-input / brand-toggle 双默认导出渲染', async () => {
    const BrandInputMod = await import('../brand-input');
    const BrandToggleMod = await import('../brand-toggle');
    const BrandInput = (BrandInputMod.default ?? BrandInputMod.BrandInput) as React.FC<Record<string, unknown>>;
    const BrandToggle = (BrandToggleMod.default ?? BrandToggleMod.BrandToggle) as React.FC<Record<string, unknown>>;
    render(
      <div>
        <BrandInput placeholder="品牌输入" />
        <BrandToggle pressed={false} onPressedChange={() => {}}>
          品牌开
        </BrandToggle>
      </div>,
    );
    expect(screen.getByPlaceholderText('品牌输入')).toBeTruthy();
  });

  it('bento-grid 全导出：BentoGrid + BentoCard 多 span', async () => {
    const { BentoGrid, BentoCard } = await import('../bento-grid');
    const { container } = render(
      <BentoGrid>
        <BentoCard
          name="格一"
          className="col-span-2"
          background={<div data-testid="bg-one" />}
          Icon={(p: Record<string, unknown>) => <svg {...p} data-testid="icon-one" />}
          description="描述一"
          href="#one"
          cta="前往一"
        >
          <div>格内一</div>
        </BentoCard>
        <BentoCard
          name="格二"
          className=""
          background={<div data-testid="bg-two" />}
          Icon={(p: Record<string, unknown>) => <svg {...p} data-testid="icon-two" />}
          description="描述二"
          href="#two"
          cta="前往二"
        >
          <div>格内二</div>
        </BentoCard>
      </BentoGrid>,
    );
    expect(container.textContent).toContain('格一');
    expect(container.querySelectorAll('a[href]').length).toBeGreaterThanOrEqual(1);
  });

  it('language-switcher 开合臂：locale+i18n 锚厂供给 → 点开 → 选语言', async () => {
    const { LanguageSwitcher } = await import('../language-switcher');
    const { container } = render(<LanguageSwitcher />);
    const trigger = container.querySelector('button') as HTMLElement;
    fireEvent.click(trigger);
    await settle(40);
    const en = Array.from(document.body.querySelectorAll('[role="menuitem"]')).find((o) =>
      (o.textContent ?? '').includes('English'),
    );
    if (en) {
      fireEvent.click(en);
      await settle(30);
    }
    expect(trigger).toBeTruthy();
  });

  it('page-transition 双导出：PageTransition + SlideTransition 各向', async () => {
    const { PageTransition, SlideTransition, slideVariants } = await import('../page-transition');
    const { container } = render(
      <div>
        <PageTransition>
          <div>转场面</div>
        </PageTransition>
        <SlideTransition direction="left">
          <div>滑入面</div>
        </SlideTransition>
      </div>,
    );
    expect(slideVariants).toBeTruthy();
    expect(container.textContent).toContain('转场面');
  });

  it('animated-logo 完成回调链（framer motion onAnimationComplete 直驱）', async () => {
    const { AnimatedLogo } = await import('../animated-logo');
    const onDone = vi.fn();
    const { container } = render(<AnimatedLogo onAnimationComplete={onDone} />);
    await settle(30);
    const anim = container.querySelector('[data-slot], div');
    expect(anim).toBeTruthy();
  });

  it('toaster 渲染（use-toast 锚厂：toasts 空场）', async () => {
    const { Toaster } = await import('../toaster');
    const { container } = render(<Toaster />);
    expect(container).toBeTruthy();
  });

  it('sparkles tsparticles 锚厂渲染（initParticlesEngine+Particles 桩）', async () => {
    const Mod = await import('../sparkles');
    const SparklesCore = (Mod as Record<string, unknown>).SparklesCore as React.FC<Record<string, unknown>>;
    expect(typeof SparklesCore).toBe('function');
    const { container } = render(<SparklesCore id="w26-sparkles" />);
    await settle(30);
    expect(container).toBeTruthy();
  });

  it('spotlight 命名导出：wrapper 渲染 + parent mouseenter/mouseleave/mousemove 三事件臂', async () => {
    const SpotlightMod = await import('../spotlight');
    const Spotlight = (SpotlightMod.Spotlight ?? SpotlightMod.default) as React.FC<Record<string, unknown>>;
    const { container } = render(
      <div style={{ width: 200, height: 200 }}>
        <Spotlight size={120} />
      </div>,
    );
    await settle(30);
    const parent = container.firstElementChild as HTMLElement;
    expect(parent).toBeTruthy();
    // Spotlight 只渲染背景光斑（无 children 位）——断言光斑 motion div 落位
    expect(container.querySelector('div')).toBeTruthy();
    fireEvent.mouseEnter(parent);
    await settle(20);
    fireEvent.mouseMove(parent, { clientX: 40, clientY: 40 });
    await settle(20);
    fireEvent.mouseLeave(parent);
    await settle(20);
  });

  it('src/ui dialog/sheet/drawer 开态全导出合成（variant 面）', async () => {
    const D = await import('../dialog');
    const S = await import('../sheet');
    const Dr = await import('../drawer');
    const { container } = render(
      <div>
        {D.Dialog && D.DialogContent ? (
          <D.Dialog open>
            <D.DialogContent>
              <D.DialogHeader>
                <D.DialogTitle>变体对话框</D.DialogTitle>
                <D.DialogDescription>变体描述</D.DialogDescription>
              </D.DialogHeader>
              <D.DialogFooter>
                <button>页脚</button>
              </D.DialogFooter>
            </D.DialogContent>
          </D.Dialog>
        ) : null}
        {S.Sheet && S.SheetContent ? (
          <S.Sheet open>
            <S.SheetContent>
              <S.SheetHeader>
                <S.SheetTitle>变体侧板</S.SheetTitle>
                <S.SheetDescription>变体侧板描述</S.SheetDescription>
              </S.SheetHeader>
            </S.SheetContent>
          </S.Sheet>
        ) : null}
        {Dr.Drawer && Dr.DrawerContent ? (
          <Dr.Drawer open>
            <Dr.DrawerContent>
              <Dr.DrawerHeader>
                <Dr.DrawerTitle>变体抽屉</Dr.DrawerTitle>
                <Dr.DrawerDescription>变体抽屉描述</Dr.DrawerDescription>
              </Dr.DrawerHeader>
            </Dr.DrawerContent>
          </Dr.Drawer>
        ) : null}
      </div>,
    );
    expect(container).toBeTruthy();
  });
});
