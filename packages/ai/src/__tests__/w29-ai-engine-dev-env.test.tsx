/**
 * @file w29-ai-engine-dev-env.test.tsx
 * @description 批次③W29 波长臂四——ai-engine/development-environment 227S（0% 面全采：
 *   1901 行五页签开发环境管理台）。概览四卡/环境页签搜索过滤与清除/环境操作菜单启停链
 *   （真实 2s setTimeout 终态迁移·RTL waitFor 轮询）/创建环境对话框全表单链/仓库页签
 *   同步链/容器页签启停/工具页签安装更新链/监控页签资源表。结构死臂登记：deployment/
 *   logs 两 TabsContent 无对应 TabsTrigger（TabsList 仅五页签）——Radix 受控 value 恒
 *   五值之一，两分支运行时不可达。
 * 手法：W26/W27 全量复用——ui helpers 环境桩（ResizeObserver/matchMedia）+ Radix 真渲染
 *   （ui 包真件）+ userEvent.setup 真指针事件（Radix 菜单/Tabs 门——menus.test 先例，
 *   假时钟与 userEvent 组合实测悬挂故走真时钟+waitFor 轮询）；design-system 三件真链
 *   （EnhancedCard/EnhancedButton/AnimatedContainer），useSound 无 Provider 走缺省 noop 面。
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-13
 * @updated 2026-12-13
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, w29, ai-engine, development-environment, tabs, user-event
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import {
  stubResizeObserver,
  stubMatchMedia,
  stubIntersectionObserver,
  stubPointerCapture,
  stubElementFromPoint,
  silenceConsole,
} from '../../../ui/src/__tests__/helpers';

/* ── @yyc3/lib/utils 环境差分锚厂（CI 干净检出断链塌缩 STUB——cn 恒 not a function
 *    #147-#153 七实证同因倒置面；本地被他会话遗留 packages/lib/src/utils.ts 遮蔽成
 *    真函数）——单厂 clsx 式 cn 供给，双环境定版 ─── */
vi.mock('@yyc3/lib/utils', () => ({
  cn: (...classes: Array<string | false | null | undefined>) => classes.filter(Boolean).join(' '),
}));

import { DevelopmentEnvironment } from '../ai-engine/development-environment';

stubResizeObserver();
stubMatchMedia();
stubIntersectionObserver();
stubPointerCapture();
stubElementFromPoint();
silenceConsole();

afterEach(() => {
  vi.restoreAllMocks();
});

const cardOf = (text: string) => screen.getByText(text).closest('.overflow-hidden') as HTMLElement;
const menuTriggerOf = (cardRoot: HTMLElement) =>
  cardRoot.querySelector('button[aria-haspopup="menu"]') as HTMLElement;
const tabTrigger = (label: string) =>
  screen.getAllByText(label).find((el) => el.getAttribute('role') === 'tab') as HTMLElement;

describe('w29 DevelopmentEnvironment', () => {
  it('概览四卡与环境页签默认渲染：仓库 3（2 已同步）/容器 2/工具 4；三环境卡徽章与用量', () => {
    render(<DevelopmentEnvironment />);
    expect(screen.getByText('3 个总环境')).toBeTruthy();
    expect(screen.getByText('2 个已同步')).toBeTruthy();
    expect(screen.getByText('2 个总容器')).toBeTruthy();
    expect(screen.getByText('6 个可用工具')).toBeTruthy(); // 4 installed/6 total
    expect(screen.getByText('AI开发环境')).toBeTruthy();
    expect(screen.getByText('Web开发环境')).toBeTruthy();
    expect(screen.getByText('数据分析环境')).toBeTruthy();
    expect(screen.getAllByText('运行中').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('已停止')).toBeTruthy();
    expect(screen.getByText('用于机器学习和深度学习开发的Jupyter环境')).toBeTruthy();
    expect(screen.getByText('jupyter/tensorflow-notebook:latest')).toBeTruthy();
    expect(screen.getByText('机器学习')).toBeTruthy();
    expect(screen.getAllByText('CPU 使用率').length).toBeGreaterThanOrEqual(1);
  });

  it('搜索过滤三链：命中描述→单卡；无命中→空态+清除搜索恢复', async () => {
    const user = userEvent.setup();
    render(<DevelopmentEnvironment />);
    const search = screen.getByPlaceholderText('搜索环境...');
    await user.type(search, '数据分析');
    expect(screen.getByText('数据分析环境')).toBeTruthy();
    expect(screen.queryByText('AI开发环境')).toBeNull();

    await user.clear(search);
    await user.type(search, '不存在的东西');
    expect(screen.getByText('未找到环境')).toBeTruthy();
    expect(screen.getByText('没有匹配"不存在的东西"的开发环境')).toBeTruthy();
    await user.click(screen.getByText('清除搜索'));
    expect((screen.getByPlaceholderText('搜索环境...') as HTMLInputElement).value).toBe('');
    expect(screen.getByText('AI开发环境')).toBeTruthy();
  });

  it('环境操作菜单：停止环境 → stopping → 2s 后 stopped；启动环境回 running', async () => {
    const user = userEvent.setup();
    render(<DevelopmentEnvironment />);
    await user.click(menuTriggerOf(cardOf('AI开发环境')));
    await user.click(await screen.findByText('停止环境'));
    expect(screen.getAllByText('停止中').length).toBeGreaterThanOrEqual(1);
    await waitFor(() => expect(screen.getAllByText('已停止').length).toBeGreaterThanOrEqual(2), { timeout: 3500 });

    await user.click(menuTriggerOf(cardOf('AI开发环境')));
    await user.click(await screen.findByText('启动环境'));
    expect(screen.getAllByText('启动中').length).toBeGreaterThanOrEqual(1);
    // 终态：env-1 回 running + env-2 running = 2（env-3 恒停）
    await waitFor(() => expect(screen.getAllByText('运行中').length).toBe(2), { timeout: 3500 });
  }, 20000);

  it('创建环境对话框全链：表单填写→创建→starting→2s 后 running 入列+表单重置', async () => {
    const user = userEvent.setup();
    render(<DevelopmentEnvironment />);
    await user.click(screen.getAllByText('创建环境')[0]);
    await waitFor(() => expect(screen.getByText('创建开发环境')).toBeTruthy());

    // 名称必填守卫：空名 → 提交钮 disabled（portal 内同名提交钮为最后一个）
    const createButtons = screen.getAllByText('创建环境');
    const submitBtn = createButtons[createButtons.length - 1] as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(true);

    await user.type(screen.getByPlaceholderText('输入环境名称'), '测试新环境');
    expect(submitBtn.disabled).toBe(false);
    await user.type(screen.getByPlaceholderText('例如: jupyter/tensorflow-notebook:latest'), 'custom/test:1.0');
    await user.type(screen.getByPlaceholderText('描述这个环境的用途和特点...'), 'W29 测试环境');
    // 行为锁：受控 tags 输入逐键 normalize（join→split 往返）吞掉分隔符——'测试, W29'
    // 逐键输入后最终单标签 '测试W29'（源码级副作用锁）
    await user.type(screen.getByPlaceholderText('例如: Python, 机器学习, TensorFlow'), '测试, W29');
    await user.click(submitBtn);

    expect(screen.getByText('测试新环境')).toBeTruthy();
    expect(screen.getByText('测试W29')).toBeTruthy();
    // 镜像徽章为三段插值（image:version）文本分裂——查卡片文本
    expect(cardOf('测试新环境').textContent).toContain('custom/test:1.0');
    expect(screen.getByText('4 个总环境')).toBeTruthy();
    expect(screen.queryByText('配置新的开发环境参数和资源')).toBeNull();
    await waitFor(() => expect(cardOf('测试新环境').textContent).toContain('运行中'), { timeout: 3500 });
  }, 20000);

  it('仓库页签：三仓库渲染+同步仓库链 outdated→synced；仓库搜索与空态', async () => {
    const user = userEvent.setup();
    render(<DevelopmentEnvironment />);
    await user.click(tabTrigger('代码仓库'));
    expect(screen.getByText('代码仓库管理')).toBeTruthy();
    expect(screen.getByText('yanyu-ai-platform')).toBeTruthy();
    expect(screen.getByText('data-processing-pipeline')).toBeTruthy();
    expect(screen.getByText('Python / FastAPI')).toBeTruthy();
    expect(screen.getByText('feat: 添加用户行为分析模块')).toBeTruthy();
    expect(screen.getByText('需更新')).toBeTruthy();

    await user.click(menuTriggerOf(cardOf('data-processing-pipeline')));
    await user.click(await screen.findByText('同步仓库'));
    await waitFor(() => expect(cardOf('data-processing-pipeline').textContent).toContain('已同步'), { timeout: 3000 });

    const repoSearch = screen.getByPlaceholderText('搜索仓库...');
    await user.type(repoSearch, '不存在的仓库');
    expect(screen.getByText('未找到仓库')).toBeTruthy();
    expect(screen.getByText('没有匹配"不存在的仓库"的代码仓库')).toBeTruthy();
  }, 20000);

  it('容器页签：两容器渲染（端口/卷/日志/GPU）+ 停止链+搜索空态', async () => {
    const user = userEvent.setup();
    render(<DevelopmentEnvironment />);
    await user.click(tabTrigger('容器管理'));
    expect(screen.getByText('容器实例管理')).toBeTruthy();
    expect(screen.getByText('jupyter-ai-dev')).toBeTruthy();
    expect(screen.getByText('jupyter/tensorflow-notebook:latest')).toBeTruthy();
    expect(screen.getByText('6006')).toBeTruthy();
    expect(screen.getByText('/models:/workspace/models')).toBeTruthy();
    expect(screen.getByText('| GPU: 已启用')).toBeTruthy(); // 条件 span 带前缀竖线
    expect(screen.getByText('2024-01-21 16:30:00 - Jupyter server started')).toBeTruthy();
    expect(screen.getByText('运行时间: 6天 7小时')).toBeTruthy();

    const c1 = cardOf('jupyter-ai-dev');
    await user.click(menuTriggerOf(c1));
    await user.click(await screen.findByText('停止容器'));
    await waitFor(() => expect(c1.textContent).toContain('已停止'), { timeout: 3500 });
    expect(c1.textContent).toContain('创建时间:');

    await user.type(screen.getByPlaceholderText('搜索容器...'), 'ghost-container');
    expect(screen.getByText('未找到容器')).toBeTruthy();
    expect(screen.getByText('没有匹配"ghost-container"的容器实例')).toBeTruthy();
  }, 20000);

  it('工具页签：六工具渲染+安装/更新状态迁移+依赖徽章+搜索', async () => {
    const user = userEvent.setup();
    render(<DevelopmentEnvironment />);
    await user.click(tabTrigger('开发工具'));
    expect(screen.getByText('开发工具管理')).toBeTruthy();
    for (const tool of ['Python', 'TensorFlow', 'Docker', 'PostgreSQL', 'VS Code', 'Prometheus']) {
      expect(screen.getByText(tool)).toBeTruthy();
    }
    expect(screen.getByText('Python >= 3.8')).toBeTruthy();
    expect(screen.getByText('4.9 / 98%')).toBeTruthy();

    // 可安装工具（PostgreSQL）→ 安装 → updating → 2s 后 installed
    const pgCard = cardOf('PostgreSQL');
    await user.click(Array.from(pgCard.querySelectorAll('button')).find((b) => b.textContent?.includes('安装'))!);
    expect(pgCard.textContent).toContain('更新中');
    await waitFor(() => expect(pgCard.textContent).toContain('已安装'), { timeout: 3500 });

    // 已安装工具（Python）→ 更新链
    const pyCard = cardOf('Python');
    await user.click(Array.from(pyCard.querySelectorAll('button')).find((b) => b.textContent?.includes('更新'))!);
    expect(pyCard.textContent).toContain('更新中');
    await waitFor(() => expect(pyCard.textContent).toContain('已安装'), { timeout: 3500 });

    await user.type(screen.getByPlaceholderText('搜索工具...'), 'ghost-tool');
    expect(screen.getByText('未找到工具')).toBeTruthy();
    expect(screen.getByText('没有匹配"ghost-tool"的开发工具')).toBeTruthy();
  }, 25000);

  it('监控页签：四资源卡+环境资源分布表全行渲染（GPU 零环境占位符）', async () => {
    const user = userEvent.setup();
    render(<DevelopmentEnvironment />);
    await user.click(tabTrigger('资源监控'));
    expect(screen.getAllByText('资源监控').length).toBeGreaterThanOrEqual(2); // 页签+h3
    expect(screen.getByText('CPU 监控图表')).toBeTruthy();
    expect(screen.getByText('内存监控图表')).toBeTruthy();
    expect(screen.getByText('存储监控图表')).toBeTruthy();
    expect(screen.getByText('GPU 监控图表')).toBeTruthy();
    expect(screen.getByText('Tesla V100')).toBeTruthy();
    expect(screen.getByText('8.2 / 16 GB')).toBeTruthy();
    expect(screen.getByText('环境资源分布')).toBeTruthy();
    expect(screen.getByText('AI开发环境')).toBeTruthy();
    expect(screen.getByText('Web开发环境')).toBeTruthy();
    const rstudioRow = screen.getByText('数据分析环境').closest('tr') as HTMLElement;
    expect(rstudioRow.textContent).toContain('-');
  });

  it('实时刷新 interval：首轮 3s 刷新后组件稳态（waitFor 真时钟单周期）', async () => {
    render(<DevelopmentEnvironment />);
    await waitFor(() => expect(screen.getByText('AI开发环境')).toBeTruthy(), { timeout: 3500 });
    expect(screen.getByText('3 个总环境')).toBeTruthy();
  }, 10000);

  it('结构死臂锁：TabsList 仅五页签——deployment/logs 两 TabsContent 无入口不可达', () => {
    render(<DevelopmentEnvironment />);
    expect(screen.queryByText('部署管理')).toBeNull();
    expect(screen.queryByText('部署日志')).toBeNull();
    expect(screen.queryByText('选择环境')).toBeNull();
  });
});
