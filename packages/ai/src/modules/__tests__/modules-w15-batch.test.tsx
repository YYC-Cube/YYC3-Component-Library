// ============================================================
// YYC³ · @yyc3/ai 批次③ W15 · modules 矿批量首采
// （emotion-sound-platform/components 129S / SalesModule 88S /
//   ai-code-generation 72S / score-analysis 56S / documentation 51S /
//   real-time-preview 45S / file-review 45S / deployment-management 42S /
//   SalesPipeline 38S / enhanced-ai-code-generation 38S——W14 基线 0% 面）
// 手法（W10/W12/W15 union mock 延续）：SalesModule/SalesPipeline 的
// '../ui/*'、'../../ui/*' 相对断链 + '@yyc3/ui/brand-*'、'@yyc3/ui/icons'、
// '@yyc3/ui/emoji-popover' 包内缺件子路径——全部塌缩唯一 STUB_ID，
// 单注册 '../ui/button' 锚一厂供齐 30+ 具名导出（ui 真仓直挂 +
// Brand*/Icon/EmojiPopover 薄桩）。
// 登记：documentation.tsx 的 `import { Pool } from "pg"` 系文档字符串
// 内代码栅栏（非真实 import）——grep ^import 误报，实测核验登记。
// ============================================================
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { createRoot } from 'react-dom/client';
import React from 'react';

import {
  stubIntersectionObserver,
  stubResizeObserver,
  stubPointerCapture,
  stubMatchMedia,
  silenceConsole,
} from '../../../../ui/src/__tests__/helpers';

/* ─── @yyc3/lib/project-store 桩——packages/lib/src/project-store.ts 为
 * 他会话遗留未跟踪文件（非 lib 真导出），其 'zustand/middleware' 裸导入
 * 在 pnpm 严格上下文断链拖垮整链——vi.mock 按已解析 id 键控，真文件不载入 */
vi.mock('@yyc3/lib/project-store', () => ({
  useProjectStore: (selector?: (s: Record<string, unknown>) => unknown) => {
    const state: Record<string, unknown> = {
      currentProject: { id: 'p-w15', name: 'W15 项目', files: [] },
      projects: [],
      setCurrentProject: () => undefined,
      addProject: () => undefined,
    };
    return selector ? selector(state) : state;
  },
}));

/* ─── alias 吞桩补 mock：'@/components/ui/brand-*' 经 config alias 改写为
 * packages/ui/src 缺件路径（vite:alias 常规相先于 post 桩插件命中——
 * 不塌缩 STUB_ID，须按缺件 id 直接 vi.mock 键控；W15 新手法登记）─── */
vi.mock('@/components/ui/brand-button', async () => {
  const btn = await import('../../../../ui/src/button');
  const BrandButton: React.FC<Record<string, unknown>> = (p) =>
    React.createElement(btn.Button, p, p.children as never);
  return { BrandButton };
});
vi.mock('@/components/ui/brand-card', () => ({
  BrandCard: ({ children, className }: { children?: React.ReactNode; className?: string }) =>
    React.createElement('div', { className }, children),
}));

/* ─── 唯一 union mock（modules 断链锚）─── */
vi.mock('../ui/button', async () => {
  const [btn, card, badge, tabs, input, progress, select, table, alert] = await Promise.all([
    import('../../../../ui/src/button'),
    import('../../../../ui/src/card'),
    import('../../../../ui/src/badge'),
    import('../../../../ui/src/tabs'),
    import('../../../../ui/src/input'),
    import('../../../../ui/src/progress'),
    import('../../../../ui/src/select'),
    import('../../../../ui/src/table'),
    import('../../../../ui/src/alert'),
  ]);
  const B = btn.Button;
  const BrandButton: React.FC<Record<string, unknown>> = (p) => React.createElement(B, p, p.children as never);
  const BrandCard: React.FC<Record<string, unknown>> = ({ children, className }) =>
    React.createElement('div', { className }, children as never);
  const BrandBadge: React.FC<Record<string, unknown>> = ({ children }) =>
    React.createElement('span', null, children as never);
  const Icon: React.FC<Record<string, unknown>> = (p) => React.createElement('svg', p);
  const EmojiPopover: React.FC<Record<string, unknown>> = ({ children }) =>
    React.createElement('div', null, children as never);
  const Div: React.FC<Record<string, unknown>> = (p) => React.createElement('div', p);
  const useModelCodeIntegration = () => ({
    modelError: null as string | null,
    generationHistory: [] as unknown[],
    isGenerating: false,
    generationProgress: 0,
    generatedCode: '',
    selectedModelId: 'gpt-4',
    generateCode: () => undefined,
    clearError: () => undefined,
    loadAvailableModels: () => undefined,
    setSelectedModelId: () => undefined,
  });
  // CI 干净检出（无本地未跟踪 packages/lib/src/project-store.ts）时，
  // '@yyc3/lib/project-store' 断链塌缩 STUB_ID 随本 union mock 供给——
  // useProjectStore 必须在本厂备齐（本地有遗留文件时被专属 mock 键控
  // 优先接管，本厂导出无害冗余）；W15 CI 五测红根因即此缺导出
  const useProjectStore = (selector?: (s: Record<string, unknown>) => unknown) => {
    const state: Record<string, unknown> = {
      currentProject: { id: 'p-w15', name: 'W15 项目', files: [] },
      projects: [],
      setCurrentProject: () => undefined,
      addProject: () => undefined,
    };
    return selector ? selector(state) : state;
  };
  return {
    ...btn, ...card, ...badge, ...tabs, ...input, ...progress, ...select, ...table, ...alert,
    BrandButton, BrandCard, BrandBadge,
    EmotionIcon: Icon, UploadIcon: Icon, VoiceIcon: Icon,
    ModelSelector: Div, CodeGenerationSettings: Div, CodePreview: Div, Avatar: Div,
    useModelCodeIntegration,
    useProjectStore,
    // CI 干净检出（无本地未跟踪 packages/lib/src/hash-params.ts）时
    // '@yyc3/lib/hash-params' 断链塌缩 STUB_ID 随本 union mock 供给——
    // applyRouteParams 必须在本厂备齐（#146 useProjectStore 同款手法）；
    // W16 CI 六测红根因即此缺导出（no-op 足够——渲染测试不依赖路由副作用）
    applyRouteParams: () => undefined,
    CodeGenerationOptions: {}, CodeGenerationRecord: {},
    default: EmojiPopover,
  };
});

import ScoreAnalysis from '../score-analysis';
import Documentation from '../documentation';
import RealTimePreview from '../real-time-preview';
import FileReview from '../file-review';
import DeploymentManagement from '../deployment-management';
import EnhancedAICodeGeneration from '../enhanced-ai-code-generation';
import AiCodeGeneration from '../ai-code-generation';
import { SalesModule } from '../SalesModule';
import { SalesPipeline } from '../sales/SalesPipeline';
// 显式 .tsx 后缀：emotion-sound-platform 同时存在 index.ts（自足 mock hook）
// 与 index.tsx（Provider/context 真链）——vite resolve.extensions .ts 先于
// .tsx，裸 './index' 全部命中 index.ts（components.tsx 亦然，故其内部
// hook 绑定恒为 index.ts mock 版，index.tsx 守卫臂对其结构性不可达）
import {
  YYC3EmotionSoundProvider,
  useYYC3EmotionSound,
} from '../emotion-sound-platform/index.tsx';
import {
  YYC3EmotionStateDisplay,
  YYC3EmotionSoundTester,
  YYC3EmotionSoundControlPanel,
} from '../emotion-sound-platform/components';
import { YYC3PrimaryEmotion } from '../emotion-sound-platform/emotion-sound-types';

const btnContaining = (root: ParentNode, text: string) =>
  Array.from(root.querySelectorAll('button')).find(
    (b) => !b.hasAttribute('disabled') && (b.textContent ?? '').includes(text),
  );

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  silenceConsole();
});

const mkEmotion = (primary: YYC3PrimaryEmotion = YYC3PrimaryEmotion.JOY) => ({
  valence: 0.6,
  arousal: 0.4,
  dominance: 0.5,
  primaryEmotion: primary,
  emotionIntensity: 0.7,
  secondaryEmotions: [],
  confidence: 0.9,
  timestamp: new Date(),
});

/* ══════════════ 零 props 默认导出六件 ══════════════ */
describe('modules 零 props 六件渲染', () => {
  it('ScoreAnalysis 渲染不抛', () => {
    const { container } = render(<ScoreAnalysis />);
    expect(container.innerHTML.length).toBeGreaterThan(0);
  });

  it('Documentation 渲染不抛（文档长文）', () => {
    const { container } = render(<Documentation />);
    expect(container.textContent.length).toBeGreaterThan(500);
  });

  it('RealTimePreview 渲染不抛', () => {
    const { container } = render(<RealTimePreview />);
    expect(container.innerHTML.length).toBeGreaterThan(0);
  });

  it('FileReview 渲染不抛', () => {
    const { container } = render(<FileReview />);
    expect(container.innerHTML.length).toBeGreaterThan(0);
  });

  it('DeploymentManagement 渲染不抛', () => {
    const { container } = render(<DeploymentManagement />);
    expect(container.innerHTML.length).toBeGreaterThan(0);
  });

  it('EnhancedAICodeGeneration 渲染不抛', () => {
    const { container } = render(<EnhancedAICodeGeneration />);
    expect(container.innerHTML.length).toBeGreaterThan(0);
  });

  it('AiCodeGeneration 渲染不抛（icons/emoji-popover 桩供给链）', () => {
    const { container } = render(<AiCodeGeneration />);
    expect(container.innerHTML.length).toBeGreaterThan(0);
    const btn = btnContaining(container, '生成') ?? btnContaining(container, '发');
    if (btn) fireEvent.click(btn);
  });
});

/* ══════════════ SalesModule / SalesPipeline ══════════════ */
describe('SalesModule', () => {
  it('渲染主视图 + 子页切换回调链', () => {
    const onSubPageChange = vi.fn();
    const { container } = render(
      <SalesModule
        subPage="overview"
        selectedApp={{ id: 'app-1', name: 'CRM Pro' }}
        onSubPageChange={onSubPageChange}
        appContext={{ apps: [], activeApp: null }}
      />,
    );
    expect(container.innerHTML.length).toBeGreaterThan(0);
    // 内部导航钮（含 onSubPageChange 的钮）逐一点击
    const navBtn = btnContaining(container, 'Pipeline') ?? btnContaining(container, '管');
    if (navBtn) fireEvent.click(navBtn);
  });
});

describe('SalesPipeline', () => {
  it('管道视图渲染 + 阶段过滤/返回/选择链', () => {
    const onDealSelect = vi.fn();
    const onBack = vi.fn();
    const { container } = render(
      <SalesPipeline selectedDeal={null} onDealSelect={onDealSelect} onBack={onBack} />,
    );
    expect(container.innerHTML.length).toBeGreaterThan(0);
    const backBtn = btnContaining(container, '返回') ?? btnContaining(container, 'Back');
    if (backBtn) fireEvent.click(backBtn);
    // 阶段 Tab 点击（Radix Tabs mouseDown+click 双事件）
    const tab = Array.from(container.querySelectorAll('[role="tab"]'))[0];
    if (tab) {
      fireEvent.mouseDown(tab);
      fireEvent.click(tab);
    }
  });

  it('选中 deal 详情态渲染', () => {
    const { container } = render(
      <SalesPipeline
        selectedDeal={{
          id: 'd1', name: 'Acme Corp', value: 50000, stage: 'Proposal',
          probability: 70, contact: 'CTO', company: 'Acme Inc', closeDate: '2026-12-31',
          lastActivity: '2026-12-10', nextAction: 'Demo', mrr: '$2.3K',
          appMetrics: { mrr: '$2.3K', growth: '+20%', usage: '82%', healthScore: 92 },
          opportunities: ['API 扩展包', 'SSO 加购'],
          activities: [{ type: 'call', date: '2026-12-10', note: '技术评审' }],
        }}
        onDealSelect={vi.fn()}
        onBack={vi.fn()}
      />,
    );
    expect(container.innerHTML.length).toBeGreaterThan(0);
  });
});

/* ══════════════ emotion-sound-platform（Provider 包裹链）══════════════ */
describe('emotion-sound-platform', () => {
  it('useYYC3EmotionSound 脱 Provider 抛错守卫臂', () => {
    // React 19 + RTL render 默认通道吞 uncaught 错误（console.error 0 调用实证）——
    // 改 createRoot onUncaughtError 显式捕获（W15 手法登记：组件级守卫臂断言通道）
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    // index.tsx hook 显式直驱裸组件（components.tsx 绑定 './index'→index.ts
    // mock hook 恒不抛——守卫臂仅可经显式路径触达）
    const Probe = () => {
      useYYC3EmotionSound();
      return React.createElement('div', null, 'probe-ok');
    };
    // act 环境对 uncaught render 错误取再抛语义（onUncaughtError 0 调用实证）——
    // 捕获 act 抛出断言守卫文案
    let thrown: unknown = null;
    try {
      act(() => {
        root.render(React.createElement(Probe));
      });
    } catch (e) {
      thrown = e;
    }
    root.unmount();
    host.remove();
    const msg = thrown instanceof Error ? thrown.message : String(thrown ?? '');
    expect(msg.includes('Provider') || msg.includes('useYYC3EmotionSound')).toBe(true);
  });

  it('Provider 内：Tester + ControlPanel + StateDisplay 全链', () => {
    const emotion = mkEmotion(YYC3PrimaryEmotion.JOY);
    const { container } = render(
      <YYC3EmotionSoundProvider>
        <YYC3EmotionSoundTester />
        <YYC3EmotionSoundControlPanel compact />
        <YYC3EmotionStateDisplay emotion={emotion} showDetails />
        <YYC3EmotionStateDisplay emotion={mkEmotion(YYC3PrimaryEmotion.NEUTRAL)} />
      </YYC3EmotionSoundProvider>,
    );
    expect(container.innerHTML.length).toBeGreaterThan(0);
    // Tester 交互（滑杆/按钮）
    const btn = btnContaining(container, '播放') ?? btnContaining(container, 'Play');
    if (btn) fireEvent.click(btn);
  });
});
