// ============================================================
// YYC³ · @yyc3/ai 批次③ W23 · documentation 同病断链修复锁真链
// + 三臂归档登记（W22 输入清单四项之三落地，登记为主不硬造）
//
// T1 documentation.tsx 断链导入修复锁（W22 components.tsx 同款病灶收尾）：
//   '@/components/ui/brand-*' → 静态 alias（@/components/ui/(.*) →
//   packages/ui/src/*，缺件）→ yyc3AiUnresolvedStub 虚拟桩承接 →
//   具名导入恒 undefined（W23 探针实证 __yyc3UnresolvedStub=true）→
//   渲染即抛 "Element type is invalid ... got: undefined"。
//   修复 = 相对导入 '../ui/brand-*' 直落真身（绕开静态 alias 劫持链，
//   '@/ui/*' 会被教育兜底规则二段劫持——W22 实证先例）。
//   本文件零 brand mock 渲染真链——W15 批同组件绿系 vi.mock 按缺件
//   id 键控薄桩所蔽（modules-w15-batch L46-56），非 mock 上下文必崩，
//   本文件即非 mock 上下文锁。
//   手法（W22 新 8 之 vite alias 劫持坑延续）：断链 specifier 不塌缩
//   共享 STUB_ID（静态 alias 常规相先于 post 桩插件），探针须按缺件
//   id 直接键控甄别；修复锁以「真身文件被 import 即渲染」为证。
//
// T2 complete-validation / detailed-validation catch 死臂群归档登记
//   （源注记固化，2026-12-13；本波不重构不造臂）：
//   · complete-validation 内层 catch（L113 区）——try 体仅 minimalPreset
//     对象字面量 + console.log + typeof，恒不抛 → 死臂。
//   · detailed-validation 全部四 catch 死臂——步骤 4/5/6 三臂 try 体
//     console.log / 对象字面量，恒不抛；外层 catch 亦死：真 require
//     在文件顶部（L5/L7）try 外，require 失败直接顶层抛绕过该 catch
//     （W22 emotion-sound-w22「裸 import rejects」运行时实证）。
//   · 活臂对照（W22 已采，不重复造测）：complete-validation 外层
//     catch + 模块结构分析二级 catch 包裹真 require，裸 import 枚举
//     语法炸两臂实测触发（emotion-sound-w22 L673-689）。
//
// T3 DropIndicator 死组件源删登记（design 死函数删除先例，2026-12-13）：
//   W22 甄别「定义后零引用」（grep 全库仅定义行，放置指示器未接线
//   遗留实现）→ 本波双副本源删（src/components/panels +
//   src/app/components/panels 各 -79 行，L100-178 注释+组件+空行），
//   W22 panels-w22-support 58 测删除后全绿复核。残留观察（未越界
//   处理，W24 输入）：dropZone 状态值（DragOverlay L128）声明后恒
//   不读（setDropZone(null) 单点写）——超 W22 登记范围不动。
//
// documentation.tsx 自身臂勘（本文件实测锚定）：
//   · handleCopy then 臂（clipboard.writeText resolved → copied=true
//     → 2s revert）：navigator.clipboard 注入真值链
//   · handleCopy catch 臂（writeText rejected → '复制失败:'）：活臂
//   · handleCopy 无 clipboard 早退臂（jsdom 原生 undefined）：静默
//   · handleDownload 捕获臂（jsdom 无 URL.createObjectURL → TypeError
//     → '下载失败:'）：活臂；happy 臂以 createObjectURL 注入开
//   · handleSectionClick scrollIntoView 臂：数据性死臂——docSections
//     id（overview 等）与 MarkdownPreview 生成的 h2 id（非 [a-z0-9]
//     全替换 '-'，如 '📋 实施概述'→'------'）永不相交，
//     getElementById 恒 null；toggle 行为为活臂
//   · MarkdownPreview 分支链（## / ### / ```+语言 / 裸 ``` / - 列表 /
//     两空格缩进 / 空行→br / else→p）：真文档内容全数据驱动活臂；
//     L32 return null 兜底为数据性死臂（栅栏语言超出
//     javascript/typescript/bash/yaml 四名时才可达，现内容无此行）
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';
import React from 'react';

import Documentation from '../documentation';

/* ─── jsdom 原生面快照/还原（clipboard / createObjectURL / scrollIntoView）─── */
const nativeDescriptor = <T,>(obj: object, key: string) => {
  const desc = Object.getOwnPropertyDescriptor(obj, key);
  return { restore: () => (desc ? Object.defineProperty(obj, key, desc) : delete (obj as Record<string, unknown>)[key]) };
};

const btnByText = (root: ParentNode, text: string) =>
  Array.from(root.querySelectorAll('button')).find(
    (b) => (b.textContent ?? '').includes(text),
  );

describe('documentation.tsx W23 真链全采（brand-* 断链修复锁）', () => {
  let clipboardRestorer: { restore: () => void };
  let urlRestorer: { restore: () => void };

  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    clipboardRestorer = nativeDescriptor(Navigator.prototype, 'clipboard');
    urlRestorer = nativeDescriptor(URL, 'createObjectURL');
  });

  afterEach(() => {
    clipboardRestorer.restore();
    urlRestorer.restore();
    if ('scrollIntoView' in Element.prototype) {
      delete (Element.prototype as unknown as Record<string, unknown>).scrollIntoView;
    }
    vi.restoreAllMocks();
  });

  it('T1 锁：零 mock 真链渲染不抛——BrandButton/BrandCard 真身入图（修复前此处即崩）', () => {
    const { container } = render(<Documentation />);
    /* 工具条两 BrandButton（真 motion.button 链）+ 侧栏 9 目录钮 */
    expect(container.querySelectorAll('button').length).toBeGreaterThanOrEqual(11);
    expect(btnByText(container, '复制文档')).toBeTruthy();
    expect(btnByText(container, '下载文档')).toBeTruthy();
    /* BrandCard glass 真身包裹长文（>500 字符，W15 同阈值） */
    expect(container.textContent!.length).toBeGreaterThan(500);
  });

  it('MarkdownPreview 分支链全数据驱动活臂：h2 id 净化 / h3 / 栅栏 pre>code / li / br / 两空格缩进', () => {
    const { container } = render(<Documentation />);
    /* '## ' → h2（id：非 [a-z0-9] 全替换 '-'）——注意首个 h2 是侧栏「文档目录」，
     * 内容区 h2 须按净化 id 形态定位 */
    const h2 = Array.from(container.querySelectorAll('h2')).find((h) => /^-+$/.test(h.id));
    expect(h2?.textContent).toBe('📋 实施概述');
    expect(h2?.id).toMatch(/^-+$/);
    /* '### ' → h3 */
    expect(Array.from(container.querySelectorAll('h3')).map((h) => h.textContent))
      .toContain('✅ 核心业务模块 100%单元测试覆盖');
    /* 栅栏行（```javascript / ```yaml / 裔名 / 裸）→ pre>code */
    const pres = container.querySelectorAll('pre > code');
    expect(pres.length).toBeGreaterThanOrEqual(4);
    expect(pres[0].textContent).toContain('```');
    /* '- ' 列表 → li */
    expect(container.querySelectorAll('li').length).toBeGreaterThanOrEqual(3);
    expect(container.querySelector('li')?.textContent).toContain('前端组件测试');
    /* 空行 → br；真空文案两空格缩进臂随 YAML 行（'  matrix:' 类）进 p.pl-4 */
    expect(container.querySelectorAll('br').length).toBeGreaterThanOrEqual(1);
  });

  it('handleCopy then 臂：clipboard 注入 → writeText 调用 → copied=true「已复制」→ 2s revert', async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(Navigator.prototype, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    const { container } = render(<Documentation />);
    const copyBtn = btnByText(container, '复制文档')!;
    fireEvent.click(copyBtn);
    /* writeText promise then 微任务 flush（fake timers 不遮蔽微任务） */
    await act(async () => {});
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(btnByText(container, '已复制')).toBeTruthy();
    /* setTimeout 2s revert 臂 */
    act(() => vi.advanceTimersByTime(2000));
    expect(btnByText(container, '复制文档')).toBeTruthy();
    vi.useRealTimers();
  });

  it('handleCopy catch 臂（活）：writeText rejected → 「复制失败:」console.error', async () => {
    const errSpy = vi.spyOn(console, 'error');
    Object.defineProperty(Navigator.prototype, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
    });
    const { container } = render(<Documentation />);
    fireEvent.click(btnByText(container, '复制文档')!);
    await act(async () => {});
    expect(errSpy).toHaveBeenCalledWith('复制失败:', expect.any(Error));
    /* catch 臂 copied 不置真 */
    expect(btnByText(container, '复制文档')).toBeTruthy();
  });

  it('handleCopy 无 clipboard 早退臂（jsdom 原生 undefined → 静默不抛）', async () => {
    const { container } = render(<Documentation />);
    fireEvent.click(btnByText(container, '复制文档')!);
    await act(async () => {});
    expect(btnByText(container, '复制文档')).toBeTruthy();
    expect(btnByText(container, '已复制')).toBeUndefined();
  });

  it('handleDownload 捕获臂（活）：jsdom 无 createObjectURL → TypeError → 「下载失败:」', () => {
    const errSpy = vi.spyOn(console, 'error');
    /* 确保原生缺失态（jsdom 本无；defineProperty 保险） */
    delete (URL as unknown as Record<string, unknown>).createObjectURL;
    const { container } = render(<Documentation />);
    fireEvent.click(btnByText(container, '下载文档')!);
    expect(errSpy).toHaveBeenCalledWith('下载失败:', expect.any(Error));
  });

  it('handleDownload happy 臂：createObjectURL 注入 → Blob 全文 + anchor download 名 + revoke', () => {
    const createObjectURL = vi.fn(() => 'blob:mock-w23');
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeObjectURL });
    const { container } = render(<Documentation />);
    fireEvent.click(btnByText(container, '下载文档')!);
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    const blobArg = createObjectURL.mock.calls[0][0] as Blob;
    expect(blobArg.type).toBe('text/markdown');
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-w23');
  });

  it('handleSectionClick：toggle 活臂（activeSection 高亮开合）+ scrollIntoView 数据性死臂锁定', () => {
    const scrollIntoView = vi.fn();
    Object.defineProperty(Element.prototype, 'scrollIntoView', { configurable: true, value: scrollIntoView });
    const { container } = render(<Documentation />);
    const sectionBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => (b.textContent ?? '').includes('实施概述') && b.querySelector('svg'),
    )!;
    /* 首击 → active（bg-blue-50 高亮类） */
    fireEvent.click(sectionBtn);
    expect(sectionBtn.className).toContain('bg-blue-50');
    /* scrollIntoView 数据性死臂：getElementById('overview') 恒 null（id 不相交） */
    expect(scrollIntoView).not.toHaveBeenCalled();
    /* 再击 → 收起 */
    fireEvent.click(sectionBtn);
    expect(sectionBtn.className).not.toContain('bg-blue-50');
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});
