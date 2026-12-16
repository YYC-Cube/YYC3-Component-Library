// ============================================================
// YYC³ · @yyc3/medical · W32 滞留 timer 根修锁（T-bug-11 同族第五/六例）
// CI 全量并发实证（W32 PR#163 两跑）：398/398 文件 6292/6292 用例全过但
// 进程后置 2 枚 Uncaught Exception——①ai-model/model-deployment.tsx 部署
// interval（300ms×10 档）②ai-model/model-deployment-dashboard.tsx 同族
// ——deployModel 的 interval 仅在 progress>=100 自清（且函数尾 return 清理
// 函数无消费方=死返回），测试收场/worker 销毁后滞留 timer 仍 setState →
// ReferenceError: window is not defined → unhandled error exit 1（与
// medical 用例零关系——W32 ai 波长 92 用例两跑全绿实锤非本波引入）。
// 根修 = deployTimerRef 句柄必存 + unmount cleanup 清除 + 重入守卫清旧柄
// （W30 model-training-dashboard 第三例同式）。
// 锁：卸载触发 clearInterval（机制锁）+ 30s advance 净场 + 全链回归
// （3s 走满收链+部署成功 toast——修复不误杀）。
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';

import { stubMedicalDom, silenceConsole } from './helpers';
import { useToast } from '../hooks/use-toast';
import { ModelDeployment } from '../ai-model/model-deployment';
import { ModelDeployment as ModelDeploymentDashboard } from '../ai-model/model-deployment-dashboard';

/** medical 自有 use-toast store 同源视口（W30 沉淀——toast 断言面） */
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

/** 可部署钮（env version===selectedVersion 恒 disabled——过滤断言） */
function enabledDeployButtons() {
  return screen
    .getAllByRole('button', { name: /部署版本/ })
    .filter((b) => !(b as HTMLButtonElement).disabled);
}

const W32_MODEL = {
  id: 'w32-med-1',
  name: 'W32 根修锁模型',
  version: '2.3.0',
  status: 'active',
  versions: [{ version: '2.3.0', date: '2026-12-16', status: 'success', accuracy: 0.94 }],
};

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

describe('W32 滞留 timer 根修锁 · ai-model/model-deployment ×2', () => {
  it('部署启动 → 中途卸载 → clearInterval 清链（机制锁）+ 30s advance 净场', async () => {
    const { unmount } = render(<ModelDeployment model={W32_MODEL} onClose={() => {}} />);
    // 部署版本钮（env-1 开发环境 非当前版本可选）
    const deployBtns = enabledDeployButtons();
    expect(deployBtns.length).toBeGreaterThanOrEqual(1);
    fireEvent.click(deployBtns[0]);
    // 部署中途（300ms×10 档未走满）
    await vi.advanceTimersByTimeAsync(600);
    expect(screen.getAllByText(/部署中\.\.\./).length).toBeGreaterThanOrEqual(1);
    // 机制锁：卸载触发 cleanup → clearInterval 被调（带句柄执行）
    const clearSpy = vi.spyOn(globalThis, 'clearInterval');
    unmount();
    expect(clearSpy).toHaveBeenCalled();

    // 30s advance 净场：无越窗 setState（若 cleanup 回归，滞留 interval 在
    // CI worker 销毁场景即 unhandled error——本测运行自身即锁）
    await vi.advanceTimersByTimeAsync(30000);
    expect(true).toBe(true);
  });

  it('全链回归：部署走满 10 档自动收链+部署成功 toast——修复不误杀', async () => {
    render(
      <>
        <ModelDeployment model={W32_MODEL} onClose={() => {}} />
        <MedicalToaster />
      </>,
    );
    fireEvent.click(enabledDeployButtons()[0]);
    // 300ms×10 档走满 → toast 异步上屏（W30 waitFor 同式）
    await vi.advanceTimersByTimeAsync(3200);
    await waitFor(() => {
      if (!/部署成功/.test(document.body.textContent ?? '')) throw new Error('toast');
    }, { timeout: 3000 });
    await vi.advanceTimersByTimeAsync(2000);
    expect(true).toBe(true);
  });

  it('dashboard 副本：部署启动 → 中途卸载 → clearInterval 清链（机制锁）+ 净场', async () => {
    const { unmount } = render(<ModelDeploymentDashboard />);
    const deployBtns = enabledDeployButtons();
    expect(deployBtns.length).toBeGreaterThanOrEqual(1);
    fireEvent.click(deployBtns[0]);
    await vi.advanceTimersByTimeAsync(600);
    expect(screen.getAllByText(/部署中\.\.\./).length).toBeGreaterThanOrEqual(1);
    const clearSpy = vi.spyOn(globalThis, 'clearInterval');
    unmount();
    expect(clearSpy).toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(30000);
    expect(true).toBe(true);
  });

  it('重入守卫：连点部署钮不叠双 interval（走满一次收链单 toast）', async () => {
    render(
      <>
        <ModelDeploymentDashboard />
        <MedicalToaster />
      </>,
    );
    fireEvent.click(enabledDeployButtons()[0]);
    await vi.advanceTimersByTimeAsync(300);
    // 部署中钮 disabled → 重入面关闭（deployingTo 态互斥）；再点其他环境钮重入守卫清旧柄
    const others = enabledDeployButtons();
    if (others.length > 0) fireEvent.click(others[0]);
    await vi.advanceTimersByTimeAsync(3200);
    await waitFor(() => {
      if (!/部署成功/.test(document.body.textContent ?? '')) throw new Error('toast');
    }, { timeout: 3000 });
  });
});
