/**
 * @file monitoring-w11-batch.test.tsx
 * @description W11 monitoring/ 矿区开采（W8 登记 1373S 未覆盖存量）——
 *   SLAMonitor（T-bug-12 崩溃修复后首测：五度量臂全驱 + 目标管理行操作 +
 *   违反记录表）· SLAMonitoring（agreements/performance 双页签 + 协议表单）
 *   · AlertConfiguration（rules/channels 双页签 + 规则/通道表单）
 *   · FaultRecoveryConfiguration（policies 页签 + 策略/动作表单）
 *   · AutoRemediation（四页签 + 动作表单 + 服务监控）
 *   · MonitoringDashboard 深驱 + AlertSystem 深驱 + SLAConfiguration tsx/jsx
 * 断链共享桩约束（W2-W10 登记）：'@/components/ui/*' → packages/ui 真实现；
 *   '@/lib/monitoring/monitoring' 断链（组件内仅注释引用）→ 虚拟桩承接。
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-12
 * @updated 2026-12-12
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, monitoring, sla, alert, remediation, batch, w11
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

/** 全量交互扫描：页签（Radix mouseDown+click 双事件）→ 按钮 → 开关 → 手风琴 */
async function sweepInteractions(container: HTMLElement, opts?: { btnLimit?: number }) {
  const btnLimit = opts?.btnLimit ?? 40;
  // ① 页签（Radix TabsTrigger 指针激活）
  for (const tab of screen.queryAllByRole('tab')) {
    fireEvent.mouseDown(tab);
    await user().click(tab);
    await settle(30);
  }
  // ② 手风琴头（aria-expanded=false 的按钮）
  for (const trigger of Array.from(container.querySelectorAll('button')).filter(
    (b) => b.getAttribute('aria-expanded') === 'false',
  )) {
    try {
      await user().click(trigger);
    } catch {
      /* pointer-events 拦截时跳过 */
    }
    await settle(20);
  }
  // ③ 普通按钮（限流防超时）
  const btns = Array.from(container.querySelectorAll('button')).filter(
    (b) => !b.hasAttribute('disabled') && b.getAttribute('role') !== 'switch',
  );
  for (const b of btns.slice(0, btnLimit)) {
    try {
      await user().click(b);
    } catch {
      /* pointer-events 拦截时跳过 */
    }
    await settle(15);
  }
  // ④ 开关（disabled/覆盖层守卫）
  for (const sw of Array.from(container.querySelectorAll('button[role="switch"]')).slice(0, 8)) {
    try {
      await user().click(sw as HTMLElement);
    } catch {
      /* pointer-events 拦截时跳过 */
    }
    await settle(15);
  }
  // ⑤ 输入框/文本域批量填充
  for (const inp of Array.from(container.querySelectorAll('input:not([type="range"])')).slice(0, 10)) {
    const el = inp as HTMLInputElement;
    if (!el.readOnly && el.type !== 'hidden') {
      fireEvent.change(el, { target: { value: 'W11-深驱-字段' } });
    }
  }
  for (const ta of Array.from(container.querySelectorAll('textarea')).slice(0, 5)) {
    fireEvent.change(ta, { target: { value: 'W11 深驱描述文本。' } });
  }
  await settle(30);
}

/** Radix Select 逐触发器挑选项（W7 pickByOption 同款 + pointer-events 守卫） */
async function pickByOption(root: HTMLElement | Document, optionText: string, nth = 0): Promise<boolean> {
  const triggers = Array.from(root.querySelectorAll('[role="combobox"]'));
  for (const t of triggers) {
    try {
      await user().click(t as HTMLElement);
    } catch {
      /* 覆盖层 pointer-events 拦截——跳过该触发器 */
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

// ============================================================
// SLAMonitor（T-bug-12 修复后首测）
// ============================================================
import SLAMonitor from '../sla/SLAMonitor';

describe('SLAMonitor T-bug-12 修复锁 + 深驱', () => {
  it('渲染不崩（原 renderOverviewCards/renderCharts/renderServiceTable/renderSlaTargetDetails 四函数未定义即 ReferenceError）', async () => {
    const { container } = render(<SLAMonitor />);
    await settle(60);
    expect(container.textContent).toContain('SLA 监控系统');
    expect(container.textContent).toContain('SLA目标管理');
    expect(container.textContent).toContain('SLA违反记录');
    // 五种子目标行全渲染
    for (const name of ['API网关可用性', '数据服务响应时间', '支付服务错误率', '认证服务吞吐量', '缓存服务延迟']) {
      expect(container.textContent).toContain(name);
    }
  });

  it('顶部 刷新数据/创建目标 双钮 + handleRefresh 有选中目标时重载度量数据不崩', async () => {
    const { container } = render(<SLAMonitor />);
    await settle(60);
    // 创建目标 → handleCreateSlaTarget（editingTarget 置位，无表单渲染不崩——
    // 编辑表单 UI 缺件为存量登记项）
    const createBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('创建目标'),
    );
    expect(createBtn).toBeTruthy();
    await user().click(createBtn!);
    await settle(30);
    // 刷新数据（无选中目标 → 空臂）
    const refreshBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('刷新数据'),
    );
    await user().click(refreshBtn!);
    await settle(30);
    expect(container.textContent).toContain('SLA 监控系统');
  });

  it('五目标逐行 Eye 查看详情 → loadMeasurementData 五度量类型 switch 臂全驱 + 详情编辑/返回列表钮', async () => {
    const { container } = render(<SLAMonitor />);
    await settle(60);
    const targetNames = ['API网关可用性', '数据服务响应时间', '支付服务错误率', '认证服务吞吐量', '缓存服务延迟'];
    for (const name of targetNames) {
      const row = Array.from(container.querySelectorAll('tr')).find(
        (tr) => (tr.textContent ?? '').includes(name) && tr.querySelector('[role="switch"]'),
      );
      expect(row).toBeTruthy();
      // 行内三枚 icon 钮：Eye（查看）/Edit（编辑）/Trash2（删除，红色）。取首枚 = Eye
      // （W14 T-bug-19 起 violation 种子入 24h 窗——目标行须以 Switch 角色与概览
      // 「最近违反记录」同名行消歧）
      const iconBtns = Array.from(row!.querySelectorAll('button')).filter(
        (b) => b.querySelector('svg') && (b.textContent ?? '').trim() === '',
      );
      expect(iconBtns.length).toBe(3);
      await user().click(iconBtns[0]);
      await settle(50);
      // 详情视图出现（含目标名 + 详情卡片）
      expect(container.textContent).toContain('SLA目标详情');
      expect(container.textContent).toContain(name);
      // 详情行操作：编辑（置 showEditForm，无表单 UI 不崩）+ 返回列表
      const editBtn = Array.from(container.querySelectorAll('button')).find((b) =>
        (b.textContent ?? '').includes('编辑'),
      );
      if (editBtn) {
        await user().click(editBtn);
        await settle(20);
      }
      const backBtn = Array.from(container.querySelectorAll('button')).find((b) =>
        (b.textContent ?? '').includes('返回列表'),
      );
      if (backBtn) {
        await user().click(backBtn);
        await settle(20);
      }
    }
    // 有选中目标后再点 刷新数据 → handleRefresh 真臂（loadMeasurementData 重跑）
    const row = Array.from(container.querySelectorAll('tr')).find(
      (tr) => (tr.textContent ?? '').includes('API网关可用性') && tr.querySelector('[role="switch"]'),
    );
    const iconBtns = Array.from(row!.querySelectorAll('button')).filter(
      (b) => b.querySelector('svg') && (b.textContent ?? '').trim() === '',
    );
    await user().click(iconBtns[0]);
    await settle(50);
    const refreshBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('刷新数据'),
    );
    await user().click(refreshBtn!);
    await settle(30);
    expect(container.textContent).toContain('SLA目标详情');
  });

  it('Edit 钮（置 editingTarget）+ 行内 Switch 启停 + 未选中详情空态', async () => {
    const { container } = render(<SLAMonitor />);
    await settle(60);
    // 行内 Edit（第二枚 icon 钮）
    const row = Array.from(container.querySelectorAll('tr')).find(
      (tr) => (tr.textContent ?? '').includes('数据服务响应时间') && tr.querySelector('[role="switch"]'),
    );
    const iconBtns = Array.from(row!.querySelectorAll('button')).filter(
      (b) => b.querySelector('svg') && (b.textContent ?? '').trim() === '',
    );
    await user().click(iconBtns[1]);
    await settle(30);
    expect(container.textContent).toContain('SLA目标管理');
    // 行内 Switch 启停（onCheckedChange 双臂）
    const switches = container.querySelectorAll('button[role="switch"]');
    expect(switches.length).toBeGreaterThanOrEqual(5);
    for (const sw of Array.from(switches).slice(0, 2)) {
      await user().click(sw as HTMLElement);
      await settle(20);
    }
    expect(container.textContent).toContain('SLA目标管理');
  });

  it('Trash 钮 → handleConfirmDelete 置位 + AlertDialog 确认框真渲染（W14 T-bug-20 修复锁）不崩', async () => {
    const { container } = render(<SLAMonitor />);
    await settle(60);
    const row = Array.from(container.querySelectorAll('tr')).find(
      (tr) => (tr.textContent ?? '').includes('支付服务错误率') && tr.querySelector('[role="switch"]'),
    );
    const iconBtns = Array.from(row!.querySelectorAll('button')).filter(
      (b) => b.querySelector('svg') && (b.textContent ?? '').trim() === '',
    );
    await user().click(iconBtns[2]);
    await settle(30);
    // W14 T-bug-20 修复锁：确认对话框现经 portal 真渲染（原「缺件死臂登记」已清）
    expect(document.body.textContent).toContain('确认删除SLA目标');
    // 无确认对话框渲染（死臂登记）——组件仍稳定
    expect(container.textContent).toContain('SLA目标管理');
  });
});

// ============================================================
// SLAMonitoring（agreements/performance 双页签）
// ============================================================
import SLAMonitoring from '../configuration/SLAMonitoring';

describe('SLAMonitoring 双页签深驱', () => {
  it('默认 agreements 表渲染 + performance 页签切换 + 全钮/开关/输入扫描 + Select 枚举', async () => {
    const { container } = render(<SLAMonitoring />);
    await settle(60);
    expect(container.textContent!.length).toBeGreaterThan(200);
    await sweepInteractions(container, { btnLimit: 30 });
    // Select 枚举（服务/度量类型/窗口）
    for (const label of ['可用性', '响应时间', '错误率', '15m', '1h', '24h']) {
      await pickByOption(container, label);
    }
    await sweepInteractions(container, { btnLimit: 30 });
    expect(container.firstElementChild).not.toBeNull();
  });
});

// ============================================================
// AlertConfiguration（rules/channels 双页签）
// ============================================================
import AlertConfiguration from '../configuration/AlertConfiguration';

describe('AlertConfiguration 双页签深驱', () => {
  it('规则表 + 通知渠道页签 + 新建/编辑表单字段 + Select/开关全驱', async () => {
    const { container } = render(<AlertConfiguration />);
    await settle(60);
    expect(container.textContent!.length).toBeGreaterThan(200);
    await sweepInteractions(container, { btnLimit: 30 });
    for (const label of ['严重', '警告', '信息', '邮件', 'Slack', 'Webhook']) {
      await pickByOption(container, label);
    }
    await sweepInteractions(container, { btnLimit: 30 });
    expect(container.firstElementChild).not.toBeNull();
  });
});

// ============================================================
// FaultRecoveryConfiguration（policies 页签）
// ============================================================
import FaultRecoveryConfiguration from '../configuration/FaultRecoveryConfiguration';

describe('FaultRecoveryConfiguration 深驱', () => {
  it('策略表 + 策略/动作表单 + 故障类型 Select + 开关全驱', async () => {
    const { container } = render(<FaultRecoveryConfiguration />);
    await settle(60);
    expect(container.textContent!.length).toBeGreaterThan(200);
    await sweepInteractions(container, { btnLimit: 30 });
    for (const label of ['服务', '数据库', '网络', '重启', '回滚']) {
      await pickByOption(container, label);
    }
    await sweepInteractions(container, { btnLimit: 30 });
    expect(container.firstElementChild).not.toBeNull();
  });
});

// ============================================================
// AutoRemediation（actions/history/execution-details/services 四页签）
// ============================================================
import AutoRemediation from '../remediation/AutoRemediation';

describe('AutoRemediation 四页签深驱', () => {
  it('动作表 + 执行历史 + 执行详情 + 服务监控 + 动作类型 Select 全驱', async () => {
    const { container } = render(<AutoRemediation />);
    await settle(60);
    expect(container.textContent!.length).toBeGreaterThan(200);
    await sweepInteractions(container, { btnLimit: 30 });
    for (const label of ['重启', '扩容', '清理', '数据库', 'API', '缓存']) {
      await pickByOption(container, label);
    }
    await sweepInteractions(container, { btnLimit: 30 });
    expect(container.firstElementChild).not.toBeNull();
  });
});

// ============================================================
// MonitoringDashboard 深驱（W3 首采 52% → 深驱补臂）
// ============================================================
import MonitoringDashboard from '../dashboard/MonitoringDashboard';

describe('MonitoringDashboard 深驱', () => {
  it('页签全切 + 按钮扫描 + 告警/恢复事件区交互', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { container } = render(<MonitoringDashboard />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(120);
    });
    expect(container.textContent!.length).toBeGreaterThan(200);
    await sweepInteractions(container, { btnLimit: 24 });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(120);
    });
    vi.useRealTimers();
    expect(container.firstElementChild).not.toBeNull();
  });
});

// ============================================================
// AlertSystem 深驱（W3 首采 75% → 确认/清空/声音开关/定时器链）
// ============================================================
import AlertSystem from '../alert-system';

describe('AlertSystem 深驱', () => {
  it('初始告警渲染 + 确认单条 + 清空空态 + 声音开关 + 3s 定时器生成链', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { container } = render(<AlertSystem />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60);
    });
    expect(container.textContent).toContain('实时告警监控');
    // 确认第一条（按钮含「确认」）
    const ackBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('确认'),
    );
    if (ackBtn) {
      await user().click(ackBtn);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(30);
      });
    }
    // 声音开关双臂（Bell/BellOff）
    const soundBtn = container.querySelector('button[variant-ghost], .justify-between + div button');
    const headerBtns = Array.from(container.querySelectorAll('button')).filter(
      (b) => (b.textContent ?? '').trim() === '',
    );
    if (headerBtns.length > 0) {
      await user().click(headerBtns[0]);
      await user().click(headerBtns[0]);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(30);
      });
    }
    void soundBtn;
    // 定时器生成链（autoRefresh Math.random()>0.7 / critical 声音 console 臂）
    for (let i = 0; i < 4; i++) {
      await act(async () => {
        await vi.advanceTimersByTimeAsync(3100);
      });
    }
    // 清空 → 空态文案
    const clearBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('清空'),
    );
    expect(clearBtn).toBeTruthy();
    await user().click(clearBtn!);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30);
    });
    expect(container.textContent).toContain('系统运行正常');
    vi.useRealTimers();
  });
});

// ============================================================
// SLAConfiguration（tsx + jsx 编译产物双件）
// 注意：vite resolve.extensions 序列 .jsx 先于 .tsx——裸路径
// '../configuration/SLAConfiguration' 命中编译产物 .jsx（仅 default 导出），
// 具名导入必须显式 .tsx 后缀。
// ============================================================
import { SLAConfiguration } from '../configuration/SLAConfiguration.tsx';
import SLAConfigurationJsx from '../configuration/SLAConfiguration.jsx';

describe('SLAConfiguration tsx/jsx 双件', () => {
  it('tsx 具名导出 + jsx 编译默认导出渲染', () => {
    const { container: c1 } = render(React.createElement(SLAConfiguration));
    expect(c1.textContent).toContain('SLA配置管理');
    const { container: c2 } = render(React.createElement(SLAConfigurationJsx));
    expect(c2.textContent).toContain('SLA Configuration');
  });
});
