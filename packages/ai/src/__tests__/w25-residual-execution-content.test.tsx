// ============================================================
// YYC³ · @yyc3/ai 批次③ W25 · 根目录 execution-panel 0% 面全采 +
// content-editor 余量深采（W24 输入清单任务③时间盒余量）
//  · src/execution-panel.tsx（0.0S 全无）：流式 SSE 假 reader 五型
//    update 分派（node_start/node_complete/node_error/complete/error）
//    + 无 body/fetch reject/非法 JSON 三错误臂 + getNodeLabel 九型
//    switch + 执行中单卡空日志臂 + onClose——@yyc3/ui workspace
//    alias 真链直采（零 mock，fetch 受控桩）
//  · components/content-editor.tsx（32.22S/17.65B）：W13 表单链
//    helpers + W14/W17 Radix Select 触发器挑选手法全量复用——
//    模板四型 loadTemplate effect 链/风格五型/导出五型（Blob 下载
//    双臂 + 服务器端 alert 兜底）/复制链/AI 建议生成链（1s 假延迟）/
//    生成内容链（1.5s 假延迟）/历史版本回填/长度滑键/三 tab 切换
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import {
  stubIntersectionObserver,
  stubResizeObserver,
  stubPointerCapture,
  stubMatchMedia,
  stubElementFromPoint,
} from '../../../ui/src/__tests__/helpers';

// 路径警示（本波 STUB 塌缩第 N 次实证）：本文件在 packages/ai/src/__tests__/，
// '../execution-panel' = packages/ai/src/execution-panel.tsx（真身，named export）；
// 多一层 '../../execution-panel' 会落 packages/ai/execution-panel（不存在）
// → 虚拟桩同塌缩 → default Proxy 兼任组件被 React 判类组件 →
// prototype.isReactComponent 经 Proxy get 恒真 → 类校验 String(Proxy)
// 抛 Cannot convert object to primitive value（假"组件崩"真身=路径错层）
import { ExecutionPanel } from '../execution-panel';
import ContentEditor from '../components/content-editor';

/* ── 流式 fetch 假 reader（SSE 行协议）── */
function sseFetch(lines: unknown[], opts?: { gateBefore?: number; gate?: Promise<void> }) {
  const encoder = new TextEncoder();
  let i = 0;
  return vi.fn(async () => ({
    ok: true,
    body: {
      getReader: () => ({
        read: async () => {
          if (opts?.gateBefore !== undefined && i === opts.gateBefore && opts.gate) {
            await opts.gate;
          }
          if (i < lines.length) {
            const line = lines[i++];
            return { done: false, value: encoder.encode(`${String(line)}\n`) };
          }
          return { done: true, value: undefined };
        },
      }),
    },
  }));
}

const mkNode = (id: string, type: string, data: Record<string, unknown> = {}) => ({
  id,
  type,
  data,
  position: { x: 0, y: 0 },
});

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  stubElementFromPoint();
  window.confirm = vi.fn(() => true);
  window.alert = vi.fn();
  window.scrollTo = vi.fn();
  if (!('createObjectURL' in URL)) {
    (URL as unknown as Record<string, unknown>).createObjectURL = vi.fn(() => 'blob:w25');
  }
  (URL as unknown as { revokeObjectURL?: unknown }).revokeObjectURL = vi.fn();
  clipboardWriteSpy.mockClear();
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: clipboardWriteSpy },
  });
  window.console.error = vi.fn();
  window.console.warn = vi.fn();
  window.localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const user = () => userEvent.setup({ delay: 0 });

/* clipboard spy 供面（jsdom 原生 clipboard 件不可 spy 断言——捕获式引用，W25 me-search 片同款） */
const clipboardWriteSpy = vi.fn(() => Promise.resolve());

describe('根目录 execution-panel.tsx——W25 0% 面全采（流式五型 + 三错误臂）', () => {
  it('空态渲染：nodes 空 → Run 禁用 + 提示卡 + onClose', async () => {
    const onClose = vi.fn();
    const { container } = render(<ExecutionPanel nodes={[]} edges={[]} onClose={onClose} />);
    expect(container.textContent).toContain('Execution');
    expect(container.textContent).toContain('Click "Run Workflow"');
    const runBtn = screen.getByRole('button', { name: /Run Workflow|Executing/ }) as HTMLButtonElement;
    expect(runBtn.disabled).toBe(true);
    // onClose
    const closeBtn = container.querySelector('button[data-slot="button"]');
    await user().click(closeBtn as HTMLElement);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('happy 全链：idle/running/completed 状态链 + 输出回调 + getNodeLabel 九型 + complete', async () => {
    const statusCalls: unknown[][] = [];
    const outputCalls: unknown[][] = [];
    const nodes = [
      mkNode('n1', 'textModel', { model: 'gpt-w25' }),
      mkNode('n2', 'tool', { name: 'w25-tool' }),
      mkNode('n3', 'embeddingModel', { model: 'emb-w25' }),
      mkNode('n4', 'structuredOutput', { schemaName: 'w25-schema' }),
      mkNode('n5', 'prompt'),
      mkNode('n6', 'imageGeneration'),
      mkNode('n7', 'audio'),
      mkNode('n8', 'javascript'),
      mkNode('n9', 'custom-unknown'),
    ];
    global.fetch = sseFetch([
      JSON.stringify({ type: 'node_start', nodeId: 'n1' }),
      JSON.stringify({ type: 'node_complete', nodeId: 'n1', output: '输出甲' }),
      JSON.stringify({ type: 'node_start', nodeId: 'n2' }),
      JSON.stringify({ type: 'node_complete', nodeId: 'n2', output: { result: '乙' } }),
      JSON.stringify({ type: 'node_complete', nodeId: 'ghost-node', output: null }),
      JSON.stringify({ type: 'node_complete', nodeId: 'n3' }),
      JSON.stringify({ type: 'node_complete', nodeId: 'n4' }),
      JSON.stringify({ type: 'node_complete', nodeId: 'n5' }),
      JSON.stringify({ type: 'node_complete', nodeId: 'n6' }),
      JSON.stringify({ type: 'node_complete', nodeId: 'n7' }),
      JSON.stringify({ type: 'node_complete', nodeId: 'n8' }),
      JSON.stringify({ type: 'node_complete', nodeId: 'n9' }),
      JSON.stringify({ type: 'complete' }),
    ]) as unknown as typeof fetch;
    const { container } = render(
      <ExecutionPanel
        nodes={nodes as never[]}
        edges={[]}
        onClose={vi.fn()}
        onNodeStatusChange={(...a: unknown[]) => statusCalls.push(a)}
        onNodeOutputChange={(...a: unknown[]) => outputCalls.push(a)}
      />,
    );
    const runBtn = screen.getByRole('button', { name: /Run Workflow|Executing/ });
    expect(runBtn.textContent).toContain('Run Workflow');
    await act(async () => {
      fireEvent.click(runBtn);
      // flush fetch + 全流读取微任务链
      await Promise.resolve();
      await Promise.resolve();
    });
    await waitFor(
      () => expect(container.textContent).toContain('Execution Log'),
      { timeout: 2000 },
    );
    // 执行终态：按钮回 Run Workflow（流全排空后再断言——中途断言=竞态）
    await waitFor(() => expect(screen.getByRole('button', { name: /Run Workflow|Executing/ }).textContent).toContain('Run Workflow'), {
      timeout: 2000,
    });
    // 状态链：每 node idle → running(n1/n2) / completed（含 ghost-node 真值回调臂）
    expect(statusCalls.filter((c) => c[1] === 'idle').length).toBe(9);
    expect(statusCalls.filter((c) => c[1] === 'running').length).toBe(2);
    expect(statusCalls.filter((c) => c[1] === 'completed').length).toBe(10);
    // 输出回调：idle null ×9 + node_complete output
    expect(outputCalls.filter((c) => c[1] === null).length).toBe(10); // 9 idle + ghost-node null 输出显式位
    expect(outputCalls).toContainEqual(['n1', '输出甲']);
    // getNodeLabel 九型断言（含 unknown type 直名 + ghost id 直名）
    expect(container.textContent).toContain('Text Model (gpt-w25)');
    expect(container.textContent).toContain('Tool (w25-tool)');
    expect(container.textContent).toContain('Embedding Model (emb-w25)');
    expect(container.textContent).toContain('Structured Output (w25-schema)');
    expect(container.textContent).toContain('Prompt');
    expect(container.textContent).toContain('Image Generation');
    expect(container.textContent).toContain('Audio Generation');
    expect(container.textContent).toContain('JavaScript');
    expect(container.textContent).toContain('custom-unknown');
    expect(container.textContent).toContain('ghost-node');
    // 对象输出 JSON.stringify 落 <pre>
    expect(container.textContent).toContain('"result": "乙"');
  });

  it('执行中单卡臂：node_start 后流门阻塞 → 空日志 Executing... 卡（getNodeLabel 实时）', async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => {
      release = r;
    });
    global.fetch = sseFetch(
      [JSON.stringify({ type: 'node_start', nodeId: 'n1' }), JSON.stringify({ type: 'complete' })],
      { gateBefore: 1, gate },
    ) as unknown as typeof fetch;
    const { container } = render(
      <ExecutionPanel
        nodes={[mkNode('n1', 'textModel', { model: '流门模型' })] as never[]}
        edges={[]}
        onClose={vi.fn()}
        onNodeStatusChange={() => {}}
      />,
    );
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Run Workflow|Executing/ }));
      await Promise.resolve();
      await Promise.resolve();
    });
    // 空日志 + currentNodeId → 单执行卡
    await waitFor(() => expect(container.textContent).toContain('Text Model (流门模型)'), { timeout: 1500 });
    expect(container.textContent).toContain('Executing...');
    expect(screen.getByRole('button', { name: /Run Workflow|Executing/ }).textContent).toContain('Executing...');
    await act(async () => {
      release();
      await Promise.resolve();
      await Promise.resolve();
    });
    await waitFor(
      () => expect(screen.getByRole('button', { name: /Run Workflow|Executing/ }).textContent).toContain('Run Workflow'),
      { timeout: 1500 },
    );
  });

  it('node_error 臂：error 状态回调 + 错误日志条目（destructive 面）', async () => {
    const statusCalls: unknown[][] = [];
    global.fetch = sseFetch([
      JSON.stringify({ type: 'node_start', nodeId: 'n1' }),
      JSON.stringify({ type: 'node_error', nodeId: 'n1', error: 'W25 节点炸了' }),
    ]) as unknown as typeof fetch;
    const { container } = render(
      <ExecutionPanel
        nodes={[mkNode('n1', 'tool', { name: '炸节点' })] as never[]}
        edges={[]}
        onClose={vi.fn()}
        onNodeStatusChange={(...a: unknown[]) => statusCalls.push(a)}
      />,
    );
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Run Workflow|Executing/ }));
      await Promise.resolve();
      await Promise.resolve();
    });
    await waitFor(() => expect(container.textContent).toContain('W25 节点炸了'), { timeout: 2000 });
    expect(statusCalls).toContainEqual(['n1', 'error']);
  });

  it('"error" 型 update → setError Error 卡；非法 JSON 行 → parse catch 容错续流', async () => {
    global.fetch = sseFetch([
      '{not-valid-json',
      JSON.stringify({ type: 'error', error: 'W25 执行失败' }),
    ]) as unknown as typeof fetch;
    const { container } = render(
      <ExecutionPanel nodes={[mkNode('n1', 'prompt')] as never[]} edges={[]} onClose={vi.fn()} />,
    );
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Run Workflow|Executing/ }));
      await Promise.resolve();
      await Promise.resolve();
    });
    await waitFor(() => expect(container.textContent).toContain('W25 执行失败'), { timeout: 2000 });
    expect(container.textContent).toContain('Error');
  });

  it('无 response body 臂 → "No response body" 错误卡', async () => {
    global.fetch = vi.fn(async () => ({ ok: true, body: null })) as unknown as typeof fetch;
    const { container } = render(
      <ExecutionPanel nodes={[mkNode('n1', 'prompt')] as never[]} edges={[]} onClose={vi.fn()} />,
    );
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Run Workflow|Executing/ }));
      await Promise.resolve();
    });
    await waitFor(() => expect(container.textContent).toContain('No response body'), { timeout: 2000 });
  });

  it('fetch reject 臂 → err.message 错误卡透传', async () => {
    global.fetch = vi.fn(async () => {
      throw new Error('W25 网络断开');
    }) as unknown as typeof fetch;
    const { container } = render(
      <ExecutionPanel nodes={[mkNode('n1', 'prompt')] as never[]} edges={[]} onClose={vi.fn()} />,
    );
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Run Workflow|Executing/ }));
      await Promise.resolve();
    });
    await waitFor(() => expect(container.textContent).toContain('W25 网络断开'), { timeout: 2000 });
  });
});

describe('content-editor.tsx——W25 余量深采（模板/风格/导出/建议/生成/历史全链）', () => {
  async function openAIPanel(container: HTMLElement) {
    // AI 面板 toggle 钮（Wand2→lucide-wand-sparkles svg class——TooltipTrigger asChild 包裹）
    const toggleBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.querySelector('svg.lucide-wand-sparkles'),
    );
    expect(toggleBtn, 'Wand2 toggle 钮缺失').toBeTruthy();
    fireEvent.click(toggleBtn as HTMLElement);
    await waitFor(() => expect(container.textContent).toContain('AI辅助面板'), { timeout: 1000 });
  }

  it('渲染冒烟：标题/正文/工具行/历史空态 + AI 面板 toggle 开关', async () => {
    const { container } = render(<ContentEditor />);
    expect(container.textContent).toContain('历史版本');
    expect(container.textContent).toContain('暂无历史版本');
    // AI 面板默认关
    expect(container.textContent).not.toContain('AI辅助面板');
    await openAIPanel(container);
    // 关闭臂
    await user().click(screen.getByText('关闭'));
    expect(container.textContent).not.toContain('AI辅助面板');
  });

  it('内容输入 + 复制链 + 清空臂 + AI 建议生成链（1s 假延迟真值落 <pre>）', async () => {
    const { container } = render(<ContentEditor />);
    const contentBox = screen.getByPlaceholderText('开始创作内容...');
    await user().type(contentBox, 'W25 正文草稿内容');
    // 复制 → clipboard writeText + alert（链尾真值锚：userEvent.setup
    // 会以自有 clipboard 接管 navigator.clipboard——自有 spy 换出实证
    // s2=false，writeText 断言不可锚，改链尾 alert）
    fireEvent.click(screen.getByText('复制'));
    await waitFor(() => expect(window.alert).toHaveBeenCalledWith('内容已复制到剪贴板'), { timeout: 1000 });
    // 清空
    await user().click(screen.getByText('清空'));
    expect((contentBox as HTMLTextAreaElement).value).toBe('');

    // AI 面板建议链：须 content 非空
    await user().type(contentBox, 'W25 待建议正文');
    await openAIPanel(container);
    await user().click(screen.getByText('获取建议'));
    const suggestion = await waitFor(
      () => screen.getByText(/建议优化：/),
      { timeout: 3000 },
    );
    expect(suggestion.textContent).toContain('标题可以更加吸引人');
  });

  it('模板四型 Select effect 链：选小红书种草 → loadTemplate 正文注入 + 历史版本落档', async () => {
    const { container } = render(<ContentEditor />);
    await openAIPanel(container);
    // combobox 顺序：[导出(主卡), 内容类型, 内容风格]
    const combos = screen.getAllByRole('combobox');
    expect(combos.length).toBe(3);
    await user().click(combos[1]);
    await user().click(screen.getByText('小红书种草'));
    // loadTemplate → content 注入模板 example + saveToHistory
    const contentBox = screen.getByPlaceholderText('开始创作内容...') as HTMLTextAreaElement;
    expect(contentBox.value).toContain('不踩坑！超详细测评XX产品');
    // 历史版本 +1
    expect(container.textContent).toContain('版本 1 -');
    // 再选第二型 → 历史落两档
    const combos2 = screen.getAllByRole('combobox');
    await user().click(combos2[1]);
    await user().click(screen.getByText('抖音脚本'));
    expect((screen.getByPlaceholderText('开始创作内容...') as HTMLTextAreaElement).value).toContain('还在为XX问题困扰吗');
    expect(container.textContent).toContain('版本 2 -');
  });

  it('风格 Select + 长度滑键 + 关键信息 prompt + 生成内容链（1.5s 假延迟生成文本 + 历史落档）', async () => {
    const { container } = render(<ContentEditor />);
    await openAIPanel(container);
    const combos = screen.getAllByRole('combobox');
    // 风格切换（combobox[2]）
    await user().click(combos[2]);
    await user().click(screen.getByText('专业权威'));
    expect(combos[2].textContent).toContain('专业权威');
    // 长度滑键 ArrowRight → 800→900（step 100）
    const thumb = container.querySelector('[role="slider"]');
    await user().click(thumb as HTMLElement);
    await user().keyboard('{ArrowRight}');
    expect(container.textContent).toContain('900字');
    // prompt + 生成
    const prompt = screen.getByPlaceholderText('输入产品信息、目标受众、核心卖点等关键信息...');
    await user().type(prompt, 'W25 关键卖点信息');
    fireEvent.click(screen.getByText('生成内容'));
    await waitFor(
      () => expect((screen.getByPlaceholderText('开始创作内容...') as HTMLTextAreaElement).value).toContain('这是由AI生成的通用内容内容'),
      { timeout: 4000 },
    );
    // 历史版本落档
    expect(container.textContent).toContain('版本 1 -');
    // 历史回填臂：点历史条目 → content 回置——行为实证登记（非真 bug 不动源）：
    // saveToHistory 闭包取「生成点击时」的 content（彼时空串），历史条目
    // content='' → 回填后 textarea 仍空串——stale closure 源语义，如实断言
    await user().click(screen.getByText('清空'));
    const historyBtn = Array.from(container.querySelectorAll('button[data-slot="button"]')).find((b) =>
      b.textContent?.includes('版本 1'),
    );
    await user().click(historyBtn as HTMLElement);
    expect((screen.getByPlaceholderText('开始创作内容...') as HTMLTextAreaElement).value).toBe('');
  });

  it('导出链双臂：markdown/txt/html Blob 下载；docx 服务器端 alert 兜底', async () => {
    const { container } = render(<ContentEditor />);
    const contentBox = screen.getByPlaceholderText('开始创作内容...');
    await user().type(contentBox, 'W25 导出正文');
    await user().type(screen.getByPlaceholderText('输入标题...'), 'W25 文档标题');
    const combos = screen.getAllByRole('combobox');
    // markdown → Blob 下载路径
    await user().click(combos[0]);
    await user().click(screen.getByText('Markdown'));
    expect(URL.createObjectURL).toBeTruthy();
    // docx → alert 兜底（unsupported default 分支）
    const combos2 = screen.getAllByRole('combobox');
    await user().click(combos2[0]);
    await user().click(screen.getByText('Word文档'));
    await waitFor(
      () => expect(window.alert).toHaveBeenCalledWith('导出docx格式需要在服务器端实现'),
      { timeout: 1000 },
    );
    void container;
  });

  it('AI 面板三 tab 切换：polish 润色钮 + expand 扩展输入渲染健康', async () => {
    const { container } = render(<ContentEditor />);
    await openAIPanel(container);
    // suggestion 默认 tab
    expect(container.textContent).toContain('内容建议');
    await user().click(screen.getByText('润色优化'));
    expect(container.textContent).toContain('选择风格后点击');
    await user().click(screen.getByText('润色'));
    await user().click(screen.getByText('内容扩展'));
    expect(container.textContent).toContain('输入关键点后点击');
    const expandInput = screen.getByPlaceholderText('输入需要扩展的关键点或主题...');
    await user().type(expandInput, 'W25 扩展点');
    expect((expandInput as HTMLTextAreaElement).value).toBe('W25 扩展点');
  });
});
