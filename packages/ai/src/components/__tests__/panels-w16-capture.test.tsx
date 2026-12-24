// ============================================================
// YYC³ · @yyc3/ai 批次③ W16 · ShortcutEditorPanel 编辑捕获链主攻
// （W15 基线 76S 38 覆盖=50%——余 38S 全在 KeyRecorder 录入捕获/
//   冲突检测/应用落库/Esc·取消双退臂/重置链/自定义过滤非零链/
//   搜索空态——app 活副本 + dup 孪生副本一体双跑 2 实例）
// 手法沿 W15 panels-w15-batch：唯一 union mock 单注册
//   '../../stores/aiServiceStore' 锚八面合并桥接（dup 断链相对导入
//   塌缩 STUB_ID 随 mock 供给真仓 shortcutStore——#146 后唯一性约束
//   维持：单文件单 union mock 工厂）。
// 手法登记（本波新增）：
//  · 录入捕获三臂（fireEvent.keyDown 直驱 parseKeyEvent——修饰键单
//    按早退臂/Escape 退臂/合法组合臂）+ 冲突警告臂（录已有组合
//    Mod+K 与 command-palette 冲突——excludeId 排自身）
//  · userEvent 序列应用链（应用钮 disabled→armed 翻转→setShortcut
//    落库→已自定义徽章+恢复默认钮+头部自定义计数徽章三响应）
//  · persist 中间件隔离（beforeEach localStorage.clear + resetAll
//    双清——防跨用例 rehydrate 污染）
// ============================================================
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';
import React from 'react';

import {
  stubIntersectionObserver,
  stubResizeObserver,
  stubPointerCapture,
  stubMatchMedia,
  silenceConsole,
} from '../../../../ui/src/__tests__/helpers';

/* ─── 唯一 union mock（W15 同款锚八面真仓合并，CI 实证）─── */
vi.mock('../../stores/aiServiceStore', async () => {
  const [layout, ws, ai, plugin, theme, i18n, shortcut, scaffold] = await Promise.all([
    import('../../app/stores/layoutStore'),
    import('../../app/stores/workspaceContextStore'),
    import('../../app/stores/aiServiceStore'),
    import('../../app/stores/pluginStore'),
    import('../../app/stores/themeStore'),
    import('../../app/stores/i18nStore'),
    import('../../app/stores/shortcutStore'),
    import('../../app/services/projectScaffoldService'),
  ]);
  return {
    ...layout,
    ...ws,
    ...ai,
    ...plugin,
    ...theme,
    ...i18n,
    ...shortcut,
    ...scaffold,
  };
});

/* ─── 双副本导入 ──
 * 活副本内部导入 app/stores/shortcutStore（真文件直读）；
 * dup 孪生副本内部导入 src/stores/shortcutStore（缺件塌缩 STUB_ID
 * → 随 union mock 供给同一真仓实例——两副本共享同一 zustand store） */
import { ShortcutEditorPanel as ShortcutLive } from '../../app/components/panels/types/ShortcutEditorPanel';
import { ShortcutEditorPanel as ShortcutDup } from '../panels/types/ShortcutEditorPanel';
import { useShortcutStore } from '../../app/stores/shortcutStore';

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  silenceConsole();
  // persist 中间件隔离：清存储 + 全量复位（shortcut 字段回 defaultShortcut）
  localStorage.clear();
  useShortcutStore.getState().resetAllShortcuts();
});

/* ─── 工具 ─── */
const btnByTitle = (root: ParentNode, title: string) =>
  Array.from(root.querySelectorAll('button')).find((b) => b.getAttribute('title') === title);
/** 最深匹配 div（命令行/录制框均为嵌套容器——根容器恒含全部行文本，
 *  find 首个=最外层祖先必错锚；取 textContent 最短者，等长平局取
 *  更深者——icon 钮零文本使包装层与目标框等长，`<` 会错锚包装层） */
const deepestDiv = (root: ParentNode, pred: (d: HTMLDivElement) => boolean) => {
  let best: HTMLDivElement | null = null;
  for (const d of Array.from(root.querySelectorAll('div')) as HTMLDivElement[]) {
    if (pred(d) && (!best || (d.textContent ?? '').length <= (best.textContent ?? '').length)) {
      best = d;
    }
  }
  return best;
};
/** 按命令 label 定位所在行（CommandRow 根 div：恰含一枚 kbd + label） */
const rowByLabel = (root: ParentNode, label: string) =>
  deepestDiv(root, (d) => !!d.querySelector('kbd') && (d.textContent ?? '').includes(label));
const recorderBox = (root: ParentNode) =>
  deepestDiv(root, (d) => (d.textContent ?? '').includes('按下按键组合'));
/** 录制框真身（面板唯一 tabindex=0 div——落值后占位文案消失，title 选择器仍锚定） */
const recordingInput = (root: ParentNode) => root.querySelector('div[tabindex="0"]') as HTMLElement | null;

describe.each([
  ['app 活副本', ShortcutLive],
  ['dup 孪生副本', ShortcutDup],
])('ShortcutEditorPanel 编辑捕获链（%s）', (_name, Comp) => {
  it('录入捕获全链：编辑钮 → 修饰键单按早退 → 合法组合落显 → 冲突警告（excludeId 排自身）→ 应用落库三响应', async () => {
    const { container } = render(<Comp />);
    // 锚定「新建文件」行（默认 Mod+N——录 Mod+K 应与 command-palette 冲突）
    const row = rowByLabel(container, '新建文件');
    expect(row).toBeTruthy();
    const editBtn = row!.querySelector('button[title="修改快捷键"]') as HTMLButtonElement;
    expect(editBtn).toBeTruthy();
    fireEvent.click(editBtn);

    // KeyRecorder 进入录制态（占位文案 + 应用钮 disabled）
    const box = recorderBox(container);
    expect(box).toBeTruthy();
    const applyBtn0 = btnByTitle(container, '应用') as HTMLButtonElement;
    expect(applyBtn0.hasAttribute('disabled')).toBe(true);

    // 臂1：修饰键单按（parseKeyEvent → "Mod" ∈ 早退白名单 → pressedKeys 不变）
    fireEvent.keyDown(box!, { key: 'Control', ctrlKey: true });
    expect((recorderBox(container) as HTMLElement).textContent).toContain('按下按键组合');

    // 臂2：合法组合 Ctrl+K → "Mod+K" 落显（formatShortcut 非 mac → Ctrl + K）
    fireEvent.keyDown(recorderBox(container)!, { key: 'k', ctrlKey: true });
    const rec = recordingInput(container) as HTMLElement;
    expect(rec.textContent).not.toContain('按下按键组合');
    expect(rec.textContent).toContain('K');
    // 应用钮 armed
    const applyBtn = btnByTitle(container, '应用') as HTMLButtonElement;
    expect(applyBtn.hasAttribute('disabled')).toBe(false);

    // 冲突警告：Mod+K 已被 command-palette 占用（新建文件 excludeId 排自身不出现）
    expect(container.textContent).toContain('冲突');
    expect(container.textContent).toContain('command-palette');

    // 应用 → setShortcut 落库（store 命令 shortcut 翻转 + customBindings 落键）
    fireEvent.click(applyBtn);
    const st = useShortcutStore.getState();
    const newFile = st.commands.find((c) => c.id === 'new-file');
    expect(newFile?.shortcut).toBe('Mod+K');
    expect(st.customBindings['new-file']).toBe('Mod+K');

    // 录制器关闭（回 kbd 展示）+ 行内三响应：已自定义徽章/恢复默认钮/kbd 新值
    expect(recorderBox(container)).toBeNull();
    const rowAfter = rowByLabel(container, '新建文件');
    expect(rowAfter!.textContent).toContain('已自定义');
    const resetBtn = rowAfter!.querySelector(
      'button[title^="恢复默认"]',
    ) as HTMLButtonElement;
    expect(resetBtn).toBeTruthy();
    expect(resetBtn.getAttribute('title')).toContain('N');
    expect(rowAfter!.querySelector('kbd')?.textContent).toContain('K');
    // 头部自定义计数徽章（customCount=1 > 0 渲染）
    expect(container.textContent).toContain('1 已自定义');
  });

  it('双退臂：Escape 退录制（不落库）+ 取消钮退录制（不落库）', () => {
    const { container } = render(<Comp />);
    // 臂A：Escape → combo === 'Escape' → onFinish（pressedKeys 空不落库）
    // （唯一 label 定位——「查找」为「查找替换」子串，录制态行无 kbd 会误锚他行）
    const rowA = rowByLabel(container, '打开设置');
    expect(rowA).toBeTruthy();
    fireEvent.click(rowA!.querySelector('button[title="修改快捷键"]') as HTMLButtonElement);
    fireEvent.keyDown(recorderBox(container)!, { key: 'Escape' });
    expect(recorderBox(container)).toBeNull();
    expect(useShortcutStore.getState().customBindings['settings']).toBeUndefined();
    expect(useShortcutStore.getState().commands.find((c) => c.id === 'settings')?.shortcut).toBe(
      'Mod+,',
    );

    // 臂B：取消钮（title=取消）→ 先录组合再取消——不落库
    const rowB = rowByLabel(container, '切换断点');
    expect(rowB).toBeTruthy();
    fireEvent.click(rowB!.querySelector('button[title="修改快捷键"]') as HTMLButtonElement);
    fireEvent.keyDown(recorderBox(container)!, { key: 'j', ctrlKey: true });
    const cancelBtn = rowB!.querySelector('button[title="取消"]') as HTMLButtonElement;
    expect(cancelBtn).toBeTruthy();
    fireEvent.click(cancelBtn);
    expect(recorderBox(container)).toBeNull();
    expect(useShortcutStore.getState().commands.find((c) => c.id === 'toggle-breakpoint')?.shortcut).toBe(
      'F9',
    );
    expect(useShortcutStore.getState().customBindings['toggle-breakpoint']).toBeUndefined();
  });

  it('重置链：单命令恢复默认（badge 消失/恢复钮消失）+ 恢复全部默认 + 自定义过滤非零链', () => {
    const { container } = render(<Comp />);
    // 种子自定义（store 直驱须 act 包裹——React act 环境外调度不 flush）
    act(() => {
      useShortcutStore.getState().setShortcut('new-file', 'Mod+K');
      useShortcutStore.getState().setShortcut('find', 'Mod+J');
    });
    expect(useShortcutStore.getState().commands.filter((c) => c.shortcut !== c.defaultShortcut).length).toBe(2);
    expect(container.textContent).toContain('2 已自定义');

    // 自定义过滤非零链：自定义 (2) 钮 → 仅显示自定义行
    const customBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => (b.textContent ?? '').trim().startsWith('自定义'),
    ) as HTMLButtonElement;
    expect(customBtn).toBeTruthy();
    fireEvent.click(customBtn);
    // 平铺搜索态外——过滤后仍分类渲染，非自定义命令行不出现
    expect(rowByLabel(container, '新建文件')).toBeTruthy();
    expect(rowByLabel(container, "打开文件")).toBeNull();

    // 单命令重置（恢复默认: title 钮）→ badge 消失
    const row = rowByLabel(container, '新建文件');
    const resetBtn = row!.querySelector('button[title^="恢复默认"]') as HTMLButtonElement;
    fireEvent.click(resetBtn);
    const st = useShortcutStore.getState();
    expect(st.commands.find((c) => c.id === 'new-file')?.shortcut).toBe('Mod+N');
    expect(st.customBindings['new-file']).toBeUndefined();

    // 恢复全部默认 → recentCommands/customBindings 清空 + 全部 shortcut 回默认
    const resetAll = btnByTitle(container, '恢复全部默认快捷键') as HTMLButtonElement;
    expect(resetAll).toBeTruthy();
    fireEvent.click(resetAll);
    const st2 = useShortcutStore.getState();
    expect(Object.keys(st2.customBindings).length).toBe(0);
    expect(st2.commands.every((c) => c.shortcut === c.defaultShortcut)).toBe(true);
    expect(container.textContent).not.toContain('已自定义');
  });

  it('搜索空态臂（未找到匹配命令）+ 底部计数 X / Y + 搜索平铺行渲染', () => {
    const { container } = render(<Comp />);
    const input = container.querySelector('input[placeholder="搜索命令或快捷键..."]') as HTMLInputElement;
    expect(input).toBeTruthy();

    // 空态：无匹配命令
    fireEvent.change(input, { target: { value: 'zzz_不存在的命令_w16' } });
    expect(container.textContent).toContain('未找到匹配命令');
    expect(container.textContent).toContain('0 /');

    // 平铺命中：搜索走 searchCommands 真仓链（label 命中）→ 平铺行 + 计数
    fireEvent.change(input, { target: { value: '保存' } });
    expect(container.textContent).not.toContain('未找到匹配命令');
    expect(rowByLabel(container, '保存文件')).toBeTruthy();
    expect(container.textContent).toContain('2 /');

    // 清除钮（search 非空才渲染）→ 回分类折叠态
    const clearBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => !b.hasAttribute('disabled') && b.querySelector('svg.lucide-x'),
    );
    expect(clearBtn).toBeTruthy();
    fireEvent.click(clearBtn!);
    expect((container.querySelector('input[placeholder="搜索命令或快捷键..."]') as HTMLInputElement).value).toBe('');
    expect(rowByLabel(container, '命令面板')).toBeTruthy();
  });
});
