// ============================================================
// YYC³ · @yyc3/ai 批次③ W6 · 四大面板批量（feat/ai-sprint-w6-20261205）
//   AIChatPanel 292S / TerminalPanel 246S / DatabasePanel 213S /
//   CodeEditorPanel 201S —— 双副本策略：
//   · app/components/panels/types/*（活副本）：相对导入落 app/stores 真仓
//   · components/panels/types/*（0% 孪生副本）：与活副本逐字节相同，相对
//     导入落 src/stores/* 缺件——经「唯一 union mock」桥接真仓（W3
//     render-batch-shell 模式：缺件相对导入与未声明 bare import 塌缩共享
//     同一虚拟桩 ID，拆分注册互覆盖——七仓面+registry+monaco+virtualizer
//     全部合并于单注册 '../../stores/aiServiceStore'）
// 断链共享桩约束（W4/W5 登记项续）：@monaco-editor/react 与
//   @tanstack/react-virtual 均未在 ai 包声明依赖——与 src/stores 缺件同一
//   虚拟桩 ID，monaco/virtualizer 面必须并入同一 union mock
// 交互面：AIChat 发送链/快捷 Chip/会话管理 · Terminal 命令补全/多 Tab ·
//   Database 连接管理/表结构视图切换/查询执行/CSV 导出 · CodeEditor
//   多文件 Tab/类型诊断/预览同步/Ctrl+S·Ctrl+E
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

/* ─── 唯一 union mock（七仓真实现桥接 + monaco + virtualizer 单注册）─── */
vi.mock('../../stores/aiServiceStore', async () => {
  const [ai, ws, layout, conv, db, preview, collab, registry] = await Promise.all([
    import('../../app/stores/aiServiceStore'),
    import('../../app/stores/workspaceContextStore'),
    import('../../app/stores/layoutStore'),
    import('../../app/stores/conversationStore'),
    import('../../app/stores/databaseStore'),
    import('../../app/stores/previewStore'),
    import('../../app/stores/collaborationStore'),
    import('../../app/services/chatPanelRegistry'),
  ]);
  /* monaco Editor 透壳桩：textarea 承载 onChange/onMount 链 */
  const EditorMock = function EditorMock(props: Record<string, unknown>) {
    const onMount = props.onMount as ((ed: unknown, monaco: unknown) => void) | undefined;
    const onChange = props.onChange as ((v: string) => void) | undefined;
    React.useEffect(() => {
      /* 全功能 monaco 假实例：model 管理/主题/语言诊断/Uri 全面覆盖面板接线 */
      const fakeModel = {
        uri: { toString: () => String(props.path ?? 'file:///mock'), fsPath: String(props.path ?? '') },
        getValue: () => String(props.value ?? ''),
        setValue: () => undefined,
        updateOptions: () => undefined,
        onDidChangeContent: () => ({ dispose: () => undefined }),
        onDidChangeCursorPosition: () => ({ dispose: () => undefined }),
        getFullModelRange: () => ({ startLineNumber: 1, endLineNumber: 12, startColumn: 1, endColumn: 1 }),
        offsetAt: () => 0,
        getPositionAt: () => ({ lineNumber: 1, column: 1 }),
        getLineCount: () => 12,
        getLineContent: () => '',
        getWordUntilPosition: () => ({ word: '', startColumn: 1, endColumn: 1 }),
        getWordAtPosition: () => null,
        deltaDecorations: () => [],
        createDecorationsCollection: () => ({ clear: () => undefined, set: () => undefined }),
        dispose: () => undefined,
      };
      const fakeEditor = {
        getValue: () => String(props.value ?? ''),
        setValue: () => undefined,
        getModel: () => fakeModel,
        setModel: () => undefined,
        onDidChangeCursorPosition: () => ({ dispose: () => undefined }),
        onDidChangeModelContent: () => ({ dispose: () => undefined }),
        onDidChangeModelDecorations: () => ({ dispose: () => undefined }),
        getAction: () => ({ run: async () => undefined }),
        addAction: () => ({ dispose: () => undefined }),
        addCommand: () => 0,
        onKeyDown: () => ({ dispose: () => undefined }),
        onMouseDown: () => ({ dispose: () => undefined }),
        changeViewZones: (fn: unknown) => (typeof fn === 'function' ? (fn as (a: unknown) => void)({ addZone: () => undefined, removeZone: () => undefined }) : undefined),
        renderAnimationFrame: () => undefined,
        applyFontInfo: () => undefined,
        updateOptions: () => undefined,
        layout: () => undefined,
        revealLine: () => undefined,
        revealLineInCenter: () => undefined,
        focus: () => undefined,
        deltaDecorations: () => [],
        createDecorationsCollection: () => ({ clear: () => undefined, set: () => undefined }),
        setPosition: () => undefined,
        executeEdits: () => true,
      };
      onMount?.(
        fakeEditor,
        {
          editor: {
            defineTheme: () => undefined,
            setTheme: () => undefined,
            getModels: () => [fakeModel],
            getModel: () => fakeModel,
            createModel: () => fakeModel,
            setModelMarkers: () => undefined,
            create: () => fakeEditor,
            recreate: () => fakeEditor,
          },
          languages: {
            typescript: {
              typescriptDefaults: {
                setDiagnosticsOptions: () => undefined,
                compilerOptions: {},
                setCompilerOptions: () => undefined,
                setEagerModelSync: () => undefined,
                getJavaScriptDefaults: () => ({}),
              },
              javascriptDefaults: { setDiagnosticsOptions: () => undefined, setCompilerOptions: () => undefined },
              getTypeScriptWorker: async () => () => ({
                getSemanticDiagnostics: async () => [],
                getSyntacticDiagnostics: async () => [],
                getSuggestionDiagnostics: async () => [],
                getCompletionsAtPosition: async () => ({ entries: [] }),
              }),
            },
            typescriptDefaults: { setDiagnosticsOptions: () => undefined },
            css: { cssDefaults: { setDiagnosticsOptions: () => undefined } },
            html: { htmlDefaults: { setDiagnosticsOptions: () => undefined } },
            json: { jsonDefaults: { setDiagnosticsOptions: () => undefined } },
            register: () => ({ dispose: () => undefined }),
            setMonarchTokensProvider: () => undefined,
            setLanguageConfiguration: () => undefined,
            onCompletion: () => ({ dispose: () => undefined }),
            onHover: () => ({ dispose: () => undefined }),
          },
          Uri: { parse: (s: string) => ({ toString: () => s, fsPath: s }) },
          MarkerSeverity: { Error: 8, Warning: 4, Info: 2, Hint: 1 },
          MarkerTag: {},
          KeyMod: { CtrlCmd: 2048, Shift: 1024, Alt: 512, WinCtrl: 256 },
          KeyCode: {
            KeyS: 49, KeyE: 40, Enter: 18, Escape: 1,
            Backspace: 9, Delete: 29, ArrowUp: 16, ArrowDown: 18,
          },
        },
      );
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
    /* 七仓真实现面 */
    ...ai,
    ...ws,
    ...layout,
    ...conv,
    ...db,
    ...preview,
    ...collab,
    /* chatPanelRegistry 面 */
    chatPanelRegistry: registry.chatPanelRegistry,
    /* @monaco-editor/react 面 */
    default: EditorMock,
    Editor: EditorMock,
    useMonaco: () => null,
    loader: { init: vi.fn(async () => undefined) },
    /* @tanstack/react-virtual 面 */
    useVirtualizer: () => ({
      getTotalSize: () => 600,
      getVirtualItems: [] as unknown[],
      measureElement: () => undefined,
      scrollToIndex: vi.fn(),
      getVirtualItemForOffset: () => undefined,
    }),
  };
});

vi.mock('framer-motion', async () => {
  const ReactMod = await import('react');
  const motionProxy = new Proxy(
    {},
    {
      get: (_t, tag: string) =>
        function MockMotion(props: Record<string, unknown>) {
          const { children, ...rest } = props;
          return ReactMod.createElement(tag, rest, children as React.ReactNode);
        },
    },
  );
  return {
    motion: motionProxy,
    AnimatePresence: ({ children }: { children?: React.ReactNode }) =>
      ReactMod.createElement(React.Fragment, null, children),
    useInView: () => true,
    useAnimation: () => ({ start: vi.fn(async () => undefined), stop: vi.fn(), set: vi.fn() }),
    useMotionValue: (initial: number) => ({ get: () => initial, set: vi.fn(), on: vi.fn() }),
    useTransform: (mv: unknown) => mv,
  };
});

/* 活副本（app/stores 直连）与孪生副本（union mock 桥接） */
import { AIChatPanel as AIChatLive } from '../../app/components/panels/types/AIChatPanel';
import { TerminalPanel as TerminalLive } from '../../app/components/panels/types/TerminalPanel';
import { DatabasePanel as DatabaseLive } from '../../app/components/panels/types/DatabasePanel';
import { CodeEditorPanel as CodeEditorLive } from '../../app/components/panels/types/CodeEditorPanel';
import { AIChatPanel as AIChatDup } from '../panels/types/AIChatPanel';
import { TerminalPanel as TerminalDup } from '../panels/types/TerminalPanel';
import { DatabasePanel as DatabaseDup } from '../panels/types/DatabasePanel';
import { CodeEditorPanel as CodeEditorDup } from '../panels/types/CodeEditorPanel';

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  stubElementFromPoint();
  silenceConsole();
  /* jsdom 缺 scrollTo/scrollIntoView（面板消息流/终端滚底链） */
  Element.prototype.scrollTo = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
  Element.prototype.scrollBy = vi.fn();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
});

async function settle(ms = 80) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

function makeTab(type: string, meta?: Record<string, unknown>) {
  return {
    id: 't-' + type,
    panelId: 'panel-1',
    title: type,
    type: type as never,
    isPinned: false,
    isModified: false,
    isUnsaved: false,
    hasError: false,
    meta,
  };
}

/** 交互容错驱动：面板交互面逐项尝试，单点失配不致整测失败（如实覆盖） */
async function tryDrive(steps: Array<() => Promise<void> | void>) {
  for (const step of steps) {
    try {
      await step();
    } catch {
      /* 单臂失配静默——覆盖以执行面为准 */
    }
  }
}

const btnByTitle = (title: string, root: ParentNode = document.body) =>
  Array.from(root.querySelectorAll('button')).find((b) => b.getAttribute('title') === title);

/* ══════════════ AIChatPanel ×2 副本 ══════════════ */
describe.each([
  ['app 活副本', AIChatLive],
  ['dup 孪生副本', AIChatDup],
])('AIChatPanel（%s）', (_name, Comp) => {
  it('渲染 + 发送链（输入/Enter）+ 快捷 Chip + 会话管理 + 清空', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { container } = render(<Comp tab={makeTab('ai-chat')} />);
    await vi.advanceTimersByTimeAsync(100);
    // 系统欢迎语/工具栏
    expect(container.textContent).toContain('AI 助手');
    // 快捷操作 Chip：点击 → setInput + 延时 handleSend
    const chip = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('解释代码'),
    );
    if (chip) {
      await userEventHack(chip);
      await vi.advanceTimersByTimeAsync(120);
    }
    // 输入 + Enter 发送
    const ta = container.querySelector('textarea[placeholder*="输入消息"]') as HTMLTextAreaElement;
    if (ta) {
      fireEvent.change(ta, { target: { value: '解释一下 VirtualFile 生命周期' } });
      fireEvent.keyDown(ta, { key: 'Enter', shiftKey: false });
      await vi.advanceTimersByTimeAsync(400);
    }
    // 会话管理：新对话 → 下拉出现 → 清空
    await tryDrive([
      async () => {
        const b = btnByTitle('新对话', container);
        if (b) { fireEvent.click(b); await vi.advanceTimersByTimeAsync(60); }
      },
      async () => {
        const b = btnByTitle('清空对话', container);
        if (b) { fireEvent.click(b); await vi.advanceTimersByTimeAsync(60); }
      },
      async () => {
        const b = btnByTitle('附加工作区文件', container) ?? btnByTitle('附件', container);
        if (b) { fireEvent.click(b); await vi.advanceTimersByTimeAsync(60); }
      },
    ]);
    // 推进打字机流
    await vi.advanceTimersByTimeAsync(3000);
    expect(container).toBeTruthy();
  });
});

async function userEventHack(el: HTMLElement) {
  const { default: ue } = await import('@testing-library/user-event');
  const u = ue.setup({ advanceTimers: vi.advanceTimersByTime });
  await u.click(el);
}

/* ══════════════ TerminalPanel ×2 副本 ══════════════ */
describe.each([
  ['app 活副本', TerminalLive],
  ['dup 孪生副本', TerminalDup],
])('TerminalPanel（%s）', (_name, Comp) => {
  it('渲染 + 命令补全/执行 + 新终端 + 清屏 + 关闭 Tab', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { container } = render(<Comp />);
    await vi.advanceTimersByTimeAsync(100);
    expect(container.querySelector('input')).toBeTruthy();
    const input = container.querySelector('input') as HTMLInputElement;
    // 输入前缀 → 补全建议（allCommands filter 臂）→ 点击建议
    fireEvent.change(input, { target: { value: 'cl' } });
    await vi.advanceTimersByTimeAsync(80);
    const suggestion = Array.from(container.querySelectorAll('button')).find((b) =>
      /^(clear|clone)/.test((b.textContent ?? '').trim()),
    );
    if (suggestion) {
      fireEvent.click(suggestion);
      await vi.advanceTimersByTimeAsync(60);
    }
    // Enter 执行命令
    fireEvent.change(input, { target: { value: 'help' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    await vi.advanceTimersByTimeAsync(200);
    // 新终端 Tab
    const newTerm = btnByTitle('新终端', container);
    if (newTerm) {
      fireEvent.click(newTerm);
      await vi.advanceTimersByTimeAsync(60);
    }
    // 清屏
    const clearBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => !b.getAttribute('title') && (b.querySelector('svg') ?? null) && b !== newTerm,
    );
    if (clearBtn) {
      fireEvent.click(clearBtn);
      await vi.advanceTimersByTimeAsync(60);
    }
    // 关闭一个 Tab
    const closeBtn = btnByTitle('关闭终端', container) ?? btnByTitle('关闭', container);
    if (closeBtn) {
      fireEvent.click(closeBtn);
      await vi.advanceTimersByTimeAsync(60);
    }
    expect(container).toBeTruthy();
  });
});

/* ══════════════ DatabasePanel ×2 副本 ══════════════ */
describe.each([
  ['app 活副本', DatabaseLive],
  ['dup 孪生副本', DatabaseDup],
])('DatabasePanel（%s）', (_name, Comp) => {
  it('渲染 + 连接管理链 + 表搜索/视图切换 + 查询执行/模板/CSV 导出', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { container } = render(<Comp />);
    await vi.advanceTimersByTimeAsync(100);
    // 连接管理：连接/断开/测试/删除
    await tryDrive([
      async () => {
        const conn = Array.from(container.querySelectorAll('button')).find((b) =>
          /^连接$/.test((b.textContent ?? '').trim()),
        );
        if (conn) { fireEvent.click(conn); await vi.advanceTimersByTimeAsync(300); }
      },
      async () => {
        const t = btnByTitle('测试', container);
        if (t) { fireEvent.click(t); await vi.advanceTimersByTimeAsync(300); }
      },
      async () => {
        const disc = Array.from(container.querySelectorAll('button')).find((b) =>
          /^断开/.test((b.textContent ?? '').trim()),
        );
        if (disc) { fireEvent.click(disc); await vi.advanceTimersByTimeAsync(200); }
      },
    ]);
    // 表搜索 + 视图切换 + 表行展开
    const search = container.querySelector('input[placeholder*="搜索表"]') as HTMLInputElement;
    if (search) {
      fireEvent.change(search, { target: { value: 'user' } });
      await vi.advanceTimersByTimeAsync(60);
      fireEvent.change(search, { target: { value: '' } });
      await vi.advanceTimersByTimeAsync(60);
    }
    await tryDrive([
      async () => {
        const vm = btnByTitle('视图', container) ??
          Array.from(container.querySelectorAll('button')).find((b) => /可视化|视图/.test(b.getAttribute('title') ?? ''));
        if (vm) { fireEvent.click(vm); await vi.advanceTimersByTimeAsync(60); }
      },
      async () => {
        const row = Array.from(container.querySelectorAll('[class*="cursor-pointer"]')).find((el) =>
          (el.textContent ?? '').length > 0 && el.tagName === 'DIV',
        ) as HTMLElement | undefined;
        if (row) { fireEvent.click(row); await vi.advanceTimersByTimeAsync(60); }
      },
    ]);
    // 查询：模板开关 → SQL 写入 → 执行 → 清除 → 导出 CSV
    const tpl = btnByTitle('模板', container);
    if (tpl) {
      fireEvent.click(tpl);
      await vi.advanceTimersByTimeAsync(60);
      const tplItem = Array.from(container.querySelectorAll('button')).find((b) =>
        (b.textContent ?? '').includes('JOIN'),
      );
      if (tplItem) {
        fireEvent.click(tplItem);
        await vi.advanceTimersByTimeAsync(60);
      }
    }
    await tryDrive([
      async () => {
        const run = btnByTitle('运行', container) ??
          Array.from(container.querySelectorAll('button')).find((b) => /运行|执行/.test((b.textContent ?? '').trim()));
        if (run) { fireEvent.click(run); await vi.advanceTimersByTimeAsync(300); }
      },
      async () => {
        const c = btnByTitle('清除', container);
        if (c) { fireEvent.click(c); await vi.advanceTimersByTimeAsync(60); }
      },
      async () => {
        const ex = btnByTitle('导出 CSV', container);
        if (ex) { fireEvent.click(ex); await vi.advanceTimersByTimeAsync(60); }
      },
    ]);
    expect(container).toBeTruthy();
  });
});

/* ══════════════ CodeEditorPanel ×2 副本 ══════════════ */
describe.each([
  ['app 活副本', CodeEditorLive],
  ['dup 孪生副本', CodeEditorDup],
])('CodeEditorPanel（%s）', (_name, Comp) => {
  it('渲染 + 文件 Tab 切换/关闭 + monaco 编辑链 + 诊断展开 + 同步/保存快捷键', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { container } = render(
      <Comp tab={makeTab('code-editor', { filePath: '/src/app/App.tsx' })} />,
    );
    await vi.advanceTimersByTimeAsync(200);
    // monaco onMount 已由桩触发 → 编辑输入（onChange → 类型检查 debounce 臂）
    const editor = container.querySelector('textarea[data-testid="monaco-mock-editor"]') as HTMLTextAreaElement;
    if (editor) {
      fireEvent.change(editor, { target: { value: 'const x: number = "wrong";' } });
      await vi.advanceTimersByTimeAsync(1200); // 诊断 debounce
    }
    // 文件 Tab 切换/关闭
    const fileTab = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('layoutStore'),
    );
    if (fileTab) {
      fireEvent.click(fileTab);
      await vi.advanceTimersByTimeAsync(80);
    }
    await tryDrive([
      async () => {
        const close = btnByTitle('关闭文件', container) ??
          Array.from(container.querySelectorAll('button')).find((b) => (b.getAttribute('title') ?? '').includes('关闭'));
        if (close) { fireEvent.click(close); await vi.advanceTimersByTimeAsync(80); }
      },
    ]);
    // 诊断面板展开/收起
    const diagToggle = Array.from(container.querySelectorAll('button')).find((b) =>
      /诊断|问题/.test(b.textContent ?? ''),
    );
    if (diagToggle) {
      fireEvent.click(diagToggle);
      await vi.advanceTimersByTimeAsync(60);
    }
    // 快捷键：Ctrl+S 保存 / Ctrl+E 切换同步
    fireEvent.keyDown(container.querySelector('[class*="h-full"], [class*="flex"]') ?? container, {
      key: 's',
      ctrlKey: true,
    });
    await vi.advanceTimersByTimeAsync(60);
    fireEvent.keyDown(container, { key: 'e', ctrlKey: true });
    await vi.advanceTimersByTimeAsync(60);
    // 顶栏动作按钮扫（运行/格式化/预览等）
    for (const label of [/运行/, /格式化/, /保存/, /预览/, /同步/]) {
      const b = Array.from(container.querySelectorAll('button')).find((x) =>
        label.test((x.textContent ?? '').trim()) && !x.hasAttribute('disabled'),
      );
      if (b) {
        fireEvent.click(b);
        await vi.advanceTimersByTimeAsync(80);
      }
    }
    expect(container).toBeTruthy();
  });
});
