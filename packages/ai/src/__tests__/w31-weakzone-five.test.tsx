/**
 * @file w31-weakzone-five.test.tsx
 * @description 批次③W31 波长——ai 弱区清单五件矿区全采（W30 输入清单全落）。
 *   ①KarbonWelcomeCheck 双副本：根副本零 mock 真链全流程（./welcome/* 四件真数据
 *   ——GenreSelection 八类目+自定义类目/CompetitorSampling 800ms×5 档分析 interval
 *   真 11 竞品装载+回退臂/WelcomeAnalysis recharts 四页签+Generate Intelligence
 *   Report/WelcomeReportBuilder 八节 checkbox required 守卫+Preview 双态+Complete
 *   Welcome Check 双出口）——W23 brand-* 先例族「断链源修后真链锁」姊妹臂：根副本
 *   ./welcome/ 可解析（src/welcome/ 真身四件），components/ 副本 components/welcome/
 *   全仓无此目录纯幽灵导入（W30 时间盒登记）——ghost 四 specifier 同塌缩唯一
 *   STUB_ID 单厂 union mock 供给（W26 手法，同厂四形态 exports 全量列出）。
 *   ②BikeConnectionManager 双副本：扫描 3000ms setTimeout 四设备装载/连接链
 *   200ms×10 档 interval 进度+2000ms 定夺 Math.random 受控 80% 成功率双臂（成功
 *   →Connected Badge+Disconnect 回调 false 臂；失败→error 态+3000ms 恢复 available
 *   臂）/空态提示/扫描中 unmount 净场。
 *   ③BikeMessaging 双副本：未读徽章 2→1→0 递减链/quick reply 最近未读定向语义锁/
 *   Auto Reply 行内钮/紧急联系人 Mom+Dad/语音链 3000ms 录音+2000ms 自动发送
 *   （Math.random 受控四候选第一）/录音互斥重入守卫/getTimeAgo Just now 臂
 *   （新发消息 t=0）；结构性死臂登记：selectedContact/isComposing 死状态对
 *   （set 后无读取面）、getTimeAgo 1h/1d 档（初始数据 3/5/10min 恒 Xm 档）。
 *   ④PersonalizedDashboard 双副本：四指标卡+三 AI 洞察+优先动作 slice(0,3)+情绪
 *   饼图+周期四钮切换+onNavigate 四臂（features/features+markets/reviews）；
 *   死臂登记：getMetricChange 负值臂（静态数据恒正）、getPriorityColor low 档
 *   （slice(0,3) 截断第 4 项）、getPriorityColor default 档（数据只含三档）。
 *   ⑤WorkflowManager 双副本：null/未知 id 双守卫臂/三工作流 11·11·9 步渲染/
 *   step 点击 onStepChange(index,module,subPage)/Next-Previous 越界守卫/末步
 *   Complete→onWorkflowComplete/选中 app 上下文面板；死臂登记：getWorkflowIcon
 *   default 臂（顶部 workflows 查表守卫使 activeWorkflow 恒三键之一）。
 *   手法库复用：断链 specifier 同塌缩唯一 STUB_ID 单厂 union mock（W26）、
 *   假计时器 advanceTimersByTime 推进真 setTimeout/interval 链（W26/W30）、
 *   Math.random 受控奇偶/档位判定（W30 BikeStatus）、stubResizeObserver
 *   （recharts ResponsiveContainer jsdom 必需，W27 先例）、console 静音。
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-16
 * @updated 2026-12-16
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, w31, karbon-welcome, bike-connection, bike-messaging, personalized-dashboard, workflow-manager
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

import { stubResizeObserver } from '../../../ui/src/__tests__/helpers';

stubResizeObserver();

/* ── ①components/ 副本 KarbonWelcomeCheck 的 ghost 导入单厂 union mock ──────
 * components/KarbonWelcomeCheck.tsx 以 './welcome/<Name>' 四 specifier 导入
 * src/components/welcome/（全仓无此目录）→ 四键同塌缩唯一 STUB_ID（W26 实证：
 * 断链 specifier 同塌缩+多键同 id 互覆后厂赢+vitest 对厂结果 spread——故只注册
 * 一厂四形态，exports 全量静态列出）。ghost 件按真件同名交互面供给最小驱动面
 * （onComplete/onBack 同键），使双副本共享步骤推进语义。 */
vi.mock('../components/welcome/GenreSelection', async () => {
  const React = await import('react');
  const h = (...children: unknown[]) => React.createElement('div', null, ...children);
  const btn = (label: string, onClick: (...args: unknown[]) => void) =>
    React.createElement('button', { onClick: () => onClick() }, label);
  const GenreSelectionGhost = ({ onComplete }: { onComplete: (d: unknown) => void }) =>
    h(
      btn('Start AI Competitor Analysis', () => onComplete({ id: 'ghost-genre', name: 'Ghost Genre', isCustom: false })),
    );
  const CompetitorSamplingGhost = ({
    onComplete,
    onBack,
  }: {
    onComplete: (d: unknown) => void;
    onBack: () => void;
  }) => h(btn('Back to Genre Selection', onBack), btn('Analyze Real Market Data', () => onComplete([{ id: 'ghost-comp', name: 'Ghost Comp' }])));
  const WelcomeAnalysisGhost = ({
    onComplete,
    onBack,
  }: {
    onComplete: (d: unknown) => void;
    onBack: () => void;
  }) => h(btn('Back to Competitor Sampling', onBack), btn('Generate Intelligence Report', () => onComplete({ ghostAnalysis: true })));
  const WelcomeReportBuilderGhost = ({
    onComplete,
    onBack,
  }: {
    onComplete: (d: unknown) => void;
    onBack: () => void;
  }) => h(btn('Back to Analysis', onBack), btn('Complete Welcome Check', () => onComplete({ type: 'welcome-check', ghostReport: true })));
  return { GenreSelection: GenreSelectionGhost, CompetitorSampling: CompetitorSamplingGhost, WelcomeAnalysis: WelcomeAnalysisGhost, WelcomeReportBuilder: WelcomeReportBuilderGhost };
});

import { KarbonWelcomeCheck as KarbonRoot } from '../KarbonWelcomeCheck';
import { KarbonWelcomeCheck as KarbonDup } from '../components/KarbonWelcomeCheck';
import { BikeConnectionManager as BikeConnRoot } from '../BikeConnectionManager';
import { BikeConnectionManager as BikeConnDup } from '../components/BikeConnectionManager';
import { BikeMessaging as BikeMsgRoot } from '../BikeMessaging';
import { BikeMessaging as BikeMsgDup } from '../components/BikeMessaging';
import { PersonalizedDashboard as DashRoot } from '../PersonalizedDashboard';
import { PersonalizedDashboard as DashDup } from '../components/PersonalizedDashboard';
import { WorkflowManager as WfRoot } from '../WorkflowManager';
import { WorkflowManager as WfDup } from '../components/WorkflowManager';

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/* ════════════════════════════════════════════════════════════════════════
 * ① KarbonWelcomeCheck——根副本零 mock 真链（welcome 四件真数据全流程）
 * ════════════════════════════════════════════════════════════════════════ */
describe('KarbonWelcomeCheck 根副本（真链 welcome 四件全流程）', () => {
  const APP = { name: 'HomeDesign Pro', subcategory: 'Home & Interior', rating: '4.3' };

  function renderWizard(overrides: Record<string, unknown> = {}) {
    const onComplete = vi.fn();
    const utils = render(<KarbonRoot appData={APP} onComplete={onComplete} {...overrides} />);
    return { onComplete, ...utils };
  }

  /** 推进 CompetitorSampling 分析 interval 到完成（800ms×5 档） */
  function finishAnalysis() {
    act(() => {
      vi.advanceTimersByTime(4000);
    });
  }

  it('步骤一全渲染：标题/徽章 Step 1 of 4/进度 25%/appData 名回退 Your App/页脚', () => {
    const { container } = render(<KarbonRoot onComplete={vi.fn()} />);
    expect(screen.getByText('Karbon Welcome Check')).toBeInTheDocument();
    expect(screen.getByText('Step 1 of 4')).toBeInTheDocument();
    expect(screen.getByText('Genre Intelligence Analysis for Your App')).toBeInTheDocument();
    expect(screen.getByText('25% Complete')).toBeInTheDocument();
    expect(screen.getByText('Karbon Intelligence Platform • Comprehensive Market Analysis')).toBeInTheDocument();
    // 四步指示器
    expect(screen.getByText('Genre Selection')).toBeInTheDocument();
    expect(screen.getByText('Competitor Sampling')).toBeInTheDocument();
    expect(screen.getByText('Market Analysis')).toBeInTheDocument();
    expect(screen.getByText('Report Generation')).toBeInTheDocument();
    // 步骤点数字 1-4（当前步无 ✓）
    expect(container.textContent).toContain('Genre Intelligence Analysis for Your App');
  });

  it('appData 注入：副标题带 app 名', () => {
    renderWizard();
    expect(screen.getByText('Genre Intelligence Analysis for HomeDesign Pro')).toBeInTheDocument();
  });

  it('类目选择：点 Home Design 卡→SELECTED 徽章+已选摘要+Continue 出现', () => {
    renderWizard();
    expect(screen.queryByText('SELECTED')).not.toBeInTheDocument();
    fireEvent.click(screen.getByText('Home Design'));
    expect(screen.getByText('SELECTED')).toBeInTheDocument();
    expect(screen.getByText('Selected for analysis')).toBeInTheDocument();
    expect(screen.getByText('Start AI Competitor Analysis')).toBeInTheDocument();
    // 已选摘要面板展示 marketSize/growth（卡片+摘要双处→getAllByText）
    expect(screen.getAllByText('$2.3B')).toHaveLength(2);
    expect(screen.getAllByText('+34%').length).toBe(2);
  });

  it('自定义类目臂：输入→Analyze→Custom analysis selected 摘要', () => {
    renderWizard();
    fireEvent.change(screen.getByPlaceholderText('Enter specific app category...'), {
      target: { value: 'Meditation' },
    });
    fireEvent.click(screen.getByText('Analyze'));
    // 摘要文案跨元素（span Meditation+✓ 前缀）——P 叶 includes 匹配（防祖先级多配）
    expect(
      screen.getByText((_, el) => el?.tagName === 'P' && (el?.textContent?.includes('Custom analysis selected for:') ?? false)),
    ).toBeInTheDocument();
    expect(screen.getByText('Start AI Competitor Analysis')).toBeInTheDocument();
  });

  it('真链步骤 1→2：类目卡点击→Continue→分析态（Step 2 of 4/50%/分析首相位）', () => {
    vi.useFakeTimers();
    renderWizard();
    fireEvent.click(screen.getByText('Home Design'));
    fireEvent.click(screen.getByText('Start AI Competitor Analysis'));
    expect(screen.getByText('Step 2 of 4')).toBeInTheDocument();
    expect(screen.getByText('50% Complete')).toBeInTheDocument();
    // CompetitorSampling 分析态（真链 useEffect interval 启动）
    expect(screen.getByText('🤖 AI Auto-Selecting Test Group')).toBeInTheDocument();
    expect(screen.getByText('Scanning app store data...')).toBeInTheDocument();
    expect(screen.getByText('0% Complete')).toBeInTheDocument();
    // 文案跨元素（span Home Design）——P 叶 includes 匹配
    expect(
      screen.getByText((_, el) => el?.tagName === 'P' && (el?.textContent?.includes(' market with real app store data') ?? false)),
    ).toBeInTheDocument();
  });

  it('分析 interval 五档推进：相位文案逐档迁移→完成态 11 of 11 Selected+继续钮', () => {
    vi.useFakeTimers();
    renderWizard();
    fireEvent.click(screen.getByText('Home Design'));
    fireEvent.click(screen.getByText('Start AI Competitor Analysis'));
    act(() => {
      vi.advanceTimersByTime(1600);
    });
    expect(screen.getByText('Identifying top performers...')).toBeInTheDocument();
    expect(screen.getByText('40% Complete')).toBeInTheDocument();
    finishAnalysis();
    // 完成态：竞品装载+全选（100% Complete 仅存在于分析态视图——完成态视图无此文案）
    expect(screen.getByText('11 of 11 Selected')).toBeInTheDocument();
    expect(screen.getByText('Analyze Real Market Data (11 apps)')).toBeInTheDocument();
    expect(screen.getByText('Back to Genre Selection')).toBeInTheDocument();
    expect(screen.queryByText('Scanning app store data...')).not.toBeInTheDocument();
  });

  it('步骤 2 回退臂：Back to Genre Selection→Step 1 of 4', () => {
    vi.useFakeTimers();
    renderWizard();
    fireEvent.click(screen.getByText('Home Design'));
    fireEvent.click(screen.getByText('Start AI Competitor Analysis'));
    finishAnalysis();
    fireEvent.click(screen.getByText('Back to Genre Selection'));
    expect(screen.getByText('Step 1 of 4')).toBeInTheDocument();
    expect(screen.getByText('25% Complete')).toBeInTheDocument();
  });

  it('步骤 2→3（真链 recharts）：Analyze→Market Analysis 75%+四页签+报告生成钮', () => {
    vi.useFakeTimers();
    renderWizard();
    fireEvent.click(screen.getByText('Home Design'));
    fireEvent.click(screen.getByText('Start AI Competitor Analysis'));
    finishAnalysis();
    fireEvent.click(screen.getByText('Analyze Real Market Data (11 apps)'));
    expect(screen.getByText('Step 3 of 4')).toBeInTheDocument();
    expect(screen.getByText('75% Complete')).toBeInTheDocument();
    expect(screen.getByText('Performance')).toBeInTheDocument();
    expect(screen.getByText('Monetization')).toBeInTheDocument();
    expect(screen.getByText('Markets')).toBeInTheDocument();
    expect(screen.getByText('Key Insights')).toBeInTheDocument();
    expect(screen.getByText('Generate Intelligence Report')).toBeInTheDocument();
    expect(screen.getByText('Back to Competitor Sampling')).toBeInTheDocument();
  });

  it('步骤 3 回退臂+页签切换真链（Radix Tabs）', () => {
    vi.useFakeTimers();
    renderWizard();
    fireEvent.click(screen.getByText('Home Design'));
    fireEvent.click(screen.getByText('Start AI Competitor Analysis'));
    finishAnalysis();
    fireEvent.click(screen.getByText('Analyze Real Market Data (11 apps)'));
    // 回退臂
    fireEvent.click(screen.getByText('Back to Competitor Sampling'));
    expect(screen.getByText('Step 2 of 4')).toBeInTheDocument();
    // 重进（selectedGenre.id 依赖 effect 重跑——返回后再次装载竞品）
    finishAnalysis();
    fireEvent.click(screen.getByText('Analyze Real Market Data (11 apps)'));
    // 页签切换（真 Radix Tabs 链）
    fireEvent.click(screen.getByText('Key Insights'));
    expect(screen.getByText('Key Insights')).toBeInTheDocument();
    expect(screen.getByText('Generate Intelligence Report')).toBeInTheDocument();
  });

  it('步骤 3→4：Generate Intelligence Report→Report Generation 100%+报告构建面', () => {
    vi.useFakeTimers();
    renderWizard();
    fireEvent.click(screen.getByText('Home Design'));
    fireEvent.click(screen.getByText('Start AI Competitor Analysis'));
    finishAnalysis();
    fireEvent.click(screen.getByText('Analyze Real Market Data (11 apps)'));
    fireEvent.click(screen.getByText('Generate Intelligence Report'));
    expect(screen.getByText('Step 4 of 4')).toBeInTheDocument();
    expect(screen.getByText('100% Complete')).toBeInTheDocument();
    expect(screen.getByText('Back to Analysis')).toBeInTheDocument();
    // Preview Report 双钮（节内嵌入+主生成区）——getAllByText
    expect(screen.getAllByText('Preview Report').length).toBe(2);
    // 八节 checkbox：必选节禁用（executive-summary required）
    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes.length).toBe(8);
    expect(checkboxes[0]).toBeDisabled();
    expect(checkboxes[3]).not.toBeDisabled();
  });

  it('节 checkbox 臂：必选节守卫禁用+可选节切换（取消勾选再勾回）', () => {
    vi.useFakeTimers();
    renderWizard();
    fireEvent.click(screen.getByText('Home Design'));
    fireEvent.click(screen.getByText('Start AI Competitor Analysis'));
    finishAnalysis();
    fireEvent.click(screen.getByText('Analyze Real Market Data (11 apps)'));
    fireEvent.click(screen.getByText('Generate Intelligence Report'));
    const checkboxes = screen.getAllByRole('checkbox');
    // monetization-intelligence（index 3）默认勾选→取消→再勾回
    expect(checkboxes[3]).toBeChecked();
    fireEvent.click(checkboxes[3]);
    expect(checkboxes[3]).not.toBeChecked();
    fireEvent.click(checkboxes[3]);
    expect(checkboxes[3]).toBeChecked();
    // required 节点击无效（handleSectionToggle required 守卫）
    fireEvent.click(checkboxes[0]);
    expect(checkboxes[0]).toBeChecked();
  });

  it('步骤 4 回退臂：Back to Analysis→Step 3 of 4', () => {
    vi.useFakeTimers();
    renderWizard();
    fireEvent.click(screen.getByText('Home Design'));
    fireEvent.click(screen.getByText('Start AI Competitor Analysis'));
    finishAnalysis();
    fireEvent.click(screen.getByText('Analyze Real Market Data (11 apps)'));
    fireEvent.click(screen.getByText('Generate Intelligence Report'));
    fireEvent.click(screen.getByText('Back to Analysis'));
    expect(screen.getByText('Step 3 of 4')).toBeInTheDocument();
  });

  it('报告预览双态：Preview Report→HOME DESIGN 报告头+Back to Report Builder', () => {
    vi.useFakeTimers();
    renderWizard();
    fireEvent.click(screen.getByText('Home Design'));
    fireEvent.click(screen.getByText('Start AI Competitor Analysis'));
    finishAnalysis();
    fireEvent.click(screen.getByText('Analyze Real Market Data (11 apps)'));
    fireEvent.click(screen.getByText('Generate Intelligence Report'));
    fireEvent.click(screen.getAllByText('Preview Report')[0]);
    expect(screen.getByText('HOME DESIGN APPS INTELLIGENCE REPORT')).toBeInTheDocument();
    expect(screen.getByText('Real Market Data Analysis')).toBeInTheDocument();
    expect(screen.getByText('Back to Report Builder')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Back to Report Builder'));
    expect(screen.getAllByText('Preview Report').length).toBe(2);
  });

  it('完成臂（主出口）：Complete Welcome Check→onComplete 载荷全链锁定', () => {
    vi.useFakeTimers();
    const { onComplete } = renderWizard();
    fireEvent.click(screen.getByText('Home Design'));
    fireEvent.click(screen.getByText('Start AI Competitor Analysis'));
    finishAnalysis();
    fireEvent.click(screen.getByText('Analyze Real Market Data (11 apps)'));
    fireEvent.click(screen.getByText('Generate Intelligence Report'));
    fireEvent.click(screen.getByText('Complete Welcome Check'));
    expect(onComplete).toHaveBeenCalledTimes(1);
    const payload = onComplete.mock.calls[0][0];
    expect(payload.selectedGenre.id).toBe('home-design');
    expect(payload.competitors).toHaveLength(11);
    expect(payload.analysisResults.ghostAnalysis).toBeUndefined();
    expect(payload.analysisResults.insights.performance.topPerformer).toBeTruthy();
    expect(payload.reportData.type).toBe('welcome-check');
    expect(payload.completedAt).toEqual(expect.any(String));
    expect(new Date(payload.completedAt).toString()).not.toBe('Invalid Date');
    expect(payload.appData.name).toBe('HomeDesign Pro');
  });

  it('完成臂（预览出口）：预览内 Complete Welcome Check→onComplete', () => {
    vi.useFakeTimers();
    const { onComplete } = renderWizard();
    fireEvent.click(screen.getByText('Home Design'));
    fireEvent.click(screen.getByText('Start AI Competitor Analysis'));
    finishAnalysis();
    fireEvent.click(screen.getByText('Analyze Real Market Data (11 apps)'));
    fireEvent.click(screen.getByText('Generate Intelligence Report'));
    fireEvent.click(screen.getAllByText('Preview Report')[0]);
    fireEvent.click(screen.getByText('Complete Welcome Check'));
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete.mock.calls[0][0].reportData.type).toBe('welcome-check');
  });

  it('步骤指示器完成勾选：步骤 3 时前两步显示 ✓', () => {
    vi.useFakeTimers();
    const { container } = renderWizard();
    fireEvent.click(screen.getByText('Home Design'));
    fireEvent.click(screen.getByText('Start AI Competitor Analysis'));
    finishAnalysis();
    fireEvent.click(screen.getByText('Analyze Real Market Data (11 apps)'));
    expect(container.textContent).toContain('✓');
    expect(container.textContent).toContain('Step 3 of 4');
  });
});

/* ════════════════════════════════════════════════════════════════════════
 * ①' components/ 副本（ghost 四件 union mock 供给）——步骤推进语义同锁
 * ════════════════════════════════════════════════════════════════════════ */
describe('KarbonWelcomeCheck components/ 副本（ghost union mock 全流程）', () => {
  const APP = { name: 'DupApp' };

  it('步骤一渲染+ghost GenreSelection 完成→步骤 2→回退→步骤 1', () => {
    const onComplete = vi.fn();
    render(<KarbonDup appData={APP} onComplete={onComplete} />);
    expect(screen.getByText('Karbon Welcome Check')).toBeInTheDocument();
    expect(screen.getByText('Genre Intelligence Analysis for DupApp')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Start AI Competitor Analysis'));
    expect(screen.getByText('Step 2 of 4')).toBeInTheDocument();
    expect(screen.getByText('50% Complete')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Back to Genre Selection'));
    expect(screen.getByText('Step 1 of 4')).toBeInTheDocument();
  });

  it('四步全推进+中间步逐位回退：载荷 progressive merge 锁（selectedGenre/competitors/analysisResults/reportData）', () => {
    const onComplete = vi.fn();
    render(<KarbonDup appData={APP} onComplete={onComplete} onSetAppContext={vi.fn()} />);
    // 步 1→2
    fireEvent.click(screen.getByText('Start AI Competitor Analysis'));
    expect(screen.getByText('Step 2 of 4')).toBeInTheDocument();
    // 步 2→3
    fireEvent.click(screen.getByText('Analyze Real Market Data'));
    expect(screen.getByText('Step 3 of 4')).toBeInTheDocument();
    expect(screen.getByText('75% Complete')).toBeInTheDocument();
    // 步 3→4
    fireEvent.click(screen.getByText('Generate Intelligence Report'));
    expect(screen.getByText('Step 4 of 4')).toBeInTheDocument();
    expect(screen.getByText('100% Complete')).toBeInTheDocument();
    // 步 4 完成
    fireEvent.click(screen.getByText('Complete Welcome Check'));
    expect(onComplete).toHaveBeenCalledTimes(1);
    const payload = onComplete.mock.calls[0][0];
    expect(payload.selectedGenre.id).toBe('ghost-genre');
    expect(payload.competitors).toEqual([{ id: 'ghost-comp', name: 'Ghost Comp' }]);
    expect(payload.analysisResults).toEqual({ ghostAnalysis: true });
    expect(payload.reportData).toEqual({ type: 'welcome-check', ghostReport: true });
    expect(payload.completedAt).toEqual(expect.any(String));
    expect(payload.appData.name).toBe('DupApp');
    // badge 全程步进语义
  });

  it('无 appData：副标题回退 Your App+完成载荷 appData undefined 透传', () => {
    const onComplete = vi.fn();
    render(<KarbonDup onComplete={onComplete} />);
    expect(screen.getByText('Genre Intelligence Analysis for Your App')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Start AI Competitor Analysis'));
    fireEvent.click(screen.getByText('Analyze Real Market Data'));
    fireEvent.click(screen.getByText('Generate Intelligence Report'));
    fireEvent.click(screen.getByText('Complete Welcome Check'));
    expect(onComplete.mock.calls[0][0].appData).toBeUndefined();
  });
});

/* ════════════════════════════════════════════════════════════════════════
 * ② BikeConnectionManager——双副本（root+components 同体孪生）
 * ════════════════════════════════════════════════════════════════════════ */
function bikeConnectionSuite(label: string, Cmp: typeof BikeConnRoot) {
  describe(`BikeConnectionManager ${label}`, () => {
    it('空态：Scan for Bikes+No bikes found 提示+Connected 徽章缺省', () => {
      const onConnectionChange = vi.fn();
      const { container } = render(<Cmp onConnectionChange={onConnectionChange} />);
      expect(screen.getByText('Bike Connection')).toBeInTheDocument();
      expect(screen.getByText('Scan for Bikes')).toBeInTheDocument();
      expect(screen.getByText('No bikes found')).toBeInTheDocument();
      expect(screen.getByText("Make sure your bike's Bluetooth/WiFi is enabled")).toBeInTheDocument();
      expect(screen.queryByText('Connected')).not.toBeInTheDocument();
      expect(container.querySelector('.lucide-car')).toBeTruthy();
      expect(onConnectionChange).not.toHaveBeenCalled();
    });

    it('扫描态：Scanning... 禁用→3000ms 后四设备装载（4 found+三类型图标）', () => {
      vi.useFakeTimers();
      render(<Cmp onConnectionChange={vi.fn()} />);
      const scanBtn = screen.getByText('Scan for Bikes').closest('button')!;
      fireEvent.click(scanBtn);
      // 扫描中
      expect(screen.getByText('Scanning...')).toBeInTheDocument();
      expect(scanBtn).toBeDisabled();
      act(() => {
        vi.advanceTimersByTime(3000);
      });
      expect(screen.getByText('4 found')).toBeInTheDocument();
      expect(screen.getByText('Honda CBR 600RR')).toBeInTheDocument();
      expect(screen.getByText('OBD-II Adapter')).toBeInTheDocument();
      expect(screen.getByText('Yamaha R1 WiFi')).toBeInTheDocument();
      expect(screen.getByText('Kawasaki Ninja 650')).toBeInTheDocument();
      expect(screen.getByText('BLUETOOTH • Signal: 85%')).toBeInTheDocument();
      expect(screen.getByText('USB • Signal: 100%')).toBeInTheDocument();
      expect(screen.getByText('WIFI • Signal: 72%')).toBeInTheDocument();
      expect(screen.getByText('BLUETOOTH • Signal: 65%')).toBeInTheDocument();
      // 三类型图标臂
      expect(document.querySelector('.lucide-bluetooth')).toBeTruthy();
      expect(document.querySelector('.lucide-usb')).toBeTruthy();
      expect(document.querySelector('.lucide-wifi')).toBeTruthy();
    });

    /** 扫描后取 Honda CBR 600RR 行（设备 motion.div p-4 rounded-lg） */
    function hondaRow() {
      return screen.getByText('Honda CBR 600RR').closest('div.p-4') as HTMLElement;
    }

    it('连接成功臂（Math.random 受控 >0.2）：进度 50% 中间态→Connected 徽章+回调 true+Disconnect', () => {
      vi.useFakeTimers();
      vi.spyOn(Math, 'random').mockReturnValue(0.5);
      const onConnectionChange = vi.fn();
      render(<Cmp onConnectionChange={onConnectionChange} />);
      fireEvent.click(screen.getByText('Scan for Bikes').closest('button')!);
      act(() => {
        vi.advanceTimersByTime(3000);
      });
      // Honda CBR 600RR 行的 Connect（行内唯一 button）
      fireEvent.click(hondaRow().querySelector('button')!);
      // connecting：按钮禁用+进度条文本
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(screen.getByText('Connecting... 50%')).toBeInTheDocument();
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      // 2000ms 定夺：成功
      expect(screen.getByText('Connected')).toBeInTheDocument();
      expect(screen.getByText('Honda CBR 600RR')).toBeInTheDocument();
      expect(screen.getByText('Connected via BLUETOOTH')).toBeInTheDocument();
      expect(screen.getByText('Signal: 85%')).toBeInTheDocument();
      expect(screen.getByText('Disconnect')).toBeInTheDocument();
      expect(screen.queryByText('Scan for Bikes')).not.toBeInTheDocument();
      expect(onConnectionChange).toHaveBeenCalledTimes(1);
      const [connected, device] = onConnectionChange.mock.calls[0];
      expect(connected).toBe(true);
      expect(device).toMatchObject({ id: 'bt-001', name: 'Honda CBR 600RR', status: 'connected', signal: 85 });
    });

    it('连接失败臂（Math.random 受控 ≤0.2）：error 态提示+回调不发+3000ms 恢复 available', () => {
      vi.useFakeTimers();
      vi.spyOn(Math, 'random').mockReturnValue(0.1);
      const onConnectionChange = vi.fn();
      render(<Cmp onConnectionChange={onConnectionChange} />);
      fireEvent.click(screen.getByText('Scan for Bikes').closest('button')!);
      act(() => {
        vi.advanceTimersByTime(3000);
      });
      fireEvent.click(hondaRow().querySelector('button')!);
      act(() => {
        vi.advanceTimersByTime(2000);
      });
      expect(screen.getByText('Connection failed. Please try again.')).toBeInTheDocument();
      expect(onConnectionChange).not.toHaveBeenCalled();
      // AlertCircle 错误图标臂（lucide 0.454 新名 circle-alert 实证）
      expect(document.querySelector('.lucide-circle-alert')).toBeTruthy();
      // 3000ms 后自动恢复 available
      act(() => {
        vi.advanceTimersByTime(3000);
      });
      expect(hondaRow().querySelector('button')!.textContent).toContain('Connect');
      expect(screen.queryByText('Connection failed. Please try again.')).not.toBeInTheDocument();
    });

    it('断开臂：Connected 态→Disconnect→回调 false+回扫描 UI', () => {
      vi.useFakeTimers();
      vi.spyOn(Math, 'random').mockReturnValue(0.9);
      const onConnectionChange = vi.fn();
      render(<Cmp onConnectionChange={onConnectionChange} />);
      fireEvent.click(screen.getByText('Scan for Bikes').closest('button')!);
      act(() => {
        vi.advanceTimersByTime(3000);
      });
      fireEvent.click(hondaRow().querySelector('button')!);
      act(() => {
        vi.advanceTimersByTime(2000);
      });
      expect(screen.getByText('Connected')).toBeInTheDocument();
      fireEvent.click(screen.getByText('Disconnect'));
      expect(onConnectionChange).toHaveBeenCalledTimes(2);
      expect(onConnectionChange.mock.calls[1][0]).toBe(false);
      expect(onConnectionChange.mock.calls[1]).toHaveLength(1);
      // 回断开态 UI
      expect(screen.getByText('Scan for Bikes')).toBeInTheDocument();
      expect(screen.queryByText('Connected')).not.toBeInTheDocument();
    });

    it('扫描中卸载净场：unmount 后 3000ms 定时器触发不崩（setState 越窗家族哨兵）', () => {
      vi.useFakeTimers();
      const onConnectionChange = vi.fn();
      const { unmount } = render(<Cmp onConnectionChange={onConnectionChange} />);
      fireEvent.click(screen.getByText('Scan for Bikes'));
      unmount();
      expect(() => {
        act(() => {
          vi.advanceTimersByTime(5000);
        });
      }).not.toThrow();
    });
  });
}
bikeConnectionSuite('根副本', BikeConnRoot);
bikeConnectionSuite('dup 副本', BikeConnDup);

/* ════════════════════════════════════════════════════════════════════════
 * ③ BikeMessaging——双副本
 * ════════════════════════════════════════════════════════════════════════ */
function bikeMessagingSuite(label: string, Cmp: typeof BikeMsgRoot) {
  describe(`BikeMessaging ${label}`, () => {
    it('初态：2 unread 徽章+三条消息（时间降序 John→Mom→Sarah）+时间窗 Xm 档+快速回复三钮+紧急区', () => {
      render(<Cmp />);
      expect(screen.getByText('Messages')).toBeInTheDocument();
      expect(screen.getByText('2 unread')).toBeInTheDocument();
      // 时间降序第一=John（-3min）
      expect(screen.getByText('Hey! Are you still coming to the meet?')).toBeInTheDocument();
      expect(screen.getByText('Drive safely! Call me when you reach.')).toBeInTheDocument();
      expect(screen.getByText('Thanks for the ride yesterday!')).toBeInTheDocument();
      expect(screen.getByText('3m ago')).toBeInTheDocument();
      expect(screen.getByText('5m ago')).toBeInTheDocument();
      expect(screen.getByText('10m ago')).toBeInTheDocument();
      // 快速回复 slice(0,3)
      expect(screen.getByText("I'm driving, will call you later")).toBeInTheDocument();
      expect(screen.getByText('On my way!')).toBeInTheDocument();
      expect(screen.getByText('Thanks!')).toBeInTheDocument();
      // 紧急联系人（Mom+Dad 过滤面）+安全提示
      expect(screen.getByText('Emergency Contacts')).toBeInTheDocument();
      expect(screen.getByText('Dad')).toBeInTheDocument();
      expect(screen.getByText(/Use voice commands or quick replies/)).toBeInTheDocument();
    });

    it('quick reply 定向语义锁：On my way!→最近未读 John→John 已读 2→1 unread+新消息 Just now', () => {
      render(<Cmp />);
      // 点击前仅快捷回复钮一处
      expect(screen.getAllByText('On my way!')).toHaveLength(1);
      fireEvent.click(screen.getByText('On my way!'));
      // 新消息落在 John 名下（钮+消息体两处）
      expect(screen.getAllByText('On my way!')).toHaveLength(2);
      expect(screen.getByText('Just now')).toBeInTheDocument();
      // John 未读→已读：徽章 2→1
      expect(screen.getByText('1 unread')).toBeInTheDocument();
    });

    it('quick reply 递减链：第二发 Thanks!→唯一未读 Mom→徽章消失（0 不渲染）', () => {
      render(<Cmp />);
      fireEvent.click(screen.getByText('On my way!'));
      fireEvent.click(screen.getByText('Thanks!'));
      expect(screen.queryByText(/\d+ unread/)).not.toBeInTheDocument();
      // John 与 Mom 均已读：未读行内快速操作钮（Voice/Auto Reply）全消失
      expect(screen.queryByRole('button', { name: 'Voice' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Auto Reply' })).not.toBeInTheDocument();
    });

    it('Auto Reply 行内臂：stopPropagation+定点回复 John', () => {
      render(<Cmp />);
      const autoButtons = screen.getAllByRole('button', { name: 'Auto Reply' });
      expect(autoButtons).toHaveLength(2); // John+Mom 未读
      fireEvent.click(autoButtons[0]); // John（时间降序第一）
      expect(screen.getAllByText("I'm driving, will call you later").length).toBeGreaterThan(0);
      expect(screen.getByText('1 unread')).toBeInTheDocument();
    });

    it('紧急联系人臂：点 Dad→🚨 消息落 Dad 名下（Mom/Dad/Emergency 过滤语义）', () => {
      render(<Cmp />);
      fireEvent.click(screen.getByText('Dad'));
      expect(screen.getByText('🚨 Emergency assistance needed')).toBeInTheDocument();
    });

    it('语音链全流程（Math.random 受控候选一）：Voice→录音态 3s→预览→2s 自动发送+未读递减', () => {
      vi.useFakeTimers();
      vi.spyOn(Math, 'random').mockReturnValue(0);
      render(<Cmp />);
      const voiceButtons = screen.getAllByRole('button', { name: 'Voice' });
      expect(voiceButtons).toHaveLength(2);
      fireEvent.click(voiceButtons[0]); // John
      expect(screen.getByText('Recording voice message...')).toBeInTheDocument();
      // 录音 3s
      act(() => {
        vi.advanceTimersByTime(3000);
      });
      // 录音终态断言走正向（预览出现）：录音指示条经 AnimatePresence exit 动画
      // 卸载——jsdom 帧循环下 exit 残留属已知表现（W27 presence 家族登记），不判负
      expect(screen.getByText('Voice Message:')).toBeInTheDocument();
      expect(screen.getByText('"Hey, I\'m on my bike right now, will call you when I reach home"')).toBeInTheDocument();
      // 2s 后自动发送
      act(() => {
        vi.advanceTimersByTime(2000);
      });
      expect(
        screen.getByText('🎤 Voice message: "Hey, I\'m on my bike right now, will call you when I reach home"'),
      ).toBeInTheDocument();
      expect(screen.getByText('1 unread')).toBeInTheDocument(); // John 已读，Mom 仍未读
    });

    it('录音互斥重入守卫：录音中点第二行 Voice 不并发（单录音态+仅一行落消息）', () => {
      vi.useFakeTimers();
      vi.spyOn(Math, 'random').mockReturnValue(0);
      render(<Cmp />);
      fireEvent.click(screen.getAllByRole('button', { name: 'Voice' })[0]); // John
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      // 重取行内钮（AnimatePresence 插拔兄弟节点后旧引用可能失活）——Mom 行第二枚
      const momVoice = screen.getAllByRole('button', { name: 'Voice' })[1];
      fireEvent.click(momVoice); // Mom——isRecording 守卫拦截
      expect(screen.getAllByText('Recording voice message...')).toHaveLength(1);
      act(() => {
        vi.advanceTimersByTime(4000); // 3s 录音尾+2s 发送
      });
      expect(screen.getAllByText(/🎤 Voice message:/)).toHaveLength(1);
      // Mom 未读保持：徽章 1 unread（John 已读）
      expect(screen.getByText('1 unread')).toBeInTheDocument();
    });
  });
}
bikeMessagingSuite('根副本', BikeMsgRoot);
bikeMessagingSuite('dup 副本', BikeMsgDup);

/* ════════════════════════════════════════════════════════════════════════
 * ④ PersonalizedDashboard——双副本（recharts 三图真链）
 * ════════════════════════════════════════════════════════════════════════ */
function dashboardSuite(label: string, Cmp: typeof DashRoot) {
  describe(`PersonalizedDashboard ${label}`, () => {
    const APP = { name: 'HomeDesign Pro', subcategory: 'Home & Interior', rating: '4.3' };

    it('全渲染：欢迎头+四指标卡+三 AI 洞察+优先动作三件+情绪图例+Market Status+周统计', () => {
      const onNavigate = vi.fn();
      render(<Cmp appData={APP} onNavigate={onNavigate} />);
      expect(screen.getByText('Welcome back! 👋')).toBeInTheDocument();
      expect(screen.getByText('HomeDesign Pro')).toBeInTheDocument();
      expect(screen.getByText('Market Position')).toBeInTheDocument();
      // #4：欢迎头+Market Status 双处
      expect(screen.getAllByText('#4')).toHaveLength(2);
      // 四指标（value+% 文本同 span 直挂→叶子 span includes 匹配计三）
      expect(screen.getByText('Monthly Downloads')).toBeInTheDocument();
      expect(screen.getByText('52.1K')).toBeInTheDocument();
      expect(screen.getByText('$14.8K')).toBeInTheDocument();
      expect(screen.getByText('App Store Rating')).toBeInTheDocument();
      expect(screen.getByText('4.3')).toBeInTheDocument();
      expect(screen.getByText('24.7K')).toBeInTheDocument();
      expect(
        screen.getAllByText((_, el) => el?.tagName === 'SPAN' && (el?.textContent?.includes('% vs last month') ?? false)),
      ).toHaveLength(4); // 三动态指标+Active Users 静态 +8.3% 第四枚
      // 三洞察（confidence + AI Generated 徽章）
      expect(screen.getByText('User Acquisition Trending Up')).toBeInTheDocument();
      expect(screen.getByText('Review Sentiment Declining')).toBeInTheDocument();
      expect(screen.getByText('Competitor Weakness Detected')).toBeInTheDocument();
      expect(screen.getAllByText('AI Generated').length).toBe(3);
      expect(screen.getAllByText(/Confidence: \d+%/).length).toBe(3);
      // 优先动作（slice(0,3)——第 4 件 low 被截断，死臂登记）
      expect(screen.getByText('ASO Optimization Opportunity')).toBeInTheDocument();
      expect(screen.getByText('Feature Gap Identified')).toBeInTheDocument();
      expect(screen.getByText('New Market Opportunity')).toBeInTheDocument();
      expect(screen.queryByText('Pricing Strategy Review')).not.toBeInTheDocument();
      expect(screen.getAllByText('high').length).toBeGreaterThan(0);
      expect(screen.getAllByText('medium').length).toBe(2);
      // 情绪图例三色
      expect(screen.getByText('Positive')).toBeInTheDocument();
      expect(screen.getByText('Neutral')).toBeInTheDocument();
      expect(screen.getByText('Negative')).toBeInTheDocument();
      expect(screen.getByText('68%')).toBeInTheDocument();
      // Market Status+周统计
      expect(screen.getByText('Category Rank')).toBeInTheDocument();
      expect(screen.getByText('8.3%')).toBeInTheDocument();
      expect(screen.getByText('New Downloads:')).toBeInTheDocument();
      expect(screen.getByText('12,340')).toBeInTheDocument();
      expect(screen.getByText('$3,450')).toBeInTheDocument();
      expect(screen.getByText('47')).toBeInTheDocument();
      expect(screen.getByText('4.2 ⭐')).toBeInTheDocument();
      // 图表容器（recharts 真链：三 ResponsiveContainer 挂载——stub RO 不触发
      // 回调故 svg surface 不出现，容器面即本组件 JSX 树执行证据）
      expect(document.querySelectorAll('.recharts-responsive-container').length).toBe(3);
    });

    it('周期四钮切换：1m/3m/6m/1y 点击激活态迁移（default variant 样式）', () => {
      const onNavigate = vi.fn();
      const { container } = render(<Cmp appData={APP} onNavigate={onNavigate} />);
      const periodBtn = (p: string) => screen.getByRole('button', { name: p });
      // 初始 6m 激活（bg-primary）
      expect(periodBtn('6m').className).toContain('bg-primary');
      expect(periodBtn('1m').className).not.toContain('bg-primary');
      fireEvent.click(periodBtn('1m'));
      expect(periodBtn('1m').className).toContain('bg-primary');
      expect(periodBtn('6m').className).not.toContain('bg-primary');
      fireEvent.click(periodBtn('1y'));
      expect(periodBtn('1y').className).toContain('bg-primary');
      fireEvent.click(periodBtn('3m'));
      expect(periodBtn('3m').className).toContain('bg-primary');
    });

    it('onNavigate 四臂全驱：View Full Analysis/动作卡/Analyze Reviews/Explore New Markets', () => {
      const onNavigate = vi.fn();
      render(<Cmp appData={APP} onNavigate={onNavigate} />);
      fireEvent.click(screen.getByText('View Full Analysis'));
      expect(onNavigate).toHaveBeenNthCalledWith(1, 'features', 'comparison');
      // 动作卡一（ASO high）→ aso/detail
      fireEvent.click(screen.getByText('ASO Optimization Opportunity'));
      expect(onNavigate).toHaveBeenNthCalledWith(2, 'aso', 'detail');
      fireEvent.click(screen.getByText('Analyze Reviews'));
      expect(onNavigate).toHaveBeenNthCalledWith(3, 'reviews', 'analysis');
      fireEvent.click(screen.getByText('Explore New Markets'));
      expect(onNavigate).toHaveBeenNthCalledWith(4, 'markets', 'detail');
      expect(onNavigate).toHaveBeenCalledTimes(4);
    });

    it('动作卡二（medium features/comparison）臂', () => {
      const onNavigate = vi.fn();
      render(<Cmp appData={APP} onNavigate={onNavigate} />);
      fireEvent.click(screen.getByText('Feature Gap Identified'));
      expect(onNavigate).toHaveBeenCalledWith('features', 'comparison');
    });
  });
}
dashboardSuite('根副本', DashRoot);
dashboardSuite('dup 副本', DashDup);

/* ════════════════════════════════════════════════════════════════════════
 * ⑤ WorkflowManager——双副本（三工作流+步进链+双守卫臂）
 * ════════════════════════════════════════════════════════════════════════ */
function workflowSuite(label: string, Cmp: typeof WfRoot) {
  describe(`WorkflowManager ${label}`, () => {
    const base = {
      workflowData: {},
      onStepChange: vi.fn(),
      onWorkflowComplete: vi.fn(),
      onWorkflowExit: vi.fn(),
    };
    const props = (over: Partial<Record<string, unknown>> = {}) => ({ ...base, ...over });

    it('守卫双臂：activeWorkflow null→不渲染；未知 id→不渲染', () => {
      const { container } = render(<Cmp {...(props({ activeWorkflow: null, currentStep: 0 }) as any)} />);
      expect(container.innerHTML).toBe('');
      const { container: c2 } = render(
        <Cmp {...(props({ activeWorkflow: 'nonexistent', currentStep: 0 }) as any)} />,
      );
      expect(c2.innerHTML).toBe('');
    });

    it('app-intelligence 步骤 0：标题/Step 1 of 11/9% Complete/11 行步清单/Previous 禁用/Zap 图标/Save Progress', () => {
      const p = props({ activeWorkflow: 'app-intelligence', currentStep: 0 });
      const { container } = render(<Cmp {...(p as any)} />);
      expect(screen.getByText('Complete App Intelligence')).toBeInTheDocument();
      expect(screen.getByText('Comprehensive analysis across all intelligence modules')).toBeInTheDocument();
      expect(screen.getByText('Step 1 of 11')).toBeInTheDocument();
      expect(screen.getByText('9% Complete')).toBeInTheDocument();
      expect(screen.getAllByText('Select App').length).toBe(3); // 步清单+进度头+Current Step 面板
      expect(screen.getByText('Workflow Progress')).toBeInTheDocument();
      expect(screen.getByText('Save Progress')).toBeInTheDocument();
      expect(screen.getByText('Exit Workflow')).toBeInTheDocument();
      // 11 步标题全渲染（当前步标题在步清单+Current Step 面板双处→≥1）
      [
        'Select App', 'Basic Overview', 'Creative Analysis', 'ASO Analysis', 'Paywall Study',
        'Feature Comparison', 'Market Opportunity', 'Review Intelligence', 'AI Summary',
        'Recommendations', 'Export Report',
      ].forEach((t) => expect(screen.getAllByText(t).length).toBeGreaterThanOrEqual(1));
      // Previous 禁用（isFirstStep 守卫）
      const prevBtn = screen.getByRole('button', { name: /Previous/ });
      expect(prevBtn).toBeDisabled();
      const nextBtn = screen.getByRole('button', { name: /Next/ });
      expect(nextBtn).not.toBeDisabled();
      expect(container.querySelector('.lucide-zap')).toBeTruthy();
    });

    it('step 点击臂：ASO Analysis 行点击→onStepChange(3, aso, detail)', () => {
      const onStepChange = vi.fn();
      render(<Cmp {...(props({ activeWorkflow: 'app-intelligence', currentStep: 0, onStepChange }) as any)} />);
      fireEvent.click(screen.getByText('ASO Analysis'));
      expect(onStepChange).toHaveBeenCalledWith(3, 'aso', 'detail');
    });

    it('Next 臂：步骤 0→onStepChange(1, explorer, detail)', () => {
      const onStepChange = vi.fn();
      render(<Cmp {...(props({ activeWorkflow: 'app-intelligence', currentStep: 0, onStepChange }) as any)} />);
      fireEvent.click(screen.getByRole('button', { name: /Next/ }));
      expect(onStepChange).toHaveBeenCalledWith(1, 'explorer', 'detail');
    });

    it('Previous 臂+完成步样式：步骤 2→Previous→onStepChange(1, explorer, detail)', () => {
      const onStepChange = vi.fn();
      render(<Cmp {...(props({ activeWorkflow: 'app-intelligence', currentStep: 2, onStepChange }) as any)} />);
      expect(screen.getByText('Step 3 of 11')).toBeInTheDocument();
      expect(screen.getByText('27% Complete')).toBeInTheDocument();
      const prevBtn = screen.getByRole('button', { name: /Previous/ });
      expect(prevBtn).not.toBeDisabled();
      fireEvent.click(prevBtn);
      expect(onStepChange).toHaveBeenCalledWith(1, 'explorer', 'detail');
    });

    it('末步 Complete 臂：步骤 10→100% Complete+Complete 钮→onWorkflowComplete', () => {
      const onWorkflowComplete = vi.fn();
      const data = { selectedApp: { name: 'MyApp', category: 'Home Design' } };
      render(
        <Cmp
          {...(props({ activeWorkflow: 'app-intelligence', currentStep: 10, onWorkflowComplete, workflowData: data }) as any)}
        />,
      );
      expect(screen.getByText('Step 11 of 11')).toBeInTheDocument();
      expect(screen.getByText('100% Complete')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /Complete/ }));
      expect(onWorkflowComplete).toHaveBeenCalledWith('app-intelligence', data);
    });

    it('market-entry：标题+TrendingUp 图标+11 步', () => {
      const { container } = render(<Cmp {...(props({ activeWorkflow: 'market-entry', currentStep: 0 }) as any)} />);
      expect(screen.getByText('Market Entry Strategy')).toBeInTheDocument();
      expect(screen.getByText('Step 1 of 11')).toBeInTheDocument();
      expect(screen.getAllByText('Select Region').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('Export Plan').length).toBeGreaterThanOrEqual(1);
      expect(container.querySelector('.lucide-trending-up')).toBeTruthy();
    });

    it('competitive-intelligence：9 步+末步 Complete→onWorkflowComplete', () => {
      const onWorkflowComplete = vi.fn();
      render(
        <Cmp
          {...(props({ activeWorkflow: 'competitive-intelligence', currentStep: 8, onWorkflowComplete }) as any)}
        />,
      );
      expect(screen.getByText('Competitive Intelligence')).toBeInTheDocument();
      expect(screen.getByText('Step 9 of 9')).toBeInTheDocument();
      expect(screen.getByText('100% Complete')).toBeInTheDocument();
      expect(screen.getAllByText('Strategic Recommendations').length).toBeGreaterThanOrEqual(1);
      fireEvent.click(screen.getByRole('button', { name: /Complete/ }));
      expect(onWorkflowComplete).toHaveBeenCalledWith('competitive-intelligence', {});
    });

    it('选中 app 上下文面板：selectedApp 注入→名称/类目渲染+Target 图标臂', () => {
      const data = { selectedApp: { name: 'ContextApp', category: 'Dating' } };
      const { container } = render(
        <Cmp {...(props({ activeWorkflow: 'competitive-intelligence', currentStep: 0, workflowData: data }) as any)} />,
      );
      expect(screen.getByText('Analysis Context')).toBeInTheDocument();
      expect(screen.getByText('ContextApp')).toBeInTheDocument();
      expect(screen.getByText('Dating')).toBeInTheDocument();
      expect(container.querySelector('.lucide-target')).toBeTruthy();
    });
  });
}
workflowSuite('根副本', WfRoot);
workflowSuite('dup 副本', WfDup);
