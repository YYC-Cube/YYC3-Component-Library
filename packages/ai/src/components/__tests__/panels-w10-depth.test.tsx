// ============================================================
// YYC³ · @yyc3/ai 批次③ W10 · 双巨头剩余臂纵深清剿
// （AIChatPanel 88B/226×2 + CodeEditorPanel 84B/144×2，
//   基线 coverage-ai-w8 实测未覆盖分支路径口径）
// 手法沿 W8/W9「双副本共享同一真 store」：dup 孪生副本的 stores/services
// 相对导入（src/stores、src/services 缺件）全部塌缩到唯一虚拟桩 id，
// 经唯一 union mock（单注册 '../../stores/aiServiceStore' 锚）桥接真仓——
// describe.each 同一测试体对 app 活副本 / dup 孪生副本各跑一遍。
// 手法登记：
//  · 流式回复全链用假定时器分拍推进（400ms 发送延迟 + 打字机 5/12/15/40ms
//    变速链一次性 advanceTimersByTimeAsync 大步吞完——链式 setTimeout 串行
//    依赖前一拍完成，单步大推进可一次走完整条链）
//  · Monaco 桩升级版：getModel/createModel 按预置模型路径表（preModels）
//    行为分流，一个桩同时吃「缺模型 continue 臂」与「跨文件诊断跳转臂」
//  · 诊断数据经 vi.hoisted 共享区注入 worker（三 severity × messageText
//    三形态 × code 有无一次打满）
//  · clipboard writeText 桩（jsdom 无实现——AIChatPanel/CodeBlock/气泡
//    三处复制链依赖）
// 死臂登记（实测核验）：
//  · AIChatPanel highlightLine L117 !tokens.length 恒死（syntaxTokens
//    四语言全量在册且 getTokensForLang 恒回落 typescript——tokens 永非空）
//  · AIChatPanel L127 m[1] || m[0] 回落臂恒死（十二组 pattern 全部带
//    必参与捕获组，m[1] 永真值）
//  · AIChatPanel 快捷操作卡 stale closure 真缺陷登记（不修，本波测试
//    only）：onClick 里 setInput(label) 后 setTimeout(handleSend, 50)
//    捕获的是旧渲染的 handleSend——input 闭包值恒空 → 空文本守卫 return，
//    快捷卡仅回填输入框、永不自动发送；用户回车补刀才走通
//  · CodeEditorPanel getMonacoLang L261 default 'typescript' 死
//    （defaultFiles 五文件后缀全命中已知映射，无未知后缀文件）
//  · CodeEditorPanel langIcon L266 html/markdown 臂死（file.language
//    仅 'typescript'/'css' 两值，VirtualFile 语言不受 getMonacoLang 影响）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

import {
  stubIntersectionObserver,
  stubResizeObserver,
  stubPointerCapture,
  stubMatchMedia,
  stubElementFromPoint,
  silenceConsole,
} from '../../../../ui/src/__tests__/helpers';

/* ─── 诊断注入共享区（vi.hoisted——mock 工厂提升后仍可引用）─── */
const diag = vi.hoisted(() => ({
  semantic: [] as unknown[],
  syntactic: [] as unknown[],
  /** 预置 Monaco 模型路径（非活跃文件拥有模型 → 跨文件诊断臂） */
  preModels: [] as string[],
  byPath: {} as Record<string, { semantic?: unknown[]; syntactic?: unknown[] }>,
}));

/* ─── 唯一 union mock（W8/W9 同款锚 + W10 Monaco 桩升级）─── */
vi.mock('../../stores/aiServiceStore', async () => {
  const [ai, ws, layout, conv, preview, collab, registry] = await Promise.all([
    import('../../app/stores/aiServiceStore'),
    import('../../app/stores/workspaceContextStore'),
    import('../../app/stores/layoutStore'),
    import('../../app/stores/conversationStore'),
    import('../../app/stores/previewStore'),
    import('../../app/stores/collaborationStore'),
    import('../../app/services/chatPanelRegistry'),
  ]);
  const EditorMock = function EditorMock(props: Record<string, unknown>) {
    const onMount = props.onMount as
      | ((ed: unknown, monaco: unknown) => void)
      | undefined;
    const onChange = props.onChange as ((v: string) => void) | undefined;
    React.useEffect(() => {
      const models = new Map<string, Record<string, unknown>>();
      const makeModel = () => ({
        getValue: () => String(props.value ?? ''),
        getPositionAt: (offset: number) => ({
          lineNumber: Math.max(1, Math.floor(offset / 10) + 1),
          column: (offset % 10) + 1,
        }),
      });
      const fakeEditor = {
        setModel: vi.fn(),
        focus: vi.fn(),
        onDidChangeCursorPosition: (cb: unknown) => {
          (capturedState.cursorCb as unknown) = cb;
          return { dispose: () => undefined };
        },
        addAction: (a: { id: string; run: () => void }) => {
          (capturedState.actions as Record<string, () => void>)[a.id] = a.run;
          return a.id;
        },
        setPosition: vi.fn(),
        revealLineInCenter: vi.fn(),
        setSelections: vi.fn(),
        setScrollPosition: vi.fn(),
        deltaDecorations: vi.fn(() => ['dec-1']),
      };
      (capturedState.editor as unknown) = fakeEditor;
      const fakeMonaco = {
        editor: {
          defineTheme: vi.fn(),
          setTheme: vi.fn(),
          getModel: (uri: { path: string }) => models.get(uri.path) ?? null,
          createModel: (_content: string, _lang: string, uri: { path: string }) => {
            const m = makeModel();
            models.set(uri.path, m);
            return m;
          },
        },
        Uri: {
          parse: (s: string) => ({ toString: () => s, fsPath: s, path: s }),
        },
        KeyMod: { CtrlCmd: 2048, Shift: 1024, Alt: 512, WinCtrl: 256 },
        KeyCode: { KeyS: 49, KeyE: 40, Enter: 18, Escape: 1 },
        languages: {
          typescript: {
            typescriptDefaults: {
              setDiagnosticsOptions: vi.fn(),
              setCompilerOptions: vi.fn(),
              addExtraLib: vi.fn(),
            },
            ScriptTarget: { ESNext: 99 },
            ModuleKind: { ESNext: 99 },
            ModuleResolutionKind: { NodeJs: 1 },
            JsxEmit: { React: 4 },
            getTypeScriptWorker: async () =>
              async (uri: { path: string }) => {
                /* 桩 Uri.parse 不切 scheme——worker 侧归一剥离 file:// 前缀再查 byPath */
                const key = String(uri?.path ?? uri).replace(/^file:\/\//, '');
                const per = diag.byPath[key];
                return {
                  getSemanticDiagnostics: async () => per?.semantic ?? diag.semantic,
                  getSyntacticDiagnostics: async () => per?.syntactic ?? diag.syntactic,
                };
              },
          },
        },
      };
      for (const p of diag.preModels) {
        fakeMonaco.editor.createModel('', 'typescript', fakeMonaco.Uri.parse(`file://${p}`));
      }
      onMount?.(fakeEditor, fakeMonaco);
    }, []);
    return React.createElement(
      'textarea',
      {
        'data-testid': 'monaco-mock-editor',
        value: String(props.value ?? ''),
        onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => onChange?.(e.target.value),
      },
    );
  };
  return {
    ...ai, ...ws, ...layout, ...conv, ...preview, ...collab,
    chatPanelRegistry: registry.chatPanelRegistry,
    default: EditorMock,
    Editor: EditorMock,
    useMonaco: () => null,
  };
});

/* ─── 桩捕获区（EditorMock 与测试体共享）─── */
const capturedState = {
  actions: {} as Record<string, () => void>,
  editor: null as Record<string, unknown> | null,
  cursorCb: null as ((e: { position: { lineNumber: number; column: number } }) => void) | null,
};

import { AIChatPanel as AIChatLive } from '../../app/components/panels/types/AIChatPanel';
import { AIChatPanel as AIChatDup } from '../panels/types/AIChatPanel';
import { CodeEditorPanel as CodeEditorLive } from '../../app/components/panels/types/CodeEditorPanel';
import { CodeEditorPanel as CodeEditorDup } from '../panels/types/CodeEditorPanel';
import { useAIServiceStore } from '../../app/stores/aiServiceStore';
import { useWorkspaceContextStore } from '../../app/stores/workspaceContextStore';
import { useLayoutStore } from '../../app/stores/layoutStore';
import { useConversationStore } from '../../app/stores/conversationStore';
import { usePreviewStore } from '../../app/stores/previewStore';
import { useCollaborationStore } from '../../app/stores/collaborationStore';
import { chatPanelRegistry } from '../../app/services/chatPanelRegistry';
import type { Tab } from '../../app/stores/layoutStore';

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  stubElementFromPoint();
  silenceConsole();
  Element.prototype.scrollTo = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: vi.fn(() => Promise.resolve()) },
    configurable: true,
  });
  capturedState.actions = {};
  capturedState.editor = null;
  capturedState.cursorCb = null;
  diag.semantic = [];
  diag.syntactic = [];
  diag.preModels = [];
  diag.byPath = {};
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
});

/** 假定时器推进必须 act 包裹——React 19 在 act 外的 setState 渲染提交时机不保证 */
async function tick(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

const matches = (pattern: string | RegExp) => (text: string) =>
  typeof pattern === 'string' ? text.includes(pattern) : pattern.test(text);
const btnByText = (root: ParentNode, pattern: string | RegExp) =>
  Array.from(root.querySelectorAll('button')).find(
    (b) => !b.hasAttribute('disabled') && matches(pattern)((b.textContent ?? '').trim()),
  );
const btnByTitle = (root: ParentNode, title: string) =>
  Array.from(root.querySelectorAll('button')).find(
    (b) => !b.hasAttribute('disabled') && b.getAttribute('title') === title,
  );
const btnByIcon = (root: ParentNode, iconClass: string) =>
  Array.from(root.querySelectorAll('button')).find(
    (b) => b.querySelector(`svg.lucide-${iconClass}`) !== null,
  );

/* ─── ChatMsg 对话种造（_chatContext 恢复链）─── */
function makeRestoredTab(): Tab {
  const now = Date.now();
  const pythonAtt = {
    id: 'att-py', name: 'infer.py', path: '/scripts/infer.py',
    language: 'python', size: 42, preview: 'def infer():',
  };
  return {
    id: 'chat-tab-1',
    panelId: 'panel-1',
    title: 'AI 助手',
    type: 'ai-chat' as never,
    isPinned: false,
    isModified: false,
    isUnsaved: false,
    hasError: false,
    meta: {
      _chatContext: {
        conversations: [
          {
            id: 'conv-r1',
            title: '迁移对话',
            createdAt: now,
            activePath: ['m-u1', 'm-a1'],
            messages: [
              {
                id: 'm-u1', role: 'user', content: '帮我看看这个函数',
                timestamp: now,
                attachments: [pythonAtt],
              },
              {
                id: 'm-a1', role: 'assistant',
                content: '这个函数**没有问题**\n\n- 命名清晰\n- 逻辑简单',
                timestamp: now + 1, model: 'gpt-4-turbo', tokenCount: 18,
              },
            ],
          },
        ],
        activeConvId: 'conv-ghost', // 不存在 id → find miss → conversations[0] 回落臂
        input: '恢复的输入草稿',
        attachments: [pythonAtt], // chip 渲染：langIcons miss → File 回落臂
      },
    },
  };
}
function seedPanelTabContext() {
  const ws = useWorkspaceContextStore.getState();
  useWorkspaceContextStore.setState({
    currentSession: { ...ws.currentSession, activeFilePath: '/definitely-missing.ts' },
  } as never);
  useLayoutStore.setState({
    activePanelId: 'panel-e',
    tabs: {
      'tab-e': {
        id: 'tab-e', panelId: 'panel-e', title: 'layoutStore.ts',
        type: 'code-editor' as never, isPinned: false, isModified: false,
        isUnsaved: false, hasError: false,
        meta: { language: 'typescript', filePath: '/src/app/stores/layoutStore.ts' },
      },
    },
    panels: {
      'panel-e': {
        id: 'panel-e', type: 'code-editor' as never, title: '编辑器',
        tabs: ['tab-e'], activeTabId: 'tab-e',
      },
    } as never,
  } as never);
}

/* ══════════════ AIChatPanel ×2 副本 ══════════════ */
describe.each([
  ['app 活副本', AIChatLive],
  ['dup 孪生副本', AIChatDup],
])('AIChatPanel depth（%s）', (_name, Comp) => {
  beforeEach(() => {
    useConversationStore.setState({ messages: [] });
    useAIServiceStore.setState({ activeProviderId: 'openai', activeModelId: 'gpt-4-turbo' });
  });

  it('快捷操作 stale 守卫（真缺陷登记）+ 手动发送流式全链：标题截断/代码块高亮/折叠/复制', async () => {
    vi.useFakeTimers();
    const { container } = render(<Comp />);
    expect(container.textContent).toContain('AI 助手');
    expect(container.textContent).toContain('条消息');

    /* 快捷操作卡：点击回填输入 → 但 stale closure 守卫 return（不发送） */
    const quickBtn = btnByText(container, '解释选中的代码')!;
    expect(quickBtn).toBeTruthy();
    fireEvent.click(quickBtn);
    fireEvent.mouseLeave(quickBtn); // hover 回落臂
    const textarea = container.querySelector('textarea') as HTMLTextAreaElement;
    expect(textarea.value).toBe('解释选中的代码');
    await tick(80);
    expect(container.textContent).not.toContain('生成中'); // 未发送（守卫真臂）
    expect(useConversationStore.getState().messages.length).toBe(0);

    /* 手动回车发送（真实通路）→ 400ms 延迟 → 打字机流 */
    fireEvent.keyDown(textarea, { key: 'Enter' });
    expect(useConversationStore.getState().messages.length).toBeGreaterThan(0); // convStore 持久化
    await tick(500); // 400ms 发送延迟 + 流式起步
    expect(container.textContent).toContain('生成中');
    /* 停止按钮已切换（isStreaming 态） */
    expect(btnByTitle(container, '停止生成')).toBeTruthy();
    await tick(40000); // 一次大步吞完整条变速链
    expect(container.textContent).not.toContain('生成中');

    /* 回复渲染：## 标题臂 + > 引用臂 + 代码块语法高亮
     * （死代码登记：SyntaxToken.className 字段全组死——highlightLine 构造
     *   span 仅注入 style.color，className 从未接线，.kw-* 类永不存在） */
    expect(container.textContent).toContain('代码解释');
    expect(container.textContent).toContain('建议：考虑使用');
    expect(container.textContent).toContain('interface Props');
    expect(
      container.querySelector('span[style*="rgb(197, 134, 192)"]'),
    ).toBeTruthy(); // kw-import 色（jsdom 将 hex 归一为 rgb()——手法登记）

    /* 代码块折叠（行数 > 10）→ 展开回落 */
    const collapseBtn = btnByText(container, '折叠')!;
    expect(collapseBtn).toBeTruthy();
    fireEvent.click(collapseBtn);
    expect(container.textContent).toContain('行代码已折叠');
    fireEvent.click(btnByText(container, '展开')!);
    expect(container.textContent).toContain('interface Props');

    /* 代码块复制 → 已复制态 → 2s 回落 */
    const copyBtn = btnByText(container, '复制')!;
    fireEvent.click(copyBtn);
    expect(container.textContent).toContain('已复制');
    expect(navigator.clipboard.writeText).toHaveBeenCalled();
    await tick(2100);
    expect(container.textContent).toContain('复制');
    expect(container.textContent).not.toContain('已复制');
  });

  it('停止生成中断提交 + 默认回复链 + 新对话/清空/select 切换 + 标题省略号臂', async () => {
    vi.useFakeTimers();
    const { container } = render(<Comp />);
    const textarea = container.querySelector('textarea') as HTMLTextAreaElement;

    /* 超长标题：>20 字 → 截断 + 省略号臂 */
    fireEvent.change(textarea, {
      target: { value: '这是一条超过二十个字符的长消息用来触发标题截断省略号' },
    });
    fireEvent.keyDown(textarea, { key: 'Enter' });
    await tick(1200); // 400ms 发送延迟 + ~60 字积累（含「建议方案」段）
    /* 停止生成 → 流循环 break 臂 → 已积累部分仍提交 */
    expect(container.textContent).toContain('生成中');
    const stopBtn = btnByTitle(container, '停止生成')!;
    expect(stopBtn).toBeTruthy();
    fireEvent.click(stopBtn);
    await tick(40000);
    expect(container.textContent).not.toContain('生成中');
    expect(container.textContent).toContain('建议方案'); // defaultReply 部分已提交
    expect(useConversationStore.getState().messages.length).toBeGreaterThanOrEqual(2);

    /* 新对话 → select 出现（conversations.length > 1）→ 选项含截断标题 */
    fireEvent.click(btnByTitle(container, '新对话')!);
    const select = container.querySelector('select') as HTMLSelectElement;
    expect(select).toBeTruthy();
    const optTexts = Array.from(select.querySelectorAll('option')).map((o) => o.textContent ?? '');
    expect(optTexts.some((t) => t.endsWith('...'))).toBe(true);

    /* select 切换回 conv-1 → onChange 臂 → 二轮发送：
     * 提交映射含非匹配 conv 臂（conv-2）+ title 保持臂（length > 1）+ 持久化去重 false 臂 */
    fireEvent.change(select, { target: { value: select.options[0].value } });
    const ta3 = container.querySelector('textarea') as HTMLTextAreaElement;
    fireEvent.change(ta3, { target: { value: '追问一句' } });
    fireEvent.keyDown(ta3, { key: 'Enter' });
    await tick(40000);
    expect(container.textContent).not.toContain('生成中');
    expect(useConversationStore.getState().messages.length).toBeGreaterThanOrEqual(4);

    /* 清空对话 → 消息重置为清空提示 */
    fireEvent.click(btnByTitle(container, '清空对话')!);
    expect(container.textContent).toContain('对话已清空');

    /* 空输入 Enter 守卫臂 + Shift+Enter 不发送臂 */
    const ta2 = container.querySelector('textarea') as HTMLTextAreaElement;
    fireEvent.keyDown(ta2, { key: 'Enter', shiftKey: true });
    await tick(60);
    expect(container.textContent).not.toContain('生成中');
    fireEvent.keyDown(ta2, { key: 'Enter' });
    await tick(60);
    expect(container.textContent).not.toContain('生成中'); // 空文本守卫
  });

  it('消息 hover 全链：assistant 动作（复制/重新生成/从此分支）+ user 编辑/取消/保存 + tokenCount + 模型信息', async () => {
    vi.useFakeTimers();
    const { container } = render(<Comp />);
    const textarea = container.querySelector('textarea') as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: '解释选中的代码' } });
    fireEvent.keyDown(textarea, { key: 'Enter' });
    await tick(40500);
    expect(container.textContent).toContain('代码解释');

    /* assistant 气泡 hover → 动作条（非 user 分支：重新生成/从此分支） */
    const bubble = Array.from(container.querySelectorAll('div')).find((d) =>
      (d.className ?? '').toString().includes('group/msg'),
    )!;
    expect(bubble).toBeTruthy();
    fireEvent.mouseEnter(bubble);
    expect(container.textContent).toContain('重新生成');
    expect(container.textContent).toContain('从此分支');
    /* 动作钮 hover（无色臂）+ 复制点击（copied 态臂）+ 已复制态 hover（有色 skip 臂） */
    const msgCopy = btnByTitle(container, '复制')!;
    expect(msgCopy).toBeTruthy();
    fireEvent.mouseEnter(msgCopy);
    fireEvent.click(msgCopy);
    const copiedBtn = btnByTitle(container, '已复制')!;
    expect(copiedBtn).toBeTruthy();
    fireEvent.mouseEnter(copiedBtn);
    fireEvent.mouseLeave(copiedBtn);
    fireEvent.mouseLeave(bubble);
    /* 动作条隐藏 → 模型信息臂（sys-1 无 tokenCount + 回复有 tokenCount） */
    expect(container.textContent).not.toContain('从此分支');
    expect(container.textContent).toContain('tokens');

    /* user 气泡 hover → 编辑分支 */
    const userBubble = Array.from(container.querySelectorAll('div')).find(
      (d) =>
        (d.className ?? '').toString().includes('group/msg') &&
        (d.className ?? '').toString().includes('flex-row-reverse'),
    )!;
    expect(userBubble).toBeTruthy();
    fireEvent.mouseEnter(userBubble);
    const editBtn = btnByTitle(container, '编辑')!;
    expect(editBtn).toBeTruthy();
    fireEvent.click(editBtn);
    /* 编辑态 mouseLeave → isEditing 守卫 true 臂（进入编辑即卸动作条——
     * showActions && !isEditing，mouseLeave 的 !isEditing 短路臂在此真臂收口） */
    fireEvent.mouseLeave(userBubble);
    /* 编辑 textarea（onChange 臂）→ 取消（关闭编辑态臂）→ 重进 → 保存（落地关闭臂） */
    const editTa = Array.from(container.querySelectorAll('textarea')).find((t) =>
      (t.value ?? '').includes('解释选中的代码'),
    )!;
    expect(editTa).toBeTruthy();
    fireEvent.change(editTa, { target: { value: '改后的问题' } });
    fireEvent.click(btnByText(container, '取消')!);
    expect(container.textContent).not.toContain('取消'); // 编辑态关闭
    expect(container.textContent).toContain('解释选中的代码'); // 内容复位
    fireEvent.mouseEnter(userBubble);
    fireEvent.click(btnByTitle(container, '编辑')!);
    const editTa2 = Array.from(container.querySelectorAll('textarea')).find((t) =>
      (t.value ?? '').includes('解释选中的代码'),
    )!;
    expect(editTa2).toBeTruthy();
    fireEvent.change(editTa2, { target: { value: '改后的问题' } });
    fireEvent.click(btnByText(container, '保存并重新生成')!);
    expect(container.textContent).not.toContain('保存并重新生成'); // 编辑落地关闭
    expect(container.textContent).toContain('解释选中的代码'); // 消息本体不变（保存仅重触发）
  });

  it('文件选择器：名称/路径双搜索臂 + 无匹配空态 + 附件 chip 渲染/移除 + 消息附件气泡', async () => {
    vi.useFakeTimers();
    const { container } = render(<Comp />);

    /* 打开文件选择浮窗（placeholder 是属性不进 textContent——querySelector 断言） */
    fireEvent.click(btnByTitle(container, '附加文件')!);
    /* 名称命中臂 */
    const pickerInput = container.querySelector(
      'input[placeholder="搜索工作区文件..."]',
    ) as HTMLInputElement;
    expect(pickerInput).toBeTruthy();
    fireEvent.change(pickerInput, { target: { value: 'theme' } });
    expect(btnByText(container, 'theme.css')).toBeTruthy();
    /* 路径命中臂 */
    fireEvent.change(pickerInput, { target: { value: '/styles' } });
    expect(btnByText(container, 'theme.css')).toBeTruthy();
    /* 无匹配臂 */
    fireEvent.change(pickerInput, { target: { value: 'zzz不存在的文件' } });
    expect(container.textContent).toContain('无匹配文件');
    /* 清空搜索（全量列表）→ 选 package.json（json → FileText 图标臂） */
    fireEvent.change(pickerInput, { target: { value: '' } });
    fireEvent.click(btnByText(container, 'package.json')!);
    expect(container.textContent).toContain('package.json');
    expect(container.textContent).toContain('json');

    /* 再附加 App.tsx（tsx → FileCode）→ chip 移除臂（group/att 作用域内 X 钮） */
    fireEvent.click(btnByTitle(container, '附加文件')!);
    const pickerInput2 = container.querySelector(
      'input[placeholder="搜索工作区文件..."]',
    ) as HTMLInputElement;
    fireEvent.change(pickerInput2, { target: { value: 'App' } });
    fireEvent.click(btnByText(container, 'App.tsx')!);
    const appChip = Array.from(container.querySelectorAll('div')).find(
      (d) =>
        (d.className ?? '').toString().includes('group/att') &&
        (d.textContent ?? '').includes('App.tsx'),
    )!;
    expect(appChip).toBeTruthy();
    const chipX = Array.from(appChip.querySelectorAll('button')).find((b) =>
      b.querySelector('svg.lucide-x'),
    )!;
    fireEvent.click(chipX);
    /* chip 移除后：App.tsx chip 消失、package.json chip 留存（上下文条也含 App.tsx 文案——不可全局反断言） */
    expect(
      Array.from(container.querySelectorAll('div')).some(
        (d) =>
          (d.className ?? '').toString().includes('group/att') &&
          (d.textContent ?? '').includes('App.tsx'),
      ),
    ).toBe(false);
    expect(container.textContent).toContain('package.json');

    /* 带附件发送 → 气泡附件渲染臂 + Paperclip 高亮臂已过 */
    const textarea = container.querySelector('textarea') as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: '看看这个配置' } });
    fireEvent.keyDown(textarea, { key: 'Enter' });
    await tick(40000);
    expect(container.textContent).toContain('package.json'); // 气泡附件留存
    expect(container.textContent).toContain('建议方案');
  });

  it('_chatContext 跨窗口恢复：对话/草稿/python 附件图标回落 + ghost 模型回落臂 + 注册表快照', () => {
    useAIServiceStore.setState({ activeProviderId: 'ghost-provider', activeModelId: 'ghost-model' });
    const tab = makeRestoredTab();
    const { container, unmount } = render(<Comp tab={tab} />);

    /* 恢复对话渲染（含 python 附件 chip——langIcons miss → File 回落臂） */
    expect(container.textContent).toContain('帮我看看这个函数');
    expect(container.textContent).toContain('infer.py');
    expect(container.textContent).toContain('python');
    /* 草稿恢复臂 */
    const ta = container.querySelector('textarea') as HTMLTextAreaElement;
    expect(ta.value).toBe('恢复的输入草稿');
    /* ghost provider/model → displayName 双回落臂（底部信息 + 模型钮） */
    expect(container.textContent).toContain('ghost-model');
    expect(container.textContent).toContain('AI · ghost-model');

    /* 注册表快照（tab.id 在册 → register 臂）+ 卸载 unregister */
    expect(chatPanelRegistry.getSnapshot('chat-tab-1')).toBeTruthy();
    unmount();
    expect(chatPanelRegistry.getSnapshot('chat-tab-1')).toBeNull();
  });

  it('编辑器上下文三形态：activeFile 默认臂 / panel-tab 臂 / null 臂 + X 关闭 + 模型选择器全链', () => {
    /* 形态一：默认仓（activeFile 命中）→ 上下文条渲染 */
    const r1 = render(<Comp />);
    expect(r1.container.textContent).toContain('· 行');
    /* X 关闭（showContext false 臂） */
    const ctxX = r1.container.querySelector('button.ml-auto, button[class*="ml-auto"]') as HTMLButtonElement;
    if (ctxX) fireEvent.click(ctxX);
    expect(r1.container.textContent).not.toContain('· 行');
    r1.unmount();

    /* 形态二：panel-tab 回落链（activeFile 置空 + layoutStore 命中 code-editor 页签） */
    seedPanelTabContext();
    const r2 = render(<Comp />);
    expect(r2.container.textContent).toContain('layoutStore.ts');
    expect(r2.container.textContent).toContain('typescript · 行 1');
    r2.unmount();

    /* 形态二b miss 链：panel 无 activeTabId（L664 false 臂）→ 页签类型非 code-editor（L666 false 臂）→ meta 空对象（language/filePath 回落臂） */
    useLayoutStore.setState({
      activePanelId: 'panel-m',
      tabs: {
        'tab-x': {
          id: 'tab-x', panelId: 'panel-m', title: '聊天', type: 'ai-chat' as never,
          isPinned: false, isModified: false, isUnsaved: false, hasError: false, meta: {},
        },
      },
      panels: { 'panel-m': { id: 'panel-m', type: 'ai-chat' as never, title: '聊天', tabs: ['tab-x'], activeTabId: null } } as never,
    } as never);
    const r2b = render(<Comp />);
    expect(r2b.container.textContent).not.toContain('layoutStore.ts');
    r2b.unmount();
    useLayoutStore.setState({
      panels: { 'panel-m': { id: 'panel-m', type: 'ai-chat' as never, title: '聊天', tabs: ['tab-x'], activeTabId: 'tab-x' } } as never,
    } as never);
    const r2c = render(<Comp />);
    expect(r2c.container.textContent).not.toContain('layoutStore.ts');
    r2c.unmount();

    /* 形态三：全空 → editorContext null 臂（无上下文条） */
    useLayoutStore.setState({ activePanelId: null });
    const r3 = render(<Comp />);
    expect(r3.container.textContent).not.toContain('layoutStore.ts');
    r3.unmount();

    /* 模型选择器全链（恢复默认仓） */
    useWorkspaceContextStore.setState({
      currentSession: {
        ...useWorkspaceContextStore.getState().currentSession,
        activeFilePath: '/src/app/App.tsx',
      },
    } as never);
    const r4 = render(<Comp />);
    /* 打开选择器（工具栏模型钮——文案为活跃模型 displayName）→ provider 分组 + 模型项 */
    const modelBtn = btnByText(r4.container, 'GPT-4 Turbo')!;
    expect(modelBtn).toBeTruthy();
    fireEvent.click(modelBtn!);
    expect(r4.container.textContent).toContain('OpenAI');
    expect(r4.container.textContent).toContain('GPT-4 Turbo');
    /* overlay 关闭臂（fixed inset-0——按钮外层遮罩，非 button）；
     * 关闭断言用选择器专属模型项（footer 亦渲染 provider/model 名——
     * OpenAI/GPT-4 Turbo 恒在，唯一性锚 = 未活跃模型 Ada Embedding） */
    const overlay = Array.from(r4.container.querySelectorAll('div')).find(
      (d) => (d.className ?? '').toString().includes('fixed inset-0'),
    );
    expect(overlay).toBeTruthy();
    fireEvent.click(overlay!);
    expect(r4.container.textContent).not.toContain('Ada Embedding');
    /* 重开 → hover 活跃模型项（guard false 臂——选择器作用域内重查询防工具栏钮歧义）
     * → hover 非活跃模型（守卫真臂）→ 点选 Claude 3 Opus
     * （选中后工具栏钮即显新活跃名——关闭断言锚 = 未选中项 Claude 3 Sonnet 消失） */
    fireEvent.click(modelBtn!);
    const pickerRoot = Array.from(r4.container.querySelectorAll('div')).find(
      (d) =>
        (d.className ?? '').toString().includes('min-w-[200px]') &&
        (d.textContent ?? '').includes('Ada Embedding'),
    )!;
    expect(pickerRoot).toBeTruthy();
    const activeItem = btnByText(pickerRoot, 'GPT-4 Turbo')!;
    expect(activeItem).toBeTruthy();
    fireEvent.mouseEnter(activeItem);
    fireEvent.mouseLeave(activeItem);
    const claudeBtn = btnByText(pickerRoot, 'Claude 3 Opus')!;
    expect(claudeBtn).toBeTruthy();
    fireEvent.mouseEnter(claudeBtn);
    fireEvent.click(claudeBtn);
    expect(useAIServiceStore.getState().activeProviderId).toBe('anthropic');
    expect(useAIServiceStore.getState().activeModelId).toBe('claude-3-opus');
    expect(r4.container.textContent).not.toContain('Claude 3 Sonnet'); // 选中后关闭
    r4.unmount();
  });
});

/* ══════════════ CodeEditorPanel ×2 副本 ══════════════ */
describe.each([
  ['app 活副本', CodeEditorLive],
  ['dup 孪生副本', CodeEditorDup],
])('CodeEditorPanel depth（%s）', (_name, Comp) => {
  const makeTab = (meta?: Record<string, unknown>): Tab => ({
    id: 'ce-tab-1',
    panelId: 'panel-ce',
    title: 'App.tsx',
    type: 'code-editor' as never,
    isPinned: false,
    isModified: false,
    isUnsaved: false,
    hasError: false,
    meta,
  });

  beforeEach(() => {
    useConversationStore.setState({ messages: [] });
    useCollaborationStore.setState({ isCollaborating: false } as never);
  });

  it('挂载初始模型 + Ctrl+S 保存链 + 已修改态 + Ctrl+E 同步切换 + monacoLang 默认臂', () => {
    vi.useFakeTimers();
    const { container } = render(<Comp tab={makeTab()} />);
    /* monacoLang span（App.tsx → .tsx → typescriptreact 臂——精确 span 匹配防面包屑误命中） */
    expect(
      Array.from(container.querySelectorAll('span')).some((s) => s.textContent === 'typescriptreact'),
    ).toBe(true);
    expect(container.textContent).toContain('行 1 列 1');
    expect(container.textContent).toContain('实时预览同步已开启'); // sync 默认开

    /* 编辑 → 已修改态（isModified 比较真臂） */
    const ta = container.querySelector(
      'textarea[data-testid="monaco-mock-editor"]',
    ) as HTMLTextAreaElement;
    expect(ta).toBeTruthy();
    fireEvent.change(ta, { target: { value: 'const x = 42;' } });
    expect(container.textContent).toContain('已修改');

    /* Ctrl+S action → 保存复位（匹配文件臂；四非匹配臂隐含） */
    expect(capturedState.actions['yyc3-save-file']).toBeTruthy();
    act(() => capturedState.actions['yyc3-save-file']());
    expect(container.textContent).not.toContain('已修改');

    /* 再编辑 → Ctrl+E action → 同步关（title 属性切换——btnByTitle 断言，title 不进 textContent） */
    fireEvent.change(ta, { target: { value: 'const y = 43;' } });
    expect(container.textContent).toContain('已修改');
    expect(capturedState.actions['yyc3-toggle-preview-sync']).toBeTruthy();
    act(() => capturedState.actions['yyc3-toggle-preview-sync']());
    expect(btnByTitle(container, '预览同步: 关闭')).toBeTruthy();
    expect(btnByTitle(container, '预览同步: 开启')).toBeUndefined();
    expect(container.textContent).not.toContain('实时预览同步已开启');
    /* 底部状态条 false 臂（syncEnabled false）已过；再切回 true */
    act(() => capturedState.actions['yyc3-toggle-preview-sync']());
    expect(btnByTitle(container, '预览同步: 开启')).toBeTruthy();
    expect(container.textContent).toContain('实时预览同步已开启');
  });

  it('诊断全链：三 severity + messageText 三形态 + code 有无 + 展开/收起 + 同文件跳转 + 顶部总览', async () => {
    vi.useFakeTimers();
    diag.syntactic = [{ start: 120, category: 1, messageText: '缺少分号', code: 1005 }];
    diag.semantic = [
      { start: 200, category: 0, messageText: '类型不匹配', code: 2345 },
      { category: 2 }, // 无 messageText → "Unknown" 臂；无 start → 0 回落臂；无 code → undefined 臂
      { start: 300, category: 2, messageText: { messageText: '嵌套诊断消息' } },
    ];
    const { container } = render(<Comp tab={makeTab()} />);

    /* 挂载 1s 后初始诊断收集 → 折叠条渲染（顶部总览计数） */
    await tick(1100);
    expect(container.textContent).toContain('TypeScript 诊断');

    /* 展开诊断列表 → 三 severity 图标/颜色臂 + code 有无 + hover */
    const barBtn = btnByText(container, 'TypeScript 诊断')!;
    expect(barBtn).toBeTruthy();
    fireEvent.click(barBtn);
    expect(container.textContent).toContain('缺少分号');
    expect(container.textContent).toContain('类型不匹配');
    expect(container.textContent).toContain('嵌套诊断消息');
    expect(container.textContent).toContain('Unknown');
    expect(container.textContent).toContain('ts(1005)');
    expect(container.textContent).toContain('ts(2345)');
    expect(container.textContent).toContain('App.tsx:13:1'); // start 120 → 行 13 列 1（桩 getPositionAt）
    /* 同文件诊断跳转（d.file === activeFilePath → 不切换文件臂）+ 50ms 延迟 setPosition */
    const diagItem = btnByText(container, '类型不匹配')!;
    fireEvent.mouseEnter(diagItem);
    fireEvent.click(diagItem);
    await tick(80);
    expect((capturedState.editor!.setPosition as ReturnType<typeof vi.fn>).mock.calls.length)
      .toBeGreaterThan(0);
    /* 收起（expanded false 臂） */
    fireEvent.click(btnByText(container, 'TypeScript 诊断')!);
    expect(container.textContent).not.toContain('嵌套诊断消息');
  });

  it('编辑防抖：同步开 → setPreviewCode 落库 + 诊断重收集（warnings-only 形态）+ 同步关不同步', async () => {
    vi.useFakeTimers();
    const { container } = render(<Comp tab={makeTab()} />);
    const ta = container.querySelector(
      'textarea[data-testid="monaco-mock-editor"]',
    ) as HTMLTextAreaElement;

    /* warnings-only：errors 0 → 顶部错误 span 消失臂（总览仅警告） */
    diag.semantic = [{ start: 60, category: 0, messageText: '仅警告诊断', code: 6133 }];
    diag.syntactic = [];
    fireEvent.change(ta, { target: { value: 'let a = 1;' } });
    await tick(900); // 800ms 诊断防抖
    expect(container.textContent).toContain('TypeScript 诊断'); // 折叠条在（总览仍渲染）
    await tick(400); // 300ms 预览防抖
    expect(usePreviewStore.getState().code).toBe('let a = 1;');
    /* 展开验证 warnings-only 诊断项 */
    fireEvent.click(btnByText(container, 'TypeScript 诊断')!);
    expect(container.textContent).toContain('仅警告诊断');
    fireEvent.click(btnByText(container, 'TypeScript 诊断')!); // 收起

    /* 同步关 → 编辑不落预览（guard false 臂）——title 属性断言（不进 textContent） */
    const syncBtn = btnByTitle(container, '预览同步: 开启')!;
    expect(syncBtn).toBeTruthy();
    fireEvent.click(syncBtn);
    expect(btnByTitle(container, '预览同步: 关闭')).toBeTruthy();
    fireEvent.change(ta, { target: { value: 'let b = 2;' } });
    await tick(500);
    expect(usePreviewStore.getState().code).toBe('let a = 1;'); // 未同步
    /* 空串编辑（value || '' 回落臂）→ 保存锚点后同值重写 → isModified false 臂 */
    fireEvent.click(btnByTitle(container, '预览同步: 关闭')!);
    fireEvent.change(ta, { target: { value: '' } });
    await tick(500);
    act(() => capturedState.actions['yyc3-save-file']()); // savedContent ← 当前内容
    fireEvent.change(ta, { target: { value: '' } }); // === savedContent → 未修改
    await tick(500);
    expect(container.textContent).not.toContain('已修改');
  });

  it('光标回调 + _editorState 恢复全链（cursor/selections/scroll）+ 无 editorState 臂', () => {
    vi.useFakeTimers();
    /* 形态一：全量 _editorState → 三恢复链全走 */
    const r1 = render(
      <Comp
        tab={makeTab({
          _editorState: {
            cursorPosition: { lineNumber: 8, column: 3 },
            selections: [{ startLineNumber: 1, startColumn: 1, endLineNumber: 2, endColumn: 5 }],
            scrollPosition: { scrollTop: 240, scrollLeft: 0 },
          },
        })}
      />,
    );
    expect(r1.container.textContent).toContain('行 8 列 3');
    expect((capturedState.editor!.setPosition as ReturnType<typeof vi.fn>).mock.calls.length)
      .toBeGreaterThan(0);
    expect((capturedState.editor!.setSelections as ReturnType<typeof vi.fn>).mock.calls.length)
      .toBeGreaterThan(0);
    expect((capturedState.editor!.setScrollPosition as ReturnType<typeof vi.fn>).mock.calls.length)
      .toBeGreaterThan(0);
    r1.unmount();

    /* 形态二：selections 空数组 → 跳过臂 + cursor/scroll 缺省跳过臂 */
    const r2 = render(
      <Comp tab={makeTab({ _editorState: { selections: [] } })} />,
    );
    expect(r2.container.textContent).toContain('行 1 列 1');
    expect((capturedState.editor!.setSelections as ReturnType<typeof vi.fn>).mock.calls.length)
      .toBe(0);
    expect((capturedState.editor!.setPosition as ReturnType<typeof vi.fn>).mock.calls.length)
      .toBe(0);
    r2.unmount();

    /* 形态三：无 _editorState → guard false 臂（默认渲染） */
    const r3 = render(<Comp tab={makeTab()} />);
    expect(capturedState.editor!.setPosition).toBeDefined();
    r3.unmount();

    /* 光标回调 → 行列更新 + workspace updateCursor 接线 */
    const r4 = render(<Comp tab={makeTab()} />);
    expect(capturedState.cursorCb).toBeTruthy();
    act(() => capturedState.cursorCb!({ position: { lineNumber: 12, column: 5 } }));
    expect(r4.container.textContent).toContain('行 12 列 5');
    r4.unmount();
  });

  it('ghost filePath meta → 活跃文件回落臂（find miss || files[0]）', () => {
    vi.useFakeTimers();
    const { container } = render(<Comp tab={makeTab({ filePath: '/ghost/missing.ts' })} />);
    /* find miss → files[0] App.tsx 回落（monacoLang typescriptreact + 32 行） */
    expect(
      Array.from(container.querySelectorAll('span')).some((s) => s.textContent === 'typescriptreact'),
    ).toBe(true);
    expect(container.textContent).toContain('32 行');
  });

  it('页签链：css 臂（theme.css 激活 → monacoLang）+ 关闭非活跃/活跃/末页守卫 + 修改点', () => {
    vi.useFakeTimers();
    const { container } = render(<Comp tab={makeTab()} />);

    /* 激活 theme.css → getMonacoLang .css 命中臂 + 中间条件全 false 臂 */
    fireEvent.click(btnByText(container, 'theme.css')!);
    expect(
      Array.from(container.querySelectorAll('span')).some((s) => s.textContent === 'css'),
    ).toBe(true);
    expect(container.textContent).toContain('UTF-8');

    /* 关闭非活跃页签（routes.ts，active 保持 App.tsx——false 臂） */
    const routesTab = btnByText(container, 'routes.ts')!;
    const routesX = Array.from(routesTab!.querySelectorAll('span')).find((s) =>
      s.querySelector('svg.lucide-x'),
    )!;
    fireEvent.click(routesX);
    expect(container.textContent).not.toContain('routes.ts');

    /* 关闭活跃页签（theme.css 当前活跃——true 臂 → 活跃移交给邻位） */
    const themeTab = btnByText(container, 'theme.css')!;
    const themeX = Array.from(themeTab!.querySelectorAll('span')).find((s) =>
      s.querySelector('svg.lucide-x'),
    )!;
    fireEvent.click(themeX);
    expect(container.textContent).not.toContain('theme.css');

    /* 连关至剩一页（末次关闭触发 files.length <= 1 守卫臂） */
    for (const name of ['App.tsx', 'types.ts', 'utils.ts']) {
      const tb = btnByText(container, name);
      if (!tb) continue;
      const x = Array.from(tb.querySelectorAll('span')).find((s) =>
        s.querySelector('svg.lucide-x'),
      );
      if (x) fireEvent.click(x);
    }
    expect(container.textContent).toContain('utils.ts');
    /* 显式末页守卫：仅剩一页再点 X → 保留 */
    const lastTab = btnByText(container, 'utils.ts')!;
    const lastX = Array.from(lastTab.querySelectorAll('span')).find((s) =>
      s.querySelector('svg.lucide-x'),
    )!;
    if (lastX) fireEvent.click(lastX);
    expect(container.textContent).toContain('utils.ts'); // 守卫保留
  });

  it('协同光标：装饰链 + 人数徽章 + 卸载清理 + 跨文件诊断跳转（preModels 预置模型）', async () => {
    vi.useFakeTimers();
    useCollaborationStore.setState({
      isCollaborating: true,
      remoteUsers: [
        {
          userId: 'u-alice', displayName: 'Alice', status: 'online',
          cursor: { filePath: '/src/app/App.tsx', line: 3, column: 7 },
        },
      ],
    } as never);
    const { container, unmount } = render(<Comp tab={makeTab()} />);
    /* 协同人数徽章（remoteCursors.length > 0 真臂）+ 装饰链 */
    expect(container.textContent).toContain('1 人');
    expect((capturedState.editor!.deltaDecorations as ReturnType<typeof vi.fn>).mock.calls.length)
      .toBeGreaterThan(0);
    /* 卸载清理臂 */
    unmount();
    expect((capturedState.editor!.deltaDecorations as ReturnType<typeof vi.fn>).mock.calls.length)
      .toBeGreaterThanOrEqual(2);

    /* 跨文件诊断跳转：预置 routes.ts 模型 → 该文件诊断可见 → 点击切换文件臂 */
    diag.preModels = ['/src/app/routes.ts'];
    diag.byPath = {
      '/src/app/routes.ts': {
        syntactic: [{ start: 30, category: 1, messageText: '路由类型错误', code: 2769 }],
        semantic: [],
      },
    };
    const r2 = render(<Comp tab={makeTab()} />);
    await tick(1100);
    expect(r2.container.textContent).toContain('TypeScript 诊断'); // 折叠条（顶部总览计数 1）
    fireEvent.click(btnByText(r2.container, 'TypeScript 诊断')!); // 展开
    expect(r2.container.textContent).toContain('路由类型错误');
    const item = btnByText(r2.container, '路由类型错误')!;
    expect(item).toBeTruthy();
    fireEvent.click(item);
    /* d.file !== activeFilePath → 切换 routes.ts（true 臂）+ 50ms 后 setPosition */
    await tick(80);
    expect((capturedState.editor!.setPosition as ReturnType<typeof vi.fn>).mock.calls.length)
      .toBeGreaterThan(0);
    expect(usePreviewStore.getState().code).toBeDefined();
    r2.unmount();
  });
});
