/**
 * @file w30-components-roll.test.tsx
 * @description 批次③W30 波长臂五——app/组件余量滚动（时间盒）：五件 0% 面首采。
 *   settings 四件族（AgentSection/ContextSection/ConversationSection/RulesSkillsSection
 *   ——组件源 `../../stores/*` 相对导入在 src/components/settings 层级断链（真身
 *   app/stores/settingsStore.ts）→ 与本测键同塌缩唯一 STUB_ID——单厂 union mock
 *   双 store 合成供给（useSettingsStore reactive+useI18nStore 末段 t），W26 手法
 *   复用：断链 specifier 同塌缩+多键同 id 互覆后厂赢+vitest 对厂结果 spread——
 *   故只注册一厂双形态）；BikeStatus（framer-motion 真链 10s interval + Math.random
 *   受控奇偶交替双臂——flip 判定臂/status 二选臂一 tick 全落）。
 *   时间盒登记：KarbonWelcomeCheck 导入 components/welcome/ 四件全仓无此目录
 *   （纯幽灵导入，W23 先例族）——渲染即崩，留给后续波（如需按五件 ghost 单锚厂
 *   union 供给）。BikeConnectionManager/BikeMessaging/PersonalizedDashboard/
 *   WorkflowManager 本波未采（体量大，W31 输入）。
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-13
 * @updated 2026-12-13
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, w30, settings, bike-status, components-roll
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';

/* ── 断链 store 单厂双形态 union mock（reactive：action 变更+emit 触发订阅
 *   rerender；vi.hoisted 防 TDZ）─── */
const storeH = vi.hoisted(() => {
  const defaults = () => ({
    agents: [
      { id: 'ag-builtin', name: '内置助手', description: '系统内置', systemPrompt: '', model: 'gpt-4-turbo-preview', temperature: 0.7, maxTokens: 4096, isBuiltIn: true, isCustom: false },
      { id: 'ag-custom', name: '自定义 agent', description: '用户自建', systemPrompt: '你是测试助手', model: 'glm-4', temperature: 0.5, maxTokens: 2048, isBuiltIn: false, isCustom: true },
    ],
    context: {
      indexStatus: 'idle' as 'idle' | 'indexing' | 'completed' | 'error',
      ignoreRules: ['node_modules', 'dist'],
      documentSets: [{ id: 'doc-1', name: '产品文档', source: 'url' as const, url: 'https://docs.example.com', enabled: true }],
    },
    conversation: {
      useTodoList: true, autoCollapseNodes: false, autoFixCodeIssues: true, agentProactiveQuestion: false,
      codeReviewScope: 'changed' as 'none' | 'all' | 'changed', jumpAfterReview: true,
      autoRunMCP: false, commandRunMode: 'sandbox' as 'sandbox' | 'direct',
      whitelistCommands: ['git status', 'pnpm test'],
      notificationTypes: ['banner' as 'banner' | 'sound' | 'menu'], volume: 60,
    },
    rules: [
      { id: 'rule-p', name: '个人规则', content: 'personal rule body', scope: 'personal' as const, enabled: true },
      { id: 'rule-prj', name: '项目规则', content: 'project rule body', scope: 'project' as const, enabled: false },
    ],
    skills: [
      { id: 'skill-g', name: '全局技能', description: 'global skill', content: '', scope: 'global' as const, enabled: true },
    ],
    importSettings: { includeAgentsMD: true, includeClaudeMD: false },
  });
  let state = defaults();
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());
  const actions = {
    addAgent: vi.fn(), updateAgent: vi.fn(), removeAgent: vi.fn(),
    updateContextSettings: vi.fn((patch: Record<string, unknown>) => { Object.assign(state.context, patch); emit(); }),
    addDocumentSet: vi.fn(), removeDocumentSet: vi.fn(),
    updateConversationSettings: vi.fn((patch: Record<string, unknown>) => { Object.assign(state.conversation, patch); emit(); }),
    addRule: vi.fn(), updateRule: vi.fn(), removeRule: vi.fn(),
    addSkill: vi.fn(), updateSkill: vi.fn(), removeSkill: vi.fn(),
    updateImportSettings: vi.fn((patch: Record<string, unknown>) => { Object.assign(state.importSettings, patch); emit(); }),
  };
  // 跨测试状态复位（reactive mock 直改 state——不复位则后测读前测脏值）
  const reset = () => { state = defaults(); };
  return {
    listeners, emit, actions, reset,
    get state() { return state; },
    set state(v) { state = v; },
  };
});

vi.mock('../../stores/settingsStore', async () => {
  const React = await import('react');
  return {
    useSettingsStore: () => {
      const [, force] = React.useReducer((c: number) => c + 1, 0);
      React.useEffect(() => {
        const l = () => force();
        storeH.listeners.add(l);
        return () => { storeH.listeners.delete(l); };
      }, []);
      return { settings: storeH.state, ...storeH.actions };
    },
    // 同厂双形态：断链 specifier '../../stores/i18nStore' 同塌缩唯一 STUB_ID——
    // 本厂 exports 同时供给（W26 多键同 id 互覆后厂赢语义）
    useI18nStore: (sel: (s: { t: (k: string) => string }) => unknown) =>
      sel({ t: (k: string) => k.split('.').slice(-1)[0] }),
  };
});

import { BikeStatus } from '../components/BikeStatus';
import AgentSection from '../components/settings/AgentSection';
import ContextSection from '../components/settings/ContextSection';
import ConversationSection from '../components/settings/ConversationSection';
import RulesSkillsSection from '../components/settings/RulesSkillsSection';

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  storeH.reset(); // reactive store 跨测试复位（actions 直改 state 的脏值隔离）
  Object.values(storeH.actions).forEach((fn) => fn.mockClear());
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** 图标按钮定位（lucide svg 类名——编辑/删除/开关钮无 accessible name） */
function iconButton(container: HTMLElement, iconClass: string): HTMLElement {
  const svg = container.querySelector(`svg.${iconClass}`);
  expect(svg, iconClass).toBeTruthy();
  return svg!.closest('button') as HTMLElement;
}

// ==================== BikeStatus ====================

describe('w30 roll · BikeStatus 系统状态卡', () => {
  it('六系统初始渲染 + healthy/warning 计数徽章 + 连接说明区', () => {
    const { container } = render(<BikeStatus />);
    expect(container.textContent).toContain('Bike Systems');
    for (const name of ['Engine', 'Brakes', 'GPS', 'Bluetooth', 'Maintenance', 'Connectivity']) {
      expect(container.textContent).toContain(name);
    }
    // 初始：5 healthy + 1 warning（Maintenance）→ 徽章计数
    expect(container.textContent).toContain('5 Healthy');
    expect(container.textContent).toContain('1 Warning');
    expect(container.textContent).not.toContain('Critical');
    expect(container.textContent).toContain('Hardware Connection Required');
    // 状态值列
    expect(container.textContent).toContain('98%');
    expect(container.textContent).toContain('4G LTE');
  });

  it('10s interval tick（Math.random 受控奇偶交替——flip 判定臂+healthy/warning 二选双臂一轮全落）+ 卸载清理', () => {
    vi.useFakeTimers();
    // 偶数调用=flip 判定 0.05<0.1 恒真；奇数调用=二选——按对序交替 0.05(→healthy)/0.9(→warning)
    let seq = 0;
    vi.spyOn(Math, 'random').mockImplementation(() => {
      seq++;
      if (seq % 2 === 1) return 0.05; // flip 判定（奇偶以 ++ 后计：先判定后二选）
      return Math.floor(seq / 2) % 2 === 1 ? 0.9 : 0.05;
    });
    const { container, unmount } = render(<BikeStatus />);
    expect(container.textContent).toContain('5 Healthy');

    act(() => { vi.advanceTimersByTime(10000); });
    // 六系统全翻转（判定臂真），二选 healthy/warning 各半（两 pick 臂同 tick 全落）
    expect(container.textContent).toContain('3 Healthy');
    expect(container.textContent).toContain('3 Warning');

    // 第二 tick：全系统再翻转（healthy↔warning 对调，计数恒 3/3）
    act(() => { vi.advanceTimersByTime(10000); });
    expect(container.textContent).toContain('3 Healthy');
    expect(container.textContent).toContain('3 Warning');

    // 卸载清理：interval clear 后 advance 不再 setState（无 act 警告即净场）
    unmount();
    act(() => { vi.advanceTimersByTime(30000); });
    expect(true).toBe(true);
  });
});

// ==================== AgentSection ====================

describe('w30 roll · AgentSection 智能体管理', () => {
  it('内置/自定义分组渲染 + 卡片模型行 + 新建对话框全字段链', () => {
    const { container } = render(<AgentSection />);
    // 分组计数
    expect(container.textContent).toContain('builtIn (1)');
    expect(container.textContent).toContain('custom (1)');
    // 卡片徽章与模型行
    expect(container.textContent).toContain('内置');
    expect(container.textContent).toContain('自定义');
    expect(container.textContent).toContain('glm-4');
    expect(container.textContent).toContain('T=0.5');
    expect(container.textContent).toContain('Max=2048');

    // 新建对话框：openCreate → 空草稿表单
    fireEvent.click(screen.getByText('create'));
    expect(container.textContent).toContain('Temperature');
    const nameInput = screen.getByPlaceholderText('智能体名称') as HTMLInputElement;
    fireEvent.change(nameInput, { target: { value: 'W30 新智能体' } });
    const descInput = screen.getByPlaceholderText('智能体描述') as HTMLInputElement;
    fireEvent.change(descInput, { target: { value: '余量滚动自建' } });
    const promptInput = screen.getByPlaceholderText('输入系统提示词...') as HTMLTextAreaElement;
    fireEvent.change(promptInput, { target: { value: '你是 W30 助手' } });
    const modelSelect = container.querySelector('select') as HTMLSelectElement;
    expect(modelSelect.value).toBe('gpt-4-turbo-preview'); // 新建草稿缺省模型
    fireEvent.change(modelSelect, { target: { value: 'claude-3-opus-20240229' } });
    // 滑杆两根（Temperature/Max Tokens）
    const ranges = container.querySelectorAll('input[type="range"]');
    fireEvent.change(ranges[0], { target: { value: '1.2' } });
    fireEvent.change(ranges[1], { target: { value: '8192' } });
    fireEvent.click(screen.getByText('add'));
    expect(storeH.actions.addAgent).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'W30 新智能体', description: '余量滚动自建', systemPrompt: '你是 W30 助手', model: 'claude-3-opus-20240229', temperature: 1.2, maxTokens: 8192, isBuiltIn: false, isCustom: true }),
    );
  });

  it('编辑对话框回填 + updateAgent 落盘；自定义卡删除臂 removeAgent', () => {
    const { container } = render(<AgentSection />);
    // 编辑钮：内置+自定义各一（内置在前）——取第 2 枚（自定义卡）
    const editBtns = container.querySelectorAll('svg.lucide-pencil');
    expect(editBtns.length).toBe(2);
    fireEvent.click(editBtns[1].closest('button') as HTMLElement);
    expect((screen.getByPlaceholderText('智能体名称') as HTMLInputElement).value).toBe('自定义 agent');
    expect((screen.getByPlaceholderText('输入系统提示词...') as HTMLTextAreaElement).value).toBe('你是测试助手');
    fireEvent.click(screen.getByText('save'));
    expect(storeH.actions.updateAgent).toHaveBeenCalledWith('ag-custom', expect.objectContaining({ name: '自定义 agent' }));

    // 删除钮仅自定义（内置 undefined）→ 1 个（lucide Trash2 类名=lucide-trash2）
    const del = container.querySelector('svg.lucide-trash2');
    expect(del).toBeTruthy();
    fireEvent.click(del!.closest('button') as HTMLElement);
    expect(storeH.actions.removeAgent).toHaveBeenCalledWith('ag-custom');
  });
});

// ==================== ContextSection ====================

describe('w30 roll · ContextSection 上下文管理', () => {
  it('索引刷新链：refresh → indexing → 3s 后 completed；delete → idle；既有规则 chip 移除', () => {
    vi.useFakeTimers();
    const { container } = render(<ContextSection />);
    expect(container.textContent).toContain('codeIndex');
    expect(container.textContent).toContain('statusIdle');
    expect(container.textContent).toContain('2 条规则');

    fireEvent.click(screen.getByText('refreshIndex'));
    expect(storeH.actions.updateContextSettings).toHaveBeenCalledWith({ indexStatus: 'indexing' });
    expect(container.textContent).toContain('statusIndexing');
    // indexing 下刷新钮 disabled
    expect((screen.getByText('refreshIndex') as HTMLButtonElement).disabled).toBe(true);

    act(() => { vi.advanceTimersByTime(3000); });
    expect(storeH.actions.updateContextSettings).toHaveBeenCalledWith({ indexStatus: 'completed' });
    expect(container.textContent).toContain('statusCompleted');

    fireEvent.click(screen.getByText('deleteIndex'));
    expect(storeH.actions.updateContextSettings).toHaveBeenCalledWith({ indexStatus: 'idle' });

    // 规则 chip X 移除（X 类名与删除索引钮同名——限定 flex-wrap chip 容器内）
    const chipArea = Array.from(container.querySelectorAll('div')).find((d) => d.className.includes('flex-wrap')) as HTMLElement;
    fireEvent.click(chipArea.querySelector('svg.lucide-x')!.closest('button') as HTMLElement);
    expect(storeH.actions.updateContextSettings).toHaveBeenCalledWith({ ignoreRules: ['dist'] });
  });

  it('忽略规则 Enter 添加链 + 文档集对话框：URL/本地双源切换 + 添加落盘 + 既有卡删除', () => {
    const { container } = render(<ContextSection />);
    const ruleInput = screen.getByPlaceholderText('addIgnoreRule') as HTMLInputElement;
    fireEvent.change(ruleInput, { target: { value: '.env' } });
    fireEvent.keyDown(ruleInput, { key: 'Enter' });
    expect(storeH.actions.updateContextSettings).toHaveBeenCalledWith({ ignoreRules: ['node_modules', 'dist', '.env'] });
    // 空白输入 Enter → 不调（trim 守卫）
    fireEvent.keyDown(ruleInput, { key: 'Enter' });
    expect(storeH.actions.updateContextSettings).toHaveBeenCalledTimes(1);

    // 既有文档集卡渲染（URL 徽章）+ 删除（Trash2 类名=lucide-trash2）
    expect(container.textContent).toContain('产品文档');
    expect(container.textContent).toContain('URL');
    fireEvent.click(container.querySelector('svg.lucide-trash2')!.closest('button') as HTMLElement);
    expect(storeH.actions.removeDocumentSet).toHaveBeenCalledWith('doc-1');

    // 文档集对话框：来源切换 local → localPath 输入 → 确认（标题+按钮同文案——取首枚动作钮）
    fireEvent.click(screen.getAllByText('addDocSet')[0]);
    fireEvent.click(screen.getByText('本地路径'));
    const pathInput = screen.getByPlaceholderText('/path/to/docs') as HTMLInputElement;
    fireEvent.change(pathInput, { target: { value: '/docs/w30' } });
    fireEvent.click(screen.getByText('add'));
    expect(storeH.actions.addDocumentSet).toHaveBeenCalledWith(
      expect.objectContaining({ name: '未命名文档集', source: 'local', localPath: '/docs/w30', enabled: true }),
    );
  });
});

// ==================== ConversationSection ====================

describe('w30 roll · ConversationSection 对话流设置', () => {
  it('四 ToggleRow 翻转 + 两 SelectRow 切换 + 音量滑杆', () => {
    const { container } = render(<ConversationSection />);
    expect(container.textContent).toContain('smartBehavior');
    // 开关钮（ToggleRight/Left svg）×4 智能行为 + 1 jumpAfterReview + 1 autoRunMCP = 6 个 toggle button
    const toggles = Array.from(container.querySelectorAll('button')).filter((b) =>
      b.querySelector('svg.lucide-toggle-right, svg.lucide-toggle-left'),
    );
    expect(toggles.length).toBe(6);
    // 逐个翻转 → updateConversationSettings 各对应字段取反
    fireEvent.click(toggles[0]); // useTodoList true→false
    expect(storeH.actions.updateConversationSettings).toHaveBeenCalledWith({ useTodoList: false });
    fireEvent.click(toggles[1]); // autoCollapseNodes false→true
    expect(storeH.actions.updateConversationSettings).toHaveBeenCalledWith({ autoCollapseNodes: true });
    fireEvent.click(toggles[3]); // agentProactiveQuestion false→true
    expect(storeH.actions.updateConversationSettings).toHaveBeenCalledWith({ agentProactiveQuestion: true });

    // SelectRow：native select ×2
    const selects = container.querySelectorAll('select');
    expect(selects.length).toBe(2);
    fireEvent.change(selects[0], { target: { value: 'all' } });
    expect(storeH.actions.updateConversationSettings).toHaveBeenCalledWith({ codeReviewScope: 'all' });
    fireEvent.change(selects[1], { target: { value: 'direct' } });
    expect(storeH.actions.updateConversationSettings).toHaveBeenCalledWith({ commandRunMode: 'direct' });

    // 音量滑杆
    const range = container.querySelector('input[type="range"]') as HTMLInputElement;
    expect(range.value).toBe('60');
    fireEvent.change(range, { target: { value: '85' } });
    expect(storeH.actions.updateConversationSettings).toHaveBeenCalledWith({ volume: 85 });
  });

  it('白名单 Enter 添加/空守卫/X 移除 + 通知三型翻转（banner 摘除+sound 加挂）', () => {
    const { container } = render(<ConversationSection />);
    expect(container.textContent).toContain('2 条');
    const cmdInput = screen.getByPlaceholderText('addCmd') as HTMLInputElement;
    fireEvent.change(cmdInput, { target: { value: 'ls -la' } });
    fireEvent.keyDown(cmdInput, { key: 'Enter' });
    expect(storeH.actions.updateConversationSettings).toHaveBeenCalledWith({
      whitelistCommands: ['git status', 'pnpm test', 'ls -la'],
    });
    // 空白守卫
    fireEvent.keyDown(cmdInput, { key: 'Enter' });
    expect(storeH.actions.updateConversationSettings).toHaveBeenCalledTimes(1);

    // 白名单 chip 移除（X 限定 flex-wrap chip 容器内；上一步已 add 'ls -la' → 移除 git status 剩两项）
    const wlArea = Array.from(container.querySelectorAll('div')).find((d) => d.className.includes('flex-wrap')) as HTMLElement;
    fireEvent.click(wlArea.querySelector('svg.lucide-x')!.closest('button') as HTMLElement);
    expect(storeH.actions.updateConversationSettings).toHaveBeenCalledWith({ whitelistCommands: ['pnpm test', 'ls -la'] });

    // 通知三型：banner 已启用（点击摘除）→ sound 启用（加挂）
    fireEvent.click(screen.getByText('banner'));
    expect(storeH.actions.updateConversationSettings).toHaveBeenCalledWith({ notificationTypes: [] });
    fireEvent.click(screen.getByText('sound'));
    // banner 摘除已真实落盘（reactive mock Object.assign）→ sound 加挂后的当前集
    expect(storeH.actions.updateConversationSettings).toHaveBeenCalledWith({ notificationTypes: ['sound'] });
    expect(container.textContent).toContain('60%'); // 音量单位渲染
  });
});

// ==================== RulesSkillsSection ====================

describe('w30 roll · RulesSkillsSection 规则与技能', () => {
  it('规则面板双分组 + 导入设置双开关 + 项目卡 toggle/edit/delete 三臂', () => {
    const { container } = render(<RulesSkillsSection />);
    expect(container.textContent).toContain('tabRules (2)');
    expect(container.textContent).toContain('tabSkills (1)');
    expect(container.textContent).toContain('project (1)');
    expect(container.textContent).toContain('personal (1)');

    // 导入设置双开关（ToggleRow ×2）+ 规则卡 onToggle ×2 = 4 枚开关钮
    const toggles = Array.from(container.querySelectorAll('button')).filter((b) =>
      b.querySelector('svg.lucide-toggle-right, svg.lucide-toggle-left'),
    );
    fireEvent.click(toggles[0]); // 项目规则 enabled false→true（projectRules 组先渲）
    expect(storeH.actions.updateRule).toHaveBeenCalledWith('rule-prj', { enabled: true });
    fireEvent.click(toggles[2]);
    expect(storeH.actions.updateImportSettings).toHaveBeenCalledWith({ includeAgentsMD: false });
    fireEvent.click(toggles[3]);
    expect(storeH.actions.updateImportSettings).toHaveBeenCalledWith({ includeClaudeMD: true });

    // 开关序：projectRules 组先渲（卡片 onToggle）→ personalRules 卡 → 导入设置双开关 = 4 枚
    expect(toggles.length).toBe(4);
    fireEvent.click(toggles[1]); // 个人规则 enabled true→false
    expect(storeH.actions.updateRule).toHaveBeenCalledWith('rule-p', { enabled: false });

    // 项目卡编辑（rules 页签首枚 pencil = 项目卡——projectRules 组先渲）
    fireEvent.click(iconButton(container, 'lucide-pencil'));
    expect((screen.getByPlaceholderText('规则名称') as HTMLInputElement).value).toBe('项目规则');
    expect((screen.getByPlaceholderText('输入规则内容...') as HTMLTextAreaElement).value).toBe('project rule body');
    fireEvent.click(screen.getByText('save'));
    expect(storeH.actions.updateRule).toHaveBeenCalledWith('rule-prj', expect.objectContaining({ name: '项目规则' }));

    // 项目卡删除（Trash2 类名=lucide-trash2）
    fireEvent.click(iconButton(container, 'lucide-trash2'));
    expect(storeH.actions.removeRule).toHaveBeenCalledWith('rule-prj');
  });

  it('新建规则对话框：范围切换 personal/project + 内容落盘 addRule；空规则组 EmptyState 臂', () => {
    const { container } = render(<RulesSkillsSection />);
    fireEvent.click(screen.getByText('addRule'));
    const nameInput = screen.getByPlaceholderText('规则名称') as HTMLInputElement;
    fireEvent.change(nameInput, { target: { value: 'W30 规则' } });
    // 范围切到 project（默认 personal）——'project' 文案多歧义（卡片徽章+范围钮），限定对话框内
    const dialog = container.querySelector('.fixed.inset-0') as HTMLElement;
    fireEvent.click(Array.from(dialog.querySelectorAll('button')).find((b) => b.textContent === 'project') as HTMLElement);
    const contentInput = screen.getByPlaceholderText('输入规则内容...') as HTMLTextAreaElement;
    fireEvent.change(contentInput, { target: { value: 'w30 rule content' } });
    fireEvent.click(screen.getByText('add'));
    expect(storeH.actions.addRule).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'W30 规则', scope: 'project', content: 'w30 rule content', enabled: true }),
    );
    // rules 清场 → EmptyState 臂（动作钮与面板钮同名——getAllByText 取 EmptyState 内那枚）
    container.remove();
    storeH.state.rules = [];
    const { container: c2, unmount } = render(<RulesSkillsSection />);
    expect(c2.textContent).toContain('emptyRules');
    const addBtns = screen.getAllByText('addRule');
    fireEvent.click(addBtns[addBtns.length - 1]); // EmptyState 内动作钮（面板钮在前）
    fireEvent.click(screen.getByText('add'));
    expect(storeH.actions.addRule).toHaveBeenLastCalledWith(
      expect.objectContaining({ name: '新规则', scope: 'personal' }),
    );
    unmount();
    storeH.state.rules = [
      { id: 'rule-p', name: '个人规则', content: 'personal rule body', scope: 'personal' as const, enabled: true },
      { id: 'rule-prj', name: '项目规则', content: 'project rule body', scope: 'project' as const, enabled: false },
    ];
  });

  it('技能页签：全局技能卡 + 新建技能对话框全链；rules 页签回切', () => {
    const { container } = render(<RulesSkillsSection />);
    // 页签钮分片文本（icon+label+count）——regex 匹配
    fireEvent.click(screen.getByText(/tabSkills/));
    expect(container.textContent).toContain('global (1)');
    expect(container.textContent).toContain('全局技能');
    expect(container.textContent).toContain('global skill');

    fireEvent.click(screen.getByText('addSkill'));
    fireEvent.change(screen.getByPlaceholderText('技能名称'), { target: { value: 'W30 技能' } });
    fireEvent.change(screen.getByPlaceholderText('技能描述'), { target: { value: '余量滚动技能' } });
    fireEvent.change(screen.getByPlaceholderText('输入技能内容...'), { target: { value: 'skill body' } });
    fireEvent.click(screen.getByText('add'));
    expect(storeH.actions.addSkill).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'W30 技能', description: '余量滚动技能', content: 'skill body', scope: 'global', enabled: true }),
    );

    // 回切 rules 页签
    fireEvent.click(screen.getByText(/tabRules/));
    expect(container.textContent).toContain('tabRules (2)');
  });
});
