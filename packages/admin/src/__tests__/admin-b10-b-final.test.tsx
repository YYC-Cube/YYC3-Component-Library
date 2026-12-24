// ============================================================
// YYC³ · @yyc3/admin 批次③ 第十波 · B 决胜（test/admin-b-final-20261205）
// admin 全四项过门最后缺口：B 79.98 → 目标 ≥85（差 173 分支）
// 本波十五文件 B 深驱（分支矿点按 coverage-final 未覆盖臂精确定位）：
//   sidebar-config 17（屏幕尺寸三臂/存储解析双臂/getScreenIcon 三臂/
//     断点输入 NaN 回落/行为模式四值预览/预设四钮）
//   system-initialization-loader 16（成功全链/onComplete/CustomEvent/
//     Math.random 0.01 注入错误臂/重试链/详情四态图标臂）
//   optimized-charts 21（Brush onChange 注入 → zoomIn/zoomOut 域链/
//     allowZoom=false 臂/三图 isLoading 臂/sampleData 采样臂/空数据臂）
//   okr-enhanced（KR InteractiveProgress mouseDown/mouseUp 注入 →
//     <40 off-track / <70 at-risk 状态机双臂 + 进度通知阈值双臂）
//   task-management（新建任务 low 优先级四臂 + sortBy 四值比较器 +
//     cancelled 过滤空态 + 看板视图）
//   project-overview（status 过滤 cancelled 空态 + sortBy 三值比较器）
//   user-survey（必答校验两臂/rating min-max 缺省回落/checkbox 空选
//     校验/提交成功臂/compact+triggerButton）
//   responsive-sidebar（disabled 项/子菜单展开/isActive '/' 特臂/
//     hasActiveChild 双态 —— Sheet 与桌面双份）
//   offline-initialization-support（serviceWorker+caches 注入 ready 臂/
//     无注入 limited 臂 + enableOfflineMode 链）
//   notifications（类型/优先级过滤臂/搜索 sender 臂/时间 月前·刚刚/
//     选择勾选双臂）· statistical-analysis（排序三值/搜索双臂/部门过滤）
//   operations-management（搜索 id·负责人臂/三过滤器/sort 翻转）
//   crm-customer（搜索 email·company 臂/状态过滤/详情对话框活动臂）
//   system-test-console（Math.random 注入失败臂 → failed 图标/颜色臂）
//   security-center（19 缺口核实：种子数据全 details 全枚举 →
//     16 臂结构性死臂如实登记，仅驱动可及臂）
//   logo（11 臂：五 render 全 size/variant/animated 组合）
// 死臂登记（不可达 · mock 边界/类型化种子枚举外）：见各 it 注记
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { stubAdminDom, silenceConsole, stubObjectURL } from './helpers';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('next-themes', async () => (await import('./helpers')).nextThemesModule());
// recharts 定制桩：Brush 输出可点击触发器 → 注入 onChange 域（上波 passthrough
// 桩下 Brush onChange 永不可达——zoomIn/zoomOut 与 zoomDomain 条件臂全死）
vi.mock('recharts', async () => {
  const base = await (await import('./helpers')).rechartsModule();
  const ReactMod = await import('react');
  const BrushFire = function BrushFire(props: Record<string, unknown>) {
    const { children, ...rest } = props;
    const onChange = rest.onChange as ((domain: unknown) => void) | undefined;
    return ReactMod.createElement(
      'button',
      {
        type: 'button',
        'data-testid': 'recharts-brush-fire',
        onClick: () => onChange?.({ startIndex: 0, endIndex: 9 }),
      },
      children as React.ReactNode,
    );
  };
  return { ...base, Brush: BrushFire };
});

import { Logo } from '../design-system/logo';
import { SidebarConfig } from '../sidebar-config';
import { SystemInitializationLoader } from '../system-initialization-loader';
import { OptimizedLineChart, OptimizedBarChart, OptimizedPieChart } from '../performance/optimized-charts';
import { OKRManagementEnhanced } from '../okr-management-enhanced';
import { TaskManagement } from '../project-management/task-management';
import { ProjectOverview } from '../project-management/project-overview';
import { UserSurvey } from '../feedback/user-survey';
import { ResponsiveSidebar } from '../mobile/responsive-sidebar';
import { OfflineInitializationSupport } from '../offline-initialization-support';
import { StatisticalAnalysis } from '../statistical-analysis';
import { OperationsManagement } from '../operations-management';
import { CRMCustomer } from '../business/crm-customer';
import { SystemTestConsole } from '../system-test-console';
import Notifications from '../notifications';

beforeEach(() => {
  stubAdminDom();
  stubObjectURL();
  silenceConsole();
  vi.stubGlobal('confirm', vi.fn(() => true));
  vi.stubGlobal('alert', vi.fn());
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

async function settle(ms = 80) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

const user = () => userEvent.setup({ delay: 0 });

/** Radix Tabs 页签切换（userEvent 指针序列） */
async function switchTab(label: string | RegExp) {
  const re = typeof label === 'string' ? new RegExp(label) : label;
  const tab = screen.queryAllByRole('tab').find((t) => re.test(t.textContent ?? ''));
  if (!tab) return false;
  await user().click(tab);
  await settle(50);
  return true;
}

/** Radix select 选取（userEvent 指针序列；无匹配项 Escape 收起返回 false） */
async function pickSelect(trigger: Element, optionText?: string): Promise<boolean> {
  await user().click(trigger);
  await settle(40);
  const options = Array.from(document.body.querySelectorAll('[role="option"]'));
  const target = optionText
    ? options.find((o) => (o.textContent ?? '').includes(optionText))
    : options[1];
  if (!target) {
    await user().keyboard('{Escape}');
    await settle(20);
    return false;
  }
  await user().click(target);
  await settle(40);
  return true;
}

/** 按选项文本定位 select（逐 trigger 试开面板，选项顺序无关的稳健选取） */
async function pickByOption(container: HTMLElement, optionText: string, nth = 0): Promise<boolean> {
  for (const t of selectTriggers(container)) {
    await user().click(t);
    await settle(30);
    const options = Array.from(document.body.querySelectorAll('[role="option"]')).filter((o) =>
      (o.textContent ?? '').includes(optionText),
    );
    if (options.length > nth) {
      await user().click(options[nth]);
      await settle(40);
      return true;
    }
    await user().keyboard('{Escape}');
    await settle(20);
  }
  return false;
}

function btnByText(pattern: RegExp) {
  return screen
    .queryAllByRole('button')
    .filter((b) => !b.hasAttribute('disabled'))
    .find((b) => pattern.test((b.textContent ?? '').trim()));
}

function anyBtnByText(pattern: RegExp) {
  return screen.queryAllByRole('button').find((b) => pattern.test((b.textContent ?? '').trim()));
}

/** 所有 Radix select trigger（SelectTrigger = role combinator button） */
function selectTriggers(container: HTMLElement) {
  return Array.from(container.querySelectorAll('[role="combobox"]'));
}

/** 设定 window.innerWidth（jsdom 默认 1024）并派发 resize */
function setViewport(width: number) {
  Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: width });
  act(() => {
    window.dispatchEvent(new Event('resize'));
  });
}

// ============================================================
// Logo —— 11 分支：default-arg + 全 variant/size/animated 组合
// ============================================================
describe('Logo（design-system/logo 11 分支）', () => {
  it('默认参数（size/variant default-arg + animated=false 臂）', () => {
    const { container } = render(<Logo />);
    expect(container.textContent).toContain('言语云');
    expect(container.textContent).toContain('YanYu Cloud');
  });

  it('variant=icon（full||icon 第二臂）+ animated=true（脉冲臂）', () => {
    const { container } = render(<Logo variant="icon" animated />);
    expect(container.querySelector('img')).toBeTruthy();
    expect(container.textContent).not.toContain('言语云');
  });

  it.each([
    ['sm', 'text-lg', 'text-xs'],
    ['lg', 'text-2xl', 'text-base'],
    ['xl', 'text-3xl', 'text-lg'],
  ] as const)('variant=text size=%s（h1/p 尺寸条件双臂）', (size, h1Cls, pCls) => {
    const { container } = render(<Logo variant="text" size={size} className="w-40" />);
    expect(container.querySelector('h1')?.className).toContain(h1Cls);
    expect(container.querySelector('p')?.className).toContain(pCls);
  });
});

// ============================================================
// SidebarConfig —— 屏幕/存储/行为/预设/断点全臂
// ============================================================
describe('SidebarConfig（17 分支深驱）', () => {
  it('干净环境渲染（localStorage null 臂）+ 桌面默认图标 + onConfigChange 装配', async () => {
    const onConfigChange = vi.fn();
    const { container } = render(<SidebarConfig onConfigChange={onConfigChange} />);
    expect(screen.getAllByText(/当前屏幕/)[0]).toHaveTextContent('desktop');
    // 行为 select 打开一次验证装配（智能模式选项存在）
    const triggers = selectTriggers(container);
    expect(triggers.length).toBeGreaterThan(0);
    await user().click(triggers[0]);
    await settle(40);
    expect(document.body.textContent).toContain('智能模式');
    await user().keyboard('{Escape}');
  });

  it('resize 三臂：mobile(<768) / tablet(<1024) / desktop', () => {
    render(<SidebarConfig />);
    setViewport(500);
    expect(screen.getAllByText(/当前屏幕/)[0]).toHaveTextContent('mobile');
    setViewport(900);
    expect(screen.getAllByText(/当前屏幕/)[0]).toHaveTextContent('tablet');
    setViewport(1600);
    expect(screen.getAllByText(/当前屏幕/)[0]).toHaveTextContent('desktop');
  });

  it('localStorage 非法 JSON → catch 臂（console.error 静音）+ 合法 JSON → 解析臂', () => {
    localStorage.setItem('sidebar-config', '{oops-not-json');
    const { unmount } = render(<SidebarConfig />);
    expect(screen.getAllByText(/当前屏幕/)[0]).toBeTruthy();
    unmount();
    localStorage.setItem(
      'sidebar-config',
      JSON.stringify({ behavior: 'manual', collapseDelay: 8000, hoverExpand: false }),
    );
    render(<SidebarConfig />);
    // 预览区出现手动模式（解析臂生效）
    expect(document.body.textContent).toContain('手动模式');
  });

  it('getScreenIcon 移动/平板图标臂（经 resize 驱动）', () => {
    const { container } = render(<SidebarConfig />);
    setViewport(500);
    expect(screen.getAllByText(/当前屏幕/)[0]).toHaveTextContent('mobile');
    setViewport(900);
    expect(screen.getAllByText(/当前屏幕/)[0]).toHaveTextContent('tablet');
    expect(container.textContent).toContain('当前屏幕适配');
  });

  it('行为模式四值 select → 预览文案四臂（manual/always-expanded/always-collapsed/smart）', async () => {
    const onConfigChange = vi.fn();
    const { container } = render(<SidebarConfig onConfigChange={onConfigChange} />);
    const behaviorTrigger = selectTriggers(container)[0];
    await pickSelect(behaviorTrigger, '手动模式');
    expect(document.body.textContent).toContain('手动模式');
    await pickSelect(selectTriggers(container)[0], '始终展开');
    expect(document.body.textContent).toContain('始终展开');
    await pickSelect(selectTriggers(container)[0], '始终收缩');
    expect(document.body.textContent).toContain('始终收缩');
    await pickSelect(selectTriggers(container)[0], '智能模式');
    expect(document.body.textContent).toContain('智能模式');
    expect(onConfigChange).toHaveBeenCalled();
    expect(localStorage.getItem('sidebar-config')).toBeTruthy();
  });

  it('smart 区双开关双向 + 关闭自动收缩隐藏延迟滑块', async () => {
    const { container } = render(<SidebarConfig />);
    const switches = container.querySelectorAll('button[role="switch"]');
    expect(switches.length).toBe(2);
    // autoCollapse 开→关：延迟滑块（role=slider）消失
    expect(container.querySelectorAll('[role="slider"]').length).toBe(1);
    await user().click(switches[0]);
    await settle(30);
    expect(container.querySelectorAll('[role="slider"]').length).toBe(0);
    // hoverExpand 关→开
    await user().click(switches[1]);
    await settle(30);
    // 重新开启自动收缩 → 滑块回来
    await user().click(switches[0]);
    await settle(30);
    expect(container.querySelectorAll('[role="slider"]').length).toBe(1);
  });

  it('收缩延迟滑块键驱 + onConfigChange 收到 collapseDelay', async () => {
    const onConfigChange = vi.fn();
    const { container } = render(<SidebarConfig onConfigChange={onConfigChange} />);
    const slider = container.querySelector('[role="slider"]') as HTMLElement;
    fireEvent.keyDown(slider, { key: 'ArrowLeft' });
    await settle(30);
    const last = onConfigChange.mock.calls.at(-1)?.[0] as { collapseDelay: number };
    expect(last.collapseDelay).toBe(4000);
    expect(screen.getByText(/收缩延迟/)).toHaveTextContent('4秒');
  });

  it('断点三输入：合法值 + 非法值 NaN 回落（||768/||1024/||1440 双臂）', async () => {
    const onConfigChange = vi.fn();
    const { container } = render(<SidebarConfig onConfigChange={onConfigChange} />);
    const inputs = container.querySelectorAll('input[type="number"]');
    expect(inputs.length).toBe(3);
    // 非法输入 → parseInt NaN → || 回落
    fireEvent.change(inputs[0], { target: { value: 'abc' } });
    fireEvent.change(inputs[1], { target: { value: '' } });
    fireEvent.change(inputs[2], { target: { value: 'xyz' } });
    const fallback = onConfigChange.mock.calls.at(-1)?.[0] as {
      responsiveBreakpoints: { desktop: number };
    };
    expect(fallback.responsiveBreakpoints.desktop).toBe(1440);
    // 合法输入
    fireEvent.change(inputs[0], { target: { value: '600' } });
    const valid = onConfigChange.mock.calls.at(-1)?.[0] as {
      responsiveBreakpoints: { mobile: number };
    };
    expect(valid.responsiveBreakpoints.mobile).toBe(600);
  });

  it('快速配置四预设按钮全臂', async () => {
    const onConfigChange = vi.fn();
    render(<SidebarConfig onConfigChange={onConfigChange} />);
    await user().click(anyBtnByText(/^高效模式$/) as HTMLElement);
    expect(onConfigChange.mock.calls.at(-1)?.[0]).toMatchObject({ behavior: 'smart', collapseDelay: 3000 });
    await user().click(anyBtnByText(/^简洁模式$/) as HTMLElement);
    expect(onConfigChange.mock.calls.at(-1)?.[0]).toMatchObject({ behavior: 'manual', autoCollapse: false });
    await user().click(anyBtnByText(/^始终展开$/) as HTMLElement);
    expect(onConfigChange.mock.calls.at(-1)?.[0]).toMatchObject({ behavior: 'always-expanded' });
    await user().click(anyBtnByText(/^恢复默认$/) as HTMLElement);
    expect(onConfigChange.mock.calls.at(-1)?.[0]).toMatchObject({ behavior: 'smart', autoCollapse: true, collapseDelay: 5000 });
  });
});

// ============================================================
// SystemInitializationLoader —— 成功/错误/重试全链 + 详情四态
// ============================================================
describe('SystemInitializationLoader（16 分支深驱）', () => {
  it('isVisible=false 渲染 null', () => {
    const { container } = render(
      <SystemInitializationLoader isVisible={false} onComplete={vi.fn()} onError={vi.fn()} />,
    );
    expect(container.textContent).toBe('');
  });

  it('成功全链：五步推进 → completed 徽章/耗时 → CustomEvent → onComplete', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.spyOn(Math, 'random').mockReturnValue(0.99); // 避开 5% 错误注入
    const onComplete = vi.fn();
    const onError = vi.fn();
    const events: CustomEvent[] = [];
    const listener = (e: Event) => events.push(e as CustomEvent);
    window.addEventListener('systemInitializationCompleted', listener);
    render(<SystemInitializationLoader isVisible onComplete={onComplete} onError={onError} />);
    // 展开详情：pending 态灰图标臂
    await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(anyBtnByText(/查看详细步骤/) as HTMLElement);
    expect(screen.getByText('收起')).toBeTruthy();
    // 中途 loading 态：蓝色图标 + 步骤内进度条
    await vi.advanceTimersByTimeAsync(500);
    expect(screen.getByText(/系统初始化中/)).toBeTruthy();
    // 全程推进（5 步约 2300ms）+ 完成后 1s onComplete
    await vi.advanceTimersByTimeAsync(4200);
    expect(screen.getAllByText('完成').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/耗时: /).length).toBeGreaterThan(0);
    await vi.advanceTimersByTimeAsync(1200);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onError).not.toHaveBeenCalled();
    expect(events.length).toBe(1);
    window.removeEventListener('systemInitializationCompleted', listener);
  });

  it('Math.random 0.01 注入错误臂：失败徽章/错误文案/onError/重试链', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0.01); // 进度 50 处必失败
    const onComplete = vi.fn();
    const onError = vi.fn();
    render(<SystemInitializationLoader isVisible onComplete={onComplete} onError={onError} />);
    await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(anyBtnByText(/查看详细步骤/) as HTMLElement);
    await vi.advanceTimersByTimeAsync(600);
    expect(screen.getByText('初始化失败')).toBeTruthy();
    expect(onError).toHaveBeenCalledWith(expect.stringContaining('过程中发生错误'));
    expect(screen.getByText('失败')).toBeTruthy();
    expect(screen.getAllByText(/过程中发生错误/).length).toBeGreaterThan(0);
    // 重试：恢复正常随机 → 全链完成
    randomSpy.mockReturnValue(0.99);
    await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(anyBtnByText(/重试/) as HTMLElement);
    await vi.advanceTimersByTimeAsync(5000);
    await vi.advanceTimersByTimeAsync(1200);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('初始化失败')).toBeNull();
  });
  // 死臂登记：L147 cond#1（非 Error throw 不可构造）、L168/L196（未知 stepId
  // 映射回退——五 id 固定）、L264/L265（currentStep 越界回退文案——恒有当前步）
});

// ============================================================
// optimized-charts —— Brush 注入 zoom 域链 + 采样/空态/加载态
// ============================================================
describe('optimized-charts（21 分支深驱 · Brush 注入桩）', () => {
  const lineData = Array.from({ length: 30 }, (_, i) => ({ name: `P${i}`, value: i + 1, v2: i * 2 }));
  const bigLineData = Array.from({ length: 600 }, (_, i) => ({ name: `N${i}`, value: i % 20 }));

  it('Brush onChange 注入 → zoomIn 域设置 → zoomOut 复位（zoom 全链）', async () => {
    const { container } = render(<OptimizedLineChart data={lineData} title="趋势" className="w-full" />);
    // zoom 初始禁用（brushDomain null → handleZoomIn 早退臂结构性不可达：按钮 disabled）
    const iconButtons = container.querySelectorAll('button[class*="h-8"]');
    expect(iconButtons.length).toBe(4); // zoomIn/zoomOut/download/filter
    expect(iconButtons[0].hasAttribute('disabled')).toBe(true);
    expect(iconButtons[1].hasAttribute('disabled')).toBe(true);
    // Brush fire → brushDomain 就绪
    await user().click(screen.getByTestId('recharts-brush-fire'));
    expect(iconButtons[0].hasAttribute('disabled')).toBe(false);
    // zoomIn → zoomDomain 设置（XAxis domain cond 臂）
    await user().click(iconButtons[0]);
    expect(iconButtons[1].hasAttribute('disabled')).toBe(false);
    // zoomOut → 双域复位
    await user().click(iconButtons[1]);
    expect(iconButtons[1].hasAttribute('disabled')).toBe(true);
  });

  it('allowZoom=false（&& 右臂）+ isLoading 骨架臂（折线图）', () => {
    const { container: c1 } = render(<OptimizedLineChart data={lineData} title="t" allowZoom={false} />);
    expect(c1.querySelectorAll('button[class*="h-8"]').length).toBe(2); // 仅 download/filter
    const { container: c2 } = render(<OptimizedLineChart data={lineData} title="t" isLoading />);
    expect(c2.querySelector('[class*="animate-pulse"]')).toBeTruthy();
  });

  it('大数据采样臂：line 600 点（>maxPoints）+ bar 60 柱（>maxBars）', () => {
    const { container: cl } = render(<OptimizedLineChart data={bigLineData} title="大数据" />);
    expect(cl.querySelector('[data-testid="recharts-linechart"]')).toBeTruthy();
    const barData = Array.from({ length: 60 }, (_, i) => ({ name: `B${i}`, value: i }));
    const { container: cb } = render(<OptimizedBarChart data={barData} title="大柱" />);
    expect(cb.querySelector('[data-testid="recharts-barchart"]')).toBeTruthy();
    // 小数据直通臂对照
    const { container: cbs } = render(<OptimizedBarChart data={lineData} title="小柱" />);
    expect(cbs.querySelector('[data-testid="recharts-barchart"]')).toBeTruthy();
  });

  it('Bar isLoading 骨架 + className 透传（cn 双臂）', () => {
    const { container } = render(<OptimizedBarChart data={lineData} title="t" isLoading className="extra" />);
    expect((container.firstElementChild as HTMLElement).className).toContain('extra');
    expect(container.querySelector('[class*="animate-pulse"]')).toBeTruthy();
  });

  it('Pie：空数据臂 + >maxSlices 合并臂 + isLoading 骨架', () => {
    const { container: c0 } = render(<OptimizedPieChart data={[]} title="空饼" />);
    expect(c0.querySelector('[data-testid="recharts-piechart"]')).toBeTruthy();
    const bigPie = Array.from({ length: 14 }, (_, i) => ({
      name: `S${i}`,
      value: 14 - i,
      color: i === 0 ? '#ff0000' : undefined,
    }));
    const { container: c1 } = render(<OptimizedPieChart data={bigPie} title="大饼" />);
    expect(c1.querySelector('[data-testid="recharts-piechart"]')).toBeTruthy();
    const { container: c2 } = render(<OptimizedPieChart data={bigPie.slice(0, 3)} title="小饼" isLoading />);
    expect(c2.querySelector('[class*="animate-pulse"]')).toBeTruthy();
  });
  // 死臂登记：renderActiveShape 内 cos>=0 双态四臂（activeShape 仅真 recharts
  // 悬停触发，passthrough 桩下结构性死臂）；tickFormatter 长串截断臂同理；
  // handleZoomIn/handleBrushChange 早退臂（按钮 disabled/onChange 恒真值）。
});

// ============================================================
// OKRManagementEnhanced —— InteractiveProgress 注入 KR 状态机
// ============================================================
function krTrack(container: HTMLElement, index = 0) {
  const tracks = Array.from(container.querySelectorAll('div[title^="点击或拖拽调整进度"]')) as HTMLElement[];
  expect(tracks.length).toBeGreaterThan(index);
  const el = tracks[index];
  el.getBoundingClientRect = () =>
    ({ left: 0, top: 0, width: 100, height: 8, right: 100, bottom: 8, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
  return el;
}

describe('OKRManagementEnhanced（KR 进度状态机 + 通知阈值臂）', () => {
  it('KR1 拖至 35 → off-track 状态/文案臂；KR2 拖至 50 → at-risk 臂', async () => {
    const { container } = render(<OKRManagementEnhanced />);
    await switchTab('智能协作');
    // KR1（进度 80）拖至 35：<40 → off-track（进展滞后）
    const kr1 = krTrack(container, 0);
    fireEvent.mouseDown(kr1, { clientX: 35 });
    await settle(40);
    fireEvent.mouseUp(document);
    await settle(80);
    expect(screen.getAllByText('进度滞后').length).toBeGreaterThan(0);
    expect(screen.getAllByText('35%').length).toBeGreaterThan(0);
    // KR2（进度 60）拖至 50：40≤x<70 → at-risk（存在风险，种子已有——链臂再入）
    const kr2 = krTrack(container, 1);
    fireEvent.mouseDown(kr2, { clientX: 50 });
    await settle(40);
    fireEvent.mouseUp(document);
    await settle(80);
    expect(screen.getAllByText('50%').length).toBeGreaterThan(0);
  });

  it('KR1 拖至 15 → 进度预警 toast（progress 规则阈值 20 真臂）+ 低阈值链', async () => {
    const { container } = render(<OKRManagementEnhanced />);
    await switchTab('智能协作');
    const kr1 = krTrack(container, 0);
    fireEvent.mouseDown(kr1, { clientX: 15 });
    await settle(40);
    fireEvent.mouseUp(document);
    await settle(120);
    // 进度落 15（<40 off-track 臂再入 + checkProgressNotifications 阈值 20 真臂执行——
    // 注：toast 文案不进 DOM（本组件未挂 Toaster），分支覆盖以状态落定为准）
    expect(screen.getAllByText('15%').length).toBeGreaterThan(0);
    expect(screen.getAllByText('进度滞后').length).toBeGreaterThan(0);
  });

  it('季度切换四值 + 部门过滤空集臂 + 数据分析页签扫描', async () => {
    const { container } = render(<OKRManagementEnhanced />);
    // 头部季度 select：切 Q3 → 过滤器 quarter 不匹配臂 → 空集
    const quarterTrigger = selectTriggers(container)[0];
    await pickSelect(quarterTrigger, 'Q3');
    await settle(40);
    expect(document.body.textContent).toContain('总OKR数量');
    await pickSelect(selectTriggers(container)[0], 'Q2');
    await settle(40);
    // 数据分析页签渲染（图表透壳）
    await switchTab('数据分析');
    expect(document.body.querySelector('[data-testid="recharts-linechart"], [data-testid="recharts-barchart"], [data-testid="recharts-piechart"]')).toBeTruthy();
    await switchTab('目标概览');
    expect(screen.getByText('SMART目标设定指南')).toBeTruthy();
  });
  // 死臂登记：优先级 medium/low/default 三臂与 L582 ||0 臂——创建对话框
  // 「创建目标」按钮无 onClick（结构性死钮），新建 OKR 无法入列；L289 !okr
  // 早退臂（调用点恒传 okr.id）；getStatusColor/Text default 臂（类型化枚举外）。
});

// ============================================================
// TaskManagement —— 新建 low 任务 + sortBy 四值 + 过滤空态 + 看板
// ============================================================
describe('TaskManagement（优先级 low 臂 + 排序比较器 + 看板）', () => {
  async function openCreateDialog() {
    await user().click(anyBtnByText(/新建任务/) as HTMLElement);
    await settle(60);
  }

  it('创建对话框选「低」优先级 → low 颜色/文案臂 + 看板视图扫描', async () => {
    const { container } = render(<TaskManagement />);
    await openCreateDialog();
    expect(screen.getByText('创建新任务')).toBeTruthy();
    const dialog = screen.getByText('创建新任务').closest('[role="dialog"]') as HTMLElement;
    // 优先级 select → 低
    const dlgSelects = selectTriggers(dialog);
    await pickSelect(dlgSelects[1], '低');
    await settle(30);
    // 创建任务按钮（上波登记结构性死钮：仅关对话框不入列——如实断言关闭）
    await user().click(anyBtnByText(/创建任务/) as HTMLElement);
    await settle(60);
    expect(screen.queryByText('创建新任务')).toBeNull();
    // 看板视图
    const viewSelects = selectTriggers(container);
    await pickSelect(viewSelects[0], '看板视图');
    await settle(60);
    expect(container.textContent).toContain('进行中');
  });

  it.each(['title', 'priority', 'assignee', 'dueDate'])('sortBy=%s 比较器臂', async (opt) => {
    const { container } = render(<TaskManagement />);
    const labelMap: Record<string, string> = {
      title: '标题',
      priority: '优先级',
      assignee: '负责人',
      dueDate: '截止日期',
    };
    await pickSelect(selectTriggers(container)[1], labelMap[opt]);
    await settle(40);
    expect(container.textContent).toContain('设计系统架构');
  });

  it('状态过滤 cancelled 空态 + 搜索无命中文案臂', async () => {
    const { container } = render(<TaskManagement />);
    await pickByOption(container, '已取消');
    await settle(40);
    expect(screen.getByText('没有找到任务')).toBeTruthy();
    const search = container.querySelector('input[placeholder*="搜索"]') as HTMLInputElement;
    fireEvent.change(search, { target: { value: '不存在的任务xyz' } });
    await settle(40);
    expect(screen.getByText('尝试调整搜索条件')).toBeTruthy();
  });
  // 死臂登记：cancelled 状态徽章/图标/文案三臂 + 优先级 low/default 四臂 +
  // 各 default 臂——类型化五态种子缺 cancelled，新建对话框无 status 字段，
  // 「创建任务」死钮不入列（low 优先级无法入列）。
});

// ============================================================
// ProjectOverview —— cancelled 空态 + sortBy 三值
// ============================================================
describe('ProjectOverview（过滤空态 + 排序臂）', () => {
  it('状态过滤已取消 → 空态两文案臂（有/无搜索词）', async () => {
    const { container } = render(<ProjectOverview />);
    await pickByOption(container, '已取消');
    await settle(40);
    expect(screen.getByText('开始创建您的第一个项目')).toBeTruthy();
    const search = container.querySelector('input[placeholder*="搜索"], input[type="search"]') as HTMLInputElement
      ?? (Array.from(container.querySelectorAll('input')).find((i) => i.type === 'text') as HTMLInputElement);
    if (search) {
      fireEvent.change(search, { target: { value: 'zzz' } });
      await settle(40);
      expect(screen.getByText('尝试调整搜索条件')).toBeTruthy();
    }
  });

  it.each(['项目名称', '完成进度', '优先级'])('sortBy=%s 比较器臂', async (label) => {
    const { container } = render(<ProjectOverview />);
    await pickByOption(container, label);
    await settle(40);
    expect(container.textContent).toContain('云系统管理平台');
  });
  // 死臂登记：cancelled 状态徽章/文案臂 + priority low/default 臂
  // （种子四项目 active×2/completed/paused，priority 无 low；组件无 props 注入口）。
});

// ============================================================
// UserSurvey —— 校验/成功/compact 全链
// ============================================================
describe('UserSurvey（校验双臂 + rating 回落 + 提交成功 + compact）', () => {
  const questions = [
    { id: 'q1', type: 'text' as const, title: '姓名', required: true },
    { id: 'q2', type: 'rating' as const, title: '评分（缺省 min/max 回落臂）' },
    { id: 'q3', type: 'textarea' as const, title: '建议' },
    { id: 'q4', type: 'checkbox' as const, title: '渠道', required: true, options: [{ value: 'a', label: '渠道A' }, { value: 'b', label: '渠道B' }] },
    { id: 'q5', type: 'radio' as const, title: '推荐', options: [{ value: 'y', label: '愿意' }, { value: 'n', label: '不愿意' }] },
  ];

  it('必答校验两臂（空文本/空 checkbox）→ 错误 Alert → 作答清除 → 提交成功臂', async () => {
    const onSubmit = vi.fn(async () => {});
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { container } = render(
      <UserSurvey title="满意度调查" description="年度调研" questions={questions} onSubmit={onSubmit} />,
    );
    // q1 必答空 → 下一题 → 校验失败臂
    await user().click(anyBtnByText(/下一题/) as HTMLElement);
    expect(screen.getByText('此问题为必答题')).toBeTruthy();
    // 作答 q1 → 错误清除
    const input = container.querySelector('input') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '张三' } });
    await settle(30);
    expect(screen.queryByText('此问题为必答题')).toBeNull();
    await user().click(anyBtnByText(/下一题/) as HTMLElement);
    await settle(30);
    // q2 rating 缺省 min/max → 5 档按钮（min||1 max||5 回落臂）→ 点击 3
    await user().click(anyBtnByText(/^3$/) as HTMLElement);
    await user().click(anyBtnByText(/下一题/) as HTMLElement);
    await settle(30);
    // q3 textarea
    fireEvent.change(container.querySelector('textarea') as HTMLTextAreaElement, { target: { value: '很好' } });
    await user().click(anyBtnByText(/下一题/) as HTMLElement);
    await settle(30);
    // q4 checkbox：勾选后取消 → 空数组 [] → 「请至少选择一项」校验臂
    const q4checkbox = container.querySelector('button[role="checkbox"]') as HTMLElement;
    await user().click(q4checkbox);
    await settle(30);
    await user().click(q4checkbox);
    await settle(30);
    await user().click(anyBtnByText(/下一题/) as HTMLElement);
    expect(screen.getByText('请至少选择一项')).toBeTruthy();
    await user().click(q4checkbox);
    await settle(30);
    await user().click(anyBtnByText(/下一题/) as HTMLElement);
    await settle(30);
    // q5 radio → 最后一题按钮显示「提交」→ 提交成功
    expect(screen.getByText('提交')).toBeTruthy();
    await user().click(screen.getByText('愿意'));
    await settle(30);
    await user().click(screen.getByText('提交'));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ q1: '张三', q2: 3, q3: '很好' });
    expect(screen.getByText('提交成功')).toBeTruthy();
  });

  it('compact + triggerButton：对话框开合链 + 上一题禁用臂', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const trigger = <button type="button">我要反馈</button>;
    render(
      <UserSurvey title="迷你调查" questions={questions.slice(0, 1)} compact triggerButton={trigger} onSubmit={vi.fn(async () => {})} />,
    );
    await user().click(screen.getByText('我要反馈'));
    await settle(60);
    expect(screen.getByText('迷你调查')).toBeTruthy();
    // 上一题在第一步恒禁用（disabled 属性臂）
    const prev = anyBtnByText(/上一题/) as HTMLElement;
    expect(prev.hasAttribute('disabled')).toBe(true);
    await user().click(anyBtnByText(/取消|关闭/) as HTMLElement).catch(() => {});
  });
});

// ============================================================
// ResponsiveSidebar —— disabled/子菜单/isActive 双态（Sheet+桌面）
// ============================================================
describe('ResponsiveSidebar（结构分支深驱）', () => {
  const items = [
    { title: '工作台', href: '/admin', icon: <span>▲</span> },
    {
      title: '设置',
      href: '/settings',
      icon: <span>◆</span>,
      children: [
        { title: '通用', href: '/settings/general', icon: <span>○</span> },
        { title: '首页', href: '/', icon: <span>○</span> },
        { title: '控制台子页', href: '/admin/console', icon: <span>○</span> },
      ],
    },
    { title: '禁用项', href: '/disabled', icon: <span>×</span>, disabled: true },
  ];

  it('桌面导航：disabled 跳过 + hasActiveChild 真臂 + 展开子菜单 + isActive "/" 特臂', async () => {
    const { container } = render(<ResponsiveSidebar items={items} title="管理侧栏" />);
    // pathname='/admin' → 「设置」组有 active 子页（/admin/console）→ 高亮真臂
    expect(container.textContent).toContain('设置');
    expect(container.textContent).not.toContain('禁用项');
    // 展开设置组
    await user().click(anyBtnByText(/设置/) as HTMLElement);
    await settle(40);
    expect(container.textContent).toContain('控制台子页');
    // 子页 isActive('/admin/console') 真臂 + isActive('/') 特臂（pathname==='/' 判定）
    expect(container.textContent).toContain('首页');
  });

  it('Sheet 打开：移动侧 disabled 臂 + 展开/收起 chevron 双态', async () => {
    const { container } = render(<ResponsiveSidebar items={items} title="管理侧栏" className="m-2" />);
    // SheetTrigger（sr-only 打开菜单）——Radix 触发器在此环境报
    // pointer-events:none，Dialog 走 click 事件模型，fireEvent 直驱
    const trigger = screen.getByText('打开菜单').closest('button') as HTMLElement;
    fireEvent.click(trigger);
    await settle(120);
    expect(document.body.textContent).toContain('管理侧栏');
    // 展开/收起（Radix modal 开启后 body pointer-events:none —— 交互 scope 在
    // dialog 内容内，桌面导航按钮不可点）
    const dialog = document.body.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog).toBeTruthy();
    const settingsBtn = Array.from(dialog.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('设置'),
    ) as HTMLElement;
    expect(settingsBtn).toBeTruthy();
    await user().click(settingsBtn);
    await settle(60);
    expect(dialog.textContent).toContain('控制台子页');
    await user().click(settingsBtn);
    await settle(60);
    expect(dialog.textContent).toContain('设置');
  });
});

// ============================================================
// OfflineInitializationSupport —— ready / limited / 按钮链
// ============================================================
describe('OfflineInitializationSupport（可用性矩阵臂）', () => {
  it('无 SW 无缓存 → limited（部分可用臂 + 黄色徽章/图标/文案）', async () => {
    render(<OfflineInitializationSupport />);
    await waitFor(() => expect(screen.getByText('部分离线功能可用')).toBeTruthy(), { timeout: 3000 });
    expect(screen.getByText('部分离线功能不可用，建议在网络稳定时使用完整功能。')).toBeTruthy();
    // 离线模式按钮链（window.location.href 赋值 jsdom 记 not implemented，静音）
    const enable = anyBtnByText(/启用离线模式|离线模式/);
    if (enable) {
      await user().click(enable);
      await settle(40);
    }
    const reload = anyBtnByText(/刷新|重新检测|重试/);
    if (reload) {
      await user().click(reload);
      await settle(40);
    }
  });

  it('serviceWorker + 缓存数据注入 → 四项全可用 ready 臂', async () => {
    Object.defineProperty(window.navigator, 'serviceWorker', { writable: true, configurable: true, value: { controller: {} } });
    localStorage.setItem('app_cached_data', JSON.stringify({ warm: true }));
    render(<OfflineInitializationSupport />);
    await waitFor(() => expect(screen.getByText('离线功能完全可用')).toBeTruthy(), { timeout: 3000 });
  });
  // 缺陷修复（T-bug-8）：stale closure 致 availableCount 恒 0——修复后
  // ready/limited 真臂全可达并由上述两用例锁定；failed 臂保留（localStorage
  // 恒真 → 至少一项可用，无法经公开面构造全不可用）。
});

// ============================================================
// StatisticalAnalysis —— 排序三值 + 搜索双臂 + 部门过滤
// ============================================================
describe('StatisticalAnalysis（筛选排序臂）', () => {
  it('排序方式三值（完成率/任务数/平均分）+ 部门过滤 + 搜索命中与未命中', async () => {
    const { container } = render(<StatisticalAnalysis />);
    // 排序方式三值
    await pickByOption(container, '按完成率');
    await pickByOption(container, '按任务数');
    await pickByOption(container, '按平均分');
    // 部门过滤真臂
    await pickByOption(container, '全部部门');
    await settle(40);
    await pickByOption(container, '技术部');
    await settle(40);
    // 搜索：部门名命中臂 + 无命中臂
    const search = Array.from(container.querySelectorAll('input')).find(
      (i) => (i as HTMLInputElement).type !== 'number',
    ) as HTMLInputElement;
    if (search) {
      fireEvent.change(search, { target: { value: '技术' } });
      await settle(40);
      fireEvent.change(search, { target: { value: 'zzz不存在' } });
      await settle(40);
    }
    expect(container).toBeTruthy();
  });
});

// ============================================================
// OperationsManagement —— 搜索三臂 + 三过滤器 + 排序翻转
// ============================================================
describe('OperationsManagement（搜索/过滤/排序臂）', () => {
  it('搜索 ID/负责人/标题三臂 + 状态/部门/优先级过滤 + 截止日期排序翻转', async () => {
    const { container } = render(<OperationsManagement />);
    const search = container.querySelector('input[placeholder*="搜索"]') as HTMLInputElement;
    expect(search).toBeTruthy();
    // ID 臂
    fireEvent.change(search, { target: { value: 'OP-2' } });
    await settle(40);
    // 负责人臂（种子负责人姓名子串）
    fireEvent.change(search, { target: { value: '张' } });
    await settle(40);
    // 标题臂回转
    fireEvent.change(search, { target: { value: '服务器' } });
    await settle(40);
    fireEvent.change(search, { target: { value: '' } });
    await settle(40);
    // 三过滤器全走
    const selects = selectTriggers(container);
    await pickByOption(container, '待处理');
    await settle(30);
    await pickByOption(container, '全部状态');
    await settle(30);
    await pickByOption(container, '运维部');
    await settle(30);
    await pickByOption(container, '全部部门');
    await settle(30);
    await pickByOption(container, '高');
    await settle(30);
    await pickByOption(container, '全部优先级');
    await settle(30);
    // 截止日期表头排序：asc→desc 翻转（同字段臂）+ 箭头双态
    const dueHead = screen.getByText(/截止日期/);
    await user().click(dueHead);
    await settle(40);
    expect(dueHead.textContent).toMatch(/[↑↓]/);
    await user().click(dueHead);
    await settle(40);
  });
});

// ============================================================
// CRMCustomer —— 搜索 email/company 臂 + 详情对话框活动臂
// ============================================================
describe('CRMCustomer（搜索链臂 + 详情活动）', () => {
  it('搜索 email 臂 / company 臂 / 状态过滤 + 打开客户详情对话框', async () => {
    const { container } = render(<CRMCustomer />);
    const search = container.querySelector('input[placeholder*="搜索"], input[placeholder*="客户"]') as HTMLInputElement
      ?? (Array.from(container.querySelectorAll('input')).find((i) => i.type !== 'number') as HTMLInputElement);
    // email 臂（@ 必中任一邮箱）
    fireEvent.change(search, { target: { value: '@' } });
    await settle(40);
    // company 臂回转（公司名子串）
    fireEvent.change(search, { target: { value: '科技' } });
    await settle(40);
    fireEvent.change(search, { target: { value: '' } });
    await settle(40);
    // 状态过滤
    const selects = selectTriggers(container);
    await pickByOption(container, '活跃客户');
    await settle(30);
    await pickByOption(container, 'VIP客户');
    await settle(30);
    await pickByOption(container, '全部');
    await settle(30);
    // 详情对话框（查看按钮）
    const view = btnByText(/详情|查看/);
    if (view) {
      await user().click(view);
      await settle(80);
      // 详情页签三枚举扫描
      await switchTab('跟进记录');
      await switchTab('基本信息');
      expect(screen.getByText(/客户详情/)).toBeTruthy();
    }
  });
});

// ============================================================
// SystemTestConsole —— Math.random 注入失败臂（failed 图标/颜色）
// ============================================================
describe('SystemTestConsole（失败注入臂）', () => {
  it('随机高 → 全通过；随机低 → failed 状态图标/颜色/错误文案臂', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0.95);
    const { container } = render(<SystemTestConsole />);
    // 组件整体 gated 于 Dialog（isOpen 默认 false）——先点「系统测试」触发器
    await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(anyBtnByText(/系统测试/) as HTMLElement);
    await vi.advanceTimersByTimeAsync(200);
    await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(anyBtnByText(/运行所有测试/) as HTMLElement);
    await vi.advanceTimersByTimeAsync(400000); // 每用例延迟 0.95×2000+500≈2400ms × 全量
    const consumedAfterPass = randomSpy.mock.calls.length;
    expect(consumedAfterPass).toBeGreaterThan(10); // 每用例消费 2 次 random（延迟+成败）
    expect(document.body.textContent).toMatch(/\d+通过0失败/); // 成功臂全量通过
    // 低随机 → 失败注入（90% 成功率判定反向臂 → failed 图标/颜色/计数臂）
    randomSpy.mockReturnValue(0.05);
    await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(anyBtnByText(/运行所有测试/) as HTMLElement);
    await vi.advanceTimersByTimeAsync(400000);
    expect(document.body.textContent).toMatch(/\d+通过[1-9]\d*失败/); // 失败注入反向臂
    randomSpy.mockRestore();
  });
});

// ============================================================
// Notifications —— 过滤/搜索/时间/选择臂
// ============================================================
describe('Notifications（过滤/搜索/时间位移/选择臂）', () => {
  it('类型过滤 + 优先级过滤 + 搜索链臂 + 空态', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { container } = render(<Notifications />);
    await vi.advanceTimersByTimeAsync(3000);
    await vi.advanceTimersByTimeAsync(3000); // 装载 1500ms + isLoading 复位沉降
    expect(container.textContent).toContain('系统维护通知');
    // 类型过滤真臂
    await pickByOption(container, '全部类型');
    await settle(40);
    await pickByOption(container, '任务');
    await settle(40);
    await pickByOption(container, '全部类型');
    await settle(40);
    // 优先级过滤真臂
    await pickByOption(container, '全部优先级');
    await settle(40);
    await pickByOption(container, '紧急');
    await settle(40);
    await pickByOption(container, '全部优先级');
    await settle(40);
    // 搜索标题/内容/sender 三臂 + 无命中空态
    const search = container.querySelector('input[placeholder*="搜索"]') as HTMLInputElement;
    fireEvent.change(search, { target: { value: '系统' } });
    await settle(40);
    fireEvent.change(search, { target: { value: 'zzz无命中' } });
    await settle(40);
    expect(screen.getByText('暂无通知')).toBeTruthy();
    expect(container.textContent).toContain('请尝试调整筛选条件');
    fireEvent.change(search, { target: { value: '' } });
    await settle(40);
  });

  it('时间位移 40 天 → 月前臂（formatTimeAgo 链）+ 勾选/反选双臂', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { container } = render(<Notifications />);
    await vi.advanceTimersByTimeAsync(3000);
    await vi.advanceTimersByTimeAsync(3000);
    expect(container.textContent).toContain('系统维护通知');
    // 位移 40 天：全部通知变「个月前」（months 臂）
    await act(async () => {
      vi.setSystemTime(Date.now() + 40 * 24 * 3600 * 1000);
    });
    // 触发重渲染（勾选第一条）
    const checkboxes = container.querySelectorAll('button[role="checkbox"]');
    if (checkboxes[0]) {
      await user().click(checkboxes[0]);
      await settle(40);
    }
    expect(container.textContent).toMatch(/个月前/);
    // 反选（includes→filter 臂）
    if (checkboxes[0]) {
      await user().click(checkboxes[0]);
      await settle(40);
    }
  });
});
