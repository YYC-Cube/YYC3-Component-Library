/**
 * @file monitoring-w14-slamonitor.test.tsx
 * @description W14 monitoring 死臂面收尾——SLAMonitor 余 100S 全链开采。
 *   配套源修三真缺陷（T-bug-19/20/21，详见源内注释）：
 *   T-bug-19 违反种子硬编码 2024-09 恒超 24h 窗——renderOverview
 *     recentViolations 表行/24h 计数/服务级 violated 臂/目标行 violated
 *     徽章/详情当前违反数行生产恒死 → 种子改相对挂载时点滚动（含窗内
 *     五档严重度 + 窗外两条过滤真臂）。
 *   T-bug-20 showEditForm/editingTarget + showConfirmDialog/itemToDelete +
 *     saveSuccess 三组状态写不读（创建/编辑/删除钮置位后零 UI 出口，
 *     W11 死臂登记项）→ 补编辑表单 + AlertDialog 确认框 + 成功横幅，
 *     handleSaveSlaTarget（新建/更新/服务缺失抛错）+ handleDeleteSlaTarget
 *     （含删除选中目标清空选中臂）+ handleCancelEdit 全链接通；
 *     renderSlaDetails JSX 门使空态分支结构性死臂 → 去门直渲双态可达。
 *   T-bug-21 timeRange/setTimeRange 无 UI 入口（窗口 switch 除 24h 外恒死）
 *     → 补时间范围 Select，四窗口臂（1h/24h/7d/30d）真驱。
 *   观测手法：Math.random 调用计数（measurementData/performanceData 为
 *   写不读态、DOM 无输出面——W13 手法库复用）+ 受控 random 序列
 *   （0.049 恒入 5% 问题值门 → updateMeasurementData 五度量问题臂全清）。
 *
 *   结构性死臂登记（不修，无注入通道）：
 *   - loadSlaData catch：try 体全注释零可抛语句，catch 不可达。
 *   - loadMeasurementData `if (!target) continue` + matchedTarget undefined
 *     → calculatePerformanceMetrics `!target` 早退：slaTargetId 恒来自真实
 *     目标行（handleViewSlaTarget / 实时 ref 镜像），删除选中目标即清
 *     selection（effect 守卫拦空）——无 stale-id 通道。
 *   - calculatePerformanceMetrics `data.length === 0` 臂：两调用点均保证
 *     非空（load 生成 ≥12 点；update 先守卫空再 push）。
 *   - loadMeasurementData 窗口 switch default：timeRange 恒四 Select 枚举，
 *     无自由文本通道。
 *   - handleSaveSlaTarget `if (!editingTarget)` 早退臂（保存钮仅存在于
 *     editingTarget 真值门控的表单内）+ 更新路径 index === -1 臂
 *     （editingTarget 恒自现有行/详情 spread）+ 服务名改挂 find-miss 臂
 *     （服务 Select 恒枚举真实服务）。
 *   - handleDeleteSlaTarget `if (!itemToDelete)` 早退臂（确认钮仅存在于
 *     itemToDelete 置位后打开的对话框内）。
 *   - activeTab setActiveTab 三调用点（'details'/'targets'）零读取——
 *     W11 重接 return 后页签态退役，写不读登记。
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-12
 * @updated 2026-12-12
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, monitoring, sla-monitor, dead-arm-clearance, w14
 */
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

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  stubElementFromPoint();
  silenceConsole();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

async function settle(ms = 50) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

const user = () => userEvent.setup({ delay: 0 });

/** 行内 icon 钮（svg + 无文本）——SLAMonitor 行操作恒 [Eye, Edit, Trash] */
function rowIconBtns(row: Element): HTMLButtonElement[] {
  return Array.from(row.querySelectorAll('button')).filter(
    (b) => b.querySelector('svg') && (b.textContent ?? '').trim() === '',
  );
}

function findRow(container: HTMLElement, text: string): HTMLTableRowElement | undefined {
  return Array.from(container.querySelectorAll('tr')).find((tr) => (tr.textContent ?? '').includes(text));
}

/** 目标管理行定位（概览「最近违反记录」表同名行无 icon 钮——以 Switch 角色消歧：
 *  目标行恒持启用开关，违反/服务表行无） */
function findTargetRow(container: HTMLElement, text: string): HTMLTableRowElement | undefined {
  return Array.from(container.querySelectorAll('tr')).find(
    (tr) => (tr.textContent ?? '').includes(text) && tr.querySelector('[role="switch"]'),
  );
}

/** Radix Select 逐触发器挑选项（W7/W13 同款；浮层挂 document.body） */
async function pickByOption(root: HTMLElement, optionText: string): Promise<boolean> {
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
      return true;
    }
    await user().keyboard('{Escape}');
    await settle(20);
  }
  return false;
}

async function clickBtn(root: HTMLElement, text: string): Promise<boolean> {
  const btn = Array.from(root.querySelectorAll('button')).find(
    (b) => (b.textContent ?? '').trim() === text && !b.hasAttribute('disabled'),
  );
  if (!btn) return false;
  await user().click(btn);
  await settle(30);
  return true;
}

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

describe('W14 SLAMonitor 死臂面收尾（T-bug-19/20/21 修复锁）', () => {
  it('T-bug-19 种子滚动锁：24h 窗内违反表全谱渲染 + 服务级 violated 徽章 + 窗外过滤真臂 + 空态卡初始呈现 + handleRefresh 空选守卫', async () => {
    const { container } = render(<SLAMonitor />);
    await settle(60);
    // 去门直渲空态卡（renderSlaDetails 空态分支——原 JSX 门结构性死臂）
    expect(container.textContent).toContain('未选择SLA目标');
    // 概览卡：当前违反数 1（viol-006 open）
    expect(container.textContent).toContain('当前违反数');
    // 24h 窗计数：窗内 5 条（viol-001/002/003/005/006），窗外 1 条（viol-004 30h）——过滤真臂
    expect(container.textContent).toContain('24小时内: 5');
    // 合规率 (5-1)/5 = 80%（红臂）
    expect(container.textContent).toContain('80%');
    // 服务级 violated 徽章（svc-001 持 open 违反入窗）——种子修复前恒死
    const gwRow = findRow(container, 'api-gateway');
    expect(gwRow?.textContent).toContain('违反');
    // no_targets 臂（svc-005 无目标）与 compliant 臂并存
    expect(findRow(container, 'notification-service')?.textContent).toContain('无目标');
    expect(findRow(container, 'data-service')?.textContent).toContain('合规');
    // 最近违反记录表：窗内行渲染——严重度全谱（低/中/高/严重）+ 未解决/已解决双徽章
    const recentCard = findRow(container, '数据服务响应时间');
    expect(recentCard).toBeTruthy();
    const bodyText = container.textContent ?? '';
    expect(bodyText).toContain('严重');
    expect(bodyText).toContain('未解决');
    expect(bodyText).toContain('已解决');
    expect(bodyText).toContain('低');
    expect(bodyText).toContain('中');
    expect(bodyText).toContain('高');
    // 目标管理行 violated 徽章（sla-001 持 open 违反）——种子修复前恒死
    expect(findTargetRow(container, 'API网关可用性')?.textContent).toContain('违反');
    expect(findTargetRow(container, '数据服务响应时间')?.textContent).toContain('合规');
    // handleRefresh 空选守卫（false 臂）：无选中刷新不崩
    await clickBtn(container, '刷新数据');
    await settle(30);
    expect(container.textContent).toContain('SLA 监控系统');
    // 空态卡跳转钮（setActiveTab 退役态——点击不崩即锁）
    await clickBtn(container, '查看SLA目标列表');
    await settle(30);
    expect(container.textContent).toContain('未选择SLA目标');
  });

  it('详情双态链：查看 → 当前违反数/已配置修复臂 + 返回列表 → 空态回归', async () => {
    const { container } = render(<SLAMonitor />);
    await settle(60);
    await user().click(rowIconBtns(findTargetRow(container, 'API网关可用性')!)[0]);
    await settle(60);
    // 详情视图（open 违反 → 当前违反数行臂——种子修复前恒死）
    expect(container.textContent).toContain('SLA目标详情');
    expect(container.textContent).toContain('当前违反数');
    // 自动修复已配置臂（sla-001 持 action_restart_service）
    expect(container.textContent).toContain('已配置');
    // 返回列表钮行为锁：setActiveTab('targets') 为退役写不读态（activeTab
    // 零读取——W11 重接 return 后页签退役），不落 selection——详情保持渲染。
    await clickBtn(container, '返回列表');
    await settle(30);
    expect(container.textContent).toContain('SLA目标详情');
    expect(container.textContent).toContain('SLA目标管理');
  });

  it('T-bug-20 新建全链：表单填充 → 保存 → 新行落表 + 成功横幅（fake timers 3s 复位）', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { container } = render(<SLAMonitor />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(80);
    });
    await user().click(
      Array.from(container.querySelectorAll('button')).find((b) => (b.textContent ?? '').trim() === '创建目标')!,
    );
    await settle(40);
    // 表单出口渲染（原写不读状态修复锁）
    expect(container.textContent).toContain('创建SLA目标');
    await fillByPlaceholder(container, '目标名称', '链路探针目标');
    await fillByPlaceholder(container, '目标描述', 'W14 编辑表单链探针');
    // 服务 Select（svc-005）+ 度量类型自定义（loadMeasurementData default 臂解锁）
    expect(await pickByOption(container, 'notification-service')).toBe(true);
    expect(await pickByOption(container, '自定义')).toBe(true);
    await user().click(
      Array.from(container.querySelectorAll('button')).find((b) => (b.textContent ?? '').trim() === '保存')!,
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60);
    });
    // 新行落表 + 横幅（saveSuccess 写不读修复锁）
    expect(findTargetRow(container, '链路探针目标')).toBeTruthy();
    expect(container.textContent).toContain('操作成功：SLA 目标已更新');
    // 3s 复位真臂
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3200);
    });
    expect(container.textContent).not.toContain('操作成功：SLA 目标已更新');
  });

  it('T-bug-20 新建错误臂：服务缺失抛错 → catch（表单保持 + 零新行）', async () => {
    const { container } = render(<SLAMonitor />);
    await settle(60);
    await clickBtn(container, '添加SLA目标');
    await settle(40);
    expect(container.textContent).toContain('创建SLA目标');
    await fillByPlaceholder(container, '目标名称', '缺陷探针目标');
    // 不选服务（serviceId ''）→ services.find miss → throw → catch 臂
    await clickBtn(container, '保存');
    await settle(40);
    // editingTarget 未清 → 表单保持；无新行落表
    expect(container.textContent).toContain('创建SLA目标');
    expect(findRow(container, '缺陷探针目标')).toBeFalsy();
  });

  it('T-bug-20 编辑全链：行编辑预填 → 改挂服务 → 保存同步 serviceName + 取消臂', async () => {
    const { container } = render(<SLAMonitor />);
    await settle(60);
    // 编辑现有目标（icon idx 1 = Edit）
    await user().click(rowIconBtns(findTargetRow(container, '认证服务吞吐量')!)[1]);
    await settle(40);
    expect(container.textContent).toContain('编辑SLA目标');
    // 预填断言（editingTarget spread）
    const nameInput = container.querySelector('input[placeholder="目标名称"]') as HTMLInputElement;
    expect(nameInput.value).toBe('认证服务吞吐量');
    // 改挂服务（serviceId 变更 → serviceName 同步臂）
    expect(await pickByOption(container, 'notification-service')).toBe(true);
    // 评估窗口 + 自动修复动作 Select 打开（SelectItem JSX 渲染面 + onValueChange 臂）
    expect(await pickByOption(container, '每日')).toBe(true);
    expect(await pickByOption(container, '清除缓存')).toBe(true);
    await clickBtn(container, '保存');
    await settle(40);
    const row = findTargetRow(container, '认证服务吞吐量');
    expect(row?.textContent).toContain('notification-service');
    expect(container.textContent).toContain('操作成功：SLA 目标已更新');
    // 取消臂：handleCancelEdit 清 editingTarget + 关表单、零落表
    await clickBtn(container, '添加SLA目标');
    await settle(40);
    expect(container.textContent).toContain('创建SLA目标');
    await fillByPlaceholder(container, '目标名称', '取消探针目标');
    await clickBtn(container, '取消');
    await settle(30);
    expect(container.textContent).not.toContain('创建SLA目标');
    expect(findRow(container, '取消探针目标')).toBeFalsy();
  });

  it('T-bug-20 删除全链：确认框取消臂（行保留）→ 非选中删除（行移除）→ 选中删除（清空选中臂）', async () => {
    const { container } = render(<SLAMonitor />);
    await settle(60);
    // 取消臂：Trash → AlertDialog（portal）→ 取消 → 行保留
    await user().click(rowIconBtns(findTargetRow(container, '缓存服务延迟')!)[2]);
    await settle(40);
    expect(document.body.textContent).toContain('确认删除SLA目标');
    await user().click(Array.from(document.body.querySelectorAll('button')).find((b) => (b.textContent ?? '').trim() === '取消')!);
    await settle(40);
    expect(findTargetRow(container, '缓存服务延迟')).toBeTruthy();
    expect(document.body.textContent).not.toContain('确认删除SLA目标');
    // 确认臂（非选中目标）：行移除 + 横幅
    await user().click(rowIconBtns(findTargetRow(container, '缓存服务延迟')!)[2]);
    await settle(40);
    await user().click(
      Array.from(document.body.querySelectorAll('button')).find((b) => (b.textContent ?? '').trim() === '确认删除')!,
    );
    await settle(60);
    expect(findTargetRow(container, '缓存服务延迟')).toBeFalsy();
    expect(container.textContent).toContain('操作成功：SLA 目标已更新');
    // 删除选中目标：Eye 选中 → Trash → 确认 → 清空选中臂（selection/details 双清）
    await user().click(rowIconBtns(findTargetRow(container, 'API网关可用性')!)[0]);
    await settle(60);
    expect(container.textContent).toContain('SLA目标详情');
    await user().click(rowIconBtns(findTargetRow(container, 'API网关可用性')!)[2]);
    await settle(40);
    await user().click(
      Array.from(document.body.querySelectorAll('button')).find((b) => (b.textContent ?? '').trim() === '确认删除')!,
    );
    await settle(60);
    expect(findTargetRow(container, 'API网关可用性')).toBeFalsy();
    expect(container.textContent).not.toContain('SLA目标详情');
    expect(container.textContent).toContain('未选择SLA目标');
  });

  it('T-bug-21 timeRange 四窗口臂：Math.random 计数观测（12/24/168/720 点差分）+ 自定义度量 default 臂 + 未配置修复臂', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { container } = render(<SLAMonitor />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(80);
    });
    // 未选中 tick：interval 守卫 !currentTarget 早退臂（5s 首拍）
    const randomSpy = vi.spyOn(Math, 'random');
    const base0 = randomSpy.mock.calls.length;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5200);
    });
    expect(randomSpy.mock.calls.length - base0).toBe(0);
    // 新建自定义度量目标（loadMeasurementData/updateMeasurementData default 臂解锁通道）
    await user().click(
      Array.from(container.querySelectorAll('button')).find((b) => (b.textContent ?? '').trim() === '创建目标')!,
    );
    await settle(40);
    await fillByPlaceholder(container, '目标名称', '链路探针目标');
    expect(await pickByOption(container, 'notification-service')).toBe(true);
    expect(await pickByOption(container, '自定义')).toBe(true);
    await clickBtn(container, '保存');
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60);
    });
    // 查看自定义目标：24h 默认窗（24 点 × default 臂 1 random/点）
    await user().click(rowIconBtns(findTargetRow(container, '链路探针目标')!)[0]);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60);
    });
    // 详情：自定义目标无修复动作 → 未配置臂
    expect(container.textContent).toContain('未配置');
    // 1h → 12 点（+≥10）
    await act(async () => {
      randomSpy.mockClear();
    });
    expect(await pickByOption(container, '近1小时')).toBe(true);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60);
    });
    const d1 = randomSpy.mock.calls.length;
    randomSpy.mockClear();
    // 7d → 168 点（+≥160）
    expect(await pickByOption(container, '近7天')).toBe(true);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60);
    });
    const d7 = randomSpy.mock.calls.length;
    randomSpy.mockClear();
    // 30d → 720 点（+≥700）
    expect(await pickByOption(container, '近30天')).toBe(true);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60);
    });
    const d30 = randomSpy.mock.calls.length;
    randomSpy.mockClear();
    expect(d1).toBeGreaterThanOrEqual(10);
    expect(d7).toBeGreaterThanOrEqual(160);
    expect(d30).toBeGreaterThanOrEqual(700);
    // 实时 tick（选中态）：updateMeasurementData default 臂（1 random/tick）
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5200);
    });
    const tickDelta = randomSpy.mock.calls.length;
    randomSpy.mockRestore();
    expect(tickDelta).toBeGreaterThanOrEqual(1);
  });

  it('updateMeasurementData 五度量 5% 问题值门全清：受控 random 0.049 恒入门（种子五目标逐一 tick）', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { container } = render(<SLAMonitor />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(80);
    });
    // 受控 random：0.049 < 0.05 恒入问题门；后续取值 random 亦 0.049（合法值域内）
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0.049);
    const targets = ['API网关可用性', '数据服务响应时间', '支付服务错误率', '认证服务吞吐量', '缓存服务延迟'];
    for (const name of targets) {
      await user().click(rowIconBtns(findTargetRow(container, name)!)[0]);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(60);
      });
      // 5s tick → 问题值门 true 臂（availability/response_time/error_rate/throughput/latency 五度量各一）
      await act(async () => {
        await vi.advanceTimersByTimeAsync(5200);
      });
    }
    randomSpy.mockRestore();
    expect(container.textContent).toContain('SLA 监控系统');
  });
});

// 局部导入（文件尾——组件模块加载后测试注册）
import SLAMonitor from '../sla/SLAMonitor';
