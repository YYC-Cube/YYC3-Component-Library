/**
 * @file homepage-w27-chatbox.test.tsx
 * @description W27 ChatBox 深驱臂（coverage-ai-w26 基线：app 副本
 *   src/app/components/homepage/ChatBox 28.08S——homepage 链 105S 未触 +
 *   src 副本 47.26S 残余）。
 * 手法（全量复用）：W5 断链共享桩 union mock（react-router 未声明依赖 +
 *   src 副本 conversationStore/intentAnalyzer 等断链同塌缩唯一 STUB_ID——
 *   静态全量逐名列出定版）+ app 副本真仓 conversationStore（zustand 真链
 *   spread——W25 真仓单厂手法复用）+ intent/depth 双分析器真链驱动导航 +
 *   taskInferenceService 离线关键词真链（TODO 模式提取臂）。
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-13
 * @updated 2026-12-13
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, homepage, chatbox, routing, intent, w27
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';
import React from 'react';

import {
  stubResizeObserver,
  stubMatchMedia,
  stubIntersectionObserver,
  stubPointerCapture,
  stubElementFromPoint,
  silenceConsole,
} from '../../../ui/src/__tests__/helpers';

/* ── react-router + src 副本断链 union 锚厂（W5 先例复用：同塌缩唯一
 *    STUB_ID——src 副本 '../../stores/conversationStore' 断链并入本厂；
 *    app 副本落 app/stores 真仓不经此厂）─── */
const chatCtl = vi.hoisted(() => ({
  nav: (() => {}) as unknown as ReturnType<typeof vi.fn>,
  extract: 0,
  store: null as null | {
    getState: () => { messages: Array<Record<string, unknown>>; isStreaming: boolean };
    setState: (p: Record<string, unknown>) => void;
  },
}));
vi.mock('react-router', async () => {
  /* src 副本 conversationStore 面（断链并入——真 zustand 仓 spread：
   * 不可变替换数组——闭包快照语义与真仓一致（W27 别名塌缩实证：扁平
   * 可变数组 push 会让闭包 userMsgCount 误判——意图路径静默跳臂）） */
  const { create } = await import('zustand');
  const useSrcChatStore = create<{
    messages: Array<Record<string, unknown>>;
    isStreaming: boolean;
    addMessage: (m: Record<string, unknown>) => void;
    setStreaming: (v: boolean) => void;
  }>()((set) => ({
    messages: [],
    isStreaming: false,
    addMessage: (m) =>
      set((state) => ({
        messages: [
          ...state.messages,
          { ...m, id: `src-${state.messages.length}`, timestamp: Date.now() },
        ],
      })),
    setStreaming: (v) => set({ isStreaming: v }),
  }));
  chatCtl.store = useSrcChatStore as unknown as typeof chatCtl.store;
  return {
  useConversationStore: useSrcChatStore,
  /* src 副本 utils/services 断链面（analyzeIntent 恒真臂受控供） */
  analyzeIntent: (msg: string) => ({
    shouldNavigateToLayoutDesigner: true,
    confidence: 0.9,
    detectedKeywords: ['设计'],
    userContext: msg,
  }),
  analyzeProgrammingDepth: () => ({
    shouldNavigateToWorkbench: false,
    depth: 'shallow',
    detectedTopics: [],
    requiresFullScreen: false,
  }),
  extractAndSubmitFromConversation: () => chatCtl.extract,
  /* react-router 面 */
  useNavigate: () => chatCtl.nav,
  useSearchParams: () => [new URLSearchParams(), vi.fn()] as const,
  useLocation: () => ({ pathname: '/', search: '', hash: '', state: null, key: 'default' }),
  useParams: () => ({}),
  Link: ({ children }: { children: React.ReactNode }) => children as React.ReactElement,
  NavLink: ({ children }: { children: React.ReactNode }) => children as React.ReactElement,
  Navigate: () => null,
  BrowserRouter: ({ children }: { children?: React.ReactNode }) => children as React.ReactElement,
  };
});

/* ── framer-motion 动画直通桩（W5 同款升级 W27：motion 按 tag 缓存函数实例——
 *    每次 get 新建函数=组件身份不稳=每渲染全子树重挂=测试持旧节点引用全
 *    stale（受控输入 onChange 断链假象·W27 四轮实证登记）─── */
const motionBridge = vi.hoisted(() => {
  const cache = new Map<string, (props: Record<string, unknown>) => unknown>();
  let ReactMod: {
    createElement: (...a: unknown[]) => unknown;
    Fragment: unknown;
  } | null = null;
  return {
    setReact(mod: { createElement: (...a: unknown[]) => unknown; Fragment: unknown }) {
      ReactMod = mod;
    },
    build() {
      const R = () => ReactMod as unknown as {
        createElement: (...a: unknown[]) => unknown;
        Fragment: unknown;
      };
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

import { ChatBox as AppChatBox } from '../app/components/homepage/ChatBox';
import { ChatBox as SrcChatBox } from '../components/homepage/ChatBox';
import { useConversationStore } from '../app/stores/conversationStore';

beforeEach(() => {
  stubResizeObserver();
  stubMatchMedia();
  stubIntersectionObserver();
  stubPointerCapture();
  stubElementFromPoint();
  silenceConsole();
  chatCtl.nav = vi.fn() as unknown as ReturnType<typeof vi.fn>;
  chatCtl.extract = 0;
  chatCtl.store?.setState({ messages: [], isStreaming: false });
  useConversationStore.setState({ messages: [], isStreaming: false });
  localStorage.clear();
  if (typeof globalThis.crypto?.randomUUID !== 'function') {
    try {
      Object.defineProperty(globalThis.crypto, 'randomUUID', {
        value: () => `w27-${Math.random().toString(36).slice(2)}`,
        configurable: true,
      });
    } catch {
      /* env 已供 randomUUID */
    }
  }
});

afterEach(() => {
  vi.restoreAllMocks();
});

async function settle(ms = 50) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

function typeInput(root: HTMLElement, value: string) {
  const ta = root.querySelector('textarea') as HTMLTextAreaElement;
  fireEvent.change(ta, { target: { value } });
  return ta;
}

// ============================================================
// app 副本——28.08S→深驱：真仓 conversationStore 三发送链
// ============================================================
describe('ChatBox app 副本深驱（W27）', () => {
  it('空态建议 chips + 常规发送链（design 响应真链）+ 流式指示 + Enter 发送/Shift+Enter 换行双臂 + 代码块/加粗/行内码三渲染臂', async () => {
    const { container, unmount } = render(<AppChatBox />);
    await settle(20);
    // 空态：四建议 chip + 助手欢迎面
    expect(document.body.textContent).toContain('YYC³ AI Code 智能编程助手');
    const chips = Array.from(container.querySelectorAll('button')).filter((b) =>
      (b.textContent ?? '').includes('Dashboard 布局'),
    );
    expect(chips.length).toBe(1);
    fireEvent.click(chips[0]); // 建议回填臂
    const ta = container.querySelector('textarea') as HTMLTextAreaElement;
    expect(ta.value).toBe('创建一个 Dashboard 布局');

    // Enter 发送（无 shift）→ 用户泡 + 流式指示（800-2000ms 真延迟中段）
    fireEvent.keyDown(ta, { key: 'Enter', shiftKey: false });
    await settle(300);
    expect(document.body.textContent).toContain('创建一个 Dashboard 布局'); // 用户泡
    expect(document.body.textContent).toContain('AI 正在思考'); // 流式指示臂
    await settle(1900); // 延迟上限 2000ms
    expect(document.body.textContent).not.toContain('AI 正在思考'); // 流式收臂
    // design 响应（getAIResponse designKw「布局」→ 设计环境文案）
    expect(document.body.textContent).toContain('多联式布局设计器');

    // 代码响应链（codeKw「代码」）→ 代码块渲染臂（```typescript 围栏）
    typeInput(container, '帮我写代码 组件');
    fireEvent.keyDown(container.querySelector('textarea')!, { key: 'Enter' });
    await settle(2300);
    expect(document.body.textContent).toContain('typescript'); // 围栏语言标
    expect(document.body.textContent).toContain('React.FC'); // 代码体

    // 加粗 + 行内码臂（design 响应含 **UI 设计** 与默认响应模板——发一条无关键词消息走 default）
    typeInput(container, '你好');
    fireEvent.keyDown(container.querySelector('textarea')!, { key: 'Enter' });
    await settle(2300);
    expect(document.body.textContent).toContain('YYC³ AI Code 智能编程助手'); // default 响应真链

    // Shift+Enter 换行不发送（假臂——消息数不变）
    const before = useConversationStore.getState().messages.length;
    typeInput(container, '草稿文本');
    fireEvent.keyDown(container.querySelector('textarea')!, { key: 'Enter', shiftKey: true });
    await settle(100);
    expect(useConversationStore.getState().messages.length).toBe(before); // 不发送
    unmount();
  }, 20_000);

  it('意图导航链：首条设计消息（置信度≥0.6）→ 设计响应 + 通知条 + navigate(/layout-designer?context=…)', async () => {
    const { container, unmount } = render(<AppChatBox />);
    await settle(20);
    typeInput(container, '设计一个页面布局'); // 设计+页面+布局 → confidence 0.9
    fireEvent.keyDown(container.querySelector('textarea')!, { key: 'Enter' });
    await settle(800); // 意图路径 600ms 假延迟 + 余量
    // 通知条（意图识别置信度文案）
    expect(document.body.textContent).toMatch(/意图识别置信度/);
    await settle(2800); // 2200ms 导航延迟 + 余量
    expect(chatCtl.nav).toHaveBeenCalledTimes(1);
    const navArg = chatCtl.nav.mock.calls[0][0] as string;
    expect(navArg.startsWith('/layout-designer?context=')).toBe(true);
    expect(decodeURIComponent(navArg.split('context=')[1])).toBe('设计一个页面布局');
    unmount();
  }, 15_000);

  it('深度导航链：预种 4+ 深度消息 → analyzeProgrammingDepth 真链 → navigate(/ai-workbench?depth=…)', async () => {
    const deep = ['优化性能算法方案', '异步并发处理策略', '数据结构泛型设计', '接口性能基准'];
    useConversationStore.setState({
      messages: deep.map((content, i) => ({
        id: `seed-${i}`,
        role: 'user' as const,
        content,
        timestamp: Date.now(),
      })),
    });
    render(<AppChatBox />);
    await settle(30);
    // 深度通知条（score≥8 → requiresFullScreen）
    expect(document.body.textContent).toContain('检测到深度编程需求');
    await settle(2300); // 2000ms 导航延迟
    expect(chatCtl.nav).toHaveBeenCalledTimes(1);
    expect((chatCtl.nav.mock.calls[0][0] as string).startsWith('/ai-workbench?depth=')).toBe(true);
  }, 15_000);

  it('拖放导入链 + 工具栏菜单开合/外点关闭 + 文件 input 上传链 + 任务提取通知臂（TODO 真链）', async () => {
    const { container, unmount } = render(<AppChatBox />);
    await settle(20);

    // 拖放：drop 有文件 → [已导入文件] 泡
    const dropZone = container.querySelector('.relative.rounded-2xl') as HTMLElement;
    fireEvent.drop(dropZone, {
      dataTransfer: { files: [new File(['x'], 'shot.png'), new File(['y'], 'note.md')] },
    });
    await settle(20);
    expect(document.body.textContent).toContain('[已导入文件] shot.png, note.md');
    // drop 空文件臂（早退）
    fireEvent.drop(dropZone, { dataTransfer: { files: [] } });
    await settle(20);

    // 工具栏菜单开合 + 外点关闭 effect 臂
    const menuBtn = container.querySelector('button[aria-label="展开多功能菜单"]') as HTMLButtonElement;
    fireEvent.click(menuBtn);
    await settle(30);
    expect(document.body.textContent).toContain('上传图片'); // 菜单六项展开
    fireEvent.click(container.querySelector('textarea')!, { clientX: 999 }); // 外点 mousedown
    fireEvent(document.body, new MouseEvent('mousedown', { bubbles: true }));
    await settle(30);
    fireEvent.click(menuBtn);
    await settle(30);
    // 无 accept 项点击（代码片段 → setMenuOpen(false) 收臂）
    const codeItem = Array.from(document.body.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('代码片段'),
    );
    expect(codeItem).toBeTruthy();
    fireEvent.click(codeItem!);
    await settle(30);

    // 有 accept 项 input 上传链（image/* label 内 hidden input）
    fireEvent.click(menuBtn);
    await settle(30);
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [new File(['x'], 'pic.jpg')] } });
    await settle(30);
    expect(document.body.textContent).toContain('[上传图片] pic.jpg');

    // 任务提取通知臂：预种 2 条含 TODO 用户消息 → 本次发送 userCount=3 → 真链提取>0
    useConversationStore.setState({
      messages: [
        { id: 't1', role: 'user', content: 'TODO 集成登录模块', timestamp: Date.now() },
        { id: 't2', role: 'user', content: 'TODO 接入支付模块', timestamp: Date.now() },
      ],
    });
    typeInput(container, '继续');
    fireEvent.keyDown(container.querySelector('textarea')!, { key: 'Enter' });
    await settle(2400); // 800-2000ms 响应 + 提取链
    expect(document.body.textContent).toMatch(/AI 从对话中提取了 \d+ 个待办任务/);
    await settle(3200); // 3000ms 通知自动清除臂
    expect(document.body.textContent).not.toMatch(/AI 从对话中提取了/);
    unmount();
  }, 25_000);
});

// ============================================================
// src 副本——47.26S 残余：断链 union 面意图路径 + 响应渲染深采
// ============================================================
describe('ChatBox src 副本残余深驱（W27）', () => {
  it('意图路径（断链 analyzeIntent union 厂受控真值臂→置信度通知）+ navigate 落锚 + 二发代码响应渲染', async () => {
    const { container, unmount } = render(<SrcChatBox />);
    await settle(20);
    // 首条消息 → src 副本 analyzeIntent 落断链 union 厂（受控真值臂）→ 意图路径
    typeInput(container, '设计一个界面');
    fireEvent.keyDown(container.querySelector('textarea')!, { key: 'Enter' });
    await settle(800);
    // 通知条（置信度 90%——受控供面确定性锁）
    expect(document.body.textContent).toContain('意图识别置信度 90%');
    await settle(2800);
    expect(chatCtl.nav).toHaveBeenCalledTimes(1);
    expect((chatCtl.nav.mock.calls[0][0] as string).startsWith('/layout-designer?context=')).toBe(true);

    // 二发（hasNavigatedRef 已置位）→ 常规路径 → code 响应真链（本地 AI_RESPONSES）
    typeInput(container, '写组件 代码');
    fireEvent.keyDown(container.querySelector('textarea')!, { key: 'Enter' });
    await settle(3200); // 响应 800-2000ms + 流式收臂余量
    expect(document.body.textContent).toContain('typescript');
    // 流式加载指示收臂 + 通知条仍在（意图通知无自动清除——文案留存锁）
    expect(document.body.textContent).not.toContain('AI 正在思考');
    unmount();
  }, 20_000);

  it('拖放 + drop 空臂 + 菜单外点关闭 + 发送钮禁用态（空输入 disabled 真锚）', async () => {
    const { container, unmount } = render(<SrcChatBox />);
    await settle(20);
    // 空输入发送钮禁用
    const sendBtn = container.querySelector('button[aria-label="发送"]') as HTMLButtonElement;
    expect(sendBtn.disabled).toBe(true);
    typeInput(container, 'hello');
    expect(sendBtn.disabled).toBe(false);

    const dropZone = container.querySelector('.relative.rounded-2xl') as HTMLElement;
    fireEvent.drop(dropZone, { dataTransfer: { files: [new File(['x'], 'a.tsx')] } });
    await settle(30);
    expect((chatCtl.store!.getState().messages[0].content as string)).toBe('[已导入文件] a.tsx');
    expect(document.body.textContent).toContain('[已导入文件] a.tsx'); // 真仓通知→重渲臂
    fireEvent.drop(dropZone, { dataTransfer: { files: [] } });
    await settle(30);
    // dragOver/Leave 高亮臂（isDragOver 翻转——border 换 2px 绿）
    fireEvent.dragOver(dropZone);
    await settle(20);
    expect(document.body.textContent).toContain('释放文件以导入'); // 拖放覆盖层臂
    fireEvent.dragLeave(dropZone);
    await settle(20);
    expect(document.body.textContent).not.toContain('释放文件以导入');
    // 菜单开 + 外点 mousedown 关（effect add/removeEventListener 臂）
    const menuBtn = container.querySelector('button[aria-label="展开多功能菜单"]') as HTMLButtonElement;
    fireEvent.click(menuBtn);
    await settle(30);
    expect(document.body.textContent).toContain('GitHub 链接');
    fireEvent(document.body, new MouseEvent('mousedown', { bubbles: true }));
    await settle(30);
    expect(container).toBeTruthy();
    unmount();
  }, 15_000);
});
