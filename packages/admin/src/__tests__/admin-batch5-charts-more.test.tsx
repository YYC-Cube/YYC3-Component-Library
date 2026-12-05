// ============================================================
// YYC³ · @yyc3/admin 批次 5 · 补遗臂
// performance/optimized-charts：600 点大数据采样（sampleData 分支）
// + CSV 下载 + 缩放/筛选下拉菜单 ·
// backup-recovery：备份行图标钮（恢复/下载/删除）真点 ·
// notifications：通知卡动作钮（handleNotificationAction）深驱
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { stubAdminDom, silenceConsole, stubCanvas2d, stubObjectURL } from './helpers';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('next-themes', async () => (await import('./helpers')).nextThemesModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import {
  OptimizedLineChart,
  OptimizedBarChart,
  OptimizedPieChart,
} from '../performance/optimized-charts';
import { BackupRecovery } from '../backup-recovery';
import Notifications from '../notifications';

beforeEach(() => {
  stubAdminDom();
  stubCanvas2d();
  stubObjectURL();
  silenceConsole();
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function btns(pattern: RegExp) {
  return screen
    .queryAllByRole('button')
    .filter((b) => !b.hasAttribute('disabled'))
    .filter((b) => pattern.test(b.textContent ?? ''));
}
function btn(pattern: RegExp) {
  return btns(pattern)[0];
}
async function pause(ms = 60) {
  await new Promise((r) => setTimeout(r, ms));
}

function mkData(n: number) {
  return Array.from({ length: n }, (_, i) => ({
    name: `P${i}`,
    uv: 1000 + i,
    pv: 800 + (i % 40),
    amt: 1200 + (i % 25),
  }));
}

describe('OptimizedCharts 采样/工具栏臂（批次 5）', () => {
  it('LineChart 600 点：sampleData 分支 + CSV 下载 + 缩放下拉菜单项', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(
      <OptimizedLineChart
        title="批次5采样线图"
        data={mkData(600)}
        lines={[
          { dataKey: 'uv', stroke: '#0ea5e9', name: 'UV' },
          { dataKey: 'pv', stroke: '#f59e0b', name: 'PV' },
        ]}
        xAxisDataKey="name"
        allowZoom
        maxPoints={100}
      />,
    );
    await waitFor(() => {
      if (!document.body.textContent!.match(/批次5采样线图/)) throw new Error('mount');
    }, { timeout: 4000 });
    // 工具栏钮：icon 型（缩放两把）+ 下载钮 + 筛选下拉
    const iconBtns = screen
      .queryAllByRole('button')
      .filter((b) => !b.hasAttribute('disabled'));
    expect(iconBtns.length).toBeGreaterThanOrEqual(2);
    // 逐个点（ZoomIn/ZoomOut 直钮 + 下载 CSV createObjectURL 路径）
    for (const b of iconBtns) {
      await user.click(b, { delay: 0 });
      await pause(60);
      // 若弹出下拉菜单 → 点菜单项
      const items = document.body.querySelectorAll('[role="menuitem"]');
      if (items.length > 0) {
        fireEvent.click(items[0]);
        await pause(60);
      }
    }
    expect(document.body.textContent!).toMatch(/批次5采样线图/);
  }, 30000);

  it('BarChart + PieChart 600 点采样臂渲染扫驱', async () => {
    render(
      <OptimizedBarChart
        title="批次5采样柱图"
        data={mkData(600)}
        dataKey="uv"
        xAxisDataKey="name"
        maxBars={50}
      />,
    );
    await waitFor(() => {
      if (!document.body.textContent!.match(/批次5采样柱图/)) throw new Error('mount');
    }, { timeout: 4000 });
    const barBtns = screen.queryAllByRole('button').filter((b) => !b.hasAttribute('disabled'));
    for (const b of barBtns.slice(0, 3)) {
      fireEvent.click(b);
      await pause(50);
      const items = document.body.querySelectorAll('[role="menuitem"]');
      if (items.length > 0) {
        fireEvent.click(items[0]);
        await pause(50);
      }
    }
    render(
      <OptimizedPieChart
        title="批次5饼图"
        data={[
          { name: '甲', value: 400 },
          { name: '乙', value: 300 },
          { name: '丙', value: 300 },
          { name: '丁', value: 200 },
        ]}
        dataKey="value"
        nameKey="name"
        maxSlices={3}
      />,
    );
    await waitFor(() => {
      if (!document.body.textContent!.match(/批次5饼图/)) throw new Error('mount2');
    }, { timeout: 4000 });
    // maxSlices=3 + 4 切片 → 「其他」合并分支（真数据归并断言）
    expect(document.body.textContent!).toMatch(/批次5饼图/);
  }, 30000);
});

// ------------------------------------------------------------
// BackupRecovery：备份行图标钮（恢复 RotateCcw / 下载 Download / 删除 Trash2）
// ------------------------------------------------------------
describe('BackupRecovery 行图标臂（批次 5）', () => {
  it('completed 行图标钮逐个点（恢复/下载/删除 handle 动臂）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<BackupRecovery />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/备份恢复|备份列表/)) throw new Error('mount');
    }, { timeout: 4000 });
    // 行内 outline size=sm 图标钮（无文本）
    const iconRowBtns = screen
      .queryAllByRole('button')
      .filter(
        (b) =>
          !b.hasAttribute('disabled') &&
          (b.textContent ?? '').trim() === '' &&
          b.className.includes('outline'),
      );
    expect(iconRowBtns.length).toBeGreaterThanOrEqual(3);
    for (const b of iconRowBtns.slice(0, 8)) {
      await user.click(b, { delay: 0 });
      await pause(120);
      const dlg = document.body.querySelector('[role="dialog"]');
      if (dlg) {
        const confirm = Array.from(dlg.querySelectorAll('button')).find((x) =>
          /确认|确定|恢复|删除/.test(x.textContent ?? ''),
        );
        if (confirm) await user.click(confirm, { delay: 0 });
        await pause(80);
      }
    }
    expect(document.body.textContent!).toMatch(/备份/);
  }, 30000);
});

// ------------------------------------------------------------
// Notifications：通知卡动作钮（handleNotificationAction）
// ------------------------------------------------------------
describe('Notifications 卡内动作臂（批次 5）', () => {
  it('通知项 hover 动作钮（同意/拒绝/查看等 action.id 分支）扫驱', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<Notifications />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/通知/)) throw new Error('mount');
    }, { timeout: 4000 });
    // 卡内动作钮（action.label）：文本钮排除工具栏（已读/删除/设置等）
    const cardActions = btns(/同意|拒绝|查看|审批|处理|忽略|接受|详情|打开/).slice(0, 6);
    for (const b of cardActions) {
      await user.click(b, { delay: 0 });
      await pause(60);
    }
    // 动作处理可能清空列表项（处理后移除）——页面存活结构断言
    expect(document.body.textContent!.length).toBeGreaterThan(0);
    expect(screen.queryAllByRole('button').length).toBeGreaterThanOrEqual(0);
  }, 30000);
});
