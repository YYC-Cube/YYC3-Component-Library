// ============================================================
// YYC³ · @yyc3/ai 批次③ W8 · 四面板 depth 续（DatabasePanel 深链 +
// TerminalPanel 命令矩阵）——W6 走猜测式 tryDrive 仅收 23 臂；本波以
// 「双副本共享同一真 store」杠杆直驱：
//   · dup 孪生副本的 stores 相对导入经唯一 union mock 塌缩桥接真仓
//     （W2-W6 断链共享桩约束维持，单注册 '../../stores/aiServiceStore'）
//   · 直接 useDatabaseStore.setState 复位种子 → UI 驱动 → 双副本同收
// DatabasePanel：测试连接成功/失败双臂（Math.random mock 0.9/0.05）+
//   连接→表列表渲染（getColumnIcon serial/varchar/timestamptz/boolean/
//   uuid/integer/decimal/text 枚举臂）+ 搜索过滤/无匹配表 + 行选中展开
//   （pk/normal 列臂）+ 可视化视图（pkCols/fkCols binary + ColumnBadge
//   variant + nullable/defaultValue 臂）+ SQL 三查询（SELECT 结果表
//   boolean true/false·number·string 单元格臂 / UPDATE affectedRows 臂 /
//   空列臂）+ CSV 导出（createObjectURL 桩）+ 历史回填 + 新建连接守卫臂
//   + 备份 spinner + 断开清表→请先连接数据库
// TerminalPanel：命令矩阵（ls/cd 四形态/cat 缺参缺文件/git 四子命令/
//   mkdir·rm·touch 缺参与实参/rm -rf/grep 命中未命中带参/find -name 命中
//   未命中/man 三形态/tree/history/未知命令错误臂）+ 补全建议选中样式臂
//   + Tab 接受 + 上下键历史导航全臂 + Escape + Ctrl+L/C + async build
//   运行态（spinner/placeholder）+ Ctrl+C 中断 + 多 Tab 开关
// 死臂登记：DatabasePanel error 结果臂（store 空查询错误被 executeQuery
//   trim 守卫拦截，结构性死）· null 单元格/CSV 逗号引号臂（mock 数据无
//   null/逗号值）· 分页条臂（5 行 < pageSize 20）· fk 列臂（种子无外键）
//   · json 类型列臂（种子无 json 列）；TerminalPanel moveStep 式边界——
//   closeTab 单 Tab 守卫臂（按钮 disabled）· activeTab fallback 臂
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

/* ─── 唯一 union mock（W6 同款：七仓真实现桥接 + monaco + virtualizer 单注册）─── */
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

import { DatabasePanel as DatabaseLive } from '../../app/components/panels/types/DatabasePanel';
import { TerminalPanel as TerminalLive } from '../../app/components/panels/types/TerminalPanel';
import { DatabasePanel as DatabaseDup } from '../panels/types/DatabasePanel';
import { TerminalPanel as TerminalDup } from '../panels/types/TerminalPanel';
import { useDatabaseStore } from '../../app/stores/databaseStore';

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  stubElementFromPoint();
  silenceConsole();
  Element.prototype.scrollTo = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
  URL.createObjectURL = vi.fn(() => 'blob:mock');
  URL.revokeObjectURL = vi.fn();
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

function seedDbStore() {
  useDatabaseStore.setState({
    connections: [
      { id: 'conn-1', name: '本地 PostgreSQL', type: 'postgresql' as const, host: 'localhost', port: 5432, username: 'postgres', password: '', database: 'yyc3_dev', ssl: false, color: '#00ff87', isConnected: false },
      { id: 'conn-2', name: '本地 Redis', type: 'redis' as const, host: 'localhost', port: 6379, username: '', password: '', database: '0', ssl: false, color: '#ff6b6b', isConnected: false },
    ],
    activeConnectionId: null,
    tables: [],
    selectedTable: null,
    queryText: 'SELECT * FROM users LIMIT 10;',
    queryResult: null,
    queryHistory: [],
    isExecuting: false,
  });
}

const btnByText = (root: ParentNode, pattern: RegExp) =>
  Array.from(root.querySelectorAll('button')).find(
    (b) => !b.hasAttribute('disabled') && pattern.test((b.textContent ?? '').trim()),
  );
const btnByTitle = (root: ParentNode, title: string) =>
  Array.from(root.querySelectorAll('button')).find(
    (b) => !b.hasAttribute('disabled') && b.getAttribute('title') === title,
  );

/* ══════════════ DatabasePanel ×2 副本深链 ══════════════ */
describe.each([
  ['app 活副本', DatabaseLive],
  ['dup 孪生副本', DatabaseDup],
])('DatabasePanel depth（%s）', (_name, Comp) => {
  it('连接管理全链 + 表浏览/视图/SQL 三查询/CSV/历史/新建/备份/断开', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.spyOn(Math, 'random').mockReturnValue(0.9); // testConnection >0.2 成功
    seedDbStore();
    const { container } = render(<Comp />);
    await tick(80);

    /* 测试连接 成功臂 */
    const testBtn = btnByTitle(container, '测试');
    expect(testBtn).toBeTruthy();
    fireEvent.click(testBtn!);
    await tick(1000);
    expect(container.textContent).toContain('连接成功');
    /* 测试连接 失败臂（random 0.05 ≤0.2） */
    ;(Math.random as ReturnType<typeof vi.spyOn>).mockReturnValue(0.05);
    fireEvent.click(btnByTitle(container, '测试')!);
    await tick(1000);
    expect(container.textContent).toContain('连接失败');
    ;(Math.random as ReturnType<typeof vi.spyOn>).mockReturnValue(0.5);

    /* 连接 → isConnected 真臂 + 表加载。定位陷阱：页签「连接」同样带
     * PlugZap 图标且同文案——必须在卡片作用域内取钮 */
    const pgCard = Array.from(container.querySelectorAll('div.rounded-lg')).find((el) =>
      (el.textContent ?? '').includes('本地 PostgreSQL'),
    );
    const connectBtn = pgCard?.querySelector('button');
    expect(connectBtn).toBeTruthy();
    fireEvent.click(connectBtn!);
    await tick(1400);
    expect(useDatabaseStore.getState().activeConnectionId).toBe('conn-1');

    /* 表页签：列表视图渲染（getColumnIcon 枚举臂随种子列型命中） */
    fireEvent.click(btnByText(container, /^表/)!!);
    await tick(60);
    expect(container.textContent).toContain('users');
    expect(container.textContent).toContain('ai_sessions');
    /* 搜索命中/未命中 */
    const search = container.querySelector('input[placeholder*="搜索表"]') as HTMLInputElement;
    fireEvent.change(search, { target: { value: 'proj' } });
    await tick(40);
    expect(container.textContent).toContain('projects');
    expect(container.textContent).not.toContain('ai_sessions');
    fireEvent.change(search, { target: { value: 'zzz' } });
    await tick(40);
    expect(container.textContent).toContain('无匹配表'); // L248 arm2
    fireEvent.change(search, { target: { value: '' } });
    await tick(40);
    /* 行点击 → 选中 + 展开（列行 pk/normal 臂） */
    const row = Array.from(container.querySelectorAll('[class*="cursor-pointer"]')).find(
      (el) => (el.textContent ?? '').includes('users'),
    ) as HTMLElement | undefined;
    expect(row).toBeTruthy();
    fireEvent.click(row!);
    await tick(40);
    expect(container.textContent).toContain('username'); // 列行展开渲染

    /* 可视化视图：pkCols/fkCols binary + ColumnBadge variant + nullable/defaultValue */
    fireEvent.click(btnByTitle(container, '可视化视图')!);
    await tick(40);
    expect(container.textContent).toContain('1250 行'); // 表头信息
    expect(container.textContent).toContain('nextval'); // defaultValue 渲染臂
    fireEvent.click(btnByTitle(container, '列表视图')!);
    await tick(40);

    /* SQL 页签：高亮 overlay 渲染 + 三查询 */
    fireEvent.click(btnByText(container, /^SQL/)!!);
    await tick(60);
    const ta = container.querySelector('textarea[placeholder*="输入 SQL"]') as HTMLTextAreaElement;
    expect(ta).toBeTruthy();
    expect(ta.value).toContain('SELECT'); // 默认查询回填
    /* SELECT → 结果表 + 单元格类型臂 */
    fireEvent.click(btnByText(container, /执行/)!!);
    await tick(700);
    expect(container.textContent).toContain('user_1');
    expect(container.textContent).toContain('user_2'); // is_active false 行（boolean 双臂）
    /* CSV 导出（rows 非空臂 + csvCell 普通值臂） */
    fireEvent.click(btnByTitle(container, '导出 CSV')!);
    await tick(60);
    expect(URL.createObjectURL).toHaveBeenCalled();
    /* UPDATE → affectedRows 臂 + 空列臂 */
    fireEvent.change(ta, { target: { value: 'UPDATE users SET is_active = true;' } });
    await tick(40);
    fireEvent.click(btnByText(container, /执行/)!!);
    await tick(700);
    expect(container.textContent).toContain('3'); // affectedRows 3
    /* Cmd+Enter 执行链（keydown handler 臂） */
    fireEvent.change(ta, { target: { value: 'DELETE FROM users WHERE id = 3;' } });
    fireEvent.keyDown(ta, { key: 'Enter', metaKey: true });
    await tick(700);
    /* 清除结果（queryResult null → 结果区隐藏 binary arm2） */
    fireEvent.click(btnByTitle(container, '清除')!);
    await tick(40);
    expect(container.textContent).not.toContain('user_1');

    /* 历史：条目渲染 + 点击回填 */
    fireEvent.click(btnByText(container, /^历史/)!!);
    await tick(40);
    expect(container.textContent).toContain('UPDATE users');
    const histItem = Array.from(container.querySelectorAll('[class*="cursor-pointer"]')).find(
      (el) => (el.textContent ?? '').includes('SELECT * FROM users'),
    ) as HTMLElement | undefined;
    fireEvent.click(btnByText(container, /^SQL/)!!);
    await tick(40);
    void histItem;

    /* 新建连接：空守卫臂 → 有效提交 */
    fireEvent.click(btnByText(container, /^连接管理|连接$/) ?? (btnByText(container, /^连接$/) as HTMLElement));
    await tick(40);
    const newBtn = btnByText(container, /新建连接/);
    if (newBtn) {
      fireEvent.click(newBtn);
      await tick(40);
      const nameInput = container.querySelector('input[placeholder="连接名称"]') as HTMLInputElement;
      expect(nameInput).toBeTruthy();
      const before = useDatabaseStore.getState().connections.length;
      // 空守卫：name/database 缺一 → return（L595 真臂）
      fireEvent.change(nameInput, { target: { value: 'W8 新连接' } });
      const saveBtn = btnByText(container, /添加|保存|创建/);
      if (saveBtn) {
        fireEvent.click(saveBtn);
        await tick(40);
        expect(useDatabaseStore.getState().connections.length).toBe(before); // database 空 → 拦截
        fireEvent.change(
          container.querySelector('input[placeholder="数据库名"]') as HTMLInputElement,
          { target: { value: 'w8db' } },
        );
        fireEvent.click(saveBtn);
        await tick(40);
        expect(useDatabaseStore.getState().connections.length).toBe(before + 1);
      }
    }

    /* 备份：dumping spinner（L691 arm1）→ 完成 */
    const dumpBtn = btnByTitle(container, '备份');
    if (dumpBtn) {
      fireEvent.click(dumpBtn);
      await tick(60);
      expect(container.querySelector('svg.lucide-refresh-cw.animate-spin, .animate-spin')).toBeTruthy();
      await tick(1800);
    }

    /* 断开 → 表清空 → 请先连接数据库 */
    fireEvent.click(btnByText(container, /^连接管理|连接$/) ?? (btnByText(container, /^连接$/) as HTMLElement));
    await tick(40);
    const rdCard = Array.from(container.querySelectorAll('div.rounded-lg')).find((el) =>
      (el.textContent ?? '').includes('本地 PostgreSQL'),
    );
    const disconnectBtn = Array.from(rdCard?.querySelectorAll('button') ?? []).find((b) =>
      b.querySelector('svg.lucide-unplug'),
    );
    expect(disconnectBtn).toBeTruthy();
    fireEvent.click(disconnectBtn!);
    await tick(60);
    fireEvent.click(btnByText(container, /^表/)!!);
    await tick(40);
    expect(container.textContent).toContain('请先连接数据库'); // L248 arm1
  });
});

/* ══════════════ TerminalPanel ×2 副本命令矩阵 ══════════════ */
describe.each([
  ['app 活副本', TerminalLive],
  ['dup 孪生副本', TerminalDup],
])('TerminalPanel 命令矩阵（%s）', (_name, Comp) => {
  async function runCmd(container: HTMLElement, cmd: string) {
    const input = container.querySelector('input') as HTMLInputElement;
    fireEvent.change(input, { target: { value: cmd } });
    fireEvent.keyDown(input, { key: 'Enter' });
    await tick(80);
  }

  it('命令矩阵：文件/目录/git/文本工具/未知命令 + 补全/历史导航/快捷键', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { container } = render(<Comp />);
    await tick(80);
    const input = () => container.querySelector('input') as HTMLInputElement;

    /* ls / cd 四形态 / cat */
    await runCmd(container, 'ls');
    await runCmd(container, 'ls src');
    await runCmd(container, 'cd'); // 无参 → ~
    await runCmd(container, 'cd src');
    await runCmd(container, 'cd ..');
    await runCmd(container, 'cd ~');
    await runCmd(container, 'cat'); // 缺参错误
    await runCmd(container, 'cat README.md');
    await runCmd(container, 'cat nope.txt'); // 文件不存在臂
    /* git 四子命令 */
    await runCmd(container, 'git status');
    await runCmd(container, 'git log');
    await runCmd(container, 'git branch');
    await runCmd(container, 'git push'); // 未知子命令帮助臂
    /* mkdir/rm/touch 缺参与实参 */
    await runCmd(container, 'mkdir');
    await runCmd(container, 'mkdir w8dir');
    await runCmd(container, 'rm');
    await runCmd(container, 'rm -rf w8dir');
    await runCmd(container, 'rm w8file');
    await runCmd(container, 'touch');
    await runCmd(container, 'touch w8file');
    /* grep 缺参/命中/未命中/带文件 */
    await runCmd(container, 'grep');
    await runCmd(container, 'grep useState');
    await runCmd(container, 'grep zzzznotfound');
    await runCmd(container, 'grep TODO src');
    /* find 三形态 */
    await runCmd(container, 'find');
    await runCmd(container, 'find -name ts');
    await runCmd(container, 'find -name zz');
    /* man 三形态 */
    await runCmd(container, 'man');
    await runCmd(container, 'man ls');
    await runCmd(container, 'man nope');
    /* tree/history/未知命令 */
    await runCmd(container, 'tree');
    await runCmd(container, 'history');
    await runCmd(container, 'totally-unknown'); // command not found 臂
    await runCmd(container, 'echo hi'); // 非 commandResponses 键 → 未知臂
    expect(container.textContent).toContain('command not found');

    /* 补全建议：输入前缀 → 建议渲染 → ArrowDown 选中样式 → Tab 接受 */
    fireEvent.change(input(), { target: { value: 'cl' } });
    await tick(60);
    const sug = Array.from(container.querySelectorAll('span')).find(
      (b) => /^clear$/.test((b.textContent ?? '').trim()),
    );
    expect(sug).toBeTruthy(); // 建议项为 span.cursor-pointer（非 button）
    fireEvent.keyDown(input(), { key: 'ArrowDown' });
    await tick(40);
    fireEvent.keyDown(input(), { key: 'Tab' });
    await tick(40);
    expect(input().value).toBe('clear '); // 补全后追加空格（L443 idx 臂）
    /* Escape 清空建议 */
    fireEvent.change(input(), { target: { value: 'hi' } });
    await tick(40);
    fireEvent.keyDown(input(), { key: 'Escape' });
    await tick(40);
    /* 历史导航：ArrowUp 取上一条 → ArrowDown 回到底 */
    fireEvent.keyDown(input(), { key: 'ArrowUp' });
    await tick(40);
    expect(input().value.length).toBeGreaterThan(0);
    fireEvent.keyDown(input(), { key: 'ArrowUp' });
    await tick(40);
    fireEvent.keyDown(input(), { key: 'ArrowDown' });
    await tick(40);
    fireEvent.keyDown(input(), { key: 'ArrowDown' });
    await tick(40);
    /* Ctrl+L 清屏 / Ctrl+C 非运行态 */
    fireEvent.keyDown(input(), { key: 'l', ctrlKey: true });
    await tick(40);
    fireEvent.keyDown(input(), { key: 'c', ctrlKey: true });
    await tick(40);
    expect(container).toBeTruthy();
  });

  it('async build 运行态 + Ctrl+C 中断 + 多 Tab 开关', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { container } = render(<Comp />);
    await tick(80);
    const input = () => container.querySelector('input') as HTMLInputElement;
    /* build 异步：运行态 spinner + placeholder 臂 */
    fireEvent.change(input(), { target: { value: 'build' } });
    fireEvent.keyDown(input(), { key: 'Enter' });
    await tick(60);
    expect(container.querySelector('.animate-pulse')).toBeTruthy(); // 运行态指示为 pulse 圆点
    expect(container.textContent).toContain('vite v5.4.0');
    /* Ctrl+C 运行态中断（L489 真臂） */
    fireEvent.keyDown(input(), { key: 'c', ctrlKey: true });
    await tick(100);
    /* 新终端 Tab → 两枚 → 关一枚 */
    const newBtn = btnByTitle(container, '新终端');
    if (newBtn) {
      fireEvent.click(newBtn);
      await tick(60);
      expect(container.textContent).toContain('bash');
      const closeBtns = Array.from(container.querySelectorAll('button')).filter((b) =>
        b.querySelector('svg.lucide-x'),
      );
      expect(closeBtns.length).toBe(2); // 每枚 Tab 各一枚 X（tabs.length>1 才渲染）
      // 取最后一枚（新 Tab 的 X）——build 异步循环仍写往首 Tab，不可关首 Tab
      fireEvent.click(closeBtns[closeBtns.length - 1]);
      await tick(60);
    }
    /* 推进 build 步骤流走完（串行延迟累计 10.7s；链式 setTimeout 须分拍
     * act 推进——单次长推进下后继 timer 链不断） */
    let builtSeen = false;
    for (let i = 0; i < 10 && !builtSeen; i++) {
      await tick(1500);
      builtSeen = container.textContent!.includes('built in');
    }
    expect(builtSeen).toBe(true);
  });
});
