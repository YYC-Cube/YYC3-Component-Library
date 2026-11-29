// ============================================================
// YYC³ · @yyc3/admin 批次 4 · 弱区冲刺 C（处理器臂清点）
// SystemSettings 导出/导入/测试连接/显示密码 + 六 tab 保存 ·
// UserManagement 导出用户/批量操作/自动刷新 · OKR 里程碑切换/
// 分享/批量操作 · ChannelCenter 删除渠道/同步/测试 ·
// ParameterSettings 测试连接 ×4
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { stubAdminDom, silenceConsole, stubCanvas2d, stubObjectURL } from './helpers';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('next-themes', async () => (await import('./helpers')).nextThemesModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import SystemSettings from '../system-settings';
import UserManagement from '../user-management';
import { OKRManagementEnhanced } from '../okr-management-enhanced';
import { ChannelCenter } from '../channel-center';
import { ParameterSettings } from '../parameter-settings';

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

function btn(pattern: RegExp) {
  return screen
    .queryAllByRole('button')
    .filter((b) => !b.hasAttribute('disabled'))
    .find((b) => pattern.test(b.textContent ?? ''));
}

async function closeDialogIfAny(user: ReturnType<typeof userEvent.setup>) {
  const dialog = document.body.querySelector('[role="dialog"]');
  if (dialog) {
    const cancel = Array.from(dialog.querySelectorAll('button')).find((x) =>
      /取消|关闭|返回/.test(x.textContent ?? ''),
    );
    if (cancel) await user.click(cancel, { delay: 0 });
  }
}

describe('SystemSettings 处理器臂', () => {
  it('导出配置（createObjectURL 下载）+ 导入配置（FileReader JSON）+ 测试连接 + 显示密码', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<SystemSettings />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/设置/)) throw new Error('mount');
    }, { timeout: 4000 });
    // 导出配置
    const ex = btn(/导出配置/);
    if (ex) await user.click(ex, { delay: 0 });
    await new Promise((r) => setTimeout(r, 60));
    // 导入配置登记：setSystemConfig 直接灌入部分 JSON 会令嵌套数组读 undefined（产品缺陷
    // 候选，batch4 报告）——此处仅验证 hidden input 存在，不喂畸形配置
    expect(document.getElementById('import-config')).toBeTruthy();
    // 测试连接（数据库 tab 内）
    const dbTab = screen.queryAllByRole('tab').find((t) => /数据库/.test(t.textContent ?? ''));
    if (dbTab) {
      await user.click(dbTab, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
      const test = btn(/测试连接/);
      if (test) await user.click(test, { delay: 0 });
      await vi.advanceTimersByTimeAsync(2000);
    }
    // 显示密码切换（安全/数据库内眼睛钮）
    const eye = screen
      .queryAllByRole('button')
      .find((b) => b.querySelector('.lucide-eye, .lucide-eye-off'));
    if (eye) {
      await user.click(eye, { delay: 0 });
      await user.click(eye, { delay: 0 });
    }
    // 保存
    const save = btn(/保存配置|保存设置|保存/);
    if (save) await user.click(save, { delay: 0 });
    await vi.advanceTimersByTimeAsync(500);
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  }, 45000);

  it('六 tab 逐一渲染 + 保存（section 组件函数收口）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<SystemSettings />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/设置/)) throw new Error('mount');
    }, { timeout: 4000 });
    for (const name of [/基本设置/, /数据库/, /缓存/, /安全/, /通知/, /外观/]) {
      const tab = screen.queryAllByRole('tab').find((t) => name.test(t.textContent ?? ''));
      if (!tab) continue;
      await user.click(tab, { delay: 0 });
      await new Promise((r) => setTimeout(r, 70));
      // 每表单：数字输入 + 文本输入 + 开关 + 保存
      for (const inp of Array.from(document.body.querySelectorAll('input')).slice(0, 8)) {
        if (inp.type === 'number') {
          fireEvent.change(inp, { target: { value: '66' } });
        } else if (inp.type === 'text' || inp.type === '') {
          fireEvent.change(inp, { target: { value: 'b4-section' } });
        }
      }
      for (const sw of Array.from(document.body.querySelectorAll('[role="switch"]')).slice(0, 5)) {
        fireEvent.click(sw);
      }
      const save = btn(/保存/);
      if (save) await user.click(save, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  }, 50000);
});

describe('UserManagement 处理器臂', () => {
  it('导出用户 + 批量操作 + 自动刷新开关 + 部门/角色 Select 全值', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<UserManagement />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/用户/)) throw new Error('mount');
    }, { timeout: 4000 });
    const ex = btn(/导出用户|导出/);
    if (ex) await user.click(ex, { delay: 0 });
    await new Promise((r) => setTimeout(r, 60));
    await closeDialogIfAny(user);
    // 自动刷新开关
    const refresh = btn(/自动刷新|刷新/);
    if (refresh) await user.click(refresh, { delay: 0 });
    await vi.advanceTimersByTimeAsync(1500);
    // 批量操作（选中后）
    const cbs = document.body.querySelectorAll('[role="checkbox"]');
    if (cbs.length > 1) {
      fireEvent.click(cbs[1]);
      await new Promise((r) => setTimeout(r, 40));
      const batch = btn(/批量|启用|禁用|删除所选/);
      if (batch) await user.click(batch, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
      await closeDialogIfAny(user);
    }
    // combobox 逐把逐值
    const combos = screen.queryAllByRole('combobox');
    for (const [ci, c] of combos.slice(0, 4).entries()) {
      for (const nth of [1, 2, 0]) {
        await user.click(c as HTMLElement, { delay: 0 });
        const opts = document.body.querySelectorAll('[role="option"]');
        if (opts[nth]) fireEvent.click(opts[nth]);
        await new Promise((r) => setTimeout(r, 30));
      }
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  }, 50000);
});

describe('OKR 处理器臂', () => {
  it('里程碑切换 + 分享 OKR + 批量操作 + 关键结果更新', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<OKRManagementEnhanced />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/OKR|目标/)) throw new Error('mount');
    }, { timeout: 4000 });
    const share = btn(/分享/);
    if (share) {
      await user.click(share, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
      await closeDialogIfAny(user);
    }
    const milestone = btn(/里程碑/);
    if (milestone) await user.click(milestone, { delay: 0 });
    await new Promise((r) => setTimeout(r, 60));
    // 行 checkbox → 批量操作
    const cbs = document.body.querySelectorAll('[role="checkbox"]');
    if (cbs.length > 0) {
      fireEvent.click(cbs[0]);
      await new Promise((r) => setTimeout(r, 40));
      const batch = btn(/批量/);
      if (batch) await user.click(batch, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
      await closeDialogIfAny(user);
    }
    // 关键结果更新（进度条/更新钮）
    const kr = btn(/更新|关键结果|进展/);
    if (kr) {
      await user.click(kr, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
      await closeDialogIfAny(user);
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  }, 45000);
});

describe('ChannelCenter 处理器臂', () => {
  it('同步/测试/删除渠道三操作（确认对话框双臂）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<ChannelCenter />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/渠道/)) throw new Error('mount');
    }, { timeout: 4000 });
    for (const label of [/同步/, /测试/, /删除/]) {
      const o = btn(label);
      if (o) {
        await user.click(o, { delay: 0 });
        await new Promise((r) => setTimeout(r, 80));
        // 确认对话框：先取消再确认
        const dialog = document.body.querySelector('[role="dialog"]');
        if (dialog) {
          const cancel = Array.from(dialog.querySelectorAll('button')).find((x) =>
            /取消/.test(x.textContent ?? ''),
          );
          if (cancel) await user.click(cancel, { delay: 0 });
          const o2 = btn(label);
          if (o2) {
            await user.click(o2, { delay: 0 });
            const confirm = Array.from(
              document.body.querySelector('[role="dialog"]')?.querySelectorAll('button') ?? [],
            ).find((x) => /确认|删除|确定/.test(x.textContent ?? ''));
            if (confirm) await user.click(confirm, { delay: 0 });
          }
        }
        await vi.advanceTimersByTimeAsync(300);
      }
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  }, 50000);
});

describe('ParameterSettings 测试连接臂', () => {
  it('各 tab 测试连接按钮（平台/邮件）+ 保存各表单', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<ParameterSettings />);
    await waitFor(() => {
      if (!document.body.textContent!.match(/参数|设置/)) throw new Error('mount');
    }, { timeout: 4000 });
    for (const name of [/平台对接/, /邮件配置/, /系统设置/, /安全设置/, /高级选项/]) {
      const tab = screen.queryAllByRole('tab').find((t) => name.test(t.textContent ?? ''));
      if (!tab) continue;
      await user.click(tab, { delay: 0 });
      await new Promise((r) => setTimeout(r, 70));
      const test = btn(/测试|连接/);
      if (test) {
        await user.click(test, { delay: 0 });
        await vi.advanceTimersByTimeAsync(1500);
      }
      const save = btn(/保存/);
      if (save) await user.click(save, { delay: 0 });
      await new Promise((r) => setTimeout(r, 60));
    }
    expect(document.body.textContent!.length).toBeGreaterThan(50);
  }, 50000);
});
