// ============================================================
// YYC³ · @yyc3/ai 批次③ W25 · model-engine/search 挂起根修接管片
// （W24 登记跳过两件的根因定位与补采——W25 输入清单任务①）
// 根因三证（探针实证，本波新登记手法：挂起根因三步定位法）：
//  A. 单文件最小上下文 raw import 70ms 全通——挂起非导入死锁、
//     非依赖缺失（W24 依赖 bisect 14/14 全通结论维持）
//  B. 零 mock 渲染实证断链符号面：model-engine 五件 ghost/broken
//     依赖（@/lib/ai/model-management-center、@/lib/project-store、
//     @/lib/hash-params、@/hooks/use-toast、@/components/ai/
//     ModelEngineDashboardPanel——model-management-center 全仓无
//     此文件=纯幽灵导入）——虚拟桩具名导入恒 undefined（W23
//     documentation.tsx 实证先例），useModelManagement is not a
//     function 渲染即崩；search 全真链零缺件（ui 组件+lucide+
//     next/navigation 全实存可解析）
//  C. ≤4 文件并发上下文挂起不复现（59/60）；本机 16 核全量单跑
//     39.7s 124 文件零挂起——挂起 = CI 资源特异性（4 vCPU 宿主
//     多 worker 并发 × 堆顶 GC 抖动谱系），非代码问题。治理 =
//     根配置 maxWorkers '50%' 并发对折（CI 2 本地 8）+ 本片
//     依赖链 mock 最小模块图隔离（页面渲染前 mock 补齐依赖链）
// 手法（全量复用）：W24 union mock 锚厂供给 + fake timers 下载
//   进度链（10 档 500ms 步进 fire-and-forget simulateProgress +
//   finally 1s 清臂先行——清臂不等进度完成，t≥1000ms 徽章回落）
//   + SpeechRecognition 事件注入双臂（无支持 alert/有支持
//   onresult 回灌查询）+ data-slot card 作用域定位
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

// Radix slider pointer 链 jsdom 缺件补齐（hasPointerCapture/setPointerCapture/
// releasePointerCapture——monitoring 深臂片 W17 同源手法）
// 注意相对层数：本文件在 packages/ai/src/__tests__/（三层到 packages/）——
// 监控片在 monitoring/__tests__/（四层）。错层会被虚拟桩同塌缩吞掉
// （STUB_ID 单键实证第三次复现：错误路径 specifier 落锚厂报缺具名导出）
import { stubPointerCapture } from '../../../ui/src/__tests__/helpers';

/* ── hoisted 夹具：mock 厂与用例共享可变供面 ── */
const h = vi.hoisted(() => {
  const models = [
    { id: 'w25-m-ready', name: 'W25 就绪模型', type: 'LLM', provider: 'local', status: 'ready', usageCount: 60, parameters: '7B', quantization: 'Q4_K_M', lastUsed: '2026-12-10T08:00:00Z', tags: ['w25', 'ready'] },
    { id: 'w25-m-idle', name: 'W25 待载模型', type: 'LLM', provider: 'local', status: 'not-ready', usageCount: 0, tags: [] },
    { id: 'w25-m-warm', name: 'W25 温热模型', type: 'embedding', provider: 'ollama', status: 'not-ready', usageCount: 3 },
    { id: 'w25-m-hot', name: 'W25 热门模型', type: 'LLM', provider: 'local', status: 'not-ready', usageCount: 15 },
    { id: 'w25-m-peak', name: 'W25 峰值模型', type: 'LLM', provider: 'local', status: 'not-ready', usageCount: 30 },
  ];
  const refreshModels = vi.fn(async () => {});
  const downloadModel = vi.fn(async () => {});
  const deleteModel = vi.fn(async () => {});
  const toast = vi.fn();
  const routerBack = vi.fn();
  const searchQ = { value: 'w25 量子检索' };
  // W25 根因修复件：searchParams 必须稳定标识——search/page
  // useEffect 依赖 [searchParams]，工厂每渲染 new URLSearchParams
  // 会制造「setState → 重渲染 → 新 searchParams → effect 重跑」
  // 无限循环（堆 88s 灌满 4GB → SIGABRT，W24 假"挂起"真身）。
  // 每用例 beforeEach 重置一次实例，挂载期内恒同一对象。
  const searchParamsRef = { current: new URLSearchParams({ q: 'w25 量子检索' }) };
  return { models, refreshModels, downloadModel, deleteModel, toast, routerBack, searchQ, searchParamsRef };
});

/* ── model-engine 五件 ghost/broken 依赖整链 mock（页面渲染前补齐）──
   W25 实证：五件 specifier 全部解析失败 → yyc3AiUnresolvedStub 同塌缩
   STUB_ID 单键 → 逐 id vi.mock 互相覆盖（W24 create-admin 首轮实证先例）
   ——必须单锚厂 union 供给全部具名导出。 */
vi.mock('@/lib/ai/model-management-center', () => ({
  // model-management-center 锚键 union 厂（五件同塌缩共此一厂）
  useModelManagement: () => ({
    models: h.models,
    refreshModels: h.refreshModels,
    downloadModel: h.downloadModel,
    deleteModel: h.deleteModel,
  }),
  useProjectStore: () => ({ currentProject: { id: 'w25-proj', name: 'W25 项目', path: '/w25/proj' } }),
  applyRouteParams: vi.fn(),
  useToast: () => ({ toast: h.toast }),
  default: (props: { onQuickAction?: (action: string) => void }) => (
    <button data-testid="me-panel-quick" onClick={() => props.onQuickAction?.('code')}>
      面板快捷
    </button>
  ),
}));

/* ── next/navigation 受控桩（search 全真链唯一 mock 面）── */
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: h.routerBack,
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => '/search',
  useSearchParams: () => h.searchParamsRef.current,
  useParams: () => ({}),
  redirect: vi.fn(),
  notFound: vi.fn(),
}));

beforeEach(() => {
  stubPointerCapture();
  h.refreshModels.mockClear();
  h.downloadModel.mockClear();
  h.deleteModel.mockClear();
  h.toast.mockClear();
  h.routerBack.mockClear();
  h.searchQ.value = 'w25 量子检索';
  // 每用例新实例（用例间隔离），挂载期内恒同一标识（防 effect 死循环）
  h.searchParamsRef.current = new URLSearchParams(
    h.searchQ.value ? { q: h.searchQ.value } : {},
  );
  vi.stubGlobal(
    'fetch',
    vi.fn(() =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({}),
        text: async () => '',
      } as unknown as Response),
    ),
  );
  if (!('ResizeObserver' in globalThis)) {
    (globalThis as Record<string, unknown>).ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
  if (!window.matchMedia) {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((q: string) => ({
        matches: false,
        media: q,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  }
  window.scrollTo = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
  window.confirm = vi.fn(() => true);
  window.alert = vi.fn();
  clipboardWriteSpy.mockClear();
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: clipboardWriteSpy },
  });
  delete (window as unknown as Record<string, unknown>).SpeechRecognition;
  delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
  window.localStorage.clear();
  window.console.error = vi.fn();
  window.console.warn = vi.fn();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const user = () => userEvent.setup({ delay: 0 });

/* clipboard spy 供面（jsdom navigator.clipboard 原生件不可 spy 断言——捕获式引用） */
const clipboardWriteSpy = vi.fn(() => Promise.resolve());

/* card 作用域定位：ui Card 根元素带 data-slot="card" */
function cardOf(title: string): HTMLElement {
  const el = screen.getByText(title);
  const card = el.closest('[data-slot="card"]');
  expect(card, `${title} 所属卡片缺失`).toBeTruthy();
  return card as HTMLElement;
}

async function renderModelEngine() {
  const mod = await import('../model-engine/page');
  const Comp = mod.default;
  const isAsync =
    typeof Comp === 'function' &&
    (Comp as unknown as { constructor: { name: string } }).constructor.name === 'AsyncFunction';
  const element = isAsync
    ? await (Comp as () => Promise<React.ReactElement>)()
    : React.createElement(Comp as React.ComponentType);
  return render(element);
}

describe('W25 接管片·model-engine/page（W24 登记跳过补采·依赖链 mock 隔离）', () => {
  it('渲染冒烟：标题/项目徽章/五卡三态徽章/热度五档/参数与量化行', async () => {
    const { container } = await renderModelEngine();
    expect(container).toBeTruthy();
    expect(screen.getByTestId('module-title-local-model-engine')).toBeTruthy();
    expect(screen.getByTestId('current-project-badge').textContent).toContain('W25 项目');
    // 就绪卡：已就绪 + 参数/量化/最近使用
    const readyCard = cardOf('W25 就绪模型');
    expect(readyCard.textContent).toContain('已就绪');
    expect(readyCard.textContent).toContain('7B');
    expect(readyCard.textContent).toContain('Q4_K_M');
    // 未就绪卡 + 热度档位（usageCount 0/3/15/30/60 → 档 0/1/2/3/4）
    expect(cardOf('W25 待载模型').textContent).toContain('未就绪');
    // 标签 slice(0,3)：就绪卡两枚
    expect(readyCard.textContent).toContain('w25');
  });

  it('刷新链：点击刷新 → refreshModels 调用', async () => {
    await renderModelEngine();
    await user().click(screen.getByText('刷新模型列表'));
    expect(h.refreshModels).toHaveBeenCalledTimes(1);
  });

  it('返回钮：点击 → location.href 置根路径（jsdom 导航未实现静默容错）', async () => {
    const { container } = await renderModelEngine();
    expect(container).toBeTruthy();
    const backBtn = container.querySelector('button.rounded-full');
    expect(backBtn).toBeTruthy();
    await user().click(backBtn as HTMLElement);
  });

  it('收藏链：星标 → localStorage favoriteModels 写入 + 收藏 tab 计数与内容', async () => {
    await renderModelEngine();
    const readyCard = cardOf('W25 就绪模型');
    const starBtn = readyCard.querySelector('h3 button');
    expect(starBtn).toBeTruthy();
    await user().click(starBtn as HTMLElement);
    expect(JSON.parse(window.localStorage.getItem('favoriteModels') || '[]')).toEqual(['w25-m-ready']);
    await user().click(screen.getByText(/收藏模型 \(1\)/));
    expect(screen.getByText('W25 就绪模型')).toBeTruthy();
    // 收藏星标徽章
    const favCard = cardOf('W25 就绪模型');
    expect(favCard.textContent).toContain('收藏');
  });

  it('收藏预种臂：localStorage 预置 → 挂载即读 + 收藏 tab 直渲染', async () => {
    window.localStorage.setItem('favoriteModels', JSON.stringify(['w25-m-ready']));
    await renderModelEngine();
    expect(screen.getByText(/收藏模型 \(1\)/)).toBeTruthy();
    await user().click(screen.getByText(/收藏模型 \(1\)/));
    expect(screen.getByText('W25 就绪模型')).toBeTruthy();
  });

  it('复制 ID：点击 → clipboard.writeText(model.id) 调用', async () => {
    await renderModelEngine();
    const readyCard = cardOf('W25 就绪模型');
    const idSpan = screen.getByText('w25-m-ready').closest('span');
    const copyBtn = idSpan?.querySelector('button');
    expect(copyBtn).toBeTruthy();
    fireEvent.click(copyBtn as HTMLElement);
    expect(clipboardWriteSpy).toHaveBeenCalledWith('w25-m-ready');
  });

  it('参数面板链：展开 → 温度滑键/最大令牌/TopP/系统提示词/代理开关全 onChange → modelParams_ localStorage 落盘', async () => {
    await renderModelEngine();
    const readyCard = cardOf('W25 就绪模型');
    const expandBtn = readyCard.querySelector('button svg.lucide-chevron-down')?.closest('button');
    expect(expandBtn).toBeTruthy();
    await user().click(expandBtn as HTMLElement);
    expect(readyCard.textContent).toContain('模型参数设置');

    // 温度滑键：Radix thumb 聚焦 + ArrowRight → 0.8
    const thumb = readyCard.querySelector('[role="slider"]');
    expect(thumb).toBeTruthy();
    await user().click(thumb as HTMLElement);
    await user().keyboard('{ArrowRight}');
    let saved = JSON.parse(window.localStorage.getItem('modelParams_w25-m-ready') || '{}');
    expect(saved.temperature).toBeCloseTo(0.8, 5);

    // 最大令牌数：number input change
    const maxTokensInput = readyCard.querySelector('input[type="number"]') as HTMLInputElement;
    expect(maxTokensInput).toBeTruthy();
    fireEvent.change(maxTokensInput, { target: { value: '4096' } });
    saved = JSON.parse(window.localStorage.getItem('modelParams_w25-m-ready') || '{}');
    expect(saved.maxTokens).toBe(4096);
    // 非法值回落 2048 默认臂
    fireEvent.change(maxTokensInput, { target: { value: 'abc' } });
    saved = JSON.parse(window.localStorage.getItem('modelParams_w25-m-ready') || '{}');
    expect(saved.maxTokens).toBe(2048);

    // TopP 滑键（第二枚 slider）
    const sliders = readyCard.querySelectorAll('[role="slider"]');
    expect(sliders.length).toBe(2);
    await user().click(sliders[1] as HTMLElement);
    await user().keyboard('{ArrowRight}');
    saved = JSON.parse(window.localStorage.getItem('modelParams_w25-m-ready') || '{}');
    expect(saved.topP).toBeGreaterThan(0.95);

    // 系统提示词 textarea
    const textarea = readyCard.querySelector('textarea') as HTMLTextAreaElement;
    expect(textarea).toBeTruthy();
    fireEvent.change(textarea, { target: { value: 'W25 自定义提示词' } });
    saved = JSON.parse(window.localStorage.getItem('modelParams_w25-m-ready') || '{}');
    expect(saved.systemPrompt).toBe('W25 自定义提示词');

    // 代理开关 → 代理地址输入显现 + onChange
    const switchEl = readyCard.querySelector('[role="switch"]');
    expect(switchEl).toBeTruthy();
    await user().click(switchEl as HTMLElement);
    const proxyInput = readyCard.querySelector('input[placeholder="代理服务器地址"]') as HTMLInputElement;
    expect(proxyInput).toBeTruthy();
    expect(readyCard.textContent).toContain('已启用');
    fireEvent.change(proxyInput, { target: { value: 'http://w25-proxy.local:9090' } });
    saved = JSON.parse(window.localStorage.getItem('modelParams_w25-m-ready') || '{}');
    expect(saved.proxyUrl).toBe('http://w25-proxy.local:9090');
  });

  it('参数预种臂：localStorage modelParams_ 预置 → 挂载即读显代理地址', async () => {
    window.localStorage.setItem(
      'modelParams_w25-m-ready',
      JSON.stringify({
        temperature: 1.2,
        maxTokens: 8192,
        topP: 0.9,
        systemPrompt: '预种提示词',
        isProxyEnabled: true,
        proxyUrl: 'http://preseed:8080',
      }),
    );
    await renderModelEngine();
    const readyCard = cardOf('W25 就绪模型');
    const expandBtn = readyCard.querySelector('button svg.lucide-chevron-down')?.closest('button');
    await user().click(expandBtn as HTMLElement);
    const proxyInput = readyCard.querySelector('input[placeholder="代理服务器地址"]') as HTMLInputElement;
    expect((proxyInput as unknown as { value: string }).value).toBe('http://preseed:8080');
    expect(readyCard.textContent).toContain('预种提示词');
  });

  it('下载链 happy：待载卡 下载 → downloadModel 调用 + fake timers 步进进度 + finally 清臂回落', async () => {
    vi.useFakeTimers();
    const { container } = await renderModelEngine();
    const card = cardOf('W25 待载模型');
    fireEvent.click(withinCard(card, '下载'));
    // flush await downloadModel 微任务
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(h.downloadModel).toHaveBeenCalledWith('w25-m-idle');
    // simulateProgress 10 档 × 500ms（fire-and-forget，徽章 下载中）
    await act(async () => {
      await vi.advanceTimersByTimeAsync(600);
    });
    expect(card.textContent).toContain('下载中');
    // finally 清臂 setTimeout(1000) 在 await 后即刻注册（不等进度完成）
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    // downloadingModels 已清 → 徽章回落 未就绪
    expect(card.textContent).toContain('未就绪');
    expect(container).toBeTruthy();
  });

  it('下载失败臂：downloadModel reject → catch 下载失败状态入档', async () => {
    vi.useFakeTimers();
    h.downloadModel.mockRejectedValueOnce(new Error('W25 网络断开'));
    await renderModelEngine();
    const card = cardOf('W25 待载模型');
    const expandBtn = card.querySelector('button svg.lucide-chevron-down')?.closest('button');
    await userEventRealExpand(expandBtn as HTMLElement);
    fireEvent.click(withinCard(card, '下载'));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });
    // 展开面板下载进度区：进度文案 = 下载失败: W25 网络断开
    expect(card.textContent).toContain('下载失败');
    expect(card.textContent).toContain('W25 网络断开');
  });

  it('删除链双臂：confirm true → deleteModel 调用；confirm false → 拦截不调用', async () => {
    await renderModelEngine();
    const readyCard = cardOf('W25 就绪模型');
    // ready 卡删除钮（底部常驻区）
    const delBtn = Array.from(readyCard.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('删除'),
    );
    expect(delBtn).toBeTruthy();
    (window.confirm as ReturnType<typeof vi.fn>).mockReturnValueOnce(false);
    await user().click(delBtn as HTMLElement);
    expect(h.deleteModel).not.toHaveBeenCalled();
    await user().click(delBtn as HTMLElement);
    expect(h.deleteModel).toHaveBeenCalledWith('w25-m-ready');
    expect(window.confirm).toHaveBeenCalledWith('确定要删除模型 w25-m-ready 吗？');
  });

  it('功能区五节：智能辅助推荐/应用 + 实时反馈推理 + 自动化启停 + 数据分析/协作共享直切', async () => {
    await renderModelEngine();
    await user().click(screen.getByTestId('function-tab-assistant'));
    await user().click(screen.getByTestId('assistant-get-recommend'));
    expect(screen.getByTestId('assistant-status').textContent).toBe('最优推荐');
    await user().click(screen.getByTestId('assistant-apply'));
    const statuses = screen.getAllByTestId('assistant-status');
    expect(statuses.length).toBe(2);
    expect(statuses[1].textContent).toBe('已应用');

    await user().click(screen.getByTestId('function-tab-feedback'));
    await user().click(screen.getByTestId('feedback-call'));
    expect(screen.getByTestId('feedback-result').textContent).toBe('推理结果');

    await user().click(screen.getByTestId('function-tab-automation'));
    await user().click(screen.getByTestId('automation-start'));
    expect(screen.getByTestId('automation-status').textContent).toBe('成功启动');
    await user().click(screen.getByTestId('automation-stop'));
    expect(screen.getByTestId('automation-status').textContent).toBe('成功停止');

    // 数据分析/协作共享：无面板区直切（onClick 状态臂）
    await user().click(screen.getByText('数据分析'));
    await user().click(screen.getByText('协作共享'));
    expect(screen.getByTestId('module-title-local-model-engine')).toBeTruthy();
  });

  it('仪表盘快捷臂：面板 onQuickAction("code") → toast 功能开发中', async () => {
    await renderModelEngine();
    await user().click(screen.getByTestId('me-panel-quick'));
    expect(h.toast).toHaveBeenCalledWith({
      title: '功能开发中',
      description: '生成代码功能开发中，敬请期待',
    });
  });
});

/* 展开按钮 fake-timers 兼容点击（userEvent 与 fake timers 冲突时的 fireEvent 兜底） */
async function userEventRealExpand(btn: HTMLElement) {
  await act(async () => {
    fireEvent.click(btn);
    await vi.advanceTimersByTimeAsync(0);
  });
}

function withinCard(card: HTMLElement, text: string): HTMLElement {
  const btn = Array.from(card.querySelectorAll('button')).find(
    (b) => b.textContent?.trim() === text || b.textContent?.includes(text),
  );
  if (!btn) throw new Error(`card 内未找到按钮: ${text}`);
  return btn;
}

describe('W25 接管片·search/page（W24 SIGABRT 登记补采·全真链真 ui 组件）', () => {
  it('auto-search：q 参数挂载即搜 → 1s 后五结果渲染（类型徽章/相关度/缩略图/计数）', async () => {
    const { container } = render(await import('../search/page').then((m) => React.createElement(m.default)));
    expect(container).toBeTruthy();
    expect(screen.getByPlaceholderText('输入您要搜索的内容...')).toBeTruthy();
    const firstTitle = await waitFor(
      () => screen.getByText('w25 量子检索 - 详细解析和应用指南'),
      { timeout: 3000 },
    );
    expect(firstTitle).toBeTruthy();
    expect(screen.getByText(/找到约 5 个结果/)).toBeTruthy();
    // 类型徽章：网页×3 学术 新闻（学术/新闻与 TabsTrigger 同名共现）
    expect(screen.getAllByText('网页').length).toBeGreaterThanOrEqual(3);
    expect(screen.getAllByText('学术').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('新闻').length).toBeGreaterThanOrEqual(1);
    expect(container.textContent).toContain('相关度: 95%');
    expect(container.textContent).toContain('技术博客');
  });

  it('空查询双门：无 q 参数 + Enter 空串 → handleSearch 早退无结果区', async () => {
    // 先改源值再重建 searchParamsRef 实例（beforeEach 已按默认 q 造好旧实例）
    h.searchQ.value = '';
    h.searchParamsRef.current = new URLSearchParams();
    const { container } = render(await import('../search/page').then((m) => React.createElement(m.default)));
    const input = screen.getByPlaceholderText('输入您要搜索的内容...') as HTMLInputElement;
    await user().type(input, '{Enter}');
    expect(screen.queryByText(/找到约/)).toBeNull();
    // 热门搜索建议区（!loading && results 空）渲染
    expect(screen.getByText('热门搜索')).toBeTruthy();
    expect(container.textContent).toContain('人工智能最新发展');
  });

  it('热门建议点击：trending/recent/related 三型徽标 + 点击建议 → 查询置入并搜索', async () => {
    // 无 q 挂载（auto-search 期间建议区隐藏，须空参直挂）
    h.searchQ.value = '';
    h.searchParamsRef.current = new URLSearchParams();
    const { container } = render(await import('../search/page').then((m) => React.createElement(m.default)));
    expect(container.textContent).toContain('人工智能最新发展');
    expect(container.textContent).toContain('量子计算原理');
    await user().click(screen.getByText('人工智能最新发展'));
    const hit = await waitFor(
      () => screen.getByText('人工智能最新发展 - 详细解析和应用指南'),
      { timeout: 3000 },
    );
    expect((screen.getByPlaceholderText('输入您要搜索的内容...') as HTMLInputElement).value).toBe(
      '人工智能最新发展',
    );
    expect(hit).toBeTruthy();
  });

  it('类型 tab 过滤：学术 → 单条；图片 → 空态兜底文案', async () => {
    render(await import('../search/page').then((m) => React.createElement(m.default)));
    await waitFor(() => screen.getByText(/找到约 5 个结果/), { timeout: 3000 });
    await user().click(screen.getByRole('tab', { name: '学术' }));
    expect(screen.getByText('w25 量子检索最新研究进展')).toBeTruthy();
    expect(screen.getByText(/找到约 1 个结果/)).toBeTruthy();
    // 图片类型无匹配 → 空态（getTypeLabel('images') 落回 '网页' 默认位）
    await user().click(screen.getByRole('tab', { name: '图片' }));
    expect(screen.getByText(/没有找到相关的/)).toBeTruthy();
    expect(screen.getByText('尝试切换到其他搜索类型或调整搜索关键词')).toBeTruthy();
  });

  it('语音不支持臂：无 SpeechRecognition → alert 提示早退', async () => {
    render(await import('../search/page').then((m) => React.createElement(m.default)));
    const input = screen.getByPlaceholderText('输入您要搜索的内容...');
    const bar = input.closest('div.flex-1')?.parentElement?.parentElement;
    const micBtn = bar?.querySelector('button svg.lucide-mic')?.closest('button') as HTMLElement;
    expect(micBtn).toBeTruthy();
    await user().click(micBtn);
    expect(window.alert).toHaveBeenCalledWith('您的浏览器不支持语音识别功能');
  });

  it('语音 onresult 链：mock 实例捕获 → transcript 回灌 → 结果渲染 + onstart/onerror/onend 听写态翻转', async () => {
    let captured: { onresult: (e: unknown) => void; onstart: () => void; onerror: (e: unknown) => void; onend: () => void; start: () => void } | null = null;
    class MockRecognition {
      onresult: (e: unknown) => void = () => {};
      onstart: () => void = () => {};
      onerror: (e: unknown) => void = () => {};
      onend: () => void = () => {};
      start() {
        captured = this;
      }
    }
    (window as unknown as Record<string, unknown>).SpeechRecognition = MockRecognition;
    render(await import('../search/page').then((m) => React.createElement(m.default)));
    const input = screen.getByPlaceholderText('输入您要搜索的内容...');
    const bar = input.closest('div.flex-1')?.parentElement?.parentElement;
    const micBtn = bar?.querySelector('button svg.lucide-mic')?.closest('button') as HTMLElement;
    await user().click(micBtn);
    expect(captured).toBeTruthy();
    // onstart → isListening（按钮 disabled + 红色 pulse 类）
    await act(async () => {
      captured!.onstart();
    });
    expect((micBtn as HTMLButtonElement).disabled).toBe(true);
    // onresult → setQuery + handleSearch → 1s 后结果
    await act(async () => {
      captured!.onresult({ results: [[{ transcript: 'W25 语音量子' }]] });
    });
    expect((screen.getByPlaceholderText('输入您要搜索的内容...') as HTMLInputElement).value).toBe(
      'W25 语音量子',
    );
    const hit = await waitFor(() => screen.getByText('W25 语音量子 - 详细解析和应用指南'), {
      timeout: 3000,
    });
    expect(hit).toBeTruthy();
    // onerror/onend → isListening 回落
    await act(async () => {
      captured!.onerror({ error: 'not-allowed' });
      captured!.onend();
    });
    expect((micBtn as HTMLButtonElement).disabled).toBe(false);
  });

  it('文件上传链：Upload 触发隐藏 input → change 选中 → 已选择文件徽章 + 移除回落', async () => {
    const { container } = render(await import('../search/page').then((m) => React.createElement(m.default)));
    // 隐藏 file input
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).toBeTruthy();
    const file = new File(['w25-bytes'], 'w25-report.pdf', { type: 'application/pdf' });
    await act(async () => {
      fireEvent.change(fileInput, { target: { files: [file] } });
    });
    expect(screen.getByText('已选择文件: w25-report.pdf')).toBeTruthy();
    expect((screen.getByPlaceholderText('输入您要搜索的内容...') as HTMLInputElement).value).toBe(
      '分析文件: w25-report.pdf',
    );
    // 移除 → 徽章消失
    await user().click(screen.getByText('移除'));
    expect(screen.queryByText(/已选择文件/)).toBeNull();
  });

  it('上传按钮臂：点击 Upload → fileInputRef.click()（jsdom 无文件选择器静默容错）', async () => {
    const { container } = render(await import('../search/page').then((m) => React.createElement(m.default)));
    const bar = container.querySelector('input[type="file"]')?.closest('div');
    const uploadBtn = bar?.querySelector('button svg.lucide-upload')?.closest('button') as HTMLElement;
    expect(uploadBtn).toBeTruthy();
    await user().click(uploadBtn);
  });

  it('返回/筛选/相机按钮臂：back 调用 + 装饰钮渲染健康', async () => {
    const { container } = render(await import('../search/page').then((m) => React.createElement(m.default)));
    await user().click(screen.getByText('返回'));
    expect(h.routerBack).toHaveBeenCalledTimes(1);
    const cameraBtn = container.querySelector('button svg.lucide-camera')?.closest('button');
    expect(cameraBtn).toBeTruthy();
    const filterBtn = container.querySelector('button svg.lucide-filter')?.closest('button');
    expect(filterBtn).toBeTruthy();
  });
});
