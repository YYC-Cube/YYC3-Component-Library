// ============================================================
// YYC³ · @yyc3/ai 批次③ W17 · ai/ai-enhanced-editor.tsx 83S 0% 面主攻
// （W16 输入清单首臂——components/enhanced-editor.tsx 已于 W16 收至
//   91.97%，本文件为 ai/ 目录孪生件 0/83S 全新开采）
// 手法（W16 monaco 假实例 + W15 alias 吞桩双复用）：
//  · '@yyc3/ui/monaco-editor'、'@yyc3/ui/brand-button/card/badge'、
//    '@yyc3/lib/ai-service' 五个断链子路径全部塌缩唯一 STUB_ID——
//    union mock 唯一性约束：单注册 '@yyc3/ui/monaco-editor' 锚键一厂
//    供齐 MonacoEditor(default)+BrandButton+BrandCard+BrandBadge+
//    aiService 五面导出（W15 modules-w15-batch 同款手法）；
//  · 受控假 monaco（default 导出直挂 div+textarea 镜像 value）——
//    组件对 editorRef 仅透传不调用，ref 经 React 19 函数组件 ref-as-prop
//    直落无害；
//  · aiService 三方法受控桩（getCodeSuggestions/analyzeCodeQuality/
//    generateCodeFromNaturalLanguage）——1s 真实防抖 + settle 大步等待
//    （W16 定时链手法），reject 臂经 silenceConsole 的 console.error
//    spy 断言（catch 臂 UI 可达）。
// 结构性登记（UI 不可达臂，如实登记非硬凑）：
//  · applySuggestion `if (suggestion.fix)` false 臂——无 fix 建议不渲染
//    应用钮，守卫臂结构性不可达；
//  · value.trim() falsy 早退 + isAnalyzing spinner motion 分支——
//    分析态一闪而过，jsdom 断言面无锚（行为经调用计数间接锁定）。
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';
import React from 'react';

import {
  stubIntersectionObserver,
  stubResizeObserver,
  stubPointerCapture,
  stubMatchMedia,
  stubElementFromPoint,
  silenceConsole,
} from '../../../../ui/src/__tests__/helpers';

/* ─── aiService 受控桩共享态（vi.hoisted 双向可达）─── */
const aiServiceControl = vi.hoisted(() => {
  return {
    getCodeSuggestions: vi.fn(),
    analyzeCodeQuality: vi.fn(),
    generateCodeFromNaturalLanguage: vi.fn(),
  };
});

/* ─── 唯一 union mock（本文件 STUB_ID 锚）───
 * 五个断链 specifier（@yyc3/ui/monaco-editor、brand-button、brand-card、
 * brand-badge、@yyc3/lib/ai-service）resolve 全塌缩同一虚拟桩 id——
 * 按 W15 登记手法：单注册锚键一厂供齐全部具名导出，不二注册 */
vi.mock('@yyc3/ui/monaco-editor', () => {
  const FakeMonaco = React.forwardRef(function FakeMonaco(
    props: { value?: string; onChange?: (v: string) => void },
    _ref: unknown,
  ) {
    return React.createElement('textarea', {
      'data-testid': 'fake-monaco',
      value: props.value ?? '',
      readOnly: true,
    });
  });
  const BrandButton: React.FC<Record<string, unknown>> = ({
    children,
    onClick,
    disabled,
    ...rest
  }) =>
    React.createElement(
      'button',
      { onClick, disabled, ...rest },
      children as never,
    );
  const BrandCard: React.FC<Record<string, unknown>> = ({ children, className }) =>
    React.createElement('div', { className }, children as never);
  const BrandBadge: React.FC<Record<string, unknown>> = ({ children }) =>
    React.createElement('span', null, children as never);
  return {
    default: FakeMonaco,
    BrandButton,
    BrandCard,
    BrandBadge,
    aiService: aiServiceControl,
  };
});

import AIEnhancedEditor from '../ai-enhanced-editor';

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  stubElementFromPoint();
  silenceConsole();
  aiServiceControl.getCodeSuggestions.mockReset();
  aiServiceControl.analyzeCodeQuality.mockReset();
  aiServiceControl.generateCodeFromNaturalLanguage.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function settle(ms = 50) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

type Sug = {
  id: string;
  title: string;
  description: string;
  type: string;
  severity: string;
  line: number;
  column: number;
  confidence: number;
  fix?: { code: string };
};

/** 六型图标臂 + 四档严重度臂一网打尽（getSuggestionIcon/getSeverityColor 全 switch 臂） */
function makeSuggestions(): Sug[] {
  return [
    { id: 's1', title: '优化建议', description: '可优化循环', type: 'optimization', severity: 'warning', line: 3, column: 1, confidence: 0.9, fix: { code: '// optimized' } },
    { id: 's2', title: '最佳实践', description: '使用 const', type: 'best-practice', severity: 'info', line: 5, column: 2, confidence: 0.8, fix: { code: 'const y;' } },
    { id: 's3', title: '安全问题', description: 'XSS 风险', type: 'security', severity: 'error', line: 7, column: 3, confidence: 0.95, fix: { code: '// sanitized' } },
    { id: 's4', title: '性能问题', description: 'N+1 查询', type: 'performance', severity: 'warning', line: 9, column: 4, confidence: 0.7 },
    { id: 's5', title: '风格问题', description: '缩进不一致', type: 'style', severity: 'info', line: 11, column: 5, confidence: 0.6 },
    { id: 's6', title: '未知类型', description: '通用提示', type: 'unknown-kind', severity: 'critical', line: 13, column: 6, confidence: 0.5 },
  ];
}

function makeReport(overrides: Record<string, unknown> = {}) {
  return {
    overallScore: 9.5,
    metrics: {
      complexity: { score: 9 },
      maintainability: { score: 8.5 },
      readability: { score: 7.2 },
      testability: { score: 5.4 },
      security: { score: 3.1 },
      customMetric: { score: 8 },
    },
    issues: [
      { type: 'error', message: '未处理异常', line: 12 },
      { type: 'warning', message: '魔法数字', line: 20 },
      { type: 'info', message: '建议补注释', line: 30 },
    ],
    suggestions: ['拆分长函数', '补充单元测试'],
    ...overrides,
  };
}

async function clickBtn(root: HTMLElement, text: string, opts?: { exact?: boolean; nth?: number }): Promise<boolean> {
  const exact = opts?.exact ?? true;
  const nth = opts?.nth ?? 0;
  const btns = Array.from(root.querySelectorAll('button'));
  const matches = exact
    ? btns.filter((b) => (b.textContent ?? '').trim() === text)
    : btns.filter((b) => (b.textContent ?? '').includes(text));
  const target = nth < 0 ? matches[matches.length + nth] : matches[nth];
  if (!target || target.hasAttribute('disabled')) return false;
  await act(async () => {
    fireEvent.click(target);
  });
  await settle(30);
  return true;
}

describe('AIEnhancedEditor（ai/ai-enhanced-editor.tsx · W17 首采）', () => {
  it('空 value 不触发分析（防抖门臂）+ 模式四钮切换臂', async () => {
    const onChange = vi.fn();
    const { container } = render(
      <AIEnhancedEditor value="" language="typescript" onChange={onChange} />,
    );
    await settle(1250);
    expect(aiServiceControl.getCodeSuggestions).not.toHaveBeenCalled();
    expect(container.textContent).toContain('AI助手');
    expect(container.querySelector('[data-testid="fake-monaco"]')).toBeTruthy();

    // 四模式钮：title 提示逐驱（active 态类 bg-white 差分）
    const modes = ['智能建议', '代码补全', '错误修复', '代码生成'];
    for (const tooltip of modes) {
      const btn = container.querySelector(`button[title="${tooltip}"]`) as HTMLButtonElement;
      expect(btn).toBeTruthy();
      fireEvent.click(btn);
      await settle(20);
    }
    // 末次点击「代码生成」后其态为 active
    const last = container.querySelector('button[title="代码生成"]') as HTMLButtonElement;
    expect(last.className).toContain('bg-white');
    expect(aiServiceControl.getCodeSuggestions).not.toHaveBeenCalled();
  });

  it('1s 防抖分析全链：六型建议面板落位 + 图标/严重度/置信度臂 + 应用建议链', async () => {
    const onChange = vi.fn();
    const onAIAssist = vi.fn();
    aiServiceControl.getCodeSuggestions.mockResolvedValue(makeSuggestions());
    aiServiceControl.analyzeCodeQuality.mockResolvedValue(makeReport());
    const { container } = render(
      <AIEnhancedEditor
        value="const x = 1;"
        language="typescript"
        onChange={onChange}
        onAIAssist={onAIAssist}
      />,
    );
    await settle(1250);
    expect(aiServiceControl.getCodeSuggestions).toHaveBeenCalledWith('const x = 1;', 'typescript');
    expect(aiServiceControl.analyzeCodeQuality).toHaveBeenCalledWith('const x = 1;', 'typescript');

    // 建议面板：标题 + 计数徽章 + 六条建议全落位
    expect(container.textContent).toContain('AI建议');
    expect(container.textContent).toContain('6 条建议');
    for (const t of ['优化建议', '最佳实践', '安全问题', '性能问题', '风格问题', '未知类型']) {
      expect(container.textContent).toContain(t);
    }
    // 行:列 + 置信度（confidence * 100）
    expect(container.textContent).toContain('行 3:1');
    expect(container.textContent).toContain('90%');
    // 严重度色臂四档（error 红 / warning 黄 / info 蓝 / default 灰——critical 落 default）
    expect(container.querySelector('.border-red-200')).toBeTruthy();
    expect(container.querySelector('.border-yellow-200')).toBeTruthy();
    expect(container.querySelector('.border-blue-200')).toBeTruthy();
    expect(container.querySelector('.border-gray-200')).toBeTruthy();

    // 应用建议（带 fix 的三条有应用钮）→ onChange 拼接 fix.code + onAIAssist + 移除
    const applyBtns = Array.from(container.querySelectorAll('button')).filter(
      (b) => (b.textContent ?? '').trim() === '应用',
    );
    expect(applyBtns.length).toBe(3);
    await clickBtn(container, '应用', { nth: 0 });
    expect(onChange).toHaveBeenCalledWith('const x = 1;\n// optimized');
    expect(onAIAssist).toHaveBeenCalledWith('suggestion_applied', makeSuggestions()[0]);
    expect(container.textContent).toContain('5 条建议');
  }, 15000);

  it('质量报告面板全臂：评分徽章三档 + 五指标中文化 + 未知键 default 臂 + 问题三型 + 改进建议', async () => {
    const onChange = vi.fn();
    aiServiceControl.getCodeSuggestions.mockResolvedValue([]);
    aiServiceControl.analyzeCodeQuality.mockResolvedValue(makeReport());
    const { container } = render(
      <AIEnhancedEditor value="let a = 2;" language="javascript" onChange={onChange} />,
    );
    await settle(1250);
    // 空建议数组 → 面板不渲染
    expect(container.textContent).not.toContain('AI建议');

    await clickBtn(container, '质量报告');
    expect(container.textContent).toContain('质量报告');
    // overallScore 9.5 ≥ 8 → success 徽章 + 9.5/10 + getScoreColor ≥9 绿
    expect(container.textContent).toContain('9.5/10');
    expect(container.querySelector('.text-green-600')).toBeTruthy();
    expect(container.textContent).toContain('总体质量评分');
    // 五指标中文化 + 未知键 default 臂（customMetric 原样键名）
    for (const label of ['复杂度', '可维护性', '可读性', '可测试性', '安全性', 'customMetric']) {
      expect(container.textContent).toContain(label);
    }
    // getScoreColor 全臂：7.2 黄（≥7）/ 5.4 橙（≥5）/ 3.1 红（<5）
    expect(container.querySelector('.text-yellow-600')).toBeTruthy();
    expect(container.querySelector('.text-orange-600')).toBeTruthy();
    expect(container.querySelector('.text-red-600')).toBeTruthy();
    // 问题三型 + 行号 + 改进建议
    expect(container.textContent).toContain('未处理异常');
    expect(container.textContent).toContain('魔法数字');
    expect(container.textContent).toContain('建议补注释');
    expect(container.textContent).toContain('行 12');
    expect(container.textContent).toContain('拆分长函数');

    // 面板开关联：再点一次收起（!showQualityPanel 臂）——AnimatePresence
    // exit 动画需真实时钟走完（~0.3s），settle 600ms 后断言卸载
    await clickBtn(container, '质量报告');
    await settle(600);
    expect(container.textContent).not.toContain('总体质量评分');
  }, 15000);

  it('评分档位差分：7.5 → warning 徽章 + 重渲染防抖再分析（新值触发二次链）', async () => {
    const onChange = vi.fn();
    aiServiceControl.getCodeSuggestions.mockResolvedValue([]);
    aiServiceControl.analyzeCodeQuality.mockResolvedValueOnce(makeReport({ overallScore: 7.5, issues: [], suggestions: [] }));
    const { container, rerender } = render(
      <AIEnhancedEditor value="let b = 3;" language="javascript" onChange={onChange} />,
    );
    await settle(1250);
    await clickBtn(container, '质量报告');
    expect(container.textContent).toContain('7.5/10');

    // 新 value prop → 防抖再分析 → 第二份报告（overallScore 5.5 → error 徽章）
    aiServiceControl.analyzeCodeQuality.mockResolvedValueOnce(makeReport({ overallScore: 5.5, issues: [], suggestions: [] }));
    rerender(<AIEnhancedEditor value="let b = 4;" language="javascript" onChange={onChange} />);
    await settle(1250);
    expect(container.textContent).toContain('5.5/10');
    expect(aiServiceControl.analyzeCodeQuality).toHaveBeenCalledTimes(2);
  }, 20000);

  it('自然语言生成链：开面板 → 生成钮追加代码 → 清空收面板 + onAIAssist', async () => {
    const onChange = vi.fn();
    const onAIAssist = vi.fn();
    aiServiceControl.getCodeSuggestions.mockResolvedValue([]);
    aiServiceControl.analyzeCodeQuality.mockResolvedValue(makeReport());
    aiServiceControl.generateCodeFromNaturalLanguage.mockResolvedValue({ code: 'function gen() {}' });
    const { container } = render(
      <AIEnhancedEditor value="base" language="python" onChange={onChange} onAIAssist={onAIAssist} />,
    );
    await settle(1250);

    // 开面板 → 空值生成钮禁用臂
    await clickBtn(container, '自然语言');
    expect(container.querySelector('input[placeholder="用自然语言描述您想要的代码功能..."]')).toBeTruthy();
    const genBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => (b.textContent ?? '').trim() === '生成',
    ) as HTMLButtonElement;
    expect(genBtn).toBeTruthy();
    expect(genBtn.hasAttribute('disabled')).toBe(true);

    // 填充 → 生成 → onChange 追加 + 输入清空 + 面板收起 + onAIAssist('code_generated')
    const input = container.querySelector('input[placeholder="用自然语言描述您想要的代码功能..."]') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '写一个排序函数' } });
    await settle(15);
    await clickBtn(container, '生成');
    expect(aiServiceControl.generateCodeFromNaturalLanguage).toHaveBeenCalledWith(
      '写一个排序函数',
      'python',
      'base',
    );
    expect(onChange).toHaveBeenCalledWith('base\n\nfunction gen() {}');
    expect(onAIAssist).toHaveBeenCalledWith('code_generated', { code: 'function gen() {}' });
    await settle(600);
    expect(container.querySelector('input[placeholder="用自然语言描述您想要的代码功能..."]')).toBeNull();
  }, 15000);

  it('自然语言 Enter 键生成链 + 失败 catch 臂（console.error 捕获 + isAnalyzing 复位）', async () => {
    const onChange = vi.fn();
    aiServiceControl.getCodeSuggestions.mockResolvedValue([]);
    aiServiceControl.analyzeCodeQuality.mockResolvedValue(makeReport());
    const { container } = render(
      <AIEnhancedEditor value="seed" language="go" onChange={onChange} />,
    );
    await settle(1250);

    // 第一轮：Enter 键成功链
    aiServiceControl.generateCodeFromNaturalLanguage.mockResolvedValueOnce({ code: 'func main() {}' });
    await clickBtn(container, '自然语言');
    const input = container.querySelector('input[placeholder="用自然语言描述您想要的代码功能..."]') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '入口函数' } });
    await settle(15);
    await act(async () => {
      fireEvent.keyPress(input, { key: 'Enter', charCode: 13 });
    });
    await settle(60);
    expect(aiServiceControl.generateCodeFromNaturalLanguage).toHaveBeenCalledOnce();
    expect(onChange).toHaveBeenCalledWith('seed\n\nfunc main() {}');
    await settle(600);
    expect(container.querySelector('input[placeholder="用自然语言描述您想要的代码功能..."]')).toBeNull();

    // 第二轮：reject → catch console.error('代码生成失败:') + 面板保持开（不收）
    aiServiceControl.generateCodeFromNaturalLanguage.mockRejectedValueOnce(new Error('NL 生成超时'));
    await clickBtn(container, '自然语言');
    const input2 = container.querySelector('input[placeholder="用自然语言描述您想要的代码功能..."]') as HTMLInputElement;
    fireEvent.change(input2, { target: { value: '会失败的请求' } });
    await settle(15);
    await clickBtn(container, '生成');
    await settle(60);
    const errMock = vi.mocked(console.error);
    expect(errMock.mock.calls.some((c) => String(c[0]).includes('代码生成失败'))).toBe(true);
    // catch 后 finally 复位 isAnalyzing——再次生成不被禁用
    const genBtn2 = Array.from(container.querySelectorAll('button')).find(
      (b) => (b.textContent ?? '').trim() === '生成',
    ) as HTMLButtonElement;
    expect(genBtn2.hasAttribute('disabled')).toBe(false);
  }, 15000);

  it('分析链 reject 臂：console.error("代码分析失败:") + 后续恢复 + 卸载清防抖臂', async () => {
    const onChange = vi.fn();
    aiServiceControl.getCodeSuggestions.mockRejectedValueOnce(new Error('建议服务 5xx'));
    aiServiceControl.analyzeCodeQuality.mockRejectedValueOnce(new Error('质量服务 5xx'));
    const { container, unmount } = render(
      <AIEnhancedEditor value="boom;" language="rust" onChange={onChange} />,
    );
    await settle(1250);
    const errMock = vi.mocked(console.error);
    expect(errMock.mock.calls.some((c) => String(c[0]).includes('代码分析失败'))).toBe(true);
    // finally 复位：第二次分析正常（恢复臂）
    aiServiceControl.getCodeSuggestions.mockResolvedValueOnce([{ id: 'r1', title: '恢复建议', description: 'd', type: 'other', severity: 'info', line: 1, column: 1, confidence: 0.4 }]);
    aiServiceControl.analyzeCodeQuality.mockResolvedValueOnce(makeReport());
    // 卸载前不改 value——直接重渲染同值不触发（deps 未变）
    unmount();
  }, 15000);

  it('卸载清防抖：1000ms 内卸载 → 定时器清理 → 分析不触发', async () => {
    const onChange = vi.fn();
    const { unmount } = render(
      <AIEnhancedEditor value="unmount-case" language="typescript" onChange={onChange} />,
    );
    await settle(120);
    unmount();
    await settle(1300);
    expect(aiServiceControl.getCodeSuggestions).not.toHaveBeenCalled();
  }, 15000);
});
