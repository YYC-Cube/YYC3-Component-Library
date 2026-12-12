// ============================================================
// YYC³ · @yyc3/ai 批次③ W12 · workflow-editor 余 19B 清剿 + ContactPage 收尾 1B
// （W8 后余量 coverage-ai-w10 快照口径）
// workflow-editor 真臂 15B：
//  · L112[1] removeStep：被删步骤无 dependsOn（deletedStep?.dependsOn 假臂）
//  · L114[0] removeStep：被删步骤依赖补挂（!includes push 真臂）
//  · L171[1] moveStep：上移方向假臂（被依赖步骤在上、方向 up）
//  · L239[4] handleSave switch default（bogus trigger type 经 prop 注入）
//  · L676[1] 依赖复选 onChange：step.dependsOn undefined → || [] 回落
//  · L940[1] getStepTypeName 未知类型回落（bogus step type badge）
//  · L950[3]/[6] getDefaultStepConfig content_publishing/conditional 臂
//  · L997[8] renderStepConfig default（未知步骤类型文案）
//  · L1206[1] formatDelay(scheduleDelta=0 `|| 0` 回落——块在 content_publishing 分支)
//  · L1331[0] 字段 onChange + L1342[0] 操作符 onChange + L1362[0] 值 onChange
//    + L1374[0] 条件删除 splice handler（四 handler 真臂）
//  · L1340[1]/L1360[1] 条件行 display `|| ""` 回落（空 field/value 行渲染）
// 死臂登记（结构性，实测核验）：
//  · L140[0] moveStep 守卫早退真臂——上移钮首步 disabled={index===0}/
//    下移钮末步 disabled={index===len-1}，guard 与 disabled 双保险，
//    早退分支 UI 不可达（fireEvent 实证 0 计数）
//  · L950[8] getDefaultStepConfig default——addStep 仅经八类型 Select，
//    未知类型不可构造（prop 注入步骤不经 getDefaultStepConfig）
//  · L1431[1] getAnalysisTypeName 回落——分析类型复选恒枚举
//    ["readability","seo","sentiment","engagement"] 字面量，全在册
//  · L1444[1] getSourceName 回落——数据源复选恒枚举
//    ["weibo","zhihu","baidu","douyin","xiaohongshu"] 字面量，全在册
//  · L1331[1]/L1342[1]/L1362[1]/L1374[1] 条件行四 onChange handler 的
//    `|| []` 回落臂——input/Select/X 钮仅存在于 `(conditions || []).map`
//    域内，handler 触发时 conditions 恒 truthy，回落分支结构性不可达
// W12 新登记手法：
//  · dependsOn 假臂种子须"无键"而非空数组——[] 恒 truthy，undefined
//    才走 `||`/`?.` 假臂（mkStep 条件展开实证）
//  · 禁用钮 no-op：fireEvent.click 对 disabled Button 不触发 onClick
//    （React 19 + jsdom 实证 0 计数）
// ContactPage 真臂：
//  · L1087 咨询钮 window.open（W8 未点）
//  · L1098[0] Portfolio #work 元素存在臂（W8 已覆盖 null 假臂）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';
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

/* Language/DarkMode 闭包翻转 mock（W7/W8 同款） */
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
  vi.restoreAllMocks();
  localStorage.clear();
});

async function settle(ms = 60) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

const user = () => userEvent.setup({ delay: 0 });

/** 按元素 id 打开 Radix Select 并选中含指定文案的选项（W8 同款） */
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

/** addStep Select（结构定位：工作流步骤卡头 combobox——W8 同款） */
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

const clickBtnByText = (root: ParentNode, pattern: RegExp): HTMLElement | undefined =>
  Array.from(root.querySelectorAll('button')).find(
    (x) => !x.hasAttribute('disabled') && pattern.test((x.textContent ?? '').trim()),
  );
const nameInputs = (root: ParentNode) => root.querySelectorAll('input[placeholder="步骤名称"]');
const stepCard = (root: ParentNode, idx: number) =>
  (nameInputs(root)[idx]?.closest('.relative') as HTMLElement) ?? null;
const iconBtns = (card: HTMLElement) =>
  Array.from(card.querySelectorAll('button')).filter(
    (b) => b.querySelector('svg') && (b.textContent ?? '').trim() === '',
  );

/* ══════════════ WorkflowEditor W12 残臂 ══════════════ */
describe('WorkflowEditor W12 残臂（prop 注入 + remove/move 守卫臂）', () => {
  it('bogus 类型/触发器 + 条件行 truthy 臂 + scheduleDelta 真值 + dependsOn 缺失复选 + default 保存', async () => {
    const onSave = vi.fn(async () => undefined);
    const mkStep = (id: string, type: string, name: string, config: Record<string, unknown>, dependsOn?: string[]) =>
      dependsOn ? { id, type, name, config, position: 0, dependsOn } : { id, type, name, config, position: 0 };
    const workflow = {
      id: 'wf-w12',
      name: '残臂流',
      description: 'W12',
      isActive: false,
      trigger: { type: 'bogus-trigger', config: {} }, // L239[4] default 臂
      steps: [
        mkStep('x1', 'bogus-type', '未知步', {}), // L940[1] badge 回落 + L997[8] 未知步骤类型
        mkStep('x2', 'conditional', '条件步', {
          // 双行：真值行（display truthy 臂）+ 空行（L1340/L1360 display `|| ""` 回落）
          conditions: [
            { field: '订单金额', operator: 'contains', value: 'VIP' },
            { field: '', operator: '', value: '' },
          ],
        }),
        mkStep('x3', 'notification', '通知步', { notificationType: 'app', template: 'default' }),
        // scheduleDelta 块在 content_publishing 分支内（L1179-1206）——真值 3600 → formatDelay(3600)
        mkStep('x4', 'content_publishing', '发布步', { platform: 'xiaohongshu', tags: [], scheduleDelta: 3600 }), // 无 dependsOn 键
        // L1206[1]：scheduleDelta=0（!==undefined 块仍渲染）→ `|| 0` 回落臂
        mkStep('x5', 'content_publishing', '发布步二', { platform: 'zhihu', tags: [], scheduleDelta: 0 }, ['x1']),
      ],
    };
    const { container } = render(<WorkflowEditor workflow={workflow as never} onSave={onSave} onCancel={vi.fn()} />);
    await settle(80);
    expect(nameInputs(container).length).toBe(5);

    // L997[8] renderStepConfig default + L940[1] getStepTypeName 回落（badge 原样吐类型串）
    expect(container.textContent).toContain('未知步骤类型');
    expect(container.textContent).toContain('bogus-type');

    // 条件行双行：真值行 display truthy 臂 + 空行 display `|| ""` 回落臂（L1340[1]/L1360[1]）
    const fieldInput = container.querySelector('input[placeholder="字段"]') as HTMLInputElement;
    expect(fieldInput?.value).toBe('订单金额');
    const valueInput = container.querySelector('input[placeholder="值"]') as HTMLInputElement;
    expect(valueInput?.value).toBe('VIP');
    const emptyField = container.querySelectorAll('input[placeholder="字段"]')[1] as HTMLInputElement;
    expect(emptyField?.value).toBe(''); // 空行回落渲染
    // L1331[0] 字段 onChange（conditions truthy 域内——handler `|| []` 回落臂结构性死臂，见文件头）
    fireEvent.change(fieldInput, { target: { value: '订单状态' } });
    await settle(30);
    expect((container.querySelector('input[placeholder="字段"]') as HTMLInputElement).value).toBe('订单状态');
    // L1362[0] 值 onChange（conditions truthy 域内改写）
    fireEvent.change(valueInput, { target: { value: 'SVIP' } });
    await settle(30);
    expect((container.querySelector('input[placeholder="值"]') as HTMLInputElement).value).toBe('SVIP');
    // L1342[0] 操作符 onChange：条件行内 Radix Select 点选
    const x2card = stepCard(container, 1)!;
    const opTrigger = x2card.querySelector('[role="combobox"]') as HTMLElement;
    expect(opTrigger).toBeTruthy();
    await user().click(opTrigger);
    await settle(40);
    const opOpt = Array.from(document.body.querySelectorAll('[role="option"]')).find((o) =>
      (o.textContent ?? '').includes('不等于'),
    );
    if (opOpt) {
      await user().click(opOpt);
      await settle(40);
    } else {
      await user().keyboard('{Escape}');
      await settle(20);
    }
    // L1374[0] 条件删除（X 钮 splice handler）：删空行
    const xBtn = Array.from(x2card.querySelectorAll('button')).find(
      (b) => b.querySelector('svg.lucide-x') !== null,
    );
    expect(xBtn).toBeTruthy();
    fireEvent.click(xBtn!);
    await settle(30);
    // 空行已删 → 字段输入框只剩 1 枚
    expect(container.querySelectorAll('input[placeholder="字段"]').length).toBe(1);

    // L1206[1] formatDelay(3600) → 1小时
    expect(container.textContent).toContain('1小时');

    // L676[1] dependsOn undefined → || [] 回落（x4 无 dependsOn 键）
    const x4card = stepCard(container, 3)!;
    const x4DepBox = Array.from(x4card.querySelectorAll('input[type="checkbox"]')).find((c) =>
      (c as HTMLInputElement).id.startsWith('depends-'),
    ) as HTMLInputElement;
    expect(x4DepBox).toBeTruthy();
    fireEvent.click(x4DepBox);
    await settle(30);
    expect(x4DepBox.checked).toBe(true);

    // L950[3]/[6] addStep content_publishing/conditional 默认配置臂
    expect(await addStepByType('内容发布')).toBe(true);
    await settle(60);
    expect(await addStepByType('条件判断')).toBe(true);
    await settle(60);
    expect(nameInputs(container).length).toBe(7);

    // L239[4] handleSave switch default（bogus trigger → manual 空配置）
    fireEvent.click(clickBtnByText(container, /保存工作流/)!!);
    await settle(80);
    expect(onSave).toHaveBeenCalledTimes(1);
    const payload = onSave.mock.calls[0][0];
    expect(payload.trigger).toEqual({ type: 'manual', config: {} });
    expect(payload.steps.length).toBe(7);
  });

  it('removeStep 双臂：被删步骤依赖补挂（L114[0] push）+ 被删步骤无 dependsOn（L112[1] 假臂）', async () => {
    const onSave = vi.fn(async () => undefined);
    const mkStep = (id: string, name: string, dependsOn?: string[]) =>
      dependsOn
        ? { id, type: 'content_generation', name, config: {}, position: 0, dependsOn }
        : { id, type: 'content_generation', name, config: {}, position: 0 };
    const workflow = {
      id: 'wf-rm', name: '删除链流', description: '', isActive: false,
      trigger: { type: 'manual', config: {} },
      steps: [
        mkStep('p', 'P', ['q']),   // P 仅依赖 q——删 Q 后继承 Q 的 r（L114[0] push 真臂）
        mkStep('q', 'Q', ['r']),
        mkStep('r', 'R'),
        mkStep('v', 'V', ['w']),
        mkStep('w', 'W'),          // W 无 dependsOn 键（[] 恒 truthy 不走假臂——W12 实证）
      ],
    };
    const { container } = render(<WorkflowEditor workflow={workflow as never} onSave={onSave} onCancel={vi.fn()} />);
    await settle(80);
    expect(nameInputs(container).length).toBe(5);

    // 删 Q（index1 第三枚 icon 钮 = Trash2）→ P.dependsOn [q]-q=[] → 补挂 Q 的 r → ['r']
    fireEvent.click(iconBtns(stepCard(container, 1)!)[2]);
    await settle(50);
    expect(nameInputs(container).length).toBe(4);

    // 删 W（Q 删除后剩 [P,R,V,W]，W 现 index3）→ deletedStep W 无 dependsOn → L112[1] 假臂
    fireEvent.click(iconBtns(stepCard(container, 3)!)[2]);
    await settle(50);
    expect(nameInputs(container).length).toBe(3);

    fireEvent.click(clickBtnByText(container, /保存工作流/)!!);
    await settle(80);
    expect(onSave).toHaveBeenCalledTimes(1);
    const steps = onSave.mock.calls[0][0].steps as Array<{ id: string; dependsOn: string[] }>;
    // P 继承被删 Q 的依赖 r
    expect(steps.find((s) => s.id === 'p')!.dependsOn).toEqual(['r']);
    // V 对被删 W 的依赖被剔除（无继承——W 无 dependsOn → L112[1] 假臂，仅剔 id）
    expect(steps.find((s) => s.id === 'v')!.dependsOn).toEqual([]);
  });

  it('moveStep：首步上移 disabled 钮 no-op 死臂锁（L140[0] 登记）+ 上移方向假臂（L171[1]）', async () => {
    const onSave = vi.fn(async () => undefined);
    const mkStep = (id: string, name: string, dependsOn: string[]) => ({
      id, type: 'content_generation', name, config: {}, position: 0, dependsOn,
    });
    const workflow = {
      id: 'wf-mv', name: '移动链流', description: '', isActive: false,
      trigger: { type: 'manual', config: {} },
      steps: [
        mkStep('m', 'M', ['n']), // M 依赖 N
        mkStep('n', 'N', ['m']), // N 也依赖 M——N 上移时 M 被移动步依赖但方向 up → L171[1] 假臂
      ],
    };
    const { container } = render(<WorkflowEditor workflow={workflow as never} onSave={onSave} onCancel={vi.fn()} />);
    await settle(80);

    // 首步 M 上移 → guard 早退（顺序不变）
    fireEvent.click(iconBtns(stepCard(container, 0)!)[0]);
    await settle(50);
    expect(Array.from(nameInputs(container)).map((i) => (i as HTMLInputElement).value)).toEqual(['M', 'N']);

    // N 上移 → 交换 [N,M]；map 内 M：N.dependsOn 含 m 真、方向 up 假 → L171[1]
    fireEvent.click(iconBtns(stepCard(container, 1)!)[0]);
    await settle(50);
    expect(Array.from(nameInputs(container)).map((i) => (i as HTMLInputElement).value)).toEqual(['N', 'M']);

    fireEvent.click(clickBtnByText(container, /保存工作流/)!!);
    await settle(80);
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it('moveStep 依赖图三臂：无键步骤获补挂（L171[1] || [] 回落）+ 上移剔除（L159[0]）+ 下移保留假臂（L159[1]）', async () => {
    const onSave = vi.fn(async () => undefined);
    const mkStep = (id: string, name: string, dependsOn?: string[]) =>
      dependsOn
        ? { id, type: 'content_generation', name, config: {}, position: 0, dependsOn }
        : { id, type: 'content_generation', name, config: {}, position: 0 };

    // 场景①：A 无 dependsOn 键 + B 依赖 A → B 下移 → A 无键获补挂 → L171[1]（|| [] 回落）
    const w1 = {
      id: 'wf-d1', name: '依赖图一', description: '', isActive: false,
      trigger: { type: 'manual', config: {} },
      steps: [mkStep('a1', 'A1'), mkStep('b1', 'B1', ['a1']), mkStep('c1', 'C1')],
    };
    const r1 = render(<WorkflowEditor workflow={w1 as never} onSave={onSave} onCancel={vi.fn()} />);
    await settle(80);
    fireEvent.click(iconBtns(stepCard(r1.container, 1)!)[1]); // B1 下移
    await settle(50);
    fireEvent.click(clickBtnByText(r1.container, /保存工作流/)!!);
    await settle(80);
    const s1 = onSave.mock.calls[0][0].steps as Array<{ id: string; dependsOn: string[] }>;
    expect(s1.find((s) => s.id === 'a1')!.dependsOn).toEqual(['b1']); // 无键 → || [] → 补挂
    r1.unmount();

    // 场景②：A 依赖 C（后位）+ C 上移 → A 位次在前 → 上移剔除依赖 → L159[0] 真臂
    const w2 = {
      id: 'wf-d2', name: '依赖图二', description: '', isActive: false,
      trigger: { type: 'manual', config: {} },
      steps: [mkStep('a2', 'A2', ['c2']), mkStep('b2', 'B2'), mkStep('c2', 'C2')],
    };
    const r2 = render(<WorkflowEditor workflow={w2 as never} onSave={onSave} onCancel={vi.fn()} />);
    await settle(80);
    fireEvent.click(iconBtns(stepCard(r2.container, 2)!)[0]); // C2 上移
    await settle(50);
    fireEvent.click(clickBtnByText(r2.container, /保存工作流/)!!);
    await settle(80);
    const s2 = onSave.mock.calls[1][0].steps as Array<{ id: string; dependsOn: string[] }>;
    expect(s2.find((s) => s.id === 'a2')!.dependsOn).toEqual([]); // 被移动步骤依赖被剔除
    r2.unmount();

    // 场景③：A 依赖 B（相邻前位）+ B 下移 → A 位次 < targetIndex 但方向 down → L159[1] 假臂（保留依赖）
    const w3 = {
      id: 'wf-d3', name: '依赖图三', description: '', isActive: false,
      trigger: { type: 'manual', config: {} },
      steps: [mkStep('a3', 'A3', ['b3']), mkStep('b3', 'B3'), mkStep('c3', 'C3')],
    };
    const r3 = render(<WorkflowEditor workflow={w3 as never} onSave={onSave} onCancel={vi.fn()} />);
    await settle(80);
    fireEvent.click(iconBtns(stepCard(r3.container, 1)!)[1]); // B3 下移
    await settle(50);
    fireEvent.click(clickBtnByText(r3.container, /保存工作流/)!!);
    await settle(80);
    const s3 = onSave.mock.calls[2][0].steps as Array<{ id: string; dependsOn: string[] }>;
    expect(s3.find((s) => s.id === 'a3')!.dependsOn).toEqual(['b3']); // 方向假臂 → 依赖保留
    r3.unmount();
  });
});

/* ══════════════ ContactPage W12 收尾 ══════════════ */
describe('ContactPage W12 收尾（咨询外链 + Portfolio #work 存在臂）', () => {
  it('Schedule Free Consultation → window.open wa.me（L1087）', async () => {
    const { container } = render(<ContactPage />);
    await settle(80);
    const consult = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('Schedule Free Consultation'),
    );
    expect(consult).toBeTruthy();
    fireEvent.click(consult!);
    await settle(30);
    expect(window.open).toHaveBeenCalledWith('https://wa.me/6285770024933', '_blank');
  });

  it('View Our Portfolio：#work 元素在册 → scrollIntoView 真臂（L1098[0]）', async () => {
    const { container } = render(<ContactPage />);
    await settle(80);
    const work = document.createElement('div');
    work.id = 'work';
    const spy = vi.fn();
    work.scrollIntoView = spy;
    document.body.appendChild(work);
    const portfolio = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('View Our Portfolio'),
    );
    expect(portfolio).toBeTruthy();
    fireEvent.click(portfolio!);
    await settle(30);
    expect(spy).toHaveBeenCalledWith({ behavior: 'smooth' });
    work.remove();
  });
});
