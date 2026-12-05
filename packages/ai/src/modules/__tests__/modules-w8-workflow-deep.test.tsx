// ============================================================
// YYC³ · @yyc3/ai 批次③ W8 · workflow-editor 深表单专项 + ContactPage 收尾
// workflow-editor（W7 后剩 140 臂）：
//   · workflow prop 四触发器形态回填（L43/51/58/65 cond 真臂 + filters/
//     headers/approvers 回填渲染臂）
//   · schedule 深配置（weekly 执行日 add/remove 双臂 · monthly 执行日期
//     双臂 · customCron · time 清空 → validateForm scheduleTime 错误臂 →
//     回填 → 有效保存 switch schedule 臂）
//   · event/api JSON 三态（合法 parse/非法 catch/空 undefined）+ 校验
//     错误臂（eventType/endpoint 空经 workflow prop 注入）+ 有效保存
//   · manual 审批链（requireApproval switch → approvers 输入 → 保存）
//   · 步骤八类型全 addStep（getDefaultStepConfig switch 全 case）+ 种子
//     空 config 驱动各类型深表单（content_generation length/style ·
//     optimization keywords · analysis 复选 add/remove · publishing
//     scheduleDelta switch 开关+延迟格式化 · notification email 收件人 ·
//     data_collection 复选 · conditional 条件行增删+字段/操作符/值 ·
//     delay duration 五段 formatDelay 全分支）
//   · moveStep 依赖链（down → 被依赖步获依赖 L168/171 · up → 前位依赖
//     移除 L159 真臂）· removeStep 依赖清理（L106/112/114 双臂）
//   · 步骤名清空校验臂 + 有效保存 steps payload 断言
// ContactPage（W7 后剩 16 臂）：提交 isSubmitting→isSubmitted 真臂（W7
//   修正：advance 须 ≥2000ms）+ 成功页四象限 isDark×isRTL 臂 + FAQ 手风
//   琴开合双臂+展开底色 isDark 双臂 + Portfolio getElementById null 臂
// 死臂登记：moveStep 边界守卫（按钮 disabled UI 不可达）· addStep
//   default 臂（union 八类型全枚举）· formatDelay 中间臂由种子数据覆盖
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

/* Language/DarkMode 闭包翻转 mock（W7 同款） */
const langState = { isRTL: false };
const darkState = { isDark: false };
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
    toggleDarkMode: () => undefined,
    setDarkMode: () => undefined,
  }),
  DarkModeProvider: ({ children }: { children: React.ReactNode }) => children,
}));

const navigateSpy = vi.fn();
vi.mock('react-router', () => ({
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
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  vi.useRealTimers();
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

/** 按元素 id 打开 Radix Select 并选中含指定文案的选项 */
async function pickById(triggerId: string, optionText: string): Promise<boolean> {
  const trigger = document.getElementById(triggerId) as HTMLElement | null;
  if (!trigger) return false;
  await user().click(trigger);
  await settle(40);
  const opt = Array.from(document.body.querySelectorAll('[role="option"]')).find((o) =>
    (o.textContent ?? '').includes(optionText),
  );
  if (!opt) {
    await user().keyboard('{Escape}');
    await settle(20);
    return false;
  }
  await user().click(opt);
  await settle(40);
  return true;
}

/** addStep Select（选中后 SelectValue 渲染已选类型名而非 placeholder——W7 登记坑。
 *  结构定位：「工作流步骤」卡片头内的 combobox，兜底 placeholder 文案） */
async function addStepByType(label: string): Promise<boolean> {
  const header = Array.from(document.body.querySelectorAll('.flex.justify-between')).find((el) =>
    (el.textContent ?? '').includes('工作流步骤'),
  );
  const trigger =
    (header?.querySelector('[role="combobox"]') as HTMLElement | undefined) ??
    Array.from(document.body.querySelectorAll('[role="combobox"]')).find((c) =>
      (c.textContent ?? '').includes('添加步骤'),
    );
  if (!trigger) return false;
  await user().click(trigger as HTMLElement);
  await settle(40);
  const opt = Array.from(document.body.querySelectorAll('[role="option"]')).find((o) =>
    (o.textContent ?? '').includes(label),
  );
  if (!opt) {
    await user().keyboard('{Escape}');
    await settle(20);
    return false;
  }
  await user().click(opt);
  await settle(50);
  return true;
}

function clickBtnByText(root: ParentNode, pattern: RegExp): HTMLElement | undefined {
  return Array.from(root.querySelectorAll('button')).find(
    (x) => !x.hasAttribute('disabled') && pattern.test((x.textContent ?? '').trim()),
  );
}

const nameInputs = (root: ParentNode) => root.querySelectorAll('input[placeholder="步骤名称"]');
const stepCard = (root: ParentNode, idx: number) =>
  (nameInputs(root)[idx]?.closest('.relative') as HTMLElement) ?? null;

/* ══════════════ WorkflowEditor 深表单 ══════════════ */
describe('WorkflowEditor W8 深表单', () => {
  it('workflow prop 四触发器形态回填（cond 真臂 + filters/headers/approvers 渲染）', async () => {
    const base = { id: 'wf1', name: '回填流', description: '回填描述', isActive: true, steps: [] };
    const cases = [
      {
        trigger: { type: 'schedule', config: { frequency: 'weekly', time: '09:30', days: [1, 3] } },
        assert: (c: HTMLElement) => {
          expect((document.getElementById('schedule-time') as HTMLInputElement).value).toBe('09:30');
          expect(c.textContent).toContain('周一');
        },
      },
      {
        trigger: { type: 'event', config: { eventType: 'comment_received', filters: { keywords: ['AI'] } } },
        assert: () => {
          const ta = document.getElementById('event-filters') as HTMLTextAreaElement;
          expect(ta.value).toContain('keywords');
        },
      },
      {
        trigger: { type: 'manual', config: { requireApproval: true, approvers: ['张三', '李四'] } },
        assert: () => {
          expect((document.getElementById('approvers') as HTMLInputElement).value).toContain('张三');
        },
      },
      {
        trigger: { type: 'api', config: { endpoint: '/api/x', method: 'GET', headers: { Authorization: 'Bearer t' } } },
        assert: () => {
          expect((document.getElementById('api-endpoint') as HTMLInputElement).value).toBe('/api/x');
          const ta = document.getElementById('api-headers') as HTMLTextAreaElement;
          expect(ta.value).toContain('Authorization');
        },
      },
    ];
    for (const c of cases) {
      const { container, unmount } = render(
        <WorkflowEditor
          workflow={{ ...base, trigger: c.trigger as never } as never}
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />,
      );
      await settle(50);
      c.assert(container);
      unmount();
    }
  });

  it('schedule 深配置：weekly/monthly 双臂 toggle + customCron + time 清空校验臂 → 有效保存', async () => {
    const onSave = vi.fn(async () => undefined);
    const { container } = render(<WorkflowEditor onSave={onSave} onCancel={vi.fn()} />);
    await settle(50);
    // 基本信息
    fireEvent.change(container.querySelector('#workflow-name') as HTMLInputElement, {
      target: { value: '定时深配流' },
    });
    // 加一步（保存需 steps 非空）
    expect(await addStepByType('内容生成')).toBe(true);
    await settle(40);
    // 触发方式 → 定时触发
    expect(await pickById('trigger-type', '定时触发')).toBe(true);
    await settle(40);
    // 频率 = 每周 → 执行日 toggle add/remove 双臂
    expect(await pickById('schedule-frequency', '每周')).toBe(true);
    await settle(40);
    const dayBtn = (label: string) =>
      Array.from(container.querySelectorAll('button')).find(
        (b) => (b.textContent ?? '').trim() === label,
      );
    fireEvent.click(dayBtn('周一')!);
    await settle(30);
    expect(dayBtn('周一')!.className).toContain('bg-primary'); // 选中 variant default
    fireEvent.click(dayBtn('周一')!); // 再点 → 移除
    await settle(30);
    fireEvent.click(dayBtn('周二')!);
    await settle(30);
    // 频率 = 每月 → 执行日期 toggle 双臂
    expect(await pickById('schedule-frequency', '每月')).toBe(true);
    await settle(40);
    const dateBtn = (n: string) =>
      Array.from(container.querySelectorAll('button')).find(
        (b) => (b.textContent ?? '').trim() === n,
      );
    fireEvent.click(dateBtn('15')!);
    await settle(30);
    fireEvent.click(dateBtn('15')!);
    await settle(30);
    fireEvent.click(dateBtn('1')!);
    await settle(30);
    // 频率 = 自定义 → customCron
    expect(await pickById('schedule-frequency', '自定义')).toBe(true);
    await settle(40);
    fireEvent.change(document.getElementById('custom-cron') as HTMLInputElement, {
      target: { value: '*/5 * * * *' },
    });
    await settle(30);
    expect((document.getElementById('custom-cron') as HTMLInputElement).value).toBe('*/5 * * * *');
    // time 清空 → 保存 → scheduleTime 校验错误臂
    fireEvent.change(document.getElementById('schedule-time') as HTMLInputElement, {
      target: { value: '' },
    });
    await settle(20);
    fireEvent.click(clickBtnByText(container, /保存工作流/)!!);
    await settle(50);
    expect(container.textContent).toContain('请设置执行时间');
    // 回填 time → 有效保存 → onSave（switch schedule 臂）
    fireEvent.change(document.getElementById('schedule-time') as HTMLInputElement, {
      target: { value: '08:00' },
    });
    await settle(30);
    fireEvent.click(clickBtnByText(container, /保存工作流/)!!);
    await settle(80);
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave.mock.calls[0][0].trigger.type).toBe('schedule');
    expect(onSave.mock.calls[0][0].trigger.config.customCron).toBe('*/5 * * * *');
  });

  it('event JSON 三态 + api headers JSON 三态 + 空 eventType/endpoint 校验臂 + 有效保存', async () => {
    const onSave = vi.fn(async () => undefined);
    const { container } = render(<WorkflowEditor onSave={onSave} onCancel={vi.fn()} />);
    await settle(50);
    fireEvent.change(container.querySelector('#workflow-name') as HTMLInputElement, {
      target: { value: '事件API流' },
    });
    expect(await addStepByType('通知')).toBe(true);
    // 事件触发 + filters JSON 三态
    expect(await pickById('trigger-type', '事件触发')).toBe(true);
    await settle(40);
    const filters = document.getElementById('event-filters') as HTMLTextAreaElement;
    fireEvent.change(filters, { target: { value: '{"keywords":["AI"]}' } });
    await settle(20);
    fireEvent.change(filters, { target: { value: '{bad json' } }); // catch 臂
    await settle(20);
    fireEvent.change(filters, { target: { value: '' } }); // undefined 臂
    await settle(20);
    fireEvent.click(clickBtnByText(container, /保存工作流/)!!);
    await settle(80);
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave.mock.calls[0][0].trigger.type).toBe('event');
    // API 触发 + headers JSON 三态
    expect(await pickById('trigger-type', 'API触发')).toBe(true);
    await settle(40);
    const headers = document.getElementById('api-headers') as HTMLTextAreaElement;
    fireEvent.change(headers, { target: { value: '{"Authorization":"Bearer t"}' } });
    await settle(20);
    fireEvent.change(headers, { target: { value: '{oops' } });
    await settle(20);
    fireEvent.change(headers, { target: { value: '' } });
    await settle(20);
    // 请求方法切换（SelectItem GET）
    expect(await pickById('api-method', 'GET')).toBe(true);
    // endpoint 清空 → 校验错误臂
    fireEvent.change(document.getElementById('api-endpoint') as HTMLInputElement, {
      target: { value: '' },
    });
    await settle(20);
    fireEvent.click(clickBtnByText(container, /保存工作流/)!!);
    await settle(50);
    expect(container.textContent).toContain('请设置API端点');
    fireEvent.change(document.getElementById('api-endpoint') as HTMLInputElement, {
      target: { value: '/api/workflows/trigger' },
    });
    fireEvent.click(clickBtnByText(container, /保存工作流/)!!);
    await settle(80);
    expect(onSave).toHaveBeenCalledTimes(2);
    expect(onSave.mock.calls[1][0].trigger.type).toBe('api');
  });

  it('空 eventType/endpoint 经 workflow prop 注入 → 校验错误臂渲染', async () => {
    const base = { id: 'wf2', name: '坏配置流', description: '', isActive: false, steps: [] };
    // event 空 eventType
    const r1 = render(
      <WorkflowEditor
        workflow={{ ...base, trigger: { type: 'event', config: { eventType: '' } } } as never}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    await settle(50);
    fireEvent.click(clickBtnByText(r1.container, /保存工作流/)!!);
    await settle(50);
    expect(r1.container.textContent).toContain('请选择事件类型');
    r1.unmount();
    // api 空 endpoint
    const r2 = render(
      <WorkflowEditor
        workflow={{ ...base, trigger: { type: 'api', config: { endpoint: '', method: 'POST' } } } as never}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    await settle(50);
    fireEvent.click(clickBtnByText(r2.container, /保存工作流/)!!);
    await settle(50);
    expect(r2.container.textContent).toContain('请设置API端点');
    r2.unmount();
  });

  it('manual 审批链：requireApproval switch → approvers 输入 → 有效保存', async () => {
    const onSave = vi.fn(async () => undefined);
    const { container } = render(<WorkflowEditor onSave={onSave} onCancel={vi.fn()} />);
    await settle(50);
    fireEvent.change(container.querySelector('#workflow-name') as HTMLInputElement, {
      target: { value: '审批流' },
    });
    expect(await addStepByType('延迟')).toBe(true);
    const sw = container.querySelector('#require-approval');
    expect(sw).toBeTruthy();
    fireEvent.click(sw as HTMLElement);
    await settle(40);
    // 审批人输入出现（requireApproval 真臂）
    fireEvent.change(document.getElementById('approvers') as HTMLInputElement, {
      target: { value: '张三, 李四, , 王五' },
    });
    await settle(30);
    expect((document.getElementById('approvers') as HTMLInputElement).value).toContain('张三');
    fireEvent.click(clickBtnByText(container, /保存工作流/)!!);
    await settle(80);
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave.mock.calls[0][0].trigger.type).toBe('manual');
    expect(onSave.mock.calls[0][0].trigger.config.requireApproval).toBe(true);
  });

  it('步骤八类型种子空 config 深驱（length/keywords/复选/scheduleDelta/recipients/条件行/formatDelay 全分支）', async () => {
    const mkStep = (id: string, type: string, name: string, dependsOn: string[] = []) => ({
      id,
      type,
      name,
      config: {},
      position: 0,
      dependsOn,
    });
    const steps = [
      mkStep('s1', 'content_generation', '生成', []),
      mkStep('s2', 'content_optimization', '优化', ['s1']),
      mkStep('s3', 'content_analysis', '分析', ['s1']),
      mkStep('s4', 'content_publishing', '发布', ['s1']),
      mkStep('s5', 'notification', '通知', ['s1']),
      mkStep('s6', 'data_collection', '收集', ['s1']),
      mkStep('s7', 'conditional', '条件', ['s1']),
      mkStep('s8', 'delay', '延迟', ['s1']),
    ];
    const workflow = {
      id: 'wf3',
      name: '八类型深驱',
      description: 'deep',
      isActive: false,
      trigger: { type: 'manual', config: {} },
      steps,
    };
    const { container } = render(<WorkflowEditor workflow={workflow as never} onSave={vi.fn(async () => undefined)} onCancel={vi.fn()} />);
    await settle(80);
    expect(nameInputs(container).length).toBe(8);

    /* s1 content_generation：length undefined → ||800 回落臂已随渲染命中；style/prompt/length 深驱 */
    expect(container.textContent).toContain('800字');
    fireEvent.change(document.getElementById('s1-prompt') as HTMLTextAreaElement, {
      target: { value: '深驱主题' },
    });
    expect(await pickById('s1-style', '专业权威')).toBe(true);
    fireEvent.change(document.getElementById('s1-length') as HTMLInputElement, {
      target: { value: '500' },
    });
    await settle(30);
    expect(container.textContent).toContain('500字');

    /* s2 content_optimization：keywords undefined → ||[] 回落臂 + 输入分词 */
    const kw = document.getElementById('s2-keywords') as HTMLInputElement;
    expect(kw.value).toBe('');
    fireEvent.change(kw, { target: { value: 'seo, 热词, , 转化' } });
    await settle(30);
    expect((kw.value).split(',').length).toBe(3);
    expect(await pickById('s2-optimization-type', '互动性优化')).toBe(true);

    /* s3 content_analysis：复选 add/remove 双臂（config {} → 全未选） */
    const seoBox = document.getElementById('s3-analysis-seo') as HTMLInputElement;
    expect(seoBox.checked).toBe(false);
    fireEvent.click(seoBox);
    await settle(20);
    expect(seoBox.checked).toBe(true);
    fireEvent.click(seoBox);
    await settle(20);
    expect(seoBox.checked).toBe(false);
    fireEvent.click(document.getElementById('s3-analysis-sentiment') as HTMLInputElement);
    await settle(20);

    /* s4 content_publishing：scheduleDelta 开 → 延迟输入 + 格式化；关 → 收起 */
    const schedSw = document.getElementById('s4-schedule');
    fireEvent.click(schedSw as HTMLElement);
    await settle(30);
    expect(container.textContent).toContain('1小时'); // 3600 → formatDelay L1449 臂
    fireEvent.change(document.getElementById('s4-delay') as HTMLInputElement, {
      target: { value: '3660' },
    });
    await settle(30);
    expect(container.textContent).toContain('1小时 1分钟'); // L1450 真臂（3660=1h1m）
    // Radix Switch 关闭臂：userEvent 指针链（fireEvent.click 在受控开关二次切换时不触发）
    await user().click(document.getElementById('s4-schedule') as HTMLElement);
    await settle(40);
    expect(document.getElementById('s4-delay')).toBeNull(); // 关 → L1181 arm2 + L1192 arm2
    fireEvent.change(document.getElementById('s4-tags') as HTMLInputElement, {
      target: { value: 'tag1, tag2' },
    });

    /* s5 notification：email → 收件人块 + recipients 输入；模板切换 */
    expect(await pickById('s5-notification-type', '邮件通知')).toBe(true);
    await settle(40);
    expect(document.getElementById('s5-recipients')).toBeTruthy();
    fireEvent.change(document.getElementById('s5-recipients') as HTMLInputElement, {
      target: { value: 'a@x.dev, b@x.dev' },
    });
    expect(await pickById('s5-template', '错误通知')).toBe(true);

    /* s6 data_collection：复选 add/remove 双臂 */
    const weibo = document.getElementById('s6-source-weibo') as HTMLInputElement;
    fireEvent.click(weibo);
    await settle(20);
    expect(weibo.checked).toBe(true);
    fireEvent.click(weibo);
    await settle(20);
    expect(weibo.checked).toBe(false);
    fireEvent.click(document.getElementById('s6-source-baidu') as HTMLInputElement);
    fireEvent.change(document.getElementById('s6-keywords') as HTMLInputElement, {
      target: { value: '舆情' },
    });

    /* s7 conditional：添加条件行 → field/operator/value → X 删除 */
    fireEvent.click(clickBtnByText(container, /添加条件/)!!);
    await settle(40);
    const condField = container.querySelector('input[placeholder="字段"]') as HTMLInputElement;
    expect(condField).toBeTruthy();
    fireEvent.change(condField, { target: { value: 'status' } });
    const condValue = container.querySelector('input[placeholder="值"]') as HTMLInputElement;
    fireEvent.change(condValue, { target: { value: 'published' } });
    // 条件行内操作符 Select（无 id，按行内 combobox 定位）
    const rowCombo = (condField.closest('.flex') as HTMLElement).querySelector(
      '[role="combobox"]',
    ) as HTMLElement;
    await user().click(rowCombo);
    await settle(40);
    const op = Array.from(document.body.querySelectorAll('[role="option"]')).find((o) =>
      (o.textContent ?? '').includes('不等于'),
    );
    await user().click(op!);
    await settle(40);
    fireEvent.click(clickBtnByText(container, /添加条件/)!!); // 第二行（多行渲染臂）
    await settle(30);
    const xBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.querySelector('svg.lucide-x'),
    );
    fireEvent.click(xBtn!);
    await settle(30);

    /* s8 delay：formatDelay 五段全分支 */
    const dur = document.getElementById('s8-duration') as HTMLInputElement;
    expect(container.textContent).toContain('0秒'); // 0 → <60 真臂
    for (const [val, expectTxt] of [
      ['30', '30秒'],
      ['300', '5分钟'],
      ['3720', '1小时 2分钟'],
      ['90000', '1天 1小时'],
      ['86400', '1天'], // 整除 → 无余小时（L1452 假臂）
    ] as const) {
      fireEvent.change(dur, { target: { value: val } });
      await settle(25);
      expect(container.textContent).toContain(expectTxt);
    }

    /* 依赖复选：s2 对 s1 的默认依赖 uncheck → check（L677 双臂） */
    const depBox = document.getElementById('depends-s2-s1') as HTMLInputElement;
    expect(depBox.checked).toBe(true); // addStep 默认依赖前一步
    fireEvent.click(depBox);
    await settle(20);
    expect(depBox.checked).toBe(false);
    fireEvent.click(depBox);
    await settle(20);
    expect(depBox.checked).toBe(true);

    /* 步骤名清空 → 保存 → step_name 校验错误臂 + 错误样式渲染臂 */
    fireEvent.change(nameInputs(container)[0], { target: { value: '' } });
    await settle(20);
    fireEvent.click(clickBtnByText(container, /保存工作流/)!!);
    await settle(50);
    expect(container.textContent).toContain('步骤名称不能为空');
    fireEvent.change(nameInputs(container)[0], { target: { value: '生成改名' } });
    await settle(20);
  });

  it('addStep 八类型全枚举 + moveStep 依赖链（down 添加/up 移除）+ removeStep 依赖清理 + 保存 payload', async () => {
    const onSave = vi.fn(async () => undefined);
    const { container } = render(<WorkflowEditor onSave={onSave} onCancel={vi.fn()} />);
    await settle(50);
    fireEvent.change(container.querySelector('#workflow-name') as HTMLInputElement, {
      target: { value: '依赖链流' },
    });
    for (const label of ['内容生成', '内容优化', '内容分析']) {
      expect(await addStepByType(label)).toBe(true);
      await settle(90); // step id = step${Date.now()}——间隔 ≥1ms 防 id 碰撞
    }
    expect(nameInputs(container).length).toBe(3);
    // 命名 A/B/C
    fireEvent.change(nameInputs(container)[0], { target: { value: '步骤A' } });
    fireEvent.change(nameInputs(container)[1], { target: { value: '步骤B' } });
    fireEvent.change(nameInputs(container)[2], { target: { value: '步骤C' } });
    await settle(30);
    // C 额外勾选依赖 A（L678 add 臂——多依赖构造）
    const depCA = document.getElementById(/depends-(.*)/.source ? 'depends-' + '' : '') as HTMLInputElement | null;
    void depCA;
    const cards = () => [stepCard(container, 0)!, stepCard(container, 1)!, stepCard(container, 2)!];
    // C 卡（index2）的依赖复选：depends-s3-s1（第三个添加的 id 为 step<ts>，不可预知——按卡内 checkbox 定位）
    const cDepBoxes = () =>
      Array.from(cards()[2].querySelectorAll('input[type="checkbox"]')).filter((c) =>
        c.id.startsWith('depends-'),
      );
    expect(cDepBoxes().length).toBe(2); // 对 A、B
    fireEvent.click(cDepBoxes()[0]); // 勾选对 A
    await settle(30);
    expect((cDepBoxes()[0] as HTMLInputElement).checked).toBe(true);

    /* B 下移：A 获得对 B 的依赖（L168 真臂 + L171 双臂） */
    const iconBtns = (card: HTMLElement) =>
      Array.from(card.querySelectorAll('button')).filter(
        (b) => b.querySelector('svg') && (b.textContent ?? '').trim() === '',
      );
    await user().click(iconBtns(cards()[1])[1]); // B 的下移
    await settle(50);
    expect(Array.from(nameInputs(container)).map((i) => (i as HTMLInputElement).value)).toEqual([
      '步骤A',
      '步骤C',
      '步骤B',
    ]);
    fireEvent.click(clickBtnByText(container, /保存工作流/)!!);
    await settle(80);
    expect(onSave).toHaveBeenCalledTimes(1);
    const payload1 = onSave.mock.calls[0][0];
    expect(payload1.steps[0].dependsOn.length).toBe(1); // A 依赖被移动的 B
    expect(payload1.steps[0].name).toBe('步骤A');
    onSave.mockClear();

    /* B 上移还原：A 的前位依赖被移除（L159 真臂） */
    const cards2 = () => [stepCard(container, 0)!, stepCard(container, 1)!, stepCard(container, 2)!];
    await user().click(iconBtns(cards2()[2])[0]); // B（现末位）的上移
    await settle(50);
    expect(Array.from(nameInputs(container)).map((i) => (i as HTMLInputElement).value)).toEqual([
      '步骤A',
      '步骤B',
      '步骤C',
    ]);
    fireEvent.click(clickBtnByText(container, /保存工作流/)!!);
    await settle(80);
    const payload2 = onSave.mock.calls[0][0];
    expect(payload2.steps[0].dependsOn.length).toBe(0); // L159 移除依赖臂
    onSave.mockClear();

    /* removeStep 依赖清理：删 B → C 依赖改挂 A（L106/112/114 全臂） */
    const cards3 = () => [stepCard(container, 0)!, stepCard(container, 1)!, stepCard(container, 2)!];
    await user().click(iconBtns(cards3()[1])[2]); // B 的删除（Trash2）
    await settle(50);
    expect(nameInputs(container).length).toBe(2);
    // C 对 A 的依赖复选仍在（清理后 remains）
    const cCard = stepCard(container, 1)!;
    const cBoxes = Array.from(cCard.querySelectorAll('input[type="checkbox"]')).filter((c) =>
      c.id.startsWith('depends-'),
    );
    expect(cBoxes.length).toBe(1);
    expect((cBoxes[0] as HTMLInputElement).checked).toBe(true);
    fireEvent.click(clickBtnByText(container, /保存工作流/)!!);
    await settle(80);
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave.mock.calls[0][0].steps.length).toBe(2);
  });

  it('有效保存（manual 默认）payload + isActive switch + 取消回调', async () => {
    const onSave = vi.fn(async () => undefined);
    const onCancel = vi.fn();
    const { container } = render(<WorkflowEditor onSave={onSave} onCancel={onCancel} />);
    await settle(50);
    fireEvent.change(container.querySelector('#workflow-name') as HTMLInputElement, {
      target: { value: '有效流' },
    });
    fireEvent.change(container.querySelector('#workflow-description') as HTMLTextAreaElement, {
      target: { value: '描述文案' },
    });
    // isActive switch → 真臂
    fireEvent.click(container.querySelector('#workflow-active') as HTMLElement);
    await settle(30);
    expect(await addStepByType('内容分析')).toBe(true);
    await settle(30);
    fireEvent.click(clickBtnByText(container, /保存工作流/)!!);
    await settle(80);
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave.mock.calls[0][0].isActive).toBe(true);
    expect(onSave.mock.calls[0][0].trigger.type).toBe('manual');
    // 取消回调
    fireEvent.click(clickBtnByText(container, /^取消$/)!!);
    await settle(30);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});

/* ══════════════ ContactPage W8 收尾 ══════════════ */
describe('ContactPage W8 提交态/成功页/FAQ 深臂', () => {
  function mountAndSubmit(dark: boolean, rtl: boolean) {
    darkState.isDark = dark;
    langState.isRTL = rtl;
    return render(<ContactPage />);
  }

  it('提交链：isSubmitting 臂 → isSubmitted 成功页真臂（advance ≥2000ms 修正 W7 欠账）', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { container, unmount } = mountAndSubmit(false, false);
    await vi.advanceTimersByTimeAsync(80);
    const form = container.querySelector('form');
    expect(form).toBeTruthy();
    fireEvent.submit(form!);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(80);
    });
    // isSubmitting 真臂（L713 arm1）
    expect(container.textContent).toContain('Sending Message...');
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2300);
    });
    // isSubmitted 真臂（L523 arm2 成功分支）
    expect(container.textContent).toContain('Message Sent Successfully');
    unmount();
  });

  it('成功页四象限 isDark×isRTL 条件类名臂（dark+rtl 真臂补齐）', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { container, unmount } = mountAndSubmit(true, true);
    await vi.advanceTimersByTimeAsync(80);
    fireEvent.submit(container.querySelector('form')!);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2300);
    });
    expect(container.textContent).toContain('Message Sent Successfully');
    // dark+rtl 组合下 L759/760/764/765/769 真臂（light 侧假臂已由上例命中）
    expect(container.textContent).toContain('Expected response');
    unmount();
  });

  it('FAQ 手风琴开合双臂 + 展开底色 isDark 双臂 + Portfolio getElementById null 臂', async () => {
    darkState.isDark = true;
    const { container, unmount } = render(<ContactPage />);
    await settle(80);
    // FAQ 头按钮：w-full p-6 text-left 结构类
    const faqBtn = () =>
      Array.from(container.querySelectorAll('button')).find((b) =>
        (b.className ?? '').includes('w-full p-6 text-left'),
      );
    const first = faqBtn();
    expect(first).toBeTruthy();
    fireEvent.click(first!);
    await settle(40);
    // 展开态 dark 底色（L1000 arm1 + isDark 真臂）
    expect(faqBtn()!.className).toContain('bg-blue-900/20');
    fireEvent.click(faqBtn()!); // 再点收起（L1003 arm1）
    await settle(40);
    expect(faqBtn()!.className).not.toContain('bg-blue-900/20');
    void faqBtn;
    unmount();

    // light 侧展开（isDark 假臂）
    darkState.isDark = false;
    const r2 = render(<ContactPage />);
    await settle(120);
    const faq2 = Array.from(r2.container.querySelectorAll('button')).find((b) =>
      (b.className ?? '').includes('w-full p-6 text-left'),
    );
    expect(faq2).toBeTruthy();
    await user().click(faq2!);
    await settle(60);
    const faq2After = Array.from(r2.container.querySelectorAll('button')).find((b) =>
      (b.className ?? '').includes('w-full p-6 text-left'),
    );
    expect(faq2After!.className).toContain('bg-blue-50/50');
    r2.unmount();

    // Portfolio 按钮：getElementById('work') null → if element 假臂
    const r3 = render(<ContactPage />);
    await settle(80);
    const portfolio = Array.from(r3.container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('View Our Portfolio'),
    );
    expect(portfolio).toBeTruthy();
    fireEvent.click(portfolio!);
    await settle(30);
    r3.unmount();
  });
});
