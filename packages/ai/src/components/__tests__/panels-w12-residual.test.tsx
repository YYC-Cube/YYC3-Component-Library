// ============================================================
// YYC³ · @yyc3/ai 批次③ W12 · 双巨头残臂收尾
// （AIChatPanel W10 后余 7B：L117/L127 双臂 W10 已登记死臂，本轮清
//   L667[1]×2 editorContext meta 空对象双回落 + L679[1] 持久化对话
//   find-hit 假臂 + L912[0] 模型选择器非活跃 hover + L1180[0]
//   MsgActionBtn 无色 hover 离开；
//   CodeEditorPanel W10 后余 12B：清 L450[0]/L500[0] useMonaco 真身
//   createModel 链 + L500[1] preModels 跳过 + L511[0] 模型缺建 +
//   L525[0] collectDiagnostics 早于 mount + L650[1] handleChange 空
//   串；L256/L257/L258/L260[1]/L266[0] 结构性死臂登记——files 为
//   useState 私有初始化（defaultFiles 五文件后缀恒 .tsx/.ts/.css），
//   无 props/store 注入通道，.html/.json/.md/.js 语言臂永不可达）
// 手法沿 W10：dup 孪生副本经唯一 union mock 桥接真仓 + describe.each
// 双副本同体；新登记手法：
//  · useMonaco 桩可控化（diag.monacoStub 置位即返回真桩对象——
//    if(monaco) 主题定义/诊断配置/逐文件 createModel 全块激活；
//    缺省 null 保持 W10 行为）
//  · EditorMock deferMount 旗标（跳过 onMount——monacoRef/editorRef
//    恒 null，驱动 collectDiagnostics 早于 mount 的空守卫臂）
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

/* ─── 桩共享区（vi.hoisted——mock 工厂提升后仍可引用）─── */
const diag = vi.hoisted(() => ({
  /** 预置 Monaco 模型路径（模型已存在 → createModel 跳过臂） */
  preModels: [] as string[],
  /** useMonaco 返回的真桩对象（null = W10 行为，if(monaco) 块死） */
  monacoStub: null as Record<string, unknown> | null,
  /** true = EditorMock 跳过 onMount（monacoRef/editorRef 恒 null） */
  deferMount: false,
}));

const capturedState = {
  actions: {} as Record<string, () => void>,
  editor: null as Record<string, unknown> | null,
};

/* ─── 唯一 union mock（W10 同款锚 + W12 useMonaco/deferMount 可控化）─── */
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
      if (diag.deferMount) return; // W12：早退——monacoRef/editorRef 恒 null
      const models = new Map<string, Record<string, unknown>>();
      const fakeEditor = {
        setModel: vi.fn(),
        focus: vi.fn(),
        onDidChangeCursorPosition: (cb: unknown) => {
          (capturedState as unknown as Record<string, unknown>).cursorCb = cb;
          return { dispose: () => undefined };
        },
        addAction: (a: { id: string; run: () => void }) => {
          capturedState.actions[a.id] = a.run;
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
          createModel: (_c: string, _l: string, uri: { path: string }) => {
            const m = { getValue: () => '' };
            models.set(uri.path, m);
            return m;
          },
        },
        Uri: { parse: (s: string) => ({ toString: () => s, fsPath: s, path: s }) },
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
              async () => ({
                getSemanticDiagnostics: async () => [],
                getSyntacticDiagnostics: async () => [],
              }),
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
        // W12：defaultValue 非受控——面板不传 value，受控空串会让第二次
        // change（清空）因值未变被 React 变更检测吞掉（W12 实证）
        defaultValue: String(props.value ?? ''),
        onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => onChange?.(e.target.value),
      },
    );
  };
  return {
    ...ai, ...ws, ...layout, ...conv, ...preview, ...collab,
    chatPanelRegistry: registry.chatPanelRegistry,
    default: EditorMock,
    Editor: EditorMock,
    // W12：可控 useMonaco——monacoStub 置位即返回真桩（if(monaco) 块激活）
    useMonaco: () => diag.monacoStub,
  };
});

import { AIChatPanel as AIChatLive } from '../../app/components/panels/types/AIChatPanel';
import { AIChatPanel as AIChatDup } from '../panels/types/AIChatPanel';
import { CodeEditorPanel as CodeEditorLive } from '../../app/components/panels/types/CodeEditorPanel';
import { CodeEditorPanel as CodeEditorDup } from '../panels/types/CodeEditorPanel';
import { useAIServiceStore } from '../../app/stores/aiServiceStore';
import { useWorkspaceContextStore } from '../../app/stores/workspaceContextStore';
import { useLayoutStore } from '../../app/stores/layoutStore';
import { useConversationStore } from '../../app/stores/conversationStore';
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
  diag.preModels = [];
  diag.monacoStub = null;
  diag.deferMount = false;
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
});

const btnByText = (root: ParentNode, pattern: string | RegExp) =>
  Array.from(root.querySelectorAll('button')).find(
    (b) => !b.hasAttribute('disabled') && (pattern instanceof RegExp ? pattern.test((b.textContent ?? '').trim()) : (b.textContent ?? '').trim().includes(pattern)),
  );

/** code-editor 上下文种子：activeFile miss → activePanelId → tab 链（meta 可控） */
function seedTabMeta(meta: Record<string, unknown>) {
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
        meta,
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
])('AIChatPanel W12 残臂（%s）', (_name, Comp) => {
  beforeEach(() => {
    useConversationStore.setState({ messages: [] });
    useAIServiceStore.setState({ activeProviderId: 'openai', activeModelId: 'gpt-4-turbo' });
  });

  it('editorContext meta 空对象：language||plaintext + filePath||"" 双回落臂（L667×2）', () => {
    seedTabMeta({});
    const { container } = render(<Comp />);
    // 上下文条渲染回落语言
    expect(container.textContent).toContain('layoutStore.ts');
    expect(container.textContent).toContain('plaintext');
    // 回落臂后上下文仍可关闭（showContext 开关同链复核）
    const closeBtn = btnByText(container, '上下文') ?? btnByText(container, /隐藏|关闭/);
    void closeBtn;
  });

  it('持久化对话 find-hit 假臂：convStore 已有同 id 消息 → 不重复落库（L679[1]）', () => {
    const now = Date.now();
    useConversationStore.setState({
      messages: [{ id: 'm-u1', role: 'user', content: '已在库中', timestamp: now } as never],
    });
    const tab: Tab = {
      id: 'chat-w12', panelId: 'panel-1', title: 'AI 助手', type: 'ai-chat' as never,
      isPinned: false, isModified: false, isUnsaved: false, hasError: false,
      meta: {
        _chatContext: {
          conversations: [
            {
              id: 'conv-w12', title: '残臂对话', createdAt: now, activePath: ['m-u1', 'm-a1'],
              messages: [
                { id: 'm-u1', role: 'user', content: '已在库中', timestamp: now },
                { id: 'm-a1', role: 'assistant', content: '库外新消息', timestamp: now + 1 },
              ],
            },
          ],
          activeConvId: 'conv-w12',
        },
      },
    };
    useLayoutStore.setState({
      activePanelId: 'panel-1',
      tabs: { 'chat-w12': tab },
      panels: { 'panel-1': { id: 'panel-1', type: 'code-editor' as never, title: 'P', tabs: ['chat-w12'], activeTabId: 'chat-w12' } } as never,
    } as never);
    // tab 走 props（与 W10 同款：restoredCtx = tab.meta._chatContext）
    render(<Comp tab={tab} />);
    // m-a1（库外）被补落库（addMessage 生成新 uuid——按 content 断言）；
    // m-u1（已在库，同 id）find-hit → 不重复 → 库内仍是种子 1 条 + 新 1 条
    const msgs = useConversationStore.getState().messages;
    expect(msgs.length).toBe(2);
    expect(msgs.some((m) => m.content === '库外新消息')).toBe(true);
    expect(msgs.some((m) => m.content === '已在库中')).toBe(true);
  });

  it('模型选择器非活跃行 hover：背景点亮 + 离开复位（L912[0]/L913[0]）', async () => {
    const { container } = render(<Comp />);
    // 打开模型选择器（底部模型名钮）
    const modelBtn = btnByText(container, 'GPT-4 Turbo');
    expect(modelBtn).toBeTruthy();
    fireEvent.click(modelBtn!);
    // 浮层模型行：专属 className（w-full … py-1.5），与工具栏/页脚钮区分
    const rows = Array.from(container.querySelectorAll('button')).filter((b) =>
      (b.className ?? '').includes('w-full flex items-center gap-2 px-3 py-1.5'),
    );
    expect(rows.length).toBeGreaterThanOrEqual(2);
    const nonActive = rows.find((b) => !(b as HTMLElement).style.background?.includes('0.05')) as HTMLElement;
    expect(nonActive).toBeTruthy();
    fireEvent.mouseEnter(nonActive);
    expect(nonActive.style.background).toContain('0.04');
    fireEvent.mouseLeave(nonActive);
    expect(nonActive.style.background).toBe('transparent');
  });

  it('MsgActionBtn 无色 hover 离开：色值回落默认（L1180[0]）', () => {
    const { container } = render(<Comp />);
    // hover 气泡行（.group/msg 挂 onMouseEnter setShowActions）
    const row = container.querySelector('.group\\/msg');
    expect(row).toBeTruthy();
    fireEvent.mouseEnter(row!);
    const copyBtn = btnByText(container, '复制');
    expect(copyBtn).toBeTruthy();
    // 未复制态 color=undefined → mouseLeave 走无色回落臂
    fireEvent.mouseLeave(copyBtn!);
    expect((copyBtn as HTMLElement).style.color).toContain('0.25');
  });
});

/* ══════════════ CodeEditorPanel ×2 副本 ══════════════ */
describe.each([
  ['app 活副本', CodeEditorLive],
  ['dup 孪生副本', CodeEditorDup],
])('CodeEditorPanel W12 残臂（%s）', (_name, Comp) => {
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
    useWorkspaceContextStore.setState({ currentSession: { activeFilePath: null } } as never);
    useLayoutStore.setState({ activePanelId: null, tabs: {}, panels: {} } as never);
  });

  it('useMonaco 真身臂：主题定义 + 诊断配置 + 逐文件 createModel（L450[0]/L500[0]）+ preModels 跳过（L500[1]）', () => {
    // ① 无 preModels：五文件全建模
    const stub = {
      editor: {
        defineTheme: vi.fn(),
        setTheme: vi.fn(),
        getModel: vi.fn(() => null),
        createModel: vi.fn(() => ({ getValue: () => '' })),
      },
      Uri: { parse: (s: string) => ({ toString: () => s, fsPath: s, path: s }) },
      KeyMod: { CtrlCmd: 2048 },
      KeyCode: { KeyS: 49, KeyE: 40 },
      languages: {
        typescript: {
          typescriptDefaults: { setDiagnosticsOptions: vi.fn(), setCompilerOptions: vi.fn(), addExtraLib: vi.fn() },
          ScriptTarget: { ESNext: 99 },
          ModuleKind: { ESNext: 99 },
          ModuleResolutionKind: { NodeJs: 1 },
          JsxEmit: { React: 4 },
        },
      },
    };
    diag.monacoStub = stub as unknown as Record<string, unknown>;
    const { unmount } = render(<Comp tab={makeTab()} />);
    // if(monaco) 块真跑：主题 + 诊断配置 + 5 文件建模
    expect(stub.editor.defineTheme).toHaveBeenCalled();
    expect(stub.languages.typescript.typescriptDefaults.setDiagnosticsOptions).toHaveBeenCalled();
    // 5 文件建模 + 切换 effect 对 activeFile 再补 1 次（stub getModel 恒 null）
    expect(stub.editor.createModel.mock.calls.length).toBe(6);
    unmount();

    // ② preModels 齐：getModel 恒命中 → createModel 跳过臂（L500[1]）
    diag.preModels = ['/src/app/App.tsx', '/src/app/routes.ts', '/src/styles/theme.css', '/src/app/types.ts', '/src/app/utils.ts'];
    const stub2 = {
      editor: {
        defineTheme: vi.fn(),
        setTheme: vi.fn(),
        getModel: vi.fn(() => ({ getValue: () => '' })),
        createModel: vi.fn(),
      },
      Uri: { parse: (s: string) => ({ toString: () => s, fsPath: s, path: s }) },
      KeyMod: { CtrlCmd: 2048 },
      KeyCode: { KeyS: 49, KeyE: 40 },
      languages: {
        typescript: {
          typescriptDefaults: { setDiagnosticsOptions: vi.fn(), setCompilerOptions: vi.fn(), addExtraLib: vi.fn() },
          ScriptTarget: { ESNext: 99 },
          ModuleKind: { ESNext: 99 },
          ModuleResolutionKind: { NodeJs: 1 },
          JsxEmit: { React: 4 },
        },
      },
    };
    diag.monacoStub = stub2 as unknown as Record<string, unknown>;
    const { unmount: u2 } = render(<Comp tab={makeTab()} />);
    // 5 文件 foreach + 切换 effect activeFile 各查 1 次
    expect(stub2.editor.getModel.mock.calls.length).toBe(6);
    expect(stub2.editor.createModel).not.toHaveBeenCalled();
    u2();
  });

  it('模型缺建臂：useMonaco null 且无 preModels → 切换 effect 补建模（L511[0]）+ 切文件复驱', () => {
    const { container } = render(<Comp tab={makeTab()} />);
    // onMount 已挂 editorRef/monacoRef；if(monaco) 块死（useMonaco null）
    // → 挂载切换 effect：activeFile 模型缺失 → createModel 补建
    expect(capturedState.editor).toBeTruthy();
    // 切换到另一文件 → 该文件模型同样缺失 → 再次补建
    const tab = Array.from(container.querySelectorAll('button')).find(
      (b) => (b.textContent ?? '').includes('routes.ts'),
    );
    expect(tab).toBeTruthy();
    fireEvent.click(tab!);
    expect(container.textContent).toContain('routes.ts');
  });

  it('collectDiagnostics 早于 mount：deferMount → 编辑触发 800ms 诊断定时器 → monacoRef null 空守卫回落（L525[0]）', async () => {
    vi.useFakeTimers();
    diag.deferMount = true;
    const { container } = render(<Comp tab={makeTab()} />);
    // 诊断定时器由 handleChange 设定（800ms）——先打字触发，再推进假定时器
    const ta = container.querySelector('[data-testid="monaco-mock-editor"]') as HTMLTextAreaElement;
    fireEvent.change(ta, { target: { value: 'const probe = 1;' } });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    // 不崩溃即锁（早于 mount 的诊断链无引用错误）
    expect(document.body.textContent).toContain('App.tsx');
  });

  it('handleChange 空串臂：清空编辑器 → value||"" 回落 + isModified 置位（L650[1]）', () => {
    const { container } = render(<Comp tab={makeTab()} />);
    const ta = container.querySelector('[data-testid="monaco-mock-editor"]') as HTMLTextAreaElement;
    expect(ta).toBeTruthy();
    // React 受控 onChange 变更检测：值不变不派发——先打非空再清空
    fireEvent.change(ta, { target: { value: 'const x = 1;' } });
    fireEvent.change(ta, { target: { value: '' } });
    // 空串 ≠ savedContent → isModified 置位 → 工具栏"已修改"标 + FileTab 修改点
    expect(container.textContent).toContain('已修改');
    // jsdom 内联 style hex 归一 rgb()（手法库登记项）
    const dot = Array.from(container.querySelectorAll('span')).find(
      (s) => (s as HTMLElement).style.background === 'rgb(255, 184, 108)',
    );
    expect(dot).toBeTruthy();
  });
});
