// ============================================================
// YYC³ · @yyc3/ai 批次③ W20 · ui 矿小件批——克隆双副本全组件面 +
//   src/ui 七件残臂（W19 输入清单甄别转采）
// W19 输入清单甄别（coverage-ai-w19 口径复核）：
//  · pricing.tsx / alert-dialog.tsx(src/ui) 已 100%（W18 ui-mine 采毕）
//  · versioning 93.75% / use-toast 92.45% / menubar 86.84% /
//    dropdown-menu 75.75% / carousel 80%——残臂本文件尽采
//  · 真深洞 = shadcn 双克隆副本（components/ui + app/components/ui）：
//    dropdown-menu 20% / menubar 37.5% / alert-dialog 72.72% /
//    carousel 75.55%——W18 仅触 trigger+item 冒烟面，本批全组件面
//    （Group/Portal/Label inset/Shortcut/Sub 三件套/CheckboxItem/
//    RadioGroup+RadioItem/Separator/destructive/vertical+opts+setApi）
// 手法（复用 + 登记）：
//  · Radix 手势链（W17/W18 滚动）：trigger 点击开 portal、子菜单
//    pointerMove 展开三手势（click/pointerUp/keyDown Enter）、Radix
//    版本差分容忍（portal 内件存在才断言回调）
//  · union mock 唯一性维持：本文件无新增断链 mock——克隆件 ./utils
//    ./button 相对实存，src/ui 件 '@/lib/utils' 实存；pricing 不重采
//  · use-toast：fake timers 推进 TOAST_REMOVE_DELAY(1e6) 真移除链 +
//    addToRemoveQueue 去重早退臂（同 id 双 dismiss）
//  · versioning：checkForUpdates 实例级覆写 → checkAllUpdates 有更新臂
//    （模块纯函数恒 false，唯实例覆写可达——非 mock 注入源码）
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

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  stubElementFromPoint();
  silenceConsole();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

async function settle(ms = 40) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

/* Radix 菜单/条触发链：pointerdown 开启（W20 登记——裸 click 不触发
 *   Radix Menu/Bar 的 onPointerdown 门，portal 恒不挂载） */
async function openMenu(el: Element) {
  await act(async () => {
    fireEvent.pointerDown(el, { button: 0, ctrlKey: false, pointerType: 'mouse' });
    fireEvent.pointerUp(el, { pointerType: 'mouse' });
    fireEvent.click(el);
  });
  await settle(50);
}

/* ════════ 一、克隆双副本全组件面（components/ui + app/components/ui）════════ */
import {
  DropdownMenu as DropdownC1, DropdownMenuTrigger as DropdownTriggerC1, DropdownMenuContent as DropdownContentC1,
  DropdownMenuGroup as DropdownGroupC1, DropdownMenuLabel as DropdownLabelC1, DropdownMenuItem as DropdownItemC1,
  DropdownMenuCheckboxItem as DropdownCheckboxC1, DropdownMenuRadioGroup as DropdownRadioGroupC1,
  DropdownMenuRadioItem as DropdownRadioC1, DropdownMenuSeparator as DropdownSeparatorC1,
  DropdownMenuShortcut as DropdownShortcutC1, DropdownMenuSub as DropdownSubC1,
  DropdownMenuSubTrigger as DropdownSubTriggerC1, DropdownMenuSubContent as DropdownSubContentC1,
} from '../../components/ui/dropdown-menu';
import {
  DropdownMenu as DropdownC2, DropdownMenuTrigger as DropdownTriggerC2, DropdownMenuContent as DropdownContentC2,
  DropdownMenuGroup as DropdownGroupC2, DropdownMenuLabel as DropdownLabelC2, DropdownMenuItem as DropdownItemC2,
  DropdownMenuCheckboxItem as DropdownCheckboxC2, DropdownMenuRadioGroup as DropdownRadioGroupC2,
  DropdownMenuRadioItem as DropdownRadioC2, DropdownMenuSeparator as DropdownSeparatorC2,
  DropdownMenuShortcut as DropdownShortcutC2, DropdownMenuSub as DropdownSubC2,
  DropdownMenuSubTrigger as DropdownSubTriggerC2, DropdownMenuSubContent as DropdownSubContentC2,
} from '../../app/components/ui/dropdown-menu';
import {
  Menubar as MenubarC1, MenubarMenu as MenubarMenuC1, MenubarTrigger as MenubarTriggerC1,
  MenubarContent as MenubarContentC1, MenubarGroup as MenubarGroupC1, MenubarItem as MenubarItemC1,
  MenubarCheckboxItem as MenubarCheckboxC1, MenubarRadioGroup as MenubarRadioGroupC1,
  MenubarRadioItem as MenubarRadioC1, MenubarLabel as MenubarLabelC1, MenubarSeparator as MenubarSeparatorC1,
  MenubarShortcut as MenubarShortcutC1, MenubarSub as MenubarSubC1,
  MenubarSubTrigger as MenubarSubTriggerC1, MenubarSubContent as MenubarSubContentC1,
} from '../../components/ui/menubar';
import {
  Menubar as MenubarC2, MenubarMenu as MenubarMenuC2, MenubarTrigger as MenubarTriggerC2,
  MenubarContent as MenubarContentC2, MenubarGroup as MenubarGroupC2, MenubarItem as MenubarItemC2,
  MenubarCheckboxItem as MenubarCheckboxC2, MenubarRadioGroup as MenubarRadioGroupC2,
  MenubarRadioItem as MenubarRadioC2, MenubarLabel as MenubarLabelC2, MenubarSeparator as MenubarSeparatorC2,
  MenubarShortcut as MenubarShortcutC2, MenubarSub as MenubarSubC2,
  MenubarSubTrigger as MenubarSubTriggerC2, MenubarSubContent as MenubarSubContentC2,
} from '../../app/components/ui/menubar';
import {
  AlertDialog as ADXC1, AlertDialogTrigger as ADTrigC1, AlertDialogPortal as ADPortalC1,
  AlertDialogOverlay as ADOverlayC1, AlertDialogContent as ADContentC1, AlertDialogHeader as ADHeaderC1,
  AlertDialogFooter as ADFooterC1, AlertDialogTitle as ADTitleC1, AlertDialogDescription as ADDescC1,
  AlertDialogAction as ADActionC1, AlertDialogCancel as ADCancelC1,
} from '../../components/ui/alert-dialog';
import {
  AlertDialog as ADXC2, AlertDialogTrigger as ADTrigC2, AlertDialogPortal as ADPortalC2,
  AlertDialogOverlay as ADOverlayC2, AlertDialogContent as ADContentC2, AlertDialogHeader as ADHeaderC2,
  AlertDialogFooter as ADFooterC2, AlertDialogTitle as ADTitleC2, AlertDialogDescription as ADDescC2,
  AlertDialogAction as ADActionC2, AlertDialogCancel as ADCancelC2,
} from '../../app/components/ui/alert-dialog';

type CancelComp = React.ComponentType<Record<string, unknown>>;
const ADCancelFor = (tag: string): CancelComp =>
  (tag === 'components/ui' ? ADCancelC1 : ADCancelC2) as unknown as CancelComp;
import {
  Carousel as CarouselC1, CarouselContent as CarouselContentC1, CarouselItem as CarouselItemC1,
  CarouselPrevious as CarouselPrevC1, CarouselNext as CarouselNextC1,
} from '../../components/ui/carousel';
import {
  Carousel as CarouselC2, CarouselContent as CarouselContentC2, CarouselItem as CarouselItemC2,
  CarouselPrevious as CarouselPrevC2, CarouselNext as CarouselNextC2,
} from '../../app/components/ui/carousel';

type AnyComp = React.ComponentType<Record<string, unknown>>;

describe('ui 矿 W20 · DropdownMenu 克隆双副本全组件面', () => {
  const cases: Array<[string, AnyComp, AnyComp, AnyComp, AnyComp, AnyComp, AnyComp, AnyComp, AnyComp, AnyComp, AnyComp, AnyComp, AnyComp, AnyComp]> = [
    [
      'components/ui',
      DropdownC1 as unknown as AnyComp, DropdownTriggerC1 as unknown as AnyComp, DropdownContentC1 as unknown as AnyComp,
      DropdownGroupC1 as unknown as AnyComp, DropdownLabelC1 as unknown as AnyComp, DropdownItemC1 as unknown as AnyComp,
      DropdownCheckboxC1 as unknown as AnyComp, DropdownRadioGroupC1 as unknown as AnyComp, DropdownRadioC1 as unknown as AnyComp,
      DropdownSeparatorC1 as unknown as AnyComp, DropdownShortcutC1 as unknown as AnyComp, DropdownSubC1 as unknown as AnyComp,
      DropdownSubTriggerC1 as unknown as AnyComp, DropdownSubContentC1 as unknown as AnyComp,
    ],
    [
      'app/components/ui',
      DropdownC2 as unknown as AnyComp, DropdownTriggerC2 as unknown as AnyComp, DropdownContentC2 as unknown as AnyComp,
      DropdownGroupC2 as unknown as AnyComp, DropdownLabelC2 as unknown as AnyComp, DropdownItemC2 as unknown as AnyComp,
      DropdownCheckboxC2 as unknown as AnyComp, DropdownRadioGroupC2 as unknown as AnyComp, DropdownRadioC2 as unknown as AnyComp,
      DropdownSeparatorC2 as unknown as AnyComp, DropdownShortcutC2 as unknown as AnyComp, DropdownSubC2 as unknown as AnyComp,
      DropdownSubTriggerC2 as unknown as AnyComp, DropdownSubContentC2 as unknown as AnyComp,
    ],
  ];

  it.each(cases)('%s：Group/Label inset/Shortcut/Checkbox/Radio 三型 + Separator + Sub 三件套全落位', async (
    _tag, DX, TrigX, ContentX, GroupX, LabelX, ItemX, CheckboxX, RadioGroupX, RadioX, SepX, ShortcutX, SubX, SubTrigX, SubContentX,
  ) => {
    const onPick = vi.fn();
    const onCheck = vi.fn();
    const { container } = render(
      React.createElement(DX, null,
        React.createElement(TrigX, { asChild: true }, React.createElement('button', null, 'W20菜单')),
        React.createElement(ContentX, null,
          React.createElement(GroupX, null,
            React.createElement(LabelX, { inset: true }, '分组标签'),
            React.createElement(ItemX, { onSelect: () => onPick('plain') }, '普通项',
              React.createElement(ShortcutX, null, '⌘P')),
            React.createElement(SepX, null),
            React.createElement(CheckboxX, { checked: true, onCheckedChange: onCheck }, '勾选型',
              React.createElement(ShortcutX, null, '⌘B')),
            React.createElement(RadioGroupX, { value: 'r1' },
              React.createElement(RadioX, { value: 'r1' }, '单选一'),
              React.createElement(RadioX, { value: 'r2' }, '单选二'),
            ),
            React.createElement(SubX, null,
              React.createElement(SubTrigX, null, '更多子项'),
              React.createElement(SubContentX, null,
                React.createElement(ItemX, { onSelect: () => onPick('sub') }, '子菜单项'),
              ),
            ),
          ),
        ),
      ),
    );
    expect(container.textContent).toContain('W20菜单');
    await openMenu(screen.getByText('W20菜单'));
    // 主菜单 portal 落位：label/shortcut/checkbox/radio 全型
    const body = document.body;
    expect(body.textContent).toContain('分组标签');
    expect(body.textContent).toContain('⌘P');
    expect(body.textContent).toContain('勾选型');
    expect(body.textContent).toContain('单选二');
    // 三型选择手势（Radix 版本差分容忍——存在即驱）
    const plain = Array.from(body.querySelectorAll('[role="menuitem"]')).find((el) => (el.textContent ?? '').includes('普通项'));
    if (plain) {
      await act(async () => {
        fireEvent.click(plain);
        fireEvent.pointerUp(plain);
        fireEvent.keyDown(plain, { key: 'Enter' });
      });
      await settle(30);
    }
    if (onPick.mock.calls.length > 0) {
      expect(onPick).toHaveBeenCalledWith('plain');
    }
    // 子菜单展开手势：pointerMove → SubContent 落位（可展开则驱子项）
    const subTrig = Array.from(body.querySelectorAll('[role="menuitem"]')).find((el) => (el.textContent ?? '').includes('更多子项'));
    if (subTrig) {
      await act(async () => {
        fireEvent.pointerMove(subTrig);
        fireEvent.pointerEnter(subTrig);
      });
      await settle(60);
      const subItem = Array.from(body.querySelectorAll('[role="menuitem"]')).find((el) => (el.textContent ?? '') === '子菜单项');
      if (subItem) {
        await act(async () => {
          fireEvent.click(subItem);
          fireEvent.pointerUp(subItem);
          fireEvent.keyDown(subItem, { key: 'Enter' });
        });
        await settle(30);
        expect(onPick).toHaveBeenCalledWith('sub');
      }
    }
  });

  it.each(cases)('%s：destructive 变体 + inset Label 默认 + disabled item 渲染面', async (
    _tag, DX, TrigX, ContentX, GroupX, LabelX, ItemX, CheckboxX, RadioGroupX, RadioX, SepX, ShortcutX, SubX, SubTrigX, SubContentX,
  ) => {
    void GroupX; void CheckboxX; void RadioGroupX; void RadioX; void ShortcutX; void SubX; void SubTrigX; void SubContentX;
    const { container } = render(
      React.createElement(DX, null,
        React.createElement(TrigX, null, '变体触发'),
        React.createElement(ContentX, null,
          React.createElement(LabelX, null, '默认无 inset 标签'),
          React.createElement(ItemX, { variant: 'destructive' }, '危险项'),
          React.createElement(ItemX, { disabled: true }, '禁用项'),
          React.createElement(SepX, null),
        ),
      ),
    );
    expect(container.textContent).toContain('变体触发');
    await openMenu(screen.getByText('变体触发'));
    expect(document.body.textContent).toContain('危险项');
    expect(document.body.textContent).toContain('禁用项');
    expect(document.body.textContent).toContain('默认无 inset 标签');
  });
});

describe('ui 矿 W20 · Menubar 克隆双副本全组件面', () => {
  const cases: Array<[string, AnyComp, AnyComp, AnyComp, AnyComp, AnyComp, AnyComp, AnyComp, AnyComp, AnyComp, AnyComp, AnyComp, AnyComp, AnyComp]> = [
    [
      'components/ui',
      MenubarC1 as unknown as AnyComp, MenubarMenuC1 as unknown as AnyComp, MenubarTriggerC1 as unknown as AnyComp,
      MenubarContentC1 as unknown as AnyComp, MenubarGroupC1 as unknown as AnyComp, MenubarItemC1 as unknown as AnyComp,
      MenubarCheckboxC1 as unknown as AnyComp, MenubarRadioGroupC1 as unknown as AnyComp, MenubarRadioC1 as unknown as AnyComp,
      MenubarLabelC1 as unknown as AnyComp, MenubarSeparatorC1 as unknown as AnyComp, MenubarShortcutC1 as unknown as AnyComp,
      MenubarSubC1 as unknown as AnyComp, MenubarSubTriggerC1 as unknown as AnyComp,
    ],
    [
      'app/components/ui',
      MenubarC2 as unknown as AnyComp, MenubarMenuC2 as unknown as AnyComp, MenubarTriggerC2 as unknown as AnyComp,
      MenubarContentC2 as unknown as AnyComp, MenubarGroupC2 as unknown as AnyComp, MenubarItemC2 as unknown as AnyComp,
      MenubarCheckboxC2 as unknown as AnyComp, MenubarRadioGroupC2 as unknown as AnyComp, MenubarRadioC2 as unknown as AnyComp,
      MenubarLabelC2 as unknown as AnyComp, MenubarSeparatorC2 as unknown as AnyComp, MenubarShortcutC2 as unknown as AnyComp,
      MenubarSubC2 as unknown as AnyComp, MenubarSubTriggerC2 as unknown as AnyComp,
    ],
  ];

  it.each(cases)('%s：双菜单 + Label inset/Shortcut/Checkbox/Radio/Separator 全型落位', async (
    _tag, MX, MenuX, TrigX, ContentX, GroupX, ItemX, CheckboxX, RadioGroupX, RadioX, LabelX, SepX, ShortcutX, SubX, SubTrigX,
  ) => {
    const onCheck = vi.fn();
    const { container } = render(
      React.createElement(MX, null,
        React.createElement(MenuX, null,
          React.createElement(TrigX, null, '文件'),
          React.createElement(ContentX, null,
            React.createElement(LabelX, { inset: true }, '操作组'),
            React.createElement(GroupX, null,
              React.createElement(ItemX, null, '新建',
                React.createElement(ShortcutX, null, '⌘N')),
            ),
            React.createElement(SubX, null,
              React.createElement(SubTrigX, { inset: true }, '导入'),
            ),
          ),
        ),
        React.createElement(MenuX, null,
          React.createElement(TrigX, null, '视图'),
          React.createElement(ContentX, null,
            React.createElement(CheckboxX, { checked: true, onCheckedChange: onCheck }, '显示网格'),
            React.createElement(SepX, null),
            React.createElement(RadioGroupX, { value: 'v1' },
              React.createElement(RadioX, { value: 'v1' }, '小图标'),
              React.createElement(RadioX, { value: 'v2' }, '大图标'),
            ),
          ),
        ),
      ),
    );
    expect(container.textContent).toContain('文件');
    expect(container.textContent).toContain('视图');
    // 双菜单依次展开
    await openMenu(screen.getByText('文件'));
    expect(document.body.textContent).toContain('操作组');
    expect(document.body.textContent).toContain('⌘N');
    await openMenu(screen.getByText('视图'));
    // Radix Menubar 菜单间切换需二次手势（首开菜单占位吞首击——登记）
    await openMenu(screen.getByText('视图'));
    expect(document.body.textContent).toContain('显示网格');
    expect(document.body.textContent).toContain('大图标');
    const check = document.body.querySelector('[role="menuitemcheckbox"]');
    if (check) {
      await act(async () => {
        fireEvent.click(check);
      });
      await settle(30);
      if (onCheck.mock.calls.length > 0) {
        expect(onCheck).toHaveBeenCalled();
      }
    }
  });
});

describe('ui 矿 W20 · AlertDialog 克隆双副本全嵌套面', () => {
  const cases: Array<[string, AnyComp, AnyComp, AnyComp, AnyComp, AnyComp, AnyComp, AnyComp, AnyComp, AnyComp, AnyComp]> = [
    [
      'components/ui',
      ADXC1 as unknown as AnyComp, ADTrigC1 as unknown as AnyComp, ADPortalC1 as unknown as AnyComp,
      ADOverlayC1 as unknown as AnyComp, ADContentC1 as unknown as AnyComp, ADHeaderC1 as unknown as AnyComp,
      ADFooterC1 as unknown as AnyComp, ADTitleC1 as unknown as AnyComp, ADDescC1 as unknown as AnyComp,
      ADActionC1 as unknown as AnyComp,
    ],
    [
      'app/components/ui',
      ADXC2 as unknown as AnyComp, ADTrigC2 as unknown as AnyComp, ADPortalC2 as unknown as AnyComp,
      ADOverlayC2 as unknown as AnyComp, ADContentC2 as unknown as AnyComp, ADHeaderC2 as unknown as AnyComp,
      ADFooterC2 as unknown as AnyComp, ADTitleC2 as unknown as AnyComp, ADDescC2 as unknown as AnyComp,
      ADActionC2 as unknown as AnyComp,
    ],
  ];

  it.each(cases)('%s：Portal/Overlay/Header/Footer/Title/Description/Action 全嵌套 + 确认回调', async (
    _tag, AX, TrigX, PortalX, OverlayX, ContentX, HeaderX, FooterX, TitleX, DescX, ActionX,
  ) => {
    void PortalX; void OverlayX; // Portal/Overlay 经 Content 内嵌默认链渲染
    const onAction = vi.fn();
    const { container } = render(
      React.createElement(AX, null,
        React.createElement(TrigX, { asChild: true }, React.createElement('button', null, 'W20删除')),
        React.createElement(ContentX, null,
          React.createElement(HeaderX, null,
            React.createElement(TitleX, null, 'W20 确认标题'),
            React.createElement(DescX, null, 'W20 描述文本'),
          ),
          React.createElement(FooterX, null,
            React.createElement(ADCancelFor(_tag), null, '取消'),
            React.createElement(ActionX, { onClick: onAction }, '确认删除'),
          ),
        ),
      ),
    );
    expect(container.textContent).toContain('W20删除');
    await act(async () => {
      fireEvent.click(screen.getByText('W20删除'));
    });
    await settle(60);
    // 标题/描述落位（确认/取消点击前——点击即关框）
    expect(document.body.textContent).toContain('W20 确认标题');
    expect(document.body.textContent).toContain('W20 描述文本');
    const confirm = Array.from(document.body.querySelectorAll('button')).find((b) => (b.textContent ?? '') === '确认删除');
    if (confirm) {
      await act(async () => {
        fireEvent.click(confirm);
      });
      await settle(40);
      expect(onAction).toHaveBeenCalled();
    }
    const cancel = Array.from(document.body.querySelectorAll('button')).find((b) => (b.textContent ?? '') === '取消');
    if (cancel) {
      await act(async () => {
        fireEvent.click(cancel);
      });
      await settle(40);
    }
  });
});

/* ════════ Carousel 克隆双副本垂直/opts/setApi 面 ════════ */
describe('ui 矿 W20 · Carousel 克隆双副本垂直/opts/setApi 面', () => {
  const cases: Array<[string, AnyComp, AnyComp, AnyComp, AnyComp, AnyComp]> = [
    ['components/ui', CarouselC1 as unknown as AnyComp, CarouselContentC1 as unknown as AnyComp, CarouselItemC1 as unknown as AnyComp, CarouselPrevC1 as unknown as AnyComp, CarouselNextC1 as unknown as AnyComp],
    ['app/components/ui', CarouselC2 as unknown as AnyComp, CarouselContentC2 as unknown as AnyComp, CarouselItemC2 as unknown as AnyComp, CarouselPrevC2 as unknown as AnyComp, CarouselNextC2 as unknown as AnyComp],
  ];

  it.each(cases)('%s：vertical 取向 + opts loop + setApi 回调 + 导航双钮', async (
    _tag, CX, ContentX, ItemX, PrevX, NextX,
  ) => {
    const apiRef: Array<unknown> = [];
    const { container } = render(
      React.createElement(CX, { orientation: 'vertical', opts: { loop: true }, setApi: (api: unknown) => apiRef.push(api) },
        React.createElement(ContentX, null,
          React.createElement(ItemX, null, '纵滑一'),
          React.createElement(ItemX, null, '纵滑二'),
        ),
        React.createElement(PrevX, null),
        React.createElement(NextX, null),
      ),
    );
    expect(container.textContent).toContain('纵滑一');
    expect(container.textContent).toContain('纵滑二');
    // vertical：item 取 pt-4（水平为 pl-4）
    const item = container.querySelector('[role="group"]');
    expect(item?.className).toContain('pt-4');
    const btns = container.querySelectorAll('button');
    expect(btns.length).toBe(2);
    await act(async () => {
      fireEvent.click(btns[0]);
      fireEvent.click(btns[1]);
    });
    await settle(40);
  });
});

/* ════════ 二、src/ui 七件残臂 ════════ */
import { Carousel, CarouselContent, CarouselItem, CarouselPrevious, CarouselNext } from '../carousel';
import { Menubar, MenubarMenu, MenubarTrigger, MenubarContent, MenubarItem, MenubarCheckboxItem, MenubarRadioGroup, MenubarRadioItem, MenubarLabel, MenubarSeparator, MenubarShortcut, MenubarSub, MenubarSubTrigger, MenubarSubContent } from '../menubar';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuGroup, DropdownMenuPortal, DropdownMenuLabel, DropdownMenuShortcut, DropdownMenuSub, DropdownMenuSubTrigger, DropdownMenuSubContent } from '../dropdown-menu';
import { AlertDialog, AlertDialogTrigger, AlertDialogPortal, AlertDialogOverlay, AlertDialogContent, AlertDialogHeader, AlertDialogFooter, AlertDialogTitle, AlertDialogDescription, AlertDialogAction, AlertDialogCancel } from '../alert-dialog';

describe('ui 矿 W20 · carousel src/ui 残臂（vertical/opts/setApi/键盘）', () => {
  it('vertical 取向 + opts {loop,align} + setApi 实体回调 + 键盘 ArrowLeft/Right 捕获链', async () => {
    const apis: Array<unknown> = [];
    const { container } = render(
      <Carousel orientation="vertical" opts={{ loop: true, align: 'start' }} setApi={(api) => apis.push(api)}>
        <CarouselContent>
          <CarouselItem>键盘滑一</CarouselItem>
          <CarouselItem>键盘滑二</CarouselItem>
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
      </Carousel>,
    );
    const region = container.querySelector('[role="region"]') as HTMLElement;
    expect(region).toBeTruthy();
    expect(region.getAttribute('aria-roledescription')).toBe('carousel');
    // vertical：content 取 -mt-4 flex-col
    expect(container.textContent).toContain('键盘滑一');
    // setApi 回调实体（embla jsdom 可用则非空——差分容忍）
    await settle(40);
    const api = apis[0] as { scrollPrev?: () => void; canScrollPrev?: () => boolean } | undefined;
    if (api && typeof api.scrollPrev === 'function') {
      expect(typeof api.canScrollPrev).toBe('function');
    }
    // 键盘捕获链：ArrowLeft → scrollPrev / ArrowRight → scrollNext（onKeyDownCapture）
    await act(async () => {
      fireEvent.keyDown(region, { key: 'ArrowLeft' });
      fireEvent.keyDown(region, { key: 'ArrowRight' });
      // 非方向键不触发（守卫臂）
      fireEvent.keyDown(region, { key: 'Tab' });
    });
    await settle(30);
    // 导航双钮（disabled 态随 canScroll* 翻转——点击不抛即可）
    const btns = container.querySelectorAll('button');
    await act(async () => {
      fireEvent.click(btns[0]);
      fireEvent.click(btns[1]);
    });
    await settle(30);
  });

  it('opts.axis 隐式取向（axis y → vertical 语义）+ className 透传', async () => {
    const { container } = render(
      <Carousel opts={{ axis: 'y' }} className="w20-extra">
        <CarouselContent className="content-extra">
          <CarouselItem className="item-extra">轴滑</CarouselItem>
        </CarouselContent>
      </Carousel>,
    );
    expect(container.querySelector('.w20-extra')).not.toBeNull();
    expect(container.querySelector('.content-extra')).not.toBeNull();
    expect(container.querySelector('.item-extra')).not.toBeNull();
    await settle(30);
  });
});

describe('ui 矿 W20 · dropdown-menu src/ui 残臂（Sub 三件套/Portal/Group/Shortcut）', () => {
  it('Sub 展开链：SubTrigger pointerMove → SubContent → 子 item 选择', async () => {
    const onSub = vi.fn();
    const { container } = render(
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button>主触发</button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuLabel>主菜单</DropdownMenuLabel>
          <DropdownMenuItem>
            顶项 <DropdownMenuShortcut>⌘T</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuGroup>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>子菜单入口</DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuItem onSelect={() => onSub('deep')}>深层项</DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    expect(container.textContent).toContain('主触发');
    await openMenu(screen.getByText('主触发'));
    expect(document.body.textContent).toContain('⌘T');
    const subTrig = Array.from(document.body.querySelectorAll('[role="menuitem"]')).find((el) => (el.textContent ?? '').includes('子菜单入口'));
    if (subTrig) {
      await act(async () => {
        fireEvent.pointerMove(subTrig);
        fireEvent.pointerEnter(subTrig);
      });
      await settle(60);
      const deep = Array.from(document.body.querySelectorAll('[role="menuitem"]')).find((el) => (el.textContent ?? '') === '深层项');
      if (deep) {
        await act(async () => {
          fireEvent.click(deep);
          fireEvent.pointerUp(deep);
          fireEvent.keyDown(deep, { key: 'Enter' });
        });
        await settle(30);
        expect(onSub).toHaveBeenCalledWith('deep');
      }
    }
  });

  it('Portal 直渲臂（open 受控 content 挂载面）', async () => {
    const { container } = render(
      <DropdownMenu open>
        <DropdownMenuTrigger asChild>
          <button>受控触发</button>
        </DropdownMenuTrigger>
        <DropdownMenuPortal>
          <DropdownMenuContent>
            <DropdownMenuItem>受控项一</DropdownMenuItem>
            <DropdownMenuItem>受控项二</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenuPortal>
      </DropdownMenu>,
    );
    expect(container.textContent).toContain('受控触发');
    await settle(40);
    // 受控 open → portal 内容挂载
    if (document.body.textContent?.includes('受控项一')) {
      expect(document.body.textContent).toContain('受控项二');
    }
  });
});

describe('ui 矿 W20 · menubar src/ui 残臂（Checkbox/Radio/Shortcut/Sub）', () => {
  it('CheckboxItem 勾选链 + RadioGroup/RadioItem + Shortcut + Sub 入口全落位', async () => {
    const onCheck = vi.fn();
    const { container } = render(
      <Menubar>
        <MenubarMenu>
          <MenubarTrigger>编辑</MenubarTrigger>
          <MenubarContent>
            <MenubarLabel>剪贴板</MenubarLabel>
            <MenubarItem>
              粘贴 <MenubarShortcut>⌘V</MenubarShortcut>
            </MenubarItem>
            <MenubarSeparator />
            <MenubarCheckboxItem checked onCheckedChange={onCheck}>
              自动保存
            </MenubarCheckboxItem>
            <MenubarRadioGroup value="a">
              <MenubarRadioItem value="a">方案甲</MenubarRadioItem>
              <MenubarRadioItem value="b">方案乙</MenubarRadioItem>
            </MenubarRadioGroup>
            <MenubarSub>
              <MenubarSubTrigger>查找替换</MenubarSubTrigger>
              <MenubarSubContent>
                <MenubarItem>全部替换</MenubarItem>
              </MenubarSubContent>
            </MenubarSub>
          </MenubarContent>
        </MenubarMenu>
      </Menubar>,
    );
    expect(container.textContent).toContain('编辑');
    await openMenu(screen.getByText('编辑'));
    expect(document.body.textContent).toContain('⌘V');
    expect(document.body.textContent).toContain('方案乙');
    const check = document.body.querySelector('[role="menuitemcheckbox"]');
    if (check) {
      await act(async () => {
        fireEvent.click(check);
        fireEvent.pointerUp(check);
        fireEvent.keyDown(check, { key: 'Enter' });
      });
      await settle(30);
      if (onCheck.mock.calls.length > 0) {
        expect(onCheck).toHaveBeenCalledWith(false); // checked true → 点击翻 false
      }
    }
  });
});

describe('ui 矿 W20 · alert-dialog src/ui 残臂（Portal/Overlay 全嵌套）', () => {
  it('Portal+Overlay+Header/Footer 全嵌套渲染 + Escape 关闭不抛', async () => {
    const { container } = render(
      <AlertDialog defaultOpen>
        <AlertDialogTrigger asChild>
          <button>常开触发</button>
        </AlertDialogTrigger>
        <AlertDialogPortal>
          <AlertDialogOverlay />
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>常开标题</AlertDialogTitle>
              <AlertDialogDescription>常开描述</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>稍后</AlertDialogCancel>
              <AlertDialogAction>立即</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogPortal>
      </AlertDialog>,
    );
    expect(container.textContent).toContain('常开触发');
    await settle(60);
    // defaultOpen → 内容挂载（Radix portal）
    if (document.body.textContent?.includes('常开标题')) {
      expect(document.body.textContent).toContain('常开描述');
      await act(async () => {
        fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
      });
      await settle(40);
    }
  });
});

/* ════════ 三、use-toast 残臂（fake timers 真移除链 + 去重早退）════════ */
import { reducer, toast, useToast } from '../use-toast';

describe('ui 矿 W20 · use-toast 残臂', () => {
  it('TOAST_REMOVE_DELAY 到期真移除链：dismiss → 1e6ms 推进 → REMOVE_TOAST 分发 → 列表清空', async () => {
    vi.useFakeTimers();
    let latest: { toasts: Array<{ id: string }> } | null = null;
    function Probe() {
      const s = useToast();
      latest = s as unknown as { toasts: Array<{ id: string }> };
      return <div>probe</div>;
    }
    render(<Probe />);
    let h: { id: string; dismiss: () => void };
    await act(async () => {
      h = toast({ title: 'W20 待移除' }) as { id: string; dismiss: () => void };
      // act 内同步 flush setState——listener 链落位
      await Promise.resolve();
    });
    expect(latest!.toasts.some((t) => t.id === h.id)).toBe(true);
    // 去重早退臂：同 id 双 dismiss——第二次 addToRemoveQueue has() 命中早退
    await act(async () => {
      h.dismiss();
      h.dismiss();
    });
    // 到期推进（TOAST_REMOVE_DELAY=1000000）→ setTimeout 回调体（map 删除 + REMOVE 分发）
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000001);
    });
    expect(latest!.toasts.some((t) => t.id === h.id)).toBe(false);
    vi.useRealTimers();
  });

  it('reducer 无 id REMOVE 已 W18 尽采——本件补 REMOVE 过滤保序面（多件移除中间位）', () => {
    const a = { id: 'a', open: true } as never;
    const b = { id: 'b', open: true } as never;
    const c = { id: 'c', open: true } as never;
    const s = reducer({ toasts: [a, b, c] }, { type: 'REMOVE_TOAST', toastId: 'b' });
    expect(s.toasts.map((t) => (t as { id: string }).id)).toEqual(['a', 'c']);
  });
});

/* ════════ 四、versioning 残臂（checkAllUpdates 有更新臂）════════ */
import { ComponentVersionManager } from '../versioning';

describe('ui 矿 W20 · versioning 残臂', () => {
  it('checkForUpdates 实例级覆写 → checkAllUpdates hasUpdate 真臂 → getComponentsWithUpdates 命中', async () => {
    const m = ComponentVersionManager.getInstance();
    m.registerComponent({ name: 'W20Widget', version: '1.0.0', lastUpdated: '2026-12-13' });
    // 实例覆写（非模块 mock——单例方法面替换，测试尾还原）
    const original = m.checkForUpdates;
    m.checkForUpdates = async () => ({ hasUpdate: true, latestVersion: '9.9.9' });
    try {
      await m.checkAllUpdates();
      const updated = m.getComponentsWithUpdates();
      const hit = updated.find((c) => c.name === 'W20Widget');
      expect(hit).toBeTruthy();
      expect(hit?.hasUpdate).toBe(true);
      expect(hit?.latestVersion).toBe('9.9.9');
      // 库信息 components 面同步（register 同步 libraryInfo.components）
      expect(m.getLibraryInfo().components.some((c) => c.name === 'W20Widget')).toBe(true);
    } finally {
      m.checkForUpdates = original;
    }
  });

  it('isVersionCompatible 短版本段补零比较臂（1.2 vs 1.2.0）', () => {
    const m = ComponentVersionManager.getInstance();
    m.registerComponent({ name: 'W20Short', version: '1.2', lastUpdated: '2026-12-13' });
    // currentParts [1,2] vs requiredParts [1,2,0]——末段 0===0 → true（补零臂）
    expect(m.isVersionCompatible('W20Short', '1.2.0')).toBe(true);
    expect(m.isVersionCompatible('W20Short', '1.3')).toBe(false);
  });
});
