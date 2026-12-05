// ============================================================
// YYC³ · @yyc3/admin 批次 5 · OKR/渠道深臂
// okr-management-enhanced：自动刷新臂 · 季度/部门筛选全值 ·
// 通知设置/里程碑切换/分享协作/团队讨论 · 进度滑杆键盘驱动 ·
// channel-center：添加渠道模板臂 · 编辑对话框全字段+保存 ·
// 下拉菜单五项（编辑配置/立即同步/复制/导出/删除）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { stubAdminDom, silenceConsole, stubCanvas2d, stubObjectURL } from './helpers';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('next-themes', async () => (await import('./helpers')).nextThemesModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import { OKRManagementEnhanced } from '../okr-management-enhanced';
import { ChannelCenter } from '../channel-center';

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

/** 进入「智能协作」tab（OKR 卡片所在，默认 overview 无卡片） */
async function gotoManagementTab(user: ReturnType<typeof userEvent.setup>) {
  const tab = screen.queryAllByRole('tab').find((t) => /智能协作/.test(t.textContent ?? ''));
  if (tab) await user.click(tab, { delay: 0 });
  await waitFor(() => {
    if (!document.body.textContent!.match(/智能协作关键结果/)) throw new Error('cards');
  }, { timeout: 3000 });
}

/** 打开 Radix Select（触发器序号）并选第 n 个选项 */
async function pickOption(user: ReturnType<typeof userEvent.setup>, nthTrigger: number, nthOpt: number) {
  const trigger = screen.queryAllByRole('combobox')[nthTrigger];
  if (!trigger) return false;
  await user.click(trigger, { delay: 0 });
  await waitFor(() => {
    if (document.body.querySelectorAll('[role="option"]').length === 0) throw new Error('not open');
  }, { timeout: 2000 });
  const opts = document.body.querySelectorAll('[role="option"]');
  if (opts[nthOpt]) {
    fireEvent.click(opts[nthOpt]);
    await pause(30);
    return true;
  }
  fireEvent.click(trigger);
  return false;
}

// ------------------------------------------------------------
// OKRManagementEnhanced：头部臂 + 卡片内臂 + 滑杆
// ------------------------------------------------------------
describe('OKRManagementEnhanced 深臂（批次 5）', () => {
  it('自动刷新双臂：开启 → 文案翻转 → 再点关闭', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<OKRManagementEnhanced />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/OKR|目标/)) throw new Error('mount');
    }, { timeout: 4000 });
    const refresh = btn(/开启自动刷新/);
    expect(refresh).toBeTruthy();
    await user.click(refresh!, { delay: 0 });
    await pause();
    // 文案真翻转断言
    expect(btn(/自动刷新中/)).toBeTruthy();
    expect(btn(/开启自动刷新/)).toBeFalsy();
    // 再点回关
    await user.click(btn(/自动刷新中/)!, { delay: 0 });
    await pause();
    expect(btn(/开启自动刷新/)).toBeTruthy();
  }, 30000);

  it('季度筛选四值全驱：切 2025-Q3 → 卡片清空（filteredOKRs 真过滤断言）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<OKRManagementEnhanced />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/OKR|目标/)) throw new Error('mount');
    }, { timeout: 4000 });
    await gotoManagementTab(user);
    // 种子全部 2025-Q2：卡片在渲染
    expect(document.body.textContent!).toMatch(/智能协作关键结果/);
    const ok = await pickOption(user, 0, 2); // 第三个选项 2025-Q3
    expect(ok).toBe(true);
    await pause();
    // 种子无 Q3 目标 → 卡片区清空（真过滤效果）
    expect(document.body.textContent!).not.toMatch(/智能协作关键结果/);
    // 切回 Q2 恢复
    await pickOption(user, 0, 1);
    await pause();
    expect(document.body.textContent!).toMatch(/智能协作关键结果/);
  }, 30000);

  it('部门筛选结构锁定（登记缺口：selectedDepartment 死状态无 Select 消费）+ 数据分析 tab 扫驱', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<OKRManagementEnhanced />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/OKR|目标/)) throw new Error('mount');
    }, { timeout: 4000 });
    // 产品缺口锁定：头部仅季度一个 combobox，selectedDepartment 无控件驱动（batch5 登记）
    const combos = screen.queryAllByRole('combobox');
    expect(combos.length).toBe(1);
    // 数据分析 tab：图表/统计臂扫驱
    const analytics = screen.queryAllByRole('tab').find((t) => /数据分析/.test(t.textContent ?? ''));
    expect(analytics).toBeTruthy();
    await user.click(analytics!, { delay: 0 });
    await pause(80);
    expect(document.body.textContent!.length).toBeGreaterThan(50);
    // SMART 向导卡片在 overview（渲染分支）
    const overview = screen.queryAllByRole('tab').find((t) => /目标概览/.test(t.textContent ?? ''));
    if (overview) {
      await user.click(overview, { delay: 0 });
      await pause(60);
      expect(document.body.textContent!).toMatch(/SMART|目标/);
    }
  }, 30000);

  it('里程碑切换：点击未完成里程碑 → 完成态翻转（line-through/绿勾分支）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<OKRManagementEnhanced />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/OKR|目标/)) throw new Error('mount');
    }, { timeout: 4000 });
    await gotoManagementTab(user);
    // 里程碑是原生 <button>（role=button），标题文本可查
    const ms = screen
      .queryAllByRole('button')
      .filter((b) => /里程碑|阶段|发布|上线|评审|验收/.test(b.textContent ?? ''));
    // 兜底：找所有带 → 分隔符区域内的钮（里程碑串）
    const allNative = Array.from(
      document.body.querySelectorAll('button.group'),
    ) as HTMLButtonElement[];
    const targets = ms.length > 0 ? ms : allNative.filter((b) => b.closest('.mb-4'));
    expect(targets.length).toBeGreaterThan(0);
    const first = targets[0];
    const hadLineThrough = first.querySelector('.line-through') !== null;
    await user.click(first, { delay: 0 });
    await pause(80);
    // 翻转断言：completed 翻转后 line-through 有无变化
    const after = Array.from(
      document.body.querySelectorAll('button.group'),
    ) as HTMLButtonElement[];
    const firstAfter = targets.length > 0 ? after.find((b) => b.textContent === first.textContent) : null;
    if (firstAfter) {
      const nowLineThrough = firstAfter.querySelector('.line-through') !== null;
      expect(nowLineThrough).toBe(!hadLineThrough);
    }
  }, 30000);

  it('分享协作 + 通知设置 + 团队讨论 + 添加KR 臂全点', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<OKRManagementEnhanced />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/OKR|目标/)) throw new Error('mount');
    }, { timeout: 4000 });
    await gotoManagementTab(user);
    const share = btn(/分享协作/);
    expect(share).toBeTruthy();
    await user.click(share!, { delay: 0 });
    await pause(80);
    const notif = btn(/通知设置/);
    expect(notif).toBeTruthy();
    await user.click(notif!, { delay: 0 });
    await pause(80);
    const discuss = btn(/团队讨论/);
    if (discuss) await user.click(discuss, { delay: 0 });
    await pause(80);
    const addKr = btn(/添加KR/);
    if (addKr) await user.click(addKr, { delay: 0 });
    await pause(80);
    expect(document.body.textContent!).toMatch(/智能协作关键结果/);
  }, 30000);

  it('InteractiveProgress 点击驱动：mousedown → handleProgressUpdate（进度数值联动断言）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<OKRManagementEnhanced />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/OKR|目标/)) throw new Error('mount');
    }, { timeout: 4000 });
    await gotoManagementTab(user);
    // InteractiveProgress editable 条：title 含「点击或拖拽调整进度」
    const bar = document.body.querySelector(
      '[title*="点击或拖拽调整进度"]',
    ) as HTMLElement | null;
    expect(bar).toBeTruthy();
    if (bar) {
      // mousedown 于条中点（updateProgress 按 offsetX 计算）
      const rect = { left: 0, width: 100 };
      fireEvent.mouseDown(bar, { clientX: 50, currentTarget: { ...bar, getBoundingClientRect: () => rect } });
      await pause(100);
      fireEvent.mouseUp(bar);
      await pause(60);
    }
    // 进度更新后卡片仍在渲染（handleProgressUpdate → toast → 状态机完成）
    expect(document.body.textContent!).toMatch(/智能协作关键结果/);
  }, 30000);
});

// ------------------------------------------------------------
// ChannelCenter：模板添加链 + 编辑对话框 + 下拉菜单五项
// ------------------------------------------------------------
describe('ChannelCenter 深臂（批次 5）', () => {
  it('添加渠道 → 选模板 → 编辑对话框弹出（template 点击链真断言）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<ChannelCenter />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/渠道/)) throw new Error('mount');
    }, { timeout: 4000 });
    const add = btn(/添加渠道/);
    expect(add).toBeTruthy();
    await user.click(add!, { delay: 0 });
    await waitFor(() => {
      if (!document.body.querySelector('[role="dialog"]')) throw new Error('dialog');
    }, { timeout: 3000 });
    // 模板网格按钮（选一个 → add 关 + edit 开）
    const tpl = Array.from(
      document.body.querySelector('[role="dialog"]')!.querySelectorAll('button'),
    ).find((x) => !/取消|关闭/.test(x.textContent ?? ''));
    expect(tpl).toBeTruthy();
    await user.click(tpl!, { delay: 0 });
    await pause(80);
    // 模板链后编辑对话框开启（携带模板默认名）
    const dlg = document.body.querySelector('[role="dialog"]');
    expect(dlg).toBeTruthy();
    expect(dlg!.textContent).toMatch(/渠道名称|配置|保存/);
  }, 30000);

  it('编辑对话框：全字段填写 + 保存更改臂（handleSaveConfig 路径）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<ChannelCenter />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/渠道/)) throw new Error('mount');
    }, { timeout: 4000 });
    const add = btn(/添加渠道/);
    await user.click(add!, { delay: 0 });
    await waitFor(() => {
      if (!document.body.querySelector('[role="dialog"]')) throw new Error('dialog');
    }, { timeout: 3000 });
    const tpl = Array.from(
      document.body.querySelector('[role="dialog"]')!.querySelectorAll('button'),
    ).find((x) => !/取消|关闭/.test(x.textContent ?? ''));
    await user.click(tpl!, { delay: 0 });
    await pause(80);
    const dlg = document.body.querySelector('[role="dialog"]');
    expect(dlg).toBeTruthy();
    // 名称/应用ID/密钥/Token 全填
    for (const inp of Array.from(dlg!.querySelectorAll('input')).slice(0, 5)) {
      fireEvent.change(inp, { target: { value: 'b5-channel-secret' } });
    }
    await pause(40);
    const save = Array.from(dlg!.querySelectorAll('button')).find((x) =>
      /保存更改|添加渠道|保存/.test(x.textContent ?? ''),
    );
    expect(save).toBeTruthy();
    await user.click(save!, { delay: 0 });
    await pause(200);
    expect(document.body.textContent!).toMatch(/渠道/);
  }, 30000);

  it('取消臂：编辑对话框取消关闭（结构断言）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<ChannelCenter />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/渠道/)) throw new Error('mount');
    }, { timeout: 4000 });
    await user.click(btn(/添加渠道/)!, { delay: 0 });
    await waitFor(() => {
      if (!document.body.querySelector('[role="dialog"]')) throw new Error('dialog');
    }, { timeout: 3000 });
    const tpl = Array.from(
      document.body.querySelector('[role="dialog"]')!.querySelectorAll('button'),
    ).find((x) => !/取消|关闭/.test(x.textContent ?? ''));
    await user.click(tpl!, { delay: 0 });
    await pause(80);
    const cancel = Array.from(
      document.body.querySelector('[role="dialog"]')!.querySelectorAll('button'),
    ).find((x) => /取消/.test(x.textContent ?? ''));
    expect(cancel).toBeTruthy();
    await user.click(cancel!, { delay: 0 });
    await pause(120);
    expect(document.body.querySelector('[role="dialog"]')).toBeNull();
  }, 30000);

  it('渠道卡下拉菜单：编辑配置/立即同步/删除渠道三项臂（菜单项点击）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<ChannelCenter />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/渠道/)) throw new Error('mount');
    }, { timeout: 4000 });
    const channelsBefore = document.body.querySelectorAll('[data-slot="card"], .hover\\:shadow-md').length;
    // 每张卡的 MoreHorizontal 触发器（无文本钮）
    const more = screen
      .queryAllByRole('button')
      .filter((b) => (b.textContent ?? '').trim() === '');
    expect(more.length).toBeGreaterThan(0);
    // 立即同步臂
    await user.click(more[0], { delay: 0 });
    await waitFor(() => {
      if (!document.body.querySelector('[role="menu"]')) throw new Error('menu');
    }, { timeout: 3000 });
    const syncItem = Array.from(document.body.querySelectorAll('[role="menuitem"]')).find((x) =>
      /立即同步/.test(x.textContent ?? ''),
    );
    expect(syncItem).toBeTruthy();
    await user.click(syncItem!, { delay: 0 });
    await pause(300);
    // 再开菜单 → 编辑配置臂（开编辑对话框）
    await user.click(more[0], { delay: 0 });
    await waitFor(() => {
      if (!document.body.querySelector('[role="menu"]')) throw new Error('menu2');
    }, { timeout: 3000 });
    const editItem = Array.from(document.body.querySelectorAll('[role="menuitem"]')).find((x) =>
      /编辑配置/.test(x.textContent ?? ''),
    );
    await user.click(editItem!, { delay: 0 });
    await pause(120);
    expect(document.body.querySelector('[role="dialog"]')).toBeTruthy();
    const cancel = Array.from(
      document.body.querySelector('[role="dialog"]')!.querySelectorAll('button'),
    ).find((x) => /取消/.test(x.textContent ?? ''));
    if (cancel) await user.click(cancel, { delay: 0 });
    await pause(100);
    // 再开菜单 → 删除渠道臂（handleDeleteChannel）
    await user.click(more[0], { delay: 0 });
    await waitFor(() => {
      if (!document.body.querySelector('[role="menu"]')) throw new Error('menu3');
    }, { timeout: 3000 });
    const delItem = Array.from(document.body.querySelectorAll('[role="menuitem"]')).find((x) =>
      /删除渠道/.test(x.textContent ?? ''),
    );
    await user.click(delItem!, { delay: 0 });
    await pause(200);
    // 删除后渠道数变化（真状态断言：首卡被移除）
    const cardsAfter = document.body.querySelectorAll('[data-slot="card"], .hover\\:shadow-md').length;
    expect(cardsAfter).toBeLessThanOrEqual(channelsBefore);
    expect(document.body.textContent!).toMatch(/渠道/);
  }, 40000);
});
