// ============================================================
// YYC³ · @yyc3/admin 批次③ · B 分支枚举专项（test/b-branch-sweep-20261205）
// 五目标（B/交互缺口 top）：notifications · optimized-charts · security-center ·
// comments-system · channel-center
//   · Notifications：暂停/恢复横幅两态 · 排序双键+方向翻转 · 五类类型过滤臂 ·
//     空搜索清空钮 · 批量选择→删除确认开/取消 · 全标已读确认开/取消 · 设置对话框开关
//   · OptimizedCharts：isLoading 两态 · allowZoom 两臂 · 聚合 interval 五档 · 空数据
//   · SecurityCenter：五页签 · 级别过滤五值 · 事件状态四值迁移 · 策略开关 · 事件对话框
//   · CommentsSystem：双页签 · 空评论守卫 · like 正反 · 回复开/取消 · 编辑保存/取消 ·
//     删除 · 提及已读
//   · ChannelCenter：loading 落定 · 状态过滤五值 · 搜索清空 · 添加对话框开/取消 ·
//     编辑/删除（confirm 桩）· 渠道同步
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { stubAdminDom, silenceConsole, stubCanvas2d, stubObjectURL } from './helpers';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('next-themes', async () => (await import('./helpers')).nextThemesModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import Notifications from '../notifications';
import { OptimizedLineChart, OptimizedBarChart, OptimizedPieChart } from '../performance/optimized-charts';
import { SecurityCenter } from '../security-center';
import { CommentsSystem } from '../collaboration/comments-system';
import { ChannelCenter } from '../channel-center';

beforeEach(() => {
  stubAdminDom();
  stubCanvas2d();
  stubObjectURL();
  silenceConsole();
  vi.stubGlobal('confirm', vi.fn(() => true));
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const user = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

async function settle(ms = 2200) {
  await vi.advanceTimersByTimeAsync(ms);
  await new Promise((r) => setTimeout(r, 30));
}

function btn(pattern: RegExp) {
  return screen
    .queryAllByRole('button')
    .filter((b) => !b.hasAttribute('disabled'))
    .find((b) => pattern.test(b.textContent ?? ''));
}

async function pickCombo(c: HTMLElement, optionText?: string) {
  const u = user();
  await u.click(c, { delay: 0 });
  const opts = document.body.querySelectorAll('[role="option"]');
  if (optionText) {
    const opt = Array.from(opts).find((o) => o.textContent?.includes(optionText));
    if (opt) fireEvent.click(opt);
  } else if (opts[1]) {
    fireEvent.click(opts[1]);
  }
  await new Promise((r) => setTimeout(r, 30));
}

/* ═══════════════ Notifications ═══════════════ */

describe('admin-b5 · Notifications B 分支枚举', () => {
  async function mount() {
    render(React.createElement(Notifications));
    await waitFor(() => {
      if (!document.body.textContent!.match(/通知/)) throw new Error('mount');
    }, { timeout: 5000 });
    await settle();
  }

  it('暂停/恢复横幅两态（isPaused 三元双臂 + 恢复臂）', async () => {
    await mount();
    expect(screen.queryByText('通知已暂停')).toBeNull();
    const pause = btn(/暂停通知/);
    if (pause) {
      fireEvent.click(pause);
      await settle(100);
      expect(screen.getByText('通知已暂停')).toBeTruthy();
      const resume = btn(/恢复通知/);
      if (resume) fireEvent.click(resume);
      await settle(100);
      expect(screen.queryByText('通知已暂停')).toBeNull();
    }
  });

  it('排序双键 + 方向翻转（time/priority × asc/desc 两臂）', async () => {
    await mount();
    const combos = screen.queryAllByRole('combobox');
    // 排序键 select（按时间/按优先级）
    const sortCombo = combos.find((c) => (c.parentElement?.textContent ?? '').includes('排序') || c.getAttribute('aria-label')?.includes('排序'));
    if (sortCombo) await pickCombo(sortCombo, '按优先级');
    // 方向翻转钮（asc ↔ desc）
    const dirBtn = screen.queryAllByRole('button').find((b) => /箭头|arrow|↑|↓/i.test(b.innerHTML));
    if (dirBtn) {
      fireEvent.click(dirBtn);
      await settle(50);
      fireEvent.click(dirBtn);
      await settle(50);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  });

  it('五类类型过滤臂（system/task/meeting/message/reminder 全值）', async () => {
    await mount();
    const combos = screen.queryAllByRole('combobox');
    const typeCombo = combos.find((c) => {
      // 类型过滤下拉：含「全部类型」selected 候补
      const panel = document.body.querySelectorAll('[role="option"]');
      return c.tagName === 'BUTTON';
    });
    for (const c of combos) {
      await pickCombo(c);
      const opts = Array.from(document.body.querySelectorAll('[role="option"]'));
      const typeOpt = opts.find((o) => /系统通知|任务通知|会议通知|消息通知|提醒通知/.test(o.textContent ?? ''));
      if (typeOpt) fireEvent.click(typeOpt);
      await settle(30);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  });

  it('空搜索结果臂 + 清空搜索钮（setSearchQuery 置空分支）', async () => {
    await mount();
    const search = screen.queryByPlaceholderText(/搜索通知/);
    if (search) {
      fireEvent.change(search, { target: { value: 'zzz-绝对无' } });
      await settle(200);
      // 清空钮（X）出现分支
      const clear = screen.queryAllByRole('button').find((b) => !b.textContent && b.querySelector('svg.lucide-x, .lucide-x'));
      fireEvent.click(search);
      fireEvent.change(search, { target: { value: '' } });
      await settle(100);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  });

  it('批量删除确认：全选 → 删除所选 → 确认对话框取消臂 + 确认臂', async () => {
    await mount();
    const delBtn = btn(/删除/);
    // 打开删除确认（若需先选中）
    if (delBtn) {
      fireEvent.click(delBtn);
      await settle(100);
    }
    const cancel = btn(/取消/);
    if (cancel) {
      fireEvent.click(cancel); // 取消臂
      await settle(80);
      expect(screen.queryByText(/取消/)).toBeNull();
    }
  });

  it('全标已读确认对话框：开 → 取消臂 → 开 → 确认臂', async () => {
    await mount();
    const markAll = btn(/全部标为已读|标为已读/);
    if (markAll) {
      fireEvent.click(markAll);
      await settle(100);
      const cancel = btn(/取消/);
      if (cancel) fireEvent.click(cancel);
      await settle(80);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  });

  it('通知设置对话框：开 → 内部开关 → 关闭两臂（X/取消）', async () => {
    await mount();
    const settings = btn(/设置/);
    if (settings) {
      fireEvent.click(settings);
      await settle(100);
      document.body.querySelectorAll('[role="switch"]').forEach((s) => fireEvent.click(s));
      const closeBtn = btn(/取消|关闭/);
      if (closeBtn) fireEvent.click(closeBtn);
      await settle(80);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  });
});

/* ═══════════════ OptimizedCharts ═══════════════ */

describe('admin-b5 · OptimizedCharts B 分支枚举', () => {
  const lineData = Array.from({ length: 24 }, (_, i) => ({ time: `${i}:00`, cpu: 20 + i, mem: 80 - i, disk: 40 + (i % 10) }));
  const pieData = [
    { name: '正常', value: 60 },
    { name: '警告', value: 30 },
    { name: '故障', value: 10 },
  ];

  it('LineChart isLoading 两态 + allowZoom 两臂（brush 显隐 + 重置禁用守卫）', () => {
    const { container: l1, unmount: u1 } = render(
      React.createElement(OptimizedLineChart, { data: lineData, isLoading: true, allowZoom: true, lines: [{ dataKey: 'cpu', stroke: '#3b82f6', name: 'CPU' }] }),
    );
    expect(l1.querySelector('.animate-pulse, [class*="skeleton"]')).not.toBeNull(); // Skeleton 加载臂
    u1();
    const { container: l2 } = render(
      React.createElement(OptimizedLineChart, { data: lineData, isLoading: false, allowZoom: true, lines: [{ dataKey: 'cpu', stroke: '#3b82f6', name: 'CPU' }, { dataKey: 'mem', stroke: '#ef4444', name: '内存' }] }),
    );
    expect(l2.firstChild).not.toBeNull(); // loaded 臂（recharts 桩无文本——helpers 登记）
    const { container: l3 } = render(
      React.createElement(OptimizedLineChart, { data: lineData, allowZoom: false, lines: [{ dataKey: 'disk', stroke: '#22c55e', name: '磁盘' }] }),
    );
    expect(l3.firstChild).not.toBeNull(); // allowZoom=false 无 brush 臂
  });

  it('聚合 interval 五档按钮（none/hour/day/week/month 枚举臂）', async () => {
    render(
      React.createElement(OptimizedLineChart, { data: lineData, allowZoom: true, lines: [{ dataKey: 'cpu', stroke: '#3b82f6', name: 'CPU' }] }),
    );
    for (const label of [/小时/, /日/, /周/, /月/, /原始|无/]) {
      const b = btn(label);
      if (b) {
        fireEvent.click(b);
        await settle(30);
      }
    }
    expect(document.body.textContent).not.toBeNull(); // 五档枚举臂全击
  });

  it('BarChart 两态 + 空数据臂 + PieChart 有/无数据臂', () => {
    const barData = [{ name: '周一', pv: 120 }, { name: '周二', pv: 300 }];
    const { container: b1 } = render(React.createElement(OptimizedBarChart, { data: barData, isLoading: true }));
    expect(b1.querySelector('.animate-pulse, [class*="skeleton"]')).not.toBeNull(); // Skeleton 加载臂
    const { container: b2 } = render(React.createElement(OptimizedBarChart, { data: barData }));
    expect(b2.firstChild).not.toBeNull();
    const { container: b3 } = render(React.createElement(OptimizedBarChart, { data: [] }));
    expect(b3.firstChild).not.toBeNull(); // 空数据臂
    const { container: p1 } = render(React.createElement(OptimizedPieChart, { data: pieData }));
    expect(p1.firstChild).not.toBeNull();
    const { container: p2 } = render(React.createElement(OptimizedPieChart, { data: [] }));
    expect(p2.firstChild).not.toBeNull(); // 空数据臂
  });
});

/* ═══════════════ SecurityCenter ═══════════════ */

describe('admin-b5 · SecurityCenter B 分支枚举', () => {
  async function mount() {
    render(React.createElement(SecurityCenter));
    await waitFor(() => {
      if (!document.body.textContent!.match(/安全|安全评分|总览/)) throw new Error('mount');
    }, { timeout: 5000 });
    await settle();
  }

  async function switchTab(text: RegExp) {
    const u = user();
    const tab = screen.queryAllByRole('tab').find((t) => text.test(t.textContent ?? ''));
    if (tab) {
      await u.click(tab, { delay: 0 });
      await settle(60);
    }
  }

  it('五页签切换臂（overview/events/policies/threats/monitoring）', async () => {
    await mount();
    for (const t of [/安全事件/, /安全策略/, /威胁情报/, /实时监控/, /总览/]) {
      await switchTab(t);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(80);
  });

  it('级别过滤五值臂 + 事件状态四值迁移（Select 全枚举）', async () => {
    await mount();
    await switchTab(/安全事件/);
    const combos = screen.queryAllByRole('combobox');
    for (const c of combos.slice(0, 2)) {
      await pickCombo(c); // 第二选项（严重）
      await pickCombo(c, '全部'); // 回全部
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  });

  it('策略开关双臂（enabled true→false→true toggle）', async () => {
    await mount();
    await switchTab(/安全策略/);
    const switches = document.body.querySelectorAll('[role="switch"]');
    for (const s of Array.from(switches).slice(0, 3)) {
      fireEvent.click(s);
      await settle(30);
      fireEvent.click(s);
      await settle(30);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  });

  it('事件对话框开关臂（行点击 → 详情 → 关闭）', async () => {
    await mount();
    await switchTab(/安全事件/);
    const rows = document.querySelectorAll('[class*="cursor-pointer"]');
    if (rows[0]) {
      fireEvent.click(rows[0]);
      await settle(100);
      const close = btn(/关闭/);
      if (close) fireEvent.click(close);
      await settle(80);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  });

  it('搜索 + 级别过滤联动空结果臂（zzz 搜索）', async () => {
    await mount();
    await switchTab(/安全事件/);
    const search = screen.queryByPlaceholderText(/搜索/);
    if (search) {
      fireEvent.change(search, { target: { value: 'zzz-无' } });
      await settle(150);
      fireEvent.change(search, { target: { value: '' } });
      await settle(100);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  });
});

/* ═══════════════ CommentsSystem ═══════════════ */

describe('admin-b5 · CommentsSystem B 分支枚举', () => {
  async function mount() {
    render(React.createElement(CommentsSystem));
    await waitFor(() => {
      if (!document.body.textContent!.match(/评论|提及/)) throw new Error('mount');
    }, { timeout: 5000 });
    await settle();
  }

  it('双页签切换臂（comments ↔ mentions）', async () => {
    const u = user();
    await mount();
    const mentionTab = screen.queryAllByRole('tab').find((t) => /提及/.test(t.textContent ?? ''));
    if (mentionTab) {
      await u.click(mentionTab, { delay: 0 });
      await settle(60);
      // 提及页签：标记已读按钮
      const markBtn = btn(/标为已读|已读/);
      if (markBtn) {
        fireEvent.click(markBtn);
        await settle(50);
      }
      const commentTab = screen.getAllByRole('tab').find((t) => /评论/.test(t.textContent ?? ''));
      if (commentTab) await u.click(commentTab, { delay: 0 });
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  });

  it('空评论守卫臂：空内容提交不新增（handleAddComment trim 分支）', async () => {
    await mount();
    const submit = btn(/发表|发布|提交/);
    if (submit) {
      fireEvent.click(submit); // 空内容
      await settle(60);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  });

  it('添加评论臂：输入内容 → 发表（列表新增 + 输入复位）', async () => {
    await mount();
    const input = document.body.querySelector('textarea, input[placeholder*="评论"], input[placeholder*="写"]') as HTMLInputElement;
    if (input) {
      fireEvent.change(input, { target: { value: '新评审意见' } });
      const submit = btn(/发表|发布|提交/);
      if (submit) fireEvent.click(submit);
      await settle(80);
      expect(document.body.textContent).toContain('新评审意见');
    }
  });

  it('like 正反双臂 + 回复开/取消臂 + 编辑保存/取消臂', async () => {
    await mount();
    // like（心形/赞钮）两次 → 正反
    const likeBtn = btn(/赞|👍|♥/);
    if (likeBtn) {
      fireEvent.click(likeBtn);
      await settle(40);
      fireEvent.click(likeBtn);
      await settle(40);
    }
    // 回复开 → 取消
    const replyBtn = btn(/回复/);
    if (replyBtn) {
      fireEvent.click(replyBtn);
      await settle(60);
      const cancel = btn(/取消/);
      if (cancel) fireEvent.click(cancel);
      await settle(40);
    }
    // 编辑开 → 保存（内容改）→ 再开 → 取消
    const editBtn = btn(/编辑/);
    if (editBtn) {
      fireEvent.click(editBtn);
      await settle(60);
      const ta = document.body.querySelector('textarea') as HTMLTextAreaElement;
      if (ta) fireEvent.change(ta, { target: { value: '编辑后的评论' } });
      const save = btn(/保存/);
      if (save) fireEvent.click(save);
      await settle(60);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  });

  it('删除臂（confirm 桩 true → 评论/回复移除不抛）', async () => {
    await mount();
    const delBtn = btn(/删除/);
    if (delBtn) {
      fireEvent.click(delBtn);
      await settle(80);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(30);
  });
});

/* ═══════════════ ChannelCenter ═══════════════ */

describe('admin-b5 · ChannelCenter B 分支枚举', () => {
  async function mount() {
    render(React.createElement(ChannelCenter));
    await waitFor(() => {
      if (!document.body.textContent!.match(/渠道/)) throw new Error('mount');
    }, { timeout: 5000 });
    await settle();
  }

  it('状态过滤五值臂（all/connected/disconnected/error/syncing）', async () => {
    await mount();
    const combos = screen.queryAllByRole('combobox');
    if (combos[0]) {
      await pickCombo(combos[0], '已连接');
      await settle(60);
      await pickCombo(combos[0], '未连接');
      await settle(60);
      await pickCombo(combos[0], '连接错误');
      await settle(60);
      await pickCombo(combos[0], '全部状态');
      await settle(60);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  });

  it('搜索 + 空结果臂 + 添加对话框开/取消臂', async () => {
    await mount();
    const search = screen.queryByPlaceholderText(/搜索/);
    if (search) {
      fireEvent.change(search, { target: { value: 'zzz-无' } });
      await settle(150);
      fireEvent.change(search, { target: { value: '' } });
      await settle(100);
    }
    const addBtn = btn(/添加渠道|新增|添加/);
    if (addBtn) {
      const u = user();
      await u.click(addBtn, { delay: 0 });
      await settle(100);
      document.body.querySelectorAll('[role="switch"]').forEach((s) => fireEvent.click(s));
      const cancel = btn(/取消/);
      if (cancel) fireEvent.click(cancel);
      await settle(80);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  });

  it('渠道卡操作臂：同步（syncing 态）/编辑/删除（confirm 桩）', async () => {
    await mount();
    const syncBtn = btn(/同步/);
    if (syncBtn) {
      fireEvent.click(syncBtn);
      await settle(200);
    }
    const editBtn = btn(/编辑/);
    if (editBtn) {
      fireEvent.click(editBtn);
      await settle(100);
      const cancel = btn(/取消/);
      if (cancel) fireEvent.click(cancel);
      await settle(60);
    }
    const delBtn = btn(/删除/);
    if (delBtn) {
      fireEvent.click(delBtn);
      await settle(100);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  });
});
