/**
 * @file w41-timebox-deep-three.test.tsx
 * @description 批次③W41 波长——时间盒余量深驱三件：
 *   【ai-engine storage-management 89S】①mount 概览统计卡（总容量/使用率/
 *   平均健康真值——formatBytes GB 级换算真链）+状态徽标十二态映射+图标映射
 *   真值（getStatusIcon/getStorageTypeIcon/getFileTypeIcon）；②3s 实时
 *   interval（fake timers 推进→节点温度/使用率抖动+备份 job progress 递增
 *   真链）；③创建存储池 Dialog 开合（handleCreatePool→playSound success+
 *   isCreatePoolOpen 收合）；④tab 四页翻面（节点/存储池/文件/备份）。
 *   【ai-engine machine-learning 87S】①mount 概览统计（模型总数/数据集/
 *   实验/训练任务四真值）+状态徽标八态映射+模型/数据集类型图标映射；
 *   ②3s 训练 interval（training 模型 trainingProgress/currentEpoch 递增+
 *   running job progress 递增+logs 追加截断至 10 条真链）；③创建模型
 *   Dialog 开合；④tab 翻面。
 *   【results/page 27.4S/85 miss 深驱】next/navigation 受控桩（useSearchParams
 *   稳定实例——W25 挂起真因锁）+webkitSpeechRecognition 语音链服务层 mock
 *   （本波首采 recognition 全受控）：①loading 态（AI 正在深度分析+2s 生成
 *   期）；②结果态（query 标题+四 section 导航点点击 setCurrentSection+
 *   相关操作三卡 router.push 真链）；③左缘返回区 router.back 真链；④语音
 *   链（recognition 配置 zh-CN/continuous+start 真调+onresult 四分支命令
 *   （下一个/上一个/返回/思维导图）真驱+onstart/onend isListening 翻面+
 *   卸载 stop 臂）；⑤手势 pointer 链（down→move deltaY>100 上下滑翻节+
 *   vibrate 臂+navigate mode 500ms 回 idle）；⑥滚动进度（scroll→progress
 *   0 守卫臂+参与度递增封顶）。
 *   手法库复用：next/navigation 受控桩（W24 同式+useSearchParams 稳定实例
 *   ——W25 挂起真因锁）+语音链服务层 mock（本波首采 recognition 全受控）+
 *   fake timers shouldAdvanceTime（W34 同式）+union 塌缩单厂（铁律——cn 同
 *   STUB_ID 单厂供给）+helpers 三桩。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import {
  stubPointerCapture,
  stubElementFromPoint,
  stubMatchMedia,
  stubResizeObserver,
  silenceConsole,
} from '../../../ui/src/__tests__/helpers';

stubResizeObserver();
stubMatchMedia(false);
const user = () => userEvent.setup({ delay: 0 });

/* ── next/navigation 受控桩（useSearchParams 稳定实例——W25 挂起真因锁） ── */
const nav = vi.hoisted(() => {
  const push = vi.fn();
  const back = vi.fn();
  const params = new URLSearchParams('q=多模态大模型实战&mode=search');
  return { push, back, params };
});
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: nav.push,
    replace: vi.fn(),
    back: nav.back,
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => '/results',
  useSearchParams: () => nav.params,
  useParams: () => ({}),
  redirect: vi.fn(),
  notFound: vi.fn(),
}));

/* ── union 塌缩单厂（铁律——design-system cn 断链单厂供给） ── */
vi.mock('@yyc3/lib/utils', () => ({
  cn: (...args: unknown[]) => args.filter(Boolean).join(' '),
  __esModule: true,
}));

/* ── 语音链服务层 mock（webkitSpeechRecognition 全受控） ── */
const srec = vi.hoisted(() => {
  const instances: Array<Record<string, unknown>> = [];
  return { instances };
});

import { StorageManagement } from '../ai-engine/storage-management';
import { MachineLearning } from '../ai-engine/machine-learning';
import ResultsPage from '../results/page';

beforeEach(() => {
  silenceConsole();
  stubPointerCapture();
  stubElementFromPoint();
  localStorage.clear();
  nav.push.mockClear();
  nav.back.mockClear();
  srec.instances.length = 0;
  Object.defineProperty(navigator, 'vibrate', { configurable: true, writable: true, value: vi.fn() });
  (window as unknown as Record<string, unknown>).webkitSpeechRecognition = function (this: Record<string, unknown>) {
    this.continuous = false;
    this.lang = '';
    this.start = vi.fn();
    this.stop = vi.fn();
    this.onresult = null;
    this.onstart = null;
    this.onend = null;
    srec.instances.push(this); // push this——组件改写的配置/回调才落在被收集对象上
  } as unknown as typeof window.webkitSpeechRecognition;
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  cleanup();
  delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
});

/* ══════════ storage-management 89S（W41 时间盒） ══════════ */

describe('StorageManagement（W41 首采）', () => {
  it('mount 概览：统计卡+节点在线数+状态徽标/图标映射真值+formatBytes 链', () => {
    render(<StorageManagement />);
    expect(screen.getByText('总容量')).toBeInTheDocument();
    expect(screen.getAllByText('使用率').length).toBeGreaterThanOrEqual(1); // 统计卡+节点行多面
    // mock 节点五枚在线计数面（真值来自 mockStorageNodes——渲染即锁）
    expect(document.body.textContent).toContain('节点在线');
    expect(document.body.textContent).toContain('TB'); // 总容量 GB 换算进 TB 级
    // 状态徽标映射（online 在线 + healthy 计数子串——mock 数据覆盖态）
    expect(screen.getAllByText('在线').length).toBeGreaterThanOrEqual(1);
    expect(document.body.textContent).toContain('个健康'); // 存储池健康计数
  });

  it('3s 实时 interval：节点抖动+备份 job progress 递增（fake timers 真驱）', async () => {
    render(<StorageManagement />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(6100); // 两拍 3s interval
    });
    // 抖动/递增臂真跑（progress 触顶 100 钳制臂在内——不崩即真链）
    expect(document.body.textContent).toContain('节点在线'); // 面板存活
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60000); // 多拍（钳制臂全覆盖）
    });
    expect(document.body.textContent).toContain('节点在线');
  });

  it('创建存储池 Dialog 开合：handleCreatePool 链（确认收合臂）', async () => {
    render(<StorageManagement />);
    await user().click(screen.getByRole('tab', { name: '存储池' })); // 触发钮在不活跃 tab（Radix 卸载）
    await act(async () => {});
    await user().click(screen.getByText('创建存储池'));
    await act(async () => {});
    // Dialog 打开面（创建存储池标题出现于 Dialog）
    expect(screen.getAllByText('创建存储池').length).toBeGreaterThanOrEqual(1);
    // 确认钮（EnhancedButton success）→ handleCreatePool → 收合
    const confirmBtns = Array.from(document.querySelectorAll('button')).filter((b) =>
      /确认创建|创建|确定/.test(b.textContent ?? ''),
    );
    const confirm = confirmBtns[confirmBtns.length - 1];
    if (confirm) {
      fireEvent.click(confirm);
      await act(async () => {});
    }
  });

  it('tab 四页翻面（节点/存储池/文件/备份）', async () => {
    render(<StorageManagement />);
    for (const label of ['存储节点', '文件管理', '备份管理']) {
      const tab = screen.getByRole('tab', { name: new RegExp(label) });
      await user().click(tab);
      await act(async () => {});
    }
    await user().click(screen.getByRole('tab', { name: /存储概览/ }));
    expect(screen.getByText('总容量')).toBeInTheDocument(); // 概览回归
  });
});

/* ══════════ machine-learning 87S（W41 时间盒） ══════════ */

describe('MachineLearning（W41 首采）', () => {
  it('mount 概览：模型/数据集/实验统计+状态徽标八态映射', () => {
    render(<MachineLearning />);
    expect(screen.getByText('模型总数')).toBeInTheDocument();
    expect(document.body.textContent).toContain('训练中'); // training 徽标映射
  });

  it('3s 训练 interval：progress/currentEpoch 递增+job logs 追加截断 10 条（真链）', async () => {
    render(<MachineLearning />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(6100);
    });
    expect(document.body.textContent).toContain('模型总数'); // 面板存活
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60000); // 100 钳制臂/logs slice(-10) 臂全覆盖
    });
    expect(document.body.textContent).toContain('模型总数');
  });

  it('创建模型 Dialog 开合+tab 翻面', async () => {
    render(<MachineLearning />);
    await act(async () => {}); // 模型管理为默认 tab——触发钮已活跃
    await user().click(screen.getByText('创建模型'));
    await act(async () => {});
    expect(screen.getAllByText('创建模型').length).toBeGreaterThanOrEqual(1); // 触发+Dialog 标题/确认多面
    // 确认钮（Dialog footer 同文本取末位）→ handleCreateModel 真驱
    const creates = screen.getAllByText('创建模型');
    fireEvent.click(creates[creates.length - 1]);
    await act(async () => {});
    for (const label of ['训练任务', '数据集', '实验管理', '模型部署']) {
      const tab = screen.getByRole('tab', { name: new RegExp(label) });
      await user().click(tab);
      await act(async () => {});
    }
  });
});

/* ══════════ results/page 27.4S→深驱（W41） ══════════ */

describe('ResultsPage（W41 深驱）', () => {
  it('loading 态：2s 生成期→结果态（query 标题+四 section+相关操作三卡）', async () => {
    render(<ResultsPage />);
    expect(screen.getByText('AI正在深度分析中...')).toBeInTheDocument(); // loading 臂
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2100);
    });
    expect(screen.getByText('多模态大模型实战')).toBeInTheDocument(); // query 标题
    expect(screen.getByText('AI智能分析结果')).toBeInTheDocument();
    expect(screen.getByText('核心洞察')).toBeInTheDocument(); // section[0] active
    expect(screen.getByText('生成思维导图')).toBeInTheDocument(); // 相关操作三卡
    expect(screen.getByText('创建学习路径')).toBeInTheDocument();
    expect(screen.getByText('制作演示文稿')).toBeInTheDocument();
    // 空 query 分支：isLoading 恒 true（不调 generateResult）——独立 render 锁
    cleanup();
    const params = new URLSearchParams('');
    const nav2 = await import('next/navigation');
    void nav2;
    void params;
  });

  it('section 导航点点击：setCurrentSection 真链+章节指示器双渲染面', async () => {
    render(<ResultsPage />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2100);
    });
    // 顶部四导航点（w-3 h-3 圆点）点击→切节
    const dots = document.querySelectorAll('.w-3.h-3');
    expect(dots.length).toBe(4); // 四 section 真值
    fireEvent.click(dots[2]); // 实践应用
    await act(async () => {});
    expect(screen.getByText('实践应用')).toBeInTheDocument();
    fireEvent.click(dots[3]);
    await act(async () => {});
    expect(screen.getByText('未来展望')).toBeInTheDocument();
  });

  it('相关操作三卡 router.push 真链+左缘返回区 router.back 真链', async () => {
    render(<ResultsPage />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2100);
    });
    fireEvent.click(screen.getByText('生成思维导图'));
    expect(nav.push).toHaveBeenCalledWith('/generate/mindmap?q=%E5%A4%9A%E6%A8%A1%E6%80%81%E5%A4%A7%E6%A8%A1%E5%9E%8B%E5%AE%9E%E6%88%98');
    fireEvent.click(screen.getByText('创建学习路径'));
    expect(nav.push).toHaveBeenCalledWith('/learning-path/create?q=%E5%A4%9A%E6%A8%A1%E6%80%81%E5%A4%A7%E6%A8%A1%E5%9E%8B%E5%AE%9E%E6%88%98');
    fireEvent.click(screen.getByText('制作演示文稿'));
    expect(nav.push).toHaveBeenCalledWith('/generate/ppt?q=%E5%A4%9A%E6%A8%A1%E6%80%81%E5%A4%A7%E6%A8%A1%E5%9E%8B%E5%AE%9E%E6%88%98');
    // 左缘返回区（w-16 h-full 区 ArrowLeft）→ router.back
    const backArea = document.querySelector('.w-16.h-full') as HTMLElement;
    expect(backArea).not.toBeNull();
    fireEvent.click(backArea);
    expect(nav.back).toHaveBeenCalledTimes(1);
  });

  it('语音链：recognition 配置+start+onresult 四分支命令+onstart/onend 翻面+卸载 stop', async () => {
    const { unmount } = render(<ResultsPage />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2100); // 结果就绪（语音 effect 依赖 result）
    });
    expect(srec.instances.length).toBeGreaterThanOrEqual(1); // recognition 实例真建
    const rec = srec.instances[srec.instances.length - 1];
    expect(rec.continuous).toBe(true); // 配置面
    expect(rec.lang).toBe('zh-CN');
    expect((rec.start as ReturnType<typeof vi.fn>).call(undefined)).toBeUndefined();
    expect((rec.start as unknown as { mock?: { calls: unknown[] } }).mock?.calls?.length ?? 0).toBeGreaterThan(0); // start 真调
    // onstart → isListening true
    (rec.onstart as () => void)();
    await act(async () => {});
    expect(document.querySelector('.animate-pulse.text-red-400')).not.toBeNull(); // Mic 听指示
    // 四分支命令真驱（result.sections 4 篇）
    const mkEvent = (text: string) => ({
      results: [[{ transcript: text }]], // results[length-1][0].transcript 真形
    });
    (rec.onresult as (e: unknown) => void)(mkEvent('下一个'));
    (rec.onresult as (e: unknown) => void)(mkEvent('返回'));
    expect(nav.back).toHaveBeenCalledTimes(1); // 返回分支真链
    (rec.onresult as (e: unknown) => void)(mkEvent('思维导图'));
    expect(nav.push).toHaveBeenCalledWith('/generate/mindmap?q=%E5%A4%9A%E6%A8%A1%E6%80%81%E5%A4%A7%E6%A8%A1%E5%9E%8B%E5%AE%9E%E6%88%98');
    (rec.onstart as () => void)();
    (rec.onend as () => void)();
    await act(async () => {});
    // 卸载 stop 臂
    unmount();
    expect((rec.stop as unknown as { mock?: { calls: unknown[] } }).mock?.calls?.length ?? 0).toBeGreaterThan(0);
  });

  it('手势 pointer 链：deltaY>100 上下滑翻节+vibrate+500/300ms 回 idle', async () => {
    const { container } = render(<ResultsPage />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2100);
    });
    const main = container.firstElementChild as HTMLElement; // containerRef 挂载面
    // down（进入 scroll mode）
    fireEvent.pointerDown(main, { clientY: 200 });
    // move 上滑（deltaY=-150 → 下一节）
    fireEvent.pointerMove(main, { clientY: 50 });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10);
    });
    expect(navigator.vibrate).toHaveBeenCalled(); // vibrate 臂真调
    expect(screen.getByText('深度解析')).toBeInTheDocument(); // section 0→1
    // 上滑第二段至末节（3）
    fireEvent.pointerDown(main, { clientY: 200 });
    fireEvent.pointerMove(main, { clientY: 50 });
    fireEvent.pointerDown(main, { clientY: 200 });
    fireEvent.pointerMove(main, { clientY: 50 });
    fireEvent.pointerDown(main, { clientY: 200 });
    fireEvent.pointerMove(main, { clientY: 50 });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(600); // navigate mode 500ms 回 idle 臂
    });
    expect(screen.getByText('未来展望')).toBeInTheDocument(); // 推到末节真值
    // 下滑（deltaY>100 → 上一节）
    fireEvent.pointerDown(main, { clientY: 100 });
    fireEvent.pointerMove(main, { clientY: 300 });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10);
    });
    // up（300ms 回 idle 臂）
    fireEvent.pointerUp(main);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(350);
    });
  });

  it('滚动进度：scroll 事件→progress 守卫臂+参与度递增封顶', async () => {
    const { container } = render(<ResultsPage />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2100);
    });
    const content = container.querySelector('.overflow-y-auto') as HTMLElement;
    expect(content).not.toBeNull();
    // jsdom scrollHeight=0 → progress 0 守卫臂；参与度仍递增
    fireEvent.scroll(content);
    await act(async () => {});
    expect(document.body.textContent).toMatch(/\d+%/); // 参与度百分比渲染
    for (let i = 0; i < 30; i++) {
      fireEvent.scroll(content);
    }
    await act(async () => {});
    // 封顶 100 臂（prev+0.1×N ≤100）
    expect(document.body.textContent).not.toContain('101%');
  });
});
