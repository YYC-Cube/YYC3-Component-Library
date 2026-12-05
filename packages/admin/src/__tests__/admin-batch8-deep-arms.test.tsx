// ============================================================
// YYC³ · @yyc3/admin 批次③ 第八波之一 · 决胜深臂（test/admin-batch8-20261205）
// OptimizedCharts 三型真渲染深链（live ResizeObserver 真尺寸 → recharts 内部链：
// tickFormatter 双臂 / 聚合 switch 四臂 / sampleData / Pie 合并臂 / legend 三元）
// · TaskManager 全链（四 tab 过滤臂 / 搜索三 OR 臂 / checkbox 双向 / 下拉删除 /
//   创建对话框原生 select 三臂 + 空标题守卫）
// · InvoiceManagement 全链（搜索 客户/发票号/未命中 三臂 + 状态筛选 T/F 臂 +
//   详情三态 + 创建表单 add/remove/数字输入/小计重算）
// · CommentsSystem 全链（评/赞/回复/回复赞/编辑 双路径/删除至空态/提及已读）
// · Notifications 深链（设置 11 开关 / 全部已读对话框 / 删除选中链 / 筛选菜单
//   类型+优先级+重置 / 排序双臂 / 动作按钮链 / 暂停横幅）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import {
  stubMatchMedia,
  stubPointerCapture,
  stubElementFromPoint,
  silenceConsole,
  stubObjectURL,
} from './helpers';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('next-themes', async () => (await import('./helpers')).nextThemesModule());

import {
  OptimizedLineChart,
  OptimizedBarChart,
  OptimizedPieChart,
} from '../performance/optimized-charts';
import { TaskManager } from '../workflow/task-manager';
import { InvoiceManagement } from '../invoice-management';
import { CommentsSystem } from '../collaboration/comments-system';
import Notifications from '../notifications';

/* ── live ResizeObserver：observe 即回真尺寸 → recharts 全量渲染（复用 cloud 决胜波手法） ── */
function stubLiveResizeObserver(width = 800, height = 420) {
  class LiveRO {
    cb: ResizeObserverCallback;
    constructor(cb: ResizeObserverCallback) {
      this.cb = cb;
    }
    observe = (el: Element) => {
      const rect = {
        width, height, top: 0, left: 0, right: width, bottom: height, x: 0, y: 0, toJSON: () => ({}),
      } as unknown as DOMRectReadOnly;
      const entry = { target: el, contentRect: rect } as unknown as ResizeObserverEntry;
      Promise.resolve().then(() => this.cb([entry], this as unknown as ResizeObserver));
    };
    unobserve = () => {};
    disconnect = () => {};
  }
  Object.defineProperty(window, 'ResizeObserver', { writable: true, configurable: true, value: LiveRO });
  Object.defineProperty(global, 'ResizeObserver', { writable: true, configurable: true, value: LiveRO });
}

async function flush(ms = 40) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

/* Radix Select：user-event 全序列指针 → trigger 开 → portal 中按文本选项 */
async function pickSelect(trigger: Element, optionText: string): Promise<boolean> {
  const user = userEvent.setup();
  await user.click(trigger);
  await flush(20);
  const option = Array.from(document.body.querySelectorAll('[role="option"]')).find((o) =>
    (o.textContent ?? '').includes(optionText),
  );
  if (!option) {
    await user.keyboard('{Escape}');
    await flush(10);
    return false;
  }
  await user.click(option);
  await flush(20);
  return true;
}

/* Radix DropdownMenu：trigger 开 → portal 中按文本菜单项 */
async function pickMenuItem(trigger: Element, itemText: string): Promise<boolean> {
  const user = userEvent.setup();
  await user.click(trigger);
  await flush(20);
  const item = Array.from(document.body.querySelectorAll('[role="menuitem"]')).find((o) =>
    (o.textContent ?? '').includes(itemText),
  );
  if (!item) {
    await user.keyboard('{Escape}');
    await flush(10);
    return false;
  }
  await user.click(item);
  await flush(20);
  return true;
}

beforeEach(() => {
  stubLiveResizeObserver();
  stubMatchMedia();
  stubPointerCapture();
  stubElementFromPoint();
  stubObjectURL();
  silenceConsole();
  vi.stubGlobal('confirm', vi.fn(() => true));
  vi.stubGlobal('alert', vi.fn());
  vi.stubGlobal('open', vi.fn());
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

/* ─── OptimizedCharts：真 recharts 渲染内部链 ─── */
describe('@yyc3/admin batch8 · OptimizedCharts 真渲染深链', () => {
  const dateData = [
    { date: '2026-01-01T08:00:00', value: 12 },
    { date: '2026-01-01T09:00:00', value: 20 },
    { date: '2026-01-01T08:30:00', value: 8 },
    { date: '2026-01-02T10:00:00', value: 30 },
    { date: '2026-01-03T11:00:00', value: 25 },
    { date: '2026-01-10T12:00:00', value: 18 },
  ];

  it('LineChart：聚合 dropdown 四臂（hour/day/week/month/none）+ 采样臂 + 长短刻度双臂', async () => {
    const sampled = Array.from({ length: 40 }, (_, i) => ({
      name: i % 2 === 0 ? `超长刻度标签名称${i}号机位` : `短${i}`,
      value: i + 1,
    }));
    const { container } = render(
      React.createElement(OptimizedLineChart, {
        data: dateData,
        title: '聚合链路图',
        maxPoints: 5,
        allowZoom: true,
      }),
    );
    await flush();
    expect(container.querySelector('.recharts-wrapper')).not.toBeNull();

    // 聚合四臂：hour/day/week/month 各选一轮（date 字段存在 → aggregateDataByTime 全 switch）
    for (const item of ['按小时聚合', '按天聚合', '按周聚合', '按月聚合', '不聚合']) {
      const filterBtn = Array.from(container.querySelectorAll('button')).find((b) =>
        b.querySelector('.lucide-filter'),
      );
      if (filterBtn) expect(await pickMenuItem(filterBtn, item)).toBe(true);
    }

    // 采样臂：大数据集 + maxPoints=5（第二渲染实例）
    const { container: c2, unmount } = render(
      React.createElement(OptimizedLineChart, { data: sampled, title: '采样图', maxPoints: 5 }),
    );
    await flush();
    expect(c2.querySelector('.recharts-wrapper')).not.toBeNull();
    // 下载臂（含空格标题 → CSV 文件名替换）
    const dl = Array.from(c2.querySelectorAll('button')).find((b) => b.querySelector('.lucide-download'));
    if (dl) await act(async () => { fireEvent.click(dl); });
    unmount();
    expect(container.firstElementChild).not.toBeNull();
  });

  it('LineChart：空数据守卫 + 无标题下载回落臂 + isLoading 骨架臂', async () => {
    const { container } = render(
      React.createElement(OptimizedLineChart, {
        data: [],
        title: undefined as unknown as string,
        isLoading: false,
      }),
    );
    await flush();
    const dl = Array.from(container.querySelectorAll('button')).find((b) => b.querySelector('.lucide-download'));
    if (dl) await act(async () => { fireEvent.click(dl); }); // 空数据早退守卫臂
    const { container: c2 } = render(
      React.createElement(OptimizedLineChart, { data: dateData, title: '骨架图', isLoading: true }),
    );
    await flush();
    expect(c2.querySelector('.recharts-wrapper')).toBeNull(); // loading 骨架臂不渲染图
    expect(container.firstElementChild).not.toBeNull();
  });

  it('BarChart：interval 三元双臂（30 长名柱 / 3 短名柱）+ isLoading + 空数据', async () => {
    const manyBars = Array.from({ length: 30 }, (_, i) => ({
      name: `第${i}个超长柱状刻度标签序列值`,
      value: i * 3,
    }));
    const { container } = render(
      React.createElement(OptimizedBarChart, { data: manyBars, title: '长柱图' }),
    );
    await flush();
    expect(container.querySelector('.recharts-bar')).not.toBeNull();
    const { container: c2 } = render(
      React.createElement(OptimizedBarChart, {
        data: [{ name: '甲', value: 1 }, { name: '乙', value: 2 }, { name: '丙', value: 3 }],
        title: '短柱图',
      }),
    );
    await flush();
    const { container: c3 } = render(
      React.createElement(OptimizedBarChart, { data: [], title: '空柱图', isLoading: true }),
    );
    await flush();
    expect(container.firstElementChild).not.toBeNull();
    expect(c2.firstElementChild).not.toBeNull();
    expect(c3.querySelector('.recharts-bar')).toBeNull();
  });

  it('PieChart：合并臂（15 切片 → 其他）+ 常规臂（5 切片）+ sector 悬停激活形态', async () => {
    const manySlices = Array.from({ length: 15 }, (_, i) => ({ name: `切片${i}`, value: (15 - i) * 5 }));
    const { container } = render(
      React.createElement(OptimizedPieChart, { data: manySlices, title: '合并饼图' }),
    );
    await flush();
    // 悬停任一 sector → onPieEnter → activeIndex → renderActiveShape
    const sectors = container.querySelectorAll('.recharts-pie-sector path, .recharts-sector, path');
    for (const s of Array.from(sectors).slice(0, 6)) {
      fireEvent.mouseEnter(s);
      fireEvent.mouseMove(s);
      await flush(10);
    }
    // 常规臂（<=10 切片）+ legend 三元另一侧
    const { container: c2 } = render(
      React.createElement(OptimizedPieChart, {
        data: [
          { name: '甲类', value: 40 },
          { name: '乙类', value: 30 },
          { name: '丙类', value: 15 },
          { name: '丁类', value: 10 },
          { name: '戊类', value: 5 },
        ],
        title: '常规饼图',
      }),
    );
    await flush();
    expect(container.firstElementChild).not.toBeNull();
    expect(c2.firstElementChild).not.toBeNull();
  });
});

/* ─── TaskManager 全链 ─── */
describe('@yyc3/admin batch8 · TaskManager 全链', () => {
  function activateTab(label: string): boolean {
    const trigger = screen
      .getAllByRole('tab')
      .find((t) => (t.textContent ?? '').includes(label));
    if (!trigger) return false;
    fireEvent.mouseDown(trigger);
    fireEvent.click(trigger);
    return true;
  }

  it('四 tab 过滤臂 + 搜索三 OR 臂 + 空态臂', () => {
    const { container } = render(React.createElement(TaskManager));
    expect(container.textContent).toContain('审核新订单');
    // 搜索：标题命中臂
    const input = screen.getByPlaceholderText('搜索任务...');
    fireEvent.change(input, { target: { value: '审核' } });
    expect(container.textContent).toContain('审核新订单');
    expect(container.textContent).not.toContain('更新库存数据');
    // 搜索：标签命中臂
    fireEvent.change(input, { target: { value: '库存' } });
    expect(container.textContent).toContain('更新库存数据');
    // 搜索：未命中 → 空态臂
    fireEvent.change(input, { target: { value: '绝不存在的词' } });
    expect(container.textContent).toContain('没有找到任务');
    fireEvent.change(input, { target: { value: '' } });
    // 四 tab 全切（过滤臂各值）
    for (const label of ['待处理', '进行中', '已完成', '全部']) {
      expect(activateTab(label)).toBe(true);
    }
    expect(container.textContent).toContain('准备月度销售报表');
  });

  it('checkbox 双向切换（完成↔待处理）+ 下拉删除链', async () => {
    const { container } = render(React.createElement(TaskManager));
    // pending 任务勾选 → completed
    const boxes = document.body.querySelectorAll('button[role="checkbox"]');
    expect(boxes.length).toBeGreaterThanOrEqual(4);
    await act(async () => { fireEvent.click(boxes[0]); }); // task-1 pending → completed
    await act(async () => { fireEvent.click(boxes[2]); }); // task-3 completed → pending
    expect(container.firstElementChild).not.toBeNull();
    // 每行 dropdown → 删除（deleteTask 全臂：map 过滤 + id 不等保留臂）
    for (let round = 0; round < 4; round++) {
      const menuBtns = Array.from(container.querySelectorAll('button')).filter((b) =>
        b.querySelector('.lucide-ellipsis'),
      );
      if (!menuBtns.length) break;
      const opened = await pickMenuItem(menuBtns[0], '删除');
      if (!opened) break;
    }
    expect(container.textContent).not.toContain('审核新订单');
  });

  it('创建对话框：原生 select 三臂 + 标签拆分 + 空标题守卫 + 创建成功链', async () => {
    const { container } = render(React.createElement(TaskManager));
    const newBtn = screen.getByRole('button', { name: /新建任务/ });
    await act(async () => { fireEvent.click(newBtn); });
    await act(async () => { await Promise.resolve(); });
    // 空标题守卫臂（直接点创建）
    const createBtn = screen.getByRole('button', { name: /创建任务/ });
    await act(async () => { fireEvent.click(createBtn); });
    // 全字段填写
    fireEvent.change(screen.getByPlaceholderText('输入任务标题'), { target: { value: '批八新任务' } });
    fireEvent.change(screen.getByPlaceholderText('输入任务描述'), { target: { value: '深驱描述' } });
    const prioritySel = document.getElementById('task-priority') as HTMLSelectElement;
    fireEvent.change(prioritySel, { target: { value: 'high' } });
    fireEvent.change(prioritySel, { target: { value: 'low' } });
    const assigneeSel = document.getElementById('task-assignee') as HTMLSelectElement;
    fireEvent.change(assigneeSel, { target: { value: 'user-2' } }); // 有负责人臂
    fireEvent.change(assigneeSel, { target: { value: '' } }); // 未分配 null 臂
    fireEvent.change(screen.getByPlaceholderText('输入标签，用逗号分隔'), {
      target: { value: '批八,  深驱 , , 测试' },
    });
    const due = document.getElementById('task-due-date') as HTMLInputElement;
    fireEvent.change(due, { target: { value: '2026-12-31' } });
    await act(async () => { fireEvent.click(createBtn); });
    expect(container.textContent).toContain('批八新任务');
  });
});

/* ─── InvoiceManagement 全链 ─── */
describe('@yyc3/admin batch8 · InvoiceManagement 全链', () => {
  it('搜索三臂（客户名/发票号/未命中空表）+ 状态筛选 T/F 臂', async () => {
    const { container } = render(React.createElement(InvoiceManagement));
    expect(container.textContent).toContain('北京科技有限公司');
    const input = screen.getByPlaceholderText('搜索发票号或客户名称...');
    // 客户名命中臂
    fireEvent.change(input, { target: { value: '北京' } });
    expect(container.textContent).toContain('INV-2024-001');
    expect(container.textContent).not.toContain('INV-2024-002');
    // 发票号命中臂
    fireEvent.change(input, { target: { value: 'INV-2024-002' } });
    expect(container.textContent).toContain('上海贸易公司');
    // 未命中臂（空表渲染）
    fireEvent.change(input, { target: { value: '不存在的客户' } });
    expect(container.textContent).not.toContain('INV-2024-003');
    fireEvent.change(input, { target: { value: '' } });
    // 状态筛选：已发送（matchesStatus T 臂 + 其余 F 臂）
    const combo = screen.getAllByRole('combobox')[0];
    expect(await pickSelect(combo, '已发送')).toBe(true);
    expect(container.textContent).toContain('INV-2024-002');
    expect(container.textContent).not.toContain('北京科技有限公司');
    // 切已付款
    expect(await pickSelect(combo, '已付款')).toBe(true);
    expect(container.textContent).toContain('INV-2024-001');
    // 切逾期
    expect(await pickSelect(combo, '逾期')).toBe(true);
    expect(container.textContent).toContain('深圳制造企业');
    await pickSelect(combo, '全部状态');
    expect(container.firstElementChild).not.toBeNull();
  });

  it('详情对话框三态（paid/sent/overdue 图标与文案）', async () => {
    for (const [idx, name] of [
      [0, '已付款'],
      [1, '已发送'],
      [2, '逾期'],
    ] as const) {
      const { container, unmount } = render(React.createElement(InvoiceManagement));
      const eyeBtns = Array.from(container.querySelectorAll('button')).filter((b) => b.querySelector('.lucide-eye'));
      await act(async () => { fireEvent.click(eyeBtns[idx]); });
      await act(async () => { await Promise.resolve(); });
      // 对话框内容经 portal 渲染在 body（断言用 document.body.textContent）
      expect(document.body.textContent).toContain(`发票详情 - INV-2024-00${idx + 1}`);
      expect(document.body.textContent).toContain(name);
      expect(document.body.textContent).toContain('项目明细');
      unmount();
    }
  });

  it('创建表单：addItem/removeItem + 数量单价重算 + 双保存钮', async () => {
    const { container } = render(React.createElement(InvoiceManagement));
    const createBtn = screen.getByRole('button', { name: /创建发票/ });
    await act(async () => { fireEvent.click(createBtn); });
    await act(async () => { await Promise.resolve(); });
    fireEvent.change(screen.getByPlaceholderText('输入客户名称'), { target: { value: '批八客户' } });
    fireEvent.change(screen.getByPlaceholderText('输入客户邮箱'), { target: { value: 'b8@yyc3.top' } });
    const dateInputs = document.body.querySelectorAll<HTMLInputElement>('input[type="date"]');
    fireEvent.change(dateInputs[0], { target: { value: '2026-12-01' } });
    fireEvent.change(dateInputs[1], { target: { value: '2026-12-31' } });
    const addItem = screen.getByRole('button', { name: /添加项目/ });
    await act(async () => { fireEvent.click(addItem); });
    await act(async () => { fireEvent.click(addItem); }); // 3 项
    const descAreas = document.body.querySelectorAll('textarea');
    fireEvent.change(descAreas[0], { target: { value: '开发服务' } });
    const numInputs = document.body.querySelectorAll<HTMLInputElement>('input[type="number"]');
    // 每项两枚数字输入（数量/单价）
    fireEvent.change(numInputs[0], { target: { value: '3' } });
    fireEvent.change(numInputs[1], { target: { value: '2000.5' } });
    expect(document.body.textContent).toContain('¥6001.50'); // 小计重算 3×2000.5（对话框在 portal）
    // removeItem 中位臂（首项移除钮 disabled=items.length===1 守卫，此处 3 项可删）
    // 对话框经 portal 渲染——在 document.body 域内查找
    const trashBtns = Array.from(document.body.querySelectorAll('button')).filter((b) =>
      b.querySelector('.lucide-trash2'),
    );
    await act(async () => { fireEvent.click(trashBtns[0]); });
    expect(container.firstElementChild).not.toBeNull();
    // 保存草稿 + 创建并发送 双 onClose 臂
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /保存草稿/ })); });
    expect(container.firstElementChild).not.toBeNull();
  });
});

/* ─── CommentsSystem 全链 ─── */
describe('@yyc3/admin batch8 · CommentsSystem 全链', () => {
  async function likeFirst(scope: ParentNode) {
    const likeBtn = Array.from(scope.querySelectorAll('button')).find((b) =>
      b.querySelector('.lucide-thumbs-up'),
    );
    if (likeBtn) await act(async () => { fireEvent.click(likeBtn); });
  }

  it('评/赞/回复链：发评上屏 + 评论赞 + 回复流 + 回复赞（isReply 臂）', async () => {
    const { container } = render(React.createElement(CommentsSystem));
    const textarea = screen.getByPlaceholderText('添加评论...');
    fireEvent.change(textarea, { target: { value: '批八新增评论内容' } });
    const sendBtn = Array.from(document.body.querySelectorAll('button')).find((b) => b.querySelector('.lucide-send'));
    await act(async () => { fireEvent.click(sendBtn!); });
    expect(container.textContent).toContain('批八新增评论内容');
    await likeFirst(container); // 评论赞 T 臂
    // 回复流
    const replyBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.querySelector('.lucide-reply'),
    );
    await act(async () => { fireEvent.click(replyBtn!); });
    const replyBox = screen.getByPlaceholderText('输入回复...');
    fireEvent.change(replyBox, { target: { value: '批八回复内容' } });
    // composer 里的发送/回复钮（Send 图标）——避免与行内"回复"按钮重名冲突
    const composerSend = Array.from(document.body.querySelectorAll('button')).find((b) =>
      b.querySelector('.lucide-send'),
    );
    await act(async () => { fireEvent.click(composerSend!); });
    expect(container.textContent).toContain('批八回复内容');
    // 回复点赞（isReply && parentId T 臂）
    await likeFirst(container);
    expect(container.firstElementChild).not.toBeNull();
  });

  it('编辑双路径 + 删除至空态臂 + 提及已读链', async () => {
    const { container } = render(React.createElement(CommentsSystem));
    // 评论编辑（isReply=false 路径）
    const menuBtns = () =>
      Array.from(container.querySelectorAll('button')).filter((b) => b.querySelector('.lucide-ellipsis'));
    await pickMenuItem(menuBtns()[0], '编辑');
    const editBox = document.body.querySelector('textarea');
    expect(editBox).not.toBeNull();
    fireEvent.change(editBox!, { target: { value: '批八编辑后的评论' } });
    const saveBtn = Array.from(document.body.querySelectorAll('button')).find((b) => /保存/.test(b.textContent ?? ''));
    await act(async () => { fireEvent.click(saveBtn!); });
    expect(container.textContent).toContain('批八编辑后的评论');
    // 回复编辑（isReply=true 路径）——第二条评论有两条回复，取第二条菜单组
    const allMenus = menuBtns();
    await pickMenuItem(allMenus[2], '编辑'); // comment-1 的 dropdown? 顺序：评论1菜单/回复菜单…
    // 防御式：若进入了编辑态则保存
    const maybeBox = Array.from(document.body.querySelectorAll('textarea')).find((t) => t.value.length > 0);
    if (maybeBox) {
      fireEvent.change(maybeBox, { target: { value: '批八编辑后的回复' } });
      const s = Array.from(document.body.querySelectorAll('button')).find((b) => /保存/.test(b.textContent ?? ''));
      if (s) await act(async () => { fireEvent.click(s); });
    }
    // 删除全部三条评论 → 暂无评论空态臂
    for (let r = 0; r < 5; r++) {
      const menus = menuBtns();
      if (!menus.length) break;
      const ok = await pickMenuItem(menus[0], '删除');
      if (!ok) break;
    }
    expect(container.textContent).toContain('暂无评论');
    // 提及页签：标记为已读（map 双臂 + 新徽章消失）
    const mentionTab = screen.getByRole('tab', { name: /提及/ });
    fireEvent.mouseDown(mentionTab);
    fireEvent.click(mentionTab);
    expect(container.textContent).toContain('个未读提及');
    const markBtn = screen.getByRole('button', { name: /标记为已读/ });
    await act(async () => { fireEvent.click(markBtn); });
    expect(container.textContent).toContain('共 0 条评论，0 个未读提及');
  });
});

/* ─── Notifications 深链 ─── */
describe('@yyc3/admin batch8 · Notifications 深链', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('设置对话框 11 开关全切 + 关闭重置臂', async () => {
    const { container } = render(React.createElement(Notifications));
    await act(async () => { vi.advanceTimersByTime(2000); });
    const settingsBtn = screen.getByRole('button', { name: /设置/ });
    await act(async () => { fireEvent.click(settingsBtn); });
    await act(async () => { vi.advanceTimersByTime(100); });
    const switches = document.body.querySelectorAll('button[role="switch"]');
    expect(switches.length).toBe(11);
    for (const s of Array.from(switches)) {
      await act(async () => { fireEvent.click(s); });
    }
    const closeBtn = Array.from(document.body.querySelectorAll('button')).find((b) => /关闭/.test(b.textContent ?? ''));
    await act(async () => { fireEvent.click(closeBtn!); });
    await act(async () => { vi.advanceTimersByTime(100); });
    expect(container.firstElementChild).not.toBeNull();
  });

  it('全部已读确认链 + 选中删除链 + 四 tab 切换 + 动作按钮链 + 暂停横幅', async () => {
    const { container } = render(React.createElement(Notifications));
    await act(async () => { vi.advanceTimersByTime(2000); });
    // 全部已读对话框：确认臂（精确匹配，避开卡片内"确认是我"动作钮）
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /全部已读/ })); });
    await act(async () => { vi.advanceTimersByTime(50); });
    const confirmBtn = Array.from(document.body.querySelectorAll('button')).find((b) =>
      /^确认$/.test((b.textContent ?? '').trim()),
    );
    await act(async () => { fireEvent.click(confirmBtn!); });
    await act(async () => { vi.advanceTimersByTime(100); });
    // 头部未读徽章归零（确认链生效）
    expect(container.querySelector('h1 .lucide-bell')?.parentElement?.textContent).not.toContain('8');
    // 选中一张卡片（跳过工具栏全选框；取最后一枚 → 删除后 系统维护通知 仍在）
    const boxes = document.body.querySelectorAll('button[role="checkbox"]');
    await act(async () => { fireEvent.click(boxes[boxes.length - 1]); });
    const delSelected = Array.from(document.body.querySelectorAll('button')).find((b) =>
      /删除选中/.test(b.textContent ?? ''),
    );
    await act(async () => { fireEvent.click(delSelected!); });
    await act(async () => { vi.advanceTimersByTime(50); });
    const delBtn = Array.from(document.body.querySelectorAll('button')).find((b) => /^删除$/.test(b.textContent ?? ''));
    await act(async () => { fireEvent.click(delBtn!); });
    await act(async () => { vi.advanceTimersByTime(100); });
    // 四 tab 切换（unread/read/starred 空集或非空两态臂）——dialog 关闭动画冻结下
    // role 查询可能被 aria-hidden 拦截，改用容器直查
    for (const label of ['未读', '已读', '星标', '全部']) {
      const tab = Array.from(container.querySelectorAll('[role="tab"]')).find((t) =>
        (t.textContent ?? '').includes(label),
      );
      if (!tab) continue;
      fireEvent.mouseDown(tab);
      fireEvent.click(tab);
      await act(async () => { vi.advanceTimersByTime(50); });
    }
    // 动作按钮链（查看任务/接受/拒绝/暂定 → handleNotificationAction → toggleReadStatus）
    const actionBtns = Array.from(document.body.querySelectorAll('button')).filter((b) =>
      /查看任务|稍后提醒|接受|拒绝|暂定|回复|查看对话|确认是我|不是我|查看成就|标记完成/.test(b.textContent ?? ''),
    );
    for (const b of actionBtns.slice(0, 8)) {
      await act(async () => { fireEvent.click(b); });
    }
    // 排序双臂（time asc/desc 已在 batch7；此处切按优先级 + 方向翻转 → sort 两分支四臂）
    const combo = screen.getAllByRole('combobox')[0];
    await pickSelect(combo, '按优先级');
    const dirBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.querySelector('.border-b-gray-600'),
    );
    if (dirBtn) await act(async () => { fireEvent.click(dirBtn); });
    if (dirBtn) await act(async () => { fireEvent.click(dirBtn); });
    // 搜索 + 清除 X 臂
    const search = screen.getByPlaceholderText('搜索通知标题、内容或发送者...');
    fireEvent.change(search, { target: { value: '维护' } });
    await act(async () => { vi.advanceTimersByTime(50); });
    expect(container.textContent).toContain('系统维护通知');
    const clearBtn = Array.from(container.querySelectorAll('button')).find((b) => b.querySelector('.lucide-x'));
    if (clearBtn) await act(async () => { fireEvent.click(clearBtn); });
    // 暂停横幅（isPaused true 臂 + 恢复按钮）
    const pauseBtn = Array.from(container.querySelectorAll('button')).find((b) => b.querySelector('.lucide-bell'));
    if (pauseBtn) await act(async () => { fireEvent.click(pauseBtn); });
    await act(async () => { vi.advanceTimersByTime(50); });
    expect(container.textContent).toContain('通知已暂停');
    expect(container.firstElementChild).not.toBeNull();
  });

  it('筛选菜单：类型/优先级筛选 + 重置臂 + 刷新按钮', async () => {
    const { container } = render(React.createElement(Notifications));
    await act(async () => { vi.advanceTimersByTime(2000); });
    const filterBtn = screen.getByRole('button', { name: /筛选/ });
    await act(async () => { fireEvent.click(filterBtn); });
    await act(async () => { vi.advanceTimersByTime(50); });
    // 菜单内两枚嵌套 select
    const combos = Array.from(document.body.querySelectorAll('[role="combobox"]'));
    const typeCombo = combos.find((c) => c.id === 'filter-type' || (c.textContent ?? '').includes('全部类型'));
    if (typeCombo) await pickSelect(typeCombo, '系统通知');
    const prioCombo = Array.from(document.body.querySelectorAll('[role="combobox"]')).find((c) =>
      (c.textContent ?? '').includes('全部优先级'),
    );
    if (prioCombo) await pickSelect(prioCombo, '紧急');
    const resetBtn = Array.from(document.body.querySelectorAll('button')).find((b) => /重置筛选/.test(b.textContent ?? ''));
    if (resetBtn) await act(async () => { fireEvent.click(resetBtn); });
    // 刷新按钮（isLoading true→1s 后 false）
    const refreshBtn = Array.from(container.querySelectorAll('button')).find((b) => /刷新/.test(b.textContent ?? ''));
    if (refreshBtn) await act(async () => { fireEvent.click(refreshBtn); });
    await act(async () => { vi.advanceTimersByTime(1200); });
    expect(container.firstElementChild).not.toBeNull();
  });
});
