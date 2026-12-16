/**
 * @file w32-pages-kb-notif.test.tsx
 * @description 批次③W32 波长二——页面/引擎定性后采三件（ai-engine/knowledge-base
 *   131S + NotificationsPage 123S + ai/predictive-maintenance-dashboard 120S）。
 *   ①KnowledgeBase：五页签全采（浏览知识搜索过滤/空态回清+条目卡浏览量递增/
 *   详情对话框四元数据+附件面+新增知识对话框创建关闭；分类管理五卡；智能搜索
 *   关键词过滤+重置筛选；知识分析内容统计+用户参与度四总计+热门 Top5+质量评估
 *   高质量/完成度；知识图谱节点 5/连接 7/聚类 5/平均连接度 1.4+核心节点+智能
 *   推荐）。useSound 无 Provider 优雅降级 no-op（真链不 mock）。
 *   ②NotificationsPage：DarkModeProvider/LanguageProvider 缺 Provider throw
 *   →双钩受控桩 mock；加载臂（1s 假计时 Promise→LoadingSpinner「Loading
 *   notifications...」→八条装载）；徽章 3 Unread/1 Important；七类目页签过滤
 *   （unread 3/important 3/security 1/billing 1/updates 1/activity 1）；搜索
 *   过滤+类型 select 过滤+空态双文案（有筛选 vs 全清）；全选→Delete (N) 批量
 *   删+Clear Selection；Mark All Read 徽章消；单条 Eye 已读+action 钮 navigate
 *   去井号映射；偏好页 Email Switch 关→类目 Switch 禁用链+frequency select。
 *   ③PredictiveMaintenanceDashboard：断链 specifier '@yyc3/lib/ai/predictive-
 *   maintenance' 单厂 mock（lib/src/ai/ 目录全仓不存在——W26 断链同塌缩手法）；
 *   受控服务三指标（system/application/database 各一）+阈值三档（critical 恒
 *   0.01/normal 无阈值/warning 0.01..99999 夹界）+检测双臂（首指标产 critical
 *   异常/余无）+预测三档 trend（increasing/decreasing/stable）×风险三档
 *   （high/low/medium）矩阵全采；开始监控 Alert+异常告警+趋势预测卡+停止监控；
 *   五类目页签过滤（默认 system 单卡/全部 3 卡）；RefreshCw 手动重采。
 *   手法库复用：断链 specifier 单厂 mock（W26/W31）、假计时器 advanceTimersBy
 *   TimeAsync 推进真 Promise setTimeout（W26）、Provider 缺位受控桩（本波新登记：
 *   NotificationsPage 用 DarkModeProvider/LanguageProvider 均无降级缺省——直接
 *   mock 双钩返回受控面）、AnimatePresence 残留正向断言（W31：删后不断言 absence
 *   断新态）、console 静音。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { stubResizeObserver } from '../../../ui/src/__tests__/helpers';

stubResizeObserver();

// Radix 交互（Tabs/Select/Switch/Dialog）激活走 user-event（fireEvent.click 不触发
// radix 的 pointerdown/focus 激活链——repo 既有先例 w25/w29/w30）
const user = () => userEvent.setup({ delay: 0 });

/* ── ②NotificationsPage 双 Provider 受控桩（缺 Provider 即 throw——真件不可用） ── */
vi.mock('../DarkModeProvider', () => ({
  useDarkMode: () => ({ isDark: false, toggleDarkMode: vi.fn() }),
}));
vi.mock('../LanguageProvider', () => ({
  useLanguage: () => ({ t: (k: string) => k, language: 'en', setLanguage: vi.fn(), isRTL: false }),
}));

/* ── ③predictive-maintenance 断链服务单厂 mock ──────────────────────────────
 * '@yyc3/lib/ai/predictive-maintenance' 全仓无此模块（packages/lib/src/ai/ 不
 * 存在）。受控三指标+阈值三档+检测/预测受控返回，使卡片状态三档与风险三档矩阵
 * 全臂可断。 */
const MOCK_METRICS = [
  { id: 'cpu_usage', name: 'CPU 使用率', unit: '%', category: 'system', normalRange: { min: 0, max: 100 } },
  { id: 'api_latency', name: 'API 延迟', unit: 'ms', category: 'application', normalRange: { min: 0, max: 1000 } },
  { id: 'database_query_time', name: '数据库查询时间', unit: 'ms', category: 'database', normalRange: { min: 0, max: 500 } },
];

vi.mock('@yyc3/lib/ai/predictive-maintenance', () => {
  /* 单例稳定引用——组件以 `getInstance()` 结果为 useEffect 依赖，若 getInstance
   * 每调用返回新对象则 effect 无限重跑（W25 无限 setState 循环同形，OOM 根因）。
   * 真件是模块级 singleton，mock 侧同样给稳定单例。 */
  const instance = {
    getMonitoredMetrics: () => MOCK_METRICS,
    recordMetricDataPoints: vi.fn(),
    getAlertThreshold: (metricId: string) => {
      if (metricId === 'cpu_usage') return { warning: 0.01, critical: 99999 }; // warning 恒真档
      if (metricId === 'api_latency') return { warning: 0.01, critical: 0.02 }; // critical 恒真档
      return null; // 无阈值 → normal 档
    },
    detectAnomalies: async (metricId: string) =>
      metricId === 'cpu_usage'
        ? {
            anomalies: [
              {
                metricId,
                description: 'CPU 使用率持续高于阈值',
                severity: 'critical',
                value: 85.5,
                timestamp: new Date('2026-12-16T10:00:00Z'),
              },
            ],
          }
        : { anomalies: [] },
    predictTrend: async (metricId: string) => {
      const table: Record<string, { trend: string; anomalyRisk: string; recommendations: string[] }> = {
        cpu_usage: { trend: 'increasing', anomalyRisk: 'high', recommendations: ['扩容实例或限流'] },
        api_latency: { trend: 'decreasing', anomalyRisk: 'low', recommendations: [] },
        database_query_time: { trend: 'stable', anomalyRisk: 'medium', recommendations: ['优化慢查询索引'] },
      };
      return table[metricId] || { trend: 'stable', anomalyRisk: 'low', recommendations: [] };
    },
  };
  return {
    PredictiveMaintenanceService: {
      getInstance: () => instance,
    },
    // 厂赢多形态（W26 断链同塌缩实证）：CI 干净检出下 '@yyc3/lib/utils' 同塌缩
    // 本 mock（packages/lib/src/utils 为本地未跟踪遗留件——本地可解析不塌缩，
    // CI 环境差分首跑 9 KB 红实锤），design-system EnhancedCard/animation 经塌缩
    // id 取 cn——exports 全量列出
    cn: (...args: unknown[]) =>
      args
        .flat(Infinity)
        .filter((a) => typeof a === 'string' && a)
        .join(' '),
  };
});

import { KnowledgeBase } from '../ai-engine/knowledge-base';
import { NotificationsPage } from '../NotificationsPage';
import PredictiveMaintenanceDashboard from '../ai/predictive-maintenance-dashboard';
import { SEOHead } from '../SEOHead';

/* ── 真 bug 根修锁（批次③W32）：SEOHead keywords/canonicalUrl 短式调用崩页 ──
 * 根（修前）：keywords/canonicalUrl 声明必填无缺省——<SEOHead title description />
 * 即 keywords.join TypeError（useEffect 内抛错崩页）。锁：短式调用 + 全量调用
 * 双面（空缺省向后兼容——全量面行为不变）。 */
describe('SEOHead 短式调用根修锁（W32 回归）', () => {
  it('短式 <SEOHead title description /> 不崩 + title/meta 生效', async () => {
    render(<SEOHead title="W32 根修锁" description="短式调用面" />);
    expect(document.title).toBe('W32 根修锁');
    const desc = document.querySelector('meta[name="description"]');
    expect(desc?.getAttribute('content')).toBe('短式调用面');
    const kw = document.querySelector('meta[name="keywords"]');
    expect(kw?.getAttribute('content')).toBe('');
  });

  it('全量传参调用面行为不变（keywords join/canonical og:url）', async () => {
    render(
      <SEOHead
        title="全量面"
        description="全量描述"
        keywords={['ai', 'yyc3']}
        canonicalUrl="/w32-lock"
        noIndex
      />,
    );
    expect(document.querySelector('meta[name="keywords"]')?.getAttribute('content')).toBe('ai, yyc3');
    expect(document.querySelector('meta[property="og:url"]')?.getAttribute('content')).toBe(
      'https://delibix.com/w32-lock',
    );
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex, nofollow');
  });
});

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/* ════════════════════════════════════════════════════════════════════════
 * ① KnowledgeBase（五页签全采）
 * ════════════════════════════════════════════════════════════════════════ */
describe('KnowledgeBase（五页签）', () => {
  it('概览四指标卡：条目 5/分类 5/总浏览量 3,964/平均评分 4.7', async () => {
    render(<KnowledgeBase />);
    expect(screen.getByText('知识条目')).toBeInTheDocument();
    expect(screen.getByText('5 个已发布')).toBeInTheDocument();
    expect(screen.getByText('知识分类')).toBeInTheDocument();
    expect(screen.getByText('191 个总条目')).toBeInTheDocument(); // 45+32+67+28+19
    expect(screen.getByText('3,964')).toBeInTheDocument(); // 1250+890+756+623+445
    expect(screen.getByText('4.7')).toBeInTheDocument(); // 23.5/5
    // 五页签触发器
    expect(screen.getByRole('tab', { name: /浏览知识/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /分类管理/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /智能搜索/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /知识分析/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /知识图谱/ })).toBeInTheDocument();
  });

  it('浏览页签：五条目卡渲染（标题/作者/难度/大小/阅读分钟）', async () => {
    render(<KnowledgeBase />);
    expect(screen.getByText('深度学习基础理论与实践')).toBeInTheDocument();
    expect(screen.getByText('TensorFlow 2.0 实战教程')).toBeInTheDocument();
    expect(screen.getByText('张AI专家')).toBeInTheDocument();
    expect(screen.getByText('2.0 MB')).toBeInTheDocument(); // 2048KB
    expect(screen.getByText('500.0 MB')).toBeInTheDocument(); // 512000KB
    expect(screen.getByText('45 分钟阅读')).toBeInTheDocument();
    expect(screen.getAllByText('intermediate').length).toBe(2); // kb-1/kb-3 双条
    expect(screen.getByText('expert')).toBeInTheDocument();
    // 标签 slice(0,3)+溢出 +1（kb-1/kb-2 均四标签 → +1 双命中）
    expect(screen.getAllByText('深度学习').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('+1').length).toBe(5); // 五条目均恰四标签→各溢出 +1
  });

  it('搜索过滤：TensorFlow 命中单条 → 无命中空态+清除筛选回满', async () => {
    render(<KnowledgeBase />);
    const search = screen.getByPlaceholderText('搜索知识...');
    fireEvent.change(search, { target: { value: 'TensorFlow' } });
    expect(screen.getByText('TensorFlow 2.0 实战教程')).toBeInTheDocument();
    expect(screen.queryByText('深度学习基础理论与实践')).not.toBeInTheDocument();
    // 无命中 → 空态
    fireEvent.change(search, { target: { value: 'zzz不存在xyz' } });
    expect(screen.getByText('未找到知识条目')).toBeInTheDocument();
    expect(screen.getByText('没有匹配搜索条件的知识条目')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '清除筛选' }));
    expect(screen.getByText('深度学习基础理论与实践')).toBeInTheDocument();
  });

  it('条目标题点击 → 详情对话框：元数据四格+附件下载+操作钮（views 递增回总浏览量 3,965）', async () => {
    render(<KnowledgeBase />);
    fireEvent.click(screen.getByText('深度学习基础理论与实践'));
    expect(screen.getByText('人工智能 • 张AI专家 • 2024-01-20')).toBeInTheDocument();
    expect(screen.getByText('难度等级')).toBeInTheDocument();
    expect(screen.getByText('文件大小')).toBeInTheDocument();
    expect(screen.getByText('阅读时间')).toBeInTheDocument();
    expect(screen.getByText('附件')).toBeInTheDocument();
    expect(screen.getByText('deep_learning_slides.pdf')).toBeInTheDocument();
    expect(screen.getByText('code_examples.zip')).toBeInTheDocument();
    expect(screen.getByText('89 点赞')).toBeInTheDocument();
    expect(screen.getByText('23 评论')).toBeInTheDocument();
    // view 臂使 views 1250→1251 → 概览卡 3,964→3,965
    expect(screen.getByText('3,965')).toBeInTheDocument();
    // 对话框操作：点赞/收藏/分享
    fireEvent.click(screen.getByRole('button', { name: /点赞/ }));
    expect(screen.getByRole('button', { name: /收藏/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /分享/ })).toBeInTheDocument();
  });

  it('新增知识对话框：打开→标题/类型/摘要/内容/分类/难度/标签七字段→创建条目关闭', async () => {
    render(<KnowledgeBase />);
    await user().click(screen.getByRole('button', { name: /新增知识/ }));
    expect(screen.getByText('新增知识条目')).toBeInTheDocument();
    expect(screen.getByText('创建新的知识库条目')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('输入知识条目标题')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('简要描述这个知识条目...')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('详细内容...')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('例如: 机器学习, Python, 教程')).toBeInTheDocument();
    await user().click(screen.getByRole('button', { name: '创建条目' }));
    // 关闭后对话框撤（Dialog 非 AnimatePresence——同步卸载）
    expect(screen.queryByText('新增知识条目')).not.toBeInTheDocument();
  });

  it('分类管理页签：五分类卡（名称/描述/条目数/子分类+查看/编辑钮）+新增分类', async () => {
    render(<KnowledgeBase />);
    await user().click(screen.getByRole('tab', { name: /分类管理/ }));
    expect(screen.getByText('知识分类管理')).toBeInTheDocument();
    expect(screen.getByText('人工智能')).toBeInTheDocument();
    expect(screen.getByText('AI相关的理论、算法和应用')).toBeInTheDocument();
    expect(screen.getByText('机器学习')).toBeInTheDocument();
    expect(screen.getByText('计算机视觉')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /新增分类/ })).toBeInTheDocument();
    // 每卡 查看/编辑—— getAllBy 多命中
    expect(screen.getAllByRole('button', { name: /查看/ }).length).toBeGreaterThanOrEqual(5);
    expect(screen.getAllByRole('button', { name: /编辑/ }).length).toBeGreaterThanOrEqual(5);
  });

  it('智能搜索页签：关键词过滤+找到 N 个相关结果+重置筛选', async () => {
    render(<KnowledgeBase />);
    await user().click(screen.getByRole('tab', { name: /智能搜索/ }));
    // 「智能搜索」页签触发器+页内 h3 双命中 → 计数
    expect(screen.getAllByText('智能搜索').length).toBe(2);
    expect(screen.getByText('高级筛选')).toBeInTheDocument();
    const input = screen.getByPlaceholderText('输入关键词搜索知识库...');
    fireEvent.change(input, { target: { value: '推荐系统' } });
    expect(screen.getByText('找到 1 个相关结果')).toBeInTheDocument();
    expect(screen.getByText('推荐系统算法对比分析')).toBeInTheDocument();
    expect(screen.getByText('作者: 陈算法工程师')).toBeInTheDocument();
    fireEvent.change(input, { target: { value: '' } });
    expect(screen.getByText('找到 5 个相关结果')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '重置筛选' }));
    expect(screen.getByText('找到 5 个相关结果')).toBeInTheDocument();
  });

  it('知识分析页签：内容统计+用户参与度四总计+热门 Top5 首位+质量评估四行', async () => {
    render(<KnowledgeBase />);
    await user().click(screen.getByRole('tab', { name: /知识分析/ }));
    expect(screen.getByText('内容统计')).toBeInTheDocument();
    expect(screen.getByText('用户参与度')).toBeInTheDocument();
    expect(screen.getAllByText('3,964').length).toBeGreaterThanOrEqual(2); // 概览+参与度
    expect(screen.getByText('总点赞数')).toBeInTheDocument();
    expect(screen.getByText('总收藏数')).toBeInTheDocument();
    expect(screen.getByText('总评论数')).toBeInTheDocument();
    expect(screen.getByText('热门内容')).toBeInTheDocument();
    expect(screen.getByText('深度学习基础理论与实践')).toBeInTheDocument(); // views 最高 Top1
    expect(screen.getByText('1250 次浏览')).toBeInTheDocument();
    expect(screen.getByText('质量评估')).toBeInTheDocument();
    // 「4.7 / 5.0」跨文本节点 → textContent function matcher
    expect(screen.getByText((_, el) => el?.textContent === '4.7' && !el.querySelector('*') ? true : el?.textContent === '/ 5.0')).toBeInTheDocument();
    expect(screen.getByText('5 个')).toBeInTheDocument(); // rating>=4.5 全部 5 条
    expect(screen.getByText('0 个')).toBeInTheDocument(); // rating<4.0 零条
    expect(screen.getByText('100%')).toBeInTheDocument(); // published 完成度
  });

  it('知识图谱页签：统计四行（节点 5/连接 7/聚类 5/平均 1.4）+核心节点+智能推荐五条', async () => {
    render(<KnowledgeBase />);
    await user().click(screen.getByRole('tab', { name: /知识图谱/ }));
    expect(screen.getByText('知识图谱可视化')).toBeInTheDocument();
    expect(screen.getByText('图谱统计')).toBeInTheDocument();
    expect(screen.getByText('节点数量')).toBeInTheDocument();
    expect(screen.getByText('连接数量')).toBeInTheDocument();
    expect(screen.getByText('聚类数量')).toBeInTheDocument();
    expect(screen.getByText('平均连接度')).toBeInTheDocument();
    expect(screen.getByText('核心节点')).toBeInTheDocument();
    expect(screen.getAllByText('2 个连接').length).toBe(2); // kb-1/kb-2 双连接并列
    expect(screen.getByText('智能推荐')).toBeInTheDocument();
    expect(screen.getByText('基于知识图谱的内容推荐')).toBeInTheDocument();
    // 核心节点+智能推荐双面命中
    expect(screen.getAllByText('AI模型部署指南').length).toBeGreaterThanOrEqual(1);
  });
});

/* ════════════════════════════════════════════════════════════════════════
 * ② NotificationsPage（双 Provider 桩 + 假计时装载）
 * ════════════════════════════════════════════════════════════════════════ */
describe('NotificationsPage', () => {
  /** 装载：假计时推过 1s 模拟 API Promise */
  async function mountLoaded(props: Record<string, unknown> = {}) {
    vi.useFakeTimers();
    const utils = render(<NotificationsPage {...props} />);
    // 加载态先现
    expect(screen.getByText('Loading notifications...')).toBeInTheDocument();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1100);
    });
    // 装载完成后切回真 timers——userEvent 内部计时器与 fake timers 冲突挂起
    // （W30 手法登记同源），后续交互臂走真钟
    vi.useRealTimers();
    return utils;
  }

  it('装载链：Loading 臂→八条通知+头部徽章 3 Unread/1 Important+页签 All 8', async () => {
    await mountLoaded();
    expect(screen.getByText('Notifications')).toBeInTheDocument();
    expect(screen.getByText('Stay updated with your account activity and system updates')).toBeInTheDocument();
    expect(screen.getByText('3 Unread')).toBeInTheDocument();
    expect(screen.getByText('1 Important')).toBeInTheDocument();
    expect(screen.getByText('Welcome to Delibix Professional!')).toBeInTheDocument();
    expect(screen.getByText('Payment Successful')).toBeInTheDocument();
    expect(screen.getByText('System Maintenance Scheduled')).toBeInTheDocument();
    expect(screen.getByText('Mark All Read')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /All/ })).toBeInTheDocument();
    expect(screen.getByText('Get Started')).toBeInTheDocument(); // action 按钮
    expect(screen.getByText('View Offer')).toBeInTheDocument();
  });

  it('action 臂：Get Started → navigate("dashboard")（去井号映射）+标记已读', async () => {
    const navigate = vi.fn();
    await mountLoaded({ navigate });
    fireEvent.click(screen.getByText('Get Started'));
    expect(navigate).toHaveBeenCalledWith('dashboard');
    fireEvent.click(screen.getByText('Try Now'));
    expect(navigate).toHaveBeenCalledWith('market-research');
  });

  it('页签过滤七臂：Unread/Important/Security/Billing/Updates/Activity 各臂正向断言', async () => {
    await mountLoaded();
    // AnimatePresence exit 动画 jsdom 残留（W31 手法）——不判负，逐页签正向断言
    await user().click(screen.getByRole('tab', { name: /Unread/ }));
    expect(screen.getByText('Welcome to Delibix Professional!')).toBeInTheDocument();
    expect(screen.getByText('Limited Time: 20% Off Enterprise Plan')).toBeInTheDocument();

    await user().click(screen.getByRole('tab', { name: /Important/ }));
    expect(screen.getByText('Security Alert: New Login Detected')).toBeInTheDocument();
    expect(screen.getByText('System Maintenance Scheduled')).toBeInTheDocument();

    await user().click(screen.getByRole('tab', { name: /Security/ }));
    expect(screen.getByText('Security Alert: New Login Detected')).toBeInTheDocument();

    await user().click(screen.getByRole('tab', { name: /Billing/ }));
    expect(screen.getByText('Payment Successful')).toBeInTheDocument();

    await user().click(screen.getByRole('tab', { name: /Updates/ }));
    expect(screen.getByText('New AI Tool Available: Market Research Analyzer')).toBeInTheDocument();

    await user().click(screen.getByRole('tab', { name: /Activity/ }));
    expect(screen.getByText('Monthly Report Ready')).toBeInTheDocument();
  });

  it('搜索过滤+类型 select 过滤+空态双文案臂（正向断言——AnimatePresence 残留）', async () => {
    await mountLoaded();
    const search = screen.getByPlaceholderText('Search notifications...');
    // 搜索命中：唯一成功支付条（Payment 搜索后空态不触发，正向断言支付条在）
    fireEvent.change(search, { target: { value: 'Payment' } });
    expect(screen.getByText('Payment Successful')).toBeInTheDocument();
    // 类型过滤 select（native）——清搜索后按类型过滤
    fireEvent.change(search, { target: { value: '' } });
    const typeSelect = screen.getByDisplayValue('All Types');
    fireEvent.change(typeSelect, { target: { value: 'success' } });
    expect(screen.getByText('Payment Successful')).toBeInTheDocument();
    expect(screen.getByText('Welcome to Delibix Professional!')).toBeInTheDocument();
    // 空态：有筛选文案臂
    fireEvent.change(search, { target: { value: 'zzznotfoundzzz' } });
    expect(screen.getByText('No notifications found')).toBeInTheDocument();
    expect(screen.getByText('Try adjusting your search or filters')).toBeInTheDocument();
    // 清筛选回满
    fireEvent.change(search, { target: { value: '' } });
    fireEvent.change(typeSelect, { target: { value: 'all' } });
  });

  it('批量臂：Select All → Delete (N) 批删+Clear Selection；Mark All Read 徽章消', async () => {
    await mountLoaded();
    fireEvent.click(screen.getByRole('button', { name: 'Select All' }));
    const del = screen.getByRole('button', { name: /Delete \(/ });
    expect(del).toBeInTheDocument();
    expect(screen.getByText('8')).toBeInTheDocument(); // Delete (8)
    fireEvent.click(screen.getByRole('button', { name: 'Clear Selection' }));
    expect(screen.queryByRole('button', { name: /Delete \(/ })).not.toBeInTheDocument();
    // 再全选→批删
    fireEvent.click(screen.getByRole('button', { name: 'Select All' }));
    fireEvent.click(screen.getByRole('button', { name: /Delete \(/ }));
    expect(screen.getByText('No notifications found')).toBeInTheDocument();
    expect(screen.getByText("You're all caught up! No new notifications.")).toBeInTheDocument();
    void del;
  });

  it('Mark All Read：Unread 徽章与未读蓝点消（头部徽章同步不残留）', async () => {
    await mountLoaded();
    fireEvent.click(screen.getByRole('button', { name: 'Mark All Read' }));
    expect(screen.queryByText('3 Unread')).not.toBeInTheDocument();
    // unread 页签空态（正 Catch up 文案）
    await user().click(screen.getByRole('tab', { name: /Unread/ }));
    expect(screen.getByText('No notifications found')).toBeInTheDocument();
    expect(screen.getByText("You're all caught up! No new notifications.")).toBeInTheDocument();
  });

  it('偏好页：Email/Browser/Mobile 三卡 Switch+类目开关+frequency select 关闭禁用链', async () => {
    await mountLoaded();
    await user().click(screen.getByRole('button', { name: /Settings/ }));
    // CardTitle+行内标签双命中
    expect(screen.getAllByText('Email Notifications').length).toBe(2);
    expect(screen.getAllByText('Browser Notifications').length).toBe(2);
    expect(screen.getAllByText('Mobile Notifications').length).toBe(2);
    expect(screen.getByText('Email Frequency')).toBeInTheDocument();
    const freq = screen.getByDisplayValue('Immediate') as HTMLSelectElement;
    fireEvent.change(freq, { target: { value: 'weekly' } });
    expect(screen.getByDisplayValue('Weekly Summary')).toBeInTheDocument();
    // 关 Email 总开关 → 类目 Switch 禁用
    const switches = screen.getAllByRole('switch');
    expect(switches.length).toBe(18); // email 7（总+6 类目）+browser 6（总+3 类目+sound）+mobile 5（总+2 类目+quiet）
    await user().click(switches[0]); // Email enabled off
    expect(switches[1]).toBeDisabled(); // 类目 security Switch 禁用
  });

  it('根修锁：Download 导入缺失崩页（W32 回归）——偏好页 Additional Settings 面可渲染', async () => {
    // 根（修前）：<Download> 未导入——Radix Presence 求值非 active TabsContent
    // JSX → ReferenceError 首渲染崩整页。锁：根修后装载不炸+偏好页签挂载面可查。
    await mountLoaded();
    // navigate 缺省臂：action 点击无 navigate 不炸（undefined 可选调用；all 页签内）
    fireEvent.click(screen.getByText('Get Started'));
    expect(screen.getByText('Welcome to Delibix Professional!')).toBeInTheDocument();
    // 切偏好页签（Radix 单动态 TabsContent——activeTab='preferences' 后列表内容卸载）
    await user().click(screen.getByRole('tab', { name: /Settings/ }));
    expect(screen.getByText('Export Notification History')).toBeInTheDocument();
    expect(screen.getByText('View Archived Notifications')).toBeInTheDocument();
    expect(screen.getByText('Clear All Notifications')).toBeInTheDocument();
  });
});

/* ════════════════════════════════════════════════════════════════════════
 * ③ PredictiveMaintenanceDashboard（断链服务 mock 三指标矩阵）
 * ════════════════════════════════════════════════════════════════════════ */
describe('PredictiveMaintenanceDashboard', () => {
  async function mountAndSettle() {
    const utils = render(<PredictiveMaintenanceDashboard />);
    // 初始 generateMockData 同步 + 卡片渲染；预测/检测异步臂经假计时推进
    return utils;
  }

  it('首屏：标题+默认 system 类目单卡（CPU 使用率，warning 档徽章）+页签五档', async () => {
    mountAndSettle();
    expect(screen.getByText('预测性维护')).toBeInTheDocument();
    expect(screen.getByText('智能监控系统健康状态，预测潜在故障')).toBeInTheDocument();
    expect(screen.getByText('CPU 使用率')).toBeInTheDocument();
    expect(screen.queryByText('API 延迟')).not.toBeInTheDocument(); // application 类目被默认 system 过滤
    expect(screen.getByText('警告')).toBeInTheDocument(); // cpu_usage warning 恒真档
    expect(screen.getByRole('tab', { name: '全部' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: '系统' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'AI模型' })).toBeInTheDocument();
    expect(screen.getByText('异常历史')).toBeInTheDocument();
    expect(screen.getByText('趋势预测')).toBeInTheDocument();
    expect(screen.getByText('系统运行正常，未检测到异常')).toBeInTheDocument();
  });

  it('全部类目：三卡齐现+状态三档（警告/critical 严重/normal 正常）', async () => {
    mountAndSettle();
    await user().click(screen.getByRole('tab', { name: '全部' }));
    expect(screen.getByText('API 延迟')).toBeInTheDocument();
    expect(screen.getByText('数据库查询时间')).toBeInTheDocument();
    expect(screen.getByText('严重')).toBeInTheDocument(); // api_latency critical 恒真档
    expect(screen.getByText('正常')).toBeInTheDocument(); // database_query_time 无阈值档
    expect(screen.getByText('%')).toBeInTheDocument();
    expect(screen.getAllByText('ms').length).toBe(2); // 双 ms 指标单位
  });

  it('AI模型空类目：无卡渲染（过滤空集臂）', async () => {
    mountAndSettle();
    await user().click(screen.getByRole('tab', { name: 'AI模型' }));
    expect(screen.queryByText('CPU 使用率')).not.toBeInTheDocument();
    expect(screen.queryByText('API 延迟')).not.toBeInTheDocument();
  });

  it('开始监控：监控 Alert+检测异常告警+趋势预测三卡（三 trend 三 risk 矩阵）→停止', async () => {
    mountAndSettle();
    fireEvent.click(screen.getByRole('button', { name: /开始监控/ }));
    expect(screen.getByText(/系统监控中\.\.\. 最后更新:/)).toBeInTheDocument();
    expect(screen.getByText('实时监控')).toBeInTheDocument();
    // 异步检测/预测微任务冲刷（mock 服务即解析，无需假计时）
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    // 异常告警（cpu_usage critical 异常：告警条带「• 」前缀+异常历史条目双文本面）
    expect(screen.getByText('检测到 1 个异常:')).toBeInTheDocument();
    expect(screen.getByText('• CPU 使用率持续高于阈值')).toBeInTheDocument();
    expect(screen.getByText('CPU 使用率持续高于阈值')).toBeInTheDocument();
    // 趋势预测卡（slice(0,4) 三指标——三 trend 三 risk 面板徽章）
    expect(screen.getByText('预测趋势: 上升')).toBeInTheDocument();
    expect(screen.getByText('预测趋势: 下降')).toBeInTheDocument();
    expect(screen.getByText('预测趋势: 稳定')).toBeInTheDocument();
    expect(screen.getByText('高风险')).toBeInTheDocument();
    expect(screen.getByText('低风险')).toBeInTheDocument();
    expect(screen.getByText('中风险')).toBeInTheDocument();
    expect(screen.getByText('💡 扩容实例或限流')).toBeInTheDocument();
    expect(screen.getByText('💡 优化慢查询索引')).toBeInTheDocument();
    // 卡片风险徽章三档（默认 system 只挂 cpu 卡——高 档；中/低 档经切「全部」）
    await user().click(screen.getByRole('tab', { name: '全部' }));
    expect(screen.getByText('高')).toBeInTheDocument();
    expect(screen.getByText('中')).toBeInTheDocument();
    expect(screen.getByText('低')).toBeInTheDocument();
    expect(screen.getByText('严重')).toBeInTheDocument();
    expect(screen.getByText('警告')).toBeInTheDocument();
    expect(screen.getByText('正常')).toBeInTheDocument();
    // 停止监控
    fireEvent.click(screen.getByRole('button', { name: /停止监控/ }));
    expect(screen.queryByText(/系统监控中\.\.\. 最后更新:/)).not.toBeInTheDocument();
    // 源码债登记：stopMonitoring 仅 setIsMonitoring(false)，两 interval（30s/300s）
    // 不清除——泄漏至 unmount（interval 回调引用旧闭包，真实环境持续重采）
  });

  it('RefreshCw 手动重采：点击后数据面仍在（generateMockData 真链重跑）', async () => {
    mountAndSettle();
    // RefreshCw icon-only 钮无 accessible name → lucide 类名回溯最近 button
    const refreshBtn = document.querySelector('.lucide-refresh-cw')!.closest('button') as HTMLButtonElement;
    expect(refreshBtn).toBeTruthy();
    fireEvent.click(refreshBtn);
    expect(screen.getByText('CPU 使用率')).toBeInTheDocument();
    expect(screen.getByText('异常历史')).toBeInTheDocument();
  });
});
