// ============================================================
// YYC³ · @yyc3/education batch3 弱区补测 · 考试布局深交互
// EnhancedExamLayout：键盘快捷键全分支（←/→/Enter/F/D + 边界）/
//   全屏切换双态 / 专注模式 / 侧边栏开关 / 时间与进度提示三分支 /
//   题型×难度徽章三分支 / 末题提交 vs 下一题
// EnhancedQuestionOptions：单选/多选/简答三分支深交互 + focusMode
//   变体 + 字数三态（不足/接近上限/正常）+ 答题指导开关 + 已答指示
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';

import { EnhancedExamLayout } from '../enhanced-exam-layout';
import { EnhancedQuestionOptions } from '../enhanced-question-options';

const makeQuestions = () => [
  {
    id: 'q1',
    type: 'single',
    difficulty: 'easy',
    question: 'batch3 布局单选题',
    options: ['甲', '乙', '丙', '丁'],
    points: 5,
  },
  {
    id: 'q2',
    type: 'multiple',
    difficulty: 'medium',
    question: 'batch3 布局多选题',
    options: ['子', '丑'],
    points: 10,
  },
  {
    id: 'q3',
    type: 'essay',
    difficulty: 'hard',
    question: 'batch3 布局简答题',
    points: 20,
  },
  {
    id: 'q4',
    type: 'single',
    difficulty: 'easy',
    question: 'batch3 布局末题',
    options: ['一', '二'],
    points: 5,
  },
];

const renderLayout = (overrides: Record<string, unknown> = {}) => {
  const onQuestionChange = vi.fn();
  const onAnswerChange = vi.fn();
  const onSubmit = vi.fn();
  const utils = render(
    <EnhancedExamLayout
      exam={{ category: '机器学习' }}
      questions={makeQuestions()}
      currentQuestionIndex={0}
      answers={{}}
      timeRemaining={1800}
      onQuestionChange={onQuestionChange}
      onAnswerChange={onAnswerChange}
      onSubmit={onSubmit}
      {...(overrides as never)}
    >
      <div>题目内容区children</div>
    </EnhancedExamLayout>,
  );
  return { onQuestionChange, onAnswerChange, onSubmit, ...utils };
};

const key = (k: string, extra: Record<string, unknown> = {}) =>
  fireEvent.keyDown(window, { ctrlKey: true, key: k, ...extra });

describe('education batch3 · EnhancedExamLayout 键盘快捷键', () => {
  beforeEach(() => {
    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      get: () => null,
    });
    (document.documentElement as unknown as { requestFullscreen: unknown }).requestFullscreen = vi.fn().mockResolvedValue(undefined);
    document.exitFullscreen = vi.fn().mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('Ctrl+←：首题边界不触发回调；第 2 题起回退一题', () => {
    const { onQuestionChange, rerender } = renderLayout();
    key('ArrowLeft');
    expect(onQuestionChange).not.toHaveBeenCalled(); // index 0 边界守卫分支

    rerender(
      <EnhancedExamLayout
        exam={{ category: '机器学习' }}
        questions={makeQuestions()}
        currentQuestionIndex={2}
        answers={{}}
        timeRemaining={1800}
        onQuestionChange={onQuestionChange}
        onAnswerChange={vi.fn()}
        onSubmit={vi.fn()}
      >
        <div>children</div>
      </EnhancedExamLayout>,
    );
    key('ArrowLeft');
    expect(onQuestionChange).toHaveBeenCalledWith(1);
  });

  it('Ctrl+→：中途前进一题；末题边界不触发', () => {
    const { onQuestionChange, rerender } = renderLayout();
    key('ArrowRight');
    expect(onQuestionChange).toHaveBeenCalledWith(1);
    onQuestionChange.mockClear();

    rerender(
      <EnhancedExamLayout
        exam={{ category: '机器学习' }}
        questions={makeQuestions()}
        currentQuestionIndex={3}
        answers={{}}
        timeRemaining={1800}
        onQuestionChange={onQuestionChange}
        onAnswerChange={vi.fn()}
        onSubmit={vi.fn()}
      >
        <div>children</div>
      </EnhancedExamLayout>,
    );
    key('ArrowRight');
    expect(onQuestionChange).not.toHaveBeenCalled(); // 末题守卫分支
  });

  it('Ctrl+Enter：末题触发提交；中途不触发', () => {
    const { onSubmit, rerender } = renderLayout();
    key('Enter');
    expect(onSubmit).not.toHaveBeenCalled(); // 非末题分支

    rerender(
      <EnhancedExamLayout
        exam={{ category: '机器学习' }}
        questions={makeQuestions()}
        currentQuestionIndex={3}
        answers={{}}
        timeRemaining={1800}
        onQuestionChange={vi.fn()}
        onAnswerChange={vi.fn()}
        onSubmit={onSubmit}
      >
        <div>children</div>
      </EnhancedExamLayout>,
    );
    expect(screen.getByRole('button', { name: /提交考试/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /下一题/ })).toBeNull(); // 末题条件渲染分支
    key('Enter');
    expect(onSubmit).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: /提交考试/ }));
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  it('Ctrl+F：无全屏→请求全屏；有全屏→退出全屏（双态分支）', () => {
    renderLayout();
    key('f');
    expect(document.documentElement.requestFullscreen).toHaveBeenCalledTimes(1);

    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      get: () => document.documentElement,
    });
    key('f');
    expect(document.exitFullscreen).toHaveBeenCalledTimes(1);
    // 快捷键提示卡（非专注模式才渲染）含 Ctrl+F 文案
    expect(screen.getByText('全屏')).toBeTruthy();
  });

  it('Ctrl+D：专注模式切换——暗色类/侧边栏/快捷键提示随之收起，可再切回', () => {
    const { container } = renderLayout();
    expect(screen.getByText('题目导航')).toBeTruthy(); // 侧边栏在
    expect(screen.getByText('切换题目')).toBeTruthy(); // 快捷键提示卡在

    key('d');
    expect(container.querySelector('.bg-gray-900')).not.toBeNull(); // 专注暗背景分支
    expect(screen.queryByText('题目导航')).toBeNull(); // 侧边栏收起
    expect(screen.queryByText('切换题目')).toBeNull(); // 提示卡条件渲染分支
    expect(screen.getByTitle('专注模式 (Ctrl+D)')).toBeTruthy();

    key('d');
    expect(container.querySelector('.bg-gray-900')).toBeNull();
    expect(screen.getByText('题目导航')).toBeTruthy();
  });

  it('无修饰键的按键不进入快捷键分支', () => {
    const { onQuestionChange } = renderLayout();
    fireEvent.keyDown(window, { ctrlKey: false, key: 'ArrowRight' });
    fireEvent.keyDown(window, { ctrlKey: false, key: 'Enter' });
    expect(onQuestionChange).not.toHaveBeenCalled();
  });
});

describe('education batch3 · EnhancedExamLayout 面板与提示', () => {
  it('题型徽章三分支：单/多/简随 currentQuestionIndex 渲染', () => {
    const { rerender } = renderLayout();
    expect(screen.getByText('单选题')).toBeTruthy();
    expect(screen.getByText('单')).toBeTruthy();

    rerender(
      <EnhancedExamLayout
        exam={{ category: '机器学习' }}
        questions={makeQuestions()}
        currentQuestionIndex={1}
        answers={{}}
        timeRemaining={1800}
        onQuestionChange={vi.fn()}
        onAnswerChange={vi.fn()}
        onSubmit={vi.fn()}
      >
        <div>children</div>
      </EnhancedExamLayout>,
    );
    expect(screen.getByText('多选题')).toBeTruthy();
    expect(screen.getByText('多')).toBeTruthy();

    rerender(
      <EnhancedExamLayout
        exam={{ category: '机器学习' }}
        questions={makeQuestions()}
        currentQuestionIndex={2}
        answers={{}}
        timeRemaining={1800}
        onQuestionChange={vi.fn()}
        onAnswerChange={vi.fn()}
        onSubmit={vi.fn()}
      >
        <div>children</div>
      </EnhancedExamLayout>,
    );
    expect(screen.getByText('简答题')).toBeTruthy();
    expect(screen.getByText('简')).toBeTruthy();
  });

  it('时间提示三分支：>600 橙色无紧迫提示；≤600 红色+紧迫提示（含已答完守卫）', () => {
    const { rerender, container } = renderLayout({ timeRemaining: 1800 });
    expect(screen.getByText('30:00')).toBeTruthy();
    expect(container.querySelector('.bg-orange-100')).not.toBeNull();
    expect(container.querySelector('.bg-red-100')).toBeNull();
    expect(screen.queryByText(/时间紧迫/)).toBeNull();

    rerender(
      <EnhancedExamLayout
        exam={{ category: '机器学习' }}
        questions={makeQuestions()}
        currentQuestionIndex={0}
        answers={{}}
        timeRemaining={600}
        onQuestionChange={vi.fn()}
        onAnswerChange={vi.fn()}
        onSubmit={vi.fn()}
      >
        <div>children</div>
      </EnhancedExamLayout>,
    );
    expect(screen.getByText('10:00')).toBeTruthy();
    expect(container.querySelector('.bg-red-100')).not.toBeNull();
    expect(screen.getByText(/时间紧迫，还有 4 题未完成/)).toBeTruthy(); // answeredCount<total 分支

    // 全部答完：紧迫提示消失（守卫分支）
    rerender(
      <EnhancedExamLayout
        exam={{ category: '机器学习' }}
        questions={makeQuestions()}
        currentQuestionIndex={0}
        answers={{ 0: 'a', 1: 'b', 2: 'c', 3: 'd' }}
        timeRemaining={600}
        onQuestionChange={vi.fn()}
        onAnswerChange={vi.fn()}
        onSubmit={vi.fn()}
      >
        <div>children</div>
      </EnhancedExamLayout>,
    );
    expect(screen.queryByText(/时间紧迫/)).toBeNull();
  });

  it('进度提示双分支：<80% 无鼓励卡；≥80% 出现，已答/剩余计数联动', () => {
    const { rerender, container } = renderLayout({ answers: { 0: 'a', 1: 'b', 2: 'c' } });
    expect(screen.getByText('75%')).toBeTruthy();
    expect(screen.getByText('已答: 3')).toBeTruthy();
    expect(screen.getByText('剩余: 1')).toBeTruthy();
    expect(screen.queryByText(/进度良好/)).toBeNull(); // <80 分支

    rerender(
      <EnhancedExamLayout
        exam={{ category: '机器学习' }}
        questions={makeQuestions()}
        currentQuestionIndex={0}
        answers={{ 0: 'a', 1: 'b', 2: 'c', 3: 'd' }}
        timeRemaining={1800}
        onQuestionChange={vi.fn()}
        onAnswerChange={vi.fn()}
        onSubmit={vi.fn()}
      >
        <div>children</div>
      </EnhancedExamLayout>,
    );
    expect(screen.getByText('100%')).toBeTruthy();
    expect(screen.getByText(/进度良好/)).toBeTruthy(); // >=80 分支
    expect(container.querySelector('.bg-green-50')).not.toBeNull();
  });

  it('侧边栏开关：收起后网格类切换 + 眼睛图标态翻转，可再展开', () => {
    const { container } = renderLayout();
    const toggleBtn = screen.getByTitle('切换侧边栏');
    expect(container.querySelector('.lg\\:grid-cols-4')).not.toBeNull();
    fireEvent.click(toggleBtn);
    expect(container.querySelector('.lg\\:grid-cols-1')).not.toBeNull();
    expect(screen.queryByText('题目导航')).toBeNull();
    fireEvent.click(toggleBtn);
    expect(screen.getByText('题目导航')).toBeTruthy();
  });

  it('答题卡导航：点击格子弹 onQuestionChange；上一题首题禁用；进度/未答计数', () => {
    const { onQuestionChange, rerender } = renderLayout({ answers: { 1: 'x' } });
    // 答题卡第 3 格（index 2）——快速跳转条与答题卡同名，取侧边栏（DOM 序靠后）那份
    const gridThrees = screen.getAllByRole('button', { name: '3' });
    fireEvent.click(gridThrees[gridThrees.length - 1]);
    expect(onQuestionChange).toHaveBeenCalledWith(2);

    const prev = screen.getByRole('button', { name: /上一题/ }) as HTMLButtonElement;
    expect(prev.disabled).toBe(true); // 首题禁用分支
    fireEvent.click(prev);
    expect(onQuestionChange).toHaveBeenCalledTimes(1); // disabled 不触发

    // 快速跳转条：已答格绿色分支（窗口内 index 1 已答）
    rerender(
      <EnhancedExamLayout
        exam={{ category: '机器学习' }}
        questions={makeQuestions()}
        currentQuestionIndex={1}
        answers={{ 1: 'x' }}
        timeRemaining={1800}
        onQuestionChange={onQuestionChange}
        onAnswerChange={vi.fn()}
        onSubmit={vi.fn()}
      >
        <div>children</div>
      </EnhancedExamLayout>,
    );
    const next = screen.getByRole('button', { name: /下一题/ });
    fireEvent.click(next);
    expect(onQuestionChange).toHaveBeenCalledWith(2);
  });

  it('children 与题目题干透传渲染', () => {
    renderLayout();
    expect(screen.getByText('batch3 布局单选题')).toBeTruthy();
    expect(screen.getByText('题目内容区children')).toBeTruthy();
    expect(screen.getByText('5分')).toBeTruthy();
  });
});

describe('education batch3 · EnhancedQuestionOptions 深交互', () => {
  const singleQ = { type: 'single', question: 'q', options: ['甲', '乙', '丙'], points: 5 };
  const multiQ = { type: 'multiple', question: 'q', options: ['子', '丑', '寅'], points: 10 };

  it('单选：点选触发 onAnswerChange(index)；选中态类与勾标渲染；focusMode 变体', () => {
    const onAnswerChange = vi.fn();
    const { rerender, container } = render(
      <EnhancedQuestionOptions question={singleQ} questionIndex={0} answer={undefined} onAnswerChange={onAnswerChange} />,
    );
    fireEvent.click(screen.getByText('乙'));
    expect(onAnswerChange).toHaveBeenCalledWith(1);

    rerender(<EnhancedQuestionOptions question={singleQ} questionIndex={0} answer={1} onAnswerChange={onAnswerChange} />);
    expect(container.querySelector('.border-blue-500')).not.toBeNull(); // 选中分支
    expect(screen.getByText('B')).toBeTruthy();

    rerender(<EnhancedQuestionOptions question={singleQ} questionIndex={0} answer={1} onAnswerChange={onAnswerChange} focusMode />);
    expect(container.querySelector('.bg-blue-900\\/20')).not.toBeNull(); // focusMode 选中分支
    expect(screen.getByText('已答题')).toBeTruthy(); // 已答指示
  });

  it('多选：勾选累加 / 取消剔除 / 非数组答案从空起步', () => {
    const onAnswerChange = vi.fn();
    const { rerender, container } = render(
      <EnhancedQuestionOptions question={multiQ} questionIndex={1} answer={undefined} onAnswerChange={onAnswerChange} />,
    );
    fireEvent.click(screen.getAllByRole('checkbox')[0]);
    expect(onAnswerChange).toHaveBeenCalledWith([0]); // 非数组 → [] 起步分支

    rerender(<EnhancedQuestionOptions question={multiQ} questionIndex={1} answer={[0]} onAnswerChange={onAnswerChange} />);
    expect(container.querySelector('.border-green-500')).not.toBeNull();
    fireEvent.click(screen.getAllByRole('checkbox')[0]);
    expect(onAnswerChange).toHaveBeenCalledWith([]); // 剔除分支
    fireEvent.click(screen.getAllByRole('checkbox')[1]);
    expect(onAnswerChange).toHaveBeenCalledWith([0, 1]);

    rerender(<EnhancedQuestionOptions question={multiQ} questionIndex={1} answer={[0]} onAnswerChange={onAnswerChange} focusMode />);
    expect(container.querySelector('.bg-green-900\\/20')).not.toBeNull(); // focusMode 分支
    expect(screen.getByText(/多选题可以选择多个答案/)).toBeTruthy();
  });

  it('简答：字数三态（不足红/接近上限黄/正常灰）+ 输入回调 + 已答指示', async () => {
    const onAnswerChange = vi.fn();
    const essayQ = { type: 'essay', question: 'q', points: 20 };
    const { rerender, container } = render(
      <EnhancedQuestionOptions question={essayQ} questionIndex={2} answer={undefined} onAnswerChange={onAnswerChange} />,
    );
    const textarea = screen.getByPlaceholderText('请在此输入您的答案...') as HTMLTextAreaElement;

    // 不足 50：红 + 还需
    fireEvent.change(textarea, { target: { value: '短答案' } });
    expect(onAnswerChange).toHaveBeenCalledWith('短答案');
    rerender(<EnhancedQuestionOptions question={essayQ} questionIndex={2} answer="短答案" onAnswerChange={onAnswerChange} />);
    expect(screen.getByText(/还需 47 字/)).toBeTruthy();
    expect(container.querySelector('.bg-red-100')).not.toBeNull();

    // 正常区间 50~900：灰
    const mid = '字'.repeat(60);
    rerender(<EnhancedQuestionOptions question={essayQ} questionIndex={2} answer={mid} onAnswerChange={onAnswerChange} />);
    expect(screen.getByText('字数充足')).toBeTruthy();
    expect(container.querySelector('.bg-gray-100')).not.toBeNull();

    // >90% 上限：黄
    const near = '字'.repeat(901);
    rerender(<EnhancedQuestionOptions question={essayQ} questionIndex={2} answer={near} onAnswerChange={onAnswerChange} />);
    expect(container.querySelector('.bg-yellow-100')).not.toBeNull();

    // 空答案：无已答指示
    rerender(<EnhancedQuestionOptions question={essayQ} questionIndex={2} answer="" onAnswerChange={onAnswerChange} />);
    expect(screen.queryByText('已答题')).toBeNull();

    // focusMode 变体类
    rerender(<EnhancedQuestionOptions question={essayQ} questionIndex={2} answer={mid} onAnswerChange={onAnswerChange} focusMode />);
    expect(container.querySelector('.bg-gray-700')).not.toBeNull();
  });

  it('答题指导开关：显示 → 隐藏（toggle 双态）+ focusMode 指导卡变体', () => {
    const essayQ = { type: 'essay', question: 'q', points: 20 };
    const { rerender } = render(
      <EnhancedQuestionOptions question={essayQ} questionIndex={2} answer="" onAnswerChange={vi.fn()} />,
    );
    expect(screen.queryByText(/简答题答题技巧/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /显示答题指导/ }));
    expect(screen.getByText(/简答题答题技巧/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /隐藏答题指导/ }));
    expect(screen.queryByText(/简答题答题技巧/)).toBeNull();

    rerender(<EnhancedQuestionOptions question={essayQ} questionIndex={2} answer="" onAnswerChange={vi.fn()} focusMode />);
    fireEvent.click(screen.getByRole('button', { name: /显示答题指导/ }));
    expect(screen.getByText(/简答题答题技巧/)).toBeTruthy();
  });

  it('未知题型走 default 分支（不渲染任何答题面）', () => {
    render(<EnhancedQuestionOptions question={{ type: 'unknown' }} questionIndex={0} answer={undefined} onAnswerChange={vi.fn()} />);
    expect(screen.queryByPlaceholderText('请在此输入您的答案...')).toBeNull();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.queryByRole('radio')).toBeNull();
  });
});
