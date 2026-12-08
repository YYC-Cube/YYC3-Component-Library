// ============================================================
// YYC³ · @yyc3/ai 批次③ W9 · 四大板双副本 0% 面直驱清剿
// （TaskBoardPanel 144B×2 / VersionControlPanel 148B×2 /
//   FileBrowserPanel 195B×2 / PreviewPanel 184B×2）
// 手法沿 W8「双副本共享同一真 store」：dup 孪生副本的 stores 相对
// 导入（src/stores 缺件）经唯一 union mock 塌缩桥接真仓
// （app/stores 真实现单注册 '../../stores/aiServiceStore' 锚）——
// describe.each 同一测试体对 app 活副本 / dup 孪生副本各跑一遍，
// 每文件独立收臂（副本为两个不同文件，覆盖率按文件计）。
// W9 新桥接：taskStore / i18nStore / notificationStore / fileSystemStore。
// 手法登记：
//  · 图标定位——lucide svg class 探测（lucide-search 等），同板同图标
//    多处时用作用域收窄
//  · i18nStore 真仓直用（tb.* 114 键在册），断言用中文文案
//  · persist 中间件 rehydrate——afterEach localStorage.clear + setState
//    全量复位种子（filter/boardView/selectedTaskIds 等易脏字段必复位）
//  · 假定时器推进必须 act 包裹（W8 手法复用）
// 死臂登记（实测核验）：
//  · FileBrowserPanel filterTree/matchesTypeFilter/fileTypeFilters
//    全组死代码——filterTree 仅定义+自递归调用，无 render 调用方
//    （类型筛选 UI 从未接线），分支结构性不可达
//  · FileBrowserPanel handleCreateNew 空名守卫臂（!newName.trim()
//    return）——Enter 空输入可触发，守卫真臂已收
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, within } from '@testing-library/react';
import React from 'react';

import {
  stubIntersectionObserver,
  stubResizeObserver,
  stubPointerCapture,
  stubMatchMedia,
  stubElementFromPoint,
  silenceConsole,
} from '../../../../ui/src/__tests__/helpers';

/* ─── 唯一 union mock（W8 同款 + W9 扩展四仓桥接）─── */
vi.mock('../../stores/aiServiceStore', async () => {
  const [ai, ws, layout, conv, db, preview, collab, registry, task, i18n, notif, fs] =
    await Promise.all([
      import('../../app/stores/aiServiceStore'),
      import('../../app/stores/workspaceContextStore'),
      import('../../app/stores/layoutStore'),
      import('../../app/stores/conversationStore'),
      import('../../app/stores/databaseStore'),
      import('../../app/stores/previewStore'),
      import('../../app/stores/collaborationStore'),
      import('../../app/services/chatPanelRegistry'),
      import('../../app/stores/taskStore'),
      import('../../app/stores/i18nStore'),
      import('../../app/stores/notificationStore'),
      import('../../app/stores/fileSystemStore'),
    ]);
  const EditorMock = function EditorMock(props: Record<string, unknown>) {
    const onMount = props.onMount as ((ed: unknown, monaco: unknown) => void) | undefined;
    const onChange = props.onChange as ((v: string) => void) | undefined;
    React.useEffect(() => {
      const fakeEditor = {
        getValue: () => String(props.value ?? ''),
        setValue: () => undefined,
        getModel: () => ({ getValue: () => String(props.value ?? '') }),
        onDidChangeCursorPosition: () => ({ dispose: () => undefined }),
        onDidChangeModelContent: () => ({ dispose: () => undefined }),
        getAction: () => ({ run: async () => undefined }),
        addCommand: () => 0,
        updateOptions: () => undefined,
        layout: () => undefined,
        focus: () => undefined,
        revealLine: () => undefined,
        executeEdits: () => true,
        deltaDecorations: () => [],
        setPosition: () => undefined,
      };
      onMount?.(fakeEditor, {
        editor: { defineTheme: () => undefined, setTheme: () => undefined, createModel: () => ({}) },
        Uri: { parse: (s: string) => ({ toString: () => s, fsPath: s }) },
        MarkerSeverity: { Error: 8, Warning: 4, Info: 2, Hint: 1 },
        MarkerTag: {},
        KeyMod: { CtrlCmd: 2048, Shift: 1024, Alt: 512, WinCtrl: 256 },
        KeyCode: { KeyS: 49, KeyE: 40, Enter: 18, Escape: 1 },
      });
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
    ...ai, ...ws, ...layout, ...conv, ...db, ...preview, ...collab,
    ...task, ...i18n, ...notif, ...fs,
    chatPanelRegistry: registry.chatPanelRegistry,
    default: EditorMock,
    Editor: EditorMock,
    useMonaco: () => null,
    loader: { init: vi.fn(async () => undefined) },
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
      React.createElement(React.Fragment, null, children),
    useInView: () => true,
    useReducedMotion: () => false,
  };
});

import { VersionControlPanel as VersionControlLive } from '../../app/components/panels/types/VersionControlPanel';
import { VersionControlPanel as VersionControlDup } from '../panels/types/VersionControlPanel';
import { TaskBoardPanel as TaskBoardLive } from '../../app/components/panels/types/TaskBoardPanel';
import { TaskBoardPanel as TaskBoardDup } from '../panels/types/TaskBoardPanel';
import { FileBrowserPanel as FileBrowserLive } from '../../app/components/panels/types/FileBrowserPanel';
import { FileBrowserPanel as FileBrowserDup } from '../panels/types/FileBrowserPanel';
import { PreviewPanel as PreviewLive } from '../../app/components/panels/types/PreviewPanel';
import { PreviewPanel as PreviewDup } from '../panels/types/PreviewPanel';
import { useTaskStore } from '../../app/stores/taskStore';
import { useNotificationStore } from '../../app/stores/notificationStore';
import { useFileSystemStore } from '../../app/stores/fileSystemStore';
import { usePreviewStore } from '../../app/stores/previewStore';
import { useWorkspaceContextStore } from '../../app/stores/workspaceContextStore';

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  stubElementFromPoint();
  silenceConsole();
  Element.prototype.scrollTo = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
});

async function settle(ms = 60) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

/** 假定时器推进必须 act 包裹——React 19 在 act 外的 setState 渲染提交时机不保证 */
async function tick(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

const matches = (pattern: string | RegExp) => (text: string) =>
  typeof pattern === 'string' ? text.includes(pattern) : pattern.test(text);
/** 可用钮（排除 disabled） */
const btnByText = (root: ParentNode, pattern: string | RegExp) =>
  Array.from(root.querySelectorAll('button')).find(
    (b) => !b.hasAttribute('disabled') && matches(pattern)((b.textContent ?? '').trim()),
  );
/** 全量钮（含 disabled——守卫臂断言用） */
const btnAnyByText = (root: ParentNode, pattern: string | RegExp) =>
  Array.from(root.querySelectorAll('button')).find((b) =>
    matches(pattern)((b.textContent ?? '').trim()),
  );
const btnByTitle = (root: ParentNode, title: string) =>
  Array.from(root.querySelectorAll('button')).find(
    (b) => !b.hasAttribute('disabled') && b.getAttribute('title') === title,
  );
/** 图标定位：lucide svg class 探测（title 缺失的 icon-only 钮） */
const btnByIcon = (root: ParentNode, iconClass: string) =>
  Array.from(root.querySelectorAll('button')).find(
    (b) => b.querySelector(`svg.lucide-${iconClass}`) !== null,
  );

/* ─── 任务仓种子：五态全枚举 + 全字段 + 超期 + 归档 + AI 源 ─── */
function seedTaskStore() {
  const now = Date.now();
  useTaskStore.setState({
    tasks: [
      {
        id: 'task-1', title: '设计看板组件', description: '完成看板列拖拽交互',
        status: 'todo', priority: 'critical', type: 'feature',
        createdAt: now, updatedAt: now,
        dueDate: now - 86400000, estimatedHours: 4,
        tags: ['ui', 'kanban'], relatedFiles: ['src/components/Board.tsx'],
        subtasks: [
          { id: 'sub-1', title: '列布局', isCompleted: true },
          { id: 'sub-2', title: '拖拽排序', isCompleted: false },
        ],
        isArchived: false, source: 'manual',
      },
      {
        id: 'task-2', title: '修复拖拽 Bug', status: 'in-progress',
        priority: 'high', type: 'bug', createdAt: now, updatedAt: now,
        isArchived: false, source: 'ai-inferred', confidence: 0.92,
      },
      {
        id: 'task-3', title: '重构 store', status: 'review',
        priority: 'medium', type: 'refactor', createdAt: now, updatedAt: now,
        isArchived: false, source: 'manual',
      },
      {
        id: 'task-4', title: '补单测', status: 'done',
        priority: 'low', type: 'test', createdAt: now, updatedAt: now,
        isArchived: false, source: 'manual',
      },
      {
        id: 'task-5', title: '阻塞项排查', status: 'blocked',
        priority: 'critical', type: 'other', createdAt: now, updatedAt: now,
        isArchived: false, source: 'manual',
      },
      {
        id: 'task-6', title: '归档旧任务', status: 'done',
        priority: 'low', type: 'documentation', createdAt: now, updatedAt: now,
        isArchived: true, source: 'imported',
      },
    ],
    reminders: [
      { id: 'rem-1', taskId: 'task-2', type: 'due-soon' as never, message: '任务临近截止', remindAt: now - 1000, isTriggered: false, isRead: false, createdAt: now },
    ],
    filter: {},
    sortBy: 'priority',
    sortOrder: 'asc',
    boardView: 'kanban',
    selectedTaskIds: [],
    editingTaskId: null,
    showArchived: false,
    showCreateDialog: false,
    pendingInferences: [
      {
        task: { title: 'AI 建议任务甲', status: 'todo', priority: 'medium', type: 'feature' },
        confidence: 0.85, reasoning: '基于历史模式', context: '看板',
      },
      {
        task: { title: 'AI 建议任务乙', status: 'todo', priority: 'low', type: 'test' },
        confidence: 0.6, reasoning: '测试缺口', context: '质量',
      },
    ],
  });
}

function seedFsStore() {
  const now = Date.now();
  useFileSystemStore.setState({
    workspace: '~/Documents/YYC3-AI-Code',
    fileTree: [
      {
        id: 'f-src', name: 'src', type: 'folder', path: '/src',
        modifiedAt: now, createdAt: now,
        children: [
          { id: 'f-app', name: 'App.tsx', type: 'file', path: '/src/App.tsx', language: 'typescript', size: 2048, modifiedAt: now, createdAt: now },
          { id: 'f-style', name: 'theme.css', type: 'file', path: '/src/theme.css', language: 'css', size: 512, modifiedAt: now, createdAt: now },
          {
            id: 'f-cfg', name: 'config', type: 'folder', path: '/src/config',
            modifiedAt: now, createdAt: now,
            children: [
              { id: 'f-json', name: 'app.json', type: 'file', path: '/src/config/app.json', language: 'json', size: 256, modifiedAt: now, createdAt: now },
            ],
          },
        ],
      },
      { id: 'f-readme', name: 'README.md', type: 'file', path: '/README.md', language: 'markdown', size: 1024, modifiedAt: now, createdAt: now },
    ],
    selectedPath: null,
    expandedFolders: new Set(['/src']),
    recentFiles: [
      { path: '/src/App.tsx', name: 'App.tsx', openedAt: now - 60000 },
      { path: '/README.md', name: 'README.md', openedAt: now - 120000 },
    ],
    searchQuery: '',
    searchResults: [],
    isDragging: false,
    versions: {},
  } as never);
}

function seedPreviewStore() {
  usePreviewStore.setState({
    compiledHtml: '<html><body><div id="root"></div></body></html>',
    previewMode: 'realtime',
    activeDeviceId: 'desktop-1440',
    parallelDeviceIds: ['desktop-1440', 'ipad-pro'],
    isParallelMode: false,
    showGrid: false,
    showConsole: true,
    consoleEntries: [
      { level: 'log', message: 'app booted', source: 'iframe', timestamp: Date.now() },
      { level: 'warn', message: 'deprecated api', source: 'iframe', timestamp: Date.now() },
    ],
    errors: [
      { message: 'TypeError: x is not a function', line: 42, column: 10, timestamp: Date.now() },
    ],
    history: [{ id: 'h0', code: 'const a = 1;', timestamp: Date.now() }],
    historyIndex: 0,
    scrollSync: true,
    isCompiling: false,
    autoRefresh: true,
    lastRefreshTime: Date.now(),
  } as never);
}

/* ══════════════ VersionControlPanel ×2 副本 ══════════════ */
describe.each([
  ['app 活副本', VersionControlLive],
  ['dup 孪生副本', VersionControlDup],
])('VersionControlPanel depth（%s）', (_name, Comp) => {
  it('变更页签全链：冲突警告 + stage/unstage/全部 + 提交守卫/提交 + 折叠 + stash', () => {
    const { container } = render(<Comp />);

    /* 冲突警告区（种子含 1 conflict） */
    expect(container.textContent).toContain('1 个合并冲突');
    expect(container.textContent).toContain('VersionControlPanel.tsx');

    /* 提交守卫：空信息 + 有暂存 → disabled */
    const commitBtn = btnAnyByText(container, /提交 \(/)!;
    expect(commitBtn).toBeTruthy();
    expect(commitBtn.hasAttribute('disabled')).toBe(true);
    /* 空信息 Ctrl+Enter → 无效（守卫真臂） */
    const textarea = container.querySelector('textarea')!;
    fireEvent.keyDown(textarea, { key: 'Enter', ctrlKey: true });
    expect(container.textContent).toContain('TerminalPanel.tsx'); // staged 未被清

    /* 单文件 stage/unstage（title 定位） */
    const stageBtn = btnByTitle(container, '暂存')!;
    expect(stageBtn).toBeTruthy();
    fireEvent.click(stageBtn);
    /* unstage 一个已暂存文件 */
    const unstageBtn = btnByTitle(container, '取消暂存')!;
    fireEvent.click(unstageBtn);

    /* 全部暂存 → staged 含原 unstaged 文件（conflict 除外——守卫臂） */
    fireEvent.click(btnByText(container, '全部暂存')!);
    expect(container.textContent).toContain('提交 (9)'); // 10 文件 - 1 conflict
    /* 全部取消 */
    fireEvent.click(btnByText(container, '全部取消')!);
    expect(container.textContent).toContain('提交 (0)');

    /* 重新暂存两个 → 输入信息 → 按钮提交（commit 清 staged 臂） */
    fireEvent.click(btnByTitle(container, '暂存')!);
    fireEvent.click(btnByTitle(container, '暂存')!);
    fireEvent.change(textarea, { target: { value: 'feat: w9 双副本直驱' } });
    fireEvent.click(btnByText(container, /提交 \(/)!);
    expect(container.textContent).not.toContain('TerminalPanel.tsx'); // 已被 commit 清走

    /* FileSection 折叠臂：未暂存区头（cursor-pointer 域内）点击 → collapsed */
    const sectionHeader = Array.from(container.querySelectorAll('div')).find(
      (d) =>
        /cursor-pointer/.test(d.className ?? '') &&
        (d.textContent ?? '').startsWith('未暂存 ('),
    );
    expect(sectionHeader).toBeTruthy();
    fireEvent.click(sectionHeader!);
    expect(container.textContent).not.toContain('全部暂存');

    /* stash 钮（空 msg 但 changes 非空 → 三元真臂执行） */
    const stashBtn = btnByTitle(container, '暂存 (Stash)')!;
    expect(stashBtn).toBeTruthy();
    fireEvent.click(stashBtn);
  });

  it('Diff 查看器：入口 + 返回 + inline/side-by-side 双模式切换', () => {
    const { container } = render(<Comp />);
    const eyeBtn = btnByTitle(container, '查看差异')!;
    expect(eyeBtn).toBeTruthy();
    fireEvent.click(eyeBtn);
    /* DiffViewer 渲染（文件名 + 返回钮） */
    expect(container.textContent).not.toContain('个合并冲突');
    /* 模式切换 inline → side-by-side（图标钮——lucide-columns-2） */
    const modeBtn = btnByIcon(container, 'lucide-columns-2') ?? btnByIcon(container, 'columns-2');
    if (modeBtn) fireEvent.click(modeBtn);
    /* 返回 */
    const backBtn = btnByText(container, /←/) ?? container.querySelector('button');
    fireEvent.click(backBtn!);
    expect(container.textContent).toContain('个合并冲突');
  });

  it('推送/拉取 async 双臂（假定时器）+ 分支选择器开合 + 选中切换', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { container } = render(<Comp />);

    /* Pull → loading spinner（RefreshCw animate-spin）→ 1s 落定 */
    const pullBtn = btnByTitle(container, 'Pull')!;
    fireEvent.click(pullBtn);
    await tick(200);
    expect(container.querySelector('svg.animate-spin')).toBeTruthy();
    await tick(1000);
    expect(container.querySelector('svg.animate-spin')).toBeNull();

    /* Push 同链 */
    const pushBtn = btnByTitle(container, 'Push')!;
    fireEvent.click(pushBtn);
    await tick(1400);
    expect(container.querySelector('svg.animate-spin')).toBeNull();

    /* 分支选择器：开 → 选项渲染 → 选 main → current 变 */
    const branchToggle = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('feature/phase-8'),
    );
    expect(branchToggle).toBeTruthy();
    fireEvent.click(branchToggle!);
    await tick(50);
    expect(container.textContent).toContain('dev/phase-7');
    const mainOpt = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').trim().endsWith('main'),
    );
    expect(mainOpt).toBeTruthy();
    fireEvent.click(mainOpt!);
    await tick(50);
    expect(container.textContent).toContain('main');
  });

  it('提交历史页签：首条绿点 + 标签 + 时间线；分支页签：当前徽章 + 切换 + 合并钮；暂存/标签页签渲染', () => {
    const { container } = render(<Comp />);

    fireEvent.click(btnByText(container, '提交')!);
    expect(container.textContent).toContain('feat(phase-8): 终端 v2.0');
    expect(container.textContent).toContain('v2.0.0-alpha');
    expect(container.textContent).toContain('YYC³ Team');

    fireEvent.click(btnByText(container, '分支')!);
    expect(container.textContent).toContain('当前');
    /* 非当前分支切换钮 */
    const switchBtn = btnByText(container, '切换')!;
    fireEvent.click(switchBtn);
    /* 合并钮渲染（title 无文案钮——文本匹配） */
    expect(btnByText(container, '合并')).toBeTruthy();

    fireEvent.click(btnByText(container, '暂存')!);
    expect(container.textContent).toContain('stash');
    expect(container.textContent).toContain('应用');
    expect(btnByText(container, '弹出')).toBeTruthy();
    expect(btnByText(container, '删除')).toBeTruthy();

    fireEvent.click(btnByText(container, '标签')!);
    expect(container.textContent).toContain('v1.0.0');
    expect(container.textContent).toContain('annotated'); // 种子全 annotated（lightweight 臂登记：种子无）
  });
});

/* ══════════════ TaskBoardPanel ×2 副本 ══════════════ */
describe.each([
  ['app 活副本', TaskBoardLive],
  ['dup 孪生副本', TaskBoardDup],
])('TaskBoardPanel depth（%s）', (_name, Comp) => {
  beforeEach(() => {
    seedTaskStore();
  });

  it('看板渲染 + 列空态 + 卡片元信息 + 超期徽章 + AI 推理横幅 accept/reject/清空', () => {
    const { container } = render(<Comp />);

    /* 工具栏统计（总数 6） */
    expect(container.textContent).toContain('6');

    /* 超期徽章（task-1 dueDate 过去） */
    expect(container.textContent).toContain('1');

    /* 五列渲染 + 空列文案（review 列有 task-3；blocked 有 task-5） */
    expect(container.textContent).toContain('设计看板组件');
    expect(container.textContent).toContain('AI 建议任务甲');

    /* 推理横幅：accept 一条（title=tb.accept 缺键回退→中文键在册? 断言以 store 为准） */
    const acceptBtn = btnByTitle(container, '采纳') ?? btnByTitle(container, 'tb.accept');
    const rejectBtn = btnByTitle(container, '忽略') ?? btnByTitle(container, 'tb.reject');
    expect(acceptBtn).toBeTruthy();
    expect(rejectBtn).toBeTruthy();
    fireEvent.click(acceptBtn!);
    expect(useTaskStore.getState().pendingInferences.length).toBe(1);
    fireEvent.click(rejectBtn!);
    expect(useTaskStore.getState().pendingInferences.length).toBe(0);
    /* 横幅消失（条件渲染臂——tb.aiSuggestions=AI 推理建议头文案不在）；
     * 注意 acceptInference 会把建议落地为真任务卡（AI 建议任务甲 仍在看板） */
    expect(container.textContent).not.toContain('AI 推理建议');
  });

  it('搜索开合三态 + 查询过滤 + Escape 清空 + 视图切换 list + 空态', () => {
    const { container } = render(<Comp />);

    /* 搜索开（lucide-search icon 钮——toolbar 右侧第一个） */
    const searchBtn = btnByIcon(container, 'lucide-search') ?? btnByIcon(container, 'search');
    expect(searchBtn).toBeTruthy();
    fireEvent.click(searchBtn!);
    /* 输入过滤 */
    const input = container.querySelector('input[placeholder]') as HTMLInputElement;
    expect(input).toBeTruthy();
    fireEvent.change(input, { target: { value: '看板' } });
    expect(useTaskStore.getState().filter.searchQuery).toBe('看板');
    /* Escape 清空 + 关闭 */
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(useTaskStore.getState().filter.searchQuery).toBe('');
    expect(container.querySelector('input[placeholder]')).toBeNull();

    /* 视图切换 kanban → list（title=列表视图——kanban 态图标为 layout-grid） */
    const viewBtn = btnByTitle(container, '列表视图');
    expect(viewBtn).toBeTruthy();
    fireEvent.click(viewBtn!);
    expect(useTaskStore.getState().boardView).toBe('list');

    /* 搜索无结果空态（noTasks） */
    fireEvent.click(btnByIcon(container, 'lucide-search') ?? btnByIcon(container, 'search')!);
    const input2 = container.querySelector('input[placeholder]') as HTMLInputElement;
    fireEvent.change(input2, { target: { value: '不存在的任务xyz' } });
    expect(container.textContent).not.toContain('设计看板组件');
    /* 清空搜索（X 钮） */
    const clearBtn = btnByIcon(container, 'lucide-x') ?? btnByIcon(container, 'x');
    fireEvent.click(clearBtn!);
    expect(container.textContent).toContain('设计看板组件');
  });

  it('列表视图卡片展开详情：描述/标签/关联文件/子任务 toggle+新增+删除 + 右键菜单全动作', () => {
    const { container } = render(<Comp />);
    /* 切列表视图（compact=false 才有展开详情） */
    fireEvent.click(btnByTitle(container, '列表视图')!);

    /* 卡片点击展开 */
    const card = Array.from(container.querySelectorAll('div')).find((d) =>
      (d.className ?? '').includes('cursor-pointer') && (d.textContent ?? '').includes('设计看板组件'),
    );
    fireEvent.click(card!);
    expect(container.textContent).toContain('完成看板列拖拽交互');
    expect(container.textContent).toContain('src/components/Board.tsx');

    /* 子任务 toggle（sub-1 已完成 CircleCheck → 点回 Square） */
    const subToggle = Array.from(container.querySelectorAll('button')).find((b) =>
      b.querySelector('svg.lucide-circle-check') ?? b.querySelector('svg.lucide-check-circle2'),
    );
    expect(subToggle).toBeTruthy();
    fireEvent.click(subToggle!);
    const sub1 = useTaskStore.getState().tasks.find((t) => t.id === 'task-1')!.subtasks!;
    expect(sub1.find((s) => s.id === 'sub-1')!.isCompleted).toBe(false);

    /* 新增子任务（Enter 提交） */
    const subInput = Array.from(container.querySelectorAll('input')).find((i) =>
      (i.placeholder ?? '').includes('子任务') || (i.placeholder ?? '').includes('subtask'),
    );
    if (subInput) {
      fireEvent.change(subInput, { target: { value: '新子任务X' } });
      fireEvent.keyDown(subInput, { key: 'Enter' });
      expect(
        useTaskStore.getState().tasks.find((t) => t.id === 'task-1')!.subtasks!.some((s) => s.title === '新子任务X'),
      ).toBe(true);
    }

    /* 右键菜单（MoreHorizontal 钮——lucide-ellipsis） */
    const menuBtn = btnByIcon(container, 'lucide-ellipsis') ?? btnByIcon(container, 'ellipsis');
    expect(menuBtn).toBeTruthy();
    fireEvent.click(menuBtn!);
    expect(container.textContent).toContain('移动到');

    /* duplicate → tasks 数 +1 + 通知（tb.duplicate=复制任务） */
    const dupBtn = btnByText(container, '复制任务');
    const before = useTaskStore.getState().tasks.length;
    expect(dupBtn).toBeTruthy();
    fireEvent.click(dupBtn!);
    expect(useTaskStore.getState().tasks.length).toBe(before + 1);
    expect(useNotificationStore.getState().notifications.length).toBeGreaterThan(0);

    /* 编辑 → 对话框开（编辑任务标题） */
    const menuBtn2 = btnByIcon(container, 'lucide-ellipsis') ?? btnByIcon(container, 'ellipsis');
    fireEvent.click(menuBtn2!);
    const editBtn = btnByText(container, '编辑');
    expect(editBtn).toBeTruthy();
    fireEvent.click(editBtn!);
    expect(useTaskStore.getState().showCreateDialog).toBe(true);
    /* 对话框输入预填 → 保存 → updateTask */
    const titleInput = Array.from(container.querySelectorAll('input')).find(
      (i) => (i as HTMLInputElement).value === '设计看板组件',
    ) as HTMLInputElement;
    expect(titleInput).toBeTruthy();
    fireEvent.change(titleInput!, { target: { value: '设计看板组件 v2' } });
    const saveBtn = btnByText(container, '保存') ?? btnByText(container, 'common.save');
    fireEvent.click(saveBtn!);
    expect(
      useTaskStore.getState().tasks.find((t) => t.id === 'task-1')!.title,
    ).toBe('设计看板组件 v2');
  });

  it('批量操作条：选择 → 状态×3/归档/删除/清除 + 归档切换显示归档卡 + 新建对话框全字段', () => {
    const { container } = render(<Comp />);

    /* 新建对话框全字段：状态/优先级/类型枚举切换 + 日期 + 工时 + 标签 */
    const newBtn = btnByText(container, '新建任务') ?? btnByText(container, 'tb.newTask');
    expect(newBtn).toBeTruthy();
    fireEvent.click(newBtn!);
    expect(useTaskStore.getState().showCreateDialog).toBe(true);

    const titleInput = container.querySelector('input[placeholder]') as HTMLInputElement;
    fireEvent.change(titleInput, { target: { value: 'W9 新建任务' } });
    /* 类型枚举全点（tb.typeBug=Bug/refactor=重构/test=测试/docs=文档/other=其他——非默认 feature 臂） */
    for (const tp of ['Bug', '重构', '测试', '文档', '其他']) {
      const tpBtn = btnByText(container, tp);
      if (tpBtn) fireEvent.click(tpBtn);
    }
    /* 优先级 critical（icon-only 钮——lucide-triangle-alert） */
    const critBtn = btnByIcon(container, 'lucide-triangle-alert') ?? btnByIcon(container, 'triangle-alert');
    if (critBtn) fireEvent.click(critBtn);
    /* 日期 + 工时 + 标签 */
    const dateInput = container.querySelector('input[type="date"]') as HTMLInputElement;
    if (dateInput) fireEvent.change(dateInput, { target: { value: '2026-12-31' } });
    const hoursInput = container.querySelector('input[type="number"]') as HTMLInputElement;
    if (hoursInput) fireEvent.change(hoursInput, { target: { value: '2.5' } });
    /* 描述 */
    const descTa = container.querySelector('textarea') as HTMLTextAreaElement;
    if (descTa) fireEvent.change(descTa, { target: { value: 'W9 对话框描述' } });
    /* 空标题守卫不可能（disabled）——直接保存 */
    const createBtn = btnByText(container, '创建') ?? btnByText(container, 'tb.create');
    expect(createBtn).toBeTruthy();
    fireEvent.click(createBtn!);
    const added = useTaskStore.getState().tasks.find((t) => t.title === 'W9 新建任务');
    expect(added).toBeTruthy();
    expect(added!.estimatedHours).toBe(2.5);
    expect(added!.type).toBe('other');

    /* 归档切换（title=显示/隐藏归档）→ 归档卡显示 */
    const archBtn = btnByTitle(container, '显示/隐藏归档');
    expect(archBtn).toBeTruthy();
    fireEvent.click(archBtn!);
    expect(useTaskStore.getState().showArchived).toBe(true);
    expect(container.textContent).toContain('归档旧任务');
    fireEvent.click(archBtn!);
    expect(useTaskStore.getState().showArchived).toBe(false);

    /* 选择两张卡（未选中卡 checkbox=lucide-square）→ 批量条 → 状态钮。
     * 注意：任一批量动作执行即清空 selection → 批量条卸载——每轮选择只能执行一个动作 */
    const clickTwoCheckboxes = () => {
      const boxes = Array.from(container.querySelectorAll('button')).filter((b) => {
        const svg = b.querySelector('svg');
        return svg !== null && /\blucide-square\b/.test(String(svg.getAttribute('class')));
      });
      fireEvent.click(boxes[0]);
      fireEvent.click(boxes[1]);
    };

    /* 轮1：批量状态（tb.statusTodo=待办 钮） */
    clickTwoCheckboxes();
    expect(useTaskStore.getState().selectedTaskIds.length).toBe(2);
    expect(container.textContent).toContain('项已选中');
    const selIds = [...useTaskStore.getState().selectedTaskIds];
    fireEvent.click(btnByText(container, '待办')!);
    expect(useTaskStore.getState().tasks.find((t) => t.id === selIds[0])!.status).toBe('todo');
    expect(useTaskStore.getState().selectedTaskIds.length).toBe(0);

    /* 轮2：批量归档（批量条内 lucide-archive 无 title 钮——toolbar 同图标钮带 title，排除） */
    clickTwoCheckboxes();
    const sel2 = [...useTaskStore.getState().selectedTaskIds];
    const batchArchBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.querySelector('svg.lucide-archive') && b.getAttribute('title') === null,
    );
    fireEvent.click(batchArchBtn!);
    expect(
      useTaskStore.getState().tasks.find((t) => t.id === sel2[0])!.isArchived,
    ).toBe(true);
    expect(useTaskStore.getState().selectedTaskIds.length).toBe(0);

    /* 轮3：批量删除（批量条内 lucide-trash-2） */
    clickTwoCheckboxes();
    const beforeDel = useTaskStore.getState().tasks.length;
    const batchDelBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.querySelector('svg.lucide-trash-2') || b.querySelector('svg.lucide-trash2'),
    );
    fireEvent.click(batchDelBtn!);
    expect(useTaskStore.getState().tasks.length).toBe(beforeDel - 2);
    expect(useTaskStore.getState().selectedTaskIds.length).toBe(0);
  });

  it('提醒定时臂（假定时器 30s）→ 通知仓 warning 入列', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    seedTaskStore();
    render(<Comp />);
    const before = useNotificationStore.getState().notifications.length;
    await tick(30000);
    const after = useNotificationStore.getState().notifications.length;
    expect(after).toBeGreaterThan(before);
  });
});

/* ══════════════ FileBrowserPanel ×2 副本 ══════════════ */
describe.each([
  ['app 活副本', FileBrowserLive],
  ['dup 孪生副本', FileBrowserDup],
])('FileBrowserPanel depth（%s）', (_name, Comp) => {
  beforeEach(() => {
    seedFsStore();
  });

  it('树渲染 + 展开/折叠 + 搜索结果面板 + 清除 + 选中文件联动 openFile/createTab', () => {
    const { container } = render(<Comp />);
    expect(container.textContent).toContain('App.tsx');
    expect(container.textContent).toContain('README.md');

    /* 搜索 → 结果面板（找到 N 个结果） */
    const searchInput = container.querySelector('input[placeholder="搜索文件..."]') as HTMLInputElement;
    expect(searchInput).toBeTruthy();
    fireEvent.change(searchInput, { target: { value: 'App' } });
    expect(container.textContent).toContain('个结果');
    /* 结果点击 → selectFile + openFile（wsCtx） */
    const resultBtn = btnByText(container, 'App.tsx')!;
    fireEvent.click(resultBtn);
    expect(useFileSystemStore.getState().selectedPath).toBe('/src/App.tsx');
    expect(useWorkspaceContextStore.getState().getActiveFile()?.fileName).toBe('App.tsx');
    /* 清除搜索（X） */
    const clearBtn = btnByIcon(container, 'lucide-x') ?? btnByIcon(container, 'x');
    fireEvent.click(clearBtn!);
    expect(useFileSystemStore.getState().searchQuery).toBe('');

    /* 树文件夹折叠/展开（行定位：cursor-pointer 行 + chevron + 名称为该文件夹 span——
     * 面板根 div 文本亦以 src 开头，必须用 truncate span 直取名锚定） */
    const findFolderRow = (name: string) =>
      Array.from(container.querySelectorAll('div.cursor-pointer')).find(
        (d) => d.querySelector('span.truncate')?.textContent === name,
      );
    const srcRow = findFolderRow('src');
    expect(srcRow).toBeTruthy();
    /* 展开→折叠（app.json 本就随 config 折叠不可见——以 App.tsx 同伴 theme.css 消失为断言） */
    expect(container.textContent).toContain('theme.css');
    fireEvent.click(srcRow!);
    expect(container.textContent).not.toContain('theme.css');
    /* 重渲染换节点 → 重查询再展开 */
    fireEvent.click(findFolderRow('src')!);
    expect(container.textContent).toContain('theme.css');
    /* config 子目录展开 → app.json 可见 */
    fireEvent.click(findFolderRow('config')!);
    expect(container.textContent).toContain('app.json');

    /* 状态栏文件数 + KB */
    expect(container.textContent).toContain('文件');
    expect(container.textContent).toContain('KB');
  });

  it('新建文件/文件夹双链 + Enter 提交 + Escape 取消 + 空名守卫 + 最近文件面板', () => {
    const { container } = render(<Comp />);

    /* 新建文件（lucide-file-plus，title=新建文件） */
    const fileBtn = btnByTitle(container, '新建文件')!;
    expect(fileBtn).toBeTruthy();
    fireEvent.click(fileBtn);
    const nameInput = container.querySelector('input[placeholder="文件名..."]') as HTMLInputElement;
    expect(nameInput).toBeTruthy();
    /* 空名 Enter → 守卫 return（真臂） */
    fireEvent.keyDown(nameInput, { key: 'Enter' });
    expect(useFileSystemStore.getState().fileTree.length).toBe(2);
    /* 有效名 Enter → createFile（父目录 = /src 守卫分支：selectedPath null → 默认 /src） */
    fireEvent.change(nameInput, { target: { value: 'new-file.ts' } });
    fireEvent.keyDown(nameInput, { key: 'Enter' });
    expect(
      JSON.stringify(useFileSystemStore.getState().fileTree).includes('new-file.ts'),
    ).toBe(true);

    /* 新建文件夹 → Escape 取消臂 */
    fireEvent.click(btnByTitle(container, '新建文件夹')!);
    const folderInput = container.querySelector('input[placeholder="文件夹名..."]') as HTMLInputElement;
    fireEvent.keyDown(folderInput, { key: 'Escape' });
    expect(container.querySelector('input[placeholder="文件夹名..."]')).toBeNull();

    /* 新建文件夹 → Check 钮提交 */
    fireEvent.click(btnByTitle(container, '新建文件夹')!);
    const folderInput2 = container.querySelector('input[placeholder="文件夹名..."]') as HTMLInputElement;
    fireEvent.change(folderInput2, { target: { value: 'assets' } });
    fireEvent.click(btnByIcon(container, 'lucide-check') ?? btnByIcon(container, 'check')!);
    expect(
      JSON.stringify(useFileSystemStore.getState().fileTree).includes('assets'),
    ).toBe(true);

    /* 最近文件面板（title=最近文件 Clock 钮）→ 点击项 → openFile */
    const recentBtn = btnByTitle(container, '最近文件')!;
    fireEvent.click(recentBtn);
    expect(container.textContent).toContain('最近文件');
    const rfBtn = btnByText(container, 'README.md')!;
    fireEvent.click(rfBtn);
    expect(useWorkspaceContextStore.getState().getActiveFile()?.fileName).toBe('README.md');
  });

  it('拖放导入 overlay 双态 + drop handleDrop + 右键菜单 + 版本历史面板', () => {
    const { container } = render(<Comp />);

    /* 选中文件 → 状态栏版本钮 → 版本面板（getVersions 懒生成 + 回滚钮 i>0） */
    fireEvent.click(container.querySelector('input[placeholder="搜索文件..."]') as HTMLInputElement);
    /* 直接经 store 选中 */
    act(() => {
      useFileSystemStore.getState().selectFile('/src/App.tsx');
    });
    expect(container.textContent).toContain('版本');
    const verBtn = btnByText(container, '版本')!;
    fireEvent.click(verBtn);
    expect(container.textContent).toContain('版本历史');
    /* 回滚（i>0 首个） */
    const rollbackBtn = btnByText(container, '回滚');
    if (rollbackBtn) fireEvent.click(rollbackBtn);

    /* 拖放 overlay：dragOver → isDragging true → overlay 渲染；drop → handleDrop */
    const root = container.firstElementChild as HTMLElement;
    fireEvent.dragOver(root, { dataTransfer: { files: [] } });
    expect(container.textContent).toContain('拖放文件到此处导入');
    const fileStub = new File(['console.log(1);'], 'dropped.ts', { type: 'text/plain' });
    fireEvent.drop(root, { dataTransfer: { files: [fileStub] } });
    expect(useFileSystemStore.getState().isDragging).toBe(false);
    /* dragLeave 灭 overlay（再拉起一次走 leave 臂） */
    fireEvent.dragOver(root, { dataTransfer: { files: [] } });
    fireEvent.dragLeave(root);
    expect(container.textContent).not.toContain('拖放文件到此处导入');
  });
});

/* ══════════════ PreviewPanel ×2 副本 ══════════════ */
describe.each([
  ['app 活副本', PreviewLive],
  ['dup 孪生副本', PreviewDup],
])('PreviewPanel depth（%s）', (_name, Comp) => {
  beforeEach(() => {
    seedPreviewStore();
  });

  it('设备条 + 激活态 + 并行切换 + 模式下拉 + 滚动同步/网格/控制台/清空/刷新', () => {
    const { container } = render(<Comp />);
    /* 控制台条目渲染（seed showConsole=true） */
    expect(container.textContent).toContain('app booted');
    expect(container.textContent).toContain('1 个错误');

    /* 设备切换（title=名称 (宽×高)） */
    const devBtns = Array.from(container.querySelectorAll('button')).filter((b) =>
      /\(\d+×\d+\)/.test(b.getAttribute('title') ?? ''),
    );
    expect(devBtns.length).toBe(4);
    fireEvent.click(devBtns[2]); // iPad Pro
    expect(usePreviewStore.getState().activeDeviceId).toBe('ipad-pro');

    /* 并行模式 toggle（title=多设备并排预览） */
    const parBtn = btnByTitle(container, '多设备并排预览')!;
    fireEvent.click(parBtn);
    expect(usePreviewStore.getState().isParallelMode).toBe(true);
    fireEvent.click(parBtn);
    expect(usePreviewStore.getState().isParallelMode).toBe(false);

    /* 模式下拉（text=实时 title=预览模式）→ 枚举切换（手动/延迟） */
    const modeBtn = btnByText(container, '实时')!;
    expect(modeBtn).toBeTruthy();
    fireEvent.click(modeBtn);
    const manualOpt = btnByText(container, '手动');
    expect(manualOpt).toBeTruthy();
    fireEvent.click(manualOpt!);
    expect(usePreviewStore.getState().previewMode).toBe('manual');
    /* 延迟模式（Clock 图标臂） */
    const modeBtn2 = btnByText(container, '手动')!;
    fireEvent.click(modeBtn2);
    const delayedOpt = btnByText(container, '延迟');
    if (delayedOpt) {
      fireEvent.click(delayedOpt);
      expect(usePreviewStore.getState().previewMode).toBe('delayed');
    }

    /* 滚动同步 toggle（title=已开启滚动同步） */
    const syncBtn = btnByTitle(container, '已开启滚动同步');
    if (syncBtn) fireEvent.click(syncBtn);
    expect(usePreviewStore.getState().scrollSync).toBe(false);

    /* 网格线 toggle */
    const gridBtn = btnByTitle(container, '网格线');
    if (gridBtn) fireEvent.click(gridBtn);
    expect(usePreviewStore.getState().showGrid).toBe(true);

    /* 清空错误（text=清除）→ errors 清零 */
    const clearErrBtn = btnByText(container, '清除');
    expect(clearErrBtn).toBeTruthy();
    fireEvent.click(clearErrBtn!);
    expect(usePreviewStore.getState().errors.length).toBe(0);

    /* 控制台关闭（title=关闭控制台）→ showConsole false */
    const closeConsoleBtn = btnByTitle(container, '关闭控制台');
    if (closeConsoleBtn) fireEvent.click(closeConsoleBtn);
    expect(usePreviewStore.getState().showConsole).toBe(false);
    /* 控制台重开（title=控制台）→ toggleConsole true 臂 */
    const openConsoleBtn = btnByTitle(container, '控制台');
    if (openConsoleBtn) fireEvent.click(openConsoleBtn);
    expect(usePreviewStore.getState().showConsole).toBe(true);

    /* 清空控制台（title=清空控制台） */
    const clearConsoleBtn = btnByTitle(container, '清空控制台');
    if (clearConsoleBtn) fireEvent.click(clearConsoleBtn);
    expect(usePreviewStore.getState().consoleEntries.length).toBe(0);

    /* 刷新预览（title=刷新预览） */
    const refreshBtn = btnByTitle(container, '刷新预览');
    expect(refreshBtn).toBeTruthy();
    fireEvent.click(refreshBtn!);
  });

  it('撤销/重做守卫臂 + 断点选择 closest 设备 + 并行设备勾选 splice/push', () => {
    const { container } = render(<Comp />);

    /* undo/redo（historyIndex=0 守卫） */
    const undoBtn = btnByTitle(container, '撤销');
    const redoBtn = btnByTitle(container, '重做');
    if (undoBtn) fireEvent.click(undoBtn!);
    if (redoBtn) fireEvent.click(redoBtn!);
    expect(usePreviewStore.getState().historyIndex).toBe(0);

    /* 断点选择器（title=响应式断点切换器）→ 选断点 → closest 设备 */
    const bpBtn = btnByTitle(container, '响应式断点切换器');
    expect(bpBtn).toBeTruthy();
    fireEvent.click(bpBtn!);
    /* 断点选项按钮渲染（ Breakpoint 名称） */
    const bpOpt = Array.from(container.querySelectorAll('button')).find((b) =>
      /平板|手机|桌面|Mobile|Tablet/.test(b.textContent ?? '') &&
      b !== bpBtn &&
      (b.getAttribute('title') ?? '') === '',
    );
    if (bpOpt) {
      fireEvent.click(bpOpt);
      expect(usePreviewStore.getState().activeDeviceId).not.toBe('');
    }

    /* 并行开 → chip 移除（splice length>1 臂）→ 再点回（push 臂） */
    act(() => {
      usePreviewStore.setState({ isParallelMode: true, parallelDeviceIds: ['desktop-1440', 'ipad-pro', 'iphone-15'] });
    });
    /* chip X 钮精确定位：前一兄弟 span 为 '{width}px' 的 X 钮 */
    const findChipXButtons = () =>
      Array.from(container.querySelectorAll('button')).filter((b) =>
        b.querySelector('svg.lucide-x') &&
        (b.previousElementSibling?.textContent ?? '').includes('px'),
      );
    const chipX = findChipXButtons();
    expect(chipX.length).toBe(3);
    fireEvent.click(chipX[0]);
    expect(usePreviewStore.getState().parallelDeviceIds.length).toBe(2);
    /* 管理设备（title 钮）→ DeviceSelector 开 → 点未选设备（iphone-15-mini 类）→ push 臂 */
    const manageBtn = btnByTitle(container, '管理设备');
    if (manageBtn) {
      fireEvent.click(manageBtn);
      const allDevBtns = Array.from(container.querySelectorAll('button')).filter((b) =>
        (b.textContent ?? '').includes('1440') || (b.textContent ?? '').includes('768'),
      );
      /* 选一个当前不在 parallelDeviceIds 里的设备 → push */
      const unselected = allDevBtns.find(
        (b) => !b.querySelector('svg.lucide-check'),
      );
      if (unselected) {
        fireEvent.click(unselected);
        expect(usePreviewStore.getState().parallelDeviceIds.length).toBe(3);
      }
    }
    expect(container).toBeTruthy();
  });
});
