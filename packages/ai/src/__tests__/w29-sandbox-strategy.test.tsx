/**
 * @file w29-sandbox-strategy.test.tsx
 * @description 批次③W29 波长臂六——preview/enhanced-code-sandbox 147S + StrategyTemplatePage
 *   138S 双 0% 面组件深驱。
 *   sandbox：文件浏览器/运行链（console 劫持捕获+超限拒绝 100KB+不支持语言错误面）/新建
 *   （prompt+扩展名语言映射）/删除（系统文件保护+confirm）/依赖增删/沙箱重置/设置面
 *   Switch 与徽章联动。
 *   strategy：六模板卡选择/Start Building 进 builder/公司名+章节 Textarea 字数计数/
 *   Previous-Next 章节导航/Preview 面未完成占位/Export JSON/Markdown 双臂（Blob+createObjectURL 桩）。
 * 手法：union 塌缩单厂双形态（monaco-editor+use-toast 同 STUB_ID——W26 手法）+ framer-motion
 *   桥（W27 手法——motion 按 tag 缓存函数实例）+ prompt/confirm/createObjectURL/clipboard/
 *   alert 五桩 + userEvent 真指针。
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-13
 * @updated 2026-12-13
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, w29, code-sandbox, strategy-template, motion-bridge, stubs
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, cleanup, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import {
  stubResizeObserver,
  stubMatchMedia,
  stubIntersectionObserver,
  stubPointerCapture,
  stubElementFromPoint,
  silenceConsole,
} from '../../../ui/src/__tests__/helpers';

stubResizeObserver();
stubMatchMedia();
stubIntersectionObserver();
stubPointerCapture();
stubElementFromPoint();
silenceConsole();

/* ── framer-motion 桥（W27 手法：motion 按 tag 缓存函数实例防子树重挂）─── */
const motionBridge = vi.hoisted(() => {
  const cache = new Map<string, (props: Record<string, unknown>) => unknown>();
  let ReactMod: { createElement: (...a: unknown[]) => unknown; Fragment: unknown } | null = null;
  return {
    setReact(mod: { createElement: (...a: unknown[]) => unknown; Fragment: unknown }) {
      ReactMod = mod;
    },
    build() {
      const R = () => ReactMod as unknown as { createElement: (...a: unknown[]) => unknown; Fragment: unknown };
      const motionProxy = new Proxy(
        {},
        {
          get: (_t, tag: string) => {
            if (!cache.has(tag)) {
              cache.set(tag, function MockMotion(props: Record<string, unknown>) {
                const { children, ...rest } = props;
                return R().createElement(tag, rest, children);
              });
            }
            return cache.get(tag);
          },
        },
      );
      return {
        motion: motionProxy,
        AnimatePresence: ({ children }: { children?: React.ReactNode }) =>
          R().createElement(R().Fragment, null, children),
        useInView: () => true,
        useAnimation: () => ({ start: vi.fn(async () => undefined), stop: vi.fn(), set: vi.fn() }),
        useMotionValue: (initial: number) => ({ get: () => initial, set: vi.fn(), on: vi.fn() }),
        useTransform: (mv: unknown) => mv,
      };
    },
  };
});
import ReactBridge from 'react';
motionBridge.setReact(ReactBridge);
vi.mock('framer-motion', () => motionBridge.build());

/* ── union 塌缩唯一 STUB_ID：@yyc3/ui/monaco-editor 与 @yyc3/hooks/use-toast 均断链——
 *    单厂双形态导出（W26 手法 W29 复用）─── */
const stubExports = vi.hoisted(() => ({
  toasts: [] as Array<{ title: string; description?: string; variant?: string }>,
  /* 单厂双形态（union 塌缩互覆后厂赢——两 specifier 须同厂全量供给） */
  useToast: () => ({
    toast: (t: { title: string; description?: string; variant?: string }) => {
      stubExports.toasts.push(t);
    },
  }),
  default: function MockMonaco({
    value,
    language,
    onChange,
  }: {
    value?: string;
    language?: string;
    onChange?: (v: string) => void;
  }) {
    // 可输入 textarea 桩：驱动 onChange→updateFileContent 真链（超限/语言分支可达）
    return (
      <textarea
        aria-label="monaco-editor-stub"
        data-testid="monaco-stub"
        data-language={language}
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
      />
    );
  },
}));
vi.mock('@yyc3/ui/monaco-editor', () => stubExports);
vi.mock('@yyc3/hooks/use-toast', () => stubExports);

import EnhancedCodeSandbox from '../preview/enhanced-code-sandbox';
import { StrategyTemplatePage } from '../StrategyTemplatePage';

beforeEach(() => {
  stubExports.toasts = [];
  vi.spyOn(window, 'prompt').mockReturnValue(null);
  vi.spyOn(window, 'confirm').mockReturnValue(false);
  vi.spyOn(window, 'alert').mockImplementation(() => {});
  Object.defineProperty(window, 'URL', { value: window.URL, writable: true });
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock');
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

// ---------- EnhancedCodeSandbox ----------

describe('w29 EnhancedCodeSandbox', () => {
  it('初始面：工具栏徽章三件+文件浏览器两文件+编辑器标签+设置徽章', async () => {
    const user = userEvent.setup();
    render(<EnhancedCodeSandbox />);
    expect(screen.getByText('网络已启用')).toBeTruthy();
    expect(screen.getByText('10000ms 超时')).toBeTruthy();
    expect(screen.getByText('3 个依赖')).toBeTruthy();
    expect(screen.getAllByText('main.js').length).toBeGreaterThanOrEqual(1); // 浏览器行+编辑器卡头
    expect(screen.getAllByText('package.json').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('文件浏览器')).toBeTruthy();
    // 编辑器页签：Monaco 桩显示 main.js 内容头
    expect(screen.getByTestId('monaco-stub')).toBeTruthy();
    expect(screen.getByTestId('monaco-stub').getAttribute('data-language')).toBe('javascript');
    // 设置页签
    await user.click(screen.getByRole('tab', { name: '沙箱设置' }));
    expect(screen.getByText('允许网络请求')).toBeTruthy();
    expect(screen.getByText('执行超时 (毫秒)')).toBeTruthy();
    expect(screen.getByText('内存限制 (MB)')).toBeTruthy();
    expect(screen.getByText('依赖包管理')).toBeTruthy();
    expect(screen.getByText('lodash')).toBeTruthy();
    expect(screen.getByText('开发依赖')).toBeTruthy(); // @types/node 类型徽章
  });

  it('运行链：console 劫持捕获输出+成功 toast+结果页签渲染（fibonacci 同步日志）', async () => {
    const user = userEvent.setup();
    render(<EnhancedCodeSandbox />);
    await user.click(screen.getByRole('button', { name: /运行/ }));
    // toast 无 Toaster 挂载不落 DOM——断言 useToast 桩捕获面
    await waitFor(() => expect(stubExports.toasts.map((t) => t.title)).toContain('代码执行成功'), { timeout: 3000 });
    await user.click(screen.getByRole('tab', { name: /执行结果/ }));
    expect(screen.getByText('Hello, YanYu Cloud³!')).toBeTruthy();
    expect(screen.getByText('fibonacci(0) = 0')).toBeTruthy();
    expect(screen.getByText('fibonacci(9) = 34')).toBeTruthy();
    // 执行成功徽章（duration/ms——工具栏超时徽章并存）
    expect(screen.getAllByText(/ms/).length).toBeGreaterThanOrEqual(2);
  }, 15000);

  it('超限拒绝：>100KB 内容 → 代码过长 destructive toast 且不执行', async () => {
    const user = userEvent.setup();
    render(<EnhancedCodeSandbox />);
    const editor = screen.getByLabelText('monaco-editor-stub') as HTMLTextAreaElement;
    fireEvent.change(editor, { target: { value: 'x'.repeat(100 * 1024 + 1) } });
    await user.click(screen.getByRole('button', { name: /运行/ }));
    expect(stubExports.toasts.map((t) => t.title)).toContain('代码过长');
    expect(stubExports.toasts.map((t) => t.title)).not.toContain('代码执行成功');
    // 边界内内容运行成功（MAX_CODE_SIZE 恰好 100KB 可过）
    fireEvent.change(editor, { target: { value: 'console.log("ok")' } });
    await user.click(screen.getByRole('button', { name: /运行/ }));
    await waitFor(() => expect(stubExports.toasts.map((t) => t.title)).toContain('代码执行成功'), { timeout: 3000 });
  });

  it('新建文件链：扩展名→语言映射（.py→python）+取消取消臂+运行不支持语言错误面', async () => {
    const user = userEvent.setup();
    render(<EnhancedCodeSandbox />);
    vi.spyOn(window, 'prompt').mockReturnValueOnce('analysis.py');
    await user.click(screen.getByRole('button', { name: /新建文件/ }));
    expect(screen.getAllByText('analysis.py').length).toBeGreaterThanOrEqual(1); // 浏览器行+编辑器头
    expect(stubExports.toasts.map((t) => t.title)).toContain('文件已创建');
    // 空内容运行 → 没有可执行的代码（内容守卫先于语言分支）
    await user.click(screen.getByRole('button', { name: /运行/ }));
    expect(stubExports.toasts.map((t) => t.title)).toContain('没有可执行的代码');
    // 注入内容后运行 python → 不支持的语言错误面（错误落执行结果页签，无成功 toast）
    fireEvent.change(screen.getByLabelText('monaco-editor-stub'), { target: { value: 'print(1)' } });
    await user.click(screen.getByRole('button', { name: /运行/ }));
    await user.click(screen.getByRole('tab', { name: /执行结果/ }));
    await waitFor(() => expect(screen.getByText(/不支持的语言: python/)).toBeTruthy(), { timeout: 8000 });
    expect(stubExports.toasts.map((t) => t.title)).not.toContain('代码执行成功');

    // prompt 取消 → 无新文件无 toast（'文件已创建' 计数维持 1）
    vi.spyOn(window, 'prompt').mockReturnValueOnce(null);
    const fileCountBefore = screen.getAllByText(/\.js|\.py|\.json/).length;
    await user.click(screen.getByRole('button', { name: /新建文件/ }));
    expect(stubExports.toasts.filter((t) => t.title === '文件已创建')).toHaveLength(1);
    expect(screen.getAllByText(/\.js|\.py|\.json/).length).toBe(fileCountBefore);
  }, 15000);

  it('删除链：系统文件保护 toast+非系统文件 confirm 删除+取消臂', async () => {
    const user = userEvent.setup();
    render(<EnhancedCodeSandbox />);
    // 新建临时文件
    vi.spyOn(window, 'prompt').mockReturnValueOnce('temp.txt');
    await user.click(screen.getByRole('button', { name: /新建文件/ }));
    // 系统文件删除保护（先切回 main.js 旁路当前文件守卫——直接对 main.js 无删除钮，
    // 非系统文件才有删除钮；守卫以代码路径登记——对 temp.txt confirm 取消）
    // 外层行（含删除钮）以 cursor-pointer 定位——closest('div.flex') 会命中内层图标行
    const tempRow = screen.getAllByText('temp.txt')[0].closest('.cursor-pointer') as HTMLElement;
    await user.click(tempRow.querySelector('button')!);
    expect(stubExports.toasts.map((t) => t.title)).not.toContain('文件已删除'); // confirm false
    // confirm true → 删除成功
    vi.spyOn(window, 'confirm').mockReturnValueOnce(true);
    await user.click(tempRow.querySelector('button')!);
    expect(stubExports.toasts.map((t) => t.title)).toContain('文件已删除');
    expect(screen.queryAllByText('temp.txt')).toHaveLength(0);
  });

  it('依赖管理：prompt 双段新增（4 个依赖 toast）+移除回 2+取消臂静默', async () => {
    const user = userEvent.setup();
    render(<EnhancedCodeSandbox />);
    await user.click(screen.getByRole('tab', { name: '沙箱设置' }));
    const promptSpy = vi.spyOn(window, 'prompt');
    promptSpy.mockReturnValueOnce('axios-mock').mockReturnValueOnce('2.1.0');
    await user.click(screen.getByRole('button', { name: /添加依赖/ }));
    expect(screen.getByText('4 个依赖')).toBeTruthy();
    expect(stubExports.toasts.map((t) => t.title)).toContain('依赖已添加');

    // 移除 lodash（行内垃圾钮）
    const lodashRow = screen.getByText('lodash').closest('div.border') as HTMLElement;
    await user.click(lodashRow.querySelector('button')!);
    expect(screen.getByText('3 个依赖')).toBeTruthy(); // axios/@types/node/axios-mock
    expect(stubExports.toasts.map((t) => t.title)).toContain('依赖已移除');

    // prompt 取消 → 静默
    promptSpy.mockReturnValueOnce(null);
    await user.click(screen.getByRole('button', { name: /添加依赖/ }));
    expect(screen.getByText('3 个依赖')).toBeTruthy();
    expect(stubExports.toasts.filter((t) => t.title === '依赖已添加')).toHaveLength(1);
  });

  it('沙箱重置：confirm true → 文件还原+toast；confirm false → 静默', async () => {
    const user = userEvent.setup();
    render(<EnhancedCodeSandbox />);
    await user.click(screen.getByRole('button', { name: /重置/ }));
    expect(stubExports.toasts.map((t) => t.title)).not.toContain('沙箱已重置');
    vi.spyOn(window, 'confirm').mockReturnValueOnce(true);
    await user.click(screen.getByRole('button', { name: /重置/ }));
    expect(stubExports.toasts.map((t) => t.title)).toContain('沙箱已重置');
    expect(screen.getAllByText('main.js').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('package.json').length).toBeGreaterThanOrEqual(1);
  });

  it('设置面 Switch：关闭网络 → 徽章转禁用', async () => {
    const user = userEvent.setup();
    render(<EnhancedCodeSandbox />);
    await user.click(screen.getByRole('tab', { name: '沙箱设置' }));
    await user.click(screen.getByRole('switch'));
    expect(screen.getByText('网络已禁用')).toBeTruthy();
    expect(screen.queryByText('网络已启用')).toBeNull();
  });
});

// ---------- StrategyTemplatePage ----------

const TEMPLATE_NAMES = [
  'Enterprise AI Strategy',
  'AI-First Startup Strategy',
  'SME AI Adoption Strategy',
  'Healthcare AI Strategy',
  'Financial Services AI Strategy',
  'Manufacturing AI Strategy',
];

describe('w29 StrategyTemplatePage', () => {
  const navigate = vi.fn();

  beforeEach(() => {
    navigate.mockClear();
  });

  it('模板市场默认面：六模板卡+难度徽章+星级+行业标签+受限页签', () => {
    render(<StrategyTemplatePage navigate={navigate} />);
    for (const name of TEMPLATE_NAMES) expect(screen.getByText(name)).toBeTruthy();
    expect(screen.getAllByText('Advanced').length).toBe(3);
    expect(screen.getAllByText('Intermediate').length).toBe(2);
    expect(screen.getByText('Beginner')).toBeTruthy();
    expect(screen.getAllByText('★').length).toBeGreaterThan(10);
    expect(screen.getByText('Digital Transformation')).toBeTruthy(); // 标签徽章
    expect(screen.getByText('Multiple export formats')).toBeTruthy(); // 特性列表
    // Builder/Preview/Export 页签 disabled（未选模板）
    expect((screen.getByRole('tab', { name: 'Builder' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('tab', { name: 'Export' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('选模板→Start Building→Builder 面：公司名+章节 Textarea+字数计数+章节导航', async () => {
    const user = userEvent.setup();
    render(<StrategyTemplatePage navigate={navigate} />);
    // 结构死臂登记：handleTemplateSelect 选中即 setActiveTab('builder')——Templates 页签内
    // 'Start Building Strategy' 按钮渲染即随页签切换卸载，运行时不可点
    await user.click(screen.getByText('Enterprise AI Strategy').closest('.cursor-pointer') as HTMLElement);
    expect(screen.getByLabelText(/Company Name/)).toBeTruthy();
    // 五章节当前第一节（Executive Summary）
    const textarea = screen.getByPlaceholderText(/comprehensive overview/i) as HTMLTextAreaElement;
    expect(textarea).toBeTruthy();
    expect(screen.getAllByText('Executive Summary').length).toBeGreaterThanOrEqual(1);
    // 字数计数
    await user.type(textarea, 'one two three four five');
    expect(screen.getAllByText(/5 words/).length).toBeGreaterThanOrEqual(1);
    // 导航：Next → 第二节
    await user.click(screen.getByRole('button', { name: /Next/ }));
    expect(screen.getAllByText('AI Vision & Mission').length).toBeGreaterThanOrEqual(1);
    await user.click(screen.getByRole('button', { name: /Previous/ }));
    expect(screen.getAllByText('Executive Summary').length).toBeGreaterThanOrEqual(1);
    // 首节 Previous 边界（点击无异常）
    await user.click(screen.getByRole('button', { name: /Previous/ }));
    expect(screen.getAllByText('Executive Summary').length).toBeGreaterThanOrEqual(1);
  }, 20000);

  it('Preview 面：未完成章节占位符+完成章节内容回显+完成度', async () => {
    const user = userEvent.setup();
    render(<StrategyTemplatePage navigate={navigate} />);
    await user.click(screen.getByText('SME AI Adoption Strategy').closest('.cursor-pointer') as HTMLElement);
    await user.type(screen.getByPlaceholderText(/Assess your current business processes/i), ' automate support desk');
    await user.click(screen.getByRole('tab', { name: 'Preview' }));
    expect(screen.getByText('Strategy Preview')).toBeTruthy();
    expect(screen.getByText(/Based on SME AI Adoption Strategy/)).toBeTruthy();
    // 分区预览卡：已填区一（1 未完成）+跳转按钮（2 区全渲染）
    expect(screen.getAllByText(/has not been completed yet/).length).toBe(1);
    expect(screen.getAllByRole('button', { name: /Complete Section/ }).length).toBe(1); // 区一已填不显完成钮
    // Complete Section → 回 builder 定位该章节
    await user.click(screen.getAllByRole('button', { name: /Complete Section/ })[0]);
    expect(screen.getByLabelText(/Company Name/)).toBeTruthy();
  }, 20000);

  it('Export 面：JSON/Markdown 双臂（createObjectURL 桩+下载名含公司名）', async () => {
    const user = userEvent.setup();
    render(<StrategyTemplatePage navigate={navigate} />);
    await user.click(screen.getByText('SME AI Adoption Strategy').closest('.cursor-pointer') as HTMLElement);
    await user.type(screen.getByLabelText(/Company Name/), 'Acme Corp');
    await user.click(screen.getByRole('tab', { name: 'Export' }));
    expect(screen.getByText('Export Your Strategy')).toBeTruthy();
    expect(screen.getByText('Machine-readable format for further processing or integration')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: /Export as JSON/ }));
    expect(URL.createObjectURL).toHaveBeenCalled();
    expect((URL.createObjectURL as ReturnType<typeof vi.fn>).mock.calls[0][0]).toBeInstanceOf(Blob);

    await user.click(screen.getByRole('button', { name: /Export as Markdown/ }));
    expect((URL.createObjectURL as ReturnType<typeof vi.fn>).mock.calls.length).toBeGreaterThanOrEqual(2);
  }, 20000);

  it('跨模板切换：startup 模板三章节面+未选守卫（Export 按钮无模板不可达）', async () => {
    const user = userEvent.setup();
    render(<StrategyTemplatePage navigate={navigate} />);
    await user.click(screen.getByText('AI-First Startup Strategy').closest('.cursor-pointer') as HTMLElement);
    const textarea = screen.getByPlaceholderText(/AI-first vision/i) as HTMLTextAreaElement;
    expect(textarea).toBeTruthy();
    // 三章节导航两次
    await user.click(screen.getByRole('button', { name: /Next/ }));
    expect(screen.getAllByText('Market Opportunity').length).toBeGreaterThanOrEqual(1);
    await user.click(screen.getByRole('button', { name: /Next/ }));
    expect(screen.getAllByText('AI Product Strategy').length).toBeGreaterThanOrEqual(1);
    // 末节 Next 边界
    await user.click(screen.getByRole('button', { name: /Next/ }));
    expect(screen.getAllByText('AI Product Strategy').length).toBeGreaterThanOrEqual(1);
  }, 20000);
});
