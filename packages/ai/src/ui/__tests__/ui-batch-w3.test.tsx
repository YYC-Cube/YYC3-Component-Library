/**
 * @file ui-batch-w3.test.tsx
 * @description W3 生长区第三波——ui/ 目录 92 件中 38 件展示层批量渲染（W2 模式复用）
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-05
 * @updated 2026-12-05
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, render, batch, ui, w3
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

import { Button } from "../button";
import { Badge } from "../badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "../card";
import { Alert, AlertTitle, AlertDescription } from "../alert";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../accordion";
import { Avatar, AvatarFallback, AvatarImage } from "../avatar";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbSeparator } from "../breadcrumb";
import { Checkbox } from "../checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../collapsible";
import { Input } from "../input";
import { Label } from "../label";
import { Progress } from "../progress";
import { RadioGroup, RadioGroupItem } from "../radio-group";
import { ScrollArea } from "../scroll-area";
import { Separator } from "../separator";
import { Skeleton } from "../skeleton";
import { Slider } from "../slider";
import { Switch } from "../switch";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "../table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../tabs";
import { Textarea } from "../textarea";
import { Toggle } from "../toggle";
import { ToggleGroup, ToggleGroupItem } from "../toggle-group";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../tooltip";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../select";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "../hover-card";
import { Popover, PopoverContent, PopoverTrigger } from "../popover";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "../empty";
import { DataCard } from "../data-card";
import { BentoGrid } from "../bento-grid";
import { AspectRatio } from "../aspect-ratio";
import { FloatingActionButton } from "../floating-action-button";
import { ButtonGroup } from "../button-group";
import { Spinner } from "../spinner";
import { BrandButton } from "../brand-button";
import { BrandCard } from "../brand-card";
import { BrandBadge } from "../brand-badge";
import { AnimatedLogo } from "../animated-logo";
import { AnimatedBackground } from "../animated-background";
import {
  Command, CommandInput, CommandEmpty, CommandGroup, CommandItem, CommandList,
} from "../command";
import {
  Dialog, DialogTrigger, DialogContent, DialogTitle,
} from "../dialog";
import {
  Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle,
} from "../sheet";
import {
  AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogTitle, AlertDialogAction,
} from "../alert-dialog";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
} from "../dropdown-menu";

const noop = () => {};

describe("W3 · ui/ 展示层批量渲染（38 件）", () => {
  it("基础四件：Button/Badge/Card/Alert", () => {
    const { container } = render(
      <>
        <Button onClick={noop}>主按钮</Button>
        <Button variant="outline" size="sm">次按钮</Button>
        <Button variant="ghost" disabled>禁用按钮</Button>
        <Badge>默认徽章</Badge>
        <Badge variant="secondary">次徽章</Badge>
        <Card>
          <CardHeader>
            <CardTitle>卡片标题</CardTitle>
            <CardDescription>卡片描述</CardDescription>
          </CardHeader>
          <CardContent>卡片内容</CardContent>
          <CardFooter>卡片脚注</CardFooter>
        </Card>
        <Alert>
          <AlertTitle>提示标题</AlertTitle>
          <AlertDescription>提示内容</AlertDescription>
        </Alert>
      </>
    );
    expect(container.textContent).toContain("主按钮");
    expect(container.textContent).toContain("卡片标题");
  });

  it("表单五件：Input/Textarea/Label/Checkbox/Switch", () => {
    const { container } = render(
      <>
        <Input placeholder="输入占位" />
        <Textarea placeholder="文本域占位" />
        <Label htmlFor="f1">字段标签</Label>
        <Checkbox id="f1" />
        <Switch checked onCheckedChange={noop} />
        <Slider defaultValue={[5]} max={10} />
      </>
    );
    expect(container.querySelector("input")).not.toBeNull();
    expect(container.querySelector("textarea")).not.toBeNull();
    expect(container.textContent).toContain("字段标签");
  });

  it("选择两件：Select 触发器 + RadioGroup/ToggleGroup（Radix 组合）", () => {
    const { container } = render(
      <Select>
        <SelectTrigger aria-label="选择项">
          <SelectValue placeholder="请选择" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="a">选项甲</SelectItem>
          <SelectItem value="b">选项乙</SelectItem>
        </SelectContent>
      </Select>
    );
    const { container: c2 } = render(
      <>
        <RadioGroup defaultValue="a">
          <RadioGroupItem value="a" id="ra" />
          <RadioGroupItem value="b" id="rb" />
        </RadioGroup>
        <ToggleGroup type="single" defaultValue="x">
          <ToggleGroupItem value="x">甲</ToggleGroupItem>
          <ToggleGroupItem value="y">乙</ToggleGroupItem>
        </ToggleGroup>
        <Toggle pressed onPressedChange={noop}>切换钮</Toggle>
      </>
    );
    expect(c2.querySelector("#ra")).not.toBeNull();
    expect(container.textContent).toContain("请选择");
  });

  it("布局六件：Separator/Skeleton/ScrollArea/AspectRatio/BentoGrid/Collapsible", () => {
    const { container } = render(
      <>
        <Separator />
        <Skeleton />
        <ScrollArea>滚动内容</ScrollArea>
        <AspectRatio ratio={16 / 9}>比例容器</AspectRatio>
        <BentoGrid>
          <div>格子甲</div>
          <div>格子乙</div>
        </BentoGrid>
        <Collapsible>
          <CollapsibleTrigger>展开钮</CollapsibleTrigger>
          <CollapsibleContent>折叠内容</CollapsibleContent>
        </Collapsible>
      </>
    );
    expect(container.textContent).toContain("格子甲");
    expect(container.textContent).toContain("展开钮");
  });

  it("表格与页签：Table/Tabs/Progress/Avatar", () => {
    const { container } = render(
      <>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>列甲</TableHead>
              <TableHead>列乙</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>甲1</TableCell>
              <TableCell>乙1</TableCell>
            </TableRow>
          </TableBody>
        </Table>
        <Tabs defaultValue="t1">
          <TabsList>
            <TabsTrigger value="t1">页签一</TabsTrigger>
            <TabsTrigger value="t2">页签二</TabsTrigger>
          </TabsList>
          <TabsContent value="t1">内容一</TabsContent>
          <TabsContent value="t2">内容二</TabsContent>
        </Tabs>
        <Progress value={60} />
        <Avatar>
          <AvatarImage src="/x.png" alt="头像" />
          <AvatarFallback>甲</AvatarFallback>
        </Avatar>
      </>
    );
    expect(container.textContent).toContain("列甲");
    expect(container.textContent).toContain("内容一");
  });

  it("浮层四件：Tooltip/HoverCard/Popover/DropdownMenu（provider 包裹）", () => {
    const { container } = render(
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger>悬停我</TooltipTrigger>
          <TooltipContent>悬停提示</TooltipContent>
        </Tooltip>
        <HoverCard>
          <HoverCardTrigger>悬浮卡</HoverCardTrigger>
          <HoverCardContent>悬浮卡内容</HoverCardContent>
        </HoverCard>
        <Popover>
          <PopoverTrigger>弹出钮</PopoverTrigger>
          <PopoverContent>弹出内容</PopoverContent>
        </Popover>
        <DropdownMenu>
          <DropdownMenuTrigger>菜单钮</DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem>菜单项</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </TooltipProvider>
    );
    expect(container.textContent).toContain("悬停我");
    expect(container.textContent).toContain("菜单钮");
  });

  it("空态与面包屑：Empty/Breadcrumb", () => {
    const { container } = render(
      <>
        <Empty>
          <EmptyHeader>
            <EmptyTitle>暂无数据</EmptyTitle>
            <EmptyDescription>空态描述</EmptyDescription>
          </EmptyHeader>
        </Empty>
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/">首页</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>当前页</BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </>
    );
    expect(container.textContent).toContain("暂无数据");
    expect(container.textContent).toContain("首页");
  });

  it("品牌与动效六件：BrandButton/BrandCard/BrandBadge/DataCard/FAB/ButtonGroup", () => {
    const { container } = render(
      <>
        <BrandButton>品牌按钮</BrandButton>
        <BrandCard>品牌卡片</BrandCard>
        <BrandBadge>品牌徽章</BrandBadge>
        <DataCard title="数据卡标题" value={42} />
        <FloatingActionButton />
        <ButtonGroup>
          <Button>组内甲</Button>
          <Button>组内乙</Button>
        </ButtonGroup>
      </>
    );
    expect(container.textContent).toContain("品牌按钮");
    expect(container.textContent).toContain("数据卡标题");
  });

  it("动效两件：AnimatedLogo/AnimatedBackground/Spinner（Sparkles 依赖 @tsparticles 缺件登记）", () => {
    const { container } = render(
      <>
        <AnimatedLogo />
        <AnimatedBackground />
        <Spinner />
      </>
    );
    expect(container.firstElementChild).not.toBeNull();
  });

  it("对话框与抽屉：Dialog/Sheet/AlertDialog（Radix 受控）", () => {
    const { container } = render(
      <>
        <Dialog open>
          <DialogContent>
            <DialogTitle>对话框标题</DialogTitle>
            对话框内容
          </DialogContent>
        </Dialog>
        <Sheet>
          <SheetTrigger>抽屉钮</SheetTrigger>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>抽屉标题</SheetTitle>
            </SheetHeader>
          </SheetContent>
        </Sheet>
        <AlertDialog>
          <AlertDialogTrigger>确认钮</AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogTitle>确认对话框</AlertDialogTitle>
            <AlertDialogAction>确定</AlertDialogAction>
          </AlertDialogContent>
        </AlertDialog>
      </>
    );
    expect(container.textContent).toContain("确认钮");
  });

  it("命令面板：Command（Radix cmdk 组合）", () => {
    const { container } = render(
      <Command>
        <CommandInput placeholder="搜索命令" />
        <CommandList>
          <CommandEmpty>无结果</CommandEmpty>
          <CommandGroup heading="操作">
            <CommandItem>命令甲</CommandItem>
            <CommandItem>命令乙</CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    );
    expect(container.querySelector("input")).not.toBeNull();
    expect(container.textContent).toContain("命令甲");
  });
});
