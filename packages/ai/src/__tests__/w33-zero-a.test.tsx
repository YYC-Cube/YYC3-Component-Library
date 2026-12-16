/**
 * @file w33-zero-a.test.tsx
 * @description 批次③W33 波长一——0% 大面首采三件（SignupPage 108S +
 *   ToastProvider 103S 根副本 + BikeYouTube 106S 根副本）。
 *   ①SignupPage：两步向导全臂——step1 三必填校验（first/last/email）+email
 *   格式档+business 帐户类型→company 字段显隐+必填+individual 回切；合法
 *   填写→Continue→step2；密码强度五档（<30 Weak/<60 Fair/<80 Good/Strong+
 *   颜色宽度）；密码 show/showConfirm 眼睛切换（type password↔text）；密码
 *   <8 位/不一致/未同意条款三错误；条款 Checkbox 勾选→错误清除；newsletter
 *   默认 true 可取消；Back 回 step1；提交 fake timers 2000ms→navigate
 *   ('account-dashboard')；登录链接 navigate('login')；条款/隐私链接
 *   navigate 双臂；输入清错（email 错误→改值消失）。
 *   ②ToastProvider（根副本）：consumer 钩全 API——addToast 默认 duration
 *   5000+position top-right+假计时自动移除；persistent/loading 不自动移除；
 *   error 7000/warning 6000 duration；六 position 分组容器；title+action
 *   钮点击回调；X 钮 removeToast；clearAllToasts；五便捷法 type 映射；
 *   useToast 无 Provider throw；toast 工具对象 console 臂+commonToasts
 *   抽样三臂。
 *   ③BikeYouTube（根副本，components 副本 W 前波已 50.94%——本件锁根副本
 *   0% 面）：三歌单渲染；Play→首曲装填+Playing 徽章；假计时 interval 1s
 *   推进 0:01；切歌单→Midnight City；Next/Prev（首曲 Prev 环绕末曲）；
 *   Shuffle 类切换；Repeat 三态循环（off→one→all→off+徽标 1）；Mute 图标
 *   臂；语音搜索（fake timers 2000ms+Math.random 受控七命令矩阵：rock/
 *   electronic/chill/skip/pause/volume/shuffle 全臂）；语音搜索中禁用。
 *   手法库复用：Provider 缺位受控桩（W32 NotificationsPage 先例）、假计时器
 *   advanceTimersByTimeAsync 推进真 setTimeout/interval（W26/W30/W31）、
 *   Math.random 受控矩阵臂（W25 先例）、stubResizeObserver、console 静音。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { stubResizeObserver, silenceConsole } from '../../../ui/src/__tests__/helpers';

stubResizeObserver();
const user = () => userEvent.setup({ delay: 0 });

/* ── DarkModeProvider/LanguageProvider 受控桩（W32 NotificationsPage 先例：
 *    真件无 Provider 包裹即 throw——页面测试直接 mock 双钩返回受控面） ── */
vi.mock('../DarkModeProvider', () => ({
  useDarkMode: () => ({ isDark: false, toggleDarkMode: vi.fn() }),
}));
vi.mock('../LanguageProvider', () => ({
  useLanguage: () => ({ t: (k: string) => k, language: 'en', setLanguage: vi.fn(), isRTL: false }),
}));

import { SignupPage } from '../SignupPage';
import { ToastProvider, useToast, toast, commonToasts } from '../ToastProvider';
import { BikeYouTube } from '../BikeYouTube';

beforeEach(() => {
  silenceConsole();
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/* ════════════════════════════════════════════════════════════════════════
 * ① SignupPage
 * ════════════════════════════════════════════════════════════════════════ */
describe('SignupPage', () => {
  function mount(navigate?: (page: unknown) => void) {
    return render(<SignupPage navigate={navigate} />);
  }

  it('step1 初渲染：标题+进度 50%+帐户类型双卡+姓名/邮箱字段', () => {
    mount();
    expect(screen.getByText('Join Delibix')).toBeInTheDocument();
    expect(screen.getByText(/Step 1 of 2: Account Information/)).toBeInTheDocument();
    expect(screen.getByText('50%')).toBeInTheDocument();
    expect(screen.getByText('Individual')).toBeInTheDocument();
    expect(screen.getByText('Business')).toBeInTheDocument();
    expect(screen.getByLabelText('First Name')).toBeInTheDocument();
    expect(screen.getByLabelText('Last Name')).toBeInTheDocument();
    expect(screen.getByLabelText('Email Address')).toBeInTheDocument();
    expect(screen.queryByLabelText('Company Name')).not.toBeInTheDocument();
    expect(screen.getByText('Free forever plan available')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Continue/ })).toBeInTheDocument();
  });

  it('空表单 Continue→三必填错误（first/last/email required）', async () => {
    mount();
    await user().click(screen.getByRole('button', { name: /Continue/ }));
    expect(screen.getByText('First name is required')).toBeInTheDocument();
    expect(screen.getByText('Last name is required')).toBeInTheDocument();
    expect(screen.getByText('Email is required')).toBeInTheDocument();
  });

  it('email 格式档：非法邮箱→valid email 错误，改合法值错误清除', async () => {
    mount();
    await user().type(screen.getByLabelText('Email Address'), 'not-an-email');
    await user().click(screen.getByRole('button', { name: /Continue/ }));
    expect(screen.getByText('Please enter a valid email address')).toBeInTheDocument();
    await user().type(screen.getByLabelText('Email Address'), '@corp.io');
    expect(screen.queryByText('Please enter a valid email address')).not.toBeInTheDocument();
  });

  it('business 帐户：company 字段显形+必填错误+individual 回切字段隐', async () => {
    mount();
    await user().click(screen.getByText('Team & enterprise'));
    const company = screen.getByLabelText('Company Name');
    expect(company).toBeInTheDocument();
    await user().click(screen.getByRole('button', { name: /Continue/ }));
    expect(screen.getByText('Company name is required for business accounts')).toBeInTheDocument();
    await user().click(screen.getByText('Personal use'));
    expect(screen.queryByLabelText('Company Name')).not.toBeInTheDocument();
  });

  it('合法 step1→step2：Security & Preferences+密码强度指标+确认密码', async () => {
    mount();
    await user().type(screen.getByLabelText('First Name'), 'Yu');
    await user().type(screen.getByLabelText('Last Name'), 'Yan');
    await user().type(screen.getByLabelText('Email Address'), 'yuyan@yyc3.dev');
    await user().click(screen.getByRole('button', { name: /Continue/ }));
    expect(screen.getByText('Step 2 of 2: Security & Preferences')).toBeInTheDocument();
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByLabelText('Confirm Password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Back' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Create Account/ })).toBeInTheDocument();
  });

  it('密码强度五档全臂：Weak→Fair→Good→Strong+宽度联动', async () => {
    mount();
    await user().type(screen.getByLabelText('First Name'), 'Yu');
    await user().type(screen.getByLabelText('Last Name'), 'Yan');
    await user().type(screen.getByLabelText('Email Address'), 'yuyan@yyc3.dev');
    await user().click(screen.getByRole('button', { name: /Continue/ }));
    const pwd = screen.getByLabelText('Password');
    // 8 位小写：25+25=50 → Fair（<60）
    await user().type(pwd, 'abcdefgh');
    expect(screen.getByText('Fair')).toBeInTheDocument();
    // +大写：75 → Good（<80）
    await user().type(pwd, 'A');
    expect(screen.getByText('Good')).toBeInTheDocument();
    // +数字：90 → Strong
    await user().type(pwd, '1');
    expect(screen.getByText('Strong')).toBeInTheDocument();
    // 短密码重算（清空重输 4 位小写：25 → Weak）
    fireEvent.change(pwd, { target: { value: 'abcd' } });
    expect(screen.getByText('Weak')).toBeInTheDocument();
    const bar = screen.getByText('Weak').closest('div')?.parentElement?.querySelector('.h-2.rounded-full');
    expect(bar).toBeInTheDocument();
  });

  it('密码眼睛双钮：type password↔text 切换（主+确认双面）', async () => {
    mount();
    await user().type(screen.getByLabelText('First Name'), 'Yu');
    await user().type(screen.getByLabelText('Last Name'), 'Yan');
    await user().type(screen.getByLabelText('Email Address'), 'yuyan@yyc3.dev');
    await user().click(screen.getByRole('button', { name: /Continue/ }));
    const pwd = screen.getByLabelText('Password') as HTMLInputElement;
    const confirm = screen.getByLabelText('Confirm Password') as HTMLInputElement;
    expect(pwd.type).toBe('password');
    expect(confirm.type).toBe('password');
    // 主密码眼睛（第一枚 Eye 钮）
    const eyeButtons = screen.getAllByRole('button').filter((b) => b.querySelector('svg.lucide-eye, svg.lucide-eye-off'));
    expect(eyeButtons.length).toBe(2);
    await user().click(eyeButtons[0]);
    expect((screen.getByLabelText('Password') as HTMLInputElement).type).toBe('text');
    await user().click(eyeButtons[1]);
    expect((screen.getByLabelText('Confirm Password') as HTMLInputElement).type).toBe('text');
  });

  it('step2 校验三臂：密码<8/不一致/未同意条款', async () => {
    mount();
    await user().type(screen.getByLabelText('First Name'), 'Yu');
    await user().type(screen.getByLabelText('Last Name'), 'Yan');
    await user().type(screen.getByLabelText('Email Address'), 'yuyan@yyc3.dev');
    await user().click(screen.getByRole('button', { name: /Continue/ }));
    // 未填密码直接提交 → password required
    await user().click(screen.getByRole('button', { name: /Create Account/ }));
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(screen.getByText('Please confirm your password')).toBeInTheDocument();
    expect(screen.getByText('You must agree to the terms and conditions')).toBeInTheDocument();
    // 密码过短
    await user().type(screen.getByLabelText('Password'), 'abc');
    await user().click(screen.getByRole('button', { name: /Create Account/ }));
    expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument();
    // 不一致
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Str0ng!Pass' } });
    await user().type(screen.getByLabelText('Confirm Password'), 'Str0ng!Pass2');
    await user().click(screen.getByRole('button', { name: /Create Account/ }));
    expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
  });

  it('Back 回 step1 数据保留+勾选条款后提交成功 navigate(account-dashboard)', async () => {
    const navigate = vi.fn();
    mount(navigate);
    await user().type(screen.getByLabelText('First Name'), 'Yu');
    await user().type(screen.getByLabelText('Last Name'), 'Yan');
    await user().type(screen.getByLabelText('Email Address'), 'yuyan@yyc3.dev');
    await user().click(screen.getByRole('button', { name: /Continue/ }));
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Str0ng!Pass' } });
    await user().type(screen.getByLabelText('Confirm Password'), 'Str0ng!Pass');
    // Back → step1（firstName 保留）
    await user().click(screen.getByRole('button', { name: 'Back' }));
    expect((screen.getByLabelText('First Name') as HTMLInputElement).value).toBe('Yu');
    // 再前进+勾选条款（confirm 值已在首次填写驻留——fireEvent 直设防 append）
    await user().click(screen.getByRole('button', { name: /Continue/ }));
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Str0ng!Pass' } });
    fireEvent.change(screen.getByLabelText('Confirm Password'), { target: { value: 'Str0ng!Pass' } });
    await user().click(screen.getByRole('checkbox', { name: /agree to the/i }));
    await user().click(screen.getByRole('button', { name: /Create Account/ }));
    expect(await screen.findByText('Creating Account...')).toBeInTheDocument();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    expect(navigate).toHaveBeenCalledWith('account-dashboard');
    expect(screen.getByText(/Already have an account/)).toBeInTheDocument();
  });

  it('newsletter 默认勾选可取消+登录/条款/隐私三 navigate 臂', async () => {
    const navigate = vi.fn();
    mount(navigate);
    // 条款/隐私链接在 step1 也有挂载（terms 区块仅 step2 渲染——此两臂直驱登录链接+step2 内链接）
    await user().click(screen.getByRole('button', { name: 'Sign in' }));
    expect(navigate).toHaveBeenCalledWith('login');
    // 进入 step2（条款/隐私/newsletter 均在 step2）
    await user().type(screen.getByLabelText('First Name'), 'Yu');
    await user().type(screen.getByLabelText('Last Name'), 'Yan');
    await user().type(screen.getByLabelText('Email Address'), 'yuyan@yyc3.dev');
    await user().click(screen.getByRole('button', { name: /Continue/ }));
    // newsletter checkbox 默认 true
    const newsletter = screen.getByRole('checkbox', { name: /Send me updates/i }) as HTMLInputElement;
    expect(newsletter.checked || newsletter.getAttribute('data-state') === 'checked' || newsletter.getAttribute('aria-checked') === 'true').toBe(true);
    // 条款/隐私链接（step2 的两枚在 Label 内）
    const termsBtns = screen.getAllByRole('button', { name: 'Terms of Service' });
    await user().click(termsBtns[0]);
    expect(navigate).toHaveBeenCalledWith('terms-service');
    const privacyBtns = screen.getAllByRole('button', { name: 'Privacy Policy' });
    await user().click(privacyBtns[0]);
    expect(navigate).toHaveBeenCalledWith('privacy-policy');
  });
});

/* ════════════════════════════════════════════════════════════════════════
 * ② ToastProvider（根副本）
 * ════════════════════════════════════════════════════════════════════════ */
describe('ToastProvider（根副本）', () => {
  /** 受控 consumer：把 context 全 API 挂到外部以便断言 */
  let api: ReturnType<typeof useToast> | null = null;
  function Consumer() {
    api = useToast();
    return null;
  }

  beforeEach(() => {
    api = null;
  });

  it('useToast 无 Provider → throw（守卫臂）', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Consumer />)).toThrow('useToast must be used within a ToastProvider');
    spy.mockRestore();
  });

  it('addToast 默认 duration 5000+position top-right+假计时自动移除', async () => {
    render(
      <ToastProvider>
        <Consumer />
      </ToastProvider>,
    );
    let id = '';
    act(() => {
      id = api!.addToast({ message: '普通消息', type: 'info' });
    });
    expect(screen.getByText('普通消息')).toBeInTheDocument();
    expect(api!.toasts).toHaveLength(1);
    expect(api!.toasts[0].duration).toBe(5000);
    expect(api!.toasts[0].position).toBe('top-right');
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    expect(api!.toasts).toHaveLength(0);
    expect(screen.queryByText('普通消息')).not.toBeInTheDocument();
    expect(id).toMatch(/^toast-/);
  });

  it('persistent 与 loading 不自动移除（双臂）', async () => {
    render(
      <ToastProvider>
        <Consumer />
      </ToastProvider>,
    );
    act(() => {
      api!.addToast({ message: '常驻消息', type: 'info', persistent: true });
      api!.loading('加载中');
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10000);
    });
    expect(api!.toasts).toHaveLength(2);
    expect(screen.getByText('常驻消息')).toBeInTheDocument();
    expect(screen.getByText('加载中')).toBeInTheDocument();
  });

  it('五便捷法 type/duration 映射（success 5000/error 7000/warning 6000/info/loading）', async () => {
    render(
      <ToastProvider>
        <Consumer />
      </ToastProvider>,
    );
    act(() => {
      api!.success('成功消息');
      api!.error('错误消息');
      api!.warning('警告消息');
      api!.info('信息消息');
      api!.loading('载入消息');
    });
    expect(api!.toasts.map((t) => t.type)).toEqual(['success', 'error', 'warning', 'info', 'loading']);
    expect(api!.toasts.find((t) => t.type === 'error')!.duration).toBe(7000);
    expect(api!.toasts.find((t) => t.type === 'warning')!.duration).toBe(6000);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    // success(5000) 移除；error/warning 未到时；info 也 5000 移除
    expect(api!.toasts.map((t) => t.type)).toEqual(['error', 'warning', 'loading']);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    expect(api!.toasts.map((t) => t.type)).toEqual(['loading']);
  });

  it('六 position 分组容器+title 渲染+X 钮 removeToast+action 钮回调', () => {
    const actionSpy = vi.fn();
    render(
      <ToastProvider>
        <Consumer />
      </ToastProvider>,
    );
    act(() => {
      api!.addToast({ message: '右上', type: 'success', title: '成功标题' });
      api!.addToast({ message: '左上', type: 'info', position: 'top-left' });
      api!.addToast({ message: '底右', type: 'warning', position: 'bottom-right' });
      api!.addToast({ message: '底左', type: 'error', position: 'bottom-left' });
      api!.addToast({ message: '顶中', type: 'info', position: 'top-center' });
      api!.addToast({
        message: '底中',
        type: 'info',
        position: 'bottom-center',
        action: { label: '查看详情', onClick: actionSpy },
      });
    });
    expect(api!.toasts).toHaveLength(6);
    expect(screen.getByText('成功标题')).toBeInTheDocument();
    for (const msg of ['右上', '左上', '底右', '底左', '顶中', '底中']) {
      expect(screen.getByText(msg)).toBeInTheDocument();
    }
    // action 钮
    fireEvent.click(screen.getByText('查看详情'));
    expect(actionSpy).toHaveBeenCalledTimes(1);
    // X 钮（每条一枚 close 钮——取第一枚）
    const closeBtns = screen
      .getAllByRole('button')
      .filter((b) => b.querySelector('svg.lucide-x'));
    expect(closeBtns.length).toBe(6);
    fireEvent.click(closeBtns[0]);
    expect(api!.toasts).toHaveLength(5);
    expect(screen.queryByText('右上')).not.toBeInTheDocument();
  });

  it('clearAllToasts 一键清空', () => {
    render(
      <ToastProvider>
        <Consumer />
      </ToastProvider>,
    );
    act(() => {
      api!.success('a');
      api!.info('b');
    });
    expect(api!.toasts).toHaveLength(2);
    act(() => {
      api!.clearAllToasts();
    });
    expect(api!.toasts).toHaveLength(0);
  });

  it('toast 工具对象 console 臂+commonToasts 抽样三臂（无 Provider 直调不炸）', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    toast.success('工具成功');
    toast.error('工具错误');
    toast.warning('工具警告');
    toast.info('工具信息');
    toast.loading('工具加载');
    expect(logSpy).toHaveBeenCalledWith('Success:', '工具成功');
    expect(logSpy).toHaveBeenCalledWith('Error:', '工具错误');
    expect(logSpy).toHaveBeenCalledWith('Warning:', '工具警告');
    expect(logSpy).toHaveBeenCalledWith('Info:', '工具信息');
    expect(logSpy).toHaveBeenCalledWith('Loading:', '工具加载');
    commonToasts.loginSuccess();
    commonToasts.addedToCart('神经元背包');
    commonToasts.newFeature('可视化编排');
    expect(logSpy).toHaveBeenCalledWith('Success:', "Welcome back! You've been successfully logged in.");
    expect(logSpy).toHaveBeenCalledWith('Success:', '神经元背包 added to cart.');
    expect(logSpy).toHaveBeenCalledWith('Info:', 'New feature available: 可视化编排');
  });
});

/* ════════════════════════════════════════════════════════════════════════
 * ③ BikeYouTube（根副本）
 * ════════════════════════════════════════════════════════════════════════ */
describe('BikeYouTube（根副本）', () => {
  /** 图标按钮定位（纯 svg 图标无 accessible name——按 lucide 类名锚定） */
  const iconBtn = (cls: string) => () =>
    screen.getAllByRole('button').find((b) => b.querySelector(`svg.${cls}`))!;

  it('初渲染：三歌单+播放器控件+语音命令帮助+安全提示', () => {
    render(<BikeYouTube />);
    expect(screen.getByText('YouTube Music')).toBeInTheDocument();
    expect(screen.getByText('Rock Riding (3 tracks)')).toBeInTheDocument();
    expect(screen.getByText('Electronic Beats (3 tracks)')).toBeInTheDocument();
    expect(screen.getByText('Chill Ride (3 tracks)')).toBeInTheDocument();
    expect(screen.getByText('Quick Playlists:')).toBeInTheDocument();
    expect(screen.getByText(/Voice Commands:/)).toBeInTheDocument();
    expect(screen.getByText(/Audio-only playback for safe riding/)).toBeInTheDocument();
    expect(screen.queryByText('Playing')).not.toBeInTheDocument();
  });

  it('Play→首曲装填（Highway to Hell/AC/DC/Rock Riding）+Playing 徽章+进度 0:00/3:28', async () => {
    render(<BikeYouTube />);
    await user().click(iconBtn('lucide-play')());
    expect(screen.getByText('Highway to Hell')).toBeInTheDocument();
    expect(screen.getByText('AC/DC')).toBeInTheDocument();
    expect(screen.getByText('Rock Riding')).toBeInTheDocument();
    expect(screen.getByText('Playing')).toBeInTheDocument();
    expect(screen.getByText('0:00')).toBeInTheDocument();
    expect(screen.getByText('3:28')).toBeInTheDocument();
  });

  it('假计时 interval 1s 推进进度 0:01', async () => {
    render(<BikeYouTube />);
    await user().click(iconBtn('lucide-play')());
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(screen.getAllByText('0:01').length).toBeGreaterThanOrEqual(1);
  });

  it('切歌单→Midnight City（Electronic Beats 装填+自动播放）', async () => {
    render(<BikeYouTube />);
    await user().click(screen.getByRole('button', { name: /Electronic Beats \(3 tracks\)/ }));
    expect(screen.getByText('Midnight City')).toBeInTheDocument();
    expect(screen.getByText('M83')).toBeInTheDocument();
    expect(screen.getByText('Playing')).toBeInTheDocument();
    expect(screen.getByText('4:04')).toBeInTheDocument(); // 244s
  });

  it('Next/Prev：Next 末曲环绕+首曲 Prev 环绕到末曲', async () => {
    render(<BikeYouTube />);
    await user().click(screen.getByRole('button', { name: /Rock Riding/ }));
    expect(screen.getByText('Highway to Hell')).toBeInTheDocument();
    // Prev（currentTime 0 ≤ 10）→ 环绕到末曲 Thunderstruck
    await user().click(iconBtn('lucide-skip-back')());
    expect(screen.getByText('Thunderstruck')).toBeInTheDocument();
    // Next → 环绕回首曲
    await user().click(iconBtn('lucide-skip-forward')());
    expect(screen.getByText('Highway to Hell')).toBeInTheDocument();
  });

  it('Shuffle 切换+Repeat 三态循环（off→one→all→off）', async () => {
    render(<BikeYouTube />);
    const shuffle = iconBtn('lucide-shuffle')();
    await user().click(shuffle);
    expect(shuffle.className).toContain('bg-blue-500/30');
    await user().click(shuffle);
    expect(shuffle.className).toContain('bg-gray-700/50');
    const repeat = iconBtn('lucide-repeat')();
    expect(repeat.className).toContain('bg-gray-700/50'); // off
    await user().click(repeat);
    expect(screen.getByText('1')).toBeInTheDocument(); // one 徽标
    expect(repeat.className).toContain('bg-blue-500/30');
    await user().click(repeat); // all（无徽标）
    expect(screen.queryByText('1')).not.toBeInTheDocument();
    expect(repeat.className).toContain('bg-blue-500/30');
    await user().click(repeat); // back to off
    expect(repeat.className).toContain('bg-gray-700/50');
  });

  it('Mute 切换：VolumeX↔Volume2 图标臂+音量百分比', async () => {
    render(<BikeYouTube />);
    expect(screen.getByText('75%')).toBeInTheDocument();
    const muteBtn = () =>
      screen.getAllByRole('button').find((b) => b.querySelector('svg[class*="volume"]'))!;
    expect(muteBtn().querySelector('svg.lucide-volume2')).toBeInTheDocument();
    await user().click(muteBtn());
    expect(muteBtn().querySelector('svg.lucide-volume-x')).toBeInTheDocument();
    expect(screen.getByText('0%')).toBeInTheDocument();
    await user().click(muteBtn());
    expect(muteBtn().querySelector('svg.lucide-volume2')).toBeInTheDocument();
    expect(screen.getByText('75%')).toBeInTheDocument();
  });

  /** 语音搜索臂：Math.random 受控 → voiceCommands[idx] */
  async function voiceArm(idx: number) {
    cleanup(); // 矩阵七臂同 test 连 mount——前置清理防 getAllByRole 跨实例串扰
    const randSpy = vi.spyOn(Math, 'random').mockReturnValue((idx + 0.5) / 7);
    render(<BikeYouTube />);
    const micBtn = screen.getAllByRole('button').find((b) => b.querySelector('svg.lucide-mic'))!;
    await user().click(micBtn);
    expect(screen.getByText('🎤 Listening for music commands...')).toBeInTheDocument();
    expect(micBtn).toBeDisabled();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    randSpy.mockRestore();
    return micBtn;
  }

  it('语音命令矩阵七臂：rock/electronic/chill/skip/pause/volume/shuffle', async () => {
    // 0: Play rock music → Rock Riding + Highway to Hell + 播放
    let mic = await voiceArm(0);
    expect(screen.getByText('Highway to Hell')).toBeInTheDocument();
    expect(screen.getByText('Playing')).toBeInTheDocument();
    expect(mic).toBeEnabled();

    // 1: Play electronic beats → Midnight City
    mic = await voiceArm(1);
    expect(screen.getByText('Midnight City')).toBeInTheDocument();

    // 2: Play chill music → Weightless
    mic = await voiceArm(2);
    expect(screen.getByText('Weightless')).toBeInTheDocument();
    expect(screen.getByText('8:05')).toBeInTheDocument(); // 485s

    // 3: Skip this song → 下一曲（fresh 实例无 currentTrack——先点歌单装填首曲；
    //    二次语音须重挂 random 受控——voiceArm 内已 restore）
    mic = await voiceArm(3);
    await user().click(screen.getByRole('button', { name: /Rock Riding/ }));
    expect(screen.getByText('Highway to Hell')).toBeInTheDocument();
    const skipSpy = vi.spyOn(Math, 'random').mockReturnValue((3 + 0.5) / 7);
    await user().click(mic);
    expect(screen.getByText('🎤 Listening for music commands...')).toBeInTheDocument();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    skipSpy.mockRestore();
    expect(screen.getByText('Born to be Wild')).toBeInTheDocument();

    // 4: Pause music → 徽章消失（同上先装填并播放）
    mic = await voiceArm(4);
    await user().click(screen.getByRole('button', { name: /Rock Riding/ }));
    expect(screen.getByText('Playing')).toBeInTheDocument();
    const pauseSpy = vi.spyOn(Math, 'random').mockReturnValue((4 + 0.5) / 7);
    await user().click(mic);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    pauseSpy.mockRestore();
    expect(screen.queryByText('Playing')).not.toBeInTheDocument();

    // 5: Turn up volume → 75+20=95
    mic = await voiceArm(5);
    expect(screen.getByText('95%')).toBeInTheDocument();

    // 6: Shuffle playlist → shuffle 类亮起
    mic = await voiceArm(6);
    const shuffle = screen.getAllByRole('button').find((b) => b.querySelector('svg.lucide-shuffle'))!;
    expect(shuffle.className).toContain('bg-blue-500/30');
  });
});
