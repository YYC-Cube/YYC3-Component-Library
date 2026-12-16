/**
 * @file w35-multi-claude-family.test.ts
 * @description 批次③W35 波长臂一——multi-claude lastActive 毫秒排序同族件扫捕
 *   锁补挂 + input-mutation 非变异改造锁（selectByLoadBalancing toSorted 语义
 *   改造四连同族根修）：
 *   ①getSessionsByRole 同毫秒平局稳定序锁（W28 仅显式错毫秒 +20/+30ms 面——
 *   平局=Array.sort 稳定序保插入序的确定面未独立锁）+1ms 毫秒差敏感锁。
 *   ②selectByLoadBalancing 入参非变异锁（W35 根修：原 sessions.sort() 原地
 *   变异入参——findBestClaudeForTask 的 activeSessions 被 collaborationRules
 *   循环复用，先行规则排序外溢到后续规则的 sessions[0]/specialists[0] 首元素
 *   语义——规则求值序耦合脆弱）。toSorted 语义（lib ES2022 展开拷贝等价）。
 *   ③getAllTasks 内部队列非变异锁（W35 根修：无 status 过滤时 tasks ===
 *   this.taskQueue 原地排序——读 API 产生写副作用，提交序被 createdAt 序覆写）。
 *   ④getOrderedPersonas 会话内态非变异锁（W35 根修：session.personas 原地
 *   重排——读序操作污染持久化会话对象）。
 *   ⑤evaluateSolutions 入参非变异锁（同族第四处）。
 *   手法库复用：uuid 假工厂（W26 hoisted）、私有方法 as any 直采（W28 形）、
 *   createSession 返回活引用直写 lastActive（避 getSession 命中刷新副作用）。
 *   时序脆弱族全仓扫捕登记（W35）：ClaudeSessionManager L77-81/L86-90（本文件
 *   锁+W28 错毫秒锁双保险）/ClaudePersonaManager L275/L354/L459（usageCount/
 *   lastUsed 排序——数值型计数与 Date 倒序，平局=稳定序保插入序，语义无溢出
 *   面登记维持）/ClaudeInteractionHub L572（Array.from 新鲜拷贝安全）/W28 文件
 *   三时序锁（专家路由单实例臂/双会话差分/负载均衡计数差）。
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'

// uuid 未入 packages/ai 依赖（bare import 虚拟桩塌缩 STUB_ID——W26/W28 同款假工厂）
const uuidState = vi.hoisted(() => ({ seq: 0 }))
vi.mock('uuid', () => ({
  v4: () => `uuid-${String(++uuidState.seq).padStart(4, '0')}`
}))

import { ClaudeSessionManager, ClaudeRole, SessionStatus } from '../multi-claude/ClaudeSessionManager'
import { ClaudeCoordinator } from '../multi-claude/ClaudeCoordinator'
import { ClaudeInteractionHub } from '../multi-claude/ClaudeInteractionHub'
import type { ClaudeSession } from '../multi-claude/ClaudeSessionManager'

describe('W35 multi-claude 时序脆弱族锁（lastActive 毫秒排序+非变异改造）', () => {
  let sm: ClaudeSessionManager
  beforeEach(() => {
    sm = new ClaudeSessionManager()
  })

  it('getSessionsByRole 同毫秒平局稳定序锁：lastActive 全等 → 插入序保持', () => {
    // 平局面：三专家 lastActive 显式钉同一毫秒值——稳定排序必须保插入序
    // （若实现改为不稳定排序或倒插序，此锁翻红）
    const tie = new Date(1700000000000)
    const s1 = sm.createSession('tie-a', ClaudeRole.SPECIALIST)
    const s2 = sm.createSession('tie-b', ClaudeRole.SPECIALIST)
    const s3 = sm.createSession('tie-c', ClaudeRole.SPECIALIST)
    s1.lastActive = tie
    s2.lastActive = tie
    s3.lastActive = tie

    const specialists = sm.getSessionsByRole(ClaudeRole.SPECIALIST)
    expect(specialists.map((s) => s.id)).toEqual([s1.id, s2.id, s3.id])
  })

  it('getSessionsByRole 毫秒差敏感锁：1ms 差即翻转降序（毫秒粒度非秒粒度实证）', () => {
    // 毫秒敏感面：base 与 base+1 —— 1ms 差必须反映到排序（防秒级取整/比较
    // 弱化回归——lastActive.getTime() 全精度比较锁）
    const base = 1700000000000
    const s1 = sm.createSession('ms-a', ClaudeRole.SPECIALIST)
    const s2 = sm.createSession('ms-b', ClaudeRole.SPECIALIST)
    const s3 = sm.createSession('ms-c', ClaudeRole.SPECIALIST)
    s1.lastActive = new Date(base)
    s2.lastActive = new Date(base + 1)
    s3.lastActive = new Date(base + 2)

    const specialists = sm.getSessionsByRole(ClaudeRole.SPECIALIST)
    expect(specialists.map((s) => s.id)).toEqual([s3.id, s2.id, s1.id])
    // 对偶：源顺序故意倒置（s3 先注册）——排序必须与插入序无关
    const sm2 = new ClaudeSessionManager()
    const t1 = sm2.createSession('rev-a', ClaudeRole.SPECIALIST)
    const t2 = sm2.createSession('rev-b', ClaudeRole.SPECIALIST)
    t1.lastActive = new Date(base + 10)
    t2.lastActive = new Date(base)
    expect(sm2.getSessionsByRole(ClaudeRole.SPECIALIST).map((s) => s.id)).toEqual([t1.id, t2.id])
  })

  it('selectByLoadBalancing 入参非变异锁（W35 根修）：排序取最少任务者，入参数组序保持', () => {
    const coord = new ClaudeCoordinator()
    const mk = (name: string, tasks: number): ClaudeSession => {
      const s = sm.createSession(name, ClaudeRole.SPECIALIST)
      s.currentTasks = Array.from({ length: tasks }, (_, i) => ({
        id: `${name}-t${i}`,
        type: 'execution',
        description: `${name} 任务${i}`,
        priority: 'medium' as const,
        assignedAt: new Date()
      }))
      return s
    }
    const a = mk('lb-a', 3)
    const b = mk('lb-b', 1)
    const c = mk('lb-c', 2)
    const input = [a, b, c] // 故意非有序：a(3)→b(1)→c(2)

    const picked = (coord as unknown as { selectByLoadBalancing: (s: ClaudeSession[]) => ClaudeSession | null })
      .selectByLoadBalancing(input)

    expect(picked?.id).toBe(b.id) // 任务最少者胜出
    // 非变异锁（W35 根修语义）：入参数组保持原序——先序规则复用同数组时
    // sessions[0] 语义不再随 load_balancing 先行排序漂移
    expect(input.map((s) => s.id)).toEqual([a.id, b.id, c.id])
  })

  it('getAllTasks 内部队列非变异锁（W35 根修）：返回 createdAt 降序，taskQueue 提交序保持', async () => {
    const coord = new ClaudeCoordinator()
    coord.registerClaude('worker-1', ClaudeRole.SPECIALIST, ['rust'])
    coord.registerClaude('worker-2', ClaudeRole.SPECIALIST, ['rust'])
    const r1 = await coord.assignTask({ type: 'code_review', description: '任务1', priority: 'high' as const, contractId: 'ct-1' })
    const r2 = await coord.assignTask({ type: 'code_review', description: '任务2', priority: 'high' as const, contractId: 'ct-2' })

    expect(r1.status).toBe('assigned')
    expect(r2.status).toBe('assigned')
    // 显式钉 createdAt：t2 比 t1 晚 50ms（同毫秒平局面由稳定序兜底，此处锁全排序面）
    const queue = (coord as unknown as { taskQueue: Array<{ id: string; createdAt: Date }> }).taskQueue
    queue[0].createdAt = new Date(1700000000000)
    queue[1].createdAt = new Date(1700000000050)

    const all = coord.getAllTasks()
    expect(all.map((t) => t.description)).toEqual(['任务2', '任务1']) // 返回降序
    // 非变异锁（读 API 零写副作用）：内部队列保持提交序
    expect(queue.map((t) => t.description)).toEqual(['任务1', '任务2'])
    // 过滤路径二次读不重排内态
    coord.getAllTasks('pending')
    expect(queue.map((t) => t.description)).toEqual(['任务1', '任务2'])
  })

  it('getOrderedPersonas 会话内态非变异锁（W35 根修）：返回角色序，personas 原序保持', () => {
    const hub = new ClaudeInteractionHub()
    const mkPersona = (name: string, role: string) =>
      ({ id: `p-${name}`, name, role, usageCount: 0 }) as never
    const scrambled = [mkPersona('guardian', 'quality_guardian'), mkPersona('leader', 'team_leader'), mkPersona('dev', 'technical_expert')]
    const session = { personas: scrambled } as never

    const ordered = (
      hub as unknown as { getOrderedPersonas: (s: never) => Array<{ role: string }> }
    ).getOrderedPersonas(session)

    expect(ordered.map((p) => p.role)).toEqual(['team_leader', 'technical_expert', 'quality_guardian'])
    // 非变异锁：会话对象成员表原序保持（持久化快照/上报序不随读取漂移）
    expect(scrambled.map((p) => (p as { role: string }).role)).toEqual([
      'quality_guardian',
      'team_leader',
      'technical_expert'
    ])
  })

  it('evaluateSolutions 入参非变异锁（同族第四处）：评分降序返回，入参序保持', async () => {
    const hub = new ClaudeInteractionHub()
    const mkResp = (id: string, confidence: number, contentLen: number, role: string) =>
      ({
        claudeId: id,
        persona: { role },
        content: 'x'.repeat(contentLen),
        confidence,
        processingTime: 10,
        timestamp: new Date()
      }) as never
    // 评分：confidence*100 长度微调（<100 长 -20）——dev 高置信短文 80 分，
    // lead 中置信长文 55+5=60 分，qa 低置信 30 分
    const sols = [mkResp('qa', 0.3, 200, 'quality_guardian'), mkResp('dev', 0.8, 50, 'technical_expert'), mkResp('lead', 0.6, 600, 'team_leader')]

    const ranked = await (
      hub as unknown as {
        evaluateSolutions: (s: never, q: string) => Promise<Array<{ claudeId: string }>>
      }
    ).evaluateSolutions(sols, '设计评审')

    expect(ranked.map((r) => r.claudeId)).toEqual(['dev', 'lead', 'qa'])
    // 非变异锁：入参序保持（调用方复用数组不被评分序污染）
    expect(sols.map((r) => (r as { claudeId: string }).claudeId)).toEqual(['qa', 'dev', 'lead'])
  })
})
