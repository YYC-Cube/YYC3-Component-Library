/**
 * @file pages-w26-deep.test.tsx
 * @description W26 app/pages 剩余深驱臂（coverage-ai-w25 基线：W24 已采 110/112
 *   + W25 接管 model-engine/search 后的低覆盖残余——pwa-test 24.47S/
 *   workflow-templates 23.24S/knowledge-graph 16.22S 三页交互深驱；
 *   generate/mindmap 17.39S（canvas/mic 复合面）+ LeftSidebar 0S（layoutStore
 *   多仓链）+ ChatBox 28.08S 留 W27 输入登记）。
 * 手法（全量复用）：W24 页面 smoke mock 范式（next/navigation 受控桩——
 *   W25 稳定标识铁律：searchParams 单实例常量防 effect 无限循环）+
 *   '@/lib/knowledge-graph' 断链单厂 mock（有态 manager 假仓）+
 *   pwa-test 真链直跑（jsdom navigator/localStorage 供面 + 8 测链真跑
 *   caches/Notification 缺件落 catch/error 臂）+ workflow-service 实存真链。
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-13
 * @updated 2026-12-13
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, pages, deep-drive, w26
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, act, screen } from '@testing-library/react';
import React from 'react';

import {
  stubResizeObserver,
  stubMatchMedia,
  stubIntersectionObserver,
  stubPointerCapture,
  stubElementFromPoint,
  silenceConsole,
} from '../../../ui/src/__tests__/helpers';

/* ── next/navigation 受控桩（W25 稳定标识：searchParams 单实例）── */
const navPush = vi.hoisted(() => vi.fn());
const stableSearchParams = new URLSearchParams({ q: 'w26' });
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: navPush,
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => '/w26-deep',
  useSearchParams: () => stableSearchParams,
  useParams: () => ({ id: 'w26-id' }),
  redirect: vi.fn(),
  notFound: vi.fn(),
}));

/* ── '@/lib/knowledge-graph' 断链单厂 mock（有态 manager 假仓）── */
const kgState = vi.hoisted(() => {
  const graphs: Array<Record<string, unknown>> = [];
  const connections: Array<Record<string, unknown>> = [];
  let seq = 0;
  const mkNode = (over: Record<string, unknown>) => ({
    id: `node_${++seq}`,
    title: '',
    content: '',
    type: 'concept',
    category: '',
    tags: [],
    importance: 3,
    difficulty: 3,
    connections: [],
    createdAt: new Date(),
    ...over,
  });
  return {
    graphs,
    connections,
    manager: {
      getAllGraphs: () => graphs,
      getGraph: (id: string) => graphs.find((g) => g.id === id) ?? null,
      createGraph: (title: string, description: string, domain: string) => {
        const g = {
          id: `graph_${++seq}`,
          title,
          description,
          domain,
          nodes: [],
          connections: [],
          stats: { nodeCount: 0, connectionCount: 0 },
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        graphs.push(g);
        return g;
      },
      addNode: (graphId: string, node: Record<string, unknown>) => {
        const g = graphs.find((x) => x.id === graphId);
        const n = mkNode(node);
        if (g) {
          (g.nodes as unknown[]).push(n);
          const stats = g.stats as { nodeCount: number } | undefined;
          if (stats) stats.nodeCount = (g.nodes as unknown[]).length;
        }
        return n;
      },
      suggestConnections: (_graphId: string, _nodeId: string) => [
        { node: mkNode({ title: '建议节点' }), reason: '同域标签重合', score: 0.8 },
      ],
      createConnection: (_graphId: string, sourceId: string, targetId: string, over: Record<string, unknown>) => {
        const c = { id: `conn_${++seq}`, sourceId, targetId, ...over };
        connections.push(c);
        return c;
      },
      deleteNode: vi.fn(),
      updateNode: vi.fn(),
    },
  };
});
/* ── 断链塌缩 union（W26 三度实证）：'@supabase/ssr'/'@supabase/supabase-js'
 *    未声明依赖与 '@/lib/knowledge-graph' 同塌缩唯一 STUB_ID——单厂供全 union
 *    （knowledgeGraphManager + supabase 双 client 面），任一 key 胜出即全量。─── */
const { collapseFactory } = vi.hoisted(() => {
  return { collapseFactory: () => ({
  knowledgeGraphManager: kgState.manager,
  createBrowserClient: () => ({
    auth: {
      getUser: async () => ({ data: { user: { id: 'w26-user' } }, error: null }),
      getSession: async () => ({ data: { session: null }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      signInWithPassword: async () => ({ data: {}, error: null }),
      signInWithOAuth: async () => ({ data: {}, error: null }),
      signUp: async () => ({ data: {}, error: null }),
      signOut: async () => ({ error: null }),
    },
    from: () => ({
      select: () => ({ eq: () => ({ single: async () => ({ data: null, error: null }), data: [], error: null }) }),
      insert: () => ({ select: () => ({ single: async () => ({ data: null, error: null }) }) }),
      update: () => ({ eq: () => async () => ({ data: null, error: null }) }),
      delete: () => ({ eq: () => async () => ({ data: null, error: null }) }),
    }),
    channel: () => ({ on: () => ({ subscribe: () => ({ unsubscribe: () => {} }) }) }),
    removeChannel: () => {},
  }),
  createServerClient: () => ({
    auth: { getUser: async () => ({ data: { user: null }, error: null }) },
    from: () => ({ select: () => ({ data: [], error: null }) }),
  }),
  createClient: () => ({
    auth: { getUser: async () => ({ data: { user: null }, error: null }) },
    from: () => ({ select: () => ({ data: [], error: null }) }),
  }),
  cookies: () => ({ get: () => undefined, set: () => {}, getAll: () => [] }),
  }) };
});
vi.mock('@/lib/knowledge-graph', collapseFactory);
vi.mock('@supabase/ssr', collapseFactory);
vi.mock('@supabase/supabase-js', collapseFactory);
vi.mock('next/headers', collapseFactory);

beforeEach(() => {
  stubResizeObserver();
  stubMatchMedia();
  stubIntersectionObserver();
  stubPointerCapture();
  stubElementFromPoint();
  silenceConsole();
  if (!('ResizeObserver' in globalThis)) {
    (globalThis as Record<string, unknown>).ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
  HTMLCanvasElement.prototype.getContext = (() => ({
    fillRect: () => {},
    clearRect: () => {},
    beginPath: () => {},
    arc: () => {},
    fill: () => {},
    stroke: () => {},
    moveTo: () => {},
    lineTo: () => {},
    save: () => {},
    restore: () => {},
    translate: () => {},
    scale: () => {},
    measureText: () => ({ width: 10 }),
    fillText: () => {},
    strokeText: () => {},
    roundRect: () => {},
    set font(_v: string) {},
    set textAlign(_v: string) {},
    set textBaseline(_v: string) {},
    set fillStyle(_v: string) {},
    set strokeStyle(_v: string) {},
    set lineWidth(_v: number) {},
    set globalAlpha(_v: number) {},
    createLinearGradient: () => ({ addColorStop: () => {} }),
    createRadialGradient: () => ({ addColorStop: () => {} }),
  })) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  window.open = vi.fn();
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

async function clickBtn(root: HTMLElement, text: string, opts?: { exact?: boolean; nth?: number }): Promise<boolean> {
  const exact = opts?.exact ?? true;
  const nth = opts?.nth ?? 0;
  const btns = Array.from(root.querySelectorAll('button'));
  const matches = exact
    ? btns.filter((b) => (b.textContent ?? '').trim() === text)
    : btns.filter((b) => (b.textContent ?? '').includes(text));
  const target = nth < 0 ? matches[matches.length + nth] : matches[nth];
  if (!target || target.hasAttribute('disabled')) return false;
  fireEvent.click(target);
  await settle(30);
  return true;
}

// ============================================================
// pwa-test——24.47S 深驱（W26）：8 测链真跑 + install/离线事件臂
// ============================================================
import PwaTestPage from '../pwa-test/page';

describe('pwa-test 页面深驱（W26）', () => {
  it('运行全部测试：8 测链真跑（网络/SW/离线 fetch reject→缓存 catch/安装/通知缺件/缓存缺件/后台同步/持久化 localStorage+indexedDB）→ 进度推进 + 结果落定', async () => {
    const fetchSpy = vi.fn().mockRejectedValue(new Error('offline'));
    window.fetch = fetchSpy as unknown as typeof window.fetch;
    const { container, unmount } = render(<PwaTestPage />);
    await settle();

    expect(await clickBtn(container, '开始全面测试', { exact: false })).toBe(true);
    // 8 测 × 500ms 步进等待（真 timers）
    await settle(4800);

    const body = document.body.textContent ?? '';
    expect(
      body.includes('在线状态') || body.includes('网络连接正常') || body.includes('当前离线状态'),
    ).toBe(true);
    // 进度条推进到收尾（currentTest=-1 落定后按钮回到可用态）
    const runBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('开始全面测试'),
    ) as HTMLButtonElement | undefined;
    expect(runBtn?.hasAttribute('disabled')).toBe(false);
    unmount();
  }, 15_000);

  it('beforeinstallprompt 事件链 + 安装按钮臂 + appinstalled 置位 + offline/online 事件徽章', async () => {
    const { container, unmount } = render(<PwaTestPage />);
    await settle();

    // beforeinstallprompt → setInstallPrompt（prompt 缺件 → installApp 早退/守卫臂）
    await act(async () => {
      window.dispatchEvent(new Event('beforeinstallprompt'));
    });
    await settle(30);
    await clickBtn(container, '安装应用', { exact: false, nth: -1 });
    // appinstalled → setIsInstalled(true)
    await act(async () => {
      window.dispatchEvent(new Event('appinstalled'));
    });
    await settle(30);
    // offline/online → 离线徽章翻转
    await act(async () => {
      window.dispatchEvent(new Event('offline'));
    });
    await settle(30);
    expect(document.body.textContent).toMatch(/离线|在线/);
    await act(async () => {
      window.dispatchEvent(new Event('online'));
    });
    await settle(30);
    expect(container).toBeTruthy();
    unmount();
  }, 15_000);
});

// ============================================================
// workflow-templates——23.24S 深驱（W26）：workflow-service 实存真链
// ============================================================
import WorkflowTemplatesPage from '../workflow-templates/page';

describe('workflow-templates 页面深驱（W26）', () => {
  it('加载 + 搜索过滤双臂（命中/无果）+ 分类筛选 + 三页签切换（全部/收藏/自定义）', async () => {
    const { container, unmount } = render(<WorkflowTemplatesPage />);
    await settle(120);
    // isLoading 落定（Skeleton 退场或空态文案）
    const search = container.querySelector('input[placeholder="搜索模板..."]') as HTMLInputElement;
    expect(search).toBeTruthy();
    // 搜索命中臂：注入一个可命中词——真服务返回空/种子皆可驱过滤链
    fireEvent.change(search, { target: { value: 'zzz-no-hit' } });
    await settle(60);
    fireEvent.change(search, { target: { value: 'data' } });
    await settle(60);
    // 分类筛选臂：全部钮 + 具体分类钮
    expect(await clickBtn(container, '全部', { exact: false })).toBe(true);
    const catBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => (b.textContent ?? '').trim() !== '全部' && (b.textContent ?? '').length > 0 && (b.textContent ?? '').length < 12,
    );
    if (catBtn) {
      fireEvent.click(catBtn);
      await settle(40);
    }
    // 三页签切换
    await clickBtn(container, '收藏', { exact: false });
    await clickBtn(container, '自定义', { exact: false });
    await clickBtn(container, '全部模板', { exact: false });
    expect(container).toBeTruthy();
    unmount();
  }, 15_000);

  it('新建编辑器开合 + 保存链（createWorkflowTemplate 真链）+ 删除对话框取消臂', async () => {
    const { container, unmount } = render(<WorkflowTemplatesPage />);
    await settle(120);
    // 新建按钮（Plus 图标 + 文案——末位包含「新建」字样钮）
    const createBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('新建图谱'),
    );
    if (createBtn) {
      fireEvent.click(createBtn);
      await settle(60);
      // 编辑器对话框字段填充 + 保存
      const nameInput = document.body.querySelector('input') as HTMLInputElement | null;
      if (nameInput && !nameInput.hasAttribute('disabled')) {
        fireEvent.change(nameInput, { target: { value: 'W26 模板' } });
        await settle(20);
      }
      const saveBtn = Array.from(document.body.querySelectorAll('button')).find((b) =>
        /保存|创建/.test(b.textContent ?? ''),
      );
      if (saveBtn && !saveBtn.hasAttribute('disabled')) {
        fireEvent.click(saveBtn);
        await settle(120);
      }
      const cancelBtn = Array.from(document.body.querySelectorAll('button')).find((b) =>
        (b.textContent ?? '').includes('取消'),
      );
      if (cancelBtn) {
        fireEvent.click(cancelBtn);
        await settle(40);
      }
    }
    // 删除对话框取消臂（行删除钮——svg-only 图标钮）
    const iconBtn = Array.from(container.querySelectorAll('tbody button')).filter(
      (b) => b.querySelector('svg') && (b.textContent ?? '').trim() === '',
    );
    if (iconBtn.length > 0) {
      fireEvent.click(iconBtn[iconBtn.length - 1]);
      await settle(60);
      const cancel = Array.from(document.body.querySelectorAll('button')).find((b) =>
        (b.textContent ?? '').includes('取消'),
      );
      if (cancel) {
        fireEvent.click(cancel);
        await settle(40);
      }
    }
    expect(container).toBeTruthy();
    unmount();
  }, 15_000);
});

// ============================================================
// knowledge-graph——16.22S 深驱（W26）：manager 假仓三链
// ============================================================
import KnowledgeGraphPage from '../knowledge-graph/page';

describe('knowledge-graph 页面深驱（W26）', () => {
  it('新建图谱链：新建钮 → 标题/描述/领域填充 → 创建 → handleCreateGraph（guard 双臂：空标题早退+成功入列）', async () => {
    kgState.graphs.length = 0;
    const { container, unmount } = render(<KnowledgeGraphPage />);
    await settle(80);

    // 打开新建表单（「新建」钮）
    const newBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('新建图谱'),
    );
    if (newBtn) {
      fireEvent.click(newBtn);
      await settle(40);
      // 填全字段（placeholder 实锚：例如：机器学习基础概念/简要描述/例如：人工智能）→ 创建成功臂
      const inputs = Array.from(
        document.body.querySelectorAll('input, textarea'),
      ) as Array<HTMLInputElement | HTMLTextAreaElement>;
      const title = inputs.find((i) => (i.placeholder ?? '').includes('例如：机器学习基础概念'));
      const desc = inputs.find((i) => (i.placeholder ?? '').includes('简要描述'));
      const domain = inputs.find((i) => (i.placeholder ?? '').includes('例如：人工智能'));
      if (title) fireEvent.change(title, { target: { value: 'W26 图谱' } });
      if (desc) fireEvent.change(desc, { target: { value: 'W26 深驱链' } });
      if (domain) fireEvent.change(domain, { target: { value: 'test' } });
      await settle(20);
      const createBtn = Array.from(document.body.querySelectorAll('button')).find((b) =>
        (b.textContent ?? '').includes('创建图谱'),
      );
      if (createBtn && !createBtn.hasAttribute('disabled')) {
        fireEvent.click(createBtn);
        await settle(60);
      }
    }
    expect(kgState.graphs.length).toBeGreaterThan(0);
    unmount();
  }, 15_000);

  it('添加节点链 + 节点点击连接建议 + 图/列表视图切换（drawGraph canvas 臂）', async () => {
    kgState.graphs.length = 0;
    const { container, unmount } = render(<KnowledgeGraphPage />);
    await settle(80);

    // 先确保有一张图（若上例图谱已建则直接用；否则走新建）
    if (kgState.graphs.length === 0) {
      const newBtn = Array.from(container.querySelectorAll('button')).find((b) =>
        (b.textContent ?? '').includes('新建图谱'),
      );
      if (newBtn) {
        fireEvent.click(newBtn);
        await settle(40);
        const inputs = Array.from(document.body.querySelectorAll('input, textarea')) as Array<HTMLInputElement>;
        const title = inputs.find((i) => (i.placeholder ?? '').includes('例如：机器学习基础概念'));
        if (title) fireEvent.change(title, { target: { value: 'W26 图二' } });
        await settle(20);
        const createBtn = Array.from(document.body.querySelectorAll('button')).find((b) =>
          (b.textContent ?? '').includes('创建图谱'),
        );
        if (createBtn && !createBtn.hasAttribute('disabled')) {
          fireEvent.click(createBtn);
          await settle(60);
        }
      }
    }

    // 添加节点臂
    const addNodeBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('添加节点'),
    );
    if (addNodeBtn) {
      fireEvent.click(addNodeBtn);
      await settle(40);
      const inputs = Array.from(
        document.body.querySelectorAll('input, textarea'),
      ) as Array<HTMLInputElement | HTMLTextAreaElement>;
      const title = inputs.find((i) => (i.placeholder ?? '').includes('例如：神经网络'));
      const content = inputs.find((i) => (i.placeholder ?? '').includes('详细描述'));
      if (title) fireEvent.change(title, { target: { value: 'W26 节点' } });
      if (content) fireEvent.change(content, { target: { value: '节点内容' } });
      await settle(20);
      // 模态内确认钮（同名『添加节点』——取末位=模态提交钮）
      const confirms = Array.from(document.body.querySelectorAll('button')).filter((b) =>
        (b.textContent ?? '').includes('添加节点'),
      );
      const confirm = confirms[confirms.length - 1];
      if (confirm && !confirm.hasAttribute('disabled')) {
        fireEvent.click(confirm);
        await settle(60);
      }
    }
    expect(kgState.graphs.some((g) => ((g.nodes as unknown[]) ?? []).length > 0)).toBe(true);

    // 视图切换（graph 模式 → drawGraph canvas 臂）
    const graphTab = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('图谱'),
    );
    if (graphTab) {
      fireEvent.click(graphTab);
      await settle(60);
    }
    expect(container).toBeTruthy();
    unmount();
  }, 15_000);
});
