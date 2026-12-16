/**
 * @file w33-weak-d.test.ts
 * @description 批次③W33 波长七——低面深驱 useCommandBindings 22.93S(109)
 *   （命令绑定桥接层——30+ 命令逐一绑真实 store/router 操作全臂）。
 *   react-router 断链单锚 mock（未声明依赖全仓不可解析——W5/W27 先例；
 *   本文件唯一 unresolved 注册——W24 互覆盖教训单文件单锚）。
 *   真 store 直驱（app/stores 六仓真链——W27 真仓先例）：layoutStore 种
 *   panel/tab 面板图+shortcutStore 命令注册断言（33 默认+3 额外=36 命令
 *   action 绑定）+notificationStore 真仓 notifications 断言+sessionStore/
 *   themeStore/settingsStore/settingsSyncService syncAll 真链+taskStore
 *   setShowCreateDialog。
 *   命令臂全采：command-palette/settings/save（markTabModified+通知）/
 *   save-all/new-file（有编辑器面板→createTab/无→createPanel）/open-file/
 *   close-tab/find/find-replace/global-search/goto-line/format-code/
 *   toggle-sidebar/toggle-terminal/toggle-preview/split-horizontal/
 *   focus-editor/go-home/go-back/quick-open/ai-chat/ai-explain/ai-generate/
 *   task-board/new-task（taskStore showCreateDialog true）/start-debug/
 *   step-over/step-into/toggle-breakpoint/zoom-in/zoom-out/reset-zoom
 *   （root fontSize 16 基线钳界）/fullscreen（requestFullscreen 桩双态）/
 *   new-terminal（有终端面板→createTab/无→createPanel）/clear-terminal/
 *   sync-settings（syncAll 真链+通知）/export-settings（Blob+createObjectURL
 *   桩+download click）/reset-settings（resetSettings 真链）。
 *   手法库复用：断链单锚 mock（W5/W27）、renderHook（w29 先例）、真仓
 *   setState 种子+getState 断言、Blob/createObjectURL 全局桩（W32）、
 *   requestFullscreen/exitFullscreen 桩、console 静音。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, cleanup } from '@testing-library/react';
import React from 'react';

import { silenceConsole } from '../../../ui/src/__tests__/helpers';

/* ── react-router 断链单锚 mock（packages/ai 未声明依赖——全仓不可解析；
 *    本文件唯一 unresolved 注册，供 hook useNavigate 面） ── */
const navCtl = vi.hoisted(() => ({ nav: null as unknown as ReturnType<typeof vi.fn> }));
vi.mock('react-router', () => ({
  useNavigate: () => navCtl.nav,
}));

import { useCommandBindings } from '../app/hooks/useCommandBindings';
import { useShortcutStore } from '../app/stores/shortcutStore';
import { useLayoutStore } from '../app/stores/layoutStore';
import { useNotificationStore } from '../app/stores/notificationStore';
import { useTaskStore } from '../app/stores/taskStore';
import { useSettingsStore } from '../app/stores/settingsStore';
import { useThemeStore } from '../app/stores/themeStore';

beforeEach(() => {
  silenceConsole();
  navCtl.nav = vi.fn();
  document.documentElement.style.fontSize = '';
  // 布局种子：code-editor 面板+激活 tab（modified）+terminal 面板
  useLayoutStore.setState({
    panels: {
      'p-editor': { id: 'p-editor', type: 'code-editor', title: '编辑器', tabs: ['t-main'], activeTabId: 't-main', isLocked: false, isMinimized: false, isMaximized: false },
      'p-term': { id: 'p-term', type: 'terminal', title: '终端', tabs: [], activeTabId: null, isLocked: false, isMinimized: false, isMaximized: false },
    },
    tabs: {
      't-main': { id: 't-main', panelId: 'p-editor', title: 'App.tsx', type: 'code-editor', isPinned: false, isModified: true, isUnsaved: false, hasError: false },
    },
    activePanelId: 'p-editor',
    sidebarCollapsed: false,
  });
  useNotificationStore.setState({ notifications: [] });
  useTaskStore.setState({ showCreateDialog: false });
  useShortcutStore.setState({ commandPaletteOpen: false });
  document.documentElement.style.fontSize = '16px';
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** 挂载 hook 并取命令 action 驱动器 */
function mountBindings() {
  renderHook(() => useCommandBindings());
  const cmd = (id: string) => {
    const c = useShortcutStore.getState().commands.find((x) => x.id === id);
    if (!c?.action) throw new Error(`command ${id} 未绑定 action`);
    return c.action;
  };
  // notificationStore 新条目 prepend——最新通知取 [0]
  const lastNotif = () => useNotificationStore.getState().notifications[0];
  return { cmd, lastNotif };
}

describe('useCommandBindings', () => {
  it('注册臂：36 命令 action 绑定（33 默认+3 额外）+额外三命令 shortcut/label', () => {
    const { cmd } = mountBindings();
    const cmds = useShortcutStore.getState().commands;
    // 33 默认全部有 action
    for (const id of ['command-palette', 'settings', 'save', 'save-all', 'new-file', 'open-file', 'close-tab', 'find', 'find-replace', 'global-search', 'goto-line', 'format-code', 'toggle-sidebar', 'toggle-terminal', 'toggle-preview', 'split-horizontal', 'focus-editor', 'go-home', 'go-back', 'quick-open', 'ai-chat', 'ai-explain', 'ai-generate', 'start-debug', 'step-over', 'step-into', 'toggle-breakpoint', 'zoom-in', 'zoom-out', 'reset-zoom', 'fullscreen', 'new-terminal', 'clear-terminal']) {
      expect(cmds.find((c) => c.id === id)?.action).toBeTypeOf('function');
    }
    // 3 额外注册
    expect(cmds.find((c) => c.id === 'sync-settings')).toMatchObject({ label: '同步设置到全局', shortcut: 'Mod+Shift+Y', icon: 'RefreshCw' });
    expect(cmds.find((c) => c.id === 'export-settings')?.label).toBe('导出设置');
    expect(cmds.find((c) => c.id === 'reset-settings')?.label).toBe('重置设置');
    expect(cmd('sync-settings')).toBeTypeOf('function');
  });

  it('通用臂：command-palette 开合/settings/save/save-all（通知真仓断言）', () => {
    const { cmd, lastNotif } = mountBindings();
    act(() => void cmd('command-palette')());
    expect(useShortcutStore.getState().commandPaletteOpen).toBe(true);
    act(() => void cmd('command-palette')());
    expect(useShortcutStore.getState().commandPaletteOpen).toBe(false);
    act(() => void cmd('settings')());
    expect(navCtl.nav).toHaveBeenCalledWith('/settings');
    // save：激活 tab markTabModified(false)+通知
    act(() => void cmd('save')());
    expect(useLayoutStore.getState().tabs['t-main'].isModified).toBe(false);
    expect(lastNotif()?.title).toBe('保存成功');
    // save-all：全 tab 清 modified+通知
    useLayoutStore.setState({ tabs: { ...useLayoutStore.getState().tabs, 't-main': { ...useLayoutStore.getState().tabs['t-main'], isModified: true } } });
    act(() => void cmd('save-all')());
    expect(useLayoutStore.getState().tabs['t-main'].isModified).toBe(false);
    expect(lastNotif()?.title).toBe('全部保存');
  });

  it('文件臂：new-file 有编辑器→createTab/open-file/close-tab/find 族通知', () => {
    const { cmd, lastNotif } = mountBindings();
    const before = Object.keys(useLayoutStore.getState().tabs).length;
    act(() => void cmd('new-file')());
    const after = Object.keys(useLayoutStore.getState().tabs).length;
    expect(after).toBe(before + 1);
    // close-tab：激活 tab 关（activeTabId 置空）
    act(() => void cmd('close-tab')());
    // close-tab 关当前激活 tab（new-file 刚建即激活）——tabs 回 to before，激活位回落或空
    expect(Object.keys(useLayoutStore.getState().tabs).length).toBe(before);
    expect(['t-main', null]).toContain(useLayoutStore.getState().panels['p-editor'].activeTabId);
    // open-file：file-browser 面板不存在→createPanel
    act(() => void cmd('open-file')());
    expect(Object.values(useLayoutStore.getState().panels).some((p) => p.type === 'file-browser')).toBe(true);
    // find 族通知
    act(() => void cmd('find')());
    expect(lastNotif()?.title).toBe('查找');
    act(() => void cmd('find-replace')());
    expect(lastNotif()?.title).toBe('查找替换');
    act(() => void cmd('goto-line')());
    expect(lastNotif()?.title).toBe('跳转到行');
    act(() => void cmd('format-code')());
    expect(lastNotif()?.title).toBe('格式化');
    act(() => void cmd('global-search')());
    expect(Object.values(useLayoutStore.getState().panels).some((p) => p.type === 'search')).toBe(true);
  });

  it('new-file 无编辑器面板臂：createPanel code-editor+未命名.tsx', () => {
    useLayoutStore.setState({ panels: {}, activePanelId: null });
    const { cmd } = mountBindings();
    act(() => void cmd('new-file')());
    const panels = Object.values(useLayoutStore.getState().panels);
    expect(panels.some((p) => p.type === 'code-editor' && p.title === '未命名.tsx')).toBe(true);
  });

  it('面板臂：toggle-sidebar/toggle-terminal(有面板→createTab)/toggle-preview/split-horizontal/focus-editor', () => {
    const { cmd } = mountBindings();
    act(() => void cmd('toggle-sidebar')());
    expect(useLayoutStore.getState().sidebarCollapsed).toBe(true);
    // toggle-terminal：terminal 面板已存在→focusOrCreatePanel 走 setActivePanel（聚焦臂）
    act(() => void cmd('toggle-terminal')());
    expect(useLayoutStore.getState().activePanelId).toBe('p-term');
    // toggle-preview：preview 面板不存在→createPanel
    act(() => void cmd('toggle-preview')());
    expect(Object.values(useLayoutStore.getState().panels).some((p) => p.type === 'preview')).toBe(true);
    // split-horizontal
    act(() => void cmd('split-horizontal')());
    expect(Object.keys(useLayoutStore.getState().panels).length).toBeGreaterThanOrEqual(4);
    // focus-editor：existing→setActivePanel
    act(() => void cmd('focus-editor')());
    expect(useLayoutStore.getState().activePanelId).toBe('p-editor');
  });

  it('导航/AI/调试臂：go-home/go-back/quick-open/ai 三命令/start-debug/step 双臂/断点', () => {
    const { cmd, lastNotif } = mountBindings();
    act(() => void cmd('go-home')());
    expect(navCtl.nav).toHaveBeenCalledWith('/');
    act(() => void cmd('go-back')());
    expect(navCtl.nav).toHaveBeenCalledWith(-1);
    act(() => void cmd('quick-open')());
    expect(Object.values(useLayoutStore.getState().panels).some((p) => p.type === 'file-browser')).toBe(true);
    act(() => void cmd('ai-chat')());
    expect(Object.values(useLayoutStore.getState().panels).some((p) => p.type === 'ai-chat')).toBe(true);
    act(() => void cmd('ai-explain')());
    expect(lastNotif()?.title).toBe('AI 解释');
    act(() => void cmd('ai-generate')());
    expect(lastNotif()?.title).toBe('AI 生成');
    act(() => void cmd('task-board')());
    expect(Object.values(useLayoutStore.getState().panels).some((p) => p.type === 'task-board')).toBe(true);
    act(() => void cmd('new-task')());
    expect(useTaskStore.getState().showCreateDialog).toBe(true);
    act(() => void cmd('start-debug')());
    expect(lastNotif()?.title).toBe('调试');
    act(() => void cmd('step-over')());
    expect(lastNotif()?.title).toBe('单步跳过');
    act(() => void cmd('step-into')());
    expect(lastNotif()?.title).toBe('单步进入');
    act(() => void cmd('toggle-breakpoint')());
    expect(lastNotif()?.title).toBe('断点');
  });

  it('视图臂：zoom-in 钳上界/zoom-out 钳下界/reset-zoom 16px/fullscreen 双态', () => {
    const { cmd } = mountBindings();
    const root = document.documentElement;
    root.style.fontSize = '23.5px';
    act(() => void cmd('zoom-in')());
    expect(root.style.fontSize).toBe('24px'); // 钳 24 上界
    root.style.fontSize = '10.5px';
    act(() => void cmd('zoom-out')());
    expect(root.style.fontSize).toBe('10px'); // 钳 10 下界
    act(() => void cmd('reset-zoom')());
    expect(root.style.fontSize).toBe('16px');
    // fullscreen：无 fullscreenElement → requestFullscreen
    const rf = vi.fn();
    const ef = vi.fn();
    Object.defineProperty(document.documentElement, 'requestFullscreen', { value: rf, configurable: true });
    Object.defineProperty(document, 'exitFullscreen', { value: ef, configurable: true });
    Object.defineProperty(document, 'fullscreenElement', { value: null, configurable: true });
    act(() => void cmd('fullscreen')());
    expect(rf).toHaveBeenCalled();
    Object.defineProperty(document, 'fullscreenElement', { value: document.documentElement, configurable: true });
    act(() => void cmd('fullscreen')());
    expect(ef).toHaveBeenCalled();
  });

  it('终端/设置同步臂：new-terminal/clear-terminal/sync-settings/export-settings/reset-settings', () => {
    const createObjectURL = vi.fn(() => 'blob:w33-cmd');
    const revokeObjectURL = vi.fn();
    const URLX = Object.assign(class extends URL {}, { createObjectURL, revokeObjectURL });
    vi.stubGlobal('URL', URLX);
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const { cmd, lastNotif } = mountBindings();
    // new-terminal：有终端面板→createTab
    const termTabsBefore = useLayoutStore.getState().panels['p-term'].tabs.length;
    act(() => void cmd('new-terminal')());
    expect(useLayoutStore.getState().panels['p-term'].tabs.length).toBe(termTabsBefore + 1);
    act(() => void cmd('clear-terminal')());
    expect(lastNotif()?.title).toBe('终端');
    // sync-settings：syncAll 真链（themeStore/settingsStore 真仓联动）+通知
    act(() => void cmd('sync-settings')());
    expect(lastNotif()?.title).toBe('设置同步');
    // export-settings：exportConfig→Blob→download click
    act(() => void cmd('export-settings')());
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalled();
    expect(revokeObjectURL).toHaveBeenCalledTimes(1);
    expect(lastNotif()?.title).toBe('导出配置');
    // reset-settings：resetSettings 真链+通知
    act(() => void cmd('reset-settings')());
    expect(lastNotif()?.title).toBe('重置设置');
  });

  it('save 无激活 tab 臂（不通知）+close-tab 无面板臂', () => {
    useLayoutStore.setState({ activePanelId: null });
    const { cmd, lastNotif } = mountBindings();
    const notifCountBefore = useNotificationStore.getState().notifications.length;
    act(() => void cmd('save')());
    expect(useNotificationStore.getState().notifications.length).toBe(notifCountBefore);
    act(() => void cmd('close-tab')());
    expect(useNotificationStore.getState().notifications.length).toBe(notifCountBefore);
    // save 无激活 tabId
    useLayoutStore.setState({ activePanelId: 'p-editor' });
    useLayoutStore.setState({ panels: { ...useLayoutStore.getState().panels, 'p-editor': { ...useLayoutStore.getState().panels['p-editor'], activeTabId: null } } });
    act(() => void cmd('save')());
    expect(useNotificationStore.getState().notifications.length).toBe(notifCountBefore);
  });
});
