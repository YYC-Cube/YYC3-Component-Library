/**
 * 批次③W28 波长——multi-claude 矿区全采（InteractionHub 220S/Coordinator 158S/PersonaManager 156S/
 * SessionManager 151S 四件 0% 面深驱）
 *
 * SessionManager：会话 CRUD/指标/updateSessionMetrics 决策·执行双计/cleanup 忙碌豁免/单会话与全局报告/导入导出
 * PersonaManager：八模板库/推荐矩阵（8 任务型 + 团队规模 + 复杂度 + 去重截断）/八风格回复链/
 *                团队配置（4/5/6 角色扩编）与动态分析/导入导出
 * Coordinator：注册/分配（无实例 failed·专家路由·共识·负载均衡四规则）/完成/故障转移重分配/统计与报告
 * InteractionHub：四交互模式全链（协作含分歧讨论+领导总结/竞争评分排序/顺序上下文接力/专家主答+补充）+
 *                假计时器驱动（getClaudeResponse 随机 500-2500ms setTimeout——vi.advanceTimersByTimeAsync 快进）
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// uuid 未入 packages/ai 依赖（bare import 虚拟桩塌缩 STUB_ID——v4 恒 undefined 调用即崩，
// 与本批四件 0% 面成因同源）——确定性假 uuid 工厂供给（vi.hoisted 防 TDZ，W26 手法）
const uuidState = vi.hoisted(() => ({ seq: 0 }))
vi.mock('uuid', () => ({
  v4: () => `uuid-${String(++uuidState.seq).padStart(4, '0')}`
}))

import { ClaudeSessionManager, ClaudeRole, SessionStatus } from '../multi-claude/ClaudeSessionManager'
import { ClaudePersonaManager } from '../multi-claude/ClaudePersonaManager'
import { ClaudeCoordinator } from '../multi-claude/ClaudeCoordinator'
import {
  ClaudeInteractionHub,
  InteractionMode,
  MessageType
} from '../multi-claude/ClaudeInteractionHub'

// ---------- ClaudeSessionManager ----------

describe('multi-claude ClaudeSessionManager', () => {
  let sm: ClaudeSessionManager

  beforeEach(() => {
    sm = new ClaudeSessionManager()
  })

  function makeTask(id: string, type = 'decision') {
    return { id, type, description: `任务${id}`, priority: 'medium' as const }
  }

  it('createSession 落库带全字段与初始指标；getSession 命中刷新 lastActive/未命中 undefined', () => {
    const s = sm.createSession('claude-main', ClaudeRole.PRIMARY, ['coding'], { env: 'prod' })
    expect(s.id).toBeTruthy()
    expect(s.claudeName).toBe('claude-main')
    expect(s.role).toBe(ClaudeRole.PRIMARY)
    expect(s.status).toBe(SessionStatus.ACTIVE)
    expect(s.messageCount).toBe(0)
    expect(s.activeContracts).toEqual([])
    expect(s.currentTasks).toEqual([])
    expect(sm.getSessionMetrics(s.id)).toMatchObject({
      totalMessages: 0,
      totalDecisions: 0,
      totalExecutions: 0,
      accuracy: 1.0,
      collaborationScore: 0
    })

    const before = sm.getSession(s.id)!.lastActive.getTime()
    const again = sm.getSession(s.id)!
    expect(again.lastActive.getTime()).toBeGreaterThanOrEqual(before)
    expect(sm.getSession('ghost')).toBeUndefined()
  })

  it('getSessionByName 命中/未命中', () => {
    const s = sm.createSession('finder', ClaudeRole.SPECIALIST)
    expect(sm.getSessionByName('finder')!.id).toBe(s.id)
    expect(sm.getSessionByName('nope')).toBeUndefined()
  })

  it('getActiveSessions 按最近活跃降序；getSessionsByRole 按角色过滤', () => {
    const s1 = sm.createSession('a', ClaudeRole.PRIMARY)
    const s2 = sm.createSession('b', ClaudeRole.SPECIALIST)
    const s3 = sm.createSession('c', ClaudeRole.SPECIALIST)
    sm.updateSessionStatus(s3.id, SessionStatus.SUSPENDED, '维护中')
    // 显式错开 lastActive（同毫秒创建时间戳并列时 Array.sort 稳定序不重排）
    sm.getSession(s2.id)!.lastActive = new Date(Date.now() + 20)
    sm.getSession(s3.id)!.lastActive = new Date(Date.now() + 30)

    const active = sm.getActiveSessions()
    expect(active.map((s) => s.id)).toEqual([s2.id, s1.id])

    const specialists = sm.getSessionsByRole(ClaudeRole.SPECIALIST)
    expect(specialists.map((s) => s.id)).toEqual([s3.id, s2.id])
  })

  it('updateSessionStatus 带 reason 写入 metadata.statusReason；未命中静默', () => {
    const s = sm.createSession('x', ClaudeRole.MONITOR)
    sm.updateSessionStatus(s.id, SessionStatus.BUSY, '执行任务')
    expect(sm.getSession(s.id)!.status).toBe(SessionStatus.BUSY)
    expect(sm.getSession(s.id)!.metadata.statusReason).toBe('执行任务')
    sm.updateSessionStatus('ghost', SessionStatus.IDLE)
  })

  it('addActiveContract 去重/removeActiveContract 过滤/未命中会话静默', () => {
    const s = sm.createSession('c', ClaudeRole.COORDINATOR)
    sm.addActiveContract(s.id, 'ct-1')
    sm.addActiveContract(s.id, 'ct-1')
    expect(sm.getSession(s.id)!.activeContracts).toEqual(['ct-1'])
    sm.addActiveContract('ghost', 'ct-9')
    sm.removeActiveContract(s.id, 'ct-1')
    expect(sm.getSession(s.id)!.activeContracts).toEqual([])
    sm.removeActiveContract(s.id, 'nope')
    sm.removeActiveContract('ghost', 'ct-1')
  })

  it('addCurrentTask 注入 sessionId/assignedAt；completeTask 移除并按类型更新指标（decision 提准确率/execution 计数）', () => {
    const s = sm.createSession('t', ClaudeRole.PRIMARY)
    sm.addCurrentTask(s.id, makeTask('tk-1'))
    sm.addCurrentTask(s.id, makeTask('tk-2', 'execution'))
    const session = sm.getSession(s.id)!
    expect(session.currentTasks).toHaveLength(2)
    expect(session.currentTasks[0]).toMatchObject({ id: 'tk-1', sessionId: s.id })
    expect(session.currentTasks[0].assignedAt).toBeInstanceOf(Date)

    sm.completeTask(s.id, 'tk-1', { ok: true })
    expect(sm.getSession(s.id)!.currentTasks.map((t) => t.id)).toEqual(['tk-2'])
    let metrics = sm.getSessionMetrics(s.id)!
    expect(metrics.totalDecisions).toBe(1)
    expect(metrics.accuracy).toBeCloseTo(1.0 * 0.9 + 1.0 * 0.1)

    sm.completeTask(s.id, 'tk-2', null)
    metrics = sm.getSessionMetrics(s.id)!
    expect(metrics.totalExecutions).toBe(1)

    // 未命中任务/会话静默
    sm.completeTask(s.id, 'tk-ghost', null)
    sm.completeTask('ghost', 'tk-1', null)
    expect(sm.getSessionMetrics('ghost')).toBeUndefined()
  })

  it('recordMessage 计数与会话指标联动', () => {
    const s = sm.createSession('m', ClaudeRole.ASSISTANT)
    sm.recordMessage(s.id, { id: 'msg-1', type: 'user', content: 'hi', timestamp: new Date() })
    sm.recordMessage(s.id, { id: 'msg-2', type: 'claude', content: 'hello', timestamp: new Date() })
    expect(sm.getSession(s.id)!.messageCount).toBe(2)
    expect(sm.getSessionMetrics(s.id)!.totalMessages).toBe(2)
    sm.recordMessage('ghost', { id: 'm', type: 'system', content: '', timestamp: new Date() })
  })

  it('getAllMetrics 返回 id→指标映射', () => {
    const s1 = sm.createSession('m1', ClaudeRole.PRIMARY)
    sm.createSession('m2', ClaudeRole.SPECIALIST)
    const all = sm.getAllMetrics()
    expect(Object.keys(all)).toHaveLength(2)
    expect(all[s1.id]).toBeTruthy()
  })

  it('cleanupInactiveSessions 清理非活跃会话（BUSY 豁免）并联动删指标', () => {
    const stale = sm.createSession('stale', ClaudeRole.ASSISTANT)
    const busy = sm.createSession('busy', ClaudeRole.PRIMARY)
    const fresh = sm.createSession('fresh', ClaudeRole.PRIMARY)
    // 把 stale 的 lastActive 拨回 48h 前
    const session = sm.getSession(stale.id)!
    session.lastActive = new Date(Date.now() - 48 * 3600 * 1000)
    sm.updateSessionStatus(busy.id, SessionStatus.BUSY)
    sm.getSession(busy.id)!.lastActive = new Date(Date.now() - 48 * 3600 * 1000)

    sm.cleanupInactiveSessions(24)
    expect(sm.getSession(stale.id)).toBeUndefined()
    expect(sm.getSessionMetrics(stale.id)).toBeUndefined()
    expect(sm.getSession(busy.id)).toBeTruthy()
    expect(sm.getSession(fresh.id)).toBeTruthy()
  })

  it('generateSessionReport 单会话（未命中抛错）与全局聚合双形态', () => {
    const s = sm.createSession('r', ClaudeRole.PRIMARY)
    sm.recordMessage(s.id, { id: 'm1', type: 'user', content: 'q', timestamp: new Date() })
    const single = sm.generateSessionReport(s.id)
    expect(single.session.id).toBe(s.id)
    expect(single.metrics.totalMessages).toBe(1)
    expect(Array.isArray(single.recommendations)).toBe(true)

    expect(() => sm.generateSessionReport('ghost')).toThrow('会话 ghost 不存在')

    sm.createSession('r2', ClaudeRole.SPECIALIST)
    const global = sm.generateSessionReport()
    expect(global.session.id).toBe('all')
    expect(global.session.claudeName).toBe('All Sessions')
    expect(global.session.messageCount).toBe(1)
    expect(global.metrics.totalMessages).toBe(1)
    expect(global.metrics.averageResponseTime).toBe(0)
  })

  it('推荐建议阈值面：低准确率/高消息/长任务队列/多合约/低活跃比例/低整体准确率', () => {
    const s = sm.createSession('rec', ClaudeRole.PRIMARY)
    const metrics = sm.getSessionMetrics(s.id)!
    metrics.accuracy = 0.5
    metrics.totalMessages = 2000
    for (let i = 0; i < 7; i++) sm.addCurrentTask(s.id, makeTask(`t${i}`))
    for (let i = 0; i < 21; i++) sm.addActiveContract(s.id, `c${i}`)
    const report = sm.generateSessionReport(s.id)
    expect(report.recommendations).toContain('建议增加决策审核频率')
    expect(report.recommendations).toContain('考虑将高负载任务分配给其他Claude实例')
    expect(report.recommendations).toContain('当前任务队列过长，建议优化任务分配')
    expect(report.recommendations).toContain('管理的合约数量较多，建议启用自动化规则')

    // 全局：活跃比例 <50%、整体准确率 <85%、BUSY 占比 >70%
    sm.updateSessionStatus(s.id, SessionStatus.SUSPENDED, 'x')
    const busy = sm.createSession('b1', ClaudeRole.MONITOR)
    const busy2 = sm.createSession('b2', ClaudeRole.MONITOR)
    const busy3 = sm.createSession('b3', ClaudeRole.MONITOR)
    const busy4 = sm.createSession('b4', ClaudeRole.MONITOR)
    for (const id of [busy.id, busy2.id, busy3.id, busy4.id]) {
      sm.updateSessionStatus(id, SessionStatus.BUSY)
      sm.getSessionMetrics(id)!.accuracy = 0.5
    }
    const global = sm.generateSessionReport()
    expect(global.recommendations).toContain('活跃会话比例较低，建议检查会话状态')
    expect(global.recommendations).toContain('整体决策准确率有待提升，建议优化AI模型参数')
    expect(global.recommendations).toContain('系统负载较高，建议增加Claude实例或优化任务分配')
  })

  it('exportSessionData 单会话与全量双形态 + importSessionData 单个/批量/非法 JSON 抛错', () => {
    const s = sm.createSession('ex', ClaudeRole.PRIMARY)
    const single = JSON.parse(sm.exportSessionData(s.id))
    expect(single.session.id).toBe(s.id)
    expect(single.metrics).toBeTruthy()

    const all = JSON.parse(sm.exportSessionData())
    expect(Object.keys(all.sessions)).toContain(s.id)

    // 批量导入
    const s2 = sm.createSession('ex2', ClaudeRole.SPECIALIST)
    const sm2 = new ClaudeSessionManager()
    sm2.importSessionData(sm.exportSessionData())
    expect(sm2.getSession(s.id)).toBeTruthy()
    expect(sm2.getSession(s2.id)).toBeTruthy()

    // 单个导入
    const sm3 = new ClaudeSessionManager()
    sm3.importSessionData(sm.exportSessionData(s.id))
    expect(sm3.getSession(s.id)).toBeTruthy()

    expect(() => sm3.importSessionData('{not-json')).toThrow('导入失败')
  })
})

// ---------- ClaudePersonaManager ----------

describe('multi-claude ClaudePersonaManager', () => {
  let pm: ClaudePersonaManager

  beforeEach(() => {
    pm = new ClaudePersonaManager()
  })

  it('八模板库就绪；createPersona 未知模板抛错/命中克隆模板字段', () => {
    expect(pm.getAvailableTemplates()).toHaveLength(8)
    const roles = pm.getAvailableTemplates().map((t) => t.role)
    expect(roles).toEqual(
      expect.arrayContaining([
        'team_leader',
        'technical_expert',
        'creative_designer',
        'quality_guardian',
        'data_analyst',
        'mentor_coach',
        'communication_bridge',
        'innovation_catalyst'
      ])
    )
    expect(() => pm.createPersona('nope')).toThrow('拟人化模板 nope 不存在')

    const p = pm.createPersona('leader_zhang', { nickname: '张三爷' })
    expect(p.templateId).toBe('leader_zhang')
    expect(p.name).toBe('张老师')
    // 语义锁：customizations 原样存档，顶层字段保持模板值（不深合并）
    expect(p.nickname).toBe('张老师')
    expect(p.usageCount).toBe(0)
    expect(p.customizations).toEqual({ nickname: '张三爷' })
    expect(p.createdAt).toBeInstanceOf(Date)
  })

  it('getPersona 计数刷新；getPersonasByRole 按使用频次排序', () => {
    const p1 = pm.createPersona('expert_li')
    const p2 = pm.createPersona('analyst_zhao')
    pm.getPersona(p1.id)
    pm.getPersona(p1.id)
    pm.getPersona(p2.id)
    expect(pm.getPersonasByRole('technical_expert')[0].id).toBe(p1.id)
    expect(pm.getPersonasByRole('ghost_role')).toEqual([])
    expect(pm.getPersona('ghost')).toBeUndefined()
  })

  it('recommendPersona 八任务型映射 + default 双角色 + teamSize>3 增桥 + 高复杂度增质检 + 去重截三', () => {
    // 每种角色各建一个 persona（recommendPersona 只推荐已创建的）
    const created = pm.getAvailableTemplates().map((t) => pm.createPersona(t.id))
    const byRole = Object.fromEntries(created.map((p) => [p.role, p]))

    expect(pm.recommendPersona('project_management')[0].id).toBe(byRole['team_leader'].id)
    expect(pm.recommendPersona('coordination')[0].id).toBe(byRole['team_leader'].id)
    expect(pm.recommendPersona('technical_analysis')[0].id).toBe(byRole['technical_expert'].id)
    expect(pm.recommendPersona('creative_design')[0].id).toBe(byRole['creative_designer'].id)
    expect(pm.recommendPersona('quality_control')[0].id).toBe(byRole['quality_guardian'].id)
    expect(pm.recommendPersona('data_analysis')[0].id).toBe(byRole['data_analyst'].id)
    expect(pm.recommendPersona('training')[0].id).toBe(byRole['mentor_coach'].id)
    expect(pm.recommendPersona('communication')[0].id).toBe(byRole['communication_bridge'].id)
    expect(pm.recommendPersona('innovation')[0].id).toBe(byRole['innovation_catalyst'].id)

    // default：leader + expert
    const dflt = pm.recommendPersona('unknown_task')
    expect(dflt.map((p) => p.id)).toEqual(expect.arrayContaining([byRole['team_leader'].id, byRole['technical_expert'].id]))

    // teamSize>3 追加 communication_bridge；complexity high 追加 quality_guardian；截断至 3。
    // 全员 usageCount 相同则稳定序截断会切掉追加尾——抬高 guardian 使用频次验证追加臂可达
    for (let i = 0; i < 3; i++) pm.getPersona(byRole['quality_guardian'].id)
    const big = pm.recommendPersona('unknown_task', 'high', 5)
    expect(big).toHaveLength(3)
    expect(big.map((p) => p.id)).toContain(byRole['quality_guardian'].id)

    // 小团队低复杂度：default 两角色 + 无追加 → 2 个
    expect(pm.recommendPersona('unknown_task', 'low', 1)).toHaveLength(2)
  })

  it('generateGreeting：context 追加 + 高频使用追加老友语', () => {
    const p = pm.createPersona('leader_zhang')
    expect(pm.generateGreeting(p)).toBe(p.behavior.greetingStyle)
    expect(pm.generateGreeting(p, '智能合约')).toContain('关于智能合约')
    p.usageCount = 11
    expect(pm.generateGreeting(p)).toContain('很高兴再次和大家合作！')
  })

  it('generateResponse 八沟通风格逐分支 + 首用前缀 + 默认分支 + 签名', () => {
    const build = (style: string) => {
      const p = pm.createPersona('leader_zhang')
      p.personality.communicationStyle = style
      return p
    }
    const sig = (s: string) => expect(s.endsWith('——张老师')).toBe(true)

    const first = build('正式但温和')
    first.usageCount = 1
    const r1 = pm.generateResponse(first, 'q', '结论A')
    expect(r1).toContain(first.behavior.greetingStyle)
    expect(r1).toContain('根据我的分析，结论A')
    sig(r1)

    const r2 = pm.generateResponse(build('精确、专业'), 'q', 'B')
    expect(r2).toContain('经过专业分析，B')
    sig(r2)
    expect(pm.generateResponse(build('活泼、形象'), 'q', 'C')).toContain('让我用一个有趣的方式来解释：C')
    expect(pm.generateResponse(build('详尽、有条理'), 'q', 'D')).toContain('让我详细说明：\n1. D')
    expect(pm.generateResponse(build('数据驱动'), 'q', 'E')).toContain('基于数据分析，E')
    expect(pm.generateResponse(build('启发式、循循善诱'), 'q', 'F')).toContain('让我们思考一下这个问题：F')
    expect(pm.generateResponse(build('亲和、易理解'), 'q', 'G')).toContain('简单来说，G')
    expect(pm.generateResponse(build('富有激情'), 'q', 'H')).toContain('我非常激动地告诉大家：H！')
    const odd = build('神秘风格')
    odd.usageCount = 5
    const rOdd = pm.generateResponse(odd, 'q', 'I')
    expect(rOdd).toContain('I')
    expect(rOdd.startsWith(first.behavior.greetingStyle)).toBe(false)
    sig(rOdd)
  })

  it('updatePersona 合并 customizations；未命中静默', () => {
    const p = pm.createPersona('creative_wang')
    pm.updatePersona(p.id, { nickname: '王大创' })
    const updated = pm.getPersonasByRole('creative_designer')[0]
    expect(updated.nickname).toBe('王大创')
    expect(updated.customizations.nickname).toBe('王大创')
    pm.updatePersona('ghost', { nickname: 'x' })
  })

  it('getUsageStats：空库 mostUsed null averageUsage 0；非空聚合与最近使用五窗', () => {
    const empty = pm.getUsageStats()
    expect(empty.totalPersonas).toBe(0)
    expect(empty.totalUsage).toBe(0)
    expect(empty.mostUsed).toBeNull()
    expect(empty.averageUsage).toBe(0)

    const p1 = pm.createPersona('expert_li')
    const p2 = pm.createPersona('analyst_zhao')
    const p3 = pm.createPersona('mentor_liu')
    pm.getPersona(p1.id)
    pm.getPersona(p1.id)
    pm.getPersona(p1.id)
    pm.getPersona(p2.id)
    const stats = pm.getUsageStats()
    expect(stats.totalPersonas).toBe(3)
    expect(stats.totalUsage).toBe(4)
    expect(stats.mostUsed!.id).toBe(p1.id)
    expect(stats.averageUsage).toBeCloseTo(4 / 3)
    expect(stats.usageByRole['technical_expert']).toBe(3)
    expect(stats.recentlyUsed).toHaveLength(3)
    expect(p3.lastUsed).toBeTruthy()
  })

  it('generateTeamConfiguration：4/5/6 角色扩编 + 动态分析 + 个性全风格簇', () => {
    const team4 = pm.generateTeamConfiguration(4)
    expect(team4.members).toHaveLength(4)
    expect(team4.members.map((m) => m.role)).toEqual(
      expect.arrayContaining(['team_leader', 'technical_expert', 'creative_designer', 'quality_guardian'])
    )
    // creative(活泼) 在簇 → 创意协作型
    expect(team4.teamDynamics.collaborationStyle).toBe('创意协作型')
    expect(team4.teamId).toBeTruthy()
    expect(team4.teamName).toContain('智能团队_')

    const team5 = pm.generateTeamConfiguration(5)
    expect(team5.members.map((m) => m.role)).toContain('communication_bridge')

    const team6 = pm.generateTeamConfiguration(6)
    expect(team6.members.map((m) => m.role)).toContain('data_analyst')
    // team4 全簇：创意设计+质量管理 → 优势识别第二臂
    expect(team4.teamDynamics.strengths).toContain('创新和质量兼顾')

    // 协作风格四分支逐一驱达：活泼→创意协作型（team4）/精确→专业严谨型/亲和→沟通协调型/其余→平衡发展型
    const pm2 = new ClaudePersonaManager()
    pm2.createPersona('leader_zhang')
    pm2.createPersona('expert_li')
    const team2 = pm2.generateTeamConfiguration(2)
    expect(team2.teamDynamics.collaborationStyle).toBe('专业严谨型')
    expect(team2.teamDynamics.potentialConflicts).toEqual([])

    const pm4 = new ClaudePersonaManager()
    const l4 = pm4.createPersona('leader_zhang')
    l4.personality.communicationStyle = '亲和、易理解'
    const e4 = pm4.createPersona('expert_li')
    e4.personality.communicationStyle = '详尽、有条理'
    expect(pm4.generateTeamConfiguration(2).teamDynamics.collaborationStyle).toBe('沟通协调型')

    const pm5 = new ClaudePersonaManager()
    const l5 = pm5.createPersona('leader_zhang')
    l5.personality.communicationStyle = '详尽、有条理'
    const e5 = pm5.createPersona('expert_li')
    e5.personality.communicationStyle = '数据驱动'
    expect(pm5.generateTeamConfiguration(2).teamDynamics.collaborationStyle).toBe('平衡发展型')

    // 冲突面：果断(leader 无)——用 customizations 直改 personality 触发 identifyPotentialConflicts 两臂
    const pm3 = new ClaudePersonaManager()
    const a = pm3.createPersona('leader_zhang')
    a.personality.decisionStyle = '果断'
    a.preferences.workStyle = '自由灵活'
    const b = pm3.createPersona('expert_li')
    b.personality.decisionStyle = '谨慎深思熟虑'
    b.preferences.workStyle = '规范化'
    const teamc = pm3.generateTeamConfiguration(2)
    expect(teamc.teamDynamics.potentialConflicts).toEqual([
      '决策速度差异可能需要协调',
      '工作方式差异需要平衡'
    ])

    // 空成员面：先取后建链中 role 命中 templates（已覆盖），此处验证 strength 阈值双臂非崩
    expect(Array.isArray(teamc.teamDynamics.strengths)).toBe(true)
  })

  it('exportPersonaData/importPersonaData 往返 + 非法 JSON 抛错 + templates 覆写', () => {
    pm.createPersona('leader_zhang')
    const exported = JSON.parse(pm.exportPersonaData())
    expect(Object.keys(exported.personas)).toHaveLength(1)
    expect(exported.templates).toHaveLength(8)

    const pm2 = new ClaudePersonaManager()
    pm2.importPersonaData(pm.exportPersonaData())
    expect(pm2.getAvailableTemplates()).toHaveLength(8)

    const pm3 = new ClaudePersonaManager()
    pm3.importPersonaData(
      JSON.stringify({ personas: { px: { id: 'px', role: 'x' } }, templates: [{ id: 'only' }] })
    )
    expect(pm3.getAvailableTemplates()).toHaveLength(1)
    // 仅 personas 无 templates
    const pm4 = new ClaudePersonaManager()
    pm4.importPersonaData(JSON.stringify({ personas: { py: { id: 'py' } } }))
    expect(pm4.getAvailableTemplates()).toHaveLength(8)

    expect(() => pm2.importPersonaData('nope{')).toThrow('导入失败')
  })
})

// ---------- ClaudeCoordinator ----------

describe('multi-claude ClaudeCoordinator', () => {
  let coord: ClaudeCoordinator

  beforeEach(() => {
    coord = new ClaudeCoordinator()
  })

  const taskData = (over: Record<string, unknown> = {}) => ({
    type: 'code_review',
    description: '审查合约代码',
    priority: 'high' as const,
    contractId: 'ct-1',
    ...over
  })

  it('registerClaude 返回会话 id 并可查询状态', () => {
    const id = coord.registerClaude('claude-a', ClaudeRole.PRIMARY, ['decision_making'])
    expect(id).toBeTruthy()
    const status = coord.getClaudeStatus(id)
    expect(status.session.id).toBe(id)
    expect(status.metrics).toBeTruthy()

    const all = coord.getClaudeStatus()
    expect(all.totalSessions).toBe(1)
    expect(all.sessions[0]).toMatchObject({ id, name: 'claude-a', role: ClaudeRole.PRIMARY })
  })

  it('assignTask 无可用实例 → failed 分支', async () => {
    const result = await coord.assignTask(taskData())
    expect(result.status).toBe('failed')
    expect(result.sessionId).toBeNull()
    expect(result.message).toBe('没有可用的Claude实例')
    // 语义锁：failed 路径任务不 push 进 taskQueue——失败信息仅存在于返回值
    expect(result.status).toBe('failed')
    expect(coord.getTaskStatus(result.taskId)).toBeUndefined()
  })

  it('assignTask 专家路由：category 命中能力面（单实例臂——W34 CI 时序脆弱根修）', async () => {
    // 根修登记（W34）：原双会话写法依赖 getActiveSessions() lastActive 排序的
    // 同毫秒平局稳定序——expert 先注册恒胜出。慢机（CI）双注册跨毫秒界时
    // generalist（lastActive 更新）排前，load_balancing 规则（插入序先位、
    // condition sessions.length>1）恒先命中 → 任务落 generalist → 断言翻车。
    // 语义上 specialist_routing 与 load_balancing 在 >1 会话时结构性互斥
    // （本文件下两用例已锁 load_balancing 恒先），故专家路由语义唯一确定面
    // =单会话（load_balancing condition false → specialist_routing 直达）。
    const specialist = coord.registerClaude('expert', ClaudeRole.SPECIALIST, ['rust_audit'])
    const result = await coord.assignTask(taskData({ category: 'rust_audit' }))
    expect(result.status).toBe('assigned')
    expect(result.sessionId).toBe(specialist)
    expect(result.claudeName).toBe('expert')
    expect(coord.getTaskStatus(result.taskId)!.assignedTo).toBe(specialist)
  })

  it('assignTask 双会话 category 命中：load_balancing 恒先命中不受 lastActive 时序影响（W34 时序差分锁）', async () => {
    // 双会话无论注册时序/毫秒界如何，load_balancing（sessions.length>1）恒先
    // 命中——specialist_routing 结构性让位（与下用例 consensus 死臂同族登记）。
    // 本锁断言分配恒成功且落在已注册两会话之一（规则族确定，实例序不定）。
    coord.registerClaude('expert-tie', ClaudeRole.SPECIALIST, ['rust_audit'])
    coord.registerClaude('generalist-tie', ClaudeRole.ASSISTANT, ['chat'])
    const result = await coord.assignTask(taskData({ category: 'rust_audit' }))
    expect(result.status).toBe('assigned')
    expect(['expert-tie', 'generalist-tie']).toContain(result.claudeName)
  })

  it('assignTask 负载均衡：多实例时任务最少的实例胜出（load_balancing 规则先于 specialist）', async () => {
    const a = coord.registerClaude('lb-a', ClaudeRole.SPECIALIST, ['rust'])
    const b = coord.registerClaude('lb-b', ClaudeRole.SPECIALIST, ['rust'])
    // 规则表顺序：load_balancing(priority 1) 先命中 → 直接负载均衡
    const r1 = await coord.assignTask(taskData({ category: 'rust' }))
    expect(r1.status).toBe('assigned')
    expect([a, b]).toContain(r1.sessionId)
    // 第一单落在 a 或 b 后，第二单应到另一实例（任务计数差）
    const r2 = await coord.assignTask(taskData({ category: 'rust' }))
    expect(r2.sessionId).not.toBe(r1.sessionId)
  })

  it('assignTask critical_decision 共识规则可达性甄别：负载均衡规则恒先命中 → requiresConsensus 结构死臂登记', async () => {
    // 规则表顺序 load_balancing(1)→specialist_routing(2)→decision_consensus(3)：多实例时 LB
    // 条件（sessions.length>1）恒真先行 → decision_consensus 的 requiresConsensus 臂结构性不可达
    // （单实例时 LB 条件假，但共识臂要求 experts>=2 亦不可满足，仅落 sessions[0] 兜底臂）。
    coord.registerClaude('e1', ClaudeRole.SPECIALIST, ['decision_making'])
    coord.registerClaude('e2', ClaudeRole.SPECIALIST, ['decision_making'])
    const r = await coord.assignTask(taskData({ type: 'critical_decision' }))
    expect(r.status).toBe('assigned')
    const task = coord.getTaskStatus(r.taskId)!
    // 语义锁：LB 规则先行 → 共识标记永不置位（selectForConsensus 置位臂与 processConsensus 链死臂）
    expect(task.requiresConsensus).toBeUndefined()
    expect(task.consensusParticipants).toBeUndefined()

    // 单实例：LB 条件假 → specialist/共识条件亦假（无 category；单专家不足 2）→ 兜底 sessions[0]
    const c2 = new ClaudeCoordinator()
    const only = c2.registerClaude('only', ClaudeRole.PRIMARY, [])
    const r2 = await c2.assignTask(taskData({ type: 'critical_decision' }))
    expect(r2.sessionId).toBe(only)
    expect(c2.getTaskStatus(r2.taskId)!.requiresConsensus).toBeUndefined()
  })

  it('completeTask：任务/会话未命中抛错；成功链清任务与合约（无共识标记 → consensusResult 臂不触）', async () => {
    coord.registerClaude('w1', ClaudeRole.PRIMARY)
    const r = await coord.assignTask(taskData())
    expect(coord.getAllTasks('assigned')).toHaveLength(1)

    await coord.completeTask(r.taskId, { passed: true }, r.sessionId!)
    const task = coord.getTaskStatus(r.taskId)!
    expect(task.status).toBe('completed')
    expect(task.result).toEqual({ passed: true })
    expect(task.completedAt).toBeInstanceOf(Date)
    expect(task.consensusResult).toBeUndefined()
    // 会话侧任务清空、合约移除
    const status = coord.getClaudeStatus(r.sessionId!)
    expect(status.session.currentTasks).toHaveLength(0)
    expect(status.session.activeContracts).toHaveLength(0)

    await expect(coord.completeTask('ghost-task', null, r.sessionId!)).rejects.toThrow('任务 ghost-task 不存在')
    await expect(coord.completeTask(r.taskId, null, 'ghost-session')).rejects.toThrow('Claude会话 ghost-session 不存在')
  })

  it('completeTask 失败分支：success=false 状态 failed（stats failed 计数入口）', async () => {
    coord.registerClaude('f1', ClaudeRole.PRIMARY)
    const r = await coord.assignTask(taskData())
    await coord.completeTask(r.taskId, null, r.sessionId!, false)
    expect(coord.getTaskStatus(r.taskId)!.status).toBe('failed')
  })

  it('getAllTasks 按创建时间倒序；getClaudeStatus 全量视图', async () => {
    coord.registerClaude('g1', ClaudeRole.PRIMARY)
    await coord.assignTask(taskData({ description: '第一单' }))
    await coord.assignTask(taskData({ description: '第二单' }))
    // 同毫秒 createdAt 并列 → 稳定序不重排；显式回拨第一单触发倒序
    const first = coord.getAllTasks().find((t) => t.description === '第一单')!
    first.createdAt = new Date(Date.now() - 5000)
    const tasks = coord.getAllTasks()
    expect(tasks).toHaveLength(2)
    expect(tasks[0].description).toBe('第二单')
    expect(tasks[1].description).toBe('第一单')
  })

  it('handleClaudeFailure：未命中静默；命中挂起 + assigned 任务重分配', async () => {
    const victim = coord.registerClaude('victim', ClaudeRole.SPECIALIST, ['rust'])
    coord.registerClaude('heir', ClaudeRole.SPECIALIST, ['rust'])
    const r1 = await coord.assignTask(taskData({ category: 'rust' }))
    expect(r1.sessionId).toBeTruthy()
    const r2 = await coord.assignTask(taskData({ category: 'rust' }))
    const allAssigned = [r1.sessionId, r2.sessionId]
    expect(allAssigned).toContain(victim)

    await coord.handleClaudeFailure(victim, '实例崩溃')
    expect(coord.getClaudeStatus(victim).session.status).toBe(SessionStatus.SUSPENDED)
    // victim 的 assigned 任务被重置并重新分配到 survivor
    const tasks = coord.getAllTasks('assigned')
    for (const t of tasks) {
      expect(t.assignedTo).not.toBe(victim)
    }
    await coord.handleClaudeFailure('ghost', 'x')
  })

  it('updateCollaborationRule 命中改面/未命中静默', async () => {
    coord.registerClaude('u1', ClaudeRole.PRIMARY)
    await coord.assignTask(taskData())
    coord.updateCollaborationRule('failover_handling', { enabled: false })
    // 禁用 failover 后（前序规则未命中时）无实例命中 → 默认负载均衡仍兜底
    const stats = coord.getCollaborationStats()
    expect(stats.activeRules).toBe(3)
    coord.updateCollaborationRule('ghost-rule', { enabled: false })
  })

  it('getCollaborationStats 多维聚合 + generateCollaborationReport 推荐阈值面', async () => {
    coord.registerClaude('s1', ClaudeRole.PRIMARY)
    coord.registerClaude('s2', ClaudeRole.SPECIALIST)
    const r1 = await coord.assignTask(taskData({ type: 'critical_decision' }))
    const r2 = await coord.assignTask(taskData())
    await coord.completeTask(r1.taskId, null, r1.sessionId!, false)
    await coord.completeTask(r2.taskId, null, r2.sessionId!)

    const stats = coord.getCollaborationStats()
    expect(stats.totalClaudeInstances).toBe(2)
    expect(stats.totalTasks).toBe(2)
    expect(stats.tasksByStatus.completed).toBe(1)
    expect(stats.tasksByStatus.failed).toBe(1)
    expect(stats.tasksByType.code_review).toBe(1)
    expect(stats.tasksByType.critical_decision).toBe(1)
    expect(stats.claudeByRole[ClaudeRole.PRIMARY]).toBe(1)
    expect(stats.consensusDecisions).toBe(0) // requiresConsensus 结构死臂（LB 规则恒先命中）
    expect(stats.activeRules).toBe(4)
    expect(stats.averageResponseTime).toBeGreaterThanOrEqual(0)

    const report = coord.generateCollaborationReport()
    // generateCollaborationReport 内部重算 stats（非同引用）→ 字段核对
    expect(report.stats.totalTasks).toBe(2)
    expect(report.stats.tasksByStatus.failed).toBe(1)
    expect(report.sessionReport).toBeTruthy()
    expect(report.generatedAt).toBeInstanceOf(Date)
    // 实例 <3 → 韧性建议
    expect(report.recommendations).toContain('建议增加更多Claude实例以提高系统韧性')
    // 失败率 50% > 10% → 失败率建议
    expect(report.recommendations).toContain('失败率较高，建议检查Claude实例配置')
    // 共识占比 0% → 无共识建议
    expect(report.recommendations).not.toContain('共识决策比例较高，可能影响效率，建议优化决策流程')
  })

  it('cleanupExpiredTasks 保留 assigned/running + 清理过期 completed', async () => {
    coord.registerClaude('c1', ClaudeRole.PRIMARY)
    const r1 = await coord.assignTask(taskData())
    await coord.completeTask(r1.taskId, null, r1.sessionId!)
    const r2 = await coord.assignTask(taskData())

    const task1 = coord.getTaskStatus(r1.taskId)!
    ;(task1 as unknown as { createdAt: Date }).createdAt = new Date(Date.now() - 48 * 3600 * 1000)

    coord.cleanupExpiredTasks(24)
    expect(coord.getTaskStatus(r1.taskId)).toBeUndefined()
    expect(coord.getTaskStatus(r2.taskId)).toBeTruthy()
  })

  it('exportCollaborationData 序列化任务/规则/会话三节', async () => {
    coord.registerClaude('x1', ClaudeRole.PRIMARY)
    await coord.assignTask(taskData())
    const exported = JSON.parse(coord.exportCollaborationData())
    expect(exported.tasks).toHaveLength(1)
    expect(exported.rules).toHaveLength(4)
    expect(JSON.parse(exported.sessions).sessions).toBeTruthy()
  })
})

// ---------- ClaudeInteractionHub ----------

describe('multi-claude ClaudeInteractionHub', () => {
  let pm: ClaudePersonaManager
  let hub: ClaudeInteractionHub

  beforeEach(() => {
    vi.useFakeTimers()
    pm = new ClaudePersonaManager()
    hub = new ClaudeInteractionHub(pm)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  async function flush<T>(promise: Promise<T>): Promise<T> {
    await vi.advanceTimersByTimeAsync(120000)
    return await promise
  }

  function seedPersonas() {
    const leader = pm.createPersona('leader_zhang')
    const expert = pm.createPersona('expert_li')
    const mentor = pm.createPersona('mentor_liu') // 启发式风格 → default 回复含「我认为」→ 触发分歧讨论臂
    return [leader, expert, mentor]
  }

  it('createInteractionSession：无效身份抛错；有效创建三 Claude 子会话 + 事件', async () => {
    await expect(hub.createInteractionSession('u1', ['ghost-persona'])).rejects.toThrow('无效的Claude拟人化身份')

    const personas = seedPersonas()
    const events: unknown[] = []
    hub.on('sessionCreated', (s) => events.push(s))
    const session = await hub.createInteractionSession('u1', personas.map((p) => p.id))
    expect(session.userId).toBe('u1')
    expect(session.mode).toBe(InteractionMode.COLLABORATIVE)
    expect(session.status).toBe(SessionStatus.ACTIVE)
    expect(session.participantRoles.get(personas[0].id)).toBe('leader')
    expect(session.participantRoles.get(personas[1].id)).toBe('expert')
    expect(session.participantRoles.get(personas[2].id)).toBe('participant')
    expect(session.claudeSessions.size).toBe(3)
    expect(events).toHaveLength(1)
    expect(hub.getActiveSessions()).toHaveLength(1)
  })

  it('sendMessage 无活跃会话抛错', async () => {
    await expect(hub.sendMessage('u1', 'hi')).rejects.toThrow('没有活跃的交互会话')
  })

  it('COLLABORATIVE：三 Claude 初答 + 分歧讨论双补位 + 领导总结 + 双向历史落档', async () => {
    const personas = seedPersonas()
    const session = hub.createInteractionSession('u1', personas.map((p) => p.id))
    const processed: unknown[] = []
    hub.on('messageProcessed', (d) => processed.push(d))

    const responses = await flush(hub.sendMessage('u1', '请评估这个方案'))
    // 3 初答 + mentor default 回复含「我认为」→ 2 讨论补位 + 领导总结
    expect(responses).toHaveLength(6)
    expect(responses.every((r) => r.content.includes('——'))).toBe(true)
    expect(responses[0].claudeId).toBe(personas[0].id)
    expect(responses[0].confidence).toBeGreaterThan(0.8)
    expect(responses[0].processingTime).toBeGreaterThanOrEqual(0)
    expect(processed).toHaveLength(1)

    const history = hub.getSessionHistory(session.id)
    expect(history[0].type).toBe(MessageType.USER)
    expect(history.filter((m) => m.type === MessageType.CLAUDE)).toHaveLength(6)
    expect(hub.getSessionHistory()).toHaveLength(7)
  })

  it('COLLABORATIVE 单 Claude：无分歧无总结（responses<=1 summary null 臂）', async () => {
    const only = pm.createPersona('leader_zhang')
    hub.createInteractionSession('u1', [only.id])
    const responses = await flush(hub.sendMessage('u1', '单独回答'))
    expect(responses).toHaveLength(1)
  })

  it('COMPETITIVE：评分排序截前三（technical_expert 角色加分臂）', async () => {
    const personas = seedPersonas()
    hub.createInteractionSession('u2', personas.map((p) => p.id), InteractionMode.COMPETITIVE)
    const responses = await flush(hub.sendMessage('u2', '谁的方法更好'))
    expect(responses.length).toBeGreaterThan(0)
    expect(responses.length).toBeLessThanOrEqual(3)
  })

  it('SEQUENTIAL：顺序接力 + sharedContext 注入', async () => {
    const personas = seedPersonas()
    const session = await hub.createInteractionSession('u3', personas.map((p) => p.id), InteractionMode.SEQUENTIAL)
    const responses = await flush(hub.sendMessage('u3', '逐步分析'))
    expect(responses).toHaveLength(3)
    expect(session.sharedContext.size).toBe(3)
    expect(session.sharedContext.get(`${personas[0].id}_response`)).toBeTruthy()
  })

  it('SPECIALIST：技术问题路由 expert 主答 + 双补充', async () => {
    const personas = seedPersonas()
    hub.createInteractionSession('u4', personas.map((p) => p.id), InteractionMode.SPECIALIST)
    const responses = await flush(hub.sendMessage('u4', '这个技术开发问题怎么解'))
    expect(responses[0].claudeId).toBe(personas[1].id) // technical_expert
    expect(responses).toHaveLength(3) // 主答 + 2 补充
    expect(responses[0].metadata.specialistMode).toBe(true)
  })

  it('SPECIALIST 通用问题回落 leader 主答', async () => {
    const personas = seedPersonas()
    hub.createInteractionSession('u5', personas.map((p) => p.id), InteractionMode.SPECIALIST)
    const responses = await flush(hub.sendMessage('u5', '今天天气如何'))
    expect(responses[0].claudeId).toBe(personas[0].id) // team_leader 兜底
  })

  it('endSession 置 COMPLETED + 清活跃指针 + 事件；历史与活跃查询联动', async () => {
    const personas = seedPersonas()
    const session = await hub.createInteractionSession('u6', personas.map((p) => p.id))
    const ended: unknown[] = []
    hub.on('sessionEnded', (s) => ended.push(s))
    await hub.endSession(session.id)
    expect(session.status).toBe(SessionStatus.COMPLETED)
    expect(session.endedAt).toBeInstanceOf(Date)
    expect(ended).toHaveLength(1)
    expect(hub.getActiveSessions()).toHaveLength(0)
    await hub.endSession('ghost')
  })
})
