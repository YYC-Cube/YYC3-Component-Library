// ============================================================
// YYC³ · @yyc3/ai W4 · lib services 三件（feat/ai-sprint-w4-20261205）
// error-service：createError/formatErrorMessage 四臂/logError
// workflow-service：supabase 受控桩（get/create 执行详情 成功+error+异常 三臂）
// workflow-api-service：全模拟 API 面（get/getById/create/update 删守卫/
//   execute/executions/templates/template 创建）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

/* supabase 受控桩：链式 from().select().eq().single() / insert().select().single() */
const supabaseStub = vi.hoisted(() => {
  const state: {
    singleResult: { data: unknown; error: unknown };
    insertResult: { data: unknown; error: unknown };
    throwOnCall: boolean;
  } = {
    singleResult: { data: null, error: null },
    insertResult: { data: null, error: null },
    throwOnCall: false,
  };
  const chain = (final: { data: unknown; error: unknown }) => {
    const builder: Record<string, unknown> = {
      select: () => builder,
      eq: () => builder,
      insert: () => builder,
      single: async () => {
        if (state.throwOnCall) throw new Error('批四网络断链');
        return state.singleResult.data !== null || state.singleResult.error
          ? state.singleResult
          : final;
      },
    };
    return builder;
  };
  return {
    state,
    createClient: () => ({ from: () => chain(state.insertResult) }),
    createAdminClient: () => ({ from: () => chain({ data: null, error: null }) }),
    supabaseAdmin: { from: () => chain({ data: null, error: null }) },
  };
});

vi.mock('../supabase/server-client', async () => {
  const stub = supabaseStub;
  return {
    createClient: stub.createClient,
    createAdminClient: stub.createAdminClient,
    supabaseAdmin: stub.supabaseAdmin,
  };
});

import {
  createError,
  formatErrorMessage,
  logError,
  type AppError,
} from '../services/error-service';
import {
  getWorkflowExecution,
  createWorkflowExecution,
  type WorkflowExecution,
} from '../services/workflow-service';
import {
  getWorkflows,
  getWorkflow,
  createWorkflow,
  updateWorkflow,
  deleteWorkflow,
  executeWorkflow,
  getWorkflowExecutions,
  getWorkflowExecution as getApiExecution,
  getWorkflowTemplates,
  createWorkflowTemplate,
  workflowTemplates,
} from '../services/workflow-api-service';

beforeEach(() => {
  supabaseStub.state.singleResult = { data: null, error: null };
  supabaseStub.state.insertResult = { data: null, error: null };
  supabaseStub.state.throwOnCall = false;
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

/* ─── error-service ─── */
describe('@yyc3/ai W4 · error-service', () => {
  it('createError：全字段透传 + 可选字段缺省', () => {
    const full = createError('E_TEST', '测试错误', { ctx: 1 }, new Error('原始'));
    expect(full.code).toBe('E_TEST');
    expect(full.message).toBe('测试错误');
    expect(full.details).toEqual({ ctx: 1 });
    expect((full.originalError as Error).message).toBe('原始');
    const minimal = createError('E_MIN', '最小错误');
    expect(minimal.details).toBeUndefined();
    expect(minimal.originalError).toBeUndefined();
  });

  it('formatErrorMessage：string/Error/AppError/裸对象/未知 五臂', () => {
    expect(formatErrorMessage('字符串错误')).toBe('字符串错误');
    expect(formatErrorMessage(new Error('原生消息'))).toBe('原生消息');
    expect(formatErrorMessage({ code: 'X', message: '结构化消息' } as AppError)).toBe('结构化消息');
    expect(formatErrorMessage({ message: 42 })).toBe('42');
    expect(formatErrorMessage(12345)).toBe('发生未知错误');
    expect(formatErrorMessage(null)).toBe('发生未知错误');
  });

  it('logError：console.error 携带 error/context/timestamp 不抛', () => {
    expect(() => logError(new Error('记录我'), { scope: 'w4' })).not.toThrow();
    expect(console.error).toHaveBeenCalled();
  });
});

/* ─── workflow-service（supabase 受控桩） ─── */
describe('@yyc3/ai W4 · workflow-service', () => {
  it('getWorkflowExecution：成功臂返回数据', async () => {
    const row = { id: 'exec-1', workflow_id: 'wf1', status: 'completed' };
    supabaseStub.state.singleResult = { data: row, error: null };
    const result = await getWorkflowExecution('exec-1');
    expect(result).toEqual(row);
  });

  it('getWorkflowExecution：supabase error 臂返回 null', async () => {
    supabaseStub.state.singleResult = { data: null, error: { message: '行不存在' } };
    const result = await getWorkflowExecution('missing');
    expect(result).toBeNull();
  });

  it('getWorkflowExecution：网络异常臂返回 null', async () => {
    supabaseStub.state.throwOnCall = true;
    const result = await getWorkflowExecution('boom');
    expect(result).toBeNull();
  });

  it('createWorkflowExecution：成功臂 + error 臂 + 异常臂', async () => {
    const row: WorkflowExecution = {
      id: 'exec-new',
      workflow_id: 'wf1',
      status: 'pending',
      created_at: '2026-12-05',
      updated_at: '2026-12-05',
      start_time: '2026-12-05',
    };
    supabaseStub.state.singleResult = { data: row, error: null };
    expect(await createWorkflowExecution('wf1', { src: 'w4' })).toEqual(row);
    supabaseStub.state.singleResult = { data: null, error: { message: '插入失败' } };
    expect(await createWorkflowExecution('wf1')).toBeNull();
    supabaseStub.state.throwOnCall = true;
    expect(await createWorkflowExecution('wf1')).toBeNull();
  });
});

/* ─── workflow-api-service（全模拟面） ─── */
describe('@yyc3/ai W4 · workflow-api-service', () => {
  it('getWorkflows / getWorkflowTemplates / workflowTemplates 数据面', async () => {
    const flows = await getWorkflows();
    expect(Array.isArray(flows)).toBe(true);
    expect(flows.length).toBeGreaterThanOrEqual(1);
    expect(flows[0]).toHaveProperty('trigger');
    const templates = await getWorkflowTemplates();
    expect(templates).toBe(workflowTemplates);
    expect(workflowTemplates.length).toBeGreaterThanOrEqual(2);
    expect(workflowTemplates[0]).toHaveProperty('steps');
  });

  it('getWorkflow：命中臂 + 未命中 null 臂', async () => {
    const hit = await getWorkflow('wf1');
    expect(hit?.id).toBe('wf1');
    expect(await getWorkflow('wf-nope')).toBeNull();
  });

  it('createWorkflow：stats 归零装配 + id/时间戳注入', async () => {
    const created = await createWorkflow({
      name: '批四工作流',
      description: '测试创建',
      trigger: { type: 'manual', config: {} },
      steps: [],
      isCustom: true,
      isFavorite: false,
    } as never);
    expect(created.name).toBe('批四工作流');
    expect(created.id).toMatch(/^wf/);
    expect(created.stats).toEqual({ totalRuns: 0, successfulRuns: 0, failedRuns: 0, averageDuration: 0 });
    expect(created.createdAt).toBeTruthy();
  });

  it('updateWorkflow：合并臂 + 不存在守卫抛错臂', async () => {
    const updated = await updateWorkflow('wf1', { name: '改名后' } as never);
    expect(updated.name).toBe('改名后');
    expect(updated.id).toBe('wf1');
    await expect(updateWorkflow('wf-none', { name: 'X' } as never)).rejects.toThrow('工作流不存在');
  });

  it('deleteWorkflow / executeWorkflow / getWorkflowExecutions / getWorkflowExecution', async () => {
    await expect(deleteWorkflow('wf1')).resolves.toBeUndefined();
    const exec = await executeWorkflow('wf1');
    expect(exec.workflow_id).toBe('wf1');
    expect(['pending', 'running', 'completed']).toContain(exec.status);
    const execs = await getWorkflowExecutions('wf1');
    expect(Array.isArray(execs)).toBe(true);
    const detail = await getApiExecution('exec-1');
    expect(detail === null || typeof detail === 'object').toBe(true);
  });

  it('createWorkflowTemplate：id/时间戳注入', async () => {
    const tpl = await createWorkflowTemplate({
      name: '批四模板',
      description: '模板创建',
      category: 'content',
      steps: [],
      isCustom: true,
    } as never);
    expect(tpl.name).toBe('批四模板');
    expect(tpl.id).toMatch(/^template/);
    expect(tpl.createdAt).toBeTruthy();
  });
});
