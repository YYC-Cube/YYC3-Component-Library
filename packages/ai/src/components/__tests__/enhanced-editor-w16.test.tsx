// ============================================================
// YYC³ · @yyc3/ai 批次③ W16 · EnhancedEditor 残余 88S 主攻
// （W15 基线 137S 49 覆盖=35.8%——余 88S 全在异步链：
//   生成内容 1500ms 定时链/获取建议 1000ms/内容分析真服务链/
//   导出真 Blob 链/发布真服务链（成功+空标题 throw 臂+定时发布）/
//   预览 markdown 渲染/历史版本恢复/复制剪贴板）
// 手法沿 W13 monitoring-deep：真实定时器 + settle 大步等待（15s 用例
//   超时显式标注）+ pickByOption Radix Select 逐触发器挑选项 +
//   Radix Tabs mouseDown+click 双事件（W11 手法）。
// 手法登记（本波新增）：
//  · 空标题发布 throw 臂（publishContentHandler 只守 content 不守
//    title——publishContent 服务端「标题不能为空」throw 经组件
//    catch 走 alert 错误臂——UI 可达真臂非死臂）
//  · Popover 受控/非受控双形态（导出 popover open 受控 state——
//    快捷工具「导出内容」钮与底栏「导出」钮双入口同态）
//  · downloadFile 真链（URL.createObjectURL/revokeObjectURL 双桩 +
//    a.click 真调用——导出五格式逐格式 Blob 链）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import {
  stubIntersectionObserver,
  stubResizeObserver,
  stubPointerCapture,
  stubMatchMedia,
  stubElementFromPoint,
  silenceConsole,
} from '../../../../ui/src/__tests__/helpers';

import EnhancedEditor from '../enhanced-editor';

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  stubElementFromPoint();
  silenceConsole();
  URL.createObjectURL = vi.fn(() => 'blob:mock-w16');
  URL.revokeObjectURL = vi.fn();
  window.alert = vi.fn();
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: vi.fn(() => Promise.resolve()) },
    configurable: true,
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

const user = () => userEvent.setup({ delay: 0 });

async function settle(ms = 50) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

/** 按可见文本点按钮（trim 精确匹配优先；nth<0 = 从末数） */
async function clickBtn(root: HTMLElement | Document, text: string, opts?: { exact?: boolean; nth?: number }): Promise<boolean> {
  const scope = root as HTMLElement;
  const btns = Array.from(scope.querySelectorAll('button'));
  const exact = opts?.exact ?? true;
  const nth = opts?.nth ?? 0;
  const matches = exact
    ? btns.filter((b) => (b.textContent ?? '').trim() === text)
    : btns.filter((b) => (b.textContent ?? '').includes(text));
  const target = nth < 0 ? matches[matches.length + nth] : matches[nth];
  if (!target || target.hasAttribute('disabled')) return false;
  await user().click(target);
  await settle(30);
  return true;
}

async function fillByPlaceholder(root: HTMLElement | Document, placeholder: string, value: string): Promise<boolean> {
  const el = (root as HTMLElement).querySelector(
    `input[placeholder="${placeholder}"], textarea[placeholder="${placeholder}"]`,
  ) as HTMLInputElement | HTMLTextAreaElement | null;
  if (!el || el.hasAttribute('disabled')) return false;
  fireEvent.change(el, { target: { value } });
  await settle(15);
  return true;
}

/** Radix Select 逐触发器挑选项（W7/W13 同款） */
async function pickByOption(root: HTMLElement | Document, optionText: string, nth = 0): Promise<boolean> {
  const triggers = Array.from((root as HTMLElement).querySelectorAll('[role="combobox"]'));
  for (const t of triggers) {
    try {
      await user().click(t as HTMLElement);
    } catch {
      continue;
    }
    await settle(30);
    const options = Array.from(document.body.querySelectorAll('[role="option"]')).filter((o) =>
      (o.textContent ?? '').includes(optionText),
    );
    if (options.length > nth) {
      await user().click(options[nth]);
      await settle(40);
      return true;
    }
    await user().keyboard('{Escape}');
    await settle(20);
  }
  return false;
}

/** 精确文本变体（本页多 Select 选项有子串包含关系——「小红书」⊂「小红书种草」，
 *  模糊匹配误选内容类型模板；须 trim 全等逐触发器试探） */
async function pickExactOption(root: HTMLElement | Document, optionText: string): Promise<boolean> {
  const triggers = Array.from((root as HTMLElement).querySelectorAll('[role="combobox"]'));
  for (const t of triggers) {
    try {
      await user().click(t as HTMLElement);
    } catch {
      continue;
    }
    await settle(30);
    const options = Array.from(document.body.querySelectorAll('[role="option"]')).filter(
      (o) => (o.textContent ?? '').trim() === optionText,
    );
    if (options.length > 0) {
      await user().click(options[0]);
      await settle(40);
      return true;
    }
    await user().keyboard('{Escape}');
    await settle(20);
  }
  return false;
}

/** 发布平台 Select 直驱（#publish-platform SelectTrigger——Popover 外点
 *  即闭：逐触发器试探会先点容器 Select 致 Popover 卸载，平台框永失） */
async function pickPlatformById(optionText: string): Promise<boolean> {
  const trigger = document.body.querySelector('#publish-platform, [id="publish-platform"]');
  const c3trigger = trigger as HTMLElement;
  if (!c3trigger) return false;
  await user().click(c3trigger);
  await settle(30);
  const options = Array.from(document.body.querySelectorAll('[role="option"]')).filter(
    (o) => (o.textContent ?? '').trim() === optionText,
  );
  if (options.length === 0) {
    await user().keyboard('{Escape}');
    await settle(20);
    return false;
  }
  await user().click(options[0]);
  await settle(40);
  return true;
}

const fillEditorBody = async (container: HTMLElement) => {
  await fillByPlaceholder(container, '开始创作内容...', '# W16 标题\n\n这是 **W16** 正文段落，含 *强调* 片段。\n\n第二段落用于内容分析。');
};

describe('EnhancedEditor 残余链（W16）', () => {
  it('生成内容 1500ms 定时链 + 模板直选（useEffect loadTemplate）+ 历史版本恢复 + 清空', async () => {
    const { container } = render(<EnhancedEditor />);
    expect(container.textContent).toContain('暂无历史版本');

    // 模板直选（Select → useEffect[selectedTemplate] → loadTemplate 落 content + saveToHistory）
    await pickByOption(container, '抖音脚本');
    await settle(40);
    const body = container.querySelector('textarea') as HTMLTextAreaElement;
    expect(body.value).toContain('【开场】');
    expect(container.textContent).not.toContain('暂无历史版本');

    // 生成链：prompt 必填（空守卫——disabled 钮 click 0 效应）→ 填 prompt → 生成
    await fillByPlaceholder(container, '输入产品信息、目标受众、核心卖点等关键信息...', 'W16 智能组件库');
    const genOk = await clickBtn(container, '生成内容');
    expect(genOk).toBe(true);
    // 生成中态（isGenerating 挂起——钮文本翻转）
    expect(container.textContent).toContain('生成中...');
    await settle(1700);
    // 落库三响应：标题/正文/历史
    const titleInput = container.querySelector('input[placeholder="输入标题..."]') as HTMLInputElement;
    expect(titleInput.value).toBe('关于W16 智能组件库的详细介绍');
    const bodyAfter = container.querySelector('textarea') as HTMLTextAreaElement;
    expect(bodyAfter.value).toContain('特点一');
    // 默认风格 casual → 轻松活泼 落文
    expect(bodyAfter.value).toContain('轻松活泼');
    // 历史版本两条（模板 1 + 生成 1）
    expect(container.textContent).toContain('历史版本');

    // 历史恢复：清空 → 点历史条目 → 内容回填
    // （行为登记：saveToHistory 闭包捕获调用时点 content/title——生成链
    //  setTitle 落库但闭包 title 恒 ''，历史条目回落「版本 N」显示，
    //  条目 2 持生成点击时点正文=模板示例——恢复链回填模板内容非生成内容）
    await clickBtn(container, '清空');
    expect((container.querySelector('textarea') as HTMLTextAreaElement).value).toBe('');
    const historyBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('版本 2'),
    );
    expect(historyBtn).toBeTruthy();
    await user().click(historyBtn!);
    await settle(30);
    expect((container.querySelector('textarea') as HTMLTextAreaElement).value).toContain('【开场】');
  }, 15000);

  it('AI 面板：获取建议 1000ms 链 + 内容分析真服务链 + 分析页签渲染', async () => {
    const { container } = render(<EnhancedEditor />);
    await fillEditorBody(container);

    // AI辅助 快捷工具钮开面板
    await clickBtn(container, 'AI辅助');
    expect(container.textContent).toContain('AI辅助面板');

    // 获取建议（content 空时 disabled——已填正文 armed）→ 1000ms 假延迟 → 建议落显
    await clickBtn(container, '获取建议');
    expect(container.textContent).toContain('生成中...');
    await settle(1200);
    expect(container.textContent).toContain('建议优化');

    // 内容分析：切 analysis 页签（Radix Tabs——quick 工具钮与页签同名，
    //  面板卡 DOM 先于快捷工具卡，exact 首 0 恰为页签触发器）→ 页签内「分析内容」钮
    const analysisTab = Array.from(container.querySelectorAll('[role="tab"]')).find((t) =>
      (t.textContent ?? '').trim() === '内容分析',
    );
    expect(analysisTab).toBeTruthy();
    await user().click(analysisTab!);
    fireEvent.mouseDown(analysisTab!);
    await settle(40);
    // 页签内分析钮（analyzeContentHandler 直调——analyzeContent 真服务 1500ms）
    await clickBtn(container, '分析内容');
    expect(container.textContent).toContain('分析中...');
    await settle(1700);
    expect(container.textContent).toContain('可读性评分');
    expect(container.textContent).toContain('SEO评分');
    expect(container.textContent).toContain('关键词分析');
    expect(container.textContent).toContain('改进建议');
    // 快捷工具「内容分析」钮（nth 从末数避让页签同名）——第二入口再跑一次链
    await clickBtn(container, '内容分析', { nth: -1 });
    await settle(1700);
  }, 15000);

  it('导出真 Blob 链：元数据开关 + 作者字段 + 五格式逐下载 + 快捷工具双入口', async () => {
    const { container } = render(<EnhancedEditor />);
    await fillEditorBody(container);
    await fillByPlaceholder(container, '输入标题...', 'W16 导出文档');

    // 底栏「导出」开 popover（受控 open=exportOptionsVisible）
    await clickBtn(container, '导出');
    expect(document.body.textContent).toContain('导出选项');

    // 元数据开关翻双态（off → author 字段消失 → on → 复现）
    const sw = document.body.querySelector('button[id="include-metadata"]') as HTMLButtonElement;
    expect(sw).toBeTruthy();
    await user().click(sw);
    await settle(20);
    expect(document.body.querySelector('input[id="export-author"]')).toBeNull();
    await user().click(sw);
    await settle(20);
    const author = document.body.querySelector('input[id="export-author"]') as HTMLInputElement;
    expect(author).toBeTruthy();
    fireEvent.change(author, { target: { value: 'W16 作者' } });
    await settle(15);

    // 五格式逐驱（markdown/txt/html 真 Blob 下载；docx/pdf 服务端 throw →
    //  组件 catch → alert 导出失败——真错误臂）
    for (const fmt of ['Markdown', '纯文本', 'HTML', 'Word文档', 'PDF文件']) {
      await clickBtn(document.body as HTMLElement, fmt);
      await settle(40);
      // popover 关闭（格式钮 click 后 setExportOptionsVisible(false)）→ 重开
      const reopen = await clickBtn(container, '导出');
      if (!reopen) {
        // 「导出内容」快捷工具第二入口（同一受控态）
        await clickBtn(container, '导出内容');
        await settle(30);
      }
    }
    expect(URL.createObjectURL).toHaveBeenCalledTimes(3);
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(3);
    expect(window.alert).toHaveBeenCalledWith(expect.stringContaining('导出失败'));
    expect(window.alert).toHaveBeenCalledWith(expect.stringContaining('DOCX导出'));
    expect(window.alert).toHaveBeenCalledWith(expect.stringContaining('PDF导出'));

    // 空内容守卫臂：清空后导出 → exportContentHandler 早退（不新增下载）
    await clickBtn(container, '清空');
    await clickBtn(container, '导出');
    await clickBtn(document.body as HTMLElement, 'Markdown');
    await settle(40);
    expect(URL.createObjectURL).toHaveBeenCalledTimes(3);
  }, 15000);

  it('发布成功链：平台选择 + 标签 + 确认发布 → alert 成功文案', async () => {
    const { container } = render(<EnhancedEditor />);
    await fillEditorBody(container);
    await fillByPlaceholder(container, '输入标题...', 'W16 发布文档');

    // 发布 popover（非受控）
    await clickBtn(container, '发布');
    expect(document.body.textContent).toContain('发布设置');

    // 平台 Select（save 前置——确认发布钮 disabled 直到选平台）
    const confirmDisabled = Array.from(document.body.querySelectorAll('button')).find(
      (b) => (b.textContent ?? '').trim() === '确认发布',
    ) as HTMLButtonElement;
    expect(confirmDisabled.hasAttribute('disabled')).toBe(true);
    await pickPlatformById('小红书');
    await settle(30);

    // 标签字段
    await fillByPlaceholder(document.body as HTMLElement, '输入标签，用逗号分隔', 'w16, 组件库');

    // 成功链：publishContent 1500ms + 平台处理 → alert 成功文案
    await clickBtn(document.body as HTMLElement, '确认发布');
    await settle(3300);
    expect(window.alert).toHaveBeenCalledWith(expect.stringContaining('发布到小红书'));
  }, 15000);

  it('空标题 throw 错误臂：publishContentHandler 只守 content——服务端「标题不能为空」throw 经组件 catch → alert 发布失败（UI 可达真臂）', async () => {
    const { container } = render(<EnhancedEditor />);
    await fillEditorBody(container);
    await clickBtn(container, '发布');
    await pickPlatformById('微博');
    await settle(30);
    // 确认发布钮在 Popover body 门户内——container 域查询必落空（静默 false）
    await clickBtn(document.body as HTMLElement, '确认发布');
    await settle(1800);
    expect(window.alert).toHaveBeenCalledWith(expect.stringContaining('发布失败'));
    expect(window.alert).toHaveBeenCalledWith(expect.stringContaining('标题不能为空'));
  }, 15000);

  it('定时发布字段链：switch 开 → 日期/时间字段复现 → 计划发布成功文案', async () => {
    const { container } = render(<EnhancedEditor />);
    await fillEditorBody(container);
    await fillByPlaceholder(container, '输入标题...', 'W16 定时发布');
    await clickBtn(container, '发布');
    await pickPlatformById('知乎');
    await settle(30);
    const schedSw = document.body.querySelector('button[id="scheduled-publish"]') as HTMLButtonElement;
    expect(schedSw).toBeTruthy();
    await user().click(schedSw);
    await settle(20);
    expect(document.body.querySelector('input[id="publish-date"]')).toBeTruthy();
    await fillByPlaceholder(document.body as HTMLElement, '输入标签，用逗号分隔', '定时');
    const dateInput = document.body.querySelector('input[id="publish-date"]') as HTMLInputElement;
    fireEvent.change(dateInput, { target: { value: '2026-12-20' } });
    const timeInput = document.body.querySelector('input[id="publish-time"]') as HTMLInputElement;
    fireEvent.change(timeInput, { target: { value: '09:30' } });
    await settle(15);
    await clickBtn(document.body as HTMLElement, '确认发布');
    await settle(3300);
    expect(window.alert).toHaveBeenCalledWith(expect.stringContaining('已计划发布'));
  }, 15000);

  it('预览模式 markdown 渲染 + 编辑禁用 + 复制剪贴板真链', async () => {
    const { container } = render(<EnhancedEditor />);
    await fillEditorBody(container);
    await fillByPlaceholder(container, '输入标题...', 'W16 预览标题');

    // 预览（快捷工具「预览」钮 setPreviewMode(true)）→ renderPreviewContent markdown 转换
    await clickBtn(container, '预览');
    // 主编辑器卸载（prompt 关键信息 textarea 常驻——placeholder 域断言）
    expect(container.querySelector('textarea[placeholder="开始创作内容..."]')).toBeNull();
    expect(container.textContent).toContain('W16 预览标题');
    // 双 h1：标题 h1 在前（dangerouslySetInnerHTML 拼接 title），内容 h1 在后
    const h1s = Array.from(container.querySelectorAll('h1'));
    expect(h1s.length).toBe(2);
    expect(h1s[1].textContent).toContain('W16 标题');
    expect(container.querySelector('strong')?.textContent).toContain('W16');
    expect(container.querySelector('em')?.textContent).toContain('强调');
    // 编辑面禁用（title input disabled + 清空 disabled）
    expect((container.querySelector('input[placeholder="输入标题..."]') as HTMLInputElement).hasAttribute('disabled')).toBe(true);

    // 复制链（previewMode 下复制钮仍 armed）→ clipboard.writeText + alert
    await clickBtn(container, '复制');
    await settle(60);
    // userEvent.setup 自替 navigator.clipboard——spy 身份断言不可用，
    //  走 promise 链尾 alert 副作用断言（writeText resolve → alert）
    expect(window.alert).toHaveBeenCalledWith('内容已复制到剪贴板');

    // 退出预览（头部 Eye/EyeOff icon 钮——预览态图为 EyeOff）
    const eyeOffBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.querySelector('svg.lucide-eye-off'),
    );
    expect(eyeOffBtn).toBeTruthy();
    await user().click(eyeOffBtn!);
    await settle(30);
    expect(container.querySelector('textarea[placeholder="开始创作内容..."]')).toBeTruthy();
  }, 15000);
});
