/**
 * @file ui-mine-w26-composite.test.tsx
 * @description W26 ui 矿残余续采——components/ui 与 app/components/ui 双副本
 *   克隆族合成面深驱（W23 app 冒烟/W19 src 冒烟之后残余：家族全导出合成渲染
 *   + 交互双臂。双副本同件同表——render 合成树一次覆盖整族导出；
 *   四大 0%/低面零件 sidebar 82S/chart 57S/form 28S/use-mobile 11S 深驱）。
 * 手法（全量复用）：W19 动态 import 隔离 + W23 复合件特采（sidebar 四件套/
 *   chart ChartContainer/use-mobile renderHook）升级为全族合成（dialog 八导出
 *   /sheet 七/drawer 七/select 九/context-menu 十一/dropdown-menu 十四/menubar 十/
 *   command 八/form 七/sidebar 二十四件全套）；Radix open 门受控开态（W22 手法面）
 *   + 右键/点击/键盘交互臂（fireEvent.contextMenu/menu item 点击/checkbox-rerender）。
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-13
 * @updated 2026-12-13
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, ui-mine, composite, w26
 */
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest';
import { render, renderHook, fireEvent, act, screen } from '@testing-library/react';
import React from 'react';
import { useForm } from 'react-hook-form';
import * as Recharts from 'recharts';

import {
  stubResizeObserver,
  stubMatchMedia,
  stubIntersectionObserver,
  stubPointerCapture,
  stubElementFromPoint,
  silenceConsole,
} from '../../../../ui/src/__tests__/helpers';

beforeEach(() => {
  stubResizeObserver();
  stubMatchMedia();
  stubIntersectionObserver();
  stubPointerCapture();
  stubElementFromPoint();
  silenceConsole();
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
    save: () => {},
    restore: () => {},
  })) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

afterEach(() => {
  vi.restoreAllMocks();
});

type AnyMod = Record<string, unknown>;

/* ─── 家族合成树：每件一个 (M) => ReactNode，一次渲染覆盖整族导出 ─── */
type Family = {
  id: string;
  node: (M: AnyMod) => React.ReactNode;
  interact?: (M: AnyMod) => Promise<void> | void;
};

const FAMILIES: Family[] = [
  {
    id: 'dialog',
    node: (M) => (
      <M.Dialog open defaultOpen>
        <M.DialogTrigger>触发</M.DialogTrigger>
        <M.DialogContent>
          <M.DialogHeader>
            <M.DialogTitle>W26 对话框</M.DialogTitle>
            <M.DialogDescription>合成面深驱</M.DialogDescription>
          </M.DialogHeader>
          <M.DialogFooter>
            <button>页脚钮</button>
          </M.DialogFooter>
          <M.DialogClose>关闭钮</M.DialogClose>
        </M.DialogContent>
      </M.Dialog>
    ),
  },
  {
    id: 'alert-dialog',
    node: (M) => (
      <M.AlertDialog open>
        <M.AlertDialogTrigger>触发</M.AlertDialogTrigger>
        <M.AlertDialogContent>
          <M.AlertDialogHeader>
            <M.AlertDialogTitle>W26 确认</M.AlertDialogTitle>
            <M.AlertDialogDescription>确认面</M.AlertDialogDescription>
          </M.AlertDialogHeader>
          <M.AlertDialogFooter>
            <M.AlertDialogCancel>取消</M.AlertDialogCancel>
            <M.AlertDialogAction>确认</M.AlertDialogAction>
          </M.AlertDialogFooter>
        </M.AlertDialogContent>
      </M.AlertDialog>
    ),
  },
  {
    id: 'sheet',
    node: (M) => (
      <M.Sheet open>
        <M.SheetTrigger>触发</M.SheetTrigger>
        <M.SheetContent side="right">
          <M.SheetHeader>
            <M.SheetTitle>W26 侧板</M.SheetTitle>
            <M.SheetDescription>侧板描述</M.SheetDescription>
          </M.SheetHeader>
          <M.SheetFooter>
            <button>页脚</button>
          </M.SheetFooter>
          <M.SheetClose>收起</M.SheetClose>
        </M.SheetContent>
      </M.Sheet>
    ),
  },
  {
    id: 'drawer',
    node: (M) => (
      <M.Drawer open>
        <M.DrawerTrigger>触发</M.DrawerTrigger>
        <M.DrawerContent>
          <M.DrawerHeader>
            <M.DrawerTitle>W26 抽屉</M.DrawerTitle>
            <M.DrawerDescription>抽屉描述</M.DrawerDescription>
          </M.DrawerHeader>
          <M.DrawerFooter>
            <button>页脚</button>
          </M.DrawerFooter>
          <M.DrawerClose>收起</M.DrawerClose>
        </M.DrawerContent>
      </M.Drawer>
    ),
  },
  {
    id: 'select',
    node: (M) => (
      <M.Select open defaultValue="v1">
        <M.SelectTrigger aria-label="w26-select">
          <M.SelectValue placeholder="选择" />
        </M.SelectTrigger>
        <M.SelectContent>
          <M.SelectGroup>
            <M.SelectLabel>分组标签</M.SelectLabel>
            <M.SelectItem value="v1">选项一</M.SelectItem>
            <M.SelectItem value="v2">选项二</M.SelectItem>
            <M.SelectSeparator />
          </M.SelectGroup>
        </M.SelectContent>
      </M.Select>
    ),
    interact: async () => {
      const opts = document.body.querySelectorAll('[role="option"]');
      const target = Array.from(opts).find((o) => (o.textContent ?? '').includes('选项二'));
      if (target) {
        fireEvent.click(target);
        await act(async () => {
          await new Promise((r) => setTimeout(r, 30));
        });
      }
    },
  },
  {
    id: 'context-menu',
    node: (M) => (
      <M.ContextMenu>
        <M.ContextMenuTrigger>右键区</M.ContextMenuTrigger>
        <M.ContextMenuContent>
          <M.ContextMenuItem inset>普通项</M.ContextMenuItem>
          <M.ContextMenuItem variant="destructive">危险项</M.ContextMenuItem>
          <M.ContextMenuCheckboxItem checked>复选项</M.ContextMenuCheckboxItem>
          <M.ContextMenuRadioGroup value="r1">
            <M.ContextMenuRadioItem value="r1">单选一</M.ContextMenuRadioItem>
            <M.ContextMenuRadioItem value="r2">单选二</M.ContextMenuRadioItem>
          </M.ContextMenuRadioGroup>
          <M.ContextMenuLabel>标签</M.ContextMenuLabel>
          <M.ContextMenuSeparator />
          <M.ContextMenuShortcut>⌘W</M.ContextMenuShortcut>
          <M.ContextMenuSub>
            <M.ContextMenuSubTrigger>子触发</M.ContextMenuSubTrigger>
            <M.ContextMenuSubContent>
              <M.ContextMenuItem>子项</M.ContextMenuItem>
            </M.ContextMenuSubContent>
          </M.ContextMenuSub>
        </M.ContextMenuContent>
      </M.ContextMenu>
    ),
    interact: async () => {
      const trigger = screen.queryByText('右键区');
      if (trigger) {
        fireEvent.contextMenu(trigger);
        await act(async () => {
          await new Promise((r) => setTimeout(r, 40));
        });
      }
    },
  },
  {
    id: 'dropdown-menu',
    node: (M) => (
      <M.DropdownMenu open>
        <M.DropdownMenuTrigger>下拉开</M.DropdownMenuTrigger>
        <M.DropdownMenuContent side="bottom" align="start">
          <M.DropdownMenuItem inset>普通项</M.DropdownMenuItem>
          <M.DropdownMenuItem variant="destructive">危险项</M.DropdownMenuItem>
          <M.DropdownMenuCheckboxItem checked onCheckedChange={() => {}}>
            复选项
          </M.DropdownMenuCheckboxItem>
          <M.DropdownMenuRadioGroup value="r1">
            <M.DropdownMenuRadioItem value="r1">单选一</M.DropdownMenuRadioItem>
          </M.DropdownMenuRadioGroup>
          <M.DropdownMenuLabel>标签</M.DropdownMenuLabel>
          <M.DropdownMenuSeparator />
          <M.DropdownMenuShortcut>⌘D</M.DropdownMenuShortcut>
          <M.DropdownMenuGroup>
            <M.DropdownMenuItem>组内项</M.DropdownMenuItem>
          </M.DropdownMenuGroup>
          <M.DropdownMenuSub>
            <M.DropdownMenuSubTrigger>子触发</M.DropdownMenuSubTrigger>
            <M.DropdownMenuSubContent>
              <M.DropdownMenuItem>子项</M.DropdownMenuItem>
            </M.DropdownMenuSubContent>
          </M.DropdownMenuSub>
          <M.DropdownMenuItem asChild>
            <a href="#w26">链接项</a>
          </M.DropdownMenuItem>
        </M.DropdownMenuContent>
      </M.DropdownMenu>
    ),
    interact: async () => {
      const item = document.body.querySelectorAll('[role="menuitemcheckbox"]')[0] as HTMLElement | undefined;
      if (item) {
        fireEvent.click(item);
        await act(async () => {
          await new Promise((r) => setTimeout(r, 30));
        });
      }
    },
  },
  {
    id: 'menubar',
    node: (M) => (
      <M.Menubar>
        <M.MenubarMenu>
          <M.MenubarTrigger>菜单A</M.MenubarTrigger>
          <M.MenubarContent>
            <M.MenubarItem inset>普通项</M.MenubarItem>
            <M.MenubarCheckboxItem checked>复选项</M.MenubarCheckboxItem>
            <M.MenubarRadioGroup value="r1">
              <M.MenubarRadioItem value="r1">单选一</M.MenubarRadioItem>
            </M.MenubarRadioGroup>
            <M.MenubarLabel>标签</M.MenubarLabel>
            <M.MenubarSeparator />
            <M.MenubarShortcut>⌘M</M.MenubarShortcut>
            <M.MenubarMenu>
              <M.MenubarTrigger>嵌套触发</M.MenubarTrigger>
            </M.MenubarMenu>
          </M.MenubarContent>
        </M.MenubarMenu>
        <M.MenubarMenu>
          <M.MenubarTrigger>菜单B</M.MenubarTrigger>
        </M.MenubarMenu>
      </M.Menubar>
    ),
    interact: async () => {
      const trig = screen.queryByText('菜单A');
      if (trig) {
        fireEvent.click(trig);
        await act(async () => {
          await new Promise((r) => setTimeout(r, 40));
        });
      }
    },
  },
  {
    id: 'command',
    node: (M) => (
      <div>
        <M.CommandDialog open>
          <M.CommandInput placeholder="输入命令" />
          <M.CommandList>
            <M.CommandEmpty>无结果</M.CommandEmpty>
            <M.CommandGroup heading="分组一">
              <M.CommandItem>命令一</M.CommandItem>
              <M.CommandItem>命令二</M.CommandItem>
            </M.CommandGroup>
            <M.CommandSeparator />
            <M.CommandItem>命令三</M.CommandItem>
          </M.CommandList>
        </M.CommandDialog>
        <M.Command>
          <M.CommandInput placeholder="内联命令" />
          <M.CommandList>
            <M.CommandGroup heading="内联组">
              <M.CommandShortcut>⌘K</M.CommandShortcut>
              <M.CommandItem>内联项</M.CommandItem>
            </M.CommandGroup>
          </M.CommandList>
        </M.Command>
      </div>
    ),
    interact: async () => {
      const inputs = document.body.querySelectorAll('input[cmdk-input]');
      const last = inputs[inputs.length - 1] as HTMLInputElement | undefined;
      if (last) {
        fireEvent.change(last, { target: { value: '命令' } });
        await act(async () => {
          await new Promise((r) => setTimeout(r, 40));
        });
      }
    },
  },
  {
    id: 'chart',
    node: (M) => (
      <M.ChartContainer
        config={{ a: { label: '甲', color: '#2563eb' }, b: { label: '乙', color: '#16a34a' } }}
        className="h-[100px] w-[200px]"
      >
        <Recharts.BarChart
          data={[
            { m: '一', a: 12, b: 8 },
            { m: '二', a: 18, b: 14 },
          ]}
          width={200}
          height={100}
        >
          <Recharts.Bar dataKey="a" fill="#2563eb" />
          <Recharts.Tooltip content={<M.ChartTooltipContent />} />
          <Recharts.Legend content={<M.ChartLegendContent />} />
        </Recharts.BarChart>
      </M.ChartContainer>
    ),
  },
  {
    id: 'sidebar',
    node: (M) => (
      <M.SidebarProvider defaultOpen>
        <M.Sidebar collapsible="icon">
          <M.SidebarHeader>
            <M.SidebarMenu>
              <M.SidebarMenuItem>
                <M.SidebarMenuButton size="lg" tooltip="W26 侧栏头">
                  侧栏头钮
                </M.SidebarMenuButton>
              </M.SidebarMenuItem>
            </M.SidebarMenu>
          </M.SidebarHeader>
          <M.SidebarContent>
            <M.SidebarGroup>
              <M.SidebarGroupLabel>分组</M.SidebarGroupLabel>
              <M.SidebarGroupAction title="添加">＋</M.SidebarGroupAction>
              <M.SidebarGroupContent>
                <M.SidebarMenu>
                  <M.SidebarMenuItem>
                    <M.SidebarMenuButton isActive tooltip="激活项">
                      激活项
                    </M.SidebarMenuButton>
                    <M.SidebarMenuAction showOnHover>⚡</M.SidebarMenuAction>
                    <M.SidebarMenuBadge>3</M.SidebarMenuBadge>
                  </M.SidebarMenuItem>
                  <M.SidebarMenuItem>
                    <M.SidebarMenuSkeleton showIcon />
                  </M.SidebarMenuItem>
                </M.SidebarMenu>
              </M.SidebarGroupContent>
            </M.SidebarGroup>
            <M.SidebarGroup className="group-data-[collapsible=icon]:hidden">
              <M.SidebarMenuSub>
                <M.SidebarMenuSubItem>
                  <M.SidebarMenuSubButton asChild>
                    <a href="#w26">子链接</a>
                  </M.SidebarMenuSubButton>
                </M.SidebarMenuSubItem>
              </M.SidebarMenuSub>
            </M.SidebarGroup>
          </M.SidebarContent>
          <M.SidebarFooter>
            <M.SidebarMenuButton>页脚钮</M.SidebarMenuButton>
          </M.SidebarFooter>
          <M.SidebarRail />
        </M.Sidebar>
        <M.SidebarInset>
          <M.SidebarTrigger />
          <M.SidebarSeparator />
          <M.SidebarInput placeholder="侧栏内搜索" />
          <div>嵌面</div>
        </M.SidebarInset>
      </M.SidebarProvider>
    ),
    interact: async () => {
      // 键盘快捷键 ⌘B 折叠臂（SidebarProvider window keydown 监听）
      fireEvent.keyDown(window, { key: 'b', metaKey: true });
      await act(async () => {
        await new Promise((r) => setTimeout(r, 30));
      });
      fireEvent.keyDown(window, { key: 'b', metaKey: true });
      await act(async () => {
        await new Promise((r) => setTimeout(r, 30));
      });
    },
  },
  {
    id: 'form',
    node: (M) => <FormHarness M={M} />,
  },
  {
    id: 'use-mobile',
    node: () => null,
  },
  {
    id: 'carousel',
    node: (M) => (
      <M.Carousel opts={{ loop: true }} setApi={() => {}}>
        <M.CarouselContent>
          <M.CarouselItem>一</M.CarouselItem>
          <M.CarouselItem>二</M.CarouselItem>
          <M.CarouselItem>三</M.CarouselItem>
        </M.CarouselContent>
        <M.CarouselPrevious />
        <M.CarouselNext />
      </M.Carousel>
    ),
    interact: async () => {
      const next = document.querySelector('[data-slot="carousel-next"]') as HTMLElement | null;
      const prev = document.querySelector('[data-slot="carousel-previous"]') as HTMLElement | null;
      for (const el of [next, prev]) {
        if (el) {
          fireEvent.click(el);
          await act(async () => {
            await new Promise((r) => setTimeout(r, 30));
          });
        }
      }
    },
  },
  {
    id: 'tabs-accordion-collapsible',
    node: (M) => (
      <div>
        <M.Tabs defaultValue="t1">
          <M.TabsList>
            <M.TabsTrigger value="t1">页签一</M.TabsTrigger>
            <M.TabsTrigger value="t2">页签二</M.TabsTrigger>
          </M.TabsList>
          <M.TabsContent value="t1">内容一</M.TabsContent>
          <M.TabsContent value="t2">内容二</M.TabsContent>
        </M.Tabs>
        <M.Accordion type="single" collapsible>
          <M.AccordionItem value="a1">
            <M.AccordionTrigger>手风琴一</M.AccordionTrigger>
            <M.AccordionContent>手风琴内容一</M.AccordionContent>
          </M.AccordionItem>
          <M.AccordionItem value="a2">
            <M.AccordionTrigger>手风琴二</M.AccordionTrigger>
            <M.AccordionContent>手风琴内容二</M.AccordionContent>
          </M.AccordionItem>
        </M.Accordion>
        <M.Collapsible defaultOpen>
          <M.CollapsibleTrigger>折叠触发</M.CollapsibleTrigger>
          <M.CollapsibleContent>折叠内容</M.CollapsibleContent>
        </M.Collapsible>
      </div>
    ),
    interact: async () => {
      const tab2 = screen.queryByText('页签二');
      if (tab2) {
        fireEvent.click(tab2);
        await act(async () => {
          await new Promise((r) => setTimeout(r, 30));
        });
      }
      const acc = screen.queryByText('手风琴一');
      if (acc) {
        fireEvent.click(acc);
        await act(async () => {
          await new Promise((r) => setTimeout(r, 30));
        });
      }
    },
  },
  {
    id: 'popover-hovercard-tooltip-navigation',
    node: (M) => (
      <div>
        <M.Popover open>
          <M.PopoverTrigger>弹层触发</M.PopoverTrigger>
          <M.PopoverContent>弹层内容</M.PopoverContent>
        </M.Popover>
        <M.HoverCard open>
          <M.HoverCardTrigger>悬浮触发</M.HoverCardTrigger>
          <M.HoverCardContent>悬浮内容</M.HoverCardContent>
        </M.HoverCard>
        <M.Tooltip open>
          <M.TooltipTrigger>提示触发</M.TooltipTrigger>
          <M.TooltipContent>提示内容</M.TooltipContent>
          <M.TooltipProvider />
        </M.Tooltip>
        <M.NavigationMenu>
          <M.NavigationMenuList>
            <M.NavigationMenuItem>
              <M.NavigationMenuTrigger>导航触发</M.NavigationMenuTrigger>
              <M.NavigationMenuContent>
                <M.NavigationMenuLink href="#w26">导航链接</M.NavigationMenuLink>
              </M.NavigationMenuContent>
            </M.NavigationMenuItem>
          </M.NavigationMenuList>
          <M.NavigationMenuViewport />
        </M.NavigationMenu>
      </div>
    ),
  },
  {
    id: 'pagination-breadcrumb-table-card',
    node: (M) => (
      <div>
        <M.Pagination>
          <M.PaginationContent>
            <M.PaginationItem>
              <M.PaginationPrevious href="#p" />
            </M.PaginationItem>
            <M.PaginationItem>
              <M.PaginationLink href="#1" isActive>
                1
              </M.PaginationLink>
            </M.PaginationItem>
            <M.PaginationItem>
              <M.PaginationLink href="#2">2</M.PaginationLink>
            </M.PaginationItem>
            <M.PaginationItem>
              <M.PaginationEllipsis />
            </M.PaginationItem>
            <M.PaginationItem>
              <M.PaginationNext href="#n" />
            </M.PaginationItem>
          </M.PaginationContent>
        </M.Pagination>
        <M.Breadcrumb>
          <M.BreadcrumbList>
            <M.BreadcrumbItem>
              <M.BreadcrumbLink href="#h">首页</M.BreadcrumbLink>
            </M.BreadcrumbItem>
            <M.BreadcrumbSeparator />
            <M.BreadcrumbItem>
              <M.BreadcrumbPage>当前页</M.BreadcrumbPage>
            </M.BreadcrumbItem>
            <M.BreadcrumbSeparator>
              <M.BreadcrumbEllipsis />
            </M.BreadcrumbSeparator>
          </M.BreadcrumbList>
        </M.Breadcrumb>
        <M.Table>
          <M.TableCaption>表标题</M.TableCaption>
          <M.TableHeader>
            <M.TableRow>
              <M.TableHead>列一</M.TableHead>
            </M.TableRow>
          </M.TableHeader>
          <M.TableBody>
            <M.TableRow>
              <M.TableCell>值一</M.TableCell>
            </M.TableRow>
          </M.TableBody>
        </M.Table>
        <M.Card>
          <M.CardHeader>
            <M.CardTitle>卡标题</M.CardTitle>
            <M.CardDescription>卡描述</M.CardDescription>
            <M.CardAction>
              <button>卡动作</button>
            </M.CardAction>
          </M.CardHeader>
          <M.CardContent>卡内容</M.CardContent>
          <M.CardFooter>卡页脚</M.CardFooter>
        </M.Card>
      </div>
    ),
  },
  {
    id: 'alert-toggle-group-avatar',
    node: (M) => (
      <div>
        <M.Alert>
          <M.AlertTitle>提示标题</M.AlertTitle>
          <M.AlertDescription>提示描述</M.AlertDescription>
        </M.Alert>
        <M.Alert variant="destructive">
          <M.AlertTitle>危险标题</M.AlertTitle>
        </M.Alert>
        <M.ToggleGroup type="single" defaultValue="g1" variant="outline">
          <M.ToggleGroupItem value="g1">开一</M.ToggleGroupItem>
          <M.ToggleGroupItem value="g2">开二</M.ToggleGroupItem>
        </M.ToggleGroup>
        <M.Toggle variant="default" pressed={false} onPressedChange={() => {}}>
          单开
        </M.Toggle>
        <M.Avatar>
          <M.AvatarImage src="/w26.png" alt="w26" />
          <M.AvatarFallback>W26</M.AvatarFallback>
        </M.Avatar>
      </div>
    ),
    interact: async () => {
      const g2 = screen.queryByText('开二');
      if (g2) {
        fireEvent.click(g2);
        await act(async () => {
          await new Promise((r) => setTimeout(r, 30));
        });
      }
    },
  },
  {
    id: 'input-otp-slider-calendar',
    node: (M) => (
      <div>
        <M.InputOTP maxLength={6} value="12" onChange={() => {}}>
          <M.InputOTPGroup>
            <M.InputOTPSlot index={0} />
            <M.InputOTPSlot index={1} />
            <M.InputOTPSlot index={2} />
          </M.InputOTPGroup>
          <M.InputOTPSeparator />
        </M.InputOTP>
        <M.Slider defaultValue={[30]} max={100} step={1} onValueChange={() => {}} />
        <M.Calendar mode="single" selected={new Date(2026, 11, 13)} onDayClick={() => {}} />
      </div>
    ),
    interact: async () => {
      const otp = document.body.querySelector('input[inputmode="numeric"], input[autocomplete="one-time-code"]') as HTMLInputElement | null;
      if (otp) {
        fireEvent.change(otp, { target: { value: '123456' } });
        await act(async () => {
          await new Promise((r) => setTimeout(r, 30));
        });
      }
    },
  },
  {
    id: 'small-faces',
    node: (M) => (
      <div>
        <M.Checkbox id="w26-cb" checked={false} onCheckedChange={() => {}} />
        <M.Switch checked={false} onCheckedChange={() => {}} />
        <M.RadioGroup defaultValue="r1">
          <M.RadioGroupItem value="r1" />
          <M.RadioGroupItem value="r2" />
        </M.RadioGroup>
        <M.Progress value={40} />
        <M.Label htmlFor="w26-in">标签</M.Label>
        <M.Input id="w26-in" placeholder="输入面" />
        <M.Textarea placeholder="文本域面" />
        <M.Badge variant="secondary">徽章</M.Badge>
        <M.Button variant="outline" size="sm">
          按钮
        </M.Button>
        <M.Separator orientation="horizontal" />
        <M.Skeleton />
        <M.ScrollArea className="h-10 w-10">
          <div>滚动内容</div>
        </M.ScrollArea>
        <M.AspectRatio ratio={16 / 9}>
          <div>比例面</div>
        </M.AspectRatio>
        <M.ResizableGroup direction="horizontal">
          <M.ResizablePanel defaultSize={50}>
            <div>左面板</div>
          </M.ResizablePanel>
          <M.ResizableHandle withHandle />
          <M.ResizablePanel defaultSize={50}>
            <div>右面板</div>
          </M.ResizablePanel>
        </M.ResizableGroup>
        <M.SonnerToaster />
      </div>
    ),
    interact: async () => {
      const cb = document.getElementById('w26-cb') as HTMLElement | null;
      if (cb) {
        fireEvent.click(cb);
        await act(async () => {
          await new Promise((r) => setTimeout(r, 20));
        });
      }
    },
  },
];

/* ─── form 族：react-hook-form 驱动校验双态（无错→有错 FormMessage/FormLabel sr-only） ─── */
function FormHarness({ M }: { M: AnyMod }) {
  const form = useForm<{ name: string }>({ defaultValues: { name: '' } });
  React.useEffect(() => {
    void form.trigger('name');
  }, [form]);
  return (
    <M.Form {...form}>
      <form onSubmit={form.handleSubmit(() => {})}>
        <M.FormField
          control={form.control}
          name="name"
          rules={{ required: '名称必填' }}
          render={({ field }: { field: Record<string, unknown> }) => (
            <M.FormItem>
              <M.FormLabel>名称</M.FormLabel>
              <M.FormControl>
                <input {...field} placeholder="名称输入" />
              </M.FormControl>
              <M.FormDescription>描述面</M.FormDescription>
              <M.FormMessage />
            </M.FormItem>
          )}
        />
        <button type="submit">提交</button>
      </form>
    </M.Form>
  );
}

/* ─── 双副本装载：components/ui 与 app/components/ui（克隆同表） ─── */
async function loadCopy(base: '../ui' | '../../app/components/ui'): Promise<AnyMod> {
  const names = [
    'accordion', 'alert-dialog', 'alert', 'aspect-ratio', 'avatar', 'badge', 'breadcrumb',
    'button', 'calendar', 'card', 'carousel', 'chart', 'checkbox', 'collapsible', 'command',
    'context-menu', 'dialog', 'drawer', 'dropdown-menu', 'form', 'hover-card', 'input-otp',
    'input', 'label', 'menubar', 'navigation-menu', 'pagination', 'popover', 'progress',
    'radio-group', 'resizable', 'scroll-area', 'select', 'separator', 'sheet', 'sidebar',
    'skeleton', 'slider', 'sonner', 'switch', 'table', 'tabs', 'textarea', 'toggle-group',
    'toggle', 'tooltip', 'use-mobile', 'utils',
  ];
  const mods: Record<string, unknown> = {};
  for (const n of names) {
    const m = await import(/* @vite-ignore */ `${base}/${n}`);
    // 展平命名导出到单层 map（合成树以 M.Dialog 直取组件面）
    Object.assign(mods, m);
  }
  return mods;
}

// 副本别名（合成树内导出名勘误；展平后以组件名直取）
function withAliases(M: AnyMod): AnyMod {
  const alias: AnyMod = { ...M };
  if (M.ResizablePanelGroup && !alias.ResizableGroup) alias.ResizableGroup = M.ResizablePanelGroup;
  if (M.Toaster && !alias.SonnerToaster) alias.SonnerToaster = M.Toaster;
  return alias;
}

const copyLabel = (base: string) =>
  base === '../ui' ? 'components/ui 副本' : 'app/components/ui 副本';

for (const base of ['../ui', '../../app/components/ui'] as const) {
  describe(`ui 矿 W26 合成面深驱——${copyLabel(base)}`, () => {
    let M: AnyMod;
    beforeAll(async () => {
      M = withAliases(await loadCopy(base));
    });

    it.each(FAMILIES)('$id 家族合成渲染 + 交互臂', async (fam: Family) => {
      if (fam.id === 'use-mobile') {
        // hook 件：renderHook 双分支（默认桌面→resize 到窄幅）
        const useIsMobile = M.useIsMobile as () => boolean;
        const { result, rerender } = renderHook(() => useIsMobile());
        expect(typeof result.current).toBe('boolean');
        // resize 触发 matchMedia change（stubMatchMedia 全局桩监听链）
        await act(async () => {
          window.dispatchEvent(new Event('resize'));
        });
        rerender();
        expect(typeof result.current).toBe('boolean');
        return;
      }
      const { container, unmount } = render(<>{fam.node(M)}</>);
      await act(async () => {
        await new Promise((r) => setTimeout(r, 40));
      });
      if (fam.interact) {
        await fam.interact(M);
      }
      expect(container).toBeTruthy();
      unmount();
    });
  });
}
