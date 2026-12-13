/**
 * @file w30-enum-debt-configeditor-lock.test.tsx
 * @description 批次③W30 波长锁件——双债清零锁：
 *   ① ghost enum 债清零锁：types/index.js 15 枚举真实现（W28 登记七枚举运行时值
 *      导入恒 undefined → W30 按 T-bug-14 补装先例源修；成员值=W28/W29 三测试文件
 *      union mock 既定语义三轮绿验证锚定，非臆造）——锁真值逐位 + 引擎真链集成
 *      （ContractManager.createContract 走真 ContractStatus.DRAFT；AIDecisionEngine/
 *      ExecutionEngine 模块求值+实例化）。union mock 已从 W28/W29 三文件摘除。
 *   ② ConfigEditor 笔误根修锁：module-system.tsx YYC3ModuleConfigEditor layer 分支
 *      原引用未绑定标识符 `module`（应为 moduleDef——笔误级，vitest 运行时塌缩 CJS
 *      shim 对象恒无 layer 值）→ W29 死臂。W30 源修 `module.layer`→`moduleDef.layer`
 *      ——锁 YU 滑杆臂（YAN 臂在 w29-logic-core 已反转活臂）+ CLOUD 端点臂（端点输入
 *      渲染+onChange 落盘）+ 非 CLOUD 无端点输入。
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-13
 * @updated 2026-12-13
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, w30, enum-debt, config-editor, lock
 */
import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import React from 'react';

/* uuid/crypto-js 均未入 ai 包依赖（bare import 虚拟桩塌缩同 STUB_ID）——
 * 单厂双形态供给唯一注册（v4 具名 + default CryptoJS；多键 vi.mock 同 id
 * 互覆后厂赢——W26 三度实证 W29 复用：只注册一厂，uuid/crypto-js 双
 * specifier 同塌缩共用），确定性假 uuid 使 ID 断言可锚 */
const uuidState = vi.hoisted(() => ({ seq: 0 }));
vi.mock('crypto-js', () => ({
  v4: () => `uuid-${String(++uuidState.seq).padStart(4, '0')}`,
  default: {
    SHA256: (data: string) => ({ toString: () => `sha(${data})` }),
    lib: { WordArray: { random: () => ({ toString: () => 'random-enc-key' }) } },
  },
}));

// 真枚举直入（无任何 types/index mock——W30 债清零后的纯净路径）
import {
  DecisionStatus,
  DecisionType,
  DecisionTrigger,
  ImpactLevel,
  RiskLevel,
  ExecutionType,
  ExecutionStatus,
  NotificationType,
  Priority,
  ContractStatus,
  PartyRole,
  ContractCategory,
  TermType,
  ConditionType,
  LogicalOperator,
} from '../types/index.js';
import { AIDecisionEngine } from '../ai/AIDecisionEngine';
import { ExecutionEngine } from '../automation/ExecutionEngine';
import { ContractManager } from '../core/ContractManager';
import { YYC3ModuleConfigEditor } from '../core/module-system';

// 声音链服务层 mock 约束维持：本文件不触碰任何语音链面。

describe('W30 ghost enum 债清零锁（真实现值逐位）', () => {
  it('15 枚举真值锁：W28 决策执行集 + W29 合约集成员值逐位一致（mock 语义=真实现）', () => {
    // W28 决策/执行集
    expect({ ...DecisionStatus }).toEqual({ PENDING: 'pending', RESOLVED: 'resolved', ESCALATED: 'escalated' });
    expect({ ...ImpactLevel }).toEqual({ MINIMAL: 'minimal', LOW: 'low', MODERATE: 'moderate', HIGH: 'high', CRITICAL: 'critical' });
    expect({ ...RiskLevel }).toEqual({ LOW: 'low', MEDIUM: 'medium', HIGH: 'high', CRITICAL: 'critical' });
    expect({ ...ExecutionType }).toEqual({
      AUTOMATED_PAYMENT: 'automated_payment',
      DIGITAL_SIGNATURE: 'digital_signature',
      DOCUMENT_VERIFICATION: 'document_verification',
      NOTIFICATION: 'notification',
      API_CALL: 'api_call',
      SMART_CONTRACT_UPDATE: 'smart_contract_update',
    });
    expect({ ...ExecutionStatus }).toEqual({ PENDING: 'pending', RUNNING: 'running', COMPLETED: 'completed', FAILED: 'failed' });
    expect({ ...NotificationType }).toEqual({ DEADLINE_APPROACHING: 'deadline_approaching' });
    expect({ ...Priority }).toEqual({ LOW: 'low', MEDIUM: 'medium', HIGH: 'high', URGENT: 'urgent' });
    // W29 合约集
    expect({ ...ContractStatus }).toEqual({
      DRAFT: 'draft', PENDING_SIGNATURE: 'pending_signature', ACTIVE: 'active',
      SUSPENDED: 'suspended', COMPLETED: 'completed', TERMINATED: 'terminated',
    });
    expect({ ...PartyRole }).toEqual({ PRIMARY: 'primary', SECONDARY: 'secondary', ARBITRATOR: 'arbitrator', OBSERVER: 'observer' });
    expect({ ...ContractCategory }).toEqual({ SERVICE_AGREEMENT: 'service_agreement', JOINT_VENTURE: 'joint_venture', NDA: 'nda', SUPPLY_CHAIN: 'supply_chain' });
    expect({ ...TermType }).toEqual({ DELIVERABLE: 'deliverable', PAYMENT: 'payment', TIMELINE: 'timeline', PENALTY: 'penalty' });
    expect({ ...ConditionType }).toEqual({ DEADLINE: 'deadline', APPROVAL: 'approval', MILESTONE: 'milestone', THRESHOLD: 'threshold', AUTOMATED: 'automated' });
    expect({ ...LogicalOperator }).toEqual({ AND: 'and', OR: 'or', NOT: 'not' });
    expect({ ...DecisionType }).toEqual({ DEADLINE_EXTENSION: 'deadline_extension', CONTRACT_RENEWAL: 'contract_renewal', PENALTY: 'penalty' });
    expect({ ...DecisionTrigger }).toEqual({ EXCEPTION: 'exception', MANUAL: 'manual', SCHEDULED: 'scheduled' });
  });

  it('引擎真链集成锁：ContractManager.createContract 走真 ContractStatus.DRAFT（mock 摘除后运行时值接线 intact）', async () => {
    const mgr = new ContractManager();
    const contract = await mgr.createContract(
      'W30 债清零验证合约',
      '真枚举直入集成臂',
      ContractCategory.SERVICE_AGREEMENT,
      'creator-w30',
      PartyRole.PRIMARY,
    );
    expect(contract.status).toBe('draft'); // ContractStatus.DRAFT 真值
    expect(contract.metadata.category).toBe('service_agreement'); // ContractCategory.SERVICE_AGREEMENT 真值
    expect(contract.parties[0].role).toBe('primary'); // PartyRole.PRIMARY 真值
    expect(contract.id).toBe('uuid-0001'); // 确定性假 uuid（padStart 4 位）
  });

  it('三引擎模块求值+实例化锁（AIDecisionEngine/ExecutionEngine 真枚举导入链全程无 mock）', () => {
    const decision = new AIDecisionEngine();
    const execution = new ExecutionEngine();
    expect(decision).toBeDefined();
    expect(execution).toBeDefined();
    // 风险权重表（构造期真枚举邻接面）可查——模块求值完整
    expect((decision as unknown as { modelWeights: Map<string, number> }).modelWeights.size).toBe(5);
  });
});

describe('W30 ConfigEditor 笔误根修锁（module→moduleDef）', () => {
  it('YU 层模块 → 置信度滑杆臂渲染 + 调节回调落盘（moduleDef.layer 分支真臂）', () => {
    const onConfigChange = vi.fn();
    const { container } = render(
      <YYC3ModuleConfigEditor moduleId="yyc3-yu-nlp-analyzer" onConfigChange={onConfigChange} />,
    );
    // YU 层徽章
    expect(container.textContent).toContain('yu层');
    // YAN||YU 分支真臂：滑杆渲染
    const range = container.querySelector('input[type="range"]') as HTMLInputElement;
    expect(range).toBeTruthy();
    expect(range.value).toBe('0.7'); // 缺省 confidenceThreshold 0.7
    fireEvent.change(range, { target: { value: '0.4' } });
    expect(onConfigChange).toHaveBeenCalledWith(expect.objectContaining({ confidenceThreshold: 0.4 }));
    // 非 CLOUD 层无端点输入
    expect(container.querySelector('input[type="text"]')).toBeNull();
  });

  it('CLOUD 层模块 → API 端点输入臂渲染 + onChange 落盘（第三架构层分支真臂）', () => {
    const onConfigChange = vi.fn();
    const { container } = render(
      <YYC3ModuleConfigEditor moduleId="yyc3-cloud-api-client" onConfigChange={onConfigChange} />,
    );
    expect(container.textContent).toContain('cloud层');
    const endpoint = container.querySelector('input[type="text"]') as HTMLInputElement;
    expect(endpoint).toBeTruthy();
    // CLOUD 层无滑杆（YAN/YU 分支假臂）
    expect(container.querySelector('input[type="range"]')).toBeNull();
    fireEvent.change(endpoint, { target: { value: 'https://api.yyc3.top' } });
    expect(onConfigChange).toHaveBeenCalledWith(
      expect.objectContaining({ apiEndpoint: 'https://api.yyc3.top' }),
    );
  });
});
