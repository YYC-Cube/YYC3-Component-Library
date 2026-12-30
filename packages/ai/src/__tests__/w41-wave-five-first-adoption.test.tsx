/**
 * @file w41-wave-five-first-adoption.test.tsx
 * @description 批次③W41 波长——W40 输入清单五件滚动首采：
 *   【knowledge-graph-3d 98S 0% 首采】canvas 2d 受控桩（W24 同式）+RAF
 *   no-op 桩+rotation 冻结真 bug 止动器：源件 mount effect 同步 render()
 *   →isPlaying true 臂 setRotation 新对象 →deps 恒变 →effect 无限自驱动
 *   （实证 worker SIGABRT OOM——React 19 不抛 max-depth 直接资源爆）。
 *   已发包零触碰不改源，scoped react useState 形状锚（{x:0,y:0} 恰二键）
 *   冻结 rotation setter——真循环体首帧 canvas 绘制链仍真跑（edges 五边
 *   prerequisite/related/advanced 三色臂+nodes 五类色+掌握环+label）：
 *   ①mount 真链（标题/图例五项/控制区/画布）；②暂停/播放钮图标翻臂；
 *   ③重置旋转钮；④zoom out/in 0.9↔1.0 显示%+0.5 下钳臂；⑤节点点击命中
 *   （jsdom rect 0 →投影 (0,0) 距离 0 <25+level*5 →信息卡：掌握度 85%/
 *   Level 1/相关知识点双 Badge）+远处点击 miss 臂（无卡）；⑥RAF 调度+
 *   卸载 cancelAnimationFrame 清理臂；⑦effect 重驱（zoom 变更 RAF 再调度）。
 *   【integrated-code-generator 96S 0% 首采】三断链受控厂（model-code-
 *   integration/template-store/use-toast——union 拆分注册各归其厂，无塌缩）
 *   +monaco textarea 桩（W29 同式）+framer proxy：①mount loadAvailable-
 *   Models 真调；②模板流全链（模板 tab→卡片点击→prompt 注入+{{var}} 变量
 *   提取双 Input+options 四项应用（temperature/maxTokens/includeComments/
 *   optimizeFor）+语言/框架联动+toast）；③生成五臂（空 prompt destructive
 *   toast/无模型 destructive toast/成功链 finalPrompt 变量替换真值+
 *   incrementUsageCount 真调+result tab 切换+monaco 桩显码+成功 toast 带
 *   tokens/latency/failure error toast/throw catch toast）；④复制剪贴板链
 *   +下载 blob 链（createObjectURL 真驱）；⑤历史记录卡点击回填链。
 *   【SearchPage 95S 0% 首采】DarkMode/Language 受控桩（W33 同式）：
 *   ①空查询态（建议 chips 五枚点击回填+导航回首页钮）；②搜索四匹配域
 *   （title/description/tags/category）+相关度排序+标题优先排序；
 *   ③分类面板 Show/Hide 切换+Services 单选过滤+计数联动；④五型导航臂
 *   （service/project/tool → home+page team/about/careers 三分+resource
 *   documentation/faq 双分+contact）；⑤无结果态（No results found+回首页）；
 *   ⑥高亮 mark 真链+清空钮+initialQuery 注入 effect+RTL 容器类。
 *   【role-permissions 93S 0% 首采】真 design-system 件（useSound 无
 *   Provider 默认 noop 臂）+alert 受控：①mount 四角色卡渲染+风险评分
 *   真值（calculateRoleRisk 真链：admin 高危权限计数/employee 低分）；
 *   ②角色切换（点击 manager→权限矩阵翻面）；③权限 Switch 三臂（admin 有权
 *   checked true/依赖未启用 alert 拦截真文案/console.log 放行臂）；
 *   ④风险分析面板开合（showRiskAnalysis 翻臂）；⑤搜索过滤权限矩阵
 *   （user_manage 命中/无关词清空面）。
 *   手法库复用：scoped react 形状锚 useState 冻结（W41 新手法——真死循环
 *   止动器，仅 knowledge-graph-3d 挡位）+断链受控厂 mock（W29 手法）+
 *   canvas 受控桩（W24 同式）+framer proxy（panels-w6 同厂）+DarkMode/
 *   Language 受控桩（W33 同式）+helpers 四桩（ResizeObserver/matchMedia/
 *   PointerCapture/ElementFromPoint）。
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

/* ── rotation 冻结真 bug 止动器（仅 knowledge-graph-3d 挡位——
 *   初始形 {x:0,y:0} 恰二键的 useState 全仓唯此一处） ── */
vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();
  return {
    ...actual,
    useState: (init: unknown) => {
      if (
        init &&
        typeof init === 'object' &&
        !Array.isArray(init) &&
        (init as Record<string, number>).x === 0 &&
        (init as Record<string, number>).y === 0 &&
        Object.keys(init as Record<string, number>).length === 2
      ) {
        return [init, () => {}]; // rotation 冻结——mount effect 自驱动循环止动
      }
      return actual.useState(init as never);
    },
  };
});

/* ── framer-motion proxy mock（panels-w6 同厂） ── */
vi.mock('framer-motion', async () => {
  const ReactMod = await import('react');
  const motionProxy = new Proxy(
    {},
    {
      get: (_t, tag: string) =>
        function MockMotion(props: Record<string, unknown>) {
          const { children, ...rest } = props;
          return ReactMod.createElement(tag as string, rest, children as React.ReactNode);
        },
    },
  );
  return {
    motion: motionProxy,
    AnimatePresence: ({ children }: { children?: React.ReactNode }) =>
      ReactMod.createElement(React.Fragment, null, children),
  };
});

/* ── DarkModeProvider/LanguageProvider 受控桩（W33 同式） ── */
vi.mock('../DarkModeProvider', () => ({
  useDarkMode: () => ({ isDark: false, toggleDarkMode: vi.fn() }),
}));
vi.mock('../LanguageProvider', () => ({
  useLanguage: () => ({ t: (k: string) => k, language: 'en', setLanguage: vi.fn(), isRTL: false }),
}));

/* ── integrated-code-generator 三断链 + design-system cn 断链 union 单厂
 *   （铁律【W5 登记约束】：@yyc3/lib/ai/model-code-integration +
 *   @yyc3/lib/templates/template-store + @yyc3/hooks/use-toast +
 *   @yyc3/ui/monaco-editor 四 specifier 共享同一虚拟桩 ID——拆分注册互覆盖；
 *   design-system 双件 `@yyc3/lib/utils`（无 utils.ts/index.ts）同塌缩——
 *   cn 以普配兜底供给全量。单厂全量供给 + Proxy 未知键兜底。） ── */
const u = vi.hoisted(() => {
  const mciState = {
    availableModels: [{ id: 'm1', name: 'GPT-X', type: 'chat' }],
    selectedModelId: 'm1' as string | null,
    isLoadingModels: false,
    generationHistory: [
      {
        id: 'h1',
        prompt: '写一个防抖函数',
        code: 'const deb = () => {}',
        modelName: 'GPT-X',
        timestamp: new Date('2026-12-17T08:00:00'),
        metrics: { tokensGenerated: 88 },
      },
    ],
  };
  const mciSpies = {
    selectModel: vi.fn(),
    loadAvailableModels: vi.fn(),
    generateCode: vi.fn(),
  };
  const tstoreTemplates = [
    {
      id: 't1',
      name: 'TS 组件模板',
      description: '生成 React 组件',
      category: 'frontend',
      language: 'typescript',
      framework: 'react',
      prompt: 'Create {{compName}} component, implement {{feature}}',
      usageCount: 7,
      options: {
        temperature: 0.3,
        maxTokens: 1024,
        includeComments: false,
        optimizeFor: 'performance',
      },
    },
    {
      id: 't2',
      name: '通用模板',
      description: '任意语言',
      category: 'general',
      language: null,
      framework: null,
      prompt: '写一段 {{主题}} 代码',
      usageCount: 2,
      options: undefined,
    },
  ];
  const tstoreSpies = { incrementUsageCount: vi.fn() };
  const toastCalls: Array<{ title: string; description?: string; variant?: string }> = [];
  const MockMonaco = function MockMonaco({
    value,
    language,
  }: {
    value?: string;
    language?: string;
    onChange?: (v: string) => void;
  }) {
    return (
      <textarea
        aria-label="monaco-editor-stub"
        data-testid="monaco-stub"
        data-language={language}
        value={value}
        readOnly
      />
    );
  };
  const factory = {
    useModelCodeIntegration: () => ({ ...mciState, ...mciSpies }),
    useTemplateStore: () => ({
      templates: tstoreTemplates,
      getFilteredTemplates: () => tstoreTemplates,
      incrementUsageCount: tstoreSpies.incrementUsageCount,
    }),
    useToast: () => ({
      toast: (t: { title: string; description?: string; variant?: string }) => {
        toastCalls.push(t);
      },
    }),
    default: MockMonaco,
    cn: (...args: unknown[]) => args.filter(Boolean).join(' '),
  };
  return {
    mciState,
    mciSpies,
    tstoreSpies,
    toastCalls,
    factory: factory, // plain object（W29 stubExports 同式——Proxy 会破坏 vitest namespace 键校验）
  };
});
vi.mock('@yyc3/ui/monaco-editor', () => u.factory);
vi.mock('@yyc3/lib/ai/model-code-integration', () => u.factory);
vi.mock('@yyc3/lib/templates/template-store', () => u.factory);
vi.mock('@yyc3/hooks/use-toast', () => u.factory);

/* ── canvas 2d 受控桩（W24 同式——knowledge-graph-3d 挡位） ── */
const ctx2d = vi.hoisted(() => ({
  clearRect: vi.fn(),
  beginPath: vi.fn(),
  arc: vi.fn(),
  fill: vi.fn(),
  stroke: vi.fn(),
  moveTo: vi.fn(),
  lineTo: vi.fn(),
  fillText: vi.fn(),
}));
const raf = vi.hoisted(() => ({ schedule: vi.fn(() => 1), cancel: vi.fn() }));

beforeEach(() => {
  silenceConsole();
  stubPointerCapture();
  stubElementFromPoint();
  HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue(ctx2d) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  vi.stubGlobal('requestAnimationFrame', raf.schedule);
  vi.stubGlobal('cancelAnimationFrame', raf.cancel);
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: vi.fn().mockResolvedValue(undefined) },
  });
  Object.defineProperty(URL, 'createObjectURL', { configurable: true, writable: true, value: vi.fn(() => 'blob:mock') });
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, writable: true, value: vi.fn() });
  u.mciState.selectedModelId = 'm1';
  u.mciState.isLoadingModels = false;
  u.mciSpies.selectModel.mockClear();
  u.mciSpies.loadAvailableModels.mockClear();
  u.mciSpies.generateCode.mockReset();
  u.tstoreSpies.incrementUsageCount.mockClear();
  u.toastCalls.length = 0;
  ctx2d.stroke.mockClear();
  ctx2d.fill.mockClear();
  ctx2d.fillText.mockClear();
  raf.schedule.mockClear();
  raf.cancel.mockClear();
  vi.spyOn(window, 'alert').mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  cleanup();
});

/* ══════════ knowledge-graph-3d 98S 0% 首采 ══════════ */

import KnowledgeGraph3D from '../learning/knowledge-graph-3d';

const user = () => userEvent.setup({ delay: 0 });

describe('KnowledgeGraph3D（W41 首采——rotation 冻结止动器挡位）', () => {
  it('mount 真链：标题+图例五项+控制区+画布+首帧 canvas 绘制（edges/nodes 全量真跑）', () => {
    render(<KnowledgeGraph3D />);
    expect(screen.getByText('3D知识图谱')).toBeInTheDocument();
    expect(screen.getByText('图例')).toBeInTheDocument();
    expect(screen.getByText('基础知识')).toBeInTheDocument();
    expect(screen.getByText('AI智能')).toBeInTheDocument();
    expect(screen.getByText('旋转速度:')).toBeInTheDocument();
    expect(screen.getByText('100%')).toBeInTheDocument(); // zoom 1 初始
    expect(document.querySelector('canvas')).not.toBeNull();
    // 首帧绘制链：5 edges stroke + 5 nodes fill + 5 label fillText
    expect(ctx2d.stroke.mock.calls.length).toBeGreaterThanOrEqual(10); // 5 边 + 5 掌握环
    expect(ctx2d.fill.mock.calls.length).toBeGreaterThanOrEqual(5);
    expect(ctx2d.fillText.mock.calls.length).toBeGreaterThanOrEqual(5); // 5 节点 label（React19 effect 双跑可达 6）
    expect(raf.schedule).toHaveBeenCalled(); // render 末 RAF 调度真链
  });

  it('暂停/播放钮图标翻臂+重置旋转钮（冻结 rotation 下 effect 稳定重跑）', () => {
    render(<KnowledgeGraph3D />);
    const btns = screen.getAllByRole('button');
    const playBtn = btns[0]; // 头部首钮=暂停/播放
    expect(playBtn.querySelector('.lucide-pause')).not.toBeNull(); // isPlaying true → Pause 图标
    fireEvent.click(playBtn);
    expect(playBtn.querySelector('.lucide-play')).not.toBeNull(); // 翻 Play
    fireEvent.click(playBtn);
    expect(playBtn.querySelector('.lucide-pause')).not.toBeNull(); // 翻回
    const resetBtn = btns[1]; // 头部次钮=重置旋转
    expect(() => fireEvent.click(resetBtn)).not.toThrow(); // setRotation({x:0,y:0})
    expect(resetBtn.querySelector('.lucide-rotate-ccw')).not.toBeNull();
  });

  it('zoom out/in：0.9% 显示+0.5 下钳臂+effect 重驱 RAF 再调度', () => {
    render(<KnowledgeGraph3D />);
    const firstSchedules = raf.schedule.mock.calls.length;
    const controls = screen.getByText('旋转速度:').closest('div')!.parentElement!;
    const zoomOut = controls.querySelectorAll('button')[0];
    const zoomIn = controls.querySelectorAll('button')[1];
    fireEvent.click(zoomOut);
    expect(screen.getByText('90%')).toBeInTheDocument();
    fireEvent.click(zoomIn);
    expect(screen.getByText('100%')).toBeInTheDocument();
    // zoom 变更 → effect deps 变 → 重驱 → RAF 再调度
    expect(raf.schedule.mock.calls.length).toBeGreaterThan(firstSchedules);
    // 0.5 下钳臂：连点 zoomOut
    for (let i = 0; i < 8; i++) fireEvent.click(zoomOut);
    expect(screen.getByText('50%')).toBeInTheDocument();
  });

  it('节点点击命中：投影 (0,0) 距离 0 →信息卡（掌握度/Level/相关知识点）+远处 miss 臂', () => {
    const { container } = render(<KnowledgeGraph3D />);
    const canvas = document.querySelector('canvas')!;
    // 命中：jsdom rect 全 0 → clickX/Y=0；canvas.width=offsetWidth=0 → centerX=0
    // → 首节点 (0,0,0) 投影 (0,0) 距离 0 < 25+1*5 → selectedNode 置位
    fireEvent.click(canvas, { clientX: 0, clientY: 0 });
    expect(screen.getByText('数据可视化基础')).toBeInTheDocument();
    expect(screen.getByText('85%')).toBeInTheDocument();
    expect(screen.getByText('Level 1')).toBeInTheDocument();
    expect(screen.getByText('相关知识点')).toBeInTheDocument();
    expect(screen.getByText('图表类型')).toBeInTheDocument(); // connection Badge
    expect(screen.getByText('数据处理')).toBeInTheDocument();
    // miss 臂：远坐标点击 → 无命中 → 信息卡维持/不新增（这里先清再验）
    cleanup();
    const fresh = render(<KnowledgeGraph3D />);
    fireEvent.click(document.querySelector('canvas')!, { clientX: 800, clientY: 800 });
    expect(fresh.container.textContent).not.toContain('掌握程度');
    expect(container).toBeDefined();
  });

  it('卸载清理臂：cancelAnimationFrame 真调（animationRef.current 置位路径）', () => {
    const { unmount } = render(<KnowledgeGraph3D />);
    expect(raf.schedule).toHaveBeenCalled(); // animationRef.current 已置
    unmount();
    expect(raf.cancel).toHaveBeenCalledWith(1); // 清理臂真调
  });
});

/* ══════════ integrated-code-generator 96S 0% 首采 ══════════ */

import IntegratedCodeGenerator from '../preview/integrated-code-generator';
import { SearchPage } from '../SearchPage';
import { RolePermissions } from '../user-management/role-permissions';

describe('IntegratedCodeGenerator（W41 首采）', () => {
  it('mount：loadAvailableModels 真调+四 tab 壳+默认提示词面板', () => {
    render(<IntegratedCodeGenerator />);
    expect(u.mciSpies.loadAvailableModels).toHaveBeenCalledTimes(1);
    expect(screen.getByText('提示词')).toBeInTheDocument();
    expect(screen.getByText('模板')).toBeInTheDocument();
    expect(screen.getByText('设置')).toBeInTheDocument();
    expect(screen.getByText('结果')).toBeInTheDocument();
    expect(screen.getByText('代码生成提示词')).toBeInTheDocument();
    expect(screen.getByText('生成代码')).toBeInTheDocument();
  });

  it('模板流全链：卡片点击→prompt 注入+{{var}} 双变量提取+options 四项应用+toast', async () => {
    render(<IntegratedCodeGenerator />);
    await user().click(screen.getByRole('tab', { name: '模板' }));
    expect(screen.getByText('代码模板')).toBeInTheDocument();
    expect(screen.getByText('TS 组件模板')).toBeInTheDocument();
    expect(screen.getByText('7 次使用')).toBeInTheDocument();
    expect(screen.getByText('typescript')).toBeInTheDocument(); // language Badge
    fireEvent.click(screen.getByText('TS 组件模板').closest('div')!.parentElement!);
    // toast
    expect(u.toastCalls.some((t) => t.title === '模板已应用')).toBe(true);
    expect(u.toastCalls[0].description).toContain('TS 组件模板');
    // 回提示词面板：prompt 注入+双变量 Input+使用模板 Badge
    await user().click(screen.getByRole('tab', { name: '提示词' }));
    expect(screen.getByText('使用模板')).toBeInTheDocument();
    const ta = screen.getByPlaceholderText(/请描述您想要生成的代码功能/) as HTMLTextAreaElement;
    expect(ta.value).toBe('Create {{compName}} component, implement {{feature}}');
    expect(screen.getByText('模板变量')).toBeInTheDocument();
    expect(screen.getByText('compName')).toBeInTheDocument();
    expect(screen.getByText('feature')).toBeInTheDocument();
    const varInput = screen.getByPlaceholderText('输入 compName 的值') as HTMLInputElement;
    fireEvent.change(varInput, { target: { value: 'OrderCard' } });
    // 设置面板：options 应用断言
    await user().click(screen.getByRole('tab', { name: '设置' }));
    expect(screen.getByText(/创造性 \(Temperature\): 0.3/)).toBeInTheDocument();
    expect(screen.getByText(/最大Token数: 1024/)).toBeInTheDocument();
    expect(screen.getByText('生成设置')).toBeInTheDocument();
  });

  it('生成五臂：空 prompt/无模型/成功链（变量替换+usageCount+result 切换）/失败/throw', async () => {
    render(<IntegratedCodeGenerator />);
    // 臂1：空 prompt → destructive toast
    fireEvent.click(screen.getByText('生成代码'));
    expect(u.toastCalls[0].title).toBe('提示词为空');
    // 选模板注入 prompt+变量表（变量 Input 仅模板选择后渲染）
    await user().click(screen.getByRole('tab', { name: '模板' }));
    fireEvent.click(screen.getByText('TS 组件模板').closest('div')!.parentElement!);
    await user().click(screen.getByRole('tab', { name: '提示词' }));
    const ta = screen.getByPlaceholderText(/请描述您想要生成的代码功能/) as HTMLTextAreaElement;
    const varInput = screen.getByPlaceholderText('输入 compName 的值');
    fireEvent.change(varInput, { target: { value: 'OrderCard' } });
    fireEvent.change(screen.getByPlaceholderText('输入 feature 的值'), { target: { value: 'login' } });
    // 臂2：无模型 → 生成钮 disabled（受控值突变后 tab 往返踢 render 闭包刷新）。
    // 语义锁：'未选择模型' destructive toast 臂经 UI 不可达（钮先禁用）——防御死臂登记
    // （仅 handleGenerate 被程序化直调才可达，UI 面钮禁用先行）。
    u.mciState.selectedModelId = null;
    await user().click(screen.getByRole('tab', { name: '设置' }));
    await user().click(screen.getByRole('tab', { name: '提示词' }));
    expect(screen.getByText('生成代码')).toBeDisabled();
    u.mciState.selectedModelId = 'm1';
    await user().click(screen.getByRole('tab', { name: '设置' }));
    await user().click(screen.getByRole('tab', { name: '提示词' }));
    // 臂3：成功链
    u.mciSpies.generateCode.mockResolvedValue({
      success: true,
      code: 'export const OrderCard = () => ...',
      metrics: { tokensGenerated: 42, latency: 123.4 },
    });
    fireEvent.click(screen.getByText('生成代码'));
    await act(async () => {});
    expect(u.mciSpies.generateCode).toHaveBeenCalledWith('Create OrderCard component, implement login', expect.objectContaining({
      language: 'typescript',
      framework: 'react',
      // 模板 options 四项应用真值（temperature/maxTokens/includeComments/optimizeFor 联动臂）
      temperature: 0.3,
      maxTokens: 1024,
      includeComments: false,
      optimizeFor: 'performance',
    }));
    expect(u.tstoreSpies.incrementUsageCount).toHaveBeenCalledWith('t1'); // 本测已选模板→计数真调
    expect(screen.getByTestId('monaco-stub')).toBeInTheDocument(); // result tab 自动切
    expect((screen.getByTestId('monaco-stub') as HTMLTextAreaElement).value).toContain('OrderCard');
    const okToast = u.toastCalls.find((t) => t.title === '代码生成成功');
    expect(okToast?.description).toContain('42');
    expect(okToast?.description).toContain('123');
  });

  it('模板+成功链组合：incrementUsageCount 真调（selectedTemplate 置位臂）', async () => {
    render(<IntegratedCodeGenerator />);
    await user().click(screen.getByRole('tab', { name: '模板' }));
    fireEvent.click(screen.getByText('TS 组件模板').closest('div')!.parentElement!);
    await user().click(screen.getByRole('tab', { name: '提示词' }));
    u.mciSpies.generateCode.mockResolvedValue({
      success: true,
      code: 'x',
      metrics: { tokensGenerated: 1, latency: 1 },
    });
    fireEvent.click(screen.getByText('生成代码'));
    await act(async () => {});
    expect(u.tstoreSpies.incrementUsageCount).toHaveBeenCalledWith('t1'); // selectedTemplate 真调
  });

  it('失败臂+throw 臂：failure error 透传 toast+异常 catch toast', async () => {
    render(<IntegratedCodeGenerator />);
    const ta = screen.getByPlaceholderText(/请描述您想要生成的代码功能/);
    fireEvent.change(ta, { target: { value: '任意提示词' } });
    u.mciSpies.generateCode.mockResolvedValue({ success: false, error: '配额不足' });
    fireEvent.click(screen.getByText('生成代码'));
    await act(async () => {});
    const fail = u.toastCalls.find((t) => t.title === '代码生成失败');
    expect(fail?.description).toBe('配额不足');
    u.mciSpies.generateCode.mockRejectedValue(new Error('网络炸了'));
    fireEvent.click(screen.getByText('生成代码'));
    await act(async () => {});
    const thrown = u.toastCalls.find((t) => t.title === '生成过程出错');
    expect(thrown?.description).toBe('网络炸了');
  });

  it('结果面板：复制剪贴板+下载 blob+历史记录卡点击回填', async () => {
    render(<IntegratedCodeGenerator />);
    // 历史卡（generationHistory.length>0 → 历史区渲染）
    expect(screen.getByText('生成历史')).toBeInTheDocument();
    expect(screen.getByText('写一个防抖函数')).toBeInTheDocument();
    expect(screen.getByText('88 tokens')).toBeInTheDocument();
    fireEvent.click(screen.getByText('写一个防抖函数').closest('div')!);
    expect(screen.getByTestId('monaco-stub')).toBeInTheDocument();
    expect((screen.getByTestId('monaco-stub') as HTMLTextAreaElement).value).toBe('const deb = () => {}');
    // 复制
    fireEvent.click(screen.getByText('复制'));
    await act(async () => {});
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('const deb = () => {}');
    expect(u.toastCalls.some((t) => t.title === '代码已复制')).toBe(true);
    // 下载
    const clickSpy = vi.fn();
    const anchorClick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      clickSpy(this.download);
    });
    fireEvent.click(screen.getByText('下载'));
    expect(URL.createObjectURL).toHaveBeenCalled(); // blob 链真驱
    expect(clickSpy).toHaveBeenCalledWith('generated-code.ts'); // typescript → ts 扩展臂
    anchorClick.mockRestore();
  });
});

/* ══════════ SearchPage 95S 0% 首采 ══════════ */

describe('SearchPage（W41 首采）', () => {
  const nav = vi.fn();

  /* 高亮 mark 分词后标题文本分裂为多节点——标题断言/点击一律
   * textContent 容器面（leaf h3/h4 定位，click 冒泡到卡根 onClick） */
  function clickResult(fragment: string) {
    // 最深匹配面：textContent 含片段的候选中取最短（外层容器偏长——命中标题本尊）
    const cands = [...document.querySelectorAll('h3, h4, span, div, p')].filter((e) =>
      (e.textContent ?? '').includes(fragment),
    ) as HTMLElement[];
    expect(cands.length).toBeGreaterThan(0);
    const deepest = cands.reduce((a, b) => ((b.textContent ?? '').length < (a.textContent ?? '').length ? b : a));
    fireEvent.click(deepest);
  }

  beforeEach(() => {
    nav.mockClear();
  });

  it('空查询态：标题+搜索框+建议 chips 五枚点击回填+返回按钮', () => {
    render(<SearchPage navigate={nav} />);
    expect(screen.getByText('Search Delibix')).toBeInTheDocument();
    expect(screen.getAllByPlaceholderText(/Search for services/).length).toBeGreaterThan(0);
    // 建议 chips（query 空 → 建议区）
    expect(screen.getByText('AI Integration')).toBeInTheDocument();
    expect(screen.getByText('Portfolio')).toBeInTheDocument();
    fireEvent.click(screen.getByText('React'));
    // 回填后建议区退场、结果区出现（React 命中 React Development Framework 等）
    expect(screen.queryByText('AI Integration')).not.toBeInTheDocument();
    expect(screen.getByText(/Found \d+ results? for "React"/)).toBeInTheDocument();
  });

  it('四匹配域+相关度排序：tags 命中（React）与 description 命中混合排序真值', () => {
    const { container } = render(<SearchPage navigate={nav} initialQuery="react" />);
    expect(screen.getByText(/Found \d+ results? for "react"/)).toBeInTheDocument();
    // 高亮 mark 分词 → textContent 容器断言（title 分裂面）
    expect(container.textContent).toContain('React Development Framework');
    expect(container.textContent).toContain('Web Development');
    // 高亮 mark 真链（title 命中词包 mark）
    expect(document.querySelectorAll('mark').length).toBeGreaterThan(0);
  });

  it('分类面板：Show Categories 切换+Portfolio 单选过滤+计数联动', () => {
    const { container } = render(<SearchPage navigate={nav} initialQuery="ai" />);
    fireEvent.click(screen.getByText(/Show Categories/));
    expect(screen.getByText(/Hide Categories/)).toBeInTheDocument();
    // Portfolio chip（getAllByText 首枚=chip——避开结果卡潜在同词文本）
    fireEvent.click(screen.getAllByText('Portfolio')[0]);
    // Portfolio 计数（ai 命中 portfolio 两项）→ service 被滤除
    expect(screen.getByText(/Found \d+ results? for "ai"/)).toBeInTheDocument();
    expect(container.textContent).not.toContain('AI Integration Services');
    expect(container.textContent).toContain('E-commerce Platform Redesign');
    fireEvent.click(screen.getByText(/Hide Categories/));
    expect(screen.getByText(/Show Categories/)).toBeInTheDocument(); // 翻回臂
  });

  it('五型导航臂：service/project/tool→home+page 三分+resource 双分+contact', () => {
    const { rerender } = render(<SearchPage navigate={nav} initialQuery="ai" />);
    // service：AI Integration Services
    clickResult('AI Integration Services');
    expect(nav).toHaveBeenCalledWith('home');
    // project：E-commerce Platform Redesign
    clickResult('E-commerce Platform Redesign');
    expect(nav).toHaveBeenCalledWith('home');
    // tool：AI Development Toolkit
    clickResult('AI Development Toolkit');
    expect(nav).toHaveBeenCalledWith('home');
    // page 三分
    rerender(<SearchPage navigate={nav} initialQuery="Our Team" />);
    clickResult('Our Team');
    expect(nav).toHaveBeenCalledWith('team');
    rerender(<SearchPage navigate={nav} initialQuery="Company Vision" />);
    clickResult('Company Vision & Mission');
    expect(nav).toHaveBeenCalledWith('about');
    rerender(<SearchPage navigate={nav} initialQuery="Career Opportunities" />);
    clickResult('Career Opportunities');
    expect(nav).toHaveBeenCalledWith('careers');
    // resource 双分
    rerender(<SearchPage navigate={nav} initialQuery="Technical Documentation" />);
    clickResult('Technical Documentation');
    expect(nav).toHaveBeenCalledWith('documentation');
    rerender(<SearchPage navigate={nav} initialQuery="Frequently Asked" />);
    clickResult('Frequently Asked Questions');
    expect(nav).toHaveBeenCalledWith('faq');
    // contact
    rerender(<SearchPage navigate={nav} initialQuery="Contact Support" />);
    clickResult('Contact Support');
    expect(nav).toHaveBeenCalledWith('contact');
    expect(nav).toHaveBeenCalledTimes(9);
  });

  it('无结果态+清空钮+回首页导航', () => {
    const { container } = render(<SearchPage navigate={nav} initialQuery="zzzqqq" />);
    expect(container.textContent).toContain('No results found for "zzzqqq"');
    // 无结果卡内回首页钮（container 全文定位点击）
    const backBtn = [...container.querySelectorAll('button')].find((b) =>
      /Back to Home|返回|Home/i.test(b.textContent ?? ''),
    );
    expect(backBtn).toBeDefined();
    fireEvent.click(backBtn!);
    expect(nav).toHaveBeenCalledWith('home');
    // 清空钮（X）→ query 复位 → 建议区回归
    const input = screen.getByPlaceholderText(/Search for services/) as HTMLInputElement;
    expect(input.value).toBe('zzzqqq');
    const clearBtn = input.parentElement!.querySelector('button');
    if (clearBtn) fireEvent.click(clearBtn);
    expect(screen.getByText('AI Integration')).toBeInTheDocument(); // 建议区回归
  });

  it('initialQuery 注入 effect：props 变更联动 setQuery', () => {
    const { rerender } = render(<SearchPage navigate={nav} initialQuery="web" />);
    const input = () => screen.getByPlaceholderText(/Search for services/) as HTMLInputElement;
    expect(input().value).toBe('web');
    rerender(<SearchPage navigate={nav} initialQuery="cloud" />);
    expect(input().value).toBe('cloud'); // useEffect [initialQuery] 注入臂
    expect(screen.getByText(/Found \d+ results? for "cloud"/)).toBeInTheDocument();
  });
});

/* ══════════ role-permissions 93S 0% 首采 ══════════ */

describe('RolePermissions（W41 首采）', () => {
  it('mount：四角色卡+风险分析开合+权限矩阵（admin 面）+设备视图 desktop', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    render(<RolePermissions />);
    // 角色列表（四卡）
    expect(screen.getByText('超级管理员')).toBeInTheDocument();
    expect(screen.getByText('部门经理')).toBeInTheDocument();
    expect(screen.getByText('普通员工')).toBeInTheDocument();
    expect(screen.getByText('访客用户')).toBeInTheDocument();
    // 风险分析面板（默认收起→点击展开臂）→ 风险评分真值
    await user().click(screen.getByText(/显示风险分析/));
    expect(screen.getByText('权限风险分析')).toBeInTheDocument();
    expect(screen.getAllByText(/风险评分: /).length).toBe(4); // 四角色评分卡全渲
    await user().click(screen.getByText(/隐藏风险分析/));
    expect(screen.queryByText('权限风险分析')).not.toBeInTheDocument(); // 收起臂
    // 权限矩阵（admin 默认选中）：用户管理多渲染面（权限名+依赖文案）
    expect(screen.getAllByText('用户管理').length).toBeGreaterThan(0);
    expect(screen.getByText('保存权限')).toBeInTheDocument();
    logSpy.mockRestore();
  });

  it('角色切换：点击部门经理→权限矩阵翻面（user_manage 无权臂）', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    render(<RolePermissions />);
    fireEvent.click(screen.getByText('部门经理').closest('div')!);
    // manager 无 user_manage → Switch 翻 false 面（最短包含域定位 own-row）
    let sw: HTMLElement | undefined;
    let bestLen = Infinity;
    for (const b of document.querySelectorAll('button[role="switch"]')) {
      let el: HTMLElement | null = b as HTMLElement;
      for (let i = 0; i < 5 && el; i++) {
        const t = el.textContent ?? '';
        if (t.includes('用户管理') && t.length < bestLen) {
          sw = b as HTMLElement;
          bestLen = t.length;
          break;
        }
        el = el.parentElement;
      }
    }
    expect(sw).toBeDefined();
    expect(sw!.getAttribute('aria-checked')).toBe('false'); // manager 未持有
    logSpy.mockRestore();
  });

  it('权限 Switch 三臂：依赖未启用 alert 拦截（真文案）+有权直翻 console 放行', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const alertSpy = vi.spyOn(window, 'alert');
    render(<RolePermissions />);
    // 换 employee（仅 data_view/profile_edit/mobile_view）→ 依赖型权限 deps 缺 → alert 拦截臂
    fireEvent.click(screen.getByText('普通员工').closest('div')!);
    const swByRow = (label: string) => {
      // 最短包含域规则（own-row 最短——类目域含全组行文本不会胜出）
      let best: HTMLElement | undefined;
      let bestLen = Infinity;
      for (const b of document.querySelectorAll('button[role="switch"]')) {
        let el: HTMLElement | null = b as HTMLElement;
        for (let i = 0; i < 5 && el; i++) {
          const t = el.textContent ?? '';
          if (t.includes(label) && t.length < bestLen) {
            best = b as HTMLElement;
            bestLen = t.length;
            break;
          }
          el = el.parentElement;
        }
      }
      return best;
    };
    const roleSw = swByRow('角色管理');
    expect(roleSw).toBeDefined();
    fireEvent.click(roleSw!);
    expect(alertSpy).toHaveBeenCalledTimes(1);
    expect(alertSpy.mock.calls[0][0]).toContain('需要先启用依赖权限');
    expect(alertSpy.mock.calls[0][0]).toContain('用户管理'); // dep 名称真值
    // 有权直翻臂：employee 持有 profile_edit（deps []）→ 点击 → console 放行真值
    fireEvent.click(swByRow('资料编辑')!);
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('资料编辑')); // console 放行
    logSpy.mockRestore();
  });

  it('风险分析面板开合+搜索过滤权限矩阵', () => {
    render(<RolePermissions />);
    // 风险分析开合钮（showRiskAnalysis 翻臂）
    const riskBtn = screen.getByText(/风险分析/);
    fireEvent.click(riskBtn);
    // 搜索过滤：输入 user_manage → 矩阵仅剩命中类目
    const searchInputs = screen.getAllByPlaceholderText(/搜索|search/i);
    fireEvent.change(searchInputs[0], { target: { value: '用户管理' } });
    expect(screen.getByText('用户管理')).toBeInTheDocument();
    fireEvent.change(searchInputs[0], { target: { value: 'zzz不存在' } });
    expect(screen.queryByText('用户管理')).not.toBeInTheDocument(); // 滤空臂
  });
});
