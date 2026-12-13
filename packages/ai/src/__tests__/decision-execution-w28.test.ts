/**
 * 批次③W28 波长——决策/执行引擎矿区（AIDecisionEngine 258S + ExecutionEngine 201S 双 0% 面深驱）
 *
 * **结构性断链登记**：四文件（AIDecisionEngine/ExecutionEngine/ContractManager/examples/basic-usage）
 * 以运行时值身份从 '../types/index.js' 导入 DecisionStatus/ImpactLevel/RiskLevel/ExecutionType/
 * ExecutionStatus/NotificationType/Priority——全仓无任何 enum 定义（types/index.ts 仅接口），
 * 虚拟桩供给下具名导入恒 undefined，调用即 TypeError 崩（与 W25 五件 ghost 同族根因、W23 先例）。
 * 本测单厂 union mock 供给幽灵枚举（importActual spread + 静态全量逐名列出定版，vi.hoisted 防 TDZ）
 * ——结构性债维持登记不源修（types/index.ts 为共享面，臆造枚举成员值即发明行为）。
 *
 * **真 bug 根修+锁**：ExecutionEngine.registerWebhookCallback(eventType, cb) 原实现丢弃 eventType
 * （Map<id, callback>）——任意类型事件触发全部回调，类型过滤语义失效。改存 {eventType, callback}
 * 触发时过滤（本文件 webhookFilter 锁）。
 *
 * **结构死臂登记**：AIDecisionEngine 自动决策臂（confidence > 0.85）——置信度 = score/100 ×
 * dataQuality(常量均值 ≤0.8167) × (1-risk×0.3)(≤0.94) × 0.94，上限 ≈0.72 < 0.85 阈值 →
 * 自动执行/ESCALATED/processConsensus 链运行时不可达（上限探针锁）。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// 幽灵枚举供给（全仓无定义——运行时值身份导入恒 undefined）
const ghost = vi.hoisted(() => ({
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
  Priority: { LOW: 'low', MEDIUM: 'medium', HIGH: 'high', URGENT: 'urgent' }
}))

vi.mock('../types/index.js', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return { ...actual, ...ghost }
})

// uuid 未入依赖（bare import 虚拟桩塌缩 v4 undefined）——确定性假 uuid（vi.hoisted 防 TDZ）
const uuidState = vi.hoisted(() => ({ seq: 0 }))
vi.mock('uuid', () => ({
  v4: () => `uuid-${String(++uuidState.seq).padStart(4, '0')}`
}))

import { AIDecisionEngine } from '../ai/AIDecisionEngine'
import { ExecutionEngine } from '../automation/ExecutionEngine'

const { DecisionStatus, ImpactLevel, RiskLevel, ExecutionType, ExecutionStatus } = ghost

// ---------- 夹具 ----------

function makeOption(over: Record<string, unknown> = {}) {
  return {
    id: 'opt-1',
    title: '立即执行',
    impact: ImpactLevel.HIGH,
    consequences: [],
    dataPoints: [{ relevance: 0.9 }],
    action: vi.fn(),
    ...over
  }
}

function makeParty(over: Record<string, unknown> = {}) {
  return {
    id: 'p1',
    name: '甲方',
    role: 'primary',
    reputation: 90,
    joinedAt: new Date(Date.now() - 90 * 24 * 3600 * 1000),
    lastActive: new Date(),
    ...over
  }
}

function makeContract(over: Record<string, unknown> = {}) {
  return {
    id: 'ct-1',
    terms: [],
    parties: [makeParty()],
    ...over
  }
}

// ---------- AIDecisionEngine ----------

describe('ai AIDecisionEngine', () => {
  let engine: AIDecisionEngine

  beforeEach(() => {
    engine = new AIDecisionEngine()
  })

  it('createDecision：落历史置 PENDING + AI 推荐指向最优选项（无自动执行）', async () => {
    const strong = makeOption({ id: 'opt-strong', impact: ImpactLevel.CRITICAL })
    const weak = makeOption({ id: 'opt-weak', impact: ImpactLevel.MINIMAL, title: '暂缓' })
    const decision = await engine.createDecision(
      'contract_renewal' as never,
      { type: 'manual' } as never,
      { contractId: 'ct-1' },
      [weak, strong],
      makeContract(),
      'user-1'
    )
    expect(decision.status).toBe(DecisionStatus.PENDING)
    expect(decision.createdBy).toBe('user-1')
    expect(decision.aiRecommendation!.recommendedOption).toBe('opt-strong')
    expect(decision.aiRecommendation!.reasoning).toContain('立即执行')
    expect(decision.aiRecommendation!.reasoning).toContain('影响')
    expect(decision.selectedOption).toBeUndefined()
    // 支持数据四型（无历史 → historical 缺席）
    expect(decision.aiRecommendation!.supportingData.map((d: { type: string }) => d.type)).toEqual([
      'contract_state',
      'party_data',
      'risk_assessment'
    ])
    expect(decision.aiRecommendation!.riskAssessment.overallRisk).toBe(RiskLevel.LOW)
  })

  it('风险评估臂：低信誉 HIGH + 逾期 timeline MEDIUM + 多条款复杂度 MEDIUM → 缓解策略去重', async () => {
    const contract = makeContract({
      parties: [makeParty({ reputation: 40 })],
      terms: [
        {
          id: 't1',
          title: '交付',
          type: 'timeline',
          status: 'active',
          value: { deadline: new Date(Date.now() - 24 * 3600 * 1000).toISOString() },
          conditions: []
        },
        ...Array.from({ length: 21 }, (_, i) => ({
          id: `filler-${i}`,
          title: `条款${i}`,
          type: 'deliverable',
          status: 'active',
          value: {},
          conditions: []
        }))
      ]
    })
    const decision = await engine.createDecision(
      'penalty' as never,
      { type: 'auto' } as never,
      { complexity: 'high', deadline: new Date().toISOString() },
      [makeOption()],
      contract,
      'user-2'
    )
    const ra = decision.aiRecommendation!.riskAssessment
    const types = ra.riskFactors.map((f: { type: string }) => f.type)
    expect(types).toContain('reputation_risk')
    expect(types).toContain('timeline_risk')
    expect(types).toContain('complexity_risk')
    // **结构死臂甄别登记**：overallRisk = Σ(level×weight)/Σweight，三因子上限
    // (0.8×0.3+0.5×0.25+0.5×0.2)/0.75 = 0.62 → CRITICAL 档（≥0.8）结构性不可达
    expect(ra.overallRisk).toBe(RiskLevel.HIGH)
    expect(ra.mitigation).toEqual(expect.arrayContaining(['增加额外的验证步骤', '重新评估时间安排', '分阶段执行']))
    // mitigation 去重（同类型多因子只留一份）
    expect(new Set(ra.mitigation).size).toBe(ra.mitigation.length)
  })

  it('自动决策臂结构性死臂上限探针：满配合约置信度仍 <0.85 → 恒 PENDING', async () => {
    // 满配：CRITICAL 影响/零后果/全完成条款/满誉新近协作方——置信度上限 ≈0.72
    const contract = makeContract({
      terms: [
        { id: 't-done', title: '完成', type: 'deliverable', status: 'completed', value: {}, conditions: [] }
      ],
      parties: [makeParty({ reputation: 100, lastActive: new Date() })]
    })
    const best = makeOption({ id: 'opt-best', impact: ImpactLevel.CRITICAL, consequences: [] })
    const decision = await engine.createDecision(
      'contract_renewal' as never,
      { type: 'manual' } as never,
      {},
      [best],
      contract,
      'user-3'
    )
    expect(decision.aiRecommendation!.confidence).toBeLessThan(0.85)
    expect(decision.status).toBe(DecisionStatus.PENDING)
    expect(best.action).not.toHaveBeenCalled()
  })

  it('历史数据点结构性不可达甄别：getHistoricalData 仅统计 RESOLVED——RESOLVED 死臂 → historical 恒缺席', async () => {
    const contract = makeContract()
    const opts = [makeOption()]
    const d1 = await engine.createDecision('renewal' as never, { type: 'manual' } as never, { contractId: 'ct-A' }, opts, contract, 'u1')
    const d2 = await engine.createDecision('renewal' as never, { type: 'manual' } as never, { contractId: 'ct-B' }, opts, contract, 'u2')
    expect(d1.status).toBe(DecisionStatus.PENDING)
    // 语义锁：同型历史决策已存在但恒 PENDING → historical 数据点与 reasoning 历史支撑永不出现
    expect(d2.aiRecommendation!.supportingData.map((d: { type: string }) => d.type)).not.toContain('historical')
    expect(d2.aiRecommendation!.reasoning).not.toContain('历史决策')
  })

  it('getDecisionHistory contractId/partyId 双过滤', async () => {
    const contractA = makeContract({ id: 'ct-A' })
    const contractB = makeContract({ id: 'ct-B' })
    await engine.createDecision('t1' as never, { type: 'manual' } as never, { contractId: 'ct-A' }, [makeOption()], contractA, 'alice')
    await engine.createDecision('t1' as never, { type: 'manual' } as never, { contractId: 'ct-B' }, [makeOption()], contractB, 'bob')
    expect(engine.getDecisionHistory('ct-A')).toHaveLength(1)
    expect(engine.getDecisionHistory('ct-A')[0].createdBy).toBe('alice')
    expect(engine.getDecisionHistory(undefined, 'bob')).toHaveLength(1)
    expect(engine.getDecisionHistory('ct-ghost')).toHaveLength(0)
    expect(engine.getDecisionHistory()).toHaveLength(2)
  })

  it('updateModelWeights 合法写入/越界忽略；getModelPerformance 聚合与权重导出', async () => {
    await engine.createDecision('t' as never, { type: 'manual' } as never, {}, [makeOption()], makeContract(), 'u')
    engine.updateModelWeights({ reputation_risk: 0.5, bad_weight: 1.5, negative: -1 })
    const perf = engine.getModelPerformance()
    expect(perf.totalDecisions).toBe(1)
    expect(perf.recentDecisions).toBe(1)
    expect(perf.autoDecisions).toBe(0)
    expect(perf.escalatedDecisions).toBe(0)
    expect(perf.averageConfidence).toBeGreaterThan(0)
    expect(perf.modelWeights.reputation_risk).toBe(0.5)
    expect(perf.modelWeights.negative).toBeUndefined()

    // 空历史 averageConfidence 0
    expect(new AIDecisionEngine().getModelPerformance().averageConfidence).toBe(0)
  })
})

// ---------- ExecutionEngine ----------

describe('automation ExecutionEngine', () => {
  let engine: ExecutionEngine
  let consoleSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    vi.useFakeTimers()
    engine = new ExecutionEngine()
    consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  async function flush<T>(promise: Promise<T>): Promise<T> {
    await vi.advanceTimersByTimeAsync(120000)
    return await promise
  }

  it('createExecutionEvent 入队 + webhookFilter 真 bug 锁：eventType 过滤语义（修复前任意类型全触）', async () => {
    const cbDoc = vi.fn()
    const cbPay = vi.fn()
    const docId = engine.registerWebhookCallback(ExecutionType.DOCUMENT_VERIFICATION, cbDoc)
    engine.registerWebhookCallback(ExecutionType.AUTOMATED_PAYMENT, cbPay)

    const ev = await engine.triggerExecution('ct-1', 't-1', ExecutionType.DOCUMENT_VERIFICATION, 'system', {
      conditionId: 'c1',
      verified: true
    })
    expect(ev.status).toBe(ExecutionStatus.COMPLETED)
    expect(ev.output).toMatchObject({ conditionId: 'c1', verified: true, verifiedBy: 'system' })
    expect(cbDoc).toHaveBeenCalledTimes(1)
    expect(cbDoc.mock.calls[0][0].id).toBe(ev.id)
    // 修复锁：AUTOMATED_PAYMENT 回调不接收 DOCUMENT_VERIFICATION 事件（原实现恒误触）
    expect(cbPay).not.toHaveBeenCalled()

    // 二次触发另一类型（支付链含 2s 模拟 → 假计时器快进）+ 注销后不触
    const ev2 = await flush(
      engine.triggerExecution('ct-1', 't-2', ExecutionType.AUTOMATED_PAYMENT, 'system', {
        recipient: '甲方',
        amount: 100,
        currency: 'CNY'
      })
    )
    expect(cbPay).toHaveBeenCalledTimes(1)
    expect(cbPay.mock.calls[0][0].id).toBe(ev2.id)
    expect(cbDoc).toHaveBeenCalledTimes(1)

    engine.unregisterWebhookCallback(docId)
    await engine.triggerExecution('ct-1', 't-3', ExecutionType.DOCUMENT_VERIFICATION, 'system', { conditionId: 'c2', verified: false })
    expect(cbDoc).toHaveBeenCalledTimes(1)
  })

  it('webhook 回调抛错隔离（同类型其余回调仍触）', async () => {
    const boom = vi.fn(() => {
      throw new Error('cb crash')
    })
    const fine = vi.fn()
    engine.registerWebhookCallback(ExecutionType.NOTIFICATION, boom)
    engine.registerWebhookCallback(ExecutionType.NOTIFICATION, fine)
    await engine.triggerExecution('ct-1', 't-1', ExecutionType.NOTIFICATION, 'system', { action: 'mark_failed', reason: 'x' })
    expect(boom).toHaveBeenCalledTimes(1)
    expect(fine).toHaveBeenCalledTimes(1)
  })

  it('六执行类型逐驱 + 未知类型 FAILED', async () => {
    const sig = await engine.triggerExecution('ct-1', 't-1', ExecutionType.DIGITAL_SIGNATURE, 'system', {
      documentId: 'doc-1',
      signerId: 'u1',
      signatureData: 'sig'
    })
    expect(sig.output).toMatchObject({ signedAt: expect.anything(), verified: true })
    expect(sig.output.signatureHash).toBeTruthy()

    const upd = await engine.triggerExecution('ct-1', 't-2', ExecutionType.SMART_CONTRACT_UPDATE, 'system', {
      contractId: 'ct-1',
      updates: { amount: 2 }
    })
    expect(upd.output).toMatchObject({ version: 'updated', contractId: 'ct-1' })

    const pay = engine.triggerExecution('ct-1', 't-3', ExecutionType.AUTOMATED_PAYMENT, 'system', {
      recipient: '乙方',
      amount: 1,
      currency: 'USD'
    })
    const payDone = await flush(pay)
    expect(payDone.status).toBe(ExecutionStatus.COMPLETED)
    expect(payDone.output.status).toBe('completed')

    const bad = await engine.triggerExecution('ct-1', 't-4', 'mystery' as never, 'system', {})
    expect(bad.status).toBe(ExecutionStatus.FAILED)
    expect(bad.error).toBe('未知的执行类型: mystery')
  })

  it('API_CALL：fetch 成功落 statusCode/data；reject → FAILED 带 API调用失败', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ status: 200, json: async () => ({ ok: 1 }) })
    )
    const ok = await engine.triggerExecution('ct-1', 't-1', ExecutionType.API_CALL, 'system', {
      url: 'https://api.example.com/x',
      method: 'GET'
    })
    expect(ok.status).toBe(ExecutionStatus.COMPLETED)
    expect(ok.output).toMatchObject({ statusCode: 200, data: { ok: 1 } })

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('net down')))
    const bad = await engine.triggerExecution('ct-1', 't-2', ExecutionType.API_CALL, 'system', {
      url: 'https://api.example.com/y',
      method: 'POST'
    })
    expect(bad.status).toBe(ExecutionStatus.FAILED)
    expect(bad.error).toContain('API调用失败')
  })

  it('startMonitoring/stopMonitoring 计数与停测未知静默；tick 驱动 deadline 条件验证 + 事件执行', async () => {
    const condition = {
      id: 'cond-1',
      type: 'deadline',
      operator: 'and',
      parameters: { deadline: new Date(Date.now() - 3600 * 1000).toISOString() },
      verified: false
    }
    const contract = makeContract({
      id: 'ct-mon',
      terms: [
        { id: 'tm-1', title: '按时交付', type: 'milestone', status: 'active', value: {}, conditions: [condition] }
      ]
    })
    engine.startMonitoring(contract)
    expect(engine.getExecutionStats().monitoredContracts).toBe(1)
    engine.stopMonitoring('ct-ghost')

    await vi.advanceTimersByTimeAsync(60000)
    expect(condition.verified).toBe(true)
    expect(condition.verifiedBy).toBe('system')
    expect(condition.verifiedAt).toBeInstanceOf(Date)
    const history = engine.getExecutionHistory('ct-mon')
    expect(history).toHaveLength(1)
    expect(history[0].type).toBe(ExecutionType.DOCUMENT_VERIFICATION)
    expect(history[0].status).toBe(ExecutionStatus.COMPLETED)

    engine.stopMonitoring('ct-mon')
    expect(engine.getExecutionStats().monitoredContracts).toBe(0)
    engine.stopMonitoring('ct-mon')
  })

  it('阈值条件五算子 + 三指标 + 未知算子默认 false', async () => {
    const contract = makeContract({
      id: 'ct-th',
      terms: [
        { id: 'done', title: '完成件', type: 'deliverable', status: 'completed', value: {}, conditions: [] },
        { id: 'disp', title: '争议件', type: 'deliverable', status: 'disputed', value: {}, conditions: [] },
        {
          id: 'tm-gt',
          title: '大于',
          type: 'deliverable',
          status: 'active',
          value: {},
          conditions: [
            { id: 'c-gt', type: 'threshold', parameters: { metric: 'completion_rate', threshold: 0.1, operator: 'greater_than' }, verified: false }
          ]
        },
        {
          id: 'tm-lt',
          title: '小于不达',
          type: 'deliverable',
          status: 'active',
          value: {},
          conditions: [
            { id: 'c-lt', type: 'threshold', parameters: { metric: 'completion_rate', threshold: 0.1, operator: 'less_than' }, verified: false }
          ]
        },
        {
          id: 'tm-eq',
          title: '等于',
          type: 'deliverable',
          status: 'active',
          value: {},
          conditions: [
            { id: 'c-eq', type: 'threshold', parameters: { metric: 'dispute_rate', threshold: 1 / 9, operator: 'equal_to' }, verified: false }
          ]
        },
        {
          id: 'tm-ge',
          title: '大于等于',
          type: 'deliverable',
          status: 'active',
          value: {},
          conditions: [
            { id: 'c-ge', type: 'threshold', parameters: { metric: 'average_reputation', threshold: 90, operator: 'greater_than_or_equal' }, verified: false }
          ]
        },
        {
          id: 'tm-le',
          title: '小于等于',
          type: 'deliverable',
          status: 'active',
          value: {},
          conditions: [
            { id: 'c-le', type: 'threshold', parameters: { metric: 'average_reputation', threshold: 90, operator: 'less_than_or_equal' }, verified: false }
          ]
        },
        {
          id: 'tm-unk',
          title: '未知算子',
          type: 'deliverable',
          status: 'active',
          value: {},
          conditions: [
            { id: 'c-unk', type: 'threshold', parameters: { metric: 'completion_rate', threshold: 0, operator: 'weird' }, verified: false }
          ]
        },
        {
          id: 'tm-unkmetric',
          title: '未知指标',
          type: 'deliverable',
          status: 'active',
          value: {},
          conditions: [
            { id: 'c-unkmetric', type: 'threshold', parameters: { metric: 'no_such_metric', threshold: 0, operator: 'greater_than' }, verified: false }
          ]
        }
      ]
    })
    engine.startMonitoring(contract)
    await vi.advanceTimersByTimeAsync(60000)
    engine.stopMonitoring('ct-th')

    const byTerm = Object.fromEntries(contract.terms.map((t) => [t.id, t.conditions[0]?.verified]))
    expect(byTerm['tm-gt']).toBe(true) // 1/2 > 0.3
    expect(byTerm['tm-lt']).toBe(false) // 0.5 < 0.1 假
    expect(byTerm['tm-eq']).toBe(true) // 1/3 === 1/3
    expect(byTerm['tm-ge']).toBe(true) // 90 >= 90
    expect(byTerm['tm-le']).toBe(true) // 90 <= 90
    expect(byTerm['tm-unk']).toBe(false)
    expect(byTerm['tm-unkmetric']).toBe(false) // getMetricValue default 0 > 0 假
  })

  it('milestone/automated（party_activity·document_upload·external_api·未知 checkType）条件矩阵', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ status: 200, json: async () => ({ ok: 1 }) })
    )
    const contract = makeContract({
      id: 'ct-mm',
      terms: [
        { id: 'dep-done', title: '依赖完成', type: 'milestone', status: 'completed', value: {}, conditions: [] },
        { id: 'tm-ms', title: '里程碑', type: 'deliverable', status: 'active', value: {}, conditions: [
          { id: 'c-ms', type: 'milestone', parameters: { milestoneId: 'dep-done' }, verified: false }
        ] },
        { id: 'tm-ms-miss', title: '里程碑未完成', type: 'deliverable', status: 'active', value: {}, conditions: [
          { id: 'c-ms2', type: 'milestone', parameters: { milestoneId: 'dep-pending' }, verified: false }
        ] },
        { id: 'tm-act', title: '活跃度', type: 'deliverable', status: 'active', value: {}, conditions: [
          { id: 'c-act', type: 'automated', parameters: { checkType: 'party_activity', parameters: { partyId: 'p1', daysThreshold: 1 } }, verified: false }
        ] },
        { id: 'tm-act-miss', title: '活跃度未中', type: 'deliverable', status: 'active', value: {}, conditions: [
          { id: 'c-act2', type: 'automated', parameters: { checkType: 'party_activity', parameters: { partyId: 'ghost', daysThreshold: 1 } }, verified: false }
        ] },
        { id: 'tm-doc', title: '文档上传', type: 'deliverable', status: 'active', value: {}, conditions: [
          { id: 'c-doc', type: 'automated', parameters: { checkType: 'document_upload', parameters: { documentId: 'd1' } }, verified: false }
        ] },
        { id: 'tm-api', title: '外部API', type: 'deliverable', status: 'active', value: {}, conditions: [
          { id: 'c-api', type: 'automated', parameters: { checkType: 'external_api', parameters: { apiUrl: 'https://x.y', expectedResponse: { ok: 1 } } }, verified: false }
        ] },
        { id: 'tm-api-miss', title: '外部API不匹配', type: 'deliverable', status: 'active', value: {}, conditions: [
          { id: 'c-api2', type: 'automated', parameters: { checkType: 'external_api', parameters: { apiUrl: 'https://x.y', expectedResponse: { ok: 2 } } }, verified: false }
        ] },
        { id: 'tm-unk', title: '未知条件型', type: 'deliverable', status: 'active', value: {}, conditions: [
          { id: 'c-unk', type: 'mystery', parameters: {}, verified: false }
        ] },
        { id: 'tm-unkchk', title: '未知检查型', type: 'deliverable', status: 'active', value: {}, conditions: [
          { id: 'c-unkchk', type: 'automated', parameters: { checkType: 'mystery', parameters: {} }, verified: false }
        ] }
      ]
    })
    engine.startMonitoring(contract)
    await vi.advanceTimersByTimeAsync(60000)
    engine.stopMonitoring('ct-mm')

    const byTerm = Object.fromEntries(contract.terms.map((t) => [t.id, t.conditions[0]?.verified]))
    expect(byTerm['tm-ms']).toBe(true)
    expect(byTerm['tm-ms-miss']).toBe(false)
    expect(byTerm['tm-act']).toBe(true)
    expect(byTerm['tm-act-miss']).toBe(false)
    expect(byTerm['tm-doc']).toBe(false) // 简化实现恒 false
    expect(byTerm['tm-api']).toBe(true)
    expect(byTerm['tm-api-miss']).toBe(false)
    expect(byTerm['tm-unk']).toBe(false)
    expect(byTerm['tm-unkchk']).toBe(false)
  })

  it('timeline 到期通知与过期 mark_failed 事件链', async () => {
    const contract = makeContract({
      id: 'ct-dl',
      terms: [
        {
          id: 'tm-soon',
          title: '三天后到期',
          type: 'timeline',
          status: 'active',
          value: { deadline: new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString() },
          conditions: []
        },
        {
          id: 'tm-expired',
          title: '已过期',
          type: 'timeline',
          status: 'active',
          value: { deadline: new Date(Date.now() - 24 * 3600 * 1000).toISOString() },
          conditions: []
        }
      ]
    })
    engine.startMonitoring(contract)
    // tick1: checkUpcomingDeadlines 入队过期事件；tick2: processExecutionQueue 消化（队列处理先于截止检查）
    await vi.advanceTimersByTimeAsync(120000)
    engine.stopMonitoring('ct-dl')

    // 3 天后到期 → DEADLINE_APPROACHING 通知（console 出口）
    const logged = consoleSpy.mock.calls.map((c) => c.join(' ')).join('\n')
    expect(logged).toContain('创建通知: 截止时间即将到期')
    // 过期 → NOTIFICATION mark_failed 事件入队并在同 tick 执行
    const failed = engine.getExecutionHistory('ct-dl', 'tm-expired')
    expect(failed).toHaveLength(1)
    expect(failed[0].type).toBe(ExecutionType.NOTIFICATION)
    expect(failed[0].output).toMatchObject({ action: 'mark_failed', success: true })
  })

  it('监控回路错误隔离：checkExternalAPI fetch reject 不中断监控 tick', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('net down')))
    const contract = makeContract({
      id: 'ct-err',
      terms: [
        { id: 'tm-err', title: '外部API坏', type: 'deliverable', status: 'active', value: {}, conditions: [
          { id: 'c-err', type: 'automated', parameters: { checkType: 'external_api', parameters: { apiUrl: 'https://x.y', expectedResponse: {} } }, verified: false }
        ] }
      ]
    })
    engine.startMonitoring(contract)
    // checkExternalAPI 内层 try/catch 吞 fetch reject → 恒 false，tick 不中断
    await vi.advanceTimersByTimeAsync(60000)
    engine.stopMonitoring('ct-err')
    expect(contract.terms[0].conditions[0].verified).toBe(false)
  })

  it('getExecutionHistory 三过滤叠加 + 时间倒序；getExecutionStats 成功率/均时/队列/监控数', async () => {
    const ok1 = await engine.triggerExecution('ct-1', 't-1', ExecutionType.DIGITAL_SIGNATURE, 'system', { documentId: 'd' })
    const bad1 = await engine.triggerExecution('ct-1', 't-2', 'mystery' as never, 'system', {})
    await engine.triggerExecution('ct-2', 't-3', ExecutionType.NOTIFICATION, 'system', { action: 'a', reason: 'r' })
    expect(ok1.startedAt).toBeTruthy()

    expect(engine.getExecutionHistory('ct-1')).toHaveLength(2)
    expect(engine.getExecutionHistory('ct-1', 't-1')).toHaveLength(1)
    const failedOnly = engine.getExecutionHistory(undefined, undefined, ExecutionStatus.FAILED)
    expect(failedOnly).toHaveLength(1)
    expect(failedOnly[0].id).toBe(bad1.id)

    const stats = engine.getExecutionStats()
    expect(stats.total).toBe(3)
    expect(stats.completed).toBe(2)
    expect(stats.failed).toBe(1)
    expect(stats.successRate).toBeCloseTo((2 / 3) * 100)
    // 语义锁：triggerExecution 直执行的事件留队不splice（唯一出队口=监控 tick processExecutionQueue）
    expect(stats.queueLength).toBe(3)
    expect(stats.monitoredContracts).toBe(0)
    expect(stats.avgExecutionTime).toBeGreaterThanOrEqual(0)
    expect(engine.getExecutionStats('ct-2').total).toBe(1)
  })

  it('cleanupExecutionHistory 清过期记录 + exportExecutionData 序列化', async () => {
    const old = await engine.triggerExecution('ct-1', 't-1', ExecutionType.NOTIFICATION, 'system', { action: 'a', reason: 'r' })
    await engine.triggerExecution('ct-1', 't-2', ExecutionType.NOTIFICATION, 'system', { action: 'b', reason: 's' })
    const oldHist = engine.getExecutionHistory(undefined, 't-1')[0]
    ;(oldHist as unknown as { startedAt: Date }).startedAt = new Date(Date.now() - 40 * 24 * 3600 * 1000)
    void old

    engine.cleanupExecutionHistory(30)
    expect(engine.getExecutionHistory()).toHaveLength(1)
    engine.cleanupExecutionHistory() // 默认 30 天幂等

    const exported = JSON.parse(engine.exportExecutionData('ct-1'))
    expect(exported.version).toBe('1.0.0')
    expect(exported.events).toHaveLength(1)
    expect(exported.stats.total).toBe(1)
    expect(exported.exportedAt).toBeTruthy()
  })
})
