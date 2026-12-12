/**
 * @file ui-mine-w13.test.tsx
 * @description W13 ui 矿二批——chart.tsx（63S）+ sidebar.tsx 深臂（W12 首采
 *   渲染面后余量）+ update-manager.ts 事件分发深臂。
 *   断链共享桩约束：ai 包 '@/hooks/use-mobile' 断链（src/hooks 仅 index.ts）→
 *   vi.mock 工厂承接可控 useIsMobile（桌面/移动双形态切换）——本文件图内
 *   chart/sidebar/update-manager 三面无其他断链，工厂不遮蔽任何可解析模块。
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-12
 * @updated 2026-12-12
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, ui, chart, sidebar, update-manager, w13
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import {
  stubIntersectionObserver,
  stubResizeObserver,
  stubPointerCapture,
  stubMatchMedia,
  stubElementFromPoint,
  silenceConsole,
} from '../../../../ui/src/__tests__/helpers';

/* 可控 useIsMobile（断链承接——桌面/移动双形态） */
const mobileControl = vi.hoisted(() => {
  return { isMobile: false };
});
vi.mock('@/hooks/use-mobile', () => {
  return {
    useIsMobile: () => mobileControl.isMobile,
  };
});

/* ─── chart ─── */
import {
  ChartContainer,
  ChartTooltip,
  ChartLegend,
  ChartTooltipContent,
  ChartLegendContent,
  ChartStyle,
  type ChartConfig,
} from '../chart';

/* ─── sidebar 深臂 ─── */
import {
  SidebarProvider,
  Sidebar,
  SidebarTrigger,
  SidebarRail,
  SidebarInset,
  SidebarInput,
  SidebarHeader,
  SidebarFooter,
  SidebarSeparator,
  SidebarContent,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
  useSidebar,
} from '../sidebar';

/* ─── update-manager ─── */
import { ComponentUpdateManager } from '../update-manager';
import { ComponentVersionManager } from '../versioning';

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  stubElementFromPoint();
  silenceConsole();
  mobileControl.isMobile = false;
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const noop = () => {};

/* ══════════════ chart ══════════════ */
describe('W13 chart 全臂', () => {
  const config: ChartConfig = {
    desktop: { label: '桌面端', color: '#2563eb' },
    mobile: { label: '移动端', theme: { light: '#60a5fa', dark: '#3b82f6' } },
    iconed: { label: '带图标', icon: () => React.createElement('span', null, 'ICO') },
  };

  it('ChartContainer：config id/chartId + ChartStyle 双主题 CSS 变量（color 臂 + theme 臂）+ 无 colorConfig null 臂', () => {
    const { container } = render(
      <ChartContainer config={config} id="w13" className="probe-class">
        <div>children 占位</div>
      </ChartContainer>,
    );
    expect(container.querySelector('[data-chart="chart-w13"]')).not.toBeNull();
    expect(container.textContent).toContain('children 占位');
    // ChartStyle：<style> 注入双主题变量（light 无前缀 + .dark 前缀）
    const style = container.querySelector('style');
    expect(style).not.toBeNull();
    const css = style!.textContent ?? '';
    expect(css).toContain('--color-desktop: #2563eb');
    expect(css).toContain('--color-mobile: #60a5fa');
    expect(css).toContain('.dark [data-chart=chart-w13]');
    expect(css).toContain('--color-mobile: #3b82f6');
    // 空配置（无 color/theme）→ ChartStyle null 臂
    const { container: empty } = render(
      <ChartContainer config={{ plain: { label: '无色' } }}>
        <div>x</div>
      </ChartContainer>,
    );
    expect(empty.querySelector('style')).toBeNull();
  });

  it('ChartTooltipContent：!active / !payload 双 null 臂 + 全量渲染（indicator dot/line/dashed + hideLabel/hideIndicator + formatter + icon + value 千分位）', () => {
    // null 臂（ChartStyle 的 style 文本计入 textContent——断言无 tooltip 网格标签）
    const { container: inactive } = render(
      <ChartContainer config={config}>
        <ChartTooltipContent active={false} payload={[]} />
      </ChartContainer>,
    );
    expect(inactive.textContent).not.toContain('桌面端');
    const { container: emptyPayload } = render(
      <ChartContainer config={config}>
        <ChartTooltipContent active={true} payload={undefined} />
      </ChartContainer>,
    );
    expect(emptyPayload.textContent).not.toContain('桌面端');

    // 全量渲染（双 payload 项 → nestLabel false；dot indicator；recharts 契约——每项含 payload）
    const payload = [
      { dataKey: 'desktop', name: 'desktop', value: 12345, color: '#2563eb', payload: { fill: '#ff0000' } },
      { name: 'mobile', value: 999, color: '#60a5fa', payload: { fill: '#00ff00' } },
    ];
    const { container: full } = render(
      <ChartContainer config={config}>
        <ChartTooltipContent active={true} payload={payload as never} label="desktop" />
      </ChartContainer>,
    );
    expect(full.textContent).toContain('桌面端'); // label 经 config 标签化（label === 'desktop' ∈ config key）
    expect(full.textContent).toContain('移动端');
    expect(full.textContent).toContain('12,345'); // toLocaleString
    // indicator line/dashed 形态（单 payload 项 → nestLabel true）
    const { container: dashed } = render(
      <ChartContainer config={config}>
        <ChartTooltipContent
          active={true}
          payload={[payload[0]] as never}
          indicator="dashed"
          labelKey="label"
          nameKey="name"
        />
      </ChartContainer>,
    );
    expect(dashed.textContent).toContain('桌面端');
    // hideLabel + hideIndicator + formatter 臂
    const { container: hidden } = render(
      <ChartContainer config={config}>
        <ChartTooltipContent
          active={true}
          payload={[payload[0]] as never}
          hideLabel
          hideIndicator
          formatter={(value, name) => React.createElement('div', null, `格式化:${String(name)}`)}
        />
      </ChartContainer>,
    );
    expect(hidden.textContent).toContain('格式化:desktop');
    // labelFormatter 臂 + !value null 臂（label 不在 config 且非 string label）
    const { container: lf } = render(
      <ChartContainer config={config}>
        <ChartTooltipContent
          active={true}
          payload={[{ name: 'desktop', value: 1, payload: { fill: '#123456' } } as never]}
          labelFormatter={(v) => `LF:${String(v)}`}
        />
      </ChartContainer>,
    );
    expect(lf.textContent).toContain('LF:');
  });

  it('ChartLegendContent：payload null 臂 + icon/color 双形态 + verticalAlign top/bottom + hideIcon', () => {
    const { container: none } = render(
      <ChartContainer config={config}>
        <ChartLegendContent payload={undefined} />
      </ChartContainer>,
    );
    expect(none.textContent).not.toContain('桌面端');
    const payload = [
      { value: 'desktop', dataKey: 'desktop', color: '#2563eb' },
      { value: 'iconed', dataKey: 'iconed', color: '#333' },
    ];
    const { container: top } = render(
      <ChartContainer config={config}>
        <ChartLegendContent payload={payload as never} verticalAlign="top" />
      </ChartContainer>,
    );
    expect(top.textContent).toContain('桌面端');
    expect(top.textContent).toContain('带图标');
    const { container: bottomHidden } = render(
      <ChartContainer config={config}>
        <ChartLegendContent payload={payload as never} hideIcon />
      </ChartContainer>,
    );
    expect(bottomHidden.textContent).toContain('桌面端');
  });

  it('ChartTooltip/ChartLegend 为 recharts 透传导出 + useChart 脱容器抛错', () => {
    expect(ChartTooltip).toBeTruthy();
    expect(ChartLegend).toBeTruthy();
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(noop);
    expect(() => render(<ChartTooltipContent active={true} payload={[{ name: 'x', value: 1 }] as never} />)).toThrow(
      'useChart must be used within a <ChartContainer />',
    );
    consoleSpy.mockRestore();
  });
});

/* ══════════════ sidebar 深臂 ══════════════ */
function renderSidebarTree() {
  return render(
    <SidebarProvider>
      <Sidebar side="left" variant="sidebar">
        <SidebarHeader>头部</SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>分组标签</SidebarGroupLabel>
            <SidebarGroupAction onClick={noop}>组操作</SidebarGroupAction>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton isActive tooltip="菜单提示">菜单项</SidebarMenuButton>
                  <SidebarMenuAction showOnHover>行操作</SidebarMenuAction>
                  <SidebarMenuBadge>3</SidebarMenuBadge>
                </SidebarMenuItem>
                <SidebarMenuSkeleton showIcon />
              </SidebarMenu>
              <SidebarMenuSub>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton size="sm" isActive>子项A</SidebarMenuSubButton>
                </SidebarMenuSubItem>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton size="md">子项B</SidebarMenuSubButton>
                </SidebarMenuSubItem>
              </SidebarMenuSub>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>脚注</SidebarFooter>
        <SidebarSeparator />
        <SidebarInput placeholder="侧栏搜索" />
        <SidebarRail />
      </Sidebar>
      <SidebarInset>主区</SidebarInset>
      <SidebarTrigger />
    </SidebarProvider>,
  );
}

describe('W13 sidebar 深臂', () => {
  it('桌面态：Trigger 点击翻转（cookie 落写）+ Ctrl/Meta+B 快捷键链 + 非匹配键守卫 + Rail 点击翻转', async () => {
    const { container } = renderSidebarTree();
    await act(async () => {
      await new Promise((r) => setTimeout(r, 10));
    });
    expect(container.textContent).toContain('菜单项');
    const trigger = container.querySelector('[data-sidebar="trigger"]') as HTMLElement;
    expect(trigger).not.toBeNull();
    // 翻转 → cookie=false（open true → false）
    await userEvent.setup({ delay: 0 }).click(trigger);
    expect(document.cookie).toContain('sidebar:state=false');
    // 再翻 → cookie=true
    await userEvent.setup({ delay: 0 }).click(trigger);
    expect(document.cookie).toContain('sidebar:state=true');
    // 快捷键（ctrlKey 臂）
    fireEvent.keyDown(window, { key: 'b', ctrlKey: true });
    expect(document.cookie).toContain('sidebar:state=false');
    // metaKey 臂
    fireEvent.keyDown(window, { key: 'b', metaKey: true });
    expect(document.cookie).toContain('sidebar:state=true');
    // 非匹配守卫：无修饰键 b / 修饰键非 b —— 均不翻转
    fireEvent.keyDown(window, { key: 'b' });
    expect(document.cookie).toContain('sidebar:state=true');
    fireEvent.keyDown(window, { key: 'x', ctrlKey: true });
    expect(document.cookie).toContain('sidebar:state=true');
    // Rail 点击翻转
    const rail = container.querySelector('[data-sidebar="rail"]') as HTMLElement;
    expect(rail).not.toBeNull();
    await userEvent.setup({ delay: 0 }).click(rail);
    expect(document.cookie).toContain('sidebar:state=false');
  });

  it('受控形态：open=false + onOpenChange 回调翻转真臂', async () => {
    const onOpenChange = vi.fn();
    const { container } = render(
      <SidebarProvider open={false} onOpenChange={onOpenChange}>
        <Sidebar>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild>
                <button>受控项</button>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </Sidebar>
        <SidebarTrigger />
      </SidebarProvider>,
    );
    const trigger = container.querySelector('[data-sidebar="trigger"]') as HTMLElement;
    await userEvent.setup({ delay: 0 }).click(trigger);
    expect(onOpenChange).toHaveBeenCalledWith(true);
    // open=false → Sidebar 根 data-state=collapsed
    const collapsedRoot = container.querySelector('[data-state="collapsed"][data-variant="sidebar"]');
    expect(collapsedRoot).not.toBeNull();
  });

  it('collapsible=none 直渲染臂 + floating/inset/right 三变体 data 属性臂', () => {
    const { container } = render(
      <SidebarProvider>
        <Sidebar collapsible="none">
          <div>直渲染内容</div>
        </Sidebar>
        <Sidebar variant="floating" />
        <Sidebar variant="inset" />
        <Sidebar side="right" />
      </SidebarProvider>,
    );
    expect(container.textContent).toContain('直渲染内容');
    expect(container.innerHTML).toContain('data-variant="floating"');
    expect(container.innerHTML).toContain('data-variant="inset"');
    expect(container.innerHTML).toContain('data-side="right"');
  });

  it('移动态（useIsMobile=true）：Sidebar 走 Sheet 承载 + Trigger setOpenMobile 翻转', async () => {
    mobileControl.isMobile = true;
    const { container } = render(
      <SidebarProvider>
        <Sidebar>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton>移动菜单</SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </Sidebar>
        <SidebarTrigger />
      </SidebarProvider>,
    );
    // 移动态：桌面双 div 不渲染（hidden md:block 缺席）——Sheet 分支生效
    expect(container.innerHTML).not.toContain('data-variant="sidebar"');
    const trigger = container.querySelector('[data-sidebar="trigger"]') as HTMLElement;
    await userEvent.setup({ delay: 0 }).click(trigger);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });
    // openMobile=true → SheetContent 门户渲染（data-mobile 侧栏）
    const mobileSidebar = document.body.querySelector('[data-sidebar="sidebar"][data-mobile="true"]');
    expect(mobileSidebar).not.toBeNull();
    expect(document.body.textContent).toContain('移动菜单');
  });

  it('useSidebar 脱 Provider 抛错守卫', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(noop);
    expect(() => render(<SidebarTrigger />)).toThrow('useSidebar must be used within a SidebarProvider.');
    consoleSpy.mockRestore();
  });

  it('MenuButton tooltip 对象形态 + tooltip 折叠态隐藏臂（state=collapsed → hidden=false 语义翻转）', async () => {
    // expanded 态：TooltipContent hidden=true（state !== "collapsed"）
    const expanded = render(
      <SidebarProvider defaultOpen={true}>
        <Sidebar>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton tooltip={{ children: '对象提示' }}>展开菜单</SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </Sidebar>
      </SidebarProvider>,
    );
    expect(expanded.container.textContent).toContain('展开菜单');
    // collapsed 态（受控 open=false）——tooltip 分支仍渲染
    const collapsed = render(
      <SidebarProvider open={false} onOpenChange={noop}>
        <Sidebar>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton tooltip="字符串提示" variant="outline" size="lg">折叠菜单</SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </Sidebar>
      </SidebarProvider>,
    );
    expect(collapsed.container.textContent).toContain('折叠菜单');
  });
});

/* ══════════════ update-manager 深臂 ══════════════ */
describe('W13 ComponentUpdateManager 事件分发深臂', () => {
  beforeEach(() => {
    /* 双仓 cast 种子对齐（手法库先例）：双 singleton 跨用例存续——
     * versionManager.componentVersions/libraryInfo.components 与
     * updateManager.eventListeners/updateInterval 均 TS-private 非 #private，
     * 用例间显式清仓保自含性。 */
    const vm = ComponentVersionManager.getInstance() as unknown as {
      componentVersions: Map<string, unknown>;
      libraryInfo: { components: unknown[] };
    };
    vm.componentVersions = new Map();
    vm.libraryInfo.components = [];
    const um = ComponentUpdateManager.getInstance() as unknown as {
      eventListeners: Map<string, unknown[]>;
      updateInterval: ReturnType<typeof setInterval> | null;
    };
    if (um.updateInterval) {
      clearInterval(um.updateInterval);
      um.updateInterval = null;
    }
    um.eventListeners = new Map();
  });

  it('checkForUpdates：有更新 → update_available 事件分发 + 监听器回调 + 通知台；无更新 → 静默臂', async () => {
    const vm = ComponentVersionManager.getInstance();
    const um = ComponentUpdateManager.getInstance();
    // 有更新组件（直接落 hasUpdate——checkForUpdates 恒 {hasUpdate:false} 不覆盖）
    vm.registerComponent({
      name: 'W13Button', version: '1.0.0', lastUpdated: '2026-12-12',
      description: '按钮', hasUpdate: true, latestVersion: '1.2.0',
    });
    // 无更新组件
    vm.registerComponent({
      name: 'W13Card', version: '2.0.0', lastUpdated: '2026-12-12', hasUpdate: false,
    });
    const listener = vi.fn();
    const thrower = vi.fn(() => {
      throw new Error('监听器炸了');
    });
    um.addEventListener('update_available', listener);
    um.addEventListener('update_available', thrower); // triggerEvent catch 臂前置
    um.setNotificationConfig({ enabled: true, duration: 2500, position: 'bottom-left' });
    expect(um.getNotificationConfig().duration).toBe(2500);
    await um.checkForUpdates();
    expect(listener).toHaveBeenCalledWith('update_available', expect.objectContaining({ components: expect.any(Array) }));
    expect(thrower).toHaveBeenCalledTimes(1); // 抛错被 triggerEvent 捕获（console.error silenced）
    // 移除监听器 → 再查无分发
    um.removeEventListener('update_available', listener);
    um.removeEventListener('update_available', thrower);
    const listener2 = vi.fn();
    um.addEventListener('update_available', listener2);
    // 无更新场景：全部 hasUpdate=false → 触发器不跑
    vm.registerComponent({ name: 'W13Button', version: '1.2.0', lastUpdated: '2026-12-12', hasUpdate: false });
    await um.checkForUpdates();
    expect(listener2).not.toHaveBeenCalled();
    um.removeEventListener('update_available', listener2);
    // removeEventListener 未注册监听（不抛）
    expect(() => um.removeEventListener('update_available', listener2)).not.toThrow();
  });

  it('applyUpdate 三态：成功（版本翻转+update_applied 事件）/ 无组件 / 有更新无 latestVersion', async () => {
    const vm = ComponentVersionManager.getInstance();
    const um = ComponentUpdateManager.getInstance();
    vm.registerComponent({
      name: 'W13Modal', version: '1.0.0', lastUpdated: '2026-12-12',
      hasUpdate: true, latestVersion: '2.0.0',
    });
    vm.registerComponent({
      name: 'W13NoLatest', version: '1.0.0', lastUpdated: '2026-12-12', hasUpdate: true,
    });
    const appliedListener = vi.fn();
    um.addEventListener('update_applied', appliedListener);
    // 成功臂
    const ok = await um.applyUpdate('W13Modal');
    expect(ok).toBe(true);
    const comp = vm.getComponentVersion('W13Modal');
    expect(comp?.version).toBe('2.0.0');
    expect(comp?.hasUpdate).toBe(false);
    expect(appliedListener).toHaveBeenCalledWith('update_applied', expect.objectContaining({ component: expect.anything() }));
    // 无组件臂
    expect(await um.applyUpdate('Ghost-Component')).toBe(false);
    // 有更新但无 latestVersion 臂
    expect(await um.applyUpdate('W13NoLatest')).toBe(false);
    um.removeEventListener('update_applied', appliedListener);
  });

  it('applyAllUpdates：混合成功/失败计数 + getUpdateStatusSummary 全量汇总', async () => {
    const vm = ComponentVersionManager.getInstance();
    const um = ComponentUpdateManager.getInstance();
    vm.registerComponent({
      name: 'W13Good', version: '1.0.0', lastUpdated: '2026-12-12', hasUpdate: true, latestVersion: '1.1.0',
    });
    vm.registerComponent({
      name: 'W13Bad', version: '1.0.0', lastUpdated: '2026-12-12', hasUpdate: true, // 无 latestVersion → failed
    });
    vm.registerComponent({
      name: 'W13Idle', version: '3.0.0', lastUpdated: '2026-12-12', hasUpdate: false,
    });
    const result = await um.applyAllUpdates();
    expect(result.applied).toBe(1);
    // failed=1（W13Bad 有更新但无 latestVersion——applyUpdate false 臂）
    expect(result.failed).toBe(1);
    const summary = um.getUpdateStatusSummary();
    expect(summary.totalComponents).toBe(3);
    // W13Bad 未翻转（无 latestVersion 臂原样留存 hasUpdate=true）
    expect(summary.componentsWithUpdates).toBe(1);
    expect(Array.isArray(summary.updateList)).toBe(true);
  });

  it('startAutoUpdateCheck/stopAutoUpdateCheck：立即首查 + 60min 间隔周期查 + 停止 + 重启清旧定时器', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const vm = ComponentVersionManager.getInstance();
    const um = ComponentUpdateManager.getInstance();
    vm.registerComponent({
      name: 'W13Auto', version: '1.0.0', lastUpdated: '2026-12-12', hasUpdate: true, latestVersion: '1.5.0',
    });
    const listener = vi.fn();
    um.addEventListener('update_available', listener);
    // 立即首查
    um.startAutoUpdateCheck(60);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10);
    });
    const afterFirst = listener.mock.calls.length;
    expect(afterFirst).toBeGreaterThanOrEqual(1);
    // 周期查（60min）
    await act(async () => {
      await vi.advanceTimersByTimeAsync(61 * 60 * 1000);
    });
    expect(listener.mock.calls.length).toBeGreaterThan(afterFirst);
    // 重启（清旧定时器臂；重启即触发异步立即首查）→ 停止（clearInterval）
    um.startAutoUpdateCheck(60);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10);
    });
    um.stopAutoUpdateCheck();
    const beforeStop = listener.mock.calls.length;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2 * 60 * 60 * 1000);
    });
    expect(listener.mock.calls.length).toBe(beforeStop);
    um.removeEventListener('update_available', listener);
    vi.useRealTimers();
  });
});
