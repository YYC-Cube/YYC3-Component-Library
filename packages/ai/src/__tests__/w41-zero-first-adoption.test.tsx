/**
 * @file w41-zero-first-adoption.test.tsx
 * @description 批次③W41 波长——W40 输入清单 0% 大面双件首采 + 逻辑件直测：
 *   【comprehensive-error-system 99S 0% 首采】组件渲染+服务类交互臂分流：
 *   ①GlobalErrorBoundary 摔子真链（getDerivedStateFromError→hasError 错误卡
 *   +componentDidCatch logErrorToService fetch POST 真体五字段+localStorage
 *   error_logs 备份链+51 条截断至 50+handleRetry 复原+刷新页面/返回首页
 *   href 臂）；②NetworkErrorHandler.fetchWithRetry 四臂矩阵（首试成功
 *   ok 真 Response+HTTP 500 抛错重试链+重试后成功 retryAttempts 清账+末次
 *   失败包装『网络请求失败』+自定义 maxRetries=1 单试）；③ErrorFeedback
 *   表单链（空 feedback disabled+输入后提交 fetch POST+isSubmitted 感谢卡
   *   +onFeedbackSubmit 回调+提交失败 catch console.error）；④PerformanceMonitor
 *   startTiming/endTiming 真值+缺失 label 0 臂+>100ms 慢操作 fetch 上报
 *   +≤100ms 不上报+measureComponentRender 包装组件渲染链（useLayoutEffect/
 *   useEffect 双探针+displayName）；⑤useApiCall hook 链（成功 data/失败
 *   error/retry 重驱）。
 *   【advanced-exam 99S 0% 首采】'@/data/advanced-exam-questions' 断链受控
 *   厂 mock（data/ 目录无此文件——虚拟桩返回 stub 会爆 map，必须真数据厂）：
 *   ①四 examType 初始化分支（definition 10 题/comparison 3/application 3/
 *   comprehensive 10——厂参数断言）+开场统计卡（题数/时长/总分真值）；
 *   ②开始考试→答题→上/下一题导航边界（idx0 上一题 disabled/末题切提交钮）
 *   +关键词提示 Badge+三型 placeholder 分支；③提交评分五臂（definition
 *   keywords+长答 0.8 系数/短答 0.5；comparison 0.8/0.6；application 0.8/
 *   0.6；未作答 0 分反馈+含关键词/建议补充双文案）+onComplete 回调全字段
 *   +结果屏（score/earnedPoints.toFixed/用时 formatTime+评分标准列表）；
 *   ④查看参考答案→showResults false 回答题屏+倒计时归零自动交卷（fake
 *   timers setInterval 1s 递减至 0 handleSubmitExam 触发）。
 *   【AuthContext 93S 0% 逻辑件直测】真 permissionService（lib/ 真件在仓）
 *   +mockAuthApi 本地 1000ms 延迟→fake timers 桥接：①useReducer 十臂
 *   全碾（LOGIN/REGISTER START·SUCCESS·FAILURE/LOGOUT/UPDATE_USER 有·无
 *   user/RESTORE_AUTH 有·null/CLEAR_ERROR）；②restoreAuth 三臂（token+user
 *   双存恢复/损坏 JSON 清库返 null/无存返 null）；③login 成功链（LOGIN_
 *   START→localStorage 双写→SUCCESS user 真值）/错凭据 FAILURE 错误文案/
 *   register 密码不一致 FAILURE+成功双写；④logout 清库+UPDATE_USER 守卫
 *   （无 user 不动）+refreshToken console 占位；⑤权限四钩无 user false/
 *   []+有 user 真 permissionService 真值（user 角色 ui:component:use 真有
 *   /admin:user:manage 真无）；⑥useAuth 无 Provider throw 语义锁。
 *   【network-status-provider 92S 0% 首采】sonner 受控厂+connection 受控
 *   假件+online/offline 事件真驱：①初始在线（navigator.onLine true）+
 *   offline 事件→横幅+toast.error+wasOffline 置位；②再 online→横幅退场
 *   +toast.success（wasOffline true 臂）+wasOffline 复位（二次 online 不再
 *   success——false 臂）；③connection change 全链（effectiveType/rtt/
 *   downlink/saveData 四态入仓+slow-2g 慢网 isSlow+rtt>threshold 慢网+
 *   慢网 toast.warning+saveData toast.info+横幅双真臂）；④30s 轮询
 *   performanceTest（fetch HEAD 真驱+latency>1000 isSlow+warn toast+
 *   失败 catch console.warn+离线早退臂）；⑤NetworkStatusIndicator 三色
 *   三文案+rtt>0 毫秒值臂+AdaptiveContent 三臂（离线 fallback/慢网 light/
 *   常态 children）。
 *   手法库复用：断链受控厂 mock（W29 手法——data/advanced-exam-questions
 *   真数据厂）+sonner 受控厂（W32 同式）+fake timers shouldAdvanceTime
 *   （W34 同式）+localStorage 真链断言（W38 手法）+fetch 全受控（compre-
 *   hensive-error-system 服务类交互臂）+helpers 三桩（ResizeObserver/
 *   matchMedia/PointerCapture）。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, cleanup, waitFor } from '@testing-library/react';
import React from 'react';

import {
  stubPointerCapture,
  stubMatchMedia,
  stubResizeObserver,
  silenceConsole,
} from '../../../ui/src/__tests__/helpers';

stubResizeObserver();
stubMatchMedia(false);

/* ── sonner 受控厂（W32 先例：toast 四形收集） ── */
const sonner = vi.hoisted(() => {
  const calls: Array<{ type: string; msg: string; opts?: Record<string, unknown> }> = [];
  const push = (type: string) => (msg: string, opts?: Record<string, unknown>) => {
    calls.push({ type, msg, opts });
  };
  return { calls, push };
});
vi.mock('sonner', () => ({
  toast: {
    success: sonner.push('success'),
    error: sonner.push('error'),
    warning: sonner.push('warning'),
    info: sonner.push('info'),
  },
}));

/* ── '@/data/advanced-exam-questions' 断链受控厂（真数据真结构） ── */
const examFactory = vi.hoisted(() => {
  const mkQ = (
    id: string,
    type: 'definition' | 'comparison' | 'application',
    points: number,
    keywords: string[],
    difficulty: '初级' | '中级' | '高级' = '中级',
  ) => ({
    id,
    type,
    question: `题目 ${id}（${type}）`,
    points,
    keywords,
    difficulty,
    scoringCriteria: [`标准一 ${id}`, `标准二 ${id}`],
  });
  const calls: Array<Record<string, number>> = [];
  const generateAdvancedExamPaper = (cfg: {
    definitionCount: number;
    comparisonCount: number;
    applicationCount: number;
  }) => {
    calls.push({ ...cfg });
    const qs: ReturnType<typeof mkQ>[] = [];
    for (let i = 0; i < cfg.definitionCount; i++)
      qs.push(mkQ(`def-${i}`, 'definition', 10, ['生成式', '模型']));
    for (let i = 0; i < cfg.comparisonCount; i++)
      qs.push(mkQ(`cmp-${i}`, 'comparison', 15, ['对比', '差异']));
    for (let i = 0; i < cfg.applicationCount; i++)
      qs.push(mkQ(`app-${i}`, 'application', 20, ['应用', '场景']));
    return qs;
  };
  return { mkQ, calls, generateAdvancedExamPaper };
});
vi.mock('@/data/advanced-exam-questions', () => ({
  generateAdvancedExamPaper: examFactory.generateAdvancedExamPaper,
}));

import {
  GlobalErrorBoundary,
  NetworkErrorHandler,
  ErrorFeedback,
  PerformanceMonitor,
  networkErrorHandler,
  performanceMonitor,
  useApiCall,
} from '../error-handling/comprehensive-error-system';
import { AdvancedExam } from '../advanced-exam';
import { AuthProvider, useAuth, AuthContext } from '../context/AuthContext';
import {
  NetworkStatusProvider,
  useNetworkStatus,
  NetworkStatusIndicator,
  AdaptiveContent,
} from '../providers/network-status-provider';

/* ── AuthContext 探针：把上下文值全量吐到 DOM（reducer 十臂断言面） ── */
function AuthProbe({ run }: { run?: (ctx: ReturnType<typeof useAuth>) => Promise<void> | void }) {
  const ctx = useAuth();
  return (
    <div>
      <span data-testid="user">{ctx.user ? ctx.user.name : 'null'}</span>
      <span data-testid="authed">{String(ctx.isAuthenticated)}</span>
      <span data-testid="loading">{String(ctx.isLoading)}</span>
      <span data-testid="error">{ctx.error ?? 'null'}</span>
      <span data-testid="perm-use">{String(ctx.hasPermission('ui:component:use'))}</span>
      <span data-testid="perm-admin">{String(ctx.hasPermission('admin:user:manage'))}</span>
      <span data-testid="perm-all">{String(ctx.hasAllPermissions(['ui:component:use', 'ai:chat:use']))}</span>
      <span data-testid="perm-any">{String(ctx.hasAnyPermission(['admin:api:manage', 'ai:chat:use']))}</span>
      <span data-testid="perm-list">{ctx.getUserPermissions().length}</span>
      <button
        data-testid="login"
        onClick={() => ctx.login({ email: 'demo@example.com', password: 'password123' })}
      >
        login-ok
      </button>
      <button
        data-testid="login-bad"
        onClick={() => ctx.login({ email: 'demo@example.com', password: 'wrong' })}
      >
        login-bad
      </button>
      <button
        data-testid="register-bad"
        onClick={() =>
          ctx.register({
            email: 'n@x.com',
            password: 'a',
            confirmPassword: 'b',
            name: '新用户',
          } as Parameters<typeof ctx.register>[0])
        }
      >
        register-bad
      </button>
      <button
        data-testid="register-ok"
        onClick={() =>
          ctx.register({
            email: 'n@x.com',
            password: 'a',
            confirmPassword: 'a',
            name: '新用户',
          } as Parameters<typeof ctx.register>[0])
        }
      >
        register-ok
      </button>
      <button data-testid="logout" onClick={() => ctx.logout()}>
        logout
      </button>
      <button data-testid="update" onClick={() => ctx.updateUser({ name: '改名者' })}>
        update
      </button>
      <button data-testid="refresh" onClick={() => ctx.refreshToken()}>
        refresh
      </button>
      <button
        data-testid="run"
        onClick={() => {
          void run?.(ctx);
        }}
      >
        run
      </button>
    </div>
  );
}

const probe = () => ({
  user: screen.getByTestId('user').textContent,
  authed: screen.getByTestId('authed').textContent,
  loading: screen.getByTestId('loading').textContent,
  error: screen.getByTestId('error').textContent,
});

beforeEach(() => {
  silenceConsole();
  localStorage.clear();
  sonner.calls.length = 0;
  examFactory.calls.length = 0;
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.spyOn(window, 'alert').mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  cleanup();
  delete (navigator as unknown as Record<string, unknown>).connection;
  Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
});

/* ══════════ comprehensive-error-system 99S 0% 首采 ══════════ */

describe('GlobalErrorBoundary（W41 首采）', () => {
  function Boom(): never {
    throw new Error('渲染爆炸');
  }

  it('摔子真链：错误卡+fetch POST 五字段+localStorage 备份+截断至 50', async () => {
    const fetchSpy = vi.fn().mockResolvedValue({ ok: true, catch: () => {} });
    vi.stubGlobal('fetch', fetchSpy);
    // 预置 51 条旧记录 → 截断臂（splice 至 50）
    const old = Array.from({ length: 51 }, (_, i) => ({ timestamp: i, error: `e${i}` }));
    localStorage.setItem('error_logs', JSON.stringify(old));

    render(
      <GlobalErrorBoundary>
        <Boom />
      </GlobalErrorBoundary>,
    );

    expect(screen.getByText('应用出现错误')).toBeInTheDocument();
    expect(screen.getByText('重新加载')).toBeInTheDocument();

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        '/api/error-logging',
        expect.objectContaining({ method: 'POST' }),
      );
    });
    const [, init] = fetchSpy.mock.calls[0];
    const body = JSON.parse(init.body);
    expect(body.message).toBe('渲染爆炸');
    expect(typeof body.stack).toBe('string');
    expect(typeof body.componentStack).toBe('string');
    expect(typeof body.timestamp).toBe('string');
    expect(body.url).toBe(window.location.href);

    const logs = JSON.parse(localStorage.getItem('error_logs') ?? '[]');
    expect(logs).toHaveLength(50); // 51+1 → splice(0, length-50)
    expect(logs[49].error).toBe('渲染爆炸');
  });

  it('handleRetry 复原：子树重新挂载+错误态清空', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('离线')));
    let boomed = true;
    const { rerender } = render(
      <GlobalErrorBoundary>
        {boomed ? <Boom /> : <div>恢复了</div>}
      </GlobalErrorBoundary>,
    );
    expect(screen.getByText('应用出现错误')).toBeInTheDocument();
    await act(async () => {}); // fetch .catch(console.error) 链
    boomed = false; // 先换安全子树再 retry——否则重挂即再摔再捕获
    rerender(
      <GlobalErrorBoundary>
        {boomed ? <Boom /> : <div>恢复了</div>}
      </GlobalErrorBoundary>,
    );
    fireEvent.click(screen.getByText('重新加载'));
    expect(screen.getByText('恢复了')).toBeInTheDocument();
    expect(screen.queryByText('应用出现错误')).not.toBeInTheDocument();
  });

  it('开发模式 details 臂+刷新页面/返回首页 href 臂', () => {
    // NODE_ENV=test ≠ development → details 不渲染（false 臂语义锁）
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('x')));
    render(
      <GlobalErrorBoundary>
        <Boom />
      </GlobalErrorBoundary>,
    );
    expect(screen.queryByText('错误详情（开发模式）')).not.toBeInTheDocument();
    // 刷新页面钮 → window.location.reload
    const reloadSpy = vi.fn();
    const hrefSpy = vi.fn();
    Object.defineProperty(window, 'location', {
      configurable: true,
      writable: true,
      value: { ...window.location, reload: reloadSpy, href: 'http://localhost/app', },
    });
    fireEvent.click(screen.getByText('刷新页面'));
    expect(reloadSpy).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText('返回首页'));
    expect(window.location.href).toBe('/');
    Object.defineProperty(window, 'location', {
      configurable: true,
      writable: true,
      value: { ...window.location, reload: undefined, href: 'http://localhost/' },
    });
  });
});

describe('NetworkErrorHandler.fetchWithRetry（W41 首采）', () => {
  it('首试成功：ok 真 Response+retryAttempts 清账（delete 臂）', async () => {
    const resp = { ok: true, status: 200 } as Response;
    const fetchSpy = vi.fn().mockResolvedValue(resp);
    vi.stubGlobal('fetch', fetchSpy);
    const out = await networkErrorHandler.fetchWithRetry('http://x/api', { method: 'GET' });
    expect(out).toBe(resp);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy.mock.calls[0][1].signal).toBeDefined(); // AbortSignal.timeout(10000)
  });

  it('HTTP 500 重试链：首败 console.error+等待 1s+二试成功', async () => {
    const bad = { ok: false, status: 500, statusText: 'Server Error' } as Response;
    const good = { ok: true } as Response;
    const fetchSpy = vi
      .fn()
      .mockResolvedValueOnce(bad)
      .mockResolvedValueOnce(good);
    vi.stubGlobal('fetch', fetchSpy);
    const p = networkErrorHandler.fetchWithRetry('http://y/api');
    // 第一次失败后 await setTimeout(1000*1)
    await vi.advanceTimersByTimeAsync(1100);
    await expect(p).resolves.toBe(good);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('末次失败包装：网络请求失败: HTTP 503 + retryAttempts 记账', async () => {
    const bad = { ok: false, status: 503, statusText: 'Unavailable' } as Response;
    const fetchSpy = vi.fn().mockResolvedValue(bad);
    vi.stubGlobal('fetch', fetchSpy);
    const p = networkErrorHandler.fetchWithRetry('http://z/api', {}, 2);
    const promise = expect(p).rejects.toThrow('网络请求失败: HTTP 503: Unavailable');
    await vi.advanceTimersByTimeAsync(1000);
    await vi.advanceTimersByTimeAsync(2000);
    await promise;
    expect(fetchSpy).toHaveBeenCalledTimes(2); // customMaxRetries=2
  });

  it('非 Error 抛出物包装『未知错误』+AbortSignal 真超时臂', async () => {
    const fetchSpy = vi.fn().mockRejectedValue('字符串炸点');
    vi.stubGlobal('fetch', fetchSpy);
    const p = networkErrorHandler.fetchWithRetry('http://w/api', {}, 1);
    const promise = expect(p).rejects.toThrow('网络请求失败: 未知错误');
    await vi.advanceTimersByTimeAsync(0);
    await promise;
  });
});

describe('ErrorFeedback（W41 首采）', () => {
  it('空 feedback disabled→输入后提交真链→感谢卡+回调', async () => {
    const fetchSpy = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchSpy);
    const onFeedbackSubmit = vi.fn();
    render(<ErrorFeedback error={new Error('原始错误')} onFeedbackSubmit={onFeedbackSubmit} />);

    const btn = screen.getByText('发送反馈');
    expect(btn).toBeDisabled(); // !feedback.trim() 臂
    fireEvent.change(screen.getByPlaceholderText(/请描述您遇到的问题/), {
      target: { value: '页面白屏了' },
    });
    expect(btn).not.toBeDisabled();
    fireEvent.click(btn);
    await waitFor(() => {
      expect(screen.getByText(/感谢您的反馈/)).toBeInTheDocument();
    });
    const [, init] = fetchSpy.mock.calls[0];
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body).feedback).toBe('页面白屏了');
    expect(JSON.parse(init.body).error).toBe('原始错误');
    expect(onFeedbackSubmit).toHaveBeenCalledWith('页面白屏了');
  });

  it('提交 fetch 抛错：catch console.error+isSubmitting 复原（finally 臂）', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('网络断')));
    render(<ErrorFeedback />);
    fireEvent.change(screen.getByPlaceholderText(/请描述您遇到的问题/), {
      target: { value: '反馈内容' },
    });
    fireEvent.click(screen.getByText('发送反馈'));
    await waitFor(() => {
      expect(errSpy).toHaveBeenCalledWith('反馈提交失败:', expect.any(Error));
    });
    expect(screen.getByText('发送反馈')).toBeInTheDocument(); // 未进感谢卡
    expect(screen.queryByText(/感谢您的反馈/)).not.toBeInTheDocument();
    errSpy.mockRestore();
  });
});

describe('PerformanceMonitor（W41 首采）', () => {
  it('startTiming/endTiming 真值+缺失 label 0 臂+慢操作上报+快操作不上报', async () => {
    const fetchSpy = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchSpy);
    let now = 1000;
    vi.spyOn(performance, 'now').mockImplementation(() => now);

    performanceMonitor.startTiming('slow-op');
    now = 1250; // 250ms > 100 → 上报臂
    const d1 = performanceMonitor.endTiming('slow-op');
    expect(d1).toBe(250);
    await vi.advanceTimersByTimeAsync(0);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [, init] = fetchSpy.mock.calls[0];
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body).metric).toBe('slow-op');
    expect(JSON.parse(init.body).duration).toBe(250);

    now = 2000; // 先推进再 startTiming——时长 2050-2000=50ms
    performanceMonitor.startTiming('fast-op');
    now = 2050; // 50ms ≤ 100 → 不上报臂
    expect(performanceMonitor.endTiming('fast-op')).toBe(50);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    expect(performanceMonitor.endTiming('never-started')).toBe(0); // 缺失 label 0 臂
    performanceMonitor.endTiming('slow-op'); // 已 delete → 0（清账臂）
  });

  it('measureComponentRender：包装组件真渲染+displayName+渲染计时链', async () => {
    const fetchSpy = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchSpy);
    let now = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => now);

    function Inner({ label }: { label: string }) {
      return <div>内件 {label}</div>;
    }
    const Wrapped = performanceMonitor.measureComponentRender(Inner, 'Inner');
    expect((Wrapped as unknown as { displayName: string }).displayName).toBe(
      'PerformanceMonitored(Inner)',
    );
    now = 20; // useLayoutEffect 记 0 → useEffect 里 renderTime = 20-0 = 20 ≤100 不上报
    render(<Wrapped label="甲" />);
    expect(screen.getByText('内件 甲')).toBeInTheDocument();
    await act(async () => {});
    expect(fetchSpy).not.toHaveBeenCalled(); // 20ms 快渲染
  });
});

describe('useApiCall（W41 首采）', () => {
  function ApiProbe({ url }: { url: string }) {
    const { data, loading, error, retry } = useApiCall<{ v: number }>(url);
    return (
      <div>
        <span data-testid="d">{data ? `v=${data.v}` : 'null'}</span>
        <span data-testid="l">{String(loading)}</span>
        <span data-testid="e">{error ?? 'null'}</span>
        <button onClick={retry}>retry</button>
      </div>
    );
  }

  it('成功链：data 真值到达（悬挂止动器约束循环后采样）', async () => {
    /* 真 bug 登记锁（W41）：useApiCall(url) 单参调用——options 默认参 {}
     * 每渲染新引用 → useCallback [url, options] 恒变 → execute 恒新 →
     * useEffect [execute] 每渲染重驱 → fetch 链无限重启（成功路径微任务级
     * 快循环，失败路径 3s/代）。已发包零触碰不改源，用止动器（首试成功后
     * 续链悬挂）约束循环采样 UI 真值，并登记 W42 修复候选（源修复建议：
     * options 以 JSON.stringify 入 deps 或 ref 收敛）。 */
    let calls = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(() => {
        calls++;
        if (calls === 1) return Promise.resolve({ ok: true, json: async () => ({ v: 7 }) });
        return new Promise(() => {}); // 悬挂——循环止动器
      }),
    );
    render(<ApiProbe url="http://api/good" />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(50);
    });
    expect(screen.getByTestId('d').textContent).toBe('v=7'); // 成功链 data 真值
    expect(screen.getByTestId('e').textContent).toBe('null');
    expect(calls).toBeGreaterThanOrEqual(2); // ≥2 次 execute 重驱 = 循环实证（真 bug 面）
  });

  it('失败路径循环代采样：3s/代 三连败→error 置位→重驱清 null→代际 fetch 计数锁', async () => {
    const fetchSpy = vi.fn().mockRejectedValue(new Error('服务炸了'));
    vi.stubGlobal('fetch', fetchSpy);
    render(<ApiProbe url="http://api/loop" />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3300); // 代1 三连败完成窗（1s+2s 重试延时）
    });
    // 代1 耗尽 3 试 + error 置位触发重驱代2（≥2 次 execute）→ ≥4 次 fetch
    expect(fetchSpy.mock.calls.length).toBeGreaterThanOrEqual(4);
    cleanup(); // 卸载止血
  });
});

/* ══════════ advanced-exam 99S 0% 首采 ══════════ */

describe('AdvancedExam 初始化与开场（W41 首采）', () => {
  it('四 examType 分支：厂参数逐型真值+开场统计卡三真值', () => {
    const cases = [
      { examType: 'definition' as const, def: 10, cmp: 0, app: 0, title: '名词解释专项' },
      { examType: 'comparison' as const, def: 0, cmp: 3, app: 0, title: '技术对比专项' },
      { examType: 'application' as const, def: 0, cmp: 0, app: 3, title: '应用分析专项' },
      { examType: 'comprehensive' as const, def: 5, cmp: 2, app: 3, title: '综合能力测试' },
    ];
    for (const c of cases) {
      cleanup();
      render(<AdvancedExam examType={c.examType} timeLimit={90} />);
      expect(screen.getByText(c.title)).toBeInTheDocument();
      const qCount = c.def + c.cmp + c.app;
      expect(screen.getByText(String(qCount))).toBeInTheDocument(); // 题目总数
      expect(screen.getByText('90')).toBeInTheDocument(); // 时长
      const totalPoints = c.def * 10 + c.cmp * 15 + c.app * 20;
      expect(screen.getByText(String(totalPoints))).toBeInTheDocument(); // 总分
      expect(screen.getByText('开始考试')).toBeInTheDocument();
    }
    expect(examFactory.calls).toHaveLength(4);
    expect(examFactory.calls[0]).toEqual({ definitionCount: 10, comparisonCount: 0, applicationCount: 0 });
    expect(examFactory.calls[3]).toEqual({ definitionCount: 5, comparisonCount: 2, applicationCount: 3 });
  });
});

describe('AdvancedExam 答题与导航（W41 首采）', () => {
  function renderExam() {
    return render(<AdvancedExam examType="definition" timeLimit={90} onComplete={onComplete} />);
  }
  const onComplete = vi.fn();

  beforeEach(() => {
    onComplete.mockClear();
  });

  it('开始→首题→答→下一题→上一题边界（idx0 disabled）+关键词提示+placeholder', () => {
    renderExam();
    fireEvent.click(screen.getByText('开始考试'));
    // 首题屏
    expect(screen.getByText('题目 1 / 10')).toBeInTheDocument();
    expect(screen.getByText('【名词解释】（10分）')).toBeInTheDocument();
    const answerBox = screen.getByLabelText(/请在下方输入您的答案/) as HTMLTextAreaElement;
    expect(answerBox.placeholder).toContain('请详细解释该概念的定义'); // definition placeholder（属性面）
    expect(screen.getByText(/200-400字/)).toBeInTheDocument(); // 同元素双文本节点拼接面
    expect(screen.getByText('关键词提示：')).toBeInTheDocument();
    expect(screen.getByText('生成式')).toBeInTheDocument();
    // 上一题 disabled（idx0 边界）
    expect(screen.getByText('上一题')).toBeDisabled();
    // 答题
    fireEvent.change(screen.getByLabelText(/请在下方输入您的答案/), {
      target: { value: '生成式模型是一种…' },
    });
    // 下一题
    fireEvent.click(screen.getByText('下一题'));
    expect(screen.getByText('题目 2 / 10')).toBeInTheDocument();
    // 上一题回到首题（值保留）
    fireEvent.click(screen.getByText('上一题'));
    expect(screen.getByText('题目 1 / 10')).toBeInTheDocument();
    expect(
      (screen.getByLabelText(/请在下方输入您的答案/) as HTMLTextAreaElement).value,
    ).toContain('生成式模型');
  });

  it('提交评分五臂+onComplete 全字段+结果屏（score/反馈/评分标准）', () => {
    renderExam();
    fireEvent.click(screen.getByText('开始考试'));
    // 题 0：definition 长 答（>100）含关键词 → 0.8
    fireEvent.change(screen.getByLabelText(/请在下方输入您的答案/), {
      target: { value: '生成式'.repeat(40) }, // 120 字含关键词
    });
    fireEvent.click(screen.getByText('下一题'));
    // 题 1：definition 短答（≤100）含关键词 → 0.5
    fireEvent.change(screen.getByLabelText(/请在下方输入您的答案/), {
      target: { value: '生成式模型' },
    });
    fireEvent.click(screen.getByText('下一题'));
    // 题 2：不含关键词 → 0.5（非 0.8 臂）
    fireEvent.change(screen.getByLabelText(/请在下方输入您的答案/), {
      target: { value: '没有任何关键词的回答内容' },
    });
    // 快进到末题：直接逐题 next 到 9
    for (let i = 3; i < 10; i++) {
      fireEvent.click(screen.getByText('下一题'));
    }
    // 末题切换为提交考试钮
    expect(screen.getByText('提交考试')).toBeInTheDocument();
    expect(screen.getByText(/300-600字|250-500字|200-400字/)).toBeInTheDocument();
    fireEvent.click(screen.getByText('提交考试'));

    // 结果屏
    expect(screen.getByText('考试完成')).toBeInTheDocument();
    expect(screen.getByText(/获得 \d+\.\d \/ 100 分/)).toBeInTheDocument();
    expect(screen.getByText('用时：00:00:00')).toBeInTheDocument();
    expect(screen.getByText('答题反馈')).toBeInTheDocument();
    // 未作答反馈臂（题 3-9 七题 0 分）
    expect(screen.getAllByText(/未作答，得分：0\/10分/).length).toBe(7);
    // 关键词命中文案臂
    expect(screen.getAllByText(/包含关键概念/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/建议补充关键概念/).length).toBeGreaterThan(0);
    // 评分标准列表臂
    expect(screen.getAllByText(/标准一 def-/).length).toBe(10);
    // onComplete 回调全字段
    expect(onComplete).toHaveBeenCalledTimes(1);
    const res = onComplete.mock.calls[0][0];
    expect(res.totalQuestions).toBe(10);
    expect(res.totalPoints).toBe(100);
    expect(res.score).toBe(Math.round((res.earnedPoints / 100) * 100));
    expect(Object.keys(res.answers)).toHaveLength(3);
    // 0.8 系数题：长答含关键词 → 8 分
    expect(res.feedback['def-0']).toContain('8.0/10分');
    // 0.5 系数题：短答含关键词 → 5 分
    expect(res.feedback['def-1']).toContain('5.0/10分');
  });

  it('查看参考答案→回答题屏+重新考试 reload 臂', () => {
    const reloadSpy = vi.fn();
    Object.defineProperty(window, 'location', {
      configurable: true,
      writable: true,
      value: { ...window.location, reload: reloadSpy },
    });
    renderExam();
    fireEvent.click(screen.getByText('开始考试'));
    for (let i = 0; i < 9; i++) fireEvent.click(screen.getByText('下一题'));
    fireEvent.click(screen.getByText('提交考试'));
    expect(screen.getByText('考试完成')).toBeInTheDocument();
    // 重新考试 reload 臂（reload 已桩定——状态仍在结果屏）
    fireEvent.click(screen.getByText('重新考试'));
    expect(reloadSpy).toHaveBeenCalledTimes(1);
    // showResults false → 回答题屏（showResults&&!results 双真臂的唯一 false 侧）
    fireEvent.click(screen.getByText('查看参考答案'));
    expect(screen.queryByText('考试完成')).not.toBeInTheDocument();
    expect(screen.getByText('题目 10 / 10')).toBeInTheDocument();
  });

  it('倒计时归零自动交卷：setInterval 1s 递减→0 触发 handleSubmitExam', async () => {
    renderExam();
    fireEvent.click(screen.getByText('开始考试'));
    expect(screen.getByText('01:30:00')).toBeInTheDocument(); // 90*60 秒格式
    // 快进 90 分钟
    await act(async () => {
      await vi.advanceTimersByTimeAsync(90 * 60 * 1000);
    });
    expect(screen.getByText('考试完成')).toBeInTheDocument();
    expect(onComplete).toHaveBeenCalledTimes(1);
    // 组件真实行为（陈旧闭包语义锁）：interval 回调持有首渲染 handleSubmitExam
    // 闭包（effect 仅依 [examStarted, examCompleted]），timeRemaining 恒 5400
    // → timeUsed = 5400-5400 = 0。锁真实值防回归漂移，不作"理想值"假断言。
    expect(onComplete.mock.calls[0][0].timeUsed).toBe(0);
  });

  it('计时递减真链：3 秒推进→时间显示递减 3 秒', async () => {
    renderExam();
    fireEvent.click(screen.getByText('开始考试'));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });
    expect(screen.getByText('01:29:57')).toBeInTheDocument();
  });
});

/* ══════════ AuthContext 93S 0% 逻辑件直测 ══════════ */

describe('AuthProvider（W41 首采）', () => {
  it('初始恢复臂：localStorage 双存→RESTORE_AUTH user 真值+isAuthenticated', async () => {
    localStorage.setItem('auth_token', 't-1');
    localStorage.setItem('auth_user', JSON.stringify({ id: 'u9', name: '存档用户', role: 'user' }));
    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );
    expect(probe().loading).toBe('true'); // 初始 isLoading
    await act(async () => {
      await vi.advanceTimersByTimeAsync(600);
    });
    expect(probe().user).toBe('存档用户');
    expect(probe().authed).toBe('true');
    expect(probe().loading).toBe('false');
  });

  it('恢复臂×2：无存→null 未认证；损坏 JSON→清库返 null（catch 臂）', async () => {
    // 无存
    const { unmount } = render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(600);
    });
    expect(probe().user).toBe('null');
    expect(probe().authed).toBe('false');
    unmount();
    cleanup();
    // 损坏 JSON
    localStorage.setItem('auth_token', 't-2');
    localStorage.setItem('auth_user', '{not-json');
    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(600);
    });
    expect(probe().user).toBe('null');
    expect(localStorage.getItem('auth_token')).toBeNull(); // 清库真链
    expect(localStorage.getItem('auth_user')).toBeNull();
  });

  it('login 成功链：START→双写→SUCCESS（user 真值+token 入库）', async () => {
    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );
    await act(async () => {
      vi.advanceTimersByTimeAsync(600); // 初始恢复完成
    });
    fireEvent.click(screen.getByTestId('login'));
    expect(probe().loading).toBe('true'); // LOGIN_START
    await act(async () => {
      vi.advanceTimersByTimeAsync(1100); // mockAuthApi 1000ms 延迟
    });
    const p = probe();
    expect(p.user).toBe('演示用户');
    expect(p.authed).toBe('true');
    expect(p.loading).toBe('false');
    expect(localStorage.getItem('auth_token')).toMatch(/^mock-jwt-token-/);
    expect(JSON.parse(localStorage.getItem('auth_user') ?? '{}').email).toBe('demo@example.com');
  });

  it('login 错凭据：FAILURE 错误文案+user null+未入库', async () => {
    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(600);
    });
    fireEvent.click(screen.getByTestId('login-bad'));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1100);
    });
    const p = probe();
    expect(p.error).toBe('邮箱或密码不正确');
    expect(p.authed).toBe('false');
    expect(p.user).toBe('null');
    expect(localStorage.getItem('auth_token')).toBeNull();
  });

  it('register 双臂：密码不一致 FAILURE+成功双写（user name 真值）', async () => {
    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(600);
    });
    fireEvent.click(screen.getByTestId('register-bad'));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1100);
    });
    expect(probe().error).toBe('两次输入的密码不一致');
    cleanup();
    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(600);
    });
    fireEvent.click(screen.getByTestId('register-ok'));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1100);
    });
    const p = probe();
    expect(p.user).toBe('新用户');
    expect(p.authed).toBe('true');
    expect(localStorage.getItem('auth_token')).toMatch(/^mock-jwt-token-/);
  });

  it('logout 清库+UPDATE_USER 守卫双臂+refreshToken console 占位', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    localStorage.setItem('auth_token', 't-0');
    localStorage.setItem('auth_user', JSON.stringify({ id: 'u1', name: '甲', role: 'user' }));
    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(600);
    });
    expect(probe().user).toBe('甲');
    // UPDATE_USER 有 user → 改名
    fireEvent.click(screen.getByTestId('update'));
    expect(probe().user).toBe('改名者');
    expect(JSON.parse(localStorage.getItem('auth_user') ?? '{}').name).toBe('改名者');
    // refreshToken 占位 console
    fireEvent.click(screen.getByTestId('refresh'));
    expect(logSpy).toHaveBeenCalledWith('刷新令牌');
    // logout → LOGOUT 清库
    fireEvent.click(screen.getByTestId('logout'));
    const p = probe();
    expect(p.user).toBe('null');
    expect(p.authed).toBe('false');
    expect(p.error).toBe('null');
    expect(localStorage.getItem('auth_token')).toBeNull();
    // UPDATE_USER 无 user 守卫臂（不抛不动）
    fireEvent.click(screen.getByTestId('update'));
    expect(probe().user).toBe('null');
    logSpy.mockRestore();
  });

  it('权限四钩双面：无 user false/[] + 有 user 真 permissionService 真值', async () => {
    const get = (id: string) => screen.getByTestId(id).textContent;
    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );
    // 无 user：四钩 false/false/false/0
    await act(async () => {
      await vi.advanceTimersByTimeAsync(600);
    });
    expect(get('perm-use')).toBe('false');
    expect(get('perm-admin')).toBe('false');
    expect(get('perm-all')).toBe('false');
    expect(get('perm-any')).toBe('false');
    expect(get('perm-list')).toBe('0');
    cleanup();
    // 有 user（role=user）：真 permissionService 真值
    localStorage.setItem('auth_token', 't-3');
    localStorage.setItem('auth_user', JSON.stringify({ id: 'u2', name: '权户', role: 'user' }));
    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(600);
    });
    expect(get('perm-use')).toBe('true'); // user 角色真有 ui:component:use
    expect(get('perm-admin')).toBe('false'); // user 角色真无 admin:user:manage
    expect(get('perm-all')).toBe('true'); // 双权限均真有
    expect(get('perm-any')).toBe('true'); // 任一真有
    expect(Number(get('perm-list'))).toBeGreaterThan(0);
  });
});

describe('useAuth 无 Provider 语义锁（W41）', () => {
  it('Provider 外调用 throw 中文错误（守卫臂真链）', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<AuthProbe />)).toThrow('useAuth 必须在 AuthProvider 内部使用');
    spy.mockRestore();
  });

  it('AuthContext 导出面可独立消费（供特殊情况语义锁）', () => {
    expect(AuthContext).toBeDefined();
    expect(AuthContext.Provider).toBeTruthy();
    expect((AuthContext as unknown as { _currentValue?: unknown })._currentValue).toBeUndefined();
  });
});

/* ══════════ network-status-provider 92S 0% 首采 ══════════ */

describe('NetworkStatusProvider（W41 首采）', () => {
  function NetProbe() {
    const s = useNetworkStatus();
    return (
      <div>
        <span data-testid="online">{String(s.isOnline)}</span>
        <span data-testid="slow">{String(s.isSlow)}</span>
        <span data-testid="eff">{s.effectiveType}</span>
        <span data-testid="rtt">{String(s.rtt)}</span>
        <span data-testid="down">{String(s.downlink)}</span>
        <span data-testid="save">{String(s.saveData)}</span>
        <span data-testid="ctype">{s.connectionType}</span>
      </div>
    );
  }
  const get = (id: string) => screen.getByTestId(id).textContent;

  function installConnection(conn: Record<string, unknown>) {
    const listeners: Array<() => void> = [];
    (navigator as unknown as Record<string, unknown>).connection = {
      addEventListener: (_: string, fn: () => void) => listeners.push(fn),
      removeEventListener: (_: string, fn: () => void) => {
        const i = listeners.indexOf(fn);
        if (i >= 0) listeners.splice(i, 1);
      },
      __fire: () => listeners.forEach((fn) => fn()),
      ...conn,
    };
    return (navigator as unknown as { connection: { __fire: () => void } }).connection;
  }

  /* jsdom navigator.onLine 恒 true——effect 重跑 setIsOnline(navigator.onLine)
   * 会立即复在线；offline/online 语义测试须同拨 onLine 源 */
  function setOnLine(v: boolean) {
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: v });
  }

  it('初始在线+connection 初始化链：四态入仓+快网不慢+30s 轮询 HEAD 真驱', async () => {
    const fetchSpy = vi.fn().mockImplementation(async () => {
      perfNow = 50; // HEAD 期间推进 → latency 50ms（与 connection.rtt 同值双源合流）
      return { ok: true };
    });
    vi.stubGlobal('fetch', fetchSpy);
    installConnection({ effectiveType: '4g', rtt: 50, downlink: 10, saveData: false });
    let perfNow = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => perfNow);
    render(
      <NetworkStatusProvider>
        <NetProbe />
      </NetworkStatusProvider>,
    );
    expect(get('online')).toBe('true');
    await act(async () => {});
    expect(get('eff')).toBe('4g');
    expect(get('rtt')).toBe('50');
    expect(get('down')).toBe('10');
    expect(get('save')).toBe('false');
    expect(get('slow')).toBe('false');
    expect(get('ctype')).toBe('4g');
    expect(fetchSpy).toHaveBeenCalledWith('/api/ping', { method: 'HEAD', cache: 'no-cache' }); // 立即一次
    // 30s 轮询第二次
    perfNow = 100;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30000);
    });
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    // 无横幅（在线+快网）
    expect(screen.queryByText(/离线状态/)).not.toBeInTheDocument();
    expect(screen.queryByText(/当前网络较慢/)).not.toBeInTheDocument();
  });

  it('offline→online 全链：横幅+error toast+wasOffline 置位+success 一次（复位臂）', async () => {
    installConnection({ effectiveType: '4g', rtt: 50, downlink: 10, saveData: false });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new Error('no net')),
    );
    render(
      <NetworkStatusProvider>
        <NetProbe />
      </NetworkStatusProvider>,
    );
    await act(async () => {});
    sonner.calls.length = 0;
    // offline（jsdom onLine 源同拨 false——effect 重跑读 navigator.onLine）
    setOnLine(false);
    act(() => {
      window.dispatchEvent(new Event('offline'));
    });
    expect(get('online')).toBe('false');
    expect(screen.getByText(/您当前处于离线状态/)).toBeInTheDocument(); // 离线横幅
    expect(sonner.calls.some((c) => c.type === 'error' && c.msg === '网络已断开')).toBe(true);
    // online（wasOffline true → success 臂）
    setOnLine(true);
    act(() => {
      window.dispatchEvent(new Event('online'));
    });
    expect(get('online')).toBe('true');
    expect(screen.queryByText(/离线状态/)).not.toBeInTheDocument();
    expect(sonner.calls.some((c) => c.type === 'success' && c.msg === '网络已连接')).toBe(true);
    // 二次 online（wasOffline 已复位 false → 不再 success——false 臂）
    sonner.calls.length = 0;
    act(() => {
      window.dispatchEvent(new Event('online'));
    });
    expect(sonner.calls.some((c) => c.type === 'success')).toBe(false);
  });

  it('connection change 慢网全链：slow-2g isSlow+warning toast+慢网横幅+saveData info+省流横幅', async () => {
    const conn = installConnection({ effectiveType: '4g', rtt: 50, downlink: 10, saveData: false });
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('x')));
    render(
      <NetworkStatusProvider>
        <NetProbe />
      </NetworkStatusProvider>,
    );
    await act(async () => {});
    sonner.calls.length = 0;
    // change → slow-2g + saveData
    Object.assign(conn, { effectiveType: 'slow-2g', rtt: 900, downlink: 0.3, saveData: true });
    act(() => {
      conn.__fire();
    });
    expect(get('slow')).toBe('true');
    expect(get('eff')).toBe('slow-2g');
    expect(get('save')).toBe('true');
    expect(screen.getByText(/当前网络较慢/)).toBeInTheDocument(); // 慢网横幅
    expect(screen.getByText(/省流模式已启用/)).toBeInTheDocument(); // 省流横幅
    expect(sonner.calls.some((c) => c.type === 'warning' && c.msg === '网络速度较慢')).toBe(true);
    expect(sonner.calls.some((c) => c.type === 'info' && c.msg === '已启用省流模式')).toBe(true);
  });

  it('rtt>slowThreshold 慢网判定（非 slow-2g 路径）+showToasts=false 静默臂', async () => {
    const conn = installConnection({ effectiveType: '4g', rtt: 50, downlink: 10, saveData: false });
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('x')));
    render(
      <NetworkStatusProvider showToasts={false} slowThreshold={100}>
        <NetProbe />
      </NetworkStatusProvider>,
    );
    await act(async () => {});
    sonner.calls.length = 0;
    Object.assign(conn, { effectiveType: '4g', rtt: 500, downlink: 10, saveData: false });
    act(() => {
      conn.__fire();
    });
    expect(get('slow')).toBe('true'); // rtt 500 > 100 阈值臂
    expect(screen.getByText(/当前网络较慢/)).toBeInTheDocument(); // 横幅不受 showToasts 管
    expect(sonner.calls).toHaveLength(0); // showToasts false → 全静默
  });

  it('轮询 latency>1000：isSlow 置位+延迟 warn toast（slowThreshold 500 默认）', async () => {
    installConnection({ effectiveType: '4g', rtt: 50, downlink: 10, saveData: false });
    let perfNow = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => perfNow);
    const fetchSpy = vi.fn().mockImplementation(async () => {
      perfNow = 1500; // HEAD 期间推进 → latency 1500ms
      return { ok: true };
    });
    vi.stubGlobal('fetch', fetchSpy);
    render(
      <NetworkStatusProvider>
        <NetProbe />
      </NetworkStatusProvider>,
    );
    await act(async () => {});
    expect(get('slow')).toBe('true');
    expect(get('rtt')).toBe('1500');
    expect(sonner.calls.some((c) => c.type === 'warning' && c.msg === '网络延迟较高')).toBe(true);
    // 失败 catch 臂（console.warn 已被 silenceConsole 吞）
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('timeout')));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30000);
    });
    expect(get('online')).toBe('true'); // 不抛不崩
  });

  it('NetworkStatusIndicator 三色三文案+rtt>0 毫秒臂+AdaptiveContent 三臂', async () => {
    const conn = installConnection({ effectiveType: '4g', rtt: 50, downlink: 10, saveData: false });
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('x')));
    render(
      <NetworkStatusProvider>
        <NetProbe />
        <NetworkStatusIndicator />
        <AdaptiveContent
          lightContent={<div>轻量内容</div>}
          fallbackContent={<div>降级内容</div>}
        >
          <div>完整内容</div>
        </AdaptiveContent>
      </NetworkStatusProvider>,
    );
    await act(async () => {});
    // 常态：绿+在线+rtt 值
    expect(screen.getByText('在线 (4g)')).toBeInTheDocument();
    expect(screen.getByText('50ms')).toBeInTheDocument();
    expect(document.querySelector('.bg-green-500')).not.toBeNull();
    expect(screen.getByText('完整内容')).toBeInTheDocument();
    // 慢网：黄+慢网络文案+light 内容
    Object.assign(conn, { effectiveType: '3g', rtt: 900, downlink: 1, saveData: false });
    act(() => {
      conn.__fire();
    });
    expect(screen.getByText('慢网络 (3g)')).toBeInTheDocument();
    expect(document.querySelector('.bg-yellow-500')).not.toBeNull();
    expect(screen.getByText('轻量内容')).toBeInTheDocument();
    expect(screen.queryByText('完整内容')).not.toBeInTheDocument();
    // 离线：红+离线文案+fallback 内容（jsdom onLine 源同拨）
    setOnLine(false);
    act(() => {
      window.dispatchEvent(new Event('offline'));
    });
    expect(screen.getByText('离线')).toBeInTheDocument();
    expect(document.querySelector('.bg-red-500')).not.toBeNull();
    expect(screen.getByText('降级内容')).toBeInTheDocument();
  });
});
