/**
 * @file w29-examples.test.ts
 * @description 批次③W29 波长臂三——examples 三件 351S（basic-usage/multi-claude-usage/
 *   complete-multi-claude-demo）+ user-multi-claude-interaction 直驱。
 * 结构债登记（W28 同族三度实证四度锁）：multi-claude-usage 与 complete-multi-claude-demo
 *   以值身份从 '../index.js' 导入 IntelligentCollaborationContract——包入口 index.ts 为
 *   `export {}` 空桶（包入口暂无导出·技术债登记在案），具名导入恒断——两示例文件按
 *   W26/W28 union mock 手法以 Facade ICC 承接（真 ClaudeCoordinator+真 ContractManager
 *   委派，仅承接缺失的入口聚合层，示例自身代码全真跑）。basic-usage 与
 *   user-multi-claude-interaction 无断链全真跑。
 * 手法：vi.useFakeTimers + advanceTimersByTimeAsync 边推进边await（示例内 1s~15s 真实
 *   等待全压缩）；ghost enum 全集（W28 决策执行集+合约枚举集）importActual spread 合成。
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-13
 * @updated 2026-12-13
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, w29, examples, multi-claude, contract, timers
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

/* ── ghost enum 全集（全仓无定义——W28 集 + W29 合约集 union 合成）─── */
const ghost = vi.hoisted(() => ({
  // W28 决策/执行集
  DecisionStatus: { PENDING: 'pending', RESOLVED: 'resolved', ESCALATED: 'escalated' },
  ImpactLevel: { MINIMAL: 'minimal', LOW: 'low', MODERATE: 'moderate', HIGH: 'high', CRITICAL: 'critical' },
  RiskLevel: { LOW: 'low', MEDIUM: 'medium', HIGH: 'high', CRITICAL: 'critical' },
  ExecutionType: {
    AUTOMATED_PAYMENT: 'automated_payment',
    DIGITAL_SIGNATURE: 'digital_signature',
    DOCUMENT_VERIFICATION: 'document_verification',
    NOTIFICATION: 'notification',
    API_CALL: 'api_call',
    SMART_CONTRACT_UPDATE: 'smart_contract_update'
  },
  ExecutionStatus: { PENDING: 'pending', RUNNING: 'running', COMPLETED: 'completed', FAILED: 'failed' },
  NotificationType: { DEADLINE_APPROACHING: 'deadline_approaching' },
  Priority: { LOW: 'low', MEDIUM: 'medium', HIGH: 'high', URGENT: 'urgent' },
  // W29 合约集
  ContractStatus: {
    DRAFT: 'draft', PENDING_SIGNATURE: 'pending_signature', ACTIVE: 'active',
    SUSPENDED: 'suspended', COMPLETED: 'completed', TERMINATED: 'terminated',
  },
  PartyRole: { PRIMARY: 'primary', SECONDARY: 'secondary', ARBITRATOR: 'arbitrator', OBSERVER: 'observer' },
  ContractCategory: { SERVICE_AGREEMENT: 'service_agreement', JOINT_VENTURE: 'joint_venture', NDA: 'nda', SUPPLY_CHAIN: 'supply_chain' },
  TermType: { DELIVERABLE: 'deliverable', PAYMENT: 'payment', TIMELINE: 'timeline', PENALTY: 'penalty' },
  ConditionType: { DEADLINE: 'deadline', APPROVAL: 'approval', MILESTONE: 'milestone', THRESHOLD: 'threshold', AUTOMATED: 'automated' },
  LogicalOperator: { AND: 'and', OR: 'or', NOT: 'not' },
  DecisionType: { DEADLINE_EXTENSION: 'deadline_extension', CONTRACT_RENEWAL: 'contract_renewal', PENALTY: 'penalty' },
  DecisionTrigger: { EXCEPTION: 'exception', MANUAL: 'manual', SCHEDULED: 'scheduled' },
}));

vi.mock('../types/index.js', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return { ...actual, ...ghost };
});

/* uuid/crypto-js 断链 union 塌缩唯一 STUB_ID——单厂双形态供给（W26 三度实证 W29 复用） */
const uuidState = vi.hoisted(() => ({ seq: 0 }));
vi.mock('crypto-js', () => ({
  v4: () => `uuid-${String(++uuidState.seq).padStart(4, '0')}`,
  default: {
    SHA256: (data: string) => ({ toString: () => `sha(${data})` }),
    lib: { WordArray: { random: () => ({ toString: () => 'random-enc-key' }) } },
  },
}));

/* index.ts 空桶（export {}）——Facade ICC 承接（真协调器+真合约管理器委派） */
vi.mock('../index.js', async () => {
  const { ClaudeCoordinator } = await import('../multi-claude/ClaudeCoordinator.js');
  const { ContractManager } = await import('../core/ContractManager.js');
  return {
    IntelligentCollaborationContract: class FacadeICC {
      coordinator = new ClaudeCoordinator();
      contractManager = new ContractManager();
      multiClaudeEnabled: boolean;
      constructor(_config?: unknown, multiClaudeEnabled = false) {
        this.multiClaudeEnabled = multiClaudeEnabled;
      }
      async start() {
        return this;
      }
      async getClaudeCoordinator() {
        return this.coordinator;
      }
      getContractManager() {
        return this.contractManager;
      }
    },
  };
});

import { basicUsageExample, advancedFeaturesExample } from '../examples/basic-usage.js';
import { multiClaudeExample, multiClaudeWorkflowExample } from '../examples/multi-claude-usage.js';
import { completeMultiClaudeDemo } from '../examples/complete-multi-claude-demo.js';
import { userMultiClaudeInteractionExample, realTimeInteractionDemo } from '../examples/user-multi-claude-interaction.js';

let logs: string[];
const drain = async (fn: () => Promise<unknown>, drainMs: number) => {
  const pending = fn();
  let advanced = 0;
  while (advanced < drainMs) {
    await vi.advanceTimersByTimeAsync(500);
    advanced += 500;
  }
  await pending;
  // 冲刷尾程调度（任务完成/报告/故障恢复 setTimeout 链）
  await vi.advanceTimersByTimeAsync(9000);
};

beforeEach(() => {
  uuidState.seq = 0;
  logs = [];
  vi.useFakeTimers();
  vi.spyOn(console, 'log').mockImplementation((...args: unknown[]) => {
    logs.push(args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' '));
  });
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
    logs.push(`[error] ${args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ')}`);
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('w29 examples basic-usage（真链全跑）', () => {
  it('basicUsageExample：合约创建→多方→条款→签署→监控→决策→支付执行→审计→决策史全链', async () => {
    await drain(() => basicUsageExample(), 6000);
    const text = logs.join('\n');
    expect(text).toContain('=== 智能协同合约基本使用示例 ===');
    expect(text).toContain('合约创建成功: ');
    expect(text).toContain('协作方数量: 3');
    expect(text).toContain('条款数量: 2');
    // 行为锁：示例仅签署 party_a/party_b 两方（仲裁方未签）→ 未全员签署恒 DRAFT
    expect(text).toContain('合约状态: draft');
    expect(text).toContain('签署方数量: 2');
    expect(text).toContain('决策创建成功');
    expect(text).toContain('AI推荐');
    expect(text).toContain('总执行次数');
    expect(text).toContain('总审计记录');
    expect(text).toContain('AI决策历史');
    expect(text).toContain('=== 示例执行完成 ==='); // 5s 清理臂已冲刷
  });

  it('advancedFeaturesExample：供应链多方协议+webhook 注册+监控启动', async () => {
    await advancedFeaturesExample();
    const text = logs.join('\n');
    expect(text).toContain('=== 高级功能示例 ===');
    expect(text).toContain('供应链合约创建完成，包含 5 个协作方');
    expect(text).toContain('高级功能示例执行完成');
  });
});

describe('w29 examples multi-claude-usage（Facade ICC 承接）', () => {
  it('multiClaudeExample：四实例注册→合约→四类任务分配→完成回填→报告→导出→故障处理', async () => {
    await drain(() => multiClaudeExample(), 1000);
    const text = logs.join('\n');
    expect(text).toContain('=== 多Claude协作示例 ===');
    expect(text).toContain('已注册 4 个Claude实例');
    expect(text).toContain('合约创建成功: ');
    expect(text).toContain('风险评估任务已分配');
    expect(text).toContain('质量控制任务已分配');
    expect(text).toContain('监控设置任务已分配');
    expect(text).toContain('重要决策任务已分配');
    // 尾程 setTimeout 链（2-7s）冲刷
    expect(text).toContain('风险评估任务完成');
    expect(text).toContain('数据导出完成');
    expect(text).toContain('故障处理完成，任务已重新分配');
  });

  it('multiClaudeWorkflowExample：五人团队→项目合约→五步工作流→完成统计', async () => {
    await drain(() => multiClaudeWorkflowExample(), 6000);
    const text = logs.join('\n');
    expect(text).toContain('=== 多Claude工作流示例 ===');
    expect(text).toContain('开发团队组建完成: 5 个成员');
    expect(text).toContain('项目启动: ');
    expect(text).toContain('执行步骤: 需求分析');
    expect(text).toContain('执行步骤: 部署监控');
    expect(text).toContain('🎉 工作流执行完成');
    expect(text).toContain('最终统计');
  });
});

describe('w29 examples complete-multi-claude-demo（Facade ICC 承接）', () => {
  it('completeMultiClaudeDemo：拟人化五员→注册→合约→三阶段工作流→监控→故障恢复→总结报告', async () => {
    await drain(() => completeMultiClaudeDemo(), 17000);
    const text = logs.join('\n');
    expect(text).toContain('多Claude完整演示');
    expect(text).toContain('张老师');
    expect(text).toContain('已注册 (');
    expect(text).toContain('合约创建成功: ');
    expect(text).toContain('阶段:');
    expect(text).toContain('启动实时监控');
    expect(text).toContain('模拟Claude实例故障');
    expect(text).toContain('系统自动故障恢复完成');
    expect(text).toContain('项目完成总结报告');
  });
});

describe('w29 examples user-multi-claude-interaction（真链全跑）', () => {
  it('userMultiClaudeInteractionExample：拟人化身份→交互会话→三问三答→三模式切换→统计→导出', async () => {
    // hub.sendMessage 内嵌随机 0.5-2.5s 延迟——大水位推进
    await drain(() => userMultiClaudeInteractionExample(), 30000);
    const text = logs.join('\n');
    expect(text).toContain('用户与多Claude交互演示');
    expect(text).toContain('会话创建成功');
    expect(text).toContain('用户提问1: 技术选型决策');
    expect(text).toContain('用户提问2: 用户体验设计');
    expect(text).toContain('切换到专家模式');
    expect(text).toContain('切换到竞争模式');
    expect(text).toContain('竞争方案排名');
    expect(text).toContain('交互统计报告');
    expect(text).toContain('所有会话已结束');
    expect(text).toContain('交互数据导出完成');
  });

  it('realTimeInteractionDemo：实时交互演示全链', async () => {
    await drain(() => realTimeInteractionDemo(), 30000);
    expect(logs.join('\n').length).toBeGreaterThan(200);
  });
});
