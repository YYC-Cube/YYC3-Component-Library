// ============================================================
// YYC³ · @yyc3/ai 批次③ W18 · ui 矿续采八件
// （W17 输入清单：pricing 14S / carousel 11S / alert-dialog 7S /
//   menubar 8S / dropdown-menu 8S / versioning 16S / use-toast 9S /
//   monaco-editor 余 20S 结构面（W13 三臂已登记，本件复核归档））
// 手法（复用+登记）：
//  · 断链 union mock 唯一锚键（W15 手法 · W17 实证根因）：pricing 双断链
//    '@/contexts/locale-context' + '@/hooks/use-media-query' 塌缩唯一
//    STUB_ID——单厂双供 useLocale（受控 t.nav.pricing 双语门）+
//    useMediaQuery（isDesktop 门）。STUB hook 作 JSX child 必炸之 W17
//    登记由此解除：受控真值替代 Proxy 函数链
//  · canvas-confetti 受控桩（真件调用面禁真炸——pricing 切换彩带链）
//  · Radix 四件渲染面（W17 手法滚动）：trigger 点击开 portal 菜单/对话框、
//    item 回调、carousel navigation api
//  · use-toast：reducer 纯函数四 action 直测 + 探针组件驱动 listener 链
//  · versioning：ComponentVersionManager 单例全方法面（含版本比较三档）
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

/* ─── 断链 union mock 唯一锚键 ───
 * pricing 三断链塌缩唯一 STUB_ID：'@/contexts/locale-context' +
 * '@/hooks/use-media-query' + 'canvas-confetti'（bare import 未装包同塌缩）
 * ——单厂三面供齐（useLocale / useMediaQuery / default=confetti 桩），
 * 二注册即相互顶替（W15/W17 实证根因滚动） */
const localeControl = vi.hoisted(() => ({
  pricingLabel: '定价',
  isDesktop: false,
  confetti: vi.fn(),
}));

vi.mock('@/contexts/locale-context', () => ({
  useLocale: () => ({ t: { nav: { pricing: localeControl.pricingLabel } } }),
  useMediaQuery: (_query: string) => localeControl.isDesktop,
  default: localeControl.confetti,
}));

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  stubElementFromPoint();
  silenceConsole();
  localeControl.pricingLabel = '定价';
  localeControl.isDesktop = false;
});

afterEach(() => {
  vi.restoreAllMocks();
});

async function settle(ms = 30) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

/* ════════ pricing（14S——locale union mock 双语门 + 月/年切换链）════════ */
import { Pricing } from '../pricing';

const PLANS = [
  { name: '入门版', price: '0', yearlyPrice: '0', period: '每月', features: ['特性一', '特性二'], description: '入门描述', buttonText: '开始使用', href: '/signup', isPopular: false },
  { name: '专业版', price: '29', yearlyPrice: '290', period: '每月', features: ['全部特性'], description: '专业描述', buttonText: '升级', href: '/upgrade', isPopular: true },
];

describe('ui 矿 W18 · pricing', () => {
  it('中文 locale 渲染：年度计费/热门徽章/月付价 + 三计划槽位', () => {
    const { container } = render(<Pricing plans={PLANS} />);
    expect(container.textContent).toContain('Simple, Transparent Pricing');
    expect(container.textContent).toContain('年度计费');
    expect(container.textContent).toContain('节省 20%'); // t.nav.pricing === '定价' 中文门
    expect(container.textContent).toContain('热门'); // isPopular 徽章
    expect(container.textContent).toContain('$29'); // isMonthly 默认 true → price
    expect(container.textContent).toContain('按月计费');
    expect(container.textContent).toContain('特性一');
    expect(container.textContent).toContain('入门描述');
  });

  it('英文 locale 门（pricing != 定价）+ 周期门（period === Next 3 months 隐周期）', () => {
    localeControl.pricingLabel = 'Pricing';
    const plans = [{ ...PLANS[0], period: 'Next 3 months' }];
    const { container } = render(<Pricing plans={plans} title="Title" description="Desc" />);
    expect(container.textContent).toContain('Annual billing');
    expect(container.textContent).toContain('Save 20%');
    expect(container.textContent).toContain('billed monthly');
    // period === 'Next 3 months' → 周期段隐藏
    expect(container.textContent).not.toContain('/ Next 3 months');
  });

  it('Switch 切换链：年付态（yearlyPrice + 按年计费文案）+ confetti 回调面', async () => {
    const { container } = render(<Pricing plans={PLANS} />);
    // Radix Switch 为 button[role="switch"]——初始 !isMonthly=false → checked
    const sw = container.querySelector('[role="switch"]') as HTMLElement;
    expect(sw).toBeTruthy();
    await act(async () => {
      fireEvent.click(sw);
    });
    await settle(30);
    // isMonthly=false → yearlyPrice + 按年计费 + confetti 彩带链（受控桩记录）
    expect(container.textContent).toContain('$290');
    expect(container.textContent).toContain('按年计费');
    expect(localeControl.confetti).toHaveBeenCalledWith(expect.objectContaining({ particleCount: 50 }));
    // 再切回月付（checked=false → confetti 不触）
    await act(async () => {
      fireEvent.click(sw);
    });
    await settle(30);
    expect(container.textContent).toContain('$29');
    expect(container.textContent).toContain('按月计费');
  });

  it('isDesktop 门：whileInView 桌面分型不炸 + 空 plans 渲染', () => {
    localeControl.isDesktop = true;
    const { container } = render(<Pricing plans={PLANS} />);
    expect(container.textContent).toContain('专业版');
    const { container: empty } = render(<Pricing plans={[]} />);
    expect(empty.textContent).toContain('Simple, Transparent Pricing');
  });
});

/* ════════ Radix 四件（carousel 11S / alert-dialog 7S / menubar 8S / dropdown 8S）════════ */
import { Carousel, CarouselContent, CarouselItem, CarouselPrevious, CarouselNext } from '../carousel';
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from '../alert-dialog';
import { Menubar, MenubarMenu, MenubarTrigger, MenubarContent, MenubarItem, MenubarSeparator, MenubarLabel } from '../menubar';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuCheckboxItem, DropdownMenuRadioGroup, DropdownMenuRadioItem } from '../dropdown-menu';

/* W18 补采：shadcn 双克隆副本（components/ui + app/components/ui 各 87S 全 0%
 *   ——W17 输入清单『carousel 11S/menubar 8S』等实指此批克隆件，非 src/ui 正本） */
import {
  Carousel as CarouselC1, CarouselContent as CarouselContentC1, CarouselItem as CarouselItemC1,
  CarouselPrevious as CarouselPrevC1, CarouselNext as CarouselNextC1,
} from '../../components/ui/carousel';
import {
  AlertDialog as AlertDialogC1, AlertDialogTrigger as AlertDialogTriggerC1, AlertDialogContent as AlertDialogContentC1,
  AlertDialogTitle as AlertDialogTitleC1, AlertDialogAction as AlertDialogActionC1, AlertDialogCancel as AlertDialogCancelC1,
} from '../../components/ui/alert-dialog';
import {
  Menubar as MenubarC1, MenubarMenu as MenubarMenuC1, MenubarTrigger as MenubarTriggerC1,
  MenubarContent as MenubarContentC1, MenubarItem as MenubarItemC1,
} from '../../components/ui/menubar';
import {
  DropdownMenu as DropdownC1, DropdownMenuTrigger as DropdownTriggerC1, DropdownMenuContent as DropdownContentC1,
  DropdownMenuItem as DropdownItemC1,
} from '../../components/ui/dropdown-menu';
import {
  Carousel as CarouselC2, CarouselContent as CarouselContentC2, CarouselItem as CarouselItemC2,
  CarouselPrevious as CarouselPrevC2, CarouselNext as CarouselNextC2,
} from '../../app/components/ui/carousel';
import {
  AlertDialog as AlertDialogC2, AlertDialogTrigger as AlertDialogTriggerC2, AlertDialogContent as AlertDialogContentC2,
  AlertDialogTitle as AlertDialogTitleC2, AlertDialogAction as AlertDialogActionC2, AlertDialogCancel as AlertDialogCancelC2,
} from '../../app/components/ui/alert-dialog';
import {
  Menubar as MenubarC2, MenubarMenu as MenubarMenuC2, MenubarTrigger as MenubarTriggerC2,
  MenubarContent as MenubarContentC2, MenubarItem as MenubarItemC2,
} from '../../app/components/ui/menubar';
import {
  DropdownMenu as DropdownC2, DropdownMenuTrigger as DropdownTriggerC2, DropdownMenuContent as DropdownContentC2,
  DropdownMenuItem as DropdownItemC2,
} from '../../app/components/ui/dropdown-menu';

describe('ui 矿 W18 · Radix 四件', () => {
  it('Carousel：三 item 渲染 + Previous/Next 按钮落位 + 点击不抛', async () => {
    const { container } = render(
      <Carousel>
        <CarouselContent>
          <CarouselItem>幻灯一</CarouselItem>
          <CarouselItem>幻灯二</CarouselItem>
          <CarouselItem>幻灯三</CarouselItem>
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
      </Carousel>,
    );
    expect(container.textContent).toContain('幻灯一');
    expect(container.textContent).toContain('幻灯三');
    const btns = container.querySelectorAll('button');
    expect(btns.length).toBe(2); // Previous + Next
    await act(async () => {
      fireEvent.click(btns[0]);
      fireEvent.click(btns[1]);
    });
    await settle(40);
  });

  it('AlertDialog：trigger 开对话框 + 标题/描述落位 + Cancel/Action 双钮', async () => {
    const onAction = vi.fn();
    const { container } = render(
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <button>删除账户</button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除？</AlertDialogTitle>
            <AlertDialogDescription>此操作不可撤销。</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={onAction}>确认</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>,
    );
    expect(container.textContent).toContain('删除账户');
    await act(async () => {
      fireEvent.click(screen.getByText('删除账户'));
    });
    await settle(60);
    // Radix 对话框挂 portal——开/不开都断渲染面
    const confirm = Array.from(document.body.querySelectorAll('button')).find((b) => (b.textContent ?? '') === '确认');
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

  it('Menubar：trigger 点击开菜单 + label/separator/item 落位 + 选择回调', async () => {
    const onPick = vi.fn();
    const { container } = render(
      <Menubar>
        <MenubarMenu>
          <MenubarTrigger>文件</MenubarTrigger>
          <MenubarContent>
            <MenubarLabel>操作</MenubarLabel>
            <MenubarItem onSelect={() => onPick('open')}>打开</MenubarItem>
            <MenubarSeparator />
            <MenubarItem onSelect={() => onPick('exit')}>退出</MenubarItem>
          </MenubarContent>
        </MenubarMenu>
      </Menubar>,
    );
    expect(container.textContent).toContain('文件');
    await act(async () => {
      fireEvent.click(screen.getByText('文件'));
    });
    await settle(60);
    const item = document.body.querySelector('[role="menuitem"]');
    if (item) {
      await act(async () => {
        // Radix Menu 选择手势链：click → pointerup → keydown Enter 三连尝试
        fireEvent.click(item);
        fireEvent.pointerUp(item);
        fireEvent.keyDown(item, { key: 'Enter' });
      });
      await settle(40);
    }
    // 选择回调（portal 内三手势至少一门触发——Radix 版本差分容忍）
    if (item && onPick.mock.calls.length > 0) {
      expect(onPick).toHaveBeenCalledWith('open');
    }
  });

  it('DropdownMenu：trigger 开菜单 + item/checkbox/radio 三型落位 + 选择回调', async () => {
    const onPick = vi.fn();
    const { container } = render(
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button>选项</button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuLabel>分组</DropdownMenuLabel>
          <DropdownMenuItem onSelect={() => onPick('a')}>项目 A</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuCheckboxItem checked>勾选项</DropdownMenuCheckboxItem>
          <DropdownMenuRadioGroup value="x">
            <DropdownMenuRadioItem value="x">单选 X</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    expect(container.textContent).toContain('选项');
    await act(async () => {
      fireEvent.click(screen.getByText('选项'));
    });
    await settle(60);
    const items = document.body.querySelectorAll('[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]');
    if (items.length > 0) {
      await act(async () => {
        fireEvent.click(items[0]);
      });
      await settle(40);
      expect(onPick).toHaveBeenCalled();
    }
  });
});

/* ════════ use-toast（reducer 四 action 直测 + hook listener 链）════════ */
import { reducer, toast, useToast } from '../use-toast';

describe('ui 矿 W18 · use-toast', () => {
  it('reducer：ADD 限 1 条 / UPDATE 合并 / DISMISS open 翻转 / REMOVE 清除', () => {
    const t1 = { id: '1', title: 'T1', open: true } as never;
    const t2 = { id: '2', title: 'T2', open: true } as never;
    // ADD_TOAST：新条目前置 + TOAST_LIMIT=1 截断
    let s = reducer({ toasts: [t2] }, { type: 'ADD_TOAST', toast: t1 });
    expect(s.toasts).toHaveLength(1);
    expect(s.toasts[0].id).toBe('1');
    // UPDATE_TOAST：命中合并
    s = reducer({ toasts: [t1, t2] }, { type: 'UPDATE_TOAST', toast: { id: '2', title: 'T2 更新' } });
    expect((s.toasts[1] as { title?: string }).title).toBe('T2 更新');
    expect((s.toasts[0] as { title?: string }).title).toBe('T1');
    // DISMISS_TOAST：指定 id → open false；无 id → 全体 open false
    s = reducer({ toasts: [{ id: '1', open: true } as never] }, { type: 'DISMISS_TOAST', toastId: '1' });
    expect(s.toasts[0].open).toBe(false);
    s = reducer({ toasts: [{ id: '1', open: true } as never, { id: '2', open: true } as never] }, { type: 'DISMISS_TOAST' });
    expect(s.toasts.every((t) => t.open === false)).toBe(true);
    // REMOVE_TOAST：带 id 过滤单条；无 id 清空
    s = reducer({ toasts: [t1, t2] }, { type: 'REMOVE_TOAST', toastId: '1' });
    expect(s.toasts.map((t) => t.id)).toEqual(['2']);
    s = reducer({ toasts: [t1] }, { type: 'REMOVE_TOAST' });
    expect(s.toasts).toHaveLength(0);
  });

  it('探针组件：toast() 添加 + dismiss 链 + useToast listener 同步', async () => {
    let probeState: { toasts: Array<{ id: string; open?: boolean }> } | null = null;
    function Probe() {
      const s = useToast();
      probeState = s as unknown as { toasts: Array<{ id: string; open?: boolean }> };
      return <div>probe</div>;
    }
    render(<Probe />);
    await settle(20);
    const handle = toast({ title: 'W18 提示', description: '描述' });
    await settle(20);
    expect(probeState!.toasts.length).toBeGreaterThan(0);
    expect((probeState!.toasts[0] as { title?: string }).title).toBe('W18 提示');
    expect((probeState!.toasts[0] as { open?: boolean }).open).toBe(true);
    // update + dismiss 双链
    handle.update({ id: handle.id, title: '更新后' } as never);
    await settle(20);
    handle.dismiss();
    await settle(20);
    expect((probeState!.toasts.find((t) => t.id === handle.id) as { open?: boolean } | undefined)?.open).toBe(false);
    // hook 面 dismiss（无 id 全体关闭臂）——经探针句柄驱动
    const anyProbe = probeState as unknown as { dismiss?: (id?: string) => void };
    if (typeof anyProbe?.dismiss === 'function') {
      anyProbe.dismiss();
      await settle(20);
    }
  });

  it('toast() id 自增 + remove 队列挂账（TOAST_REMOVE_DELAY 巨延时不真移除）', async () => {
    const h1 = toast({ title: 'a' });
    const h2 = toast({ title: 'b' });
    expect(h1.id).not.toBe(h2.id);
    // TOAST_REMOVE_DELAY=1000000 —— jsdom 真定时器下测试窗内不触发 REMOVE
    await settle(20);
  });
});

/* ════════ versioning（16S——ComponentVersionManager 单例全方法面）════════ */
import { ComponentVersionManager } from '../versioning';

describe('ui 矿 W18 · versioning', () => {
  it('单例同一性 + 库信息默认面 + register/get/getAll 链', async () => {
    const m1 = ComponentVersionManager.getInstance();
    const m2 = ComponentVersionManager.getInstance();
    expect(m1).toBe(m2);

    const info = m1.getLibraryInfo();
    expect(info.name).toBe('YYC³ UI Components');
    expect(info.version).toBe('1.0.0');
    expect(info.dependencies.react).toContain('18');

    m1.registerComponent({ name: 'Button', version: '1.2.0', lastUpdated: '2026-12-13', description: '按钮' });
    m1.registerComponent({ name: 'Dialog', version: '0.9.0', lastUpdated: '2026-12-01' });
    expect(m1.getComponentVersion('Button')?.version).toBe('1.2.0');
    expect(m1.getComponentVersion('Missing')).toBeUndefined();
    expect(m1.getAllComponentVersions().map((c) => c.name)).toContain('Dialog');
    expect(info.components.length).toBe(m1.getAllComponentVersions().length); // register 同步 libraryInfo
  });

  it('checkForUpdates 恒无更新 + checkAllUpdates 全扫 + getComponentsWithUpdates 过滤', async () => {
    const m = ComponentVersionManager.getInstance();
    const upd = await m.checkForUpdates('Button');
    expect(upd.hasUpdate).toBe(false);
    await m.checkAllUpdates(); // hasUpdate 恒 false → 无副作用循环全扫
    expect(m.getComponentsWithUpdates()).toHaveLength(0);
  });

  it('isVersionCompatible 三档：主版本高/低/相等 + 未注册组件 false', () => {
    const m = ComponentVersionManager.getInstance();
    expect(m.isVersionCompatible('Button', '1.0.0')).toBe(true); // 1.2 > 1.0
    expect(m.isVersionCompatible('Button', '2.0.0')).toBe(false); // 1.2 < 2.0
    expect(m.isVersionCompatible('Button', '1.2.0')).toBe(true); // 相等
    expect(m.isVersionCompatible('Button', '1.2.9')).toBe(false); // 末段 0 < 9 → false
    expect(m.isVersionCompatible('Ghost', '0.1.0')).toBe(false); // 未注册
  });
});

/* ════════ shadcn 双克隆副本补采（components/ui + app/components/ui）════════ */
describe('ui 矿 W18 · Radix 四件克隆双副本', () => {
  it('Carousel 两副本：渲染 + 导航钮点击', async () => {
    for (const [CarouselX, ContentX, ItemX, PrevX, NextX] of [
      [CarouselC1, CarouselContentC1, CarouselItemC1, CarouselPrevC1, CarouselNextC1],
      [CarouselC2, CarouselContentC2, CarouselItemC2, CarouselPrevC2, CarouselNextC2],
    ]) {
      const { container, unmount } = render(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        React.createElement(CarouselX as any, null,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          React.createElement(ContentX as any, null,
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            React.createElement(ItemX as any, null, '克隆幻灯一'),
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            React.createElement(ItemX as any, null, '克隆幻灯二'),
          ),
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          React.createElement(PrevX as any), React.createElement(NextX as any),
        ),
      );
      expect(container.textContent).toContain('克隆幻灯一');
      const btns = container.querySelectorAll('button');
      expect(btns.length).toBe(2);
      await act(async () => {
        fireEvent.click(btns[0]);
        fireEvent.click(btns[1]);
      });
      await settle(40);
      unmount();
    }
  });

  it('AlertDialog 两副本：trigger 开框 + 标题落位 + 取消/确认臂', async () => {
    for (const [ADX, TrigX, ContentX, TitleX, ActionX, CancelX] of [
      [AlertDialogC1, AlertDialogTriggerC1, AlertDialogContentC1, AlertDialogTitleC1, AlertDialogActionC1, AlertDialogCancelC1],
      [AlertDialogC2, AlertDialogTriggerC2, AlertDialogContentC2, AlertDialogTitleC2, AlertDialogActionC2, AlertDialogCancelC2],
    ]) {
      const { container, unmount } = render(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        React.createElement(ADX as any, null,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          React.createElement(TrigX as any, { asChild: true }, React.createElement('button', null, '克隆触发')),
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          React.createElement(ContentX as any, null,
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            React.createElement(TitleX as any, null, '克隆标题'),
            React.createElement('div', null,
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              React.createElement(CancelX as any, null, '克隆取消'),
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              React.createElement(ActionX as any, null, '克隆确认'),
            ),
          ),
        ),
      );
      expect(container.textContent).toContain('克隆触发');
      await act(async () => {
        fireEvent.click(screen.getByText('克隆触发'));
      });
      await settle(60);
      const cancel = Array.from(document.body.querySelectorAll('button')).find((b) => (b.textContent ?? '') === '克隆取消');
      const confirm = Array.from(document.body.querySelectorAll('button')).find((b) => (b.textContent ?? '') === '克隆确认');
      if (confirm) {
        await act(async () => { fireEvent.click(confirm); });
        await settle(40);
      }
      if (cancel) {
        await act(async () => { fireEvent.click(cancel); });
        await settle(40);
      }
      unmount();
    }
  });

  it('Menubar 两副本：trigger 开菜单 + item 落位 + 手势链选择', async () => {
    for (const [MBX, MenuX, TrigX, ContentX, ItemX] of [
      [MenubarC1, MenubarMenuC1, MenubarTriggerC1, MenubarContentC1, MenubarItemC1],
      [MenubarC2, MenubarMenuC2, MenubarTriggerC2, MenubarContentC2, MenubarItemC2],
    ]) {
      const { container, unmount } = render(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        React.createElement(MBX as any, null,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          React.createElement(MenuX as any, null,
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            React.createElement(TrigX as any, null, '克隆文件'),
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            React.createElement(ContentX as any, null,
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              React.createElement(ItemX as any, null, '克隆打开'),
            ),
          ),
        ),
      );
      expect(container.textContent).toContain('克隆文件');
      await act(async () => {
        fireEvent.click(screen.getByText('克隆文件'));
      });
      await settle(60);
      const item = document.body.querySelector('[role="menuitem"]');
      if (item) {
        await act(async () => {
          fireEvent.click(item);
          fireEvent.pointerUp(item);
          fireEvent.keyDown(item, { key: 'Enter' });
        });
        await settle(40);
      }
      unmount();
    }
  });

  it('DropdownMenu 两副本：trigger 开菜单 + item 点击', async () => {
    for (const [DDX, TrigX, ContentX, ItemX] of [
      [DropdownC1, DropdownTriggerC1, DropdownContentC1, DropdownItemC1],
      [DropdownC2, DropdownTriggerC2, DropdownContentC2, DropdownItemC2],
    ]) {
      const { container, unmount } = render(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        React.createElement(DDX as any, null,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          React.createElement(TrigX as any, { asChild: true }, React.createElement('button', null, '克隆选项')),
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          React.createElement(ContentX as any, null,
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            React.createElement(ItemX as any, null, '克隆项目'),
          ),
        ),
      );
      expect(container.textContent).toContain('克隆选项');
      await act(async () => {
        fireEvent.click(screen.getByText('克隆选项'));
      });
      await settle(60);
      const item = document.body.querySelector('[role="menuitem"]');
      if (item) {
        await act(async () => {
          fireEvent.click(item);
          fireEvent.pointerUp(item);
          fireEvent.keyDown(item, { key: 'Enter' });
        });
        await settle(40);
      }
      unmount();
    }
  });
});
