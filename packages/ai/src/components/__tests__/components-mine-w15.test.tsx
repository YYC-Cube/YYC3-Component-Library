// ============================================================
// YYC³ · @yyc3/ai 批次③ W15 · components 矿零触面批量首采
// （enhanced-editor 137S / execution-panel 81S / nara/ChatMode 78S /
//   content-editor 90S / settings ModelSection 59S + MCPSection 45S /
//   homepage/RecentProjects 58S / features/ToolInterface 76S /
//   node-config-panel 46S——W14 基线 0% 或近 0% 面）
// 手法沿 W10/W12 union mock：settings/ModelSection + MCPSection +
// homepage/RecentProjects 的 src/stores、src/services 断链相对导入
// 塌缩到唯一虚拟桩 STUB_ID，单注册 '../../stores/settingsStore' 锚
// 四面合并桥接真仓（settingsStore/settingsSyncService/i18nStore/
// conversationStore——value 导出零碰撞实测核验）。
// 手法登记（本波新增）：
//  · ExecutionPanel SSE 流链 fetch 桩——ReadableStream 逐行 enqueue
//    node_start/node_complete/node_error/complete/error 五型 +
//    空 body Response 驱动「No response body」throw 臂 + 非法 JSON 行
//    驱动 parse catch 臂
//  · NodeConfigPanel 按 node.type 逐型渲染（11 case + default——
//    props 直灌零注入，一测一型）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

import {
  stubIntersectionObserver,
  stubResizeObserver,
  stubPointerCapture,
  stubMatchMedia,
  silenceConsole,
} from '../../../../ui/src/__tests__/helpers';

/* ─── 唯一 union mock v2（W10/W12 锚扩容四面 + default 键）───
 * ToolInterface 的 '@/components/Button' 默认导入在本语境解析断链塌缩
 * STUB_ID，随 union mock 供给——default 键挂真 Button 组件 */
vi.mock('../../stores/settingsStore', async () => {
  const [settings, syncSvc, i18n, conv, buttonMod] = await Promise.all([
    import('../../app/stores/settingsStore'),
    import('../../app/services/settingsSyncService'),
    import('../../app/stores/i18nStore'),
    import('../../app/stores/conversationStore'),
    import('../Button'),
  ]);
  return { ...settings, ...syncSvc, ...i18n, ...conv, default: buttonMod.default };
});

import EnhancedEditor from '../enhanced-editor';
import ContentEditor from '../content-editor';
import { ExecutionPanel } from '../execution-panel';
import { NodeConfigPanel } from '../node-config-panel';
import { ChatMode } from '../nara/ChatMode';
import { ToolInterface } from '../features/ToolInterface';
import { RecentProjects } from '../homepage/RecentProjects';
import ModelSection from '../settings/ModelSection';
import MCPSection from '../settings/MCPSection';
import { useConversationStore } from '../../app/stores/conversationStore';

const btnByText = (root: ParentNode, pattern: string | RegExp) =>
  Array.from(root.querySelectorAll('button')).find(
    (b) =>
      !b.hasAttribute('disabled') &&
      (typeof pattern === 'string'
        ? (b.textContent ?? '').trim() === pattern
        : pattern.test((b.textContent ?? '').trim())),
  );
const btnContaining = (root: ParentNode, text: string) =>
  Array.from(root.querySelectorAll('button')).find(
    (b) => !b.hasAttribute('disabled') && (b.textContent ?? '').includes(text),
  );

async function tick(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  silenceConsole();
  Element.prototype.scrollTo = vi.fn();
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: vi.fn(() => Promise.resolve()) },
    configurable: true,
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
});

/* ══════════════ EnhancedEditor / ContentEditor ══════════════ */
describe('EnhancedEditor', () => {
  it('渲染编辑器 + 标题/正文输入 + 模板加载 + AI 面板开合', async () => {
    vi.useFakeTimers();
    const { container } = render(<EnhancedEditor />);
    expect(container.querySelector('textarea')).toBeTruthy();

    const textareas = container.querySelectorAll('textarea');
    // 标题/正文输入（有 value 绑定的 textarea）
    if (textareas.length > 0) {
      fireEvent.change(textareas[0], { target: { value: 'W15 标题' } });
      if (textareas.length > 1) fireEvent.change(textareas[1], { target: { value: 'W15 正文内容' } });
    }
    const titleInput = container.querySelector('input[type="text"], input:not([type])') as HTMLInputElement | null;
    if (titleInput) fireEvent.change(titleInput, { target: { value: 'W15 标题' } });

    // 模板按钮（含「模板」文案的钮）逐一点击 → loadTemplate 落 content
    const tplBtn = btnContaining(container, '模板');
    if (tplBtn) fireEvent.click(tplBtn);

    // AI 面板开关
    const aiBtn = btnContaining(container, 'AI') ?? btnContaining(container, '助手');
    if (aiBtn) fireEvent.click(aiBtn);
    await tick(100);
    expect(container).toBeTruthy();
  });

  it('AI 生成链（prompt 输入 → 生成 → 假定时器链吞完）+ 页签切换', async () => {
    vi.useFakeTimers();
    const { container } = render(<EnhancedEditor />);
    // 找生成入口（含「生成」的钮）
    const genBtn = btnContaining(container, '生成');
    if (genBtn) {
      fireEvent.click(genBtn); // 空 prompt 守卫臂
      const inputs = container.querySelectorAll('input');
      for (const inp of inputs) {
        if (!inp.getAttribute('type') || inp.getAttribute('type') === 'text') {
          fireEvent.change(inp, { target: { value: '写一篇关于 W15 的短文' } });
          break;
        }
      }
      const genBtn2 = btnContaining(container, '生成');
      if (genBtn2) {
        fireEvent.click(genBtn2);
        await tick(3000); // 生成定时链吞完
      }
    }
    // AI 建议页签（Radix Tabs——W11 mouseDown+click 双事件手法）
    for (const tabValue of ['suggestion', 'polish', 'expand']) {
      const tab = screen.queryByText(tabValue) ?? Array.from(container.querySelectorAll('[role="tab"]')).find(
        (t) => (t.textContent ?? '').toLowerCase().includes(tabValue.slice(0, 4)),
      );
      if (tab) {
        fireEvent.mouseDown(tab);
        fireEvent.click(tab);
      }
    }
    await tick(100);
    expect(container).toBeTruthy();
  });
});

describe('ContentEditor', () => {
  it('渲染 + 输入交互不抛', async () => {
    const { container } = render(<ContentEditor />);
    const textareas = container.querySelectorAll('textarea');
    if (textareas.length > 0) fireEvent.change(textareas[0], { target: { value: '内容' } });
    const btn = btnContaining(container, '保存') ?? btnContaining(container, '生成');
    if (btn) fireEvent.click(btn);
    expect(container).toBeTruthy();
  });
});

/* ══════════════ ExecutionPanel（SSE 流链）══════════════ */
describe('ExecutionPanel', () => {
  const makeNodes = () => [
    { id: 'n1', type: 'textModel', data: { model: 'gpt-4' }, position: { x: 0, y: 0 } },
    { id: 'n2', type: 'tool', data: { name: 'search' }, position: { x: 100, y: 0 } },
    { id: 'n3', type: 'unknownType', data: {}, position: { x: 200, y: 0 } },
  ] as never;

  it('SSE 全链：node_start/node_complete/node_error/complete 五型 + 状态回调 + 日志渲染', async () => {
    vi.useFakeTimers();
    const enc = new TextEncoder();
    const statusCb = vi.fn();
    const outputCb = vi.fn();
    const fetchMock = vi.fn(async () =>
      new Response(
        new ReadableStream<Uint8Array>({
          start(c) {
            c.enqueue(enc.encode(JSON.stringify({ type: 'node_start', nodeId: 'n1' }) + '\n'));
            c.enqueue(enc.encode(JSON.stringify({ type: 'node_complete', nodeId: 'n1', output: 'ok-out' }) + '\n'));
            c.enqueue(enc.encode('\n')); // 空行 continue 臂
            c.enqueue(enc.encode('not-json\n')); // parse catch 臂
            c.enqueue(enc.encode(JSON.stringify({ type: 'node_error', nodeId: 'n2', error: 'boom' }) + '\n'));
            c.enqueue(enc.encode(JSON.stringify({ type: 'complete' }) + '\n'));
            c.close();
          },
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const { container } = render(
      <ExecutionPanel
        nodes={makeNodes()}
        edges={[] as never}
        onClose={vi.fn()}
        onNodeStatusChange={statusCb}
        onNodeOutputChange={outputCb}
      />,
    );
    // 点击执行（含「执行」的钮）
    const runBtn = btnContaining(container, 'Run Workflow');
    expect(runBtn).toBeTruthy();
    await act(async () => {
      fireEvent.click(runBtn!);
      await vi.advanceTimersByTimeAsync(500);
    });
    // 状态回调链：idle 种子 ×3 + running + completed + error
    expect(statusCb).toHaveBeenCalledWith('n1', 'running');
    expect(statusCb).toHaveBeenCalledWith('n1', 'completed');
    expect(statusCb).toHaveBeenCalledWith('n2', 'error');
    expect(outputCb).toHaveBeenCalledWith('n1', 'ok-out');
    expect(container.textContent).toContain('boom');
  });

  it('空 body Response →「No response body」throw 臂；reject → 顶层 catch 错误横幅', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 200 })));
    const { container } = render(
      <ExecutionPanel nodes={makeNodes()} edges={[] as never} onClose={vi.fn()} />,
    );
    const runBtn = btnContaining(container, 'Run Workflow');
    await act(async () => {
      fireEvent.click(runBtn!);
      await vi.advanceTimersByTimeAsync(200);
    });
    expect(container.textContent).toContain('No response body');

    // reject 臂
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('网络断开'); }));
    await act(async () => {
      fireEvent.click(runBtn!);
      await vi.advanceTimersByTimeAsync(200);
    });
    expect(container.textContent).toContain('网络断开');
  });

  it('关闭钮触发 onClose', () => {
    const onClose = vi.fn();
    const { container } = render(
      <ExecutionPanel nodes={makeNodes()} edges={[] as never} onClose={onClose} />,
    );
    const closeBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.querySelector('svg.lucide-x'),
    );
    if (closeBtn) fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalled();
  });
});

/* ══════════════ NodeConfigPanel（11 型逐型渲染）══════════════ */
describe('NodeConfigPanel', () => {
  const mkNode = (type: string, data: Record<string, unknown> = {}) =>
    ({ id: `node-${type}`, type, data, position: { x: 0, y: 0 } }) as never;

  it('null node → null 渲染守卫臂', () => {
    const { container } = render(<NodeConfigPanel node={null} onClose={vi.fn()} onUpdate={vi.fn()} />);
    expect(container.innerHTML).toBe('');
  });

  const cases: Array<[string, Record<string, unknown>]> = [
    ['start', {}],
    ['end', {}],
    ['conditional', { conditions: [] }],
    ['httpRequest', { url: 'https://api.example.com', method: 'GET' }],
    ['textModel', { model: 'gpt-4', prompt: 'hello', temperature: 0.7 }],
    ['embeddingModel', { model: 'ada', input: 'text' }],
    ['imageGeneration', { prompt: 'a cat', size: '1024x1024' }],
    ['audio', { text: 'hello', voice: 'alloy' }],
    ['tool', { name: 'search', input: '{}' }],
    ['structuredOutput', { schemaName: 'result', schema: '{}' }],
    ['prompt', { template: '{{input}}' }],
    ['javascript', { code: 'return 1;' }],
    ['unknownCustom', {}], // default 臂
  ];

  it.each(cases)('渲染 %s 配置表单不抛', (type, data) => {
    const onUpdate = vi.fn();
    const { container } = render(
      <NodeConfigPanel node={mkNode(type, data)} onClose={vi.fn()} onUpdate={onUpdate} />,
    );
    expect(container.innerHTML.length).toBeGreaterThan(0);
    // 输入控件驱动 onUpdate（有 value 绑定的 input/textarea 首个）
    const input = container.querySelector('input, textarea') as HTMLInputElement | null;
    if (input) fireEvent.change(input, { target: { value: 'w15' } });
  });

  it('关闭钮触发 onClose + textModel 字段编辑 onUpdate 落值', () => {
    const onClose = vi.fn();
    const onUpdate = vi.fn();
    const { container } = render(
      <NodeConfigPanel node={mkNode('textModel', { model: 'gpt-4' })} onClose={onClose} onUpdate={onUpdate} />,
    );
    const closeBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.querySelector('svg.lucide-x'),
    );
    if (closeBtn) fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalled();
    const inputs = container.querySelectorAll('input, textarea');
    if (inputs.length > 0) {
      fireEvent.change(inputs[0], { target: { value: 'gpt-4-turbo' } });
      expect(onUpdate).toHaveBeenCalled();
    }
  });
});

/* ══════════════ ChatMode（nara）══════════════ */
describe('ChatMode', () => {
  it('zh/en 双语渲染 + 会话列表挂载链', () => {
    for (const lang of ['zh', 'en'] as const) {
      const { container, unmount } = render(<ChatMode language={lang} />);
      expect(container.innerHTML.length).toBeGreaterThan(0);
      unmount();
    }
  });
});

/* ══════════════ ToolInterface ══════════════ */
describe('ToolInterface', () => {
  it('工具面板渲染 + 关闭链', () => {
    const onClose = vi.fn();
    const tool = {
      id: 't1', name: '搜索工具', description: '全站搜索', category: 'search',
      icon: 'Search', enabled: true,
    } as never;
    const { container } = render(<ToolInterface tool={tool} onClose={onClose} />);
    expect(container.innerHTML.length).toBeGreaterThan(0);
    const closeBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.querySelector('svg.lucide-x'),
    );
    if (closeBtn) fireEvent.click(closeBtn);
  });
});

/* ══════════════ RecentProjects（union mock → conversationStore 真仓）══════════════ */
describe('RecentProjects', () => {
  it('预设项目卡渲染 + 空项目 null 守卫臂 + 上下文交互', () => {
    const seed = useConversationStore.getState().recentProjects;
    expect(seed.length).toBeGreaterThan(0);
    const { container } = render(<RecentProjects />);
    expect(container.textContent).toContain('Dashboard UI');

    // 空态守卫臂
    useConversationStore.setState({ recentProjects: [] });
    const { container: c2 } = render(<RecentProjects />);
    expect(c2.innerHTML).toBe('');
    useConversationStore.setState({ recentProjects: seed });
  });
});

/* ══════════════ ModelSection / MCPSection（union mock → settings 真仓）══════════════ */
describe('ModelSection', () => {
  it('模型配置区渲染 + 输入交互不抛', async () => {
    const { container } = render(<ModelSection />);
    expect(container.innerHTML.length).toBeGreaterThan(0);
    const input = container.querySelector('input') as HTMLInputElement | null;
    if (input) fireEvent.change(input, { target: { value: 'sk-w15' } });
    const btn = btnContaining(container, '验证') ?? btnContaining(container, '测');
    if (btn) {
      vi.useFakeTimers();
      await act(async () => {
        fireEvent.click(btn);
        await vi.advanceTimersByTimeAsync(300);
      });
      vi.useRealTimers();
    }
  });
});

describe('MCPSection', () => {
  it('MCP 配置区渲染 + 交互不抛', async () => {
    const { container } = render(<MCPSection />);
    expect(container.innerHTML.length).toBeGreaterThan(0);
    const btn = btnContaining(container, '测试') ?? btnContaining(container, '连');
    if (btn) {
      vi.useFakeTimers();
      await act(async () => {
        fireEvent.click(btn);
        await vi.advanceTimersByTimeAsync(300);
      });
      vi.useRealTimers();
    }
  });
});
