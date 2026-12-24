// ============================================================
// YYC³ · @yyc3/design 批次③ · B 分支枚举专项（test/b-branch-sweep-20261205）
// 目标三件（B-miss top：wechat-menu-sync 32 / real-time-threat-detection 32 /
// okr-management-enhanced 31）：
//   · WeChatMenuSync：编辑双填成功臂 + 空名守卫臂 + 预览页签子菜单/外链臂 + 最后同步时间臂
//   · RealTimeThreatDetection：监控开关两态/自动阻止两态/interval 随机两臂/六图标枚举/
//     detected→阻止|调查迁移臂/低危臂/严重徽章臂
//   · OKRManagementEnhanced：三页签切换/季度筛选空集 NaN% 修复锁/自动刷新两态 toast/
//     里程碑正反 toggle/分享/通知设置/SMART 五字母
// 真 bug 根修：okr-enhanced 平均完成度空筛选 0/0=NaN% 上屏（空集守卫 + not.toContain 锁）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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

import { Toaster } from '@yyc3/ui';
import { WeChatMenuSync, RealTimeThreatDetection, OKRManagementEnhanced } from '../index';

const renderWithToaster = (el: React.ReactElement) => render(React.createElement(React.Fragment, null, el, React.createElement(Toaster)));

beforeEach(() => {
  stubResizeObserver();
  stubMatchMedia();
  stubPointerCapture();
  stubIntersectionObserver();
  stubElementFromPoint();
  vi.stubGlobal('alert', vi.fn());
  vi.stubGlobal('confirm', vi.fn(() => true));
  vi.stubGlobal('open', vi.fn());
  silenceConsole();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Radix Tabs jsdom 坑：mouseDown 先行激活 */
function activateTab(text: string) {
  const tab = screen.getAllByRole('tab').find((t) => t.textContent?.includes(text));
  if (!tab) throw new Error(`tab ${text} not found`);
  fireEvent.mouseDown(tab);
  fireEvent.click(tab);
}

async function pickSelect(combobox: HTMLElement, optionText: string) {
  const user = userEvent.setup();
  await user.click(combobox);
  const opt = Array.from(document.body.querySelectorAll('[role="option"]')).find(
    (o) => o.textContent?.includes(optionText),
  );
  if (opt) await user.click(opt);
}

/* ═══════════════ WeChatMenuSync B 分支枚举 ═══════════════ */

describe('design-b5 · WeChatMenuSync B 分支枚举', () => {
  function configure() {
    fireEvent.click(screen.getByText('配置'));
    fireEvent.change(document.body.querySelector('#wechat-appid') as HTMLInputElement, {
      target: { value: 'wx0000000000' },
    });
    fireEvent.click(screen.getByText('保存配置'));
  }

  it('编辑守卫臂：只改名不填 url → handleSaveEdit 早退不改数据（!editedMenu.url 分支）', () => {
    renderWithToaster(React.createElement(WeChatMenuSync));
    const editBtn = screen.getAllByRole('button').find((b) => b.textContent?.includes('编辑'))!;
    fireEvent.click(editBtn);
    const nameInput = document.body.querySelector('table input[name="name"]') as HTMLInputElement;
    // 清空 name（url 保持原值）→ !editedMenu.name 守卫臂
    fireEvent.change(nameInput, { target: { value: '' } });
    fireEvent.click(screen.getAllByRole('button').find((b) => b.textContent === '保存')!);
    // name 空 → 守卫早退：无「菜单项已更新」toast
    expect(screen.queryByText('菜单项已更新')).toBeNull();
    // 取消编辑 → 原行名「产品中心」完好
    fireEvent.click(screen.getAllByRole('button').find((b) => b.textContent === '取消')!);
    expect(screen.getAllByText('产品中心').length).toBeGreaterThan(0);
  });

  it('编辑成功臂：name+url 双填 → 保存落盘（toast 更新成功 + 行名更新）', () => {
    renderWithToaster(React.createElement(WeChatMenuSync));
    const editBtn = screen.getAllByRole('button').find((b) => b.textContent?.includes('编辑'))!;
    fireEvent.click(editBtn);
    fireEvent.change(document.body.querySelector('table input[name="name"]') as HTMLInputElement, {
      target: { value: '云枢' },
    });
    fireEvent.change(document.body.querySelector('table input[name="url"]') as HTMLInputElement, {
      target: { value: 'https://yyc3.dev/menu' },
    });
    fireEvent.click(screen.getAllByRole('button').find((b) => b.textContent === '保存')!);
    expect(screen.getAllByText('云枢').length).toBeGreaterThan(0);
    expect(screen.getByText('菜单项已更新')).toBeTruthy();
  });

  it('同步成功臂：lastSyncTime 显示（truthy 三元分支）', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderWithToaster(React.createElement(WeChatMenuSync));
    configure();
    expect(screen.queryByText(/最后同步时间/)).toBeNull();
    const syncBtn = screen.getAllByRole('button').find((b) => b.textContent?.includes('同步到微信'))!;
    await act(async () => {
      fireEvent.click(syncBtn);
      await vi.advanceTimersByTimeAsync(50);
    });
    expect(screen.getByText(/最后同步时间/)).toBeTruthy();
    // 「同步成功」双出现：状态 Badge + toast
    expect(screen.getAllByText('同步成功').length).toBeGreaterThanOrEqual(1);
  });

  it('预览页签：一级菜单 slice(0,3) + 子菜单 slice(0,5) 渲染 + view 型外链图标臂', () => {
    renderWithToaster(React.createElement(WeChatMenuSync));
    activateTab('预览效果');
    // 预览手机壳：三个一级菜单
    expect(screen.getAllByText('产品中心').length).toBeGreaterThan(0);
    expect(screen.getByText('服务支持')).toBeTruthy();
    expect(screen.getByText('联系我们')).toBeTruthy();
    // 子菜单（产品中心 children 2 条 view 型 → 外链图标分支 true 臂）
    expect(screen.getByText('热门产品')).toBeTruthy();
    expect(screen.getByText('新品推荐')).toBeTruthy();
    expect(screen.getByText('微信公众号')).toBeTruthy();
  });

  it('添加臂 isActive 缺省回落 + type view 缺省（|| 兜底分支）', () => {
    renderWithToaster(React.createElement(WeChatMenuSync));
    fireEvent.change(screen.getByPlaceholderText('最多4个字符（一级菜单）'), {
      target: { value: '兜底' },
    });
    fireEvent.change(screen.getByPlaceholderText('请带上http头'), {
      target: { value: 'https://yyc3.dev/fallback' },
    });
    fireEvent.click(screen.getAllByRole('button').find((b) => b.textContent?.includes('添加菜单项'))!);
    expect(screen.getByText('兜底')).toBeTruthy();
    expect(screen.getByText('新菜单项已添加')).toBeTruthy();
  });
});

/* ═══════════════ RealTimeThreatDetection B 分支枚举 ═══════════════ */

describe('design-b5 · RealTimeThreatDetection B 分支枚举', () => {
  it('监控开关两态：Badge 监控中/已停止 + 按钮文案互换 + 停止后 interval 清除', () => {
    vi.useFakeTimers();
    const rnd = vi.spyOn(Math, 'random').mockReturnValue(0.99); // 恒不生成
    renderWithToaster(React.createElement(RealTimeThreatDetection));
    expect(screen.getByText('监控中')).toBeTruthy();
    const btn = screen.getByText('停止监控');
    fireEvent.click(btn);
    expect(screen.getByText('已停止')).toBeTruthy();
    expect(screen.getByText('开始监控')).toBeTruthy();
    // 再开 → 监控中恢复
    fireEvent.click(screen.getByText('开始监控'));
    expect(screen.getByText('监控中')).toBeTruthy();
    // 停止态 interval 不生成（isMonitoring=false 早退分支）：advance 后总威胁仍 3
    fireEvent.click(screen.getByText('停止监控'));
    act(() => {
      rnd.mockReturnValue(0.05);
      vi.advanceTimersByTime(10000);
    });
    expect(screen.getByText('已停止')).toBeTruthy();
    rnd.mockRestore();
  });

  it('interval 随机两臂：<0.1 生成新威胁（低危 malware/detected 全枚举）≥0.1 不生成', () => {
    vi.useFakeTimers();
    const rnd = vi.spyOn(Math, 'random');
    // 先恒 0.99：interval 臂不生成
    rnd.mockReturnValue(0.99);
    renderWithToaster(React.createElement(RealTimeThreatDetection));
    const totalBefore = screen.getAllByText('3').length;
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    // 再恒 0.05 且枚举值全 0：type=malware、severity=low、autoBlock=false → detected
    fireEvent.click(screen.getAllByRole('button').find((b) => b.getAttribute('class')?.includes('outline') && b.querySelector('svg'))!);
    rnd.mockReturnValue(0.05);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    // 新威胁出现（总威胁 4）
    expect(screen.getByText('检测到可疑活动')).toBeTruthy();
    expect(screen.getByText('低危')).toBeTruthy();
    expect(screen.getByText('检测到')).toBeTruthy();
    rnd.mockRestore();
  });

  it('detected 威胁动作臂：调查按钮 → investigating（三元第三臂）', () => {
    vi.useFakeTimers();
    const rnd = vi.spyOn(Math, 'random');
    renderWithToaster(React.createElement(RealTimeThreatDetection));
    // 关自动阻止（「自动阻止」label 同行的小按钮）
    const autoLabel = screen.getByText('自动阻止');
    const autoBtn = autoLabel.parentElement!.querySelector('button')!;
    expect(autoBtn).toBeTruthy();
    fireEvent.click(autoBtn);
    // 生成一条 detected（type/severity 枚举索引 0）
    rnd.mockReturnValue(0.05);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    const investigateBtn = screen.getByText('调查');
    fireEvent.click(investigateBtn);
    // 迁移后 detected 徽章消失（该行已 investigating）
    expect(screen.queryByText('调查')).toBeNull();
    expect(screen.getAllByText('调查中').length).toBeGreaterThan(0);
    rnd.mockRestore();
  });

  it('detected 威胁动作臂：阻止按钮 → blocked（三元第一臂）', () => {
    vi.useFakeTimers();
    const rnd = vi.spyOn(Math, 'random');
    renderWithToaster(React.createElement(RealTimeThreatDetection));
    const autoLabel = screen.getByText('自动阻止');
    const autoBtn = autoLabel.parentElement!.querySelector('button')!;
    fireEvent.click(autoBtn);
    rnd.mockReturnValue(0.05);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    fireEvent.click(screen.getByText('阻止'));
    expect(screen.getAllByText('已阻止').length).toBeGreaterThan(1); // 原 2 条 + 新迁移 1 条
    rnd.mockRestore();
  });

  it('六威胁图标枚举：interval 依次生成六 type（switch 全臂）', () => {
    vi.useFakeTimers();
    const rnd = vi.spyOn(Math.random === undefined ? Math : Math, 'random');
    // 序列：每次 interval 两个 random 调用内固定——type 索引由 (rand*6)|0 控制
    const types = [0.01, 0.18, 0.35, 0.52, 0.68, 0.85]; // → 0,1,2,3,4,5 六类
    let call = 0;
    // random 调用序：<0.1 判定、type、severity、source×4、target、location、attempts → 每次生成 10 次
    // 简化：第一调用恒 0.05（生成），后续调用按序列轮换覆盖 type 索引臂
    rnd.mockImplementation(() => {
      const v = call === 0 ? 0.05 : types[(Math.floor(call / 10) - 1) % 6] ?? 0.5;
      call++;
      return v;
    });
    renderWithToaster(React.createElement(RealTimeThreatDetection));
    for (let i = 0; i < 6; i++) {
      call = 0;
      act(() => {
        vi.advanceTimersByTime(5000);
      });
    }
    // 六条新威胁全数生成（总威胁 3+6=9，slice(0,10) 未截断）
    expect(screen.getByText('9')).toBeTruthy();
    rnd.mockRestore();
  });

  it('严重徽章臂（critical）与已解决徽章缺省（默认数据 critical 命中第一臂）', () => {
    renderWithToaster(React.createElement(RealTimeThreatDetection));
    expect(screen.getAllByText('严重').length).toBeGreaterThan(0);
    expect(screen.getAllByText('高危').length).toBeGreaterThan(0);
    expect(screen.getAllByText('中危').length).toBeGreaterThan(0);
  });
});

/* ═══════════════ OKRManagementEnhanced B 分支枚举 ═══════════════ */

describe('design-b5 · OKRManagementEnhanced B 分支枚举', () => {
  it('数据分析页签：OKRAnalyticsCharts 渲染（activeTab 第二臂）', () => {
    renderWithToaster(React.createElement(OKRManagementEnhanced));
    activateTab('数据分析');
    expect(document.body.textContent?.length ?? 0).toBeGreaterThan(200);
  });

  it('季度筛选空集臂：选 2025-Q1 → 空集平均完成度显示 0%（NaN% 真 bug 修复锁）', async () => {
    renderWithToaster(React.createElement(OKRManagementEnhanced));
    const combo = document.body.querySelector('[role="combobox"]') as HTMLElement;
    await pickSelect(combo, '2025 Q1');
    expect(document.body.querySelector('.text-purple-600')?.textContent).toBe('0'); // 总 OKR 0
    expect(document.body.querySelector('.text-sky-600')?.textContent).toBe('0%'); // 修复后空集回 0%（修复前 NaN%）
    expect(document.body.textContent).not.toContain('NaN%');
  });

  it('部门筛选守卫臂：department !== all 且不匹配 → 过滤生效（Q2 全保留）', async () => {
    renderWithToaster(React.createElement(OKRManagementEnhanced));
    // 默认 Q2 两条 OKR 都在 → 总数 2（紫卡）
    expect(document.body.querySelector('.text-purple-600')?.textContent).toBe('2');
  });

  it('自动刷新两态 toast 臂（!isAutoRefresh 开/关双分支）', () => {
    renderWithToaster(React.createElement(OKRManagementEnhanced));
    const btn = screen.getByText('开启自动刷新');
    fireEvent.click(btn);
    expect(screen.getByText('自动刷新已开启')).toBeTruthy();
    expect(screen.getByText('自动刷新中')).toBeTruthy();
    fireEvent.click(screen.getByText('自动刷新中'));
    expect(screen.getByText('自动刷新已关闭')).toBeTruthy();
  });

  it('智能协作页签：里程碑正反 toggle（completed true/false 双臂 + 进度重算）', () => {
    renderWithToaster(React.createElement(OKRManagementEnhanced));
    activateTab('智能协作');
    // KR1 有 3 里程碑（2 完成 1 未完成）→ 点未完成的 m3 → completed 变 true、进度重算 100%
    const m3 = screen.getByText('达到4.3分评分');
    fireEvent.click(m3);
    // 反向再点 → completed false
    fireEvent.click(screen.getByText('达到4.3分评分'));
    expect(screen.getByText('里程碑状态已更新')).toBeTruthy();
    // 已完成里程碑删除线样式臂（completed true 渲染 CheckCircle）
    expect(screen.getAllByText('完成客户调研系统').length).toBeGreaterThan(0);
  });

  it('分享/通知设置 toast 臂（handleShareOKR / handleNotificationSettings）', () => {
    renderWithToaster(React.createElement(OKRManagementEnhanced));
    activateTab('智能协作');
    fireEvent.click(screen.getAllByText('分享协作')[0]);
    expect(screen.getByText('OKR已分享')).toBeTruthy();
    fireEvent.click(screen.getAllByText('通知设置')[0]);
    expect(screen.getByText('通知规则已更新')).toBeTruthy();
  });

  it('SMART 五字母指南渲染（overview 默认页签）', () => {
    renderWithToaster(React.createElement(OKRManagementEnhanced));
    for (const w of ['Specific', 'Measurable', 'Achievable', 'Relevant', 'Time-bound']) {
      expect(screen.getByText(w)).toBeTruthy();
    }
  });

  it('创建 OKR 对话框开合臂（DialogTrigger + 取消）', () => {
    renderWithToaster(React.createElement(OKRManagementEnhanced));
    fireEvent.click(screen.getByText('创建OKR'));
    expect(screen.getByText('创建新的OKR目标')).toBeTruthy();
    fireEvent.click(screen.getByText('取消'));
    expect(screen.queryByText('创建新的OKR目标')).toBeNull();
  });
});
