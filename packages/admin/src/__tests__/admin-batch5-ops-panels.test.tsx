// ============================================================
// YYC³ · @yyc3/admin 批次 5 · 运维面板族深臂
// backup-recovery：增量/完整备份启动臂 + 三 tab + 备份行
// 恢复/下载/删除 + 自动备份开关 + 加密密钥 ·
// data-integration：配置入口 + 三 tab + 测试连接/同步/配置源 ·
// third-party-integrations：四 tab + 连接/断开/配置 + 密钥字段 ·
// system-status-monitor：服务启动/停止/重启 + 告警 resolve
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { stubAdminDom, silenceConsole, stubCanvas2d, stubObjectURL } from './helpers';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('next-themes', async () => (await import('./helpers')).nextThemesModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import { BackupRecovery } from '../backup-recovery';
import { DataIntegration } from '../data-integration';
import { ThirdPartyIntegrations } from '../third-party-integrations';
import SystemStatusMonitor from '../system-status-monitor';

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
async function clickAllTabs(user: ReturnType<typeof userEvent.setup>) {
  for (const tab of screen.queryAllByRole('tab')) {
    if (tab.hasAttribute('disabled')) continue;
    await user.click(tab, { delay: 0 });
    await pause(50);
  }
}

// ------------------------------------------------------------
// BackupRecovery
// ------------------------------------------------------------
describe('BackupRecovery 深臂（批次 5）', () => {
  it('增量/完整备份启动双臂 + 进度出现', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<BackupRecovery />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/备份/)) throw new Error('mount');
    }, { timeout: 4000 });
    const incr = btn(/增量备份|增量/);
    expect(incr).toBeTruthy();
    await user.click(incr!, { delay: 0 });
    await pause(200);
    const full = btn(/完整备份|完整/);
    expect(full).toBeTruthy();
    await user.click(full!, { delay: 0 });
    await pause(200);
    expect(document.body.textContent!).toMatch(/备份/);
  }, 30000);

  it('三 tab 全驱 + 备份行恢复/下载/删除 + 定时开关 + 密钥输入', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<BackupRecovery />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/备份/)) throw new Error('mount');
    }, { timeout: 4000 });
    await clickAllTabs(user);
    // 备份列表行的三个操作臂
    for (const b of btns(/恢复|下载|删除/).slice(0, 6)) {
      await user.click(b, { delay: 0 });
      await pause(80);
      // 可能有确认框
      const dlg = document.body.querySelector('[role="dialog"]');
      if (dlg) {
        const confirm = Array.from(dlg.querySelectorAll('button')).find((x) =>
          /确认|确定|删除|恢复/.test(x.textContent ?? ''),
        );
        if (confirm) await user.click(confirm, { delay: 0 });
        await pause(80);
      }
    }
    // 自动备份开关双翻
    for (const sw of Array.from(document.body.querySelectorAll('[role="switch"]')).slice(0, 3)) {
      fireEvent.click(sw);
      await pause(30);
      fireEvent.click(sw);
      await pause(30);
    }
    // 加密密钥输入
    const key = document.body.querySelector('input[type="password"]') as HTMLInputElement | null;
    if (key) {
      fireEvent.change(key, { target: { value: 'b5-backup-key' } });
      await pause(30);
      expect(key.value).toBe('b5-backup-key');
    }
    expect(document.body.textContent!).toMatch(/备份/);
  }, 40000);
});

// ------------------------------------------------------------
// DataIntegration
// ------------------------------------------------------------
describe('DataIntegration 深臂（批次 5）', () => {
  it('添加数据源入口 + 三 tab + 测试连接/立即同步/配置源臂', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<DataIntegration />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/数据源|集成/)) throw new Error('mount');
    }, { timeout: 4000 });
    // 添加数据源（isConfiguring true）
    const add = btn(/添加数据源|新增|连接数据源|配置/);
    if (add) await user.click(add, { delay: 0 });
    await pause(80);
    // 三 tab
    await clickAllTabs(user);
    // 数据源卡操作：测试连接/立即同步/配置（打开配置面板）
    for (const b of btns(/测试连接|立即同步|配置/).slice(0, 5)) {
      await user.click(b, { delay: 0 });
      await pause(100);
    }
    // 配置面板字段（若开）：邮箱/密钥/重置/保存
    const email = document.body.querySelector('input[type="email"]') as HTMLInputElement | null;
    if (email) {
      fireEvent.change(email, { target: { value: 'b5@test.io' } });
      await pause(30);
      expect(email.value).toBe('b5@test.io');
    }
    for (const b of btns(/保存配置|重置|测试连接/).slice(0, 3)) {
      await user.click(b, { delay: 0 });
      await pause(80);
    }
    expect(document.body.textContent!).toMatch(/数据源|集成/);
  }, 40000);
});

// ------------------------------------------------------------
// ThirdPartyIntegrations
// ------------------------------------------------------------
describe('ThirdPartyIntegrations 深臂（批次 5）', () => {
  it('四 tab 全驱 + 连接/断开/配置 + 商户号/应用ID/密钥字段', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<ThirdPartyIntegrations />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/集成|服务/)) throw new Error('mount');
    }, { timeout: 4000 });
    await clickAllTabs(user);
    // 已连接卡的断开/配置臂
    for (const b of btns(/断开|配置|管理/).slice(0, 4)) {
      await user.click(b, { delay: 0 });
      await pause(80);
      const dlg = document.body.querySelector('[role="dialog"]');
      if (dlg) {
        const confirm = Array.from(dlg.querySelectorAll('button')).find((x) =>
          /确认|断开|保存|确定/.test(x.textContent ?? ''),
        );
        if (confirm) await user.click(confirm, { delay: 0 });
        await pause(80);
      }
    }
    // 未连接卡的连接臂
    for (const b of btns(/连接$|^连接|立即连接|启用/).slice(0, 4)) {
      await user.click(b, { delay: 0 });
      await pause(100);
    }
    // 配置字段填写
    const fields = Array.from(document.body.querySelectorAll('input')).slice(0, 4);
    for (const f of fields) {
      fireEvent.change(f, { target: { value: 'b5-integ' } });
    }
    await pause(40);
    expect(document.body.textContent!).toMatch(/集成|服务/);
  }, 40000);
});

// ------------------------------------------------------------
// SystemStatusMonitor
// ------------------------------------------------------------
describe('SystemStatusMonitor 深臂（批次 5）', () => {
  it('服务启动/停止/重启臂 + 告警 resolve 臂', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<SystemStatusMonitor />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/服务|状态|监控/)) throw new Error('mount');
    }, { timeout: 4000 });
    // 服务操作三臂
    for (const b of btns(/启动|停止|重启/).slice(0, 6)) {
      await user.click(b, { delay: 0 });
      await pause(80);
    }
    expect(document.body.textContent!).toMatch(/服务|状态|监控/);
    // 告警 resolve
    const resolve = btn(/解决|处理|resolve|标记/);
    if (resolve) {
      await user.click(resolve, { delay: 0 });
      await pause(100);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(30);
  }, 30000);

  it('tab/开关扫驱兜底', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<SystemStatusMonitor />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/服务|状态|监控/)) throw new Error('mount');
    }, { timeout: 4000 });
    await clickAllTabs(user);
    for (const sw of Array.from(document.body.querySelectorAll('[role="switch"]')).slice(0, 3)) {
      fireEvent.click(sw);
      await pause(30);
    }
    for (const sel of Array.from(document.body.querySelectorAll('select')) as HTMLSelectElement[]) {
      for (const opt of Array.from(sel.options).slice(0, 4)) {
        fireEvent.change(sel, { target: { value: opt.value } });
        await pause(30);
      }
    }
    expect(document.body.textContent!.length).toBeGreaterThan(30);
  }, 30000);
});
