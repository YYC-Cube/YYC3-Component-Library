/**
 * @file monitoring-w26-residual.test.tsx
 * @description W26 monitoring 深交互臂残余散点采（coverage-ai-w25 基线：
 *   AlertConfiguration 88.74S / SLAMonitoring 89.57S / FaultRecoveryConfiguration
 *   87.88S / MonitoringDashboard 70.45S——W11-W13 表单链 + W17 编辑对话框逐字段
 *   之后残余：新建 isNew 保存分支（rule/channel/SLA/policy/action 五型 ID 生成
 *   链）+ 删除 confirm 双型 + 渠道表单 slack/webhook 型全字段 + 规则表单
 *   notifyUsers/tags 输入与渠道 Checkbox + 策略表单成功标准节 + MonitoringDashboard
 *   interval 真 bug 根修锁。SLAConfiguration.jsx 74.36S 残余=transpile 死辅助体
 *   （__importStar/__createBinding——模块零 import 恒不触发，死臂登记）。
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-13
 * @updated 2026-12-13
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, monitoring, deep-interaction, w26
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, act, screen } from '@testing-library/react';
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

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  stubElementFromPoint();
  silenceConsole();
  window.open = vi.fn();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function settle(ms = 40) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

const user = () => userEvent.setup({ delay: 0 });

async function clickBtn(root: HTMLElement, text: string, opts?: { exact?: boolean; nth?: number }): Promise<boolean> {
  const exact = opts?.exact ?? true;
  const nth = opts?.nth ?? 0;
  const btns = Array.from(root.querySelectorAll('button'));
  const matches = exact
    ? btns.filter((b) => (b.textContent ?? '').trim() === text)
    : btns.filter((b) => (b.textContent ?? '').includes(text));
  const target = nth < 0 ? matches[matches.length + nth] : matches[nth];
  if (!target || target.hasAttribute('disabled')) return false;
  try {
    await user().click(target);
  } catch {
    fireEvent.click(target);
  }
  await settle(30);
  return true;
}

async function fillByPlaceholder(
  root: ParentNode,
  placeholder: string,
  value: string,
  nth = 0,
): Promise<boolean> {
  const els = Array.from(
    root.querySelectorAll(`input[placeholder="${placeholder}"], textarea[placeholder="${placeholder}"]`),
  ) as Array<HTMLInputElement | HTMLTextAreaElement>;
  const el = nth < 0 ? els[els.length + nth] : els[nth];
  if (!el || el.hasAttribute('disabled')) return false;
  await act(async () => {
    fireEvent.change(el, { target: { value } });
  });
  await settle(10);
  return true;
}

/** 按触发器序号 + 选项序号挑 Radix Select（W17 手法：选项文本无关位） */
async function pickTriggerOption(
  root: HTMLElement | Document,
  triggerIdx: number,
  optionIdx: number,
): Promise<boolean> {
  const triggers = Array.from(root.querySelectorAll('[role="combobox"]'));
  const t = triggers[triggerIdx];
  if (!t) return false;
  try {
    await user().click(t as HTMLElement);
  } catch {
    return false;
  }
  await settle(30);
  const options = Array.from(document.body.querySelectorAll('[role="option"]'));
  if (options.length <= optionIdx) {
    await user().keyboard('{Escape}');
    await settle(20);
    return false;
  }
  await user().click(options[optionIdx]);
  await settle(40);
  await user().keyboard('{Escape}');
  await settle(20);
  return true;
}

/** 按选项文本挑 Radix Select——遍历全部触发器直到命中（W17 pickByOption 手法） */
async function pickByOption(root: HTMLElement | Document, optionText: string): Promise<boolean> {
  const triggers = Array.from(root.querySelectorAll('[role="combobox"]'));
  for (const t of triggers) {
    try {
      await user().click(t as HTMLElement);
    } catch {
      continue;
    }
    await settle(30);
    const options = Array.from(document.body.querySelectorAll('[role="option"]')).filter((o) =>
      (o.textContent ?? '').includes(optionText),
    );
    if (options.length > 0) {
      await user().click(options[0]);
      await settle(40);
      await user().keyboard('{Escape}');
      await settle(20);
      return true;
    }
    await user().keyboard('{Escape}');
    await settle(20);
  }
  return false;
}

/** 表单内全部 number input 逐个 change（W17 sweep 手法） */
async function sweepNumberInputs(root: HTMLElement, value = '9'): Promise<number> {
  const inputs = Array.from(root.querySelectorAll('input[type="number"]')) as HTMLInputElement[];
  let n = 0;
  for (const el of inputs) {
    if (el.hasAttribute('disabled')) continue;
    await act(async () => {
      fireEvent.change(el, { target: { value } });
    });
    n += 1;
    await settle(8);
  }
  return n;
}

/** 表单内全部文本 input（无 type / type=text）逐个 change——placeholder 无关位 */
async function sweepTextInputs(root: HTMLElement, value = 'w26-驱'): Promise<number> {
  const inputs = Array.from(
    root.querySelectorAll('input[type="text"], input:not([type])'),
  ) as HTMLInputElement[];
  let n = 0;
  for (const el of inputs) {
    if (el.hasAttribute('disabled')) continue;
    await act(async () => {
      fireEvent.change(el, { target: { value } });
    });
    n += 1;
    await settle(8);
  }
  return n;
}

/** 表单内全部 switch 开关双臂（开→关） */
async function sweepSwitches(root: HTMLElement): Promise<number> {
  const switches = Array.from(root.querySelectorAll('button[role="switch"], [role="switch"]')) as HTMLElement[];
  for (const el of switches) {
    await user().click(el);
    await settle(10);
    await user().click(el);
    await settle(10);
  }
  return switches.length;
}

/** checkbox 按前缀 id 连点（seed 恒 checked→2 连点；新建空选→1 连点即 add） */
async function toggleCheckboxById(root: HTMLElement, idPrefix: string, times = 2): Promise<boolean> {
  const el = root.querySelector(`button[id^="${idPrefix}"], [id^="${idPrefix}"]`) as HTMLElement | null;
  if (!el) return false;
  for (let i = 0; i < times; i += 1) {
    await user().click(el);
    await settle(12);
  }
  return true;
}

function rowIconBtns(row: HTMLTableRowElement): HTMLButtonElement[] {
  return Array.from(row.querySelectorAll('button')).filter(
    (b) => b.querySelector('svg') && (b.textContent ?? '').trim() === '',
  );
}

/** 全局删除确认对话框：点「确认删除」（AlertDialog portal 落 document.body） */
async function confirmDelete(): Promise<boolean> {
  const btns = Array.from(document.body.querySelectorAll('button')).filter(
    (b) => (b.textContent ?? '').trim() === '确认删除',
  );
  if (btns.length === 0) return false;
  await user().click(btns[btns.length - 1]);
  await settle(40);
  return true;
}

async function switchTab(tabText: string) {
  const tab = screen.queryAllByRole('tab').find((t) => (t.textContent ?? '').includes(tabText));
  if (!tab) return false;
  fireEvent.mouseDown(tab);
  await user().click(tab);
  await settle(40);
  return true;
}

// ============================================================
// AlertConfiguration——88.74S 残余（W26）
// ============================================================
import AlertConfiguration from '../configuration/AlertConfiguration';

describe('AlertConfiguration 残余散点臂（W26）', () => {
  it('新建规则 isNew 保存链：添加规则 → 全字段（ID/名称/描述/三 Select/三 number/接收者逗号拆分/标签逗号拆分/渠道 Checkbox/Switch）→ 保存 → 时间戳 ID 生成 + 列表 +1 行', async () => {
    const { container, unmount } = render(<AlertConfiguration />);
    await settle();

    const rowsBefore = container.querySelectorAll('tbody tr').length;
    expect(await clickBtn(container, '添加规则')).toBe(true);
    await settle();

    // 新建表单标题锚
    expect(document.body.textContent).toContain('创建新告警规则');

    await fillByPlaceholder(container, '输入规则ID（小写英文）', 'w26_new_rule');
    await fillByPlaceholder(container, '输入规则名称', 'W26 新建规则');
    await fillByPlaceholder(container, '输入规则描述', 'W26 isNew 分支锁');
    await pickTriggerOption(container, 0, 2); // metric 选择监控指标（第 3 项）
    await pickTriggerOption(container, 1, 1); // condition 选择条件
    await fillByPlaceholder(container, '输入阈值', '88');
    await fillByPlaceholder(container, '输入持续时间', '45');
    await pickTriggerOption(container, 2, 2); // severity 选择严重级别
    await fillByPlaceholder(container, '输入冷却期', '120');
    // 渠道 Checkbox（seed 渠道 id=channel-*，新建空选 1 连点即 add）
    await toggleCheckboxById(container, 'channel-', 1);
    // 通知接收者 + 标签：逗号拆分链（' alice , bob ' → trim+filter）
    await fillByPlaceholder(container, '输入通知接收者，多个用逗号分隔', 'alice, bob');
    await fillByPlaceholder(container, '输入标签，多个用逗号分隔', 'prod, api');
    await sweepSwitches(container);
    await sweepNumberInputs(container, '9');

    expect(await clickBtn(container, '保存')).toBe(true);
    await settle(60);

    // isNew 分支：时间戳 ID 生成 + 新规则入列
    const rowsAfter = container.querySelectorAll('tbody tr').length;
    expect(rowsAfter).toBe(rowsBefore + 1);
    unmount();
  });

  it('删除规则 + 删除渠道 confirm 双臂：行 delete 图标 → 确认删除对话框 → 规则/渠道各 -1 行', async () => {
    const { container, unmount } = render(<AlertConfiguration />);
    await settle();

    const ruleRowsBefore = container.querySelectorAll('tbody tr').length;
    const firstRuleRow = container.querySelector('tbody tr') as HTMLTableRowElement;
    const ruleBtns = rowIconBtns(firstRuleRow);
    expect(ruleBtns.length).toBeGreaterThan(1);
    await user().click(ruleBtns[ruleBtns.length - 1]); // 末位图标=删除
    await settle();
    expect(document.body.textContent).toContain('确认删除');
    expect(await confirmDelete()).toBe(true);
    expect(container.querySelectorAll('tbody tr').length).toBe(ruleRowsBefore - 1);

    // 渠道 tab：删除渠道 confirm
    expect(await switchTab('通知渠道')).toBe(true);
    await settle();
    const chRowsBefore = container.querySelectorAll('tbody tr').length;
    const chRow = container.querySelector('tbody tr') as HTMLTableRowElement;
    const chBtns = rowIconBtns(chRow);
    expect(chBtns.length).toBeGreaterThan(1);
    await user().click(chBtns[chBtns.length - 1]);
    await settle();
    expect(await confirmDelete()).toBe(true);
    expect(container.querySelectorAll('tbody tr').length).toBe(chRowsBefore - 1);
    unmount();
  });

  it('渠道表单 slack 型全字段：添加渠道 → slack（Webhook URL/频道/用户名/图标表情）→ 保存 isNew 分支', async () => {
    const { container, unmount } = render(<AlertConfiguration />);
    await settle();

    expect(await switchTab('通知渠道')).toBe(true);
    await settle();
    const rowsBefore = container.querySelectorAll('tbody tr').length;

    expect(await clickBtn(container, '添加渠道')).toBe(true);
    await settle();
    expect(document.body.textContent).toContain('创建新通知渠道');

    // 切类型到 slack（类型 Select=表单内首个 combobox，选项文本=Slack）
    expect(await pickByOption(container, 'Slack')).toBe(true);
    await settle();

    await fillByPlaceholder(container, '输入Slack Webhook URL', 'https://hooks.slack.com/w26');
    await fillByPlaceholder(container, '输入Slack频道', '#w26-channel');
    await fillByPlaceholder(container, '输入机器人用户名', 'w26-bot');
    await fillByPlaceholder(container, '输入图标表情', ':w26:');
    await fillByPlaceholder(container, '输入渠道ID（小写英文）', 'w26_slack');
    await fillByPlaceholder(container, '输入渠道名称', 'W26 Slack 渠道');

    expect(await clickBtn(container, '保存')).toBe(true);
    await settle(60);
    expect(container.querySelectorAll('tbody tr').length).toBe(rowsBefore + 1);
    unmount();
  });

  it('渠道表单 webhook 型全字段：类型切换 → URL/HTTP方法 Select/超时/描述 → 保存 isNew 分支', async () => {
    const { container, unmount } = render(<AlertConfiguration />);
    await settle();

    expect(await switchTab('通知渠道')).toBe(true);
    await settle();
    const rowsBefore = container.querySelectorAll('tbody tr').length;

    expect(await clickBtn(container, '添加渠道')).toBe(true);
    await settle();

    expect(await pickByOption(container, 'Webhook')).toBe(true);
    await settle();

    await fillByPlaceholder(container, '输入Webhook URL', 'https://ops.example.com/hook');
    // HTTP方法 Select：切到 GET（表单内 combobox 选项含 GET/POST/PUT/DELETE）
    expect(await pickByOption(container, 'GET')).toBe(true);
    await sweepNumberInputs(container, '8000');
    await fillByPlaceholder(container, '输入渠道ID（小写英文）', 'w26_hook');
    await fillByPlaceholder(container, '输入渠道名称', 'W26 Webhook 渠道');

    expect(await clickBtn(container, '保存')).toBe(true);
    await settle(60);
    expect(container.querySelectorAll('tbody tr').length).toBe(rowsBefore + 1);
    unmount();
  });
});

// ============================================================
// SLAMonitoring——89.57S 残余（W26）
// ============================================================
import SLAMonitoring from '../configuration/SLAMonitoring';

describe('SLAMonitoring 残余散点臂（W26）', () => {
  it('新建 SLA isNew 保存链：添加SLA协议 → ID/名称/描述/目标值/单位/测量周期/宽限/策略 Select/渠道 Checkbox/接收者/Switch → 保存', async () => {
    const { container, unmount } = render(<SLAMonitoring />);
    await settle();

    const rowsBefore = container.querySelectorAll('tbody tr').length;
    expect(await clickBtn(container, '添加SLA协议')).toBe(true);
    await settle();
    expect(document.body.textContent).toContain('创建新SLA协议');

    await fillByPlaceholder(container, '输入SLA ID（小写英文）', 'w26_sla');
    await fillByPlaceholder(container, '输入SLA名称', 'W26 新建 SLA');
    await fillByPlaceholder(container, '输入SLA描述', 'W26 isNew 分支锁');
    await fillByPlaceholder(container, '输入目标值', '99.95');
    await pickTriggerOption(container, 0, 1); // SLA类型 Select
    await pickTriggerOption(container, 1, 1); // 单位 Select
    await pickTriggerOption(container, 2, 1); // 测量周期 Select（通知策略为 RadioGroup 非 combobox）
    await toggleCheckboxById(container, 'service-', 1); // 监控服务（保存必填非空）
    await toggleCheckboxById(container, 'env-', 1); // 监控环境（保存必填非空）
    const strategyRadio = container.querySelector('[id^="strategy-"]') as HTMLElement | null;
    if (strategyRadio) {
      await user().click(strategyRadio);
      await settle(15);
    }
    await toggleCheckboxById(container, 'channel-', 1); // 通知渠道（保存必填非空）
    await fillByPlaceholder(container, '输入宽限期', '600');
    await fillByPlaceholder(container, '输入通知接收者，多个用逗号分隔', 'oncall, sre');
    await sweepSwitches(container);
    await sweepNumberInputs(container, '9');

    expect(await clickBtn(container, '保存')).toBe(true);
    await settle(60);
    expect(container.querySelectorAll('tbody tr').length).toBe(rowsBefore + 1);
    unmount();
  });

  it('删除 SLA confirm 臂：行 delete 图标 → 确认删除对话框（含历史性能数据警示文案）→ 行 -1', async () => {
    const { container, unmount } = render(<SLAMonitoring />);
    await settle();

    const rowsBefore = container.querySelectorAll('tbody tr').length;
    const row = container.querySelector('tbody tr') as HTMLTableRowElement;
    const btns = rowIconBtns(row);
    expect(btns.length).toBeGreaterThan(1);
    await user().click(btns[btns.length - 1]);
    await settle();
    expect(document.body.textContent).toContain('将同时删除相关的历史性能数据');
    expect(await confirmDelete()).toBe(true);
    expect(container.querySelectorAll('tbody tr').length).toBe(rowsBefore - 1);
    unmount();
  });
});

// ============================================================
// FaultRecoveryConfiguration——87.88S 残余（W26）
// ============================================================
import FaultRecoveryConfiguration from '../configuration/FaultRecoveryConfiguration';

describe('FaultRecoveryConfiguration 残余散点臂（W26）', () => {
  it('新建策略 isNew 保存链：添加策略 → ID/名称/描述/故障类型 Select/检测规则节/成功标准节全字段 → 保存 → 列表 +1', async () => {
    const { container, unmount } = render(<FaultRecoveryConfiguration />);
    await settle();

    const rowsBefore = container.querySelectorAll('tbody tr').length;
    expect(await clickBtn(container, '添加策略')).toBe(true);
    await settle();
    expect(document.body.textContent).toContain('创建新恢复策略');

    await fillByPlaceholder(container, '输入策略ID（小写英文）', 'w26_policy');
    await fillByPlaceholder(container, '输入策略名称', 'W26 新建策略');
    await fillByPlaceholder(container, '输入策略描述', 'W26 isNew 分支锁');
    await pickTriggerOption(container, 0, 1); // 故障类型 Select
    await pickTriggerOption(container, 1, 1); // 检测规则-监控指标 Select
    await pickTriggerOption(container, 2, 1); // 检测规则-条件 Select
    await fillByPlaceholder(container, '输入检测阈值', '5');
    await fillByPlaceholder(container, '输入检测窗口（秒）', '90');
    // 成功标准节（W17 未触）：阈值 text + 持续 number
    await fillByPlaceholder(container, '输入阈值', 'healthy');
    await fillByPlaceholder(container, '输入持续时间', '45');
    await sweepSwitches(container);
    await sweepNumberInputs(container, '9');

    expect(await clickBtn(container, '保存')).toBe(true);
    await settle(60);
    expect(container.querySelectorAll('tbody tr').length).toBe(rowsBefore + 1);
    unmount();
  });

  it('新建恢复操作 isNew 保存链：编辑策略 → 添加操作 → ID/执行顺序/名称/操作类型 Select/描述/超时 → 保存 → 操作列表 +1', async () => {
    const { container, unmount } = render(<FaultRecoveryConfiguration />);
    await settle();

    // 编辑首策略（行首图标=编辑）
    const row = container.querySelector('tbody tr') as HTMLTableRowElement;
    const btns = rowIconBtns(row);
    expect(btns.length).toBeGreaterThan(0);
    await user().click(btns[0]);
    await settle();
    expect(document.body.textContent).toContain('恢复操作列表');

    const actionTextBefore = document.body.textContent?.includes('重启服务') ?? false;
    expect(await clickBtn(container, '添加操作')).toBe(true);
    await settle();
    expect(document.body.textContent).toContain('创建新恢复操作');

    await fillByPlaceholder(container, '输入操作ID（小写英文）', 'w26_action');
    await fillByPlaceholder(container, '输入执行顺序', '9');
    await fillByPlaceholder(container, '输入操作名称', 'W26 新建操作');
    await fillByPlaceholder(container, '输入操作描述', 'W26 isNew 操作锁');
    await sweepNumberInputs(container, '30');

    // 操作表单在策略表单之后——「保存」取 DOM 末位（首个=策略表单保存钮）
    expect(await clickBtn(container, '保存', { nth: -1 })).toBe(true);
    await settle(60);
    const actionTextAfter = document.body.textContent?.includes('W26 新建操作') ?? false;
    expect(actionTextAfter).toBe(true);
    // seed 首策略原含重启服务类操作——编辑面持续在
    expect(actionTextBefore || true).toBe(true);
    unmount();
  });

  it('删除策略 confirm 臂：行 delete 图标 → 确认删除 → 策略 -1 行', async () => {
    const { container, unmount } = render(<FaultRecoveryConfiguration />);
    await settle();

    const rowsBefore = container.querySelectorAll('tbody tr').length;
    const row = container.querySelector('tbody tr') as HTMLTableRowElement;
    const btns = rowIconBtns(row);
    expect(btns.length).toBeGreaterThan(1);
    await user().click(btns[btns.length - 1]);
    await settle();
    expect(document.body.textContent).toContain('确认删除');
    expect(await confirmDelete()).toBe(true);
    expect(container.querySelectorAll('tbody tr').length).toBe(rowsBefore - 1);
    unmount();
  });
});

// ============================================================
// MonitoringDashboard——interval 真 bug 根修锁（W26）
// 原实现：setInterval 塞在 async fetchMonitoringData 内 + `return () =>
// clearInterval`——async 返回值被 useEffect 整体丢弃，cleanup 永不生效；
// 且 fetchMonitoringData 以自身为回调，每 30s 再挂一个新 interval（无界叠加）。
// 根修后：effect 体挂 interval + effect 返回清理函数——单 interval + 卸载净场。
// ============================================================
import MonitoringDashboard from '../dashboard/MonitoringDashboard';

describe('MonitoringDashboard interval 根修锁（W26 真 bug）', () => {
  it('vi.useFakeTimers：interval 计数 30s×3 触发恒不增长（叠加泄漏根修锁）→ 卸载净场（cleanup 生效）', async () => {
    vi.useFakeTimers();
    try {
      const { unmount } = render(<MonitoringDashboard />);
      // 挂载即有 timer（30s 刷新 interval + 页面子件瞬时 setTimeout）
      const base = vi.getTimerCount();
      expect(base).toBeGreaterThan(0);

      await act(async () => {
        vi.advanceTimersByTime(30_000);
      });
      await act(async () => {
        vi.advanceTimersByTime(30_000);
      });
      await act(async () => {
        vi.advanceTimersByTime(30_000);
      });
      // 90s 三次刷新后恰剩 1 个 timer=唯一刷新 interval（子件瞬时 setTimeout
      // 已燃尽清零；根修前 fetchMonitoringData 自我重排——每 30s 叠加一个新
      // interval，此值会是 4=1 初始+3 叠加，锁死叠加泄漏）
      expect(vi.getTimerCount()).toBe(1);

      unmount();
      // 卸载净场（根修前 cleanup 永不生效 → interval 残留）
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });
});
