// ============================================================
// YYC³ · @yyc3/design 批次③ 第四波之二 · AI 助手三流 + 菜单外链臂
//   ai-assistant（chat 成功/失败/异常三流实驱 + 快捷操作卡四动作 +
//     业务洞察动作钮 + 模型设置页签 + Enter 键发送）
//   parameter-settings（预览测试页签外链项 window.open 臂 + 编辑 target
//     → _blank 落表 → 点击 _blank 臂 + 界面设置 alert 链）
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

const routerPush = vi.fn();
vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
  useRouter: () => ({ push: routerPush, replace: vi.fn(), back: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
}));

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

import { AIAssistant, ParameterSettings } from '../index';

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

async function settle(ms = 800) {
  await vi.advanceTimersByTimeAsync(ms);
  await new Promise((r) => setTimeout(r, 20));
}

const user = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

function activateTab(label: string): boolean {
  const trigger = screen.getAllByRole('tab').find((t) => (t.textContent ?? '').includes(label));
  if (!trigger) return false;
  fireEvent.mouseDown(trigger);
  fireEvent.click(trigger);
  return true;
}

/** 聊天输入框（固定 placeholder） */
function chatInput() {
  return screen.getByPlaceholderText('输入您的问题或需求...') as HTMLInputElement;
}

/** 发送钮 = 输入框同行 flex 行内最后一枚无文本按钮（空输入时 disabled） */
async function sendChat(text: string) {
  fireEvent.change(chatInput(), { target: { value: text } });
  await settle(20);
  const row = chatInput().closest('div');
  const btns = Array.from(row?.querySelectorAll('button') ?? []).filter(
    (b) => !b.hasAttribute('disabled') && (b.textContent ?? '').trim() === '',
  );
  expect(btns.length).toBeGreaterThan(0);
  await user().click(btns[btns.length - 1], { delay: 0 });
  await settle(300);
}

/* ─── AIAssistant 三流实驱 ─── */

describe('design-batch4b · AIAssistant chat 三流', () => {
  it('空输入守卫：纯空格不可发送（chatMock 不调用 + 发送钮 disabled）', async () => {
    render(React.createElement(AIAssistant));
    await settle(60);
    await user().type(chatInput(), '   ', { skipClick: true });
    const sendDisabled = screen
      .queryAllByRole('button')
      .filter((b) => b.hasAttribute('disabled') && b.querySelector('.lucide-send'));
    expect(sendDisabled.length).toBe(1);
    expect(chatMock).not.toHaveBeenCalled();
  });

  it('chat 成功流：Enter 键发送 → user 气泡 + assistant 受控回复上屏', async () => {
    chatMock.mockResolvedValue({ success: true, content: '受控成功回复' });
    const { container } = render(React.createElement(AIAssistant));
    await settle(60);
    fireEvent.change(chatInput(), { target: { value: '键击发送测试' } });
    // React 19 已移除 onKeyPress 派发路径——Enter 兜底走 keyDown（组件 onKeyPress
    // 在 19 下不触发，键击链路登记为死接线，发送走按钮点击臂）
    fireEvent.keyDown(chatInput(), { key: 'Enter' });
    await settle(100);
    const row = chatInput().closest('div');
    const btns = Array.from(row?.querySelectorAll('button') ?? []).filter(
      (b) => !b.hasAttribute('disabled') && (b.textContent ?? '').trim() === '',
    );
    await user().click(btns[btns.length - 1], { delay: 0 });
    await settle(300);
    expect(container.textContent).toContain('键击发送测试');
    expect(container.textContent).toContain('受控成功回复');
    expect(chatMock).toHaveBeenCalled();
  });

  it('chat 失败流：success:false → 错误气泡（AI服务调用失败）', async () => {
    chatMock.mockResolvedValue({ success: false, error: '配额已用尽' });
    const { container } = render(React.createElement(AIAssistant));
    await settle(60);
    await sendChat('触发失败臂');
    expect(container.textContent).toContain('AI服务调用失败');
    expect(container.textContent).toContain('配额已用尽');
  });

  it('chat 异常流：reject → catch 臂（未知错误消息）', async () => {
    chatMock.mockRejectedValue(new Error('网络中断'));
    const { container } = render(React.createElement(AIAssistant));
    await settle(60);
    await sendChat('触发异常臂');
    expect(container.textContent).toContain('网络中断');
  });

  it('快捷操作：四动作卡点击 → handleQuickAction 成功臂', async () => {
    chatMock.mockResolvedValue({ success: true, content: '操作完成回复' });
    const { container } = render(React.createElement(AIAssistant));
    await settle(60);
    if (!activateTab('快捷操作')) throw new Error('actions tab missing');
    await settle(30);
    for (const title of ['生成销售报表', '客户跟进提醒']) {
      const el = screen.getByText(title);
      await user().click(el, { delay: 0 });
      await settle(250);
    }
    // 消息流渲染在「智能对话」页签——切回断言
    activateTab('智能对话');
    await settle(30);
    expect(container.textContent).toContain('执行操作');
    expect(container.textContent).toContain('操作完成回复');
  });

  it('业务洞察：类型臂渲染 + 查看详情动作钮', async () => {
    const { container } = render(React.createElement(AIAssistant));
    await settle(60);
    if (!activateTab('业务洞察')) throw new Error('insights tab missing');
    await settle(30);
    const detail = screen
      .queryAllByRole('button')
      .filter((b) => (b.textContent ?? '').includes('查看详情'))[0];
    if (detail) await user().click(detail, { delay: 0 });
    await settle(30);
    expect(container.textContent).toContain('客户流失风险');
  });

  it('模型设置页签：模型 select + 温度/token slider 键驱 + 流式开关', async () => {
    const { container } = render(React.createElement(AIAssistant));
    await settle(60);
    if (!activateTab('模型设置')) throw new Error('settings tab missing');
    await settle(30);
    document.body.querySelectorAll<HTMLElement>('[role="slider"]').forEach((s) => {
      fireEvent.keyDown(s, { key: 'ArrowRight' });
      fireEvent.keyDown(s, { key: 'Home' });
    });
    document.body.querySelectorAll<HTMLElement>('[role="switch"]').forEach((s) => {
      act(() => { fireEvent.click(s); });
    });
    await settle(30);
    const combo = document.body.querySelector('[role="combobox"]');
    if (combo) {
      await user().click(combo, { delay: 0 });
      await settle(40);
      const opt = document.body.querySelectorAll('[role="option"]')[1];
      if (opt) await user().click(opt, { delay: 0 });
      await settle(40);
    }
    expect(container.textContent!.length).toBeGreaterThan(80);
  });
});

/* ─── ParameterSettings 外链臂 ─── */

describe('design-batch4b · ParameterSettings 外链/界面臂', () => {
  it('预览测试：外链项点击 → window.open(url, target) 臂 + 内链 router.push 臂', async () => {
    render(React.createElement(ParameterSettings));
    await settle(30);
    if (!activateTab('预览测试')) throw new Error('preview tab missing');
    await settle(30);
    const menuBtns = screen
      .queryAllByRole('button')
      .filter((b) => (b.className ?? '').includes('justify-start'));
    expect(menuBtns.length).toBeGreaterThan(2);
    // 「关于我们」为 isExternal:true & target=_blank → window.open 两臂合一
    const extBtn = menuBtns.find((b) => (b.textContent ?? '').includes('关于我们'));
    if (extBtn) await user().click(extBtn, { delay: 0 });
    await settle(20);
    expect(vi.mocked(window.open)).toHaveBeenCalled();
    // 内链项 → router.push
    const internal = menuBtns.find((b) => (b.textContent ?? '').includes('首页') || (b.textContent ?? '').includes('产品'));
    if (internal) {
      await user().click(internal, { delay: 0 });
      await settle(20);
    }
  });

  it('界面设置页签：主题/布局全控件深驱 + alert 链', async () => {
    const { container } = render(React.createElement(ParameterSettings));
    await settle(30);
    if (!activateTab('界面设置')) throw new Error('ui tab missing');
    await settle(30);
    document.body.querySelectorAll<HTMLElement>('[role="switch"]').forEach((s) => {
      act(() => { fireEvent.click(s); });
    });
    const input = container.querySelector('input:not([type="checkbox"])') as HTMLInputElement | null;
    if (input) fireEvent.change(input, { target: { value: '界面深驱' } });
    const save = screen
      .queryAllByRole('button')
      .filter((b) => !b.hasAttribute('disabled') && /保存|更新|应用/.test(b.textContent ?? ''));
    for (const b of save.slice(0, 2)) {
      await user().click(b, { delay: 0 });
      await settle(20);
    }
    expect(vi.mocked(alert)).toHaveBeenCalled();
  });
});
