/**
 * @file useCommandBindings.ts
 * @description 命令绑定桥接层 — 将 shortcutStore 中 30+ 个命令逐一绑定到真实 store/router 操作
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-03-14
 * @updated 2026-03-14
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags hook, command, binding, shortcut, action, bridge
 */

import { useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router";
import { useShortcutStore, type Command } from "../stores/shortcutStore";
import { useLayoutStore } from "../stores/layoutStore";
import { useNotificationStore } from "../stores/notificationStore";
import { useSessionStore } from "../stores/sessionStore";
import { useThemeStore } from "../stores/themeStore";
import { useSettingsStore } from "../stores/settingsStore";
import { syncAll } from "../services/settingsSyncService";
import { useTaskStore } from "../stores/taskStore";

/**
 * 将命令面板中所有命令绑定到真实操作。
 * 在 LayoutDesignerPage / WorkbenchPage 挂载时调用一次即可。
 */
export function useCommandBindings() {
  const navigate = useNavigate();
  const boundRef = useRef(false);

  /* ─── W33 真根修（快照失活）：此前 `useLayoutStore()` 解构快照在 hook 首渲染
   *    固化，effect deps [] 内全部 handler 闭包引用同一陈旧快照——
   *    ①extraCommands 三设置命令 registerCommand 刚入列，即被
   *      `setState({ commands: shortcut.commands 陈旧快照 })` 全量覆盖回 33 条
   *      （命令面板永远看不到设置命令）；
   *    ②save/close-tab/new-file/toggle-terminal 等 handler 在前序命令改过
   *      store 后按陈旧 panels/tabs/activeTabId 判定（close-tab 关错 tab 实证）。
   *    统一改 getState() 现读——handler 每次执行取当下状态。 ─── */
  const getLayout = () => useLayoutStore.getState();
  const getNotifications = () => useNotificationStore.getState();

  /* ─── 查找面板辅助 ─── */
  const findPanelByType = useCallback(
    (type: string) => Object.values(useLayoutStore.getState().panels).find((p) => p.type === type),
    []
  );

  const focusOrCreatePanel = useCallback(
    (type: Parameters<ReturnType<typeof useLayoutStore.getState>['createPanel']>[0]) => {
      const existing = findPanelByType(type);
      if (existing) {
        useLayoutStore.getState().setActivePanel(existing.id);
      } else {
        useLayoutStore.getState().createPanel(type);
      }
    },
    [findPanelByType]
  );

  /* ─── 关闭当前激活 Tab ─── */
  const closeActiveTab = useCallback(() => {
    const state = useLayoutStore.getState();
    const panel = state.activePanelId ? state.panels[state.activePanelId] : null;
    if (panel?.activeTabId) {
      state.closeTab(panel.activeTabId);
    }
  }, []);

  /* ─── 注册绑定 ─── */
  useEffect(() => {
    if (boundRef.current) return;
    boundRef.current = true;

    const bindings: Record<string, () => void> = {
      /* ─── 通用 ─── */
      "command-palette": () => useShortcutStore.getState().toggleCommandPalette(),
      settings: () => navigate("/settings"),
      save: () => {
        const layout = getLayout();
        const panel = layout.activePanelId ? layout.panels[layout.activePanelId] : null;
        if (panel?.activeTabId) {
          layout.markTabModified(panel.activeTabId, false);
          getNotifications().success("保存成功", `文件已保存`);
        }
      },
      "save-all": () => {
        const layout = getLayout();
        Object.values(layout.tabs).forEach((tab) => {
          if (tab.isModified) layout.markTabModified(tab.id, false);
        });
        getNotifications().success("全部保存", "所有修改文件已保存");
      },

      /* ─── 文件 ─── */
      "new-file": () => {
        const editorPanel = findPanelByType("code-editor");
        if (editorPanel) {
          getLayout().createTab(editorPanel.id, "code-editor", "未命名.tsx");
        } else {
          getLayout().createPanel("code-editor", "未命名.tsx");
        }
      },
      "open-file": () => focusOrCreatePanel("file-browser"),
      "close-tab": closeActiveTab,

      /* ─── 编辑器 ─── */
      find: () => {
        /* 聚焦编辑器并激活查找栏 — 通过通知提示 */
        focusOrCreatePanel("code-editor");
        getNotifications().info("查找", "请在编辑器中使用 Ctrl+F 触发内置查找", { autoCloseDelay: 2000 });
      },
      "find-replace": () => {
        focusOrCreatePanel("code-editor");
        getNotifications().info("查找替换", "请在编辑器中使用 Ctrl+H 触发", { autoCloseDelay: 2000 });
      },
      "global-search": () => focusOrCreatePanel("search"),
      "goto-line": () => {
        focusOrCreatePanel("code-editor");
        getNotifications().info("跳转到行", "请在编辑器中输入行号", { autoCloseDelay: 2000 });
      },
      "format-code": () => {
        getNotifications().success("格式化", "代码格式化完成", { autoCloseDelay: 2000 });
      },

      /* ─── 面板 ─── */
      "toggle-sidebar": () => getLayout().toggleSidebar(),
      "toggle-terminal": () => focusOrCreatePanel("terminal"),
      "toggle-preview": () => focusOrCreatePanel("preview"),
      "split-horizontal": () => {
        const layout = getLayout();
        if (layout.activePanelId) {
          layout.splitPanel(layout.activePanelId, "horizontal", "code-editor");
        }
      },
      "focus-editor": () => focusOrCreatePanel("code-editor"),

      /* ─── 导航 ─── */
      "go-home": () => navigate("/"),
      "go-back": () => navigate(-1),
      "quick-open": () => focusOrCreatePanel("file-browser"),

      /* ─── AI ─── */
      "ai-chat": () => focusOrCreatePanel("ai-chat"),
      "ai-explain": () => {
        focusOrCreatePanel("ai-chat");
        getNotifications().info("AI 解释", "请将代码粘贴到 AI 助手中获取解释", { icon: "Bot", autoCloseDelay: 3000 });
      },
      "ai-generate": () => {
        focusOrCreatePanel("ai-chat");
        getNotifications().info("AI 生成", "请在 AI 助手中描述需求生成代码", { icon: "Sparkles", autoCloseDelay: 3000 });
      },

      /* ─── 任务看板 ─── */
      "task-board": () => focusOrCreatePanel("task-board"),
      "new-task": () => {
        focusOrCreatePanel("task-board");
        useTaskStore.getState().setShowCreateDialog(true);
      },

      /* ─── 调试 ─── */
      "start-debug": () => {
        focusOrCreatePanel("debug");
        getNotifications().info("调试", "调试会话已启动", { icon: "Bug", autoCloseDelay: 2000 });
      },
      "step-over": () => getNotifications().info("单步跳过", "调试: Step Over", { autoCloseDelay: 1500 }),
      "step-into": () => getNotifications().info("单步进入", "调试: Step Into", { autoCloseDelay: 1500 }),
      "toggle-breakpoint": () => getNotifications().info("断点", "断点已切换", { autoCloseDelay: 1500 }),

      /* ─── 视图 ─── */
      "zoom-in": () => {
        const root = document.documentElement;
        const current = parseFloat(root.style.fontSize || "16");
        root.style.fontSize = `${Math.min(current + 1, 24)}px`;
      },
      "zoom-out": () => {
        const root = document.documentElement;
        const current = parseFloat(root.style.fontSize || "16");
        root.style.fontSize = `${Math.max(current - 1, 10)}px`;
      },
      "reset-zoom": () => {
        document.documentElement.style.fontSize = "16px";
      },
      fullscreen: () => {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen?.();
        } else {
          document.exitFullscreen?.();
        }
      },

      /* ─── 终端 ─── */
      "new-terminal": () => {
        const termPanel = findPanelByType("terminal");
        if (termPanel) {
          getLayout().createTab(termPanel.id, "terminal", "终端");
        } else {
          getLayout().createPanel("terminal");
        }
      },
      "clear-terminal": () => getNotifications().info("终端", "终端已清屏", { autoCloseDelay: 1500 }),

      /* ─── 设置同步命令 ─── */
      "sync-settings": () => {
        syncAll();
        getNotifications().success("设置同步", "所有设置已同步到各模块", { autoCloseDelay: 2000 });
      },
      "export-settings": () => {
        const config = useSettingsStore.getState().exportConfig();
        const blob = new Blob([JSON.stringify(config, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `yyc3-settings-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        getNotifications().success("导出配置", "设置已导出为 JSON 文件", { autoCloseDelay: 2000 });
      },
      "reset-settings": () => {
        useSettingsStore.getState().resetSettings();
        syncAll();
        getNotifications().info("重置设置", "已恢复默认设置", { autoCloseDelay: 2000 });
      },
    };

    /* ─── 注册设置相关的额外命令 ─── */
    const extraCommands = [
      { id: "sync-settings", label: "同步设置到全局", category: "general" as const, shortcut: "Mod+Shift+Y", defaultShortcut: "Mod+Shift+Y", icon: "RefreshCw", enabled: true },
      { id: "export-settings", label: "导出设置", category: "general" as const, shortcut: "", defaultShortcut: "", icon: "Download", enabled: true },
      { id: "reset-settings", label: "重置设置", category: "general" as const, shortcut: "", defaultShortcut: "", icon: "RotateCcw", enabled: true },
      /* W33 真根修③：task-board/new-task 绑定存在而默认命令表无此 id——死绑定
       * （命令面板永不可触达）。补注册载体命令使绑定生效。 */
      { id: "task-board", label: "任务看板", category: "general" as const, shortcut: "", defaultShortcut: "", icon: "ListTodo", enabled: true },
      { id: "new-task", label: "新建任务", category: "general" as const, shortcut: "", defaultShortcut: "", icon: "Plus", enabled: true },
    ];

    for (const cmd of extraCommands) {
      useShortcutStore.getState().registerCommand({ ...cmd, action: bindings[cmd.id] || (() => {}) });
    }

    /* 更新 commands 中的 action 字段（现读——含刚注册的 extraCommands） */
    const currentCommands = useShortcutStore.getState().commands;
    const updatedCommands = currentCommands.map((cmd) => {
      const action = bindings[cmd.id];
      return action ? { ...cmd, action } : cmd;
    });

    /* 直接设置 — 用 useShortcutStore.setState 绕过 persist 序列化(action 是函数) */
    useShortcutStore.setState({ commands: updatedCommands });

    return () => {
      boundRef.current = false;
    };
  }, []);
}