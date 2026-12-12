/**
 * @file monitoring-w13-deep.test.tsx
 * @description W13 monitoring 深交互臂主攻（W11 首采渲染层后余量 737S）——
 *   五件深驱：配置表单提交链（新建/编辑/取消三臂）/告警规则与通知渠道
 *   增删链（AlertDialog 取消+确认双臂）/SLA 协议表单链/恢复策略与
 *   恢复操作嵌套链（T-bug-16 删除误路由修复锁）/自动修复操作增删+
 *   执行详情跳转链/SLAMonitor 实时度量更新定时链。
 * 断链共享桩约束（W2-W12 登记）：'@/components/ui/*' → packages/ui 真实现。
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-12
 * @updated 2026-12-12
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, monitoring, deep-interaction, form-chain, w13
 */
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

/** 按可见文本点按钮（trim 精确匹配优先，含匹配回落；nth<0 = 从末尾数——嵌套表单多保存钮场景） */
async function clickBtn(root: HTMLElement, text: string, opts?: { exact?: boolean; nth?: number }): Promise<boolean> {
  const exact = opts?.exact ?? true;
  const nth = opts?.nth ?? 0;
  const btns = Array.from(root.querySelectorAll('button'));
  const matches = exact
    ? btns.filter((b) => (b.textContent ?? '').trim() === text)
    : btns.filter((b) => (b.textContent ?? '').includes(text));
  const target = nth < 0 ? matches[matches.length + nth] : matches[nth];
  if (!target || target.hasAttribute('disabled')) return false;
  await user().click(target);
  await settle(30);
  return true;
}

/** 按 placeholder 填充输入框（受控变更——值必须与现值不同） */
async function fillByPlaceholder(root: ParentNode, placeholder: string, value: string): Promise<boolean> {
  const el = root.querySelector(`input[placeholder="${placeholder}"], textarea[placeholder="${placeholder}"]`) as
    | HTMLInputElement
    | HTMLTextAreaElement
    | null;
  if (!el || el.hasAttribute('disabled')) return false;
  fireEvent.change(el, { target: { value } });
  await settle(15);
  return true;
}

/** Radix Select 逐触发器挑选项（W7 pickByOption 同款 + pointer-events 守卫） */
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
      return true;
    }
    await user().keyboard('{Escape}');
    await settle(20);
  }
  return false;
}

/** 行内 icon 钮（svg + 无文本）——nth: 0=Edit 1=Trash */
function rowIconBtns(row: HTMLTableRowElement): HTMLButtonElement[] {
  return Array.from(row.querySelectorAll('button')).filter(
    (b) => b.querySelector('svg') && (b.textContent ?? '').trim() === '',
  );
}

/** 页签切换（Radix mouseDown+click 双事件） */
async function switchTab(tabText: string) {
  const tab = screen.queryAllByRole('tab').find((t) => (t.textContent ?? '').includes(tabText));
  if (!tab) return false;
  fireEvent.mouseDown(tab);
  await user().click(tab);
  await settle(40);
  return true;
}

// ============================================================
// AlertConfiguration（rules/channels 双页签表单提交链）
// ============================================================
import AlertConfiguration from '../configuration/AlertConfiguration';

describe('AlertConfiguration 深交互链（W13）', () => {
  it('规则创建链：添加规则 → 表单字段填充 → 渠道复选勾选 → 保存 → 新行落表 + 保存成功横幅 + 取消臂', async () => {
    const { container } = render(<AlertConfiguration />);
    await settle(60);

    // ── 创建新规则（isNew 臂：handleCreateRule）──
    await clickBtn(container, '添加规则');
    expect(container.textContent).toContain('创建新告警规则');
    await fillByPlaceholder(container, '输入规则ID（小写英文）', 'rule_w13_deep');
    await fillByPlaceholder(container, '输入规则名称', 'W13深驱规则');
    await fillByPlaceholder(container, '输入规则描述', 'W13 深驱创建链描述');
    await fillByPlaceholder(container, '输入阈值', '75');
    // 渠道复选：勾选（add 臂）→ 取消勾选（remove 臂）→ 再勾选
    const checkboxes = container.querySelectorAll('button[role="checkbox"]');
    expect(checkboxes.length).toBeGreaterThanOrEqual(3);
    await user().click(checkboxes[0] as HTMLElement);
    await settle(15);
    await user().click(checkboxes[0] as HTMLElement);
    await settle(15);
    await user().click(checkboxes[0] as HTMLElement);
    await settle(15);
    // 接收者/标签（逗号分隔 split-map-filter 链）
    await fillByPlaceholder(container, '输入通知接收者，多个用逗号分隔', 'w13@example.com, ops@example.com');
    await fillByPlaceholder(container, '输入标签，多个用逗号分隔', 'w13, deep');
    await clickBtn(container, '保存');
    await settle(30);
    // 保存成功横幅（setSaveSuccess(true)）+ 新规则落表
    expect(container.textContent).toContain('保存成功');
    expect(container.textContent).toContain('W13深驱规则');

    // ── 取消臂：再开创建表单 → 取消关闭 ──
    await clickBtn(container, '添加规则');
    expect(container.textContent).toContain('创建新告警规则');
    await clickBtn(container, '取消');
    await settle(20);
    expect(container.textContent).not.toContain('创建新告警规则');
    // 二次保存成功后 3s 横幅清除（setTimeout 链）——真实定时器等 3.2s
    await settle(3200);
  }, 15000);

  it('规则编辑链：行内 Edit → 表单预填（编辑告警规则）→ 改名 → 保存 → 行内更新', async () => {
    const { container } = render(<AlertConfiguration />);
    await settle(60);
    const row = Array.from(container.querySelectorAll('tr')).find((tr) =>
      (tr.textContent ?? '').includes('CPU使用率过高告警'),
    );
    expect(row).toBeTruthy();
    const iconBtns = rowIconBtns(row!);
    expect(iconBtns.length).toBe(2);
    await user().click(iconBtns[0]); // Edit
    await settle(40);
    expect(container.textContent).toContain('编辑告警规则');
    expect(container.textContent).toContain('CPU使用率过高告警');
    // 改名（编辑模式 ID input disabled——守卫 fillByPlaceholder 跳过）
    await fillByPlaceholder(container, '输入规则名称', 'CPU使用率过高告警-W13改');
    await clickBtn(container, '保存');
    await settle(30);
    expect(container.textContent).toContain('保存成功');
    expect(container.textContent).toContain('CPU使用率过高告警-W13改');
  });

  it('规则删除链：Trash → AlertDialog 取消臂（行保留）→ Trash → 确认删除臂（行移除）', async () => {
    const { container } = render(<AlertConfiguration />);
    await settle(60);
    const findRow = () =>
      Array.from(container.querySelectorAll('tr')).find((tr) =>
        (tr.textContent ?? '').includes('API响应时间过长告警'),
      );
    // ── 第一次：取消 ──
    await user().click(rowIconBtns(findRow()!)[1]); // Trash
    await settle(30);
    expect(document.body.textContent).toContain('确定要删除此告警规则吗');
    await clickBtn(document.body as HTMLElement, '取消');
    await settle(30);
    expect(findRow()).toBeTruthy();
    // ── 第二次：确认删除（handleDeleteRule 真臂）──
    await user().click(rowIconBtns(findRow()!)[1]);
    await settle(30);
    await clickBtn(document.body as HTMLElement, '确认删除');
    await settle(40);
    expect(findRow()).toBeUndefined();
    expect(container.textContent).toContain('保存成功');
    await settle(3200);
  }, 15000);

  it('渠道链：创建（email 默认配置臂）→ 编辑 email/slack/webhook 三型配置字段 → sms 默认臂 → 删除渠道臂', async () => {
    const { container } = render(<AlertConfiguration />);
    await settle(60);
    await switchTab('通知渠道');
    expect(container.textContent).toContain('通知渠道管理');

    // ── 创建渠道（type=email 默认臂：SMTP 配置字段渲染）──
    await clickBtn(container, '添加渠道');
    expect(container.textContent).toContain('创建新通知渠道');
    expect(container.textContent).toContain('SMTP服务器');
    await fillByPlaceholder(container, '输入渠道ID（小写英文）', 'channel_w13');
    await fillByPlaceholder(container, '输入渠道名称', 'W13渠道');
    await fillByPlaceholder(container, '输入SMTP服务器地址', 'smtp.w13.example.com');
    await fillByPlaceholder(container, '输入SMTP用户名', 'w13-user');
    await fillByPlaceholder(container, '输入发件人地址', 'w13@example.com');
    await clickBtn(container, '保存');
    await settle(30);
    expect(container.textContent).toContain('保存成功');
    expect(container.textContent).toContain('W13渠道');

    // ── 编辑 slack 渠道（slack 配置字段臂）──
    const slackRow = Array.from(container.querySelectorAll('tr')).find((tr) =>
      (tr.textContent ?? '').includes('Slack通知'),
    );
    await user().click(rowIconBtns(slackRow!)[0]);
    await settle(40);
    expect(container.textContent).toContain('Webhook URL');
    await fillByPlaceholder(container, '输入Slack Webhook URL', 'https://hooks.slack.com/services/W13');
    await fillByPlaceholder(container, '输入Slack频道', '#w13-alerts');
    await clickBtn(container, '保存');
    await settle(30);

    // ── 编辑 webhook 渠道（webhook 配置字段臂 + HTTP 方法 Select）──
    const webhookRow = Array.from(container.querySelectorAll('tr')).find((tr) =>
      (tr.textContent ?? '').includes('Webhook通知'),
    );
    await user().click(rowIconBtns(webhookRow!)[0]);
    await settle(40);
    await fillByPlaceholder(container, '输入Webhook URL', 'https://api.w13.example.com/hooks');
    await pickByOption(container, 'PUT');
    await fillByPlaceholder(container, '输入超时时间', '8000');
    await clickBtn(container, '保存');
    await settle(30);

    // ── 创建 sms 型渠道（switch default 臂：配置将在保存后可用）──
    await clickBtn(container, '添加渠道');
    await settle(30);
    await pickByOption(container, '短信');
    await settle(40);
    expect(container.textContent).toContain('配置将在保存后可用');
    await fillByPlaceholder(container, '输入渠道ID（小写英文）', 'channel_w13_sms');
    await fillByPlaceholder(container, '输入渠道名称', 'W13短信');
    await clickBtn(container, '保存');
    await settle(30);
    expect(container.textContent).toContain('W13短信');

    // ── 删除渠道（handleDeleteChannel 真臂）──
    const findW13Channel = () =>
      Array.from(container.querySelectorAll('tr')).find((tr) => (tr.textContent ?? '').includes('W13渠道'));
    await user().click(rowIconBtns(findW13Channel()!)[1]);
    await settle(30);
    expect(document.body.textContent).toContain('确定要删除此通知渠道吗');
    await clickBtn(document.body as HTMLElement, '确认删除');
    await settle(40);
    expect(findW13Channel()).toBeUndefined();
    await settle(3200);
  }, 15000);
});

// ============================================================
// SLAMonitoring（SLA 协议表单链 + 性能分析页签）
// ============================================================
import SLAMonitoring from '../configuration/SLAMonitoring';

describe('SLAMonitoring 深交互链（W13）', () => {
  it('SLA 协议创建链：添加SLA协议 → 字段+复选组填充 → 保存 → 新行 + 横幅 + 取消臂', async () => {
    const { container } = render(<SLAMonitoring />);
    await settle(60);
    await clickBtn(container, '添加SLA协议');
    expect(container.textContent).toContain('创建新SLA协议');
    await fillByPlaceholder(container, '输入SLA ID（小写英文）', 'sla_w13_deep');
    await fillByPlaceholder(container, '输入SLA名称', 'W13协议');
    await fillByPlaceholder(container, '输入SLA描述', 'W13 深驱协议描述');
    await fillByPlaceholder(container, '输入目标值', '99.99');
    await pickByOption(container, '响应时间');
    await fillByPlaceholder(container, '输入宽限期', '600');
    // 监控范围/通知渠道复选组（保存前置：services/environments/channels 各 ≥1）
    const svcCb = container.querySelector('button[id^="service-"]');
    const envCb = container.querySelector('button[id^="env-"]');
    const chCb = container.querySelector('button[id^="channel-"]');
    expect(svcCb).toBeTruthy();
    expect(envCb).toBeTruthy();
    expect(chCb).toBeTruthy();
    await user().click(svcCb as HTMLElement);
    await settle(15);
    await user().click(envCb as HTMLElement);
    await settle(15);
    await user().click(chCb as HTMLElement);
    await settle(15);
    await fillByPlaceholder(container, '输入通知接收者，多个用逗号分隔', 'sla@example.com, ops@example.com');
    await clickBtn(container, '保存');
    await settle(30);
    expect(container.textContent).toContain('保存成功');
    expect(container.textContent).toContain('W13协议');

    await clickBtn(container, '添加SLA协议');
    expect(container.textContent).toContain('创建新SLA协议');
    await clickBtn(container, '取消');
    await settle(20);
    expect(container.textContent).not.toContain('创建新SLA协议');
    await settle(3200);
  }, 15000);

  it('SLA 协议编辑链：行内 Edit（第二枚 icon 钮）→ 预填表单改名 → 保存 → 行内更新', async () => {
    const { container } = render(<SLAMonitoring />);
    await settle(60);
    const row = Array.from(container.querySelectorAll('tr')).find((tr) =>
      (tr.textContent ?? '').includes('API服务可用性SLA'),
    );
    expect(row).toBeTruthy();
    // 行内三枚 icon 钮：[0]=性能视图 [1]=Edit [2]=Trash
    expect(rowIconBtns(row!).length).toBe(3);
    await user().click(rowIconBtns(row!)[1]);
    await settle(40);
    expect(container.textContent).toContain('编辑SLA协议');
    await fillByPlaceholder(container, '输入SLA名称', 'API服务可用性SLA-W13改');
    await clickBtn(container, '保存');
    await settle(30);
    expect(container.textContent).toContain('API服务可用性SLA-W13改');
  });

  it('SLA 协议删除链：取消臂 + 确认删除臂 + 性能视图钮跳转 + 性能分析页签回跳双臂', async () => {
    const { container } = render(<SLAMonitoring />);
    await settle(60);
    const findRow = () =>
      Array.from(container.querySelectorAll('tr')).find((tr) => (tr.textContent ?? '').includes('API错误率SLA'));
    // 行内性能视图钮（[0]）→ performance 页签
    await user().click(rowIconBtns(findRow()!)[0]);
    await settle(40);
    expect(container.textContent).toContain('性能分析');
    // 性能分析页签回跳按钮（setActiveTab('agreements') 双处）
    const backBtns = Array.from(container.querySelectorAll('button')).filter((b) =>
      (b.textContent ?? '').includes('返回'),
    );
    expect(backBtns.length).toBeGreaterThan(0);
    await user().click(backBtns[0]);
    await settle(40);
    expect(container.textContent).toContain('SLA协议');
    // ── 删除链（[2]=Trash）──
    await user().click(rowIconBtns(findRow()!)[2]);
    await settle(30);
    expect(document.body.textContent).toContain('确定要删除此SLA协议吗');
    await clickBtn(document.body as HTMLElement, '取消');
    await settle(30);
    expect(findRow()).toBeTruthy();
    await user().click(rowIconBtns(findRow()!)[2]);
    await settle(30);
    await clickBtn(document.body as HTMLElement, '确认删除');
    await settle(40);
    expect(findRow()).toBeUndefined();
    await settle(3200);
  }, 15000);
});

// ============================================================
// FaultRecoveryConfiguration（策略/操作嵌套表单链 + T-bug-16 修复锁）
// ============================================================
import FaultRecoveryConfiguration from '../configuration/FaultRecoveryConfiguration';

describe('FaultRecoveryConfiguration 深交互链（W13 + T-bug-16 修复锁）', () => {
  it('策略创建链：添加策略 → 字段填充 → 保存 → 新行 + 编辑链改名', async () => {
    const { container } = render(<FaultRecoveryConfiguration />);
    await settle(60);

    // ── 创建策略 ──
    await clickBtn(container, '添加策略');
    expect(container.textContent).toContain('创建新恢复策略');
    await fillByPlaceholder(container, '输入策略ID（小写英文）', 'policy_w13_deep');
    await fillByPlaceholder(container, '输入策略名称', 'W13策略');
    await fillByPlaceholder(container, '输入策略描述', 'W13 深驱策略');
    await fillByPlaceholder(container, '输入检测阈值', '5');
    await fillByPlaceholder(container, '输入检测窗口（秒）', '90');
    await clickBtn(container, '保存');
    await settle(30);
    expect(container.textContent).toContain('保存成功');
    expect(container.textContent).toContain('W13策略');

    // ── 编辑策略改名（update 臂）──
    const row = Array.from(container.querySelectorAll('tr')).find((tr) =>
      (tr.textContent ?? '').includes('服务不可用恢复策略'),
    );
    expect(row).toBeTruthy();
    await user().click(rowIconBtns(row!)[0]);
    await settle(40);
    expect(container.textContent).toContain('编辑恢复策略');
    await fillByPlaceholder(container, '输入策略名称', '服务不可用恢复策略-W13改');
    await clickBtn(container, '保存');
    await settle(30);
    expect(container.textContent).toContain('服务不可用恢复策略-W13改');
    await settle(3200);
  }, 15000);

  it('恢复操作嵌套链：编辑策略 → 添加操作 → 操作表单保存（列表落项）→ 操作编辑改名 → 删除操作真臂（T-bug-16 修复锁：操作删除误路由 handleDeletePolicy 已修正）', async () => {
    const { container } = render(<FaultRecoveryConfiguration />);
    await settle(60);
    // 编辑带恢复操作的策略
    const row = Array.from(container.querySelectorAll('tr')).find((tr) =>
      (tr.textContent ?? '').includes('高错误率恢复策略'),
    );
    expect(row).toBeTruthy();
    await user().click(rowIconBtns(row!)[0]);
    await settle(40);
    expect(container.textContent).toContain('编辑恢复策略');
    expect(container.textContent).toContain('恢复操作列表');

    // ── 添加操作（handleCreateAction：executionOrder = max+1）──
    // 注意：策略表单与操作表单同时打开——容器内有两个「保存」钮，
    // 操作表单渲染在后，须点末位保存（clickBtn nth=-1）
    await clickBtn(container, '添加操作');
    expect(container.textContent).toContain('创建新恢复操作');
    await fillByPlaceholder(container, '输入操作ID（小写英文）', 'action_w13_deep');
    await fillByPlaceholder(container, '输入操作名称', 'W13操作');
    await fillByPlaceholder(container, '输入操作描述', 'W13 深驱操作');
    await clickBtn(container, '保存', { nth: -1 });
    await settle(30);
    expect(container.textContent).toContain('保存成功');
    expect(container.textContent).toContain('W13操作');

    // ── 编辑已有操作（操作表单打开 → 保存 update 臂）──
    // 操作行 Edit 钮在策略表单的操作列表内（非表格行）
    const actionBlock = Array.from(container.querySelectorAll('div.p-4')).find((d) =>
      (d.textContent ?? '').includes('日志分析'),
    );
    expect(actionBlock).toBeTruthy();
    const editBtn = actionBlock!.querySelector('button');
    await user().click(editBtn!);
    await settle(40);
    expect(container.textContent).toContain('编辑恢复操作');
    await fillByPlaceholder(container, '输入操作名称', '日志分析-W13改');
    await clickBtn(container, '保存', { nth: -1 });
    await settle(30);
    expect(container.textContent).toContain('日志分析-W13改');

    // ── T-bug-16 修复锁：操作编辑表单关闭状态下删除操作（editingAction === null
    //    原误路由 handleDeletePolicy → 静默无删除；修复后走 handleDeleteAction）──
    const findActionBlock = () =>
      Array.from(container.querySelectorAll('div.p-4')).find((d) => (d.textContent ?? '').includes('回滚部署'));
    expect(findActionBlock()).toBeTruthy();
    const trashBtn = Array.from(findActionBlock()!.querySelectorAll('button'))[1];
    await user().click(trashBtn);
    await settle(30);
    expect(document.body.textContent).toContain('确定要删除此配置项吗');
    await clickBtn(document.body as HTMLElement, '确认删除');
    await settle(40);
    expect(findActionBlock()).toBeUndefined();

    // ── 策略删除真臂（deleteType='policy' 路由）──
    const findPolicyRow = () =>
      Array.from(container.querySelectorAll('tr')).find((tr) =>
        (tr.textContent ?? '').includes('数据库性能下降恢复策略'),
      );
    await user().click(rowIconBtns(findPolicyRow()!)[1]);
    await settle(30);
    await clickBtn(document.body as HTMLElement, '确认删除');
    await settle(40);
    expect(findPolicyRow()).toBeUndefined();
    await settle(3200);
  }, 15000);
});

// ============================================================
// AutoRemediation（修复操作增删链 + 执行详情跳转 + 参数链）
// ============================================================
import AutoRemediation from '../remediation/AutoRemediation';

describe('AutoRemediation 深交互链（W13）', () => {
  it('操作创建链：添加操作 → 字段填充 → 保存 → 新行 + 编辑链 + 操作类型 Select 参数臂', async () => {
    const { container } = render(<AutoRemediation />);
    await settle(60);

    // ── 创建操作（默认 type=restart_service 参数块渲染）──
    // 保存前置：非 custom 类型必须 parameters.serviceName——服务名称 Select 选服务
    await clickBtn(container, '添加修复操作');
    expect(container.textContent).toContain('创建新修复操作');
    await fillByPlaceholder(container, '输入操作ID（小写英文）', 'action_w13_deep');
    await fillByPlaceholder(container, '输入操作名称', 'W13修复操作');
    await fillByPlaceholder(container, '输入操作描述', 'W13 深驱修复操作');
    await pickByOption(container, 'api-gateway');
    await clickBtn(container, '保存');
    await settle(30);
    expect(container.textContent).toContain('保存成功');
    expect(container.textContent).toContain('W13修复操作');

    // ── 编辑操作 + 类型切换参数块（scale_service/自定义 臂）──
    const row = Array.from(container.querySelectorAll('tr')).find((tr) =>
      (tr.textContent ?? '').includes('重启服务'),
    );
    expect(row).toBeTruthy();
    await user().click(rowIconBtns(row!)[0]);
    await settle(40);
    expect(container.textContent).toContain('编辑修复操作');
    await pickByOption(container, '服务扩容');
    await settle(40);
    await pickByOption(container, '自定义操作');
    await settle(40);
    await fillByPlaceholder(container, '输入操作名称', '重启服务-W13改');
    await clickBtn(container, '保存');
    await settle(30);
    expect(container.textContent).toContain('重启服务-W13改');
    await settle(3200);
  }, 15000);

  it('操作删除链：取消臂 + 确认删除臂', async () => {
    const { container } = render(<AutoRemediation />);
    await settle(60);
    const findRow = () =>
      Array.from(container.querySelectorAll('tr')).find((tr) => (tr.textContent ?? '').includes('执行脚本'));
    await user().click(rowIconBtns(findRow()!)[1]);
    await settle(30);
    expect(document.body.textContent).toContain('确定要删除此修复操作吗');
    await clickBtn(document.body as HTMLElement, '取消');
    await settle(30);
    expect(findRow()).toBeTruthy();
    await user().click(rowIconBtns(findRow()!)[1]);
    await settle(30);
    await clickBtn(document.body as HTMLElement, '确认删除');
    await settle(40);
    expect(findRow()).toBeUndefined();
    expect(container.textContent).toContain('保存成功');
    await settle(3200);
  }, 15000);

  it('执行历史详情链：history 页签 → 查看详情 → execution-details 详情渲染 + services 页签 + 动作类型 Select 枚举', async () => {
    const { container } = render(<AutoRemediation />);
    await settle(60);
    await switchTab('执行历史');
    expect(container.textContent).toContain('执行历史');
    // 查看详情 → handleViewExecutionDetails（selectedExecutionId + activeTab 切换）
    const detailBtns = Array.from(container.querySelectorAll('button')).filter((b) =>
      (b.textContent ?? '').includes('查看详情'),
    );
    expect(detailBtns.length).toBeGreaterThan(0);
    await user().click(detailBtns[0]);
    await settle(40);
    expect(container.textContent).toContain('执行详情');

    // services 页签（renderServiceMonitoring）
    await switchTab('服务状态');
    expect(container.textContent).toContain('服务状态');
    // 回 actions 页签收尾
    await switchTab('修复操作');
    expect(container.textContent).toContain('操作名称');
  });
});

// ============================================================
// SLAMonitor（实时度量更新定时链 + 详情空态臂）
// ============================================================
import SLAMonitor from '../sla/SLAMonitor';

describe('SLAMonitor 实时链与详情臂（W13）', () => {
  it('五目标查看后实时定时链：interval 5s → updateMeasurementData 全度量臂 + calculatePerformanceMetrics', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { container } = render(<SLAMonitor />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(120);
    });
    // 依次查看五目标（各 metricType 臂进入 loadMeasurementData/updateMeasurementData switch）
    const targetNames = ['API网关可用性', '数据服务响应时间', '支付服务错误率', '认证服务吞吐量', '缓存服务延迟'];
    for (const name of targetNames) {
      // W14 T-bug-19 起种子违反入 24h 窗——目标行以 Switch 角色与概览「最近违反记录」同名行消歧
      const row = Array.from(container.querySelectorAll('tr')).find(
        (tr) => (tr.textContent ?? '').includes(name) && tr.querySelector('[role="switch"]'),
      );
      const iconBtns = rowIconBtns(row!);
      await user().click(iconBtns[0]);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(60);
      });
      // 返回列表（下一个目标行可定位）
      const back = Array.from(container.querySelectorAll('button')).find((b) =>
        (b.textContent ?? '').includes('返回列表'),
      );
      if (back) {
        await user().click(back);
        await act(async () => {
          await vi.advanceTimersByTimeAsync(30);
        });
      }
    }
    // 末尾保持选中目标（API网关可用性）→ interval 5s ×3 真臂
    // （updateMeasurementData：shift 最旧点 + push 新点 + calculatePerformanceMetrics 重算）
    const lastRow = Array.from(container.querySelectorAll('tr')).find(
      (tr) => (tr.textContent ?? '').includes('API网关可用性') && tr.querySelector('[role="switch"]'),
    );
    await user().click(rowIconBtns(lastRow!)[0]);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60);
    });
    // T-bug-18 修复锁：interval 回调原闭包捕获首帧 selectedSlaTarget（恒 null）
    // → 实时更新永不生效。修复后回调读 ref 镜像——以 Math.random 调用计数
    // 观测（measurementData/performanceData 为写不读态，DOM 无输出面）：
    // 每次 tick 走 updateMeasurementData 生成随机点（每 tick 2-4 次调用）。
    const randomSpy = vi.spyOn(Math, 'random');
    const baseline = randomSpy.mock.calls.length;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15500);
    });
    const afterTicks = randomSpy.mock.calls.length;
    randomSpy.mockRestore();
    // 3 次 tick（5s 周期 ×3）→ 至少 6 次 Math.random（无修复时增量为 0）
    expect(afterTicks - baseline).toBeGreaterThanOrEqual(6);
    expect(container.textContent).toContain('SLA 监控系统');
    vi.useRealTimers();
  });

  it('静态三区渲染：概览（服务 SLA 状态三态/违反严重度全谱）+ 目标管理 + 违反记录 + 目标详情内联视图', async () => {
    const { container } = render(<SLAMonitor />);
    await settle(60);
    // 概览区（合规/违反/无目标 三态 + 违反严重度色值全谱——seed 数据驱动）
    expect(container.textContent).toContain('SLA 监控系统');
    // 目标管理区
    expect(container.textContent).toContain('SLA目标管理');
    // 违反记录区（低/中/高/严重 四档全在 seed）
    expect(container.textContent).toContain('SLA违反记录');
    // 目标详情：查看 → renderSlaDetails 内联渲染（性能数据卡臂）
    const row = Array.from(container.querySelectorAll('tr')).find(
      (tr) => (tr.textContent ?? '').includes('API网关可用性') && tr.querySelector('[role="switch"]'),
    );
    expect(row).toBeTruthy();
    await user().click(rowIconBtns(row!)[0]);
    await settle(60);
    expect(container.textContent).toContain('SLA目标详情');
    // 详情页编辑钮（W14 T-bug-20：编辑表单现真渲染——原「缺件死臂登记」已清）
    const editBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('编辑'),
    );
    if (editBtn) {
      await user().click(editBtn);
      await settle(20);
    }
    // 返回列表
    const back = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('返回列表'),
    );
    if (back) {
      await user().click(back);
      await settle(20);
    }
    expect(container.textContent).toContain('SLA目标管理');
  });
});
