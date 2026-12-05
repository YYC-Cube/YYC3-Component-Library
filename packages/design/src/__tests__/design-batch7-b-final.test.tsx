// ============================================================
// YYC³ · @yyc3/design 批次③ 第七波 B 决胜边际段（design-batch7）
// 覆盖率终局矿脉（以 coverage-final.json 实测未覆盖臂为准，非历史声明）：
// · ParameterSettings（预览测试页签 子菜单 isExternal:false 渲染臂 +
//   编辑对话框 title/url 空串回落臂 + sort "0"→parseInt falsy||1 臂）
// · DataIntegration（API管理页签首访 inactive 端点 getStatusColor 枚举臂）
// · TeamCollaboration（反馈协作页签 评论非空提交 handleAddComment 真臂；
//   空串臂结构性死——发送钮 disabled={!trim()} UI 不可达，登记死臂）
// · PlatformIntegration（disconnected 平台 连接钮 → isConnecting 真臂
//   RefreshCw animate-spin 渲染断言 → 假定时器 2s 落定）
// · PerformanceMonitoringDashboard（Math.random 定向序列：内存 68.5
//   三拍 +5 漂移破 80 → usage ≥80 红臂三元全链；metric status
//   全 "good" 静态种子 → warning/critical 臂数据不可达死臂登记）
// · RealTimeThreatDetection（定时器 Math.random 序列注入：10% 概率
//   0.01 强制生成 + type 0.25→intrusion 图标枚举臂 + severity 0.03→low
//   色臂；autoBlock 关闭 → detected 威胁 → 阻止 钮 action==="block"
//   真臂 + detected 标签臂；action==="allow" 无 UI 按钮 → resolved 臂
//   结构性死臂登记）
// 死臂登记（实测 coverage-final 核验）：okr-management-enhanced
//   handleProgressUpdate/checkProgressNotifications 全 0 调用死函数群、
//   selectedDepartment setter 未接线、priority 种子全 high——30 臂全死；
//   task-management getStatusBadge/getStatusIcon 0 调用死函数群 +
//   新建对话框不持久化（setTasks 仅 useState）→ urgent/low 臂死；
//   parameter-settings iconMap 仅可经 Select 枚举键 → miss 臂死；
//   data-integration/platform-integration 状态/type/method 种子静态
//   → switch default 与缺失枚举臂死
// 手法：TabsTrigger role=tab（queryAllByRole('button') 不含页签）·
//   假定时器内禁用真实 setTimeout 的 settle——统一 advanceTimersByTimeAsync
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

const routerPush = vi.fn();
vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
  useRouter: () => ({ push: routerPush, replace: vi.fn(), back: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
}));

import {
  stubResizeObserver,
  stubMatchMedia,
  stubPointerCapture,
  stubIntersectionObserver,
  stubElementFromPoint,
  silenceConsole,
} from '../../../ui/src/__tests__/helpers';

import {
  ParameterSettings,
  DataIntegration,
  TeamCollaboration,
  PlatformIntegration,
  PerformanceMonitoringDashboard,
  RealTimeThreatDetection,
} from '../index';

beforeEach(() => {
  stubResizeObserver();
  stubMatchMedia();
  stubPointerCapture();
  stubIntersectionObserver();
  stubElementFromPoint();
  silenceConsole();
  vi.stubGlobal('alert', vi.fn());
  vi.stubGlobal('confirm', vi.fn(() => true));
  window.open = vi.fn();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
  routerPush.mockClear();
});

async function settle(ms = 60) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

async function flush() {
  await act(async () => {
    await Promise.resolve();
  });
}

function anyBtnOrTabByText(pattern: RegExp): HTMLElement | undefined {
  const els = [
    ...screen.queryAllByRole('button'),
    ...screen.queryAllByRole('tab'),
  ];
  return els
    .filter((b) => !b.hasAttribute('disabled'))
    .find((b) => pattern.test((b.textContent ?? '').trim()));
}

function anyIconBtn(selector: string): HTMLElement | undefined {
  return Array.from(document.body.querySelectorAll<HTMLButtonElement>(`button:has(svg.${selector})`)).find(
    (b) => !b.hasAttribute('disabled'),
  );
}

/* ─────────── ParameterSettings ─────────── */
describe('ParameterSettings batch7 边际臂', () => {
  it('预览测试页签渲染子菜单（child isExternal:false 臂）+ 子项内链 router.push', async () => {
    render(<ParameterSettings />);
    const previewTab = anyBtnOrTabByText(/^预览测试$/);
    expect(previewTab).toBeTruthy();
    fireEvent.mouseDown(previewTab!);
    fireEvent.click(previewTab!);
    await settle();
    // DynamicMenu 渲染 menuConfigs[0]（含 产品中心 children）
    expect(screen.getByText('热门产品')).toBeTruthy();
    expect(screen.getByText('新品推荐')).toBeTruthy();
    // 子项非外链 → ExternalLink 图标不渲染（child.isExternal falsy 臂）
    const hotBtn = screen
      .getAllByRole('button')
      .find((b) => (b.textContent ?? '').includes('热门产品'));
    expect(hotBtn).toBeTruthy();
    expect(hotBtn!.querySelector('svg.lucide-external-link')).toBeNull();
    fireEvent.click(hotBtn!);
    await settle();
    expect(routerPush).toHaveBeenCalledWith('/products/hot');
  });

  it('编辑对话框 title/url 空串回落臂 + sort "0" parseInt falsy||1 臂 + 保存落定', async () => {
    render(<ParameterSettings />);
    await settle();
    // 第一枚 Edit 图标钮（首页菜单项；menu-config 为默认页签）
    const editBtn = anyIconBtn('lucide-square-pen');
    expect(editBtn).toBeTruthy();
    fireEvent.click(editBtn!);
    await settle();
    const title = document.getElementById('edit-menu-title') as HTMLInputElement;
    const url = document.getElementById('edit-menu-url') as HTMLInputElement;
    const sort = document.getElementById('edit-menu-sort') as HTMLInputElement;
    expect(title).toBeTruthy();
    // 空串 → selectedMenu.title falsy → `selectedMenu.title || ""` 回落臂
    fireEvent.change(title, { target: { value: '' } });
    expect(title.value).toBe('');
    fireEvent.change(url, { target: { value: '' } });
    fireEvent.change(sort, { target: { value: '0' } });
    await settle();
    // 保存 → handleEditMenuItem 真臂（selectedMenu 非空）
    fireEvent.click(anyBtnOrTabByText(/^保存$/)!!);
    await settle();
    expect(document.getElementById('edit-menu-title')).toBeNull();
  });
});

/* ─────────── DataIntegration ─────────── */
describe('DataIntegration batch7 API管理页签', () => {
  it('API管理页签首访 → inactive 端点 getStatusColor 枚举臂渲染', async () => {
    render(<DataIntegration />);
    const apisTab = anyBtnOrTabByText(/^API管理$/);
    expect(apisTab).toBeTruthy();
    fireEvent.mouseDown(apisTab!);
    fireEvent.click(apisTab!);
    await settle();
    // inactive 端点（分析数据API）→ getStatusColor("inactive") 枚举臂
    expect(screen.getByText('分析数据API')).toBeTruthy();
    expect(screen.getByText('客户数据API')).toBeTruthy();
    // 数据同步页签顺带渲染 completed/running/failed 三种子状态
    const syncTab = anyBtnOrTabByText(/^数据同步$/);
    fireEvent.mouseDown(syncTab!);
    fireEvent.click(syncTab!);
    await settle();
    expect(screen.getByText('CRM数据导入')).toBeTruthy();
  });
});

/* ─────────── TeamCollaboration ─────────── */
describe('TeamCollaboration batch7 反馈协作', () => {
  it('评论输入非空 → 发送 → handleAddComment 真臂（空串臂 disabled 结构死登记）', async () => {
    render(<TeamCollaboration />);
    const feedbackTab = anyBtnOrTabByText(/^反馈协作$/);
    expect(feedbackTab).toBeTruthy();
    fireEvent.mouseDown(feedbackTab!);
    fireEvent.click(feedbackTab!);
    await settle();
    const textareas = screen.getAllByPlaceholderText('添加您的评论或建议...') as HTMLTextAreaElement[];
    expect(textareas.length).toBe(2); // 两个 OKR 各一评论框
    const textarea = textareas[0];
    // 未输入时发送钮 disabled（空串守卫 UI 不可达 → 死臂登记）
    const sendBtnsBefore = screen
      .queryAllByRole('button')
      .filter((b) => b.querySelector('svg.lucide-send') && !b.hasAttribute('disabled'));
    expect(sendBtnsBefore.length).toBe(0);
    fireEvent.change(textarea, { target: { value: '协同测试评论' } });
    await settle();
    const sendBtn = screen
      .queryAllByRole('button')
      .find((b) => b.querySelector('svg.lucide-send') && !b.hasAttribute('disabled'));
    expect(sendBtn).toBeTruthy();
    fireEvent.click(sendBtn!);
    await settle();
    expect(textarea.value).toBe('');
  });
});

/* ─────────── PlatformIntegration ─────────── */
describe('PlatformIntegration batch7 连接态', () => {
  it('disconnected 平台连接 → isConnecting 真臂 spinner 渲染 → 2s 落定', async () => {
    vi.useFakeTimers();
    render(<PlatformIntegration />);
    await flush();
    // 抖音（disconnected）/钉钉（error）走 else 分支连接钮（lucide-link 图标）
    // 基线：feishu syncing 状态徽章自带一枚永驻 spinner
    const baseline = document.querySelectorAll('svg.lucide-refresh-cw.animate-spin').length;
    // icon-only 过滤：头部「新增平台」也用 Link 图标但无 onClick，须剔除
    const connectBtns = Array.from(
      document.body.querySelectorAll<HTMLButtonElement>('button:has(svg.lucide-link)'),
    ).filter((b) => !b.hasAttribute('disabled') && (b.textContent ?? '').trim() === '');
    expect(connectBtns.length).toBeGreaterThan(0);
    fireEvent.click(connectBtns[0]);
    await flush();
    // isConnecting=true → 两枚非连接平台连接钮均转 spinner（isConnecting 真臂）
    // 非连接平台 feishu/dingtalk/douyin 三枚连接钮全部转 spinner
    const spinning = document.querySelectorAll('svg.lucide-refresh-cw.animate-spin').length;
    expect(spinning).toBe(baseline + connectBtns.length);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2100);
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(document.querySelectorAll('svg.lucide-refresh-cw.animate-spin').length).toBe(baseline);
  });
});

/* ─────────── PerformanceMonitoringDashboard ─────────── */
describe('PerformanceMonitoringDashboard batch7 资源漂移', () => {
  it('Math.random 定向序列：内存 68.5 三拍 +5 破 80 → usage≥80 红臂全链', async () => {
    vi.useFakeTimers();
    vi.spyOn(Math, 'random').mockImplementation(() => 1);
    // 全槽位恒 1 → 每拍内存 usage 恒 +5（槽位对齐无关）
    render(<PerformanceMonitoringDashboard />);
    await flush();
    // 初始 68.5 → 73.5 → 78.5（警告段）→ 83.5（≥80 红）
    for (let t = 0; t < 3; t++) {
      await act(async () => {
        await vi.advanceTimersByTimeAsync(30000);
      });
    }
    // 资源卡在 系统资源 页签（interval 与页签无关，漂移持续）
    const resTab = anyBtnOrTabByText(/^系统资源$/);
    expect(resTab).toBeTruthy();
    fireEvent.mouseDown(resTab!);
    fireEvent.click(resTab!);
    await flush(); // 假定时器内禁用真实 setTimeout 的 settle
    // 83.5 ≥ 80：Badge 红色类 + 状态文案 严重（usage≥80 三元终臂）
    const memBadges = screen.getAllByText('83.5%');
    expect(memBadges.length).toBe(2); // 标题徽章 + 已使用数值
    expect(memBadges[0].className).toContain('bg-red-100');
    expect(screen.getByText('严重')).toBeTruthy();
    vi.restoreAllMocks();
  });
});

/* ─────────── RealTimeThreatDetection ─────────── */
describe('RealTimeThreatDetection batch7 威胁事件链', () => {
  let seq7: number[] = [];
  function armSpawnSeq() {
    seq7 = [];
    vi.spyOn(Math, 'random').mockImplementation(() => {
      const i = seq7.length % 10;
      seq7.push(i);
      // 0:概率(0.01<0.1 强制生成) 1:type 0.25→intrusion 2:severity 0.03→low
      // 3-6:source 四段 7:target 8:location 9:attempts
      return [0.01, 0.25, 0.03, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5][i];
    });
  }

  it('定时器强制生成 intrusion/low 威胁（图标枚举臂+severity low 色臂）', async () => {
    vi.useFakeTimers();
    render(<RealTimeThreatDetection />);
    await flush();
    armSpawnSeq();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    vi.restoreAllMocks();
    // 生成链走通（新威胁渲染于实时威胁列表）
    expect(document.body.textContent).toContain('检测到可疑活动');
  });

  it('autoBlock 关闭 → detected 威胁 → 阻止 钮 block 真臂（allow 无按钮死臂登记）', async () => {
    vi.useFakeTimers();
    render(<RealTimeThreatDetection />);
    await flush();
    // 关闭自动阻止（Lock 图标钮）
    const lockBtn = Array.from(
      document.body.querySelectorAll<HTMLButtonElement>('button:has(svg.lucide-lock)'),
    ).find((b) => !b.hasAttribute('disabled'));
    expect(lockBtn).toBeTruthy();
    fireEvent.click(lockBtn!);
    await flush();
    armSpawnSeq();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    // detected 威胁出现阻止/调查钮（status==="detected" 条件渲染真臂）
    const blockBtn = anyBtnOrTabByText(/^阻止$/);
    expect(blockBtn).toBeTruthy();
    fireEvent.click(blockBtn!);
    await flush();
    // blocked 后按钮消失（detected 条件渲染退出）
    expect(anyBtnOrTabByText(/^阻止$/)).toBeUndefined();
    vi.restoreAllMocks();
  });
});
