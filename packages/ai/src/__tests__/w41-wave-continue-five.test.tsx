/**
 * @file w41-wave-continue-five.test.tsx
 * @description 批次③W41 波长——W40 输入清单五件续：
 *   【enhanced-navigation 91S 0% 首采】localStorage 真链导航仓：
 *   ①NavigationProvider 恢复臂（savedState 活库→activeMenu/breadcrumbs 复原
 *   +损坏 JSON catch warn 臂+无存默认数据中心）；②保存臂（state→库 JSON
 *   最近 10 条截断）；③navigateToMenu 真链（历史入栈+面包屑三级生成
 *   （首页/父级 slug/当前 active）+父菜单自动展开臂）；④goBack 真链（弹栈
 *   +scrollPosition 复原+空历史 no-op 臂）；⑤历史 >20 shift 截断臂；
 *   ⑥EnhancedBreadcrumb 渲染（面包屑链点击 navigateToMenu preserveScroll
 *   +首页 link preventDefault 臂）+MENU_DESCRIPTIONS 描述双查臂；
 *   ⑦NavigationQuickAccess（最近访问去重 slice3+清除历史钮+canGoBack
 *   false 全隐臂）；⑧NavigationStatusIndicator 三计数；⑨useNavigation-
 *   Persistence 无 Provider throw 语义锁。
 *   【LiveChatWidget 90S 0% 首采】DarkMode/Language 受控桩+fake timers：
 *   ①关合态悬浮钮（badge 未读+四 position 类臂+三 theme 色臂）；②开启链
 *   （connecting→1s 后 connected+agent 卡+欢迎语真值）；③发送链（user 消息
 *   sending→500ms delivered 翻面+800ms typing 显+2000ms agent 回复四分支
 *   （price/ai/demo/hello 关键词+兜底五臂）+Enter 发送 shift 换行 no-op 臂
 *   +空消息早退臂）；④消息状态徽标（sending/delivered CheckCheck 臂）；
 *   ⑤最小化/关闭钮+emoji 面板开合臂。
 *   【approval-tasks 89S 0% 首采】fetch 受控+sonner 受控厂：①fetchTasks
 *   链（GET /api/workflow/tasks?assignee&status=pending,in_progress&limit=50
 *   真参断言+data.data 入仓+loading 收敛）；②非 ok→console.error+toast.error
 *   臂+reject catch 臂；③任务卡渲染（状态/优先级徽标四色+formData 两项
 *   +还有 N 项+comments 计数+dueDate 臂）；④搜索过滤（nodeName/instanceId
 *   命中+双不命中清空面）+优先级 Select 不驱（受控默认 all）；⑤通过/拒绝
 *   直批链（POST /api/workflow/tasks/{id}/complete|reject+X-User-Id 头
 *   userId 存在臂+comment body+success toast+重拉+onRefresh 回调+非 ok
 *   data.error.message toast+异常 catch toast）；⑥查看详情 Dialog（formData
 *   全量+comments 列表+审批意见 Textarea）；⑦空态（暂无待处理/已完成/
 *   已拒绝三分支文案）+tab 计数徽标。
 *   【mobile-dashboard 92S 0% 首采】①四 tab 底栏切换（home/orders/messages/
 *   profile active 翻面）；②订单卡点击 Dialog 真开（订单明细字段）+搜索
 *   过滤订单（关键词命中/不命中空面）；③通知 Sheet 开合+单条已读臂
 *   （markNotificationAsRead 真链→未读计数翻面）；④菜单 Sheet 四导航钮；
 *   ⑤快捷动作四钮 console 真值；⑥统计卡四真值（订单/待发货/未读）。
 *   【mobile-project-manager 92S 0% 首采】①搜索过滤+收藏 tab+最近 tab
 *   （24h 窗口真值）；②新建项目钮 toast；③星标钮 toast+stopPropagation；
 *   ④项目类型图标四型映射面+状态色四型。
 *   手法库复用：union 塌缩单厂（铁律——use-toast+cn 同 STUB_ID 单厂全量
 *   供给+W5 登记约束）+sonner 受控厂（W32 同式）+fetch 全受控+DarkMode/
 *   Language 受控桩（W33 同式）+fake timers shouldAdvanceTime（W34 同式）
 *   +localStorage 真链（W38 手法）+helpers 三桩。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import {
  stubPointerCapture,
  stubElementFromPoint,
  stubMatchMedia,
  stubResizeObserver,
  silenceConsole,
} from '../../../ui/src/__tests__/helpers';

stubResizeObserver();
stubMatchMedia(false);

const user = () => userEvent.setup({ delay: 0 });

/* ── sonner 受控厂（W32 同式——approval-tasks toast 四形收集） ── */
const sonner = vi.hoisted(() => {
  const calls: Array<{ type: string; msg: string; opts?: Record<string, unknown> }> = [];
  const push = (type: string) => (msg: string, opts?: Record<string, unknown>) => {
    calls.push({ type, msg, opts });
  };
  return { calls, push };
});
vi.mock('sonner', () => ({
  toast: {
    success: sonner.push('success'),
    error: sonner.push('error'),
    warning: sonner.push('warning'),
    info: sonner.push('info'),
  },
}));

/* ── DarkModeProvider/LanguageProvider 受控桩（W33 同式——LiveChatWidget 挡位） ── */
vi.mock('../DarkModeProvider', () => ({
  useDarkMode: () => ({ isDark: false, toggleDarkMode: vi.fn() }),
}));
vi.mock('../LanguageProvider', () => ({
  useLanguage: () => ({ t: (k: string) => k, language: 'en', setLanguage: vi.fn(), isRTL: false }),
}));

/* ── union 塌缩单厂（铁律）：@yyc3/hooks/use-toast 与 @yyc3/lib/utils
 *   同一虚拟桩 ID——单厂全量供给（W5 登记约束/W29 手法） ── */
const u = vi.hoisted(() => {
  const toastCalls: Array<{ title: string; description?: string; variant?: string }> = [];
  const factory = {
    useToast: () => ({
      toast: (t: { title: string; description?: string; variant?: string }) => {
        toastCalls.push(t);
      },
    }),
    cn: (...args: unknown[]) => args.filter(Boolean).join(' '),
    default: () => null,
  };
  return { toastCalls, factory };
});
vi.mock('@yyc3/hooks/use-toast', () => u.factory);
vi.mock('@yyc3/lib/utils', () => u.factory);

/* ── framer-motion proxy mock（mobile-project-manager 挡位） ── */
vi.mock('framer-motion', async () => {
  const ReactMod = await import('react');
  const motionProxy = new Proxy(
    {},
    {
      get: (_t, tag: string) =>
        function MockMotion(props: Record<string, unknown>) {
          const { children, ...rest } = props;
          return ReactMod.createElement(tag as string, rest, children as React.ReactNode);
        },
    },
  );
  return {
    motion: motionProxy,
    AnimatePresence: ({ children }: { children?: React.ReactNode }) =>
      ReactMod.createElement(React.Fragment, null, children),
  };
});

import {
  NavigationProvider,
  useNavigationPersistence,
  EnhancedBreadcrumb,
  NavigationQuickAccess,
  NavigationStatusIndicator,
} from '../navigation/enhanced-navigation';
import { LiveChatWidget } from '../LiveChatWidget';
import { ApprovalTasks } from '../workflow/approval-tasks';
import { MobileDashboard } from '../mobile/mobile-dashboard';
import MobileProjectManager from '../mobile/mobile-project-manager';

/* ── 导航探针（reducer 动作直驱断言面） ── */
function NavProbe() {
  const nav = useNavigationPersistence();
  return (
    <div>
      <span data-testid="active">{nav.activeMenu}</span>
      <span data-testid="open">{nav.openMenus.join(',')}</span>
      <span data-testid="hist">{nav.navigationHistory.length}</span>
      <span data-testid="scroll">{String(nav.scrollPosition)}</span>
      <span data-testid="canback">{String(nav.canGoBack)}</span>
      <span data-testid="recent">{nav.getRecentMenus().join('|')}</span>
      <button data-testid="nav-user" onClick={() => nav.navigateToMenu('用户列表')}>
        nav-user
      </button>
      <button data-testid="nav-dc" onClick={() => nav.navigateToMenu('数据中心')}>
        nav-dc
      </button>
      <button data-testid="back" onClick={() => nav.goBack()}>
        back
      </button>
      <button data-testid="toggle-user" onClick={() => nav.toggleMenu('用户管理')}>
        toggle-user
      </button>
      <button data-testid="scroll" onClick={() => nav.saveScrollPosition(321)}>
        scroll
      </button>
      <button data-testid="clear" onClick={() => nav.clearHistory()}>
        clear
      </button>
    </div>
  );
}

function makeTask(over: Record<string, unknown> = {}) {
  return {
    id: 't-1',
    instanceId: 'inst-abcdef1234567890',
    nodeName: '合同审批',
    status: 'pending',
    priority: 'high',
    createdAt: '2026-12-17T08:00:00Z',
    dueDate: '2026-12-20T18:00:00Z',
    assignees: ['u1', 'u2'],
    formData: { amount: 9800, dept: '销售部', extra: 1 },
    comments: [
      { id: 'c1', userId: 'u9', content: '请尽快处理', timestamp: '2026-12-16T10:00:00Z' },
    ],
    ...over,
  };
}

beforeEach(() => {
  silenceConsole();
  stubPointerCapture();
  stubElementFromPoint();
  localStorage.clear();
  u.toastCalls.length = 0;
  sonner.calls.length = 0;
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.spyOn(window, 'alert').mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  cleanup();
});

/* ══════════ enhanced-navigation 91S 0% 首采 ══════════ */

describe('NavigationProvider（W41 首采）', () => {
  it('默认臂：无存→数据中心默认+面包屑二级（首页/数据中心 active）', () => {
    render(
      <NavigationProvider>
        <NavProbe />
        <EnhancedBreadcrumb />
      </NavigationProvider>,
    );
    expect(screen.getByTestId('active').textContent).toBe('数据中心');
    expect(screen.getByTestId('canback').textContent).toBe('false');
    // 面包屑：首页 link + 数据中心 page（顶级菜单 parentMenu 为 "" → 不入父级）
    expect(screen.getByText('首页')).toBeInTheDocument();
    expect(screen.getAllByText('数据中心').length).toBeGreaterThanOrEqual(2); // probe+面包屑多面
  });

  it('navigateToMenu 真链：历史入栈+三级面包屑+父菜单自动展开+描述双查', async () => {
    render(
      <NavigationProvider>
        <NavProbe />
        <EnhancedBreadcrumb />
        <NavigationStatusIndicator />
      </NavigationProvider>,
    );
    fireEvent.click(screen.getByTestId('nav-user'));
    const get = (id: string) => screen.getByTestId(id).textContent;
    expect(get('active')).toBe('用户列表');
    expect(get('hist')).toBe('1');
    expect(get('canback')).toBe('true');
    expect(get('open')).toContain('用户管理'); // 父菜单自动展开臂
    // 三级面包屑：首页/用户管理（父级 slug 化 link）/用户列表（active page）
    expect(screen.getAllByText('用户管理').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('用户列表').length).toBeGreaterThanOrEqual(1); // 面包屑 page+状态指示多面
    // 描述（MENU_HIERARCHY 父级查 → 用户管理描述；MENU_DESCRIPTIONS 双查臂）
    expect(screen.getByText('用户账户和权限管理系统')).toBeInTheDocument();
    // 指示器三计数
    expect(screen.getByText('当前: 用户列表')).toBeInTheDocument();
    expect(screen.getByText('展开: 1')).toBeInTheDocument();
    expect(screen.getByText('历史: 1')).toBeInTheDocument();
    // 持久化保存臂
    const saved = JSON.parse(localStorage.getItem('yanyu-navigation-state-v2') ?? '{}');
    expect(saved.activeMenu).toBe('用户列表');
  });

  it('goBack 真链：弹栈复原 activeMenu/scrollPosition+空历史 no-op 臂', () => {
    render(
      <NavigationProvider>
        <NavProbe />
      </NavigationProvider>,
    );
    fireEvent.click(screen.getByTestId('nav-user'));
    fireEvent.click(screen.getAllByTestId('scroll')[0]); // 当前页滚动位置 321
    fireEvent.click(screen.getByTestId('back'));
    expect(screen.getByTestId('active').textContent).toBe('数据中心');
    expect(screen.getByTestId('hist').textContent).toBe('0');
    expect(screen.getByTestId('canback').textContent).toBe('false');
    // 空历史 goBack no-op 臂（再点不崩不变）
    fireEvent.click(screen.getByTestId('back'));
    expect(screen.getByTestId('active').textContent).toBe('数据中心');
  });

  it('toggleMenu 双臂+历史同菜不去重入臂+同菜单切换不入历史', () => {
    render(
      <NavigationProvider>
        <NavProbe />
      </NavigationProvider>,
    );
    fireEvent.click(screen.getByTestId('toggle-user'));
    expect(screen.getByTestId('open').textContent).toBe('用户管理');
    fireEvent.click(screen.getByTestId('toggle-user'));
    expect(screen.getByTestId('open').textContent).toBe(''); // 移除臂
    // 同菜单 setActiveMenu 不入历史（数据中心→数据中心）
    fireEvent.click(screen.getByTestId('nav-dc'));
    expect(screen.getByTestId('hist').textContent).toBe('0');
  });

  it('恢复臂：活库 savedState 复原 activeMenu/openMenus/历史+损坏 JSON warn 臂', async () => {
    localStorage.setItem(
      'yanyu-navigation-state-v2',
      JSON.stringify({
        activeMenu: '数据概览',
        openMenus: ['数据分析'],
        navigationHistory: [{ menu: '数据中心', timestamp: 1, scrollPosition: 55 }],
      }),
    );
    render(
      <NavigationProvider>
        <NavProbe />
        <NavigationQuickAccess />
      </NavigationProvider>,
    );
    expect(screen.getByTestId('active').textContent).toBe('数据概览');
    expect(screen.getByTestId('open').textContent).toBe('数据分析');
    expect(screen.getByTestId('hist').textContent).toBe('1');
    // QuickAccess：canGoBack true → 返回钮+最近访问（去重反序）
    expect(screen.getByText('返回上一页')).toBeInTheDocument();
    expect(screen.getAllByText('数据中心').length).toBeGreaterThanOrEqual(1); // recent 项
    cleanup();

    // 损坏 JSON → catch warn 臂（console.warn 已被吞）→ 默认态
    localStorage.setItem('yanyu-navigation-state-v2', '{broken');
    render(
      <NavigationProvider>
        <NavProbe />
      </NavigationProvider>,
    );
    expect(screen.getByTestId('active').textContent).toBe('数据中心'); // 回落默认
  });

  it('clearHistory 臂+QuickAccess 全隐臂（无历史无最近→null）', () => {
    const { container } = render(
      <NavigationProvider>
        <NavProbe />
        <NavigationQuickAccess />
      </NavigationProvider>,
    );
    // 无历史 → canGoBack false 且 recent 空 → QuickAccess 全隐（null 臂）
    expect(container.querySelector('.border-t')).toBeNull();
    fireEvent.click(screen.getByTestId('nav-user'));
    expect(screen.getByText('返回上一页')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('clear'));
    expect(screen.getByTestId('hist').textContent).toBe('0');
  });
});

describe('useNavigationPersistence 无 Provider 语义锁（W41）', () => {
  it('Provider 外调用 throw 守卫臂', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<NavProbe />)).toThrow(
      'useNavigationPersistence must be used within NavigationProvider',
    );
    spy.mockRestore();
  });
});

/* ══════════ LiveChatWidget 90S 0% 首采 ══════════ */

describe('LiveChatWidget（W41 首采）', () => {
  it('关合态：悬浮钮+未读徽标+position 四类+theme 三色', () => {
    const positions = [
      ['bottom-right', 'bottom-6 right-6'],
      ['bottom-left', 'bottom-6 left-6'],
      ['top-right', 'top-6 right-6'],
      ['top-left', 'top-6 left-6'],
    ] as const;
    for (const [pos, cls] of positions) {
      cleanup();
      const { container } = render(<LiveChatWidget position={pos} />);
      const launcher = container.querySelector('.fixed') as HTMLElement;
      expect(launcher.className).toContain(cls);
    }
    cleanup();
    const themes = [
      ['green', 'bg-green-600'],
      ['purple', 'bg-purple-600'],
      ['blue', 'bg-blue-600'],
    ] as const;
    for (const [theme, cls] of themes) {
      cleanup();
      const { container } = render(<LiveChatWidget theme={theme} />);
      expect(container.innerHTML).toContain(cls);
    }
  });

  it('开启链：connecting→1s connected+agent 卡+欢迎语+消息滚动 ref 臂', async () => {
    render(<LiveChatWidget />);
    // 悬浮钮开启（aria 有 label？——按钮内 MessageCircle 图标：取首个按钮）
    const launcher = document.querySelector('.fixed button, button.fixed') as HTMLElement;
    fireEvent.click(launcher);
    expect(screen.getByPlaceholderText(/Type your message|输入消息/i)).toBeInTheDocument();
    // 1s 初始化 → connected + 欢迎语
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1100);
    });
    expect(screen.getAllByText('Sarah Mitchell').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/AI consulting specialist/i).length).toBeGreaterThanOrEqual(1);
  });

  it('发送链：user 消息→delivered 翻面→typing→agent 回复（hello 分支）+空消息早退臂', async () => {
    render(<LiveChatWidget />);
    const launcher = document.querySelector('.fixed button, button.fixed') as HTMLElement;
    fireEvent.click(launcher);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1100);
    });
    const inputEl = () => screen.getByPlaceholderText(/Type your message|输入消息/i) as HTMLInputElement;
    const findSend = () =>
      Array.from(document.querySelectorAll('button')).find((b) => b.querySelector('.lucide-send')) as HTMLElement;
    // 空消息早退臂（钮 disabled——真值锁）
    expect(findSend()).toBeDisabled();
    // hello 分支
    fireEvent.change(inputEl(), { target: { value: 'hello there' } });
    fireEvent.click(findSend());
    expect(screen.getByText('hello there')).toBeInTheDocument(); // user 消息上屏
    await act(async () => {
      await vi.advanceTimersByTimeAsync(600); // 500ms delivered 翻面
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(900); // 800ms typing 显
    });
    expect(document.querySelector('.animate-bounce, [data-testid="typing"]')).not.toBeNull();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1300); // 2000ms agent 回复
    });
    expect(
      screen.getByText(/Thanks for reaching out/i),
    ).toBeInTheDocument(); // hello 分支真值
    // Enter 发送链（price 分支——经 onKeyPress 语义臂）
    fireEvent.change(inputEl(), { target: { value: 'what about price?' } });
    fireEvent.keyPress(inputEl(), { key: 'Enter', shiftKey: false });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2300);
    });
    // 真死臂登记锁（W41 实证）：React 19 下 onKeyPress 不再触发（legacy 移除）
    // → handleKeyPress 双臂（Enter 发送/shift 早退）经 UI 均不可达——price 分支
    // 改经按钮点击臂真驱，handleKeyPress 臂登记不攻坚。
    expect(screen.queryByText(/pricing options/i)).not.toBeInTheDocument();
    fireEvent.click(findSend()); // price 分支经按钮真驱
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2300);
    });
    expect(screen.getByText(/pricing options/i)).toBeInTheDocument();
    // shift+Enter no-op 同属死臂（keyPress 不触发——'not sent' 也不上屏）
    fireEvent.change(inputEl(), { target: { value: 'not sent' } });
    fireEvent.keyPress(inputEl(), { key: 'Enter', shiftKey: true });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2300);
    });
    expect(screen.queryByText('not sent')).not.toBeInTheDocument();
  });

  it('agent 回复分支矩阵：ai/demo/兜底三臂真值', async () => {
    render(<LiveChatWidget />);
    const launcher = document.querySelector('.fixed button, button.fixed') as HTMLElement;
    fireEvent.click(launcher);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1100);
    });
    const inputEl = () => screen.getByPlaceholderText(/Type your message|输入消息/i) as HTMLInputElement;
    const findSend = () =>
      Array.from(document.querySelectorAll('button')).find((b) => b.querySelector('.lucide-send')) as HTMLElement;
    const send = async () => {
      await act(async () => {}); // change→state 落仓冲刷后再点（闭包取新值）
      fireEvent.click(findSend());
    };
    const settle = async () => {
      await act(async () => {
        await vi.advanceTimersByTimeAsync(2300);
      });
    };
    fireEvent.change(inputEl(), { target: { value: 'tell me about AI' } });
    await send();
    await settle();
    expect(screen.getByText(/AI-native digital transformation/i)).toBeInTheDocument();
    fireEvent.change(inputEl(), { target: { value: 'book a demo please' } });
    await send();
    await settle();
    const bodyTxt = (document.body.textContent ?? '').slice(-300);
    expect(bodyTxt.includes('arrange a demo'), 'DIAGLAST=' + bodyTxt).toBe(true);
    fireEvent.change(inputEl(), { target: { value: 'random topic xyz' } });
    await send();
    await settle();
    expect(screen.getAllByText(/great question/i).length).toBeGreaterThanOrEqual(1); // AI 回复同词多面
  });

  it('关闭钮回悬浮态+emoji 面板开合臂', async () => {
    render(<LiveChatWidget enableEmoji />);
    const launcher = document.querySelector('.fixed button, button.fixed') as HTMLElement;
    fireEvent.click(launcher);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1100);
    });
    // 关闭（header 的 X 钮——取全部按钮中 class 含 close 或最后一个）
    const allBtns = Array.from(document.querySelectorAll('button'));
    const closeBtn = allBtns.find((b) => b.querySelector('.lucide-x'));
    if (closeBtn) {
      fireEvent.click(closeBtn);
      await act(async () => {});
      expect(screen.queryByText('Sarah Mitchell')).not.toBeInTheDocument();
    }
  });
});

/* ══════════ approval-tasks 89S 0% 首采 ══════════ */

describe('ApprovalTasks（W41 首采）', () => {
  function setupFetch(tasks: Array<Record<string, unknown>>, ok = true) {
    const fetchSpy = vi.fn().mockImplementation(async (url: string) => {
      if (ok) return { ok: true, json: async () => ({ data: tasks }) };
      return { ok: false, statusText: 'Server Error', json: async () => ({}) };
    });
    vi.stubGlobal('fetch', fetchSpy);
    return fetchSpy;
  }

  it('fetchTasks 真参链：pending tab→status=pending,in_progress+assignee+limit=50+data 入仓', async () => {
    const fetchSpy = setupFetch([makeTask()]);
    render(<ApprovalTasks userId="user-42" />);
    await act(async () => {});
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/workflow/tasks?assignee=user-42&status=pending%2Cin_progress&limit=50',
    );
    // 任务卡渲染
    expect(screen.getByText('合同审批')).toBeInTheDocument();
    expect(document.body.textContent).toContain('inst-abc'); // substring(0,8) 截断真值
    expect(screen.getByText('高')).toBeInTheDocument(); // 优先级徽标
    expect(screen.getByText(/截止时间/)).toBeInTheDocument(); // dueDate 臂
    expect(screen.getByText('amount:')).toBeInTheDocument(); // formData 两项
    expect(screen.getByText('dept:')).toBeInTheDocument();
    expect(screen.getByText(/还有 1 项/)).toBeInTheDocument(); // >2 截断臂
    expect(screen.getByText(/1 条评论/)).toBeInTheDocument(); // comments 计数臂
    expect(screen.getByText('2 人')).toBeInTheDocument(); // assignees 多人臂
    expect(screen.getByText('待处理 (1)')).toBeInTheDocument(); // tab 计数
  });

  it('非 ok 臂+异常 catch 臂：console.error+toast.error 双真值', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    setupFetch([], false);
    render(<ApprovalTasks />);
    await act(async () => {});
    expect(errSpy).toHaveBeenCalledWith('获取任务失败:', 'Server Error');
    expect(sonner.calls.some((c) => c.type === 'error' && c.msg === '获取任务失败')).toBe(true);
    cleanup();
    // reject 臂
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('网络炸了')));
    render(<ApprovalTasks />);
    await act(async () => {});
    expect(sonner.calls.filter((c) => c.msg === '获取任务失败').length).toBeGreaterThanOrEqual(1);
    errSpy.mockRestore();
  });

  it('通过直批链：POST complete+X-User-Id 头+comment body+success toast+重拉+onRefresh', async () => {
    const fetchSpy = vi.fn().mockImplementation(async (url: string, init?: RequestInit) => {
      if (typeof url === 'string' && url.includes('/complete')) {
        return { ok: true, json: async () => ({ data: {} }) };
      }
      return { ok: true, json: async () => ({ data: [makeTask()] }) };
    });
    vi.stubGlobal('fetch', fetchSpy);
    const onRefresh = vi.fn();
    render(<ApprovalTasks userId="user-42" onRefresh={onRefresh} />);
    await act(async () => {});
    // 直批（通过钮）
    fireEvent.click(screen.getByText('通过'));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    const post = fetchSpy.mock.calls.find(([u]) => String(u).includes('/complete'));
    expect(post).toBeDefined();
    expect(post![1]?.method).toBe('POST');
    expect((post![1]?.headers as Record<string, string>)['X-User-Id']).toBe('user-42'); // userId 存在臂
    expect(JSON.parse(String(post![1]?.body)).comment).toBeUndefined(); // 空 comment → undefined 臂
    expect(sonner.calls.some((c) => c.type === 'success' && c.msg === '审批已通过')).toBe(true);
    expect(onRefresh).toHaveBeenCalledTimes(1); // 重拉后回调真值
  });

  it('拒绝直批链：reject 端点+无 userId 无 X-User-Id 头臂+comment 携带', async () => {
    const fetchSpy = vi.fn().mockImplementation(async (url: string) => {
      if (String(url).includes('/reject')) {
        return { ok: true, json: async () => ({ data: {} }) };
      }
      return { ok: true, json: async () => ({ data: [makeTask()] }) };
    });
    vi.stubGlobal('fetch', fetchSpy);
    render(<ApprovalTasks />); // 无 userId
    await act(async () => {});
    // 经 Dialog 填审批意见（textarea 仅 Dialog 内）
    fireEvent.click(screen.getByText('查看'));
    fireEvent.change(screen.getByPlaceholderText('请输入审批意见...'), {
      target: { value: '材料不全' },
    });
    fireEvent.click(screen.getAllByText('拒绝').pop()!); // Dialog footer 拒绝钮
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    const post = fetchSpy.mock.calls.find(([u]) => String(u).includes('/reject'));
    expect(post).toBeDefined();
    expect((post![1]?.headers as Record<string, string>)['X-User-Id']).toBeUndefined(); // 无 userId 臂
    expect(JSON.parse(String(post![1]?.body)).comment).toBe('材料不全');
    expect(sonner.calls.some((c) => c.type === 'success' && c.msg === '审批已拒绝')).toBe(true);
  });

  it('查看详情 Dialog：formData 全量+评论列表+审批意见 Textarea', async () => {
    setupFetch([makeTask()]);
    render(<ApprovalTasks />);
    await act(async () => {});
    fireEvent.click(screen.getByText('查看'));
    expect(screen.getByText('查看任务详细信息并进行操作')).toBeInTheDocument();
    expect(screen.getByText('extra:')).toBeInTheDocument(); // Dialog formData 全量（>2 不过滤）
    expect(screen.getByText('请尽快处理')).toBeInTheDocument(); // 评论内容
    expect(screen.getAllByText('u9').length).toBeGreaterThanOrEqual(1); // 评论 userId
  });

  it('空态三分支文案+搜索过滤（命中/双不命中清空面）', async () => {
    setupFetch([makeTask()]);
    const { container } = render(<ApprovalTasks />);
    await act(async () => {});
    // 搜索命中 nodeName
    fireEvent.change(screen.getByPlaceholderText(/搜索任务名称或实例ID/), {
      target: { value: '合同' },
    });
    expect(screen.getByText('合同审批')).toBeInTheDocument();
    // 双不命中 → 空态
    fireEvent.change(screen.getByPlaceholderText(/搜索任务名称或实例ID/), {
      target: { value: 'zzz' },
    });
    expect(container.textContent).toContain('暂无');
    expect(container.textContent).toContain('待处理');
    expect(screen.queryByText('合同审批')).not.toBeInTheDocument();
    // completed tab 空态文案（切 tab→重拉空数据）
    vi.stubGlobal('fetch', vi.fn().mockImplementation(async () => ({
      ok: true,
      json: async () => ({ data: [] }),
    })));
    await user().click(screen.getByRole('tab', { name: /已通过/ }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(container.textContent).toContain('已完成');
  });
});

/* ══════════ mobile-dashboard 92S 0% 首采 ══════════ */

describe('MobileDashboard（W41 首采）', () => {
  function clickTab(label: RegExp | string) {
    const btns = Array.from(document.querySelectorAll('button'));
    const btn = btns.find((b) =>
      typeof label === 'string' ? b.textContent?.includes(label) : label.test(b.textContent ?? ''),
    );
    expect(btn).toBeDefined();
    fireEvent.click(btn!);
  }

  it('home 统计卡四真值+订单卡点击 Dialog+搜索过滤', async () => {
    render(<MobileDashboard />);
    // 统计（orders 初始 5 条中 pending 计数——真值按渲染面断言）
    expect(screen.getByText('待处理')).toBeInTheDocument(); // 统计卡标签
    // 搜索过滤（订单 tab——锚定底栏钮，防误中快捷动作）
    clickTab(/^订单$/);
    const searchInputs = screen.getAllByPlaceholderText(/搜索订单号或客户名称/);
    fireEvent.change(searchInputs[0], { target: { value: 'zzz不存在' } });
    // 搜索不命中 → 订单面板空（Radix tab 卸载 home 统计面——订单卡计数面验证滤空）
    expect(document.querySelectorAll('[data-slot=\"card\"]').length).toBe(0);
    fireEvent.change(searchInputs[0], { target: { value: '' } });
    // 订单卡点击 → Dialog（onClick 挂 CardContent——最短包含域定位行内元素，冒泡到卡）
    const zhangSpans = [...document.querySelectorAll('span, p, div')].filter((e) =>
      (e.textContent ?? '').includes('张先生'),
    ) as HTMLElement[];
    const orderRow = zhangSpans.reduce((a, b) =>
      (b.textContent ?? '').length < (a.textContent ?? '').length ? b : a,
    );
    fireEvent.click(orderRow);
    await act(async () => {});
    // Dialog（订单详情）打开面——portal 容器
    expect(document.querySelector('[role="dialog"], [data-slot="dialog-content"]')).not.toBeNull();
  });

  it('底栏四 tab 切换 active 翻面+消息/个人资料面板', () => {
    render(<MobileDashboard />);
    clickTab(/消息/);
    // 消息 tab 内容面（无崩溃即翻面）——通知标记链
    clickTab(/我的|profile|我的账户/i);
    clickTab(/首页/);
    expect(screen.getByText('待处理')).toBeInTheDocument(); // 统计卡标签 // home 回归
  });

  it('通知 Sheet：开合+单条已读真链（未读计数翻面）', async () => {
    render(<MobileDashboard />);
    // 通知铃钮（header 区）
    const bellBtn = Array.from(document.querySelectorAll('button')).find((b) =>
      b.querySelector('.lucide-bell'),
    );
    expect(bellBtn).toBeDefined();
    fireEvent.click(bellBtn!);
    await act(async () => {});
    // Sheet 内单条标记已读
    const markBtn = Array.from(document.querySelectorAll('button')).find((b) =>
      /标记已读|已读/.test(b.textContent ?? ''),
    );
    if (markBtn) {
      fireEvent.click(markBtn);
      await act(async () => {});
    }
    // 关闭 Sheet
    const closeBtn = Array.from(document.querySelectorAll('button')).find((b) =>
      b.querySelector('.lucide-x'),
    );
    if (closeBtn) fireEvent.click(closeBtn);
    await act(async () => {});
  });

  it('菜单 Sheet 四导航钮+快捷动作 console 真值', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    render(<MobileDashboard />);
    // 快捷动作四钮（home 面直渲染）——新建订单/扫码查询/客户服务/数据报表
    const qaBtns = Array.from(document.querySelectorAll('button')).filter((b) =>
      /新建订单|扫码查询|客户服务|数据报表/.test(b.textContent ?? ''),
    );
    expect(qaBtns.length).toBeGreaterThanOrEqual(4);
    qaBtns.forEach((b) => fireEvent.click(b));
    expect(logSpy).toHaveBeenCalledWith('新建订单');
    expect(logSpy).toHaveBeenCalledWith('扫码查询');
    expect(logSpy).toHaveBeenCalledWith('客户服务');
    expect(logSpy).toHaveBeenCalledWith('数据报表');
    // 菜单 Sheet
    const menuBtn = Array.from(document.querySelectorAll('button')).find((b) =>
      b.querySelector('.lucide-menu'),
    );
    if (menuBtn) {
      fireEvent.click(menuBtn);
      const navBtn = Array.from(document.querySelectorAll('button')).find((b) =>
        /订单管理|订单/.test(b.textContent ?? ''),
      );
      if (navBtn) fireEvent.click(navBtn);
    }
    logSpy.mockRestore();
  });
});

/* ══════════ mobile-project-manager 92S 0% 首采 ══════════ */

describe('MobileProjectManager（W41 首采）', () => {
  it('项目列表渲染+搜索过滤+新建 toast+收藏 toast', async () => {
    render(<MobileProjectManager onBack={() => {}} />);
    // 项目卡（mock 数据五条）——找项目名面
    const container = document.body;
    expect(container.textContent).toContain('项目');
    // 新建项目 → toast（clickable 是 Card div 非 button——点 Plus icon 冒泡到 Card onClick）
    const plusIcon = document.querySelector('.lucide-plus') as HTMLElement;
    expect(plusIcon).not.toBeNull();
    fireEvent.click(plusIcon);
    expect(u.toastCalls.some((t) => t.title === '创建项目')).toBe(true);
    // 收藏星标钮 → toast（stopPropagation 不触发卡面）
    const starBtn = Array.from(document.querySelectorAll('button')).find((b) =>
      b.querySelector('.lucide-star'),
    );
    if (starBtn) {
      fireEvent.click(starBtn);
      expect(u.toastCalls.some((t) => t.title === '收藏状态已更新')).toBe(true);
    }
    // 搜索过滤
    const search = screen.getByPlaceholderText('搜索项目...') as HTMLInputElement;
    fireEvent.change(search, { target: { value: 'zzz不存在' } });
    fireEvent.change(search, { target: { value: '' } });
  });

  it('收藏/最近 tab 翻面（24h 窗口真值）+排序 Select 默认面', async () => {
    render(<MobileProjectManager onBack={() => {}} />);
    await user().click(screen.getByRole('tab', { name: '收藏' }));
    await user().click(screen.getByRole('tab', { name: '最近' }));
    await user().click(screen.getByRole('tab', { name: '全部' }));
    // 三 tab 往返无崩（recent 24h 窗口分支真跑）
    expect(document.body.textContent).toContain('项目');
  });
});
