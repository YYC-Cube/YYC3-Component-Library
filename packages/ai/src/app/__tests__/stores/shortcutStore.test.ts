/**
 * @file shortcutStore.test.ts
 * @description 快捷键 store 单元测试 — 命令注册/执行/改绑/冲突检测/分类过滤/搜索/键盘事件解析
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-05
 * @updated 2026-12-05
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, unit, shortcut-store, keyboard, command-palette
 */

import { describe, it, expect, beforeEach } from "vitest";
import {
  useShortcutStore,
  formatShortcut,
  parseKeyEvent,
  categoryMeta,
} from "../../stores/shortcutStore";

const keyEvent = (over: Partial<KeyboardEvent> & { key?: string } = {}): KeyboardEvent =>
  ({
    key: over.key ?? "k",
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    preventDefault: () => {},
    stopPropagation: () => {},
    ...over,
  }) as unknown as KeyboardEvent;

// 捕获 store 创建时的默认命令集（任何用例改动了 in-memory 状态都可复位）
const DEFAULT_COMMANDS = useShortcutStore.getState().commands;

describe("shortcutStore", () => {
  beforeEach(() => {
    // persist rehydrate + 前序用例 registerCommand 会累积，测试前复位到默认命令形态
    useShortcutStore.setState({
      commands: DEFAULT_COMMANDS,
      customBindings: {},
      commandPaletteOpen: false,
      recentCommands: [],
    });
  });

  /* ─── 工具函数 ─── */
  describe("formatShortcut / parseKeyEvent", () => {
    it("空串应返回空串", () => {
      expect(formatShortcut("")).toBe("");
    });

    it("Mod 按运行环境 UA 展开（jsdom=Ctrl · Mac UA=⌘）", () => {
      const isMac = /Mac/i.test(navigator.userAgent);
      expect(formatShortcut("Mod+K")).toBe(isMac ? "⌘ + K" : "Ctrl + K");
    });

    it("parseKeyEvent 单字母应转大写", () => {
      expect(parseKeyEvent(keyEvent({ key: "k", metaKey: true }))).toBe("Mod+K");
    });

    it("parseKeyEvent 组合修饰键序固定 Mod+Alt+Shift+Key", () => {
      expect(
        parseKeyEvent(keyEvent({ key: "s", ctrlKey: true, altKey: true, shiftKey: true }))
      ).toBe("Mod+Alt+Shift+S");
    });

    it("parseKeyEvent 纯修饰键不加尾部（key=Control/Meta/Alt/Shift 分支）", () => {
      expect(parseKeyEvent(keyEvent({ key: "Control", ctrlKey: true }))).toBe("Mod");
      expect(parseKeyEvent(keyEvent({ key: "Shift", shiftKey: true }))).toBe("Shift");
    });

    it("parseKeyEvent 多字符键保留原样（如 ArrowLeft）", () => {
      expect(parseKeyEvent(keyEvent({ key: "ArrowLeft", altKey: true }))).toBe("Alt+ArrowLeft");
    });
  });

  /* ─── 默认命令 ─── */
  describe("默认命令", () => {
    it("默认命令应含 33 条且全 enabled", () => {
      const cmds = useShortcutStore.getState().commands;
      expect(cmds.length).toBe(33);
      expect(cmds.every((c) => c.enabled)).toBe(true);
    });

    it("九类命令类别均有注册且 categoryMeta 全覆盖", () => {
      const cats = Object.keys(categoryMeta);
      expect(cats).toHaveLength(9);
      for (const cat of cats) {
        expect(useShortcutStore.getState().getCommandsByCategory(cat as never).length).toBeGreaterThan(0);
        expect(categoryMeta[cat as never].label).toBeTruthy();
        expect(categoryMeta[cat as never].icon).toBeTruthy();
      }
    });

    it("id 唯一", () => {
      const cmds = useShortcutStore.getState().commands;
      expect(new Set(cmds.map((c) => c.id)).size).toBe(cmds.length);
    });
  });

  /* ─── 命令面板 ─── */
  describe("命令面板", () => {
    it("open/close 应切换面板态", () => {
      const s = useShortcutStore.getState();
      s.openCommandPalette();
      expect(useShortcutStore.getState().commandPaletteOpen).toBe(true);
      s.closeCommandPalette();
      expect(useShortcutStore.getState().commandPaletteOpen).toBe(false);
    });

    it("toggleCommandPalette 应在开/关间往返", () => {
      const s = useShortcutStore.getState();
      s.toggleCommandPalette();
      expect(useShortcutStore.getState().commandPaletteOpen).toBe(true);
      s.toggleCommandPalette();
      expect(useShortcutStore.getState().commandPaletteOpen).toBe(false);
    });
  });

  /* ─── 命令注册与执行 ─── */
  describe("命令注册与执行", () => {
    it("registerCommand 新命令应追加", () => {
      const before = useShortcutStore.getState().commands.length;
      useShortcutStore.getState().registerCommand({
        id: "custom-x",
        label: "自定义",
        category: "general",
        shortcut: "Mod+X",
        defaultShortcut: "Mod+X",
        enabled: true,
      });
      expect(useShortcutStore.getState().commands.length).toBe(before + 1);
    });

    it("registerCommand 重复 id 应幂等跳过（守卫分支）", () => {
      const before = useShortcutStore.getState().commands.length;
      useShortcutStore.getState().registerCommand({
        id: "save",
        label: "重复保存",
        category: "general",
        shortcut: "Mod+D",
        defaultShortcut: "Mod+D",
        enabled: true,
      });
      expect(useShortcutStore.getState().commands.length).toBe(before);
    });

    it("registerCommand 无 action 应兜底空函数（|| 分支）", () => {
      useShortcutStore.getState().registerCommand({
        id: "no-action",
        label: "无动作",
        category: "general",
        shortcut: "Mod+Q",
        defaultShortcut: "Mod+Q",
        enabled: true,
      });
      const cmd = useShortcutStore.getState().commands.find((c) => c.id === "no-action");
      expect(typeof cmd?.action).toBe("function");
      expect(() => cmd?.action()).not.toThrow();
    });

    it("executeCommand enabled 命令应执行动作+记最近+收面板", () => {
      let called = false;
      useShortcutStore.getState().registerCommand({
        id: "tracked",
        label: "追踪",
        category: "general",
        shortcut: "Mod+T",
        defaultShortcut: "Mod+T",
        enabled: true,
        action: () => {
          called = true;
        },
      });
      useShortcutStore.getState().openCommandPalette();
      useShortcutStore.getState().executeCommand("tracked");
      const s = useShortcutStore.getState();
      expect(called).toBe(true);
      expect(s.recentCommands[0]).toBe("tracked");
      expect(s.commandPaletteOpen).toBe(false);
    });

    it("executeCommand disabled 命令不执行不记历史（守卫分支）", () => {
      let called = false;
      useShortcutStore.getState().registerCommand({
        id: "disabled-cmd",
        label: "禁用",
        category: "general",
        shortcut: "Mod+D9",
        defaultShortcut: "Mod+D9",
        enabled: false,
        action: () => {
          called = true;
        },
      });
      useShortcutStore.getState().executeCommand("disabled-cmd");
      expect(called).toBe(false);
      expect(useShortcutStore.getState().recentCommands).toHaveLength(0);
    });

    it("executeCommand 最近列表应去重置顶且环窗 10（需 10+ 个不同命令）", () => {
      const s = useShortcutStore.getState();
      s.executeCommand("save");
      s.executeCommand("settings");
      s.executeCommand("save");
      const recent = useShortcutStore.getState().recentCommands;
      expect(recent).toEqual(["save", "settings"]);
      // 环窗上限：执行 12 个互异命令后只保留最近 10 个
      const distinct = DEFAULT_COMMANDS.filter((c) => !["save", "settings"].includes(c.id)).slice(0, 12);
      distinct.forEach((c) => s.executeCommand(c.id));
      const after = useShortcutStore.getState().recentCommands;
      expect(after).toHaveLength(10);
      expect(after[0]).toBe(distinct[11].id);
    });
  });

  /* ─── 快捷键改绑 ─── */
  describe("快捷键改绑", () => {
    it("setShortcut 应更新命令与 customBindings", () => {
      useShortcutStore.getState().setShortcut("save", "Mod+Alt+S");
      const s = useShortcutStore.getState();
      expect(s.commands.find((c) => c.id === "save")?.shortcut).toBe("Mod+Alt+S");
      expect(s.customBindings["save"]).toBe("Mod+Alt+S");
    });

    it("resetShortcut 应还原默认并移除 customBinding", () => {
      useShortcutStore.getState().setShortcut("save", "Mod+Alt+S");
      useShortcutStore.getState().resetShortcut("save");
      const s = useShortcutStore.getState();
      expect(s.commands.find((c) => c.id === "save")?.shortcut).toBe("Mod+S");
      expect(s.customBindings["save"]).toBeUndefined();
    });

    it("resetShortcut 未知命令应静默返回（守卫分支）", () => {
      useShortcutStore.getState().resetShortcut("ghost");
      expect(useShortcutStore.getState().commands.length).toBe(33);
    });

    it("resetAllShortcuts 应清空全部改绑", () => {
      useShortcutStore.getState().setShortcut("save", "Mod+Alt+S");
      useShortcutStore.getState().setShortcut("find", "Mod+Alt+F");
      useShortcutStore.getState().resetAllShortcuts();
      const s = useShortcutStore.getState();
      expect(s.customBindings).toEqual({});
      expect(s.commands.find((c) => c.id === "save")?.shortcut).toBe("Mod+S");
    });
  });

  /* ─── 冲突检测 ─── */
  describe("冲突检测", () => {
    it("getConflicts 命中已占用快捷键应报冲突", () => {
      const conflicts = useShortcutStore.getState().getConflicts("Mod+S", "custom-save");
      expect(conflicts).toContainEqual({
        commandId: "save",
        conflictsWith: "custom-save",
        shortcut: "Mod+S",
      });
    });

    it("getConflicts excludeId 应排除自身", () => {
      const conflicts = useShortcutStore.getState().getConflicts("Mod+S", "save");
      expect(conflicts).toHaveLength(0);
    });

    it("getConflicts 无人占用返回空", () => {
      expect(useShortcutStore.getState().getConflicts("Mod+F12")).toEqual([]);
    });
  });

  /* ─── 搜索 ─── */
  describe("搜索", () => {
    it("空查询应返回全部命令（trim 分支）", () => {
      expect(useShortcutStore.getState().searchCommands("   ").length).toBe(33);
    });

    it("按 label 命中", () => {
      const hit = useShortcutStore.getState().searchCommands("保存文件");
      expect(hit.some((c) => c.id === "save")).toBe(true);
    });

    it("按 id 命中（不区分大小写）", () => {
      const hit = useShortcutStore.getState().searchCommands("AI-CHAT");
      expect(hit.some((c) => c.id === "ai-chat")).toBe(true);
    });

    it("按 category 命中（搜索面含 label/id/description/category 四路）", () => {
      const hit = useShortcutStore.getState().searchCommands("terminal");
      expect(hit.some((c) => c.id === "new-terminal")).toBe(true);
      expect(hit.some((c) => c.id === "clear-terminal")).toBe(true);
      expect(hit.every((c) => c.category === "terminal" || c.label.includes("终端") || c.id.includes("terminal"))).toBe(true);
    });

    it("无命中返回空数组", () => {
      expect(useShortcutStore.getState().searchCommands("zzz-none")).toEqual([]);
    });
  });

  /* ─── 键盘事件处理 ─── */
  describe("handleKeyDown", () => {
    it("命中已注册快捷键应执行并返回 true", () => {
      let called = false;
      useShortcutStore.getState().registerCommand({
        id: "kd-test",
        label: "KD",
        category: "general",
        shortcut: "Mod+7",
        defaultShortcut: "Mod+7",
        enabled: true,
        action: () => {
          called = true;
        },
      });
      const handled = useShortcutStore.getState().handleKeyDown(keyEvent({ key: "7", metaKey: true }));
      expect(handled).toBe(true);
      expect(called).toBe(true);
    });

    it("未命中应返回 false（守卫分支）", () => {
      expect(useShortcutStore.getState().handleKeyDown(keyEvent({ key: "F20" }))).toBe(false);
    });

    it("disabled 命令的快捷键不拦截", () => {
      useShortcutStore.getState().registerCommand({
        id: "kd-off",
        label: "KD off",
        category: "general",
        shortcut: "Mod+8",
        defaultShortcut: "Mod+8",
        enabled: false,
        action: () => {},
      });
      expect(useShortcutStore.getState().handleKeyDown(keyEvent({ key: "8", metaKey: true }))).toBe(false);
    });
  });
});
