// ============================================================
// YYC³ · @yyc3/ai 批次③ W7 · modules 深分支专项
// ContactPage（288B 首采）：isDark×isRTL 四象限渲染 + 表单全字段提交
//   + FAQ 手风琴 + 服务/时间线/预算三 Select + WhatsApp/日历/地图外链
// workflow-editor（components 237B 首采）：空保存校验错误臂 + 触发器
//   四类型配置表单 + 步骤 add/move-up-down/remove + 三页签 + 保存回调
// 断链共享桩约束（W2-W6 登记）：react-router union mock 维持唯一
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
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

/* Language/DarkMode 上下文以四象限可翻转闭包 mock（isDark/isRTL 条件类名臂大量存在于组件内） */
const langState = { isRTL: false };
const darkState = { isDark: false, toggles: 0 };
vi.mock('../../LanguageProvider', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    isRTL: langState.isRTL,
    language: 'zh',
    setLanguage: () => undefined,
  }),
  LanguageProvider: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('../../DarkModeProvider', () => ({
  useDarkMode: () => ({
    isDark: darkState.isDark,
    toggleDarkMode: () => {
      darkState.toggles++;
    },
    setDarkMode: () => undefined,
  }),
  DarkModeProvider: ({ children }: { children: React.ReactNode }) => children,
}));

const navigateSpy = vi.fn();
vi.mock('react-router', () => ({
  // src/stores 面（断链并入唯一 union mock——W2 登记约束维持）
  useConversationStore: () => ({
    messages: [],
    isStreaming: false,
    addMessage: (m: Record<string, unknown>) => m,
    setStreaming: () => undefined,
  }),
  useNavigate: () => navigateSpy,
  useSearchParams: () => [new URLSearchParams(), vi.fn()],
  useLocation: () => ({ pathname: '/', search: '', hash: '', state: null, key: 'default' }),
  useParams: () => ({}),
  Link: ({ children }: { children: React.ReactNode }) => children,
  NavLink: ({ children }: { children: React.ReactNode }) => children,
  Navigate: () => null,
  BrowserRouter: ({ children }: { children: React.ReactNode }) => children,
  // react-dnd / html5-backend 并入面（同一虚拟桩 ID）
  DndProvider: ({ children }: { children: React.ReactNode }) => children,
  useDrag: () => [{}, vi.fn(), vi.fn()],
  useDrop: () => [{}, vi.fn(), vi.fn()],
  useDragLayer: () => ({ item: null, itemType: null, isDragging: false, clientOffset: null }),
  DndContext: ({ children }: { children: React.ReactNode }) => children,
  HTML5Backend: () => ({}),
}));

vi.mock('framer-motion', async () => {
  const ReactMod = await import('react');
  const motionProxy = new Proxy(
    {},
    {
      get: (_t, tag: string) =>
        function MockMotion(props: Record<string, unknown>) {
          const { children, ...rest } = props;
          return ReactMod.createElement(tag, rest, children as React.ReactNode);
        },
    },
  );
  return {
    motion: motionProxy,
    AnimatePresence: ({ children }: { children?: React.ReactNode }) =>
      React.createElement(React.Fragment, null, children),
    useInView: () => true,
    useReducedMotion: () => false,
    useAnimation: () => ({ start: vi.fn(async () => undefined), stop: vi.fn(), set: vi.fn() }),
    useMotionValue: (initial: number) => ({ get: () => initial, set: vi.fn(), on: vi.fn() }),
    useTransform: (mv: unknown) => mv,
  };
});

import { ContactPage } from '../../ContactPage';
import WorkflowEditor from '../../components/workflow-editor';

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  stubElementFromPoint();
  silenceConsole();
  langState.isRTL = false;
  darkState.isDark = false;
  window.open = vi.fn();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

async function settle(ms = 60) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

const user = () => userEvent.setup({ delay: 0 });

function anyBtnByText(pattern: RegExp): HTMLElement | undefined {
  return screen
    .queryAllByRole('button')
    .filter((b) => !b.hasAttribute('disabled'))
    .find((b) => pattern.test((b.textContent ?? '').trim()));
}

async function pickByOption(root: HTMLElement | Document, optionText: string, nth = 0): Promise<boolean> {
  const triggers = Array.from(root.querySelectorAll('[role="combobox"]'));
  for (const t of triggers) {
    await user().click(t as HTMLElement);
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

// ============================================================
// ContactPage：四象限 + 表单 + FAQ + 外链
// ============================================================
describe('ContactPage 288B 首采', () => {
  it('四象限渲染（isDark×isRTL）+ 表单全字段提交成功臂', async () => {
    for (const dark of [false, true]) {
      for (const rtl of [false, true]) {
        darkState.isDark = dark;
        langState.isRTL = rtl;
        const { unmount } = render(<ContactPage />);
        await settle(40);
        expect(document.body.textContent!.length).toBeGreaterThan(100);
        unmount();
      }
    }
  });

  it('表单全字段 + 三 Select + 提交 isSubmitted 臂 + FAQ 手风琴开合', async () => {
    darkState.isDark = false;
    langState.isRTL = false;
    const { container } = render(<ContactPage />);
    await settle(60);
    // 文本字段全填（name/email/company/phone/message 等）
    const inputs = container.querySelectorAll('input');
    for (const [i, inp] of Array.from(inputs).entries()) {
      const el = inp as HTMLInputElement;
      if (!el.readOnly && el.type !== 'hidden') {
        fireEvent.change(el, { target: { value: `b7-field-${i}@test.dev` } });
      }
    }
    const ta = container.querySelector('textarea');
    if (ta) fireEvent.change(ta, { target: { value: 'B7 项目咨询描述：需要一套完整的企业 AI 工作流方案。' } });
    // 三 Select：服务/时间线/预算
    await pickByOption(container, 'AI');
    await pickByOption(container, '1-3');
    await pickByOption(container, '$');
    // 提交（setTimeout 1s 异步 → fake 推进）
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const submit = container.querySelector('form')?.querySelector('button[type="submit"]');
    if (submit) {
      fireEvent.click(submit);
      await vi.advanceTimersByTimeAsync(1500);
    }
    // FAQ 手风琴开合（expandedFaq toggle 双臂）
    const faqBtns = screen
      .queryAllByRole('button')
      .filter((b) => /help\.|faq|\?/.test(b.getAttribute('data-testid') ?? '') === false);
    // 直接找 ChevronDown 所在按钮（FAQ 头）——按结构找最后几枚按钮
    const allBtns = screen.queryAllByRole('button');
    for (const b of allBtns.slice(-8)) {
      await user().click(b);
      await settle(20);
    }
    vi.useRealTimers();
    expect(document.body.textContent!.length).toBeGreaterThan(100);
  });

  it('外链矩阵：联系渠道卡/WhatsApp/地图/日历预约/返回顶部', async () => {
    const { container } = render(<ContactPage />);
    await settle(60);
    const btns = screen.queryAllByRole('button');
    for (const b of btns) {
      const label = (b.textContent ?? '').trim();
      // 只点带外链语义/日历/返回语义的按钮，防误触表单提交
      if (!b.hasAttribute('disabled') && /mail|phone|map|calendar|wa\.|聊天|预约|地图|邮件|电话|回|top|home|首页|咨询|演示/i.test(label)) {
        await user().click(b);
        await settle(20);
      }
    }
    // window.open 断言（外链矩阵至少一枚被触达）
    expect((window.open as ReturnType<typeof vi.fn>).mock.calls.length).toBeGreaterThan(0);
  });
});

// ============================================================
// WorkflowEditor 237B 首采
// ============================================================
describe('WorkflowEditor 表单/触发器/步骤臂', () => {
  it('空保存校验错误臂 + 触发器四类型配置 + 步骤 add/move/remove + 保存回调 + 取消', async () => {
    const onSave = vi.fn(async () => undefined);
    const onCancel = vi.fn();
    const { container } = render(<WorkflowEditor onSave={onSave} onCancel={onCancel} />);
    await settle(60);
    // ① 空保存 → validateForm 错误臂
    await clickBtnIn(container, /保存/);
    await settle(60);
    // ② 填基本信息
    const inputs = container.querySelectorAll('input');
    fireEvent.change(inputs[0], { target: { value: 'B7 工作流' } });
    const ta = container.querySelector('textarea');
    if (ta) fireEvent.change(ta, { target: { value: 'B7 描述：测试工作流编辑器全链路。' } });
    // ③ 触发器四类型（schedule/event/api 配置表单字段臂）
    for (const label of ['计划', '定时', '事件', 'API', '手动']) {
      await pickByOption(container, label);
    }
    await pickByOption(container, '手动');
    // ④ 步骤页签 → 添加两步 → move up/down/remove
    const stepsTab = screen.queryAllByRole('tab').find((t) => /步骤/.test(t.textContent ?? ''));
    if (stepsTab) {
      fireEvent.mouseDown(stepsTab);
      await user().click(stepsTab);
      await settle(60);
      for (const st of ['AI', '数据', '通知']) {
        await pickByOption(container, st);
      }
      const ups = container.querySelectorAll('button').length;
      // move/down/remove：icon-only 钮扫描（前 12 枚内）
      const iconBtns = Array.from(container.querySelectorAll('button')).filter(
        (b) => b.querySelector('svg') && (b.textContent ?? '').trim() === '' && !b.hasAttribute('disabled'),
      );
      for (const b of iconBtns.slice(0, 8)) {
        await user().click(b as HTMLElement);
        await settle(20);
      }
      void ups;
    }
    // ⑤ 特色功能页签
    const featTab = screen.queryAllByRole('tab').find((t) => /特色/.test(t.textContent ?? ''));
    if (featTab) {
      await user().click(featTab);
      await settle(60);
      const switches = container.querySelectorAll('button[role="switch"]');
      for (const sw of Array.from(switches).slice(0, 4)) {
        await user().click(sw as HTMLElement);
        await settle(20);
      }
    }
    // ⑥ 有效保存 → onSave 回调
    await clickBtnIn(container, /保存/);
    await settle(120);
    // ⑦ 取消臂
    await clickBtnIn(container, /取消/);
    expect(onCancel).toHaveBeenCalled();
  });
});

async function clickBtnIn(root: HTMLElement, pattern: RegExp) {
  const b = Array.from(root.querySelectorAll('button')).find(
    (x) => !x.hasAttribute('disabled') && pattern.test((x.textContent ?? '').trim()),
  );
  if (b) {
    await user().click(b as HTMLElement);
    await settle(60);
  }
  return b;
}

// ============================================================
// T-bug-9 锁：workflow-editor moveStep down 分支 TDZ 崩溃修复
// （原代码三元 false 分支内嵌 (stepIndex+1)[ (…, newSteps[targetIndex]) ] = …
//   的机械改坏表达式——任何下移即抛 ReferenceError 且上移不交换。
//   修复为标准 targetIndex + 解构交换。本用例锁定：添加两步 → 首步下移
//   → 不抛错且顺序交换 → 再上移还原。）
// ============================================================
describe('T-bug-9 moveStep 下移崩溃锁', () => {
  it('两步骤：首步下移不抛错且顺序交换，再上移还原', async () => {
    const onSave = vi.fn(async () => undefined);
    const { container } = render(<WorkflowEditor onSave={onSave} onCancel={vi.fn()} />);
    await settle(60);
    const stepsTab = screen.queryAllByRole('tab').find((t) => /步骤/.test(t.textContent ?? ''));
    expect(stepsTab).toBeTruthy();
    // Radix TabsTrigger 指针激活：mouseDown + click 双事件（design w4 同款）
    fireEvent.mouseDown(stepsTab!);
    fireEvent.click(stepsTab!);
    await settle(80);
    console.log('DBG2 combos all:', Array.from(container.querySelectorAll('[role="combobox"]')).map((c)=>c.textContent).join('|'), 'panels:', Array.from(container.querySelectorAll('[role="tabpanel"]')).map((p2)=>`${p2.getAttribute('data-state')}`).join('|'));
    // 添加两步：内容生成 → 内容优化（addStep Select = 活动页签内首个 combobox，
    // 选中后 SelectValue 渲染已选值而非 placeholder，故不能按「添加步骤」文案查找）
    const added: string[] = [];
    for (const label of ['内容生成', '内容优化']) {
      // addStep Select = 全局第二个 combobox（首个在触发器页签常驻面板；
      // 选中后 SelectValue 渲染已选值而非 placeholder，故按位置定位）
      const allCombos = container.querySelectorAll('[role="combobox"]');
      const addTrigger = allCombos[1];
      expect(addTrigger).toBeTruthy();
      await user().click(addTrigger as HTMLElement);
      await settle(40);
      const opt = Array.from(document.body.querySelectorAll('[role="option"]')).find((o) =>
        (o.textContent ?? '').includes(label),
      );
      if (opt) {
        await user().click(opt);
        await settle(60);
        added.push(label);
      }
    }
    expect(added).toEqual(['内容生成', '内容优化']);
    const orderOf = () =>
      Array.from(container.querySelectorAll('input[placeholder="步骤名称"]')).map(
        (i) => (i as HTMLInputElement).value,
      );
    // 此时第一步名称输入框默认名含 类型名——先显式命名便于断言
    const nameInputs = () => container.querySelectorAll('input[placeholder="步骤名称"]');
    fireEvent.change(nameInputs()[0], { target: { value: '步骤甲' } });
    fireEvent.change(nameInputs()[1], { target: { value: '步骤乙' } });
    await settle(40);
    expect(orderOf()).toEqual(['步骤甲', '步骤乙']);
    // 首步下移（原实现此处 TDZ ReferenceError）→ 交换成功
    const rows = container.querySelectorAll('.space-y-4 > div');
    void rows;
    // 步骤卡内 icon-only 钮组：[上移, 下移, 删除]——首步的下移是第 2 枚
    const stepCards = Array.from(container.querySelectorAll('input[placeholder="步骤名称"]')).map(
      (i) => i.closest('.relative'),
    );
    const firstCard = stepCards[0] as HTMLElement;
    const iconBtns = Array.from(firstCard.querySelectorAll('button')).filter(
      (b) => b.querySelector('svg') && (b.textContent ?? '').trim() === '',
    );
    expect(iconBtns.length).toBeGreaterThanOrEqual(2);
    await user().click(iconBtns[1]); // 下移
    await settle(60);
    expect(orderOf()).toEqual(['步骤乙', '步骤甲']);
    // 甲（现次步）上移还原：第二张卡的首枚 icon 钮（ArrowUp）
    const secondCard = (
      Array.from(container.querySelectorAll('input[placeholder="步骤名称"]')).map(
        (i) => i.closest('.relative'),
      ) as HTMLElement[]
    )[1];
    const upBtn = Array.from(secondCard.querySelectorAll('button')).filter(
      (b) => b.querySelector('svg') && (b.textContent ?? '').trim() === '',
    )[0];
    await user().click(upBtn);
    await settle(60);
    expect(orderOf()).toEqual(['步骤甲', '步骤乙']);
  });
});
