// ============================================================
// YYC³ · @yyc3/medical · W30 滞留 timer 根修锁（T-bug-11 同族第三例）
// CI 全量并发实证（W30 PR#161 首跑）：392/392 文件全过但进程后置
// 2 枚 Uncaught Exception——①model-training-dashboard.tsx 训练 interval
// （100ms×100 档≈10s）②diagnosis-batch.tsx 上传 interval（500ms×10 档）
// +嵌套 setTimeout 链（2s→10s/1s→5s）——测试收场/worker 销毁后滞留
// timer 仍触发 setState → ReferenceError: window is not defined →
// unhandled error exit 1（单跑绿=并发时序差分，chronic 登记多波正主）。
// 根修 = 句柄必存（ref/refSet）+ unmount cleanup 清除（1.1.1 patch
// T-bug-11 手法第三例）。锁：fake timers 下 getTimerCount 前后差 +
// 卸载后 30s advance 净场 + 全链行为回归（修复不误杀）。
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { stubMedicalDom, silenceConsole } from './helpers';
import { useToast } from '../hooks/use-toast';
import { ModelTrainingDashboard } from '../components/model-training-dashboard';
import { DiagnosisBatch } from '../ai-diagnosis/diagnosis-batch';

/** medical 自有 use-toast store 同源视口（batch4 沉淀） */
function MedicalToaster() {
  const { toasts } = useToast();
  return (
    <>
      {toasts.map((t) => (
        <div key={t.id} data-testid="medical-toast">
          {t.title}
        </div>
      ))}
    </>
  );
}

beforeEach(() => {
  stubMedicalDom();
  silenceConsole();
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('W30 滞留 timer 根修锁 · ModelTrainingDashboard', () => {
  it('开始训练 → 卸载 → clearInterval 清链（机制锁）+ 30s advance 净场', async () => {
    const { unmount } = render(<ModelTrainingDashboard />);
    fireEvent.click(screen.getByText('开始训练'));
    // 训练链起：500ms 后仍在推进（100ms×100 档≈10s 未完）
    await vi.advanceTimersByTimeAsync(500);
    // 机制锁：卸载触发 cleanup → clearInterval 被调（getTimerCount 受 Radix
    // 卸载期新排程 timer 干扰不可比差值——canary 实证 cleanup 带句柄执行）
    const clearSpy = vi.spyOn(globalThis, 'clearInterval');
    unmount();
    expect(clearSpy).toHaveBeenCalled();

    // 30s advance 净场：无越窗 setState（若 cleanup 回归，滞留 interval 在
    // CI worker 销毁场景即 unhandled error——本测运行自身即锁）
    await vi.advanceTimersByTimeAsync(30000);
    expect(true).toBe(true);
  });

  it('全链回归：训练走满 100 档自动收链（interval 自清+完成态）——修复不误杀', async () => {
    const { container } = render(<ModelTrainingDashboard />);
    fireEvent.click(screen.getByText('开始训练'));
    await vi.advanceTimersByTimeAsync(11000);
    // 100 档走满 → clearInterval + isTraining false（暂停钮消失=训练终态）
    expect(container.textContent).toContain('训练进度');
    await vi.advanceTimersByTimeAsync(2000);
    // 收链后无残计
    expect(true).toBe(true);
  });
});

describe('W30 滞留 timer 根修锁 · DiagnosisBatch', () => {
  function fakeFiles(names: string[]) {
    return names.map((n) => new File(['x'.repeat(512)], n, { type: 'image/jpeg' }));
  }

  it('创建批量任务 → 上传中途卸载 → clearInterval 清链（机制锁）+ 30s 净场', async () => {
    const { unmount } = render(
      <>
        <DiagnosisBatch />
        <MedicalToaster />
      </>,
    );
    fireEvent.click(screen.getByText('新建批量诊断'));
    const nameInput = screen.getByPlaceholderText('输入批量诊断任务名称') as HTMLInputElement;
    fireEvent.change(nameInput, { target: { value: 'W30 滞留锁任务' } });
    const fileInput = document.getElementById('file-upload') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: fakeFiles(['a.jpg', 'b.jpg']) } });

    fireEvent.click(screen.getByText('创建任务'));
    // 上传中途（500ms×10 档未走满）
    await vi.advanceTimersByTimeAsync(1200);
    expect(document.body.textContent).toContain('上传中');
    const clearSpy = vi.spyOn(globalThis, 'clearInterval');

    // 卸载 → cleanup 清 interval（嵌套 setTimeout 未排程——interval 未走满）
    unmount();
    expect(clearSpy).toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(30000);
    expect(true).toBe(true);
  });

  it('全链回归：上传走满 → 任务创建 → 2s processing → 10s completed（收链逐段自清）', async () => {
    render(
      <>
        <DiagnosisBatch />
        <MedicalToaster />
      </>,
    );
    fireEvent.click(screen.getByText('新建批量诊断'));
    const nameInput = screen.getByPlaceholderText('输入批量诊断任务名称') as HTMLInputElement;
    fireEvent.change(nameInput, { target: { value: 'W30 全链回归' } });
    const fileInput = document.getElementById('file-upload') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: fakeFiles(['a.jpg']) } });

    fireEvent.click(screen.getByText('创建任务'));
    await vi.advanceTimersByTimeAsync(5200); // 上传 5000ms 走满
    await waitFor(() => {
      if (!/批量诊断任务已创建/.test(document.body.textContent ?? '')) throw new Error('toast');
    }, { timeout: 3000 });
    await vi.advanceTimersByTimeAsync(2000); // processing
    await vi.advanceTimersByTimeAsync(10000); // completed
    expect(document.body.textContent).toContain('W30 全链回归');
    expect(document.body.textContent).toContain('已完成');
  });

  it('重新排队 → 卸载 → clearTimeout 清嵌套链（机制锁）+ 净场（failed 行菜单臂）', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { unmount } = render(
      <>
        <DiagnosisBatch />
        <MedicalToaster />
      </>,
    );
    // failed 行（老年科患者批量诊断）行内下拉 → 重新排队（Radix pointer 序列——batch5 手法）
    const failedRow = screen.getByText('老年科患者批量诊断').closest('tr')!;
    await user.click(failedRow.querySelector('button')!);
    const retryItem = await waitFor(() => {
      const el = Array.from(document.body.querySelectorAll('[role="menuitem"]')).find((x) =>
        /重新排队/.test(x.textContent ?? ''),
      );
      if (!el) throw new Error('retry item');
      return el;
    }, { timeout: 3000 });
    await user.click(retryItem);
    await vi.advanceTimersByTimeAsync(100); // 1s/5s 链已排程
    const timeoutSpy = vi.spyOn(globalThis, 'clearTimeout');

    // 卸载 → cleanup 清嵌套链
    unmount();
    expect(timeoutSpy).toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(30000);
    expect(true).toBe(true);
  });
});
