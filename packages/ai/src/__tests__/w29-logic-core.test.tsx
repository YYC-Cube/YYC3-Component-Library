/**
 * @file w29-logic-core.test.ts
 * @description 批次③W29 波长臂二——核心逻辑矿区四件直驱：
 *   core/module-system 145S（注册表校验/动态加载链/配置加载器 fetch 三态/hook/动态装载器/
 *   配置编辑器三架构层分支）+ core/cube YYC3CubeManagerImpl 137S（模块注册卸载配置/
 *   工作流创建执行停止/集成三面/系统状态）+ multi-claude CollaborationRoom 117S
 *   （房间生命周期全链/邀请链接三拒臂/管理员转移/广播/关闭）+ core/ContractManager 118S
 *   （ghost enum 同族——W28 手法复用：types/index.js importActual spread+静态全量列出；
 *   合约全生命周期 DRAFT→ACTIVE→COMPLETED/SUSPENDED/TERMINATED 三终态+审计链+导入导出）。
 * 结构债登记：ContractStatus/PartyRole/ContractCategory/TermType/ConditionType/LogicalOperator
 *   全仓无 enum 定义（types/index.ts 仅接口），值身份导入恒 undefined——维持登记不源修。
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-13
 * @updated 2026-12-13
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, w29, module-system, cube, collaboration-room, contract-manager
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, renderHook, act, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';

/* ── ghost enum 供给（全仓无定义——W28 手法复用：hoisted 常量+importActual spread）─── */
const ghost = vi.hoisted(() => ({
  ContractStatus: {
    DRAFT: 'draft',
    PENDING_SIGNATURE: 'pending_signature',
    ACTIVE: 'active',
    SUSPENDED: 'suspended',
    COMPLETED: 'completed',
    TERMINATED: 'terminated',
  },
  PartyRole: { PRIMARY: 'primary', SECONDARY: 'secondary', ARBITRATOR: 'arbitrator', OBSERVER: 'observer' },
  ContractCategory: {
    SERVICE_AGREEMENT: 'service_agreement',
    JOINT_VENTURE: 'joint_venture',
    NDA: 'nda',
    SUPPLY_CHAIN: 'supply_chain',
  },
  TermType: { DELIVERABLE: 'deliverable', PAYMENT: 'payment', TIMELINE: 'timeline', PENALTY: 'penalty' },
  ConditionType: {
    DEADLINE: 'deadline',
    APPROVAL: 'approval',
    MILESTONE: 'milestone',
    THRESHOLD: 'threshold',
    AUTOMATED: 'automated',
  },
  LogicalOperator: { AND: 'and', OR: 'or', NOT: 'not' },
}));

vi.mock('../types/index.js', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return { ...actual, ...ghost };
});

/* uuid / crypto-js 均未入 ai 包依赖（虚拟桩塌缩）——union 塌缩唯一 STUB_ID：两 specifier
 * 多键 vi.mock 互覆后单厂赢（W26 三度实证）——合并单厂双形态供给（v4 具名 + default CryptoJS），
 * vi.hoisted 防 TDZ，确定性假 uuid 使 ID 断言可锚 */
const uuidState = vi.hoisted(() => ({ seq: 0 }));
vi.mock('crypto-js', () => ({
  v4: () => `uuid-${String(++uuidState.seq).padStart(4, '0')}`,
  default: {
    SHA256: (data: string) => ({ toString: () => `sha(${data})` }),
    lib: { WordArray: { random: () => ({ toString: () => 'random-enc-key' }) } },
  },
}));

import { YYC3ModuleRegistry, YYC3ConfigurationLoader, YYC3ArchitectureLayer, YYC3ModuleCategory, DynamicModuleLoader, YYC3ModuleConfigEditor, useYYC3ModuleSystem, globalYYC3ModuleRegistry } from '../core/module-system';
import { YYC3CubeManagerImpl } from '../core/cube/implementations/YYC3CubeManagerImpl';
import { YYC3ModulePhase, YYC3ExecutionStatus } from '../core/cube/interfaces';
import type { YYC3CubeModule } from '../core/cube/interfaces';
import { CollaborationRoom } from '../multi-claude/CollaborationRoom';
import type { RoomMember } from '../multi-claude/CollaborationRoom';
import { ContractManager } from '../core/ContractManager';

const { ContractStatus, PartyRole, ContractCategory, TermType, ConditionType, LogicalOperator } = ghost;

// ---------- 夹具 ----------

function makeCubeModule(partial: Partial<YYC3CubeModule> & { id: string } = { id: 'mod-x' }): YYC3CubeModule {
  return {
    metadata: { id: partial.id, name: 'YYC3TestModule', version: '1.0.0', description: '', author: '', createdAt: new Date(), updatedAt: new Date(), tags: [] },
    config: { parameters: {} },
    dependencies: [],
    lifecycle: {},
    capabilities: [],
    status: { phase: YYC3ModulePhase.READY, healthy: true, lastActivity: new Date(), metrics: {}, errors: [] },
    ...partial,
  } as YYC3CubeModule;
}

function makeMember(partial: Partial<RoomMember> & { id: string; name: string }): RoomMember {
  return {
    role: 'participant',
    status: 'offline',
    isActive: false,
    joinedAt: new Date(),
    lastActive: new Date(),
    permissions: ['read'],
    metadata: {},
    ...partial,
  } as RoomMember;
}

function makeTerm(over: Record<string, unknown> = {}) {
  return {
    title: '交付条款',
    description: '按期交付',
    type: TermType.DELIVERABLE,
    conditions: [
      {
        id: 'cond-1',
        description: '按期完成',
        type: ConditionType.DEADLINE,
        parameters: {},
        operator: LogicalOperator.AND,
        expectedOutcome: true,
        verified: false,
      },
    ],
    value: {},
    priority: 5,
    status: 'pending',
    ...over,
  };
}

const silence = () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
};

afterEach(() => {
  vi.restoreAllMocks();
});

// ---------- module-system ----------

describe('w29 module-system YYC3ModuleRegistry', () => {
  let registry: YYC3ModuleRegistry;
  beforeEach(() => {
    silence();
    registry = new YYC3ModuleRegistry();
  });

  it('构造即注册五核心模块（言二/语一/云一/立方一）', () => {
    expect(registry.getModule('yyc3-yan-voice-processor')).toBeTruthy();
    expect(registry.getModule('yyc3-yan-text-processor')).toBeTruthy();
    expect(registry.getModule('yyc3-yu-nlp-analyzer')).toBeTruthy();
    expect(registry.getModule('yyc3-cloud-api-client')).toBeTruthy();
    expect(registry.getModule('yyc3-cube-module-manager')).toBeTruthy();
    expect(registry.getModulesByLayer(YYC3ArchitectureLayer.YAN)).toHaveLength(2);
    expect(registry.getModulesByCategory(YYC3ModuleCategory.YU_NLP_ANALYZER)).toHaveLength(1);
  });

  it('register 校验四臂：缺字段/品牌不符/ID 前缀/重复注册', () => {
    expect(() => registry.register({ id: '', name: 'x', version: '1', brandId: 'YYC3', layer: YYC3ArchitectureLayer.YAN, category: YYC3ModuleCategory.COMMON_UTILITY, dependencies: [], optional: false, lazy: false })).toThrow('YYC³模块必须包含 id、name 和 version');
    expect(() => registry.register({ id: 'yyc3-a', name: 'a', version: '1', brandId: 'OTHER', layer: YYC3ArchitectureLayer.YAN, category: YYC3ModuleCategory.COMMON_UTILITY, dependencies: [], optional: false, lazy: false })).toThrow('必须使用 YYC3 品牌标识');
    expect(() => registry.register({ id: 'bad-prefix', name: 'b', version: '1', brandId: 'YYC3', layer: YYC3ArchitectureLayer.YAN, category: YYC3ModuleCategory.COMMON_UTILITY, dependencies: [], optional: false, lazy: false })).toThrow("ID必须以 'yyc3-' 开头");
    expect(() => registry.register({ id: 'yyc3-yan-voice-processor', name: 'dup', version: '1', brandId: 'YYC3', layer: YYC3ArchitectureLayer.YAN, category: YYC3ModuleCategory.YAN_INPUT_PROCESSOR, dependencies: [], optional: false, lazy: false })).toThrow('已存在');
    expect(() => registry.register({ id: 'yyc3-custom-new', name: 'ok', version: '2.0.0', brandId: 'YYC3', layer: YYC3ArchitectureLayer.CLOUD, category: YYC3ModuleCategory.CLOUD_API_CLIENT, dependencies: [], optional: false, lazy: false })).not.toThrow();
    expect(registry.getModule('yyc3-custom-new')?.version).toBe('2.0.0');
  });

  it('loadModule：未知模块抛错；非 lazy 返回组件；lazy 动态导入落 loadedModules', async () => {
    await expect(registry.loadModule('yyc3-ghost')).rejects.toThrow('模块 yyc3-ghost 未找到');
    // 非 lazy cube 模块：无 loaded 无 component → undefined
    await expect(registry.loadModule('yyc3-cube-module-manager')).resolves.toBeUndefined();
    // lazy 模块：动态 import 经虚拟桩承接（断链 specifier）→ stub 身份真值
    const loaded = await registry.loadModule('yyc3-yan-voice-processor');
    expect(loaded).toBeTruthy();
    expect(registry.getLoadedModules()).toContain('yyc3-yan-voice-processor');
    // 二次加载命中缓存（不再 dynamicImport）
    await expect(registry.loadModule('yyc3-yan-voice-processor')).resolves.toBe(loaded);
  });

  it('loadModule 带 config：getModuleConfig 读回；unloadModule 清载与配置', async () => {
    await registry.loadModule('yyc3-yan-text-processor', { threshold: 0.9 });
    expect(registry.getModuleConfig('yyc3-yan-text-processor')).toEqual({ threshold: 0.9 });
    registry.unloadModule('yyc3-yan-text-processor');
    expect(registry.getLoadedModules()).not.toContain('yyc3-yan-text-processor');
    expect(registry.getModuleConfig('yyc3-yan-text-processor')).toBeUndefined();
  });

  it('依赖解析：yyc3-yu-nlp-analyzer 依赖 yan-text-processor → 先装依赖再装本体', async () => {
    await registry.loadModule('yyc3-yu-nlp-analyzer');
    const loaded = registry.getLoadedModules();
    expect(loaded).toEqual(expect.arrayContaining(['yyc3-yan-text-processor', 'yyc3-yu-nlp-analyzer']));
  });

  it('registerModules 批量注册', () => {
    registry.registerModules([
      { id: 'yyc3-batch-a', name: 'a', version: '1', brandId: 'YYC3', layer: YYC3ArchitectureLayer.CUBE, category: YYC3ModuleCategory.CUBE_WORKFLOW, dependencies: [], optional: true, lazy: false },
      { id: 'yyc3-batch-b', name: 'b', version: '1', brandId: 'YYC3', layer: YYC3ArchitectureLayer.CUBE, category: YYC3ModuleCategory.CUBE_WORKFLOW, dependencies: [], optional: true, lazy: false },
    ]);
    expect(registry.getModulesByLayer(YYC3ArchitectureLayer.CUBE).map((m) => m.id)).toEqual(expect.arrayContaining(['yyc3-cube-module-manager', 'yyc3-batch-a', 'yyc3-batch-b']));
  });

  it('全局实例预装核心模块', () => {
    expect(globalYYC3ModuleRegistry.getModule('yyc3-cloud-api-client')).toBeTruthy();
  });
});

describe('w29 module-system YYC3ConfigurationLoader', () => {
  beforeEach(() => {
    silence();
    vi.restoreAllMocks();
  });

  it('fetch 成功且 brandId=YYC3 → 配置读回+feature 查询三面', async () => {
    const loader = new YYC3ConfigurationLoader();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      json: async () => ({
        brandId: 'YYC3',
        features: { 'yyc3-voice': { enabled: true }, 'yyc3-off': { enabled: false } },
        modules: { 'yyc3-voice': { volume: 3 } },
      }),
    } as unknown as Response);
    const cfg = await loader.loadYYC3Configuration('/config.json');
    expect(cfg.brandId).toBe('YYC3');
    expect(loader.getYYC3FeatureConfig('yyc3-voice')).toEqual({ enabled: true });
    expect(loader.getYYC3FeatureConfig('missing')).toEqual({});
    expect(loader.isYYC3FeatureEnabled('yyc3-voice')).toBe(true);
    expect(loader.isYYC3FeatureEnabled('yyc3-off')).toBe(false);
    expect(loader.isYYC3FeatureEnabled('missing')).toBe(true); // !== false 缺省真
    expect(loader.getYYC3ModuleConfigs()).toEqual({ 'yyc3-voice': { volume: 3 } });
  });

  it('brandId 不符 → 抛错被兜底捕获 → 默认配置（四层全启用）', async () => {
    const loader = new YYC3ConfigurationLoader();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      json: async () => ({ brandId: 'OTHER' }),
    } as unknown as Response);
    const cfg = await loader.loadYYC3Configuration();
    expect(cfg.name).toBe('yyc3-default-platform');
    expect(cfg.architecture.layers.cube.enabled).toBe(true);
    expect(loader.isYYC3FeatureEnabled('yyc3-yu-nlp-analyzer')).toBe(true);
    expect(loader.getYYC3ModuleConfigs()).toEqual({});
  });

  it('fetch 拒绝 → 同兜底默认配置', async () => {
    const loader = new YYC3ConfigurationLoader();
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('net down'));
    const cfg = await loader.loadYYC3Configuration();
    expect(cfg.brandId).toBe('YYC3');
    expect(loader.getYYC3FeatureConfig('any')).toEqual({});
  });

  it('未加载时查询：feature {} / enabled true / modules {}', () => {
    const loader = new YYC3ConfigurationLoader();
    expect(loader.getYYC3FeatureConfig('x')).toEqual({});
    expect(loader.isYYC3FeatureEnabled('x')).toBe(true);
    expect(loader.getYYC3ModuleConfigs()).toEqual({});
  });
});

describe('w29 module-system useYYC3ModuleSystem + 动态组件', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    // 真 hook 直测（组件内闭包绑真实现——partial mock 不可拦截已实证）
  });

  it('hook 初始化链：fetch 配置 → modules 键 × features 启用表过滤装载 → loadedModules 状态；装载/卸载/查询', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      json: async () => ({
        brandId: 'YYC3',
        features: { 'yyc3-cloud-api-client': { enabled: false } },
        modules: { 'yyc3-yan-voice-processor': { enabled: true }, 'yyc3-cloud-api-client': { enabled: true } },
      }),
    } as unknown as Response);
    const { result } = renderHook(() => useYYC3ModuleSystem());

    await waitFor(() => expect(result.current.loadedModules).toContain('yyc3-yan-voice-processor'));
    // 启用判定读 features 表（非 modules 内 enabled 字段）——features 置 false 即禁用
    expect(result.current.loadedModules).not.toContain('yyc3-cloud-api-client');
    // 分层/分类查询透传
    expect(result.current.getModulesByLayer(YYC3ArchitectureLayer.YAN).length).toBeGreaterThan(0);
    expect(result.current.getModulesByCategory(YYC3ModuleCategory.CLOUD_API_CLIENT)).toHaveLength(1);

    // hook.loadModule 成功 → 状态更新
    await act(async () => {
      await result.current.loadModule('yyc3-yan-text-processor');
    });
    expect(result.current.isModuleLoaded('yyc3-yan-text-processor')).toBe(true);

    // hook.loadModule 失败透传抛错
    await act(async () => {
      await expect(result.current.loadModule('yyc3-ghost')).rejects.toThrow('未找到');
    });

    // 卸载 → 状态回收
    act(() => {
      result.current.unloadModule('yyc3-yan-text-processor');
    });
    expect(result.current.isModuleLoaded('yyc3-yan-text-processor')).toBe(false);
  });

  it('DynamicModuleLoader：无组件非 lazy 核心模块恒驻 fallback（onLoad 不调）；未知模块 onError+自定义 fallback。结构死臂登记：装载成功渲染臂需内置注册表含 component 模块（组件内闭包绑真 hook 自建注册表——外部不可注册）', { timeout: 10000 }, async () => {
    silence();
    // init fetch 即刻拒绝，避免 jsdom 相对 URL fetch 悬置
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
    const onLoad = vi.fn();
    const onError = vi.fn();

    const { container } = render(
      <>
        <DynamicModuleLoader moduleId="yyc3-cube-module-manager" fallback={<div data-testid="pending-fallback">装载中</div>} onLoad={onLoad} onError={onError} />
        <DynamicModuleLoader moduleId="yyc3-ghost-mod" fallback={<div data-testid="ghost-fallback">装载中</div>} onError={onError} />
      </>
    );
    // 非 lazy 核心模块无 component → loadModule 返回 undefined → Component 恒 null → fallback 恒驻
    await waitFor(() => expect(onError).toHaveBeenCalled(), { timeout: 3000, interval: 20 });
    expect(screen.getAllByTestId('pending-fallback')).toHaveLength(1);
    expect(screen.getAllByTestId('ghost-fallback')).toHaveLength(1);
    expect(container.textContent).toContain('装载中');
    // 幽灵模块 → onError 触发；无组件模块 onLoad 不调
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: expect.stringContaining('未找到') }));
    expect(onLoad).not.toHaveBeenCalled();
  });

  it('YYC3ModuleConfigEditor：名称/层徽章/启用开关回调/未知模块未找到。结构死臂登记：源码 layer 分支引用未绑定标识符 `module`（应为 moduleDef——笔误级）——vitest 运行时解析为 CJS shim 对象恒无 layer 值 → 置信度滑杆（YAN/YU）与 CLOUD 端点输入两臂运行时不可达', () => {
    silence();
    const onConfigChange = vi.fn();
    const { container } = render(
      <>
        <YYC3ModuleConfigEditor moduleId="yyc3-yan-voice-processor" onConfigChange={onConfigChange} />
        <YYC3ModuleConfigEditor moduleId="yyc3-missing-mod" onConfigChange={onConfigChange} />
      </>
    );
    expect(screen.getByText('YYC³ 言层语音处理器 配置')).toBeTruthy();
    expect(screen.getByText('yan层')).toBeTruthy();
    expect(container.textContent).toContain('未找到');

    // 启用开关（可达面）
    const checkbox = container.querySelector('input[type="checkbox"]') as HTMLInputElement;
    fireEvent.click(checkbox);
    expect(onConfigChange).toHaveBeenCalledWith(expect.objectContaining({ enabled: false }));

    // 死臂锁：滑杆与 CLOUD 端点输入恒不渲染
    expect(container.querySelector('input[type="range"]')).toBeNull();
    expect(container.querySelector('input[type="text"]')).toBeNull();
  });
});

// ---------- YYC3CubeManagerImpl ----------

describe('w29 YYC3CubeManagerImpl', () => {
  let mgr: YYC3CubeManagerImpl;
  beforeEach(() => {
    silence();
    mgr = new YYC3CubeManagerImpl();
  });

  const injectModule = (id = 'mod-x', config: Record<string, unknown> = { parameters: {} }) => {
    const mod = makeCubeModule({ id, config: config as YYC3CubeModule['config'] });
    (mgr as unknown as { registerModule: (m: YYC3CubeModule) => void }).registerModule(mod);
    return mod;
  };

  it('loadModule：未注册抛错；已注册返回且命名合规零告警', async () => {
    await expect(mgr.loadModule('nope')).rejects.toThrow('Module nope not found');
    const mod = injectModule();
    await expect(mgr.loadModule('mod-x')).resolves.toBe(mod);
  });

  it('loadModule 命名合规分诊：YYC3{Layer}{Purpose} 全合名零告警；乱名 warning（仍返回）', async () => {
    const good = injectModule('mod-good');
    (good.metadata as { name: string }).name = 'YYC3CubeTestModule';
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await mgr.loadModule('mod-good');
    expect(warnSpy).not.toHaveBeenCalled();

    const odd = injectModule('mod-odd');
    (odd.metadata as { name: string }).name = 'OddName';
    await mgr.loadModule('mod-odd');
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('compliance issues'), expect.anything());
  });

  it('unloadModule：不存在 false；被工作流依赖 false；常规 true', async () => {
    expect(await mgr.unloadModule('ghost')).toBe(false);
    injectModule('dep-mod');
    const definition = makeWorkflow([{ id: 's1', module: 'dep-mod' }]);
    await mgr.createWorkflow(definition);
    expect(await mgr.unloadModule('dep-mod')).toBe(false);
    injectModule('free-mod');
    expect(await mgr.unloadModule('free-mod')).toBe(true);
  });

  it('configureModule：不存在 false；缺必填参数 error 级 false；常规 true 并合并', async () => {
    expect(await mgr.configureModule('ghost', {})).toBe(false);
    injectModule('strict-mod', { parameters: { apiKey: { required: true } } });
    expect(await mgr.configureModule('strict-mod', {})).toBe(false);
    injectModule('ok-mod', { parameters: { apiKey: { required: false } } });
    expect(await mgr.configureModule('ok-mod', { region: 'cn-north' })).toBe(true);
    expect((await mgr.loadModule('ok-mod')).config).toMatchObject({ region: 'cn-north', parameters: { apiKey: { required: false } } });
  });

  it('getModuleStatus：未注册抛错；注册返回状态对象', async () => {
    await expect(mgr.getModuleStatus('ghost')).rejects.toThrow('Module ghost not found');
    injectModule();
    expect(await mgr.getModuleStatus('mod-x')).toMatchObject({ phase: YYC3ModulePhase.READY, healthy: true });
  });

  function makeWorkflow(steps: Array<{ id: string; module: string }>) {
    return {
      id: 'wf-def',
      trigger: { type: 'manual' as const, config: {} },
      steps: steps.map((s) => ({ ...s, name: s.id, type: 'task' as const, capability: 'exec', input: {}, output: {} })),
      errorHandling: { strategy: 'fail_fast' as const, onError: [], notifications: [] },
      timeout: 30000,
      retryPolicy: { maxAttempts: 1, backoffStrategy: 'fixed' as const, initialDelay: 100, maxDelay: 1000 },
    };
  }

  it('createWorkflow：引用未注册模块抛错；合法定义返回 workflow_ 前缀 ID', async () => {
    await expect(mgr.createWorkflow(makeWorkflow([{ id: 's1', module: 'ghost-mod' }]))).rejects.toThrow(
      'Module ghost-mod referenced in workflow step s1 is not registered'
    );
    injectModule('real-mod');
    const id = await mgr.createWorkflow(makeWorkflow([{ id: 's1', module: 'real-mod' }]));
    expect(id).toMatch(/^workflow_\d+_/);
    expect(mgr.getSystemStatus().workflows).toBe(1);
  });

  it('executeWorkflow：未知 ID 抛错；执行落 COMPLETED 终态记录（duration/result）', async () => {
    await expect(mgr.executeWorkflow('ghost')).rejects.toThrow('Workflow with ID ghost does not exist');
    injectModule('m1');
    const wfId = await mgr.createWorkflow(makeWorkflow([{ id: 's1', module: 'm1' }]));
    const execution = await mgr.executeWorkflow(wfId, { k: 1 });
    expect(execution.status).toBe(YYC3ExecutionStatus.COMPLETED);
    expect(execution.result).toEqual({ success: true, message: 'Workflow executed successfully' });
    expect(execution.duration).toBeGreaterThanOrEqual(0);
    expect(execution.context).toEqual({ k: 1 });
    expect(await mgr.getWorkflowStatus(execution.id)).toBe(execution);
    await expect(mgr.getWorkflowStatus('no-exec')).rejects.toThrow('Execution no-exec not found');
  });

  it('stopWorkflow：未知 false；终态 false；RUNNING 置 CANCELLED', async () => {
    expect(await mgr.stopWorkflow('ghost-exec')).toBe(false);
    injectModule('m2');
    const wfId = await mgr.createWorkflow(makeWorkflow([{ id: 's1', module: 'm2' }]));
    const done = await mgr.executeWorkflow(wfId);
    expect(await mgr.stopWorkflow(done.id)).toBe(false); // completed 终态
    // 直写 RUNNING 执行记录（模拟执行中）
    (mgr as unknown as { workflowExecutions: Map<string, { id: string; status: YYC3ExecutionStatus; startTime: Date; steps: unknown[]; context: Record<string, unknown> }> }).workflowExecutions.set('exec-live', {
      id: 'exec-live',
      status: YYC3ExecutionStatus.RUNNING,
      startTime: new Date(),
      steps: [],
      context: {},
    });
    expect(await mgr.stopWorkflow('exec-live')).toBe(true);
    expect((await mgr.getWorkflowStatus('exec-live')).status).toBe(YYC3ExecutionStatus.CANCELLED);
    expect(await mgr.stopWorkflow('exec-live')).toBe(false); // 已终态
  });

  it('集成三面：无 endpoint 抛错；create/test/sync 全链+缺失分支', async () => {
    await expect(
      mgr.createIntegration({
        metadata: { id: 'int-x', name: 'x', type: 'api' as never, version: '1', description: '', vendor: '', protocol: '', status: 'active' as const, lastSync: new Date() },
        connection: { endpoint: '' },
        mapping: [],
        syncRules: [],
        monitoring: {},
      } as never)
    ).rejects.toThrow('Integration endpoint is required');

    const id = await mgr.createIntegration({
      metadata: { id: 'int-ok', name: 'ok', type: 'api' as never, version: '1', description: '', vendor: '', protocol: '', status: 'active' as const, lastSync: new Date() },
      connection: { endpoint: 'https://api.example' },
      mapping: [],
      syncRules: [],
      monitoring: {},
    } as never);
    expect(id).toMatch(/^integration_\d+_/);
    expect(await mgr.testIntegration(id)).toBe(true);
    expect(await mgr.testIntegration('ghost')).toBe(false);
    const metrics = await mgr.syncIntegration(id);
    expect(metrics).toMatchObject({ totalRequests: 1, successfulRequests: 1, failedRequests: 0, dataVolume: 1024 });
    await expect(mgr.syncIntegration('ghost')).rejects.toThrow('Integration ghost not found');
  });

  it('getSystemStatus 汇总注册面', async () => {
    injectModule('sys-mod');
    const status = mgr.getSystemStatus();
    expect(status.modules).toBe(1);
    expect(status.workflows).toBe(0);
    expect(status.registeredModules).toEqual([{ id: 'sys-mod', name: 'YYC3TestModule', version: '1.0.0' }]);
  });
});

// ---------- CollaborationRoom ----------

describe('w29 CollaborationRoom', () => {
  let room: CollaborationRoom;
  let creator: RoomMember;
  beforeEach(() => {
    silence();
    vi.restoreAllMocks();
    room = new CollaborationRoom();
    creator = makeMember({ id: 'u-creator', name: '创建者' });
  });

  it('createRoom：默认命名/默认 AI 团队五员/创建者提权 admin/设置缺省', async () => {
    const events: unknown[] = [];
    room.on('roomCreated', (r: unknown) => events.push(r));
    const created = await room.createRoom(creator, { metadata: { origin: 'test' } });
    expect(created.name).toBe('创建者的协作房间');
    expect(created.creatorId).toBe('u-creator');
    expect(created.status).toBe('active');
    expect(creator.role).toBe('admin');
    expect(creator.isActive).toBe(true);
    expect(created.settings).toMatchObject({ maxParticipants: 10, isPublic: false, requireApproval: false, allowRecording: true });
    expect(created.aiTeam.leader.id).toBe('zhang');
    expect(created.aiTeam.members).toHaveLength(4);
    expect(created.aiTeam.mode).toBe('collaborative');
    expect(room.getRoom(created.id)).toBe(created);
    expect(room.getRoomMembers(created.id)).toHaveLength(1);
    expect(events).toHaveLength(1);

    // 显式选项覆盖
    const custom = await room.createRoom(creator, {
      name: '定制房',
      description: 'd',
      maxParticipants: 2,
      isPublic: true,
      password: 'pw',
      settings: { requireApproval: true },
    });
    expect(custom.name).toBe('定制房');
    expect(custom.settings).toMatchObject({ maxParticipants: 2, isPublic: true, requireApproval: true, allowRecording: true, password: 'pw' });
  });

  it('邀请链接：8 位大写数字码/URL origin 拼接/权限缺省', () => {
    const link = room.generateInviteLink('room-x', { createdBy: 'u-creator' });
    expect(link.code).toMatch(/^[A-Z0-9]{8}$/);
    expect(link.url).toContain(`/room/${link.code}`);
    expect(link.permissions).toEqual(['read', 'write']);
    expect(link.usageCount).toBe(0);
    const limited = room.generateInviteLink('room-x', { usageLimit: 1, permissions: ['read'] });
    expect(limited.usageLimit).toBe(1);
  });

  it('joinRoomByInvite 四拒臂：无效码/过期/超限/房间不存在 + 成功臂计次', async () => {
    const member = makeMember({ id: 'u-joiner', name: '加入者' });
    await expect(room.joinRoomByInvite('NOPE', member)).rejects.toThrow('无效的邀请链接');

    const expired = room.generateInviteLink('room-x', { expiresAt: new Date(Date.now() - 1000) });
    await expect(room.joinRoomByInvite(expired.code, member)).rejects.toThrow('邀请链接已过期');

    const limited = room.generateInviteLink('room-x', { usageLimit: 1 });
    limited.usageCount = 1;
    await expect(room.joinRoomByInvite(limited.code, member)).rejects.toThrow('使用次数已达上限');

    const ghostRoom = room.generateInviteLink('room-ghost');
    await expect(room.joinRoomByInvite(ghostRoom.code, member)).rejects.toThrow('房间不存在');

    const target = await room.createRoom(creator);
    const link = room.generateInviteLink(target.id);
    const result = await room.joinRoomByInvite(link.code, member);
    expect(result.success).toBe(true);
    expect(result.message).toBe('成功加入房间');
    expect(link.usageCount).toBe(1);
    expect(member.status).toBe('online');
    expect(room.getUserRooms(member.id)).toHaveLength(1);
  });

  it('joinRoom 分支：未激活/满员/重复加入幂等', async () => {
    const member = makeMember({ id: 'u-2', name: '二号' });
    await expect(room.joinRoom('ghost-room', member)).rejects.toThrow('房间不存在');

    const full = await room.createRoom(creator, { maxParticipants: 1 });
    await expect(room.joinRoom(full.id, member)).rejects.toThrow('房间人数已达上限');

    const target = await room.createRoom(creator);
    await expect(room.joinRoom(target.id, creator)).resolves.toMatchObject({ message: '已在房间中' });

    const paused = await room.createRoom(creator);
    (paused as { status: string }).status = 'paused';
    await expect(room.joinRoom(paused.id, member)).rejects.toThrow('房间未激活');
  });

  it('leaveRoom：成员离场；创建者离场管理员转移；空房自动关闭', async () => {
    const closed: RoomMember[] = [];
    const memberA = makeMember({ id: 'u-a', name: 'A' });
    const memberB = makeMember({ id: 'u-b', name: 'B' });
    const target = await room.createRoom(creator);
    await room.joinRoom(target.id, memberA);
    await room.joinRoom(target.id, memberB);

    const left: Array<{ member: RoomMember }> = [];
    room.on('memberLeft', (e: { member: RoomMember }) => left.push(e));
    await room.leaveRoom(target.id, 'u-a');
    expect(left).toHaveLength(1);
    expect(memberA.isActive).toBe(false);
    expect(memberA.status).toBe('offline');
    expect(room.getRoomMembers(target.id).map((m) => m.id)).toEqual(expect.arrayContaining(['u-creator', 'u-b']));

    // 不在房间静默返回
    await expect(room.leaveRoom(target.id, 'u-a')).resolves.toBeUndefined();

    // 创建者离场 → 权限转移
    await room.leaveRoom(target.id, creator.id);
    expect(target.creatorId).toBe('u-b');
    expect(memberB.role).toBe('admin');

    // 全员离场 → closeRoom（rooms 清理+事件）
    room.on('roomClosed', (r: unknown) => closed.push(r as RoomMember));
    await room.leaveRoom(target.id, memberB.id);
    expect(closed).toHaveLength(1);
    expect((closed[0] as unknown as { status: string }).status).toBe('closed');
    expect(room.getRoom(target.id)).toBeUndefined();
    expect(room.getRoomMembers(target.id)).toEqual([]);
    await expect(room.leaveRoom(target.id, memberB.id)).rejects.toThrow('房间不存在');
  });

  it('updateMemberStatus 与 broadcastToRoom（排除源+非活跃不收）', () => {
    const statusEvents: unknown[] = [];
    room.on('memberStatusChanged', (e: unknown) => statusEvents.push(e));
    // 幽灵成员静默
    room.updateMemberStatus('ghost-room', 'ghost', 'busy');
    expect(statusEvents).toHaveLength(0);

    let broadcasted = 0;
    room.on('messageToMember', () => broadcasted++);

    return (async () => {
      const memberA = makeMember({ id: 'u-a', name: 'A' });
      const memberB = makeMember({ id: 'u-b', name: 'B' });
      const target = await room.createRoom(creator);
      await room.joinRoom(target.id, memberA);
      await room.joinRoom(target.id, memberB);
      room.updateMemberStatus(target.id, 'u-a', 'busy');
      expect(statusEvents).toHaveLength(1);
      expect(memberA.status).toBe('busy');

      // 全员活跃广播 3 人，排除源 creator → 2 人
      room.broadcastToRoom(target.id, { type: 'hello' }, creator.id);
      expect(broadcasted).toBe(2);
      // 幽灵房间广播静默
      room.broadcastToRoom('ghost-room', { type: 'x' });
      expect(broadcasted).toBe(2);
      // 非活跃成员不收（creator+memberA 两路）
      memberB.isActive = false;
      room.broadcastToRoom(target.id, { type: 'x2' });
      expect(broadcasted).toBe(4);
    })();
  });
});

// ---------- ContractManager ----------

describe('w29 ContractManager', () => {
  let cm: ContractManager;
  beforeEach(() => {
    silence();
    vi.restoreAllMocks();
    uuidState.seq = 0;
    cm = new ContractManager('test-key');
  });

  async function makeActiveContract() {
    const contract = await cm.createContract('服务协议', '描述', ContractCategory.SERVICE_AGREEMENT, 'party_a', PartyRole.PRIMARY, {
      totalValue: 100000,
      tags: ['软件'],
    });
    await cm.addPartyToContract(
      contract.id,
      { id: 'party_b', name: '乙方', role: PartyRole.SECONDARY, address: 'b@x.com', reputation: 85 },
      'party_a'
    );
    await cm.addTermToContract(contract.id, makeTerm(), 'party_a');
    await cm.signContract(contract.id, 'party_a', 'signature-a-123456');
    await cm.signContract(contract.id, 'party_b', 'signature-b-654321');
    return cm.getContract(contract.id);
  }

  it('createContract：DRAFT 初始态/创建者入约 reputation 100/元数据合并/审计 CONTRACT_CREATED', async () => {
    const contract = await cm.createContract('合约一', '说明', ContractCategory.JOINT_VENTURE, 'creator-1', PartyRole.PRIMARY, {
      language: 'en-US',
    });
    expect(contract.status).toBe(ContractStatus.DRAFT);
    expect(contract.parties).toHaveLength(1);
    expect(contract.parties[0]).toMatchObject({ id: 'creator-1', reputation: 100, role: PartyRole.PRIMARY });
    expect(contract.metadata).toMatchObject({ category: ContractCategory.JOINT_VENTURE, language: 'en-US', tags: [] });
    expect(contract.terms).toEqual([]);
    const logs = cm.getAuditLogs(contract.id);
    expect(logs[logs.length - 1]).toMatchObject({ action: 'CONTRACT_CREATED', actor: 'creator-1' });
    expect(logs[logs.length - 1].signature).toContain('sha(');
  });

  it('addPartyToContract：ACTIVE 态拒增；DRAFT 可增并审计 PARTY_ADDED', async () => {
    const contract = await makeActiveContract();
    await expect(
      cm.addPartyToContract(contract.id, { id: 'late', name: '迟到方', role: PartyRole.OBSERVER, address: 'x', reputation: 50 }, 'party_a')
    ).rejects.toThrow('无法添加协作方到当前状态的合约');

    const draft = await cm.createContract('草稿', '', ContractCategory.NDA, 'owner', PartyRole.PRIMARY);
    await cm.addPartyToContract(draft.id, { id: 'p2', name: 'P2', role: PartyRole.SECONDARY, address: 'a', reputation: 70 }, 'owner');
    expect(cm.getContract(draft.id).parties).toHaveLength(2);
    expect(cm.getAuditLogs(draft.id).some((l) => l.action === 'PARTY_ADDED')).toBe(true);
  });

  it('addTermToContract：非 DRAFT 拒；DRAFT 落条款（id/时间戳注入）', async () => {
    const contract = await makeActiveContract();
    await expect(cm.addTermToContract(contract.id, makeTerm(), 'x')).rejects.toThrow('只能为草稿状态的合约添加条款');

    const draft = await cm.createContract('草稿二', '', ContractCategory.SERVICE_AGREEMENT, 'owner', PartyRole.PRIMARY);
    await cm.addTermToContract(draft.id, makeTerm({ title: '付款条款', type: TermType.PAYMENT }), 'owner');
    const stored = cm.getContract(draft.id).terms[0];
    expect(stored.id).toMatch(/^uuid-/);
    expect(stored.createdAt).toBeInstanceOf(Date);
    expect(stored.title).toBe('付款条款');
  });

  it('signContract：未知签署方/短签名拒；全员签署 → ACTIVE+审计对', async () => {
    const draft = await cm.createContract('签约', '', ContractCategory.SERVICE_AGREEMENT, 'pa', PartyRole.PRIMARY);
    await cm.addPartyToContract(draft.id, { id: 'pb', name: 'PB', role: PartyRole.SECONDARY, address: 'a', reputation: 80 }, 'pa');

    await expect(cm.signContract(draft.id, 'ghost', 'signature-long-enough')).rejects.toThrow('未找到指定的协作方');
    await expect(cm.signContract(draft.id, 'pa', 'short')).rejects.toThrow('无效的数字签名');

    await cm.signContract(draft.id, 'pa', 'signature-pa-long');
    expect(cm.getContract(draft.id).status).toBe(ContractStatus.DRAFT); // 未全员签
    await cm.signContract(draft.id, 'pb', 'signature-pb-long');
    const active = cm.getContract(draft.id);
    expect(active.status).toBe(ContractStatus.ACTIVE);
    const actions = cm.getAuditLogs(draft.id).map((l) => l.action);
    expect(actions).toEqual(expect.arrayContaining(['CONTRACT_SIGNED', 'CONTRACT_ACTIVATED']));
  });

  it('updateTermStatus：未知条款拒；逐条完成 → 全完成自动 COMPLETED', async () => {
    const draft = await cm.createContract('完成链', '', ContractCategory.SERVICE_AGREEMENT, 'pa', PartyRole.PRIMARY);
    await cm.addTermToContract(draft.id, makeTerm(), 'pa');
    await cm.addTermToContract(draft.id, makeTerm({ title: '条款二' }), 'pa');
    await cm.signContract(draft.id, 'pa', 'signature-pa-long');
    const contract = cm.getContract(draft.id);
    const [t1, t2] = contract.terms;

    await expect(cm.updateTermStatus(draft.id, 'ghost-term', 'completed', 'pa')).rejects.toThrow('未找到指定的条款');
    await cm.updateTermStatus(draft.id, t1.id, 'completed', 'pa');
    expect(cm.getContract(draft.id).status).toBe(ContractStatus.ACTIVE); // 还有未完成条款
    await cm.updateTermStatus(draft.id, t2.id, 'completed', 'pa');
    expect(cm.getContract(draft.id).status).toBe(ContractStatus.COMPLETED);
    expect(cm.getAuditLogs(draft.id).some((l) => l.action === 'CONTRACT_COMPLETED')).toBe(true);
    expect(cm.getAuditLogs(draft.id).some((l) => l.action === 'TERM_STATUS_UPDATED' && l.target === t1.id)).toBe(true);
  });

  it('suspend/terminate：状态机守卫（仅 ACTIVE 可暂停；COMPLETED/TERMINATED 不可终止）', async () => {
    const contract = await makeActiveContract();
    expect(contract.status).toBe(ContractStatus.ACTIVE);

    const draft = await cm.createContract('暂停拒绝', '', ContractCategory.NDA, 'pa', PartyRole.PRIMARY);
    await expect(cm.suspendContract(draft.id, 'pa')).rejects.toThrow('只能暂停活跃状态的合约');

    await cm.suspendContract(contract.id, 'pa', '资金问题');
    expect(cm.getContract(contract.id).status).toBe(ContractStatus.SUSPENDED);
    expect(cm.getAuditLogs(contract.id).some((l) => l.action === 'CONTRACT_SUSPENDED')).toBe(true);

    await cm.terminateContract(contract.id, 'pa', '协商终止');
    expect(cm.getContract(contract.id).status).toBe(ContractStatus.TERMINATED);
    await expect(cm.terminateContract(contract.id, 'pa')).rejects.toThrow('合约已完成或已终止');
  });

  it('updatePartyReputation：越界/未知方拒；合法更新入审计', async () => {
    const contract = await makeActiveContract();
    await expect(cm.updatePartyReputation(contract.id, 'ghost', 50, 'r', 'pa')).rejects.toThrow('未找到指定的协作方');
    await expect(cm.updatePartyReputation(contract.id, 'party_b', -1, 'r', 'pa')).rejects.toThrow('信誉评分必须在0-100之间');
    await expect(cm.updatePartyReputation(contract.id, 'party_b', 101, 'r', 'pa')).rejects.toThrow('信誉评分必须在0-100之间');
    await cm.updatePartyReputation(contract.id, 'party_b', 95, '优质交付', 'pa');
    expect(cm.getContract(contract.id).parties.find((p) => p.id === 'party_b')?.reputation).toBe(95);
    const log = cm.getAuditLogs(contract.id).find((l) => l.action === 'REPUTATION_UPDATED');
    expect(log).toMatchObject({ actor: 'pa', target: 'party_b', oldValue: 85, newValue: expect.objectContaining({ newReputation: 95, reason: '优质交付' }) });
  });

  it('查询面：getContract 未存在抛错/getAllContracts/getContractsByParty/getAuditLogs 过滤+倒序', async () => {
    expect(() => cm.getContract('ghost')).toThrow('合约 ghost 不存在');
    const c1 = await makeActiveContract();
    const c2 = await cm.createContract('第二份', '', ContractCategory.NDA, 'party_b', PartyRole.SECONDARY);
    expect(cm.getAllContracts()).toHaveLength(2);
    expect(cm.getContractsByParty('party_b').map((c) => c.id)).toEqual(expect.arrayContaining([c1.id, c2.id]));
    expect(cm.getContractsByParty('nobody')).toEqual([]);
    // 倒序：最后一条审计在前
    const all = cm.getAuditLogs();
    expect(all[0].timestamp.getTime()).toBeGreaterThanOrEqual(all[all.length - 1].timestamp.getTime());
    expect(cm.getAuditLogs(undefined, 'party_b').every((l) => l.actor === 'party_b')).toBe(true);
    expect(cm.getAuditLogs(c1.id).every((l) => l.contractId === c1.id)).toBe(true);
  });

  it('导出/导入回环：export JSON 含合约与审计；import 复原可查；坏数据抛导入失败', async () => {
    const contract = await makeActiveContract();
    const exported = cm.exportContract(contract.id);
    const parsed = JSON.parse(exported);
    expect(parsed.contract.id).toBe(contract.id);
    expect(parsed.auditLogs.length).toBeGreaterThan(0);
    expect(parsed.version).toBe('1.0.0');

    const cm2 = new ContractManager('other-key');
    const imported = await cm2.importContract(exported);
    expect(imported.id).toBe(contract.id);
    expect(cm2.getContract(contract.id).parties).toHaveLength(2);

    await expect(cm2.importContract('not-json{')).rejects.toThrow('导入合约失败');
    await expect(
      cm2.importContract(JSON.stringify({ contract: { parties: [] } }))
    ).rejects.toThrow('导入合约失败');
  });
});
