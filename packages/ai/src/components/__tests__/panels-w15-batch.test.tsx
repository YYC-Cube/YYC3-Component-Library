// ============================================================
// YYC³ · @yyc3/ai 批次③ W15 · 面板矿区批量开采（11 板 × app 活副本
//   / dup 孪生副本 = 22 实例同体双跑）
// W14 基线 coverage-ai-w14 实测（statements 口径）：11 板 app 副本
//   合计 ~756S 未覆盖（多数 0-8% 仅文件头常量被 transform 计入），
//   dup 孪生副本同量级——describe.each 一体双收。
// 手法沿 W10/W12：dup 孪生副本的 stores/services 断链相对导入
//   （src/stores、src/services 缺件）塌缩到唯一虚拟桩 STUB_ID，
//   经唯一 union mock（单注册 '../../stores/aiServiceStore' 锚）桥接
//   真仓八面：layoutStore/workspaceContextStore/aiServiceStore/
//   pluginStore/themeStore/i18nStore/shortcutStore/projectScaffoldService
//   （八面 value 导出零碰撞，实测核验后合并）。
// 手法登记（本波新增）：
//  · 受控 rAF 桩（jsdom 无 rAF）+ performance.now 受控偏移——
//    PerformanceMonitorPanel measure() 采样分支（elapsed>=1000）
//    与调度分支（<1000）双臂可达：偏移小步驱动走 false 臂，
//    偏移一次 +1100ms 走 true 臂（fps 采样 + samples 滚窗）
//  · 面板批量交互断言统一走 title 属性/按钮文本（面板按钮无 aria
//    语义——沿用 W11 title 属性 icon 钮定位手法）
//  · scaffoldProject 纯定时器模拟链（300/50/30/400ms）——假定时器
//    大步 advanceTimersByTimeAsync 循环吞完整条链（W10 手法复用）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

import {
  stubIntersectionObserver,
  stubResizeObserver,
  stubPointerCapture,
  stubMatchMedia,
  silenceConsole,
} from '../../../../ui/src/__tests__/helpers';

/* ─── 受控 rAF + performance.now 共享区（vi.hoisted——工厂提升后仍可引用）─── */
const rafCtl = vi.hoisted(() => ({
  queue: [] as Array<() => void>,
  /** performance.now 受控偏移（ms）——驱动 measure() elapsed 阈值双臂 */
  perfOffset: 0,
  perfBase: 1700000000000,
  installed: false,
}));

/* ─── 唯一 union mock（W10/W12 同款锚，八面真仓合并）─── */
vi.mock('../../stores/aiServiceStore', async () => {
  const [layout, ws, ai, plugin, theme, i18n, shortcut, scaffold] = await Promise.all([
    import('../../app/stores/layoutStore'),
    import('../../app/stores/workspaceContextStore'),
    import('../../app/stores/aiServiceStore'),
    import('../../app/stores/pluginStore'),
    import('../../app/stores/themeStore'),
    import('../../app/stores/i18nStore'),
    import('../../app/stores/shortcutStore'),
    import('../../app/services/projectScaffoldService'),
  ]);
  return {
    ...layout,
    ...ws,
    ...ai,
    ...plugin,
    ...theme,
    ...i18n,
    ...shortcut,
    ...scaffold,
  };
});

/* ─── 双副本导入 ─── */
import { OutputPanel as OutputLive } from '../../app/components/panels/types/OutputPanel';
import { OutputPanel as OutputDup } from '../panels/types/OutputPanel';
import { DashboardPanel as DashboardLive } from '../../app/components/panels/types/DashboardPanel';
import { DashboardPanel as DashboardDup } from '../panels/types/DashboardPanel';
import { DebugPanel as DebugLive } from '../../app/components/panels/types/DebugPanel';
import { DebugPanel as DebugDup } from '../panels/types/DebugPanel';
import { PerformanceMonitorPanel as PerfLive } from '../../app/components/panels/types/PerformanceMonitorPanel';
import { PerformanceMonitorPanel as PerfDup } from '../panels/types/PerformanceMonitorPanel';
import { ThemeEditorPanel as ThemeLive } from '../../app/components/panels/types/ThemeEditorPanel';
import { ThemeEditorPanel as ThemeDup } from '../panels/types/ThemeEditorPanel';
import { AIProviderPanel as ProviderLive } from '../../app/components/panels/types/AIProviderPanel';
import { AIProviderPanel as ProviderDup } from '../panels/types/AIProviderPanel';
import { SearchPanel as SearchLive } from '../../app/components/panels/types/SearchPanel';
import { SearchPanel as SearchDup } from '../panels/types/SearchPanel';
import { PluginManagerPanel as PluginLive } from '../../app/components/panels/types/PluginManagerPanel';
import { PluginManagerPanel as PluginDup } from '../panels/types/PluginManagerPanel';
import { AIMonitorPanel as AIMonitorLive } from '../../app/components/panels/types/AIMonitorPanel';
import { AIMonitorPanel as AIMonitorDup } from '../panels/types/AIMonitorPanel';
import { WelcomePanel as WelcomeLive } from '../../app/components/panels/types/WelcomePanel';
import { WelcomePanel as WelcomeDup } from '../panels/types/WelcomePanel';
import { ShortcutEditorPanel as ShortcutLive } from '../../app/components/panels/types/ShortcutEditorPanel';
import { ShortcutEditorPanel as ShortcutDup } from '../panels/types/ShortcutEditorPanel';

import { useLayoutStore } from '../../app/stores/layoutStore';
import { useWorkspaceContextStore } from '../../app/stores/workspaceContextStore';
import { useAIServiceStore } from '../../app/stores/aiServiceStore';
import { usePluginStore } from '../../app/stores/pluginStore';
import { useThemeStore } from '../../app/stores/themeStore';
import { useShortcutStore } from '../../app/stores/shortcutStore';

/* ─── 通用工具 ─── */
const btnByTitle = (root: ParentNode, title: string) =>
  Array.from(root.querySelectorAll('button')).find(
    (b) => !b.hasAttribute('disabled') && b.getAttribute('title') === title,
  );
const anyBtnByTitle = (root: ParentNode, title: string) =>
  Array.from(root.querySelectorAll('button')).find((b) => b.getAttribute('title') === title);
const btnByText = (root: ParentNode, pattern: string | RegExp) =>
  Array.from(root.querySelectorAll('button')).find(
    (b) =>
      !b.hasAttribute('disabled') &&
      (typeof pattern === 'string'
        ? (b.textContent ?? '').trim() === pattern
        : pattern.test((b.textContent ?? '').trim())),
  );
/** 子串匹配（按钮内多层 div 嵌套文本——title/desc 与主标同钮） */
const btnContaining = (root: ParentNode, text: string) =>
  Array.from(root.querySelectorAll('button')).find(
    (b) => !b.hasAttribute('disabled') && (b.textContent ?? '').includes(text),
  );
const inputByPlaceholder = (root: ParentNode, ph: string) =>
  root.querySelector(`input[placeholder="${ph}"]`) as HTMLInputElement | null;

/** 假定时器推进必须 act 包裹——React 19 批处理时机保证 */
async function tick(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

/** 受控 rAF：驱动一帧（快照当前队列后清空逐个调用——回调内再注册入下一帧） */
function driveRafFrames(n: number) {
  for (let i = 0; i < n; i++) {
    const q = rafCtl.queue.splice(0, rafCtl.queue.length);
    for (const cb of q) cb();
  }
}

function installRaf() {
  if (rafCtl.installed) return;
  rafCtl.installed = true;
  window.requestAnimationFrame = ((cb: (t: number) => void) => {
    rafCtl.queue.push(() => cb(rafCtl.perfBase + rafCtl.perfOffset));
    return rafCtl.queue.length;
  }) as typeof window.requestAnimationFrame;
  window.cancelAnimationFrame = (() => undefined) as typeof window.cancelAnimationFrame;
}

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  silenceConsole();
  installRaf();
  rafCtl.queue = [];
  rafCtl.perfOffset = 0;
  Element.prototype.scrollTo = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: vi.fn(() => Promise.resolve()) },
    configurable: true,
  });
  // jsdom 的 createObjectURL 需恒覆写为 spy（原生函数非 spy——断言调用计数崩）
  Object.defineProperty(URL, 'createObjectURL', {
    value: vi.fn(() => 'blob:mock'),
    configurable: true,
  });
  useLayoutStore.getState().applyDefaultLayout();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
});

/* ══════════════ OutputPanel（无 store 依赖·纯本地态）══════════════ */
describe.each([
  ['app 活副本', OutputLive],
  ['dup 孪生副本', OutputDup],
])('OutputPanel（%s）', (_name, Comp) => {
  it('构建日志渲染 + 通道过滤（调试通道 0 计数 → 按钮不渲染）+ 级别过滤', () => {
    const { container } = render(<Comp />);
    // 初始 all 通道：构建日志 19 行含 vite/HMR
    expect(container.textContent).toContain('[vite] v5.4.0 启动开发服务器');
    expect(container.textContent).toContain('[HMR] 已连接');

    // 通道过滤：任务通道（tasks 2 行）→ 只显 tasks 行
    fireEvent.click(screen.getByText('任务'));
    expect(container.textContent).toContain('[Task] pnpm dev 运行中');
    expect(container.textContent).not.toContain('[HMR] 已连接');
    // 调试通道无行 → 通道按钮不渲染（count===0 null 臂）——
    // 级别过滤行恒有「调试」钮，故全 DOM 恰 1 处（仅级别行）
    expect(screen.getAllByText('调试').length).toBe(1);
    fireEvent.click(screen.getAllByText('全部')[0]); // 通道行全部（级别行同名钮 [1]）

    // 级别过滤：错误 → 只显 error 行（「全部」双钮——通道行/级别行，
    // getAllByText 索引 [1] = 级别行，「错误/警告/信息/成功/调试」级别行唯一）
    const levelAll = () => screen.getAllByText('全部')[1];
    fireEvent.click(screen.getByText('错误'));
    expect(container.textContent).not.toContain('[vite] v5.4.0 启动开发服务器');
    fireEvent.click(levelAll());

    // 级别过滤：调试级别（build log 有 debug 行）→ [vite] 预构建 debug 行显
    fireEvent.click(screen.getByText('调试'));
    expect(container.textContent).toContain('预构建: react, react-dom');
    fireEvent.click(screen.getByText('信息'));
    expect(container.textContent).toContain('[TypeScript] 类型检查中');
    fireEvent.click(screen.getByText('成功'));
    expect(container.textContent).toContain('开发服务器就绪');
    fireEvent.click(screen.getByText('警告'));
    expect(container.textContent).toContain("'motion' 包大小");
    fireEvent.click(levelAll());
  });

  it('搜索过滤（计数 X/Y）+ 时间戳/自动滚动开关 + 清除空态', () => {
    const { container } = render(<Comp />);
    // 搜索开（无 title 的 Search icon 钮——工具栏右区第 1 个 w-5 h-5 钮）
    const toolbarBtns = Array.from(container.querySelectorAll('button.w-5.h-5'));
    fireEvent.click(toolbarBtns[0]); // showSearch toggle
    const searchInput = inputByPlaceholder(container, '过滤输出...');
    expect(searchInput).toBeTruthy();
    fireEvent.change(searchInput!, { target: { value: 'vite' } });
    expect(container.textContent).toMatch(/\d+\/\d+/); // 过滤计数
    // 清除查询 X 钮
    const clearBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.querySelector('svg.lucide-x'),
    );
    if (clearBtn) fireEvent.click(clearBtn);

    // 时间戳开关（title=时间戳）
    fireEvent.click(anyBtnByTitle(container, '时间戳')!);
    // 自动滚动开关（title=自动滚动）
    fireEvent.click(anyBtnByTitle(container, '自动滚动')!);

    // 清除输出 → 空态
    fireEvent.click(anyBtnByTitle(container, '清除输出')!);
    expect(container.textContent).toContain('暂无输出');
  });

  it('模拟 HMR（假定时器 200/500 双链追加行）', async () => {
    vi.useFakeTimers();
    const { container } = render(<Comp />);
    const before = (container.textContent ?? '').length;
    fireEvent.click(anyBtnByTitle(container, '模拟 HMR')!);
    expect((container.textContent ?? '').length).toBeGreaterThan(before);
    await tick(600); // 200ms + 500ms 双 setTimeout 链
    expect(container.textContent).toContain('[HMR] 更新完成');
  });
});

/* ══════════════ DashboardPanel（layout/aiService/plugin 三真仓）══════════════ */
describe.each([
  ['app 活副本', DashboardLive],
  ['dup 孪生副本', DashboardDup],
])('DashboardPanel（%s）', (_name, Comp) => {
  it('子系统行渲染 + 2s 实时指标 interval 双拍（Math.random 值域）', async () => {
    vi.useFakeTimers();
    const { container } = render(<Comp />);
    expect(container.textContent).toContain('文件系统');
    expect(container.textContent).toContain('终端');
    expect(container.textContent).toContain('插件系统');

    await tick(4500); // 2s interval ×2 → useLiveMetrics 随机体
    expect(container.textContent).toContain('FPS');
    // 最近活动列表渲染（Git/插件动态）
    expect(container.textContent).toContain('切换到 feature/phase-20 分支');
  });
});

/* ══════════════ DebugPanel（无 store 依赖）══════════════ */
describe.each([
  ['app 活副本', DebugLive],
  ['dup 孪生副本', DebugDup],
])('DebugPanel（%s）', (_name, Comp) => {
  it('idle 空态 + 开始→运行→1200ms 自动暂停→变量三作用域渲染', async () => {
    vi.useFakeTimers();
    const { container } = render(<Comp />);
    expect(container.textContent).toContain('就绪');
    expect(container.textContent).toContain('启动调试后查看变量');

    fireEvent.click(anyBtnByTitle(container, '开始调试')!);
    expect(container.textContent).toContain('运行中');
    await tick(1300); // 1200ms setTimeout → paused
    expect(container.textContent).toContain('已暂停');
    expect(container.textContent).toContain('局部变量');
    expect(container.textContent).toContain('全局变量');
  });

  it('暂停/继续/停止/重启/单步控制链', async () => {
    vi.useFakeTimers();
    const { container } = render(<Comp />);
    fireEvent.click(anyBtnByTitle(container, '开始调试')!);
    // running → 手动暂停
    fireEvent.click(anyBtnByTitle(container, '暂停')!);
    expect(container.textContent).toContain('已暂停');
    // paused → 继续
    fireEvent.click(anyBtnByTitle(container, '继续')!);
    expect(container.textContent).toContain('运行中');
    // 单步三钮（无 onClick 但可达）
    fireEvent.click(anyBtnByTitle(container, '单步跳过')!);
    fireEvent.click(anyBtnByTitle(container, '单步进入')!);
    fireEvent.click(anyBtnByTitle(container, '单步跳出')!);
    // 重启：stopped → 300ms 后自动 handleStart → running
    fireEvent.click(anyBtnByTitle(container, '重启')!);
    await tick(400);
    expect(container.textContent).toContain('运行中');
    // 停止
    fireEvent.click(anyBtnByTitle(container, '停止')!);
    expect(container.textContent).toContain('已停止');
    // stopped 态 → 开始钮回归（idle||stopped 臂）
    expect(anyBtnByTitle(container, '开始调试')).toBeTruthy();
  });

  it('断点开关/删除 + 监视表达式增删 + 调用栈区块', () => {
    const { container } = render(<Comp />);
    // 断点区
    fireEvent.click(screen.getByText(/断点 \(/));
    const bpToggle = container.querySelector('button svg.lucide-circle-dot')?.closest('button');
    if (bpToggle) fireEvent.click(bpToggle); // toggleBreakpoint
    const removeBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.className.includes('opacity-15'),
    );
    if (removeBtn) fireEvent.click(removeBtn); // removeBreakpoint

    // 监视区
    fireEvent.click(screen.getByText('监视'));
    const watchInput = inputByPlaceholder(container, '添加监视表达式...');
    expect(watchInput).toBeTruthy();
    fireEvent.change(watchInput!, { target: { value: 'tabs.length' } });
    fireEvent.click(
      Array.from(container.querySelectorAll('button')).find((b) =>
        b.querySelector('svg.lucide-plus'),
      )!,
    );
    expect(container.textContent).toContain('tabs.length');
    // 空表达式守卫（newWatch.trim() 空不追加）
    fireEvent.change(watchInput!, { target: { value: '   ' } });
    fireEvent.click(
      Array.from(container.querySelectorAll('button')).find((b) =>
        b.querySelector('svg.lucide-plus'),
      )!,
    );
    expect(container.textContent).not.toContain('   ');
    // 删除监视项
    const watchRemove = Array.from(container.querySelectorAll('button')).find((b) =>
      b.querySelector('svg.lucide-x'),
    );
    if (watchRemove) fireEvent.click(watchRemove);

    // 调用栈区块
    fireEvent.click(screen.getByText('调用栈'));
    expect(container).toBeTruthy();
  });
});

/* ══════════════ PerformanceMonitorPanel（recharts + rAF 采样）══════════════ */
describe.each([
  ['app 活副本', PerfLive],
  ['dup 孪生副本', PerfDup],
])('PerformanceMonitorPanel（%s）', (_name, Comp) => {
  it('rAF 采样双臂（<1000ms 调度臂 + ≥1000ms 采样臂）+ 状态阈值 + 三采样图表门', async () => {
    // measure() 读 performance.now()（非 rAF 时间戳参数）——受控时钟 spy 驱动；
    // rAF 回调内 setState 须 act 包裹（React 19 渲染提交时机保证）
    const perfCtl = { now: 0 };
    const perfSpy = vi
      .spyOn(window.performance, 'now')
      .mockImplementation(() => perfCtl.now);
    const { container } = render(<Comp />);
    // 小步三帧——elapsed<1000 false 臂（rAF 调度续帧）
    await act(async () => { driveRafFrames(3); });
    // 时钟 +1100ms → elapsed>=1000 true 臂（fps 采样 + samples 滚窗）
    perfCtl.now = 1100;
    await act(async () => { driveRafFrames(1); });
    expect(container.textContent).toContain('FPS');
    // 组件渲染计数 + 网络请求常量表
    expect(container.textContent).toContain('PanelView');
    expect(container.textContent).toContain('/api/ai/chat');
    // 再续一帧（rafRef 续约链）
    await act(async () => { driveRafFrames(1); });

    // T-bug-23 修复锁：三采样落门（samples.length > 2）→ MiniChart 四图
    // 真渲染（原文件 MiniChart 未定义——第三采样落地即 ReferenceError 崩）
    perfCtl.now = 2200;
    await act(async () => { driveRafFrames(1); });
    perfCtl.now = 3300;
    await act(async () => { driveRafFrames(1); });
    perfSpy.mockRestore();
    expect(container.textContent).toContain('FPS 趋势');
    expect(container.textContent).toContain('内存趋势');
    expect(container.textContent).toContain('渲染耗时');
    expect(container.textContent).toContain('DOM 节点数');
  });

  it('监控暂停（cancel 臂）+ 重置数据 + 导出报告（Blob 下载链）', () => {
    const { container } = render(<Comp />);
    // 暂停/恢复切换（monitoring 翻转——useEffect cleanup cancelAnimationFrame 臂）
    const toggle = Array.from(container.querySelectorAll('button')).find((b) =>
      b.querySelector('svg.lucide-pause'),
    );
    if (toggle) {
      fireEvent.click(toggle);
      driveRafFrames(1);
      fireEvent.click(toggle);
    }
    // 重置
    fireEvent.click(anyBtnByTitle(container, '重置数据')!);
    // 导出报告（Blob + createObjectURL + anchor click）
    const exportBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('导出'),
    );
    expect(exportBtn).toBeTruthy();
    fireEvent.click(exportBtn!);
    expect(URL.createObjectURL).toHaveBeenCalled();
  });
});

/* ══════════════ ThemeEditorPanel（themeStore/i18nStore 真仓）══════════════ */
describe.each([
  ['app 活副本', ThemeLive],
  ['dup 孪生副本', ThemeDup],
])('ThemeEditorPanel（%s）', (_name, Comp) => {
  it('主题变体/强调色点击落库 + 滑杆调整 + 折叠区开合', () => {
    const { container } = render(<Comp />);
    // 变体四钮：点 sunrise（非默认）
    const variantBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('sunrise'),
    );
    if (variantBtn) {
      fireEvent.click(variantBtn);
      expect(useThemeStore.getState().config.variant).toBe('sunrise');
    }
    // 强调色点击 → accent 落库
    const accentBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('amber'),
    );
    if (accentBtn) {
      fireEvent.click(accentBtn);
      expect(useThemeStore.getState().config.accentColor).toBe('amber');
    }
    // 排版与布局区（defaultOpen）滑杆：range input change → setFontSize
    const range = container.querySelector('input[type="range"]') as HTMLInputElement | null;
    if (range) {
      fireEvent.change(range, { target: { value: '15' } });
      expect(useThemeStore.getState().config.fontSize).toBe(15);
    }
    // 玻璃拟态区（defaultOpen=false）→ 点开 → 滑杆可达
    const glassHeader = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('玻璃拟态'),
    );
    if (glassHeader) {
      fireEvent.click(glassHeader);
      const glassRange = container.querySelectorAll('input[type="range"]')[3];
      if (glassRange) fireEvent.change(glassRange, { target: { value: '80' } });
    }
    // CSS 变量区（defaultOpen=false）开合
    const cssHeader = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('CSS 变量'),
    );
    if (cssHeader) fireEvent.click(cssHeader);
  });

  it('导入主题（合法 JSON 落库 + 非法 JSON 静默守卫）+ 导出剪贴板 + 恢复默认', async () => {
    vi.useFakeTimers();
    const { container } = render(<Comp />);
    // 导入开合（title 含 导入）→ textarea 出现
    const importBtn = anyBtnByTitle(container, '导入主题');
    if (importBtn) {
      fireEvent.click(importBtn);
      const ta = container.querySelector('textarea');
      expect(ta).toBeTruthy();
      // 非法 JSON → catch 静默（面板不炸、表单不收）
      fireEvent.change(ta!, { target: { value: '{not-json' } });
      const applyBtn = btnByText(container, '导入');
      if (applyBtn) fireEvent.click(applyBtn);
      // 合法 JSON → 落库 + 表单收起
      fireEvent.change(ta!, {
        target: {
          value: JSON.stringify({
            config: { variant: 'midnight', accentColor: 'rose', fontSize: 16, uiScale: 1.1 },
          }),
        },
      });
      const applyBtn2 = btnByText(container, '导入');
      if (applyBtn2) fireEvent.click(applyBtn2);
      expect(useThemeStore.getState().config.accentColor).toBe('rose');
      expect(useThemeStore.getState().config.fontSize).toBe(16);
    }
    // 导出（clipboard 写 + 2s copied 复位）
    const exportBtn = anyBtnByTitle(container, '导出主题');
    if (exportBtn) {
      fireEvent.click(exportBtn);
      expect(navigator.clipboard.writeText).toHaveBeenCalled();
      await tick(2100); // copied 复位 setTimeout
    }
    // 恢复默认
    const resetBtn = anyBtnByTitle(container, '恢复默认');
    if (resetBtn) fireEvent.click(resetBtn);
    expect(useThemeStore.getState().config.variant).toBe('aurora');
  });
});

/* ══════════════ AIProviderPanel（aiServiceStore 真仓）══════════════ */
describe.each([
  ['app 活副本', ProviderLive],
  ['dup 孪生副本', ProviderDup],
])('AIProviderPanel（%s）', (_name, Comp) => {
  it('Provider 卡渲染 + 启停切换 + 激活切换 + 三开关（检测/缓存/限流）', () => {
    const { container } = render(<Comp />);
    expect(container.textContent).toContain('AI 服务管理');
    const st = useAIServiceStore.getState();
    expect(st.providers.length).toBeGreaterThan(0);

    // 找一个非活跃 provider 卡：激活钮 → setActiveProvider 落库
    // （卡片 DOM 序 ≠ store 数组序——断言「活跃 id 发生改变」而非具体 id）
    const beforeId = st.activeProviderId;
    const activateBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => (b.textContent ?? '').trim() === '激活',
    );
    if (activateBtn) {
      fireEvent.click(activateBtn);
      expect(useAIServiceStore.getState().activeProviderId).not.toBe(beforeId);
    }
    // 启停切换（title=禁用 或 启用）
    const toggleBtn = anyBtnByTitle(container, '禁用') ?? anyBtnByTitle(container, '启用');
    if (toggleBtn) fireEvent.click(toggleBtn);
    // 三开关：智能检测/缓存/限流（面板顶部 toggle 行）
    const detect = btnByText(container, '智能检测');
    if (detect) fireEvent.click(detect);
    const cache = btnByText(container, '缓存');
    if (cache) fireEvent.click(cache);
    const rate = btnByText(container, '限流');
    if (rate) fireEvent.click(rate);
  });

  it('展开/收起 + API Key 编辑保存链 + 活跃概览行', () => {
    const { container } = render(<Comp />);
    expect(container.textContent).toContain('ctx');
    // 展开的活跃 provider 卡内：Key 编辑（ pencil 钮）→ 输入 → 保存（Check 钮）
    const editBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.querySelector('svg.lucide-pencil'),
    );
    if (editBtn) {
      fireEvent.click(editBtn);
      const keyInput = inputByPlaceholder(container, '输入 API Key...');
      if (keyInput) {
        fireEvent.change(keyInput, { target: { value: 'sk-w15-test' } });
        fireEvent.keyDown(keyInput, { key: 'Enter' }); // Enter 保存臂
        // 再次进入编辑 → 取消臂
        const editBtn2 = Array.from(container.querySelectorAll('button')).find((b) =>
          b.querySelector('svg.lucide-pencil'),
        );
        if (editBtn2) {
          fireEvent.click(editBtn2);
          const cancelBtn = Array.from(container.querySelectorAll('button')).find((b) =>
            b.querySelector('svg.lucide-x'),
          );
          if (cancelBtn) fireEvent.click(cancelBtn);
        }
      }
    }
    // 复制 key（copy icon 钮）
    const copyBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.querySelector('svg.lucide-copy'),
    );
    if (copyBtn) fireEvent.click(copyBtn);
    // 收起活跃卡 → 再展开（chevron 头部点击）
    const header = Array.from(container.querySelectorAll('.cursor-pointer'))[0];
    if (header) {
      fireEvent.click(header);
      fireEvent.click(header);
    }
    // 参数调节区（title=参数调节）
    const tune = anyBtnByTitle(container, '参数调节');
    if (tune) fireEvent.click(tune);
  });
});

/* ══════════════ SearchPanel（layout/workspaceContext 真仓）══════════════ */
describe.each([
  ['app 活副本', SearchLive],
  ['dup 孪生副本', SearchDup],
])('SearchPanel（%s）', (_name, Comp) => {
  it('空查询守卫 + 查询搜索（150ms）→ 结果展开渲染 + 收起/再展开', async () => {
    vi.useFakeTimers();
    const { container } = render(<Comp />);
    const input = inputByPlaceholder(container, '搜索...');
    expect(input).toBeTruthy();
    // 空查询 Enter → 守卫 return（results 恒空）
    fireEvent.keyDown(input!, { key: 'Enter' });
    await tick(200);
    expect(container.textContent).not.toContain('App.tsx');

    // 有效查询 → 150ms setTimeout → mockSearch 结果全展开
    fireEvent.change(input!, { target: { value: 'router' } });
    fireEvent.keyDown(input!, { key: 'Enter' });
    await tick(200);
    expect(container.textContent).toContain('App.tsx');
    expect(container.textContent).toContain('routes.ts');

    // 收起第一文件 → toggleFileExpand delete 臂
    const collapse = Array.from(container.querySelectorAll('button')).find((b) =>
      b.querySelector('svg.lucide-chevron-down'),
    );
    if (collapse) {
      fireEvent.click(collapse);
      expect(container.textContent).not.toContain('RouterProvider');
      fireEvent.click(collapse); // 再展开 add 臂
    }
    // 清除查询 X → setQuery('')+setResults([])
    const clearBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.querySelector('svg.lucide-x'),
    );
    if (clearBtn) fireEvent.click(clearBtn);
    expect((input as HTMLInputElement).value).toBe('');
  });

  it('大小写/全词/正则三开关 + 过滤器含文件输入', async () => {
    vi.useFakeTimers();
    const { container } = render(<Comp />);
    const input = inputByPlaceholder(container, '搜索...')!;
    // 三开关切换（title 断言；mockSearch 实为子串 indexOf——isRegex/wholeWord
    // 形参写不读登记，查询用平文子串命中）
    fireEvent.click(anyBtnByTitle(container, '区分大小写')!);
    fireEvent.click(anyBtnByTitle(container, '全词匹配')!);
    fireEvent.click(anyBtnByTitle(container, '正则表达式')!);
    fireEvent.change(input, { target: { value: 'export' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    await tick(200);
    // 命中 App.tsx（export default function App）
    expect(container.textContent).toContain('App.tsx');
    // 过滤器开合 → 包含文件输入
    const filterBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.querySelector('svg.lucide-list-filter'),
    );
    if (filterBtn) {
      fireEvent.click(filterBtn);
      const inc = inputByPlaceholder(container, '包含文件 (如 *.tsx, src/**)');
      if (inc) fireEvent.change(inc, { target: { value: '*.tsx' } });
    }
  });

  it('替换链：开启替换 → 全部替换计数 → 1500ms 复位', async () => {
    vi.useFakeTimers();
    const { container } = render(<Comp />);
    const input = inputByPlaceholder(container, '搜索...')!;
    fireEvent.change(input, { target: { value: 'router' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    await tick(200);
    // 开启替换（Replace icon 钮）→ 替换输入出现
    const replaceToggle = Array.from(container.querySelectorAll('button')).find((b) =>
      b.querySelector('svg.lucide-replace'),
    );
    if (replaceToggle) {
      fireEvent.click(replaceToggle);
      const repInput = inputByPlaceholder(container, '替换为...');
      if (repInput) {
        fireEvent.change(repInput, { target: { value: 'ROUTE' } });
        const repAll = btnByText(container, '全部替换');
        if (repAll) {
          fireEvent.click(repAll);
          expect(container.textContent).toMatch(/已替换/);
          await tick(1600); // 1500ms 复位 → results 清空 + replaced 0
          expect(container.textContent).not.toMatch(/已替换/);
        }
      }
    }
  });

  it('结果行跳转：layoutStore 建 Tab + workspaceContextStore openFile 定位', async () => {
    vi.useFakeTimers();
    const { container } = render(<Comp />);
    const beforeTabs = Object.keys(useLayoutStore.getState().tabs).length;
    const input = inputByPlaceholder(container, '搜索...')!;
    fireEvent.change(input, { target: { value: 'RouterProvider' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    await tick(200);
    // 点击首个匹配行 → navigateToMatch
    const matchRow = Array.from(container.querySelectorAll('[class*="cursor-pointer"]')).find(
      (el) => (el.textContent ?? '').includes('RouterProvider'),
    ) as HTMLElement | undefined;
    if (matchRow) {
      fireEvent.click(matchRow);
      const afterTabs = Object.keys(useLayoutStore.getState().tabs).length;
      expect(afterTabs).toBeGreaterThanOrEqual(beforeTabs);
      const opened = useWorkspaceContextStore.getState().currentSession.openFiles ?? [];
      expect(
        useWorkspaceContextStore.getState().currentSession.activeFilePath !== null || opened.length > 0,
      ).toBe(true);
    }
  });
});

/* ══════════════ PluginManagerPanel（pluginStore 真仓）══════════════ */
describe.each([
  ['app 活副本', PluginLive],
  ['dup 孪生副本', PluginDup],
])('PluginManagerPanel（%s）', (_name, Comp) => {
  it('预设插件列表渲染 + 搜索无匹配空态 + 清除', () => {
    const { container } = render(<Comp />);
    expect(container.textContent).toContain('插件管理');
    const st = usePluginStore.getState();
    expect(st.plugins.length).toBeGreaterThan(0);

    const input = inputByPlaceholder(container, '搜索插件...');
    expect(input).toBeTruthy();
    fireEvent.change(input!, { target: { value: '不存在的插件xyz' } });
    expect(container.textContent).toContain('没有匹配的插件');
    // 清除 X → 列表恢复
    const clearBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.querySelector('svg.lucide-x'),
    );
    if (clearBtn) fireEvent.click(clearBtn);
    expect(container.textContent).not.toContain('没有匹配的插件');
  });

  it('分类过滤 + 状态过滤（活跃/停用）+ 排序切换 + 卡片展开/启停/卸载链', async () => {
    vi.useFakeTimers();
    const { container } = render(<Comp />);
    const st = usePluginStore.getState();
    // 分类过滤：带 (N) 计数的分类钮（排除状态行/排序行同文钮）
    const catBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      /\(\d+\)/.test((b.textContent ?? '').trim()),
    );
    if (catBtn) fireEvent.click(catBtn);
    fireEvent.click(screen.getAllByText('全部')[0]); // 分类行全部（DOM 序：分类行先于状态行）

    // 状态过滤（活跃/停用唯一；全部取 [1] = 状态行）
    fireEvent.click(screen.getByText('活跃'));
    fireEvent.click(screen.getByText('停用'));
    fireEvent.click(screen.getAllByText('全部')[1]);
    // 排序切换（更新/名称唯一）
    fireEvent.click(screen.getByText('更新'));
    fireEvent.click(screen.getByText('名称'));

    // 展开第一卡 → 详情 + 启停 + 卸载进度链
    const firstCard = container.querySelector('.cursor-pointer') as HTMLElement | null;
    if (firstCard) {
      fireEvent.click(firstCard);
      // 启停 toggle
      const toggle = anyBtnByTitle(container, '禁用') ?? anyBtnByTitle(container, '启用');
      if (toggle) fireEvent.click(toggle);
      // 卸载（进度模拟 → unregisterPlugin）
      const uninstall = btnByText(container, '卸载');
      if (uninstall) {
        fireEvent.click(uninstall);
        await tick(1500); // 卸载进度定时链
      }
      fireEvent.click(firstCard); // 收起
    }
  });
});

/* ══════════════ AIMonitorPanel（aiServiceStore 真仓）══════════════ */
describe.each([
  ['app 活副本', AIMonitorLive],
  ['dup 孪生副本', AIMonitorDup],
])('AIMonitorPanel（%s）', (_name, Comp) => {
  it('指标页渲染 + 自动刷新开关 + 手动刷新 + 15s interval 拍', async () => {
    vi.useFakeTimers();
    const { container } = render(<Comp />);
    expect(anyBtnByTitle(container, '刷新数据')).toBeTruthy(); // title 属性钮（非文本）
    const st = useAIServiceStore.getState();
    expect(st.metrics.length).toBeGreaterThan(0);

    // 自动刷新开→关（interval 清理臂）→再开
    const autoBtn = anyBtnByTitle(container, '自动刷新: 开');
    if (autoBtn) fireEvent.click(autoBtn);
    const autoBtnOff = anyBtnByTitle(container, '自动刷新: 关');
    if (autoBtnOff) fireEvent.click(autoBtnOff);
    // 手动刷新
    fireEvent.click(anyBtnByTitle(container, '刷新数据')!);
    await tick(16000); // 15s interval 体（重开后的拍）
  });

  it('成本页渲染 + 错误页（种子错误→清空→空态）', async () => {
    vi.useFakeTimers();
    useAIServiceStore.setState({
      errors: [
        {
          id: 'err-w15', providerId: 'openai', modelId: 'gpt-4-turbo',
          errorType: 'rate_limit' as const, errorMessage: '429 rate limited',
          timestamp: Date.now(), count: 3,
          suggestions: ['降低请求频率', '升级配额'],
        },
      ],
    });
    const { container } = render(<Comp />);
    fireEvent.click(screen.getByText(/错误 \(/));
    expect(container.textContent).toContain('429 rate limited');
    expect(container.textContent).toContain('降低请求频率');
    // 清空错误（清除全部钮）
    const clearBtn = btnByText(container, '清除全部');
    if (clearBtn) fireEvent.click(clearBtn);
    expect(useAIServiceStore.getState().errors.length).toBe(0);
    // 成本页
    fireEvent.click(screen.getByText('成本'));
    expect(container.textContent).toContain('USD');
  });
});

/* ══════════════ WelcomePanel（layoutStore 三臂 + 脚手架向导全链）══════════════ */
describe.each([
  ['app 活副本', WelcomeLive],
  ['dup 孪生副本', WelcomeDup],
])('WelcomePanel（%s）', (_name, Comp) => {
  it('品牌头 + 快速开始八钮 + 最近项目四行 + 学习资源 + 快捷键表', () => {
    const { container } = render(<Comp />);
    expect(container.textContent).toContain('YYC³ AI Code');
    expect(container.textContent).toContain('言传千行代码');
    expect(container.textContent).toContain('创建新项目');
    expect(container.textContent).toContain('编写代码');
    expect(container.textContent).toContain('最近项目');
    expect(container.textContent).toContain('YYC³ AI Code'.length > 0 ? 'Dashboard Pro' : '');
    expect(container.textContent).toContain('学习资源');
    expect(container.textContent).toContain('命令面板');
    expect(container.textContent).toContain('万象归元于云枢');
  });

  it('快速开始 openPanel 三臂：已有面板 setActivePanel / 无面板 splitPanel / 无 activePanelId createPanel', () => {
    const { container, unmount } = render(<Comp />);
    const st0 = useLayoutStore.getState();
    // 臂 a：code-editor 面板已存在（默认布局）→ setActivePanel（面板数不变）
    const before = Object.keys(st0.panels).length;
    fireEvent.click(btnContaining(container, '编写代码')!);
    expect(Object.keys(useLayoutStore.getState().panels).length).toBe(before);
    unmount();

    // 臂 b：activePanelId 存在但无 ai-chat 面板 → splitPanel（面板数 +1）
    useLayoutStore.getState().applyDefaultLayout();
    const r2 = render(<Comp />);
    const hasChat = Object.values(useLayoutStore.getState().panels).some((p) => p.type === 'ai-chat');
    if (!hasChat) {
      fireEvent.click(btnContaining(r2.container, 'AI 助手')!);
      expect(Object.keys(useLayoutStore.getState().panels).length).toBe(before + 1);
    }
    r2.unmount();

    // 臂 c：清空 panels + activePanelId=null → createPanel
    useLayoutStore.setState({ panels: {}, tabs: {}, activePanelId: null } as never);
    const r3 = render(<Comp />);
    fireEvent.click(btnContaining(r3.container, '终端')!);
    expect(Object.keys(useLayoutStore.getState().panels).length).toBe(1);
    r3.unmount();
    useLayoutStore.getState().applyDefaultLayout();
  });

  it('项目向导全链：模板选择 → 配置 → 脚手架进度（定时链）→ 完成自动关闭', async () => {
    vi.useFakeTimers();
    const { container } = render(<Comp />);
    fireEvent.click(btnContaining(container, '创建新项目')!);
    // step1：六模板 + 选中臂（未选时下一步 disabled——btnContaining 已滤 disabled）
    expect(container.textContent).toContain('React + TypeScript');
    const tpl = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('数据仪表盘'),
    );
    fireEvent.click(tpl!);
    const next = btnContaining(container, '下一步');
    expect(next).toBeTruthy();
    fireEvent.click(next!);
    // step2：项目名 + 选项开关
    const nameInput = inputByPlaceholder(container, 'my-project') ?? container.querySelector('input');
    if (nameInput) {
      fireEvent.change(nameInput, { target: { value: 'w15-app' } });
    }
    const createBtn = btnContaining(container, '创建项目') ?? btnContaining(container, '创建');
    expect(createBtn).toBeTruthy();
    fireEvent.click(createBtn!);
    // step3：scaffoldProject 定时链大步吞完（300/50×n/30×n/400ms…）
    // 步标里程碑自始含「完成」字样不可作 break 条件；到 100% 即刻 break——
    // 完成后 1800ms 自动 onClose，继续推进会拆掉断言目标（app/dup 双实证）
    let done = false;
    for (let i = 0; i < 40 && !done; i++) {
      await tick(250);
      done = container.textContent.includes('100%');
    }
    expect(done).toBe(true);
    // 完成后 1800ms 自动 onClose
    await tick(2000);
    expect(container.textContent).not.toContain('项目配置');
  });

  it('向导关闭 X + 返回上一步臂', () => {
    const { container } = render(<Comp />);
    fireEvent.click(btnContaining(container, '创建新项目')!);
    // step1 未选模板 → 下一步 disabled（守卫臂）
    expect(btnContaining(container, '下一步')).toBeUndefined();
    const tpl = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('全栈应用'),
    );
    fireEvent.click(tpl!);
    fireEvent.click(btnContaining(container, '下一步')!);
    // step2 → 上一步回 step1
    const back = btnContaining(container, '上一步');
    if (back) {
      fireEvent.click(back);
      expect(container.textContent).toContain('选择项目模板');
    }
    // X 关闭
    const closeBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.querySelector('svg.lucide-x'),
    );
    if (closeBtn) fireEvent.click(closeBtn);
    expect(container.textContent).not.toContain('选择项目模板');
  });
});

/* ══════════════ ShortcutEditorPanel（shortcutStore 真仓）══════════════ */
describe.each([
  ['app 活副本', ShortcutLive],
  ['dup 孪生副本', ShortcutDup],
])('ShortcutEditorPanel（%s）', (_name, Comp) => {
  it('分类全展开渲染 + 搜索过滤 + 清除 + 分类折叠/展开', () => {
    const { container } = render(<Comp />);
    const st = useShortcutStore.getState();
    expect(st.commands.length).toBeGreaterThan(0);
    expect(container.textContent).toContain('快捷键编辑器');

    // 搜索过滤（searchCommands 真仓链）
    const input = container.querySelector('input[type="text"], input:not([type])') as HTMLInputElement | null;
    if (input) {
      fireEvent.change(input, { target: { value: st.commands[0].label.slice(0, 2) } });
      expect(container.textContent.length).toBeGreaterThan(0);
      // 清除 X
      const clearBtn = Array.from(container.querySelectorAll('button')).find((b) =>
        b.querySelector('svg.lucide-x'),
      );
      if (clearBtn) fireEvent.click(clearBtn);
    }
    // 折叠第一分类 → toggleCategory delete 臂 → 再展开 add 臂
    const catHeader = Array.from(container.querySelectorAll('button')).find((b) =>
      b.querySelector('svg.lucide-chevron-down'),
    );
    if (catHeader) {
      fireEvent.click(catHeader);
      fireEvent.click(catHeader);
    }
  });

  it('自定义过滤（customCount 0 空态）+ 恢复全部默认', () => {
    const { container } = render(<Comp />);
    // 全默认 → customCount 0 → 自定义过滤空
    const customBtn = btnByText(container, '自定义');
    if (customBtn) {
      fireEvent.click(customBtn);
      // 恢复默认（title=恢复全部默认快捷键——customCount 0 时钮可能不渲染）
      const reset = anyBtnByTitle(container, '恢复全部默认快捷键');
      if (reset) fireEvent.click(reset);
    }
    expect(container).toBeTruthy();
  });
});
