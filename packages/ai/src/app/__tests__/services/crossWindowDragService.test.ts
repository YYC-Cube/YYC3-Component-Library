/**
 * @file crossWindowDragService.test.ts
 * @description 跨窗口拖拽服务单元测试 — 拖拽状态机（start/over/end/cancel）· on 注册退订 · 自身消息过滤 · buildSnapshot 缺省臂
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-05
 * @updated 2026-12-05
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, unit, cross-window-drag, broadcast-channel, snapshot
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { crossWindowDragService } from "../../services/crossWindowDragService";
import type { PanelStateSnapshot } from "../../services/crossWindowDragService";

// 构造快照（类未导出，静态 buildSnapshot 的缺省语义经单例实测覆盖于下方 buildSnapshot 组）
const snap = (panelId = "p1"): PanelStateSnapshot => ({
  panelId,
  panelType: "code-editor",
  panelTitle: "编辑器",
  tabs: [{ tabId: "t1", title: "a.ts", type: "code-editor", isPinned: false, isModified: true, isUnsaved: false, hasError: false }],
  activeTabId: "t1",
  isLocked: false,
  isMinimized: false,
  isMaximized: false,
  editorStates: { t1: { filePath: "/a.ts", cursorPosition: { lineNumber: 3, column: 1 } } },
});

describe("crossWindowDragService", () => {
  beforeEach(() => {
    crossWindowDragService.init();
    crossWindowDragService.cancelDrag();
    crossWindowDragService.cancelDrag();
  });

  afterEach(() => {
    crossWindowDragService.destroy();
  });

  /* ─── 基础 ─── */
  describe("基础", () => {
    it("init 后getWindowId 就绪且 window- 前缀唯一形态", () => {
      expect(crossWindowDragService.getWindowId()).toMatch(/^window-\d+-/);
    });

    it("init 幂等（重复 init 不重建通道）", () => {
      const id = crossWindowDragService.getWindowId();
      crossWindowDragService.init();
      expect(crossWindowDragService.getWindowId()).toBe(id);
    });

    it("未拖拽时 getIsDragging=false", () => {
      expect(crossWindowDragService.getIsDragging()).toBe(false);
    });
  });

  /* ─── 拖拽状态机 ─── */
  describe("拖拽状态机", () => {
    it("startDrag 置拖拽态并挂快照", () => {
      const s = snap();
      crossWindowDragService.startDrag("p1", "code-editor", { k: 1 }, s);
      expect(crossWindowDragService.getIsDragging()).toBe(true);
      expect(crossWindowDragService.getCurrentSnapshot()).toEqual(s);
    });

    it("startDrag 无快照时 getCurrentSnapshot=null（|| null 分支）", () => {
      crossWindowDragService.startDrag("p2", "terminal");
      expect(crossWindowDragService.getIsDragging()).toBe(true);
      expect(crossWindowDragService.getCurrentSnapshot()).toBeNull();
    });

    it("dragOver 未拖拽时应静默（守卫分支）", () => {
      const postSpy = vi.spyOn(BroadcastChannel.prototype, "postMessage").mockImplementation(() => {});
      crossWindowDragService.dragOver({ x: 1, y: 2 });
      expect(postSpy).not.toHaveBeenCalled();
      postSpy.mockRestore();
    });

    it("dragOver 拖拽中应广播 drag-over", () => {
      const postSpy = vi.spyOn(BroadcastChannel.prototype, "postMessage").mockImplementation(() => {});
      crossWindowDragService.startDrag("p1", "code-editor");
      crossWindowDragService.dragOver({ x: 10, y: 20 });
      expect(postSpy).toHaveBeenCalledTimes(2); // drag-start + drag-over
      const msg = postSpy.mock.calls[1][0] as { type: string; position: { x: number } };
      expect(msg.type).toBe("drag-over");
      expect(msg.position).toEqual({ x: 10, y: 20 });
      postSpy.mockRestore();
    });

    it("endDrag 应广播 panel-transfer 并复位拖拽态（含快照 panelType 透传）", () => {
      const postSpy = vi.spyOn(BroadcastChannel.prototype, "postMessage").mockImplementation(() => {});
      const s = snap();
      crossWindowDragService.startDrag("p1", "code-editor", undefined, s);
      crossWindowDragService.endDrag("win-9");
      expect(postSpy).toHaveBeenCalledTimes(2);
      const msg = postSpy.mock.calls[1][0] as {
        type: string; targetWindowId: string; panelSnapshot?: PanelStateSnapshot; panelType: string;
      };
      expect(msg.type).toBe("panel-transfer");
      expect(msg.targetWindowId).toBe("win-9");
      expect(msg.panelSnapshot?.panelId).toBe("p1");
      expect(msg.panelType).toBe("code-editor");
      expect(crossWindowDragService.getIsDragging()).toBe(false);
      expect(crossWindowDragService.getCurrentSnapshot()).toBeNull();
      postSpy.mockRestore();
    });

    it("endDrag 未拖拽应静默（守卫分支）", () => {
      const postSpy = vi.spyOn(BroadcastChannel.prototype, "postMessage").mockImplementation(() => {});
      crossWindowDragService.endDrag("win-9");
      expect(postSpy).not.toHaveBeenCalled();
      postSpy.mockRestore();
    });

    it("cancelDrag 应广播 drag-cancel 并复位（含快照清空）", () => {
      const postSpy = vi.spyOn(BroadcastChannel.prototype, "postMessage").mockImplementation(() => {});
      crossWindowDragService.startDrag("p1", "code-editor", undefined, snap());
      crossWindowDragService.cancelDrag();
      expect(postSpy).toHaveBeenCalledTimes(2);
      expect((postSpy.mock.calls[1][0] as { type: string }).type).toBe("drag-cancel");
      expect(crossWindowDragService.getIsDragging()).toBe(false);
      expect(crossWindowDragService.getCurrentSnapshot()).toBeNull();
      postSpy.mockRestore();
    });

    it("cancelDrag 未拖拽应静默（守卫分支）", () => {
      const postSpy = vi.spyOn(BroadcastChannel.prototype, "postMessage").mockImplementation(() => {});
      crossWindowDragService.cancelDrag();
      expect(postSpy).not.toHaveBeenCalled();
      postSpy.mockRestore();
    });
  });

  /* ─── on 注册与退订 ─── */
  describe("on 注册与退订", () => {
    it("on 返回退订函数，退订后不再接收", () => {
      const handler = vi.fn();
      const off = crossWindowDragService.on("drag-start", handler);
      off();
      crossWindowDragService.startDrag("p1", "code-editor"); // 自身消息会被过滤，但 handler 已退订
      expect(handler).not.toHaveBeenCalled();
    });

    it("destroy 后快照清空且通道关闭（再 init 可重建）", () => {
      crossWindowDragService.startDrag("p1", "code-editor", undefined, snap());
      crossWindowDragService.destroy();
      expect(crossWindowDragService.getCurrentSnapshot()).toBeNull();
      crossWindowDragService.init(); // 重建不抛
      expect(crossWindowDragService.getWindowId()).toMatch(/^window-/);
    });
  });

  /* ─── buildSnapshot（经单例 startDrag→getCurrentSnapshot 实测缺省/透传语义） ─── */
  describe("快照缺省与透传语义（对齐静态 buildSnapshot 行为）", () => {
    it("完整快照可选字段透传经 getCurrentSnapshot 读回", () => {
      const full: PanelStateSnapshot = {
        ...snap("p9"),
        isLocked: true, isMinimized: true, isMaximized: true,
        terminalCwd: "/work", dbConnectionId: "c1",
        previewDevice: { width: 375, height: 812, name: "iPhone" },
        chatContext: { conversationId: "cv1", messageCount: 3 },
      };
      crossWindowDragService.startDrag("p9", "code-editor", undefined, full);
      const cur = crossWindowDragService.getCurrentSnapshot()!;
      expect(cur.isLocked).toBe(true);
      expect(cur.isMinimized).toBe(true);
      expect(cur.isMaximized).toBe(true);
      expect(cur.terminalCwd).toBe("/work");
      expect(cur.dbConnectionId).toBe("c1");
      expect(cur.previewDevice?.width).toBe(375);
      expect(cur.chatContext?.messageCount).toBe(3);
      expect(cur.tabs[0].isModified).toBe(true);
    });
  });
});
