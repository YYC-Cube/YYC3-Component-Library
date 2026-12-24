// ============================================================
// YYC³ · @yyc3/ai 批次③ W17 · monitoring 配置四件深臂余量
// （W16 输入清单：SLAMonitoring 63S / AutoRemediation 54S /
//   FaultRecoveryConfiguration 47S / AlertConfiguration 46S——
//   W13 表单链已驱「新建默认值」路径，本轮散点深臂=编辑对话框
//   逐字段 onChange/onValueChange/onCheckedChange 全开 +
//   性能详情带历史图表臂 + 服务筛选 + 执行详情空态）
// 手法（全量复用）：W13 表单链 helpers（clickBtn/fillByPlaceholder/
//   pickByOption/rowIconBtns/switchTab）+ W14 表单 sweep 推广：
//   sweepNumberInputs（表单内 number input 全 onChange——逐字段
//   placeholder 断言面的替代锚）/ sweepSwitches（switch 开关双臂）
//   / pickTriggerOption（按触发器序号+选项序号挑 Radix Select——
//   选项文本无关位）。
// 结构性登记（如实登记，非硬凑）：
//  · SLAMonitoring：YAxis error_rate 分支（历史数据仅挂
//    sla_api_uptime——error_rate SLA 详情恒空数据不可构造）/
//    Bar fill 回调（recharts 不调用函数值 fill）/ loadSLAConfig·
//    handleSave·handleDelete catch（服务调用全注释——try 体无 throw 源）/
//    formatTime×FaultRecovery（无调用点全死）/ getServiceInfo·
//    getServiceStatusColor('unhealthy'|default)（seed 无 unhealthy 服务）
// ============================================================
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

async function settle(ms = 50) {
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
    // Radix 遮罩 pointer-events 残留（Select content 未净场）——fireEvent 直驱
    fireEvent.click(target);
  }
  await settle(30);
  return true;
}

async function fillByPlaceholder(root: ParentNode, placeholder: string, value: string, nth = 0): Promise<boolean> {
  const els = Array.from(
    root.querySelectorAll(`input[placeholder="${placeholder}"], textarea[placeholder="${placeholder}"]`),
  ) as Array<HTMLInputElement | HTMLTextAreaElement>;
  const el = nth < 0 ? els[els.length + nth] : els[nth];
  if (!el || el.hasAttribute('disabled')) return false;
  fireEvent.change(el, { target: { value } });
  await settle(15);
  return true;
}

async function pickByOption(root: HTMLElement | Document, optionText: string, nth = 0): Promise<boolean> {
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
    if (options.length > nth) {
      await user().click(options[nth]);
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

/** 按触发器序号 + 选项序号挑 Radix Select（W17 推广：选项文本无关位） */
async function pickTriggerOption(root: HTMLElement | Document, triggerIdx: number, optionIdx: number): Promise<boolean> {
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

/** 表单内全部 number input 逐个 change（W17 sweep 推广——逐字段 placeholder 断言的替代锚） */
async function sweepNumberInputs(root: HTMLElement, value = '9'): Promise<number> {
  const inputs = Array.from(root.querySelectorAll('input[type="number"]')) as HTMLInputElement[];
  let n = 0;
  for (const el of inputs) {
    if (el.hasAttribute('disabled')) continue;
    await act(async () => {
      fireEvent.change(el, { target: { value } });
    });
    n += 1;
    await settle(10);
  }
  return n;
}

/** 表单内全部 switch 开关双臂（开→关） */
async function sweepSwitches(root: HTMLElement): Promise<number> {
  const switches = Array.from(root.querySelectorAll('button[role="switch"], [role="switch"]')) as HTMLElement[];
  for (const el of switches) {
    await user().click(el);
    await settle(15);
    await user().click(el);
    await settle(15);
  }
  return switches.length;
}

/** checkbox 按前缀 id 连点 n 次（SLA seed 协议勾选态恒 checked——2 连点 =
 *  remove→add 净效 checked；新建表单空选 3 连点 = add/remove/add 净效 checked） */
async function toggleCheckboxById(root: HTMLElement, idPrefix: string, times = 2): Promise<boolean> {
  const el = root.querySelector(`button[id^="${idPrefix}"], [id^="${idPrefix}"]`) as HTMLElement | null;
  if (!el) return false;
  for (let i = 0; i < times; i += 1) {
    await user().click(el);
    await settle(15);
  }
  return true;
}

function rowIconBtns(row: HTMLTableRowElement): HTMLButtonElement[] {
  return Array.from(row.querySelectorAll('button')).filter(
    (b) => b.querySelector('svg') && (b.textContent ?? '').trim() === '',
  );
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
// SLAMonitoring——63S 深臂（编辑对话框逐字段 + 性能详情带历史 + 空态）
// ============================================================
import SLAMonitoring from '../configuration/SLAMonitoring';

describe('SLAMonitoring 深臂（W17）', () => {
  it('编辑对话框逐字段全开：SLA 类型五档 switch + 单位/测量周期 Select + 服务/环境/渠道/修复操作复选 add-remove + 端点/接收者 + 策略 Radio + Switch + 保存链', async () => {
    const { container } = render(<SLAMonitoring />);
    await settle(60);
    const row = Array.from(container.querySelectorAll('tr')).find((tr) =>
      (tr.textContent ?? '').includes('API服务可用性SLA'),
    );
    expect(row).toBeTruthy();
    await user().click(rowIconBtns(row!)[1]); // Edit（[0]=性能视图 [2]=Trash）
    await settle(40);
    expect(container.textContent).toContain('编辑SLA协议');

    // ── SLA 类型五档（每档 defaultUnit/defaultValue switch 臂）──
    // 注意：选错误率/吞吐量会改写目标值 input——先跑类型档，再回填目标值
    expect(await pickTriggerOption(container, 0, 0)).toBe(true); // 服务可用性（uptime）
    expect(await pickTriggerOption(container, 0, 1)).toBe(true); // 响应时间（response_time→ms/200）
    expect(await pickTriggerOption(container, 0, 2)).toBe(true); // 错误率（error_rate→0.1）
    expect(await pickTriggerOption(container, 0, 3)).toBe(true); // 吞吐量（throughput→1000）
    expect(await pickTriggerOption(container, 0, 4)).toBe(true); // 自定义（custom→0）
    // 单位 Select（trigger #1）——onValueChange 直驱臂
    expect(await pickTriggerOption(container, 1, 1)).toBe(true);
    await fillByPlaceholder(container, '输入目标值', '99.95');

    // ── 监控范围复选：服务 + 环境 add/remove/add（守卫执行 + splice 双臂）──
    expect(await toggleCheckboxById(container, 'service-')).toBe(true);
    expect(await toggleCheckboxById(container, 'env-')).toBe(true);
    // 监控端点（逗号分隔 split-map-filter 链）
    const endpointsInput = Array.from(container.querySelectorAll('input')).find((i) =>
      (i.placeholder ?? '').includes('端点'),
    );
    if (endpointsInput) {
      await act(async () => {
        fireEvent.change(endpointsInput, { target: { value: '/api/v1, /api/v2, , /health' } });
      });
      await settle(15);
    }

    // ── 测量周期 Select（文本锚挑「每月」——触发器序号易受渲染顺序漂移）──
    expect(await pickByOption(container, '每月')).toBe(true);

    // ── 通知策略 Radio（seed 协议 both 态——点第二枚（仅恢复时通知）保证变更臂）──
    const radios = Array.from(
      container.querySelectorAll('[id^="strategy-"]'),
    ) as HTMLElement[];
    expect(radios.length).toBeGreaterThanOrEqual(2);
    await user().click(radios[1]);
    await settle(15);
    // ── 通知渠道复选 add/remove/add ──
    expect(await toggleCheckboxById(container, 'channel-')).toBe(true);
    // ── 通知接收者（split-map-filter 链）──
    await fillByPlaceholder(container, '输入通知接收者，多个用逗号分隔', 'w17@example.com, ops@example.com');
    // ── 自动修复操作复选 add/remove/add ──
    expect(await toggleCheckboxById(container, 'action-')).toBe(true);
    // ── 启用 Switch 双臂（表单内全部 switch 开→关）──
    await sweepSwitches(container);

    await clickBtn(container, '保存');
    await settle(30);
    expect(container.textContent).toContain('保存成功');
    await settle(3200);
  }, 20000);

  it('性能详情带历史图表臂：API服务可用性SLA（4 条历史）→ 域计算箭头/sort/map 链 + 空态（未选协议→返回SLA列表钮）', async () => {
    const { container } = render(<SLAMonitoring />);
    await settle(60);
    // 行内性能视图钮（[0]）→ sla_api_uptime 有 4 条 slaPerformanceHistory
    const row = Array.from(container.querySelectorAll('tr')).find((tr) =>
      (tr.textContent ?? '').includes('API服务可用性SLA'),
    );
    await user().click(rowIconBtns(row!)[0]);
    await settle(80);
    expect(container.textContent).toContain('性能分析');
    expect(container.textContent).toContain('目标');
    expect(container.textContent).toContain('总体达成率');
    // 返回列表按钮（详情头部 setActiveTab('agreements')）
    await clickBtn(container, '返回列表');
    await settle(30);

  }, 15000);

  it('性能分析空态：未选协议直达页签（selectedSLAId=null → 请选择SLA协议 + 返回SLA列表钮）', async () => {
    // 返回列表仅切 activeTab 不清 selectedSLAId——空态须净渲染直达页签
    const { container } = render(<SLAMonitoring />);
    await settle(60);
    expect(await switchTab('性能分析')).toBe(true);
    expect(container.textContent).toContain('请选择SLA协议');
    await clickBtn(container, '返回SLA列表');
    await settle(30);
    expect(container.textContent).toContain('SLA协议管理');
  }, 15000);
});

// ============================================================
// AutoRemediation——54S 深臂（六型参数编辑器 + 服务筛选 + 执行详情空态）
// ============================================================
import AutoRemediation from '../remediation/AutoRemediation';

describe('AutoRemediation 深臂（W17）', () => {
  it('创建表单六型参数链：restart/scale/cache/failover/run_script/custom 逐型切换 + 服务名 Select + JSON 参数 try-parse 链 + 审批/启用 Switch + 保存', async () => {
    const { container } = render(<AutoRemediation />);
    await settle(60);
    await clickBtn(container, '添加修复操作');
    expect(container.textContent).toContain('创建新修复操作');
    await fillByPlaceholder(container, '输入操作ID（小写英文）', 'action_w17_deep');
    await fillByPlaceholder(container, '输入操作名称', 'W17深驱操作');
    await fillByPlaceholder(container, '输入操作描述', 'W17 深驱六型参数链');

    // ── restart_service：serviceName Select + 重启参数 number sweep ──
    expect(await pickTriggerOption(container, 0, 1)).toBe(true); // 服务扩容? 先落 restart→再逐型
    // 回落 restart：直接按选项文本逐型挑（类型 Select 是首枚 combobox）
    expect(await pickByOption(container, '重启服务')).toBe(true);
    expect(await pickByOption(container, 'api-gateway')).toBe(true);
    await sweepNumberInputs(container);

    // ── scale_service：serviceName + min/max/scaleUpBy/coolDown ──
    expect(await pickByOption(container, '服务扩容')).toBe(true);
    expect(await pickByOption(container, 'payment-service')).toBe(true);
    await sweepNumberInputs(container);

    // ── clear_cache：serviceName（cache|api 过滤臂 SelectItem 渲染）+ cacheType + batchSize ──
    expect(await pickByOption(container, '清除缓存')).toBe(true);
    expect(await pickByOption(container, 'cache-service')).toBe(true);
    expect(await pickByOption(container, '数据缓存')).toBe(true);
    await sweepNumberInputs(container);

    // ── failover：primaryGroup/backupGroup/healthCheckTimeout + serviceName ──
    expect(await pickByOption(container, '故障转移')).toBe(true);
    expect(await pickByOption(container, 'db-primary')).toBe(true);
    await fillByPlaceholder(container, '输入主服务组名称', 'rg-primary-w17');
    await fillByPlaceholder(container, '输入备用服务组名称', 'rg-backup-w17');
    await sweepNumberInputs(container);

    // ── run_script：scriptPath/arguments/user ──
    expect(await pickByOption(container, '执行脚本')).toBe(true);
    await fillByPlaceholder(container, '输入脚本路径', '/opt/scripts/w17-heal.sh');
    await fillByPlaceholder(container, '输入脚本参数', '--force --dry-run');
    await fillByPlaceholder(container, '输入执行用户', 'w17-operator');

    // ── custom：JSON 参数 try-parse 真臂（合法 + 非法 + 复位合法）──
    expect(await pickByOption(container, '自定义操作')).toBe(true);
    await fillByPlaceholder(container, '输入JSON格式的参数', '{"w17": true, "level": 2}');
    await settle(20);
    await fillByPlaceholder(container, '输入JSON格式的参数', '{"broken":');
    await settle(20);
    await fillByPlaceholder(container, '输入JSON格式的参数', '{"final": "ok"}');

    // ── 审批/启用 Switch 双臂 + 执行超时/重试 sweep ──
    await sweepSwitches(container);
    await sweepNumberInputs(container, '120');

    await clickBtn(container, '保存');
    await settle(30);
    expect(container.textContent).toContain('保存成功');
    expect(container.textContent).toContain('W17深驱操作');
    await settle(3200);
  }, 30000);

  it('取消臂 + 服务类型筛选双臂 + 执行详情空态/返回双臂', async () => {
    const { container } = render(<AutoRemediation />);
    await settle(60);
    // ── 取消臂（handleCancelEdit → setEditingAction(null)）──
    await clickBtn(container, '添加修复操作');
    expect(container.textContent).toContain('创建新修复操作');
    await clickBtn(container, '取消');
    await settle(20);
    expect(container.textContent).not.toContain('创建新修复操作');

    // ── 服务状态页签：类型筛选 Select（api → 所有类型=null 双臂）──
    expect(await switchTab('服务状态')).toBe(true);
    expect(container.textContent).toContain('服务监控状态');
    expect(await pickByOption(container, '数据库')).toBe(true);
    await settle(30);
    expect(container.textContent).toContain('db-primary');
    expect(await pickByOption(container, '所有类型')).toBe(true);
    await settle(30);

    // ── 执行详情空态（页签直达，无选中 → 无执行记录 + 返回历史列表钮）──
    expect(await switchTab('执行详情')).toBe(true);
    expect(container.textContent).toContain('无执行记录');
    await clickBtn(container, '返回历史列表');
    await settle(30);
    expect(container.textContent).toContain('执行历史');

    // ── 详情真臂 → 返回历史列表（详情头部钮 setActiveTab('history')）──
    const detailBtns = Array.from(container.querySelectorAll('button')).filter((b) =>
      (b.textContent ?? '').includes('查看详情'),
    );
    expect(detailBtns.length).toBeGreaterThan(0);
    await user().click(detailBtns[0]);
    await settle(40);
    expect(container.textContent).toContain('执行详情');
    expect(container.textContent).toContain('基本信息');
    await clickBtn(container, '返回历史列表');
    await settle(30);
    expect(container.textContent).toContain('操作名称');
  }, 15000);
});

// ============================================================
// FaultRecoveryConfiguration——47S 深臂（策略编辑全字段 + 恢复操作编辑 + 删除对话框取消）
// ============================================================
import FaultRecoveryConfiguration from '../configuration/FaultRecoveryConfiguration';

describe('FaultRecoveryConfiguration 深臂（W17）', () => {
  it('策略编辑全字段：故障类型/检测规则两 Select×2/阈值×2/持续×2 sweep + 自动执行/启用 Switch + 取消三态复位', async () => {
    const { container } = render(<FaultRecoveryConfiguration />);
    await settle(60);
    const row = Array.from(container.querySelectorAll('tr')).find((tr) =>
      (tr.textContent ?? '').includes('服务不可用恢复策略'),
    );
    expect(row).toBeTruthy();
    await user().click(rowIconBtns(row!)[0]);
    await settle(40);
    expect(container.textContent).toContain('编辑恢复策略');

    // 故障类型 Select（trigger #0）→ 高延迟档
    expect(await pickByOption(container, '高延迟')).toBe(true);
    // 检测规则 metric/condition Select（trigger #1/#2）+ 成功标准 metric/condition（#3/#4）
    expect(await pickTriggerOption(container, 1, 2)).toBe(true);
    expect(await pickTriggerOption(container, 2, 3)).toBe(true);
    expect(await pickTriggerOption(container, 3, 1)).toBe(true);
    expect(await pickTriggerOption(container, 4, 2)).toBe(true);
    // 检测/成功标准阈值+持续时间全 sweep（全部 number input onChange）
    await sweepNumberInputs(container, '45');
    // 文本输入 sweep（检测阈值/检测窗口等既有 placeholder 面）——阈值域改写安全
    await fillByPlaceholder(container, '输入检测阈值', '6', 0);
    await fillByPlaceholder(container, '输入检测窗口（秒）', '120', 0);
    await fillByPlaceholder(container, '输入阈值', '9', -1);
    await fillByPlaceholder(container, '输入持续时间', '90', -1);
    // 自动执行 + 启用 Switch 双臂
    await sweepSwitches(container);

    // ── 取消臂（handleCancelEdit 三态复位 setEditingPolicy/Action/SelectedPolicyId）──
    await clickBtn(container, '取消');
    await settle(20);
    expect(container.textContent).not.toContain('编辑恢复策略');
  }, 15000);

  it('恢复操作编辑链：嵌套表单执行顺序/超时/重试 sweep + 操作类型 Select + JSON 参数 + 操作取消钮 + 删除对话框取消臂', async () => {
    const { container } = render(<FaultRecoveryConfiguration />);
    await settle(60);
    const row = Array.from(container.querySelectorAll('tr')).find((tr) =>
      (tr.textContent ?? '').includes('高错误率恢复策略'),
    );
    await user().click(rowIconBtns(row!)[0]);
    await settle(40);
    expect(container.textContent).toContain('编辑恢复策略');
    expect(container.textContent).toContain('恢复操作列表');

    // ── 编辑已有操作（日志分析块 Edit 钮）──
    const actionBlock = Array.from(container.querySelectorAll('div.p-4')).find((d) =>
      (d.textContent ?? '').includes('日志分析'),
    );
    expect(actionBlock).toBeTruthy();
    const editBtn = actionBlock!.querySelector('button');
    await user().click(editBtn!);
    await settle(40);
    expect(container.textContent).toContain('编辑恢复操作');

    // 操作类型 Select（recoveryOperations 档）——pickByOption 命中操作类型域
    expect(await pickByOption(container, '回滚部署')).toBe(true);
    // 执行顺序/超时/重试次数/重试延迟 number sweep
    await sweepNumberInputs(container, '77');
    // JSON 参数 textarea（try-parse 链：合法 + 非法）
    await fillByPlaceholder(container, '输入JSON参数', '{"w17": "policy"}');
    await settle(20);
    await fillByPlaceholder(container, '输入JSON参数', '{"oops"');
    await settle(20);
    await fillByPlaceholder(container, '输入JSON参数', '{"healed": 1}');

    // ── 操作表单取消钮（1156 setEditingAction(null)——嵌套表单末位取消）──
    await clickBtn(container, '取消', { nth: -1 });
    await settle(20);
    expect(container.textContent).toContain('恢复操作列表');

    // ── 删除对话框取消臂（AlertDialogCancel）—— Trash 策略行 → 取消 ──
    const findPolicyRow = () =>
      Array.from(container.querySelectorAll('tr')).find((tr) =>
        (tr.textContent ?? '').includes('数据库性能下降恢复策略'),
      );
    await user().click(rowIconBtns(findPolicyRow()!)[1]);
    await settle(30);
    expect(document.body.textContent).toContain('确定要删除此配置项吗');
    await clickBtn(document.body as HTMLElement, '取消');
    await settle(30);
    expect(findPolicyRow()).toBeTruthy();
  }, 15000);
});

// ============================================================
// AlertConfiguration——46S 深臂（规则 Select/时长/冷却/启用 + formatTime 双臂 + 渠道字段链）
// ============================================================
import AlertConfiguration from '../configuration/AlertConfiguration';

describe('AlertConfiguration 深臂（W17）', () => {
  it('规则表单深驱：metric/condition/severity Select + 持续 45→45秒 + 冷却 sweep + 启用 Switch + 4000→1小时6分（formatTime 双臂）', async () => {
    const { container } = render(<AlertConfiguration />);
    await settle(60);
    await clickBtn(container, '添加规则');
    expect(container.textContent).toContain('创建新告警规则');
    await fillByPlaceholder(container, '输入规则ID（小写英文）', 'rule_w17_deep');
    await fillByPlaceholder(container, '输入规则名称', 'W17深驱规则');
    // 监控指标 Select → 内存使用率；条件 Select → 小于；严重级别 Select → 信息
    expect(await pickByOption(container, '内存使用率')).toBe(true);
    expect(await pickByOption(container, '小于')).toBe(true);
    expect(await pickByOption(container, '信息')).toBe(true);
    await fillByPlaceholder(container, '输入阈值', '80');
    await fillByPlaceholder(container, '输入持续时间', '45'); // <60 → 「45秒」
    await fillByPlaceholder(container, '输入冷却期', '4000'); // >3600 → 「1小时6分」
    // 通知渠道复选（保存门 notifyChannels 非空）——勾选第一枚
    const chCb = container.querySelector('button[id^="channel-"]') as HTMLElement | null;
    expect(chCb).toBeTruthy();
    await user().click(chCb!);
    await settle(15);
    // 启用规则 Switch 双臂
    await sweepSwitches(container);
    await clickBtn(container, '保存');
    await settle(30);
    expect(container.textContent).toContain('保存成功');

    // formatTime <60 臂：新行持续时阑渲染「45秒」
    const row45 = () =>
      Array.from(container.querySelectorAll('tr')).find((tr) => (tr.textContent ?? '').includes('W17深驱规则'));
    expect(row45()).toBeTruthy();
    expect(row45()!.textContent).toContain('45秒');

    // ── 编辑该规则：duration 改 4000 → 行渲染「1小时6分」（formatTime ≥3600 臂）──
    await user().click(rowIconBtns(row45()!)[0]);
    await settle(40);
    expect(container.textContent).toContain('编辑告警规则');
    await fillByPlaceholder(container, '输入持续时间', '4000');
    await clickBtn(container, '保存');
    await settle(30);
    expect(container.textContent).toContain('1小时6分');
    await settle(3200);
  }, 20000);

  it('渠道表单深驱：email 端口/密码/TLS Switch + slack 用户名/图标 + webhook 启用/描述 + 保存链', async () => {
    const { container } = render(<AlertConfiguration />);
    await settle(60);
    await switchTab('通知渠道');
    expect(container.textContent).toContain('通知渠道管理');

    // ── email 渠道：端口/密码/TLS ──
    const emailRow = () =>
      Array.from(container.querySelectorAll('tr')).find((tr) =>
        (tr.textContent ?? '').includes('邮件通知'),
      );
    expect(emailRow()).toBeTruthy();
    await user().click(rowIconBtns(emailRow()!)[0]);
    await settle(40);
    await fillByPlaceholder(container, '输入端口号', '465');
    await fillByPlaceholder(container, '输入SMTP密码', 'w17-secret');
    await sweepSwitches(container);
    await clickBtn(container, '保存');
    await settle(30);
    expect(container.textContent).toContain('保存成功');

    // ── slack 渠道：用户名/图标表情 ──
    const slackRow = () =>
      Array.from(container.querySelectorAll('tr')).find((tr) =>
        (tr.textContent ?? '').includes('Slack通知'),
      );
    await user().click(rowIconBtns(slackRow()!)[0]);
    await settle(40);
    await fillByPlaceholder(container, '输入机器人用户名', 'w17-bot');
    await fillByPlaceholder(container, '输入图标表情', ':w17:');
    await clickBtn(container, '保存');
    await settle(30);

    // ── webhook 渠道：启用 Switch + 描述 ──
    const webhookRow = () =>
      Array.from(container.querySelectorAll('tr')).find((tr) =>
        (tr.textContent ?? '').includes('Webhook通知'),
      );
    await user().click(rowIconBtns(webhookRow()!)[0]);
    await settle(40);
    await sweepSwitches(container);
    await fillByPlaceholder(container, '输入渠道描述', 'W17 webhook 深驱描述');
    await clickBtn(container, '保存');
    await settle(30);
    expect(container.textContent).toContain('保存成功');
    await settle(3200);
  }, 20000);
});
