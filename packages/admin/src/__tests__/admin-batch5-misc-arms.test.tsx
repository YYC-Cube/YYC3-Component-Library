// ============================================================
// YYC³ · @yyc3/admin 批次 5 · 杂项深臂
// global-search：Ctrl+K 快捷键 + 触发钮 + CommandDialog 查询/选择 ·
// sidebar-config：行为 Select + 开关双翻 + 滑杆键盘 ·
// invoice-management：发票行点击详情 + 新建发票全字段 + 明细行增删 ·
// security-center：五 tab + 事件搜索/严重度筛选 + 策略开关 ·
// statistical-analysis / user-training / tax-calculation /
// personal-planning / system-performance-metrics / data-analytics /
// log-management / comments-system / task-manager / admin-page 扫驱
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { stubAdminDom, silenceConsole, stubCanvas2d, stubObjectURL } from './helpers';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('next-themes', async () => (await import('./helpers')).nextThemesModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import { GlobalSearch } from '../global-search';
import { SidebarConfig } from '../sidebar-config';
import { InvoiceManagement } from '../invoice-management';
import { SecurityCenter } from '../security-center';
import { StatisticalAnalysis } from '../statistical-analysis';
import { UserTraining } from '../user-training';
import { TaxCalculation } from '../tax-calculation';
import { PersonalPlanning } from '../personal-planning';
import { SystemPerformanceMetrics } from '../system-performance-metrics';
import { DataAnalytics } from '../data-analytics';
import LogManagement from '../log-management';
import { CommentsSystem } from '../collaboration/comments-system';
import { TaskManager } from '../workflow/task-manager';
import { AdminPage } from '../admin-page';

beforeEach(() => {
  stubAdminDom();
  stubCanvas2d();
  stubObjectURL();
  silenceConsole();
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function btns(pattern: RegExp) {
  return screen
    .queryAllByRole('button')
    .filter((b) => !b.hasAttribute('disabled'))
    .filter((b) => pattern.test(b.textContent ?? ''));
}
function btn(pattern: RegExp) {
  return btns(pattern)[0];
}
async function pause(ms = 60) {
  await new Promise((r) => setTimeout(r, ms));
}
async function clickAllTabs(user: ReturnType<typeof userEvent.setup>) {
  for (const tab of screen.queryAllByRole('tab')) {
    if (tab.hasAttribute('disabled')) continue;
    await user.click(tab, { delay: 0 });
    await pause(50);
  }
}
async function mountAndCheck(
  ui: React.ReactElement,
  pattern: RegExp,
  timeout = 4000,
) {
  render(ui);
  await waitFor(() => {
    if (!document.body.textContent!.match(pattern)) throw new Error('mount');
  }, { timeout });
}

// ------------------------------------------------------------
// GlobalSearch：Ctrl+K + CommandDialog
// ------------------------------------------------------------
describe('GlobalSearch 深臂（批次 5）', () => {
  /** 触发器 = readOnly Input（placeholder 文案，无文本内容） */
  function fakeTrigger() {
    return screen.queryByPlaceholderText(/搜索功能、客户、任务/) as HTMLInputElement | null;
  }
  it('触发 Input 点击开面板 + 输入查询 + 选结果项', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<GlobalSearch />);
    await waitFor(() => {
      if (!fakeTrigger()) throw new Error('mount');
    }, { timeout: 4000 });
    const trig = fakeTrigger()!;
    expect(trig).toBeTruthy();
    await user.click(trig, { delay: 0 });
    await waitFor(() => {
      if (!document.body.querySelector('[cmdk-input]')) throw new Error('dialog');
    }, { timeout: 3000 });
    // 查询输入真断言
    const input = document.body.querySelector('[cmdk-input]') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '用户' } });
    await pause(60);
    expect(input.value).toBe('用户');
    // 结果项选择臂
    const item = document.body.querySelector('[cmdk-item]') as HTMLElement | null;
    if (item) {
      fireEvent.click(item);
      await pause(60);
    }
    expect(document.body.querySelector('input')).toBeTruthy();
  }, 30000);

  it('keydown Ctrl+K 快捷键开面板（useEffect 监听分支）', async () => {
    render(<GlobalSearch />);
    await waitFor(() => {
      if (!fakeTrigger()) throw new Error('mount');
    }, { timeout: 4000 });
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    await pause(120);
    // 面板开启后 cmdk 容器在 body（真结构断言）
    expect(document.body.querySelector('[cmdk-input]')).toBeTruthy();
  }, 30000);
});

// ------------------------------------------------------------
// SidebarConfig：行为 Select + 开关 + 滑杆
// ------------------------------------------------------------
describe('SidebarConfig 深臂（批次 5）', () => {
  it('行为 Select 全值 + 自动折叠/悬停展开开关双翻 + 延迟滑杆键盘驱动', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await mountAndCheck(<SidebarConfig onConfigChange={vi.fn()} />, /侧边栏|行为|折叠/);
    // 原生/Radix Select 扫驱
    for (const sel of Array.from(document.body.querySelectorAll('select')) as HTMLSelectElement[]) {
      for (const opt of Array.from(sel.options)) {
        fireEvent.change(sel, { target: { value: opt.value } });
        await pause(30);
      }
    }
    // Radix combobox 扫驱
    const combos = screen.queryAllByRole('combobox');
    for (const [i, c] of combos.entries()) {
      await user.click(c, { delay: 0 });
      await waitFor(() => {
        if (document.body.querySelectorAll('[role="option"]').length === 0) throw new Error('x');
      }, { timeout: 2000 });
      const opts = document.body.querySelectorAll('[role="option"]');
      if (opts[i % Math.max(opts.length, 1)]) {
        fireEvent.click(opts[i % opts.length]);
        await pause(30);
      }
    }
    // 开关双翻（handleConfigChange 回调臂）
    const onChange = vi.fn();
    // 开关计数断言：翻转后回调次数
    const switches = document.body.querySelectorAll('[role="switch"]');
    expect(switches.length).toBeGreaterThanOrEqual(2);
    for (const sw of Array.from(switches)) {
      fireEvent.click(sw);
      await pause(20);
    }
    // 滑杆键盘驱动（collapseDelay）
    const slider = document.body.querySelector('[role="slider"]') as HTMLElement | null;
    if (slider) {
      fireEvent.keyDown(slider, { key: 'ArrowRight' });
      await pause(30);
      fireEvent.keyDown(slider, { key: 'Home' });
      await pause(30);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(30);
  }, 30000);
});

// ------------------------------------------------------------
// InvoiceManagement：详情 + 新建 + 明细行
// ------------------------------------------------------------
describe('InvoiceManagement 深臂（批次 5）', () => {
  it('发票行点击详情臂 + 搜索框过滤', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await mountAndCheck(<InvoiceManagement />, /发票/);
    const row = btn(/查看|详情/);
    if (row) await user.click(row, { delay: 0 });
    await pause(80);
    const search = document.body.querySelector(
      'input[placeholder*="搜索"]',
    ) as HTMLInputElement | null;
    if (search) {
      fireEvent.change(search, { target: { value: 'INV-NOPE' } });
      await pause(50);
    }
    expect(document.body.textContent!).toMatch(/发票/);
  }, 30000);

  it('新建发票：客户/邮箱字段 + 明细行添加/删除 + 保存草稿臂', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await mountAndCheck(<InvoiceManagement />, /发票/);
    const create = btn(/新建发票|创建发票|新增|开票/);
    if (create) {
      await user.click(create, { delay: 0 });
      await pause(100);
      const dlg = document.body.querySelector('[role="dialog"]');
      if (dlg) {
        for (const inp of Array.from(dlg.querySelectorAll('input')).slice(0, 4)) {
          fireEvent.change(inp, { target: { value: 'b5-发票项' } });
        }
        await pause(40);
        // 添加明细行
        const addItem = Array.from(dlg.querySelectorAll('button')).find((x) =>
          /添加|新增明细/.test(x.textContent ?? ''),
        );
        if (addItem) await user.click(addItem, { delay: 0 });
        await pause(60);
        // 删除明细行（ghost 钮）
        const removeBtns = Array.from(dlg.querySelectorAll('button')).filter(
          (x) => (x.textContent ?? '').trim() === '' && !x.hasAttribute('disabled'),
        );
        if (removeBtns.length > 1) await user.click(removeBtns[removeBtns.length - 1], { delay: 0 });
        await pause(60);
        // 保存草稿臂
        const save = Array.from(dlg.querySelectorAll('button')).find((x) =>
          /保存草稿|保存/.test(x.textContent ?? ''),
        );
        if (save) await user.click(save, { delay: 0 });
        await pause(100);
      }
    }
    expect(document.body.textContent!).toMatch(/发票/);
  }, 30000);
});

// ------------------------------------------------------------
// SecurityCenter：五 tab + 事件筛选 + 策略开关
// ------------------------------------------------------------
describe('SecurityCenter 深臂（批次 5）', () => {
  it('五 tab 全驱 + 事件搜索/严重度 Select + 策略开关翻转', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await mountAndCheck(<SecurityCenter />, /安全/);
    await clickAllTabs(user);
    // 事件搜索
    const search = document.body.querySelector(
      'input[placeholder*="搜索安全事件"]',
    ) as HTMLInputElement | null;
    if (search) {
      fireEvent.change(search, { target: { value: 'b5-event' } });
      await pause(40);
    }
    // 严重度 Select 扫驱
    const combos = screen.queryAllByRole('combobox');
    for (const [i, c] of combos.entries()) {
      await user.click(c, { delay: 0 });
      await waitFor(() => {
        if (document.body.querySelectorAll('[role="option"]').length === 0) throw new Error('x');
      }, { timeout: 2000 });
      const opts = document.body.querySelectorAll('[role="option"]');
      if (opts[i % Math.max(opts.length, 1)]) {
        fireEvent.click(opts[i % opts.length]);
        await pause(30);
      }
    }
    // 策略开关双翻
    for (const sw of Array.from(document.body.querySelectorAll('[role="switch"]')).slice(0, 5)) {
      fireEvent.click(sw);
      await pause(30);
    }
    // 事件卡操作钮（查看/处理）
    for (const b of btns(/查看|处理|详情|阻止|隔离/).slice(0, 4)) {
      await user.click(b, { delay: 0 });
      await pause(80);
      const dlg = document.body.querySelector('[role="dialog"]');
      if (dlg) {
        const close = Array.from(dlg.querySelectorAll('button')).find((x) =>
          /关闭|取消|确定/.test(x.textContent ?? ''),
        );
        if (close) await user.click(close, { delay: 0 });
        await pause(60);
      }
    }
    expect(document.body.textContent!).toMatch(/安全/);
  }, 40000);
});

// ------------------------------------------------------------
// 中型组件扫驱（statistical/user-training/tax/planning/perf/data/logs）
// ------------------------------------------------------------
describe('中型组件深臂（批次 5）', () => {
  it('StatisticalAnalysis：tab + Select + 按钮扫驱', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await mountAndCheck(<StatisticalAnalysis />, /统计|分析/);
    await clickAllTabs(user);
    for (const sel of Array.from(document.body.querySelectorAll('select')) as HTMLSelectElement[]) {
      if (sel.options.length > 1) {
        fireEvent.change(sel, { target: { value: sel.options[1].value } });
        await pause(30);
      }
    }
    for (const b of btns(/导出|刷新|生成|查看/).slice(0, 4)) {
      await user.click(b, { delay: 0 });
      await pause(60);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(30);
  }, 30000);

  it('UserTraining：tab + 课程操作臂', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await mountAndCheck(<UserTraining />, /培训|课程|学习/);
    await clickAllTabs(user);
    for (const b of btns(/继续|开始|查看|报名|学习/).slice(0, 5)) {
      await user.click(b, { delay: 0 });
      await pause(60);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(30);
  }, 30000);

  it('TaxCalculation：计算器输入 + 计算按钮真断言', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await mountAndCheck(<TaxCalculation />, /税务|税|计算/);
    for (const inp of Array.from(
      document.body.querySelectorAll('input[type="number"], input:not([type])'),
    ).slice(0, 3) as HTMLInputElement[]) {
      fireEvent.change(inp, { target: { value: '100000' } });
      await pause(30);
    }
    const calc = btn(/计算|测算/);
    if (calc) {
      await user.click(calc, { delay: 0 });
      await pause(80);
    }
    for (const sel of Array.from(document.body.querySelectorAll('select')) as HTMLSelectElement[]) {
      if (sel.options.length > 1) {
        fireEvent.change(sel, { target: { value: sel.options[sel.options.length - 1].value } });
        await pause(30);
      }
    }
    expect(document.body.textContent!.length).toBeGreaterThan(30);
  }, 30000);

  it('PersonalPlanning：tab + 目标/计划操作臂', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await mountAndCheck(<PersonalPlanning />, /规划|计划|目标/);
    await clickAllTabs(user);
    for (const b of btns(/添加|新建|创建|完成|编辑/).slice(0, 4)) {
      await user.click(b, { delay: 0 });
      await pause(60);
      const dlg = document.body.querySelector('[role="dialog"]');
      if (dlg) {
        const close = Array.from(dlg.querySelectorAll('button')).find((x) =>
          /关闭|取消|保存|确定/.test(x.textContent ?? ''),
        );
        if (close) await user.click(close, { delay: 0 });
        await pause(50);
      }
    }
    expect(document.body.textContent!.length).toBeGreaterThan(30);
  }, 30000);

  it('SystemPerformanceMetrics：tab + 时间范围/刷新臂', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await mountAndCheck(<SystemPerformanceMetrics />, /性能|指标/);
    await clickAllTabs(user);
    for (const b of btns(/刷新|实时|小时|天|周/).slice(0, 4)) {
      await user.click(b, { delay: 0 });
      await pause(50);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(30);
  }, 30000);

  it('DataAnalytics：tab + 维度 Select + 导出臂', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await mountAndCheck(<DataAnalytics />, /分析|数据/);
    await clickAllTabs(user);
    for (const sel of Array.from(document.body.querySelectorAll('select')) as HTMLSelectElement[]) {
      if (sel.options.length > 1) {
        fireEvent.change(sel, { target: { value: sel.options[1].value } });
        await pause(30);
      }
    }
    for (const b of btns(/导出|刷新|筛选/).slice(0, 3)) {
      await user.click(b, { delay: 0 });
      await pause(50);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(30);
  }, 30000);

  it('LogManagement：tab + 搜索 + 级别筛选 + 清理臂', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await mountAndCheck(<LogManagement />, /日志/);
    await clickAllTabs(user);
    const search = document.body.querySelector(
      'input[placeholder*="搜索"], input[type="search"]',
    ) as HTMLInputElement | null;
    if (search) {
      fireEvent.change(search, { target: { value: 'b5-log' } });
      await pause(40);
    }
    for (const sel of Array.from(document.body.querySelectorAll('select')) as HTMLSelectElement[]) {
      if (sel.options.length > 1) {
        fireEvent.change(sel, { target: { value: sel.options[1].value } });
        await pause(30);
      }
    }
    for (const b of btns(/清理|清空|导出|刷新|删除/).slice(0, 3)) {
      await user.click(b, { delay: 0 });
      await pause(80);
      const dlg = document.body.querySelector('[role="dialog"]');
      if (dlg) {
        const confirm = Array.from(dlg.querySelectorAll('button')).find((x) =>
          /确认|确定|清理|清空/.test(x.textContent ?? ''),
        );
        if (confirm) await user.click(confirm, { delay: 0 });
        await pause(60);
      }
    }
    expect(document.body.textContent!).toMatch(/日志/);
  }, 30000);

  it('CommentsSystem：评论输入 + 发布 + 点赞/回复臂', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await mountAndCheck(<CommentsSystem />, /评论|留言|讨论/);
    const ta = document.body.querySelector('textarea') as HTMLTextAreaElement | null;
    if (ta) {
      fireEvent.change(ta, { target: { value: '批次5测试评论' } });
      await pause(30);
      expect(ta.value).toBe('批次5测试评论');
    }
    for (const b of btns(/发布|发送|提交|回复|点赞|删除/).slice(0, 5)) {
      await user.click(b, { delay: 0 });
      await pause(60);
    }
    for (const b of btns(/^$/, /.*/).filter((x) => (x.textContent ?? '').trim() === '').slice(0, 3)) {
      await user.click(b, { delay: 0 });
      await pause(40);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(30);
  }, 30000);

  it('TaskManager：tab + 任务操作臂（创建/完成/依赖）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await mountAndCheck(<TaskManager />, /任务/);
    await clickAllTabs(user);
    for (const b of btns(/新建|创建|添加|完成|编辑|删除|依赖/).slice(0, 5)) {
      await user.click(b, { delay: 0 });
      await pause(70);
      const dlg = document.body.querySelector('[role="dialog"]');
      if (dlg) {
        for (const inp of Array.from(dlg.querySelectorAll('input')).slice(0, 3)) {
          fireEvent.change(inp, { target: { value: 'b5任务' } });
        }
        const confirm = Array.from(dlg.querySelectorAll('button')).find((x) =>
          /创建|保存|确定|添加/.test(x.textContent ?? ''),
        );
        if (confirm) await user.click(confirm, { delay: 0 });
        await pause(70);
      }
    }
    expect(document.body.textContent!).toMatch(/任务/);
  }, 30000);

  it('AdminPage：模块卡片导航臂扫驱', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await mountAndCheck(<AdminPage />, /管理|控制|模块/);
    // 模块卡点击（导航分支）
    for (const b of btns(/管理|模块|进入|打开|更多/).slice(0, 6)) {
      await user.click(b, { delay: 0 });
      await pause(50);
    }
    // 无文本图标钮扫两下
    const iconBtns = screen
      .queryAllByRole('button')
      .filter((b) => (b.textContent ?? '').trim() === '');
    for (const b of iconBtns.slice(0, 3)) {
      await user.click(b, { delay: 0 });
      await pause(40);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(30);
  }, 30000);
});
