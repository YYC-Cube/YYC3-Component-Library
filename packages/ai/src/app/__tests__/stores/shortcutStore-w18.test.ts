// ============================================================
// YYC³ · @yyc3/ai 批次③ W18 · shortcutStore 残臂补采
// （W18 甄别结论：现存 shortcutStore.test 97.26S——余量集中在
//   persist merge 再水合臂（268-269 行，仅 localStorage 预种 +
//   模块重导入时可达）——可测臂非死臂，本件补采；
//   命令 action 闭包面经 executeCommand 循环补采（函数分母 70%→+））
// 手法：localStorage 预种 + vi.resetModules + 动态重导入
//   （persist 同步再水合——zustand localStorage 存储同步读）
// ============================================================
import { describe, it, expect, vi, beforeEach } from 'vitest';

const MERGE_FIXTURE = {
  state: {
    customBindings: { save: 'Mod+Shift+X', find: 'Mod+Shift+F18' },
    recentCommands: ['find', 'save'],
  },
  version: 0,
};

beforeEach(() => {
  localStorage.clear();
  vi.resetModules();
});

describe('shortcutStore W18 · persist merge 再水合臂', () => {
  it('localStorage 预种 → 重导入 merge 重放自定义绑定到 commands', async () => {
    localStorage.setItem('yyc3-shortcuts', JSON.stringify(MERGE_FIXTURE));
    const mod = await import('../../stores/shortcutStore');
    const s = mod.useShortcutStore.getState();
    // merge：commands 以 current 为底、customBindings 重放 shortcut
    expect(s.commands.find((c) => c.id === 'save')?.shortcut).toBe('Mod+Shift+X');
    expect(s.commands.find((c) => c.id === 'find')?.shortcut).toBe('Mod+Shift+F18');
    // 未绑定的命令保持默认
    expect(s.commands.find((c) => c.id === 'settings')?.shortcut).toBe('Mod+,');
    expect(s.recentCommands).toEqual(['find', 'save']);
    expect(s.customBindings).toEqual(MERGE_FIXTURE.state.customBindings);
  });

  it('空/坏 persisted → merge 容错（current 原样底座）', async () => {
    localStorage.setItem('yyc3-shortcuts', JSON.stringify({ state: null, version: 0 }));
    const mod = await import('../../stores/shortcutStore');
    const s = mod.useShortcutStore.getState();
    expect(s.commands.find((c) => c.id === 'save')?.shortcut).toBe('Mod+S'); // 默认不动
    expect(s.recentCommands).toEqual([]);
  });

  it('executeCommand 循环：命令 action 闭包面 + recent 上限 10 + 面板关联', async () => {
    const mod = await import('../../stores/shortcutStore');
    const st = mod.useShortcutStore;
    // 命令面板三态链
    st.getState().openCommandPalette();
    expect(st.getState().commandPaletteOpen).toBe(true);
    st.getState().toggleCommandPalette();
    expect(st.getState().commandPaletteOpen).toBe(false);
    st.getState().toggleCommandPalette();
    expect(st.getState().commandPaletteOpen).toBe(true);
    st.getState().closeCommandPalette();
    expect(st.getState().commandPaletteOpen).toBe(false);

    // 12 条命令依次执行——每条 action 闭包各落账一次
    const ids = ['command-palette', 'save', 'save-all', 'new-file', 'open-file', 'close-tab',
      'find', 'find-replace', 'global-search', 'goto-line', 'format-code', 'toggle-sidebar'];
    for (const id of ids) st.getState().executeCommand(id);
    expect(st.getState().recentCommands[0]).toBe('toggle-sidebar');
    expect(st.getState().recentCommands.length).toBeLessThanOrEqual(10); // 上限 10

    // disabled 命令不执行不进 recent
    st.getState().registerCommand({ id: 'off', label: '关', category: 'general', shortcut: 'Mod+0', defaultShortcut: 'Mod+0', enabled: false });
    st.getState().executeCommand('off');
    expect(st.getState().recentCommands).not.toContain('off');
    // 已注册 id 幂等（registerCommand 二次不入）
    const before = st.getState().commands.length;
    st.getState().registerCommand({ id: 'off', label: '关', category: 'general', shortcut: 'x', defaultShortcut: 'x', enabled: true });
    expect(st.getState().commands.length).toBe(before);
  });

  it('handleKeyDown：命中链 preventDefault + 未命中 false；parseKeyEvent 修饰键面', async () => {
    const mod = await import('../../stores/shortcutStore');
    const st = mod.useShortcutStore;
    const hit = new KeyboardEvent('keydown', { key: 's', ctrlKey: true }) as KeyboardEvent;
    const pd = vi.spyOn(hit, 'preventDefault');
    expect(st.getState().handleKeyDown(hit)).toBe(true);
    expect(pd).toHaveBeenCalled();

    // 未命中（无修饰键单键且无对应纯键命令）
    const F5 = new KeyboardEvent('keydown', { key: 'F5' }) as KeyboardEvent;
    expect(st.getState().handleKeyDown(F5)).toBe(true); // F5=开始调试（无修饰键命中）
    const miss = new KeyboardEvent('keydown', { key: 'q', ctrlKey: true }) as KeyboardEvent;
    expect(st.getState().handleKeyDown(miss)).toBe(false);

    // parseKeyEvent：Ctrl+Alt+Shift+P 全修饰 + 单字符大写化 + 纯修饰键不入串
    expect(mod.parseKeyEvent(new KeyboardEvent('keydown', { key: 'p', ctrlKey: true, altKey: true, shiftKey: true }))).toBe('Mod+Alt+Shift+P');
    expect(mod.parseKeyEvent(new KeyboardEvent('keydown', { key: 'a', metaKey: true }))).toBe('Mod+A');
    expect(mod.parseKeyEvent(new KeyboardEvent('keydown', { key: 'Shift', shiftKey: true }))).toBe('Shift'); // 纯修饰键不入串（shiftKey 位保留）
    expect(mod.parseKeyEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', altKey: true }))).toBe('Alt+ArrowLeft');
    // formatShortcut：空串守卫 + 分隔化
    expect(mod.formatShortcut('')).toBe('');
    expect(mod.formatShortcut('Mod+Shift+S')).toMatch(/S$/);
    expect(mod.formatShortcut('Mod+K')).toContain(' + ');
    // setShortcut/resetShortcut/resetAllShortcuts 三链
    st.getState().setShortcut('save', 'Mod+P');
    expect(st.getState().commands.find((c) => c.id === 'save')?.shortcut).toBe('Mod+P');
    st.getState().resetShortcut('save');
    expect(st.getState().commands.find((c) => c.id === 'save')?.shortcut).toBe('Mod+S');
    st.getState().setShortcut('find', 'Mod+J');
    st.getState().resetAllShortcuts();
    expect(st.getState().customBindings).toEqual({});
    expect(st.getState().commands.find((c) => c.id === 'find')?.shortcut).toBe('Mod+F');
    // resetShortcut 未知 id 早退
    st.getState().resetShortcut('ghost-id');
    // 冲突面：setShortcut 制造冲突 → getConflicts 命中/排除自身
    st.getState().setShortcut('ai-chat', 'Mod+S');
    const conflicts = st.getState().getConflicts('Mod+S', 'save');
    expect(conflicts.some((c) => c.commandId === 'ai-chat')).toBe(true);
    expect(st.getState().getConflicts('Mod+S', 'ai-chat').some((c) => c.commandId === 'save' || c.commandId !== 'ai-chat')).toBe(true);
    // 分类检索 + 搜索面（空 query 全量 / 命中 label/id/category/description）
    expect(st.getState().getCommandsByCategory('debug').every((c) => c.category === 'debug')).toBe(true);
    expect(st.getState().searchCommands('').length).toBe(st.getState().commands.length);
  });
});
