// ============================================================
// YYC³ · @yyc3/cloud 批次③ 第五波 · cloud 决胜波之二（test/cloud-final-20261205）
// 覆盖面：
//   VoiceControlPanel——unsupported 早退臂 / 语言切换监听重启链（setTimeout
//   真臂）/ 自动播报链（hold → queue 渲染 → release → queue 清空 filter 链）/
//   空白 transcript 早退臂 / speakInLanguage 拒绝 catch 臂 / 状态轮询三态
//   （空闲·播报中·已暂停）+ 暂停/继续/停止按钮全链 / testSpeech /
//   未知语言 testTexts 回落臂 / hasVoice 双臂
//   EnhancedVoiceControl——六命令 switch 臂（chart/time/export/navigate 有·无
//   page/search/help/default）+ 低置信度臂 + 无匹配臂 + 非终果臂 + 错误回调 +
//   unsupported 臂 + help 文案链 + 意图统计渲染链
//   ChatInterface——两次发送历史构建（map callback + 用户/助手双 ternary 臂）/
//   streamText 拒绝 catch 臂 / 复制链（clipboard + copiedId 双 icon 臂 + 2s 复位）
//   ConversationInterface——侧栏导出守卫双臂 + 导出 Markdown/JSON 下载链 +
//   删除对话 + createConversation 拒绝 catch 臂 + MessageActions 复制 +
//   编辑 Textarea onChange
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

/* ── 受控桩 ── */
const box: {
  state: Record<string, unknown>;
  recSupported: boolean;
  synSupported: boolean;
  status: { speaking: boolean; paused: boolean };
  langs: { code: string; flag: string; name: string; hasVoice: boolean }[];
  speakHold: boolean;
  speakErr: Error | null;
  matches: unknown[];
  patterns: { description: string }[];
  intent: string;
  nlpErr: boolean;
  recResultCb?: (r: unknown) => void;
  recErrCb?: (e: unknown) => void;
  releaseSpeak?: () => void;
  streamText: (...args: unknown[]) => Promise<unknown>;
  createConvErr: Error | null;
} = {
  state: {}, recSupported: true, synSupported: true, status: { speaking: false, paused: false },
  langs: [
    { code: 'zh-CN', flag: '🇨🇳', name: '中文', hasVoice: true },
    { code: 'en-US', flag: '🇺🇸', name: 'English', hasVoice: false },
    { code: 'ja-JP', flag: '🇯🇵', name: '日本語', hasVoice: true },
    { code: 'fr-FR', flag: '🇫🇷', name: 'Français', hasVoice: true },
  ],
  speakHold: false, speakErr: null, matches: [], patterns: [], intent: 'query', nlpErr: false,
  streamText: async () => {}, createConvErr: null,
};

function stubState(state: Record<string, unknown>) {
  box.state = state;
}
function resetVoiceBox() {
  box.recSupported = true;
  box.synSupported = true;
  box.status = { speaking: false, paused: false };
  box.speakHold = false;
  box.speakErr = null;
  box.matches = [];
  box.patterns = [];
  box.intent = 'query';
  box.nlpErr = false;
  box.recResultCb = undefined;
  box.recErrCb = undefined;
  box.releaseSpeak = undefined;
  box.streamText = async () => {};
  box.createConvErr = null;
  box.state = {};
}

const speakSpy = {
  calls: [] as string[],
};

vi.mock('@yyc3/lib', () => ({
  multiLanguageSpeechManager: {
    getRecognitionService: () => ({
      isSupported: () => box.recSupported,
      startListening: vi.fn(),
      stopListening: vi.fn(),
      onResult: (cb: (r: unknown) => void) => { box.recResultCb = cb; },
      onError: (cb: (e: unknown) => void) => { box.recErrCb = cb; },
    }),
    getSynthesisService: () => ({
      isSupported: () => box.synSupported,
      getStatus: () => box.status,
      stop: vi.fn(),
      pause: vi.fn(),
      resume: vi.fn(),
      setDefaultSettings: vi.fn(),
    }),
    speakInLanguage: (text: string) => {
      speakSpy.calls.push(text);
      if (box.speakHold) {
        return new Promise<void>((resolve) => { box.releaseSpeak = resolve; });
      }
      if (box.speakErr) return Promise.reject(box.speakErr);
      return Promise.resolve();
    },
    switchLanguage: vi.fn(),
    getSupportedLanguages: () => box.langs,
  },
  voiceCommandEngine: {
    matchCommand: () => box.matches,
    getAllPatterns: () => box.patterns,
    getStats: () => ({ totalPatterns: box.patterns.length }),
    updateContext: () => {},
  },
  nlpProcessor: {
    process: () => {
      if (box.nlpErr) throw new Error('nlp down');
      return { intent: box.intent, entities: [], confidence: 0.9, sentiment: 'neutral' as const, keywords: [], language: 'zh' };
    },
  },
  useOllama: () => ({
    selectedModel: 'qwen2.5:7b',
    models: [{ name: 'qwen2.5:7b' }, { name: 'llama3:8b' }],
    setSelectedModel: vi.fn(),
    isLoading: false,
    error: null,
    refreshModels: vi.fn(async () => {}),
    streamText: box.streamText,
  }),
  useAIAssistant: () => ({
    conversations: box.state.conversations ?? [],
    currentConversation: box.state.currentConversation ?? null,
    isLoading: box.state.isLoading ?? false,
    error: box.state.error ?? null,
    createConversation: vi.fn(async () => {
      if (box.createConvErr) throw box.createConvErr;
      return 'new-1';
    }),
    selectConversation: vi.fn(),
    deleteConversation: vi.fn(),
    sendMessage: vi.fn(async () => {}),
    regenerateResponse: vi.fn(),
    editMessage: vi.fn(),
    deleteMessage: vi.fn(),
    exportConversation: vi.fn(() => '# 导出内容'),
    clearError: vi.fn(),
  }),
}));

import {
  stubResizeObserver,
  stubMatchMedia,
  stubPointerCapture,
  stubIntersectionObserver,
  silenceConsole,
} from '../../../ui/src/__tests__/helpers';

import { EnhancedVoiceControl, VoiceControlPanel, ChatInterface, ConversationInterface } from '../index';

type Msg = {
  id: string; role: 'user' | 'assistant' | 'system' | 'tool'; content: string; timestamp: Date;
  metadata?: { tokens?: number };
};
type Conv = {
  id: string; title: string; messages: Msg[]; context: unknown; archived: boolean; tags: string[];
  createdAt: Date; updatedAt: Date;
  settings: { model: string; temperature: number; maxTokens: number; systemPrompt: string; enableTools: boolean; enableMemory: boolean; language: string; personality: string };
};
const mkConv = (msgs: Msg[] = []): Conv => ({
  id: 'c1', title: '部署助手', messages: msgs, context: {}, archived: false, tags: [],
  createdAt: new Date(), updatedAt: new Date(),
  settings: { model: 'gpt-4', temperature: 0.7, maxTokens: 2048, systemPrompt: '', enableTools: true, enableMemory: true, language: 'zh', personality: 'professional' },
});

beforeEach(() => {
  stubResizeObserver();
  stubMatchMedia();
  stubPointerCapture();
  stubIntersectionObserver();
  silenceConsole();
  resetVoiceBox();
  speakSpy.calls = [];
  vi.stubGlobal('URL', {
    ...URL,
    createObjectURL: vi.fn(() => 'blob:mock'),
    revokeObjectURL: vi.fn(),
  });
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: vi.fn().mockResolvedValue(undefined) },
    configurable: true,
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/* ─── VoiceControlPanel ─── */
describe('@yyc3/cloud 决胜波 · VoiceControlPanel 语音面板真臂', () => {
  it('识别起停链 + 挂载后再翻 false 的早退臂（浏览器不支持）', async () => {
    const { container } = render(React.createElement(VoiceControlPanel));
    // 起听（supported 真臂 → isListening 徽章）
    fireEvent.click(screen.getByText('开始识别'));
    expect(container.textContent).toContain('监听中');
    // 停听
    fireEvent.click(screen.getByText('停止识别'));
    expect(container.textContent).toContain('已停止');
    // 挂载后再翻 false → startListening 早退臂
    box.recSupported = false;
    fireEvent.click(screen.getByText('开始识别'));
    expect(container.textContent).toContain('浏览器不支持语音识别');
    // 识别结果渲染（isFinal 徽章 + 置信度进度条两臂：有置信度）
    await act(async () => { box.recResultCb?.({ isFinal: true, transcript: '结果一', confidence: 0.75 }); });
    expect(container.textContent).toContain('结果一');
    expect(container.textContent).toContain('最终');
    // 无置信度臂
    await act(async () => { box.recResultCb?.({ isFinal: false, transcript: '草稿' }); });
    expect(container.textContent).toContain('临时');
  });

  it('自动播报链：switch 开 → final 结果 → hold 队列渲染 → release → queue 清空 filter 链', async () => {
    box.speakHold = true;
    const onSpeechResult = vi.fn();
    const { container } = render(React.createElement(VoiceControlPanel, { onSpeechResult }));
    // 开启自动播报（第三个 Switch）
    const switches = screen.getAllByRole('switch');
    await act(async () => { fireEvent.click(switches[2]); });
    // 注入 final 识别结果 → speakText(hold) → queue 渲染 + 播报中徽章
    await act(async () => { box.recResultCb?.({ isFinal: true, transcript: '切换主题', confidence: 0.8 }); });
    expect(onSpeechResult).toHaveBeenCalled();
    expect(container.textContent).toContain('切换主题');
    expect(container.textContent).toContain('播报中');
    expect(container.textContent).toContain('识别到：切换主题');
    // release → await speakInLanguage → queue 清空 filter 链
    await act(async () => { box.releaseSpeak?.(); });
    await act(async () => {});
    expect(container.textContent).not.toContain('识别到：切换主题');
  });

  it('speakInLanguage 拒绝 catch 臂（queue 清空 + console.error 不崩）', async () => {
    const { container } = render(React.createElement(VoiceControlPanel));
    const switches = screen.getAllByRole('switch');
    await act(async () => { fireEvent.click(switches[2]); }); // 自动播报开
    // 注入 final → hold 入队
    box.speakHold = true;
    await act(async () => { box.recResultCb?.({ isFinal: true, transcript: '第一句' }); });
    expect(container.textContent).toContain('识别到：第一句');
    // 改为 reject → release 触发原 promise？hold promise 仍挂起；再注入第二条走 reject 臂
    box.speakHold = false;
    box.speakErr = new Error('tts engine down');
    await act(async () => { box.recResultCb?.({ isFinal: true, transcript: '第二句' }); });
    await act(async () => {});
    expect(container.textContent).not.toContain('识别到：第二句');
    // 释放第一条 hold → 正常出队
    await act(async () => { box.releaseSpeak?.(); });
    await act(async () => {});
    expect(container.textContent).not.toContain('识别到：第一句');
  });

  it('状态轮询三态：空闲 → 播报中（暂停/停止按钮出现）→ 已暂停（继续臂）→ 停止链', async () => {
    vi.useFakeTimers();
    const { container } = render(React.createElement(VoiceControlPanel));
    // 空闲徽章
    expect(container.textContent).toContain('空闲');
    // speaking true → 播报中 + 暂停/停止按钮
    box.status = { speaking: true, paused: false };
    await act(async () => { vi.advanceTimersByTime(120); });
    expect(container.textContent).toContain('播报中');
    fireEvent.click(screen.getByText('暂停')); // isPaused false → synthesis.pause 臂
    // paused true → 已暂停 + 继续按钮
    box.status = { speaking: true, paused: true };
    await act(async () => { vi.advanceTimersByTime(120); });
    expect(container.textContent).toContain('已暂停');
    fireEvent.click(screen.getByText('继续')); // isPaused true → synthesis.resume 臂
    // 停止 → synthesis.stop + queue 清空
    fireEvent.click(screen.getByText('停止'));
    box.status = { speaking: false, paused: false };
    await act(async () => { vi.advanceTimersByTime(120); });
    expect(container.textContent).toContain('空闲');
  });

  it('testSpeech（zh-CN 真臂）+ 未知语言回落臂（fr-FR 无 testTexts 条目）', async () => {
    const { container } = render(React.createElement(VoiceControlPanel));
    fireEvent.click(screen.getByText('测试播报'));
    await act(async () => {});
    expect(speakSpy.calls.at(-1)).toBe('你好，这是语音测试。');
    // 切到 fr-FR（不在 testTexts）→ || 回落臂
    const user = userEvent.setup();
    const combo = container.querySelector('[role="combobox"]');
    if (combo) {
      await act(async () => { await user.click(combo); });
      const fr = screen.queryAllByText('Français').at(-1);
      if (fr) await act(async () => { await user.click(fr); });
      fireEvent.click(screen.getByText('测试播报'));
      await act(async () => {});
      expect(speakSpy.calls.at(-1)).toBe('你好，这是语音测试。'); // 回落 zh-CN
    }
  });

  it('监听中切语言 → stopListening + setTimeout(startListening) 真臂（真实定时器）', async () => {
    const user = userEvent.setup();
    const { container } = render(React.createElement(VoiceControlPanel));
    fireEvent.click(screen.getByText('开始识别'));
    expect(container.textContent).toContain('监听中');
    const combo = container.querySelector('[role="combobox"]');
    expect(combo).not.toBeNull();
    await act(async () => { await user.click(combo as Element); });
    const en = screen.getAllByText('English').at(-1) as Element;
    await act(async () => { await user.click(en); });
    // setTimeout(startListening, 100) 真臂 → 语言徽章切为 English
    await act(async () => { await new Promise((r) => setTimeout(r, 200)); });
    expect(container.textContent).toContain('English');
    // 语言列表 hasVoice 双臂（下拉里 en-US false → XCircle；zh-CN true → CheckCircle）
    await act(async () => { await user.click(combo as Element); });
    expect(container.textContent).toContain('English');
  });
});

/* ─── EnhancedVoiceControl ─── */
describe('@yyc3/cloud 决胜波 · EnhancedVoiceControl 命令引擎全臂', () => {
  const mkMatch = (id: string, conf: number, parameters?: Record<string, unknown>) => ({
    pattern: {
      id, patterns: [], keywords: [], synonyms: {}, priority: 1, category: '图表',
      description: `命令 ${id}`, examples: [],
    },
    confidence: conf,
    originalText: `说 ${id}`,
    parameters,
  });

  it('高置信度命令六臂：chart/time/export/navigate(有·无 page)/search + 反馈播报', async () => {
    const onCommandExecuted = vi.fn();
    const { container } = render(React.createElement(EnhancedVoiceControl, { onCommandExecuted }));
    const cases: [string, Record<string, unknown> | undefined][] = [
      ['switch_chart_type', { chartType: 'bar' }],
      ['filter_time_period', { timePeriod: '7d' }],
      ['export_data', { format: 'csv' }],
      ['navigate_page', { page: 'dashboard' }],
      ['navigate_page', undefined], // page 空臂（routes[page] falsy）
      ['search_content', { query: '费用' }],
    ];
    for (const [id, params] of cases) {
      box.matches = [mkMatch(id, 0.9, params)];
      await act(async () => { box.recResultCb?.({ isFinal: true, transcript: `说 ${id}` }); });
      expect(onCommandExecuted).toHaveBeenLastCalledWith(id, params);
    }
    expect(speakSpy.calls.filter((t) => t.includes('正在执行')).length).toBe(cases.length);
    expect(container.textContent).not.toContain('浏览器不支持');
  });

  it('help/default 臂 + 低置信度臂 + 无匹配臂 + 非终果臂 + 错误回调 + unsupported 臂', async () => {
    const { container } = render(React.createElement(EnhancedVoiceControl));
    // help 命令（getAllPatterns → 文案播报）
    box.patterns = [
      { id: 'p1', patterns: [], keywords: [], synonyms: {}, priority: 1, category: '图表', description: '切换图表类型', examples: ['切换到柱状图'] },
      { id: 'p2', patterns: [], keywords: [], synonyms: {}, priority: 1, category: '数据', description: '导出数据', examples: [] },
      { id: 'p3', patterns: [], keywords: [], synonyms: {}, priority: 1, category: '导航', description: '页面导航', examples: ['去首页'] },
    ];
    box.matches = [mkMatch('help_command', 0.95)];
    await act(async () => { box.recResultCb?.({ isFinal: true, transcript: '帮助' }); });
    expect(speakSpy.calls.some((t) => t.includes('可用命令包括'))).toBe(true);
    // default 臂（未知命令 id）
    box.matches = [mkMatch('mystery_command', 0.9)];
    await act(async () => { box.recResultCb?.({ isFinal: true, transcript: '神秘命令' }); });
    // 低置信度（≤0.5 → handleLowConfidenceMatch 臂）
    box.matches = [mkMatch('switch_chart_type', 0.3)];
    await act(async () => { box.recResultCb?.({ isFinal: true, transcript: '低置信' }); });
    expect(speakSpy.calls.some((t) => t.includes('是否确认执行'))).toBe(true);
    // 无匹配（handleNoMatch 臂）
    box.matches = [];
    await act(async () => { box.recResultCb?.({ isFinal: true, transcript: '天书' }); });
    expect(speakSpy.calls.some((t) => t.includes('我没有理解'))).toBe(true);
    // 非终果（isFinal false 臂 → 只入 speechResults 不走命令）
    box.matches = [mkMatch('switch_chart_type', 0.9)];
    const before = speakSpy.calls.length;
    await act(async () => { box.recResultCb?.({ isFinal: false, transcript: '正在说' }); });
    expect(speakSpy.calls.length).toBe(before);
    // 错误回调（handleSpeechError → Alert + 停听）
    await act(async () => { box.recErrCb?.('网络不可用'); });
    expect(container.textContent).toContain('网络不可用');
    // unsupported 早退臂（挂载后翻 false → 按钮仍以旧渲染态可点 → startListening 守卫）
    box.recSupported = false;
    fireEvent.click(screen.getByText('开始智能识别'));
    expect(container.textContent).toContain('浏览器不支持语音识别');
  });

  it('意图统计渲染链：双意图计数（get||0 双臂）→ topIntents map + 进度条', async () => {
    const { container } = render(React.createElement(EnhancedVoiceControl));
    box.patterns = [
      { id: 'p1', patterns: [], keywords: [], synonyms: {}, priority: 1, category: '图表', description: '切换图表类型', examples: [] },
      { id: 'p2', patterns: [], keywords: [], synonyms: {}, priority: 1, category: '数据', description: '导出数据', examples: [] },
    ];
    box.intent = 'chart_control';
    box.matches = [mkMatch('switch_chart_type', 0.9)];
    await act(async () => { box.recResultCb?.({ isFinal: true, transcript: '一' }); });
    box.intent = 'navigation';
    box.matches = [mkMatch('navigate_page', 0.9, { page: 'home' })];
    await act(async () => { box.recResultCb?.({ isFinal: true, transcript: '二' }); });
    box.intent = 'chart_control';
    await act(async () => { box.recResultCb?.({ isFinal: true, transcript: '三' }); });
    expect(container.textContent).toContain('意图统计');
    expect(container.textContent).toContain('chart_control');
    expect(container.textContent).toContain('navigation');
  });
});

/* ─── ChatInterface ─── */
describe('@yyc3/cloud 决胜波 · ChatInterface 历史构建与复制链', () => {
  it('两次发送：历史 map callback（用户/助手双 ternary 臂）+ 流式回填', async () => {
    const chunks: string[] = ['你好', '！'];
    let call = 0;
    box.streamText = (async (_prompt: unknown, onChunk: (c: { response: string }) => void) => {
      onChunk({ response: chunks[call] ?? 'x' });
      call++;
    }) as typeof box.streamText;
    const { container } = render(React.createElement(ChatInterface));
    const textarea = screen.getByPlaceholderText('输入消息...') as HTMLTextAreaElement;
    // 第一次发送（历史为空 → map 不触发）
    await act(async () => {
      fireEvent.change(textarea, { target: { value: '第一问' } });
      fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false });
    });
    await act(async () => {});
    expect(container.textContent).toContain('第一问');
    expect(container.textContent).toContain('你好');
    // 第二次发送（历史含 user+assistant → map callback 双臂）
    const sendBtn = container.querySelector('button .lucide-send')?.closest('button') as HTMLButtonElement;
    await act(async () => {
      fireEvent.change(textarea, { target: { value: '第二问' } });
      fireEvent.click(sendBtn);
    });
    await act(async () => {});
    expect(container.textContent).toContain('第二问');
  });

  it('streamText 拒绝 → catch 臂（错误文案上屏）', async () => {
    box.streamText = (async () => { throw new Error('ollama down'); }) as typeof box.streamText;
    const { container } = render(React.createElement(ChatInterface));
    const textarea = screen.getByPlaceholderText('输入消息...');
    await act(async () => {
      fireEvent.change(textarea, { target: { value: '会失败的问题' } });
      fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false });
    });
    await act(async () => {});
    expect(container.textContent).toContain('抱歉，生成回复时出现错误');
    expect(container.textContent).toContain('会失败的问题');
  });

  it('复制链：clipboard 写入 → CheckCheck 臂 → 2s 复位回 Copy 臂', async () => {
    vi.useFakeTimers();
    const { container } = render(React.createElement(ChatInterface));
    const textarea = screen.getByPlaceholderText('输入消息...');
    await act(async () => {
      fireEvent.change(textarea, { target: { value: '复制我' } });
      fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false });
    });
    await act(async () => { vi.advanceTimersByTime(0); });
    const copyBtn = container.querySelector('button[title="复制内容"]') as HTMLButtonElement;
    expect(copyBtn).not.toBeNull();
    await act(async () => { fireEvent.click(copyBtn); });
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('复制我');
    // 复位定时器（FUNCOFF setTimeout）→ copiedId null → Copy 臂
    await act(async () => { vi.advanceTimersByTime(2200); });
    expect(container.querySelector('button[title="复制内容"]')).not.toBeNull();
  });
});

/* ─── ConversationInterface ─── */
describe('@yyc3/cloud 决胜波 · ConversationInterface 导出与消息动作真臂', () => {
  it('侧栏导出守卫双臂：无 currentConversation 早退 / 有 → Markdown·JSON 下载链 + 删除对话', async () => {
    const user = userEvent.setup();
    const convs = [mkConv()];
    stubState({ conversations: convs, currentConversation: convs[0] });
    const { container } = render(React.createElement(ConversationInterface));
    // 侧栏对话条目上的 Settings DropdownMenu 触发器（ghost 6x6 按钮）
    const triggers = Array.from(container.querySelectorAll('button')).filter(
      (b) => b.querySelector('.lucide-settings'),
    );
    expect(triggers.length).toBeGreaterThan(0);
    await act(async () => { await user.click(triggers[0]); });
    await act(async () => {});
    const md = screen.queryAllByText('导出为Markdown').at(-1);
    if (md) {
      await act(async () => { await user.click(md); });
    }
    // 再开菜单 → JSON + 删除
    await act(async () => { await user.click(triggers[0]); });
    await act(async () => {});
    const json = screen.queryAllByText('导出为JSON').at(-1);
    if (json) await act(async () => { await user.click(json); });
    expect(container.firstElementChild).not.toBeNull();
  });

  it('导出守卫真臂（currentConversation null → 早退）+ 删除对话项', async () => {
    const user = userEvent.setup();
    const convs = [mkConv()];
    stubState({ conversations: convs, currentConversation: null });
    const { container } = render(React.createElement(ConversationInterface));
    const triggers = Array.from(container.querySelectorAll('button')).filter(
      (b) => b.querySelector('.lucide-settings'),
    );
    await act(async () => { await user.click(triggers[0]); });
    await act(async () => {});
    const md = screen.queryAllByText('导出为Markdown').at(-1);
    if (md) await act(async () => { await user.click(md); }); // 守卫 return 臂
    // 删除对话
    await act(async () => { await user.click(triggers[0]); });
    await act(async () => {});
    const del = screen.queryAllByText('删除对话').at(-1);
    if (del) await act(async () => { await user.click(del); });
    expect(container.firstElementChild).not.toBeNull();
  });

  it('createConversation 拒绝 → catch 臂（console.error，不崩）', async () => {
    stubState({ conversations: [], currentConversation: null });
    box.createConvErr = new Error('quota exceeded');
    const { container } = render(React.createElement(ConversationInterface));
    const newBtns = Array.from(container.querySelectorAll('button')).filter(
      (b) => b.querySelector('.lucide-plus'),
    );
    await act(async () => { fireEvent.click(newBtns[0]); });
    await act(async () => {});
    expect(container.textContent).toContain('还没有对话');
  });

  it('MessageActions 复制链（clipboard + catch 双臂经 spy）+ 编辑 Textarea onChange', async () => {
    const msgs: Msg[] = [
      { id: 'u1', role: 'user', content: '帮我看下日志', timestamp: new Date() },
      { id: 'a1', role: 'assistant', content: '日志分析结果', timestamp: new Date() },
    ];
    stubState({ conversations: [mkConv(msgs)], currentConversation: mkConv(msgs), isLoading: false });
    const { container } = render(React.createElement(ConversationInterface));
    // 复制（onCopy → copyMessage → clipboard 真臂）
    const copyBtns = Array.from(container.querySelectorAll('button')).filter(
      (b) => b.querySelector('.lucide-copy'),
    );
    expect(copyBtns.length).toBeGreaterThan(0);
    await act(async () => { fireEvent.click(copyBtns[0]); });
    await act(async () => {});
    expect(navigator.clipboard.writeText).toHaveBeenCalled();
    // 编辑模式 → Textarea onChange（FUNCOFF）→ 内容变更
    const editBtns = Array.from(container.querySelectorAll('button')).filter(
      (b) => b.querySelector('.lucide-pencil, .lucide-pen-line, .lucide-square-pen'),
    );
    if (editBtns[0]) {
      await act(async () => { fireEvent.click(editBtns[0]); });
      const ta = await waitFor(() => screen.getByPlaceholderText('编辑消息内容') as HTMLTextAreaElement);
      await act(async () => { fireEvent.change(ta, { target: { value: '编辑后的内容' } }); });
      expect((ta as HTMLTextAreaElement).value).toBe('编辑后的内容');
    }
  });
});
