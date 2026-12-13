/**
 * @file w29-dashboard-designer.test.tsx
 * @description 批次③W29 波长臂五——ai/enhanced-model-dashboard 187S + workflow/
 *   workflow-designer 186S 双 0% 面组件深驱。
 *   dashboard：增强 Ollama 模型管理台——服务 mock（EventEmitter 面）七事件接线/统计四卡/
 *   六页签过滤矩阵（all/ready/downloading/chat/code/multimodal）+搜索+ModelFilters 五维/
 *   下载/删除（confirm）/预览/使用四操作+性能测试弹窗+空态。
 *   designer：ReactFlow mock（节点/边受控渲染经 nodeTypes.custom 直驱 CustomNode 九型
 *   图标颜色全 switch 面）+sonner toast spy——八类加节点/节点编辑保存删除/边条件编辑/
 *   变量管理全链（空名校验/增改删）/保存工作流三守卫（空名/空节点/成功映射）/readOnly 面。
 * 手法：ui helpers 环境桩+userEvent 真指针（Radix 门）+ 真时钟 waitFor（组件内 5s 刷新
 *   interval 与 500ms 刷新态走卸载净场）。
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-13
 * @updated 2026-12-13
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, w29, model-dashboard, workflow-designer, reactflow-mock, user-event
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, cleanup, fireEvent } from '@testing-library/react';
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

stubResizeObserver();
stubMatchMedia();
stubIntersectionObserver();
stubPointerCapture();
stubElementFromPoint();
silenceConsole();

/* ── enhanced-ollama-service 断链面（@yyc3/lib/ai/enhanced-ollama-service 无实文件——
 *    workspace 别名落空塌缩 STUB_ID）——单厂受控供给服务 API+事件注册捕获 ─── */
const serviceState = vi.hoisted(() => ({
  handlers: new Map<string, Array<(...args: unknown[]) => void>>(),
  models: [] as Array<Record<string, unknown>>,
  downloads: [] as Array<Record<string, unknown>>,
  queue: [] as Array<Record<string, unknown>>,
  status: 'disconnected' as string,
  downloadCalls: [] as string[],
  deleteCalls: [] as string[],
}));
/* union 塌缩唯一 STUB_ID（W26 手法）：reactflow 与 enhanced-ollama-service 均断链同
 * 塌缩——后厂互覆，合并进 reactflow 单厂双形态导出（服务 API 面见下） */
const serviceExports = vi.hoisted(() => ({
  enhancedOllamaService: {
    on: (event: string, handler: (...args: unknown[]) => void) => {
      const list = serviceState.handlers.get(event) || [];
      list.push(handler);
      serviceState.handlers.set(event, list);
    },
    off: (event: string, handler: (...args: unknown[]) => void) => {
      serviceState.handlers.set(event, (serviceState.handlers.get(event) || []).filter((h) => h !== handler));
    },
    getAllModels: () => serviceState.models,
    getActiveDownloads: () => serviceState.downloads,
    getDownloadQueue: () => serviceState.queue,
    getModelStatistics: () => ({ totalRequests: 0, successRate: 1 }),
    getConnectionStatus: () => serviceState.status,
    downloadModel: async (id: string) => {
      serviceState.downloadCalls.push(id);
    },
    deleteModel: async (id: string) => {
      serviceState.deleteCalls.push(id);
    },
  },
}));

/* 子组件三件 mock（组件树轻量化+预览/基准打开断言） */
const modalMocks = vi.hoisted(() => ({ preview: null as unknown as Record<string, unknown> | null }));
vi.mock('../ai/model-preview-modal', () => ({
  ModelPreviewModal: ({ model, onClose }: { model: Record<string, unknown>; onClose: () => void }) => {
    modalMocks.preview = model;
    return <div data-testid="model-preview">{String(model.name)}<button onClick={onClose}>close-preview</button></div>;
  },
}));
vi.mock('../ai/model-search-filters', () => ({
  ModelSearchFilters: ({ filters }: { filters: { search: string } }) => (
    <div data-testid="search-filters">{filters.search || 'no-filter'}</div>
  ),
}));
vi.mock('../ai/model-benchmark', () => ({
  ModelBenchmark: ({ models }: { models: Array<{ name: string }> }) => (
    <div data-testid="model-benchmark">{models.map((m) => m.name).join(',')}</div>
  ),
}));

/* ── reactflow mock：nodes/edges 受控渲染（节点经 nodeTypes.custom 直驱 CustomNode 全型面；
 *    边渲染 label 按钮 → onEdgeClick；onConnect 暴露 probe）─── */
const rfProbe = vi.hoisted(() => ({
  onConnect: null as null | ((params: unknown) => void),
  addEdgeCalls: [] as Array<Record<string, unknown>>,
}));
vi.mock('reactflow', () => {
  return {
    ...serviceExports,
    default: function MockReactFlow(props: {
      nodes: Array<{ id: string; type?: string; data: { label?: unknown; description?: unknown } }>;
      edges: Array<{ id: string; source: string; target: string; data?: { expression?: string } }>;
      onNodeClick?: (e: unknown, node: unknown) => void;
      onEdgeClick?: (e: unknown, edge: unknown) => void;
      onConnect?: (params: unknown) => void;
      nodeTypes: Record<string, (p: { data: { label?: unknown; description?: unknown }; selected: boolean }) => React.ReactElement>;
    }) {
      rfProbe.onConnect = props.onConnect || null;
      const fallback = (p: { data: { label?: unknown } }) => <div>{String(p.data.label)}</div>;
      return (
        <div data-testid="reactflow">
          {props.nodes.map((node) => {
            const Custom = props.nodeTypes[node.type || ''] || fallback;
            return (
              <div key={node.id} data-testid={'node-' + node.id}>
                <div
                  role="button"
                  data-node-label={String(node.data.label)}
                  onClick={(e) => props.onNodeClick?.(e, node)}
                >
                  {Custom({ data: node.data, selected: false })}
                </div>
              </div>
            );
          })}
          {props.edges.map((edge) => (
            <div
              key={edge.id}
              role="button"
              data-testid={'edge-' + edge.id}
              onClick={(e) => props.onEdgeClick?.(e, edge)}
            >
              {'edge:' + edge.source + ' -> ' + edge.target + ':' + String(edge.data?.expression || 'none')}
            </div>
          ))}
          {props.children as React.ReactNode}
        </div>
      );
    },
    addEdge: (params: Record<string, unknown>, edges: Array<unknown>) => {
      rfProbe.addEdgeCalls.push(params);
      return [...edges, params];
    },
    MiniMap: () => <div data-testid="rf-minimap" />,
    Controls: () => <div data-testid="rf-controls" />,
    Background: () => <div data-testid="rf-background" />,
    Panel: ({ children }: { children?: React.ReactNode }) => <div data-testid="rf-panel">{children}</div>,
    useNodesState: (initial: Array<unknown>) => {
      const [nodes, setNodes] = React.useState(initial);
      return [nodes, setNodes, vi.fn()];
    },
    useEdgesState: (initial: Array<unknown>) => {
      const [edges, setEdges] = React.useState(initial);
      return [edges, setEdges, vi.fn()];
    },
  };
});

/* sonner 断链（ai deps 有 sonner——但为稳态统一 spy 面） */
const toastSpy = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock('sonner', () => ({ toast: toastSpy }));

import EnhancedModelDashboard from '../ai/enhanced-model-dashboard';
import { WorkflowDesigner } from '../workflow/workflow-designer';

beforeEach(() => {
  serviceState.handlers.clear();
  serviceState.models = [];
  serviceState.downloads = [];
  serviceState.queue = [];
  serviceState.status = 'disconnected';
  serviceState.downloadCalls = [];
  serviceState.deleteCalls = [];
  modalMocks.preview = null;
  rfProbe.addEdgeCalls = [];
  toastSpy.error.mockClear();
  toastSpy.success.mockClear();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

// ---------- EnhancedModelDashboard ----------

function makeModel(over: Record<string, unknown> = {}) {
  return {
    id: 'llama-8b',
    name: 'Llama 3 8B',
    type: 'chat',
    status: 'ready',
    parameters: '8B',
    quantization: 'Q4',
    size: 4700000000,
    ...over,
  };
}

describe('w29 EnhancedModelDashboard', () => {
  it('加载态→就绪：统计四卡+六页签计数+模型卡全字段+连接徽章', async () => {
    serviceState.models = [
      makeModel(),
      makeModel({ id: 'coder-7b', name: 'Coder 7B', type: 'code', status: 'downloading', size: 3800000000 }),
      makeModel({ id: 'vision-11b', name: 'Vision 11B', type: 'multimodal', status: 'queued', size: 6200000000 }),
      makeModel({ id: 'embed-s', name: 'Embed S', type: 'embedding', status: 'not_downloaded', size: 300000000 }),
      makeModel({ id: 'fail-1', name: 'Fail 1', type: 'chat', status: 'download_failed' }),
      makeModel({ id: 'busy-1', name: 'Busy 1', type: 'chat', status: 'busy' }),
    ];
    serviceState.downloads = [{ modelId: 'coder-7b', progress: 42 }];
    serviceState.status = 'connected';
    render(<EnhancedModelDashboard />);
    await waitFor(() => expect(screen.getByText('增强模型管理')).toBeTruthy());

    expect(screen.getByText('已连接')).toBeTruthy();
    expect(screen.getByText('总模型数')).toBeTruthy();
    const six = screen.getByText('6');
    expect(six).toBeTruthy();
    expect(screen.getByText(/已下载 1 个/)).toBeTruthy(); // 六模型仅 1 ready
    expect(screen.getByText('可立即使用')).toBeTruthy();
    expect(screen.getAllByText('4.38 GB').length).toBeGreaterThanOrEqual(1); // 4.7GB 格式化（卡+模型行双现）
    expect(screen.getAllByText('就绪').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('下载中').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('队列中')).toBeTruthy();
    expect(screen.getByText('未下载')).toBeTruthy();
    expect(screen.getByText('下载失败')).toBeTruthy();
    expect(screen.getByText('使用中')).toBeTruthy();
    expect(screen.getByText('Llama 3 8B - chat 模型')).toBeTruthy(); // description 合成
    expect(screen.getAllByText('42%').length).toBeGreaterThanOrEqual(1); // 下载进度
    expect(screen.getByTestId('search-filters')).toBeTruthy();
  });

  it('七事件接线与卸载解绑：on/off 各七类', async () => {
    serviceState.models = [makeModel()];
    const { unmount } = render(<EnhancedModelDashboard />);
    await waitFor(() => expect(screen.getByText('增强模型管理')).toBeTruthy());
    const events = Array.from(serviceState.handlers.keys());
    expect(events).toEqual(
      expect.arrayContaining([
        'service:ready',
        'connection:established',
        'connection:lost',
        'model:updated',
        'download:progress',
        'download:completed',
        'download:failed',
      ])
    );
    // 事件驱动：connection:established → 已连接；connection:lost → 未连接
    serviceState.handlers.get('connection:established')!.forEach((h) => h());
    await waitFor(() => expect(screen.getByText('已连接')).toBeTruthy());
    serviceState.handlers.get('connection:lost')!.forEach((h) => h());
    await waitFor(() => expect(screen.getByText('未连接')).toBeTruthy());
    unmount();
    // off 解绑：重新触发无观察面（handlers 留存但组件卸载不抛）
    serviceState.handlers.get('service:ready')!.forEach((h) => h());
  });

  it('页签过滤矩阵+搜索：chat/code/multimodal/downloading/ready 五臂与搜索命中', async () => {
    const user = userEvent.setup();
    serviceState.models = [
      makeModel(),
      makeModel({ id: 'coder-7b', name: 'Coder 7B', type: 'code', status: 'ready' }),
      makeModel({ id: 'vision-11b', name: 'Vision 11B', type: 'multimodal', status: 'downloading' }),
    ];
    render(<EnhancedModelDashboard />);
    await waitFor(() => expect(screen.getByText('增强模型管理')).toBeTruthy());

    await user.click(screen.getByRole('tab', { name: /对话/ }));
    expect(screen.getByText('Llama 3 8B')).toBeTruthy();
    expect(screen.queryByText('Coder 7B')).toBeNull();

    await user.click(screen.getByRole('tab', { name: /代码/ }));
    expect(screen.getByText('Coder 7B')).toBeTruthy();

    await user.click(screen.getByRole('tab', { name: /多模态/ }));
    expect(screen.getByText('Vision 11B')).toBeTruthy();

    await user.click(screen.getByRole('tab', { name: /下载中/ }));
    expect(screen.getByText('Vision 11B')).toBeTruthy();
    expect(screen.queryByText('Llama 3 8B')).toBeNull();

    await user.click(screen.getByRole('tab', { name: /就绪/ }));
    expect(screen.getByText('Llama 3 8B')).toBeTruthy();
    expect(screen.queryByText('Vision 11B')).toBeNull();

    // 搜索命中 id 分支
    await user.type(screen.getByPlaceholderText('搜索模型...'), 'coder');
    expect(screen.queryByText('Llama 3 8B')).toBeNull();
    expect(screen.getByText('Coder 7B')).toBeTruthy();

    // 空态
    await user.type(screen.getByPlaceholderText('搜索模型...'), 'zzz-nonexistent');
    expect(screen.getByText('没有找到模型')).toBeTruthy();
    expect(screen.getByText('尝试调整搜索条件或过滤器')).toBeTruthy();
  });

  it('操作四链：下载（not_downloaded）/删除（confirm 取消与确认）/预览开窗/使用选中', async () => {
    const user = userEvent.setup();
    const confirmSpy = vi.spyOn(window, 'confirm');
    serviceState.models = [
      makeModel({ status: 'not_downloaded' }),
      makeModel({ id: 'ready-1', name: 'Ready 1', status: 'ready' }),
    ];
    render(<EnhancedModelDashboard />);
    await waitFor(() => expect(screen.getByText('Ready 1')).toBeTruthy());

    // 预览开窗
    await user.click(screen.getAllByRole('button', { name: /预览/ })[0]);
    expect(modalMocks.preview).toBeTruthy();

    // 下载（not_downloaded 卡）
    await user.click(screen.getByRole('button', { name: /下载/ }));
    await waitFor(() => expect(serviceState.downloadCalls).toEqual(['llama-8b']));

    // ready 卡：使用+删除
    const readyCard = screen.getByText('Ready 1').closest('div.hover\\:shadow-md') as HTMLElement;
    await user.click(Array.from(readyCard.querySelectorAll('button')).find((b) => b.textContent?.includes('使用'))!);
    confirmSpy.mockReturnValueOnce(false);
    await user.click(Array.from(readyCard.querySelectorAll('button')).find((b) => b.textContent?.trim() === '')!);
    expect(serviceState.deleteCalls).toEqual([]); // confirm 取消

    confirmSpy.mockReturnValueOnce(true);
    await user.click(Array.from(readyCard.querySelectorAll('button')).find((b) => b.textContent?.trim() === '')!);
    await waitFor(() => expect(serviceState.deleteCalls).toEqual(['ready-1']));
  });

  it('刷新与性能测试弹窗：刷新态回稳；性能测试开 Dialog 载 Benchmark（仅 ready 模型）', async () => {
    const user = userEvent.setup();
    serviceState.models = [makeModel(), makeModel({ id: 'nd', name: 'ND', status: 'not_downloaded' })];
    render(<EnhancedModelDashboard />);
    await waitFor(() => expect(screen.getByText('增强模型管理')).toBeTruthy());

    await user.click(screen.getByRole('button', { name: /刷新/ }));
    await waitFor(() => expect(screen.getByText('增强模型管理')).toBeTruthy());

    await user.click(screen.getByRole('button', { name: /性能测试/ }));
    expect(screen.getByText('模型性能测试')).toBeTruthy();
    expect(screen.getByTestId('model-benchmark').textContent).toBe('Llama 3 8B'); // 仅 ready
    expect(screen.getByText('测试不同模型的推理性能和质量')).toBeTruthy();
  });

  it('空模型面：零模型统计卡归零+空态提示', async () => {
    render(<EnhancedModelDashboard />);
    await waitFor(() => expect(screen.getByText('没有找到模型')).toBeTruthy());
    expect(screen.getAllByText('0').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('已下载 0 个')).toBeTruthy();
  });
});

// ---------- WorkflowDesigner ----------

function makeWorkflowDef() {
  return {
    name: '发布工作流',
    description: '从构建到发布的流程',
    nodes: [
      { id: 'n-start', name: '开始节点', type: 'start', description: '起点', config: {}, position: { x: 0, y: 0 } },
      { id: 'n-task', name: '构建任务', type: 'task', description: '构建产物', config: {}, position: { x: 1, y: 1 } },
      { id: 'n-end', name: '结束节点', type: 'end', description: '', config: {}, position: { x: 2, y: 2 } },
    ],
    edges: [{ id: 'e-1', sourceNodeId: 'n-start', targetNodeId: 'n-task', condition: undefined }],
    variables: [{ id: 'var-1', name: 'env', type: 'string', required: true, description: '部署环境' }],
  } as never;
}

describe('w29 WorkflowDesigner', () => {
  it('初始渲染：CustomNode 九型渲染面（图标/颜色/描述/选中环）+工具栏+ReactFlow 装配', async () => {
    render(<WorkflowDesigner initialWorkflow={makeWorkflowDef()} />);
    expect(screen.getByDisplayValue('发布工作流')).toBeTruthy();
    expect(screen.getByDisplayValue('从构建到发布的流程')).toBeTruthy();
    // CustomNode 全型直驱（start/end/task + 工具栏未加节点前 3 节点）
    expect(screen.getByTestId('reactflow')).toBeTruthy();
    expect(screen.getByText('开始节点')).toBeTruthy();
    expect(screen.getByText('构建任务')).toBeTruthy();
    expect(screen.getByText('构建产物')).toBeTruthy(); // description 分支
    expect(screen.getByTestId('rf-panel')).toBeTruthy(); // 工具栏 Panel
    expect(screen.getByText('添加节点')).toBeTruthy();
    expect(screen.getByTestId('rf-background')).toBeTruthy();
    expect(screen.getByTestId('rf-controls')).toBeTruthy();
    expect(screen.getByTestId('rf-minimap')).toBeTruthy();
  });

  it('八类加节点按钮：任务/审批/条件/定时/API/脚本/开始/结束 全型落画布', async () => {
    const user = userEvent.setup();
    render(<WorkflowDesigner />);
    for (const [label, nodeName] of [
      ['开始', '开始'],
      ['结束', '结束'],
      ['任务', '任务'],
      ['审批', '审批'],
      ['条件', '条件'],
      ['定时', '定时'],
      ['API', 'API调用'],
      ['脚本', '脚本'],
    ] as const) {
      await user.click(screen.getByRole('button', { name: label }));
      expect(screen.getAllByText(nodeName).length).toBeGreaterThanOrEqual(1);
    }
  });

  it('节点编辑全链：点击开框→改名改述→保存回写；删除移除', async () => {
    const user = userEvent.setup();
    render(<WorkflowDesigner initialWorkflow={makeWorkflowDef()} />);
    // 点击任务节点 → 编辑框
    fireEventNodeClick('构建任务');
    expect(screen.getByText('编辑节点')).toBeTruthy();
    const labelInput = screen.getByLabelText(/节点名称/) as HTMLInputElement;
    expect(labelInput.value).toBe('构建任务');
    await user.clear(labelInput);
    await user.type(labelInput, '重构任务');
    await user.type(screen.getByLabelText(/节点描述/), ' 新描述');
    await user.click(screen.getByRole('button', { name: /保存/ }));
    await waitFor(() => expect(screen.queryByText('编辑节点')).toBeNull());
    expect(screen.getByText('重构任务')).toBeTruthy();

    // 删除节点
    fireEventNodeClick('重构任务');
    await user.click(screen.getByRole('button', { name: /删除/ }));
    await waitFor(() => expect(screen.queryByText('编辑节点')).toBeNull());
    expect(screen.queryByText('重构任务')).toBeNull();
  }, 15000);

  it('边条件编辑：点击边开框→写条件与描述→保存回写；删除移除', async () => {
    const user = userEvent.setup();
    render(<WorkflowDesigner initialWorkflow={makeWorkflowDef()} />);
    await user.click(screen.getByTestId('edge-e-1'));
    expect(screen.getByText('编辑连线条件')).toBeTruthy();
    await user.type(screen.getByPlaceholderText('例如: data.amount > 1000'), 'data.ok == true');
    await user.type(screen.getByPlaceholderText('例如: 金额大于1000元'), '构建成功');
    await user.click(screen.getByRole('button', { name: /保存/ }));
    await waitFor(() => expect(screen.queryByText('编辑连线条件')).toBeNull());
    expect(screen.getByTestId('edge-e-1').textContent).toContain('data.ok == true');

    await user.click(screen.getByTestId('edge-e-1'));
    await user.click(screen.getByRole('button', { name: '删除' }));
    await waitFor(() => expect(screen.queryByText('编辑连线条件')).toBeNull());
    expect(screen.queryByTestId('edge-e-1')).toBeNull();
  }, 15000);

  it('变量管理全链：列表→添加空名校验→填写必填保存→编辑→删除→完成', async () => {
    const user = userEvent.setup();
    render(<WorkflowDesigner initialWorkflow={makeWorkflowDef()} />);
    await user.click(screen.getByRole('button', { name: /变量管理/ }));
    expect(screen.getByText('管理工作流变量')).toBeTruthy();
    expect(screen.getByText('共 1 个变量')).toBeTruthy();
    expect(screen.getByText('env')).toBeTruthy();
    expect(screen.getByText(/必填/)).toBeTruthy();

    // 添加 → 空名守卫
    await user.click(screen.getByRole('button', { name: /添加变量/ }));
    await user.click(screen.getByRole('button', { name: '保存' }));
    expect(toastSpy.error).toHaveBeenCalledWith('变量名称不能为空');
    await user.type(screen.getByPlaceholderText('变量名称'), 'region');
    await user.click(screen.getByLabelText('是否必填'));
    await user.click(screen.getByRole('button', { name: '保存' }));
    expect(screen.getByText('共 2 个变量')).toBeTruthy();
    expect(screen.getByText('region')).toBeTruthy();

    // 编辑既有变量（region 行首钮=编辑）
    const regionRow = screen.getByText('region').closest('div.border') as HTMLElement;
    await user.click(regionRow.querySelectorAll('button')[0]);
    const nameInput = screen.getByPlaceholderText('变量名称') as HTMLInputElement;
    await user.clear(nameInput);
    await user.type(nameInput, 'region-v2');
    await user.click(screen.getByRole('button', { name: '保存' }));
    expect(screen.getByText('region-v2')).toBeTruthy();

    // 删除（region-v2 行次钮=删除）
    const row2 = screen.getByText('region-v2').closest('div.border') as HTMLElement;
    await user.click(row2.querySelectorAll('button')[1]);
    expect(screen.queryByText('region-v2')).toBeNull();

    await user.click(screen.getByRole('button', { name: '完成' }));
    await waitFor(() => expect(screen.queryByText('管理工作流变量')).toBeNull());
  }, 20000);

  it('保存工作流三守卫：空名 toast.error/零节点 toast.error/成功映射 onSave+toast.success', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const { rerender } = render(<WorkflowDesigner onSave={onSave} />);
    await user.click(screen.getByRole('button', { name: /保存工作流/ }));
    expect(toastSpy.error).toHaveBeenCalledWith('工作流名称不能为空');

    await user.type(screen.getByPlaceholderText('工作流名称'), '新流程');
    await user.click(screen.getByRole('button', { name: /保存工作流/ }));
    expect(toastSpy.error).toHaveBeenCalledWith('工作流必须至少包含一个节点');

    // 加一个节点再保存
    await user.click(screen.getByRole('button', { name: '任务' }));
    await user.click(screen.getByRole('button', { name: /保存工作流/ }));
    expect(toastSpy.success).toHaveBeenCalledWith('工作流已保存');
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        name: '新流程',
        nodes: expect.arrayContaining([expect.objectContaining({ type: 'task', name: '任务' })]),
        edges: [],
        variables: [],
      })
    );
    rerender(<WorkflowDesigner onSave={onSave} />);
  });

  it('readOnly 面：工具栏不渲染/输入禁用/节点点击不开框/按钮禁用', async () => {
    const user = userEvent.setup();
    render(<WorkflowDesigner initialWorkflow={makeWorkflowDef()} readOnly />);
    expect(screen.queryByText('添加节点')).toBeNull(); // 工具栏受 readOnly 门
    expect((screen.getByDisplayValue('发布工作流') as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByDisplayValue('从构建到发布的流程') as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: /保存工作流/ }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: /变量管理/ }) as HTMLButtonElement).disabled).toBe(true);
    // 节点点击不开编辑框
    fireEventNodeClick('构建任务');
    expect(screen.queryByText('编辑节点')).toBeNull();
    void user;
  });

  it('onConnect 接线：ReactFlow mock 触发连接 → addEdge 调用并落新边', async () => {
    render(<WorkflowDesigner initialWorkflow={makeWorkflowDef()} />);
    await waitFor(() => expect(rfProbe.onConnect).toBeTruthy());
    rfProbe.onConnect!({ source: 'n-start', target: 'n-end', sourceHandle: null, targetHandle: null });
    expect(rfProbe.addEdgeCalls).toHaveLength(1);
    expect(rfProbe.addEdgeCalls[0]).toMatchObject({ source: 'n-start', target: 'n-end', type: 'smoothstep' });
  });
});

/* ReactFlow mock 内联节点点击（经 data-node-label 定位） */
function fireEventNodeClick(label: string) {
  const el = document.querySelector(`[data-node-label="${label}"]`) as HTMLElement | null;
  if (el) fireEvent.click(el);
}
