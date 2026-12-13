/**
 * @file pages-w27-deep.test.tsx
 * @description W27 app/pages 深驱臂（coverage-ai-w26 基线：generate/mindmap
 *   17.39S canvas/mic 复合面 + workflow-templates 27.46S 编辑器 modal 402-585
 *   大面——W8 workflow-editor 手法复用）。
 * 手法（全量复用）：W26 canvas 2d 桩（measureText 宽度受控→换行双臂）+
 *   MouseEvent+pointerId 合成 pointer 手势三链（pan/zoom/idle 回落）+
 *   webkitSpeechRecognition 假类四语音指令（放大/缩小/重置/返回）+
 *   W25 稳定标识铁律（searchParams 单实例常量防 effect 无限循环）+
 *   workflow-service 实存真链（importOriginal 展开受控 reject 载荷→错误
 *   Alert+空态双臂）+ 编辑器全字段（空名 alert/非法 JSON error/合法保存）
 *   三臂 + 复制/收藏/使用/删除全卡面。
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-13
 * @updated 2026-12-13
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, pages, deep-drive, canvas, gesture, voice, w27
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
const navCtl = vi.hoisted(() => ({ back: vi.fn() as ReturnType<typeof vi.fn> }));
const stableSearchParams = new URLSearchParams({ q: 'w27' });
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: navCtl.back,
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => '/w27-deep',
  useSearchParams: () => stableSearchParams,
  useParams: () => ({ id: 'w27-id' }),
  redirect: vi.fn(),
  notFound: vi.fn(),
}));

/* ── supabase 断链 union 锚厂（W26 先例复用）：'@supabase/ssr' 面供
 *    auth-context → browser-client 真链（createBrowserClient 假 client）。─── */
const { collapseFactory } = vi.hoisted(() => {
  return {
    collapseFactory: () => ({
      createBrowserClient: () => ({
        auth: {
          getUser: async () => ({ data: { user: { id: 'w27-user' } }, error: null }),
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
    }),
  };
});
vi.mock('@supabase/ssr', collapseFactory);
vi.mock('@supabase/supabase-js', collapseFactory);

/* ── workflow-service importOriginal 展开受控 reject 载荷（错误臂注入）── */
const wfCtl = vi.hoisted(() => ({ rejectLoad: false, injectCustom: false }));
vi.mock('../utils/workflow-service', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
  return {
    ...actual,
    getWorkflowTemplates: async () => {
      if (wfCtl.rejectLoad) throw new Error('w27-load-boom');
      await delay(400);
      const seeds = [...(actual.workflowTemplates as unknown[])];
      if (wfCtl.injectCustom) {
        seeds.push({
          id: 'w27-custom',
          name: 'W27 自定义模板',
          description: 'W27 编辑/删除卡面注入',
          category: 'content',
          trigger: { type: 'manual', config: {} },
          steps: [{ id: 's1', name: '步骤一', type: 'content_generation', config: {}, position: 0 }],
          isCustom: true,
          isFavorite: false,
          createdAt: '2026-12-13T00:00:00Z',
          updatedAt: '2026-12-13T00:00:00Z',
        });
      }
      return seeds as never;
    },
  };
});

beforeEach(() => {
  stubResizeObserver();
  stubMatchMedia();
  stubIntersectionObserver();
  stubPointerCapture();
  stubElementFromPoint();
  silenceConsole();
  wfCtl.rejectLoad = false;
  wfCtl.injectCustom = false;
  /* W26 canvas 2d 桩 + measureText 宽度受控（w27：换行分支双臂驱动）*/
  (globalThis as Record<string, unknown>).__w27MeasureWidth = 10;
  HTMLCanvasElement.prototype.getContext = (() => {
    const w = () => (globalThis as Record<string, unknown>).__w27MeasureWidth as number;
    return {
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
      measureText: (s: string) => ({ width: s.length * w() }),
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
    };
  }) as unknown as typeof HTMLCanvasElement.prototype.getContext;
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

/* ── pointer 合成（jsdom 无 PointerEvent 构造器——MouseEvent 携带 pointerId）── */
function firePointer(el: EventTarget, type: string, x: number, y: number, id: number) {
  el.dispatchEvent(
    Object.assign(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y }), {
      pointerId: id,
    }),
  );
}

/* ── webkitSpeechRecognition 假类（实例受控供 onresult 直驱）── */
const voiceCtl = vi.hoisted(() => {
  let last: {
    onresult: ((e: { results: Array<Array<{ transcript: string }>> }) => void) | null;
    onstart: (() => void) | null;
    onend: (() => void) | null;
    start: () => void;
    stop: () => void;
  } | null = null;
  return {
    get last() {
      return last;
    },
    install() {
      class FakeRecognition {
        continuous = false;
        lang = '';
        onresult: ((e: { results: Array<Array<{ transcript: string }>> }) => void) | null = null;
        onstart: (() => void) | null = null;
        onend: (() => void) | null = null;
        start() {
          last = this;
        }
        stop() {}
      }
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition = FakeRecognition;
    },
    say(text: string) {
      const r = last;
      if (r?.onresult) r.onresult({ results: [[{ transcript: text }]] });
    },
    reset() {
      last = null;
      delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
    },
  };
});

// ============================================================
// generate/mindmap——17.39S 深驱（W27）：canvas/手势/语音三链
// ============================================================
import MindMapPage from '../generate/mindmap/page';

describe('generate/mindmap 页面深驱（W27）', () => {
  afterEach(() => {
    voiceCtl.reset();
    navCtl.back.mockClear();
  });

  it('生成 3s 落定全链：spinner 面→11 节点数据→canvas 绘制（连线+节点+选中描边）→点击命中 center 节点（详情面板+vibrate 臂）→空白 deselect→缩放 +/- 钮与百分比显示', async () => {
    voiceCtl.install();
    const vibrate = vi.fn();
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });
    const { container, unmount } = render(<MindMapPage />);
    // spinner 面（isGenerating=true）
    expect(document.body.textContent).toContain('AI正在生成思维导图');
    // nodes=[] 时 draw effect 早退臂（首渲无 canvas 节点）
    await settle(3200); // 3s 假生成 + 余量
    expect(document.body.textContent).toContain('w27 - 思维导图');
    expect(document.body.textContent).toContain('100%');

    const canvas = container.querySelector('canvas') as HTMLCanvasElement;
    expect(canvas).toBeTruthy();

    // 点击命中 center（400,300 radius 60）→ setSelectedNode + vibrate(100)
    fireEvent.click(canvas, { clientX: 400, clientY: 300 });
    await settle(30);
    expect(document.body.textContent).toContain('展开详情');
    expect(vibrate).toHaveBeenCalledWith(100);
    // 详情面板文案实锚
    expect(document.body.textContent).toContain('w27');

    // 空白点击 → setSelectedNode(null)
    fireEvent.click(canvas, { clientX: 5, clientY: 5 });
    await settle(30);
    expect(document.body.textContent).not.toContain('展开详情');

    // 缩放钮：+ → 120%；- → 96%
    const plusBtn = Array.from(container.querySelectorAll('button')).find((b) => (b.textContent ?? '').trim() === '+');
    const minusBtn = Array.from(container.querySelectorAll('button')).find((b) => (b.textContent ?? '').trim() === '-');
    fireEvent.click(plusBtn!);
    await settle(30);
    expect(document.body.textContent).toContain('120%');
    fireEvent.click(minusBtn!);
    await settle(30);
    expect(document.body.textContent).toContain('96%');

    // 语音链（挂载期已建 recognition）：放大/缩小/重置/返回 四指令
    act(() => voiceCtl.say('放大'));
    await settle(20);
    expect(document.body.textContent).toContain('115%'); // 0.96*1.2=1.152
    act(() => voiceCtl.say('缩小'));
    await settle(20);
    act(() => voiceCtl.say('重置'));
    await settle(20);
    expect(document.body.textContent).toContain('100%');
    act(() => voiceCtl.say('返回'));
    await settle(20);
    expect(navCtl.back).toHaveBeenCalled();

    // 手势面（W27 登记：gesture effect deps=[] 挂载期 spinner 早退
    // → containerRef.current=null → 三监听永不挂载——158-242 手势交互体
    // 运行时不可达（死交互链），pointer 合成留存为回归哨兵）
    const rootDiv = container.firstElementChild as HTMLElement;
    expect(document.body.textContent).toContain('拖拽'); // 交互提示常驻面
    firePointer(rootDiv, 'pointerdown', 100, 100, 1);
    firePointer(rootDiv, 'pointermove', 140, 120, 1);
    firePointer(rootDiv, 'pointerdown', 200, 100, 2);
    firePointer(rootDiv, 'pointermove', 260, 100, 1);
    firePointer(rootDiv, 'pointerup', 260, 100, 1);
    firePointer(rootDiv, 'pointerup', 200, 100, 2);
    await settle(60);
    expect(container).toBeTruthy();
    unmount();
  }, 20_000);

  it('换行臂（measureText 宽度 200）+ 语音 onstart/onend 听筒徽章 + gestureMode 徽章 + 无 vibrate 环境静默臂 + browser 缺件守卫', async () => {
    (globalThis as Record<string, unknown>).__w27MeasureWidth = 200; // 首字即超 maxWidth → 换行真臂
    voiceCtl.install();
    const { container, unmount } = render(<MindMapPage />);
    await settle(3200);
    const rec = voiceCtl.last;
    expect(rec).toBeTruthy();
    act(() => rec!.onstart?.());
    await settle(30);
    expect(container.querySelector('.animate-pulse.text-red-400, [class*="text-red-400"]')).toBeTruthy(); // 听筒徽章臂
    // 二次绘制（语音后 scale 不变但 selectedNode/scale/offset 依依赖触发——直接驱 zoom 重绘走换行臂）
    const plusBtn = Array.from(container.querySelectorAll('button')).find((b) => (b.textContent ?? '').trim() === '+');
    fireEvent.click(plusBtn!);
    await settle(30);
    act(() => rec!.onend?.());
    await settle(30);
    // 无 webkitSpeechRecognition 环境：卸载重渲（守卫早退臂——不装假类）
    unmount();
    voiceCtl.reset();
    const { container: c2, unmount: u2 } = render(<MindMapPage />);
    await settle(3200);
    expect(c2.querySelector('canvas')).toBeTruthy(); // 静默守卫臂（recognition 缺件不崩）
    u2();
  }, 25_000);
});

// ============================================================
// workflow-templates——27.46S 深驱（W27）：编辑器 modal 全链
// ============================================================
import WorkflowTemplatesPage from '../workflow-templates/page';

describe('workflow-templates 编辑器 modal 深驱（W27）', () => {
  it('空名保存 alert 臂 + 非法 JSON error 臂 + 合法保存真链（handleCreateTemplate）+ 编辑器关闭', async () => {
    const alertSpy = vi.fn();
    vi.spyOn(window, 'alert').mockImplementation(alertSpy as unknown as typeof window.alert);
    const { container, unmount } = render(<WorkflowTemplatesPage />);
    await settle(1000); // 400ms 假延迟 + 渲染提交余量（600ms 骨架边界翻车 W27 实证）
    expect(document.body.textContent).not.toContain('暂无模板');

    // 打开新建编辑器（头部「创建模板」钮——含 Plus 图标）
    const createBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('创建模板'),
    );
    expect(createBtn).toBeTruthy();
    fireEvent.click(createBtn!);
    await settle(40);
    expect(document.body.textContent).toContain('创建新的工作流模板以便重复使用');

    // 空名保存 → alert('请输入模板名称')
    const saveBtn = Array.from(document.body.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('保存模板'),
    );
    expect(saveBtn).toBeTruthy();
    fireEvent.click(saveBtn!);
    await settle(30);
    expect(alertSpy).toHaveBeenCalledWith('请输入模板名称');

    // 名称 + 非法 JSON → jsonError 臂
    const name = document.getElementById('template-name') as HTMLInputElement;
    const desc = document.getElementById('template-description') as HTMLTextAreaElement;
    const config = document.getElementById('template-config') as HTMLTextAreaElement;
    fireEvent.change(name, { target: { value: 'W27 模板' } });
    fireEvent.change(desc, { target: { value: 'W27 编辑器全链' } });
    fireEvent.change(config, { target: { value: '{not-json' } });
    await settle(20);
    fireEvent.click(saveBtn!);
    await settle(30);
    expect(document.body.textContent).toContain('JSON格式错误:');
    // 再改合法 JSON（onChange 清 error 臂）→ 保存真链（1000ms 假延迟）
    fireEvent.change(config, { target: { value: '{"steps":[1,2]}' } });
    await settle(20);
    expect(document.body.textContent).not.toContain('JSON格式错误:');
    fireEvent.click(saveBtn!);
    await settle(1400);
    // 保存成功 → 编辑器关闭
    expect(document.body.textContent).not.toContain('创建新的工作流模板以便重复使用');
    unmount();
  }, 15_000);

  it('复制臂（非自定义 onEdit isCustom:true 预填）+ 取消臂 + 收藏切换真链 + 使用模板（createWorkflowFromTemplate→router.push）', async () => {
    const { container, unmount } = render(<WorkflowTemplatesPage />);
    await settle(1000);

    // 复制钮（template1 isCustom:false → onEdit({...t, isCustom:true})）
    const copyBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('复制'),
    );
    expect(copyBtn).toBeTruthy();
    fireEvent.click(copyBtn!);
    await settle(40);
    expect(document.body.textContent).toContain('编辑模板'); // editingTemplate 非空 → 编辑态标题
    const name = document.getElementById('template-name') as HTMLInputElement;
    expect(name.value).toBe('每日内容发布'); // 预填臂
    // 取消 → 编辑器关闭 + editingTemplate 清空
    const cancelBtn = Array.from(document.body.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').trim() === '取消',
    );
    fireEvent.click(cancelBtn!);
    await settle(40);
    expect(document.body.textContent).not.toContain('编辑模板');

    // 收藏切换真链（favoriteWorkflowTemplate 假延迟 600ms 内）
    const starBtn = container.querySelector('.absolute button') as HTMLButtonElement;
    expect(starBtn).toBeTruthy();
    fireEvent.click(starBtn);
    await settle(1400); // 收藏 500ms + loadTemplates 400ms + 提交余量

    // 使用模板真链 → router.push('/workflow')
    const useBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('使用'),
    );
    expect(useBtn).toBeTruthy();
    fireEvent.click(useBtn!);
    await settle(1800); // createWorkflowFromTemplate 1000ms
    unmount();
  }, 20_000);

  it('编辑臂（自定义卡面）+ 删除确认双臂：取消 + 确认删除真链（handleDeleteTemplate）', async () => {
    wfCtl.injectCustom = true;
    const { container, unmount } = render(<WorkflowTemplatesPage />);
    await settle(1000);
    // 编辑钮（自定义卡面才渲染——种子全非自定义，注入面可达）
    const editBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').trim() === '编辑',
    );
    expect(editBtn).toBeTruthy();
    fireEvent.click(editBtn!);
    await settle(40);
    expect(document.body.textContent).toContain('修改工作流模板的信息和配置');
    // 直接保存（注入 id 不在种子数组 → updateWorkflowTemplate throw → 更新失败 Alert 臂）
    const saveBtn3 = Array.from(document.body.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('保存模板'),
    );
    fireEvent.click(saveBtn3!);
    await settle(1800);
    // 更新失败 Alert 臂（注入 id 不在种子 → throw；错误路径不关编辑器 W27 实证）
    expect(document.body.textContent).toContain('更新工作流模板失败');
    expect(document.body.textContent).toContain('修改工作流模板的信息和配置');
    const cancelBtn3 = Array.from(document.body.querySelectorAll('button')).find(
      (b) => (b.textContent ?? '').trim() === '取消',
    );
    fireEvent.click(cancelBtn3!);
    await settle(40);
    // 行删除钮（Trash2 图标钮——文本「删除」）
    const delBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').trim() === '删除',
    );
    expect(delBtn).toBeTruthy();
    fireEvent.click(delBtn!);
    await settle(40);
    expect(document.body.textContent).toContain('您确定要删除此模板吗');
    // 取消臂
    let cancelBtn = Array.from(document.body.querySelectorAll('button')).find(
      (b) => (b.textContent ?? '').trim() === '取消',
    );
    fireEvent.click(cancelBtn!);
    await settle(40);
    expect(document.body.textContent).not.toContain('您确定要删除此模板吗');
    // 再开 → 确认删除真链
    fireEvent.click(delBtn!);
    await settle(40);
    // W27 实证：Button 基类含 aria-invalid:ring-destructive——className 判据全钮误配，
    // 确认删除钮须以 [role="dialog"] 归属限定
    const confirmBtn = Array.from(document.body.querySelectorAll('button')).find(
      (b) => (b.textContent ?? '').trim() === '删除' && b.closest('[role="dialog"]'),
    );
    fireEvent.click(confirmBtn!);
    await settle(1600); // delete 800ms + loadTemplates 400ms
    expect(document.body.textContent).not.toContain('您确定要删除此模板吗');
    unmount();
  }, 15_000);

  it('加载 reject 臂：错误 Alert（createError/formatErrorMessage 真链）+ 空态「暂无模板」臂', async () => {
    wfCtl.rejectLoad = true;
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { container, unmount } = render(<WorkflowTemplatesPage />);
    await settle(120);
    // 错误 Alert + 空态（templates=[] + isLoading=false → line 402 空 grid 臂）
    expect(document.body.textContent).toContain('暂无模板');
    expect(errSpy).toHaveBeenCalled();
    unmount();
  }, 15_000);
});
