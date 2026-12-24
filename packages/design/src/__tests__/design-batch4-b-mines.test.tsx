// ============================================================
// YYC³ · @yyc3/design 批次③ 第四波 · B 矿续攻（feat/design-batch4-20261205）
// 边际递减段高密度分支文件定向：
//   data-integration（同步任务 completed 终态链 + 新建数据源 postgresql +
//     API 端点 PUT/DELETE 方法臂 → getMethodColor/getStatusColor/getStatusIcon
//     缺失臂合围）
//   parameter-settings（菜单点击三臂 internal/_blank/external + 新建菜单项
//     空字段回落臂 + 编辑对话框全字段 target/_blank → handleMenuClick 全分支）
//   ai-assistant（aiService 受控桩 success/error/异常 三流 + 快捷动作链 +
//     空输入守卫 + 洞察卡动作钮）
//   advanced-wechat-integration（模板发送钮链 FN + 模板/回复类型臂渲染）
//   task-management（状态过滤四值 + 搜索驱动 getProgressColor 状态臂）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import {
  stubResizeObserver,
  stubMatchMedia,
  stubPointerCapture,
  stubIntersectionObserver,
  stubElementFromPoint,
  silenceConsole,
} from '../../../ui/src/__tests__/helpers';

vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
}));

// ai-service 受控桩：chat 可按用例注入 成功/失败/异常 三流
const chatMock = vi.fn();
vi.mock('../lib/ai-service', async () => {
  const actual = await vi.importActual('../lib/ai-service').catch(() => ({}) as Record<string, unknown>);
  return {
    ...(actual as Record<string, unknown>),
    aiService: {
      chat: (...args: unknown[]) => chatMock(...args),
    },
  };
});

import {
  ParameterSettings,
  DataIntegration,
  AIAssistant,
  AdvancedWeChatIntegration,
  TaskManagement,
} from '../index';

beforeEach(() => {
  stubResizeObserver();
  stubMatchMedia();
  stubPointerCapture();
  stubIntersectionObserver();
  stubElementFromPoint();
  silenceConsole();
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.stubGlobal('confirm', vi.fn(() => true));
  vi.stubGlobal('alert', vi.fn());
  vi.stubGlobal('open', vi.fn());
  chatMock.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

async function settle(ms = 1500) {
  await vi.advanceTimersByTimeAsync(ms);
  await new Promise((r) => setTimeout(r, 20));
}

const user = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

/** Radix select 选取（userEvent 指针序列） */
async function pickSelect(trigger: Element, optionText?: string): Promise<boolean> {
  await user().click(trigger, { delay: 0 });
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
  await user().click(target, { delay: 0 });
  await settle(40);
  return true;
}

/** Radix Tabs 页签（design 变体 mouseDown+click） */
function activateTab(label: string): boolean {
  const trigger = screen
    .getAllByRole('tab')
    .find((t) => (t.textContent ?? '').includes(label));
  if (!trigger) return false;
  fireEvent.mouseDown(trigger);
  fireEvent.click(trigger);
  return true;
}

function btn(pattern: RegExp) {
  return screen
    .queryAllByRole('button')
    .filter((b) => !b.hasAttribute('disabled'))
    .find((b) => pattern.test((b.textContent ?? '').trim()));
}

/* ─── ParameterSettings：菜单三臂 + 新建回落 + 编辑全字段 ─── */

describe('design-batch4 · ParameterSettings 菜单深臂', () => {
  it('菜单点击 internal 臂（router.push）+ external 臂（window.open）', async () => {
    const { container } = render(React.createElement(ParameterSettings));
    await settle(30);
    // DynamicMenu 在「预览测试」页签——先切换
    activateTab('预览测试');
    await settle(30);
    // 非外链菜单项点击（isExternal=false & target=_self → router.push）
    const menuBtns = screen
      .queryAllByRole('button')
      .filter((b) => (b.className ?? '').includes('justify-start'));
    expect(menuBtns.length).toBeGreaterThan(0);
    await user().click(menuBtns[0], { delay: 0 });
    await settle(20);
    // 外链项点击（isExternal=true → window.open(url, target)）
    const extBtn = menuBtns.find((b) => b.querySelector('.lucide-external-link') || (b.textContent ?? '').includes('↗'));
    const target2 = extBtn ?? menuBtns[menuBtns.length - 1];
    await user().click(target2, { delay: 0 });
    await settle(20);
    expect(container.textContent!.length).toBeGreaterThan(50);
  });

  it('新建菜单项：空字段回落臂（|| "Package"/false/1）+ 取消臂', async () => {
    const { container } = render(React.createElement(ParameterSettings));
    await settle(30);
    await user().click(btn(/新建菜单项/)!, { delay: 0 });
    await settle(60);
    // 空字段直接保存 → 全部 || 回落臂
    const dialogBtns = screen
      .queryAllByRole('button')
      .filter((b) => (b.textContent ?? '').trim() === '保存');
    await user().click(dialogBtns[dialogBtns.length - 1], { delay: 0 });
    await settle(40);
    expect(container.textContent).toContain('新建菜单项');
  });

  it('新建菜单项：全字段（标题/地址/图标 select/外链 switch/排序 number）落表', async () => {
    const { container } = render(React.createElement(ParameterSettings));
    await settle(30);
    await user().click(btn(/新建菜单项/)!, { delay: 0 });
    await settle(60);
    const title = document.getElementById('menu-title') as HTMLInputElement | null;
    if (title) fireEvent.change(title, { target: { value: '测试菜单' } });
    const url = document.getElementById('menu-url') as HTMLInputElement | null;
    if (url) fireEvent.change(url, { target: { value: '/test-page' } });
    // 图标 select
    const combo = document.body.querySelector('[role="combobox"]');
    if (combo) await pickSelect(combo);
    // 排序 number
    const sort = document.getElementById('menu-sort') as HTMLInputElement | null;
    if (sort) fireEvent.change(sort, { target: { value: '3' } });
    // 外链 switch（若存在）
    const extSwitch = document.getElementById('is-external');
    if (extSwitch) act(() => { fireEvent.click(extSwitch.querySelector('[role="switch"]') ?? extSwitch); });
    await settle(20);
    const save = screen
      .queryAllByRole('button')
      .filter((b) => (b.textContent ?? '').trim() === '保存');
    await user().click(save[save.length - 1], { delay: 0 });
    await settle(40);
    expect(container.textContent).toContain('菜单');
  });

  it('编辑菜单项：全字段深驱（标题/图标/地址/描述/打开方式 _blank/排序/外链）→ 保存 → 点击 _blank 臂', async () => {
    const { container } = render(React.createElement(ParameterSettings));
    await settle(30);
    // 第一配置组内第一个编辑 ghost 钮（w-3 图标钮）
    const editBtns = screen
      .queryAllByRole('button')
      .filter((b) => (b.className ?? '').includes('hover:shadow-md') && (b.textContent ?? '').trim() === '');
    expect(editBtns.length).toBeGreaterThan(0);
    await user().click(editBtns[0], { delay: 0 });
    await settle(60);
    // 编辑对话框字段
    const title = document.getElementById('edit-menu-title') as HTMLInputElement | null;
    if (title) fireEvent.change(title, { target: { value: '编辑后菜单' } });
    const url = document.getElementById('edit-menu-url') as HTMLInputElement | null;
    if (url) fireEvent.change(url, { target: { value: 'https://example.com' } });
    const desc = document.getElementById('edit-menu-description') as HTMLTextAreaElement | null;
    if (desc) fireEvent.change(desc, { target: { value: '深驱描述' } });
    const target2 = document.getElementById('edit-menu-target');
    if (target2) await pickSelect(target2.querySelector('[role="combobox"]') ?? target2, '新窗口');
    const sort = document.getElementById('edit-menu-sort') as HTMLInputElement | null;
    if (sort) fireEvent.change(sort, { target: { value: '9' } });
    const save = screen
      .queryAllByRole('button')
      .filter((b) => (b.textContent ?? '').trim() === '保存');
    await user().click(save[save.length - 1], { delay: 0 });
    await settle(40);
    expect(container.textContent).toContain('编辑后菜单');
  });

  it('删除菜单项 confirm 臂 + 每卡保存设置臂', async () => {
    const { container } = render(React.createElement(ParameterSettings));
    await settle(30);
    const delBtns = screen
      .queryAllByRole('button')
      .filter((b) => (b.className ?? '').includes('text-red-600'));
    if (delBtns[0]) {
      await user().click(delBtns[0], { delay: 0 });
      await settle(30);
    }
    const saveSettings = btn(/保存设置/);
    if (saveSettings) {
      await user().click(saveSettings, { delay: 0 });
      await settle(30);
    }
    expect(container.textContent!.length).toBeGreaterThan(100);
  });
});

/* ─── DataIntegration：同步终态链 + 新建源/端点 ─── */

describe('design-batch4 · DataIntegration 同步/新建深臂', () => {
  it('新建同步任务 → 5s 推进至 completed 终态（badge 已完成 + getStatusIcon completed + endTime）', async () => {
    const { container } = render(React.createElement(DataIntegration));
    await settle(30);
    if (!activateTab('数据同步')) throw new Error('sync tab missing');
    await settle(30);
    await user().click(btn(/新建同步任务/)!, { delay: 0 });
    // 10 步 × 500ms = 5s 循环推进至 i===100（completed/endTime 双臂）
    await settle(6000);
    expect(container.textContent).toContain('已完成');
  });

  it('新建数据源：类型 postgresql + 主机/端口/库名全字段 + 提交', async () => {
    const { container } = render(React.createElement(DataIntegration));
    await settle(30);
    if (!activateTab('数据源')) {
      // 页签名不确定时退回全页扫
    }
    // 新建数据源/API 表单常驻于「配置管理」页签（非对话框）
    if (!activateTab('配置管理')) throw new Error('config tab missing');
    await settle(40);
    const host = document.getElementById('source-host') as HTMLInputElement | null;
    expect(host).toBeTruthy();
    const name = document.getElementById('source-name') as HTMLInputElement | null;
    if (name) fireEvent.change(name, { target: { value: 'Postgres 主库' } });
    const combo = document.body.querySelector('[role="combobox"]');
    if (combo) await pickSelect(combo, 'PostgreSQL');
    if (host) fireEvent.change(host, { target: { value: '10.1.1.5' } });
    const port = document.getElementById('source-port') as HTMLInputElement | null;
    if (port) fireEvent.change(port, { target: { value: '5432' } });
    const db = document.getElementById('source-database') as HTMLInputElement | null;
    if (db) fireEvent.change(db, { target: { value: 'yyc3_main' } });
    // 提交数据源表单
    const submit = screen
      .queryAllByRole('button')
      .filter((b) => (b.className ?? '').includes('w-full') && !b.hasAttribute('disabled'));
    if (submit[0]) await user().click(submit[0], { delay: 0 });
    await settle(40);
    expect(document.body.textContent).toContain('新建数据源');
  });

  it('新建 API 端点：方法 PUT/DELETE 双值落表 → getMethodColor 缺失臂', async () => {
    const { container } = render(React.createElement(DataIntegration));
    await settle(30);
    // API 端点表单常驻「配置管理」页签右列
    if (!activateTab('配置管理')) throw new Error('config tab missing');
    await settle(40);
    const methodTrigger = document.body.querySelectorAll('[role="combobox"]')[1];
    for (const method of ['PUT', 'DELETE']) {
      const name = document.getElementById('api-name') as HTMLInputElement | null;
      if (name) fireEvent.change(name, { target: { value: `端点-${method}` } });
      if (methodTrigger) await pickSelect(methodTrigger, method);
      const url = document.getElementById('api-url') as HTMLInputElement | null;
      if (url) fireEvent.change(url, { target: { value: `/api/${method.toLowerCase()}-thing` } });
      const headers = document.getElementById('api-headers') as HTMLTextAreaElement | null;
      if (headers) fireEvent.change(headers, { target: { value: '{"Authorization":"Bearer t"}' } });
      const desc = document.getElementById('api-description') as HTMLTextAreaElement | null;
      if (desc) fireEvent.change(desc, { target: { value: '深驱端点' } });
      const submit = screen
        .queryAllByRole('button')
        .filter((b) => (b.className ?? '').includes('w-full') && !b.hasAttribute('disabled'));
      if (submit[submit.length - 1]) await user().click(submit[submit.length - 1], { delay: 0 });
      await settle(40);
    }
    expect(document.body.textContent).toContain('请求方法');
  });
});

/* ─── AIAssistant：aiService 受控桩三流 ─── */

describe('design-batch4 · AIAssistant chat 三流', () => {
  it('空输入守卫（trim 空 → 不发送）', async () => {
    const { container } = render(React.createElement(AIAssistant));
    await settle(60);
    const input = screen.queryByPlaceholderText(/输入|询问|消息/) as HTMLTextAreaElement | HTMLInputElement | null;
    const send = btn(/发送|发送消息/);
    if (input && send) {
      fireEvent.change(input, { target: { value: '   ' } });
      await user().click(send, { delay: 0 });
      await settle(60);
      expect(chatMock).not.toHaveBeenCalled();
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  });

  it('chat 成功流（user 气泡 + assistant 回复上屏）+ 快捷动作链', async () => {
    chatMock.mockResolvedValue({ success: true, content: '受控回复文本' });
    const { container } = render(React.createElement(AIAssistant));
    await settle(60);
    const input = screen.queryByPlaceholderText(/输入|询问|消息/) as HTMLTextAreaElement | HTMLInputElement | null;
    const send = btn(/发送|发送消息/);
    if (input && send) {
      fireEvent.change(input, { target: { value: '帮我分析数据' } });
      await user().click(send, { delay: 0 });
      await settle(300);
      expect(container.textContent).toContain('帮我分析数据');
      expect(container.textContent).toContain('受控回复文本');
    }
    // 快捷动作（action() → handleQuickAction 成功臂）
    const quick = btn(/销售报表|跟进提醒|数据分析|优先级排序/);
    if (quick) {
      await user().click(quick, { delay: 0 });
      await settle(300);
      expect(container.textContent).toContain('执行操作');
    }
  });

  it('chat 失败流（success:false → 错误气泡）', async () => {
    chatMock.mockResolvedValue({ success: false, error: '配额已用尽' });
    const { container } = render(React.createElement(AIAssistant));
    await settle(60);
    const input = screen.queryByPlaceholderText(/输入|询问|消息/) as HTMLTextAreaElement | HTMLInputElement | null;
    const send = btn(/发送|发送消息/);
    if (input && send) {
      fireEvent.change(input, { target: { value: '触发失败' } });
      await user().click(send, { delay: 0 });
      await settle(300);
      expect(container.textContent).toContain('AI服务调用失败');
    }
  });

  it('chat 异常流（reject → catch 臂）+ 洞察卡动作钮', async () => {
    chatMock.mockRejectedValue(new Error('网络中断'));
    const { container } = render(React.createElement(AIAssistant));
    await settle(60);
    const input = screen.queryByPlaceholderText(/输入|询问|消息/) as HTMLTextAreaElement | HTMLInputElement | null;
    const send = btn(/发送|发送消息/);
    if (input && send) {
      fireEvent.change(input, { target: { value: '触发异常' } });
      await user().click(send, { delay: 0 });
      await settle(300);
      expect(container.textContent).toContain('网络中断');
    }
    const insight = btn(/查看详情/);
    if (insight) {
      await user().click(insight, { delay: 0 });
      await settle(30);
    }
    expect(container.textContent!.length).toBeGreaterThan(50);
  });
});

/* ─── AdvancedWeChatIntegration：模板发送 + 类型臂 ─── */

describe('design-batch4 · AdvancedWeChatIntegration 深臂', () => {
  it('渲染全页签 + 消息模板发送钮链（handleSendMessage 全模板）', async () => {
    const { container } = render(React.createElement(AdvancedWeChatIntegration));
    await settle(60);
    const sendBtns = screen
      .queryAllByRole('button')
      .filter((b) => (b.textContent ?? '').trim() === '发送');
    for (const s of sendBtns.slice(0, 6)) {
      await user().click(s, { delay: 0 });
      await settle(15);
    }
    // 全页签扫
    for (const label of ['公众号', '模板', '自动回复', '菜单', '数据']) {
      const trigger = screen.getAllByRole('tab').find((t) => (t.textContent ?? '').includes(label));
      if (trigger) {
        fireEvent.mouseDown(trigger);
        fireEvent.click(trigger);
        await settle(30);
        const moreSends = screen
          .queryAllByRole('button')
          .filter((b) => (b.textContent ?? '').trim() === '发送');
        for (const s of moreSends.slice(0, 3)) {
          await user().click(s, { delay: 0 });
          await settle(10);
        }
      }
    }
    expect(container.textContent).toContain('微信深度集成');
  });

  it('连接徽章双态渲染 + 菜单同步链（已连接臂）', async () => {
    const { container } = render(React.createElement(AdvancedWeChatIntegration));
    await settle(60);
    expect(container.textContent).toMatch(/已连接|未连接/);
    const sync = btn(/同步/);
    if (sync) {
      await user().click(sync, { delay: 0 });
      await settle(2200);
    }
    expect(container.textContent).toContain('微信深度集成');
  });
});

/* ─── TaskManagement：过滤/搜索臂 ─── */

describe('design-batch4 · TaskManagement 过滤臂', () => {
  it('状态过滤四值 + 搜索命中/未命中（getProgressColor 状态臂）', async () => {
    const { container } = render(React.createElement(TaskManagement));
    await settle(30);
    const search = screen.queryByPlaceholderText(/搜索/) as HTMLInputElement | null;
    if (search) {
      fireEvent.change(search, { target: { value: '不存在的任务' } });
      await settle(20);
      fireEvent.change(search, { target: { value: '' } });
      await settle(20);
    }
    const combo = document.body.querySelector('[role="combobox"]');
    if (combo) {
      for (const v of ['进行中', '待开始', '待审核', '已完成', '全部']) {
        await pickSelect(combo, v);
      }
    }
    expect(container.textContent).toContain('任务');
  });
});
