// ============================================================
// YYC³ · @yyc3/ai 批次③ W24 · route page.tsx 0% 面批量冒烟 A 组
// （admin 族 + dashboard/ai-ops 族 + analytics/diagnostics 35 件——W24 主矿
//   「app 根 112 件 0% route page」分片一/九：A 组 35 件薄包裹页单 fork
//   安全区；b..d2 八片各 ≤10 件重图页——页模块图 + jsdom 环境重立在单
//   fork 累计 ~4-6GB OOM SIGABRT 实证（112 件单片首轮即崩）；
//   九片共享同一 mock 布景）
// 手法（与 b..d2 片共享，头部一致）：
//  · 断链同塌缩锚厂供给（W22 裸断链形态页面级滚动，本波最大单厂）：
//    77 个缺件 `@/` specifier 经 vitest mock 归一后同塌缩至
//    yyc3AiUnresolvedStub 的 STUB_ID 单键——逐 id vi.mock 互相覆盖
//    （首轮实证：create-admin 最后注册吞掉全部缺件 mock）。九片以
//    '@/scripts/create-admin' 为锚键单厂供给全 union 面（组件包裹件族
//    50+ 具名导出 + ai-ops 引擎族数据形态 + manager 族 + default 混合件）
//  · default 混合件（本波新登记）：collapsed default 同时服务
//    create-admin（React 组件）与 audit_logs.mock.json（.map 数组）——
//    单 default 双形兼任：函数体 = children 透传组件，附加 .map 法
//    供审计日志表渲染
//  · next/navigation 四钩受控桩 + supabase server/browser 实存件
//    分注册（RSC admin 页 admin 链 / 表单页 signUp 链）
//  · async RSC 页臂：AsyncFunction 判别 → await 组件调用取 element
//    再 render（admin/ai-ops 族 10 件 RSC）
//  · 全局桩五件套：fetch（useEffect 拉取链）/ResizeObserver/canvas 2d/
//    matchMedia/scrollTo+scrollIntoView（W23 三件套扩容）
//  · 动态路由 params 双形：RSC 页吃对象 params prop；客户端页吃
//    useParams 桩
//  · web-speech-api 裸包未声明依赖（chat 页 import type）——编译期
//    擦除，无需桩（登记；运行时值导入会塌缩虚拟桩同 W23 qrcode 形态）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render } from '@testing-library/react';
import React from 'react';

/* ── next/navigation 受控桩（38 页消费）── */
const navPush = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: navPush,
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => '/w24-smoke',
  useSearchParams: () => new URLSearchParams({ q: 'w24', id: 'w24-id' }),
  useParams: () => ({ id: 'w24-id', executionId: 'w24-ex-9' }),
  redirect: vi.fn(),
  notFound: vi.fn(),
}));

/* ── supabase 服务端/浏览器客户端分注册（实存件受控）── */
vi.mock('@/lib/supabase/server-client', () => ({
  createClient: async () => ({
    auth: {
      admin: {
        listUsers: async () => ({
          data: {
            users: [
              {
                id: 'w24-user-1',
                email: 'w24@test.local',
                user_metadata: { name: 'W24 用户甲', role: 'admin' },
                banned: false,
                confirmed_at: '2026-12-01T08:00:00Z',
                last_sign_in_at: '2026-12-12T09:00:00Z',
                created_at: '2026-11-01T08:00:00Z',
              },
              {
                id: 'w24-user-2',
                email: 'w24b@test.local',
                user_metadata: { name: 'W24 用户乙', role: 'user' },
                banned: true,
                confirmed_at: null,
                last_sign_in_at: null,
                created_at: '2026-11-15T08:00:00Z',
              },
            ],
          },
          error: null,
        }),
        getUserById: async () => ({
          data: {
            user: {
              id: 'w24-user-1',
              email: 'w24@test.local',
              user_metadata: { name: 'W24 用户甲', role: 'admin' },
              banned: false,
              confirmed_at: '2026-12-01T08:00:00Z',
              last_sign_in_at: '2026-12-12T09:00:00Z',
              created_at: '2026-11-01T08:00:00Z',
            },
          },
          error: null,
        }),
      },
    },
    from: () => ({
      select: () => ({ order: async () => ({ data: [], error: null }) }),
    }),
  }),
}));
vi.mock('@/lib/supabase/browser-client', () => ({
  createClient: () => ({
    auth: {
      signUp: async () => ({ data: { user: { id: 'w24-user-1' } }, error: null }),
      signInWithPassword: async () => ({
        data: { user: { id: 'w24-user-1' }, session: { access_token: 'w24-token' } },
        error: null,
      }),
      getUser: async () => ({ data: { user: { id: 'w24-user-1' } }, error: null }),
    },
    from: () => ({
      select: () => ({
        eq: () => ({ single: async () => ({ data: null, error: null }) }),
      }),
      insert: () => async () => ({ data: null, error: null }),
    }),
  }),
}));

/* ── 断链同塌缩锚厂（STUB_ID 单键 union 供给）——四片同款布景 ── */
vi.mock('@/scripts/create-admin', () => {
  const passthrough = (props?: { children?: unknown }) => props?.children ?? null;
  const stub = () => null;
  // default 混合件：React 组件（create-admin 消费）+ .map（audit_logs.mock.json 消费）
  const hybridDefault = passthrough as unknown as Record<string, unknown>;
  hybridDefault.map = (cb: (x: unknown, i: number) => unknown) =>
    [
      { timestamp: '2026-12-01T10:00:00Z', user: 'w24-alice', action: 'login', ip: '10.0.0.2' },
      { timestamp: '2026-12-02T11:30:00Z', user: 'w24-bob', action: 'export-report', ip: '10.0.0.3' },
    ].map(cb);
  const conv = {
    id: 'w24-conv-1',
    title: 'W24 会话甲',
    tags: ['w24', 'smoke'],
    context: { domain: 'w24-domain' },
    metadata: { totalMessages: 3, isBookmarked: false },
    createdAt: 1700000000000,
    updatedAt: 1700000100000,
    messages: [],
  };
  const sharedContent = {
    id: 'w24-content-1',
    title: 'W24 共享内容',
    description: '冒烟共享件',
    author: 'w24-alice',
    type: 'article',
    tags: ['w24'],
    likes: 3,
    views: 12,
    createdAt: 1700000000000,
    comments: [],
  };
  return {
    default: hybridDefault,
    // 组件包裹件族
    Navbar: () => <nav data-testid="w24-stub-navbar" />,
    BrandLogo: () => <div data-testid="w24-stub-brand-logo" />,
    VoiceIcon: stub,
    UploadIcon: stub,
    EmotionIcon: stub,
    VoiceSvg: stub,
    UploadSvg: stub,
    EmotionSvg: stub,
    Card: passthrough,
    CardContent: passthrough,
    CardHeader: passthrough,
    CardTitle: passthrough,
    CardDescription: passthrough,
    Button: passthrough,
    Badge: passthrough,
    ResponsiveLayout: passthrough,
    TouchCard: passthrough,
    LearningPath: stub,
    LearningPathGenerator: stub,
    CourseRecommendations: stub,
    ComprehensiveExam: stub,
    ProfessionalExam: stub,
    AdvancedEmotionalSystem: stub,
    IntelligentReportGenerator: stub,
    KnowledgeGraphVisualizer: stub,
    MultimodalInteractionHub: stub,
    MultimodalReportGenerator: stub,
    TemplateExplorer: stub,
    AlertSystem: stub,
    SimplifiedEnvironmentDashboard: stub,
    ModelEngineDashboardPanel: stub,
    DeepStackCodeGenerator: stub,
    EnhancedModelDashboard: stub,
    PredictiveMaintenanceDashboard: stub,
    EnhancedCodeReviewPanel: stub,
    FrameworkAnalysisDashboard: stub,
    CodeSandboxExplorer: stub,
    AICodeGenerationWithPreview: stub,
    EnhancedAICodeGeneration: stub,
    CollaborativeEditor: stub,
    EnhancedCodeSandbox: stub,
    IntegratedCodeGenerator: stub,
    ProjectIntegrationPanel: stub,
    TemplateSystemIntegration: stub,
    MobileAICodeGenerator: stub,
    MobileBottomNavigation: stub,
    MobileCodeSandbox: stub,
    MobileCollaborativeEditor: stub,
    MobileProjectManager: stub,
    MobileStatusBar: stub,
    CustomerPromotionDashboard: stub,
    ExecutiveDashboard: stub,
    FeedbackDashboard: stub,
    HRTalentDashboard: stub,
    InternalCommDashboard: stub,
    OpsTrackerDashboard: stub,
    OutreachDashboard: stub,
    ProfitDashboard: stub,
    // ai-ops 引擎族（渲染期同步调用——裸桩必炸面）
    runAuditSimulation: async () => ({
      report: {
        summary: { totalOperations: 4, successfulOperations: 3, failedOperations: 1, violations: 1 },
      },
      security: {
        overall: 92,
        categories: { authentication: 90, authorization: 88, dataProtection: 95, networkSecurity: 93 },
        trend: 'improving',
      },
    }),
    forecastFinancials: () => ({
      projectedProfit: [120000, 135000, 150000],
      budgetSuggestion: ['维持现有预算', '扩大投入', '优化成本'],
      riskLevel: '低风险',
    }),
    analyzeGrowthPath: () => ({
      recommendedNextRole: '资深工程师',
      eligibleForPromotion: false,
      missingCriteria: ['跨团队协作经验', '技术分享 2 场'],
    }),
    simulateDecision: () => ({
      projectedOutcome: '预期收入 +8%',
      riskAssessment: '中等风险',
      recommendation: '分阶段扩投',
    }),
    generateESGReport: () => ({
      averageCarbon: 12.34,
      averageSatisfaction: 4.21,
      averageGovernance: 88.5,
      complianceStatus: '✅ 合规',
      recommendations: ['减少差旅出行', '优化机房能耗'],
    }),
    TaskSensor: class {
      analyze() {
        return [{ title: '清理僵尸实例', priority: 'high', recommendedAction: '2 小时内处理' }];
      }
    },
    StrategyEngine: class {
      generatePlan() {
        return {
          summary: '本周聚焦交付稳定性',
          urgentTasks: ['修复登录超时'],
          coordinationNeeded: ['跨队数据迁移'],
          executionSequence: ['P0 修复', 'P1 扩容'],
        };
      }
    },
    CollaborationSpace: class {
      constructor(_module?: string) {}
      getSpaceSnapshot() {
        return {
          module: 'M8.0 财务预测模块',
          members: [{ id: 'w24-m1', name: 'W24 成员甲', role: '分析师' }],
          tasks: [
            { id: 'w24-t1', title: '对齐指标口径', assignedTo: 'W24 成员甲', status: '进行中', dueDate: '2026-12-20' },
          ],
        };
      }
    },
    pluginRegistry: {
      modules: [
        {
          id: 'w24-plugin-1',
          name: '财务预测模块',
          entryPath: 'ai-ops-expansion/financial-forecast-engine',
          compatibleVersion: '>=1.0.0',
          enabled: true,
        },
      ],
    },
    // manager 族 / store 族 / data 族
    ConversationManager: {
      getConversations: () => [conv],
      getConversation: () => conv,
      getRelatedConversations: () => [conv],
      searchConversations: () => [conv],
      deleteConversation: () => {},
      addMessage: () => {},
    },
    CollaborationManager: {
      getSharedContent: () => [sharedContent],
      getTrendingContent: () => [sharedContent],
      searchSharedContent: () => [sharedContent],
      likeContent: () => {},
      viewContent: () => {},
      shareContent: async () => sharedContent,
      addComment: () => {},
    },
    FavoritesManager: {
      getFavorites: () => [
        {
          id: 'w24-fav-1',
          title: 'W24 收藏件',
          content: '冒烟收藏内容',
          type: 'article',
          category: 'w24-cat',
          tags: ['w24'],
          rating: 5,
          createdAt: 1700000000000,
        },
      ],
      deleteFavorite: () => {},
      updateNote: () => {},
      toggleFavorite: () => {},
    },
    knowledgeGraphManager: {
      getAllGraphs: () => [],
      getGraph: () => null,
      createGraph: () => null,
      addNode: () => null,
      suggestConnections: () => [],
      createConnection: () => null,
      deleteGraph: () => {},
    },
    LearningPathManager: {
      getLearningPaths: () => [],
      updateStepProgress: () => {},
      getRecommendedNextSteps: () => [],
      getPathStatistics: () => ({ totalSteps: 0, completedSteps: 0, progress: 0 }),
    },
    MindMapManager: { getMindMapById: () => null, exportMindMap: () => ({ nodes: [], edges: [] }) },
    PPTGenerator: {
      getPPTs: () => [],
      generateAISlides: async () => [],
      createPPT: async () => ({}),
      downloadPPT: async () => {},
      analyzePPT: async () => ({}),
    },
    PosterGenerator: {
      generateFromQuery: () => ({ id: 'w24-poster', svgContent: '<svg></svg>', title: 'W24 海报' }),
      downloadPoster: () => {},
      convertToImage: async () => 'data:image/png;base64,w24',
    },
    WebpageGenerator: {
      getWebpages: () => [],
      generateAIContent: async () => ({}),
      generateWebpage: async () => ({}),
      saveWebpage: () => {},
    },
    useProjectStore: () => ({
      currentProject: { id: 'w24-proj', name: 'W24 项目', path: '/w24/proj' },
    }),
    applyRouteParams: () => undefined,
    AnalyticsDashboard: {
      getInstance: () => ({
        getAnalyticsData: async () => [
          { totalQueries: 1280, successRate: 96.5, averageResponseTime: 320, activeUsers: 42 },
        ],
        getRealTimeData: async () => ({ responseTime: 120, activeUsers: 8 }),
        exportData: async () => new Blob(['w24-export']),
      }),
    },
    DataVisualization: {
      formatDuration: (v: unknown) => `${String(v)}ms`,
      formatNumber: (v: unknown) => String(v),
      formatPercentage: (v: unknown) => `${String(v)}%`,
    },
    useModelManagement: () => ({
      models: [],
      refreshModels: () => {},
      downloadModel: () => {},
      deleteModel: () => {},
    }),
    AuthManager: {
      login: async () => ({
        success: true,
        user: { id: 'w24-u1', name: 'W24 用户甲', role: 'admin' },
        accessToken: 'w24-token',
        refreshToken: 'w24-refresh',
      }),
      loginWithWechat: async () => ({
        success: true,
        user: { id: 'w24-u2', name: 'W24 微信用户', role: 'user' },
        accessToken: 'w24-wx-token',
      }),
    },
    courseModules: [],
    getLearningPath: () => [{ title: 'W24 课程甲', category: 'llm', duration: '4 周', level: '初级' }],
    getCourseRecommendations: () => [
      { id: 'w24-course-1', title: 'W24 课程乙', category: 'rag', duration: '4 小时' },
    ],
    generateClassificationExam: () => [
      { question: 'W24 冒烟题干', type: 'single', options: ['甲', '乙'], answer: '甲' },
    ],
    useToast: () => ({ toast: () => {}, toasts: [] }),
  };
});

beforeEach(() => {
  navPush.mockClear();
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
  HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue({
    fillRect: vi.fn(),
    clearRect: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    closePath: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
    createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
    set fillStyle(_v: unknown) {},
    set strokeStyle(_v: unknown) {},
    set lineWidth(_v: unknown) {},
    set globalAlpha(_v: unknown) {},
  }) as unknown as CanvasRenderingContext2D;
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
  if (!('createObjectURL' in URL)) {
    (URL as unknown as Record<string, unknown>).createObjectURL = () => 'blob:w24';
  }
  window.console.error = vi.fn();
  window.console.warn = vi.fn();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

type Entry = {
  id: string;
  load: () => Promise<unknown>;
  props?: Record<string, unknown>;
};

/* ── A 组条目表：admin 族 + dashboard/ai-ops 族（35 件）── */
const ENTRIES: Entry[] = [
  { id: 'admin/content/page', load: () => import('../admin/content/page') },
  { id: 'admin/environment-config/page', load: () => import('../admin/environment-config/page') },
  { id: 'admin/framework-analysis/page', load: () => import('../admin/framework-analysis/page') },
  { id: 'admin/model-management/page', load: () => import('../admin/model-management/page') },
  { id: 'admin/page', load: () => import('../admin/page') },
  { id: 'admin/predictive-maintenance/page', load: () => import('../admin/predictive-maintenance/page') },
  { id: 'admin/settings/page', load: () => import('../admin/settings/page') },
  { id: 'admin/setup-api/page', load: () => import('../admin/setup-api/page') },
  { id: 'admin/setup/page', load: () => import('../admin/setup/page') },
  { id: 'admin/users/[id]/edit/page', load: () => import('../admin/users/[id]/edit/page'), props: { params: { id: 'w24-user-1' } } },
  { id: 'admin/users/[id]/page', load: () => import('../admin/users/[id]/page'), props: { params: { id: 'w24-user-1' } } },
  { id: 'admin/users/create/page', load: () => import('../admin/users/create/page') },
  { id: 'admin/users/page', load: () => import('../admin/users/page') },
  { id: 'analysis/code-review/page', load: () => import('../analysis/code-review/page') },
  { id: 'analytics-dashboard/page', load: () => import('../analytics-dashboard/page') },
  { id: 'analytics/page', load: () => import('../analytics/page') },
  { id: 'dashboard/ai-ops/agent/page', load: () => import('../dashboard/ai-ops/agent/page') },
  { id: 'dashboard/ai-ops/collab/page', load: () => import('../dashboard/ai-ops/collab/page') },
  { id: 'dashboard/ai-ops/comm/page', load: () => import('../dashboard/ai-ops/comm/page') },
  { id: 'dashboard/ai-ops/compliance/page', load: () => import('../dashboard/ai-ops/compliance/page') },
  { id: 'dashboard/ai-ops/customer/page', load: () => import('../dashboard/ai-ops/customer/page') },
  { id: 'dashboard/ai-ops/decision/page', load: () => import('../dashboard/ai-ops/decision/page') },
  { id: 'dashboard/ai-ops/esg/page', load: () => import('../dashboard/ai-ops/esg/page') },
  { id: 'dashboard/ai-ops/executive/page', load: () => import('../dashboard/ai-ops/executive/page') },
  { id: 'dashboard/ai-ops/feedback/page', load: () => import('../dashboard/ai-ops/feedback/page') },
  { id: 'dashboard/ai-ops/forecast/page', load: () => import('../dashboard/ai-ops/forecast/page') },
  { id: 'dashboard/ai-ops/growth/page', load: () => import('../dashboard/ai-ops/growth/page') },
  { id: 'dashboard/ai-ops/hr/page', load: () => import('../dashboard/ai-ops/hr/page') },
  { id: 'dashboard/ai-ops/ops/page', load: () => import('../dashboard/ai-ops/ops/page') },
  { id: 'dashboard/ai-ops/outreach/page', load: () => import('../dashboard/ai-ops/outreach/page') },
  { id: 'dashboard/ai-ops/plugins/page', load: () => import('../dashboard/ai-ops/plugins/page') },
  { id: 'dashboard/ai-ops/plugins/rating/page', load: () => import('../dashboard/ai-ops/plugins/rating/page') },
  { id: 'dashboard/ai-ops/profit/page', load: () => import('../dashboard/ai-ops/profit/page') },
  { id: 'dashboard/page', load: () => import('../dashboard/page') },
  { id: 'diagnostics/page', load: () => import('../diagnostics/page') },
];

describe('route page.tsx 0% 面冒烟 A 组·admin+dashboard（W24）', () => {
  it('条目表完整性守卫（112 件全量不变式）', () => {
    expect(ENTRIES).toHaveLength(35);
  });

  it.each(ENTRIES)('$id 渲染冒烟', async (e: Entry) => {
    const mod = (await e.load()) as Record<string, unknown>;
    const Comp = mod.default;
    expect(Comp, `${e.id} 缺 default 导出`).toBeTruthy();

    // async RSC 页臂：await 组件调用取 element
    const isAsync =
      typeof Comp === 'function' &&
      (Comp as unknown as { constructor: { name: string } }).constructor.name === 'AsyncFunction';
    const element = isAsync
      ? await (Comp as (p?: Record<string, unknown>) => Promise<React.ReactElement>)(e.props)
      : React.createElement(Comp as React.ComponentType<Record<string, unknown>>, e.props);

    const { container } = render(element);
    expect(container).toBeTruthy();
  });
});
