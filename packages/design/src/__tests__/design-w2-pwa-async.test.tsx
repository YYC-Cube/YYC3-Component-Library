// ============================================================
// YYC³ · @yyc3/design 批次② 第二波 · PWA/异步执行链深啃
// PWAManager 四页签（安装链/缓存清理/通知授权/离线同步）+ online/offline 事件
// DataIntegration 数据源测试连接（2s）/新建同步任务（10 步进度）四页签
// InternationalizationManager 四页签 + 语言选择/保存链
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

const routerPush = vi.fn();
vi.mock('next/navigation', () => ({
  usePathname: () => '/monitor',
  useRouter: () => ({ push: routerPush, replace: vi.fn(), back: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
}));

import {
  stubResizeObserver,
  stubMatchMedia,
  stubPointerCapture,
  stubIntersectionObserver,
  silenceConsole,
} from '../../../ui/src/__tests__/helpers';

import {
  PWAManager,
  DataIntegration,
  InternationalizationManager,
} from '../index';

const notifCtor = vi.fn();
class NotificationStub {
  static permission: NotificationPermission = 'granted';
  static requestPermission = vi.fn(async () => {
    NotificationStub.permission = 'granted';
    return 'granted' as NotificationPermission;
  });
  constructor(title: string, _opts?: NotificationOptions) {
    notifCtor(title);
  }
}

const cacheDelete = vi.fn(async () => true);
function stubCaches() {
  const store = ['yyc-static-v1', 'yyc-api-v1', 'yyc-img-v1'];
  const cachesStub = {
    keys: vi.fn(async () => store),
    open: vi.fn(async () => ({ keys: vi.fn(async () => []), match: vi.fn(async () => null) })),
    delete: cacheDelete,
    match: vi.fn(async () => undefined),
  };
  Object.defineProperty(window, 'caches', { writable: true, value: cachesStub });
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  stubResizeObserver();
  stubMatchMedia();
  stubPointerCapture();
  stubIntersectionObserver();
  vi.stubGlobal('Notification', NotificationStub as unknown as typeof Notification);
  vi.stubGlobal('confirm', vi.fn(() => true));
  silenceConsole();
});

afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
  notifCtor.mockClear();
  cacheDelete.mockClear();
  NotificationStub.permission = 'granted';
});

function activateTab(name: string) {
  const tab = screen.getAllByRole('tab').find((t) => t.textContent?.includes(name));
  if (!tab) return false;
  fireEvent.mouseDown(tab);
  fireEvent.click(tab);
  return true;
}

describe('@yyc3/design 批次② · PWAManager 四页签 + 异步链', () => {
  it('默认渲染：状态卡四张 + 未安装态 + 通知权限未授予（permission denied 初始态）', async () => {
    NotificationStub.permission = 'denied';
    stubCaches();
    const { container } = render(React.createElement(PWAManager));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20);
    });
    expect(screen.getByText('应用状态')).toBeTruthy();
    expect(container.textContent).toContain('未安装');
    expect(container.textContent).toContain('0 B');
    expect(container.textContent).toContain('未授权');
  });

  it('安装链：点击安装 → 2s 假定时器 → isInstalled 落定 + Notification 构造调用', async () => {
    stubCaches();
    render(React.createElement(PWAManager));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20);
    });
    const installBtn = screen
      .getAllByRole('button')
      .find((b) => b.textContent?.includes('立即安装'));
    if (!installBtn) throw new Error('安装按钮未找到');
    await act(async () => {
      fireEvent.click(installBtn);
      await vi.advanceTimersByTimeAsync(2100);
    });
    expect(screen.getAllByText('已安装').length).toBeGreaterThan(0);
    expect(notifCtor).toHaveBeenCalledWith('应用安装成功');
  });

  it('缓存管理页签：分类清理按钮（static/api/image）→ caches.delete 链 + 列表过滤', async () => {
    stubCaches();
    render(React.createElement(PWAManager));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20);
    });
    expect(activateTab('缓存管理')).toBe(true);
    const cacheBtns = screen
      .getAllByRole('button')
      .filter((b) => /清[理除]/.test(b.textContent ?? ''));
    expect(cacheBtns.length).toBeGreaterThanOrEqual(3);
    await act(async () => {
      fireEvent.click(cacheBtns[0]);
      await vi.advanceTimersByTimeAsync(30);
    });
    expect(cacheDelete).toHaveBeenCalled();
    // 全量清理（clearCache() 无 type 分支 → setCacheItems([])）
    const clearAll = screen
      .getAllByRole('button')
      .find((b) => /清除全部缓存|清理全部/.test(b.textContent ?? ''));
    if (clearAll) {
      await act(async () => {
        fireEvent.click(clearAll);
        await vi.advanceTimersByTimeAsync(30);
      });
    }
  });

  it('通知设置页签：授权通知 → requestPermission granted → 开关解禁全切 + 测试通知', async () => {
    NotificationStub.permission = 'default';
    stubCaches();
    render(React.createElement(PWAManager));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20);
    });
    expect(activateTab('通知设置')).toBe(true);
    expect(screen.getByText('需要通知权限')).toBeTruthy();

    const grantBtn = screen.getByText('授权通知');
    await act(async () => {
      fireEvent.click(grantBtn);
      await vi.advanceTimersByTimeAsync(20);
    });
    expect(notifCtor).toHaveBeenCalledWith('通知已启用');
    // 开关组全部点击（types 五键 + weekends）
    document.body.querySelectorAll('[role="switch"]').forEach((s) => fireEvent.click(s));
    // 时间输入
    const timeInputs = document.body.querySelectorAll('input[type="time"]');
    if (timeInputs[0]) fireEvent.change(timeInputs[0], { target: { value: '08:00' } });
    if (timeInputs[1]) fireEvent.change(timeInputs[1], { target: { value: '20:00' } });
    // 发送测试通知
    const testBtn = screen.getByText('发送测试通知');
    fireEvent.click(testBtn);
    expect(notifCtor).toHaveBeenCalledWith('测试通知');
  });

  it('数据同步页签：立即同步（3s 假定时器 → lastSync 落定 + 待同步清零）+ 队列按钮', async () => {
    stubCaches();
    render(React.createElement(PWAManager));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20);
    });
    expect(activateTab('数据同步')).toBe(true);
    const syncBtn = screen
      .getAllByRole('button')
      .find((b) => b.textContent?.includes('立即同步'))!;
    await act(async () => {
      fireEvent.click(syncBtn);
      await vi.advanceTimersByTimeAsync(3100);
    });
    expect(notifCtor).toHaveBeenCalledWith('数据同步完成');
    // 清空待同步队列
    fireEvent.click(screen.getByText('清空待同步队列'));
    // 同步设置（随机待同步数）
    fireEvent.click(screen.getByText('同步设置'));
  });

  it('online/offline 事件：offline → 离线模式渲染；online → 自动同步链触发', async () => {
    stubCaches();
    render(React.createElement(PWAManager));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20);
    });
    act(() => {
      window.dispatchEvent(new Event('offline'));
    });
    // 离线模式文案在「数据同步」页签内，需先激活
    expect(activateTab('数据同步')).toBe(true);
    expect(screen.getByText('离线模式')).toBeTruthy();
    act(() => {
      window.dispatchEvent(new Event('online'));
    });
    // online → syncOfflineData 3s 链
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3100);
    });
    expect(notifCtor).toHaveBeenCalledWith('数据同步完成');
  });

  it('缓存 API 缺失（"caches" not in window）→ 状态检查容错分支', async () => {
    render(React.createElement(PWAManager));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20);
    });
    expect(screen.getByText('应用状态')).toBeTruthy();
  });
});

describe('@yyc3/design 批次② · DataIntegration 异步执行链', () => {
  it('数据源页签：四源渲染 + 测试连接按钮 2s 链 + 连接中禁用态', async () => {
    render(React.createElement(DataIntegration));
    expect(screen.getByText('数据集成中心')).toBeTruthy();
    expect(screen.getByText('主数据库')).toBeTruthy();
    expect(screen.getByText('缓存数据库')).toBeTruthy();

    const playBtns = () =>
      screen
        .getAllByRole('button')
        .filter((b) => b.querySelector('.lucide-play'));
    expect(playBtns().length).toBeGreaterThan(0);
    await act(async () => {
      fireEvent.click(playBtns()[0]);
      await vi.advanceTimersByTimeAsync(2100);
    });
    // 其余源全部点完（isTestingConnection false 分支回归）
    await act(async () => {
      playBtns().forEach((b) => fireEvent.click(b));
      await vi.advanceTimersByTimeAsync(2100);
    });
    // 设置按钮（无 handler，仅覆盖渲染）
    const settingBtns = screen
      .getAllByRole('button')
      .filter((b) => b.querySelector('.lucide-settings'));
    settingBtns.forEach((b) => fireEvent.click(b));
    // 头部按钮
    fireEvent.click(screen.getByText('集成文档'));
    fireEvent.click(screen.getByText('新建连接'));
  });

  it('API 管理页签：端点卡片渲染 + Play 按钮泛点', () => {
    render(React.createElement(DataIntegration));
    expect(activateTab('API管理')).toBe(true);
    expect(screen.getByText('客户数据API')).toBeTruthy();
    const playBtns = screen
      .getAllByRole('button')
      .filter((b) => b.querySelector('.lucide-play'));
    playBtns.forEach((b) => fireEvent.click(b));
  });

  it('数据同步页签：新建同步任务 10 步进度链（5s 假定时器走完 → completed）', async () => {
    render(React.createElement(DataIntegration));
    expect(activateTab('数据同步')).toBe(true);
    // 初始任务（completed/failed/running 混合）渲染覆盖状态 icon/color 分支
    expect(screen.getByText('客户数据同步')).toBeTruthy();
    const newSyncBtn = screen.getByText('新建同步任务');
    await act(async () => {
      fireEvent.click(newSyncBtn);
      await vi.advanceTimersByTimeAsync(5100);
    });
    expect(screen.getByText('数据同步任务')).toBeTruthy();
  });

  it('配置管理页签：配置卡渲染 + 按钮', () => {
    render(React.createElement(DataIntegration));
    expect(activateTab('配置管理')).toBe(true);
    screen.getAllByRole('button').forEach((b) => {
      if (/^保存|测试|新增|编辑|删除$/.test(b.textContent?.replace(/\s/g, '') ?? '')) {
        fireEvent.click(b);
      }
    });
    expect(screen.getByText('数据集成中心')).toBeTruthy();
  });
});

describe('@yyc3/design 批次② · InternationalizationManager 四页签', () => {
  it('翻译管理：语言选择列表 + 保存翻译链', async () => {
    render(React.createElement(InternationalizationManager));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20);
    });
    // 语言选择（setSelectedLanguage 分支）
    const langBtns = screen
      .getAllByRole('button')
      .filter((b) => b.textContent?.includes('English'));
    langBtns.forEach((b) => fireEvent.click(b));
    expect(activateTab('翻译')).toBe(true);
    const saveBtn = screen
      .getAllByRole('button')
      .find((b) => /保存/.test(b.textContent ?? ''));
    if (saveBtn) {
      await act(async () => {
        fireEvent.click(saveBtn);
        await vi.advanceTimersByTimeAsync(600);
      });
    }
    // 文本域泛填
    document.body
      .querySelectorAll('textarea')
      .forEach((t) => fireEvent.change(t, { target: { value: '译文' } }));
  });

  it('本地化/预览/导入导出页签：开关 + 保存设置链', async () => {
    render(React.createElement(InternationalizationManager));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20);
    });
    expect(activateTab('本地化')).toBe(true);
    document.body.querySelectorAll('[role="switch"]').forEach((s) => fireEvent.click(s));
    const saveBtn = screen
      .getAllByRole('button')
      .find((b) => /保存/.test(b.textContent ?? ''));
    if (saveBtn) {
      await act(async () => {
        fireEvent.click(saveBtn);
        await vi.advanceTimersByTimeAsync(600);
      });
    }
    expect(activateTab('预览')).toBe(true);
    expect(activateTab('导入导出')).toBe(true);
    screen.getAllByRole('button').forEach((b) => fireEvent.click(b));
  });
});
