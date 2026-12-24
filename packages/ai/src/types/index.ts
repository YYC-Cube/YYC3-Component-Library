/**
 * @file 核心类型定义
 * @description 定义项目中使用的共享数据类型
 * @module types
 * @author YYC
 * @version 1.0.0
 * @created 2024-10-15
 */

// 基础响应类型
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// 分页参数
export interface PaginationParams {
  page: number;
  pageSize: number;
}

// 分页响应
export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
}

// 用户信息类型
export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'user' | 'guest';
  createdAt: string;
  updatedAt: string;
}

// 工具功能类型
export interface Tool {
  id: string;
  name: string;
  category: string;
  description: string;
  icon: string;
  priority: 'high' | 'medium' | 'low';
  complexity: 'simple' | 'medium' | 'complex';
  isImplemented: boolean;
  isAIEnhanced: boolean;
}

// 功能分类类型
export interface ToolCategory {
  id: string;
  name: string;
  description: string;
  count: number;
  tools: Tool[];
}

// ============================================================
// 枚举定义源修（批次③W30 · 2026-12-13 · ghost enum 债清零）
// AIDecisionEngine/ExecutionEngine/ContractManager/examples 以运行时值
// 身份导入以下枚举，types/index.ts 此前仅接口（全仓无 enum 定义）→
// 值恒 undefined（W28 登记 ghost enum 债，W28-W29 三波以 union mock
// 维持）。本波按 T-bug-14 补装先例源修真实现：成员集与字符串值
// 以 W28/W29 三测试文件 ghost mock 的既定语义锚定（三轮绿验证），
// 非臆造行为——mock 移除后引擎行为与 mock 供给值逐位一致。
// ============================================================

// 决策状态（AIDecisionEngine）
export enum DecisionStatus {
  PENDING = 'pending',
  RESOLVED = 'resolved',
  ESCALATED = 'escalated',
}

// 决策类型（examples/basic-usage）
export enum DecisionType {
  DEADLINE_EXTENSION = 'deadline_extension',
  CONTRACT_RENEWAL = 'contract_renewal',
  PENALTY = 'penalty',
}

// 决策触发源（examples/basic-usage）
export enum DecisionTrigger {
  EXCEPTION = 'exception',
  MANUAL = 'manual',
  SCHEDULED = 'scheduled',
}

// 影响级别（AIDecisionEngine 评分映射键）
export enum ImpactLevel {
  MINIMAL = 'minimal',
  LOW = 'low',
  MODERATE = 'moderate',
  HIGH = 'high',
  CRITICAL = 'critical',
}

// 风险级别（AIDecisionEngine 风险因子）
export enum RiskLevel {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

// 执行类型（ExecutionEngine 六型分派 switch）
export enum ExecutionType {
  AUTOMATED_PAYMENT = 'automated_payment',
  DIGITAL_SIGNATURE = 'digital_signature',
  DOCUMENT_VERIFICATION = 'document_verification',
  NOTIFICATION = 'notification',
  API_CALL = 'api_call',
  SMART_CONTRACT_UPDATE = 'smart_contract_update',
}

// 执行状态（ExecutionEvent 生命周期）
export enum ExecutionStatus {
  PENDING = 'pending',
  RUNNING = 'running',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

// 通知类型（ExecutionEngine 到期通知）
export enum NotificationType {
  DEADLINE_APPROACHING = 'deadline_approaching',
}

// 优先级（ExecutionEngine 通知优先级）
export enum Priority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  URGENT = 'urgent',
}

// 合同状态（ContractManager 全生命周期）
export enum ContractStatus {
  DRAFT = 'draft',
  PENDING_SIGNATURE = 'pending_signature',
  ACTIVE = 'active',
  SUSPENDED = 'suspended',
  COMPLETED = 'completed',
  TERMINATED = 'terminated',
}

// 参与方角色（examples 合同参与方）
export enum PartyRole {
  PRIMARY = 'primary',
  SECONDARY = 'secondary',
  ARBITRATOR = 'arbitrator',
  OBSERVER = 'observer',
}

// 合同类别（examples/basic-usage）
export enum ContractCategory {
  SERVICE_AGREEMENT = 'service_agreement',
  JOINT_VENTURE = 'joint_venture',
  NDA = 'nda',
  SUPPLY_CHAIN = 'supply_chain',
}

// 合同条款类型（examples 条款）
export enum TermType {
  DELIVERABLE = 'deliverable',
  PAYMENT = 'payment',
  TIMELINE = 'timeline',
  PENALTY = 'penalty',
}

// 条件类型（examples 合同条件）
export enum ConditionType {
  DEADLINE = 'deadline',
  APPROVAL = 'approval',
  MILESTONE = 'milestone',
  THRESHOLD = 'threshold',
  AUTOMATED = 'automated',
}

// 逻辑运算符（examples 条件组合）
export enum LogicalOperator {
  AND = 'and',
  OR = 'or',
  NOT = 'not',
}