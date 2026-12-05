/**
 * @file sessionStore.test.ts
 * @description 会话恢复系统单元测试 — 快照保存/恢复/历史环窗/编辑器光标快照/横幅开关
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-05
 * @updated 2026-12-05
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, unit, session-store, persistence, auto-save
 */

import { describe, it, expect, beforeEach } from "vitest";
import { useSessionStore, type SessionSnapshot } from "../../stores/sessionStore";

const baseSnapshot = (over: Partial<SessionSnapshot> = {}): Partial<SessionSnapshot> => ({
  activePanelId: "editor",
  openFiles: ["/a.ts", "/b.ts"],
  activeFile: "/a.ts",
  lastRoute: "/workspace",
  sidebarCollapsed: false,
  windowSize: { width: 1280, height: 800 },
  ...over,
});

describe("sessionStore", () => {
  beforeEach(() => {
    useSessionStore.getState().clearSession();
  });

  /* ─── 基础状态 ─── */
  describe("基础状态", () => {
    it("初始无当前会话且历史为空", () => {
      const s = useSessionStore.getState();
      expect(s.currentSession).toBeNull();
      expect(s.sessionHistory).toEqual([]);
      expect(s.lastSavedAt).toBeNull();
    });

    it("自动保存默认开启且间隔 30s、历史上限 10", () => {
      const s = useSessionStore.getState();
      expect(s.autoSaveEnabled).toBe(true);
      expect(s.autoSaveInterval).toBe(30000);
      expect(s.maxSessionHistory).toBe(10);
    });

    it("初始未恢复且无横幅", () => {
      const s = useSessionStore.getState();
      expect(s.sessionRestored).toBe(false);
      expect(s.showRestoreBanner).toBe(false);
    });
  });

  /* ─── 会话保存 ─── */
  describe("会话保存", () => {
    it("saveSession 应落 currentSession 并推进历史", () => {
      useSessionStore.getState().saveSession(baseSnapshot());
      const s = useSessionStore.getState();
      expect(s.currentSession?.activePanelId).toBe("editor");
      expect(s.currentSession?.openFiles).toEqual(["/a.ts", "/b.ts"]);
      expect(s.sessionHistory).toHaveLength(1);
      expect(s.lastSavedAt).toBeGreaterThan(0);
    });

    it("saveSession 缺省字段应继承上一份快照", () => {
      useSessionStore.getState().saveSession(baseSnapshot());
      useSessionStore.getState().saveSession({ activePanelId: "terminal" });
      const s = useSessionStore.getState();
      expect(s.currentSession?.activePanelId).toBe("terminal");
      expect(s.currentSession?.activeFile).toBe("/a.ts"); // 继承
      expect(s.currentSession?.windowSize).toEqual({ width: 1280, height: 800 }); // 继承
    });

    it("saveSession 全空快照应回落默认（panel null、route /、窗口取视口）", () => {
      useSessionStore.getState().saveSession({});
      const s = useSessionStore.getState();
      expect(s.currentSession?.activePanelId).toBeNull();
      expect(s.currentSession?.lastRoute).toBe("/");
      expect(s.currentSession?.sidebarCollapsed).toBe(false);
      expect(s.currentSession?.windowSize.width).toBe(window.innerWidth);
    });

    it("历史应按 maxSessionHistory 环窗（新在前）", () => {
      for (let i = 0; i < 12; i++) {
        useSessionStore.getState().saveSession({ activePanelId: `p${i}` });
      }
      const history = useSessionStore.getState().sessionHistory;
      expect(history).toHaveLength(10);
      expect(history[0].activePanelId).toBe("p11");
      expect(history[9].activePanelId).toBe("p2");
    });

    it("saveSession 应合并累积 editorSnapshots", () => {
      useSessionStore.getState().saveSession({ editorSnapshots: { t1: { filePath: "/a.ts", cursorLine: 1, cursorColumn: 0, scrollTop: 0, scrollLeft: 0 } } });
      useSessionStore.getState().saveSession({ editorSnapshots: { t2: { filePath: "/b.ts", cursorLine: 9, cursorColumn: 3, scrollTop: 10, scrollLeft: 0 } } });
      const snaps = useSessionStore.getState().currentSession?.editorSnapshots ?? {};
      expect(Object.keys(snaps)).toEqual(["t1", "t2"]);
    });
  });

  /* ─── 编辑器快照 ─── */
  describe("编辑器快照", () => {
    it("saveEditorSnapshot 应写入指定 tab 且可读回", () => {
      useSessionStore.getState().saveEditorSnapshot("tab-1", {
        filePath: "/x.ts",
        cursorLine: 42,
        cursorColumn: 7,
        scrollTop: 100,
        scrollLeft: 5,
        selections: [{ startLine: 1, startCol: 0, endLine: 2, endCol: 10 }],
      });
      const snap = useSessionStore.getState().getEditorSnapshot("tab-1");
      expect(snap?.cursorLine).toBe(42);
      expect(snap?.selections).toHaveLength(1);
    });

    it("getEditorSnapshot 未知 tab 应返回 null", () => {
      expect(useSessionStore.getState().getEditorSnapshot("nope")).toBeNull();
    });
  });

  /* ─── 恢复链 ─── */
  describe("恢复链", () => {
    it("restoreSession 有会话应弹横幅且标记已恢复", () => {
      useSessionStore.getState().saveSession(baseSnapshot());
      const restored = useSessionStore.getState().restoreSession();
      expect(restored?.activePanelId).toBe("editor");
      expect(useSessionStore.getState().showRestoreBanner).toBe(true);
      expect(useSessionStore.getState().sessionRestored).toBe(true);
    });

    it("restoreSession 无会话不弹横幅", () => {
      const restored = useSessionStore.getState().restoreSession();
      expect(restored).toBeNull();
      expect(useSessionStore.getState().showRestoreBanner).toBe(false);
    });

    it("dismissRestoreBanner 应只关横幅保留会话", () => {
      useSessionStore.getState().saveSession(baseSnapshot());
      useSessionStore.getState().restoreSession();
      useSessionStore.getState().dismissRestoreBanner();
      const s = useSessionStore.getState();
      expect(s.showRestoreBanner).toBe(false);
      expect(s.currentSession).not.toBeNull();
    });

    it("markSessionRestored 应标记已恢复并收横幅", () => {
      useSessionStore.getState().markSessionRestored();
      const s = useSessionStore.getState();
      expect(s.sessionRestored).toBe(true);
      expect(s.showRestoreBanner).toBe(false);
    });
  });

  /* ─── 自动保存配置 ─── */
  describe("自动保存配置", () => {
    it("setAutoSave(false) 应关闭自动保存", () => {
      useSessionStore.getState().setAutoSave(false);
      expect(useSessionStore.getState().autoSaveEnabled).toBe(false);
    });

    it("setAutoSaveInterval 应更新间隔", () => {
      useSessionStore.getState().setAutoSaveInterval(60000);
      expect(useSessionStore.getState().autoSaveInterval).toBe(60000);
    });
  });

  /* ─── 清除 ─── */
  describe("clearSession", () => {
    it("应整体复位会话/历史/横幅", () => {
      useSessionStore.getState().saveSession(baseSnapshot());
      useSessionStore.getState().restoreSession();
      useSessionStore.getState().clearSession();
      const s = useSessionStore.getState();
      expect(s.currentSession).toBeNull();
      expect(s.sessionHistory).toEqual([]);
      expect(s.lastSavedAt).toBeNull();
      expect(s.sessionRestored).toBe(false);
      expect(s.showRestoreBanner).toBe(false);
    });
  });
});
