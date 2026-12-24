// ============================================================
// YYC³ · @yyc3/design 批次② 第二波 · 受控对话框深表单 + 配置落定链
// SettingsDialog 四页签全交互（开关/下拉/滑杆/保存取消）
// ProfileDialog 资料编辑 + 保存异步链
// WeChatMenuSync isConfigured 落定链（配置→同步/获取成功 + 菜单增删改）
// ParameterSettings 五页签 + 菜单项创建/编辑/删除 + 系统参数/界面设置保存
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

const routerPush = vi.fn();
vi.mock('next/navigation', () => ({
  usePathname: () => '/settings',
  useRouter: () => ({ push: routerPush, replace: vi.fn(), back: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
}));

import {
  stubResizeObserver,
  stubMatchMedia,
  stubPointerCapture,
  stubIntersectionObserver,
  stubElementFromPoint,
  silenceConsole,
} from '../../../ui/src/__tests__/helpers';

import {
  SettingsDialog,
  ProfileDialog,
  WeChatMenuSync,
  ParameterSettings,
} from '../index';

beforeEach(() => {
  stubResizeObserver();
  stubMatchMedia();
  stubPointerCapture();
  stubIntersectionObserver();
  stubElementFromPoint();
  vi.stubGlobal('alert', vi.fn());
  vi.stubGlobal('confirm', vi.fn(() => true));
  vi.stubGlobal('open', vi.fn());
  silenceConsole();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

/** Radix Tabs 第一波登记坑：jsdom 下激活需 mouseDown 先行 */
function activateTab(name: string) {
  const tab = screen
    .getAllByRole('tab')
    .find((t) => t.textContent?.includes(name));
  if (!tab) return false;
  fireEvent.mouseDown(tab);
  fireEvent.click(tab);
  return true;
}

async function pickSelect(combobox: HTMLElement, optionText: string) {
  const user = userEvent.setup();
  await user.click(combobox);
  const opt = Array.from(document.body.querySelectorAll('[role="option"]')).find(
    (o) => o.textContent?.includes(optionText),
  );
  if (opt) await user.click(opt);
}

describe('@yyc3/design 批次② · SettingsDialog 受控对话框深表单', () => {
  it('外观页签：主题/语言下拉 + 字号滑杆 + 紧凑/动画开关全交互', async () => {
    const onOpenChange = vi.fn();
    const { container } = render(
      React.createElement(SettingsDialog, { open: true, onOpenChange }),
    );
    expect(screen.getByText('系统设置')).toBeTruthy();

    // 主题模式下拉 → 深色模式（受控 state 分支）
    const combo = document.body.querySelector('[role="combobox"]');
    expect(combo).not.toBeNull();
    await pickSelect(combo as HTMLElement, '深色模式');

    // 语言下拉 → English
    const combos = document.body.querySelectorAll('[role="combobox"]');
    if (combos[1]) await pickSelect(combos[1] as HTMLElement, 'English');

    // 字号滑杆：聚焦 + 方向键（onValueChange 分支）
    const slider = document.body.querySelector('[role="slider"]');
    if (slider) {
      (slider as HTMLElement).focus();
      fireEvent.keyDown(slider, { key: 'ArrowRight' });
      fireEvent.keyDown(slider, { key: 'ArrowLeft' });
    }

    // 紧凑模式 / 动画效果开关
    const switches = document.body.querySelectorAll('[role="switch"]');
    switches.forEach((s) => fireEvent.click(s));

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(container).toBeTruthy();
  });

  it('通知/隐私页签：全部开关逐一切换（email/push/desktop/sound/profile/tracking/collection）', () => {
    const onOpenChange = vi.fn();
    render(React.createElement(SettingsDialog, { open: true, onOpenChange }));

    expect(activateTab('通知')).toBe(true);
    document.body.querySelectorAll('[role="switch"]').forEach((s) => fireEvent.click(s));

    expect(activateTab('隐私')).toBe(true);
    document.body.querySelectorAll('[role="switch"]').forEach((s) => fireEvent.click(s));

    // 高级页签：两个非受控下拉 + 清缓存/导日志按钮
    expect(activateTab('高级')).toBe(true);
    document.body
      .querySelectorAll('#advanced-tabs ~ * [role="switch"], [role="switch"]')
      .forEach((s) => fireEvent.click(s));
    screen.getAllByRole('button').forEach((b) => {
      if (/清除缓存|导出系统日志/.test(b.textContent ?? '')) fireEvent.click(b);
    });

    // 回外观页签：开关反向再切（false→true / true→false 双分支）
    expect(activateTab('外观')).toBe(true);
    document.body.querySelectorAll('[role="switch"]').forEach((s) => fireEvent.click(s));
  });

  it('保存设置 → toast + onOpenChange(false)', () => {
    const onOpenChange = vi.fn();
    render(React.createElement(SettingsDialog, { open: true, onOpenChange }));
    fireEvent.click(screen.getByText('保存设置'));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('取消 → 直接 onOpenChange(false)', () => {
    const onOpenChange = vi.fn();
    render(React.createElement(SettingsDialog, { open: true, onOpenChange }));
    fireEvent.click(screen.getByText('取消'));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('open=false → 空渲染不崩', () => {
    const { container } = render(
      React.createElement(SettingsDialog, { open: false, onOpenChange: vi.fn() }),
    );
    expect(container.textContent).toBe('');
  });
});

describe('@yyc3/design 批次② · ProfileDialog 资料编辑 + 保存异步链', () => {
  it('输入全字段 + 换头像按钮 + 保存（1s 假定时器走完 → onOpenChange(false)）', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const onOpenChange = vi.fn();
    render(React.createElement(ProfileDialog, { open: true, onOpenChange }));

    const nameInput = document.body.querySelector('#name') as HTMLInputElement;
    fireEvent.change(nameInput, { target: { value: '测试管理员' } });
    const email = document.body.querySelector('#email') as HTMLInputElement | null;
    if (email) fireEvent.change(email, { target: { value: 'test@yyc3.dev' } });
    const bio = document.body.querySelector('#bio');
    if (bio) fireEvent.change(bio, { target: { value: '更新后的简介' } });

    // 换头像按钮（Camera 图标按钮）
    const avatarBtn = screen
      .getAllByRole('button')
      .find((b) => b.querySelector('.lucide-camera'));
    if (avatarBtn) fireEvent.click(avatarBtn);

    // 联系方式 / 安全设置页签（Radix Tabs mouseDown 激活）+ 密码表单
    const tabs = screen.getAllByRole('tab');
    tabs.forEach((t) => {
      fireEvent.mouseDown(t);
      fireEvent.click(t);
    });
    ['currentPassword', 'newPassword', 'confirmPassword'].forEach((id) => {
      const el = document.body.querySelector(`#${id}`);
      if (el) fireEvent.change(el, { target: { value: 'pass-123' } });
    });
    const chgPwd = screen
      .getAllByRole('button')
      .find((b) => b.textContent?.includes('更改密码'));
    if (chgPwd) fireEvent.click(chgPwd);

    fireEvent.click(screen.getByText('保存更改'));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1100);
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('取消按钮 → onOpenChange(false)', () => {
    const onOpenChange = vi.fn();
    render(React.createElement(ProfileDialog, { open: true, onOpenChange }));
    fireEvent.click(screen.getByText('取消'));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

describe('@yyc3/design 批次② · WeChatMenuSync isConfigured 落定链', () => {
  it('未配置态：同步/获取按钮禁用 + 警告条可见', () => {
    const { container } = render(React.createElement(WeChatMenuSync));
    const syncBtn = screen
      .getAllByRole('button')
      .find((b) => b.textContent?.includes('同步到微信'));
    const fetchBtn = screen
      .getAllByRole('button')
      .find((b) => b.textContent?.includes('从微信获取'));
    expect(syncBtn?.hasAttribute('disabled')).toBe(true);
    expect(fetchBtn?.hasAttribute('disabled')).toBe(true);
    expect(screen.getByText(/请先配置微信公众号信息才能使用同步功能/)).toBeTruthy();
    expect(container.textContent).toContain('产品中心');
  });

  it('配置对话框：填 AppID/AppSecret + 自动同步开关 + 取消/保存 → isConfigured 落定', () => {
    render(React.createElement(WeChatMenuSync));
    fireEvent.click(screen.getByText('配置'));

    const appId = document.body.querySelector('#wechat-appid') as HTMLInputElement;
    const secret = document.body.querySelector('#wechat-secret') as HTMLInputElement;
    fireEvent.change(appId, { target: { value: 'wx1234567890' } });
    fireEvent.change(secret, { target: { value: 'secret-abc' } });
    expect(appId.value).toBe('wx1234567890');

    // 自动同步开关
    document.body.querySelectorAll('[role="switch"]').forEach((s) => fireEvent.click(s));
    // 取消 → 不落定
    fireEvent.click(screen.getByText('取消'));
    expect(screen.getByText(/请先配置微信公众号信息才能使用同步功能/)).toBeTruthy();

    // 再开 → 保存配置 → 警告条消失 + 按钮解禁
    fireEvent.click(screen.getByText('配置'));
    fireEvent.change(document.body.querySelector('#wechat-appid') as HTMLInputElement, {
      target: { value: 'wx1234567890' },
    });
    fireEvent.click(screen.getByText('保存配置'));
    expect(screen.queryByText(/请先配置微信公众号信息才能使用同步功能/)).toBeNull();
    const syncBtn = screen
      .getAllByRole('button')
      .find((b) => b.textContent?.includes('同步到微信'));
    expect(syncBtn?.hasAttribute('disabled')).toBe(false);
  });

  it('配置落定后：同步到微信成功链 + 从微信获取成功链', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(React.createElement(WeChatMenuSync));
    fireEvent.click(screen.getByText('配置'));
    fireEvent.click(screen.getByText('保存配置'));

    const syncBtn = screen
      .getAllByRole('button')
      .find((b) => b.textContent?.includes('同步到微信'))!;
    await act(async () => {
      fireEvent.click(syncBtn);
      await vi.advanceTimersByTimeAsync(50);
    });
    expect(screen.getByText('同步成功')).toBeTruthy();

    const fetchBtn = screen
      .getAllByRole('button')
      .find((b) => b.textContent?.includes('从微信获取'))!;
    await act(async () => {
      fireEvent.click(fetchBtn);
      await vi.advanceTimersByTimeAsync(50);
    });
    // getMenu 返回空 button → 转换后菜单列表清空（we_chat 空表）+ toast
    expect(screen.getByText('当前菜单配置')).toBeTruthy();
  });

  it('菜单增删改链：添加（空名校验禁用 → 填写后添加入表）+ 编辑保存/取消 + 状态切换 + 删除', () => {
    vi.stubGlobal('confirm', vi.fn(() => true));
    render(React.createElement(WeChatMenuSync));

    // 添加按钮空表单时禁用
    const addBtn = screen
      .getAllByRole('button')
      .find((b) => b.textContent?.includes('添加菜单项'))!;
    expect(addBtn.hasAttribute('disabled')).toBe(true);

    fireEvent.change(screen.getByPlaceholderText('最多4个字符（一级菜单）'), {
      target: { value: '新菜' },
    });
    fireEvent.change(screen.getByPlaceholderText('请带上http头'), {
      target: { value: 'https://yyc3.dev/new' },
    });
    fireEvent.click(addBtn);
    expect(screen.getByText('新菜')).toBeTruthy();

    // 编辑第一行（编辑按钮链：进入编辑态 → 改名 → 保存）
    const editBtns = screen
      .getAllByRole('button')
      .filter((b) => b.textContent?.includes('编辑'));
    expect(editBtns.length).toBeGreaterThan(0);
    fireEvent.click(editBtns[0]);
    const editInput = document.body.querySelector('table input[name="name"]') as HTMLInputElement;
    fireEvent.change(editInput, { target: { value: '改名' } });
    const saveEdit = screen
      .getAllByRole('button')
      .find((b) => b.textContent === '保存')!;
    fireEvent.click(saveEdit);
    expect(screen.getByText('改名')).toBeTruthy();

    // 编辑 → 取消（不落盘）
    fireEvent.click(
      screen.getAllByRole('button').find((b) => b.textContent?.includes('编辑'))!,
    );
    fireEvent.click(screen.getAllByRole('button').find((b) => b.textContent === '取消')!);

    // 状态开关切换（handleToggleMenuStatus）
    document.body
      .querySelectorAll('table [role="switch"]')
      .forEach((s) => fireEvent.click(s));

    // 删除全部行（confirm 桩返回 true → 全删）
    const delBtns = screen
      .getAllByRole('button')
      .filter((b) => b.textContent?.includes('删除'));
    delBtns.forEach((b) => fireEvent.click(b));
  });

  it('预览页签：mouseDown 激活 → 公众号模拟预览渲染', () => {
    render(React.createElement(WeChatMenuSync));
    expect(activateTab('预览效果')).toBe(true);
    expect(screen.getByText('微信公众号')).toBeTruthy();
    expect(screen.getByText('这里是公众号内容区域')).toBeTruthy();
  });
});

describe('@yyc3/design 批次② · ParameterSettings 五页签深扫', () => {
  it('菜单配置：预览模式切换 + 新建菜单项对话框全字段 + 保存入表', () => {
    render(React.createElement(ParameterSettings));
    expect(screen.getByText('参数设置')).toBeTruthy();

    // 预览模式切换（previewMode 双分支）
    const previewBtn = screen.getByText('预览模式');
    fireEvent.click(previewBtn);
    fireEvent.click(screen.getByText('退出预览'));

    // 新建菜单项
    fireEvent.click(screen.getByText('新建菜单项'));
    // 空保存 → alert 校验分支
    const saveBtns = screen
      .getAllByRole('button')
      .filter((b) => b.textContent?.replace(/\s/g, '') === '保存');
    fireEvent.click(saveBtns[0]);
    expect(vi.mocked(globalThis.alert).mock.calls.length).toBeGreaterThan(0);

    fireEvent.change(screen.getByPlaceholderText('输入菜单标题'), {
      target: { value: '测试菜单' },
    });
    fireEvent.change(screen.getByPlaceholderText(/如: \/dashboard/), {
      target: { value: '/test' },
    });
    fireEvent.change(screen.getByPlaceholderText('菜单项的描述信息'), {
      target: { value: '测试描述' },
    });
    fireEvent.change(screen.getByPlaceholderText('排序号'), { target: { value: '2' } });
    document.body.querySelectorAll('[role="switch"]').forEach((s) => fireEvent.click(s));
    fireEvent.click(saveBtns[0]);
    expect(screen.getByText('测试菜单')).toBeTruthy();
  });

  it('菜单项编辑对话框：打开 → 修改 → 保存落定', () => {
    render(React.createElement(ParameterSettings));
    // 每行的编辑 ghost 按钮（仅图标，lucide 0.550 Edit → square-pen）→ 打开编辑对话框
    const editIconBtns = () =>
      screen
        .getAllByRole('button')
        .filter((b) => b.querySelector('.lucide-square-pen, .lucide-pen, .lucide-edit'));
    expect(editIconBtns().length).toBeGreaterThan(0);
    fireEvent.click(editIconBtns()[0]);
    const dialogInput = document.body.querySelector(
      '[role="dialog"] input',
    ) as HTMLInputElement;
    if (dialogInput) fireEvent.change(dialogInput, { target: { value: '编辑后标题' } });
    document.body
      .querySelectorAll('[role="dialog"] [role="switch"]')
      .forEach((s) => fireEvent.click(s));
    const dlgSave = screen
      .getAllByRole('button')
      .filter((b) => b.textContent?.replace(/\s/g, '') === '保存');
    fireEvent.click(dlgSave[dlgSave.length - 1]);
    // 二次打开 → 取消分支
    fireEvent.click(editIconBtns()[0]);
    const dlgCancel = screen
      .getAllByRole('button')
      .find((b) => b.textContent?.includes('取消'));
    fireEvent.click(dlgCancel!);
  });

  it('菜单项删除（confirm true/false 两分支）', () => {
    vi.stubGlobal('confirm', vi.fn(() => false));
    const { rerender } = render(React.createElement(ParameterSettings));
    const delBtns = () =>
      screen.getAllByRole('button').filter((b) => b.querySelector('.lucide-trash-2, .lucide-trash2'));
    const before = delBtns().length;
    fireEvent.click(delBtns()[0]);
    // confirm=false → 不删除
    expect(delBtns().length).toBe(before);

    vi.stubGlobal('confirm', vi.fn(() => true));
    rerender(React.createElement(ParameterSettings));
    fireEvent.click(delBtns()[0]);
    expect(delBtns().length).toBe(before - 1);
  });

  it('动态菜单点击链：外链 window.open / 内部 router.push / 子菜单', () => {
    render(React.createElement(ParameterSettings));
    expect(activateTab('预览测试')).toBe(true);
    // 预览页签里 DynamicMenu 渲染：点击全部菜单按钮（首页外链 isExternal → window.open；关于我们 _blank → window.open）
    const menuBtns = screen
      .getAllByRole('button')
      .filter((b) => /首页|产品展示|关于我们|联系我们|全网折扣|折扣中心|收益中心/.test(b.textContent ?? ''));
    expect(menuBtns.length).toBeGreaterThan(0);
    menuBtns.forEach((b) => fireEvent.click(b));
    expect(vi.mocked(globalThis.open).mock.calls.length).toBeGreaterThan(0);
  });

  it('系统参数页签：开关组 + 保存设置 alert', () => {
    render(React.createElement(ParameterSettings));
    expect(activateTab('系统参数')).toBe(true);
    document.body.querySelectorAll('[role="switch"]').forEach((s) => fireEvent.click(s));
    const saves = screen
      .getAllByRole('button')
      .filter((b) => b.textContent?.includes('保存设置'));
    fireEvent.click(saves[0]);
    expect(vi.mocked(globalThis.alert).mock.calls.length).toBeGreaterThan(0);
    // 输入域泛填
    document.body
      .querySelectorAll<HTMLInputElement>('input[type="text"], input:not([type])')
      .forEach((i) => fireEvent.change(i, { target: { value: 'x' } }));
  });

  it('界面设置页签：暗色开关 + 动画/平滑滚动开关 + 保存', () => {
    render(React.createElement(ParameterSettings));
    expect(activateTab('界面设置')).toBe(true);
    document.body.querySelectorAll('[role="switch"]').forEach((s) => fireEvent.click(s));
    const saves = screen
      .getAllByRole('button')
      .filter((b) => b.textContent?.includes('保存设置'));
    fireEvent.click(saves[saves.length - 1]);
  });

  it('微信同步页签内嵌 WeChatMenuSync：配置落定 + 同步成功徽章', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(React.createElement(ParameterSettings));
    expect(activateTab('微信同步')).toBe(true);
    fireEvent.click(screen.getByText('配置'));
    fireEvent.click(screen.getByText('保存配置'));
    const syncBtn = screen
      .getAllByRole('button')
      .find((b) => b.textContent?.includes('同步到微信'))!;
    await act(async () => {
      fireEvent.click(syncBtn);
      await vi.advanceTimersByTimeAsync(50);
    });
    expect(screen.getByText('同步成功')).toBeTruthy();
  });
});
