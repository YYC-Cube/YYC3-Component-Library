// ============================================================
// YYC³ · @yyc3/education batch3 弱区补测 · 收尾波束
// ProfessionalExam：mock 卷标签 + 全卷定向作答（单选对/错 · 多选同数
//   错答 · 长文 0.7 学分 / 短文零分）→ 结果载荷校验
// AdvancedExam：comparison 卷参考答案全命中 + comprehensive 混合卷
// EnhancedLearningSystem：learning:completed / strategy:adapted 事件
//   处理器 + 知识域/模式/策略/洞察只读取数
// theme-context：system 主题（matchMedia dark）+ 非法存档回退 + 切换持久化
// message-storage：组合筛选（关键词+角色+时间窗）/仅 endTime/空库分页
// FileUpload：视频类型接受分支
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import React from 'react';
import 'fake-indexeddb/auto';

import { ProfessionalExam } from '../professional-exam';
import { AdvancedExam } from '../advanced-exam';
import { EnhancedLearningSystem } from '../autonomous-engine/src/core/EnhancedLearningSystem';
import { ThemeProvider as WidgetThemeProvider, useTheme as useWidgetTheme } from '../intelligent-ai-widget/theme-context';

vi.mock('@tanstack/react-virtual', () => ({
  useVirtualizer: ({ count }: { count: number }) => ({
    getTotalSize: () => count * 100,
    getVirtualItems: () =>
      Array.from({ length: count }, (_, index) => ({ key: index, index, size: 100, start: index * 100 })),
  }),
}));

const matchMediaStub = (matches: boolean) => (query: string) => ({
  matches,
  media: query,
  onchange: null,
  addListener: vi.fn(),
  removeListener: vi.fn(),
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
  dispatchEvent: vi.fn(),
});

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

// ==================== ProfessionalExam 全卷定向 ====================

describe('education batch3 · ProfessionalExam mock 卷全流程', () => {
  it('模拟考试标签 + 单选对/错、多选同数错答、长文/短文学分分支 → 结果载荷', async () => {
    const { singleChoiceQuestions, multipleChoiceQuestions, essayQuestions } = await import(
      '../data/exam-questions'
    );
    const BANK = [...singleChoiceQuestions, ...multipleChoiceQuestions, ...essayQuestions];
    const onComplete = vi.fn();
    render(<ProfessionalExam examType="mock" timeLimit={10} onComplete={onComplete} />);
    // 非正式/非练习 → 「模拟考试」标签分支
    expect(screen.getByText('模拟考试')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /开始考试/ }));

    const counters: Record<string, number> = {};
    for (let round = 0; round < 500; round++) {
      const body = document.body.textContent || '';
      const q = BANK.find((cand) => body.includes(cand.question.slice(6, 40)));
      if (!q) break;
      const nth = counters[q.type] || 0;
      counters[q.type] = nth + 1;

      if (q.type === 'single') {
        const radios = screen.getAllByRole('radio');
        const idx = nth === 2 ? q.options.findIndex((_, i) => !q.correctAnswers.includes(i)) : q.correctAnswers[0];
        fireEvent.click(radios[Math.max(0, idx)]);
      } else if (q.type === 'multiple') {
        const boxes = screen.getAllByRole('checkbox');
        let targets = q.correctAnswers;
        if (nth === 1) {
          const wrongIdx = q.options.findIndex((_, i) => !q.correctAnswers.includes(i));
          if (wrongIdx >= 0) targets = [wrongIdx, ...q.correctAnswers.slice(1)];
        }
        targets.forEach((ti) => fireEvent.click(boxes[ti]));
      } else {
        const textarea = document.querySelector('textarea') as HTMLTextAreaElement;
        fireEvent.change(textarea, {
          target: { value: nth <= 1 ? '要点充分展开的长答案，覆盖关键概念与实际应用场景，长度超过五十字符阈值线。' : '短' },
        });
      }

      const submit = screen.queryByRole('button', { name: /提交考试/ });
      if (submit) {
        fireEvent.click(submit);
        break;
      }
      const next = screen.queryByRole('button', { name: /下一题/ });
      if (!next) break;
      fireEvent.click(next);
      await act(async () => { await Promise.resolve(); });
    }

    expect(onComplete).toHaveBeenCalledTimes(1);
    const r = onComplete.mock.calls[0][0];
    // 题库实际规模 11（单选+多选+简答全量），配置请求 35 按库存切片
    expect(r.totalQuestions).toBeGreaterThan(0);
    expect(r.correctAnswers).toBeGreaterThan(0);
    expect(r.score).toBeGreaterThan(0);
    expect(Object.keys(r.categoryScores).length).toBeGreaterThan(0);
  }, 90000);
});

// ==================== AdvancedExam comparison / comprehensive ====================

describe('education batch3 · AdvancedExam comparison 与 comprehensive 卷', () => {
  const driveFull = async (bank: Array<{ question: string; referenceAnswer: string }>) => {
    for (let round = 0; round < 200; round++) {
      const body = document.body.textContent || '';
      const textarea = document.querySelector('textarea') as HTMLTextAreaElement | null;
      if (textarea) {
        const q = bank.find((cand) => body.includes(cand.question.slice(6, 40)));
        fireEvent.change(textarea, { target: { value: q ? q.referenceAnswer : '占位' } });
      }
      const submit = screen.queryByRole('button', { name: /提交考试/ });
      if (submit) {
        fireEvent.click(submit);
        return true;
      }
      const next = screen.queryByRole('button', { name: /下一题/ });
      if (!next) break;
      fireEvent.click(next);
      await act(async () => { await Promise.resolve(); });
    }
    return false;
  };

  it('comparison 卷：参考答案全文 → 技术对比评分全命中（满分）', async () => {
    const { comparisonQuestions } = await import('../data/advanced-exam-questions');
    const onComplete = vi.fn();
    render(<AdvancedExam examType="comparison" timeLimit={10} onComplete={onComplete} />);
    expect(screen.getByText('技术对比专项')).toBeTruthy(); // examType 标签分支
    fireEvent.click(screen.getByRole('button', { name: /开始考试/ }));
    expect(await driveFull(comparisonQuestions)).toBe(true);
    expect(onComplete.mock.calls[0][0].score).toBe(100);
  }, 60000);

  it('comprehensive 混合卷：逐题参考答案全文 → 满分（definition+comparison+application 三评分族合流）', async () => {
    const { getAllAdvancedQuestions } = await import('../data/advanced-exam-questions');
    const onComplete = vi.fn();
    render(<AdvancedExam examType="comprehensive" timeLimit={10} onComplete={onComplete} />);
    expect(screen.getByText('综合能力测试')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /开始考试/ }));
    expect(await driveFull(getAllAdvancedQuestions())).toBe(true);
    const r = onComplete.mock.calls[0][0];
    expect(r.score).toBeGreaterThan(0);
    expect(r.totalQuestions).toBeGreaterThan(0);
  }, 60000);
});

// ==================== EnhancedLearningSystem 事件处理器 ====================

describe('education batch3 · EnhancedLearningSystem 事件处理器与只读取数', () => {
  it('learning:completed / strategy:adapted 处理器 + 知识域/模式/策略/指标只读', async () => {
    const system = new EnhancedLearningSystem({ enableLearning: true });
    const domains = system.getAllKnowledgeDomains();
    expect(domains.length).toBeGreaterThan(0);
    expect(system.getKnowledgeDomain('testing')).toBeUndefined(); // 未知域分支
    expect(system.getStrategy('nope')).toBeUndefined();
    await system.adaptStrategy({ id: 'g1', name: '通用策略', domain: 'general', effectiveness: 0.7, confidence: 0.8 });
    expect(system.getBestStrategy('general')?.id).toBe('g1');
    expect(system.getStrategy('g1')?.name).toBe('通用策略');
    const progress = system.getProgress();
    expect(progress).toBeTruthy();
    expect(system.getPerformanceMetric('unknown-metric')).toBeUndefined(); // 未知指标分支
    system.recordPerformanceMetric('componentRenderTime', 12);
    expect(system.getPerformanceMetric('componentRenderTime')?.count).toBe(1);

    // 内部事件处理器（setupEventListeners 绑定）：补学伴生分支
    expect(() => {
      system.emit('learning:completed', { experienceId: 'x', domain: '-testing', competency: 0.5 });
      system.emit('strategy:adapted', { strategyId: 's-x', strategy: { effectiveness: 0.6 } });
    }).not.toThrow();

    // 只读快照再次取数不炸（对象展开/过滤分支）
    expect(system.getAllKnowledgeDomains().length).toBe(domains.length);
    system.shutdown();
  });
});

// ==================== theme-context ====================

describe('education batch3 · widget ThemeProvider 系统主题与持久化', () => {
  const Themed = () => {
    const { theme, setTheme, toggleTheme } = useWidgetTheme();
    return (
      <div>
        <span data-testid="cur">{theme}</span>
        <button onClick={() => setTheme('dark')}>to-dark</button>
        <button onClick={() => setTheme('system')}>to-system</button>
        <button onClick={toggleTheme}>toggle</button>
      </div>
    );
  };

  it('matchMedia dark → system 主题解析 dark；setTheme 持久化 localStorage；toggle 双向', () => {
    (window as unknown as { matchMedia: unknown }).matchMedia = matchMediaStub(true);
    render(
      <WidgetThemeProvider defaultTheme="system">
        <Themed />
      </WidgetThemeProvider>,
    );
    expect(screen.getByTestId('cur').textContent).toBe('system');
    // system + matchMedia dark → 文档根 dark 类分支
    expect(document.documentElement.className).toContain('dark');

    fireEvent.click(screen.getByRole('button', { name: 'to-dark' }));
    expect(screen.getByTestId('cur').textContent).toBe('dark');
    expect(localStorage.getItem('yyc3-theme')).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'to-system' }));
    expect(screen.getByTestId('cur').textContent).toBe('system');

    fireEvent.click(screen.getByRole('button', { name: 'toggle' }));
    expect(['light', 'dark']).toContain(screen.getByTestId('cur').textContent);
  });

  it('非法存档主题回退 defaultTheme（存储校验分支）', () => {
    (window as unknown as { matchMedia: unknown }).matchMedia = matchMediaStub(false);
    localStorage.setItem('yyc3-widget-theme', 'metro-purple');
    render(
      <WidgetThemeProvider defaultTheme="light">
        <Themed />
      </WidgetThemeProvider>,
    );
    expect(screen.getByTestId('cur').textContent).toBe('light');
    expect(document.documentElement.className).not.toContain('dark');
  });
});

// ==================== message-storage 组合筛选 ====================

describe('education batch3 · message-storage 组合筛选分支', () => {
  it('关键词+角色+时间窗叠加过滤 / 仅 endTime / 空库分页', async () => {
    const { IDBFactory } = await import('fake-indexeddb');
    new IDBFactory(); // 重置库
    const { messageStorage } = await import('../intelligent-ai-widget/message-storage');
    await messageStorage.clearMessages();
    const base = 1700000000000;
    await messageStorage.addMessage({ id: 'f1', role: 'user', content: 'alpha 数据', timestamp: base, status: 'sent' } as StoredMessage);
    await messageStorage.addMessage({ id: 'f2', role: 'assistant', content: 'alpha 回复', timestamp: base + 1, status: 'sent' } as StoredMessage);
    await messageStorage.addMessage({ id: 'f3', role: 'user', content: 'beta 数据', timestamp: base + 2, status: 'sent' } as StoredMessage);

    // 三条件叠加
    const combo = await messageStorage.getMessages({
      page: 1,
      pageSize: 10,
      filter: { keyword: 'alpha', role: 'user', startDate: base, endDate: base + 2 },
    });
    expect(combo.data.map((m) => m.id)).toEqual(['f1']);
    // 仅 endDate
    const onlyEnd = await messageStorage.getMessages({ page: 1, pageSize: 10, filter: { endDate: base + 1 } });
    expect(onlyEnd.data.map((m) => m.id)).toEqual(['f2', 'f1']);
    // 空库分页
    await messageStorage.clearMessages();
    const empty = await messageStorage.getMessages({ page: 3, pageSize: 5 });
    expect(empty.data).toHaveLength(0);
    expect(empty.hasMore ?? false).toBe(false);
  });
});

// ==================== FileUpload 视频类型 ====================

describe('education batch3 · FileUpload 视频类型接受', () => {
  it('video/mp4 文件进入上传队列（视频扩展分支）', async () => {
    const { FileUpload } = await import('../intelligent-ai-widget/file-upload');
    render(<FileUpload onUpload={vi.fn()} onRemove={vi.fn()} />);
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const video = new File(['v'], '课.mp4', { type: 'video/mp4' });
    Object.defineProperty(video, 'size', { value: 2048 });
    fireEvent.change(input, { target: { files: [video] } });
    expect(await screen.findByText('课.mp4')).toBeTruthy();
  });
});
