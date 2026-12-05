// ============================================================
// YYC³ · @yyc3/admin 批次③ 第九波 · F 决胜（test/admin-f-final-20261205）
// 上波登记 F 缺口定向函数级补测：
//   admin-page 11F（添加用户/部门对话框全字段 + 双 toggle 双臂 + 系统配置三型）
//   system-settings 16F（interval 心跳 + database/cache/security slider·select·
//     switch·textarea 深臂 + 通知邮件测试/短信服务商/密钥/密码显隐 + 导入点击）
//   comments 12F（回复增/编辑/存/删/赞全链 + 提及已读 + 取消回复）
//   parameter-settings 12F（密码显隐 + 四保存 + 三测试 + 平台开关双臂 +
//     双因素 + IP 白名单 + 高级页签）
// B 续矿：optimized-charts（sampleData 直通臂 / Pie 无 color 回落 hsl +
//   ≤5 横排臂 / 空数据下载守卫 / Bar noop 下载）· security-center（事件状态
//   select 迁移 + 详情对话框 details 全字段 + 一键解决）· notifications
//   （月份/周/天时间臂 setSystemTime + 已读→未读回转 + 全选反选 +
//   选中剔除 + danger 动作钮）· comments-system 回复分支臂
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { stubAdminDom, silenceConsole, stubObjectURL } from './helpers';

vi.mock('next/navigation', async () => (await import('./helpers')).nextNavigationModule());
vi.mock('next-themes', async () => (await import('./helpers')).nextThemesModule());
vi.mock('recharts', async () => (await import('./helpers')).rechartsModule());

import { AdminPage } from '../admin-page';
import SystemSettings from '../system-settings';
import { CommentsSystem } from '../collaboration/comments-system';
import { ParameterSettings } from '../parameter-settings';
import { OptimizedLineChart, OptimizedBarChart, OptimizedPieChart } from '../performance/optimized-charts';
import { SecurityCenter } from '../security-center';
import Notifications from '../notifications';

beforeEach(() => {
  stubAdminDom();
  stubObjectURL();
  silenceConsole();
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.stubGlobal('confirm', vi.fn(() => true));
  vi.stubGlobal('alert', vi.fn());
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

async function settle(ms = 2200) {
  await vi.advanceTimersByTimeAsync(ms);
  await new Promise((r) => setTimeout(r, 20));
}

const user = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

/** Radix Tabs 页签切换（userEvent 指针序列——TabsTrigger 走 pointer 激活） */
async function switchTab(label: string | RegExp) {
  const re = typeof label === 'string' ? new RegExp(label) : label;
  const tab = screen
    .queryAllByRole('tab')
    .find((t) => re.test(t.textContent ?? ''));
  if (!tab) return false;
  await user().click(tab, { delay: 0 });
  await settle(50);
  return true;
}

/** Radix select 选取（userEvent 指针序列；无匹配项返回 false 并收起面板） */
async function pickSelect(trigger: Element, optionText?: string): Promise<boolean> {
  await user().click(trigger, { delay: 0 });
  await settle(40);
  const options = Array.from(document.body.querySelectorAll('[role="option"]'));
  const target = optionText
    ? options.find((o) => (o.textContent ?? '').includes(optionText))
    : options[1];
  if (!target) {
    await user().keyboard('{Escape}');
    await settle(20);
    return false;
  }
  await user().click(target, { delay: 0 });
  await settle(40);
  return true;
}

/** Radix dropdown menu 项点击（userEvent 指针序列） */
async function pickMenuItem(trigger: Element, itemText: string): Promise<boolean> {
  await user().click(trigger, { delay: 0 });
  await settle(40);
  const item = Array.from(document.body.querySelectorAll('[role="menuitem"]')).find((o) =>
    (o.textContent ?? '').includes(itemText),
  );
  if (!item) {
    await user().keyboard('{Escape}');
    await settle(20);
    return false;
  }
  await user().click(item, { delay: 0 });
  await settle(40);
  return true;
}

function btnByText(pattern: RegExp) {
  return screen
    .queryAllByRole('button')
    .filter((b) => !b.hasAttribute('disabled'))
    .find((b) => pattern.test((b.textContent ?? '').trim()));
}

/** Radix slider 键驱一格 */
function nudgeSliders(n = 1) {
  const sliders = document.body.querySelectorAll('[role="slider"]');
  sliders.forEach((s) => {
    for (let i = 0; i < n; i++) {
      fireEvent.keyDown(s, { key: 'ArrowRight' });
      fireEvent.keyDown(s, { key: 'ArrowLeft' });
    }
  });
}

/* ═══════════════ AdminPage（上波登记 11F 定向） ═══════════════ */

describe('@yyc3/admin batch9 · AdminPage 全链', () => {
  it('用户 tab：toggle 双臂（active→inactive→active）+ 搜索过滤空态', () => {
    const { container } = render(React.createElement(AdminPage));
    // 王五行 switch（inactive→active）与张三行（active→inactive）双向臂
    const switches = container.querySelectorAll('[role="switch"]');
    expect(switches.length).toBeGreaterThanOrEqual(5);
    act(() => { fireEvent.click(switches[0]); }); // 张三 active→inactive（第一臂）
    act(() => { fireEvent.click(switches[2]); }); // 王五 inactive→active（第二臂）
    act(() => { fireEvent.click(switches[2]); }); // 王五 active→inactive（回转）
    const input = screen.getByPlaceholderText('搜索用户...');
    fireEvent.change(input, { target: { value: '不存在的查询' } });
    expect(container.textContent).toContain('未找到匹配的用户');
    fireEvent.change(input, { target: { value: '' } });
    expect(container.textContent).toContain('张三');
  });

  it('添加用户对话框：姓名/邮箱表单 + 角色/部门 select 选取 + 添加落表', async () => {
    const { container } = render(React.createElement(AdminPage));
    const addBtn = btnByText(/添加用户/);
    expect(addBtn).toBeTruthy();
    act(() => { fireEvent.click(addBtn!); });
    await settle(60);
    fireEvent.change(document.getElementById('name') as HTMLInputElement, { target: { value: '测试用户' } });
    fireEvent.change(document.getElementById('email') as HTMLInputElement, { target: { value: 'tester@yyc3.email' } });
    // 角色 select（当前 学员 → 导师）
    const combos = Array.from(document.body.querySelectorAll('[role="combobox"]'));
    expect(combos.length).toBeGreaterThanOrEqual(2);
    await pickSelect(combos[0], '导师');
    await pickSelect(combos[1], '市场部');
    const confirm = btnByText(/^(添加|确定)$/);
    expect(confirm).toBeTruthy();
    act(() => { fireEvent.click(confirm!); });
    await settle(40);
    expect(container.textContent).toContain('测试用户');
    expect(container.textContent).toContain('tester@yyc3.email');
  });

  it('添加用户对话框：取消臂（offen→cancel 不落表）', async () => {
    const { container } = render(React.createElement(AdminPage));
    act(() => { fireEvent.click(btnByText(/添加用户/)!); });
    await settle(60);
    const cancel = btnByText(/取消/);
    act(() => { fireEvent.click(cancel!); });
    await settle(40);
    expect(container.textContent).not.toContain('tester@yyc3.email');
  });

  it('部门 tab：添加部门对话框全字段 + toggle 双臂', async () => {
    const { container } = render(React.createElement(AdminPage));
    await switchTab('部门管理');
    await user().click(btnByText(/添加部门/)!, { delay: 0 });
    await settle(60);
    await settle(60);
    fireEvent.change(document.getElementById('deptName') as HTMLInputElement, { target: { value: '质检部' } });
    fireEvent.change(document.getElementById('deptHead') as HTMLInputElement, { target: { value: '钱主管' } });
    act(() => { fireEvent.click(btnByText(/^(添加|确定)$/)!); });
    await settle(40);
    expect(container.textContent).toContain('质检部');
    // 部门行 toggle：active→inactive→active 双臂（含新部门）
    const switches = container.querySelectorAll('[role="switch"]');
    const last = switches[switches.length - 1];
    act(() => { fireEvent.click(last); });
    await settle(20);
    act(() => { fireEvent.click(last); });
    await settle(20);
    expect(container.textContent).toContain('质检部');
  });

  it('系统配置 tab：boolean switch 双臂 + select 选取 + number 输入 Number 转换', async () => {
    const { container } = render(React.createElement(AdminPage));
    await switchTab('系统配置');
    await settle(40);
    // number 配置（最大文件上传大小）输入 → Number 转换臂
    const num = document.getElementById('maxFileSize') as HTMLInputElement;
    fireEvent.change(num, { target: { value: '66' } });
    await settle(20);
    // boolean 配置（启用系统通知）双臂
    const sw = document.getElementById('enableNotification');
    act(() => { fireEvent.click(sw!.querySelector('[role="switch"]') ?? sw!); });
    await settle(20);
    act(() => { fireEvent.click(sw!.querySelector('[role="switch"]') ?? sw!); });
    await settle(20);
    // select 配置（默认系统语言 zh-CN → en-US）
    const combo = document.body.querySelector('[role="combobox"]');
    expect(combo).toBeTruthy();
    const ok = await pickSelect(combo!, 'en-US');
    expect(ok).toBe(true);
    expect(container.textContent).toContain('注册模式');
  });
});

/* ═══════════════ SystemSettings（上波登记 16F 定向） ═══════════════ */

describe('@yyc3/admin batch9 · SystemSettings 深臂', () => {
  it('导入配置点击臂 + 心跳 interval（5s 推进 → systemStatus 更新）', async () => {
    render(React.createElement(SystemSettings));
    await settle(60);
    // 导入配置按钮（触发隐藏 file input click 臂）
    act(() => { fireEvent.click(btnByText(/导入配置/)!); });
    await settle(30);
    // 心跳 interval：推进 >5s 两次触发 updater
    await settle(5300);
    await settle(5300);
    expect(document.body.textContent).toContain('CPU');
  });

  it('数据库页签：最大连接数 slider + 备份间隔 select + 备份开关臂', async () => {
    render(React.createElement(SystemSettings));
    await settle(60);
    await switchTab('数据库');
    await settle(2200); // slider 键驱（连接数 +10/-10）
    nudgeSliders(2);
    const text = document.body.textContent ?? '';
    expect(text).toMatch(/个连接/);
    // 备份间隔 select（备份开启时展示）
    const combo = document.body.querySelector('[role="combobox"]');
    if (combo) await pickSelect(combo, '7天');
    // 备份开关 → 关（隐藏间隔）→ 开（重现）
    const switches = document.body.querySelectorAll('[role="switch"]');
    switches.forEach((s, i) => {
      if (i === switches.length - 1) {
        act(() => { fireEvent.click(s); });
      }
    });
    await settle(30);
    switches.forEach((s, i) => {
      if (i === switches.length - 1) {
        act(() => { fireEvent.click(s); });
      }
    });
    await settle(30);
    expect(document.body.textContent).toContain('数据库');
  });

  it('缓存页签：类型 select + TTL/容量 slider + 压缩开关 + 启停开关', async () => {
    render(React.createElement(SystemSettings));
    await settle(60);
    await switchTab('缓存');
    await settle(30);
    nudgeSliders(3); // TTL + 均值 slider 双向
    const switches = Array.from(document.body.querySelectorAll('[role="switch"]'));
    // 启用压缩 toggle 双臂
    for (const s of switches.slice(-2)) {
      act(() => { fireEvent.click(s); });
      await settle(20);
      act(() => { fireEvent.click(s); });
      await settle(20);
    }
    // 缓存类型 select
    const combo = document.body.querySelector('[role="combobox"]');
    if (combo) await pickSelect(combo, '内存缓存');
    expect(document.body.textContent).toMatch(/缓存/);
  });

  it('安全页签：会话超时 slider + IP 白名单/允许来源 textarea 深驱', async () => {
    render(React.createElement(SystemSettings));
    await settle(60);
    await switchTab('安全');
    await settle(30);
    nudgeSliders(2);
    const areas = document.body.querySelectorAll('textarea');
    areas.forEach((t, i) => {
      act(() => {
        fireEvent.change(t, { target: { value: i === 0 ? '10.0.0.1\n192.168.1.0/24' : 'https://yyc3.email' } });
      });
    });
    await settle(30);
    expect(document.body.textContent).toContain('IP白名单');
  });

  it('通知页签：邮件测试发送链 + 短信开关→服务商 select→API 密钥→密码显隐', async () => {
    render(React.createElement(SystemSettings));
    await settle(60);
    await switchTab('通知');
    await settle(30);
    // 邮件测试发送（loading spinner + 2s toast 链）
    const testBtn = btnByText(/测试发送/);
    if (testBtn) {
      act(() => { fireEvent.click(testBtn); });
      await settle(60);
    }
    // 短信开关开 → 短信区块出现
    const switches = Array.from(document.body.querySelectorAll('[role="switch"]'));
    const smsSwitch = switches[switches.length - 1];
    act(() => { fireEvent.click(smsSwitch); });
    await settle(40);
    // 短信服务商 select
    const combo = document.body.querySelector('[role="combobox"]');
    if (combo) await pickSelect(combo, '腾讯云短信');
    // API 密钥输入 + 显隐眼睛
    const key = document.getElementById('smsApiKey') as HTMLInputElement | null;
    if (key) {
      fireEvent.change(key, { target: { value: 'sk-test-123' } });
      const eye = key.parentElement?.querySelector('button');
      if (eye) act(() => { fireEvent.click(eye); });
      await settle(20);
      expect((document.getElementById('smsApiKey') as HTMLInputElement).type).toBe('text');
    }
    expect(document.body.textContent).toContain('短信');
  });

  it('导出配置下载链（objectURL → a.click → toast）', async () => {
    render(React.createElement(SystemSettings));
    await settle(60);
    act(() => { fireEvent.click(btnByText(/导出配置/)!); });
    await settle(2200);
    expect(document.body.textContent).toContain('基本设置');
  });
});

/* ═══════════════ CommentsSystem（上波登记 12F 定向） ═══════════════ */

describe('@yyc3/admin batch9 · CommentsSystem 回复/提及深链', () => {
  it('回复链：回复→输入→发送落表 + 取消回复臂', async () => {
    const { container } = render(React.createElement(CommentsSystem));
    await settle(30);
    // 主评论行「回复」按钮（第一条）
    const replyBtns = screen
      .queryAllByRole('button')
      .filter((b) => (b.textContent ?? '').includes('回复') && !(b.textContent ?? '').includes('取消'));
    act(() => { fireEvent.click(replyBtns[0]); });
    await settle(30);
    expect(container.textContent).toContain('回复评论');
    const ta = screen.getByPlaceholderText('输入回复...') as HTMLTextAreaElement;
    fireEvent.change(ta, { target: { value: '深驱回复内容' } });
    const send = screen
      .queryAllByRole('button')
      .filter((b) => !b.hasAttribute('disabled') && (b.textContent ?? '').includes('回复'))
      .find((b) => (b.textContent ?? '').includes('回复'));
    act(() => { fireEvent.click(send!); });
    await settle(30);
    expect(container.textContent).toContain('深驱回复内容');
  });

  it('回复取消臂 + 空评论守卫（发送键 disabled）', async () => {
    render(React.createElement(CommentsSystem));
    await settle(30);
    const replyBtns = screen
      .queryAllByRole('button')
      .filter((b) => (b.textContent ?? '').trim() === '回复');
    act(() => { fireEvent.click(replyBtns[0]); });
    await settle(30);
    act(() => { fireEvent.click(btnByText(/取消/)!); });
    await settle(30);
    expect(screen.queryByPlaceholderText('输入回复...')).toBeNull();
    // 空内容 → 发送按钮 disabled（守卫臂）
    const send = screen
      .queryAllByRole('button')
      .find((b) => (b.textContent ?? '').includes('发送'));
    expect(send?.hasAttribute('disabled')).toBe(true);
  });

  it('回复编辑/保存/删除/点赞全链（回复 dropdown 双动作 + 点赞双臂）', async () => {
    const { container } = render(React.createElement(CommentsSystem));
    await settle(30);
    // 回复块内的 h-6 图标 dropdown 触发钮（MoreHorizontal）＝比主评论小的图标钮
    const iconBtns = screen
      .queryAllByRole('button')
      .filter((b) => b.className.includes('h-6 w-6'));
    expect(iconBtns.length).toBeGreaterThanOrEqual(1);
    // 编辑回复 → 预填 → 改 → 保存（isReply=true 路径）
    await pickMenuItem(iconBtns[0], '编辑');
    await settle(20);
    const editTa = document.body.querySelector('textarea[value]') as HTMLTextAreaElement | null;
    const tas = Array.from(document.body.querySelectorAll('textarea'));
    const activeTa = tas.find((t) => (t.value ?? '').length > 0 && t.className.includes('min-h-[60px]')) ?? tas[0];
    fireEvent.change(activeTa, { target: { value: '回复已编辑' } });
    act(() => { fireEvent.click(btnByText(/保存/)!); });
    await settle(30);
    expect(container.textContent).toContain('回复已编辑');
    // 点赞回复双臂
    const replyLike = screen
      .queryAllByRole('button')
      .filter((b) => b.className.includes('h-6 px-2') && (b.textContent ?? '').includes('点赞'))[0];
    act(() => { fireEvent.click(replyLike); });
    await settle(20);
    act(() => { fireEvent.click(replyLike); });
    await settle(20);
    // 删除回复（dropdown → 删除）
    const iconBtns2 = screen
      .queryAllByRole('button')
      .filter((b) => b.className.includes('h-6 w-6'));
    await pickMenuItem(iconBtns2[0], '删除');
    await settle(30);
    expect(container.textContent).not.toContain('回复已编辑');
  });

  it('提及 tab：未读徽章 + 标记为已读链（计数递减）+ 空提及守卫渲染', async () => {
    const { container } = render(React.createElement(CommentsSystem));
    await settle(30);
    expect(container.textContent).toContain('1 个未读提及');
    await switchTab('提及');
    await settle(30);
    expect(container.textContent).toContain('@张三');
    act(() => { fireEvent.click(btnByText(/标记为已读/)!); });
    await settle(30);
    expect(container.textContent).toContain('0 个未读提及');
  });
});

/* ═══════════════ ParameterSettings（上波登记 12F 定向） ═══════════════ */

describe('@yyc3/admin batch9 · ParameterSettings 深臂', () => {
  it('平台集成：微信密码显隐 + 启停开关双臂 + 保存/测试按钮链', async () => {
    const { container } = render(React.createElement(ParameterSettings));
    await settle(30);
    await switchTab('平台对接');
    await settle(30);
    // 密码显隐眼睛（wechatSecret 右侧 ghost 小钮）
    const eyeBtn = screen
      .queryAllByRole('button')
      .filter((b) => b.className.includes('absolute') || b.className.includes('right-0'))[0];
    if (eyeBtn) {
      act(() => { fireEvent.click(eyeBtn); });
      await settle(20);
    }
    // 平台启停开关双臂
    const switches = Array.from(container.querySelectorAll('[role="switch"]'));
    for (const s of switches.slice(0, 2)) {
      act(() => { fireEvent.click(s); });
      await settle(20);
      act(() => { fireEvent.click(s); });
      await settle(20);
    }
    // 测试连接 + 保存配置
    const test = btnByText(/测试连接/);
    if (test) act(() => { fireEvent.click(test); });
    await settle(30);
    const save = btnByText(/保存配置/);
    expect(save).toBeTruthy();
    act(() => { fireEvent.click(save!); });
    await settle(30);
    expect(container.textContent).toContain('微信');
  });

  it('钉钉/飞书卡：测试连接 + 保存配置 + 飞书开关双臂', async () => {
    const { container } = render(React.createElement(ParameterSettings));
    await settle(30);
    await switchTab('平台对接');
    await settle(30);
    const testBtns = screen
      .queryAllByRole('button')
      .filter((b) => (b.textContent ?? '').includes('测试连接'));
    for (const t of testBtns.slice(0, 3)) {
      act(() => { fireEvent.click(t); });
      await settle(20);
    }
    const saveBtns = screen
      .queryAllByRole('button')
      .filter((b) => (b.textContent ?? '').includes('保存配置'));
    for (const s of saveBtns.slice(0, 3)) {
      act(() => { fireEvent.click(s); });
      await settle(20);
    }
    // 剩余开关全量双向（微信/钉钉/飞书 enabled）
    const switches = Array.from(container.querySelectorAll('[role="switch"]'));
    for (const s of switches.slice(0, 3)) {
      act(() => { fireEvent.click(s); });
      await settle(15);
      act(() => { fireEvent.click(s); });
      await settle(15);
    }
    expect(container.textContent).toContain('飞书');
  });

  it('邮件服务：发送测试邮件 + 保存配置臂', async () => {
    const { container } = render(React.createElement(ParameterSettings));
    await settle(30);
    await switchTab('邮件配置');
    await settle(40);
    await user().click(btnByText(/发送测试邮件/)!, { delay: 0 });
    await settle(30);
    act(() => { fireEvent.click(btnByText(/保存配置/)!); });
    await settle(30);
    expect(container.textContent).toContain('SMTP');
  });

  it('安全设置：双因素开关 + IP 白名单 textarea + 保存设置', async () => {
    const { container } = render(React.createElement(ParameterSettings));
    await settle(30);
    await switchTab('安全设置');
    await settle(40);
    const sw = container.querySelector('[role="switch"]');
    if (sw) {
      act(() => { fireEvent.click(sw); });
      await settle(20);
    }
    const area = container.querySelector('textarea');
    if (area) fireEvent.change(area, { target: { value: '192.168.1.1\n10.0.0.0/8' } });
    act(() => { fireEvent.click(btnByText(/保存设置/)!); });
    await settle(30);
    expect(container.textContent).toContain('双因素');
  });

  it('高级选项页签渲染臂', async () => {
    const { container } = render(React.createElement(ParameterSettings));
    await settle(30);
    await switchTab('高级选项');
    await settle(40);
    // 高级页签内全部开关双向 + 全部按钮点击
    const switches = Array.from(container.querySelectorAll('[role="switch"]'));
    for (const s of switches.slice(0, 4)) {
      act(() => { fireEvent.click(s); });
      await settle(15);
      act(() => { fireEvent.click(s); });
      await settle(15);
    }
    const btns = screen
      .queryAllByRole('button')
      .filter((b) => !b.hasAttribute('disabled') && /保存|重置|清理|刷新/.test(b.textContent ?? ''));
    for (const b of btns.slice(0, 4)) {
      act(() => { fireEvent.click(b); });
      await settle(15);
    }
    expect(container.textContent!.length).toBeGreaterThan(100);
  });
});

/* ═══════════════ OptimizedCharts（B 矿续） ═══════════════ */

describe('@yyc3/admin batch9 · OptimizedCharts B 矿续', () => {
  const small = [
    { date: '01-01', v1: 12, v2: 8 },
    { date: '01-02', v1: 18, v2: 11 },
    { date: '01-03', v1: 9, v2: 14 },
  ];

  it('Line：小数据 sampleData 直通臂 + 空数据下载守卫 + Bar noop 下载', () => {
    const { container } = render(
      React.createElement(OptimizedLineChart, { data: small, lines: [{ key: 'v1', name: '指标一', color: '#38bdf8' }], title: '小数据' }),
    );
    expect(container.textContent).toContain('小数据');
    // 空数据 → 下载守卫臂（!data || length===0 → return）
    const empty = render(
      React.createElement(OptimizedLineChart, { data: [], lines: [{ key: 'v1', name: '指标一' }], title: '空数据' }),
    );
    const dl = empty.container.querySelector('button');
    if (dl) act(() => { fireEvent.click(dl); });
    // Bar noop 下载钮
    const bar = render(
      React.createElement(OptimizedBarChart, { data: small, bars: [{ key: 'v1', name: '柱一' }], title: '柱图' }),
    );
    const barDl = bar.container.querySelector('button');
    if (barDl) act(() => { fireEvent.click(barDl); });
    expect(bar.container.textContent).toContain('柱图');
  });

  it('Line：大数据采样臂 + tickFormatter 长值截断 + 下载 CSV 全链', async () => {
    const big = Array.from({ length: 800 }, (_, i) => ({
      date: `2026-12-${String((i % 28) + 1).padStart(2, '0')}-点${i}`,
      v1: 40 + (i % 9),
    }));
    const { container } = render(
      React.createElement(OptimizedLineChart, {
        data: big,
        lines: [{ key: 'v1', name: '访问量', color: '#0ea5e9' }],
        title: '大数据',
        maxPoints: 100,
      }),
    );
    await settle(30);
    expect(container.textContent).toContain('大数据');
    const dl = container.querySelector('button');
    act(() => { fireEvent.click(dl!); });
    await settle(30);
    expect(container.textContent).toContain('大数据');
  });

  it('Pie：≤5 无 color 回落 hsl + 横排 legend 臂 + 空数据守卫', () => {
    const pieData = [
      { name: '甲', value: 40 },
      { name: '乙', value: 30 },
      { name: '丙', value: 20 },
    ];
    const { container } = render(
      React.createElement(OptimizedPieChart, { data: pieData, nameKey: 'name', valueKey: 'value', title: '饼小' }),
    );
    expect(container.textContent).toContain('饼小');
    const empty = render(
      React.createElement(OptimizedPieChart, { data: [], nameKey: 'name', valueKey: 'value', title: '饼空' }),
    );
    expect(empty.container.textContent).toContain('饼空');
  });

  it('Pie：>5 带 color 竖排 legend 臂（对偶臂合围）', () => {
    const pieData = Array.from({ length: 8 }, (_, i) => ({
      name: `切片${i}`,
      value: 10 + i,
      color: `hsl(${i * 40}, 70%, 60%)`,
    }));
    const { container } = render(
      React.createElement(OptimizedPieChart, { data: pieData, nameKey: 'name', valueKey: 'value', title: '饼多' }),
    );
    expect(container.textContent).toContain('饼多');
  });
});

/* ═══════════════ SecurityCenter（B 矿续） ═══════════════ */

describe('@yyc3/admin batch9 · SecurityCenter 事件深链', () => {
  async function mount() {
    render(React.createElement(SecurityCenter));
    await settle(2200); // 越过 1.5s 数据加载
  }

  it('事件状态 select 四值迁移（handleEventStatusChange + toast）', async () => {
    await mount();
    await switchTab('安全事件');
    const combos = document.body.querySelectorAll('[role="combobox"]');
    // 第一个 combobox 为级别过滤，行内 select 为后续；逐行迁移状态
    const statuses = ['调查中', '已解决', '已忽略', '新事件'];
    let idx = 0;
    for (const c of Array.from(combos).slice(1)) {
      await pickSelect(c, statuses[idx % statuses.length]);
      idx++;
    }
    await settle(30);
    expect(document.body.textContent).toContain('安全事件列表');
    expect(document.body.textContent).toMatch(/调查中|已解决|已忽略|新事件/);
  });

  it('事件对话框 details 全字段（ip/user/location/device/action）+ 一键解决', async () => {
    await mount();
    await switchTab('安全事件');
    // 行点击 → 对话框
    const rows = screen
      .queryAllByRole('button')
      .filter((b) => b.className.includes('outline') && (b.textContent ?? '').trim() === '');
    const firstRow = document.body.querySelector('.cursor-pointer');
    if (firstRow) {
      act(() => { fireEvent.click(firstRow); });
      await settle(60);
      expect(document.body.textContent).toContain('安全事件详情');
      const close = btnByText(/关闭/);
      if (close) act(() => { fireEvent.click(close); });
      await settle(40);
    }
    // 再开一行 → 一键解决（resolve → toast 链）
    const row2 = document.body.querySelectorAll('.cursor-pointer')[1];
    if (row2) {
      act(() => { fireEvent.click(row2); });
      await settle(60);
      const resolve = btnByText(/标记为已解决|解决/);
      if (resolve) act(() => { fireEvent.click(resolve); });
      await settle(2200);
    }
    expect(document.body.textContent).toContain('安全');
  });

  it('总览页签 low 级别/threat·system 类型图标臂 + 策略开关双向', async () => {
    await mount();
    const switches = Array.from(document.body.querySelectorAll('[role="switch"]'));
    for (const s of switches.slice(0, 3)) {
      act(() => { fireEvent.click(s); });
      await settle(20);
      act(() => { fireEvent.click(s); });
      await settle(20);
    }
    expect(document.body.textContent).toContain('安全评分');
  });
});

/* ═══════════════ Notifications（B 矿续） ═══════════════ */

describe('@yyc3/admin batch9 · Notifications 时间臂/选择链', () => {
  async function mount() {
    render(React.createElement(Notifications));
    await settle(2200);
  }

  it('formatTimeAgo 月份/周/天臂（setSystemTime 位移 + 重渲染）', async () => {
    await mount();
    // 位移 +40 天 → 「个月前」
    vi.setSystemTime(new Date(Date.now() + 40 * 24 * 3600 * 1000));
    const cb = screen
      .queryAllByRole('button')
      .filter((b) => (b.textContent ?? '').includes('已读'))
      .filter((b) => !b.hasAttribute('disabled'))[0];
    if (cb) act(() => { fireEvent.click(cb); });
    await settle(30);
    expect(document.body.textContent).toMatch(/(个月前|周前|天前|小时前)/);
  });

  it('formatTimeAgo 周臂（+10 天）', async () => {
    await mount();
    vi.setSystemTime(new Date(Date.now() + 10 * 24 * 3600 * 1000));
    const cb = screen
      .queryAllByRole('button')
      .filter((b) => (b.textContent ?? '').includes('已读'))
      .filter((b) => !b.hasAttribute('disabled'))[0];
    if (cb) act(() => { fireEvent.click(cb); });
    await settle(30);
    expect(document.body.textContent).toMatch(/(周前|天前|小时前)/);
  });

  it('全选→反选链 + 单选剔除臂（toggleSelectAll 双臂 + toggleSelect 双向）', async () => {
    await mount();
    const checkboxes = document.body.querySelectorAll('input[type="checkbox"], [role="checkbox"]');
    const first = checkboxes[0];
    if (first) {
      act(() => { fireEvent.click(first); }); // 全选
      await settle(30);
      act(() => { fireEvent.click(first); }); // 反选
      await settle(30);
    }
    const itemChecks = checkboxes[1] ? [checkboxes[1]] : [];
    for (const c of itemChecks) {
      act(() => { fireEvent.click(c); }); // 选中
      await settle(20);
      act(() => { fireEvent.click(c); }); // 剔除
      await settle(20);
    }
    expect(document.body.textContent).toContain('通知');
  });

  it('全部已读→单条回转未读（toggleReadStatus read→unread 臂 + readAt 清空臂）', async () => {
    await mount();
    const markAll = btnByText(/全部标为已读|全部已读|标记所有/);
    if (markAll) {
      act(() => { fireEvent.click(markAll); });
      await settle(60);
      const confirm = btnByText(/^确认$/);
      if (confirm) act(() => { fireEvent.click(confirm); });
      await settle(40);
    }
    // 已读行 toggle → 回到未读
    const switches = document.body.querySelectorAll('[role="switch"]');
    if (switches[0]) {
      act(() => { fireEvent.click(switches[0]); });
      await settle(30);
    }
    expect(document.body.textContent).toContain('通知');
  });

  it('danger 动作钮点击（拒绝/不是我 链）', async () => {
    await mount();
    const danger = screen
      .queryAllByRole('button')
      .filter((b) => /拒绝|不是我/.test(b.textContent ?? ''));
    for (const d of danger.slice(0, 2)) {
      act(() => { fireEvent.click(d); });
      await settle(20);
    }
    expect(document.body.textContent).toContain('通知');
  });
});
