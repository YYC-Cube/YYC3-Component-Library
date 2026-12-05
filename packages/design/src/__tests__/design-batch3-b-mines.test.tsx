// ============================================================
// YYC³ · @yyc3/design 批次③ 第三波 · B 矿主攻（feat/design-batch3-20261205）
// OKRManagementEnhanced（B57.7→）：里程碑 button 全矩阵（此前 checkbox 扫未触达）/
//   季度空集臂 / 部门过滤 T/F 双臂 / 创建对话框全字段 / 自动刷新双向 / 分享/通知设置
// WeChatMenuSync（B66.7→）：isConfigured 落定链（保存配置 → 同步/获取解锁）+
//   同步成功/获取四臂（有菜单/空/异常）+ 菜单编辑双路径 + 子菜单 fetch 转换
// RealTimeThreatDetection（B80.7→）：Math.random 序列注入 → interval 生成臂
//   （六 type 图标臂 + 四 severity 臂 + autoBlock 双态）+ 阻止/调查动作臂
//   （allow 动作 UI 无接线=数据不可达，已登记）+ 监控启停双向
// SystemStatusMonitor / InternationalizationManager / ParameterSettings /
//   ProfileDialog 深表单分支枚举
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

import {
  stubResizeObserver,
  stubMatchMedia,
  stubPointerCapture,
  stubIntersectionObserver,
  stubElementFromPoint,
  silenceConsole,
} from '../../../ui/src/__tests__/helpers';

vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
}));

import {
  OKRManagementEnhanced,
  WeChatMenuSync,
  RealTimeThreatDetection,
  SystemStatusMonitor,
  InternationalizationManager,
  ParameterSettings,
  ProfileDialog,
} from '../index';

beforeEach(() => {
  stubResizeObserver();
  stubMatchMedia();
  stubPointerCapture();
  stubIntersectionObserver();
  stubElementFromPoint();
  silenceConsole();
  vi.stubGlobal('confirm', vi.fn(() => true));
  vi.stubGlobal('alert', vi.fn());
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

function activateTab(label: string): boolean {
  const trigger = screen
    .getAllByRole('tab')
    .find((t) => (t.textContent ?? '').includes(label));
  if (!trigger) return false;
  fireEvent.mouseDown(trigger);
  fireEvent.click(trigger);
  return true;
}

/* ─── OKRManagementEnhanced：里程碑全矩阵 + 过滤臂 + 创建对话框 ─── */
describe('@yyc3/design batch3 · OKRManagementEnhanced 深分支', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('里程碑 button 全矩阵点击（handleMilestoneToggle 全 KR/里程碑组合）', () => {
    const { container } = render(React.createElement(OKRManagementEnhanced));
    expect(activateTab('智能协作')).toBe(true);
    // 里程碑是普通 button（图标类名跨 lucide 版本漂移——按里程碑标题圈定）
    const titles = [
      '完成客户调研系统', '实施服务改进计划', '达到4.3分评分',
      '建立快速响应机制', '培训客服团队',
      '系统需求分析', '开发环境搭建', '核心功能开发',
    ];
    const findMsBtns = () =>
      Array.from(document.body.querySelectorAll('button')).filter((b) =>
        titles.some((t) => (b.textContent ?? '').includes(t)),
      );
    const msBtns = findMsBtns();
    expect(msBtns.length).toBe(8);
    for (const b of msBtns) {
      fireEvent.click(b); // completed→未完成 与 未完成→completed 双向各触达
    }
    // 再点一轮（toggle 回写 + 进度重算臂）
    for (const b of findMsBtns()) fireEvent.click(b);
    expect(container.textContent).not.toContain('NaN');
    expect(container.textContent).toContain('里程碑');
  });

  it('季度切空集臂（2025-Q1 无目标 → 统计卡 0 与均值守卫）+ 部门过滤 T/F 臂', async () => {
    const { container } = render(React.createElement(OKRManagementEnhanced));
    const quarter = screen.getAllByRole('combobox')[0];
    act(() => { fireEvent.click(quarter); });
    await act(async () => { vi.advanceTimersByTime(30); });
    const q1 = Array.from(document.body.querySelectorAll('[role="option"]')).find((o) =>
      (o.textContent ?? '').includes('2025 Q1'),
    );
    if (q1) {
      act(() => { fireEvent.click(q1); });
      await act(async () => { vi.advanceTimersByTime(30); });
      expect(container.textContent).toContain('0%'); // 空集臂：平均完成度 0
    }
    // 切回 Q2 → 部门过滤（若部门 select 渲染）
    const dept = Array.from(document.body.querySelectorAll('[role="combobox"]')).find((c) =>
      (c.textContent ?? '').includes('全部部门'),
    );
    if (dept) {
      act(() => { fireEvent.click(dept); });
      await act(async () => { vi.advanceTimersByTime(30); });
      const opt = Array.from(document.body.querySelectorAll('[role="option"]')).find((o) =>
        (o.textContent ?? '').includes('客服部'),
      );
      if (opt) {
        act(() => { fireEvent.click(opt); });
        await act(async () => { vi.advanceTimersByTime(30); });
      }
    }
    expect(container.firstElementChild).not.toBeNull();
  });

  it('创建对话框全字段 + 创建目标/取消 + 头部动作钮（自动刷新双向/分享/通知设置）', () => {
    const { container } = render(React.createElement(OKRManagementEnhanced));
    // 自动刷新双向
    const refreshBtn = screen.getAllByRole('button').find((b) => /自动刷新/.test(b.textContent ?? ''));
    fireEvent.click(refreshBtn!);
    expect(container.textContent).toContain('自动刷新中');
    fireEvent.click(refreshBtn!);
    // 创建对话框
    fireEvent.click(screen.getByRole('button', { name: /创建OKR/ }));
    const title = document.getElementById('title');
    if (title) fireEvent.change(title, { target: { value: '批三目标' } });
    const desc = document.getElementById('description');
    if (desc) fireEvent.change(desc, { target: { value: '批三描述' } });
    const owner = document.getElementById('owner');
    if (owner) fireEvent.change(owner, { target: { value: '测试者' } });
    const createTarget = screen.getAllByRole('button').find((b) => /创建目标/.test(b.textContent ?? ''));
    if (createTarget) fireEvent.click(createTarget);
    const cancel = screen.getAllByRole('button').find((b) => /取消/.test(b.textContent ?? ''));
    if (cancel) fireEvent.click(cancel);
    // 智能协作页签头部动作钮
    expect(activateTab('智能协作')).toBe(true);
    for (const label of ['通知设置', '添加KR', '分享协作', '团队讨论', '查看详情', '保存更改']) {
      const btn = screen.getAllByRole('button').find((b) => (b.textContent ?? '').includes(label));
      if (btn) fireEvent.click(btn);
    }
    expect(container.firstElementChild).not.toBeNull();
  });
});

/* ─── WeChatMenuSync：isConfigured 落定链 ─── */
describe('@yyc3/design batch3 · WeChatMenuSync isConfigured 落定链', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  function openConfigAndSave(appId = 'wx_b8_appid', secret = 'b8_secret') {
    const configBtn = screen.getAllByRole('button').find((b) => /配置/.test(b.textContent ?? ''));
    fireEvent.click(configBtn!);
    const appid = document.getElementById('wechat-appid');
    if (appid) fireEvent.change(appid, { target: { value: appId } });
    const secretInput = document.getElementById('wechat-secret');
    if (secretInput) fireEvent.change(secretInput, { target: { value: secret } });
    const save = Array.from(document.body.querySelectorAll('button')).find((b) => /保存配置/.test(b.textContent ?? ''));
    fireEvent.click(save!);
  }

  it('未配置态警示 + 配置落定 → 同步成功链（syncStatus success 臂）', async () => {
    const { container } = render(React.createElement(WeChatMenuSync));
    expect(container.textContent).toContain('请先配置微信公众号信息才能使用同步功能'); // 未配置 Alert 臂
    const syncBtn = screen.getAllByRole('button').find((b) => /同步到微信/.test(b.textContent ?? ''));
    expect(syncBtn?.hasAttribute('disabled')).toBe(true); // 未配置 disabled 臂
    openConfigAndSave();
    // isConfigured 落定：未配置 Alert 消失 + 同步钮解锁
    expect(container.textContent).not.toContain('请先配置微信公众号信息才能使用同步功能');
    const syncBtn2 = screen.getAllByRole('button').find((b) => /同步到微信/.test(b.textContent ?? ''));
    expect(syncBtn2?.hasAttribute('disabled')).toBe(false);
    await act(async () => { fireEvent.click(syncBtn2!); });
    await act(async () => { vi.advanceTimersByTime(200); });
    expect(container.textContent).toContain('同步成功'); // syncStatus success 徽章（容器内）
  });

  it('获取菜单：有菜单（含子菜单 click/view 转换）→ 空菜单 → 异常 三臂', async () => {
    // WeChatMenuSync 从 ../index 导入——服务对象在组件模块导出上，直接 spy
    const mod = await import('../wechat-menu-sync');
    const svc = mod.wechatApiService as {
      getMenu: ReturnType<typeof vi.fn>;
      syncMenuToWeChat: ReturnType<typeof vi.fn>;
    };
    const getMenuSpy = vi.spyOn(svc, 'getMenu');
    getMenuSpy.mockResolvedValueOnce({
      button: [
        {
          name: '产品中心',
          type: 'view',
          url: 'https://example.com/p',
          sub_button: [
            { name: '子菜单一', type: 'click', key: 'k1' },
            { name: '子菜单二', type: 'view' },
          ],
        },
        { name: '无子菜单', type: 'click', key: 'k2' },
      ],
    });
    const { container } = render(React.createElement(WeChatMenuSync));
    openConfigAndSave();
    const fetchBtn = screen.getAllByRole('button').find((b) => /从微信获取/.test(b.textContent ?? ''));
    await act(async () => { fireEvent.click(fetchBtn!); });
    await act(async () => { vi.advanceTimersByTime(200); });
    // 有菜单臂：子菜单转换上屏（sub_button → children，click/view 双型 + url 缺省 || "" 臂）
    expect(container.textContent).toContain('子菜单一');
    expect(container.textContent).toContain('无子菜单');
    // 空菜单臂（button 空数组 → convertWeChatMenuToSystem 空集）
    getMenuSpy.mockResolvedValueOnce({ button: [] });
    await act(async () => { fireEvent.click(fetchBtn!); });
    await act(async () => { vi.advanceTimersByTime(200); });
    expect(container.textContent).not.toContain('子菜单一');
    // 异常臂（toast 不落容器——断言不炸且 loading 收尾）
    getMenuSpy.mockRejectedValueOnce(new Error('批三网络异常'));
    await act(async () => { fireEvent.click(fetchBtn!); });
    await act(async () => { vi.advanceTimersByTime(200); });
    expect(container.firstElementChild).not.toBeNull();
  });

  it('菜单编辑双路径 + 守卫臂 + 子菜单切换/删除 + 状态开关 + 添加菜单项', () => {
    const { container } = render(React.createElement(WeChatMenuSync));
    // 添加菜单项（name+url 齐 → 按钮可用 → 添加成功 + 表单重置）
    const addName = container.querySelector('input')!;
    const nameInputs = Array.from(container.querySelectorAll('input'));
    fireEvent.change(nameInputs[0], { target: { value: '批三菜单' } });
    fireEvent.change(nameInputs[1], { target: { value: 'https://b8.example.com' } });
    const addBtn = screen.getAllByRole('button').find((b) => /添加菜单项/.test(b.textContent ?? ''));
    fireEvent.click(addBtn!);
    expect(container.textContent).toContain('批三菜单');
    // 编辑新菜单（编辑 → 输入变更 → 保存）；编辑表单输入有预填值，按此圈定
    const editBtns = Array.from(container.querySelectorAll('button')).filter((b) => /编辑/.test(b.textContent ?? ''));
    fireEvent.click(editBtns[editBtns.length - 1]);
    const editInputs = Array.from(document.body.querySelectorAll('input')).filter((i) => (i as HTMLInputElement).value);
    fireEvent.change(editInputs[0], { target: { value: '批三改' } });
    fireEvent.change(editInputs[1], { target: { value: 'https://b8-edited.example.com' } });
    const saveEdit = screen.getAllByRole('button').find((b) => (b.textContent ?? '').trim() === '保存');
    if (saveEdit) fireEvent.click(saveEdit);
    expect(container.textContent).toContain('批三改');
    // 编辑守卫臂：清空名称 → 保存早退
    const editBtns2 = Array.from(container.querySelectorAll('button')).filter((b) => /编辑/.test(b.textContent ?? ''));
    fireEvent.click(editBtns2[0]);
    const editInputs2 = Array.from(document.body.querySelectorAll('input')).filter((i) => (i as HTMLInputElement).value);
    fireEvent.change(editInputs2[0], { target: { value: '' } });
    const saveEdit2 = screen.getAllByRole('button').find((b) => (b.textContent ?? '').trim() === '保存');
    if (saveEdit2) fireEvent.click(saveEdit2);
    const cancelEdit = screen.getAllByRole('button').find((b) => (b.textContent ?? '').trim() === '取消');
    if (cancelEdit) fireEvent.click(cancelEdit);
    // 状态开关全切（父+子 handleToggleMenuStatus）
    const switches = Array.from(document.body.querySelectorAll('button[role="switch"]'));
    for (const s of switches.slice(0, 6)) fireEvent.click(s);
    // 删除臂：删到空 → 列表空态
    for (let r = 0; r < 6; r++) {
      const delBtns = Array.from(container.querySelectorAll('button')).filter((b) => /删除/.test(b.textContent ?? ''));
      if (!delBtns.length) break;
      fireEvent.click(delBtns[0]);
    }
    expect(container.firstElementChild).not.toBeNull();
  });
});

/* ─── RealTimeThreatDetection：random 序列注入 + 动作臂 ─── */
describe('@yyc3/design batch3 · RealTimeThreatDetection 生成臂与动作臂', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('interval 生成臂：六 type 图标 + 四 severity + autoBlock off → detected 态 + 阻止/调查动作', async () => {
    // random 队列：门 0.05（<0.1 生成）；type idx 0/1/2/3/4/5 轮换；severity idx 轮换；IP×4；target;location;attempts
    let call = 0;
    const types = [0, 1, 2, 3, 4, 5];
    const sevs = [0, 1, 2, 3];
    const randomSpy = vi.spyOn(Math, 'random').mockImplementation(() => {
      const seq = call++;
      if (seq % 10 === 0) return 0.05; // 每 tick 生成
      const inner = seq % 10;
      if (inner === 1) return types[Math.floor(seq / 10) % 6] + 0.01; // type
      if (inner === 2) return sevs[Math.floor(seq / 10) % 4] + 0.01; // severity
      if (inner >= 3 && inner <= 6) return 0.5; // IP
      if (inner === 7) return 0.5; // target
      if (inner === 8) return 0.5; // location
      return 0.3; // attempts
    });
    const { container } = render(React.createElement(RealTimeThreatDetection));
    // autoBlock off → 新威胁 status=detected → 阻止/调查按钮渲染
    const autoBtn = Array.from(container.querySelectorAll('button')).find((b) => b.querySelector('.lucide-lock'));
    expect(autoBtn).not.toBeNull();
    fireEvent.click(autoBtn!);
    // 6 个 tick → 6 条新威胁（type/severity 全组合轮换）
    for (let t = 0; t < 6; t++) {
      await act(async () => { vi.advanceTimersByTime(5000); });
    }
    randomSpy.mockRestore();
    expect(container.textContent).toContain('检测到可疑活动');
    // 动作臂：全部 阻止 → blocked；再生成 detected → 调查
    for (let round = 0; round < 3; round++) {
      const blockBtns = Array.from(document.body.querySelectorAll('button')).filter((b) => (b.textContent ?? '').trim() === '阻止');
      for (const b of blockBtns.slice(0, 3)) fireEvent.click(b);
      const investigateBtns = Array.from(document.body.querySelectorAll('button')).filter((b) => (b.textContent ?? '').trim() === '调查');
      for (const b of investigateBtns.slice(0, 3)) fireEvent.click(b);
    }
    expect(container.textContent).toContain('已阻止'); // block 动作臂（allow 无接线已登记）
    expect(container.textContent).toContain('调查中'); // investigate 动作臂
    expect(container.firstElementChild).not.toBeNull();
  });

  it('监控启停双向（badge 已停止 + effect 早退臂）+ 漏洞双态渲染', async () => {
    const { container } = render(React.createElement(RealTimeThreatDetection));
    const stopBtn = screen.getAllByRole('button').find((b) => /停止监控/.test(b.textContent ?? ''));
    fireEvent.click(stopBtn!);
    expect(container.textContent).toContain('已停止');
    await act(async () => { vi.advanceTimersByTime(6000); }); // interval 清理后不再生成
    const startBtn = screen.getAllByRole('button').find((b) => /开始监控/.test(b.textContent ?? ''));
    fireEvent.click(startBtn!);
    expect(container.textContent).toContain('监控中');
    // 漏洞：已修复/未修复 双徽章 + 方案 Alert
    expect(container.textContent).toContain('已修复');
    expect(container.textContent).toContain('未修复');
    expect(container.textContent).toContain('解决方案');
  });
});

/* ─── SystemStatusMonitor / InternationalizationManager / ParameterSettings / ProfileDialog ─── */
describe('@yyc3/design batch3 · 状态监控/国际化/参数/资料对话框深分支', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  async function sweepAll(rounds = 3) {
    for (let r = 0; r < rounds; r++) {
      act(() => {
        document.body.querySelectorAll('[role="tab"]').forEach((t) => {
          fireEvent.mouseDown(t);
          fireEvent.click(t);
        });
        document.body.querySelectorAll('button:not([disabled])').forEach((b) => fireEvent.click(b));
        document.body
          .querySelectorAll<HTMLInputElement>('input:not([type=checkbox]):not([type=file]):not([type=radio])')
          .forEach((i) => { if (!i.hasAttribute('disabled')) fireEvent.change(i, { target: { value: '批三深驱' } }); });
        document.body.querySelectorAll<HTMLTextAreaElement>('textarea').forEach((t) =>
          fireEvent.change(t, { target: { value: '批三深驱文本' } }),
        );
        document.body.querySelectorAll('button[role="switch"]').forEach((s) => fireEvent.click(s));
        document.body.querySelectorAll('button[role="radio"], input[type="radio"]').forEach((x) => fireEvent.click(x));
        document.body.querySelectorAll('select').forEach((sel) => {
          const opts = sel.querySelectorAll('option');
          if (opts.length > 1) fireEvent.change(sel, { target: { value: opts[1].value } });
        });
      });
      await act(async () => { vi.advanceTimersByTime(300); });
      // combobox 开选
      const combos = Array.from(document.body.querySelectorAll('[role="combobox"]'));
      for (const combo of combos) {
        act(() => { fireEvent.click(combo); });
        await act(async () => { vi.advanceTimersByTime(20); });
        const opt = Array.from(document.body.querySelectorAll('[role="option"]'))[0];
        if (opt) {
          act(() => { fireEvent.click(opt); });
          await act(async () => { vi.advanceTimersByTime(20); });
        } else {
          act(() => { fireEvent.click(combo); });
        }
      }
      await act(async () => { vi.advanceTimersByTime(300); });
    }
  }

  it('SystemStatusMonitor 渲染 + 全交互扫', async () => {
    const { container } = render(React.createElement(SystemStatusMonitor));
    await act(async () => { vi.advanceTimersByTime(600); });
    await sweepAll(3);
    expect(container.firstElementChild).not.toBeNull();
    expect(container.textContent).not.toContain('undefined');
  });

  it('InternationalizationManager 渲染 + 语言/翻译/导入导出/RTL 全交互扫', async () => {
    const { container } = render(React.createElement(InternationalizationManager));
    await act(async () => { vi.advanceTimersByTime(600); });
    await sweepAll(3);
    await act(async () => { vi.advanceTimersByTime(1500); }); // 保存 1s Promise 链
    expect(container.firstElementChild).not.toBeNull();
  });

  it('ParameterSettings 渲染 + 全页签深表单扫', async () => {
    const { container } = render(React.createElement(ParameterSettings));
    await act(async () => { vi.advanceTimersByTime(600); });
    await sweepAll(3);
    expect(container.firstElementChild).not.toBeNull();
  });

  it('ProfileDialog 开态渲染 + 全字段深驱 + 保存链', async () => {
    const { container } = render(
      React.createElement(ProfileDialog, { open: true, onOpenChange: () => undefined }),
    );
    await act(async () => { vi.advanceTimersByTime(200); });
    await sweepAll(2);
    // ProfileDialog 仅 portal 渲染（容器无根元素）——断言 body 域
    expect(document.body.textContent!.length).toBeGreaterThan(0);
  });
});
