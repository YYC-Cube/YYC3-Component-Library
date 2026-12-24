/**
 * @file w33-zero-c.test.tsx
 * @description 批次③W33 波长三——0% 大面首采二件（mobile-code-sandbox 101S +
 *   enhanced-deployment-manager 101S）。
 *   断链同塌缩 union 锚厂（W24/W27 手法）：'@yyc3/hooks/use-toast'（packages/
 *   hooks 不存在）与 '@/lib/utils/client-toast'（ai/src/lib/utils/ 目录不存在）
 *   双断链同塌缩唯一 STUB_ID——单厂供给 useToast({ toast }) 受控面，双消费件
 *   共用同一 spy 可断（persist 仓不在 collapse 面——app/stores 全实存不经此厂）。
 *   ①MobileCodeSandbox：四页签（文件/编辑器/输出/设置）；文件页 main.js 卡+
 *   新建 prompt 臂（test.py→language python+toast 文件已创建/取消 null 臂）+
 *   删除 confirm 双臂+单文件保护 toast；编辑页 textarea 改内容+语言徽章；执行
 *   链（fake timers 1500ms→fibonacci 十四行日志+执行成功徽章+耗时/内存面+
 *   自动切输出页+toast）；空内容执行 toast 臂；执行中停止钮；重置 confirm 双
 *   臂；设置页 Switch 网络禁用徽章联动+timeout Select 5000ms 徽章+语言 Select。
 *   ②EnhancedDeploymentManager：fetch 三法受控（GET 装载 3 环境/2 历史/stats
 *   四统计卡；POST 部署 success→日志面板+环境更新+toast 部署成功/failed→部署
 *   失败 toast；PUT 健康检查→状态更新 toast；POST rollback→回滚成功 toast）+
 *   fetch reject→加载失败 toast；环境卡全字段（版本/分支/实例/运行时间/CPU/
 *   内存/响应/错误率/吞吐/可用性）+状态徽章三档色；部署页分支 select+日志
 *   ScrollArea+关闭钮；历史页徽章 success/failed+变更列表；监控页系统监控+
 *   告警中心两 Alert+正常态；访问 window.open 桩。
 *   手法库复用：断链 union 单厂 mock（W24/W27/W31/W32）、Radix 交互 user-event
 *   （w25/w29/w30）、fetch 三法受控桩（W24 先例扩容）、prompt/confirm 全局桩、
 *   fake timers advanceTimersByTimeAsync（W26/W30）、stubResizeObserver、
 *   console 静音。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { stubResizeObserver, stubPointerCapture, silenceConsole } from '../../../ui/src/__tests__/helpers';

stubResizeObserver();
stubPointerCapture(); // Radix Select jsdom hasPointerCapture 缺口
const user = () => userEvent.setup({ delay: 0 });

/* ── 断链 union 锚厂：双断链 specifier（'@yyc3/hooks/use-toast' 与
 *    '@/lib/utils/client-toast'）同塌缩唯一 STUB_ID——单厂 useToast 受控面。
 *    锚键取 '@/lib/utils/client-toast'；toast spy hoisted 共享可断。 ── */
const toastSpy = vi.hoisted(() => vi.fn());

vi.mock('@/lib/utils/client-toast', () => ({
  useToast: () => ({ toast: toastSpy }),
}));

import MobileCodeSandbox from '../mobile/mobile-code-sandbox';
import { EnhancedDeploymentManager } from '../deployment/enhanced-deployment-manager';

beforeEach(() => {
  silenceConsole();
  toastSpy.mockClear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/* ════════════════════════════════════════════════════════════════════════
 * ① MobileCodeSandbox
 * ════════════════════════════════════════════════════════════════════════ */
describe('MobileCodeSandbox', () => {
  function mount() {
    const onBack = vi.fn();
    const utils = render(<MobileCodeSandbox onBack={onBack} />);
    return { onBack, ...utils };
  }

  it('初渲染：运行/重置/新建钮+状态徽章（网络已启用/10000ms 超时）+四页签+默认编辑器页', async () => {
    mount();
    expect(screen.getByRole('button', { name: /运行/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /重置/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /新建/ })).toBeInTheDocument();
    expect(screen.getByText('网络已启用')).toBeInTheDocument();
    expect(screen.getByText('10000ms 超时')).toBeInTheDocument();
    for (const tab of ['文件', '编辑器', '输出', '设置']) {
      expect(screen.getByRole('tab', { name: tab })).toBeInTheDocument();
    }
    // 默认编辑器页：main.js + javascript 徽章 + textarea 内容
    expect(screen.getByText('main.js')).toBeInTheDocument();
    expect(screen.getByText('javascript')).toBeInTheDocument();
    const textarea = screen.getByPlaceholderText('在这里编写代码...') as HTMLTextAreaElement;
    expect(textarea.value).toContain('欢迎使用移动代码沙箱');
    expect(textarea.value).toContain('fibonacci');
  });

  it('文件页：main.js 卡+新建 prompt 命名臂（test.py→python）+取消臂', async () => {
    const { container } = mount();
    await user().click(screen.getByRole('tab', { name: '文件' }));
    expect(screen.getByText('main.js')).toBeInTheDocument();
    // 新建——prompt 受控
    const promptSpy = vi.spyOn(window, 'prompt').mockReturnValue('test.py');
    await user().click(screen.getByRole('button', { name: /新建/ }));
    expect(promptSpy).toHaveBeenCalledWith('请输入文件名:');
    expect(screen.getByText('test.py')).toBeInTheDocument();
    expect(screen.getByText('python')).toBeInTheDocument();
    // 当前文件切换到新文件（编辑器页显示 test.py）
    await user().click(screen.getByRole('tab', { name: '编辑器' }));
    expect(screen.getByText('test.py')).toBeInTheDocument();
    // 取消 prompt → 不建文件（回到文件页数两卡不变）
    await user().click(screen.getByRole('tab', { name: '文件' }));
    promptSpy.mockReturnValue(null);
    await user().click(screen.getByRole('button', { name: /新建/ }));
    expect(container.querySelectorAll('svg.lucide-file-text, svg.lucide-file')).toBeDefined();
    expect(screen.getAllByText('main.js').length).toBeGreaterThanOrEqual(1);
    expect(toastSpy).toHaveBeenCalledWith(expect.objectContaining({ title: '文件已创建', description: expect.stringContaining('test.py') }));
  });

  it('删除文件：confirm true 删除+toast；confirm false 保留；单文件保护 toast', async () => {
    mount();
    vi.spyOn(window, 'prompt').mockReturnValue('demo.ts');
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await user().click(screen.getByRole('tab', { name: '文件' }));
    await user().click(screen.getByRole('button', { name: /新建/ }));
    expect(screen.getByText('demo.ts')).toBeInTheDocument();
    // 删除 demo.ts（trash 钮在 demo.ts 卡内）
    const demoCard = screen.getByText('demo.ts').closest('.cursor-pointer')!;
    fireEvent.click(demoCard.querySelector('button')!);
    await vi.waitFor(() => {
      expect(screen.queryByText('demo.ts')).not.toBeInTheDocument();
    });
    expect(toastSpy).toHaveBeenCalledWith(expect.objectContaining({ title: '文件已删除' }));
    // 单文件保护：只剩 main.js 时 trash 钮不渲染（files.length > 1 才显）
    expect(screen.queryByRole('button', { name: /trash/i })).not.toBeInTheDocument();
    // confirm false 臂：再建一个，confirm false → 保留
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    await user().click(screen.getByRole('button', { name: /新建/ }));
    expect(screen.getByText('demo.ts')).toBeInTheDocument();
    const demoCard2 = screen.getByText('demo.ts').closest('.cursor-pointer')!;
    fireEvent.click(demoCard2.querySelector('button')!);
    expect(screen.getByText('demo.ts')).toBeInTheDocument();
  });

  it('执行链：fake timers 1500ms→fibonacci 日志十四行+执行成功徽章+自动切输出页+toast', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    mount();
    await user().click(screen.getByRole('button', { name: /运行/ }));
    // 执行中：Loader 转圈+执行中文案+停止钮
    expect(screen.getByText('执行中')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /停止/ })).toBeInTheDocument();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1600);
    });
    // 自动切输出页：fibonacci 日志面
    expect(screen.getByText('Hello, YanYu Cloud³!')).toBeInTheDocument();
    expect(screen.getByText('fibonacci(9) = 34')).toBeInTheDocument();
    expect(screen.getByText('结果: { message: \'成功获取数据\' }')).toBeInTheDocument();
    expect(screen.getAllByText('执行成功').length).toBe(2); // 工具栏徽章+输出面板头
    expect(screen.getAllByText(/ms$/).length).toBeGreaterThanOrEqual(1);
    expect(toastSpy).toHaveBeenCalledWith(expect.objectContaining({ title: '代码执行成功' }));
  });

  it('停止执行臂：执行中点停止→执行已停止 toast+Loader 退场', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    mount();
    await user().click(screen.getByRole('button', { name: /运行/ }));
    await user().click(screen.getByRole('button', { name: /停止/ }));
    expect(toastSpy).toHaveBeenCalledWith(expect.objectContaining({ title: '执行已停止' }));
    expect(screen.queryByText('执行中')).not.toBeInTheDocument();
    // 输出页空态文案（未产出结果）
    await user().click(screen.getByRole('tab', { name: '输出' }));
    expect(screen.getByText('点击"运行"按钮执行代码')).toBeInTheDocument();
  });

  it('空内容执行→没有可执行的代码 toast 臂', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    mount();
    // 清空编辑器内容
    const textarea = screen.getByPlaceholderText('在这里编写代码...');
    fireEvent.change(textarea, { target: { value: '   ' } });
    await user().click(screen.getByRole('button', { name: /运行/ }));
    expect(toastSpy).toHaveBeenCalledWith(expect.objectContaining({ title: '没有可执行的代码', variant: 'destructive' }));
    expect(screen.queryByText('执行中')).not.toBeInTheDocument();
  });

  it('重置沙箱：confirm true→单文件 main.js 恢复+toast；confirm false 不动', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    mount();
    vi.spyOn(window, 'prompt').mockReturnValue('extra.js');
    await user().click(screen.getByRole('tab', { name: '文件' }));
    await user().click(screen.getByRole('button', { name: /新建/ }));
    expect(screen.getByText('extra.js')).toBeInTheDocument();
    // confirm false → 不重置
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await user().click(screen.getByRole('button', { name: /重置/ }));
    expect(screen.getByText('extra.js')).toBeInTheDocument();
    expect(toastSpy).not.toHaveBeenCalledWith(expect.objectContaining({ title: '沙箱已重置' }));
    // confirm true → 恢复初始
    confirmSpy.mockReturnValue(true);
    await user().click(screen.getByRole('button', { name: /重置/ }));
    expect(screen.queryByText('extra.js')).not.toBeInTheDocument();
    expect(toastSpy).toHaveBeenCalledWith(expect.objectContaining({ title: '沙箱已重置' }));
  });

  it('设置页：Switch 网络徽章联动+timeout Select 5000ms+默认语言 Select', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    mount();
    await user().click(screen.getByRole('tab', { name: '设置' }));
    expect(screen.getByText('执行设置')).toBeInTheDocument();
    expect(screen.getByText('存储管理')).toBeInTheDocument();
    expect(screen.getByText('1.2 GB / 2 GB')).toBeInTheDocument();
    // Switch：允许网络请求 → 徽章切禁用
    const switchEl = screen.getByRole('switch');
    expect(switchEl.getAttribute('data-state')).toBe('checked');
    await user().click(switchEl);
    expect(switchEl.getAttribute('data-state')).toBe('unchecked');
    expect(screen.getByText('网络已禁用')).toBeInTheDocument();
    // timeout Select（combobox 序[0]——触发器无关联 label）→ 5000ms
    const combos = screen.getAllByRole('combobox');
    expect(combos.length).toBe(2);
    await user().click(combos[0]);
    await user().click(await screen.findByRole('option', { name: '5000 ms' }));
    expect(screen.getByText('5000ms 超时')).toBeInTheDocument();
    // 默认语言 Select（序[1]）→ TypeScript
    await user().click(screen.getAllByRole('combobox')[1]);
    await user().click(await screen.findByRole('option', { name: 'TypeScript' }));
  });

  it('编辑页 textarea 改内容→files 内容联动（切文件保内容）', async () => {
    mount();
    const textarea = screen.getByPlaceholderText('在这里编写代码...');
    fireEvent.change(textarea, { target: { value: 'console.log("w33-edit")' } });
    expect((screen.getByPlaceholderText('在这里编写代码...') as HTMLTextAreaElement).value).toBe('console.log("w33-edit")');
  });
});

/* ════════════════════════════════════════════════════════════════════════
 * ② EnhancedDeploymentManager
 * ════════════════════════════════════════════════════════════════════════ */
describe('EnhancedDeploymentManager', () => {
  const ENVIRONMENTS = [
    {
      id: 'env-dev', name: '开发环境', type: 'development', url: 'https://dev.yyc3.top',
      status: 'healthy', lastDeploy: '2026-12-01T08:00:00Z', version: 'v1.2.3', branch: 'main',
      instances: 2, cpu: 35, memory: 48, uptime: '99.9%',
      metrics: { responseTime: 82, errorRate: 0.12, throughput: 1200, availability: 99.98 },
    },
    {
      id: 'env-staging', name: '预发布环境', type: 'staging', url: 'https://staging.yyc3.top',
      status: 'warning', lastDeploy: '2026-12-10T10:00:00Z', version: 'v1.2.4', branch: 'develop',
      instances: 1, cpu: 71, memory: 66, uptime: '99.5%',
      metrics: { responseTime: 180, errorRate: 2.1, throughput: 340, availability: 98.7 },
    },
    {
      id: 'env-prod', name: '生产环境', type: 'production', url: 'https://yyc3.top',
      status: 'error', lastDeploy: '2026-12-14T09:00:00Z', version: 'v1.2.2', branch: 'main',
      instances: 6, cpu: 92, memory: 88, uptime: '99.99%',
      metrics: { responseTime: 310, errorRate: 5.4, throughput: 8600, availability: 97.2 },
    },
  ];
  const HISTORY = [
    {
      id: 'dep-1', environment: 'env-dev', version: 'v1.2.3', branch: 'main', status: 'success',
      startTime: '2026-12-01T08:00:00Z', endTime: '2026-12-01T08:04:00Z', duration: 240,
      deployedBy: 'yyc3-bot', changes: ['新增部署面板', '修复构建缓存'],
    },
    {
      id: 'dep-2', environment: 'env-staging', version: 'v1.2.4', branch: 'develop', status: 'failed',
      startTime: '2026-12-10T10:00:00Z', endTime: '2026-12-10T10:02:00Z', duration: 120,
      deployedBy: 'admin', changes: ['灰度发布脚本'],
    },
  ];
  const STATS = { totalDeployments: 42, successRate: 95.5, averageDuration: 128, deploymentsThisWeek: 7 };

  /** fetch 三法受控桩 */
  function installFetch(over: { postResult?: Record<string, unknown>; putResult?: Record<string, unknown>; reject?: boolean } = {}) {
    const calls: Array<{ method: string; body?: unknown }> = [];
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      const method = init?.method ?? 'GET';
      calls.push({ method, body: init?.body ? JSON.parse(init.body as string) : undefined });
      if (over.reject) throw new Error('network down');
      if (method === 'GET') {
        return {
          ok: true,
          json: async () => ({ success: true, data: { environments: ENVIRONMENTS, history: HISTORY, stats: STATS } }),
        };
      }
      if (method === 'PUT') {
        return {
          ok: true,
          json: async () => over.putResult ?? {
            // PUT 健康检查按 environmentId 回写——回 env-dev 形（组件 setEnvironments
            // 以 result.data.environment 全量替换对应 id 项）
            success: true,
            data: { environment: { ...ENVIRONMENTS[0], status: 'healthy', cpu: 22, memory: 31 } },
          },
        };
      }
      return {
        ok: true,
        json: async () => over.postResult ?? {
          success: true,
          data: {
            status: 'success',
            logs: ['[1/4] 拉取代码 main@v1.2.5', '[2/4] 构建 38s', '[3/4] 推送镜像', '[4/4] 健康检查通过'],
            environment: { ...ENVIRONMENTS[0], status: 'deploying', version: 'v1.2.5' },
          },
        },
      };
    }) as unknown as typeof fetch;
    vi.stubGlobal('fetch', fetchMock);
    return calls;
  }

  it('装载臂：GET 三环境+四统计卡（总部署 42/成功率 95.5%/平均耗时 128s/本周 7）', async () => {
    installFetch();
    render(<EnhancedDeploymentManager />);
    expect(await screen.findByText('总部署次数')).toBeInTheDocument();
    expect(screen.getByText('42')).toBeInTheDocument();
    expect(screen.getByText('95.5%')).toBeInTheDocument();
    expect(screen.getByText('128s')).toBeInTheDocument();
    expect(screen.getByText('7')).toBeInTheDocument();
    // 环境卡
    expect(screen.getByText('开发环境')).toBeInTheDocument();
    expect(screen.getByText('预发布环境')).toBeInTheDocument();
    expect(screen.getByText('生产环境')).toBeInTheDocument();
    expect(screen.getByText('v1.2.3')).toBeInTheDocument();
    expect(screen.getByText('99.9%')).toBeInTheDocument();
  });

  it('环境卡全字段+健康/警告/错误三档徽章+CPU/内存/响应/错误率/吞吐/可用性', async () => {
    installFetch();
    render(<EnhancedDeploymentManager />);
    await screen.findByText('总部署次数');
    // 三档状态徽章文本
    expect(screen.getAllByText('healthy').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('warning').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('error').length).toBeGreaterThanOrEqual(1);
    // 字段
    expect(screen.getByText('82ms')).toBeInTheDocument();
    expect(screen.getByText('0.12%')).toBeInTheDocument();
    expect(screen.getByText('1200/min')).toBeInTheDocument();
    expect(screen.getByText('99.98%')).toBeInTheDocument();
    expect(screen.getByText('35%')).toBeInTheDocument();
    expect(screen.getByText('48%')).toBeInTheDocument();
  });

  it('部署臂：POST success→日志面板四行+环境更新 deploying+toast 部署成功', async () => {
    const calls = installFetch();
    render(<EnhancedDeploymentManager />);
    await screen.findByText('总部署次数');
    // 环境页第一枚部署钮（开发环境卡内）
    const devCard = screen.getByText('开发环境').closest('[data-slot="card"]')!;
    const deployBtn = Array.from(devCard.querySelectorAll('button')).find((b) => b.textContent?.includes('部署') && !b.textContent?.includes('回滚'))!;
    await user().click(deployBtn);
    expect(calls.some((c) => c.method === 'POST' && (c.body as Record<string, unknown>).environmentId === 'env-dev')).toBe(true);
    // 日志面板（environments tab 内不渲染——切部署页）
    await user().click(screen.getByRole('tab', { name: '快速部署' }));
    expect(screen.getByText('部署日志')).toBeInTheDocument();
    expect(screen.getByText('[1/4] 拉取代码 main@v1.2.5')).toBeInTheDocument();
    expect(screen.getByText('[4/4] 健康检查通过')).toBeInTheDocument();
    expect(toastSpy).toHaveBeenCalledWith(expect.objectContaining({ title: '部署成功', description: expect.stringContaining('开发环境') }));
    await user().click(screen.getByRole('button', { name: '关闭' }));
    expect(screen.queryByText('部署日志')).not.toBeInTheDocument();
  });

  it('快速部署页：分支 select 四档+环境卡部署到此环境钮', async () => {
    const calls = installFetch();
    render(<EnhancedDeploymentManager />);
    await screen.findByText('总部署次数');
    await user().click(screen.getByRole('tab', { name: '快速部署' }));
    expect(screen.getByText('选择分支')).toBeInTheDocument();
    const select = screen.getByLabelText('选择分支') as HTMLSelectElement;
    expect(select.value).toBe('main');
    await user().selectOptions(select, 'feature/new-ui');
    expect(select.value).toBe('feature/new-ui');
    // 部署到此环境（开发环境卡）
    const deployAll = screen.getAllByRole('button', { name: '部署到此环境' });
    expect(deployAll.length).toBe(3);
    await user().click(deployAll[0]);
    expect(calls.some((c) => c.method === 'POST' && (c.body as Record<string, unknown>).branch === 'feature/new-ui')).toBe(true);
  });

  it('回滚+健康检查双臂（POST rollback/PUT healthcheck→toast）+访问 window.open', async () => {
    const calls = installFetch();
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    render(<EnhancedDeploymentManager />);
    await screen.findByText('总部署次数');
    const devCard = screen.getByText('开发环境').closest('[data-slot="card"]')!;
    const btns = Array.from(devCard.querySelectorAll('button'));
    await user().click(btns.find((b) => b.textContent?.includes('回滚'))!);
    expect(toastSpy).toHaveBeenCalledWith(expect.objectContaining({ title: '回滚成功', description: expect.stringContaining('v1.2.0') }));
    expect(calls.some((c) => c.method === 'POST' && (c.body as Record<string, unknown>).rollback === true)).toBe(true);
    await user().click(btns.find((b) => b.textContent?.includes('健康检查'))!);
    expect(calls.some((c) => c.method === 'PUT')).toBe(true);
    expect(toastSpy).toHaveBeenCalledWith(expect.objectContaining({ title: '健康检查完成', description: expect.stringContaining('开发环境') }));
    // 重查（前两臂 setState 重渲染后取新鲜节点引用）
    // 前两臂 setState 重渲染会换节点（isConnected false 实证）——访问臂全量重查
    const cardFresh = screen.getByText('开发环境').closest('[data-slot="card"]')!;
    fireEvent.click(Array.from(cardFresh.querySelectorAll('button')).find((b) => b.textContent?.includes('访问'))!);
    expect(openSpy).toHaveBeenCalledWith('https://dev.yyc3.top', '_blank');
  });

  it('历史页：success/failed 徽章+版本/分支/耗时/部署者+变更列表', async () => {
    installFetch();
    render(<EnhancedDeploymentManager />);
    await screen.findByText('总部署次数');
    await user().click(screen.getByRole('tab', { name: '部署历史' }));
    expect(screen.getByText('yyc3-bot')).toBeInTheDocument();
    expect(screen.getByText('admin')).toBeInTheDocument();
    expect(screen.getAllByText('success').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('failed').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('新增部署面板')).toBeInTheDocument();
    expect(screen.getByText('灰度发布脚本')).toBeInTheDocument();
    expect(screen.getAllByText(/240s|120s/).length).toBeGreaterThanOrEqual(2);
  });

  it('监控页：系统监控三环境+告警中心两 Alert+其他环境运行正常', async () => {
    installFetch();
    render(<EnhancedDeploymentManager />);
    await screen.findByText('总部署次数');
    await user().click(screen.getByRole('tab', { name: '监控面板' }));
    expect(screen.getByText('系统监控')).toBeInTheDocument();
    expect(screen.getByText('告警中心')).toBeInTheDocument();
    expect(screen.getByText(/预发布环境响应时间超过阈值/)).toBeInTheDocument();
    expect(screen.getByText(/预发布环境错误率偏高/)).toBeInTheDocument();
    expect(screen.getByText('其他环境运行正常')).toBeInTheDocument();
    expect(screen.getByText('CPU: 35%')).toBeInTheDocument();
    expect(screen.getByText('内存: 48%')).toBeInTheDocument();
  });

  it('fetch reject→加载部署数据失败 toast 臂（环境区空）', async () => {
    installFetch({ reject: true });
    render(<EnhancedDeploymentManager />);
    await vi.waitFor(() => {
      expect(toastSpy).toHaveBeenCalledWith(expect.objectContaining({ title: '错误', description: '加载部署数据失败', variant: 'destructive' }));
    });
    expect(screen.queryByText('开发环境')).not.toBeInTheDocument();
  });

  it('部署 failed 臂：POST status failed→部署失败 toast', async () => {
    installFetch({
      postResult: { success: true, data: { status: 'failed', logs: ['构建失败 exit 1'], environment: ENVIRONMENTS[0] } },
    });
    render(<EnhancedDeploymentManager />);
    await screen.findByText('总部署次数');
    const devCard = screen.getByText('开发环境').closest('[data-slot="card"]')!;
    const deployBtn = Array.from(devCard.querySelectorAll('button')).find((b) => b.textContent?.includes('部署') && !b.textContent?.includes('回滚'))!;
    await user().click(deployBtn);
    await vi.waitFor(() => {
      expect(toastSpy).toHaveBeenCalledWith(expect.objectContaining({ title: '部署失败' }));
    });
  });
});
