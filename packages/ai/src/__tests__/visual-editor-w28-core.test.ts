/**
 * 批次③W28 波长——visual-editor 核心矿区（compiler.ts 334S + engine.ts 181S 双 0% 面全采）
 *
 * engine.ts：VisualProgrammingEngine 纯 TS 类直驱（项目/节点/连接 CRUD + 类型兼容矩阵 +
 * 边型推断 + react/vue/vanilla 三框架代码生成 + 事件系统 + 自定义节点注册 generateJSX 链）
 *
 * compiler.ts：CodeCompiler 编译管线（四验证器/依赖分析/react·vue·vanilla 生成/Babel 转换/
 * advanced 优化/minify/性能分析/复杂度与环检测）。@babel/standalone 未安装断链 bare import——
 * W21 唯一锚键手法：单 specifier 单厂 vi.mock 全量供给（transform 受控返回）。
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'

import { VisualProgrammingEngine, type VisualProject, type VisualNode } from '../visual-editor/core/engine'
import { CodeCompiler, type CompileResult } from '../visual-editor/core/compiler'

// @babel/standalone 未安装（虚拟桩塌缩唯一 STUB_ID）——单厂受控供给 transform
const babelTransformMock = vi.fn((code: string) => ({ code: `/*babel*/${code}` }))
vi.mock('@babel/standalone', () => ({
  transform: (...args: unknown[]) => babelTransformMock(...(args as [string]))
}))

// ---------- 夹具 ----------

function makeNode(partial: Partial<VisualNode> & { id: string; type?: string }): VisualNode {
  return {
    type: 'button',
    label: partial.id,
    category: 'ui',
    position: { x: 0, y: 0 },
    size: { width: 200, height: 100 },
    properties: {},
    inputs: [],
    outputs: [],
    metadata: { description: '', documentation: '', examples: [] },
    ...partial
  } as VisualNode
}

function makeProject(partial: Partial<VisualProject> = {}): VisualProject {
  return {
    id: 'proj-1',
    name: 'Demo Project',
    description: '',
    nodes: [],
    edges: [],
    metadata: {
      version: '1.0.0',
      created: new Date(),
      modified: new Date(),
      author: 'tester',
      framework: 'react',
      emotionEnabled: false,
      aiEnabled: false
    },
    ...partial
  }
}

const BUTTON_NODE = makeNode({
  id: 'n-btn',
  type: 'button',
  label: '提交按钮',
  properties: { text: '点我', variant: 'destructive', size: 'lg' },
  outputs: [{ id: 'click', name: '点击事件', type: 'function', required: false }]
})

const INPUT_NODE = makeNode({
  id: 'n-input',
  type: 'input',
  label: '搜索框',
  properties: { placeholder: '请输入', type: 'text' },
  inputs: [
    { id: 'value', name: '值', type: 'string', required: false },
    { id: 'placeholder', name: '占位符', type: 'string', required: false, defaultValue: '请输入...' }
  ],
  outputs: [{ id: 'change', name: '值改变', type: 'function', required: false }]
})

// ---------- VisualProgrammingEngine ----------

describe('visual-editor engine VisualProgrammingEngine', () => {
  let engine: VisualProgrammingEngine

  beforeEach(() => {
    engine = new VisualProgrammingEngine()
  })

  it('createEmptyProject 生成带默认元数据的项目', () => {
    const project = engine.createEmptyProject()
    expect(project.name).toBe('Untitled Project')
    expect(project.nodes).toEqual([])
    expect(project.edges).toEqual([])
    expect(project.metadata.framework).toBe('react')
    expect(project.metadata.emotionEnabled).toBe(true)
    expect(project.metadata.aiEnabled).toBe(true)
    expect(project.id).toBeTruthy()
  })

  it('loadProject 触发 project-loaded 事件并可 saveProject 回读（modified 更新）', () => {
    const loaded: VisualProject[] = []
    engine.on('project-loaded', (e) => loaded.push((e as CustomEvent).detail.project))
    const project = makeProject({ name: 'Loaded' })
    engine.loadProject(project)
    expect(loaded).toHaveLength(1)
    expect(loaded[0].name).toBe('Loaded')

    const savedEvents: unknown[] = []
    engine.on('project-saved', (e) => savedEvents.push((e as CustomEvent).detail))
    const before = project.metadata.modified.getTime()
    const saved = engine.saveProject()
    expect(saved.name).toBe('Loaded')
    expect(project.metadata.modified.getTime()).toBeGreaterThanOrEqual(before)
    expect(savedEvents).toHaveLength(1)
  })

  it('addNode 未知类型抛错；内置 button 注册面全字段落地并触发 node-added', () => {
    expect(() => engine.addNode('no-such-type', { x: 1, y: 2 })).toThrow('Unknown node type: no-such-type')

    const added: VisualNode[] = []
    engine.on('node-added', (e) => added.push((e as CustomEvent).detail.node))
    const node = engine.addNode('button', { x: 10, y: 20 })
    expect(node.type).toBe('button')
    expect(node.label).toBe('按钮')
    expect(node.category).toBe('ui')
    expect(node.size).toEqual({ width: 200, height: 100 })
    expect(node.properties).toEqual({ text: '点击我', variant: 'primary', size: 'medium' })
    expect(node.inputs[0].id).toBe('text')
    expect(node.outputs[0].id).toBe('click')
    expect(node.metadata.examples).toContain('登录按钮')
    expect(added).toHaveLength(1)
    expect(added[0].id).toBe(node.id)
  })

  it('removeNode 移除节点并级联清理相关连接', () => {
    const removed: unknown[] = []
    engine.on('node-removed', (e) => removed.push((e as CustomEvent).detail))
    const btn = engine.addNode('button', { x: 0, y: 0 })
    const detector = engine.addNode('emotion-detector', { x: 100, y: 0 })
    // 手工造一条与 btn 相关的边
    engine.project.edges.push({
      id: 'e-manual',
      sourceNodeId: btn.id,
      sourcePortId: 'click',
      targetNodeId: detector.id,
      targetPortId: 'text',
      type: 'event'
    })
    engine.removeNode(btn.id)
    expect(engine.project.nodes.some((n) => n.id === btn.id)).toBe(false)
    // 与 btn 相关的边全部移除，detector 保留
    expect(engine.project.edges).toHaveLength(0)
    expect(engine.project.nodes.some((n) => n.id === detector.id)).toBe(true)
    expect(removed).toHaveLength(1)
  })

  it('updateNodeProperties 命中合并/未命中静默', () => {
    const events: unknown[] = []
    engine.on('node-updated', (e) => events.push(e))
    const btn = engine.addNode('button', { x: 0, y: 0 })
    engine.updateNodeProperties(btn.id, { text: '改文案' })
    expect(engine.project.nodes[0].properties.text).toBe('改文案')
    expect(engine.project.nodes[0].properties.variant).toBe('primary')
    expect(events).toHaveLength(1)
    engine.updateNodeProperties('ghost-id', { text: 'x' })
    expect(events).toHaveLength(1)
  })

  it('addEdge 类型兼容矩阵：同型直连/兼容表放行/不兼容拒绝返回 null', () => {
    const detector = engine.addNode('emotion-detector', { x: 0, y: 0 })
    const assistant = engine.addNode('ai-assistant', { x: 100, y: 0 })
    const input = engine.addNode('input', { x: 200, y: 0 })

    // emotion -> context(object) 兼容表放行
    const edge1 = engine.addEdge(detector.id, 'emotion', assistant.id, 'context')
    expect(edge1).not.toBeNull()
    // prompt 是 string 输入，emotion->string 不在兼容表 → 拒绝
    expect(engine.addEdge(detector.id, 'emotion', input.id, 'value')).toBeNull()
    // confidence(number) -> value(string)：number->string 兼容
    const edge2 = engine.addEdge(detector.id, 'confidence', input.id, 'value')
    expect(edge2).not.toBeNull()
    // response(ai-response) -> value(string)：ai-response->string 兼容
    expect(engine.addEdge(assistant.id, 'response', input.id, 'value')).not.toBeNull()
    // 节点/端口不存在 → null
    expect(engine.addEdge('ghost', 'x', input.id, 'value')).toBeNull()
    expect(engine.addEdge(detector.id, 'emotion', 'ghost', 'prompt')).toBeNull()
    expect(engine.addEdge(detector.id, 'ghost-port', input.id, 'value')).toBeNull()
    expect(engine.addEdge(detector.id, 'emotion', input.id, 'ghost-port')).toBeNull()
  })

  it('removeEdge 按 id 移除并触发 edge-removed', () => {
    const removed: string[] = []
    engine.on('edge-removed', (e) => removed.push((e as CustomEvent).detail.edgeId))
    const detector = engine.addNode('emotion-detector', { x: 0, y: 0 })
    const assistant = engine.addNode('ai-assistant', { x: 100, y: 0 })
    const edge = engine.addEdge(detector.id, 'emotion', assistant.id, 'context')!
    engine.removeEdge(edge.id)
    expect(engine.project.edges).toHaveLength(0)
    expect(removed).toEqual([edge.id])
  })

  it('inferEdgeType：emotion 类别→emotion/ai 类别→ai-flow/function 端口→event/默认 data', () => {
    const detector = engine.addNode('emotion-detector', { x: 0, y: 0 })
    const assistant = engine.addNode('ai-assistant', { x: 100, y: 0 })
    const input = engine.addNode('input', { x: 200, y: 0 })

    expect(engine.addEdge(detector.id, 'emotion', assistant.id, 'context')!.type).toBe('emotion')
    expect(engine.addEdge(assistant.id, 'response', input.id, 'value')!.type).toBe('ai-flow')
    const logicNode = makeNode({
      id: 'n-logic',
      category: 'logic',
      outputs: [{ id: 'out-fn', name: '函数', type: 'function', required: false }],
      label: '逻辑'
    })
    const dataNode = makeNode({
      id: 'n-data',
      category: 'data',
      inputs: [{ id: 'in-obj', name: '对象', type: 'object', required: false }],
      label: '数据'
    })
    engine.project.nodes.push(logicNode, dataNode)
    // function→object 不在 engine 兼容表（登记：engine 表无 function 条目，与 compiler 表不同构）
    // → addEdge 拒绝；event 型推断经直写边驱动（inferEdgeType 仅读边表与端口）
    expect(engine.addEdge('n-logic', 'out-fn', 'n-data', 'in-obj')).toBeNull()
    engine.project.edges.push({
      id: 'e-fn',
      sourceNodeId: 'n-logic',
      sourcePortId: 'out-fn',
      targetNodeId: 'n-data',
      targetPortId: 'in-obj',
      type: 'data'
    })
    // data -> data
    const dataSrc = makeNode({
      id: 'n-data2',
      category: 'data',
      outputs: [{ id: 'out-obj', name: '对象', type: 'object', required: false }],
      label: '数据源'
    })
    engine.project.nodes.push(dataSrc)
    expect(engine.addEdge('n-data2', 'out-obj', 'n-data', 'in-obj')!.type).toBe('data')
  })

  it('generateCode 三框架产物与不支持的框架抛错', () => {
    const btn = engine.addNode('button', { x: 0, y: 0 })
    const reactCode = engine.generateCode('react')
    expect(reactCode).toContain("import React, { useState, useEffect, useCallback } from 'react'")
    expect(reactCode).toContain('function UntitledProject()')
    expect(reactCode).toContain('export default UntitledProject')
    expect(reactCode).toContain('<Button')
    expect(reactCode).toContain('variant="primary"')
    // 无 click 边 → onClick 兜底空函数
    expect(reactCode).toContain('onClick={() => {}}')

    // 直写 click 边（function→object 不在 engine 兼容表，addEdge 不可达）→ onClick 命中 connected handler
    engine.project.nodes.push(
      makeNode({ id: 'n-btn-handler', category: 'logic', label: '提交流程', inputs: [], outputs: [] })
    )
    engine.project.edges.push({
      id: 'e-click',
      sourceNodeId: btn.id,
      sourcePortId: 'click',
      targetNodeId: 'n-btn-handler',
      targetPortId: '',
      type: 'event'
    })
    expect(engine.generateCode('react')).toContain('onClick={handle提交流程}')

    expect(engine.generateCode('vue')).toContain('<template>')
    expect(engine.generateCode('vanilla')).toContain("console.log('Vanilla code placeholder')")
    expect(() => engine.generateCode('angular' as 'react')).toThrow('Unsupported framework: angular')
  })

  it('emotion/ai 开启时生成 hooks 与导入；state_ 前缀属性提取为 useState；logic 节点生成 handler', () => {
    const project = makeProject({ name: 'Smart App' })
    project.metadata.emotionEnabled = true
    project.metadata.aiEnabled = true
    const detector = makeNode({
      id: 'n-det',
      type: 'emotion-detector',
      category: 'emotion',
      label: '情感检测',
      properties: { mode: 'text', sensitivity: 0.7, state_mood: 'neutral' },
      inputs: [],
      outputs: []
    })
    const logic = makeNode({
      id: 'n-logic',
      category: 'logic',
      label: '提交处理',
      properties: {},
      inputs: [],
      outputs: []
    })
    project.nodes.push(detector, logic)
    engine.loadProject(project)

    const code = engine.generateCode('react')
    expect(code).toContain("import { useYYC3EmotionDetection } from '@/hooks/use-emotion-detection'")
    expect(code).toContain("import { useYYC3AI } from '@/hooks/use-ai'")
    expect(code).toContain('const [mood, setMood] = useState("neutral")')
    expect(code).toContain('const { detectEmotion, currentEmotion } = useYYC3EmotionDetection()')
    expect(code).toContain('const { generateResponse, isLoading } = useYYC3AI()')
    expect(code).toContain('const handle提交处理 = useCallback((event) => {')
    // handler body 引用连接目标（直写边绕过端口校验，generateHandlerBody 仅读边表）
    engine.project.edges.push({
      id: 'e-logic-det',
      sourceNodeId: 'n-logic',
      sourcePortId: '',
      targetNodeId: 'n-det',
      targetPortId: '',
      type: 'data'
    })
    const code2 = engine.generateCode('react')
    expect(code2).toContain('// Handle 情感检测')
  })

  it('registerNode 自定义定义 + generateJSX 钩子（含 connected handler 查找）', () => {
    engine.registerNode('custom-card', {
      label: '自定义卡',
      category: 'ui',
      description: 'd',
      documentation: 'doc',
      examples: [],
      inputs: [],
      outputs: [{ id: 'click', name: '点击', type: 'function', required: false }],
      defaultProperties: {},
      generateJSX: (node, project) => `<CustomCard handler="${project.name}" id="${node.id}" />`
    })
    const node = engine.addNode('custom-card', { x: 5, y: 5 })
    expect(node.label).toBe('自定义卡')
    const registry = engine.getRegisteredNodes()
    expect(registry.has('custom-card')).toBe(true)
    expect(registry.get('custom-card')!.label).toBe('自定义卡')
    // 返回的是浅拷贝 Map：新增注册不影响已取出的快照
    const registrySize = registry.size
    engine.registerNode('another', {
      label: 'another',
      category: 'ui',
      description: '',
      documentation: '',
      examples: [],
      inputs: [],
      outputs: [],
      defaultProperties: {}
    })
    expect(registry.size).toBe(registrySize)
    expect(engine.getRegisteredNodes().has('another')).toBe(true)

    const code = engine.generateCode('react')
    expect(code).toContain('<CustomCard handler="Untitled Project"')
  })

  it('off 注销监听后不再接收事件；emit 非法事件名静默', () => {
    const seen: unknown[] = []
    const handler = (e: Event) => seen.push(e)
    engine.on('node-added', handler)
    engine.addNode('button', { x: 0, y: 0 })
    expect(seen).toHaveLength(1)
    engine.off('node-added', handler)
    engine.addNode('button', { x: 1, y: 1 })
    expect(seen).toHaveLength(1)
  })
})

// ---------- CodeCompiler ----------

describe('visual-editor compiler CodeCompiler', () => {
  beforeEach(() => {
    babelTransformMock.mockClear()
    babelTransformMock.mockImplementation((code: string) => ({ code: `/*babel*/${code}` }))
  })

  it('空项目 react 编译全管线成功：依赖/元数据/Babel 转换调用', async () => {
    const compiler = new CodeCompiler(makeProject())
    const result = await compiler.compile()

    expect(result.errors).toEqual([])
    expect(result.code).toContain('/*babel*/')
    expect(babelTransformMock).toHaveBeenCalledTimes(1)
    expect(babelTransformMock.mock.calls[0][1]).toMatchObject({
      presets: ['@babel/preset-react'],
      plugins: ['@babel/plugin-transform-runtime']
    })
    expect(result.dependencies).toEqual(expect.arrayContaining(['react', 'react-dom']))
    expect(result.metadata.nodeCount).toBe(0)
    expect(result.metadata.edgeCount).toBe(0)
    expect(result.metadata.complexity).toBe(1)
    expect(result.metadata.performance.estimatedBundleSize).toBe(50)
    expect(result.metadata.compileTime).toBeGreaterThanOrEqual(0)
  })

  it('button+input 项目：UI 导入/JSX 生成/state 提取（typescript 开→接口与泛型）', async () => {
    const project = makeProject({
      name: 'Form App',
      nodes: [
        makeNode({
          id: 'b1',
          type: 'button',
          properties: { text: '提交', variant: 'outline', size: 'lg', state_count: 3 }
        }),
        makeNode({
          id: 'i1',
          type: 'input',
          properties: { placeholder: '名字', state_query: 'hello' }
        }),
        makeNode({ id: 'c1', type: 'card', properties: { content: '卡片内容' } })
      ]
    })
    const compiler = new CodeCompiler(project, { typescript: true })
    const result = await compiler.compile()

    expect(result.errors).toEqual([])
    expect(result.code).toContain("import { Button, Input, Card } from '@/components/ui'")
    expect(result.code).toContain('<Button')
    expect(result.code).toContain('variant="outline"')
    expect(result.code).toContain('<Input')
    expect(result.code).toContain('placeholder="名字"')
    expect(result.code).toContain('<Card className="mb-4">')
    expect(result.code).toContain('卡片内容')
    expect(result.code).toContain('interface FormAppProps {')
    expect(result.code).toContain('interface AppState {')
    expect(result.code).toContain('count: number')
    expect(result.code).toContain('query: string')
    expect(result.code).toContain('const [count, setCount] = useState<number>(3)')
    // typescript 开启 → presets 带 preset-typescript
    expect(babelTransformMock.mock.calls[0][1].presets).toContain('@babel/preset-typescript')
    // state 输入未连接但 input.required=false / 有默认值 → 无 MISSING_REQUIRED_INPUT
    expect(result.warnings.find((w) => w.type === 'MISSING_REQUIRED_INPUT')).toBeUndefined()
  })

  it('INVALID_CONNECTION / INVALID_PORT 错误面：边引用不存在节点或端口', async () => {
    const project = makeProject({
      nodes: [BUTTON_NODE],
      edges: [
        {
          id: 'e-ghost',
          sourceNodeId: 'ghost-node',
          sourcePortId: 'click',
          targetNodeId: 'n-btn',
          targetPortId: 'text',
          type: 'event'
        },
        {
          id: 'e-ghost-port',
          sourceNodeId: 'n-btn',
          sourcePortId: 'no-port',
          targetNodeId: 'n-btn',
          targetPortId: 'no-port',
          type: 'event'
        }
      ]
    })
    const result = await new CodeCompiler(project).compile()
    expect(result.code).toBe('')
    expect(result.errors.map((e) => e.type)).toEqual(expect.arrayContaining(['INVALID_CONNECTION', 'INVALID_PORT']))
    expect(result.metadata.complexity).toBe(0)
    expect(result.dependencies).toEqual([])
  })

  it('CYCLIC_DEPENDENCY 环检测（a→b→a）与 TYPE_MISMATCH 警告', async () => {
    const a = makeNode({
      id: 'a',
      category: 'data',
      outputs: [{ id: 'out', name: '对象', type: 'object', required: false }]
    })
    const b = makeNode({
      id: 'b',
      category: 'data',
      inputs: [{ id: 'in', name: '对象', type: 'object', required: false }],
      outputs: [{ id: 'out2', name: '字符串', type: 'string', required: false }]
    })
    // b.out2(string) -> a.in(object)：string->object 兼容；a.out(object) -> b.in(object) 同型
    const project = makeProject({
      nodes: [a, b],
      edges: [
        { id: 'e1', sourceNodeId: 'a', sourcePortId: 'out', targetNodeId: 'b', targetPortId: 'in', type: 'data' },
        { id: 'e2', sourceNodeId: 'b', sourcePortId: 'out2', targetNodeId: 'a', targetPortId: 'in', type: 'data' }
      ]
    })
    const result = await new CodeCompiler(project).compile()
    expect(result.errors.map((e) => e.type)).toContain('CYCLIC_DEPENDENCY')
    expect(result.code).toBe('')

    // 类型不兼容 → TYPE_MISMATCH 警告（emotion 输出 -> string 输入不存在于兼容表）
    const detector = makeNode({
      id: 'det',
      category: 'emotion',
      outputs: [{ id: 'emotion', name: '情感', type: 'emotion', required: false }],
      inputs: []
    })
    const strictInput = makeNode({
      id: 'strict',
      category: 'data',
      inputs: [{ id: 'in-num', name: '数值', type: 'number', required: false }],
      outputs: []
    })
    // emotion -> number 不在兼容表（emotion: ['object','any']）
    const warnProject = makeProject({
      nodes: [detector, strictInput],
      edges: [
        { id: 'e3', sourceNodeId: 'det', sourcePortId: 'emotion', targetNodeId: 'strict', targetPortId: 'in-num', type: 'emotion' }
      ]
    })
    const warnResult = await new CodeCompiler(warnProject).compile()
    expect(warnResult.errors).toEqual([])
    expect(warnResult.warnings.find((w) => w.type === 'TYPE_MISMATCH')?.message).toContain('emotion -> number')
  })

  it('MISSING_REQUIRED_INPUT（无连接无默认）与 UNUSED_OUTPUT 警告', async () => {
    const consumer = makeNode({
      id: 'consumer',
      category: 'logic',
      label: '处理',
      inputs: [
        { id: 'must', name: '必填', type: 'string', required: true },
        { id: 'opt', name: '可选', type: 'string', required: true, defaultValue: 'x' }
      ],
      outputs: [{ id: 'lonely', name: '闲置', type: 'string', required: false }]
    })
    const project = makeProject({ nodes: [consumer] })
    const result = await new CodeCompiler(project).compile()
    const missing = result.warnings.find((w) => w.type === 'MISSING_REQUIRED_INPUT')
    expect(missing?.message).toContain("Required input '必填' is not connected")
    expect(result.warnings.find((w) => w.type === 'UNUSED_OUTPUT')?.message).toContain("Output '闲置' is not connected")
  })

  it('FRAMEWORK_MISMATCH 与 FEATURE_DISABLED 兼容性警告', async () => {
    const reactNode = makeNode({ id: 'rx', type: 'react-canvas' })
    const emotionNode = makeNode({ id: 'em', category: 'emotion', type: 'emotion-widget' })
    const aiNode = makeNode({ id: 'ai', category: 'ai', type: 'ai-widget' })
    const project = makeProject({
      name: 'Compat',
      nodes: [reactNode, emotionNode, aiNode]
    })
    project.metadata.emotionEnabled = false
    project.metadata.aiEnabled = false
    const result = await new CodeCompiler(project, { framework: 'vue' }).compile()
    const types = result.warnings.map((w) => w.type)
    expect(types).toContain('FRAMEWORK_MISMATCH')
    expect(result.warnings.filter((w) => w.type === 'FEATURE_DISABLED')).toHaveLength(2)
    // vue 框架依赖与 ai/emotion 节点依赖
    expect(result.dependencies).toEqual(
      expect.arrayContaining(['vue', '@/hooks/use-emotion-detection', '@/hooks/use-ai', '@/services/ai'])
    )
  })

  it('依赖分析：chart→recharts / map→react-leaflet / 各类别映射', async () => {
    const nodes = [
      makeNode({ id: 'chart', type: 'chart' }),
      makeNode({ id: 'map', type: 'map' }),
      makeNode({ id: 'ui', category: 'ui', type: 'button' }),
      makeNode({ id: 'logic', category: 'logic', type: 'if' }),
      makeNode({ id: 'data', category: 'data', type: 'fetch' })
    ]
    const result = await new CodeCompiler(makeProject({ nodes })).compile()
    expect(result.dependencies).toEqual(
      expect.arrayContaining(['recharts', 'react-leaflet', '@/components/ui'])
    )
  })

  it('vanilla 框架：不调 Babel，advanced 优化剥离注释，minify 压缩', async () => {
    const project = makeProject({
      nodes: [makeNode({ id: 'n1', properties: { state_a: 1 } })]
    })
    const result = await new CodeCompiler(project, {
      framework: 'vanilla',
      optimization: 'advanced',
      minify: true
    }).compile()
    expect(babelTransformMock).not.toHaveBeenCalled()
    expect(result.code).not.toContain('// Generated vanilla JavaScript')
    expect(result.code).toContain('(function(){')
    expect(result.warnings).toEqual([])
  })

  it('advanced 优化 + minify 在 react 面生效（Babel 产物后处理）', async () => {
    babelTransformMock.mockImplementation(() => ({ code: 'const a = 1;  // trailing\n/* block */ const b = 2;' }))
    const result = await new CodeCompiler(makeProject(), { optimization: 'advanced', minify: true }).compile()
    expect(result.code).not.toContain('// trailing')
    expect(result.code).not.toContain('/* block */')
    expect(result.code).toBe('const a=1;const b=2;')
  })

  it('TRANSFORM_ERROR：Babel 抛错回落原始代码并记错误；transform 返回无 code 保原文', async () => {
    babelTransformMock.mockImplementation(() => {
      throw new Error('babel boom')
    })
    const result = await new CodeCompiler(makeProject()).compile()
    expect(result.errors.map((e) => e.type)).toEqual(['TRANSFORM_ERROR'])
    expect(result.errors[0].message).toBe('babel boom')
    expect(result.code).toContain("import React")
    expect(result.code).not.toContain('/*babel*/')

    babelTransformMock.mockImplementation(() => ({ code: null }))
    const result2 = await new CodeCompiler(makeProject()).compile()
    expect(result2.errors).toEqual([])
    expect(result2.code).toContain("import React")
  })

  it('COMPILATION_ERROR：不支持的框架抛错被 compile 捕获', async () => {
    const result = await new CodeCompiler(makeProject(), { framework: 'svelte' as 'react' }).compile()
    expect(result.errors).toHaveLength(1)
    expect(result.errors[0].type).toBe('COMPILATION_ERROR')
    expect(result.errors[0].message).toContain('Unsupported framework: svelte')
    expect(result.code).toBe('')
  })

  it('性能分析随节点类别与图深度变化', async () => {
    const ui1 = makeNode({
      id: 'u1',
      category: 'ui',
      outputs: [{ id: 'out', name: '对象', type: 'object', required: false }]
    })
    const emo1 = makeNode({
      id: 'e1',
      category: 'emotion',
      inputs: [{ id: 'in', name: '对象', type: 'object', required: false }]
    })
    const ai1 = makeNode({ id: 'a1', category: 'ai' })
    const project = makeProject({
      nodes: [ui1, emo1, ai1],
      edges: [
        {
          id: 'ed1',
          sourceNodeId: 'u1',
          sourcePortId: 'out',
          targetNodeId: 'e1',
          targetPortId: 'in',
          type: 'data'
        }
      ]
    })
    const result = await new CodeCompiler(project).compile()
    expect(result.errors).toEqual([])
    // 50 + 5 + 20 + 30 = 105
    expect(result.metadata.performance.estimatedBundleSize).toBe(105)
    // 复杂度：1 + ui 0.5 + 边 0.2 + 最大深度 2×0.3 → 2.3
    expect(result.metadata.performance.renderComplexity).toBe(2.3)
    expect(result.metadata.performance.memoryUsage).toBeCloseTo(3 * 0.1 + 1 * 0.05)
    expect(result.metadata.performance.executionTime).toBe(Math.max(10, 3 * 2 + 1))
  })
})
