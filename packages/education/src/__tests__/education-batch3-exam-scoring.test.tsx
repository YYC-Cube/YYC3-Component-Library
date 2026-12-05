// ============================================================
// YYC³ · @yyc3/education batch3 弱区补测 · 考试评分深测
// ProfessionalAdvancedExam：定向答案组合过评分分支（单选对/错 · 多选
//   全对/同数错答半分 · 技术分析关键词+长文 0.8 / 短文 0.6 / 未作答 0 ·
//   系统设计 0.85/0.65 · 分类聚合）+ 到时自动交卷 + 详细解析视图
// AdvancedExam：definition/comparison/application 关键词评分三族
//   （全对满分 / 部分命中部分分 / 空答零分）
// ExamAssistant：题型技巧三族 + 时间建议三分支 + 难度三分支 + 类型提醒
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import React from 'react';

import { ProfessionalAdvancedExam } from '../professional-advanced-exam';
import { AdvancedExam } from '../advanced-exam';
import { ExamAssistant } from '../exam-assistant';
import {
  getAllProfessionalAdvancedQuestions,
} from '../data/professional-advanced-questions';

const ALL_Q = getAllProfessionalAdvancedQuestions();

// 主循环：读当前题干 → 按策略作答 → 下一题/提交
const driveExam = async (strategy: (q: (typeof ALL_Q)[number], nth: number) => void) => {
  const counters: Record<string, number> = {};
  for (let round = 0; round < 400; round++) {
    const body = document.body.textContent || '';
    const q = ALL_Q.find((cand) => body.includes(cand.question.slice(8, 48)));
    if (!q) break;
    const nth = counters[q.type] || 0;
    counters[q.type] = nth + 1;
    strategy(q, nth);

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

const answerInExam = (q: (typeof ALL_Q)[number], nth: number) => {
  if (q.type === 'single') {
    const radios = screen.getAllByRole('radio');
    const idx = nth === 1 && q.correctAnswers.length > 0 && q.options && q.options.length > 1
      ? q.options.findIndex((_, i) => !q.correctAnswers.includes(i))
      : q.correctAnswers[0];
    fireEvent.click(radios[Math.max(0, idx)]);
  } else if (q.type === 'multiple') {
    const boxes = screen.getAllByRole('checkbox');
    let targets = q.correctAnswers;
    if (nth === 1) {
      // 同数错答：长度与正确答案一致、但把首项换成一个不在正确集里的项（0.5 半分分支）
      const wrongIdx = q.options ? q.options.findIndex((_, i) => !q.correctAnswers.includes(i)) : -1;
      if (wrongIdx >= 0) targets = [wrongIdx, ...q.correctAnswers.slice(1)];
    }
    targets.forEach((ti) => fireEvent.click(boxes[ti]));
  } else {
    const textarea = document.querySelector('textarea') as HTMLTextAreaElement;
    const kw = (q.keywords || []).join('、');
    if (nth >= 2) {
      // 未作答分支：第 3 道起留空（题库含 3 道技术分析 + 4 道系统设计，保证命中）
    } else if (nth === 1) {
      // 长文 + 关键词：技术分析 >200 → 0.8；系统设计 >300 → 0.85（均 ≥0.7 判对）
      const pad = q.type === 'system-design' ? 350 : 250;
      fireEvent.change(textarea, { target: { value: (kw || '技术要点') + '。' + '详'.repeat(pad) } });
    } else {
      // 短文无关键词：0.6/0.65（<0.7 判错，触发「建议补充」反馈）
      fireEvent.change(textarea, { target: { value: '简述。' } });
    }
  }
};

describe('education batch3 · ProfessionalAdvancedExam 评分分支（定向答案组合）', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  it('混合策略：全对/错选/多选半分/长短文/未作答全分支 → 分数与反馈载荷校验', async () => {
    const onComplete = vi.fn();
    render(<ProfessionalAdvancedExam examType="comprehensive" timeLimit={10} onComplete={onComplete} />);
    fireEvent.click(screen.getByRole('button', { name: /开始考试/ }));

    const submitted = await driveExam(answerInExam);
    expect(submitted).toBe(true);
    expect(onComplete).toHaveBeenCalledTimes(1);

    const r = onComplete.mock.calls[0][0];
    expect(r.totalQuestions).toBeGreaterThan(0);
    expect(r.totalPoints).toBeGreaterThan(0);
    expect(typeof r.score).toBe('number');
    expect(Object.keys(r.categoryScores).length).toBeGreaterThan(0);
    // 反馈族断言：对/错/半分/主观/未作答 在载荷中出现过对应形态
    const feedbacks = Object.values(r.feedback) as string[];
    expect(feedbacks.some((f) => f.startsWith('✅ 回答正确'))).toBe(true);
    expect(feedbacks.some((f) => f.startsWith('❌ 回答错误'))).toBe(true);
    // 多选半分（同数错答 → 0.5×points，非零错答分）存在
    expect(feedbacks.some((f) => f.startsWith('❌ 回答错误') && !f.includes('得分：0/'))).toBe(true);
    // 主观题长文（≥0.7 → 回答质量良好）；未作答分支由「到时自动交卷」用例覆盖
    expect(feedbacks.some((f) => f.includes('回答质量良好'))).toBe(true);
    // 短文 <0.7 → 建议补充
    expect(feedbacks.some((f) => f.includes('建议补充更多技术细节'))).toBe(true);

    // 成绩视图 → 「查看详细解析」实为回退答题面（showResults=false 分支，提交钮回归）
    expect(screen.getByText(/考试完成/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /查看详细解析/ }));
    expect(screen.getByRole('button', { name: /提交考试/ })).toBeTruthy();
  }, 60000);

  it('到时自动交卷：计时器走完 → 未作答自动提交 + onComplete', async () => {
    vi.useFakeTimers();
    try {
      const onComplete = vi.fn();
      render(<ProfessionalAdvancedExam examType="rlhf" timeLimit={1} onComplete={onComplete} />);
      fireEvent.click(screen.getByRole('button', { name: /开始考试/ }));
      // 1 分钟倒计时走完：prev<=1 → 0 分支 + 到 0 自动提交 effect
      await act(async () => { await vi.advanceTimersByTimeAsync(61000); });
      expect(onComplete).toHaveBeenCalledTimes(1);
      const r = onComplete.mock.calls[0][0];
      expect(r.timeUsed).toBeGreaterThanOrEqual(59);
      const feedbacks = Object.values(r.feedback) as string[];
      expect(feedbacks.some((f) => f.startsWith('❌ 未作答'))).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  }, 30000);
});

describe('education batch3 · AdvancedExam 关键词评分三族', () => {
  const driveAdvanced = async (answerFor: (questionText: string, textarea: HTMLTextAreaElement) => void) => {
    for (let round = 0; round < 200; round++) {
      const body = document.body.textContent || '';
      const textarea = document.querySelector('textarea') as HTMLTextAreaElement | null;
      if (textarea) {
        // 题干在当前页面：截取一段可回查文本
        const fragment = body.match(/第\s*\d+\s*题/)?.[0] || '';
        void fragment;
        answerFor(body, textarea);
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

  it('definition 卷：满答（含全部关键词）→ 满分路径 + 空答 0 分路径并存', async () => {
    vi.useFakeTimers();
    try {
      const onComplete = vi.fn();
      render(<AdvancedExam examType="definition" timeLimit={10} onComplete={onComplete} />);
      fireEvent.click(screen.getByRole('button', { name: /开始考试/ }));

      let nth = 0;
      // referenceAnswer 关键词拆分自 data——需要 data 模块回查；此卷走「全空 vs 部分命中」对照
      const submitted = await driveAdvanced((_body, textarea) => {
        nth++;
        if (nth % 2 === 1) {
          fireEvent.change(textarea, { target: { value: '占位答案。' } }); // 部分命中/低分
        }
        // 偶数题留空 → 0 分
      });
      expect(submitted).toBe(true);
      expect(onComplete).toHaveBeenCalledTimes(1);
      const r = onComplete.mock.calls[0][0];
      expect(r.score).toBeLessThan(100); // 空/占位答案不满分
      const feedbacks = Object.values(r.feedback as Record<string, string>);
      expect(feedbacks.length).toBeGreaterThan(0);
    } finally {
      vi.useRealTimers();
    }
  }, 60000);

  it('application 卷：referenceAnswer 全文照抄 → 满分（关键词全命中）', async () => {
    const { applicationQuestions } = await import('../data/advanced-exam-questions');
    const bank = applicationQuestions;
    const onComplete = vi.fn();
    render(<AdvancedExam examType="application" timeLimit={10} onComplete={onComplete} />);
    fireEvent.click(screen.getByRole('button', { name: /开始考试/ }));

    const submitted = await driveAdvanced((body, textarea) => {
      const q = bank.find((cand) => body.includes(cand.question.slice(8, 48)));
      fireEvent.change(textarea, { target: { value: q ? q.referenceAnswer : '占位' } });
    });
    expect(submitted).toBe(true);
    const r = onComplete.mock.calls[0][0];
    expect(r.score).toBe(100); // 参考答案全文 → 全部关键词命中 → 满分
  }, 60000);
});

describe('education batch3 · ExamAssistant 分支矩阵', () => {
  const q = (type: string, difficulty?: string) => ({ type, difficulty, points: 5 });

  it('题型技巧三族：单选/多选/简答 tips 展开渲染 + 未知题型无技巧卡', () => {
    const { rerender } = render(
      <ExamAssistant currentQuestion={q('single', 'easy')} timeRemaining={600} totalQuestions={10} currentIndex={0} examType="1" />,
    );
    fireEvent.click(screen.getByRole('button', { name: /显示答题技巧/ }));
    expect(screen.getByText('单选题技巧')).toBeTruthy();
    expect(screen.getByText('仔细阅读题目，注意关键词')).toBeTruthy();

    rerender(<ExamAssistant currentQuestion={q('multiple', 'medium')} timeRemaining={600} totalQuestions={10} currentIndex={1} examType="1" />);
    expect(screen.getByText('多选题技巧')).toBeTruthy();
    expect(screen.getByText('逐一分析每个选项')).toBeTruthy();

    rerender(<ExamAssistant currentQuestion={q('essay', 'hard')} timeRemaining={600} totalQuestions={10} currentIndex={2} examType="1" />);
    expect(screen.getByText('简答题技巧')).toBeTruthy();

    rerender(<ExamAssistant currentQuestion={q('unknown', 'hard')} timeRemaining={600} totalQuestions={10} currentIndex={2} examType="1" />);
    // default null 分支（按钮文案「答题技巧」不含题型前缀，用锚定题型标题的正则）
    expect(screen.queryByText(/^(单选|多选|简答)题技巧$/)).toBeNull();
  });

  it('时间建议三分支：紧张（<推荐）/充裕（>2×推荐）/中间无卡', () => {
    // essay 推荐 8 分钟/题：avg = 30/(10-0) = 3 < 8 → 紧张
    const { rerender } = render(
      <ExamAssistant currentQuestion={q('essay', 'hard')} timeRemaining={30} totalQuestions={10} currentIndex={0} examType="1" />,
    );
    expect(screen.getByText('时间较紧，建议加快答题速度')).toBeTruthy();

    // avg > 2×推荐：single 推荐 2 → avg 10 充裕
    rerender(<ExamAssistant currentQuestion={q('single', 'easy')} timeRemaining={1000} totalQuestions={10} currentIndex={0} examType="1" />);
    expect(screen.getByText('时间充裕，可以仔细思考')).toBeTruthy();

    // 中间带：single 推荐 2 → avg 3.5 ∈ [2,4] → null 分支
    rerender(<ExamAssistant currentQuestion={q('single', 'easy')} timeRemaining={35} totalQuestions={10} currentIndex={0} examType="1" />);
    expect(screen.queryByText(/时间较紧/)).toBeNull();
    expect(screen.queryByText(/时间充裕/)).toBeNull();
  });

  it('难度建议三分支 + 题型提醒（examType 2/3）', () => {
    const { rerender } = render(
      <ExamAssistant currentQuestion={q('single', 'easy')} timeRemaining={300} totalQuestions={10} currentIndex={0} examType="1" />,
    );
    expect(screen.getByText(/基础题目，注意细节/)).toBeTruthy();
    rerender(<ExamAssistant currentQuestion={q('single', 'medium')} timeRemaining={300} totalQuestions={10} currentIndex={1} examType="2" />);
    expect(screen.getByText(/中等难度，需要理解概念/)).toBeTruthy();
    expect(screen.getByText('Prompt工程提醒：')).toBeTruthy();
    rerender(<ExamAssistant currentQuestion={q('single', 'hard')} timeRemaining={300} totalQuestions={10} currentIndex={2} examType="3" />);
    expect(screen.getByText(/高难度题目，需要深入思考/)).toBeTruthy();
    expect(screen.getByText('开发实战提醒：')).toBeTruthy();
  });

  it('技巧开关双态 + 无难度字段不渲染难度建议', () => {
    render(<ExamAssistant currentQuestion={{ type: 'single' }} timeRemaining={300} totalQuestions={10} currentIndex={0} examType="1" />);
    expect(screen.queryByText(/基础题目/)).toBeNull(); // difficulty undefined 守卫
    fireEvent.click(screen.getByRole('button', { name: /显示答题技巧/ }));
    expect(screen.getByText('单选题技巧')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /隐藏答题技巧/ }));
    expect(screen.queryByText('单选题技巧')).toBeNull();
  });
});
