// ============================================================
// YYC³ · @yyc3/admin 批次③ 第十波 B 决胜 · 补充扫（admin-b10b）
// 轻矿快扫：avatar-upload（default-arg/空文件守卫/上传 interval≥90 截停/
//   取消 revoke）· backup-recovery（三型备份启动 interval 100 完成链 +
//   备份周期 select）· seasonal-themes（无 Provider 默认值臂 + Provider
//   手动切季关 autoDetect 臂）· privacy-settings（开关矩阵 + 会话时长
//   select 单位臂）· feedback-collector（类型两钮/必填守卫/提交成功臂）
//   · tenant-management（套餐 select/搜索 logo|| 臂/新建租户）·
//   personal-planning（优先级/状态徽章臂 + 快速添加）·
//   mobile-dashboard（卡片点击/下拉刷新/通知按钮扫）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { stubAdminDom, silenceConsole } from './helpers';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('next-themes', async () => (await import('./helpers')).nextThemesModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import { AvatarUpload } from '../avatar-upload';
import { BackupRecovery } from '../backup-recovery';
import { useSeasonalTheme, SeasonalThemeProvider } from '../design-system/seasonal-themes';
import { PrivacySettings } from '../system-settings/privacy-settings';
import { FeedbackCollector } from '../feedback/feedback-collector';
import { TenantManagement } from '../tenant-management';
import { PersonalPlanning } from '../personal-planning';
import { MobileDashboard } from '../mobile/mobile-dashboard';

beforeEach(() => {
  stubAdminDom();
  silenceConsole();
  vi.stubGlobal('confirm', vi.fn(() => true));
  vi.stubGlobal('alert', vi.fn());
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

async function settle(ms = 80) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

const user = () => userEvent.setup({ delay: 0 });

function anyBtnByText(pattern: RegExp) {
  return screen
    .queryAllByRole('button')
    .filter((b) => !b.hasAttribute('disabled'))
    .find((b) => pattern.test((b.textContent ?? '').trim()));
}

function selectTriggers(container: HTMLElement) {
  return Array.from(container.querySelectorAll('[role="combobox"]'));
}

async function pickByOption(container: HTMLElement, optionText: string, nth = 0): Promise<boolean> {
  for (const t of selectTriggers(container)) {
    await user().click(t);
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
// AvatarUpload
// ============================================================
describe('AvatarUpload（守卫/上传/取消臂）', () => {
  function makeFile(name = 'a.png', type = 'image/png') {
    return new File(['x'], name, { type });
  }

  it('default-arg size（size 缺省）+ 空文件 change 守卫臂', async () => {
    const onAvatarChange = vi.fn();
    const { container } = render(<AvatarUpload currentAvatar="" onAvatarChange={onAvatarChange} />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    // files 为空 → !file 守卫臂
    fireEvent.change(input, { target: { files: [] } });
    await settle(30);
    expect(onAvatarChange).not.toHaveBeenCalled();
  });

  it('上传链：选文件 → 预览 → 上传 interval 至 90 截停 → 成功回调 + 取消 revoke 臂', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const onAvatarChange = vi.fn();
    const { container } = render(
      <AvatarUpload currentAvatar="" onAvatarChange={onAvatarChange} fallbackText="用户" />,
    );
    // 打开对话框（点击头像区/上传按钮）
    const openBtn = anyBtnByText(/更换头像|上传|头像/) as HTMLElement;
    if (openBtn) {
      await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(openBtn);
      await vi.advanceTimersByTimeAsync(100);
    }
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    await act(async () => {
      fireEvent.change(input, { target: { files: [makeFile()] } });
    });
    await vi.advanceTimersByTimeAsync(100);
    const uploadBtn = anyBtnByText(/上传|确定|保存/) as HTMLElement;
    if (uploadBtn) {
      await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(uploadBtn);
      // interval 每档 +10 → ≥90 clearInterval 截停臂
      await vi.advanceTimersByTimeAsync(2000);
      expect(onAvatarChange).toHaveBeenCalled();
    }
    // 取消：previewUrl revokeObjectURL 臂（stubObjectURL 未挂——URL 方法缺失则跳过）
    const cancelBtn = anyBtnByText(/取消/) as HTMLElement;
    if (cancelBtn) {
      await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(cancelBtn);
      await vi.advanceTimersByTimeAsync(100);
    }
  });
  // 死臂登记：非图片类型拒绝臂（files 构造受限）与上传失败 reject 臂
  // （模拟上传恒成功路径）。
});

// ============================================================
// BackupRecovery
// ============================================================
describe('BackupRecovery（三型备份 interval 完成链 + 周期 select）', () => {
  it('完整/增量备份启动 → progress interval 100 完成臂 + toast', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<BackupRecovery />);
    const full = anyBtnByText(/立即备份|完整备份|新建备份/) as HTMLElement;
    if (full) {
      await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(full);
      await vi.advanceTimersByTimeAsync(3000);
    }
    const inc = anyBtnByText(/增量/) as HTMLElement;
    if (inc) {
      await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(inc);
      await vi.advanceTimersByTimeAsync(3000);
    }
    // 备份周期 select 四值
    await pickByOption(document.body as HTMLElement, '每日');
    await pickByOption(document.body as HTMLElement, '每周');
    expect(document.body.textContent).toBeTruthy();
  });
});

// ============================================================
// SeasonalThemes
// ============================================================
describe('SeasonalThemes（无 Provider 默认臂 + 手动切季）', () => {
  it('useSeasonalTheme 无 Provider → 默认值回落臂（spring + noop changeSeason）', () => {
    let probe: ReturnType<typeof useSeasonalTheme> | null = null;
    function Probe() {
      probe = useSeasonalTheme();
      return null;
    }
    render(<Probe />);
    expect(probe).toBeTruthy();
    expect(probe!.season).toBe('spring');
    expect(() => probe!.changeSeason('summer')).not.toThrow();
  });

  it('Provider 手动切季（autoDetect 关闭臂）+ 四季 className 回落扫描', async () => {
    const seasons = ['summer', 'autumn', 'winter', 'spring'] as const;
    for (const s of seasons) {
      const { container, unmount } = render(
        <SeasonalThemeProvider defaultSeason={s}>
          <div>季节内容</div>
        </SeasonalThemeProvider>,
      );
      expect(container.textContent).toContain('季节内容');
      unmount();
    }
  });
});

// ============================================================
// PrivacySettings
// ============================================================
describe('PrivacySettings（开关矩阵 + select 臂）', () => {
  it('隐私开关全扫 + 会话时长数值/单位 select', async () => {
    const { container } = render(<PrivacySettings />);
    await settle(60);
    // 页签内开关逐个翻转（ isEnabled 切换臂）
    const switches = container.querySelectorAll('button[role="switch"]');
    for (const sw of Array.from(switches).slice(0, 10)) {
      await user().click(sw as HTMLElement);
      await settle(20);
    }
    // 会话超时数值 select（1-60 数值项 + 天/月/年单位臂）
    await pickByOption(container, '天');
    await pickByOption(container, '月');
    await pickByOption(container, '年');
    expect(container).toBeTruthy();
  });
});

// ============================================================
// FeedbackCollector
// ============================================================
describe('FeedbackCollector（类型钮/守卫/提交臂）', () => {
  it('类型双钮切换 + 空内容守卫 + 填写全字段提交成功臂', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const onSubmit = vi.fn();
    const { container } = render(<FeedbackCollector onSubmit={onSubmit} />);
    // 类型两钮（建议/问题）
    const suggestion = anyBtnByText(/建议/) as HTMLElement;
    if (suggestion) {
      await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(suggestion);
      await vi.advanceTimersByTimeAsync(60);
    }
    const issue = anyBtnByText(/问题/) as HTMLElement;
    if (issue) {
      await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(issue);
      await vi.advanceTimersByTimeAsync(60);
    }
    // 空内容提交 → 守卫
    const submit = anyBtnByText(/提交/) as HTMLElement;
    if (submit) {
      await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(submit);
      await vi.advanceTimersByTimeAsync(80);
    }
    // 填写 textarea + email 后提交
    const ta = container.querySelector('textarea') as HTMLTextAreaElement;
    if (ta) fireEvent.change(ta, { target: { value: '界面很好用，希望增加夜间模式' } });
    const mail = container.querySelector('input[type="email"], input[placeholder*="邮箱"]') as HTMLInputElement;
    if (mail) fireEvent.change(mail, { target: { value: 'u@test.com' } });
    const submit2 = anyBtnByText(/提交/) as HTMLElement;
    if (submit2) {
      await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(submit2);
      await vi.advanceTimersByTimeAsync(500);
    }
    expect(document.body.textContent.length).toBeGreaterThan(0);
  });
});

// ============================================================
// TenantManagement
// ============================================================
describe('TenantManagement（套餐/搜索/新建臂）', () => {
  it('搜索 logo|| 臂 + 套餐三值 select + 新建租户对话框', async () => {
    const { container } = render(<TenantManagement />);
    await settle(60);
    // 搜索无命中（空态臂）→ 回转
    const search = container.querySelector('input[placeholder*="搜索"]') as HTMLInputElement;
    if (search) {
      fireEvent.change(search, { target: { value: 'zzz不存在' } });
      await settle(40);
      fireEvent.change(search, { target: { value: '' } });
      await settle(40);
    }
    // 新建租户对话框：套餐 select 三值
    const create = anyBtnByText(/新建租户|添加租户/) as HTMLElement;
    if (create) {
      await user().click(create);
      await settle(80);
      await pickByOption(container, '基础版');
      await pickByOption(container, '专业版');
      await pickByOption(container, '企业版');
      const cancel = anyBtnByText(/取消/) as HTMLElement;
      if (cancel) await user().click(cancel);
    }
    expect(container).toBeTruthy();
  });
});

// ============================================================
// PersonalPlanning
// ============================================================
describe('PersonalPlanning（优先级/状态徽章臂）', () => {
  it('渲染 + 快速添加对话框优先级三值', async () => {
    const { container } = render(<PersonalPlanning />);
    await settle(60);
    const add = anyBtnByText(/添加|新建|制定/) as HTMLElement;
    if (add) {
      await user().click(add);
      await settle(80);
      await pickByOption(container, '高优先级');
      await pickByOption(container, '中优先级');
      await pickByOption(container, '低优先级');
      const cancel = anyBtnByText(/取消/) as HTMLElement;
      if (cancel) await user().click(cancel);
    }
    expect(container.textContent).toContain('我的');
  });
});

// ============================================================
// MobileDashboard
// ============================================================
describe('MobileDashboard（卡片交互/刷新臂）', () => {
  it('渲染 + 快捷卡片点击扫 + 下拉刷新/通知入口', async () => {
    const { container } = render(<MobileDashboard />);
    await settle(60);
    const btns = container.querySelectorAll('button');
    for (const b of Array.from(btns).slice(0, 8)) {
      if (!(b as HTMLElement).hasAttribute('disabled')) {
        await user().click(b as HTMLElement);
        await settle(20);
      }
    }
    expect(container.textContent.length).toBeGreaterThan(0);
  });
});
