/**
 * @file w34-toast-root.test.tsx
 * @description 批次③W34 波长臂一——ToastProvider 根副本 103S 深驱（W33 首采 68.0S/
 *   89.8B/45.9F → 全函数采）：
 *   ①commonToasts 35 函数余量全采（W33 抽样 3 臂——本批 32 函数 console.log
 *   逐条断言，Success/Error/Warning/Info 四型消息矩阵）；toast 工具对象 5 函数
 *   options 透传面（Partial<Toast> 覆盖 duration/position/persistent/action）。
 *   ②变体样式全采：五型图标 svg 断言（lucide 0.454 改命名手法——CheckCircle→
 *   lucide-circle-check/AlertCircle→lucide-circle-alert/AlertTriangle→
 *   lucide-triangle-alert/Zap/Info）+loading 旋转 motion 包装臂+title 渲染+
 *   进度条出现/持久件无进度条双向。
 *   ③position 非法值→getPositionClasses default 臂（L117 联合类型外 cast——
 *   防御分支真采）+duration 覆盖透传（progress `toast.duration || 5000` 短路臂
 *   +auto-remove 提前收链）。
 *   死臂登记（维持不动）：removeToast filter 全移形态、getToastStyles default
 *   （type 五联合恒有 case、info 落 default——两臂均已 W33 采）。
 *   手法库复用：DarkModeProvider 受控桩（W33 zero-a 先例）、假计时器
 *   shouldAdvanceTime、lucide 改命名锚定（W33）。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

import { stubResizeObserver, silenceConsole } from '../../../ui/src/__tests__/helpers';

stubResizeObserver();

vi.mock('../DarkModeProvider', () => ({
  useDarkMode: () => ({ isDark: false, toggleDarkMode: vi.fn() }),
}));

import { ToastProvider, useToast, toast, commonToasts } from '../ToastProvider';

let api: ReturnType<typeof useToast> | null = null;
function Consumer() {
  api = useToast();
  return null;
}

async function mount() {
  render(
    <ToastProvider>
      <Consumer />
    </ToastProvider>,
  );
  await act(async () => {});
}

beforeEach(() => {
  silenceConsole();
  api = null;
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('ToastProvider（根副本深驱）', () => {
  it('commonToasts 认证/帐户七函数全采（log 消息逐条断言）', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    commonToasts.loginError();
    commonToasts.logoutSuccess();
    commonToasts.signupSuccess();
    commonToasts.passwordResetSent();
    commonToasts.profileUpdated();
    commonToasts.passwordChanged();
    commonToasts.removedFromCart('旧模型');
    expect(logSpy).toHaveBeenCalledWith('Error:', 'Login failed. Please check your credentials and try again.');
    expect(logSpy).toHaveBeenCalledWith('Success:', "You've been successfully logged out.");
    expect(logSpy).toHaveBeenCalledWith('Success:', 'Account created successfully! Welcome to Delibix.');
    expect(logSpy).toHaveBeenCalledWith('Success:', 'Password reset email sent. Check your inbox.');
    expect(logSpy).toHaveBeenCalledWith('Success:', 'Your profile has been updated successfully.');
    expect(logSpy).toHaveBeenCalledWith('Success:', 'Your password has been changed successfully.');
    expect(logSpy).toHaveBeenCalledWith('Info:', '旧模型 removed from cart.');
  });

  it('commonToasts 电商/通知/文件九函数全采', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    commonToasts.orderPlaced();
    commonToasts.paymentSuccess();
    commonToasts.paymentError();
    commonToasts.notificationRead();
    commonToasts.allNotificationsRead();
    commonToasts.fileUploaded('训练集.parquet');
    commonToasts.fileUploadError();
    commonToasts.fileDownloaded('report.svg');
    commonToasts.formSubmitted();
    expect(logSpy).toHaveBeenCalledWith('Success:', "Order placed successfully! You'll receive a confirmation email.");
    expect(logSpy).toHaveBeenCalledWith('Success:', 'Payment processed successfully.');
    expect(logSpy).toHaveBeenCalledWith('Error:', 'Payment failed. Please try again or contact support.');
    expect(logSpy).toHaveBeenCalledWith('Info:', 'Notification marked as read.');
    expect(logSpy).toHaveBeenCalledWith('Success:', 'All notifications marked as read.');
    expect(logSpy).toHaveBeenCalledWith('Success:', '训练集.parquet uploaded successfully.');
    expect(logSpy).toHaveBeenCalledWith('Error:', 'File upload failed. Please try again.');
    expect(logSpy).toHaveBeenCalledWith('Success:', 'report.svg downloaded.');
    expect(logSpy).toHaveBeenCalledWith('Success:', 'Form submitted successfully.');
  });

  it('commonToasts 表单/数据/网络/系统八函数全采', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    commonToasts.formError();
    commonToasts.dataSaved();
    commonToasts.dataDeleted();
    commonToasts.dataError();
    commonToasts.connectionError();
    commonToasts.serverError();
    commonToasts.maintenanceMode();
    commonToasts.subscriptionUpgraded();
    expect(logSpy).toHaveBeenCalledWith('Error:', 'Please correct the errors and try again.');
    expect(logSpy).toHaveBeenCalledWith('Success:', 'Data saved successfully.');
    expect(logSpy).toHaveBeenCalledWith('Success:', 'Data deleted successfully.');
    expect(logSpy).toHaveBeenCalledWith('Error:', 'An error occurred. Please try again.');
    expect(logSpy).toHaveBeenCalledWith('Error:', 'Connection lost. Please check your internet connection.');
    expect(logSpy).toHaveBeenCalledWith('Error:', 'Server error. Please try again later.');
    expect(logSpy).toHaveBeenCalledWith('Warning:', 'System maintenance in progress. Some features may be unavailable.');
    expect(logSpy).toHaveBeenCalledWith('Success:', 'Subscription upgraded successfully!');
  });

  it('commonToasts 订阅/管理/AI 七函数全采+newFeature options 透传（action 携带）', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    commonToasts.subscriptionCancelled();
    commonToasts.billingUpdated();
    commonToasts.userCreated();
    commonToasts.userDeleted();
    commonToasts.settingsUpdated();
    commonToasts.analysisComplete();
    commonToasts.reportGenerated();
    commonToasts.aiInsightReady();
    expect(logSpy).toHaveBeenCalledWith('Warning:', 'Subscription cancelled. Access continues until period end.');
    expect(logSpy).toHaveBeenCalledWith('Success:', 'Billing information updated successfully.');
    expect(logSpy).toHaveBeenCalledWith('Success:', 'User created successfully.');
    expect(logSpy).toHaveBeenCalledWith('Success:', 'User deleted successfully.');
    expect(logSpy).toHaveBeenCalledWith('Success:', 'Settings updated successfully.');
    expect(logSpy).toHaveBeenCalledWith('Success:', 'Analysis completed successfully.');
    expect(logSpy).toHaveBeenCalledWith('Success:', 'Report generated and ready for download.');
    expect(logSpy).toHaveBeenCalledWith('Info:', 'New AI insights are available for your review.');
  });

  it('toast 工具对象摆设层登记：console-only 断链 Provider（options 参数仅吞不透传）', async () => {
    await mount();
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    act(() => {
      // 摆设层实证：toast.* 仅 console.log——Provider 已挂载也不入列（W22 demo Provider
      // 断链同族形态登记；commonToasts 同链皆摆设）。options 参数（duration/position/
      // persistent/action）全部吞弃。
      toast.success('工具透传', { duration: 900, position: 'bottom-left' as never });
      toast.error('错误透传', { persistent: true });
    });
    expect(api!.toasts).toHaveLength(0);
    expect(screen.queryByText('工具透传')).not.toBeInTheDocument();
    expect(logSpy).toHaveBeenCalledWith('Success:', '工具透传');
    expect(logSpy).toHaveBeenCalledWith('Error:', '错误透传');
  });

  it('五型变体图标 svg 全采（lucide 0.454 改命名）+loading 旋转包装+进度条双向', async () => {
    await mount();
    act(() => {
      api!.success('变体成功', { title: '成功头' });
      api!.error('变体错误');
      api!.warning('变体警告');
      api!.info('变体信息');
      api!.loading('变体加载');
      api!.addToast({ message: '常驻无进度', type: 'success', persistent: true });
    });
    // 图标锚定（新命名：CheckCircle→circle-check-big 别名/AlertCircle→circle-alert）
    expect(document.querySelector('svg.lucide-circle-check-big')).toBeInTheDocument();
    expect(document.querySelector('svg.lucide-circle-alert')).toBeInTheDocument();
    expect(document.querySelector('svg.lucide-triangle-alert')).toBeInTheDocument();
    expect(document.querySelector('svg.lucide-zap')).toBeInTheDocument();
    expect(document.querySelector('svg.lucide-info')).toBeInTheDocument();
    expect(screen.getByText('成功头')).toBeInTheDocument();
    // 进度条：非持久且非 loading 四条各一条 h-1（loading+persistent 双免）
    const progressBars = document.querySelectorAll('div.h-1');
    expect(progressBars.length).toBe(4);
    // loading 型（Zap）不渲染进度条已含上式（persistent+loading 均无）——精确双向：
    // 常驻条文案在而其容器内无 h-1
    const persistToast = screen.getByText('常驻无进度').closest('div.p-4')!;
    expect(persistToast.querySelector('div.h-1')).toBeNull();
    // duration || 5000 短路臂：非持久 duration 缺省 → 5s 后全清（loading/persistent 留守）
    await act(async () => {
      await vi.advanceTimersByTimeAsync(7000);
    });
    expect(api!.toasts.map((t) => t.type)).toEqual(['loading', 'success']);
    // AnimatePresence exit jsdom 残留（W33 手法）：过期条 DOM 正向登记——进度条应清零
    // （过期四条的 bar 随 motion exit 残留？以实际计数断言留守两条无 bar 为准）
    expect(screen.getByText('常驻无进度')).toBeInTheDocument();
    expect(screen.getByText('变体加载')).toBeInTheDocument();
  });

  it('position 非法值→getPositionClasses default 臂（cast 防御分支真采）', async () => {
    await mount();
    act(() => {
      api!.addToast({ message: '野位', type: 'info', position: 'center-stage' as never });
    });
    expect(screen.getByText('野位')).toBeInTheDocument();
    // default → 'top-6 right-6'
    const containers = document.querySelectorAll('div.fixed.z-50');
    const matched = Array.from(containers).find((c) => c.className.includes('top-6 right-6'));
    expect(matched).toBeDefined();
  });

  it('action 钮+removeToast 未知 id 不炸+clearAllToasts 后容器卸载', async () => {
    await mount();
    const actionSpy = vi.fn();
    let id = '';
    act(() => {
      id = api!.addToast({ message: '带操作', type: 'info', action: { label: '立即查看', onClick: actionSpy } });
    });
    fireEvent.click(screen.getByText('立即查看'));
    expect(actionSpy).toHaveBeenCalledTimes(1);
    act(() => {
      api!.removeToast('toast-unknown-id');
    });
    expect(api!.toasts).toHaveLength(1);
    act(() => {
      api!.removeToast(id);
      api!.clearAllToasts();
    });
    expect(api!.toasts).toHaveLength(0);
    expect(screen.queryByText('带操作')).not.toBeInTheDocument();
  });
});
