/**
 * @file workspaceContextStore.test.ts
 * @description 工作区上下文 store 单元测试 — 打开/关闭/激活文件链/光标滚动脏标/视图状态/最近文件环窗/会话复位
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-05
 * @updated 2026-12-05
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, unit, workspace-context-store, session, editor
 */

import { describe, it, expect, beforeEach } from "vitest";
import { useWorkspaceContextStore } from "../../stores/workspaceContextStore";
import type { EditorViewState } from "../../stores/workspaceContextStore";

describe("workspaceContextStore", () => {
  beforeEach(() => {
    useWorkspaceContextStore.getState().clearSession();
  });

  /* ─── 初始状态 ─── */
  describe("初始状态", () => {
    it("默认会话应含 3 个模拟打开文件且激活 App.tsx", () => {
      const s = useWorkspaceContextStore.getState();
      expect(s.currentSession.openFiles).toHaveLength(3);
      expect(s.currentSession.activeFilePath).toBe("/src/app/App.tsx");
    });

    it("默认最近文件 5 条且侧栏/底栏尺寸就绪", () => {
      const sess = useWorkspaceContextStore.getState().currentSession;
      expect(sess.recentFiles).toHaveLength(5);
      expect(sess.sidebarWidth).toBe(260);
      expect(sess.bottomPanelHeight).toBe(200);
    });
  });

  /* ─── 文件会话 ─── */
  describe("文件会话", () => {
    it("openFile 新文件应追加并以默认值补齐（|| 缺省分支）", () => {
      useWorkspaceContextStore.getState().openFile({ filePath: "/new.ts", fileName: "new.ts" });
      const s = useWorkspaceContextStore.getState();
      expect(s.currentSession.openFiles).toHaveLength(4);
      expect(s.currentSession.activeFilePath).toBe("/new.ts");
      const f = s.getFileByPath("/new.ts")!;
      expect(f.language).toBe("plaintext");
      expect(f.cursor).toEqual({ line: 1, column: 1 });
      expect(f.encoding).toBe("UTF-8");
      expect(f.lineEnding).toBe("LF");
      expect(f.indentMode).toBe("spaces");
      expect(f.indentSize).toBe(2);
    });

    it("openFile 已存在文件只切激活不重复追加（守卫分支）", () => {
      useWorkspaceContextStore.getState().openFile({ filePath: "/src/app/App.tsx", fileName: "App.tsx" });
      const s = useWorkspaceContextStore.getState();
      expect(s.currentSession.openFiles).toHaveLength(3);
      expect(s.currentSession.activeFilePath).toBe("/src/app/App.tsx");
    });

    it("openFile 应把新路径推入最近文件", () => {
      useWorkspaceContextStore.getState().openFile({ filePath: "/recent.ts", fileName: "recent.ts" });
      expect(useWorkspaceContextStore.getState().getRecentFiles()[0]).toBe("/recent.ts");
    });

    it("closeFile 关激活文件应把激活指针移到末位剩余文件", () => {
      const s = useWorkspaceContextStore.getState();
      s.closeFile("/src/app/App.tsx");
      const after = useWorkspaceContextStore.getState();
      expect(after.currentSession.openFiles).toHaveLength(2);
      expect(after.currentSession.activeFilePath).toBe("/src/app/components/panels/PanelView.tsx");
    });

    it("closeFile 全关后激活指针应为 null（空分支）", () => {
      const s = useWorkspaceContextStore.getState();
      for (const f of s.getOpenFiles()) s.closeFile(f.filePath);
      const after = useWorkspaceContextStore.getState();
      expect(after.currentSession.openFiles).toHaveLength(0);
      expect(after.currentSession.activeFilePath).toBeNull();
    });

    it("closeFile 非激活文件不动激活指针", () => {
      useWorkspaceContextStore.getState().closeFile("/src/app/stores/layoutStore.ts");
      const after = useWorkspaceContextStore.getState();
      expect(after.currentSession.activeFilePath).toBe("/src/app/App.tsx");
    });

    it("setActiveFile 应切激活并推最近", () => {
      useWorkspaceContextStore.getState().setActiveFile("/src/app/stores/layoutStore.ts");
      const after = useWorkspaceContextStore.getState();
      expect(after.currentSession.activeFilePath).toBe("/src/app/stores/layoutStore.ts");
      expect(after.getRecentFiles()[0]).toBe("/src/app/stores/layoutStore.ts");
    });

    it("updateFileSession 应按路径合并更新", () => {
      useWorkspaceContextStore.getState().updateFileSession("/src/app/App.tsx", { editDuration: 999 });
      expect(useWorkspaceContextStore.getState().getFileByPath("/src/app/App.tsx")?.editDuration).toBe(999);
    });

    it("updateCursor/updateScroll/markDirty 便捷方法链", () => {
      const s = useWorkspaceContextStore.getState();
      s.updateCursor("/src/app/App.tsx", 42, 8);
      s.updateScroll("/src/app/App.tsx", 500);
      s.markDirty("/src/app/App.tsx", true);
      const f = useWorkspaceContextStore.getState().getFileByPath("/src/app/App.tsx")!;
      expect(f.cursor).toEqual({ line: 42, column: 8 });
      expect(f.scrollTop).toBe(500);
      expect(f.isDirty).toBe(true);
    });
  });

  /* ─── 编辑器视图 ─── */
  describe("编辑器视图", () => {
    it("saveEditorViewState/getEditorViewState 存取链", () => {
      const view: EditorViewState = {
        filePath: "/a.ts", scrollTop: 10, scrollLeft: 5,
        cursorLine: 3, cursorColumn: 1, viewZoneIds: ["z1"],
      };
      useWorkspaceContextStore.getState().saveEditorViewState("/a.ts", view);
      expect(useWorkspaceContextStore.getState().getEditorViewState("/a.ts")).toEqual(view);
    });

    it("getEditorViewState 未存路径返回 null（|| 分支）", () => {
      expect(useWorkspaceContextStore.getState().getEditorViewState("/ghost")).toBeNull();
    });
  });

  /* ─── 最近文件 ─── */
  describe("最近文件", () => {
    it("addRecentFile 应去重置顶且环窗 20", () => {
      const s = useWorkspaceContextStore.getState();
      s.addRecentFile("/src/app/App.tsx"); // 已在首位 → 去重不动
      expect(s.getRecentFiles().filter((f) => f === "/src/app/App.tsx")).toHaveLength(1);
      for (let i = 0; i < 25; i++) s.addRecentFile(`/gen-${i}.ts`);
      const recent = useWorkspaceContextStore.getState().getRecentFiles();
      expect(recent).toHaveLength(20);
      expect(recent[0]).toBe("/gen-24.ts");
    });

    it("clearRecentFiles 应清空", () => {
      useWorkspaceContextStore.getState().clearRecentFiles();
      expect(useWorkspaceContextStore.getState().getRecentFiles()).toEqual([]);
    });
  });

  /* ─── 会话管理 ─── */
  describe("会话管理", () => {
    it("saveSession 应刷新 updatedAt", () => {
      const before = useWorkspaceContextStore.getState().currentSession.updatedAt;
      useWorkspaceContextStore.getState().saveSession();
      expect(useWorkspaceContextStore.getState().currentSession.updatedAt).toBeGreaterThanOrEqual(before);
    });

    it("restoreSession 空会话应回默认模板（守卫分支）", () => {
      const s = useWorkspaceContextStore.getState();
      for (const f of s.getOpenFiles()) s.closeFile(f.filePath);
      useWorkspaceContextStore.getState().restoreSession();
      expect(useWorkspaceContextStore.getState().currentSession.openFiles).toHaveLength(3);
    });

    it("restoreSession 非空会话不动（守卫分支）", () => {
      useWorkspaceContextStore.getState().restoreSession();
      expect(useWorkspaceContextStore.getState().currentSession.openFiles).toHaveLength(3);
    });

    it("clearSession 应复位默认模板并清视图状态", () => {
      useWorkspaceContextStore.getState().saveEditorViewState("/x.ts", {
        filePath: "/x.ts", scrollTop: 0, scrollLeft: 0, cursorLine: 1, cursorColumn: 0, viewZoneIds: [],
      });
      useWorkspaceContextStore.getState().clearSession();
      const s = useWorkspaceContextStore.getState();
      expect(s.currentSession.openFiles).toHaveLength(3);
      expect(s.editorViewStates).toEqual({});
    });
  });

  /* ─── 查询 ─── */
  describe("查询", () => {
    it("getActiveFile 应返回激活文件对象", () => {
      const active = useWorkspaceContextStore.getState().getActiveFile();
      expect(active?.filePath).toBe("/src/app/App.tsx");
    });

    it("getDirtyFiles 只含脏文件（mock 数据 layoutStore 为脏）", () => {
      const dirty = useWorkspaceContextStore.getState().getDirtyFiles();
      expect(dirty.map((f) => f.filePath)).toEqual(["/src/app/stores/layoutStore.ts"]);
    });

    it("getFileByPath 未知路径返回 null（|| 分支）", () => {
      expect(useWorkspaceContextStore.getState().getFileByPath("/ghost")).toBeNull();
    });
  });
});
